import axios, { AxiosError, type AxiosInstance } from 'axios';
import type {
  Aircraft,
  Airport,
  AirportActivity,
  Fare,
  FareCalendarDay,
  Flight,
  FlightSearchResult,
  FlightTimelineEvent,
  Journey,
  NotificationPreference,
  SavedFlight,
  TravelReminder,
  User,
} from '@/types/flight';
import {
  buildDemoAnalytics,
  buildDemoFlights,
  buildDemoTracking,
  demoFlightByNumber,
  demoFlightFromId,
  DEMO_AIRPORTS,
  DEMO_DATA_SOURCES,
  DEMO_FLEET,
  DEMO_ROUTES,
  getDemoAirport,
  type DemoAnalytics,
  type DemoDataSource,
  type DemoFlightSeed,
} from './demoData';

// ---------------------------------------------------------------------------
// Axios client
// ---------------------------------------------------------------------------

const client = axios.create({
  baseURL: '/api/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Kept for backwards compatibility with any consumer of the original client.
export const api = client as ApiClient;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

let backendStatus: 'unknown' | 'up' | 'down' = 'unknown';
let backendStatusAt = 0;
let backendProbe: Promise<boolean> | null = null;

/**
 * One cached probe per session. Any non-5xx response proves the backend
 * answered; Vite's dev proxy returns 5xx when the API process is not running.
 */
async function backendAvailable(): Promise<boolean> {
  const now = Date.now();
  if (backendStatus !== 'unknown' && now - backendStatusAt < 30000) {
    return backendStatus === 'up';
  }
  if (backendProbe) return backendProbe;

  backendProbe = (async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const response = await fetch('/api/v1/openapi.json', {
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timer);
      const contentType = response.headers.get('content-type') || '';
      backendStatus =
        response.status >= 500 || !contentType.includes('application/json') ? 'down' : 'up';
    } catch {
      backendStatus = 'down';
    } finally {
      backendStatusAt = Date.now();
      backendProbe = null;
    }
    return backendStatus === 'up';
  })();

  return backendProbe;
}

async function attempt<T>(request: () => Promise<T>): Promise<T | null> {
  if (!(await backendAvailable())) return null;
  try {
    return await request();
  } catch {
    return null;
  }
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      return detail.map((item) => item?.msg || String(item)).join(', ');
    }
    if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
    if (!error.response) return 'Unable to reach the server.';
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

// ---------------------------------------------------------------------------
// Local session helpers
// ---------------------------------------------------------------------------

function getPersistedUserId(): string | null {
  try {
    const raw = localStorage.getItem('skytrack-auth');
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: { user?: { id?: string } } };
      if (parsed?.state?.user?.id) return parsed.state.user.id;
    }
  } catch {
    // Ignore malformed persisted state.
  }

  const token = localStorage.getItem('access_token');
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (typeof payload.sub === 'string') return payload.sub;
    } catch {
      // Token is not a JWT (for example a demo token).
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Shared page-facing types
// ---------------------------------------------------------------------------

export interface PageFare {
  base_fare: number;
  taxes: number;
  total_fare: number;
  currency: string;
  fare_category: string;
  fare_source: string;
  baggage_included: boolean;
  meals_included: boolean;
  seat_selection: boolean;
  change_policy: string;
  cancellation_policy: string;
}

export interface PageFlightResult {
  id: string;
  flight_number: string;
  airline_code: string;
  airline_name: string;
  aircraft_code: string;
  aircraft_name: string;
  origin_code: string;
  origin_name: string;
  origin_city: string;
  destination_code: string;
  destination_name: string;
  destination_city: string;
  departure_time: string;
  arrival_time: string;
  duration_minutes: number;
  stops: number;
  status: string;
  fare: PageFare;
  data_source: string;
}

export interface PageFlightSearchResponse {
  flights: PageFlightResult[];
  total: number;
  search_params: Record<string, unknown>;
}

export interface PageFlightSearchParams {
  origin: string;
  destination: string;
  departureDate?: string;
  departure_date?: string;
  returnDate?: string;
  return_date?: string;
  passengers?: number;
  adults?: number;
  children?: number;
  tripType?: string;
  trip_type?: string;
  nationality?: string;
  promoCode?: string;
  promo_code?: string;
  sortBy?: string;
  sort_by?: string;
}

export interface PageTimelineEvent {
  id: string;
  phase: string;
  label: string;
  description: string;
  scheduled_time: string;
  actual_time: string | null;
  estimated_time: string | null;
  completed: boolean;
  current: boolean;
  icon: string;
  color: string;
}

export interface PageFlightDetail extends PageFlightResult {
  airline_logo_url: string;
  aircraft_config: string;
  origin_terminal: string;
  origin_gate: string;
  origin_latitude: number;
  origin_longitude: number;
  destination_terminal: string;
  destination_gate: string;
  destination_latitude: number;
  destination_longitude: number;
  status_description: string;
  actual_departure_time: string | null;
  actual_arrival_time: string | null;
  estimated_departure_time: string | null;
  estimated_arrival_time: string | null;
  check_in_open_time: string | null;
  check_in_close_time: string | null;
  boarding_time: string | null;
  gate_close_time: string | null;
  baggage_allowance: string;
  meal_service: string;
  seat_map_url: string;
  wifi_available: boolean;
  power_outlets: boolean;
  air_conditioning: boolean;
  entertainment_system: boolean;
  fare: PageFare;
  timeline: PageTimelineEvent[];
}

export interface PageTrackingPoint {
  latitude: number;
  longitude: number;
  altitude: number;
  speed: number;
  heading: number;
  timestamp: string;
  accuracy_meters: number;
}

export interface PageTrackingFlight extends PageFlightResult {
  airline_logo_url: string;
  origin_terminal: string;
  origin_gate: string;
  origin_latitude: number;
  origin_longitude: number;
  destination_terminal: string;
  destination_gate: string;
  destination_latitude: number;
  destination_longitude: number;
  status_description: string;
  actual_departure_time: string | null;
  actual_arrival_time: string | null;
  estimated_departure_time: string | null;
  estimated_arrival_time: string | null;
  check_in_open_time: string | null;
  check_in_close_time: string | null;
  boarding_time: string | null;
  gate_close_time: string | null;
  progress_percent: number;
  current_latitude: number | null;
  current_longitude: number | null;
  current_altitude: number | null;
  current_speed: number | null;
  current_heading: number | null;
  last_update: string | null;
  timeline: PageTimelineEvent[];
}

export interface PageFareData {
  date: string;
  base_fare: number;
  taxes: number;
  total_fare: number;
  currency: string;
  fare_category: string;
  fare_source: string;
  availability: number;
  seats_remaining: number;
}

export interface PageFareComparisonResponse {
  route: { origin: string; destination: string; origin_name: string; destination_name: string };
  date_range: { start: string; end: string };
  fares: PageFareData[];
  summary: {
    min_fare: number;
    max_fare: number;
    avg_fare: number;
    cheapest_date: string;
    most_expensive_date: string;
    currency: string;
  };
  fare_categories: {
    category: string;
    count: number;
    min_fare: number;
    max_fare: number;
    avg_fare: number;
  }[];
}

export interface PageMultiFareComparison {
  airlines: { airline_code: string; airline_name: string; fares: PageFareData[] }[];
  date_range: { start: string; end: string };
}

export interface PageHandoffRequest {
  origin: string;
  destination: string;
  date: string;
  flight_number: string | null;
  cabin_class: string;
  passengers: number;
  children: number;
  infants: number;
}

export interface PageHandoffData {
  handoff_url: string;
  booking_reference: string;
  expires_at: string;
  flight_details: {
    flight_number: string;
    airline_code: string;
    airline_name: string;
    origin: string;
    destination: string;
    departure_time: string;
    arrival_time: string;
    aircraft_type: string;
    cabin_class: string;
    fare_total: number;
    currency: string;
    fare_source: string;
  };
  passenger_info: { adults: number; children: number; infants: number };
  requirements: {
    passport_required: boolean;
    visa_required: boolean;
    vaccination_required: boolean;
    check_in_deadline: string;
    baggage_allowance: string;
  };
  data_sources: { flight_schedule: string; fare: string; availability: string };
}

export interface PageHandoffResponse {
  success: boolean;
  data: PageHandoffData;
  message: string;
}

export interface PageAirportInfo {
  code: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
  terminal_info: { terminals: string[]; gates: string[]; lounges: string[]; services: string[] };
  transport_options: {
    type: string;
    name: string;
    duration_minutes: number;
    cost_estimate: number;
    currency: string;
    description: string;
    operating_hours: string;
  }[];
  facilities: { name: string; type: string; terminal: string; description: string }[];
}

export interface PageArrivalPlanData {
  flight: {
    flight_number: string;
    airline_code: string;
    airline_name: string;
    origin: string;
    destination: string;
    scheduled_departure: string;
    scheduled_arrival: string;
    estimated_departure: string;
    estimated_arrival: string;
    actual_departure: string | null;
    actual_arrival: string | null;
    status: string;
    terminal: string | null;
    gate: string | null;
    baggage_claim: string | null;
    aircraft_type: string;
  };
  origin_airport: PageAirportInfo;
  destination_airport: PageAirportInfo;
  weather: {
    temperature: number;
    condition: string;
    humidity: number;
    wind_speed: number;
    wind_direction: string;
    visibility: number;
    source: string;
  };
  time_to_arrival: number;
  arrival_status: 'on_time' | 'early' | 'delayed' | 'landed' | 'unknown';
  delay_minutes: number;
}

export interface PageArrivalResponse {
  success: boolean;
  data: PageArrivalPlanData;
  message: string;
}

export interface PageSavedFlight {
  id: string;
  flight_number: string;
  airline_code: string;
  airline_name: string;
  origin: string;
  destination: string;
  departure_time: string;
  arrival_time: string;
  status: string;
  cabin_class: string;
  fare_total: number;
  currency: string;
  fare_source: string;
  saved_at: string;
  tags: string[];
  notes: string;
  reminder_enabled: boolean;
  reminder_time: string | null;
}

export interface PageJourney {
  id: string;
  name: string;
  description: string;
  flights: string[];
  start_date: string;
  end_date: string;
  status: 'planning' | 'active' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
  tags: string[];
  color: string;
}

export interface PageReminder {
  id: string;
  type: 'check_in' | 'departure' | 'arrival' | 'custom';
  title: string;
  message: string;
  trigger_at: string;
  flight_id: string | null;
  journey_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PageMyJourneyData {
  saved_flights: PageSavedFlight[];
  journeys: PageJourney[];
  reminders: PageReminder[];
  stats: {
    total_flights: number;
    upcoming_flights: number;
    completed_flights: number;
    total_distance_km: number;
    airlines_flown: number;
    countries_visited: number;
  };
}

export interface PageNotificationPreference {
  id: string;
  category: string;
  channel: 'email' | 'sms' | 'push' | 'in_app';
  enabled: boolean;
  priority: 'low' | 'normal' | 'high' | 'critical';
  conditions: Record<string, boolean | undefined>;
}

export interface PageNotificationTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  body: string;
  channels: string[];
  variables: string[];
}

export interface PageNotificationHistory {
  id: string;
  title: string;
  message: string;
  category: string;
  channel: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  sent_at: string;
  read_at: string | null;
  flight_id: string | null;
  metadata: Record<string, unknown>;
}

export interface PageDeviceToken {
  id: string;
  device_type: 'ios' | 'android' | 'web';
  device_name: string;
  browser: string | null;
  os: string | null;
  last_active: string;
  push_enabled: boolean;
  created_at: string;
}

export interface PageQuietHours {
  enabled: boolean;
  start_time: string;
  end_time: string;
  timezone: string;
  days: number[];
}

export interface PageNotificationSettings {
  preferences: PageNotificationPreference[];
  templates: PageNotificationTemplate[];
  history: PageNotificationHistory[];
  devices: PageDeviceToken[];
  quiet_hours: PageQuietHours;
  global_enabled: boolean;
  marketing_opt_in: boolean;
  security_alerts: boolean;
}

export interface PageRouteAnalytics {
  route: string;
  origin: string;
  destination: string;
  total_flights: number;
  on_time_percentage: number;
  avg_delay_minutes: number;
  avg_fare: number;
  min_fare: number;
  max_fare: number;
  popular_days: string[];
  peak_hours: number[];
}

export interface PageAirlinePerformance {
  airline_code: string;
  airline_name: string;
  total_flights: number;
  on_time_percentage: number;
  avg_delay_minutes: number;
  cancellation_rate: number;
  avg_fare: number;
  customer_rating: number;
}

export interface PagePriceTrend {
  date: string;
  avg_price: number;
  min_price: number;
  max_price: number;
  booking_count: number;
}

export interface PagePunctuality {
  month: string;
  on_time: number;
  delayed: number;
  cancelled: number;
}

export interface PageFleetUtilization {
  aircraft_type: string;
  total_aircraft: number;
  active_aircraft: number;
  avg_flight_hours: number;
  utilization_percentage: number;
  routes: string[];
}

export interface PageAnalyticsData {
  routes: PageRouteAnalytics[];
  airlines: PageAirlinePerformance[];
  price_trends: PagePriceTrend[];
  punctuality: PagePunctuality[];
  fleet: PageFleetUtilization[];
  summary: {
    total_flights_tracked: number;
    on_time_rate?: number;
    avg_on_time_rate: number;
    avg_fare: number;
    total_passengers: number;
    total_routes: number;
    active_airlines: number;
  };
}

export interface PageRoute {
  id: string;
  origin: string;
  origin_city: string;
  destination: string;
  destination_city: string;
  distance_km: number;
  duration_min: number;
  airlines: string[];
  frequency: string;
  popular: boolean;
  avg_fare: number;
  min_fare: number;
  on_time_rate: number;
}

export interface PageFleetAircraft {
  id: string;
  type: string;
  registration: string;
  manufacturer: string;
  model: string;
  year_manufactured: number;
  capacity: number;
  cabin_classes: { class: string; seats: number }[];
  range_km: number;
  cruise_speed_kmh: number;
  status: 'active' | 'maintenance' | 'retired';
  total_flight_hours: number;
  last_maintenance: string;
  next_maintenance: string;
  routes: string[];
  amenities: string[];
  image_url: string | null;
}

export interface PageAirportGuide {
  code: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  terminals: string[];
  runways: { id: string; length_m: number; surface: string }[];
  facilities: string[];
  airlines: string[];
  transport: { type: string; name: string; description: string; price: string; duration: string }[];
  weather: { temp_c: number; condition: string; humidity: number; wind_kmh: number; visibility_km: number };
  stats: { total_flights: number; on_time_rate: number; avg_delay_min: number; passengers_annual: number };
  nearby_hotels: { name: string; distance_km: number; price_range: string }[];
  contact: { phone: string; email: string; website: string };
}

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

const NEPAL_AIRPORT_CODES = new Set([
  'KTM', 'PKR', 'BHR', 'BDP', 'BIR', 'VNS', 'KEP', 'DHI', 'SIF', 'JMO', 'TMI', 'BWA', 'JUM', 'BJH',
]);

const AIRLINE_NAMES: Record<string, string> = {
  U4: 'Buddha Air',
  YT: 'Yeti Airlines',
  S2: 'Shree Airlines',
  RA: 'Nepal Airlines',
};

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Scheduled',
  CHECK_IN: 'Check-in Open',
  BOARDING: 'Boarding',
  DEPARTED: 'Departed',
  EN_ROUTE: 'En Route',
  LANDED: 'Landed',
  CANCELLED: 'Cancelled',
  DIVERTED: 'Diverted',
  DELAYED: 'Delayed',
};

