from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Literal
from datetime import datetime
from enum import Enum
import uuid


class DataSourceType(str, Enum):
    LIVE = "LIVE"
    SCHEDULED = "SCHEDULED"
    ESTIMATED = "ESTIMATED"
    HISTORICAL = "HISTORICAL"
    DEMO = "DEMO"
    UNAVAILABLE = "UNAVAILABLE"


class FlightStatus(str, Enum):
    SCHEDULED = "SCHEDULED"
    CHECK_IN = "CHECK_IN"
    BOARDING = "BOARDING"
    DEPARTED = "DEPARTED"
    EN_ROUTE = "EN_ROUTE"
    LANDED = "LANDED"
    CANCELLED = "CANCELLED"
    DIVERTED = "DIVERTED"
    DELAYED = "DELAYED"


class FareCategory(str, Enum):
    ECONOMY = "ECONOMY"
    PREMIUM_ECONOMY = "PREMIUM_ECONOMY"
    BUSINESS = "BUSINESS"
    FIRST = "FIRST"


class FareSourceType(str, Enum):
    PUBLISHED = "PUBLISHED"
    LIVE_QUOTED = "LIVE_QUOTED"
    HISTORICAL = "HISTORICAL"
    ESTIMATED = "ESTIMATED"


class SortOption(str, Enum):
    CHEAPEST = "CHEAPEST"
    EARLIEST_DEPARTURE = "EARLIEST_DEPARTURE"
    SHORTEST_DURATION = "SHORTEST_DURATION"


# Airport schemas
class AirportBase(BaseModel):
    iata_code: str = Field(..., min_length=3, max_length=3)
    icao_code: str = Field(..., min_length=4, max_length=4)
    name: str
    city: str
    country: str
    latitude: float
    longitude: float
    timezone: str
    recommended_arrival_minutes: int = 120


class AirportCreate(AirportBase):
    pass


