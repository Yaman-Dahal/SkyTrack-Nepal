from sqlalchemy import (
    String, Integer, Float, DateTime, Enum, ForeignKey, Text, Boolean, Index, func
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Uuid as UUID  # portable: native UUID on PostgreSQL, CHAR(32) on SQLite
from datetime import datetime
from enum import Enum as PyEnum
import uuid

from app.models.base import Base, TimestampMixin


class DataSourceType(str, PyEnum):
    LIVE = "LIVE"
    SCHEDULED = "SCHEDULED"
    ESTIMATED = "ESTIMATED"
    HISTORICAL = "HISTORICAL"
    DEMO = "DEMO"
    UNAVAILABLE = "UNAVAILABLE"


class FlightStatus(str, PyEnum):
    SCHEDULED = "SCHEDULED"
    CHECK_IN = "CHECK_IN"
    BOARDING = "BOARDING"
    DEPARTED = "DEPARTED"
    EN_ROUTE = "EN_ROUTE"
    LANDED = "LANDED"
    CANCELLED = "CANCELLED"
    DIVERTED = "DIVERTED"
    DELAYED = "DELAYED"


class FareCategory(str, PyEnum):
    ECONOMY = "ECONOMY"
    PREMIUM_ECONOMY = "PREMIUM_ECONOMY"
    BUSINESS = "BUSINESS"
    FIRST = "FIRST"


class FareSourceType(str, PyEnum):
    PUBLISHED = "PUBLISHED"
    LIVE_QUOTED = "LIVE_QUOTED"
    HISTORICAL = "HISTORICAL"
    ESTIMATED = "ESTIMATED"


class Airport(Base, TimestampMixin):
    __tablename__ = "airports"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    iata_code: Mapped[str] = mapped_column(String(3), unique=True, nullable=False, index=True)
    icao_code: Mapped[str] = mapped_column(String(4), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    country: Mapped[str] = mapped_column(String(100), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    timezone: Mapped[str] = mapped_column(String(50), nullable=False)
    recommended_arrival_minutes: Mapped[int] = mapped_column(Integer, default=120)

    flights_from: Mapped[list["Flight"]] = relationship("Flight", foreign_keys="Flight.origin_id", back_populates="origin")
    flights_to: Mapped[list["Flight"]] = relationship("Flight", foreign_keys="Flight.destination_id", back_populates="destination")


class Airline(Base, TimestampMixin):
    __tablename__ = "airlines"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    iata_code: Mapped[str] = mapped_column(String(2), unique=True, nullable=False, index=True)
    icao_code: Mapped[str] = mapped_column(String(3), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    country: Mapped[str] = mapped_column(String(100), nullable=False)
    logo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    flights: Mapped[list["Flight"]] = relationship("Flight", back_populates="airline")


class Aircraft(Base, TimestampMixin):
    __tablename__ = "aircraft"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    registration: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    type_code: Mapped[str] = mapped_column(String(10), nullable=False)
    type_name: Mapped[str] = mapped_column(String(100), nullable=False)
    manufacturer: Mapped[str] = mapped_column(String(100), nullable=False)
    airline_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("airlines.id"), nullable=True)

    airline: Mapped["Airline | None"] = relationship("Airline")


class Flight(Base, TimestampMixin):
    __tablename__ = "flights"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    flight_number: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    airline_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("airlines.id"), nullable=False)
    origin_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("airports.id"), nullable=False)
    destination_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("airports.id"), nullable=False)
    aircraft_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("aircraft.id"), nullable=True)

    scheduled_departure: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    scheduled_arrival: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    estimated_departure: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    estimated_arrival: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    actual_departure: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    actual_arrival: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    status: Mapped[FlightStatus] = mapped_column(Enum(FlightStatus), default=FlightStatus.SCHEDULED, nullable=False, index=True)
    delay_minutes: Mapped[int] = mapped_column(Integer, default=0)

    data_source: Mapped[DataSourceType] = mapped_column(Enum(DataSourceType), default=DataSourceType.SCHEDULED, nullable=False)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    airline: Mapped["Airline"] = relationship("Airline", back_populates="flights")
    origin: Mapped["Airport"] = relationship("Airport", foreign_keys=[origin_id], back_populates="flights_from")
    destination: Mapped["Airport"] = relationship("Airport", foreign_keys=[destination_id], back_populates="flights_to")
    aircraft: Mapped["Aircraft | None"] = relationship("Aircraft")
    fares: Mapped[list["Fare"]] = relationship("Fare", back_populates="flight")
    tracking_points: Mapped[list["FlightTrackingPoint"]] = relationship("FlightTrackingPoint", back_populates="flight", order_by="FlightTrackingPoint.timestamp")

    @property
    def duration_minutes(self) -> int:
        """Scheduled block time in minutes (consumed by FlightResponse)."""
        if not self.scheduled_departure or not self.scheduled_arrival:
            return 0
        return max(0, int((self.scheduled_arrival - self.scheduled_departure).total_seconds() // 60))


class Fare(Base, TimestampMixin):
    __tablename__ = "fares"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    flight_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("flights.id"), nullable=False)
    category: Mapped[FareCategory] = mapped_column(Enum(FareCategory), nullable=False)
    source_type: Mapped[FareSourceType] = mapped_column(Enum(FareSourceType), nullable=False)

    base_fare: Mapped[float] = mapped_column(Float, nullable=False)
    taxes: Mapped[float] = mapped_column(Float, default=0)
    fuel_surcharge: Mapped[float] = mapped_column(Float, default=0)
    total_fare: Mapped[float] = mapped_column(Float, nullable=False)

    currency: Mapped[str] = mapped_column(String(3), default="NPR")
    baggage_allowance_kg: Mapped[int] = mapped_column(Integer, default=20)
    baggage_allowance_pieces: Mapped[int] = mapped_column(Integer, default=1)

    refundable: Mapped[bool] = mapped_column(Boolean, default=False)
    refund_conditions: Mapped[str | None] = mapped_column(Text, nullable=True)
    changeable: Mapped[bool] = mapped_column(Boolean, default=False)
    change_conditions: Mapped[str | None] = mapped_column(Text, nullable=True)
    change_fee: Mapped[float | None] = mapped_column(Float, nullable=True)

    valid_from: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    valid_until: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    available_seats: Mapped[int | None] = mapped_column(Integer, nullable=True)

    flight: Mapped["Flight"] = relationship("Flight", back_populates="fares")
    __table_args__ = (
        Index("ix_fares_flight_category", "flight_id", "category"),
        Index("ix_fares_validity", "valid_from", "valid_until"),
    )


class FlightTrackingPoint(Base, TimestampMixin):
    __tablename__ = "flight_tracking_points"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    flight_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("flights.id"), nullable=False, index=True)

    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    altitude_ft: Mapped[int | None] = mapped_column(Integer, nullable=True)
    speed_kts: Mapped[int | None] = mapped_column(Integer, nullable=True)
    heading: Mapped[int | None] = mapped_column(Integer, nullable=True)

    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    data_source: Mapped[DataSourceType] = mapped_column(Enum(DataSourceType), default=DataSourceType.ESTIMATED, nullable=False)

    flight: Mapped["Flight"] = relationship("Flight", back_populates="tracking_points")


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    nationality: Mapped[str | None] = mapped_column(String(100), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)

    saved_flights: Mapped[list["SavedFlight"]] = relationship("SavedFlight", back_populates="user")
    notifications: Mapped[list["NotificationPreference"]] = relationship("NotificationPreference", back_populates="user")
    journeys: Mapped[list["Journey"]] = relationship("Journey", back_populates="user")


