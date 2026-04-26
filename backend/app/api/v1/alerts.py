"""Alerts management routes."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from uuid import UUID
from datetime import datetime, timezone
from ...core.database import get_db
from ...core.dependencies import get_current_user
from ...models.user import User
from ...models.health import Alert
from ...schemas.schemas import AlertResponse

router = APIRouter(prefix="/alerts", tags=["Alerts"])


@router.get("/", response_model=List[AlertResponse])
async def list_alerts(
    severity: str = None,
    acknowledged: bool = None,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List alerts — filtered by severity and acknowledgement status."""
    query = select(Alert)
    if severity:
        query = query.where(Alert.severity == severity)
    if acknowledged is not None:
        query = query.where(Alert.is_acknowledged == acknowledged)
    query = query.order_by(Alert.created_at.desc()).limit(limit)
    result = await db.execute(query)
    return [AlertResponse.model_validate(a) for a in result.scalars().all()]


@router.get("/patient/{patient_id}", response_model=List[AlertResponse])
async def get_patient_alerts(
    patient_id: UUID,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get alerts for a specific patient."""
    result = await db.execute(
        select(Alert)
        .where(Alert.patient_id == patient_id)
        .order_by(Alert.created_at.desc())
        .limit(limit)
    )
    return [AlertResponse.model_validate(a) for a in result.scalars().all()]


@router.put("/{alert_id}/acknowledge")
async def acknowledge_alert(
    alert_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Acknowledge an alert."""
    result = await db.execute(select(Alert).where(Alert.id == alert_id))
    alert = result.scalar_one_or_none()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.is_acknowledged = True
    alert.acknowledged_at = datetime.now(timezone.utc)
    await db.flush()
    return {"message": "Alert acknowledged"}


@router.put("/acknowledge-all")
async def acknowledge_all_alerts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Acknowledge all unacknowledged alerts."""
    result = await db.execute(select(Alert).where(Alert.is_acknowledged == False))
    alerts = result.scalars().all()
    now = datetime.now(timezone.utc)
    for alert in alerts:
        alert.is_acknowledged = True
        alert.acknowledged_at = now
    await db.flush()
    return {"message": f"Acknowledged {len(alerts)} alerts"}
