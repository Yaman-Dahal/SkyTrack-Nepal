from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from sqlalchemy.orm import selectinload
from typing import List, Optional
import uuid
from datetime import datetime

from app.core.database import get_db
from app.models.flight import (
    User, SavedFlight, Journey, JourneyFlight, Flight, TravelReminder,
    FlightStatus
)
from app.schemas.flight import (
    SavedFlightCreate, SavedFlightResponse, JourneyCreate, JourneyUpdate,
    JourneyResponse, JourneyFlightCreate, JourneyFlightResponse,
    TravelReminderCreate, TravelReminderResponse, FlightResponse
)

router = APIRouter(prefix="/journey", tags=["my-journey"])


# Saved Flights
@router.post("/saved-flights", response_model=SavedFlightResponse, status_code=201)
async def save_flight(
    request: SavedFlightCreate,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Save a flight to user's journey workspace."""

    # Verify flight exists
    flight = await db.scalar(select(Flight).where(Flight.id == request.flight_id))
    if not flight:
        raise HTTPException(status_code=404, detail="Flight not found")

    # Check if already saved
    existing = await db.scalar(
        select(SavedFlight).where(
            SavedFlight.user_id == user_id,
            SavedFlight.flight_id == request.flight_id
        )
    )
    if existing:
        raise HTTPException(status_code=400, detail="Flight already saved")

    saved = SavedFlight(
        user_id=user_id,
        flight_id=request.flight_id,
        booking_reference=request.booking_reference,
        booking_verified=False,  # Never claim verification without official integration
        notes=request.notes
    )

    db.add(saved)
    await db.commit()
    await db.refresh(saved)

    # Load relationships for response
    await db.refresh(saved, ["flight", "flight.airline", "flight.origin", "flight.destination", "flight.aircraft"])
    return SavedFlightResponse.model_validate(saved, from_attributes=True)


@router.get("/saved-flights", response_model=List[SavedFlightResponse])
async def list_saved_flights(
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    upcoming_only: bool = Query(True),
    db: AsyncSession = Depends(get_db)
):
    """List user's saved flights."""

    query = select(SavedFlight).options(
        selectinload(SavedFlight.flight).selectinload(Flight.airline),
        selectinload(SavedFlight.flight).selectinload(Flight.origin),
        selectinload(SavedFlight.flight).selectinload(Flight.destination),
        selectinload(SavedFlight.flight).selectinload(Flight.aircraft)
    ).where(SavedFlight.user_id == user_id)

    if upcoming_only:
        query = query.join(Flight).where(
            or_(
                Flight.scheduled_departure >= datetime.utcnow(),
                Flight.status.in_([FlightStatus.SCHEDULED, FlightStatus.CHECK_IN, FlightStatus.BOARDING, FlightStatus.DEPARTED, FlightStatus.EN_ROUTE])
            )
        )

    query = query.order_by(SavedFlight.created_at.desc())
    result = await db.execute(query)
    saved_flights = result.scalars().all()

    return [SavedFlightResponse.model_validate(sf, from_attributes=True) for sf in saved_flights]


@router.delete("/saved-flights/{saved_flight_id}")
async def delete_saved_flight(
    saved_flight_id: uuid.UUID,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Remove a saved flight."""

    saved = await db.scalar(
        select(SavedFlight).where(
            SavedFlight.id == saved_flight_id,
            SavedFlight.user_id == user_id
        )
    )

    if not saved:
        raise HTTPException(status_code=404, detail="Saved flight not found")

    await db.delete(saved)
    await db.commit()
    return {"message": "Saved flight removed"}


# Journeys
@router.post("/journeys", response_model=JourneyResponse, status_code=201)
async def create_journey(
    request: JourneyCreate,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Create a new journey/itinerary."""

    journey = Journey(
        user_id=user_id,
        name=request.name,
        description=request.description
    )

    db.add(journey)
    await db.commit()
    await db.refresh(journey)
    return JourneyResponse.model_validate(journey, from_attributes=True)


@router.get("/journeys", response_model=List[JourneyResponse])
async def list_journeys(
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """List user's journeys."""

    result = await db.execute(
        select(Journey).options(
            selectinload(Journey.flights).selectinload(JourneyFlight.flight).selectinload(Flight.airline),
            selectinload(Journey.flights).selectinload(JourneyFlight.flight).selectinload(Flight.origin),
            selectinload(Journey.flights).selectinload(JourneyFlight.flight).selectinload(Flight.destination)
        ).where(Journey.user_id == user_id)
        .order_by(Journey.created_at.desc())
    )
    journeys = result.scalars().all()

    return [JourneyResponse.model_validate(j, from_attributes=True) for j in journeys]


@router.get("/journeys/{journey_id}", response_model=JourneyResponse)
async def get_journey(
    journey_id: uuid.UUID,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Get journey details with flight timeline."""

    journey = await db.scalar(
        select(Journey).options(
            selectinload(Journey.flights).selectinload(JourneyFlight.flight).selectinload(Flight.airline),
            selectinload(Journey.flights).selectinload(JourneyFlight.flight).selectinload(Flight.origin),
            selectinload(Journey.flights).selectinload(JourneyFlight.flight).selectinload(Flight.destination),
            selectinload(Journey.flights).selectinload(JourneyFlight.flight).selectinload(Flight.aircraft),
            selectinload(Journey.flights).selectinload(JourneyFlight.flight).selectinload(Flight.fares)
        ).where(
            Journey.id == journey_id,
            Journey.user_id == user_id
        )
    )

    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")

    return JourneyResponse.model_validate(journey, from_attributes=True)


@router.put("/journeys/{journey_id}", response_model=JourneyResponse)
async def update_journey(
    journey_id: uuid.UUID,
    request: JourneyUpdate,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Update journey details."""

    journey = await db.scalar(
        select(Journey).where(Journey.id == journey_id, Journey.user_id == user_id)
    )

    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")

    if request.name is not None:
        journey.name = request.name
    if request.description is not None:
        journey.description = request.description

    await db.commit()
    await db.refresh(journey)
    return JourneyResponse.model_validate(journey, from_attributes=True)


@router.delete("/journeys/{journey_id}")
async def delete_journey(
    journey_id: uuid.UUID,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Delete a journey."""

    journey = await db.scalar(
        select(Journey).where(Journey.id == journey_id, Journey.user_id == user_id)
    )

    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")

    await db.delete(journey)
    await db.commit()
    return {"message": "Journey deleted"}


@router.post("/journeys/{journey_id}/flights", response_model=JourneyFlightResponse, status_code=201)
async def add_flight_to_journey(
    journey_id: uuid.UUID,
    request: JourneyFlightCreate,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Add a flight to a journey."""

    journey = await db.scalar(
        select(Journey).where(Journey.id == journey_id, Journey.user_id == user_id)
    )
    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")

    flight = await db.scalar(select(Flight).where(Flight.id == request.flight_id))
    if not flight:
        raise HTTPException(status_code=404, detail="Flight not found")

    # Check if already in journey
    existing = await db.scalar(
        select(JourneyFlight).where(
            JourneyFlight.journey_id == journey_id,
            JourneyFlight.flight_id == request.flight_id
        )
    )
    if existing:
        raise HTTPException(status_code=400, detail="Flight already in journey")

    journey_flight = JourneyFlight(
        journey_id=journey_id,
        flight_id=request.flight_id,
        sequence=request.sequence
    )

    db.add(journey_flight)
    await db.commit()
    await db.refresh(journey_flight, ["flight", "flight.airline", "flight.origin", "flight.destination"])
    return JourneyFlightResponse.model_validate(journey_flight, from_attributes=True)


@router.delete("/journeys/{journey_id}/flights/{journey_flight_id}")
async def remove_flight_from_journey(
    journey_id: uuid.UUID,
    journey_flight_id: uuid.UUID,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Remove a flight from a journey."""

    journey = await db.scalar(
        select(Journey).where(Journey.id == journey_id, Journey.user_id == user_id)
    )
    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")

    jf = await db.scalar(
        select(JourneyFlight).where(
            JourneyFlight.id == journey_flight_id,
            JourneyFlight.journey_id == journey_id
        )
    )

    if not jf:
        raise HTTPException(status_code=404, detail="Journey flight not found")

    await db.delete(jf)
    await db.commit()
    return {"message": "Flight removed from journey"}


# Travel Reminders
@router.post("/reminders", response_model=TravelReminderResponse, status_code=201)
async def create_reminder(
    request: TravelReminderCreate,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Set a travel reminder."""

    flight = await db.scalar(select(Flight).where(Flight.id == request.flight_id))
    if not flight:
        raise HTTPException(status_code=404, detail="Flight not found")

    if request.remind_at > flight.scheduled_departure:
        raise HTTPException(status_code=400, detail="Reminder must be before flight departure")

    reminder = TravelReminder(
        user_id=user_id,
        flight_id=request.flight_id,
        remind_at=request.remind_at,
        message=request.message
    )

    db.add(reminder)
    await db.commit()
    await db.refresh(reminder, ["flight", "flight.airline", "flight.origin", "flight.destination"])
    return TravelReminderResponse.model_validate(reminder, from_attributes=True)


@router.get("/reminders", response_model=List[TravelReminderResponse])
async def list_reminders(
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    upcoming_only: bool = Query(True),
    db: AsyncSession = Depends(get_db)
):
    """List user's travel reminders."""

    query = select(TravelReminder).options(
        selectinload(TravelReminder.flight).selectinload(Flight.airline),
        selectinload(TravelReminder.flight).selectinload(Flight.origin),
        selectinload(TravelReminder.flight).selectinload(Flight.destination)
    ).where(TravelReminder.user_id == user_id)

    if upcoming_only:
        query = query.where(TravelReminder.remind_at >= datetime.utcnow())

    query = query.order_by(TravelReminder.remind_at.asc())
    result = await db.execute(query)
    reminders = result.scalars().all()

    return [TravelReminderResponse.model_validate(r, from_attributes=True) for r in reminders]


@router.delete("/reminders/{reminder_id}")
async def delete_reminder(
    reminder_id: uuid.UUID,
    user_id: uuid.UUID = Query(..., description="Current user ID"),
    db: AsyncSession = Depends(get_db)
):
    """Delete a travel reminder."""

    reminder = await db.scalar(
        select(TravelReminder).where(
            TravelReminder.id == reminder_id,
            TravelReminder.user_id == user_id
        )
    )

    if not reminder:
        raise HTTPException(status_code=404, detail="Reminder not found")

    await db.delete(reminder)
    await db.commit()
    return {"message": "Reminder deleted"}