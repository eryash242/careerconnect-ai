from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field

UserRole = Literal["student", "recruiter", "admin"]
WorkMode = Literal["remote", "hybrid", "onsite"]
JobType = Literal["full-time", "internship", "contract", "part-time"]
ExperienceLevel = Literal["entry", "mid", "senior", "lead"]
ApplicationStatus = Literal[
    "applied", "reviewing", "shortlisted", "interview", "offer", "rejected", "withdrawn"
]


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    role: Literal["student", "recruiter"] = "student"
    company_name: Optional[str] = Field(default=None, max_length=120)
    headline: Optional[str] = Field(default=None, max_length=140)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=80)
    headline: Optional[str] = Field(default=None, max_length=140)
    bio: Optional[str] = Field(default=None, max_length=1500)
    location: Optional[str] = Field(default=None, max_length=120)
    skills: Optional[List[str]] = None
    experience_years: Optional[float] = Field(default=None, ge=0, le=50)
    education: Optional[str] = Field(default=None, max_length=240)
    preferred_work_mode: Optional[WorkMode] = None
    target_role: Optional[str] = Field(default=None, max_length=120)
    portfolio_url: Optional[str] = Field(default=None, max_length=300)
    github_url: Optional[str] = Field(default=None, max_length=300)
    linkedin_url: Optional[str] = Field(default=None, max_length=300)
    company_name: Optional[str] = Field(default=None, max_length=120)
    company_website: Optional[str] = Field(default=None, max_length=300)
    company_size: Optional[str] = Field(default=None, max_length=60)


class JobCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=140)
    company: str = Field(..., min_length=2, max_length=120)
    location: str = Field(..., min_length=2, max_length=120)
    work_mode: WorkMode = "remote"
    job_type: JobType = "full-time"
    experience_level: ExperienceLevel = "entry"
    salary_min: int = Field(..., ge=0, le=1000000)
    salary_max: int = Field(..., ge=0, le=1500000)
    currency: str = Field(default="USD", max_length=8)
    department: str = Field(default="Engineering", max_length=80)
    description: str = Field(..., min_length=30, max_length=6000)
    requirements: List[str] = Field(default_factory=list)
    skills: List[str] = Field(default_factory=list)
    nice_to_have_skills: List[str] = Field(default_factory=list)
    benefits: List[str] = Field(default_factory=list)


class JobUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=140)
    location: Optional[str] = Field(default=None, min_length=2, max_length=120)
    work_mode: Optional[WorkMode] = None
    job_type: Optional[JobType] = None
    experience_level: Optional[ExperienceLevel] = None
    salary_min: Optional[int] = Field(default=None, ge=0)
    salary_max: Optional[int] = Field(default=None, ge=0)
    description: Optional[str] = Field(default=None, min_length=30)
    requirements: Optional[List[str]] = None
    skills: Optional[List[str]] = None
    nice_to_have_skills: Optional[List[str]] = None
    status: Optional[Literal["active", "paused", "closed"]] = None


class ApplicationCreateRequest(BaseModel):
    job_id: str
    cover_note: str = Field(default="", max_length=2500)


class ApplicationStatusUpdateRequest(BaseModel):
    status: ApplicationStatus
    recruiter_note: Optional[str] = Field(default=None, max_length=1000)


class InterviewScheduleRequest(BaseModel):
    application_id: str
    scheduled_at: str = Field(..., description="ISO-8601 datetime string")
    duration_minutes: int = Field(default=45, ge=15, le=240)
    interview_type: Literal["technical", "behavioral", "system_design", "hr_screen"] = "technical"
    meeting_link: str = Field(default="https://meet.careerconnect.ai/room", max_length=300)
    notes: str = Field(default="", max_length=1000)


class ResumeAnalyzeTextRequest(BaseModel):
    resume_text: str = Field(..., min_length=40, max_length=30000)
    target_role: Optional[str] = Field(default=None, max_length=120)


class CompatibilityRequest(BaseModel):
    job_id: str
    resume_text: Optional[str] = Field(default=None, max_length=30000)


class SkillGapRequest(BaseModel):
    target_role: Optional[str] = Field(default=None, max_length=120)
    job_id: Optional[str] = None
    current_skills: Optional[List[str]] = None


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=3000)
    context_job_id: Optional[str] = None


class AdminUserUpdateRequest(BaseModel):
    is_active: Optional[bool] = None
    role: Optional[UserRole] = None


class AdminVerificationRequest(BaseModel):
    verification_status: Literal["verified", "pending", "rejected"]
    note: Optional[str] = Field(default=None, max_length=400)


class AdminJobModerationRequest(BaseModel):
    moderation_status: Literal["approved", "pending", "flagged", "archived"]
    note: Optional[str] = Field(default=None, max_length=400)


class EngineMetadata(BaseModel):
    ai_mode: Literal["gemini-ai", "rule-based-nlp"]
    model: str
    is_external_ai: bool
    engine_note: str


class GenericResponse(BaseModel):
    status: str = "ok"
    data: Optional[Dict[str, Any]] = None
