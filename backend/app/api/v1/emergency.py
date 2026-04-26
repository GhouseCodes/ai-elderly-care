"""Emergency/SOS routes."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from uuid import UUID
from datetime import datetime, timezone
from ...core.database import get_db
from ...core.dependencies import get_current_user
from ...models.user import User
from ...models.patient import Patient
from ...models.health import EmergencyEvent, Alert
from ...schemas.schemas import EmergencyCreate, EmergencyResponse

router = APIRouter(prefix="/emergency", tags=["Emergency"])


@router.post("/sos", response_model=EmergencyResponse, status_code=201)
async def trigger_sos(
    data: EmergencyCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Trigger SOS alert — broadcasts to all assigned caregivers."""
    result = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    # Update GPS
    if data.gps_latitude and data.gps_longitude:
        patient.gps_latitude = data.gps_latitude
        patient.gps_longitude = data.gps_longitude

    # Always set high risk on emergency
    patient.risk_tier = "high"

    event = EmergencyEvent(
        patient_id=patient.id,
        event_type=data.event_type,
        severity=data.severity,
        gps_latitude=data.gps_latitude,
        gps_longitude=data.gps_longitude,
        notes=data.notes,
    )
    db.add(event)

    # Create critical alert
    alert = Alert(
        patient_id=patient.id,
        alert_type=data.event_type,
        severity="critical",
        message=f"🚨 {data.event_type.upper()}: {current_user.full_name} needs immediate help! Location: {data.gps_latitude}, {data.gps_longitude}",
    )
    db.add(alert)

    await db.flush()
    return EmergencyResponse.model_validate(event)


@router.put("/{event_id}/acknowledge")
async def acknowledge_emergency(
    event_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Acknowledge an emergency event."""
    result = await db.execute(select(EmergencyEvent).where(EmergencyEvent.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Emergency event not found")

    event.status = "acknowledged"
    event.acknowledged_by = current_user.id
    event.acknowledged_at = datetime.now(timezone.utc)
    await db.flush()
    return {"message": "Emergency acknowledged", "status": event.status}


@router.put("/{event_id}/resolve")
async def resolve_emergency(
    event_id: UUID,
    notes: str = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Resolve an emergency event."""
    result = await db.execute(select(EmergencyEvent).where(EmergencyEvent.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Emergency event not found")

    event.status = "resolved"
    event.resolved_at = datetime.now(timezone.utc)
    if notes:
        event.notes = notes
    await db.flush()
    return {"message": "Emergency resolved", "status": event.status}


@router.get("/patient/{patient_id}", response_model=List[EmergencyResponse])
async def get_patient_emergencies(
    patient_id: UUID,
    status: str = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get emergency events for a patient."""
    query = select(EmergencyEvent).where(EmergencyEvent.patient_id == patient_id)
    if status:
        query = query.where(EmergencyEvent.status == status)
    query = query.order_by(EmergencyEvent.triggered_at.desc())
    result = await db.execute(query)
    return [EmergencyResponse.model_validate(e) for e in result.scalars().all()]


@router.get("/active", response_model=List[EmergencyResponse])
async def get_active_emergencies(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all active (unresolved) emergency events."""
    result = await db.execute(
        select(EmergencyEvent)
        .where(EmergencyEvent.status.in_(["triggered", "acknowledged"]))
        .order_by(EmergencyEvent.triggered_at.desc())
    )
    return [EmergencyResponse.model_validate(e) for e in result.scalars().all()]