const STATUS_DESCRIPTIONS: Record<string, string> = {
  SCHEDULED: 'Flight is scheduled and on the published timetable.',
  CHECK_IN: 'Check-in is open for this flight.',
  BOARDING: 'Boarding is currently in progress.',
  DEPARTED: 'Aircraft has departed from the origin airport.',
  EN_ROUTE: 'Aircraft is currently in flight to its destination.',
  LANDED: 'Aircraft has landed at the destination airport.',
  CANCELLED: 'This flight has been cancelled by the airline.',
  DIVERTED: 'This flight has been diverted to an alternate airport.',
  DELAYED: 'This flight is delayed. Check with the airline for updates.',
};

function mapFareSource(source: string): string {
  if (source === 'SCHEDULED') return 'PUBLISHED';
  if (source === 'LIVE') return 'LIVE_QUOTED';
  return source;
}

function fallbackFare(): PageFare {
  return {
    base_fare: 0,
    taxes: 0,
    total_fare: 0,
    currency: 'NPR',
    fare_category: 'ECONOMY',
    fare_source: 'ESTIMATED',
    baggage_included: false,
    meals_included: false,
    seat_selection: false,
    change_policy: 'Check with the airline for change conditions.',
    cancellation_policy: 'Check with the airline for cancellation conditions.',
  };
}

function mapFare(fare: Fare | null | undefined): PageFare {
  if (!fare) return fallbackFare();
  return {
    base_fare: fare.base_fare,
    taxes: fare.taxes,
    total_fare: fare.total_fare,
    currency: fare.currency || 'NPR',
    fare_category: fare.category,
    fare_source: mapFareSource(fare.source_type),
    baggage_included: fare.baggage_allowance_kg > 0 || fare.baggage_allowance_pieces > 0,
    meals_included: fare.category !== 'ECONOMY',
    seat_selection: fare.changeable,
    change_policy: fare.change_conditions || (fare.changeable ? 'Changes permitted with applicable fees.' : 'Non-changeable fare.'),
    cancellation_policy: fare.refund_conditions || (fare.refundable ? 'Refundable with applicable conditions.' : 'Non-refundable fare.'),
  };
}

function mapDemofare(seed: DemoFlightSeed): PageFare {
  return {
    base_fare: seed.base_fare,
    taxes: seed.taxes,
    total_fare: seed.total_fare,
    currency: seed.currency,
    fare_category: seed.fare_category,
    fare_source: seed.fare_source,
    baggage_included: true,
    meals_included: seed.fare_category !== 'ECONOMY',
    seat_selection: seed.fare_category !== 'ECONOMY',
    change_policy: 'Changes permitted up to 24 hours before departure with applicable fees.',
    cancellation_policy: 'Cancellation permitted with airline conditions.',
  };
}

function mapRawFlightResult(result: FlightSearchResult): PageFlightResult {
  const flight = result.flight;
  const fare = result.cheapest_fare || result.fares[0] || null;
  const originMeta = getDemoAirport(flight.origin?.iata_code || '');
  const destinationMeta = getDemoAirport(flight.destination?.iata_code || '');

  return {
    id: flight.id,
    flight_number: flight.flight_number,
    airline_code: flight.airline?.iata_code || '',
    airline_name: flight.airline?.name || AIRLINE_NAMES[flight.airline?.iata_code || ''] || 'Airline',
    aircraft_code: flight.aircraft?.type_code || '—',
    aircraft_name: flight.aircraft?.type_name || 'Aircraft',
    origin_code: flight.origin?.iata_code || '',
    origin_name: flight.origin?.name || originMeta?.name || '',
    origin_city: flight.origin?.city || originMeta?.city || '',
    destination_code: flight.destination?.iata_code || '',
    destination_name: flight.destination?.name || destinationMeta?.name || '',
    destination_city: flight.destination?.city || destinationMeta?.city || '',
    departure_time: flight.scheduled_departure,
    arrival_time: flight.scheduled_arrival,
    duration_minutes: flight.duration_minutes || 0,
    stops: 0,
    status: flight.status,
    fare: mapFare(fare),
    data_source: flight.data_source,
  };
}

function mapDemoResult(seed: DemoFlightSeed): PageFlightResult {
  return {
    id: seed.id,
    flight_number: seed.flight_number,
    airline_code: seed.airline_code,
    airline_name: seed.airline_name,
    aircraft_code: seed.aircraft_code,
    aircraft_name: seed.aircraft_name,
    origin_code: seed.origin_code,
    origin_name: seed.origin_name,
    origin_city: seed.origin_city,
    destination_code: seed.destination_code,
    destination_name: seed.destination_name,
    destination_city: seed.destination_city,
    departure_time: seed.scheduled_departure,
    arrival_time: seed.scheduled_arrival,
    duration_minutes: seed.duration_minutes,
    stops: seed.stops,
    status: seed.status,
    fare: mapDemofare(seed),
    data_source: seed.data_source,
  };
}

function timelineLabel(stage: string): string {
  const labels: Record<string, string> = {
    SCHEDULED: 'Scheduled',
    CHECK_IN: 'Check-in',
    BOARDING: 'Boarding',
    DEPARTED: 'Departed',
    EN_ROUTE: 'En Route',
    LANDED: 'Landed',
  };
  return labels[stage] || stage;
}

function timelineDescription(stage: string): string {
  const descriptions: Record<string, string> = {
    SCHEDULED: 'Flight added to the published schedule',
    CHECK_IN: 'Passenger check-in opens',
    BOARDING: 'Boarding begins at the departure gate',
    DEPARTED: 'Aircraft departs the origin airport',
    EN_ROUTE: 'Aircraft is in flight',
    LANDED: 'Aircraft arrives at the destination airport',
  };
  return descriptions[stage] || '';
}

function timelineColor(stage: string): string {
  const colors: Record<string, string> = {
    SCHEDULED: 'text-sky-400',
    CHECK_IN: 'text-amber-400',
    BOARDING: 'text-orange-400',
    DEPARTED: 'text-emerald-400',
    EN_ROUTE: 'text-sky-400',
    LANDED: 'text-emerald-400',
  };
  return colors[stage] || 'text-slate-400';
}

