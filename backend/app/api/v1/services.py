"""Health journal, appointments, nutrition, documents, care plans, shift notes, messages, analytics routes."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List, Optional
from uuid import UUID
from datetime import datetime, date, timedelta, timezone
from ...core.database import get_db
from ...core.dependencies import get_current_user, require_role
from ...models.user import User
from ...models.patient import Patient
from ...models.caregiver import Caregiver
from ...models.medication import Medication, MedicationLog
from ...models.health import (
    HealthJournal, Appointment, Document, NutritionLog,
    CarePlan, ShiftNote, Message, Alert, FamilyUpdate,
    Vital, EmergencyEvent, AuditLog, CognitiveExercise,
)
from ...schemas.schemas import (
    JournalCreate, JournalResponse,
    AppointmentCreate, AppointmentResponse,
    DocumentResponse,
    NutritionCreate, NutritionResponse,
    CarePlanCreate, CarePlanResponse,
    ShiftNoteCreate, ShiftNoteResponse,
    MessageCreate, MessageResponse,
    FamilyUpdateResponse,
)
from ...ai.ollama_client import ollama_client
from ...ai.prompts import NUTRITION_ANALYSIS_PROMPT
import json

# ━━━ HEALTH JOURNAL ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
journal_router = APIRouter(prefix="/journal", tags=["Health Journal"])


@journal_router.post("/", response_model=JournalResponse, status_code=201)
async def create_journal_entry(
    data: JournalCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    # Generate AI summary if text is provided
    ai_summary = None
    text = data.cleaned_text or data.raw_transcript
    if text:
        ai_summary = await ollama_client.generate(
            f"Summarize this daily health journal entry in 2-3 sentences. Identify any health concerns: {text}",
            system="You are a health journal summarizer. Be concise and flag concerns.",
        )

    entry = HealthJournal(
        patient_id=patient.id,
        raw_transcript=data.raw_transcript,
        cleaned_text=data.cleaned_text,
        ai_summary=ai_summary,
        mood=data.mood,
        mood_score=data.mood_score,
    )
    db.add(entry)
    await db.flush()
    return JournalResponse.model_validate(entry)


@journal_router.get("/me", response_model=List[JournalResponse])
async def get_my_journal(
    limit: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        return []
    entries = await db.execute(
        select(HealthJournal).where(HealthJournal.patient_id == patient.id)
        .order_by(HealthJournal.created_at.desc()).limit(limit)
    )
    return [JournalResponse.model_validate(e) for e in entries.scalars().all()]


@journal_router.get("/patient/{patient_id}", response_model=List[JournalResponse])
async def get_patient_journal(
    patient_id: UUID, limit: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    entries = await db.execute(
        select(HealthJournal).where(HealthJournal.patient_id == patient_id)
        .order_by(HealthJournal.created_at.desc()).limit(limit)
    )
    return [JournalResponse.model_validate(e) for e in entries.scalars().all()]


# ━━━ APPOINTMENTS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
appointment_router = APIRouter(prefix="/appointments", tags=["Appointments"])


@appointment_router.post("/", response_model=AppointmentResponse, status_code=201)
async def create_appointment(
    data: AppointmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    appt = Appointment(patient_id=patient.id, **data.model_dump())
    db.add(appt)
    await db.flush()
    return AppointmentResponse.model_validate(appt)


@appointment_router.get("/me", response_model=List[AppointmentResponse])
async def get_my_appointments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        return []
    appts = await db.execute(
        select(Appointment).where(Appointment.patient_id == patient.id)
        .order_by(Appointment.scheduled_at.asc())
    )
    return [AppointmentResponse.model_validate(a) for a in appts.scalars().all()]


@appointment_router.get("/{appt_id}/pre-visit-summary")
async def generate_pre_visit_summary(
    appt_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate AI-powered 'what to tell your doctor' summary."""
    result = await db.execute(select(Appointment).where(Appointment.id == appt_id))
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    # Gather patient data
    result = await db.execute(select(Patient).where(Patient.id == appt.patient_id))
    patient = result.scalar_one_or_none()

    vitals = await db.execute(
        select(Vital).where(Vital.patient_id == patient.id).order_by(Vital.recorded_at.desc()).limit(20)
    )
    meds = await db.execute(
        select(Medication).where(Medication.patient_id == patient.id, Medication.is_active == True)
    )
    journals = await db.execute(
        select(HealthJournal).where(HealthJournal.patient_id == patient.id).order_by(HealthJournal.created_at.desc()).limit(5)
    )

    summary = await ollama_client.generate_pre_visit_summary({
        "vitals": [{"type": v.vital_type, "value": v.value, "date": str(v.recorded_at)} for v in vitals.scalars().all()],
        "medications": [{"name": m.name, "dosage": m.dosage} for m in meds.scalars().all()],
        "journal": " | ".join([j.ai_summary or j.cleaned_text or "" for j in journals.scalars().all()]),
    })

    appt.pre_visit_summary = summary
    await db.flush()
    return {"appointment_id": str(appt.id), "pre_visit_summary": summary}


