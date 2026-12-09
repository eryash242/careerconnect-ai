from datetime import datetime, timezone
from typing import Any, Dict, Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status

from ..database import get_db
from ..models.schemas import (
    AssistantChatRequest,
    CompatibilityRequest,
    ResumeAnalyzeTextRequest,
    SkillGapRequest,
)
from ..security import get_current_user
from ..services.ai_engine import (
    analyze_resume,
    analyze_skill_gap,
    compute_job_compatibility,
    extract_text_from_file,
    generate_career_assistant_reply,
)

router = APIRouter(prefix="/api/ai", tags=["AI Intelligence"])


async def _persist_resume_analysis(
    user_id: str,
    resume_text: str,
    analysis: Dict[str, Any],
    filename: Optional[str] = None,
) -> None:
    db = get_db()
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    existing_skills = list(user.get("skills") or []) if user else []
    merged_skills = list(dict.fromkeys(existing_skills + analysis.get("extracted_skills", [])))

    updates: Dict[str, Any] = {
        "resume_text": resume_text,
        "resume_score": analysis["overall_score"],
        "resume_analysis": analysis,
        "skills": merged_skills,
        "resume_updated_at": datetime.now(timezone.utc),
    }
    if filename:
        updates["resume_filename"] = filename

    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": updates})


@router.post("/resume/upload")
async def upload_and_analyze_resume(
    file: UploadFile = File(...),
    target_role: Optional[str] = Form(default=None),
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    allowed = (".pdf", ".docx", ".txt", ".md")
    fname = file.filename or "resume.txt"
    if not fname.lower().endswith(allowed):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported format. Upload PDF, DOCX, or TXT.",
        )

    raw_bytes = await file.read()
    if len(raw_bytes) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume file exceeds 5 MB limit.",
        )

    extracted_text = extract_text_from_file(fname, raw_bytes)
    if len(extracted_text.strip()) < 30:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract readable text from the uploaded file. Try pasting your resume text or uploading a text-based PDF/DOCX.",
        )

    analysis = analyze_resume(extracted_text, target_role or current_user.get("target_role"))
    await _persist_resume_analysis(current_user["id"], extracted_text, analysis, filename=fname)

    return {
        "filename": fname,
        "extracted_text": extracted_text,
        "analysis": analysis,
    }


@router.post("/resume/analyze-text")
async def analyze_resume_text(
    payload: ResumeAnalyzeTextRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    analysis = analyze_resume(
        payload.resume_text,
        payload.target_role or current_user.get("target_role"),
    )
    await _persist_resume_analysis(current_user["id"], payload.resume_text, analysis)
    return {"analysis": analysis}


@router.post("/compatibility")
async def check_job_compatibility(
    payload: CompatibilityRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    if not ObjectId.is_valid(payload.job_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    db = get_db()
    job = await db.jobs.find_one({"_id": ObjectId(payload.job_id)})
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    comp = compute_job_compatibility(current_user, job, payload.resume_text)
    return {
        "job_id": payload.job_id,
        "job_title": job["title"],
        "company": job["company"],
        "compatibility": comp,
    }


@router.post("/skill-gap")
async def run_skill_gap_analysis(
    payload: SkillGapRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    job_doc = None
    if payload.job_id and ObjectId.is_valid(payload.job_id):
        job_doc = await db.jobs.find_one({"_id": ObjectId(payload.job_id)})

    skills = payload.current_skills if payload.current_skills is not None else (current_user.get("skills") or [])
    target = payload.target_role or current_user.get("target_role") or "Full-Stack Engineer"
    result = analyze_skill_gap(skills, target, job_doc)
    return result


@router.get("/recommendations")
async def get_job_recommendations(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    jobs = await db.jobs.find({"status": "active", "moderation_status": "approved"}).to_list(length=80)
    saved_ids = set(current_user.get("saved_jobs") or [])

    applied_ids = set()
    apps = await db.applications.find(
        {"student_id": current_user["id"], "status": {"$ne": "withdrawn"}},
        {"job_id": 1},
    ).to_list(length=100)
    applied_ids = {a["job_id"] for a in apps}

    ranked = []
    for job in jobs:
        comp = compute_job_compatibility(current_user, job)
        jid = str(job["_id"])
        item = {
            "id": jid,
            "title": job["title"],
            "company": job["company"],
            "location": job["location"],
            "work_mode": job["work_mode"],
            "job_type": job["job_type"],
            "experience_level": job["experience_level"],
            "salary_min": job["salary_min"],
            "salary_max": job["salary_max"],
            "currency": job.get("currency", "USD"),
            "department": job.get("department", "Engineering"),
            "description": job["description"],
            "skills": job.get("skills", []),
            "nice_to_have_skills": job.get("nice_to_have_skills", []),
            "requirements": job.get("requirements", []),
            "benefits": job.get("benefits", []),
            "applicants_count": job.get("applicants_count", 0),
            "created_at": job["created_at"].isoformat() if isinstance(job.get("created_at"), datetime) else job.get("created_at"),
            "is_saved": jid in saved_ids,
            "has_applied": jid in applied_ids,
            "compatibility_score": comp["score"],
            "compatibility_verdict": comp["verdict"],
            "matched_skills": comp["matched_skills"],
            "missing_skills": comp["missing_skills"],
            "explanation": comp["explanation"],
            "engine": comp["engine"],
        }
        ranked.append(item)

    ranked.sort(key=lambda r: r["compatibility_score"], reverse=True)
    return {"recommendations": ranked[:8]}


@router.get("/assistant/history")
async def get_assistant_history(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    msgs = await db.chat_messages.find({"user_id": current_user["id"]}).sort("created_at", 1).to_list(length=60)
    history = []
    for m in msgs:
        history.append(
            {
                "id": str(m["_id"]),
                "sender": m["sender"],
                "content": m["content"],
                "suggested_jobs": m.get("suggested_jobs", []),
                "engine": m.get("engine"),
                "created_at": m["created_at"].isoformat() if isinstance(m.get("created_at"), datetime) else m.get("created_at"),
            }
        )
    return {"messages": history}


@router.post("/assistant/chat")
async def chat_with_assistant(
    payload: AssistantChatRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    jobs = await db.jobs.find({"status": "active", "moderation_status": "approved"}).to_list(length=50)
    apps = await db.applications.find({"student_id": current_user["id"]}).to_list(length=50)
    context_job = None
    if payload.context_job_id and ObjectId.is_valid(payload.context_job_id):
        context_job = await db.jobs.find_one({"_id": ObjectId(payload.context_job_id)})

    now = datetime.now(timezone.utc)
    user_msg = {
        "user_id": current_user["id"],
        "sender": "user",
        "content": payload.message.strip(),
        "created_at": now,
    }
    await db.chat_messages.insert_one(user_msg)

    ai_resp = generate_career_assistant_reply(
        current_user, payload.message.strip(), jobs, apps, context_job
    )
    bot_msg = {
        "user_id": current_user["id"],
        "sender": "assistant",
        "content": ai_resp["reply"],
        "suggested_jobs": ai_resp["suggested_jobs"],
        "engine": ai_resp["engine"],
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.chat_messages.insert_one(bot_msg)
    return {
        "id": str(res.inserted_id),
        "sender": "assistant",
        "content": ai_resp["reply"],
        "suggested_jobs": ai_resp["suggested_jobs"],
        "engine": ai_resp["engine"],
        "created_at": bot_msg["created_at"].isoformat(),
    }


@router.delete("/assistant/history")
async def clear_assistant_history(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    await db.chat_messages.delete_many({"user_id": current_user["id"]})
    return {"cleared": True}
