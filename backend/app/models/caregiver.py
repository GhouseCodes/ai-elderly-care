"""Caregiver model and patient-caregiver assignment."""
import uuid
from sqlalchemy import String, Boolean, ForeignKey, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime
from ..core.database import Base, TimestampMixin


class Caregiver(Base, TimestampMixin):
    __tablename__ = "caregivers"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True, nullable=False)
    license_number: Mapped[str] = mapped_column(String(50), nullable=True)
    specialization: Mapped[str] = mapped_column(String(100), nullable=True)
    shift_pattern: Mapped[str] = mapped_column(String(20), default="day")  # day|night|rotating
    is_on_duty: Mapped[bool] = mapped_column(Boolean, default=False)

    user = relationship("User", back_populates="caregiver_profile")
    assigned_patients = relationship("PatientCaregiver", back_populates="caregiver")
    shift_notes = relationship("ShiftNote", back_populates="caregiver")


class PatientCaregiver(Base):
    __tablename__ = "patient_caregivers"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False)
    caregiver_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("caregivers.id"), nullable=False)
    relationship_type: Mapped[str] = mapped_column(String(20), default="primary")  # primary|secondary|family
    receive_alerts: Mapped[bool] = mapped_column(Boolean, default=True)
    assigned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    patient = relationship("Patient")
    caregiver = relationship("Caregiver", back_populates="assigned_patients")
