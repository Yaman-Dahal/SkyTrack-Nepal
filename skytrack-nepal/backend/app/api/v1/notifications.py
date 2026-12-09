from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload
from typing import List, Optional
import uuid
from datetime import datetime

from app.core.database import get_db
from app.models.flight import (
    User, NotificationPreference, Flight, FlightStatus
)
from app.schemas.flight import (
    NotificationPreferenceCreate, NotificationPreferenceUpdate,
    NotificationPreferenceResponse
)

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("/preferences", response_model=List[NotificationPreferenceResponse])
async def list_notification_preferences(
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """List user's notification preferences."""

    result = await db.execute(
        select(NotificationPreference).options(
            selectinload(NotificationPreference.flight).selectinload(Flight.airline),
            selectinload(NotificationPreference.flight).selectinload(Flight.origin),
            selectinload(NotificationPreference.flight).selectinload(Flight.destination)
        ).where(NotificationPreference.user_id == user_id)
        .order_by(NotificationPreference.created_at.desc())
    )
    preferences = result.scalars().all()

    return [NotificationPreferenceResponse.model_validate(p, from_attributes=True) for p in preferences]


@router.post("/preferences", response_model=NotificationPreferenceResponse, status_code=201)
async def create_notification_preference(
    request: NotificationPreferenceCreate,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Create or update notification preferences for a flight or globally."""

    # If flight_id provided, verify flight exists
    if request.flight_id:
        flight = await db.scalar(select(Flight).where(Flight.id == request.flight_id))
        if not flight:
            raise HTTPException(status_code=404, detail="Flight not found")

    # Check if preference already exists
    existing = await db.scalar(
        select(NotificationPreference).where(
            NotificationPreference.user_id == user_id,
            NotificationPreference.flight_id == request.flight_id
        )
    )

    if existing:
        # Update existing
        for field, value in request.model_dump(exclude_unset=True).items():
            setattr(existing, field, value)
        await db.commit()
        await db.refresh(existing)
        return NotificationPreferenceResponse.model_validate(existing, from_attributes=True)

    # Create new
    preference = NotificationPreference(
        user_id=user_id,
        flight_id=request.flight_id,
        departure_changed=request.departure_changed,
        flight_delayed=request.flight_delayed,
        flight_cancelled=request.flight_cancelled,
        boarding_changed=request.boarding_changed,
        arrival_changed=request.arrival_changed,
        flight_landed=request.flight_landed,
        email_enabled=request.email_enabled,
        push_enabled=request.push_enabled
    )

    db.add(preference)
    await db.commit()
    await db.refresh(preference)
    return NotificationPreferenceResponse.model_validate(preference, from_attributes=True)


@router.patch("/preferences/{preference_id}", response_model=NotificationPreferenceResponse)
async def update_notification_preference(
    preference_id: uuid.UUID,
    request: NotificationPreferenceUpdate,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Update notification preference."""

    preference = await db.scalar(
        select(NotificationPreference).where(
            NotificationPreference.id == preference_id,
            NotificationPreference.user_id == user_id
        )
    )

    if not preference:
        raise HTTPException(status_code=404, detail="Notification preference not found")

    for field, value in request.model_dump(exclude_unset=True).items():
        setattr(preference, field, value)

    await db.commit()
    await db.refresh(preference)
    return NotificationPreferenceResponse.model_validate(preference, from_attributes=True)


@router.delete("/preferences/{preference_id}")
async def delete_notification_preference(
    preference_id: uuid.UUID,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Delete notification preference."""

    preference = await db.scalar(
        select(NotificationPreference).where(
            NotificationPreference.id == preference_id,
            NotificationPreference.user_id == user_id
        )
    )

    if not preference:
        raise HTTPException(status_code=404, detail="Notification preference not found")

    await db.delete(preference)
    await db.commit()
    return {"message": "Notification preference deleted"}


# Notification triggers (internal use)
@router.post("/trigger/{flight_id}/{event_type}")
async def trigger_flight_notification(
    flight_id: uuid.UUID,
    event_type: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Internal endpoint to trigger notifications when flight data changes.
    This would be called by the flight data update service.
    """

    valid_events = [
        "departure_changed", "flight_delayed", "flight_cancelled",
        "boarding_changed", "arrival_changed", "flight_landed"
    ]

    if event_type not in valid_events:
        raise HTTPException(status_code=400, detail="Invalid event type")

    # Get flight with tracking
    flight = await db.scalar(
        select(Flight).options(
            selectinload(Flight.airline),
            selectinload(Flight.origin),
            selectinload(Flight.destination)
        ).where(Flight.id == flight_id)
    )

    if not flight:
        raise HTTPException(status_code=404, detail="Flight not found")

    # Get all users with notification preferences for this flight
    query = select(NotificationPreference).where(
        and_(
            NotificationPreference.flight_id == flight_id,
            getattr(NotificationPreference, event_type) == True,
            NotificationPreference.email_enabled == True
        )
    )
    result = await db.execute(query)
    preferences = result.scalars().all()

    # In production, this would queue emails/push notifications
    # For now, return the list of users who should be notified
    notifications_to_send = []
    for pref in preferences:
        notifications_to_send.append({
            "user_id": str(pref.user_id),
            "flight_id": str(flight_id),
            "event_type": event_type,
            "email_enabled": pref.email_enabled,
            "push_enabled": pref.push_enabled,
            "message": generate_notification_message(flight, event_type)
        })

    return {
        "flight_id": str(flight_id),
        "event_type": event_type,
        "notifications_queued": len(notifications_to_send),
        "notifications": notifications_to_send
    }


def generate_notification_message(flight: Flight, event_type: str) -> str:
    """Generate human-readable notification message."""

    messages = {
        "departure_changed": f"Flight {flight.flight_number} departure time has changed. New departure: {flight.estimated_departure or flight.scheduled_departure}",
        "flight_delayed": f"Flight {flight.flight_number} is delayed by {flight.delay_minutes} minutes. Estimated departure: {flight.estimated_departure}",
        "flight_cancelled": f"Flight {flight.flight_number} has been cancelled. Please contact the airline for rebooking.",
        "boarding_changed": f"Boarding status for flight {flight.flight_number} has changed. Current status: {flight.status.value}",
        "arrival_changed": f"Flight {flight.flight_number} arrival time has changed. New arrival: {flight.estimated_arrival or flight.scheduled_arrival}",
        "flight_landed": f"Flight {flight.flight_number} has landed at {flight.destination.name}."
    }

    return messages.get(event_type, f"Update for flight {flight.flight_number}")