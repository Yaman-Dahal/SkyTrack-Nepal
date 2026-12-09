from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, extract
from sqlalchemy.orm import selectinload
from typing import List, Optional
import uuid
from datetime import datetime, timedelta

from app.core.database import get_db
from app.models.flight import (
    Flight, Airport, Airline, Fare, FlightTrackingPoint,
    FlightStatus, FareCategory, FareSourceType, DataSourceType
)
from app.schemas.flight import (
    RouteAnalytics, DelayRecord, AirportActivity, AirportResponse,
    FareCalendarDay, DataSourceType as SchemaDataSourceType
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/route/{origin_code}/{destination_code}", response_model=RouteAnalytics)
async def get_route_analytics(
    origin_code: str,
    destination_code: str,
    days: int = Query(30, ge=1, le=365, description="Reporting period in days"),
    db: AsyncSession = Depends(get_db)
):
    """Get passenger-oriented analytics for a route."""

    origin = await db.scalar(select(Airport).where(Airport.iata_code == origin_code.upper()))
    destination = await db.scalar(select(Airport).where(Airport.iata_code == destination_code.upper()))

    if not origin or not destination:
        raise HTTPException(status_code=404, detail="Airport not found")

    since_date = datetime.utcnow() - timedelta(days=days)

    # Get all flights in period
    flights_query = select(Flight).where(
        and_(
            Flight.origin_id == origin.id,
            Flight.destination_id == destination.id,
            Flight.scheduled_departure >= since_date
        )
    )
    flights_result = await db.execute(flights_query)
    flights = flights_result.scalars().all()

    if not flights:
        return RouteAnalytics(
            route=f"{origin_code.upper()}-{destination_code.upper()}",
            origin=AirportResponse.model_validate(origin, from_attributes=True),
            destination=AirportResponse.model_validate(destination, from_attributes=True),
            reporting_period_days=days,
            sample_size=0
        )

    flight_ids = [f.id for f in flights]

    # Lowest verified fare (published or live quoted only)
    fare_query = select(Fare).where(
        and_(
            Fare.flight_id.in_(flight_ids),
            Fare.source_type.in_([FareSourceType.PUBLISHED, FareSourceType.LIVE_QUOTED]),
            Fare.valid_from <= datetime.utcnow(),
            Fare.valid_until >= datetime.utcnow()
        )
    )
    fare_result = await db.execute(fare_query)
    verified_fares = fare_result.scalars().all()

    lowest_verified = min(verified_fares, key=lambda f: f.total_fare) if verified_fares else None

    # Fare variation by date
    fare_variation = []
    for i in range(days):
        check_date = (datetime.utcnow() - timedelta(days=i)).replace(hour=0, minute=0, second=0)
        next_date = check_date + timedelta(days=1)

        daily_flights = [f for f in flights if check_date <= f.scheduled_departure < next_date]
        daily_flight_ids = [f.id for f in daily_flights]

        if daily_flight_ids:
            daily_fares = await db.execute(
                select(Fare).where(
                    and_(
                        Fare.flight_id.in_(daily_flight_ids),
                        Fare.valid_from <= check_date,
                        Fare.valid_until >= check_date
                    )
                )
            )
            daily_fare_list = daily_fares.scalars().all()

            published = [f for f in daily_fare_list if f.source_type == FareSourceType.PUBLISHED]
            live = [f for f in daily_fare_list if f.source_type == FareSourceType.LIVE_QUOTED]
            historical = [f for f in daily_fare_list if f.source_type == FareSourceType.HISTORICAL]
            estimated = [f for f in daily_fare_list if f.source_type == FareSourceType.ESTIMATED]

            cheapest = None
            cheapest_cat = None
            data_source = SchemaDataSourceType.UNAVAILABLE

            for fare_list, src in [
                (published, SchemaDataSourceType.SCHEDULED),
                (live, SchemaDataSourceType.LIVE),
                (historical, SchemaDataSourceType.HISTORICAL),
                (estimated, SchemaDataSourceType.ESTIMATED)
            ]:
                if fare_list:
                    cheapest = min(fare_list, key=lambda f: f.total_fare)
                    cheapest_cat = cheapest.category
                    data_source = src
                    break

            fare_variation.append(FareCalendarDay(
                date=check_date,
                cheapest_fare=cheapest.total_fare if cheapest else None,
                fare_category=cheapest_cat,
                data_source=data_source,
                flights_count=len(daily_flights)
            ))

    fare_variation.reverse()  # Chronological order

    # Flight frequency
    flight_frequency = len(flights) * 7 / days  # per week

    # Average duration
    avg_duration = sum(f.duration_minutes for f in flights) / len(flights)

    # Delay history
    delay_history = []
    for flight in flights:
        if flight.delay_minutes > 15:  # Only significant delays
            delay_history.append(DelayRecord(
                date=flight.scheduled_departure,
                flight_number=flight.flight_number,
                delay_minutes=flight.delay_minutes,
                reason=None  # Would come from operational data
            ))

    delay_history.sort(key=lambda d: d.date, reverse=True)

    # Punctuality
    on_time = sum(1 for f in flights if f.delay_minutes <= 15)
    punctuality = (on_time / len(flights)) * 100 if flights else 0

    return RouteAnalytics(
        route=f"{origin_code.upper()}-{destination_code.upper()}",
        origin=AirportResponse.model_validate(origin, from_attributes=True),
        destination=AirportResponse.model_validate(destination, from_attributes=True),
        lowest_verified_fare=lowest_verified.total_fare if lowest_verified else None,
        fare_variation=fare_variation,
        flight_frequency_per_week=round(flight_frequency, 1),
        average_duration_minutes=round(avg_duration, 1),
        delay_history=delay_history[:50],  # Limit to 50 most recent
        punctuality_percentage=round(punctuality, 1),
        reporting_period_days=days,
        sample_size=len(flights)
    )


@router.get("/airport-activity/{airport_code}", response_model=AirportActivity)
async def get_airport_activity(
    airport_code: str,
    db: AsyncSession = Depends(get_db)
):
    """Get today's airport activity."""

    airport = await db.scalar(select(Airport).where(Airport.iata_code == airport_code.upper()))
    if not airport:
        raise HTTPException(status_code=404, detail="Airport not found")

    today = datetime.utcnow().replace(hour=0, minute=0, second=0)
    tomorrow = today + timedelta(days=1)

    # Departures
    dep_query = select(Flight).where(
        and_(
            Flight.origin_id == airport.id,
            Flight.scheduled_departure >= today,
            Flight.scheduled_departure < tomorrow
        )
    )
    dep_result = await db.execute(dep_query)
    departures = dep_result.scalars().all()

    # Arrivals
    arr_query = select(Flight).where(
        and_(
            Flight.destination_id == airport.id,
            Flight.scheduled_arrival >= today,
            Flight.scheduled_arrival < tomorrow
        )
    )
    arr_result = await db.execute(arr_query)
    arrivals = arr_result.scalars().all()

    return AirportActivity(
        airport=AirportResponse.model_validate(airport, from_attributes=True),
        departures_today=len(departures),
        arrivals_today=len(arrivals),
        delayed_departures=sum(1 for f in departures if f.delay_minutes > 15),
        delayed_arrivals=sum(1 for f in arrivals if f.delay_minutes > 15),
        cancelled_flights=sum(1 for f in departures if f.status == FlightStatus.CANCELLED) +
                         sum(1 for f in arrivals if f.status == FlightStatus.CANCELLED)
    )


@router.get("/airline-punctuality/{airline_code}")
async def get_airline_punctuality(
    airline_code: str,
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db)
):
    """Get airline punctuality statistics."""

    airline = await db.scalar(select(Airline).where(Airline.iata_code == airline_code.upper()))
    if not airline:
        raise HTTPException(status_code=404, detail="Airline not found")

    since_date = datetime.utcnow() - timedelta(days=days)

    query = select(Flight).where(
        and_(
            Flight.airline_id == airline.id,
            Flight.scheduled_departure >= since_date
        )
    )
    result = await db.execute(query)
    flights = result.scalars().all()

    if not flights:
        return {
            "airline": {"iata_code": airline.iata_code, "name": airline.name},
            "reporting_period_days": days,
            "sample_size": 0,
            "punctuality_percentage": 0,
            "average_delay_minutes": 0,
            "cancellation_rate": 0
        }

    on_time = sum(1 for f in flights if f.delay_minutes <= 15)
    total_delay = sum(f.delay_minutes for f in flights)
    cancelled = sum(1 for f in flights if f.status == FlightStatus.CANCELLED)

    return {
        "airline": {"iata_code": airline.iata_code, "name": airline.name},
        "reporting_period_days": days,
        "sample_size": len(flights),
        "punctuality_percentage": round((on_time / len(flights)) * 100, 1),
        "average_delay_minutes": round(total_delay / len(flights), 1) if flights else 0,
        "cancellation_rate": round((cancelled / len(flights)) * 100, 1)
    }


@router.get("/fleet")
async def get_fleet_info(db: AsyncSession = Depends(get_db)):
    """Get fleet information with aircraft details."""

    from app.models.flight import Aircraft
    result = await db.execute(
        select(Aircraft).options(selectinload(Aircraft.airline))
    )
    aircraft = result.scalars().all()

    fleet_by_airline = {}
    for ac in aircraft:
        airline_key = ac.airline.iata_code if ac.airline else "Unknown"
        if airline_key not in fleet_by_airline:
            fleet_by_airline[airline_key] = {
                "airline": ac.airline.name if ac.airline else "Unknown",
                "aircraft": []
            }
        fleet_by_airline[airline_key]["aircraft"].append({
            "registration": ac.registration,
            "type_code": ac.type_code,
            "type_name": ac.type_name,
            "manufacturer": ac.manufacturer
        })

    return {
        "total_aircraft": len(aircraft),
        "by_airline": fleet_by_airline,
        "data_source": "SCHEDULED",
        "last_updated": datetime.utcnow().isoformat()
    }