# ━━━ NUTRITION ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
nutrition_router = APIRouter(prefix="/nutrition", tags=["Nutrition"])


@nutrition_router.post("/", response_model=NutritionResponse, status_code=201)
async def log_nutrition(
    data: NutritionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    # If foods are not provided but we have a text description/photo, try AI analysis
    # Note: data.detected_foods could be a string description in some clients
    detected_foods = data.detected_foods
    calories = data.estimated_calories
    suggestions = None

    # AI Nutrition Enrichment if data is sparse
    if not calories and detected_foods:
        try:
            food_text = json.dumps(detected_foods) if isinstance(detected_foods, dict) else str(detected_foods)
            prompt = NUTRITION_ANALYSIS_PROMPT.format(conditions=patient.medical_conditions or "None")
            ai_raw = await ollama_client.generate(f"{prompt}\n\Meal Data: {food_text}", system="You are a nutrition AI. Return JSON.")
            # Basic parsing of JSON from AI
            if "{" in ai_raw:
                ai_json = json.loads(ai_raw[ai_raw.find("{"):ai_raw.rfind("}")+1])
                calories = ai_json.get("calories", calories)
                suggestions = ai_json.get("assessment", "") + " | " + ai_json.get("suggestion", "")
        except Exception:
            pass

    log = NutritionLog(
        patient_id=patient.id,
        meal_type=data.meal_type,
        detected_foods=detected_foods,
        estimated_calories=calories,
        ai_suggestion=suggestions,
        water_intake_ml=data.water_intake_ml
    )
    db.add(log)
    await db.flush()
    return NutritionResponse.model_validate(log)


@nutrition_router.post("/analyze-meal")
async def analyze_meal(
    description: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Calorie checker and meal analyzer."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    
    prompt = NUTRITION_ANALYSIS_PROMPT.format(conditions=patient.medical_conditions if patient else "None")
    ai_raw = await ollama_client.generate(f"{prompt}\nMeal Description: {description}")
    
    return {"analysis": ai_raw}


@nutrition_router.get("/me", response_model=List[NutritionResponse])
async def get_my_nutrition(
    days: int = 7,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        return []
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    logs = await db.execute(
        select(NutritionLog).where(NutritionLog.patient_id == patient.id, NutritionLog.logged_at >= cutoff)
        .order_by(NutritionLog.logged_at.desc())
    )
    return [NutritionResponse.model_validate(n) for n in logs.scalars().all()]


# ━━━ CARE PLANS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
care_plan_router = APIRouter(prefix="/care-plans", tags=["Care Plans"])


@care_plan_router.post("/", response_model=CarePlanResponse, status_code=201)
async def create_care_plan(
    data: CarePlanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("caregiver")),
):
    plan = CarePlan(
        patient_id=data.patient_id,
        created_by=current_user.id,
        goals=data.goals,
        interventions=data.interventions,
        start_date=data.start_date,
        review_date=data.review_date,
    )
    db.add(plan)
    await db.flush()
    return CarePlanResponse.model_validate(plan)


@care_plan_router.get("/patient/{patient_id}", response_model=List[CarePlanResponse])
async def get_patient_care_plans(
    patient_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(CarePlan).where(CarePlan.patient_id == patient_id).order_by(CarePlan.created_at.desc())
    )
    return [CarePlanResponse.model_validate(c) for c in result.scalars().all()]


@care_plan_router.post("/{plan_id}/ai-suggest")
async def get_ai_suggestions(
    plan_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("caregiver")),
):
    """Get AI-suggested interventions for a care plan."""
    result = await db.execute(select(CarePlan).where(CarePlan.id == plan_id))
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=404, detail="Care plan not found")

    patient_result = await db.execute(select(Patient).where(Patient.id == plan.patient_id))
    patient = patient_result.scalar_one_or_none()

    suggestions = await ollama_client.suggest_care_interventions({
        "conditions": patient.medical_conditions if patient else "Unknown",
        "risk_tier": patient.risk_tier if patient else "unknown",
        "medications": [],
        "vital_trends": [],
    })

    plan.ai_suggestions = suggestions
    await db.flush()
    return {"suggestions": suggestions}


