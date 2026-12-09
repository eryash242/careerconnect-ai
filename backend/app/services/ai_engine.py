import io
import json
import re
from typing import Any, Dict, List, Optional, Tuple

from pypdf import PdfReader
from docx import Document as DocxDocument
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from ..config import get_settings

# Canonical skill catalog mapped to category & lowercase match aliases
SKILL_CATALOG: Dict[str, Tuple[str, List[str]]] = {
    # Languages
    "Python": ("Languages", ["python", "py"]),
    "TypeScript": ("Languages", ["typescript", "ts"]),
    "JavaScript": ("Languages", ["javascript", "js", "ecmascript", "es6"]),
    "Go": ("Languages", ["golang", "go language"]),
    "Rust": ("Languages", ["rust"]),
    "Java": ("Languages", ["java"]),
    "C++": ("Languages", ["c++", "cpp"]),
    "SQL": ("Languages", ["sql", "t-sql", "pl/sql"]),
    # Frontend
    "React": ("Frontend", ["react", "reactjs", "react.js"]),
    "Next.js": ("Frontend", ["next.js", "nextjs"]),
    "Tailwind CSS": ("Frontend", ["tailwind", "tailwindcss", "tailwind css"]),
    "HTML5": ("Frontend", ["html", "html5"]),
    "CSS3": ("Frontend", ["css", "css3"]),
    "Framer Motion": ("Frontend", ["framer motion", "framer-motion"]),
    "Three.js": ("Frontend", ["three.js", "threejs", "react three fiber", "webgl"]),
    "Vue.js": ("Frontend", ["vue", "vue.js", "vuejs"]),
    "GraphQL": ("Frontend", ["graphql", "apollo"]),
    "Redux": ("Frontend", ["redux", "zustand"]),
    # Backend
    "FastAPI": ("Backend", ["fastapi"]),
    "Node.js": ("Backend", ["node.js", "nodejs", "node"]),
    "Express": ("Backend", ["express", "expressjs", "express.js"]),
    "Django": ("Backend", ["django"]),
    "Flask": ("Backend", ["flask"]),
    "Spring Boot": ("Backend", ["spring boot", "spring"]),
    "REST APIs": ("Backend", ["rest", "restful", "rest api", "rest apis"]),
    "Microservices": ("Backend", ["microservices", "microservice"]),
    "WebSockets": ("Backend", ["websocket", "websockets", "socket.io"]),
    "gRPC": ("Backend", ["grpc"]),
    # Databases
    "MongoDB": ("Databases", ["mongodb", "mongo", "mongoose", "motor", "pymongo"]),
    "PostgreSQL": ("Databases", ["postgresql", "postgres", "psql"]),
    "Redis": ("Databases", ["redis"]),
    "Elasticsearch": ("Databases", ["elasticsearch", "opensearch"]),
    "MySQL": ("Databases", ["mysql"]),
    "Vector Databases": ("Databases", ["pinecone", "qdrant", "weaviate", "milvus", "chromadb", "pgvector", "vector db"]),
    # AI / ML / Data
    "Machine Learning": ("AI & Data", ["machine learning", "ml"]),
    "Deep Learning": ("AI & Data", ["deep learning", "neural networks"]),
    "PyTorch": ("AI & Data", ["pytorch", "torch"]),
    "TensorFlow": ("AI & Data", ["tensorflow", "keras"]),
    "Scikit-Learn": ("AI & Data", ["scikit-learn", "sklearn"]),
    "LLMs": ("AI & Data", ["llm", "llms", "large language models", "generative ai", "genai", "openai", "gemini"]),
    "RAG": ("AI & Data", ["rag", "retrieval augmented generation", "langchain", "llamaindex"]),
    "NLP": ("AI & Data", ["nlp", "natural language processing", "transformers", "huggingface"]),
    "Computer Vision": ("AI & Data", ["computer vision", "opencv", "yolo"]),
    "Pandas": ("AI & Data", ["pandas", "numpy"]),
    "Apache Spark": ("AI & Data", ["spark", "pyspark"]),
    "Data Visualization": ("AI & Data", ["recharts", "plotly", "tableau", "power bi", "d3.js"]),
    # Cloud & DevOps
    "AWS": ("Cloud & DevOps", ["aws", "amazon web services", "ec2", "s3", "lambda"]),
    "GCP": ("Cloud & DevOps", ["gcp", "google cloud"]),
    "Azure": ("Cloud & DevOps", ["azure"]),
    "Docker": ("Cloud & DevOps", ["docker", "containerization"]),
    "Kubernetes": ("Cloud & DevOps", ["kubernetes", "k8s", "helm"]),
    "CI/CD": ("Cloud & DevOps", ["ci/cd", "github actions", "gitlab ci", "jenkins"]),
    "Terraform": ("Cloud & DevOps", ["terraform", "iac"]),
    "Linux": ("Cloud & DevOps", ["linux", "bash", "shell"]),
    # Security & Product
    "JWT & OAuth2": ("Security & Auth", ["jwt", "oauth", "oauth2", "oidc", "sso", "rbac"]),
    "System Design": ("Architecture", ["system design", "distributed systems", "scalability", "high availability"]),
    "Testing": ("Quality", ["pytest", "jest", "vitest", "playwright", "cypress", "unit testing"]),
    "Git": ("Collaboration", ["git", "github", "gitlab"]),
    "Figma": ("Design & Product", ["figma", "ui/ux", "design systems"]),
    "Product Strategy": ("Design & Product", ["product management", "roadmapping", "a/b testing", "agile", "scrum"]),
}

