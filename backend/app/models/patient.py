"""Patient model — extended profile for elderly patients."""
import uuid
from sqlalchemy import String, Date, Text, Float, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB
from datetime import date, datetime
from ..core.database import Base, TimestampMixin


class Patient(Base, TimestampMixin):
    __tablename__ = "patients"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True, nullable=False)
    date_of_birth: Mapped[date] = mapped_column(Date, nullable=True)
    gender: Mapped[str] = mapped_column(String(20), nullable=True)
    blood_type: Mapped[str] = mapped_column(String(5), nullable=True)
    allergies: Mapped[str] = mapped_column(Text, nullable=True)
    medical_conditions: Mapped[str] = mapped_column(Text, nullable=True)
    emergency_contact_name: Mapped[str] = mapped_column(String(200), nullable=True)
    emergency_contact_phone: Mapped[str] = mapped_column(String(20), nullable=True)
    risk_tier: Mapped[str] = mapped_column(String(10), default="low")  # low|medium|high
    wearable_config: Mapped[dict] = mapped_column(JSONB, nullable=True)
    gps_latitude: Mapped[float] = mapped_column(Float, nullable=True)
    gps_longitude: Mapped[float] = mapped_column(Float, nullable=True)
    last_active: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", back_populates="patient_profile")
    medications = relationship("Medication", back_populates="patient", cascade="all, delete-orphan")
    vitals = relationship("Vital", back_populates="patient", cascade="all, delete-orphan")
    emergency_events = relationship("EmergencyEvent", back_populates="patient", cascade="all, delete-orphan")
    journal_entries = relationship("HealthJournal", back_populates="patient", cascade="all, delete-orphan")
    ai_conversations = relationship("AIConversation", back_populates="patient", cascade="all, delete-orphan")
    cognitive_exercises = relationship("CognitiveExercise", back_populates="patient", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="patient", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="patient", cascade="all, delete-orphan")
    nutrition_logs = relationship("NutritionLog", back_populates="patient", cascade="all, delete-orphan")
    care_plans = relationship("CarePlan", back_populates="patient", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="patient", cascade="all, delete-orphan")
