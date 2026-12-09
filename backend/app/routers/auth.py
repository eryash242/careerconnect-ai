from datetime import datetime, timezone
from typing import Any, Dict
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status

from ..database import get_db
from ..models.schemas import LoginRequest, ProfileUpdateRequest, RegisterRequest
from ..security import (
    create_access_token,
    get_current_user,
    hash_password,
    serialize_user,
    verify_password,
)
from ..services.ai_engine import normalize_skill

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def compute_profile_completion(user: Dict[str, Any]) -> int:
    """Compute realistic profile completion percentage from stored user fields."""
    role = user.get("role", "student")
    if role == "recruiter":
        checks = [
            bool(user.get("name")),
            bool(user.get("company_name")),
            bool(user.get("headline")),
            bool(user.get("bio")),
            bool(user.get("location")),
            bool(user.get("company_website")),
            user.get("verification_status") == "verified",
        ]
    else:
        checks = [
            bool(user.get("name")),
            bool(user.get("headline")),
            bool(user.get("bio")),
            bool(user.get("location")),
            len(user.get("skills") or []) >= 3,
            bool(user.get("education")),
            bool(user.get("target_role")),
            bool(user.get("resume_text")),
            bool(user.get("github_url") or user.get("linkedin_url") or user.get("portfolio_url")),
        ]
    return round((sum(1 for c in checks if c) / len(checks)) * 100)


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest) -> Dict[str, Any]:
    db = get_db()
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = datetime.now(timezone.utc)
    doc: Dict[str, Any] = {
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "is_active": True,
        "verification_status": "pending" if payload.role == "recruiter" else "verified",
        "headline": payload.headline or (
            f"Talent Lead @ {payload.company_name}" if payload.role == "recruiter" and payload.company_name else "Aspiring Tech Builder"
        ),
        "bio": "",
        "location": "Remote",
        "skills": [],
        "experience_years": 0.0,
        "education": "",
        "preferred_work_mode": "remote",
        "target_role": "Full-Stack Engineer" if payload.role == "student" else "",
        "company_name": payload.company_name.strip() if payload.company_name else "",
        "saved_jobs": [],
        "created_at": now,
    }
    res = await db.users.insert_one(doc)
    doc["_id"] = res.inserted_id

    await db.activity_logs.insert_one(
        {
            "actor_email": email,
            "actor_role": payload.role,
            "action": "user.registered",
            "target": payload.name.strip(),
            "detail": f"New {payload.role} account created.",
            "created_at": now,
        }
    )

    if payload.role == "recruiter":
        admins = await db.users.find({"role": "admin"}).to_list(length=10)
        for admin in admins:
            await db.notifications.insert_one(
                {
                    "user_id": str(admin["_id"]),
                    "title": "New Recruiter Verification Needed",
                    "message": f"{payload.name} ({payload.company_name or 'Company pending'}) registered and awaits verification.",
                    "type": "moderation",
                    "is_read": False,
                    "link": "/admin?tab=verifications",
                    "created_at": now,
                }
            )

    user_out = serialize_user(doc)
    user_out["profile_completion"] = compute_profile_completion(user_out)
    token = create_access_token(user_out["id"], user_out["role"], user_out["email"])
    return {"access_token": token, "token_type": "bearer", "user": user_out}


@router.post("/login")
async def login(payload: LoginRequest) -> Dict[str, Any]:
    db = get_db()
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been suspended by an administrator.",
        )

    user_out = serialize_user(user)
    user_out["profile_completion"] = compute_profile_completion(user_out)
    token = create_access_token(user_out["id"], user_out["role"], user_out["email"])
    return {"access_token": token, "token_type": "bearer", "user": user_out}


@router.get("/me")
async def get_me(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    user_out = dict(current_user)
    user_out["profile_completion"] = compute_profile_completion(user_out)
    return {"user": user_out}


@router.put("/profile")
async def update_profile(
    payload: ProfileUpdateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "skills" in updates:
        deduped = []
        seen = set()
        for raw in updates["skills"]:
            norm = normalize_skill(raw)
            if norm and norm.lower() not in seen:
                seen.add(norm.lower())
                deduped.append(norm)
        updates["skills"] = deduped

    if updates:
        await db.users.update_one(
            {"_id": ObjectId(current_user["id"])},
            {"$set": updates},
        )

    updated = await db.users.find_one({"_id": ObjectId(current_user["id"])})
    user_out = serialize_user(updated)
    user_out["profile_completion"] = compute_profile_completion(user_out)
    return {"user": user_out}