ROLE_SKILL_BENCHMARKS: Dict[str, Dict[str, Any]] = {
    "AI / ML Engineer": {
        "core": ["Python", "PyTorch", "Machine Learning", "LLMs", "RAG", "FastAPI", "Vector Databases", "Docker"],
        "bonus": ["Kubernetes", "AWS", "NLP", "Scikit-Learn", "MongoDB"],
        "avg_salary": "$145k - $195k",
    },
    "Full-Stack Engineer": {
        "core": ["TypeScript", "React", "Next.js", "Tailwind CSS", "Node.js", "Python", "FastAPI", "MongoDB", "PostgreSQL"],
        "bonus": ["Docker", "CI/CD", "AWS", "JWT & OAuth2", "Testing"],
        "avg_salary": "$125k - $175k",
    },
    "Backend & Distributed Systems Engineer": {
        "core": ["Python", "Go", "FastAPI", "PostgreSQL", "MongoDB", "Redis", "Docker", "Kubernetes", "System Design"],
        "bonus": ["gRPC", "AWS", "CI/CD", "Microservices", "Testing"],
        "avg_salary": "$135k - $185k",
    },
    "Frontend & Design Engineer": {
        "core": ["TypeScript", "React", "Next.js", "Tailwind CSS", "Framer Motion", "HTML5", "CSS3", "Figma"],
        "bonus": ["Three.js", "GraphQL", "Testing", "Data Visualization"],
        "avg_salary": "$120k - $165k",
    },
    "Data Scientist": {
        "core": ["Python", "SQL", "Pandas", "Scikit-Learn", "Machine Learning", "Data Visualization", "Deep Learning"],
        "bonus": ["Apache Spark", "PyTorch", "AWS", "NLP"],
        "avg_salary": "$130k - $175k",
    },
    "Cloud & DevOps Engineer": {
        "core": ["AWS", "Docker", "Kubernetes", "Terraform", "CI/CD", "Linux", "Python"],
        "bonus": ["GCP", "Go", "System Design", "JWT & OAuth2"],
        "avg_salary": "$130k - $180k",
    },
    "Product Manager": {
        "core": ["Product Strategy", "SQL", "Data Visualization", "Figma", "REST APIs"],
        "bonus": ["LLMs", "Python", "System Design"],
        "avg_salary": "$130k - $175k",
    },
}

ACTION_VERBS = {
    "architected", "accelerated", "automated", "built", "created", "delivered",
    "designed", "developed", "drove", "engineered", "established", "executed",
    "improved", "implemented", "launched", "led", "migrated", "optimized",
    "orchestrated", "reduced", "scaled", "shipped", "spearheaded", "streamlined",
}