class AirportResponse(AirportBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Airline schemas
class AirlineBase(BaseModel):
    iata_code: str = Field(..., min_length=2, max_length=2)
    icao_code: str = Field(..., min_length=3, max_length=3)
    name: str
    country: str
    logo_url: Optional[str] = None


class AirlineCreate(AirlineBase):
    pass


class AirlineResponse(AirlineBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Aircraft schemas
class AircraftBase(BaseModel):
    registration: str
    type_code: str
    type_name: str
    manufacturer: str
    airline_id: Optional[uuid.UUID] = None


class AircraftCreate(AircraftBase):
    pass


class AircraftResponse(AircraftBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    airline: Optional[AirlineResponse] = None

    class Config:
        from_attributes = True


# Flight schemas
class FlightBase(BaseModel):
    flight_number: str
    airline_id: uuid.UUID
    origin_id: uuid.UUID
    destination_id: uuid.UUID
    aircraft_id: Optional[uuid.UUID] = None
    scheduled_departure: datetime
    scheduled_arrival: datetime
    estimated_departure: Optional[datetime] = None
    estimated_arrival: Optional[datetime] = None
    actual_departure: Optional[datetime] = None
    actual_arrival: Optional[datetime] = None
    status: FlightStatus = FlightStatus.SCHEDULED
    delay_minutes: int = 0
    data_source: DataSourceType = DataSourceType.SCHEDULED


class FlightCreate(FlightBase):
    pass


class FlightUpdate(BaseModel):
    estimated_departure: Optional[datetime] = None
    estimated_arrival: Optional[datetime] = None
    actual_departure: Optional[datetime] = None
    actual_arrival: Optional[datetime] = None
    status: Optional[FlightStatus] = None
    delay_minutes: Optional[int] = None
    data_source: Optional[DataSourceType] = None


class FlightResponse(FlightBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    last_updated: datetime
    airline: AirlineResponse
    origin: AirportResponse
    destination: AirportResponse
    aircraft: Optional[AircraftResponse] = None
    duration_minutes: int

    class Config:
        from_attributes = True


class FlightSearchParams(BaseModel):
    origin: str  # IATA code
    destination: str  # IATA code
    departure_date: datetime
    return_date: Optional[datetime] = None
    trip_type: Literal["one_way", "round_trip"] = "one_way"
    adults: int = Field(1, ge=1, le=9)
    children: int = Field(0, ge=0, le=8)
    nationality: Optional[str] = None
    promo_code: Optional[str] = None


class FlightSearchResult(BaseModel):
    flight: FlightResponse
    fares: List["FareResponse"]
    cheapest_fare: Optional["FareResponse"] = None


class FlightDetailResponse(FlightResponse):
    fares: List["FareResponse"]
    timeline: List["FlightTimelineEvent"]
    tracking: Optional["FlightTrackingResponse"] = None


# Fare schemas
class FareBase(BaseModel):
    flight_id: uuid.UUID
    category: FareCategory
    source_type: FareSourceType
    base_fare: float = Field(..., ge=0)
    taxes: float = Field(0, ge=0)
    fuel_surcharge: float = Field(0, ge=0)
    total_fare: float = Field(..., ge=0)
    currency: str = "NPR"
    baggage_allowance_kg: int = Field(20, ge=0)
    baggage_allowance_pieces: int = Field(1, ge=0)
    refundable: bool = False
    refund_conditions: Optional[str] = None
    changeable: bool = False
    change_conditions: Optional[str] = None
    change_fee: Optional[float] = Field(None, ge=0)
    valid_from: datetime
    valid_until: datetime
    available_seats: Optional[int] = Field(None, ge=0)


class FareCreate(FareBase):
    pass


class FareResponse(FareBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class FareComparisonRequest(BaseModel):
    origin: str
    destination: str
    start_date: datetime
    end_date: datetime
    trip_type: Literal["one_way", "round_trip"] = "one_way"
    adults: int = 1
    children: int = 0


class FareCalendarDay(BaseModel):
    date: datetime
    cheapest_fare: Optional[float] = None
    fare_category: Optional[FareCategory] = None
    data_source: DataSourceType
    flights_count: int = 0


# Flight Tracking schemas
class FlightTrackingPointBase(BaseModel):
    flight_id: uuid.UUID
    latitude: float
    longitude: float
    altitude_ft: Optional[int] = None
    speed_kts: Optional[int] = None
    heading: Optional[int] = None
    timestamp: datetime
    data_source: DataSourceType = DataSourceType.ESTIMATED


class FlightTrackingPointCreate(FlightTrackingPointBase):
    pass


class FlightTrackingPointResponse(FlightTrackingPointBase):
    id: uuid.UUID
    created_at: datetime

    class Config:
        from_attributes = True


class FlightTrackingResponse(BaseModel):
    flight: FlightResponse
    current_position: Optional[FlightTrackingPointResponse] = None
    route: List[FlightTrackingPointResponse] = []
    progress_percentage: float = 0
    estimated_arrival: Optional[datetime] = None
    data_source: DataSourceType
    last_updated: datetime


# Timeline schemas
class FlightTimelineEvent(BaseModel):
    stage: Literal["SCHEDULED", "CHECK_IN", "BOARDING", "DEPARTED", "EN_ROUTE", "LANDED"]
    scheduled_time: Optional[datetime] = None
    estimated_time: Optional[datetime] = None
    actual_time: Optional[datetime] = None
    completed: bool = False
    data_source: DataSourceType


# Airport Arrival Planner
class ArrivalPlannerRequest(BaseModel):
    flight_id: uuid.UUID
    journey_to_airport_minutes: int = Field(60, ge=0)
    buffer_minutes: int = Field(30, ge=0)


class ArrivalPlannerResponse(BaseModel):
    flight: FlightResponse
    recommended_arrival_at_airport: datetime
    suggested_departure_from_home: datetime
    time_remaining_minutes: int
    countdown_seconds: int
    airline_recommended_arrival_minutes: int
    user_buffer_minutes: int
    journey_to_airport_minutes: int


# My Journey schemas
class SavedFlightBase(BaseModel):
    flight_id: uuid.UUID
    booking_reference: Optional[str] = None
    notes: Optional[str] = None


class SavedFlightCreate(SavedFlightBase):
    pass


class SavedFlightResponse(SavedFlightBase):
    id: uuid.UUID
    user_id: uuid.UUID
    booking_verified: bool
    created_at: datetime
    updated_at: datetime
    flight: FlightResponse

    class Config:
        from_attributes = True


class JourneyBase(BaseModel):
    name: str
    description: Optional[str] = None


class JourneyCreate(JourneyBase):
    pass


class JourneyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class JourneyResponse(JourneyBase):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    flights: List["JourneyFlightResponse"] = []

    class Config:
        from_attributes = True


class JourneyFlightBase(BaseModel):
    flight_id: uuid.UUID
    sequence: int


class JourneyFlightCreate(JourneyFlightBase):
    pass


class JourneyFlightResponse(JourneyFlightBase):
    id: uuid.UUID
    journey_id: uuid.UUID
    created_at: datetime
    flight: FlightResponse

    class Config:
        from_attributes = True


# Notification schemas
class NotificationPreferenceBase(BaseModel):
    flight_id: Optional[uuid.UUID] = None
    departure_changed: bool = True
    flight_delayed: bool = True
    flight_cancelled: bool = True
    boarding_changed: bool = True
    arrival_changed: bool = True
    flight_landed: bool = True
    email_enabled: bool = True
    push_enabled: bool = False


class NotificationPreferenceCreate(NotificationPreferenceBase):
    pass


class NotificationPreferenceUpdate(BaseModel):
    departure_changed: Optional[bool] = None
    flight_delayed: Optional[bool] = None
    flight_cancelled: Optional[bool] = None
    boarding_changed: Optional[bool] = None
    arrival_changed: Optional[bool] = None
    flight_landed: Optional[bool] = None
    email_enabled: Optional[bool] = None
    push_enabled: Optional[bool] = None


class NotificationPreferenceResponse(NotificationPreferenceBase):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TravelReminderBase(BaseModel):
    flight_id: uuid.UUID
    remind_at: datetime
    message: str


class TravelReminderCreate(TravelReminderBase):
    pass


class TravelReminderResponse(TravelReminderBase):
    id: uuid.UUID
    user_id: uuid.UUID
    sent: bool
    created_at: datetime
    flight: FlightResponse

    class Config:
        from_attributes = True


# Analytics schemas
class RouteAnalytics(BaseModel):
    route: str  # "KTM-BIR"
    origin: AirportResponse
    destination: AirportResponse
    lowest_verified_fare: Optional[float] = None
    fare_variation: List[FareCalendarDay] = []
    flight_frequency_per_week: int = 0
    average_duration_minutes: float = 0
    delay_history: List["DelayRecord"] = []
    punctuality_percentage: float = 0
    reporting_period_days: int = 30
    sample_size: int = 0


class DelayRecord(BaseModel):
    date: datetime
    flight_number: str
    delay_minutes: int
    reason: Optional[str] = None


class AirportActivity(BaseModel):
    airport: AirportResponse
    departures_today: int = 0
    arrivals_today: int = 0
    delayed_departures: int = 0
    delayed_arrivals: int = 0
    cancelled_flights: int = 0


# User schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    nationality: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    nationality: Optional[str] = None


class UserResponse(UserBase):
    id: uuid.UUID
    is_active: bool
    is_verified: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Auth schemas
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[uuid.UUID] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# Booking Handoff
class BookingHandoffRequest(BaseModel):
    flight_id: uuid.UUID
    fare_id: uuid.UUID
    passenger_details: List["PassengerDetail"]


class PassengerDetail(BaseModel):
    title: Literal["MR", "MRS", "MS", "MSTR", "MISS"]
    first_name: str
    last_name: str
    date_of_birth: datetime
    nationality: str
    passport_number: Optional[str] = None
    passport_expiry: Optional[datetime] = None
    passenger_type: Literal["ADULT", "CHILD", "INFANT"] = "ADULT"


class BookingHandoffResponse(BaseModel):
    redirect_url: str
    booking_reference: Optional[str] = None
    message: str
    expires_at: datetime


# Forward references
FlightSearchResult.model_rebuild()
FlightDetailResponse.model_rebuild()
JourneyResponse.model_rebuild()
JourneyFlightResponse.model_rebuild()
RouteAnalytics.model_rebuild()
BookingHandoffRequest.model_rebuild()