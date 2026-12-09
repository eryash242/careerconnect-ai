from collections import Counter
from datetime import datetime
from typing import Any, Dict, List
from fastapi import APIRouter, Depends

from ..database import get_db
from ..security import require_roles
from ..services.ai_engine import analyze_skill_gap, compute_job_compatibility
from .auth import compute_profile_completion

router = APIRouter(prefix="/api/dashboard", tags=["Dashboards & Analytics"])


@router.get("/public-stats")
async def get_public_platform_stats() -> Dict[str, Any]:
    """Live MongoDB counts for the public landing page."""
    db = get_db()
    active_jobs = await db.jobs.count_documents({"status": "active", "moderation_status": "approved"})
    verified_companies = await db.users.count_documents({"role": "recruiter", "verification_status": "verified"})
    candidates = await db.users.count_documents({"role": "student", "is_active": True})
    applications = await db.applications.count_documents({})
    return {
        "active_jobs": active_jobs,
        "verified_employers": verified_companies,
        "candidates": candidates,
        "applications_processed": applications,
    }


@router.get("/student")
async def get_student_dashboard(
    current_user: Dict[str, Any] = Depends(require_roles("student")),
) -> Dict[str, Any]:
    db = get_db()
    apps = await db.applications.find({"student_id": current_user["id"]}).to_list(length=100)
    interviews = await db.interviews.find({"student_id": current_user["id"]}).to_list(length=50)
    jobs = await db.jobs.find({"status": "active", "moderation_status": "approved"}).to_list(length=80)
    unread_notifs = await db.notifications.count_documents({"user_id": current_user["id"], "is_read": False})

    status_counts = Counter(a.get("status", "applied") for a in apps)
    avg_match = (
        round(sum(a.get("compatibility_score", 0) for a in apps) / len(apps))
        if apps
        else 0
    )

    # Top skill demand across active jobs vs user's skills
    skill_demand = Counter()
    for j in jobs:
        for s in j.get("skills", []):
            skill_demand[s] += 1

    user_skill_set = {s.lower() for s in (current_user.get("skills") or [])}
    skill_radar = []
    for skill_name, demand_count in skill_demand.most_common(6):
        skill_radar.append(
            {
                "skill": skill_name,
                "market_demand": min(100, demand_count * 14 + 30),
                "your_level": 90 if skill_name.lower() in user_skill_set else 25,
            }
        )

    # Application funnel chart data
    pipeline_chart = [
        {"stage": "Applied", "count": status_counts.get("applied", 0)},
        {"stage": "Reviewing", "count": status_counts.get("reviewing", 0)},
        {"stage": "Shortlisted", "count": status_counts.get("shortlisted", 0)},
        {"stage": "Interview", "count": status_counts.get("interview", 0)},
        {"stage": "Offer", "count": status_counts.get("offer", 0)},
    ]

    # Match score trend across recommendations
    top_recs = []
    for j in jobs:
        c = compute_job_compatibility(current_user, j)
        top_recs.append({"role": j["title"][:22], "score": c["score"], "company": j["company"]})
    top_recs.sort(key=lambda x: x["score"], reverse=True)

    gap_summary = analyze_skill_gap(
        current_user.get("skills") or [],
        current_user.get("target_role") or "Full-Stack Engineer",
    )

    return {
        "metrics": {
            "profile_completion": compute_profile_completion(current_user),
            "resume_score": current_user.get("resume_score") or 0,
            "applications_total": len([a for a in apps if a.get("status") != "withdrawn"]),
            "interviews_scheduled": len(interviews),
            "saved_jobs_count": len(current_user.get("saved_jobs") or []),
            "avg_compatibility": avg_match,
            "unread_notifications": unread_notifs,
            "target_readiness": gap_summary["readiness_score"],
        },
        "charts": {
            "pipeline": pipeline_chart,
            "skill_radar": skill_radar,
            "top_role_matches": top_recs[:6],
        },
        "skill_gap_preview": gap_summary,
    }