SKILL_LEARNING_RESOURCES: Dict[str, Tuple[int, str]] = {
    "Python": (16, "Build an async REST service with typed Pydantic models and pytest coverage."),
    "TypeScript": (14, "Convert a multi-page React app to strict TypeScript with discriminated unions."),
    "React": (18, "Build an accessible dashboard with custom hooks, optimistic updates, and state caching."),
    "Next.js": (14, "Ship an SSR + Server Actions portfolio app with edge caching."),
    "FastAPI": (12, "Create a JWT-authenticated API with MongoDB/PostgreSQL and OpenAPI docs."),
    "MongoDB": (10, "Design compound indexes, aggregation pipelines, and schema validation."),
    "PostgreSQL": (12, "Practice query optimization with EXPLAIN ANALYZE, CTEs, and indexing."),
    "Docker": (8, "Multi-stage containerize a frontend + backend stack with Compose."),
    "Kubernetes": (18, "Deploy a stateless API with health probes, HPA autoscaling, and ingress."),
    "LLMs": (16, "Implement structured JSON extraction, prompt evals, and fallback orchestration."),
    "RAG": (14, "Build a hybrid BM25 + vector retrieval pipeline with citation grounding."),
    "PyTorch": (22, "Fine-tune a transformer classifier and benchmark precision/recall."),
    "AWS": (18, "Deploy containerized workloads on ECS/Lambda with S3, IAM least privilege, and CloudWatch."),
    "System Design": (20, "Practice rate limiters, distributed queues, caching layers, and sharding trade-offs."),
    "Tailwind CSS": (8, "Construct a responsive dark-mode token system with fluid typography."),
    "Framer Motion": (6, "Add layout transitions, reduced-motion guards, and accessible micro-interactions."),
    "CI/CD": (8, "Automate lint, typecheck, unit tests, and Docker build checks in GitHub Actions."),
    "Testing": (10, "Write API integration tests and critical-flow Playwright specs."),
}


def _rule_engine_meta() -> Dict[str, Any]:
    return {
        "ai_mode": "rule-based-nlp",
        "model": "tfidf-skill-graph-v1",
        "is_external_ai": False,
        "engine_note": "Rule-Based NLP & TF-IDF Engine active (configure GEMINI_API_KEY in backend/.env to enable Gemini 3.8 Flash LLM).",
    }


def _gemini_engine_meta(model: str) -> Dict[str, Any]:
    return {
        "ai_mode": "gemini-ai",
        "model": model,
        "is_external_ai": True,
        "engine_note": f"Powered by Google {model} generative reasoning.",
    }


def extract_text_from_file(filename: str, content: bytes) -> str:
    """Extract plain text from PDF, DOCX, or TXT uploads."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(content))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages).strip()
    if lower.endswith(".docx"):
        doc = DocxDocument(io.BytesIO(content))
        parts = [p.text for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                parts.append(" | ".join(cell.text.strip() for cell in row.cells if cell.text.strip()))
        return "\n".join(parts).strip()
    return content.decode("utf-8", errors="ignore").strip()


def normalize_skill(raw: str) -> str:
    """Normalize a skill string to its canonical display label if known."""
    cleaned = raw.strip()
    low = cleaned.lower()
    for canonical, (_, aliases) in SKILL_CATALOG.items():
        if low == canonical.lower() or low in aliases:
            return canonical
    return cleaned


def extract_skills(text: str) -> Dict[str, Any]:
    """Extract canonical skills and group them by category using boundary-aware matching."""
    if not text:
        return {"skills": [], "by_category": {}}
    lower_text = text.lower()
    found: List[str] = []
    by_category: Dict[str, List[str]] = {}

    for canonical, (category, aliases) in SKILL_CATALOG.items():
        matched = False
        for alias in aliases:
            if alias in ("c++", "ci/cd", "node.js", "next.js", "vue.js", "three.js", "d3.js"):
                if alias in lower_text:
                    matched = True
                    break
            else:
                pattern = rf"(?<![a-z0-9]){re.escape(alias)}(?![a-z0-9])"
                if re.search(pattern, lower_text):
                    matched = True
                    break
        if matched:
            found.append(canonical)
            by_category.setdefault(category, []).append(canonical)

    return {"skills": found, "by_category": by_category}


def _extract_contact_and_sections(text: str) -> Dict[str, Any]:
    email_match = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    phone_match = re.search(r"(\+?\d[\d\s\-()]{7,}\d)", text)
    github_match = re.search(r"https?://(?:www\.)?github\.com/[A-Za-z0-9_-]+|github\.com/[A-Za-z0-9_-]+", text, re.I)
    linkedin_match = re.search(r"https?://(?:www\.)?linkedin\.com/in/[A-Za-z0-9_-]+|linkedin\.com/in/[A-Za-z0-9_-]+", text, re.I)

    lower = text.lower()
    section_keywords = {
        "Summary": ["summary", "objective", "profile", "about"],
        "Experience": ["experience", "employment", "work history", "intern"],
        "Projects": ["projects", "portfolio", "built"],
        "Education": ["education", "university", "bachelor", "master", "b.tech", "b.s.", "degree"],
        "Skills": ["skills", "technologies", "tech stack", "competencies"],
        "Certifications": ["certifications", "certificates", "awards", "publications"],
    }
    detected_sections = [
        sec for sec, kws in section_keywords.items() if any(kw in lower for kw in kws)
    ]
    return {
        "email": email_match.group(0) if email_match else None,
        "phone": phone_match.group(0).strip() if phone_match else None,
        "github": github_match.group(0) if github_match else None,
        "linkedin": linkedin_match.group(0) if linkedin_match else None,
        "detected_sections": detected_sections,
        "missing_sections": [s for s in section_keywords if s not in detected_sections],
    }


def _try_gemini_json(prompt: str, json_schema: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Call Gemini 3.8 Flash with structured JSON output if GEMINI_API_KEY is configured."""
    settings = get_settings()
    if not settings.gemini_api_key:
        return None
    try:
        from google import genai

        client = genai.Client(api_key=settings.gemini_api_key)
        interaction = client.interactions.create(
            model=settings.gemini_model,
            input=prompt,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": json_schema,
            },
        )
        raw = interaction.output_text
        if not raw:
            return None
        return json.loads(raw)
    except Exception:
        return None


