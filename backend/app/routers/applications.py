from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..database import get_db
from ..models.schemas import (
    ApplicationCreateRequest,
    ApplicationStatusUpdateRequest,
    InterviewScheduleRequest,
)
from ..security import get_current_user, require_roles, serialize_user
from ..services.ai_engine import compute_job_compatibility

router = APIRouter(prefix="/api/applications", tags=["Applications & Interviews"])


def _serialize_doc(doc: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(doc)
    out["id"] = str(out.pop("_id"))
    for key in ("created_at", "updated_at"):
        if isinstance(out.get(key), datetime):
            out[key] = out[key].isoformat()
    return out


@router.post("", status_code=status.HTTP_201_CREATED)
async def apply_to_job(
    payload: ApplicationCreateRequest,
    current_user: Dict[str, Any] = Depends(require_roles("student")),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(payload.job_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    db = get_db()
    job = await db.jobs.find_one({"_id": ObjectId(payload.job_id), "status": "active"})
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active job listing not found.")

    existing = await db.applications.find_one(
        {"job_id": payload.job_id, "student_id": current_user["id"]}
    )
    if existing and existing.get("status") != "withdrawn":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already applied to this role.",
        )

    comp = compute_job_compatibility(current_user, job)
    now = datetime.now(timezone.utc)

    if existing and existing.get("status") == "withdrawn":
        await db.applications.update_one(
            {"_id": existing["_id"]},
            {
                "$set": {
                    "status": "applied",
                    "cover_note": payload.cover_note.strip(),
                    "compatibility_score": comp["score"],
                    "matched_skills": comp["matched_skills"],
                    "missing_skills": comp["missing_skills"],
                    "updated_at": now,
                }
            },
        )
        app_doc = await db.applications.find_one({"_id": existing["_id"]})
    else:
        app_doc = {
            "job_id": payload.job_id,
            "job_title": job["title"],
            "company": job["company"],
            "student_id": current_user["id"],
            "student_name": current_user["name"],
            "student_email": current_user["email"],
            "student_headline": current_user.get("headline", ""),
            "student_skills": current_user.get("skills", []),
            "recruiter_id": job["recruiter_id"],
            "status": "applied",
            "compatibility_score": comp["score"],
            "matched_skills": comp["matched_skills"],
            "missing_skills": comp["missing_skills"],
            "cover_note": payload.cover_note.strip(),
            "recruiter_note": "",
            "created_at": now,
            "updated_at": now,
        }
        res = await db.applications.insert_one(app_doc)
        app_doc["_id"] = res.inserted_id
        await db.jobs.update_one({"_id": ObjectId(payload.job_id)}, {"$inc": {"applicants_count": 1}})

    await db.notifications.insert_one(
        {
            "user_id": job["recruiter_id"],
            "title": f"New Applicant: {job['title']}",
            "message": f"{current_user['name']} ({comp['score']}% match) applied for {job['title']}.",
            "type": "application",
            "is_read": False,
            "link": "/recruiter?tab=applicants",
            "created_at": now,
        }
    )

    return {"application": _serialize_doc(app_doc), "compatibility": comp}


@router.get("/mine")
async def get_my_applications(
    current_user: Dict[str, Any] = Depends(require_roles("student")),
) -> Dict[str, Any]:
    db = get_db()
    apps = await db.applications.find({"student_id": current_user["id"]}).sort("updated_at", -1).to_list(length=100)
    interviews = await db.interviews.find({"student_id": current_user["id"]}).sort("scheduled_at", 1).to_list(length=50)
    interview_map = {iv["application_id"]: _serialize_doc(iv) for iv in interviews}

    result = []
    for doc in apps:
        item = _serialize_doc(doc)
        item["interview"] = interview_map.get(item["id"])
        result.append(item)
    return {"applications": result, "interviews": [_serialize_doc(iv) for iv in interviews]}


@router.get("/recruiter")
async def get_recruiter_applications(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    job_id: Optional[str] = Query(default=None),
    min_score: Optional[int] = Query(default=None, ge=0, le=100),
    current_user: Dict[str, Any] = Depends(require_roles("recruiter", "admin")),
) -> Dict[str, Any]:
    db = get_db()
    query: Dict[str, Any] = {} if current_user["role"] == "admin" else {"recruiter_id": current_user["id"]}
    if status_filter and status_filter != "all":
        query["status"] = status_filter
    if job_id and job_id != "all":
        query["job_id"] = job_id
    if min_score is not None and min_score > 0:
        query["compatibility_score"] = {"$gte": min_score}

    apps = await db.applications.find(query).sort("compatibility_score", -1).to_list(length=200)
    iv_query = {} if current_user["role"] == "admin" else {"recruiter_id": current_user["id"]}
    interviews = await db.interviews.find(iv_query).sort("scheduled_at", 1).to_list(length=100)
    iv_map = {iv["application_id"]: _serialize_doc(iv) for iv in interviews}

    result = []
    for doc in apps:
        item = _serialize_doc(doc)
        item["interview"] = iv_map.get(item["id"])
        result.append(item)
    return {"applications": result, "interviews": [_serialize_doc(iv) for iv in interviews]}


@router.patch("/{application_id}/status")
async def update_application_status(
    application_id: str,
    payload: ApplicationStatusUpdateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(application_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")
    db = get_db()
    app_doc = await db.applications.find_one({"_id": ObjectId(application_id)})
    if not app_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    if current_user["role"] == "student":
        if app_doc["student_id"] != current_user["id"] or payload.status != "withdrawn":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Students can only withdraw their own application.")
    elif current_user["role"] == "recruiter" and app_doc["recruiter_id"] != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to update this application.")

    now = datetime.now(timezone.utc)
    updates: Dict[str, Any] = {"status": payload.status, "updated_at": now}
    if payload.recruiter_note is not None:
        updates["recruiter_note"] = payload.recruiter_note.strip()

    await db.applications.update_one({"_id": ObjectId(application_id)}, {"$set": updates})
    updated = await db.applications.find_one({"_id": ObjectId(application_id)})

    if current_user["role"] in ("recruiter", "admin"):
        await db.notifications.insert_one(
            {
                "user_id": app_doc["student_id"],
                "title": f"Application Update: {app_doc['company']}",
                "message": f"Your application for {app_doc['job_title']} moved to '{payload.status.title()}'.",
                "type": "application",
                "is_read": False,
                "link": "/student?tab=applications",
                "created_at": now,
            }
        )

    return {"application": _serialize_doc(updated)}


@router.post("/interviews", status_code=status.HTTP_201_CREATED)
async def schedule_interview(
    payload: InterviewScheduleRequest,
    current_user: Dict[str, Any] = Depends(require_roles("recruiter", "admin")),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(payload.application_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")
    db = get_db()
    app_doc = await db.applications.find_one({"_id": ObjectId(payload.application_id)})
    if not app_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")
    if current_user["role"] == "recruiter" and app_doc["recruiter_id"] != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this application.")

    now = datetime.now(timezone.utc)
    iv_doc = {
        "application_id": payload.application_id,
        "job_id": app_doc["job_id"],
        "job_title": app_doc["job_title"],
        "company": app_doc["company"],
        "student_id": app_doc["student_id"],
        "student_name": app_doc["student_name"],
        "recruiter_id": app_doc["recruiter_id"],
        "recruiter_name": current_user["name"],
        "scheduled_at": payload.scheduled_at,
        "duration_minutes": payload.duration_minutes,
        "interview_type": payload.interview_type,
        "meeting_link": payload.meeting_link.strip(),
        "notes": payload.notes.strip(),
        "status": "scheduled",
        "created_at": now,
    }
    res = await db.interviews.insert_one(iv_doc)
    iv_doc["_id"] = res.inserted_id

    await db.applications.update_one(
        {"_id": ObjectId(payload.application_id)},
        {"$set": {"status": "interview", "updated_at": now}},
    )

    await db.notifications.insert_one(
        {
            "user_id": app_doc["student_id"],
            "title": f"Interview Scheduled: {app_doc['company']}",
            "message": f"{current_user['name']} scheduled a {payload.duration_minutes}m {payload.interview_type.replace('_', ' ')} interview for {app_doc['job_title']}.",
            "type": "interview",
            "is_read": False,
            "link": "/student?tab=applications",
            "created_at": now,
        }
    )

    await db.activity_logs.insert_one(
        {
            "actor_email": current_user["email"],
            "actor_role": current_user["role"],
            "action": "interview.scheduled",
            "target": f"{app_doc['student_name']} — {app_doc['job_title']}",
            "detail": f"Scheduled {payload.interview_type} interview for {payload.scheduled_at}.",
            "created_at": now,
        }
    )

    return {"interview": _serialize_doc(iv_doc)}


@router.get("/candidates/search")
async def search_candidates(
    q: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    job_id: Optional[str] = Query(default=None),
    min_score: Optional[int] = Query(default=None, ge=0, le=100),
    current_user: Dict[str, Any] = Depends(require_roles("recruiter", "admin")),
) -> Dict[str, Any]:
    """Search active student talent profiles with optional AI job compatibility ranking."""
    db = get_db()
    query: Dict[str, Any] = {"role": "student", "is_active": True}
    if skill:
        query["skills"] = {"$regex": skill.strip(), "$options": "i"}
    if q and q.strip():
        kw = q.strip()
        query["$or"] = [
            {"name": {"$regex": kw, "$options": "i"}},
            {"headline": {"$regex": kw, "$options": "i"}},
            {"bio": {"$regex": kw, "$options": "i"}},
            {"skills": {"$regex": kw, "$options": "i"}},
            {"target_role": {"$regex": kw, "$options": "i"}},
        ]

    students = await db.users.find(query).to_list(length=80)
    target_job = None
    if job_id and ObjectId.is_valid(job_id):
        target_job = await db.jobs.find_one({"_id": ObjectId(job_id)})

    candidates: List[Dict[str, Any]] = []
    for stu in students:
        s_out = serialize_user(stu)
        if min_score and (s_out.get("resume_score") or 0) < min_score:
            continue
        if target_job:
            comp = compute_job_compatibility(s_out, target_job)
            s_out["job_match_score"] = comp["score"]
            s_out["job_match_verdict"] = comp["verdict"]
            s_out["matched_skills"] = comp["matched_skills"]
            s_out["missing_skills"] = comp["missing_skills"]
        candidates.append(s_out)

    if target_job:
        candidates.sort(key=lambda c: c.get("job_match_score", 0), reverse=True)
    else:
        candidates.sort(key=lambda c: c.get("resume_score") or 0, reverse=True)

    return {"candidates": candidates, "total": len(candidates)}