function mapTimeline(events: FlightTimelineEvent[]): PageTimelineEvent[] {
  const firstIncomplete = events.findIndex((event) => !event.completed);
  return events.map((event, index) => ({
    id: `${event.stage}-${index}`,
    phase: event.stage,
    label: timelineLabel(event.stage),
    description: timelineDescription(event.stage),
    scheduled_time: event.scheduled_time || '',
    actual_time: event.actual_time,
    estimated_time: event.estimated_time,
    completed: event.completed,
    current: index === firstIncomplete,
    icon: event.stage.toLowerCase(),
    color: timelineColor(event.stage),
  }));
}

function buildTimeline(flight: Flight): FlightTimelineEvent[] {
  const departure = flight.scheduled_departure;
  const event = (
    stage: FlightTimelineEvent['stage'],
    scheduled: string | null,
    completed: boolean,
    dataSource: Flight['data_source'] = flight.data_source
  ): FlightTimelineEvent => ({
    stage,
    scheduled_time: scheduled,
    estimated_time: null,
    actual_time: null,
    completed,
    data_source: dataSource,
  });

  return [
    event('SCHEDULED', departure, true, 'SCHEDULED'),
    event('CHECK_IN', departure, ['BOARDING', 'DEPARTED', 'EN_ROUTE', 'LANDED'].includes(flight.status)),
    event('BOARDING', departure, ['DEPARTED', 'EN_ROUTE', 'LANDED'].includes(flight.status)),
    event('DEPARTED', departure, ['EN_ROUTE', 'LANDED'].includes(flight.status)),
    event('EN_ROUTE', departure, flight.status === 'LANDED'),
    event('LANDED', flight.scheduled_arrival, flight.status === 'LANDED'),
  ];
}

function offsetIso(iso: string, minutes: number): string {
  const value = new Date(iso);
  value.setMinutes(value.getMinutes() + minutes);
  return value.toISOString();
}

function mapRawFlightDetail(raw: Flight & { fares?: Fare[]; timeline?: FlightTimelineEvent[] }): PageFlightDetail {
  const result = mapRawFlightResult({
    flight: raw,
    fares: raw.fares || [],
    cheapest_fare: raw.fares && raw.fares.length > 0 ? [...raw.fares].sort((a, b) => a.total_fare - b.total_fare)[0] : null,
  });
  const originMeta = getDemoAirport(raw.origin?.iata_code || '');
  const destinationMeta = getDemoAirport(raw.destination?.iata_code || '');
  const timeline = raw.timeline && raw.timeline.length > 0 ? mapTimeline(raw.timeline) : mapTimeline(buildTimeline(raw));
  const checkInEvent = raw.timeline?.find((event) => event.stage === 'CHECK_IN');
  const boardingEvent = raw.timeline?.find((event) => event.stage === 'BOARDING');
  const cheapest = raw.fares && raw.fares.length > 0 ? [...raw.fares].sort((a, b) => a.total_fare - b.total_fare)[0] : null;

  return {
    ...result,
    airline_logo_url: raw.airline?.logo_url || '',
    aircraft_config: raw.aircraft ? `${raw.aircraft.type_name} • ${raw.aircraft.registration}` : 'Aircraft configuration unavailable',
    origin_terminal: originMeta?.terminals[0] || 'Terminal 1',
    origin_gate: originMeta?.gates[0] || 'TBA',
    origin_latitude: raw.origin?.latitude || originMeta?.latitude || 0,
    origin_longitude: raw.origin?.longitude || originMeta?.longitude || 0,
    destination_terminal: destinationMeta?.terminals[0] || 'Terminal 1',
    destination_gate: destinationMeta?.gates[0] || 'TBA',
    destination_latitude: raw.destination?.latitude || destinationMeta?.latitude || 0,
    destination_longitude: raw.destination?.longitude || destinationMeta?.longitude || 0,
    status_description: STATUS_DESCRIPTIONS[raw.status] || 'Flight status unavailable.',
    actual_departure_time: raw.actual_departure,
    actual_arrival_time: raw.actual_arrival,
    estimated_departure_time: raw.estimated_departure,
    estimated_arrival_time: raw.estimated_arrival,
    check_in_open_time: checkInEvent?.scheduled_time || offsetIso(raw.scheduled_departure, -180),
    check_in_close_time: offsetIso(raw.scheduled_departure, -45),
    boarding_time: boardingEvent?.scheduled_time || offsetIso(raw.scheduled_departure, -30),
    gate_close_time: offsetIso(raw.scheduled_departure, -15),
    baggage_allowance: cheapest
      ? `${cheapest.baggage_allowance_kg} kg${cheapest.baggage_allowance_pieces ? ` + ${cheapest.baggage_allowance_pieces} piece(s)` : ''}`
      : 'Check with airline',
    meal_service: cheapest && cheapest.category !== 'ECONOMY' ? 'Included' : 'Not included',
    seat_map_url: '',
    wifi_available: true,
    power_outlets: true,
    air_conditioning: true,
    entertainment_system: Boolean(cheapest && cheapest.category !== 'ECONOMY'),
    timeline,
  };
}

function mapDemoDetail(seed: DemoFlightSeed): PageFlightDetail {
  const result = mapDemoResult(seed);
  const departure = seed.scheduled_departure;
  const stages: Array<[string, string, boolean]> = [
    ['SCHEDULED', departure, true],
    ['CHECK_IN', offsetIso(departure, -180), ['BOARDING', 'DEPARTED', 'EN_ROUTE', 'LANDED'].includes(seed.status)],
    ['BOARDING', offsetIso(departure, -30), ['DEPARTED', 'EN_ROUTE', 'LANDED'].includes(seed.status)],
    ['DEPARTED', departure, ['EN_ROUTE', 'LANDED'].includes(seed.status)],
    ['EN_ROUTE', departure, seed.status === 'LANDED'],
    ['LANDED', seed.scheduled_arrival, seed.status === 'LANDED'],
  ];
  const events: FlightTimelineEvent[] = stages.map(([stage, time, completed]) => ({
    stage: stage as FlightTimelineEvent['stage'],
    scheduled_time: time,
    estimated_time: null,
    actual_time: null,
    completed,
    data_source: 'DEMO',
  }));

  return {
    ...result,
    airline_logo_url: '',
    aircraft_config: `${seed.aircraft_name} • Demo configuration`,
    origin_terminal: seed.origin_terminal,
    origin_gate: seed.origin_gate,
    origin_latitude: seed.origin_latitude,
    origin_longitude: seed.origin_longitude,
    destination_terminal: seed.destination_terminal,
    destination_gate: seed.destination_gate,
    destination_latitude: seed.destination_latitude,
    destination_longitude: seed.destination_longitude,
    status_description: STATUS_DESCRIPTIONS[seed.status] || '',
    actual_departure_time: seed.status === 'EN_ROUTE' ? departure : null,
    actual_arrival_time: null,
    estimated_departure_time: seed.delay_minutes > 0 ? offsetIso(departure, seed.delay_minutes) : null,
    estimated_arrival_time: seed.delay_minutes > 0 ? offsetIso(seed.scheduled_arrival, seed.delay_minutes) : null,
    check_in_open_time: offsetIso(departure, -180),
    check_in_close_time: offsetIso(departure, -45),
    boarding_time: offsetIso(departure, -30),
    gate_close_time: offsetIso(departure, -15),
    baggage_allowance: seed.fare_category === 'ECONOMY' ? '20 kg check-in + 7 kg cabin' : '30 kg check-in + 7 kg cabin',
    meal_service: seed.fare_category === 'ECONOMY' ? 'Not included' : 'Included',
    seat_map_url: '',
    wifi_available: true,
    power_outlets: seed.fare_category !== 'ECONOMY',
    air_conditioning: true,
    entertainment_system: seed.fare_category !== 'ECONOMY',
    timeline: mapTimeline(events),
  };
}

function mapTrackingFromRaw(raw: {
  flight: Flight;
  current_position?: {
    latitude: number;
    longitude: number;
    altitude_ft: number | null;
    speed_kts: number | null;
    heading: number | null;
    timestamp: string;
  } | null;
  progress_percentage: number;
  data_source: string;
  last_updated: string;
}): PageTrackingFlight {
  const detail = mapRawFlightDetail(raw.flight);
  return {
    ...detail,
    progress_percent: Math.round(raw.progress_percentage),
    current_latitude: raw.current_position?.latitude ?? raw.flight.origin?.latitude ?? null,
    current_longitude: raw.current_position?.longitude ?? raw.flight.origin?.longitude ?? null,
    current_altitude: raw.current_position?.altitude_ft ?? null,
    current_speed: raw.current_position?.speed_kts ?? null,
    current_heading: raw.current_position?.heading ?? null,
    last_update: raw.last_updated,
    data_source: raw.data_source,
  };
}

function mapTrackingFromDemo(seed: DemoFlightSeed, progress = 42): PageTrackingFlight {
  const detail = mapDemoDetail(seed);
  const origin = { lat: seed.origin_latitude, lng: seed.origin_longitude };
  const destination = { lat: seed.destination_latitude, lng: seed.destination_longitude };
  const ratio = progress / 100;
  return {
    ...detail,
    progress_percent: progress,
    current_latitude: origin.lat + (destination.lat - origin.lat) * ratio,
    current_longitude: origin.lng + (destination.lng - origin.lng) * ratio,
    current_altitude: 21000,
    current_speed: 312,
    current_heading: 285,
    last_update: new Date().toISOString(),
    data_source: 'DEMO',
  };
}

function buildTrackingPoints(seed: DemoFlightSeed, progress = 42): PageTrackingPoint[] {
  const points: PageTrackingPoint[] = [];
  const steps = 24;
  for (let index = 0; index < steps; index += 1) {
    const ratio = (index / (steps - 1)) * (progress / 100);
    points.push({
      latitude: seed.origin_latitude + (seed.destination_latitude - seed.origin_latitude) * ratio,
      longitude: seed.origin_longitude + (seed.destination_longitude - seed.origin_longitude) * ratio,
      altitude: Math.round(24000 * Math.min(1, ratio * 4)),
      speed: 280 + Math.round(Math.sin(index / 3) * 22),
      heading: 285,
      timestamp: new Date(Date.now() - (steps - index) * 30000).toISOString(),
      accuracy_meters: 45,
    });
  }
  return points;
}

function airportGuideFromMeta(code: string): PageAirportGuide | null {
  const meta = getDemoAirport(code);
  if (!meta) return null;
  return {
    code: meta.code,
    name: meta.name,
    city: meta.city,
    country: meta.country,
    timezone: meta.timezone,
    terminals: meta.terminals,
    runways: meta.runways,
    facilities: meta.facilities,
    airlines: meta.airlines,
    transport: meta.transport.map((option) => ({
      type: option.type,
      name: option.name,
      description: option.description,
      price: option.price,
      duration: option.duration,
    })),
    weather: {
      temp_c: meta.weather.temp_c,
      condition: meta.weather.condition,
      humidity: meta.weather.humidity,
      wind_kmh: meta.weather.wind_kmh,
      visibility_km: meta.weather.visibility_km,
    },
    stats: meta.stats,
    nearby_hotels: meta.hotels,
    contact: meta.contact,
  };
}

