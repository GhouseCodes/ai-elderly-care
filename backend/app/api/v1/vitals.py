"""Vitals management with anomaly detection."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List
from uuid import UUID
from datetime import datetime, timedelta, timezone
from ...core.database import get_db
from ...core.dependencies import get_current_user
from ...models.user import User
from ...models.patient import Patient
from ...models.health import Vital, Alert
from ...schemas.schemas import VitalCreate, VitalResponse

router = APIRouter(prefix="/vitals", tags=["Vitals"])

# Normal ranges for anomaly detection
VITAL_RANGES = {
    "bp_systolic": {"min": 90, "max": 140, "unit": "mmHg"},
    "bp_diastolic": {"min": 60, "max": 90, "unit": "mmHg"},
    "heart_rate": {"min": 60, "max": 100, "unit": "bpm"},
    "spo2": {"min": 95, "max": 100, "unit": "%"},
    "glucose": {"min": 70, "max": 140, "unit": "mg/dL"},
    "temperature": {"min": 97.0, "max": 99.5, "unit": "°F"},
    "weight": {"min": 0, "max": 500, "unit": "lbs"},
}


def check_anomaly(vital_type: str, value: float) -> tuple[bool, str]:
    """Check if a vital value is outside normal range."""
    ranges = VITAL_RANGES.get(vital_type)
    if not ranges:
        return False, ""
    if value < ranges["min"]:
        return True, f"{vital_type} is LOW ({value} {ranges['unit']}). Normal range: {ranges['min']}-{ranges['max']}"
    if value > ranges["max"]:
        return True, f"{vital_type} is HIGH ({value} {ranges['unit']}). Normal range: {ranges['min']}-{ranges['max']}"
    return False, ""


@router.post("/", response_model=VitalResponse, status_code=201)
async def record_vital(
    data: VitalCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Record a vital sign reading with auto anomaly detection."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    is_anomaly, anomaly_reason = check_anomaly(data.vital_type, data.value)

    vital = Vital(
        patient_id=patient.id,
        vital_type=data.vital_type,
        value=data.value,
        unit=data.unit,
        source=data.source,
        is_anomaly=is_anomaly,
        anomaly_reason=anomaly_reason if is_anomaly else None,
        recorded_at=data.recorded_at or datetime.now(timezone.utc),
    )
    db.add(vital)

    # Create alert for anomalies
    if is_anomaly:
        severity = "critical" if abs(data.value - VITAL_RANGES.get(data.vital_type, {}).get("max", 0)) > 20 else "warning"
        alert = Alert(
            patient_id=patient.id,
            alert_type="vital_anomaly",
            severity=severity,
            message=anomaly_reason,
        )
        db.add(alert)

        # Update risk tier
        if severity == "critical":
            patient.risk_tier = "high"
        elif patient.risk_tier == "low":
            patient.risk_tier = "medium"

    await db.flush()
    return VitalResponse.model_validate(vital)


@router.post("/patient/{patient_id}", response_model=VitalResponse, status_code=201)
async def record_vital_for_patient(
    patient_id: UUID,
    data: VitalCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Record a vital sign for a specific patient (caregiver use)."""
    is_anomaly, anomaly_reason = check_anomaly(data.vital_type, data.value)

    vital = Vital(
        patient_id=patient_id,
        vital_type=data.vital_type,
        value=data.value,
        unit=data.unit,
        source=data.source,
        is_anomaly=is_anomaly,
        anomaly_reason=anomaly_reason if is_anomaly else None,
        recorded_at=data.recorded_at or datetime.now(timezone.utc),
    )
    db.add(vital)
    await db.flush()
    return VitalResponse.model_validate(vital)


@router.get("/patient/{patient_id}", response_model=List[VitalResponse])
async def get_patient_vitals(
    patient_id: UUID,
    vital_type: str = None,
    days: int = 7,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get vitals for a patient with optional filtering."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    query = select(Vital).where(Vital.patient_id == patient_id, Vital.recorded_at >= cutoff)
    if vital_type:
        query = query.where(Vital.vital_type == vital_type)
    query = query.order_by(Vital.recorded_at.desc())
    result = await db.execute(query)
    return [VitalResponse.model_validate(v) for v in result.scalars().all()]


@router.get("/me", response_model=List[VitalResponse])
async def get_my_vitals(
    vital_type: str = None,
    days: int = 7,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get logged-in patient's vitals."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    query = select(Vital).where(Vital.patient_id == patient.id, Vital.recorded_at >= cutoff)
    if vital_type:
        query = query.where(Vital.vital_type == vital_type)
    query = query.order_by(Vital.recorded_at.desc())
    vitals_result = await db.execute(query)
    return [VitalResponse.model_validate(v) for v in vitals_result.scalars().all()]


@router.get("/trends/{patient_id}")
async def get_vital_trends(
    patient_id: UUID,
    vital_type: str = "heart_rate",
    days: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get vital sign trends with statistics."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(Vital)
        .where(Vital.patient_id == patient_id, Vital.vital_type == vital_type, Vital.recorded_at >= cutoff)
        .order_by(Vital.recorded_at.asc())
    )
    vitals = result.scalars().all()

    if not vitals:
        return {"vital_type": vital_type, "data": [], "average": 0, "min": 0, "max": 0, "anomaly_count": 0}

    values = [v.value for v in vitals]
    return {
        "vital_type": vital_type,
        "data": [{"value": v.value, "recorded_at": str(v.recorded_at), "is_anomaly": v.is_anomaly} for v in vitals],
        "average": round(sum(values) / len(values), 1),
        "min": min(values),
        "max": max(values),
        "anomaly_count": sum(1 for v in vitals if v.is_anomaly),
    }
