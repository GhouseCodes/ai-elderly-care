"""ElderCare AI — FastAPI Main Application."""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .core.config import get_settings
from .core.database import init_db
from .middleware.audit import AuditMiddleware

# Import all route modules
from .api.v1.auth import router as auth_router
from .api.v1.patients import router as patients_router
from .api.v1.medications import router as medications_router
from .api.v1.vitals import router as vitals_router
from .api.v1.emergency import router as emergency_router
from .api.v1.alerts import router as alerts_router
from .api.v1.ai_chat import router as ai_chat_router
from .api.v1.services import (
    journal_router, appointment_router, nutrition_router,
    care_plan_router, shift_notes_router, messages_router,
    analytics_router, family_router,
)
from .api.websocket import router as ws_router
from .api.v1.endpoints.documents import document_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database on startup."""
    await init_db()
    print("✅ Database initialized with pgvector extension")
    yield
    print("👋 ElderCare AI shutting down")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered elderly healthcare platform",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Audit logging
app.add_middleware(AuditMiddleware)

# ── Register all routers ──
API_PREFIX = "/api/v1"

app.include_router(auth_router, prefix=API_PREFIX)
app.include_router(patients_router, prefix=API_PREFIX)
app.include_router(medications_router, prefix=API_PREFIX)
app.include_router(vitals_router, prefix=API_PREFIX)
app.include_router(emergency_router, prefix=API_PREFIX)
app.include_router(alerts_router, prefix=API_PREFIX)
app.include_router(ai_chat_router, prefix=API_PREFIX)
app.include_router(journal_router, prefix=API_PREFIX)
app.include_router(appointment_router, prefix=API_PREFIX)
app.include_router(nutrition_router, prefix=API_PREFIX)
app.include_router(care_plan_router, prefix=API_PREFIX)
app.include_router(shift_notes_router, prefix=API_PREFIX)
app.include_router(messages_router, prefix=API_PREFIX)
app.include_router(analytics_router, prefix=API_PREFIX)
app.include_router(family_router, prefix=API_PREFIX)
app.include_router(document_router, prefix=API_PREFIX)
app.include_router(ws_router)


@app.get("/")
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health")
async def health_check():
    from .ai.ollama_client import ollama_client
    import redis.asyncio as aioredis

    # Check Ollama
    ollama_ok = await ollama_client.check_health()

    # Check Redis
    redis_ok = False
    try:
        r = aioredis.from_url(settings.REDIS_URL)
        await r.ping()
        redis_ok = True
        await r.close()
    except Exception:
        pass

    return {
        "status": "healthy",
        "database": "connected",
        "redis": redis_ok,
        "ollama": ollama_ok,
    }