class SavedFlight(Base, TimestampMixin):
    __tablename__ = "saved_flights"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    flight_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("flights.id"), nullable=False)
    booking_reference: Mapped[str | None] = mapped_column(String(50), nullable=True)
    booking_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped["User"] = relationship("User", back_populates="saved_flights")
    flight: Mapped["Flight"] = relationship("Flight")


class Journey(Base, TimestampMixin):
    __tablename__ = "journeys"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped["User"] = relationship("User", back_populates="journeys")
    flights: Mapped[list["JourneyFlight"]] = relationship("JourneyFlight", back_populates="journey")


class JourneyFlight(Base, TimestampMixin):
    __tablename__ = "journey_flights"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    journey_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("journeys.id"), nullable=False)
    flight_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("flights.id"), nullable=False)
    sequence: Mapped[int] = mapped_column(Integer, nullable=False)

    journey: Mapped["Journey"] = relationship("Journey", back_populates="flights")
    flight: Mapped["Flight"] = relationship("Flight")


class NotificationPreference(Base, TimestampMixin):
    __tablename__ = "notification_preferences"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    flight_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("flights.id"), nullable=True)

    departure_changed: Mapped[bool] = mapped_column(Boolean, default=True)
    flight_delayed: Mapped[bool] = mapped_column(Boolean, default=True)
    flight_cancelled: Mapped[bool] = mapped_column(Boolean, default=True)
    boarding_changed: Mapped[bool] = mapped_column(Boolean, default=True)
    arrival_changed: Mapped[bool] = mapped_column(Boolean, default=True)
    flight_landed: Mapped[bool] = mapped_column(Boolean, default=True)

    email_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    push_enabled: Mapped[bool] = mapped_column(Boolean, default=False)

    user: Mapped["User"] = relationship("User", back_populates="notifications")
    flight: Mapped["Flight | None"] = relationship("Flight")


class TravelReminder(Base, TimestampMixin):
    __tablename__ = "travel_reminders"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    flight_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("flights.id"), nullable=False)

    remind_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    sent: Mapped[bool] = mapped_column(Boolean, default=False)

    user: Mapped["User"] = relationship("User")
    flight: Mapped["Flight"] = relationship("Flight")