def _try_gemini_text(prompt: str) -> Optional[str]:
    settings = get_settings()
    if not settings.gemini_api_key:
        return None
    try:
        from google import genai

        client = genai.Client(api_key=settings.gemini_api_key)
        interaction = client.interactions.create(
            model=settings.gemini_model,
            input=prompt,
        )
        return interaction.output_text
    except Exception:
        return None


def analyze_resume(resume_text: str, target_role: Optional[str] = None) -> Dict[str, Any]:
    """Parse and score a resume using Gemini AI if configured, otherwise deterministic NLP rubric."""
    settings = get_settings()
    extracted = extract_skills(resume_text)
    meta = _extract_contact_and_sections(resume_text)
    words = re.findall(r"\b\w+\b", resume_text)
    word_count = len(words)

    quant_matches = re.findall(
        r"\b\d+(?:\.\d+)?%|\$\d+[kKmMbB]?|\b\d+[xX]\b|\b\d{2,}\+?\s+(?:users|requests|ms|clients|engineers|students|deployments|models|endpoints)",
        resume_text,
        flags=re.I,
    )
    lower_words = {w.lower() for w in words}
    used_verbs = sorted(ACTION_VERBS.intersection(lower_words))

    # Deterministic baseline scoring
    structure_score = min(100, int((len(meta["detected_sections"]) / 5) * 70) + (15 if meta["email"] else 0) + (15 if (meta["github"] or meta["linkedin"]) else 0))
    skill_score = min(100, 28 + len(extracted["skills"]) * 6)
    impact_score = min(100, 25 + len(quant_matches) * 14)
    clarity_score = min(100, 30 + len(used_verbs) * 7 + (20 if 250 <= word_count <= 950 else 8))
    overall_score = round(
        structure_score * 0.25 + skill_score * 0.30 + impact_score * 0.25 + clarity_score * 0.20
    )

    strengths: List[str] = []
    improvements: List[str] = []

    if len(extracted["skills"]) >= 8:
        strengths.append(f"Strong technical breadth with {len(extracted['skills'])} verified industry skills across {len(extracted['by_category'])} domains.")
    else:
        improvements.append("Add specific frameworks, databases, and cloud tooling in a dedicated Technical Skills section (aim for 8-14 core keywords).")

    if len(quant_matches) >= 3:
        strengths.append(f"Quantified impact detected ({len(quant_matches)} measurable outcomes such as percentages, latency gains, or scale figures).")
    else:
        improvements.append("Quantify at least 3-5 bullet points with metrics (e.g., 'Reduced API p95 latency by 38%' or 'Served 12k monthly users').")

    if len(used_verbs) >= 5:
        strengths.append(f"High-impact engineering verbs present ({', '.join(used_verbs[:5])}).")
    else:
        improvements.append("Begin experience bullets with strong ownership verbs such as Architected, Engineered, Automated, or Scaled.")

    if meta["github"] or meta["linkedin"]:
        strengths.append("Includes verifiable external profile links (GitHub/LinkedIn) for recruiter validation.")
    else:
        improvements.append("Include clickable GitHub and LinkedIn URLs in your header for faster technical screening.")

    if meta["missing_sections"]:
        improvements.append(f"Consider adding missing ATS sections: {', '.join(meta['missing_sections'][:3])}.")

    if word_count < 220:
        improvements.append("Resume appears brief; expand project architecture decisions and production outcomes.")
    elif word_count > 1050:
        improvements.append("Trim older or repetitive bullets to stay concise (target 450-850 words for 1-2 page readability).")

    role_fit_notes = ""
    if target_role:
        gap = analyze_skill_gap(extracted["skills"], target_role)
        role_fit_notes = f"Target role readiness for {target_role}: {gap['readiness_score']}% ({len(gap['matched_skills'])} matched, {len(gap['missing_skills'])} skills to add)."

    # Attempt Gemini enhancement if API key is present
    gemini_schema = {
        "type": "object",
        "properties": {
            "overall_score": {"type": "integer"},
            "summary": {"type": "string"},
            "strengths": {"type": "array", "items": {"type": "string"}},
            "improvements": {"type": "array", "items": {"type": "string"}},
        },
        "required": ["overall_score", "summary", "strengths", "improvements"],
    }
    gemini_result = _try_gemini_json(
        f"You are an expert technical recruiter. Analyze this resume for role '{target_role or 'Software / AI Engineering'}'. "
        f"Return JSON with overall_score (0-100), summary (2 sentences), strengths (3 concise bullets), improvements (3 actionable bullets).\n\nRESUME:\n{resume_text[:10000]}",
        gemini_schema,
    )

    if gemini_result:
        return {
            "overall_score": max(0, min(100, int(gemini_result.get("overall_score", overall_score)))),
            "sub_scores": {
                "impact_metrics": impact_score,
                "skill_depth": skill_score,
                "structure_ats": structure_score,
                "clarity_action": clarity_score,
            },
            "summary": gemini_result.get("summary", ""),
            "word_count": word_count,
            "extracted_skills": extracted["skills"],
            "skills_by_category": extracted["by_category"],
            "detected_sections": meta["detected_sections"],
            "missing_sections": meta["missing_sections"],
            "contact": {
                "email": meta["email"],
                "phone": meta["phone"],
                "github": meta["github"],
                "linkedin": meta["linkedin"],
            },
            "quantified_metrics_count": len(quant_matches),
            "action_verbs_found": used_verbs[:10],
            "strengths": gemini_result.get("strengths", strengths),
            "improvements": gemini_result.get("improvements", improvements),
            "role_fit_notes": role_fit_notes,
            "engine": _gemini_engine_meta(settings.gemini_model),
        }

    summary = (
        f"Parsed {word_count} words across {len(meta['detected_sections'])} resume sections with "
        f"{len(extracted['skills'])} recognized technical skills and {len(quant_matches)} quantified metrics."
    )
    if role_fit_notes:
        summary = f"{summary} {role_fit_notes}"

    return {
        "overall_score": overall_score,
        "sub_scores": {
            "impact_metrics": impact_score,
            "skill_depth": skill_score,
            "structure_ats": structure_score,
            "clarity_action": clarity_score,
        },
        "summary": summary,
        "word_count": word_count,
        "extracted_skills": extracted["skills"],
        "skills_by_category": extracted["by_category"],
        "detected_sections": meta["detected_sections"],
        "missing_sections": meta["missing_sections"],
        "contact": {
            "email": meta["email"],
            "phone": meta["phone"],
            "github": meta["github"],
            "linkedin": meta["linkedin"],
        },
        "quantified_metrics_count": len(quant_matches),
        "action_verbs_found": used_verbs[:10],
        "strengths": strengths,
        "improvements": improvements,
        "role_fit_notes": role_fit_notes,
        "engine": _rule_engine_meta(),
    }


