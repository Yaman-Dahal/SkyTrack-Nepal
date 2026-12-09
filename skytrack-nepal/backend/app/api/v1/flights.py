from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload
from typing import List, Optional
from datetime import datetime, timedelta
import uuid

from app.core.database import get_db
from app.models.flight import (
    Flight, Airport, Airline, Aircraft, Fare, FlightTrackingPoint,
    FlightStatus, DataSourceType, FareCategory, FareSourceType
)
from app.schemas.flight import (
    FlightSearchParams, FlightSearchResult, FlightResponse, FlightDetailResponse,
    FareResponse, FareComparisonRequest, FareCalendarDay, FlightTrackingResponse,
    FlightTrackingPointResponse, FlightTimelineEvent, DataSourceType as SchemaDataSourceType,
    FlightStatus as SchemaFlightStatus, FareCategory as SchemaFareCategory,
    SortOption
)

router = APIRouter(prefix="/flights", tags=["flights"])


@router.get("/search", response_model=List[FlightSearchResult])
async def search_flights(
    origin: str = Query(..., min_length=3, max_length=3, description="Origin airport IATA code"),
    destination: str = Query(..., min_length=3, max_length=3, description="Destination airport IATA code"),
    departure_date: str = Query(..., description="Departure date (YYYY-MM-DD)"),
    return_date: Optional[str] = Query(None, description="Return date for round trip (YYYY-MM-DD)"),
    trip_type: str = Query("one_way", pattern="^(one_way|round_trip)$"),
    adults: int = Query(1, ge=1, le=9),
    children: int = Query(0, ge=0, le=8),
    nationality: Optional[str] = Query(None),
    promo_code: Optional[str] = Query(None),
    sort_by: SortOption = Query(SortOption.CHEAPEST),
    db: AsyncSession = Depends(get_db)
):
    """Search for flights between origin and destination on a specific date."""

    try:
        dep_date = datetime.fromisoformat(departure_date).replace(hour=0, minute=0, second=0)
        dep_date_end = dep_date + timedelta(days=1)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid departure_date format. Use YYYY-MM-DD")

    # Get origin and destination airports
    origin_airport = await db.scalar(
        select(Airport).where(Airport.iata_code == origin.upper())
    )
    dest_airport = await db.scalar(
        select(Airport).where(Airport.iata_code == destination.upper())
    )

    if not origin_airport or not dest_airport:
        raise HTTPException(status_code=404, detail="Origin or destination airport not found")

    # Build query for flights
    query = select(Flight).options(
        selectinload(Flight.airline),
        selectinload(Flight.origin),
        selectinload(Flight.destination),
        selectinload(Flight.aircraft),
        selectinload(Flight.fares)
    ).where(
        and_(
            Flight.origin_id == origin_airport.id,
            Flight.destination_id == dest_airport.id,
            Flight.scheduled_departure >= dep_date,
            Flight.scheduled_departure < dep_date_end,
            Flight.status != FlightStatus.CANCELLED
        )
    )

    result = await db.execute(query)
    flights = result.scalars().all()

    # If no flights found, return demo data indicator
    if not flights:
        return []

    # Build results with fares
    search_results = []
    for flight in flights:
        # Filter valid fares for the travel date
        valid_fares = [
            f for f in flight.fares
            if f.valid_from <= dep_date <= f.valid_until
            and (f.available_seats is None or f.available_seats > 0)
        ]

        if not valid_fares:
            continue

        # Sort fares by total_fare
        valid_fares.sort(key=lambda f: f.total_fare)
        cheapest = valid_fares[0] if valid_fares else None

        search_results.append(FlightSearchResult(
            flight=FlightResponse.model_validate(flight, from_attributes=True),
            fares=[FareResponse.model_validate(f, from_attributes=True) for f in valid_fares],
            cheapest_fare=FareResponse.model_validate(cheapest, from_attributes=True) if cheapest else None
        ))

    # Apply sorting
    if sort_by == SortOption.CHEAPEST:
        search_results.sort(key=lambda r: r.cheapest_fare.total_fare if r.cheapest_fare else float('inf'))
    elif sort_by == SortOption.EARLIEST_DEPARTURE:
        search_results.sort(key=lambda r: r.flight.scheduled_departure)
    elif sort_by == SortOption.SHORTEST_DURATION:
        search_results.sort(key=lambda r: r.flight.duration_minutes)

    return search_results