# ━━━ SHIFT NOTES ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
shift_notes_router = APIRouter(prefix="/shift-notes", tags=["Shift Notes"])


@shift_notes_router.post("/", response_model=ShiftNoteResponse, status_code=201)
async def create_shift_note(
    data: ShiftNoteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("caregiver")),
):
    result = await db.execute(select(Caregiver).where(Caregiver.user_id == current_user.id))
    caregiver = result.scalar_one_or_none()
    if not caregiver:
        raise HTTPException(status_code=404, detail="Caregiver profile not found")

    # Auto-generate handoff summary
    ai_summary = await ollama_client.generate_shift_handoff({
        "patient_name": str(data.patient_id),
        "shift": data.shift,
        "notes": data.manual_notes or "",
        "events": [],
        "meds_given": [],
        "vitals": [],
    })

    note = ShiftNote(
        caregiver_id=caregiver.id,
        patient_id=data.patient_id,
        manual_notes=data.manual_notes,
        ai_handoff_summary=ai_summary,
        shift=data.shift,
        shift_start=data.shift_start,
        shift_end=data.shift_end,
    )
    db.add(note)
    await db.flush()
    return ShiftNoteResponse.model_validate(note)


@shift_notes_router.get("/patient/{patient_id}", response_model=List[ShiftNoteResponse])
async def get_shift_notes(
    patient_id: UUID, limit: int = 20,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ShiftNote).where(ShiftNote.patient_id == patient_id)
        .order_by(ShiftNote.created_at.desc()).limit(limit)
    )
    return [ShiftNoteResponse.model_validate(s) for s in result.scalars().all()]


# ━━━ MESSAGES ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
messages_router = APIRouter(prefix="/messages", tags=["Messages"])


@messages_router.post("/", response_model=MessageResponse, status_code=201)
async def send_message(
    data: MessageCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    msg = Message(
        sender_id=current_user.id,
        receiver_id=data.receiver_id,
        content=data.content,
        msg_type=data.msg_type,
        patient_context_id=data.patient_context_id,
    )
    db.add(msg)
    await db.flush()
    return MessageResponse.model_validate(msg)


@messages_router.get("/inbox", response_model=List[MessageResponse])
async def get_inbox(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Message).where(Message.receiver_id == current_user.id)
        .order_by(Message.sent_at.desc()).limit(50)
    )
    return [MessageResponse.model_validate(m) for m in result.scalars().all()]


@messages_router.get("/sent", response_model=List[MessageResponse])
async def get_sent_messages(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Message).where(Message.sender_id == current_user.id)
        .order_by(Message.sent_at.desc()).limit(50)
    )
    return [MessageResponse.model_validate(m) for m in result.scalars().all()]


@messages_router.put("/{msg_id}/read")
async def mark_message_read(
    msg_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Message).where(Message.id == msg_id))
    msg = result.scalar_one_or_none()
    if msg:
        msg.is_read = True
        await db.flush()
    return {"message": "Marked as read"}


# ━━━ ANALYTICS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
analytics_router = APIRouter(prefix="/analytics", tags=["Analytics"])


