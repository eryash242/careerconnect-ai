import sys
from pathlib import Path

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.main import app  # noqa: E402


def test_full_careerconnect_flows():
    with TestClient(app) as client:
        # 1. Health & Public Landing Stats
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "healthy"

        pub = client.get("/api/dashboard/public-stats")
        assert pub.status_code == 200
        assert pub.json()["active_jobs"] >= 1

        # 2. Public Job Search & Filters
        jobs = client.get("/api/jobs?q=React&work_mode=remote")
        assert jobs.status_code == 200
        assert len(jobs.json()["jobs"]) >= 1

        # 3. Student Login & Dashboard
        stu_login = client.post(
            "/api/auth/login",
            json={"email": "student@careerconnect.ai", "password": "Career@2026"},
        )
        assert stu_login.status_code == 200
        stu_token = stu_login.json()["access_token"]
        stu_headers = {"Authorization": f"Bearer {stu_token}"}

        stu_dash = client.get("/api/dashboard/student", headers=stu_headers)
        assert stu_dash.status_code == 200
        assert stu_dash.json()["metrics"]["resume_score"] > 0

        # 4. AI Resume Text Analysis + Engine Attribution
        analyze = client.post(
            "/api/ai/resume/analyze-text",
            headers=stu_headers,
            json={
                "resume_text": (
                    "Aarav Mehta | aarav@careerconnect.ai | github.com/aaravmehta\n"
                    "EXPERIENCE\nEngineered FastAPI + MongoDB APIs cutting latency by 42% for 18,000 users.\n"
                    "SKILLS\nPython, React, TypeScript, FastAPI, MongoDB, Docker, LLMs\n"
                    "EDUCATION\nB.S. Computer Science"
                ),
                "target_role": "Full-Stack Engineer",
            },
        )
        assert analyze.status_code == 200
        analysis = analyze.json()["analysis"]
        assert analysis["overall_score"] >= 60
        assert "Python" in analysis["extracted_skills"]
        assert analysis["engine"]["ai_mode"] in ("gemini-ai", "rule-based-nlp")

        # 5. AI Resume File Upload (.txt)
        upload = client.post(
            "/api/ai/resume/upload",
            headers=stu_headers,
            files={
                "file": (
                    "sample_cv.txt",
                    b"Summary: Built React, TypeScript, FastAPI, MongoDB, Docker services improving throughput by 35%.",
                    "text/plain",
                )
            },
        )
        assert upload.status_code == 200
        assert upload.json()["filename"] == "sample_cv.txt"

        # 6. Skill Gap & AI Copilot
        gap = client.post(
            "/api/ai/skill-gap",
            headers=stu_headers,
            json={"target_role": "AI / ML Engineer"},
        )
        assert gap.status_code == 200
        assert "roadmap" in gap.json()

        chat = client.post(
            "/api/ai/assistant/chat",
            headers=stu_headers,
            json={"message": "Rank my top matching jobs"},
        )
        assert chat.status_code == 200
        assert len(chat.json()["suggested_jobs"]) >= 1

        # 7. Recruiter Dashboard, Candidate Search & RBAC Guard
        forbidden = client.get("/api/dashboard/recruiter", headers=stu_headers)
        assert forbidden.status_code == 403

        rec_login = client.post(
            "/api/auth/login",
            json={"email": "recruiter@careerconnect.ai", "password": "Career@2026"},
        )
        assert rec_login.status_code == 200
        rec_headers = {"Authorization": f"Bearer {rec_login.json()['access_token']}"}

        rec_dash = client.get("/api/dashboard/recruiter", headers=rec_headers)
        assert rec_dash.status_code == 200
        assert rec_dash.json()["metrics"]["active_jobs"] >= 1

        cand_search = client.get("/api/applications/candidates/search?q=PyTorch", headers=rec_headers)
        assert cand_search.status_code == 200
        assert len(cand_search.json()["candidates"]) >= 1

        # 8. Admin Dashboard & Verification Endpoints
        adm_login = client.post(
            "/api/auth/login",
            json={"email": "admin@careerconnect.ai", "password": "Career@2026"},
        )
        assert adm_login.status_code == 200
        adm_headers = {"Authorization": f"Bearer {adm_login.json()['access_token']}"}

        adm_dash = client.get("/api/dashboard/admin", headers=adm_headers)
        assert adm_dash.status_code == 200
        assert adm_dash.json()["metrics"]["total_users"] >= 5