def compute_job_compatibility(
    user: Dict[str, Any],
    job: Dict[str, Any],
    resume_text_override: Optional[str] = None,
) -> Dict[str, Any]:
    """Compute real multi-factor job compatibility using skill graph + TF-IDF cosine similarity."""
    user_skills_raw = list(user.get("skills") or [])
    resume_text = resume_text_override or user.get("resume_text") or ""
    if resume_text:
        parsed = extract_skills(resume_text)
        for s in parsed["skills"]:
            if s not in user_skills_raw:
                user_skills_raw.append(s)

    user_skills = [normalize_skill(s) for s in user_skills_raw]
    user_skill_set = {s.lower(): s for s in user_skills}

    req_skills = [normalize_skill(s) for s in (job.get("skills") or [])]
    nice_skills = [normalize_skill(s) for s in (job.get("nice_to_have_skills") or [])]

    matched_req = [s for s in req_skills if s.lower() in user_skill_set]
    missing_req = [s for s in req_skills if s.lower() not in user_skill_set]
    matched_nice = [s for s in nice_skills if s.lower() in user_skill_set]

    req_ratio = (len(matched_req) / len(req_skills)) if req_skills else 0.75
    nice_ratio = (len(matched_nice) / len(nice_skills)) if nice_skills else 0.5

    # TF-IDF semantic overlap between candidate corpus and job corpus
    candidate_doc = " ".join(
        [
            user.get("headline") or "",
            user.get("bio") or "",
            user.get("target_role") or "",
            " ".join(user_skills),
            resume_text,
        ]
    ).strip()
    job_doc = " ".join(
        [
            job.get("title") or "",
            job.get("description") or "",
            " ".join(job.get("requirements") or []),
            " ".join(req_skills),
            " ".join(nice_skills),
        ]
    ).strip()

    semantic_sim = 0.35
    if candidate_doc and job_doc:
        try:
            vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
            matrix = vec.fit_transform([candidate_doc, job_doc])
            semantic_sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
        except Exception:
            semantic_sim = 0.35

    # Experience alignment
    exp_years = float(user.get("experience_years") or 0)
    level = job.get("experience_level", "entry")
    level_targets = {"entry": (0, 2.5), "mid": (2, 5.5), "senior": (4.5, 10), "lead": (7, 20)}
    low_y, high_y = level_targets.get(level, (0, 5))
    if low_y <= exp_years <= high_y:
        exp_score = 1.0
    elif exp_years > high_y:
        exp_score = 0.9
    else:
        exp_score = max(0.35, 1.0 - (low_y - exp_years) * 0.25)

    # Work mode preference
    pref_mode = user.get("preferred_work_mode")
    mode_score = 1.0 if (not pref_mode or pref_mode == job.get("work_mode")) else 0.65

    total_score = round(
        min(
            99,
            max(
                18,
                (req_ratio * 58)
                + (nice_ratio * 10)
                + (min(1.0, semantic_sim * 1.9) * 18)
                + (exp_score * 10)
                + (mode_score * 4),
            ),
        )
    )

    if total_score >= 82:
        verdict = "Strong Match"
    elif total_score >= 65:
        verdict = "Competitive Fit"
    elif total_score >= 48:
        verdict = "Stretch Role"
    else:
        verdict = "Skill Upskilling Needed"

    explanation = (
        f"Matched {len(matched_req)} of {len(req_skills)} required skills "
        f"({round(req_ratio * 100)}% core coverage) with {round(semantic_sim * 100)}% contextual alignment."
    )

    return {
        "score": total_score,
        "verdict": verdict,
        "matched_skills": matched_req,
        "missing_skills": missing_req,
        "bonus_skills": matched_nice,
        "breakdown": {
            "core_skills_pct": round(req_ratio * 100),
            "semantic_alignment_pct": min(100, round(semantic_sim * 180)),
            "experience_fit_pct": round(exp_score * 100),
            "work_mode_fit_pct": round(mode_score * 100),
        },
        "explanation": explanation,
        "engine": _rule_engine_meta(),
    }


