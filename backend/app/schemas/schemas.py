"""Pydantic schemas for all API request/response models."""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from uuid import UUID
from datetime import date, datetime


# ── Auth ──────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    first_name: str
    last_name: str
    phone: Optional[str] = None
    role: str = "patient"


# ── User ──────────────────────────────────────────────

class UserResponse(BaseModel):
    id: UUID
    email: str
    phone: Optional[str] = None
    first_name: str
    last_name: str
    role: str
    preferred_language: str
    high_contrast_mode: bool
    font_scale: float
    voice_nav_enabled: bool
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    preferred_language: Optional[str] = None
    high_contrast_mode: Optional[bool] = None
    font_scale: Optional[float] = None
    voice_nav_enabled: Optional[bool] = None


# ── Patient ───────────────────────────────────────────

class PatientCreate(BaseModel):
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    blood_type: Optional[str] = None
    allergies: Optional[str] = None
    medical_conditions: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

class PatientResponse(BaseModel):
    id: UUID
    user_id: UUID
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    blood_type: Optional[str] = None
    allergies: Optional[str] = None
    medical_conditions: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    risk_tier: str
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    last_active: Optional[datetime] = None
    user: Optional[UserResponse] = None
    created_at: datetime

    class Config:
        from_attributes = True

class PatientUpdate(BaseModel):
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    blood_type: Optional[str] = None
    allergies: Optional[str] = None
    medical_conditions: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    risk_tier: Optional[str] = None


# ── Medication ────────────────────────────────────────

class MedicationCreate(BaseModel):
    name: str
    dosage: str
    form: str = "tablet"
    frequency: str = "daily"
    scheduled_times: List[str] = []
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    pharmacy_name: Optional[str] = None
    pharmacy_phone: Optional[str] = None
    refill_remaining: int = 0
    instructions: Optional[str] = None

class MedicationResponse(BaseModel):
    id: UUID
    patient_id: UUID
    name: str
    dosage: str
    form: str
    frequency: str
    scheduled_times: list
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    pharmacy_name: Optional[str] = None
    pharmacy_phone: Optional[str] = None
    refill_remaining: int
    next_refill_date: Optional[date] = None
    pill_image_url: Optional[str] = None
    instructions: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class MedicationUpdate(BaseModel):
    name: Optional[str] = None
    dosage: Optional[str] = None
    form: Optional[str] = None
    frequency: Optional[str] = None
    scheduled_times: Optional[List[str]] = None
    is_active: Optional[bool] = None
    refill_remaining: Optional[int] = None
    instructions: Optional[str] = None

class MedicationLogCreate(BaseModel):
    medication_id: UUID
    scheduled_time: datetime
    status: str = "taken"
    confirmation_method: str = "manual"
    notes: Optional[str] = None

class MedicationLogResponse(BaseModel):
    id: UUID
    medication_id: UUID
    patient_id: UUID
    scheduled_time: datetime
    taken_time: Optional[datetime] = None
    status: str
    confirmation_method: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ── Vitals ────────────────────────────────────────────

class VitalCreate(BaseModel):
    vital_type: str
    value: float
    unit: str
    source: str = "manual"
    recorded_at: Optional[datetime] = None

class VitalResponse(BaseModel):
    id: UUID
    patient_id: UUID
    vital_type: str
    value: float
    unit: str
    source: str
    is_anomaly: bool
    anomaly_reason: Optional[str] = None
    recorded_at: datetime

    class Config:
        from_attributes = True


# ── Emergency ─────────────────────────────────────────

class EmergencyCreate(BaseModel):
    event_type: str
    severity: str = "high"
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    notes: Optional[str] = None

class EmergencyResponse(BaseModel):
    id: UUID
    patient_id: UUID
    event_type: str
    severity: str
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    status: str
    triggered_at: datetime
    acknowledged_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    notes: Optional[str] = None

    class Config:
        from_attributes = True


# ── Health Journal ────────────────────────────────────

class JournalCreate(BaseModel):
    raw_transcript: Optional[str] = None
    cleaned_text: Optional[str] = None
    mood: Optional[str] = None
    mood_score: Optional[float] = None

class JournalResponse(BaseModel):
    id: UUID
    patient_id: UUID
    raw_transcript: Optional[str] = None
    cleaned_text: Optional[str] = None
    ai_summary: Optional[str] = None
    mood: Optional[str] = None
    mood_score: Optional[float] = None
    audio_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ── AI Chat ───────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str  # user|assistant
    content: str

class ChatRequest(BaseModel):
    message: str
    session_type: str = "general"
    conversation_id: Optional[UUID] = None

class ChatResponse(BaseModel):
    conversation_id: UUID
    reply: str
    session_type: str


# ── Appointments ──────────────────────────────────────

