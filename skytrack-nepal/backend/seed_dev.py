"""Seed the development database with realistic SkyTrack Nepal data.

Usage (from the backend directory, with the virtualenv active):

    python seed_dev.py

The script is idempotent: it does nothing if airports are already present.
Pass --force to wipe existing rows and reseed.
"""

from __future__ import annotations

import asyncio
import sys
import uuid
from datetime import datetime, timedelta

from passlib.context import CryptContext
from sqlalchemy import delete, func, select

from app.core.database import async_session_maker
from app.models.flight import (
    Aircraft,
    Airline,
    Airport,
    DataSourceType,
    Fare,
    FareCategory,
    FareSourceType,
    Flight,
    FlightStatus,
    FlightTrackingPoint,
    Journey,
    JourneyFlight,
    NotificationPreference,
    SavedFlight,
    TravelReminder,
    User,
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

AIRPORTS = [
    ("KTM", "VNKT", "Tribhuvan International Airport", "Kathmandu", 27.6966, 85.3591, 120),
    ("PKR", "VNPK", "Pokhara Regional International Airport", "Pokhara", 28.2009, 83.9821, 90),
    ("BHR", "VNBP", "Bharatpur Airport", "Bharatpur", 27.6781, 84.4294, 75),
    ("BDP", "VNCG", "Bhadrapur Airport", "Bhadrapur", 26.5708, 88.0792, 75),
    ("BIR", "VNVT", "Biratnagar Airport", "Biratnagar", 26.4815, 87.2639, 75),
    ("KEP", "VNNG", "Nepalgunj Airport", "Nepalgunj", 28.1033, 81.6665, 75),
    ("DHI", "VNDH", "Dhangadhi Airport", "Dhangadhi", 28.7533, 80.5819, 75),
    ("SIF", "VNSI", "Simara Airport", "Simara", 27.1595, 84.9801, 60),
    ("JMO", "VNJS", "Jomsom Airport", "Jomsom", 28.7804, 83.7231, 60),
    ("TMI", "VNTR", "Tumlingtar Airport", "Tumlingtar", 27.3150, 87.1933, 60),
    ("BWA", "VNBW", "Gautam Buddha International Airport", "Bhairahawa", 27.5057, 83.4162, 90),
    ("JUM", "VNJL", "Jumla Airport", "Jumla", 29.2742, 82.1933, 60),
]

AIRLINES = [
    ("U4", "BHA", "Buddha Air"),
    ("YT", "NYT", "Yeti Airlines"),
    ("S2", "SHA", "Shree Airlines"),
    ("RA", "RNA", "Nepal Airlines"),
]

AIRCRAFT = [
    ("9N-ANH", "ATR72", "ATR 72-600", "ATR", "U4"),
    ("9N-AMK", "ATR72", "ATR 72-500", "ATR", "YT"),
    ("9N-AKW", "A320", "Airbus A320-200", "Airbus", "RA"),
    ("9N-AGK", "CRJ2", "Bombardier CRJ-200", "Bombardier", "S2"),
    ("9N-AZH", "DHC6", "DHC-6-300 Twin Otter", "De Havilland Canada", "U4"),
]

# origin, destination, duration minutes, economy base fare
ROUTES = [
    ("KTM", "PKR", 25, 11200),
    ("PKR", "KTM", 25, 11200),
    ("KTM", "BHR", 20, 7600),
    ("KTM", "BIR", 45, 13200),
    ("KTM", "BDP", 55, 14800),
    ("KTM", "KEP", 55, 14100),
    ("KTM", "DHI", 70, 17200),
    ("KTM", "SIF", 15, 5900),
    ("KTM", "JMO", 35, 15900),
    ("KTM", "TMI", 65, 18100),
    ("KTM", "BWA", 35, 9800),
    ("PKR", "JMO", 20, 12400),
]

DEPARTURE_SLOTS = [(7, 15), (11, 40), (16, 5)]
DAYS_TO_SEED = 14


async def seed(force: bool = False) -> int:
    async with async_session_maker() as db:
        existing = await db.scalar(select(func.count()).select_from(Airport))
        if existing and not force:
            print(f"Database already contains {existing} airports; nothing to do.")
            print("Pass --force to wipe and reseed.")
            return 0

        if force:
            for model in (
                FlightTrackingPoint,
                Fare,
                JourneyFlight,
                SavedFlight,
                TravelReminder,
                NotificationPreference,
                Journey,
                Flight,
                Aircraft,
                Airline,
                Airport,
            ):
                await db.execute(delete(model))
            await db.commit()
            print("Cleared existing rows.")

        now = datetime.utcnow()

        airport_rows = {
            code: Airport(
                id=uuid.uuid4(),
                iata_code=code,
                icao_code=icao,
                name=name,
                city=city,
                country="Nepal",
                latitude=lat,
                longitude=lng,
                timezone="Asia/Kathmandu",
                recommended_arrival_minutes=buffer,
            )
            for code, icao, name, city, lat, lng, buffer in AIRPORTS
        }
        db.add_all(airport_rows.values())

        airline_rows = {
            code: Airline(
                id=uuid.uuid4(),
                iata_code=code,
                icao_code=icao,
                name=name,
                country="Nepal",
            )
            for code, icao, name in AIRLINES
        }
        db.add_all(airline_rows.values())

        aircraft_rows = [
            Aircraft(
                id=uuid.uuid4(),
                registration=registration,
                type_code=type_code,
                type_name=type_name,
                manufacturer=manufacturer,
                airline_id=airline_rows[airline_code].id,
            )
            for registration, type_code, type_name, manufacturer, airline_code in AIRCRAFT
        ]
        db.add_all(aircraft_rows)

        await db.flush()

        flight_ids: list[uuid.UUID] = []
        route_index = 0

        for day_offset in range(DAYS_TO_SEED):
            travel_date = (now + timedelta(days=day_offset)).date()

            for origin, destination, duration, base_fare in ROUTES:
                airline_code = AIRLINES[route_index % len(AIRLINES)][0]
                aircraft = next(a for a in aircraft_rows if a.airline_id == airline_rows[airline_code].id)
                route_index += 1

                for slot_index, (hour, minute) in enumerate(DEPARTURE_SLOTS):
                    departure = datetime(
                        travel_date.year, travel_date.month, travel_date.day, hour, minute
                    )
                    arrival = departure + timedelta(minutes=duration)
                    flight_id = uuid.uuid4()
                    flight_ids.append(flight_id)

                    if day_offset == 0 and departure < now:
                        status = FlightStatus.LANDED
                        actual_departure = departure
                        actual_arrival = arrival
                    else:
                        status = FlightStatus.SCHEDULED
                        actual_departure = None
                        actual_arrival = None

                    flight_number = f"{airline_code} {400 + (route_index * 7 + slot_index) % 500}"
                    db.add(
                        Flight(
                            id=flight_id,
                            flight_number=flight_number,
                            airline_id=airline_rows[airline_code].id,
                            origin_id=airport_rows[origin].id,
                            destination_id=airport_rows[destination].id,
                            aircraft_id=aircraft.id,
                            scheduled_departure=departure,
                            scheduled_arrival=arrival,
                            estimated_departure=None,
                            estimated_arrival=None,
                            actual_departure=actual_departure,
                            actual_arrival=actual_arrival,
                            status=status,
                            delay_minutes=0,
                            data_source=DataSourceType.SCHEDULED,
                            last_updated=now,
                        )
                    )

                    for category, multiplier in (
                        (FareCategory.ECONOMY, 1.0),
                        (FareCategory.PREMIUM_ECONOMY, 1.5),
                        (FareCategory.BUSINESS, 2.6),
                    ):
                        base = round(base_fare * multiplier)
                        taxes = round(base * 0.13)
                        db.add(
                            Fare(
                                id=uuid.uuid4(),
                                flight_id=flight_id,
                                category=category,
                                source_type=FareSourceType.PUBLISHED,
                                base_fare=base,
                                taxes=taxes,
                                fuel_surcharge=0,
                                total_fare=base + taxes,
                                currency="NPR",
                                baggage_allowance_kg=20 if category == FareCategory.ECONOMY else 30,
                                baggage_allowance_pieces=1,
                                refundable=category != FareCategory.ECONOMY,
                                refund_conditions=(
                                    "Refundable with applicable airline conditions."
                                    if category != FareCategory.ECONOMY
                                    else "Non-refundable fare."
                                ),
                                changeable=True,
                                change_conditions="Changes permitted with applicable fees.",
                                change_fee=round(base * 0.1),
                                valid_from=departure - timedelta(days=30),
                                valid_until=departure + timedelta(days=30),
                                available_seats=9,
                            )
                        )

        # One live flight for the tracking page
        live_departure = now - timedelta(minutes=20)
        live_arrival = live_departure + timedelta(minutes=25)
        live_flight_id = uuid.uuid4()
        flight_ids.append(live_flight_id)
        db.add(
            Flight(
                id=live_flight_id,
                flight_number="U4 410",
                airline_id=airline_rows["U4"].id,
                origin_id=airport_rows["KTM"].id,
                destination_id=airport_rows["PKR"].id,
                aircraft_id=aircraft_rows[0].id,
                scheduled_departure=live_departure,
                scheduled_arrival=live_arrival,
                estimated_departure=live_departure,
                estimated_arrival=live_arrival,
                actual_departure=live_departure,
                actual_arrival=None,
                status=FlightStatus.EN_ROUTE,
                delay_minutes=0,
                data_source=DataSourceType.ESTIMATED,
                last_updated=now,
            )
        )

        ktm = airport_rows["KTM"]
        pkr = airport_rows["PKR"]
        for index in range(12):
            ratio = index / 11
            db.add(
                FlightTrackingPoint(
                    id=uuid.uuid4(),
                    flight_id=live_flight_id,
                    latitude=ktm.latitude + (pkr.latitude - ktm.latitude) * ratio,
                    longitude=ktm.longitude + (pkr.longitude - ktm.longitude) * ratio,
                    altitude_ft=21000,
                    speed_kts=310,
                    heading=285,
                    timestamp=now - timedelta(minutes=20 - index),
                    data_source=DataSourceType.ESTIMATED,
                )
            )

        # Demo account: demo@skytracknepal.com / Demo@12345
        demo_user = User(
            id=uuid.uuid4(),
            email="demo@skytracknepal.com",
            hashed_password=pwd_context.hash("Demo@12345"),
            full_name="Demo Traveller",
            nationality="Nepal",
            is_active=True,
            is_verified=True,
        )
        db.add(demo_user)
        await db.flush()

        saved_flight_ids = flight_ids[:2]
        for index, flight_id in enumerate(saved_flight_ids):
            db.add(
                SavedFlight(
                    id=uuid.uuid4(),
                    user_id=demo_user.id,
                    flight_id=flight_id,
                    booking_reference=None,
                    booking_verified=False,
                    notes="Window seat preferred" if index == 0 else None,
                )
            )

        journey = Journey(
            id=uuid.uuid4(),
            user_id=demo_user.id,
            name="Kathmandu Weekend",
            description="Two flights across the Kathmandu valley",
        )
        db.add(journey)
        await db.flush()

        for index, flight_id in enumerate(saved_flight_ids):
            db.add(
                JourneyFlight(
                    id=uuid.uuid4(),
                    journey_id=journey.id,
                    flight_id=flight_id,
                    sequence=index + 1,
                )
            )

        db.add(
            TravelReminder(
                id=uuid.uuid4(),
                user_id=demo_user.id,
                flight_id=saved_flight_ids[0],
                remind_at=now + timedelta(hours=6),
                message="Online check-in opens three hours before departure.",
                sent=False,
            )
        )

        db.add(
            NotificationPreference(
                id=uuid.uuid4(),
                user_id=demo_user.id,
                flight_id=None,
                departure_changed=True,
                flight_delayed=True,
                flight_cancelled=True,
                boarding_changed=True,
                arrival_changed=True,
                flight_landed=True,
                email_enabled=True,
                push_enabled=True,
            )
        )

        await db.commit()

        total_flights = await db.scalar(select(func.count()).select_from(Flight))
        print(f"Seeded {len(airport_rows)} airports, {len(airline_rows)} airlines, {total_flights} flights.")
        print("Demo login: demo@skytracknepal.com / Demo@12345")
        return 0


if __name__ == "__main__":
    force_flag = "--force" in sys.argv
    sys.exit(asyncio.run(seed(force=force_flag)))
