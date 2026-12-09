from typing import Optional
from pymongo import AsyncMongoClient, ASCENDING, DESCENDING
from pymongo.asynchronous.database import AsyncDatabase
from .config import get_settings

_client: Optional[AsyncMongoClient] = None
_db: Optional[AsyncDatabase] = None


async def connect_to_mongo() -> AsyncDatabase:
    """Initialize AsyncMongoClient and ensure indexes exist."""
    global _client, _db
    settings = get_settings()
    _client = AsyncMongoClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000)
    _db = _client[settings.db_name]
    await _db.command("ping")
    await ensure_indexes(_db)
    return _db


async def close_mongo_connection() -> None:
    """Close AsyncMongoClient cleanly on shutdown."""
    global _client, _db
    if _client is not None:
        await _client.close()
        _client = None
        _db = None


def get_db() -> AsyncDatabase:
    """Return active database handle."""
    if _db is None:
        raise RuntimeError("Database connection has not been initialized.")
    return _db


async def ensure_indexes(db: AsyncDatabase) -> None:
    """Create MongoDB indexes for fast lookups and data integrity."""
    await db.users.create_index([("email", ASCENDING)], unique=True)
    await db.users.create_index([("role", ASCENDING)])
    await db.jobs.create_index([("status", ASCENDING), ("created_at", DESCENDING)])
    await db.jobs.create_index([("recruiter_id", ASCENDING)])
    await db.jobs.create_index([("skills", ASCENDING)])
    await db.applications.create_index(
        [("job_id", ASCENDING), ("student_id", ASCENDING)], unique=True
    )
    await db.applications.create_index([("student_id", ASCENDING), ("created_at", DESCENDING)])
    await db.applications.create_index([("recruiter_id", ASCENDING), ("status", ASCENDING)])
    await db.notifications.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
    await db.interviews.create_index([("recruiter_id", ASCENDING), ("scheduled_at", ASCENDING)])
    await db.interviews.create_index([("student_id", ASCENDING), ("scheduled_at", ASCENDING)])
    await db.activity_logs.create_index([("created_at", DESCENDING)])
    await db.chat_messages.create_index([("user_id", ASCENDING), ("created_at", ASCENDING)])
