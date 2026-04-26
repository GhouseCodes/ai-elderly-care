"""Medication management routes."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from typing import List, Optional
from uuid import UUID
from datetime import datetime, timezone
from ...core.database import get_db
from ...core.dependencies import get_current_user
from ...models.user import User
from ...models.patient import Patient
from ...models.medication import Medication, MedicationLog
from ...models.health import Alert
from ...schemas.schemas import (
    MedicationCreate, MedicationResponse, MedicationUpdate,
    MedicationLogCreate, MedicationLogResponse,
)

router = APIRouter(prefix="/medications", tags=["Medications"])


@router.get("/patient/{patient_id}", response_model=List[MedicationResponse])
async def list_medications(
    patient_id: UUID,
    active_only: bool = True,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List medications for a patient."""
    query = select(Medication).where(Medication.patient_id == patient_id)
    if active_only:
        query = query.where(Medication.is_active == True)
    query = query.order_by(Medication.name)
    result = await db.execute(query)
    meds = result.scalars().all()
    return [MedicationResponse.model_validate(m) for m in meds]


@router.get("/me", response_model=List[MedicationResponse])
async def get_my_medications(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get logged-in patient's medications."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    meds_result = await db.execute(
        select(Medication).where(Medication.patient_id == patient.id, Medication.is_active == True).order_by(Medication.name)
    )
    return [MedicationResponse.model_validate(m) for m in meds_result.scalars().all()]


@router.post("/patient/{patient_id}", response_model=MedicationResponse, status_code=201)
async def create_medication(
    patient_id: UUID,
    data: MedicationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add a new medication for a patient."""
    med = Medication(patient_id=patient_id, **data.model_dump())
    db.add(med)
    await db.flush()
    return MedicationResponse.model_validate(med)


@router.put("/{med_id}", response_model=MedicationResponse)
async def update_medication(
    med_id: UUID,
    data: MedicationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a medication."""
    result = await db.execute(select(Medication).where(Medication.id == med_id))
    med = result.scalar_one_or_none()
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(med, key, value)
    await db.flush()
    return MedicationResponse.model_validate(med)


@router.delete("/{med_id}")
async def delete_medication(
    med_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Soft-delete a medication (deactivate)."""
    result = await db.execute(select(Medication).where(Medication.id == med_id))
    med = result.scalar_one_or_none()
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
    med.is_active = False
    await db.flush()
    return {"message": "Medication deactivated"}


# ── Medication Logs (compliance tracking) ──

@router.post("/log", response_model=MedicationLogResponse, status_code=201)
async def log_medication(
    data: MedicationLogCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Log medication taken/missed/skipped."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()

    log = MedicationLog(
        medication_id=data.medication_id,
        patient_id=patient.id if patient else None,
        scheduled_time=data.scheduled_time,
        taken_time=datetime.now(timezone.utc) if data.status == "taken" else None,
        status=data.status,
        confirmation_method=data.confirmation_method,
        notes=data.notes,
    )
    db.add(log)

    # If missed, create an alert
    if data.status == "missed":
        med_result = await db.execute(select(Medication).where(Medication.id == data.medication_id))
        med = med_result.scalar_one_or_none()
        if med and patient:
            alert = Alert(
                patient_id=patient.id,
                alert_type="medication_missed",
                severity="warning",
                message=f"Missed dose: {med.name} {med.dosage} scheduled at {data.scheduled_time}",
            )
            db.add(alert)

    await db.flush()
    return MedicationLogResponse.model_validate(log)


@router.get("/logs/{patient_id}", response_model=List[MedicationLogResponse])
async def get_medication_logs(
    patient_id: UUID,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get medication logs for a patient."""
    result = await db.execute(
        select(MedicationLog)
        .where(MedicationLog.patient_id == patient_id)
        .order_by(MedicationLog.created_at.desc())
        .limit(limit)
    )
    return [MedicationLogResponse.model_validate(l) for l in result.scalars().all()]


@router.get("/compliance/{patient_id}")
async def get_compliance_stats(
    patient_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get medication compliance statistics."""
    result = await db.execute(
        select(MedicationLog).where(MedicationLog.patient_id == patient_id)
    )
    logs = result.scalars().all()

    total = len(logs)
    taken = sum(1 for l in logs if l.status == "taken")
    missed = sum(1 for l in logs if l.status == "missed")
    skipped = sum(1 for l in logs if l.status == "skipped")
    late = sum(1 for l in logs if l.status == "late")

    return {
        "total_scheduled": total,
        "taken": taken,
        "missed": missed,
        "skipped": skipped,
        "late": late,
        "compliance_rate": round((taken / total * 100) if total > 0 else 0, 1),
    }
