from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..database import get_db
from ..models.schemas import JobCreateRequest, JobUpdateRequest
from ..security import get_current_user, get_optional_user, require_roles
from ..services.ai_engine import compute_job_compatibility, normalize_skill

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])


def serialize_job(doc: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(doc)
    out["id"] = str(out.pop("_id"))
    if isinstance(out.get("created_at"), datetime):
        out["created_at"] = out["created_at"].isoformat()
    return out


@router.get("")
async def list_jobs(
    q: Optional[str] = Query(default=None, description="Keyword search across title, company, skills"),
    location: Optional[str] = Query(default=None),
    work_mode: Optional[str] = Query(default=None),
    job_type: Optional[str] = Query(default=None),
    experience_level: Optional[str] = Query(default=None),
    salary_min: Optional[int] = Query(default=None, ge=0),
    skill: Optional[str] = Query(default=None),
    sort_by: str = Query(default="newest", pattern="^(newest|salary_high|match_score)$"),
    current_user: Optional[Dict[str, Any]] = Depends(get_optional_user),
) -> Dict[str, Any]:
    db = get_db()
    query: Dict[str, Any] = {"status": "active", "moderation_status": "approved"}

    if work_mode and work_mode != "all":
        query["work_mode"] = work_mode
    if job_type and job_type != "all":
        query["job_type"] = job_type
    if experience_level and experience_level != "all":
        query["experience_level"] = experience_level
    if salary_min is not None and salary_min > 0:
        query["salary_max"] = {"$gte": salary_min}
    if location:
        query["location"] = {"$regex": location.strip(), "$options": "i"}
    if skill:
        query["skills"] = {"$regex": skill.strip(), "$options": "i"}
    if q and q.strip():
        kw = q.strip()
        query["$or"] = [
            {"title": {"$regex": kw, "$options": "i"}},
            {"company": {"$regex": kw, "$options": "i"}},
            {"department": {"$regex": kw, "$options": "i"}},
            {"description": {"$regex": kw, "$options": "i"}},
            {"skills": {"$regex": kw, "$options": "i"}},
        ]

    raw_jobs = await db.jobs.find(query).sort("created_at", -1).to_list(length=100)
    saved_ids = set(current_user.get("saved_jobs") or []) if current_user else set()

    # Check user's applied job IDs if logged in as student
    applied_ids = set()
    if current_user and current_user.get("role") == "student":
        apps = await db.applications.find(
            {"student_id": current_user["id"], "status": {"$ne": "withdrawn"}},
            {"job_id": 1},
        ).to_list(length=200)
        applied_ids = {a["job_id"] for a in apps}

    results: List[Dict[str, Any]] = []
    for doc in raw_jobs:
        item = serialize_job(doc)
        item["is_saved"] = item["id"] in saved_ids
        item["has_applied"] = item["id"] in applied_ids
        if current_user and current_user.get("role") == "student":
            comp = compute_job_compatibility(current_user, doc)
            item["compatibility_score"] = comp["score"]
            item["compatibility_verdict"] = comp["verdict"]
            item["matched_skills"] = comp["matched_skills"]
            item["missing_skills"] = comp["missing_skills"]
        else:
            item["compatibility_score"] = None
        results.append(item)

    if sort_by == "salary_high":
        results.sort(key=lambda j: j.get("salary_max", 0), reverse=True)
    elif sort_by == "match_score" and current_user and current_user.get("role") == "student":
        results.sort(key=lambda j: j.get("compatibility_score") or 0, reverse=True)

    return {"jobs": results, "total": len(results)}


@router.get("/saved")
async def get_saved_jobs(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    saved_ids = [ObjectId(jid) for jid in (current_user.get("saved_jobs") or []) if ObjectId.is_valid(jid)]
    if not saved_ids:
        return {"jobs": []}
    docs = await db.jobs.find({"_id": {"$in": saved_ids}}).to_list(length=100)
    jobs = []
    for doc in docs:
        item = serialize_job(doc)
        item["is_saved"] = True
        if current_user.get("role") == "student":
            comp = compute_job_compatibility(current_user, doc)
            item["compatibility_score"] = comp["score"]
            item["compatibility_verdict"] = comp["verdict"]
        jobs.append(item)
    return {"jobs": jobs}


@router.get("/recruiter/mine")
async def get_recruiter_jobs(
    current_user: Dict[str, Any] = Depends(require_roles("recruiter", "admin")),
) -> Dict[str, Any]:
    db = get_db()
    query = {} if current_user["role"] == "admin" else {"recruiter_id": current_user["id"]}
    docs = await db.jobs.find(query).sort("created_at", -1).to_list(length=100)
    return {"jobs": [serialize_job(d) for d in docs]}


@router.get("/{job_id}")
async def get_job_detail(
    job_id: str,
    current_user: Optional[Dict[str, Any]] = Depends(get_optional_user),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(job_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    db = get_db()
    doc = await db.jobs.find_one({"_id": ObjectId(job_id)})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    await db.jobs.update_one({"_id": ObjectId(job_id)}, {"$inc": {"views_count": 1}})
    item = serialize_job(doc)
    item["views_count"] = item.get("views_count", 0) + 1

    if current_user:
        item["is_saved"] = job_id in set(current_user.get("saved_jobs") or [])
        if current_user.get("role") == "student":
            comp = compute_job_compatibility(current_user, doc)
            item["compatibility"] = comp
            item["compatibility_score"] = comp["score"]
            existing_app = await db.applications.find_one(
                {"job_id": job_id, "student_id": current_user["id"], "status": {"$ne": "withdrawn"}}
            )
            item["has_applied"] = existing_app is not None
    return {"job": item}


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_job(
    payload: JobCreateRequest,
    current_user: Dict[str, Any] = Depends(require_roles("recruiter", "admin")),
) -> Dict[str, Any]:
    if payload.salary_max < payload.salary_min:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Maximum salary must be greater than or equal to minimum salary.",
        )
    db = get_db()
    now = datetime.now(timezone.utc)
    is_verified = current_user.get("verification_status") == "verified" or current_user["role"] == "admin"

    doc = {
        "recruiter_id": current_user["id"],
        "recruiter_name": current_user["name"],
        "title": payload.title.strip(),
        "company": payload.company.strip(),
        "location": payload.location.strip(),
        "work_mode": payload.work_mode,
        "job_type": payload.job_type,
        "experience_level": payload.experience_level,
        "salary_min": payload.salary_min,
        "salary_max": payload.salary_max,
        "currency": payload.currency,
        "department": payload.department.strip(),
        "description": payload.description.strip(),
        "requirements": [r.strip() for r in payload.requirements if r.strip()],
        "skills": [normalize_skill(s) for s in payload.skills if s.strip()],
        "nice_to_have_skills": [normalize_skill(s) for s in payload.nice_to_have_skills if s.strip()],
        "benefits": [b.strip() for b in payload.benefits if b.strip()],
        "status": "active",
        "moderation_status": "approved" if is_verified else "pending",
        "applicants_count": 0,
        "views_count": 0,
        "created_at": now,
    }
    res = await db.jobs.insert_one(doc)
    doc["_id"] = res.inserted_id

    await db.activity_logs.insert_one(
        {
            "actor_email": current_user["email"],
            "actor_role": current_user["role"],
            "action": "job.created",
            "target": f"{doc['title']} @ {doc['company']}",
            "detail": f"Created job listing (moderation: {doc['moderation_status']}).",
            "created_at": now,
        }
    )

    return {"job": serialize_job(doc)}


@router.put("/{job_id}")
async def update_job(
    job_id: str,
    payload: JobUpdateRequest,
    current_user: Dict[str, Any] = Depends(require_roles("recruiter", "admin")),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(job_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    db = get_db()
    existing = await db.jobs.find_one({"_id": ObjectId(job_id)})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    if current_user["role"] != "admin" and existing.get("recruiter_id") != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only edit your own listings.")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "skills" in updates:
        updates["skills"] = [normalize_skill(s) for s in updates["skills"] if s.strip()]
    if "nice_to_have_skills" in updates:
        updates["nice_to_have_skills"] = [normalize_skill(s) for s in updates["nice_to_have_skills"] if s.strip()]

    if updates:
        await db.jobs.update_one({"_id": ObjectId(job_id)}, {"$set": updates})
    updated = await db.jobs.find_one({"_id": ObjectId(job_id)})
    return {"job": serialize_job(updated)}


@router.delete("/{job_id}")
async def delete_job(
    job_id: str,
    current_user: Dict[str, Any] = Depends(require_roles("recruiter", "admin")),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(job_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    db = get_db()
    existing = await db.jobs.find_one({"_id": ObjectId(job_id)})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    if current_user["role"] != "admin" and existing.get("recruiter_id") != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this listing.")

    await db.jobs.delete_one({"_id": ObjectId(job_id)})
    await db.activity_logs.insert_one(
        {
            "actor_email": current_user["email"],
            "actor_role": current_user["role"],
            "action": "job.deleted",
            "target": existing.get("title", job_id),
            "detail": "Job listing permanently removed.",
            "created_at": datetime.now(timezone.utc),
        }
    )
    return {"deleted": True, "id": job_id}


@router.post("/{job_id}/save")
async def toggle_save_job(
    job_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(job_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    db = get_db()
    job = await db.jobs.find_one({"_id": ObjectId(job_id)})
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    saved = list(current_user.get("saved_jobs") or [])
    if job_id in saved:
        saved.remove(job_id)
        is_saved = False
    else:
        saved.append(job_id)
        is_saved = True

    await db.users.update_one({"_id": ObjectId(current_user["id"])}, {"$set": {"saved_jobs": saved}})
    return {"is_saved": is_saved, "saved_jobs": saved}
