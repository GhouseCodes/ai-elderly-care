"""Patient management routes."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
from uuid import UUID
from ...core.database import get_db
from ...core.dependencies import get_current_user, require_role
from ...models.user import User
from ...models.patient import Patient
from ...models.health import Vital, Alert
from ...schemas.schemas import PatientResponse, PatientUpdate, PatientCreate, UserUpdate

router = APIRouter(prefix="/patients", tags=["Patients"])


@router.get("/", response_model=List[PatientResponse])
async def list_patients(
    risk_tier: str = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("caregiver")),
):
    """List all patients (for caregivers/nurses/admin)."""
    query = select(Patient).options(selectinload(Patient.user))
    if risk_tier:
        query = query.where(Patient.risk_tier == risk_tier)
    query = query.order_by(Patient.created_at.desc())
    result = await db.execute(query)
    patients = result.scalars().all()
    return [PatientResponse.model_validate(p) for p in patients]


@router.get("/{patient_id}", response_model=PatientResponse)
async def get_patient(
    patient_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get patient details."""
    result = await db.execute(
        select(Patient).options(selectinload(Patient.user)).where(Patient.id == patient_id)
    )
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return PatientResponse.model_validate(patient)


@router.get("/me/profile", response_model=PatientResponse)
async def get_my_patient_profile(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get logged-in patient's own profile."""
    result = await db.execute(
        select(Patient).options(selectinload(Patient.user)).where(Patient.user_id == current_user.id)
    )
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")
    return PatientResponse.model_validate(patient)


@router.put("/{patient_id}", response_model=PatientResponse)
async def update_patient(
    patient_id: UUID,
    data: PatientUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update patient profile."""
    result = await db.execute(select(Patient).where(Patient.id == patient_id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(patient, key, value)
    await db.flush()
    return PatientResponse.model_validate(patient)


@router.get("/{patient_id}/overview")
async def get_patient_overview(
    patient_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get comprehensive patient overview for dashboard."""
    result = await db.execute(
        select(Patient).options(selectinload(Patient.user)).where(Patient.id == patient_id)
    )
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    # Latest vitals
    vitals_result = await db.execute(
        select(Vital).where(Vital.patient_id == patient_id).order_by(Vital.recorded_at.desc()).limit(10)
    )
    vitals = vitals_result.scalars().all()

    # Active alerts
    alerts_result = await db.execute(
        select(Alert).where(Alert.patient_id == patient_id, Alert.is_acknowledged == False).order_by(Alert.created_at.desc()).limit(5)
    )
    alerts = alerts_result.scalars().all()

    return {
        "patient": PatientResponse.model_validate(patient),
        "latest_vitals": [{"type": v.vital_type, "value": v.value, "unit": v.unit, "recorded_at": str(v.recorded_at), "is_anomaly": v.is_anomaly} for v in vitals],
        "active_alerts": [{"id": str(a.id), "type": a.alert_type, "severity": a.severity, "message": a.message, "created_at": str(a.created_at)} for a in alerts],
    }
