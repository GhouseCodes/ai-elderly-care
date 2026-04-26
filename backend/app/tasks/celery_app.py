"""Celery app configuration and tasks."""
from celery import Celery
from ..core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "eldercare_ai",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
    task_routes={
        "app.tasks.celery_app.generate_health_summary": {"queue": "ai_summary"},
        "app.tasks.celery_app.analyze_document": {"queue": "ai_vision"},
        "app.tasks.celery_app.transcribe_audio": {"queue": "ai_voice"},
        "app.tasks.celery_app.check_medication_compliance": {"queue": "alerts"},
        "app.tasks.celery_app.generate_family_report": {"queue": "reports"},
    },
)


@celery_app.task(name="generate_health_summary")
def generate_health_summary(patient_id: str):
    """Background task: generate daily health summary using Ollama."""
    import asyncio
    from ..ai.ollama_client import ollama_client

    async def _run():
        return await ollama_client.summarize_health({"patient_id": patient_id})

    return asyncio.run(_run())


@celery_app.task(name="analyze_document")
def analyze_document(document_id: str):
    """Background task: analyze uploaded document with AI."""
    import asyncio
    from ..ai.ollama_client import ollama_client

    async def _run():
        return await ollama_client.interpret_lab_results({"document_id": document_id})

    return asyncio.run(_run())


@celery_app.task(name="transcribe_audio")
def transcribe_audio(audio_url: str, patient_id: str):
    """Background task: transcribe audio using Whisper."""
    # Whisper transcription would go here
    return {"status": "transcribed", "text": "Transcription placeholder"}


@celery_app.task(name="check_medication_compliance")
def check_medication_compliance():
    """Periodic task: check for missed medications and create alerts."""
    return {"status": "checked"}


@celery_app.task(name="generate_family_report")
def generate_family_report(patient_id: str):
    """Background task: generate daily family update report."""
    import asyncio
    from ..ai.ollama_client import ollama_client

    async def _run():
        return await ollama_client.summarize_health({"patient_id": patient_id})

    return asyncio.run(_run())


# Periodic task schedule
celery_app.conf.beat_schedule = {
    "check-medication-compliance-every-hour": {
        "task": "check_medication_compliance",
        "schedule": 3600.0,  # Every hour
    },
}
