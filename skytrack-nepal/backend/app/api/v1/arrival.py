from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import uuid
from datetime import datetime, timedelta

from app.core.database import get_db
from app.models.flight import Flight, Airport
from app.schemas.flight import (
    ArrivalPlannerRequest, ArrivalPlannerResponse, FlightResponse
)

router = APIRouter(prefix="/arrival-planner", tags=["airport-arrival-planner"])


@router.post("/calculate", response_model=ArrivalPlannerResponse)
async def calculate_arrival_time(
    request: ArrivalPlannerRequest,
    db: AsyncSession = Depends(get_db)
):
    """Calculate recommended airport arrival time and departure from home."""

    flight = await db.scalar(
        select(Flight).options(
            selectinload(Flight.origin),
            selectinload(Flight.airline)
        ).where(Flight.id == request.flight_id)
    )

    if not flight:
        raise HTTPException(status_code=404, detail="Flight not found")

    # Use airline/airport recommended arrival time as base
    airline_recommended = flight.origin.recommended_arrival_minutes

    # Calculate recommended arrival at airport
    scheduled_departure = flight.scheduled_departure
    recommended_arrival = scheduled_departure - timedelta(minutes=airline_recommended)

    # Calculate suggested departure from home
    suggested_departure = recommended_arrival - timedelta(minutes=request.journey_to_airport_minutes)

    # Apply user buffer
    user_buffer = request.buffer_minutes
    final_recommended_arrival = recommended_arrival - timedelta(minutes=user_buffer)
    final_suggested_departure = suggested_departure - timedelta(minutes=user_buffer)

    # Calculate time remaining
    now = datetime.utcnow()
    if final_suggested_departure > now:
        time_remaining = int((final_suggested_departure - now).total_seconds() / 60)
        countdown_seconds = int((final_suggested_departure - now).total_seconds())
    else:
        time_remaining = 0
        countdown_seconds = 0

    return ArrivalPlannerResponse(
        flight=FlightResponse.model_validate(flight, from_attributes=True),
        recommended_arrival_at_airport=final_recommended_arrival,
        suggested_departure_from_home=final_suggested_departure,
        time_remaining_minutes=time_remaining,
        countdown_seconds=countdown_seconds,
        airline_recommended_arrival_minutes=airline_recommended,
        user_buffer_minutes=user_buffer,
        journey_to_airport_minutes=request.journey_to_airport_minutes
    )


@router.get("/airport-guidance/{airport_code}")
async def get_airport_arrival_guidance(
    airport_code: str,
    db: AsyncSession = Depends(get_db)
):
    """Get airport-specific arrival guidance."""

    airport = await db.scalar(
        select(Airport).where(Airport.iata_code == airport_code.upper())
    )

    if not airport:
        raise HTTPException(status_code=404, detail="Airport not found")

    return {
        "airport": {
            "iata_code": airport.iata_code,
            "name": airport.name,
            "city": airport.city
        },
        "recommended_arrival_minutes": airport.recommended_arrival_minutes,
        "guidance": get_airport_guidance(airport),
        "note": "These are general guidelines. Always check with your airline for specific requirements."
    }


def get_airport_guidance(airport: Airport) -> dict:
    """Get detailed airport guidance."""
    # Domestic vs international
    is_international = airport.country != "Nepal"

    base_guidance = {
        "check_in_opens_hours_before": 3 if is_international else 2,
        "check_in_closes_minutes_before": 60 if is_international else 45,
        "baggage_drop_closes_minutes_before": 60 if is_international else 45,
        "security_clearance_minutes_before": 45 if is_international else 30,
        "gate_arrival_minutes_before": 30,
        "boarding_starts_minutes_before": 45 if is_international else 30,
        "boarding_closes_minutes_before": 15
    }

    if is_international:
        base_guidance.update({
            "immigration_time_estimate_minutes": 30,
            "customs_time_estimate_minutes": 20,
            "visa_check_required": True
        })

    return base_guidance