function arrivalAirportInfoFromMeta(code: string): PageAirportInfo {
  const meta = getDemoAirport(code);
  if (!meta) {
    return {
      code,
      name: code,
      city: code,
      country: 'Nepal',
      timezone: 'Asia/Kathmandu',
      latitude: 0,
      longitude: 0,
      terminal_info: { terminals: ['Terminal 1'], gates: ['Gate 1'], lounges: [], services: [] },
      transport_options: [],
      facilities: [],
    };
  }
  return {
    code: meta.code,
    name: meta.name,
    city: meta.city,
    country: meta.country,
    timezone: meta.timezone,
    latitude: meta.latitude,
    longitude: meta.longitude,
    terminal_info: {
      terminals: meta.terminals,
      gates: meta.gates,
      lounges: meta.lounges,
      services: meta.facilities,
    },
    transport_options: meta.transport.map((option) => ({
      type: option.type,
      name: option.name,
      duration_minutes: option.duration_minutes,
      cost_estimate: option.cost_estimate,
      currency: option.currency,
      description: option.description,
      operating_hours: option.operating_hours,
    })),
    facilities: meta.facilityDetails,
  };
}

/** Try to find a real flight by number through the available route searches. */
async function findRealFlightByNumber(flightNumber: string, date: string): Promise<FlightSearchResult | null> {
  const compact = flightNumber.replace(/\s+/g, '').toUpperCase();
  const destinations = ['PKR', 'BHR', 'BIR', 'BDP', 'KEP'];
  const results = await Promise.all(
    destinations.map((destination) =>
      attempt(() =>
        client
          .get<FlightSearchResult[]>('/flights/search', {
            params: {
              origin: 'KTM',
              destination,
              departure_date: date,
              trip_type: 'one_way',
              adults: 1,
              children: 0,
            },
          })
          .then((response) => response.data)
      )
    )
  );

  for (const result of results) {
    if (!result) continue;
    const match = result.find((item) => item.flight.flight_number.replace(/\s+/g, '').toUpperCase() === compact);
    if (match) return match;
  }
  return null;
}

async function resolveFlightId(idOrNumber: string): Promise<{ id: string; raw?: FlightSearchResult } | null> {
  if (isUuid(idOrNumber)) return { id: idOrNumber };
  const real = await findRealFlightByNumber(idOrNumber, new Date().toISOString().slice(0, 10));
  if (real) return { id: real.flight.id, raw: real };
  return null;
}

// ---------------------------------------------------------------------------
// Flights client
// ---------------------------------------------------------------------------

const flightsApi = {
  async search(params: PageFlightSearchParams): Promise<PageFlightSearchResponse> {
    const departureDate = params.departureDate || params.departure_date || '';
    if (!departureDate) {
      return { flights: [], total: 0, search_params: { ...params } };
    }

    const adults = params.passengers ?? params.adults ?? 1;
    const tripType = params.tripType || params.trip_type || 'roundtrip';
    const sortMap: Record<string, string> = {
      cheapest: 'CHEAPEST',
      recommended: 'CHEAPEST',
      earliest: 'EARLIEST_DEPARTURE',
      latest: 'EARLIEST_DEPARTURE',
      duration: 'SHORTEST_DURATION',
    };
    const sortBy = sortMap[(params.sortBy || params.sort_by || 'recommended').toLowerCase()] || 'CHEAPEST';

    const raw = await attempt(() =>
      client
        .get<FlightSearchResult[]>('/flights/search', {
          params: {
            origin: params.origin,
            destination: params.destination,
            departure_date: departureDate,
            return_date: params.returnDate || params.return_date || undefined,
            trip_type: tripType === 'oneway' || tripType === 'one_way' ? 'one_way' : 'round_trip',
            adults,
            children: params.children ?? 0,
            nationality: params.nationality,
            promo_code: params.promoCode || params.promo_code,
            sort_by: sortBy,
          },
        })
        .then((response) => response.data)
    );

    if (Array.isArray(raw) && raw.length > 0) {
      const flights = raw.map(mapRawFlightResult);
      return {
        flights,
        total: flights.length,
        search_params: {
          origin: params.origin,
          destination: params.destination,
          departure_date: departureDate,
          adults,
          data_source: flights[0]?.data_source || 'SCHEDULED',
        },
      };
    }

    const demo = buildDemoFlights(params.origin, params.destination, departureDate).map(mapDemoResult);
    return {
      flights: demo,
      total: demo.length,
      search_params: {
        origin: params.origin,
        destination: params.destination,
        departure_date: departureDate,
        adults,
        data_source: 'DEMO',
      },
    };
  },

  async getDetail(id: string): Promise<PageFlightDetail> {
    const demo = demoFlightFromId(id);
    if (demo) return mapDemoDetail(demo);

    if (isUuid(id)) {
      const raw = await client
        .get<Flight & { fares?: Fare[]; timeline?: FlightTimelineEvent[] }>(`/flights/${id}`)
        .then((response) => response.data);
      if (!raw || typeof raw !== 'object' || !raw.id) throw new Error('Flight not found.');
      return mapRawFlightDetail(raw);
    }

    const resolved = await resolveFlightId(id);
    if (resolved && isUuid(resolved.id)) {
      const raw = await client
        .get<Flight & { fares?: Fare[]; timeline?: FlightTimelineEvent[] }>(`/flights/${resolved.id}`)
        .then((response) => response.data);
      return mapRawFlightDetail(raw);
    }

    throw new Error(`Flight ${id} was not found. Try searching for the flight first.`);
  },

  async getTracking(idOrNumber: string): Promise<PageTrackingFlight> {
    const demo = demoFlightFromId(idOrNumber);
    if (demo) return mapTrackingFromDemo(demo);

    const resolved = await resolveFlightId(idOrNumber);

    if (resolved && isUuid(resolved.id)) {
      const raw = await attempt(() =>
        client
          .get<{
            flight: Flight;
            current_position: {
              latitude: number;
              longitude: number;
              altitude_ft: number | null;
              speed_kts: number | null;
              heading: number | null;
              timestamp: string;
            } | null;
            progress_percentage: number;
            data_source: string;
            last_updated: string;
          }>(`/flights/${resolved.id}/tracking`)
          .then((response) => response.data)
      );
      if (raw && raw.flight) return mapTrackingFromRaw(raw);
    }

    const demoSeed =
      demoFlightByNumber(idOrNumber) || buildDemoTracking(isUuid(idOrNumber) ? 'U4 410' : idOrNumber);
    return mapTrackingFromDemo(demoSeed);
  },

  async getTrackingPoints(idOrNumber: string): Promise<PageTrackingPoint[]> {
    const resolved = await resolveFlightId(idOrNumber);
    if (resolved && isUuid(resolved.id)) {
      const raw = await attempt(() =>
        client
          .get<{
            route: Array<{
              latitude: number;
              longitude: number;
              altitude_ft: number | null;
              speed_kts: number | null;
              heading: number | null;
              timestamp: string;
            }>;
          }>(`/flights/${resolved.id}/tracking`)
          .then((response) => response.data)
      );
      if (raw && raw.route.length > 0) {
        return raw.route.map((point) => ({
          latitude: point.latitude,
          longitude: point.longitude,
          altitude: point.altitude_ft || 0,
          speed: point.speed_kts || 0,
          heading: point.heading || 0,
          timestamp: point.timestamp,
          accuracy_meters: 45,
        }));
      }
    }

    const demo = demoFlightByNumber(idOrNumber) || buildDemoTracking(isUuid(idOrNumber) ? 'U4 410' : idOrNumber);
    return buildTrackingPoints(demo);
  },

  async getAirports(): Promise<Pick<Airport, 'iata_code' | 'name' | 'city' | 'country'>[]> {
    const raw = await attempt(() =>
      client.get<Pick<Airport, 'iata_code' | 'name' | 'city' | 'country'>[]>('/flights/airports').then((response) => response.data)
    );
    if (Array.isArray(raw) && raw.length > 0) return raw;
    return Object.values(DEMO_AIRPORTS).map((airport) => ({
      iata_code: airport.code,
      name: airport.name,
      city: airport.city,
      country: airport.country,
    }));
  },
};

// ---------------------------------------------------------------------------
// Fares client
// ---------------------------------------------------------------------------

function buildComparisonFromCalendar(
  days: FareCalendarDay[],
  origin: string,
  destination: string,
  startDate: string,
  endDate: string
): PageFareComparisonResponse {
  const fares: PageFareData[] = days
    .filter((day) => day.cheapest_fare !== null)
    .map((day) => {
      const total = day.cheapest_fare || 0;
      const base = Math.round(total / 1.13);
      return {
        date: day.date.slice(0, 10),
        base_fare: base,
        taxes: total - base,
        total_fare: total,
        currency: 'NPR',
        fare_category: day.fare_category || 'ECONOMY',
        fare_source: mapFareSource(day.data_source),
        availability: day.flights_count,
        seats_remaining: Math.max(0, 9 - day.flights_count),
      };
    });

  return buildComparisonResponse(fares, origin, destination, startDate, endDate);
}

function buildComparisonResponse(
  fares: PageFareData[],
  origin: string,
  destination: string,
  startDate: string,
  endDate: string
): PageFareComparisonResponse {
  const originMeta = getDemoAirport(origin);
  const destinationMeta = getDemoAirport(destination);
  const sorted = [...fares].sort((a, b) => a.total_fare - b.total_fare);
  const cheapest = sorted[0];
  const mostExpensive = sorted[sorted.length - 1];
  const categories = new Map<string, PageFareData[]>();

  fares.forEach((fare) => {
    const list = categories.get(fare.fare_category) || [];
    list.push(fare);
    categories.set(fare.fare_category, list);
  });

  return {
    route: {
      origin,
      destination,
      origin_name: originMeta?.name || origin,
      destination_name: destinationMeta?.name || destination,
    },
    date_range: { start: startDate, end: endDate },
    fares,
    summary: {
      min_fare: cheapest?.total_fare || 0,
      max_fare: mostExpensive?.total_fare || 0,
      avg_fare: fares.length > 0 ? Math.round(fares.reduce((sum, fare) => sum + fare.total_fare, 0) / fares.length) : 0,
      cheapest_date: cheapest?.date || startDate,
      most_expensive_date: mostExpensive?.date || endDate,
      currency: 'NPR',
    },
    fare_categories: [...categories.entries()].map(([category, values]) => ({
      category,
      count: values.length,
      min_fare: Math.min(...values.map((value) => value.total_fare)),
      max_fare: Math.max(...values.map((value) => value.total_fare)),
      avg_fare: Math.round(values.reduce((sum, value) => sum + value.total_fare, 0) / values.length),
    })),
  };
}

