from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from sqlalchemy.orm import selectinload
from typing import List, Optional
from datetime import datetime, timedelta
import uuid

from app.core.database import get_db
from app.models.flight import (
    Flight, Fare, Airport, Airline,
    FareCategory, FareSourceType, DataSourceType, FlightStatus
)
from app.schemas.flight import (
    FareResponse, FareComparisonRequest, FareCalendarDay,
    DataSourceType as SchemaDataSourceType, FareCategory as SchemaFareCategory,
    FareSourceType as SchemaFareSourceType
)

router = APIRouter(prefix="/fares", tags=["fare-intelligence"])


@router.get("/search", response_model=List[FareResponse])
async def search_route_fares(
    origin: str = Query(..., min_length=3, max_length=3),
    destination: str = Query(..., min_length=3, max_length=3),
    departure_date: str = Query(..., description="Departure date (YYYY-MM-DD)"),
    trip_type: str = Query("one_way", pattern="^(one_way|round_trip)$"),
    adults: int = Query(1, ge=1, le=9),
    children: int = Query(0, ge=0, le=8),
    db: AsyncSession = Depends(get_db)
):
    """Search for fares on a specific route and date."""

    try:
        dep_date = datetime.fromisoformat(departure_date).replace(hour=0, minute=0, second=0)
        dep_date_end = dep_date + timedelta(days=1)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    origin_airport = await db.scalar(
        select(Airport).where(Airport.iata_code == origin.upper())
    )
    dest_airport = await db.scalar(
        select(Airport).where(Airport.iata_code == destination.upper())
    )

    if not origin_airport or not dest_airport:
        raise HTTPException(status_code=404, detail="Airport not found")

    query = select(Fare).options(
        selectinload(Fare.flight).selectinload(Flight.airline),
        selectinload(Fare.flight).selectinload(Flight.origin),
        selectinload(Fare.flight).selectinload(Flight.destination),
    ).join(Flight).where(
        and_(
            Flight.origin_id == origin_airport.id,
            Flight.destination_id == dest_airport.id,
            Flight.scheduled_departure >= dep_date,
            Flight.scheduled_departure < dep_date_end,
            Flight.status != FlightStatus.CANCELLED,
            Fare.valid_from <= dep_date,
            Fare.valid_until >= dep_date
        )
    )

    result = await db.execute(query)
    fares = result.scalars().all()

    # Group by source type for clarity
    published = [f for f in fares if f.source_type == FareSourceType.PUBLISHED]
    live_quoted = [f for f in fares if f.source_type == FareSourceType.LIVE_QUOTED]
    historical = [f for f in fares if f.source_type == FareSourceType.HISTORICAL]
    estimated = [f for f in fares if f.source_type == FareSourceType.ESTIMATED]

    # Return with clear source classification
    response = []
    for fare in published + live_quoted + historical + estimated:
        response.append(FareResponse.model_validate(fare, from_attributes=True))

    return response


