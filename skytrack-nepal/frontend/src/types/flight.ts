export type DataSourceType =
  | 'LIVE'
  | 'SCHEDULED'
  | 'ESTIMATED'
  | 'HISTORICAL'
  | 'DEMO'
  | 'UNAVAILABLE';

export type FlightStatus =
  | 'SCHEDULED'
  | 'CHECK_IN'
  | 'BOARDING'
  | 'DEPARTED'
  | 'EN_ROUTE'
  | 'LANDED'
  | 'CANCELLED'
  | 'DIVERTED'
  | 'DELAYED';

export type FareCategory =
  | 'ECONOMY'
  | 'PREMIUM_ECONOMY'
  | 'BUSINESS'
  | 'FIRST';

export type FareSourceType =
  | 'PUBLISHED'
  | 'LIVE_QUOTED'
  | 'HISTORICAL'
  | 'ESTIMATED';

export type SortOption =
  | 'CHEAPEST'
  | 'EARLIEST_DEPARTURE'
  | 'SHORTEST_DURATION';

export interface Airport {
  id: string;
  iata_code: string;
  icao_code: string;
  name: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  recommended_arrival_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface Airline {
  id: string;
  iata_code: string;
  icao_code: string;
  name: string;
  country: string;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Aircraft {
  id: string;
  registration: string;
  type_code: string;
  type_name: string;
  manufacturer: string;
  airline_id: string | null;
  created_at: string;
  updated_at: string;
  airline: Airline | null;
}

export interface Flight {
  id: string;
  flight_number: string;
  airline_id: string;
  origin_id: string;
  destination_id: string;
  aircraft_id: string | null;
  scheduled_departure: string;
  scheduled_arrival: string;
  estimated_departure: string | null;
  estimated_arrival: string | null;
  actual_departure: string | null;
  actual_arrival: string | null;
  status: FlightStatus;
  delay_minutes: number;
  data_source: DataSourceType;
  last_updated: string;
  created_at: string;
  updated_at: string;
  airline: Airline;
  origin: Airport;
  destination: Airport;
  aircraft: Aircraft | null;
  duration_minutes: number;
}

export interface Fare {
  id: string;
  flight_id: string;
  category: FareCategory;
  source_type: FareSourceType;
  base_fare: number;
  taxes: number;
  fuel_surcharge: number;
  total_fare: number;
  currency: string;
  baggage_allowance_kg: number;
  baggage_allowance_pieces: number;
  refundable: boolean;
  refund_conditions: string | null;
  changeable: boolean;
  change_conditions: string | null;
  change_fee: number | null;
  valid_from: string;
  valid_until: string;
  available_seats: number | null;
  created_at: string;
  updated_at: string;
}

export interface FlightSearchParams {
  origin: string;
  destination: string;
  departure_date: string;
  return_date?: string;
  trip_type: 'one_way' | 'round_trip';
  adults: number;
  children: number;
  nationality?: string;
  promo_code?: string;
  sort_by?: SortOption;
}

export interface FlightSearchResult {
  flight: Flight;
  fares: Fare[];
  cheapest_fare: Fare | null;
}

export interface FlightTimelineEvent {
  stage: 'SCHEDULED' | 'CHECK_IN' | 'BOARDING' | 'DEPARTED' | 'EN_ROUTE' | 'LANDED';
  scheduled_time: string | null;
  estimated_time: string | null;
  actual_time: string | null;
  completed: boolean;
  data_source: DataSourceType;
}

export interface FlightTrackingPoint {
  id: string;
  flight_id: string;
  latitude: number;
  longitude: number;
  altitude_ft: number | null;
  speed_kts: number | null;
  heading: number | null;
  timestamp: string;
  data_source: DataSourceType;
  created_at: string;
}

export interface FlightTrackingResponse {
  flight: Flight;
  current_position: FlightTrackingPoint | null;
  route: FlightTrackingPoint[];
  progress_percentage: number;
  estimated_arrival: string | null;
  data_source: DataSourceType;
  last_updated: string;
}

export interface FareCalendarDay {
  date: string;
  cheapest_fare: number | null;
  fare_category: FareCategory | null;
  data_source: DataSourceType;
  flights_count: number;
}

export interface FareComparisonRequest {
  origin: string;
  destination: string;
  start_date: string;
  end_date: string;
  trip_type: 'one_way' | 'round_trip';
  adults: number;
  children: number;
}

export interface ArrivalPlannerRequest {
  flight_id: string;
  journey_to_airport_minutes: number;
  buffer_minutes: number;
}

export interface ArrivalPlannerResponse {
  flight: Flight;
  recommended_arrival_at_airport: string;
  suggested_departure_from_home: string;
  time_remaining_minutes: number;
  countdown_seconds: number;
  airline_recommended_arrival_minutes: number;
  user_buffer_minutes: number;
  journey_to_airport_minutes: number;
}

export interface SavedFlight {
  id: string;
  user_id: string;
  flight_id: string;
  booking_reference: string | null;
  booking_verified: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  flight: Flight;
}

export interface Journey {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  flights: JourneyFlight[];
}

export interface JourneyFlight {
  id: string;
  journey_id: string;
  flight_id: string;
  sequence: number;
  created_at: string;
  flight: Flight;
}

export interface TravelReminder {
  id: string;
  user_id: string;
  flight_id: string;
  remind_at: string;
  message: string;
  sent: boolean;
  created_at: string;
  flight: Flight;
}

export interface NotificationPreference {
  id: string;
  user_id: string;
  flight_id: string | null;
  departure_changed: boolean;
  flight_delayed: boolean;
  flight_cancelled: boolean;
  boarding_changed: boolean;
  arrival_changed: boolean;
  flight_landed: boolean;
  email_enabled: boolean;
  push_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface RouteAnalytics {
  route: string;
  origin: Airport;
  destination: Airport;
  lowest_verified_fare: number | null;
  fare_variation: FareCalendarDay[];
  flight_frequency_per_week: number;
  average_duration_minutes: number;
  delay_history: DelayRecord[];
  punctuality_percentage: number;
  reporting_period_days: number;
  sample_size: number;
}

export interface DelayRecord {
  date: string;
  flight_number: string;
  delay_minutes: number;
  reason: string | null;
}

export interface AirportActivity {
  airport: Airport;
  departures_today: number;
  arrivals_today: number;
  delayed_departures: number;
  delayed_arrivals: number;
  cancelled_flights: number;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  nationality: string | null;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingHandoffRequest {
  flight_id: string;
  fare_id: string;
  passenger_details: PassengerDetail[];
}

export interface PassengerDetail {
  title: 'MR' | 'MRS' | 'MS' | 'MSTR' | 'MISS';
  first_name: string;
  last_name: string;
  date_of_birth: string;
  nationality: string;
  passport_number?: string;
  passport_expiry?: string;
  passenger_type: 'ADULT' | 'CHILD' | 'INFANT';
}

export interface BookingHandoffResponse {
  redirect_url: string;
  booking_reference: string | null;
  message: string;
  expires_at: string;
}

export interface DataSourceInfo {
  type: DataSourceType;
  description: string;
  icon: string;
  color: string;
}