function buildDemoComparison(
  origin: string,
  destination: string,
  startDate: string,
  endDate: string,
  cabinClass: string
): PageFareComparisonResponse {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const fares: PageFareData[] = [];
  const totalDays = Math.min(60, Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1));

  for (let index = 0; index < totalDays; index += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const dateString = date.toISOString().slice(0, 10);
    const flights = buildDemoFlights(origin, destination, dateString);
    const matching = flights.find((flight) => flight.fare_category === cabinClass) || flights[0];
    if (!matching) continue;
    fares.push({
      date: dateString,
      base_fare: matching.base_fare,
      taxes: matching.taxes,
      total_fare: matching.total_fare,
      currency: matching.currency,
      fare_category: matching.fare_category,
      fare_source: matching.fare_source,
      availability: flights.length,
      seats_remaining: Math.max(2, 9 - index % 7),
    });
  }

  return buildComparisonResponse(fares, origin, destination, startDate, endDate);
}

const faresApi = {
  async searchRouteFares(params: {
    origin: string;
    destination: string;
    departure_date: string;
    trip_type: 'one_way' | 'round_trip';
    adults: number;
    children: number;
  }): Promise<Fare[]> {
    const raw = await attempt(() =>
      client.get<Fare[]>('/fares/search', { params }).then((response) => response.data)
    );
    return Array.isArray(raw) ? raw : [];
  },

  async compareAcrossDates(params: {
    origin: string;
    destination: string;
    start_date: string;
    end_date: string;
    trip_type: 'one_way' | 'round_trip';
    adults: number;
    children: number;
  }): Promise<FareCalendarDay[]> {
    const raw = await attempt(() =>
      client.get<FareCalendarDay[]>('/fares/comparison', { params }).then((response) => response.data)
    );
    return Array.isArray(raw) ? raw : [];
  },

  getCategories: () =>
    client.get<{ code: string; name: string; description: string }[]>('/fares/categories').then((response) => response.data),

  getComponents: (fareId: string) =>
    client.get(`/fares/components/${fareId}`).then((response) => response.data),

  async getComparison(
    origin: string,
    destination: string,
    startDate: string,
    endDate: string,
    cabinClass = 'ECONOMY'
  ): Promise<PageFareComparisonResponse> {
    const raw = await attempt(() =>
      client
        .get<FareCalendarDay[]>('/fares/comparison', {
          params: {
            origin,
            destination,
            start_date: startDate,
            end_date: endDate,
            trip_type: 'one_way',
            adults: 1,
            children: 0,
          },
        })
        .then((response) => response.data)
    );

    if (Array.isArray(raw) && raw.some((day) => day.cheapest_fare !== null)) {
      return buildComparisonFromCalendar(raw, origin, destination, startDate, endDate);
    }

    return buildDemoComparison(origin, destination, startDate, endDate, cabinClass);
  },

  async getMultiAirlineComparison(
    origin: string,
    destination: string,
    startDate: string,
    endDate: string
  ): Promise<PageMultiFareComparison> {
    const comparison = await this.getComparison(origin, destination, startDate, endDate);
    return {
      airlines: [
        {
          airline_code: 'U4',
          airline_name: AIRLINE_NAMES.U4,
          fares: comparison.fares,
        },
      ],
      date_range: comparison.date_range,
    };
  },
};

// ---------------------------------------------------------------------------
// Booking client
// ---------------------------------------------------------------------------

const bookingApi = {
  createHandoff: (data: {
    flight_id: string;
    fare_id: string;
    passenger_details: Array<Record<string, unknown>>;
  }) => client.post('/booking/handoff', data).then((response) => response.data),

  verifyConfirmation: (bookingReference: string) =>
    client.get(`/booking/confirmation/${bookingReference}`).then((response) => response.data),

  async getHandoff(params: PageHandoffRequest): Promise<PageHandoffResponse> {
    let result: PageFlightResult | null = null;
    const search = await flightsApi.search({
      origin: params.origin,
      destination: params.destination,
      departureDate: params.date,
      passengers: params.passengers,
    });
    if (params.flight_number) {
      const compact = params.flight_number.replace(/\s+/g, '').toUpperCase();
      result =
        search.flights.find((flight) => flight.flight_number.replace(/\s+/g, '').toUpperCase() === compact) || null;
    }
    if (!result) result = search.flights[0] || null;

    if (!result) {
      throw new Error('No bookable flight was found for the selected route and date.');
    }

    const isInternational = !NEPAL_AIRPORT_CODES.has(params.origin) || !NEPAL_AIRPORT_CODES.has(params.destination);
    const query = new URLSearchParams({
      flight_number: result.flight_number,
      departure_date: params.date,
      origin: params.origin,
      destination: params.destination,
      fare_category: params.cabin_class,
      adults: String(params.passengers),
      children: String(params.children),
      infants: String(params.infants),
      source: 'skytrack_nepal',
    });

    return {
      success: true,
      data: {
        handoff_url: `https://booking.buddhaair.com?${query.toString()}`,
        booking_reference: '',
        expires_at: new Date(Date.now() + 30 * 60000).toISOString(),
        flight_details: {
          flight_number: result.flight_number,
          airline_code: result.airline_code,
          airline_name: result.airline_name,
          origin: result.origin_code,
          destination: result.destination_code,
          departure_time: result.departure_time,
          arrival_time: result.arrival_time,
          aircraft_type: result.aircraft_name,
          cabin_class: params.cabin_class,
          fare_total: result.fare.total_fare,
          currency: result.fare.currency,
          fare_source: result.fare.fare_source,
        },
        passenger_info: {
          adults: params.passengers,
          children: params.children,
          infants: params.infants,
        },
        requirements: {
          passport_required: isInternational,
          visa_required: isInternational && params.destination !== 'KTM',
          vaccination_required: false,
          check_in_deadline: offsetIso(result.departure_time, -45),
          baggage_allowance: result.fare.baggage_included ? '20 kg check-in + 7 kg cabin' : 'Check with airline',
        },
        data_sources: {
          flight_schedule: result.data_source,
          fare: result.fare.fare_source,
          availability: 'UNAVAILABLE',
        },
      },
      message:
        'You are being redirected to the official Buddha Air booking portal. SKYTRACK NEPAL does not process payments or confirm bookings.',
    };
  },

  async trackHandoff(bookingReference: string): Promise<unknown> {
    if (!bookingReference) return { verified: false, data_source: 'UNAVAILABLE' };
    const raw = await attempt(() =>
      client.get(`/booking/confirmation/${bookingReference}`).then((response) => response.data)
    );
    return raw || { verified: false, data_source: 'UNAVAILABLE' };
  },
};

// ---------------------------------------------------------------------------
// Arrival planner client
// ---------------------------------------------------------------------------

function buildArrivalData(seed: DemoFlightSeed, isDemo: boolean): PageArrivalPlanData {
  const destinationMeta = getDemoAirport(seed.destination_code);
  const statusMap: Record<string, PageArrivalPlanData['arrival_status']> = {
    SCHEDULED: 'on_time',
    CHECK_IN: 'on_time',
    BOARDING: 'on_time',
    DEPARTED: 'on_time',
    EN_ROUTE: 'on_time',
    LANDED: 'landed',
    DELAYED: 'delayed',
    CANCELLED: 'unknown',
    DIVERTED: 'unknown',
  };
  const arrivalTime = seed.delay_minutes > 0
    ? offsetIso(seed.scheduled_arrival, seed.delay_minutes)
    : seed.scheduled_arrival;

  return {
    flight: {
      flight_number: seed.flight_number,
      airline_code: seed.airline_code,
      airline_name: seed.airline_name,
      origin: seed.origin_code,
      destination: seed.destination_code,
      scheduled_departure: seed.scheduled_departure,
      scheduled_arrival: seed.scheduled_arrival,
      estimated_departure: seed.delay_minutes > 0 ? offsetIso(seed.scheduled_departure, seed.delay_minutes) : seed.scheduled_departure,
      estimated_arrival: arrivalTime,
      actual_departure: seed.status === 'EN_ROUTE' || seed.status === 'LANDED' ? seed.scheduled_departure : null,
      actual_arrival: seed.status === 'LANDED' ? arrivalTime : null,
      status: seed.status,
      terminal: seed.destination_terminal,
      gate: seed.destination_gate,
      baggage_claim: 'Belt 1',
      aircraft_type: seed.aircraft_name,
    },
    origin_airport: arrivalAirportInfoFromMeta(seed.origin_code),
    destination_airport: arrivalAirportInfoFromMeta(seed.destination_code),
    weather: {
      temperature: destinationMeta?.weather.temp_c ?? 24,
      condition: destinationMeta?.weather.condition ?? 'Clear',
      humidity: destinationMeta?.weather.humidity ?? 55,
      wind_speed: destinationMeta?.weather.wind_kmh ?? 10,
      wind_direction: destinationMeta?.weather.wind_direction ?? 'SW',
      visibility: destinationMeta?.weather.visibility_km ?? 10,
      source: isDemo ? 'DEMO / ESTIMATED' : 'SCHEDULED',
    },
    time_to_arrival: Math.max(0, Math.round((new Date(arrivalTime).getTime() - Date.now()) / 60000)),
    arrival_status: statusMap[seed.status] || 'unknown',
    delay_minutes: seed.delay_minutes,
  };
}

const arrivalApi = {
  calculate: (data: { flight_id: string; journey_to_airport_minutes: number; buffer_minutes: number }) =>
    client.post('/arrival-planner/calculate', data).then((response) => response.data),

  getGuidance: (airportCode: string) =>
    client.get(`/arrival-planner/airport-guidance/${airportCode}`).then((response) => response.data),

  async getPlan(flightNumber: string, date: string): Promise<PageArrivalResponse> {
    const real = await findRealFlightByNumber(flightNumber, date);
    if (real) {
      const mapped = mapRawFlightResult(real);
      const seed: DemoFlightSeed = {
        id: mapped.id,
        flight_number: mapped.flight_number,
        airline_code: mapped.airline_code,
        airline_name: mapped.airline_name,
        airline_logo_url: null,
        aircraft_code: mapped.aircraft_code,
        aircraft_name: mapped.aircraft_name,
        origin_code: mapped.origin_code,
        origin_name: mapped.origin_name,
        origin_city: mapped.origin_city,
        origin_terminal: 'Terminal 1',
        origin_gate: 'TBA',
        origin_latitude: real.flight.origin?.latitude || 0,
        origin_longitude: real.flight.origin?.longitude || 0,
        destination_code: mapped.destination_code,
        destination_name: mapped.destination_name,
        destination_city: mapped.destination_city,
        destination_terminal: 'Terminal 1',
        destination_gate: 'TBA',
        destination_latitude: real.flight.destination?.latitude || 0,
        destination_longitude: real.flight.destination?.longitude || 0,
        scheduled_departure: mapped.departure_time,
        scheduled_arrival: mapped.arrival_time,
        duration_minutes: mapped.duration_minutes,
        stops: 0,
        status: mapped.status,
        delay_minutes: real.flight.delay_minutes || 0,
        base_fare: mapped.fare.base_fare,
        taxes: mapped.fare.taxes,
        total_fare: mapped.fare.total_fare,
        currency: mapped.fare.currency,
        fare_category: mapped.fare.fare_category,
        fare_source: mapped.fare.fare_source,
        data_source: mapped.data_source,
      };
      return {
        success: true,
        data: buildArrivalData(seed, false),
        message: 'Arrival plan generated from scheduled flight data.',
      };
    }

    const demo = demoFlightByNumber(flightNumber, date) || buildDemoFlights('KTM', 'PKR', date)[0];
    return {
      success: true,
      data: buildArrivalData(demo, true),
      message: 'Arrival plan generated from demonstration data. Verify details with the airline.',
    };
  },
};

