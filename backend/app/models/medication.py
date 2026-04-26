"""Medication and medication log models."""
import uuid
from sqlalchemy import String, Integer, Date, Time, Boolean, Text, Float, ForeignKey, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, ARRAY, JSONB
from datetime import date, time, datetime
from ..core.database import Base, TimestampMixin


class Medication(Base, TimestampMixin):
    __tablename__ = "medications"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    dosage: Mapped[str] = mapped_column(String(100), nullable=False)
    form: Mapped[str] = mapped_column(String(20), default="tablet")  # tablet|capsule|liquid|injection
    frequency: Mapped[str] = mapped_column(String(20), default="daily")  # daily|twice_daily|weekly|as_needed
    scheduled_times: Mapped[list] = mapped_column(JSONB, default=list)  # List of time strings
    start_date: Mapped[date] = mapped_column(Date, nullable=True)
    end_date: Mapped[date] = mapped_column(Date, nullable=True)
    pharmacy_name: Mapped[str] = mapped_column(String(200), nullable=True)
    pharmacy_phone: Mapped[str] = mapped_column(String(20), nullable=True)
    refill_remaining: Mapped[int] = mapped_column(Integer, default=0)
    next_refill_date: Mapped[date] = mapped_column(Date, nullable=True)
    pill_image_url: Mapped[str] = mapped_column(String(500), nullable=True)
    instructions: Mapped[str] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    patient = relationship("Patient", back_populates="medications")
    logs = relationship("MedicationLog", back_populates="medication", cascade="all, delete-orphan")


class MedicationLog(Base):
    __tablename__ = "medication_logs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    medication_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("medications.id"), nullable=False)
    patient_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False)
    scheduled_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    taken_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="pending")  # taken|missed|skipped|late|pending
    confirmation_method: Mapped[str] = mapped_column(String(20), nullable=True)  # manual|voice|image
    notes: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    medication = relationship("Medication", back_populates="logs")
