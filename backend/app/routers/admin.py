from datetime import datetime, timezone
from typing import Any, Dict, Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..database import get_db
from ..models.schemas import (
    AdminJobModerationRequest,
    AdminUserUpdateRequest,
    AdminVerificationRequest,
)
from ..security import require_roles, serialize_user

router = APIRouter(prefix="/api/admin", tags=["Admin Governance"])


def _serialize_job(doc: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(doc)
    out["id"] = str(out.pop("_id"))
    if isinstance(out.get("created_at"), datetime):
        out["created_at"] = out["created_at"].isoformat()
    return out


@router.get("/users")
async def list_all_users(
    role: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_roles("admin")),
) -> Dict[str, Any]:
    db = get_db()
    query: Dict[str, Any] = {}
    if role and role != "all":
        query["role"] = role
    if q and q.strip():
        kw = q.strip()
        query["$or"] = [
            {"name": {"$regex": kw, "$options": "i"}},
            {"email": {"$regex": kw, "$options": "i"}},
            {"company_name": {"$regex": kw, "$options": "i"}},
        ]
    docs = await db.users.find(query).sort("created_at", -1).to_list(length=200)
    users = []
    for d in docs:
        u = serialize_user(d)
        if isinstance(u.get("created_at"), datetime):
            u["created_at"] = u["created_at"].isoformat()
        users.append(u)
    return {"users": users}


@router.patch("/users/{user_id}")
async def update_user_account(
    user_id: str,
    payload: AdminUserUpdateRequest,
    current_user: Dict[str, Any] = Depends(require_roles("admin")),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if user_id == current_user["id"] and payload.is_active is False:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Admins cannot suspend themselves.")

    db = get_db()
    target = await db.users.find_one({"_id": ObjectId(user_id)})
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if updates:
        await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": updates})
        await db.activity_logs.insert_one(
            {
                "actor_email": current_user["email"],
                "actor_role": "admin",
                "action": "admin.user_updated",
                "target": target.get("email"),
                "detail": f"Updated account flags: {updates}",
                "created_at": datetime.now(timezone.utc),
            }
        )

    updated = await db.users.find_one({"_id": ObjectId(user_id)})
    u = serialize_user(updated)
    if isinstance(u.get("created_at"), datetime):
        u["created_at"] = u["created_at"].isoformat()
    return {"user": u}


@router.get("/verifications")
async def list_recruiter_verifications(
    current_user: Dict[str, Any] = Depends(require_roles("admin")),
) -> Dict[str, Any]:
    db = get_db()
    docs = await db.users.find({"role": "recruiter"}).sort("created_at", -1).to_list(length=100)
    recruiters = []
    for d in docs:
        u = serialize_user(d)
        if isinstance(u.get("created_at"), datetime):
            u["created_at"] = u["created_at"].isoformat()
        recruiters.append(u)
    return {"recruiters": recruiters}


@router.patch("/verifications/{recruiter_id}")
async def update_recruiter_verification(
    recruiter_id: str,
    payload: AdminVerificationRequest,
    current_user: Dict[str, Any] = Depends(require_roles("admin")),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(recruiter_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recruiter not found.")
    db = get_db()
    rec = await db.users.find_one({"_id": ObjectId(recruiter_id), "role": "recruiter"})
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recruiter not found.")

    now = datetime.now(timezone.utc)
    await db.users.update_one(
        {"_id": ObjectId(recruiter_id)},
        {"$set": {"verification_status": payload.verification_status}},
    )

    if payload.verification_status == "verified":
        # Auto-approve pending jobs by this verified recruiter
        await db.jobs.update_many(
            {"recruiter_id": recruiter_id, "moderation_status": "pending"},
            {"$set": {"moderation_status": "approved"}},
        )

    await db.notifications.insert_one(
        {
            "user_id": recruiter_id,
            "title": f"Recruiter Verification: {payload.verification_status.title()}",
            "message": payload.note or f"Your employer account status was updated to {payload.verification_status}.",
            "type": "moderation",
            "is_read": False,
            "link": "/recruiter",
            "created_at": now,
        }
    )

    await db.activity_logs.insert_one(
        {
            "actor_email": current_user["email"],
            "actor_role": "admin",
            "action": f"recruiter.{payload.verification_status}",
            "target": rec.get("company_name") or rec.get("email"),
            "detail": payload.note or f"Set verification_status={payload.verification_status}",
            "created_at": now,
        }
    )

    updated = await db.users.find_one({"_id": ObjectId(recruiter_id)})
    u = serialize_user(updated)
    if isinstance(u.get("created_at"), datetime):
        u["created_at"] = u["created_at"].isoformat()
    return {"recruiter": u}


@router.get("/jobs")
async def list_jobs_for_moderation(
    current_user: Dict[str, Any] = Depends(require_roles("admin")),
) -> Dict[str, Any]:
    db = get_db()
    docs = await db.jobs.find({}).sort("created_at", -1).to_list(length=200)
    return {"jobs": [_serialize_job(d) for d in docs]}


@router.patch("/jobs/{job_id}/moderate")
async def moderate_job(
    job_id: str,
    payload: AdminJobModerationRequest,
    current_user: Dict[str, Any] = Depends(require_roles("admin")),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(job_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    db = get_db()
    job = await db.jobs.find_one({"_id": ObjectId(job_id)})
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    now = datetime.now(timezone.utc)
    updates: Dict[str, Any] = {"moderation_status": payload.moderation_status}
    if payload.moderation_status in ("flagged", "archived"):
        updates["status"] = "paused"
    elif payload.moderation_status == "approved":
        updates["status"] = "active"

    await db.jobs.update_one({"_id": ObjectId(job_id)}, {"$set": updates})
    await db.activity_logs.insert_one(
        {
            "actor_email": current_user["email"],
            "actor_role": "admin",
            "action": f"job.{payload.moderation_status}",
            "target": f"{job.get('title')} @ {job.get('company')}",
            "detail": payload.note or f"Moderation updated to {payload.moderation_status}.",
            "created_at": now,
        }
    )
    updated = await db.jobs.find_one({"_id": ObjectId(job_id)})
    return {"job": _serialize_job(updated)}