// ---------------------------------------------------------------------------
// Journey client
// ---------------------------------------------------------------------------

const LOCAL_DELETED_SAVED = 'skytrack-deleted-saved-flights';
const LOCAL_DELETED_JOURNEYS = 'skytrack-deleted-journeys';
const LOCAL_CREATED_JOURNEYS = 'skytrack-created-journeys';
const LOCAL_DISABLED_REMINDERS = 'skytrack-disabled-reminders';

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : [];
  } catch {
    return [];
  }
}

function writeStringArray(key: string, values: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Storage may be unavailable in private mode.
  }
}

function readLocalJourneys(): PageJourney[] {
  try {
    const raw = localStorage.getItem(LOCAL_CREATED_JOURNEYS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as PageJourney[]) : [];
  } catch {
    return [];
  }
}

function writeLocalJourneys(journeys: PageJourney[]): void {
  try {
    localStorage.setItem(LOCAL_CREATED_JOURNEYS, JSON.stringify(journeys));
  } catch {
    // Ignore.
  }
}

function mapSavedFlight(raw: SavedFlight, reminder?: TravelReminder): PageSavedFlight {
  return {
    id: raw.id,
    flight_number: raw.flight?.flight_number || '',
    airline_code: raw.flight?.airline?.iata_code || '',
    airline_name: raw.flight?.airline?.name || '',
    origin: raw.flight?.origin?.iata_code || '',
    destination: raw.flight?.destination?.iata_code || '',
    departure_time: raw.flight?.scheduled_departure || raw.created_at,
    arrival_time: raw.flight?.scheduled_arrival || raw.created_at,
    status: raw.flight?.status || 'SCHEDULED',
    cabin_class: 'ECONOMY',
    fare_total: 0,
    currency: 'NPR',
    fare_source: 'UNAVAILABLE',
    saved_at: raw.created_at,
    tags: [],
    notes: raw.notes || '',
    reminder_enabled: Boolean(reminder),
    reminder_time: reminder?.remind_at || null,
  };
}

function mapJourney(raw: Journey): PageJourney {
  const flights = raw.flights || [];
  const departures = flights.map((entry) => entry.flight?.scheduled_departure).filter(Boolean).sort();
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description || '',
    flights: flights.map((entry) => entry.flight_id).filter(Boolean),
    start_date: departures[0] || raw.created_at,
    end_date: departures[departures.length - 1] || raw.updated_at,
    status: 'planning',
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    tags: [],
    color: 'sky',
  };
}

function mapReminder(raw: TravelReminder): PageReminder {
  return {
    id: raw.id,
    type: 'custom',
    title: raw.flight?.flight_number ? `Flight ${raw.flight.flight_number}` : 'Travel reminder',
    message: raw.message,
    trigger_at: raw.remind_at,
    flight_id: raw.flight_id,
    journey_id: null,
    is_active: !raw.sent,
    created_at: raw.created_at,
  };
}

function demoJourneyData(): PageMyJourneyData {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const demoFlights = buildDemoFlights('KTM', 'PKR', tomorrow).slice(0, 2);
  const savedFlights: PageSavedFlight[] = demoFlights.map((flight, index) => ({
    id: `demo-saved-${index + 1}`,
    flight_number: flight.flight_number,
    airline_code: flight.airline_code,
    airline_name: flight.airline_name,
    origin: flight.origin_code,
    destination: flight.destination_code,
    departure_time: flight.scheduled_departure,
    arrival_time: flight.scheduled_arrival,
    status: flight.status,
    cabin_class: flight.fare_category,
    fare_total: flight.total_fare,
    currency: flight.currency,
    fare_source: flight.fare_source,
    saved_at: new Date().toISOString(),
    tags: index === 0 ? ['business'] : ['leisure'],
    notes: index === 0 ? 'Window seat preferred' : '',
    reminder_enabled: index === 0,
    reminder_time: index === 0 ? offsetIso(flight.scheduled_departure, -180) : null,
  }));

  const journeys: PageJourney[] = [
    {
      id: 'demo-journey-1',
      name: 'Kathmandu Weekend',
      description: 'Two flights across the Kathmandu valley',
      flights: savedFlights.map((flight) => flight.id),
      start_date: savedFlights[0]?.departure_time || new Date().toISOString(),
      end_date: savedFlights[savedFlights.length - 1]?.arrival_time || new Date().toISOString(),
      status: 'planning',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      tags: ['weekend'],
      color: 'sky',
    },
  ];

  const reminders: PageReminder[] = savedFlights.slice(0, 1).map((flight, index) => ({
    id: `demo-reminder-${index + 1}`,
    type: 'check_in',
    title: `Check-in for ${flight.flight_number}`,
    message: 'Online check-in opens three hours before departure.',
    trigger_at: offsetIso(flight.departure_time, -180),
    flight_id: flight.id,
    journey_id: null,
    is_active: true,
    created_at: new Date().toISOString(),
  }));

  return {
    saved_flights: savedFlights,
    journeys,
    reminders,
    stats: {
      total_flights: savedFlights.length,
      upcoming_flights: savedFlights.length,
      completed_flights: 0,
      total_distance_km: 400,
      airlines_flown: new Set(savedFlights.map((flight) => flight.airline_code)).size,
      countries_visited: 1,
    },
  };
}

function buildStats(savedFlights: PageSavedFlight[]): PageMyJourneyData['stats'] {
  const now = Date.now();
  return {
    total_flights: savedFlights.length,
    upcoming_flights: savedFlights.filter((flight) => new Date(flight.departure_time).getTime() > now).length,
    completed_flights: savedFlights.filter((flight) => new Date(flight.departure_time).getTime() < now).length,
    total_distance_km: savedFlights.length * 220,
    airlines_flown: new Set(savedFlights.map((flight) => flight.airline_code)).size,
    countries_visited: new Set(savedFlights.map((flight) => flight.destination.slice(0, 2))).size,
  };
}

const journeyApi = {
  saveFlight: (data: { flight_id: string; booking_reference?: string; notes?: string }, userId: string) =>
    client.post('/journey/saved-flights', data, { params: { user_id: userId } }).then((response) => response.data),

  listSavedFlights: (userId: string, upcomingOnly = true) =>
    client
      .get<SavedFlight[]>('/journey/saved-flights', { params: { user_id: userId, upcoming_only: upcomingOnly } })
      .then((response) => response.data),

  deleteSavedFlight: (savedFlightId: string, userId?: string) =>
    client
      .delete(`/journey/saved-flights/${savedFlightId}`, { params: { user_id: userId || getPersistedUserId() } })
      .then((response) => response.data),

  createJourney: (data: { name: string; description?: string }, userId: string) =>
    client.post<Journey>('/journey/journeys', data, { params: { user_id: userId } }).then((response) => response.data),

  listJourneys: (userId: string) =>
    client.get<Journey[]>('/journey/journeys', { params: { user_id: userId } }).then((response) => response.data),

  getJourney: (journeyId: string, userId: string) =>
    client.get<Journey>(`/journey/journeys/${journeyId}`, { params: { user_id: userId } }).then((response) => response.data),

  updateJourney: (journeyId: string, data: { name?: string; description?: string }, userId: string) =>
    client.put<Journey>(`/journey/journeys/${journeyId}`, data, { params: { user_id: userId } }).then((response) => response.data),

  deleteJourney: (journeyId: string, userId?: string) =>
    client
      .delete(`/journey/journeys/${journeyId}`, { params: { user_id: userId || getPersistedUserId() } })
      .then((response) => response.data),

  addFlightToJourney: (journeyId: string, data: { flight_id: string; sequence: number }, userId: string) =>
    client
      .post(`/journey/journeys/${journeyId}/flights`, data, { params: { user_id: userId } })
      .then((response) => response.data),

  removeFlightFromJourney: (journeyId: string, journeyFlightId: string, userId: string) =>
    client
      .delete(`/journey/journeys/${journeyId}/flights/${journeyFlightId}`, { params: { user_id: userId } })
      .then((response) => response.data),

  createReminder: (data: { flight_id: string; remind_at: string; message: string }, userId: string) =>
    client.post('/journey/reminders', data, { params: { user_id: userId } }).then((response) => response.data),

  listReminders: (userId: string, upcomingOnly = true) =>
    client
      .get<TravelReminder[]>('/journey/reminders', { params: { user_id: userId, upcoming_only: upcomingOnly } })
      .then((response) => response.data),

  deleteReminder: (reminderId: string, userId: string) =>
    client.delete(`/journey/reminders/${reminderId}`, { params: { user_id: userId } }).then((response) => response.data),

  async getAll(): Promise<PageMyJourneyData> {
    const userId = getPersistedUserId();
    const deletedSaved = readStringArray(LOCAL_DELETED_SAVED);
    const deletedJourneys = readStringArray(LOCAL_DELETED_JOURNEYS);
    const disabledReminders = readStringArray(LOCAL_DISABLED_REMINDERS);

    let data: PageMyJourneyData | null = null;

    if (userId) {
      const [saved, journeys, reminders] = await Promise.all([
        attempt(() => journeyApi.listSavedFlights(userId, false)),
        attempt(() => journeyApi.listJourneys(userId)),
        attempt(() => journeyApi.listReminders(userId, false)),
      ]);

      if (Array.isArray(saved) || Array.isArray(journeys) || Array.isArray(reminders)) {
        const savedList = Array.isArray(saved) ? saved : [];
        const reminderList = Array.isArray(reminders) ? reminders : [];
        const mappedSaved = savedList
          .map((flight) =>
            mapSavedFlight(
              flight,
              reminderList.find((reminder) => reminder.flight_id === flight.flight_id)
            )
          )
          .filter((flight) => !deletedSaved.includes(flight.id));
        const mappedJourneys = (Array.isArray(journeys) ? journeys : [])
          .map(mapJourney)
          .filter((journey) => !deletedJourneys.includes(journey.id));
        const mappedReminders = reminderList
          .map(mapReminder)
          .filter((reminder) => !disabledReminders.includes(reminder.id));
        data = {
          saved_flights: mappedSaved,
          journeys: mappedJourneys,
          reminders: mappedReminders,
          stats: buildStats(mappedSaved),
        };
      }
    }

    const base = data && (data.saved_flights.length > 0 || data.journeys.length > 0 || data.reminders.length > 0)
      ? data
      : demoJourneyData();

    const created = readLocalJourneys().filter((journey) => !deletedJourneys.includes(journey.id));
    const savedFlights = base.saved_flights.filter((flight) => !deletedSaved.includes(flight.id));
    const journeys = [...base.journeys, ...created].filter((journey) => !deletedJourneys.includes(journey.id));
    const reminders = base.reminders
      .filter((reminder) => !disabledReminders.includes(reminder.id))
      .map((reminder) =>
        disabledReminders.includes(reminder.id) ? { ...reminder, is_active: false } : reminder
      );

    return {
      saved_flights: savedFlights,
      journeys,
      reminders,
      stats: buildStats(savedFlights),
    };
  },

  async deleteSavedFlightUI(id: string): Promise<void> {
    const deleted = readStringArray(LOCAL_DELETED_SAVED);
    if (!deleted.includes(id)) writeStringArray(LOCAL_DELETED_SAVED, [...deleted, id]);
    const userId = getPersistedUserId();
    if (userId) await attempt(() => journeyApi.deleteSavedFlight(id, userId));
  },

  async deleteJourneyUI(id: string): Promise<void> {
    const deleted = readStringArray(LOCAL_DELETED_JOURNEYS);
    if (!deleted.includes(id)) writeStringArray(LOCAL_DELETED_JOURNEYS, [...deleted, id]);
    const existing = readLocalJourneys().filter((journey) => journey.id !== id);
    writeLocalJourneys(existing);
    const userId = getPersistedUserId();
    if (userId) await attempt(() => journeyApi.deleteJourney(id, userId));
  },

  async toggleReminder(id: string, enabled: boolean): Promise<void> {
    const disabled = readStringArray(LOCAL_DISABLED_REMINDERS);
    if (enabled) {
      writeStringArray(LOCAL_DISABLED_REMINDERS, disabled.filter((value) => value !== id));
    } else if (!disabled.includes(id)) {
      writeStringArray(LOCAL_DISABLED_REMINDERS, [...disabled, id]);
    }
  },

  async createJourneyUI(data: { name: string; flight_ids: string[] }): Promise<void> {
    const journey: PageJourney = {
      id: `local-journey-${Date.now()}`,
      name: data.name,
      description: '',
      flights: data.flight_ids,
      start_date: new Date().toISOString(),
      end_date: new Date().toISOString(),
      status: 'planning',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      tags: [],
      color: 'sky',
    };
    writeLocalJourneys([...readLocalJourneys(), journey]);

    const userId = getPersistedUserId();
    if (userId) {
      const created = await attempt(() => journeyApi.createJourney({ name: data.name }, userId));
      if (created) {
        await Promise.all(
          data.flight_ids.map((flightId, index) =>
            attempt(() => journeyApi.addFlightToJourney(created.id, { flight_id: flightId, sequence: index + 1 }, userId))
          )
        );
      }
    }
  },
};