@router.get("/airports", response_model=List[dict])
async def list_airports(db: AsyncSession = Depends(get_db)):
    """List all airports for autocomplete."""
    result = await db.execute(select(Airport))
    airports = result.scalars().all()
    return [
        {"iata_code": a.iata_code, "name": a.name, "city": a.city, "country": a.country}
        for a in airports
    ]


@router.get("/{flight_id}", response_model=FlightDetailResponse)
async def get_flight_detail(
    flight_id: uuid.UUID,
    db: AsyncSession = Depends(get_db)
):
    """Get detailed flight information with timeline and tracking."""

    flight = await db.scalar(
        select(Flight).options(
            selectinload(Flight.airline),
            selectinload(Flight.origin),
            selectinload(Flight.destination),
            selectinload(Flight.aircraft),
            selectinload(Flight.fares),
            selectinload(Flight.tracking_points)
        ).where(Flight.id == flight_id)
    )

    if not flight:
        raise HTTPException(status_code=404, detail="Flight not found")

    # Build timeline
    timeline = build_flight_timeline(flight)

    # Build tracking response
    tracking = None
    if flight.tracking_points:
        latest_point = max(flight.tracking_points, key=lambda p: p.timestamp)
        tracking = FlightTrackingResponse(
            flight=FlightResponse.model_validate(flight, from_attributes=True),
            current_position=FlightTrackingPointResponse.model_validate(latest_point, from_attributes=True),
            route=[FlightTrackingPointResponse.model_validate(p, from_attributes=True) for p in flight.tracking_points],
            progress_percentage=calculate_progress(flight),
            estimated_arrival=flight.estimated_arrival or flight.scheduled_arrival,
            data_source=SchemaDataSourceType(flight.data_source.value),
            last_updated=flight.last_updated
        )

    return FlightDetailResponse(
        **FlightResponse.model_validate(flight, from_attributes=True).model_dump(),
        fares=[FareResponse.model_validate(f, from_attributes=True) for f in flight.fares],
        timeline=timeline,
        tracking=tracking
    )


@router.get("/{flight_id}/tracking", response_model=FlightTrackingResponse)
async def get_flight_tracking(
    flight_id: uuid.UUID,
    db: AsyncSession = Depends(get_db)
):
    """Get real-time flight tracking data."""

    flight = await db.scalar(
        select(Flight).options(
            selectinload(Flight.tracking_points),
            selectinload(Flight.origin),
            selectinload(Flight.destination),
            selectinload(Flight.airline),
            selectinload(Flight.aircraft)
        ).where(Flight.id == flight_id)
    )

    if not flight:
        raise HTTPException(status_code=404, detail="Flight not found")

    if not flight.tracking_points:
        return FlightTrackingResponse(
            flight=FlightResponse.model_validate(flight, from_attributes=True),
            current_position=None,
            route=[],
            progress_percentage=0,
            estimated_arrival=flight.estimated_arrival or flight.scheduled_arrival,
            data_source=SchemaDataSourceType.UNAVAILABLE,
            last_updated=flight.last_updated
        )

    latest_point = max(flight.tracking_points, key=lambda p: p.timestamp)

    return FlightTrackingResponse(
        flight=FlightResponse.model_validate(flight, from_attributes=True),
        current_position=FlightTrackingPointResponse.model_validate(latest_point, from_attributes=True),
        route=[FlightTrackingPointResponse.model_validate(p, from_attributes=True) for p in flight.tracking_points],
        progress_percentage=calculate_progress(flight),
        estimated_arrival=flight.estimated_arrival or flight.scheduled_arrival,
        data_source=SchemaDataSourceType(flight.tracking_points[-1].data_source.value) if flight.tracking_points else SchemaDataSourceType.UNAVAILABLE,
        last_updated=flight.last_updated
    )