@router.get("/recruiter")
async def get_recruiter_dashboard(
    current_user: Dict[str, Any] = Depends(require_roles("recruiter", "admin")),
) -> Dict[str, Any]:
    db = get_db()
    job_query = {} if current_user["role"] == "admin" else {"recruiter_id": current_user["id"]}
    app_query = {} if current_user["role"] == "admin" else {"recruiter_id": current_user["id"]}

    jobs = await db.jobs.find(job_query).to_list(length=100)
    apps = await db.applications.find(app_query).to_list(length=250)
    interviews = await db.interviews.find(app_query).to_list(length=100)
    unread_notifs = await db.notifications.count_documents({"user_id": current_user["id"], "is_read": False})

    status_counts = Counter(a.get("status", "applied") for a in apps)
    active_jobs = [j for j in jobs if j.get("status") == "active"]
    avg_score = round(sum(a.get("compatibility_score", 0) for a in apps) / len(apps)) if apps else 0

    funnel_chart = [
        {"stage": "Applied", "candidates": status_counts.get("applied", 0)},
        {"stage": "Reviewing", "candidates": status_counts.get("reviewing", 0)},
        {"stage": "Shortlisted", "candidates": status_counts.get("shortlisted", 0)},
        {"stage": "Interview", "candidates": status_counts.get("interview", 0)},
        {"stage": "Offer", "candidates": status_counts.get("offer", 0)},
    ]

    job_perf_chart = [
        {
            "job": j["title"][:20],
            "applicants": j.get("applicants_count", 0),
            "views": min(600, j.get("views_count", 0)),
        }
        for j in jobs[:6]
    ]

    return {
        "metrics": {
            "active_jobs": len(active_jobs),
            "total_jobs": len(jobs),
            "total_applicants": len(apps),
            "shortlisted_count": status_counts.get("shortlisted", 0) + status_counts.get("interview", 0),
            "interviews_scheduled": len(interviews),
            "offers_extended": status_counts.get("offer", 0),
            "avg_candidate_match": avg_score,
            "verification_status": current_user.get("verification_status", "pending"),
            "unread_notifications": unread_notifs,
        },
        "charts": {
            "hiring_funnel": funnel_chart,
            "job_performance": job_perf_chart,
        },
    }


@router.get("/admin")
async def get_admin_dashboard(
    current_user: Dict[str, Any] = Depends(require_roles("admin")),
) -> Dict[str, Any]:
    db = get_db()
    users = await db.users.find({}).to_list(length=500)
    jobs = await db.jobs.find({}).to_list(length=300)
    apps = await db.applications.find({}).to_list(length=500)
    interviews_count = await db.interviews.count_documents({})
    logs = await db.activity_logs.find({}).sort("created_at", -1).limit(20).to_list(length=20)

    role_counts = Counter(u.get("role", "student") for u in users)
    pending_verifications = sum(
        1 for u in users if u.get("role") == "recruiter" and u.get("verification_status") == "pending"
    )
    pending_jobs = sum(1 for j in jobs if j.get("moderation_status") == "pending")
    flagged_jobs = sum(1 for j in jobs if j.get("moderation_status") == "flagged")

    dept_counts = Counter(j.get("department", "Engineering") for j in jobs)
    dept_chart = [{"department": k, "jobs": v} for k, v in dept_counts.most_common(6)]

    role_distribution = [
        {"name": "Students", "value": role_counts.get("student", 0)},
        {"name": "Recruiters", "value": role_counts.get("recruiter", 0)},
        {"name": "Admins", "value": role_counts.get("admin", 0)},
    ]

    app_status_counts = Counter(a.get("status", "applied") for a in apps)
    app_outcomes = [
        {"status": s.title(), "count": app_status_counts.get(s, 0)}
        for s in ("applied", "reviewing", "shortlisted", "interview", "offer", "rejected")
    ]

    serialized_logs: List[Dict[str, Any]] = []
    for l in logs:
        serialized_logs.append(
            {
                "id": str(l["_id"]),
                "actor_email": l.get("actor_email"),
                "actor_role": l.get("actor_role"),
                "action": l.get("action"),
                "target": l.get("target"),
                "detail": l.get("detail"),
                "created_at": l["created_at"].isoformat() if isinstance(l.get("created_at"), datetime) else l.get("created_at"),
            }
        )

    return {
        "metrics": {
            "total_users": len(users),
            "students_count": role_counts.get("student", 0),
            "recruiters_count": role_counts.get("recruiter", 0),
            "total_jobs": len(jobs),
            "total_applications": len(apps),
            "total_interviews": interviews_count,
            "pending_verifications": pending_verifications,
            "pending_job_moderation": pending_jobs + flagged_jobs,
        },
        "charts": {
            "role_distribution": role_distribution,
            "department_jobs": dept_chart,
            "application_outcomes": app_outcomes,
        },
        "recent_activity": serialized_logs,
    }
