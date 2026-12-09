from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import close_mongo_connection, connect_to_mongo
from .routers import admin, ai, applications, auth, dashboard, jobs, notifications
from .services.seed import seed_database_if_empty


@asynccontextmanager
async def lifespan(_: FastAPI):
    db = await connect_to_mongo()
    await seed_database_if_empty(db)
    yield
    await close_mongo_connection()


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AI-Powered Recruitment & Career Intelligence Platform",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(jobs.router)
app.include_router(applications.router)
app.include_router(ai.router)
app.include_router(dashboard.router)
app.include_router(notifications.router)
app.include_router(admin.router)


@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.app_name,
        "ai_provider": "gemini-3.8-flash" if settings.gemini_api_key else "rule-based-nlp",
    }