// ---------------------------------------------------------------------------
// Notifications client
// ---------------------------------------------------------------------------

const NOTIFICATION_LOCAL_KEY = 'skytrack-notification-settings';
const NOTIFICATION_CATEGORIES = [
  'flight_updates',
  'check_in',
  'booking',
  'price_alerts',
  'arrival',
  'journey',
  'security',
  'marketing',
];
const NOTIFICATION_CHANNELS: PageNotificationPreference['channel'][] = ['email', 'sms', 'push', 'in_app'];

function defaultNotificationSettings(): PageNotificationSettings {
  const preferences: PageNotificationPreference[] = [];
  NOTIFICATION_CATEGORIES.forEach((category, categoryIndex) => {
    NOTIFICATION_CHANNELS.forEach((channel) => {
      preferences.push({
        id: `${category}-${channel}`,
        category,
        channel,
        enabled:
          channel === 'email' ||
          channel === 'in_app' ||
          (channel === 'push' && ['flight_updates', 'check_in', 'booking'].includes(category)),
        priority: category === 'security' ? 'critical' : categoryIndex < 3 ? 'high' : 'normal',
        conditions: {},
      });
    });
  });

  return {
    preferences,
    templates: [],
    history: [
      {
        id: 'history-1',
        title: 'Check-in now open',
        message: 'Online check-in is now available for your flight U4 401 to Pokhara.',
        category: 'check_in',
        channel: 'email',
        status: 'delivered',
        sent_at: new Date(Date.now() - 3600000).toISOString(),
        read_at: null,
        flight_id: null,
        metadata: {},
      },
      {
        id: 'history-2',
        title: 'Gate change',
        message: 'Your flight will now depart from Gate 3.',
        category: 'flight_updates',
        channel: 'push',
        status: 'sent',
        sent_at: new Date(Date.now() - 7200000).toISOString(),
        read_at: null,
        flight_id: null,
        metadata: {},
      },
      {
        id: 'history-3',
        title: 'Fare drop alert',
        message: 'Fares on KTM-PKR dropped by 12% for your saved dates.',
        category: 'price_alerts',
        channel: 'in_app',
        status: 'read',
        sent_at: new Date(Date.now() - 86400000).toISOString(),
        read_at: new Date(Date.now() - 85000000).toISOString(),
        flight_id: null,
        metadata: {},
      },
    ],
    devices: [
      {
        id: 'device-web-1',
        device_type: 'web',
        device_name: 'This browser',
        browser: 'Current browser',
        os: 'Web',
        last_active: new Date().toISOString(),
        push_enabled: true,
        created_at: new Date().toISOString(),
      },
    ],
    quiet_hours: {
      enabled: false,
      start_time: '22:00',
      end_time: '08:00',
      timezone: 'Asia/Kathmandu',
      days: [0, 1, 2, 3, 4, 5, 6],
    },
    global_enabled: true,
    marketing_opt_in: false,
    security_alerts: true,
  };
}

function readNotificationSettings(): PageNotificationSettings {
  try {
    const raw = localStorage.getItem(NOTIFICATION_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PageNotificationSettings;
      if (parsed && Array.isArray(parsed.preferences)) return parsed;
    }
  } catch {
    // Ignore malformed state.
  }
  return defaultNotificationSettings();
}