def analyze_skill_gap(
    current_skills: List[str],
    target_role: Optional[str] = None,
    job_doc: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Generate a prioritized skill gap breakdown and actionable learning roadmap."""
    settings = get_settings()
    normalized_user = {normalize_skill(s).lower(): normalize_skill(s) for s in current_skills}

    if job_doc:
        role_label = f"{job_doc.get('title', 'Target Role')} @ {job_doc.get('company', '')}".strip()
        core_skills = [normalize_skill(s) for s in (job_doc.get("skills") or [])]
        bonus_skills = [normalize_skill(s) for s in (job_doc.get("nice_to_have_skills") or [])]
        salary_band = f"${job_doc.get('salary_min', 0):,} - ${job_doc.get('salary_max', 0):,}"
    else:
        role_label = target_role or "Full-Stack Engineer"
        benchmark = ROLE_SKILL_BENCHMARKS.get(role_label)
        if not benchmark:
            # Fuzzy pick closest role
            low = role_label.lower()
            if "ai" in low or "ml" in low or "machine" in low:
                role_label = "AI / ML Engineer"
            elif "data" in low:
                role_label = "Data Scientist"
            elif "front" in low or "ui" in low:
                role_label = "Frontend & Design Engineer"
            elif "back" in low or "dist" in low:
                role_label = "Backend & Distributed Systems Engineer"
            elif "cloud" in low or "devops" in low or "sre" in low:
                role_label = "Cloud & DevOps Engineer"
            elif "product" in low:
                role_label = "Product Manager"
            else:
                role_label = "Full-Stack Engineer"
            benchmark = ROLE_SKILL_BENCHMARKS[role_label]
        core_skills = benchmark["core"]
        bonus_skills = benchmark["bonus"]
        salary_band = benchmark["avg_salary"]

    matched = [s for s in core_skills if s.lower() in normalized_user]
    missing = [s for s in core_skills if s.lower() not in normalized_user]
    bonus_matched = [s for s in bonus_skills if s.lower() in normalized_user]
    bonus_missing = [s for s in bonus_skills if s.lower() not in normalized_user]

    readiness = round((len(matched) / len(core_skills)) * 100) if core_skills else 100

    roadmap: List[Dict[str, Any]] = []
    for idx, skill in enumerate(missing[:6]):
        hours, project_idea = SKILL_LEARNING_RESOURCES.get(
            skill,
            (12, f"Build and document a production mini-project demonstrating {skill}."),
        )
        roadmap.append(
            {
                "priority": idx + 1,
                "skill": skill,
                "tier": "Core Requirement",
                "estimated_hours": hours,
                "action_plan": project_idea,
            }
        )
    for idx, skill in enumerate(bonus_missing[:2]):
        hours, project_idea = SKILL_LEARNING_RESOURCES.get(
            skill,
            (10, f"Integrate {skill} into an existing portfolio repository."),
        )
        roadmap.append(
            {
                "priority": len(roadmap) + 1,
                "skill": skill,
                "tier": "Differentiator",
                "estimated_hours": hours,
                "action_plan": project_idea,
            }
        )

    engine = _rule_engine_meta()
    # Optionally enrich narrative with Gemini if key available
    ai_advice = _try_gemini_text(
        f"Give a 2-sentence executive coaching tip for someone targeting '{role_label}' who already knows {matched} and needs {missing}."
    )
    if ai_advice:
        engine = _gemini_engine_meta(settings.gemini_model)
    else:
        ai_advice = (
            f"You already cover {readiness}% of core {role_label} expectations. "
            + (
                f"Focus first on {missing[0]} and {missing[1] if len(missing) > 1 else 'system projects'} to unlock top-tier interview callbacks."
                if missing
                else "Your core skill matrix is complete — focus on quantified project storytelling and mock interviews."
            )
        )

    return {
        "target_role": role_label,
        "salary_benchmark": salary_band,
        "readiness_score": readiness,
        "matched_skills": matched,
        "missing_skills": missing,
        "bonus_matched": bonus_matched,
        "bonus_missing": bonus_missing,
        "roadmap": roadmap,
        "coach_summary": ai_advice.strip(),
        "available_roles": list(ROLE_SKILL_BENCHMARKS.keys()),
        "engine": engine,
    }


def generate_career_assistant_reply(
    user: Dict[str, Any],
    message: str,
    jobs: List[Dict[str, Any]],
    applications: List[Dict[str, Any]],
    context_job: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Generate context-grounded career assistant guidance using Gemini or deterministic advisor."""
    settings = get_settings()
    user_skills = user.get("skills") or []
    resume_score = user.get("resume_score")
    role = user.get("role", "student")

    # Compute top matching jobs for grounded recommendations
    scored_jobs = []
    for job in jobs:
        comp = compute_job_compatibility(user, job)
        scored_jobs.append((comp["score"], job, comp))
    scored_jobs.sort(key=lambda item: item[0], reverse=True)
    top_matches = scored_jobs[:3]

    if settings.gemini_api_key:
        context_summary = (
            f"User: {user.get('name')} ({role}), Skills: {user_skills}, "
            f"Resume Score: {resume_score}, Applications count: {len(applications)}. "
            f"Top matching active jobs: {[(j.get('title'), j.get('company'), s) for s, j, _ in top_matches]}. "
        )
        if context_job:
            context_summary += f"Focused job: {context_job.get('title')} at {context_job.get('company')} requiring {context_job.get('skills')}."
        gemini_reply = _try_gemini_text(
            f"You are CareerConnect AI Copilot, a senior career strategist. Be concise, concrete, and structured.\nContext: {context_summary}\n\nUser Question: {message}"
        )
        if gemini_reply:
            return {
                "reply": gemini_reply.strip(),
                "suggested_jobs": [
                    {
                        "id": str(j["_id"]),
                        "title": j["title"],
                        "company": j["company"],
                        "match_score": s,
                    }
                    for s, j, _ in top_matches
                ],
                "engine": _gemini_engine_meta(settings.gemini_model),
            }

    # Deterministic context-aware assistant
    q = message.lower()
    lines: List[str] = []

    if "resume" in q or "cv" in q or "ats" in q or "score" in q:
        if resume_score:
            lines.append(f"Your latest parsed resume score is **{resume_score}/100** with **{len(user_skills)}** indexed skills ({', '.join(user_skills[:6]) or 'none yet'}).")
        else:
            lines.append("You haven't analyzed a resume yet — upload a PDF/DOCX or paste your resume in the **Resume & AI Lab** to compute your ATS & Impact score.")
        lines.append("Highest-leverage resume upgrades:\n- Lead every bullet with measurable impact (`%` latency cut, revenue/user scale, uptime).\n- Mirror exact stack keywords from your target roles (`FastAPI`, `TypeScript`, `MongoDB`, `Docker`).\n- Keep GitHub & live deployment links clickable in the header.")
    elif "interview" in q or "prepare" in q or "prep" in q:
        target = context_job or (top_matches[0][1] if top_matches else None)
        if target:
            comp = compute_job_compatibility(user, target)
            lines.append(f"Interview Prep Plan for **{target['title']}** at **{target['company']}** (Your match: **{comp['score']}%**):")
            lines.append(f"- **Core strength areas to showcase**: {', '.join(comp['matched_skills'][:4]) or 'General engineering fundamentals'}.")
            if comp["missing_skills"]:
                lines.append(f"- **Likely probe areas (fill gaps before the call)**: {', '.join(comp['missing_skills'][:3])}.")
            lines.append("- **Behavioral framework**: Prepare 3 STAR stories highlighting ambiguity resolution, latency/cost optimization, and cross-team delivery.")
        else:
            lines.append("Focus your interview prep on 2 system-design walkthroughs of your own projects, clean data-structure reasoning, and 3 quantified STAR stories.")
    elif "skill" in q or "gap" in q or "learn" in q or "roadmap" in q:
        target_role = user.get("target_role") or (context_job.get("title") if context_job else "Full-Stack Engineer")
        gap = analyze_skill_gap(user_skills, target_role, context_job)
        lines.append(f"Skill Gap Diagnosis for **{gap['target_role']}** (**{gap['readiness_score']}% ready**):")
        if gap["missing_skills"]:
            lines.append(f"- **Priority gaps**: {', '.join(gap['missing_skills'][:4])}.")
            for step in gap["roadmap"][:3]:
                lines.append(f"- **Step {step['priority']} ({step['skill']}, ~{step['estimated_hours']}h)**: {step['action_plan']}")
        else:
            lines.append("You already cover the core stack! Differentiate with system design benchmarks and open-source/production case studies.")
    elif "job" in q or "recommend" in q or "match" in q or "apply" in q:
        if top_matches:
            lines.append(f"Based on your profile ({len(user_skills)} skills, {user.get('experience_years', 0)} yrs exp), here are your highest-compatibility openings:")
            for score, job, comp in top_matches:
                lines.append(f"- **{job['title']}** at **{job['company']}** — **{score}% match** ({comp['verdict']}; matched: {', '.join(comp['matched_skills'][:3]) or 'core background'}).")
        else:
            lines.append("No active jobs matched yet. Add skills to your profile and explore the live Job Board.")
    elif "salary" in q or "offer" in q or "negotiat" in q:
        lines.append("Compensation Strategy:\n- Anchor around total compensation (base + equity + sign-on + learning budget).\n- Compare against verified role bands in the Job Explorer (e.g., Full-Stack $125k-$175k, AI/ML $145k-$195k).\n- Back every counter-offer with competing scope impact and measurable project outcomes.")
    else:
        lines.append(
            f"Hi {user.get('name', 'there')}! I'm analyzing your live CareerConnect profile "
            f"({len(user_skills)} skills, {len(applications)} active applications"
            + (f", resume score {resume_score}/100" if resume_score else "")
            + ")."
        )
        if top_matches:
            best_score, best_job, _ = top_matches[0]
            lines.append(f"Your strongest live match right now is **{best_job['title']}** at **{best_job['company']}** (**{best_score}% compatibility**).")
        lines.append("Ask me to: **audit your resume**, **build a skill-gap roadmap**, **prep for an interview**, or **rank your top job matches**.")

    return {
        "reply": "\n\n".join(lines),
        "suggested_jobs": [
            {
                "id": str(j["_id"]),
                "title": j["title"],
                "company": j["company"],
                "match_score": s,
            }
            for s, j, _ in top_matches
        ],
        "engine": _rule_engine_meta(),
    }
