from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
import uuid
from datetime import datetime, timedelta

from app.core.database import get_db
from app.models.flight import Flight, Fare, User
from app.schemas.flight import (
    BookingHandoffRequest, BookingHandoffResponse, PassengerDetail,
    FlightResponse, FareResponse
)

router = APIRouter(prefix="/booking", tags=["booking"])


@router.post("/handoff", response_model=BookingHandoffResponse)
async def create_booking_handoff(
    request: BookingHandoffRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Create a booking handoff to the official Buddha Air booking system.

    This does NOT process payment or confirm booking.
    It prepares passenger data and redirects to the official booking portal.
    """

    # Validate flight exists and is bookable
    flight = await db.scalar(
        select(Flight).options(
            selectinload(Flight.airline),
            selectinload(Flight.origin),
            selectinload(Flight.destination)
        ).where(Flight.id == request.flight_id)
    )

    if not flight:
        raise HTTPException(status_code=404, detail="Flight not found")

    if flight.status.value in ["CANCELLED", "DIVERTED"]:
        raise HTTPException(status_code=400, detail="Flight is not available for booking")

    # Validate fare exists and is valid
    fare = await db.scalar(
        select(Fare).where(
            Fare.id == request.fare_id,
            Fare.flight_id == request.fare_id
        )
    )

    if not fare:
        raise HTTPException(status_code=404, detail="Fare not found for this flight")

    # Check fare validity
    now = datetime.utcnow()
    if not (fare.valid_from <= now <= fare.valid_until):
        raise HTTPException(status_code=400, detail="Fare is no longer valid")

    # Check seat availability
    if fare.available_seats is not None and fare.available_seats <= 0:
        raise HTTPException(status_code=400, detail="No seats available for this fare")

    # Validate passenger details
    if not request.passenger_details:
        raise HTTPException(status_code=400, detail="At least one passenger required")

    adult_count = sum(1 for p in request.passenger_details if p.passenger_type == "ADULT")
    child_count = sum(1 for p in request.passenger_details if p.passenger_type == "CHILD")
    infant_count = sum(1 for p in request.passenger_details if p.passenger_type == "INFANT")

    if adult_count < 1:
        raise HTTPException(status_code=400, detail="At least one adult passenger required")

    # In a real implementation, this would integrate with Buddha Air's booking API
    # For now, we return the official booking URL with a clear message

    buddha_air_booking_url = "https://booking.buddhaair.com"  # Official booking portal

    # Build redirect URL with query parameters (in production, use secure token)
    redirect_params = {
        "flight_number": flight.flight_number,
        "departure_date": flight.scheduled_departure.strftime("%Y-%m-%d"),
        "origin": flight.origin.iata_code,
        "destination": flight.destination.iata_code,
        "fare_category": fare.category.value,
        "adults": adult_count,
        "children": child_count,
        "infants": infant_count,
        "source": "skytrack_nepal"
    }

    from urllib.parse import urlencode
    redirect_url = f"{buddha_air_booking_url}?{urlencode(redirect_params)}"

    return BookingHandoffResponse(
        redirect_url=redirect_url,
        booking_reference=None,  # Only provided after successful booking on official site
        message=(
            "You are being redirected to the official Buddha Air booking portal. "
            "Complete your booking there to receive a confirmed booking reference. "
            "SKYTRACK NEPAL does not process payments or confirm bookings."
        ),
        expires_at=now + timedelta(minutes=30)
    )


@router.get("/confirmation/{booking_reference}")
async def verify_booking_confirmation(
    booking_reference: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Verify a booking confirmation through authorized integration.

    Only returns confirmation if verified through official Buddha Air systems.
    """
    # In production, this would call Buddha Air's API to verify the booking
    # For now, return a clear message that verification requires official integration

    return {
        "booking_reference": booking_reference,
        "verified": False,
        "message": (
            "Booking verification requires integration with Buddha Air's official systems. "
            "Please check your booking confirmation email from Buddha Air or "
            "log in to your Buddha Air account to verify your booking."
        ),
        "verified_at": None,
        "data_source": "UNAVAILABLE"
    }