@router.post("/fare-comparison", response_model=List[FareCalendarDay])
async def compare_fares(
    request: FareComparisonRequest,
    db: AsyncSession = Depends(get_db)
):
    """Compare fares across a date range."""

    origin_airport = await db.scalar(
        select(Airport).where(Airport.iata_code == request.origin.upper())
    )
    dest_airport = await db.scalar(
        select(Airport).where(Airport.iata_code == request.destination.upper())
    )

    if not origin_airport or not dest_airport:
        raise HTTPException(status_code=404, detail="Airport not found")

    results = []
    current_date = request.start_date.replace(hour=0, minute=0, second=0)
    end_date = request.end_date.replace(hour=0, minute=0, second=0)

    while current_date <= end_date:
        next_date = current_date + timedelta(days=1)

        query = select(Flight).options(
            selectinload(Flight.fares)
        ).where(
            and_(
                Flight.origin_id == origin_airport.id,
                Flight.destination_id == dest_airport.id,
                Flight.scheduled_departure >= current_date,
                Flight.scheduled_departure < next_date,
                Flight.status != FlightStatus.CANCELLED
            )
        )

        result = await db.execute(query)
        flights = result.scalars().all()

        cheapest_fare = None
        cheapest_category = None
        data_source = SchemaDataSourceType.UNAVAILABLE
        flights_count = len(flights)

        for flight in flights:
            for fare in flight.fares:
                if fare.valid_from <= current_date <= fare.valid_until:
                    if cheapest_fare is None or fare.total_fare < cheapest_fare:
                        cheapest_fare = fare.total_fare
                        cheapest_category = fare.category
                        data_source = SchemaDataSourceType(fare.source_type.value)

        results.append(FareCalendarDay(
            date=current_date,
            cheapest_fare=cheapest_fare,
            fare_category=cheapest_category,
            data_source=data_source,
            flights_count=flights_count
        ))

        current_date = next_date

    return results


def build_flight_timeline(flight: Flight) -> List[FlightTimelineEvent]:
    """Build flight timeline from actual data."""
    timeline = []

    # Scheduled
    timeline.append(FlightTimelineEvent(
        stage="SCHEDULED",
        scheduled_time=flight.scheduled_departure,
        completed=True,
        data_source=SchemaDataSourceType(flight.data_source.value)
    ))

    # Check-in (typically 2-3 hours before departure)
    checkin_time = flight.scheduled_departure - timedelta(hours=3)
    timeline.append(FlightTimelineEvent(
        stage="CHECK_IN",
        scheduled_time=checkin_time,
        completed=flight.status.value in ["BOARDING", "DEPARTED", "EN_ROUTE", "LANDED"],
        data_source=SchemaDataSourceType.SCHEDULED
    ))

    # Boarding (typically 30-45 min before departure)
    boarding_time = flight.scheduled_departure - timedelta(minutes=45)
    timeline.append(FlightTimelineEvent(
        stage="BOARDING",
        scheduled_time=boarding_time,
        estimated_time=flight.estimated_departure,
        completed=flight.status.value in ["DEPARTED", "EN_ROUTE", "LANDED"],
        data_source=SchemaDataSourceType(flight.data_source.value) if flight.estimated_departure else SchemaDataSourceType.SCHEDULED
    ))

    # Departed
    timeline.append(FlightTimelineEvent(
        stage="DEPARTED",
        scheduled_time=flight.scheduled_departure,
        estimated_time=flight.estimated_departure,
        actual_time=flight.actual_departure,
        completed=flight.status.value in ["EN_ROUTE", "LANDED"],
        data_source=SchemaDataSourceType(flight.data_source.value)
    ))

    # En route
    timeline.append(FlightTimelineEvent(
        stage="EN_ROUTE",
        estimated_time=flight.estimated_departure,
        actual_time=flight.actual_departure,
        completed=flight.status.value == "LANDED",
        data_source=SchemaDataSourceType(flight.data_source.value)
    ))

    # Landed
    timeline.append(FlightTimelineEvent(
        stage="LANDED",
        scheduled_time=flight.scheduled_arrival,
        estimated_time=flight.estimated_arrival,
        actual_time=flight.actual_arrival,
        completed=flight.status.value == "LANDED",
        data_source=SchemaDataSourceType(flight.data_source.value)
    ))

    return timeline


def calculate_progress(flight: Flight) -> float:
    """Calculate flight progress percentage."""
    if flight.status == FlightStatus.LANDED:
        return 100.0
    if flight.status in [FlightStatus.SCHEDULED, FlightStatus.CHECK_IN, FlightStatus.BOARDING]:
        return 0.0
    if flight.status == FlightStatus.DEPARTED and flight.actual_departure:
        return 5.0
    if flight.status == FlightStatus.EN_ROUTE and flight.actual_departure and flight.estimated_arrival:
        now = datetime.utcnow()
        total = (flight.estimated_arrival - flight.actual_departure).total_seconds()
        elapsed = (now - flight.actual_departure).total_seconds()
        if total > 0:
            return min(95.0, max(5.0, (elapsed / total) * 100))
    return 0.0