@analytics_router.get("/dashboard")
async def get_dashboard_analytics(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("caregiver")),
):
    """Dashboard analytics for caregivers."""
    # Total patients by risk tier
    patients = await db.execute(select(Patient))
    all_patients = patients.scalars().all()
    risk_distribution = {"low": 0, "medium": 0, "high": 0}
    for p in all_patients:
        risk_distribution[p.risk_tier] = risk_distribution.get(p.risk_tier, 0) + 1

    # Active alerts
    alerts = await db.execute(select(func.count(Alert.id)).where(Alert.is_acknowledged == False))
    active_alert_count = alerts.scalar()

    # Active emergencies
    emergencies = await db.execute(
        select(func.count(EmergencyEvent.id)).where(EmergencyEvent.status.in_(["triggered", "acknowledged"]))
    )
    active_emergency_count = emergencies.scalar()

    # Medication compliance (last 7 days)
    cutoff = datetime.now(timezone.utc) - timedelta(days=7)
    logs = await db.execute(
        select(MedicationLog).where(MedicationLog.created_at >= cutoff)
    )
    all_logs = logs.scalars().all()
    total_logs = len(all_logs)
    taken_logs = sum(1 for l in all_logs if l.status == "taken")

    return {
        "total_patients": len(all_patients),
        "risk_distribution": risk_distribution,
        "active_alerts": active_alert_count,
        "active_emergencies": active_emergency_count,
        "medication_compliance": round((taken_logs / total_logs * 100) if total_logs > 0 else 0, 1),
        "total_medication_logs_7d": total_logs,
    }


@analytics_router.get("/medication-heatmap/{patient_id}")
async def medication_heatmap(
    patient_id: UUID,
    days: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Medication compliance heatmap data."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(MedicationLog).where(
            MedicationLog.patient_id == patient_id,
            MedicationLog.created_at >= cutoff,
        ).order_by(MedicationLog.scheduled_time.asc())
    )
    logs = result.scalars().all()

    heatmap = {}
    for log in logs:
        day = log.scheduled_time.strftime("%Y-%m-%d")
        hour = log.scheduled_time.hour
        key = f"{day}_{hour}"
        heatmap[key] = {"day": day, "hour": hour, "status": log.status}

    return {"patient_id": str(patient_id), "days": days, "data": list(heatmap.values())}


@analytics_router.get("/mood-trends/{patient_id}")
async def mood_trends(
    patient_id: UUID,
    days: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mood trend chart data from journal entries."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(HealthJournal).where(
            HealthJournal.patient_id == patient_id,
            HealthJournal.created_at >= cutoff,
        ).order_by(HealthJournal.created_at.asc())
    )
    entries = result.scalars().all()

    return {
        "patient_id": str(patient_id),
        "data": [
            {"date": str(e.created_at), "mood": e.mood, "mood_score": e.mood_score}
            for e in entries if e.mood
        ],
    }


# ━━━ FAMILY UPDATES ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
family_router = APIRouter(prefix="/family", tags=["Family Updates"])


@family_router.get("/updates/{patient_id}", response_model=List[FamilyUpdateResponse])
async def get_family_updates(
    patient_id: UUID,
    limit: int = 7,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(FamilyUpdate).where(FamilyUpdate.patient_id == patient_id)
        .order_by(FamilyUpdate.report_date.desc()).limit(limit)
    )
    return [FamilyUpdateResponse.model_validate(u) for u in result.scalars().all()]


@family_router.post("/generate/{patient_id}")
async def generate_family_update(
    patient_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate a daily family update summary using AI."""
    # Gather today's data
    today = datetime.now(timezone.utc).date()
    cutoff = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)

    vitals = await db.execute(
        select(Vital).where(Vital.patient_id == patient_id, Vital.recorded_at >= cutoff)
    )
    journals = await db.execute(
        select(HealthJournal).where(HealthJournal.patient_id == patient_id, HealthJournal.created_at >= cutoff)
    )
    med_logs = await db.execute(
        select(MedicationLog).where(MedicationLog.patient_id == patient_id, MedicationLog.created_at >= cutoff)
    )

    summary = await ollama_client.summarize_health({
        "vitals": [{"type": v.vital_type, "value": v.value} for v in vitals.scalars().all()],
        "medications": [{"status": l.status} for l in med_logs.scalars().all()],
        "journal": " | ".join([j.ai_summary or "" for j in journals.scalars().all()]),
    })

    update = FamilyUpdate(
        patient_id=patient_id,
        daily_summary=summary,
        highlights={"generated_by": "ai", "date": str(today)},
        report_date=today,
    )
    db.add(update)
    await db.flush()
    return {"summary": summary, "id": str(update.id)}
