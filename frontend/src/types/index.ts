export type UserRole = "student" | "recruiter" | "admin";
export type WorkMode = "remote" | "hybrid" | "onsite";
export type JobType = "full-time" | "internship" | "contract" | "part-time";
export type ExperienceLevel = "entry" | "mid" | "senior" | "lead";
export type ApplicationStatus =
  | "applied"
  | "reviewing"
  | "shortlisted"
  | "interview"
  | "offer"
  | "rejected"
  | "withdrawn";

export interface EngineMetadata {
  ai_mode: "gemini-ai" | "rule-based-nlp";
  model: string;
  is_external_ai: boolean;
  engine_note: string;
}

export interface ResumeAnalysis {
  overall_score: number;
  sub_scores: {
    impact_metrics: number;
    skill_depth: number;
    structure_ats: number;
    clarity_action: number;
  };
  summary: string;
  word_count: number;
  extracted_skills: string[];
  skills_by_category: Record<string, string[]>;
  detected_sections: string[];
  missing_sections: string[];
  contact: {
    email?: string | null;
    phone?: string | null;
    github?: string | null;
    linkedin?: string | null;
  };
  quantified_metrics_count: number;
  action_verbs_found: string[];
  strengths: string[];
  improvements: string[];
  role_fit_notes?: string;
  engine: EngineMetadata;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  verification_status: "verified" | "pending" | "rejected";
  headline?: string;
  bio?: string;
  location?: string;
  skills: string[];
  experience_years?: number;
  education?: string;
  preferred_work_mode?: WorkMode;
  target_role?: string;
  portfolio_url?: string;
  github_url?: string;
  linkedin_url?: string;
  company_name?: string;
  company_website?: string;
  company_size?: string;
  resume_score?: number;
  resume_filename?: string;
  resume_text?: string;
  resume_analysis?: ResumeAnalysis;
  saved_jobs?: string[];
  profile_completion?: number;
  created_at?: string;
  // Recruiter search enrichment
  job_match_score?: number;
  job_match_verdict?: string;
  matched_skills?: string[];
  missing_skills?: string[];
}

export interface CompatibilityResult {
  score: number;
  verdict: string;
  matched_skills: string[];
  missing_skills: string[];
  bonus_skills: string[];
  breakdown: {
    core_skills_pct: number;
    semantic_alignment_pct: number;
    experience_fit_pct: number;
    work_mode_fit_pct: number;
  };
  explanation: string;
  engine: EngineMetadata;
}

export interface Job {
  id: string;
  recruiter_id: string;
  recruiter_name: string;
  title: string;
  company: string;
  location: string;
  work_mode: WorkMode;
  job_type: JobType;
  experience_level: ExperienceLevel;
  salary_min: number;
  salary_max: number;
  currency: string;
  department: string;
  description: string;
  requirements: string[];
  skills: string[];
  nice_to_have_skills: string[];
  benefits: string[];
  status: "active" | "paused" | "closed";
  moderation_status: "approved" | "pending" | "flagged" | "archived";
  applicants_count: number;
  views_count: number;
  created_at: string;
  is_saved?: boolean;
  has_applied?: boolean;
  compatibility_score?: number | null;
  compatibility_verdict?: string;
  matched_skills?: string[];
  missing_skills?: string[];
  explanation?: string;
  compatibility?: CompatibilityResult;
  engine?: EngineMetadata;
}

export interface Interview {
  id: string;
  application_id: string;
  job_id: string;
  job_title: string;
  company: string;
  student_id: string;
  student_name: string;
  recruiter_id: string;
  recruiter_name: string;
  scheduled_at: string;
  duration_minutes: number;
  interview_type: "technical" | "behavioral" | "system_design" | "hr_screen";
  meeting_link: string;
  notes: string;
  status: string;
}

export interface Application {
  id: string;
  job_id: string;
  job_title: string;
  company: string;
  student_id: string;
  student_name: string;
  student_email: string;
  student_headline?: string;
  student_skills: string[];
  recruiter_id: string;
  status: ApplicationStatus;
  compatibility_score: number;
  matched_skills: string[];
  missing_skills: string[];
  cover_note: string;
  recruiter_note?: string;
  created_at: string;
  updated_at: string;
  interview?: Interview | null;
}

export interface SkillGapResult {
  target_role: string;
  salary_benchmark: string;
  readiness_score: number;
  matched_skills: string[];
  missing_skills: string[];
  bonus_matched: string[];
  bonus_missing: string[];
  roadmap: {
    priority: number;
    skill: string;
    tier: string;
    estimated_hours: number;
    action_plan: string;
  }[];
  coach_summary: string;
  available_roles: string[];
  engine: EngineMetadata;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  content: string;
  suggested_jobs?: {
    id: string;
    title: string;
    company: string;
    match_score: number;
  }[];
  engine?: EngineMetadata;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  link?: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_email: string;
  actor_role: string;
  action: string;
  target: string;
  detail: string;
  created_at: string;
}