class AppointmentCreate(BaseModel):
    doctor_name: str
    doctor_specialty: Optional[str] = None
    location: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: int = 30

class AppointmentResponse(BaseModel):
    id: UUID
    patient_id: UUID
    doctor_name: str
    doctor_specialty: Optional[str] = None
    location: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: int
    pre_visit_summary: Optional[str] = None
    post_visit_notes: Optional[str] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# ── Documents ─────────────────────────────────────────

class DocumentResponse(BaseModel):
    id: UUID
    patient_id: UUID
    doc_type: str
    file_url: str
    original_filename: Optional[str] = None
    extracted_data: Optional[dict] = None
    ai_interpretation: Optional[str] = None
    has_abnormal_values: bool
    uploaded_at: datetime

    class Config:
        from_attributes = True


# ── Nutrition ─────────────────────────────────────────

class NutritionCreate(BaseModel):
    meal_type: str
    detected_foods: Optional[dict | str] = None
    estimated_calories: Optional[float] = None
    water_intake_ml: float = 0

class NutritionResponse(BaseModel):
    id: UUID
    patient_id: UUID
    meal_type: str
    photo_url: Optional[str] = None
    detected_foods: Optional[dict] = None
    estimated_calories: Optional[float] = None
    macronutrients: Optional[dict] = None
    ai_suggestion: Optional[str] = None
    water_intake_ml: float
    logged_at: datetime

    class Config:
        from_attributes = True


# ── Care Plans ────────────────────────────────────────

class CarePlanCreate(BaseModel):
    patient_id: UUID
    goals: Optional[str] = None
    interventions: list = []
    start_date: Optional[date] = None
    review_date: Optional[date] = None

class CarePlanResponse(BaseModel):
    id: UUID
    patient_id: UUID
    created_by: UUID
    goals: Optional[str] = None
    interventions: Optional[list] = None
    ai_suggestions: Optional[str] = None
    status: str
    start_date: Optional[date] = None
    review_date: Optional[date] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ── Shift Notes ───────────────────────────────────────

class ShiftNoteCreate(BaseModel):
    patient_id: UUID
    manual_notes: Optional[str] = None
    shift: str = "day"
    shift_start: Optional[datetime] = None
    shift_end: Optional[datetime] = None

class ShiftNoteResponse(BaseModel):
    id: UUID
    caregiver_id: UUID
    patient_id: UUID
    manual_notes: Optional[str] = None
    ai_handoff_summary: Optional[str] = None
    shift: str
    shift_start: Optional[datetime] = None
    shift_end: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ── Alerts ────────────────────────────────────────────

class AlertResponse(BaseModel):
    id: UUID
    patient_id: UUID
    target_user_id: Optional[UUID] = None
    alert_type: str
    severity: str
    message: str
    ai_summary: Optional[str] = None
    is_acknowledged: bool
    created_at: datetime
    acknowledged_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Messages ──────────────────────────────────────────

class MessageCreate(BaseModel):
    receiver_id: UUID
    content: str
    msg_type: str = "text"
    patient_context_id: Optional[UUID] = None

class MessageResponse(BaseModel):
    id: UUID
    sender_id: UUID
    receiver_id: UUID
    patient_context_id: Optional[UUID] = None
    content: str
    msg_type: str
    is_read: bool
    sent_at: datetime

    class Config:
        from_attributes = True


# ── Analytics ─────────────────────────────────────────

class MedicationComplianceStats(BaseModel):
    total_scheduled: int
    taken: int
    missed: int
    skipped: int
    compliance_rate: float

class VitalTrend(BaseModel):
    vital_type: str
    data: List[dict]
    average: float
    min_val: float
    max_val: float
    anomaly_count: int

class PatientOverview(BaseModel):
    patient: PatientResponse
    risk_tier: str
    latest_vitals: List[VitalResponse]
    pending_medications: int
    active_alerts: int
    last_journal_mood: Optional[str] = None


# ── Family Updates ────────────────────────────────────

class FamilyUpdateResponse(BaseModel):
    id: UUID
    patient_id: UUID
    daily_summary: str
    highlights: Optional[dict] = None
    report_date: date
    generated_at: datetime

    class Config:
        from_attributes = True


# ── Cognitive Exercise ────────────────────────────────

class CognitiveExerciseCreate(BaseModel):
    exercise_type: str
    difficulty_level: int = 1
    score: int = 0
    max_score: int = 100
    time_taken_seconds: Optional[int] = None

class CognitiveExerciseResponse(BaseModel):
    id: UUID
    patient_id: UUID
    exercise_type: str
    difficulty_level: int
    score: int
    max_score: int
    time_taken_seconds: Optional[int] = None
    completed_at: datetime

    class Config:
        from_attributes = True


# Fix forward references
TokenResponse.model_rebuild()