@router.get("/comparison", response_model=List[FareCalendarDay])
async def compare_fares_across_dates(
    origin: str = Query(..., min_length=3, max_length=3),
    destination: str = Query(..., min_length=3, max_length=3),
    start_date: str = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (YYYY-MM-DD)"),
    trip_type: str = Query("one_way", pattern="^(one_way|round_trip)$"),
    adults: int = Query(1, ge=1, le=9),
    children: int = Query(0, ge=0, le=8),
    db: AsyncSession = Depends(get_db)
):
    """Compare fares across a date range with clear source classification."""

    try:
        start = datetime.fromisoformat(start_date).replace(hour=0, minute=0, second=0)
        end = datetime.fromisoformat(end_date).replace(hour=0, minute=0, second=0)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    if start > end:
        raise HTTPException(status_code=400, detail="start_date must be before end_date")

    if (end - start).days > 90:
        raise HTTPException(status_code=400, detail="Date range cannot exceed 90 days")

    origin_airport = await db.scalar(
        select(Airport).where(Airport.iata_code == origin.upper())
    )
    dest_airport = await db.scalar(
        select(Airport).where(Airport.iata_code == destination.upper())
    )

    if not origin_airport or not dest_airport:
        raise HTTPException(status_code=404, detail="Airport not found")

    results = []
    current = start

    while current <= end:
        next_day = current + timedelta(days=1)

        query = select(Fare).options(
            selectinload(Fare.flight)
        ).join(Flight).where(
            and_(
                Flight.origin_id == origin_airport.id,
                Flight.destination_id == dest_airport.id,
                Flight.scheduled_departure >= current,
                Flight.scheduled_departure < next_day,
                Flight.status != FlightStatus.CANCELLED,
                Fare.valid_from <= current,
                Fare.valid_until >= current
            )
        )

        result = await db.execute(query)
        fares = result.scalars().all()

        # Categorize by source type
        published_fares = [f for f in fares if f.source_type == FareSourceType.PUBLISHED]
        live_fares = [f for f in fares if f.source_type == FareSourceType.LIVE_QUOTED]
        historical_fares = [f for f in fares if f.source_type == FareSourceType.HISTORICAL]
        estimated_fares = [f for f in fares if f.source_type == FareSourceType.ESTIMATED]

        # Prefer published > live > historical > estimated
        cheapest = None
        cheapest_category = None
        data_source = SchemaDataSourceType.UNAVAILABLE

        for fare_list, source_priority in [
            (published_fares, SchemaDataSourceType.SCHEDULED),
            (live_fares, SchemaDataSourceType.LIVE),
            (historical_fares, SchemaDataSourceType.HISTORICAL),
            (estimated_fares, SchemaDataSourceType.ESTIMATED)
        ]:
            if fare_list:
                cheapest = min(fare_list, key=lambda f: f.total_fare)
                cheapest_category = cheapest.category
                data_source = source_priority
                break

        results.append(FareCalendarDay(
            date=current,
            cheapest_fare=cheapest.total_fare if cheapest else None,
            fare_category=cheapest_category,
            data_source=data_source,
            flights_count=len(fares)
        ))

        current = next_day

    return results


@router.get("/categories", response_model=List[dict])
async def get_fare_categories():
    """Get all fare categories with descriptions."""
    return [
        {
            "code": cat.value,
            "name": cat.value.replace("_", " ").title(),
            "description": get_category_description(cat)
        }
        for cat in FareCategory
    ]


def get_category_description(category: FareCategory) -> str:
    descriptions = {
        FareCategory.ECONOMY: "Standard economy class with basic baggage allowance",
        FareCategory.PREMIUM_ECONOMY: "Enhanced economy with extra legroom and priority services",
        FareCategory.BUSINESS: "Business class with premium services and lounge access",
        FareCategory.FIRST: "First class with highest level of service and privacy"
    }
    return descriptions.get(category, "")


@router.get("/components/{fare_id}")
async def get_fare_components(
    fare_id: uuid.UUID,
    db: AsyncSession = Depends(get_db)
):
    """Get detailed fare breakdown."""
    fare = await db.scalar(select(Fare).where(Fare.id == fare_id))
    if not fare:
        raise HTTPException(status_code=404, detail="Fare not found")

    return {
        "fare_id": str(fare.id),
        "category": fare.category.value,
        "source_type": fare.source_type.value,
        "components": {
            "base_fare": fare.base_fare,
            "taxes": fare.taxes,
            "fuel_surcharge": fare.fuel_surcharge,
            "total": fare.total_fare
        },
        "currency": fare.currency,
        "baggage": {
            "allowance_kg": fare.baggage_allowance_kg,
            "allowance_pieces": fare.baggage_allowance_pieces
        },
        "conditions": {
            "refundable": fare.refundable,
            "refund_conditions": fare.refund_conditions,
            "changeable": fare.changeable,
            "change_conditions": fare.change_conditions,
            "change_fee": fare.change_fee
        },
        "validity": {
            "valid_from": fare.valid_from.isoformat(),
            "valid_until": fare.valid_until.isoformat()
        },
        "availability": {
            "available_seats": fare.available_seats
        },
        "price_validity_note": get_price_validity_note(fare.source_type)
    }


def get_price_validity_note(source_type: FareSourceType) -> str:
    notes = {
        FareSourceType.PUBLISHED: "Published fare - subject to availability and change without notice",
        FareSourceType.LIVE_QUOTED: "Live quoted fare - valid for immediate booking only",
        FareSourceType.HISTORICAL: "Historical fare - for reference only, not bookable",
        FareSourceType.ESTIMATED: "Estimated fare - based on historical data, not guaranteed"
    }
    return notes.get(source_type, "")