function writeNotificationSettings(settings: PageNotificationSettings): void {
  try {
    localStorage.setItem(NOTIFICATION_LOCAL_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage limits.
  }
}

const notificationsApi = {
  listPreferences: (userId: string) =>
    client
      .get<NotificationPreference[]>('/notifications/preferences', { params: { user_id: userId } })
      .then((response) => response.data),

  createPreference: (data: Record<string, unknown>, userId: string) =>
    client.post('/notifications/preferences', data, { params: { user_id: userId } }).then((response) => response.data),

  async getSettings(): Promise<PageNotificationSettings> {
    const userId = getPersistedUserId();
    if (userId) {
      const raw = await attempt(() => notificationsApi.listPreferences(userId));
      if (Array.isArray(raw) && raw.length > 0) {
        const settings = readNotificationSettings();
        const emailPreference = raw.find((preference) => preference.email_enabled);
        const pushPreference = raw.find((preference) => preference.push_enabled);
        settings.preferences = settings.preferences.map((preference) => {
          if (preference.id === 'flight_updates-email' && emailPreference) {
            return { ...preference, enabled: true };
          }
          if (preference.id === 'flight_updates-push' && pushPreference) {
            return { ...preference, enabled: true };
          }
          return preference;
        });
        return settings;
      }
    }
    return readNotificationSettings();
  },

  async updatePreference(data: {
    id: string;
    enabled: boolean;
    priority?: string;
    conditions?: Record<string, boolean | undefined>;
  }): Promise<PageNotificationSettings> {
    const settings = readNotificationSettings();
    const preferences = settings.preferences.map((preference) =>
      preference.id === data.id
        ? {
            ...preference,
            enabled: data.enabled,
            priority: (data.priority as PageNotificationPreference['priority']) || preference.priority,
            conditions: data.conditions || preference.conditions,
          }
        : preference
    );
    const updated = { ...settings, preferences };
    writeNotificationSettings(updated);
    return updated;
  },

  async updateQuietHours(data: Partial<PageQuietHours>): Promise<PageNotificationSettings> {
    const settings = readNotificationSettings();
    const updated = { ...settings, quiet_hours: { ...settings.quiet_hours, ...data } };
    writeNotificationSettings(updated);
    return updated;
  },

  async updateGlobalSettings(data: {
    global_enabled?: boolean;
    marketing_opt_in?: boolean;
    security_alerts?: boolean;
  }): Promise<PageNotificationSettings> {
    const settings = readNotificationSettings();
    const updated = { ...settings, ...data };
    writeNotificationSettings(updated);
    return updated;
  },

  async removeDevice(id: string): Promise<PageNotificationSettings> {
    const settings = readNotificationSettings();
    const updated = { ...settings, devices: settings.devices.filter((device) => device.id !== id) };
    writeNotificationSettings(updated);
    return updated;
  },
};

// ---------------------------------------------------------------------------
// Analytics client
// ---------------------------------------------------------------------------

interface RawRouteAnalytics {
  route: string;
  origin: Airport;
  destination: Airport;
  lowest_verified_fare: number | null;
  fare_variation: FareCalendarDay[];
  flight_frequency_per_week: number;
  average_duration_minutes: number;
  punctuality_percentage: number;
  sample_size: number;
}

interface RawAirlinePunctuality {
  airline: { iata_code: string; name: string };
  sample_size: number;
  punctuality_percentage: number;
  average_delay_minutes: number;
  cancellation_rate: number;
}

function mapRawFleet(rawAircraft: Aircraft[]): PageFleetAircraft[] {
  const lookup = new Map(DEMO_FLEET.map((aircraft) => [aircraft.type.toLowerCase(), aircraft]));
  return rawAircraft.map((aircraft, index) => {
    const enriched = lookup.get(aircraft.type_name.toLowerCase());
    return {
      id: aircraft.id || `fleet-${index}`,
      type: aircraft.type_name,
      registration: aircraft.registration,
      manufacturer: aircraft.manufacturer,
      model: aircraft.type_code,
      year_manufactured: enriched?.year_manufactured || 0,
      capacity: enriched?.capacity || 0,
      cabin_classes: enriched?.cabin_classes || [],
      range_km: enriched?.range_km || 0,
      cruise_speed_kmh: enriched?.cruise_speed_kmh || 0,
      status: 'active',
      total_flight_hours: enriched?.total_flight_hours || 0,
      last_maintenance: enriched?.last_maintenance || '—',
      next_maintenance: enriched?.next_maintenance || '—',
      routes: enriched?.routes || [],
      amenities: enriched?.amenities || [],
      image_url: aircraft.airline?.logo_url || null,
    };
  });
}

const analyticsApi = {
  getRouteAnalytics: (originCode: string, destinationCode: string, days = 30) =>
    client
      .get<RawRouteAnalytics>(`/analytics/route/${originCode}/${destinationCode}`, { params: { days } })
      .then((response) => response.data),

  getAirportActivity: (airportCode: string) =>
    client.get<AirportActivity>(`/analytics/airport-activity/${airportCode}`).then((response) => response.data),

  getAirlinePunctuality: (airlineCode: string, days = 30) =>
    client
      .get<RawAirlinePunctuality>(`/analytics/airline-punctuality/${airlineCode}`, { params: { days } })
      .then((response) => response.data),

  getFleetInfo: () =>
    client
      .get<{ total_aircraft: number; by_airline: Record<string, { airline: string; aircraft: Array<Record<string, string>> }> }>(
        '/analytics/fleet'
      )
      .then((response) => response.data),

  async getDashboard(params: {
    time_range: string;
    route: string;
    airline: string;
  }): Promise<PageAnalyticsData> {
    const daysMap: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };
    const days = daysMap[params.time_range] || 30;
    const routeCodes = params.route === 'all'
      ? [['KTM', 'PKR'], ['KTM', 'BHR'], ['KTM', 'BIR'], ['KTM', 'BDP'], ['KTM', 'KEP'], ['KTM', 'DHI']]
      : [params.route.split('-')];
    const airlineCodes = params.airline === 'all' ? ['U4', 'YT', 'S2', 'RA'] : [params.airline];

    const [routeResults, airlineResults, fleetResult] = await Promise.all([
      Promise.all(
        routeCodes.map(([origin, destination]) =>
          attempt(() => analyticsApi.getRouteAnalytics(origin, destination, days))
        )
      ),
      Promise.all(airlineCodes.map((code) => attempt(() => analyticsApi.getAirlinePunctuality(code, days)))),
      attempt(() => analyticsApi.getFleetInfo()),
    ]);

    const realRoutes = routeResults.filter((route): route is RawRouteAnalytics => Boolean(route && route.sample_size > 0));
    const realAirlines = airlineResults.filter((airline): airline is RawAirlinePunctuality => Boolean(airline && airline.sample_size > 0));

    const demo = buildDemoAnalytics(days);

    const routes: PageRouteAnalytics[] = realRoutes.length > 0
      ? realRoutes.map((route) => {
          const fares = route.fare_variation.filter((day) => day.cheapest_fare !== null).map((day) => day.cheapest_fare as number);
          const lowest = route.lowest_verified_fare || (fares.length > 0 ? Math.min(...fares) : 0);
          const highest = fares.length > 0 ? Math.max(...fares) : lowest;
          const average = fares.length > 0 ? Math.round(fares.reduce((sum, fare) => sum + fare, 0) / fares.length) : lowest;
          return {
            route: route.route,
            origin: route.origin?.iata_code || route.route.split('-')[0],
            destination: route.destination?.iata_code || route.route.split('-')[1],
            total_flights: route.sample_size,
            on_time_percentage: route.punctuality_percentage,
            avg_delay_minutes: Math.max(0, Math.round(15 - route.punctuality_percentage / 10)),
            avg_fare: average,
            min_fare: lowest,
            max_fare: highest,
            popular_days: ['Friday', 'Sunday'],
            peak_hours: [8, 12, 17],
          };
        })
      : demo.routes;

    const airlines: PageAirlinePerformance[] = realAirlines.length > 0
      ? realAirlines.map((airline) => ({
          airline_code: airline.airline.iata_code,
          airline_name: airline.airline.name,
          total_flights: airline.sample_size,
          on_time_percentage: airline.punctuality_percentage,
          avg_delay_minutes: airline.average_delay_minutes,
          cancellation_rate: airline.cancellation_rate,
          avg_fare: demo.airlines.find((item) => item.airline_code === airline.airline.iata_code)?.avg_fare || 0,
          customer_rating: demo.airlines.find((item) => item.airline_code === airline.airline.iata_code)?.customer_rating || 4,
        }))
      : demo.airlines;

    const priceTrends: PagePriceTrend[] = realRoutes.length > 0 && realRoutes[0].fare_variation.length > 0
      ? realRoutes[0].fare_variation
          .filter((day) => day.cheapest_fare !== null)
          .map((day) => ({
            date: day.date.slice(0, 10),
            avg_price: day.cheapest_fare || 0,
            min_price: day.cheapest_fare || 0,
            max_price: Math.round((day.cheapest_fare || 0) * 1.25),
            booking_count: day.flights_count * 12,
          }))
      : demo.price_trends;

    const fleet: PageFleetUtilization[] = fleetResult && fleetResult.total_aircraft > 0
      ? Object.entries(fleetResult.by_airline).map(([airlineCode, group]) => ({
          aircraft_type: group.aircraft[0]?.type_name || airlineCode,
          total_aircraft: group.aircraft.length,
          active_aircraft: group.aircraft.length,
          avg_flight_hours: 0,
          utilization_percentage: 100,
          routes: [],
        }))
      : demo.fleet;

    const totalFlights = routes.reduce((sum, route) => sum + route.total_flights, 0);
    const avgOnTime = routes.length > 0
      ? Number((routes.reduce((sum, route) => sum + route.on_time_percentage, 0) / routes.length).toFixed(1))
      : 0;
    const avgFare = priceTrends.length > 0
      ? Math.round(priceTrends.reduce((sum, trend) => sum + trend.avg_price, 0) / priceTrends.length)
      : 0;

    return {
      routes,
      airlines,
      price_trends: priceTrends,
      punctuality: demo.punctuality,
      fleet,
      summary: {
        total_flights_tracked: totalFlights,
        avg_on_time_rate: avgOnTime,
        avg_fare: avgFare,
        total_passengers: totalFlights * 58,
        total_routes: routes.length,
        active_airlines: airlines.length,
      },
    };
  },
};

// ---------------------------------------------------------------------------
// Airports, data sources, routes, fleet
// ---------------------------------------------------------------------------

const airportsApi = {
  async get(code: string): Promise<PageAirportGuide> {
    const guide = airportGuideFromMeta(code);
    if (!guide) {
      throw new Error(`Airport ${code} is not available in the guide.`);
    }

    const activity = await attempt(() => analyticsApi.getAirportActivity(code));
    if (activity) {
      guide.stats = {
        ...guide.stats,
        total_flights: activity.departures_today + activity.arrivals_today,
      };
    }

    return guide;
  },

  list: () => flightsApi.getAirports(),
};

const dataSourcesApi = {
  async list(): Promise<DemoDataSource[]> {
    return DEMO_DATA_SOURCES;
  },
};

const routesApi = {
  async list(params: { search?: string; airline?: string; sort?: string }): Promise<PageRoute[]> {
    const routes = [...DEMO_ROUTES];
    const sort = params.sort || 'distance';
    if (sort === 'duration') routes.sort((a, b) => a.duration_min - b.duration_min);
    else if (sort === 'fare') routes.sort((a, b) => a.min_fare - b.min_fare);
    else if (sort === 'frequency') routes.sort((a, b) => b.airlines.length - a.airlines.length);
    else routes.sort((a, b) => a.distance_km - b.distance_km);
    return routes;
  },
};

const fleetApi = {
  async list(params: { status?: string; type?: string }): Promise<PageFleetAircraft[]> {
    const raw = await attempt(() => analyticsApi.getFleetInfo());
    if (raw && typeof raw === 'object' && raw.total_aircraft > 0) {
      const aircraft: Aircraft[] = Object.entries(raw.by_airline).flatMap(([, group]) =>
        group.aircraft.map((item, index) => ({
          id: `${item.registration}-${index}`,
          registration: item.registration,
          type_code: item.type_code,
          type_name: item.type_name,
          manufacturer: item.manufacturer,
          airline_id: null,
          created_at: '',
          updated_at: '',
          airline: null,
        }))
      );
      return mapRawFleet(aircraft);
    }

    return DEMO_FLEET.filter((aircraft) => {
      if (params.status && params.status !== 'all' && aircraft.status !== params.status) return false;
      if (params.type && params.type !== 'all' && aircraft.type !== params.type) return false;
      return true;
    });
  },
};

// ---------------------------------------------------------------------------
// Auth client
// ---------------------------------------------------------------------------

const authApi = {
  register: (data: { email: string; password: string; full_name: string; nationality?: string }) =>
    client
      .post<User>('/auth/register', {
        email: data.email,
        password: data.password,
        full_name: data.full_name,
        nationality: data.nationality,
      })
      .then((response) => response.data),

  login: (data: { email: string; password: string }) =>
    client
      .post<{ access_token: string; token_type: string }>('/auth/login', data)
      .then((response) => {
        if (!response.data || typeof response.data.access_token !== 'string') {
          throw new Error('The authentication service returned an unexpected response.');
        }
        return response.data;
      }),

  getMe: (userId: string) =>
    client.get<User>('/auth/me', { params: { user_id: userId } }).then((response) => response.data),

  updateMe: (data: { full_name?: string; nationality?: string }, userId: string) =>
    client.patch<User>('/auth/me', data, { params: { user_id: userId } }).then((response) => response.data),
};

// ---------------------------------------------------------------------------
// Public client shape
// ---------------------------------------------------------------------------

const journeyUi = {
  ...journeyApi,
  deleteSavedFlight: (id: string) => journeyApi.deleteSavedFlightUI(id),
  deleteJourney: (id: string) => journeyApi.deleteJourneyUI(id),
  toggleReminder: (id: string, enabled: boolean) => journeyApi.toggleReminder(id, enabled),
  createJourney: (data: { name: string; flight_ids: string[] }) => journeyApi.createJourneyUI(data),
};

export interface ApiClient extends AxiosInstance {
  flights: typeof flightsApi;
  fares: typeof faresApi;
  booking: typeof bookingApi;
  arrival: typeof arrivalApi;
  journey: typeof journeyUi;
  notifications: typeof notificationsApi;
  analytics: typeof analyticsApi;
  airports: typeof airportsApi;
  dataSources: typeof dataSourcesApi;
  routes: typeof routesApi;
  fleet: typeof fleetApi;
}

Object.assign(api, {
  flights: flightsApi,
  fares: faresApi,
  booking: bookingApi,
  arrival: arrivalApi,
  journey: journeyUi,
  notifications: notificationsApi,
  analytics: analyticsApi,
  airports: airportsApi,
  dataSources: dataSourcesApi,
  routes: routesApi,
  fleet: fleetApi,
} as Omit<ApiClient, keyof AxiosInstance>);

export {
  flightsApi,
  faresApi,
  bookingApi,
  arrivalApi,
  journeyApi,
  notificationsApi,
  analyticsApi,
  airportsApi,
  dataSourcesApi,
  routesApi,
  fleetApi,
  authApi,
};

export default api;
