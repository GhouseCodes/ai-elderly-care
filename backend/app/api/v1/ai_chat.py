"""AI chat companion routes."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from uuid import UUID
from datetime import datetime, timezone
from ...core.database import get_db
from ...core.dependencies import get_current_user
from ...models.user import User
from ...models.patient import Patient
from ...models.medication import Medication
from ...models.health import AIConversation, CognitiveExercise, Vital
from ...schemas.schemas import ChatRequest, ChatResponse, CognitiveExerciseCreate, CognitiveExerciseResponse
from ...ai.ollama_client import ollama_client
from ...ai.prompts import COMPANION_SYSTEM_PROMPT, COMPANION_CONTEXT_PROMPT, COGNITIVE_EXERCISE_PROMPTS
from typing import List

router = APIRouter(prefix="/ai", tags=["AI Companion"])


@router.post("/chat", response_model=ChatResponse)
async def chat_with_companion(
    data: ChatRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Chat with AI companion — daily check-ins, emotional support, cognitive exercises."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    # Load or create conversation
    conversation = None
    if data.conversation_id:
        conv_result = await db.execute(
            select(AIConversation).where(AIConversation.id == data.conversation_id)
        )
        conversation = conv_result.scalar_one_or_none()

    if not conversation:
        conversation = AIConversation(
            patient_id=patient.id,
            session_type=data.session_type,
            messages=[],
        )
        db.add(conversation)
        await db.flush()

    # Add user message to history
    messages = conversation.messages or []
    messages.append({"role": "user", "content": data.message})

    # Fetch recent health context for personalized companionship
    vitals_res = await db.execute(
        select(Vital).where(Vital.patient_id == patient.id).order_by(Vital.recorded_at.desc()).limit(3)
    )
    vitals = vitals_res.scalars().all()
    v_str = ", ".join([f"{v.vital_type}: {v.value} {v.unit}" for v in vitals]) if vitals else "No recent vitals"

    meds_res = await db.execute(
        select(Medication).where(Medication.patient_id == patient.id, Medication.is_active == True)
    )
    meds = meds_res.scalars().all()
    m_str = ", ".join([m.name for m in meds]) if meds else "None listed"

    # Get AI response with context
    system_prompt = COMPANION_CONTEXT_PROMPT.format(
        patient_name=patient.user.full_name if patient.user else "my friend",
        vitals=v_str,
        medications=m_str,
        mood="Not specified today",
    )

    reply = await ollama_client.chat(
        messages=messages,
        system=system_prompt,
    )

    # Add assistant reply
    messages.append({"role": "assistant", "content": reply})
    conversation.messages = messages
    await db.flush()

    return ChatResponse(
        conversation_id=conversation.id,
        reply=reply,
        session_type=conversation.session_type,
    )


@router.get("/conversations", response_model=list)
async def list_conversations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List recent AI conversations."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        return []

    conv_result = await db.execute(
        select(AIConversation)
        .where(AIConversation.patient_id == patient.id)
        .order_by(AIConversation.started_at.desc())
        .limit(20)
    )
    conversations = conv_result.scalars().all()
    return [
        {
            "id": str(c.id),
            "session_type": c.session_type,
            "message_count": len(c.messages or []),
            "started_at": str(c.started_at),
        }
        for c in conversations
    ]


@router.post("/cognitive-exercise", response_model=dict)
async def start_cognitive_exercise(
    exercise_type: str = "memory_game",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a cognitive exercise (memory game, word puzzle, etc.)."""
    prompt = COGNITIVE_EXERCISE_PROMPTS.get(exercise_type, COGNITIVE_EXERCISE_PROMPTS["memory_game"])
    exercise_content = await ollama_client.generate(prompt)

    return {
        "exercise_type": exercise_type,
        "content": exercise_content,
        "instructions": "Complete the exercise and submit your score.",
    }


@router.post("/cognitive-exercise/submit", response_model=CognitiveExerciseResponse)
async def submit_cognitive_exercise(
    data: CognitiveExerciseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit cognitive exercise results."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    exercise = CognitiveExercise(
        patient_id=patient.id,
        exercise_type=data.exercise_type,
        difficulty_level=data.difficulty_level,
        score=data.score,
        max_score=data.max_score,
        time_taken_seconds=data.time_taken_seconds,
    )
    db.add(exercise)
    await db.flush()
    return CognitiveExerciseResponse.model_validate(exercise)


@router.get("/health-check")
async def ai_health_check():
    """Check if Ollama AI is available."""
    is_healthy = await ollama_client.check_health()
    return {"ollama_available": is_healthy, "model": ollama_client.model}
