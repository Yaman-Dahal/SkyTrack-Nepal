/**
 * Reference data and clearly-classified demo fallbacks.
 *
 * This module exists so the UI keeps rendering when the FastAPI backend or its
 * PostgreSQL database is not available. Anything produced here is explicitly
 * marked with a DEMO data source where the UI displays source badges.
 */

export interface DemoTransportOption {
  type: string;
  name: string;
  description: string;
  price: string;
  duration: string;
  duration_minutes: number;
  cost_estimate: number;
  currency: string;
  operating_hours: string;
}

export interface DemoFacility {
  name: string;
  type: string;
  terminal: string;
  description: string;
}

export interface DemoAirportMeta {
  code: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
  recommendedArrivalMinutes: number;
  terminals: string[];
  gates: string[];
  lounges: string[];
  runways: { id: string; length_m: number; surface: string }[];
  facilities: string[];
  facilityDetails: DemoFacility[];
  airlines: string[];
  transport: DemoTransportOption[];
  weather: {
    temp_c: number;
    condition: string;
    humidity: number;
    wind_kmh: number;
    visibility_km: number;
    wind_direction: string;
  };
  stats: {
    total_flights: number;
    on_time_rate: number;
    avg_delay_min: number;
    passengers_annual: number;
  };
  hotels: { name: string; distance_km: number; price_range: string }[];
  contact: { phone: string; email: string; website: string };
}

const defaultTransport = (city: string): DemoTransportOption[] => [
  {
    type: 'taxi',
    name: `${city} Airport Taxi`,
    description: 'Prepaid taxi counter at the arrivals hall',
    price: 'NPR 700 - 1,200',
    duration: '20 - 35 min',
    duration_minutes: 28,
    cost_estimate: 950,
    currency: 'NPR',
    operating_hours: '24 hours',
  },
  {
    type: 'bus',
    name: 'Airport Shuttle Bus',
    description: 'Scheduled shuttle service to the city centre',
    price: 'NPR 150',
    duration: '35 - 50 min',
    duration_minutes: 42,
    cost_estimate: 150,
    currency: 'NPR',
    operating_hours: '06:00 - 21:00',
  },
  {
    type: 'rideshare',
    name: 'Ride-hailing Pickup',
    description: 'Designated rideshare pickup zone outside arrivals',
    price: 'NPR 600 - 1,000',
    duration: '20 - 40 min',
    duration_minutes: 25,
    cost_estimate: 800,
    currency: 'NPR',
    operating_hours: '24 hours',
  },
];

const defaultFacilities: DemoFacility[] = [
  { name: 'Free Wi-Fi', type: 'wifi', terminal: 'All terminals', description: 'Complimentary passenger Wi-Fi' },
  { name: 'Baggage Services', type: 'baggage', terminal: 'Arrivals', description: 'Lost and found and baggage wrapping' },
  { name: 'Information Desk', type: 'information', terminal: 'Main hall', description: '24-hour passenger assistance' },
  { name: 'Medical Post', type: 'medical', terminal: 'Departures', description: 'First aid and emergency support' },
  { name: 'Prayer Room', type: 'prayer', terminal: 'Departures', description: 'Multi-faith quiet room' },
  { name: 'Charging Stations', type: 'charging', terminal: 'All terminals', description: 'USB and mains charging points' },
];

function createAirport(
  code: string,
  name: string,
  city: string,
  latitude: number,
  longitude: number,
  overrides: Partial<DemoAirportMeta> = {}
): DemoAirportMeta {
  return {
    code,
    name,
    city,
    country: 'Nepal',
    timezone: 'Asia/Kathmandu',
    latitude,
    longitude,
    recommendedArrivalMinutes: 90,
    terminals: ['Domestic Terminal'],
    gates: ['Gate 1', 'Gate 2', 'Gate 3'],
    lounges: ['Domestic Departure Lounge'],
    runways: [{ id: '09/27', length_m: 1500, surface: 'Asphalt' }],
    facilities: defaultFacilities.map(f => f.name),
    facilityDetails: defaultFacilities,
    airlines: ['Buddha Air', 'Yeti Airlines', 'Shree Airlines', 'Nepal Airlines'],
    transport: defaultTransport(city),
    weather: {
      temp_c: 23,
      condition: 'Clear',
      humidity: 58,
      wind_kmh: 11,
      visibility_km: 10,
      wind_direction: 'SW',
    },
    stats: {
      total_flights: 42,
      on_time_rate: 87,
      avg_delay_min: 9,
      passengers_annual: 650000,
    },
    hotels: [
      { name: `${city} Airport Hotel`, distance_km: 1.4, price_range: 'NPR 4,500 - 7,000' },
      { name: `${city} Business Inn`, distance_km: 3.1, price_range: 'NPR 3,000 - 5,200' },
      { name: `${city} Heritage Lodge`, distance_km: 5.6, price_range: 'NPR 2,200 - 4,000' },
    ],
    contact: {
      phone: '+977 1 4110000',
      email: `info@${code.toLowerCase()}airport.gov.np`,
      website: 'https://caanepal.gov.np',
    },
    ...overrides,
  };
}

const AIRPORT_LIST: DemoAirportMeta[] = [
  createAirport('KTM', 'Tribhuvan International Airport', 'Kathmandu', 27.6966, 85.3591, {
    recommendedArrivalMinutes: 120,
    terminals: ['International Terminal', 'Domestic Terminal'],
    gates: ['Gate 1', 'Gate 2', 'Gate 3', 'Gate 4', 'Gate 5'],
    lounges: ['Executive Lounge', 'Domestic Departure Lounge'],
    runways: [{ id: '02/20', length_m: 3355, surface: 'Asphalt' }],
    stats: { total_flights: 186, on_time_rate: 82, avg_delay_min: 14, passengers_annual: 7800000 },
    contact: { phone: '+977 1 4113033', email: 'info@tia.gov.np', website: 'https://www.tiairport.com.np' },
  }),
  createAirport('PKR', 'Pokhara Regional International Airport', 'Pokhara', 28.2009, 83.9821, {
    recommendedArrivalMinutes: 90,
    terminals: ['International Terminal', 'Domestic Terminal'],
    runways: [{ id: '04/22', length_m: 2500, surface: 'Asphalt' }],
    stats: { total_flights: 54, on_time_rate: 89, avg_delay_min: 7, passengers_annual: 1200000 },
  }),
  createAirport('BHR', 'Bharatpur Airport', 'Bharatpur', 27.6781, 84.4294, {
    recommendedArrivalMinutes: 75,
    runways: [{ id: '09/27', length_m: 1200, surface: 'Asphalt' }],
    stats: { total_flights: 32, on_time_rate: 91, avg_delay_min: 5, passengers_annual: 380000 },
  }),
  createAirport('BDP', 'Bhadrapur Airport', 'Bhadrapur', 26.5708, 88.0792, {
    recommendedArrivalMinutes: 75,
    runways: [{ id: '10/28', length_m: 1500, surface: 'Asphalt' }],
    stats: { total_flights: 24, on_time_rate: 85, avg_delay_min: 10, passengers_annual: 420000 },
  }),
  createAirport('BIR', 'Biratnagar Airport', 'Biratnagar', 26.4815, 87.2639, {
    recommendedArrivalMinutes: 75,
    runways: [{ id: '09/27', length_m: 1524, surface: 'Asphalt' }],
    stats: { total_flights: 38, on_time_rate: 88, avg_delay_min: 8, passengers_annual: 620000 },
  }),
  createAirport('KEP', 'Nepalgunj Airport', 'Nepalgunj', 28.1033, 81.6665, {
    recommendedArrivalMinutes: 75,
    runways: [{ id: '09/27', length_m: 1553, surface: 'Asphalt' }],
    stats: { total_flights: 30, on_time_rate: 86, avg_delay_min: 9, passengers_annual: 470000 },
  }),
  createAirport('DHI', 'Dhangadhi Airport', 'Dhangadhi', 28.7533, 80.5819, {
    recommendedArrivalMinutes: 75,
    runways: [{ id: '09/27', length_m: 1500, surface: 'Asphalt' }],
    stats: { total_flights: 26, on_time_rate: 84, avg_delay_min: 11, passengers_annual: 390000 },
  }),
  createAirport('SIF', 'Simara Airport', 'Simara', 27.1595, 84.9801, {
    recommendedArrivalMinutes: 60,
    runways: [{ id: '01/19', length_m: 1187, surface: 'Asphalt' }],
    stats: { total_flights: 22, on_time_rate: 90, avg_delay_min: 6, passengers_annual: 280000 },
  }),
  createAirport('JMO', 'Jomsom Airport', 'Jomsom', 28.7804, 83.7231, {
    recommendedArrivalMinutes: 60,
    terminals: ['Mountain Terminal'],
    runways: [{ id: '06/24', length_m: 762, surface: 'Asphalt' }],
    airlines: ['Buddha Air', 'Yeti Airlines'],
    stats: { total_flights: 10, on_time_rate: 76, avg_delay_min: 16, passengers_annual: 52000 },
    weather: { temp_c: 11, condition: 'Clear', humidity: 42, wind_kmh: 24, visibility_km: 9, wind_direction: 'NW' },
  }),
  createAirport('TMI', 'Tumlingtar Airport', 'Tumlingtar', 27.3150, 87.1933, {
    recommendedArrivalMinutes: 60,
    runways: [{ id: '07/25', length_m: 1219, surface: 'Asphalt' }],
    stats: { total_flights: 14, on_time_rate: 81, avg_delay_min: 12, passengers_annual: 96000 },
  }),
  createAirport('BWA', 'Gautam Buddha International Airport', 'Bhairahawa', 27.5057, 83.4162, {
    recommendedArrivalMinutes: 90,
    terminals: ['International Terminal', 'Domestic Terminal'],
    runways: [{ id: '07/25', length_m: 3000, surface: 'Asphalt' }],
    stats: { total_flights: 40, on_time_rate: 87, avg_delay_min: 9, passengers_annual: 980000 },
  }),
  createAirport('JUM', 'Jumla Airport', 'Jumla', 29.2742, 82.1933, {
    recommendedArrivalMinutes: 60,
    runways: [{ id: '09/27', length_m: 820, surface: 'Gravel' }],
    airlines: ['Nepal Airlines', 'Shree Airlines'],
    stats: { total_flights: 8, on_time_rate: 79, avg_delay_min: 14, passengers_annual: 38000 },
  }),
];

const AIRPORT_ALIASES: Record<string, string> = {
  VNS: 'BIR',
  BJH: 'JUM',
  BAI: 'BWA',
};

export const DEMO_AIRPORTS: Record<string, DemoAirportMeta> = AIRPORT_LIST.reduce(
  (acc, airport) => {
    acc[airport.code] = airport;
    return acc;
  },
  {} as Record<string, DemoAirportMeta>
);

export function getDemoAirport(code: string): DemoAirportMeta | undefined {
  const normalized = code.toUpperCase();
  return DEMO_AIRPORTS[AIRPORT_ALIASES[normalized] || normalized];
}

export interface DemoRoute {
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

const ROUTE_SEEDS: Array<[string, string, number, number, string, number]> = [
  ['KTM', 'PKR', 200, 25, '8x daily', 11200],
  ['KTM', 'BHR', 91, 20, '6x daily', 7600],
  ['KTM', 'BDP', 433, 55, '3x daily', 14800],
  ['KTM', 'BIR', 355, 45, '4x daily', 13200],
  ['KTM', 'KEP', 366, 55, '3x daily', 14100],
  ['KTM', 'DHI', 483, 70, '2x daily', 17200],
  ['KTM', 'SIF', 70, 15, '5x daily', 5900],
  ['KTM', 'JMO', 200, 35, '2x daily', 15900],
  ['KTM', 'TMI', 510, 65, '2x daily', 18100],
  ['KTM', 'BWA', 220, 35, '4x daily', 9800],
  ['PKR', 'BHR', 75, 20, '2x daily', 6400],
  ['BIR', 'BDP', 120, 25, '2x daily', 7100],
];

export const DEMO_ROUTES: DemoRoute[] = ROUTE_SEEDS.map(([origin, destination, distance, duration, frequency, minFare], index) => {
  const originAirport = getDemoAirport(origin);
  const destinationAirport = getDemoAirport(destination);
  return {
    id: `route-${index + 1}`,
    origin,
    origin_city: originAirport?.city || origin,
    destination,
    destination_city: destinationAirport?.city || destination,
    distance_km: distance,
    duration_min: duration,
    airlines: ['U4', 'YT', 'S2', 'RA'],
    frequency,
    popular: index < 5,
    avg_fare: Math.round(minFare * 1.18),
    min_fare: minFare,
    on_time_rate: 78 + ((index * 3) % 17),
  };
});

const AIRLINE_META: Record<string, { name: string; aircraft: [string, string] }> = {
  U4: { name: 'Buddha Air', aircraft: ['ATR 72-600', 'ATR 72-500'] },
  YT: { name: 'Yeti Airlines', aircraft: ['ATR 72-500', 'ATR 72-600'] },
  S2: { name: 'Shree Airlines', aircraft: ['Bombardier CRJ-200', 'DHC-6-300'] },
  RA: { name: 'Nepal Airlines', aircraft: ['Airbus A320-200', 'DHC-6-300'] },
};

const FARE_MULTIPLIERS: Record<string, number> = {
  ECONOMY: 1,
  PREMIUM_ECONOMY: 1.55,
  BUSINESS: 2.7,
  FIRST: 4.1,
};

export interface DemoFlightSeed {
  id: string;
  flight_number: string;
  airline_code: string;
  airline_name: string;
  airline_logo_url: string | null;
  aircraft_code: string;
  aircraft_name: string;
  origin_code: string;
  origin_name: string;
  origin_city: string;
  origin_terminal: string;
  origin_gate: string;
  origin_latitude: number;
  origin_longitude: number;
  destination_code: string;
  destination_name: string;
  destination_city: string;
  destination_terminal: string;
  destination_gate: string;
  destination_latitude: number;
  destination_longitude: number;
  scheduled_departure: string;
  scheduled_arrival: string;
  duration_minutes: number;
  stops: number;
  status: string;
  delay_minutes: number;
  base_fare: number;
  taxes: number;
  total_fare: number;
  currency: string;
  fare_category: string;
  fare_source: string;
  data_source: string;
}

function isoAt(date: string, time: string): string {
  return `${date}T${time}:00`;
}

function addMinutesToIso(date: string, time: string, minutes: number): string {
  const value = new Date(isoAt(date, time));
  value.setMinutes(value.getMinutes() + minutes);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}:00`;
}

function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function demoFlightId(origin: string, destination: string, date: string, flightNumber: string): string {
  return `demo:${origin}:${destination}:${date}:${flightNumber.replace(/\s+/g, '')}`;
}

export function parseDemoFlightId(id: string): { origin: string; destination: string; date: string; flightNumber: string } | null {
  if (!id.startsWith('demo:')) return null;
  const parts = id.split(':');
  if (parts.length !== 5) return null;
  return { origin: parts[1], destination: parts[2], date: parts[3], flightNumber: parts[4] };
}

export function buildDemoFlights(origin: string, destination: string, date: string): DemoFlightSeed[] {
  const from = getDemoAirport(origin);
  const to = getDemoAirport(destination);
  if (!from || !to) return [];

  const route = DEMO_ROUTES.find(
    r =>
      (r.origin === origin.toUpperCase() && r.destination === destination.toUpperCase()) ||
      (r.origin === destination.toUpperCase() && r.destination === origin.toUpperCase())
  );
  const distance = route?.distance_km || Math.round(
    Math.hypot((from.latitude - to.latitude) * 111, (from.longitude - to.longitude) * 102)
  );
  const duration = route?.duration_min || Math.max(20, Math.round(distance / 6.5));
  const minFare = route?.min_fare || Math.max(4500, Math.round(3200 + distance * 18));
  const times = ['06:45', '09:20', '12:10', '15:30', '18:05'];
  const airlineCodes = Object.keys(AIRLINE_META);
  const categories = ['ECONOMY', 'ECONOMY', 'PREMIUM_ECONOMY', 'ECONOMY', 'BUSINESS'];
  const statuses = ['SCHEDULED', 'DELAYED', 'SCHEDULED', 'EN_ROUTE', 'LANDED'];
  const today = todayIso();
  const isPast = date < today;
  const isToday = date === today;

  return times.map((time, index) => {
    const code = airlineCodes[index % airlineCodes.length];
    const meta = AIRLINE_META[code];
    const category = categories[index % categories.length];
    const multiplier = FARE_MULTIPLIERS[category] || 1;
    const base = Math.round(minFare * multiplier + index * 320);
    const taxes = Math.round(base * 0.13);
    const status = isPast ? 'LANDED' : isToday ? statuses[index] : 'SCHEDULED';
    const flightNumber = `${code} ${400 + (index + 1) * 10 + (route ? DEMO_ROUTES.indexOf(route) : 0)}`;

    return {
      id: demoFlightId(origin.toUpperCase(), destination.toUpperCase(), date, flightNumber),
      flight_number: flightNumber,
      airline_code: code,
      airline_name: meta.name,
      airline_logo_url: null,
      aircraft_code: meta.aircraft[0].split(' ')[0],
      aircraft_name: meta.aircraft[index % meta.aircraft.length],
      origin_code: origin.toUpperCase(),
      origin_name: from.name,
      origin_city: from.city,
      origin_terminal: from.terminals[0],
      origin_gate: from.gates[index % from.gates.length],
      origin_latitude: from.latitude,
      origin_longitude: from.longitude,
      destination_code: destination.toUpperCase(),
      destination_name: to.name,
      destination_city: to.city,
      destination_terminal: to.terminals[0],
      destination_gate: to.gates[index % to.gates.length],
      destination_latitude: to.latitude,
      destination_longitude: to.longitude,
      scheduled_departure: isoAt(date, time),
      scheduled_arrival: addMinutesToIso(date, time, duration),
      duration_minutes: duration,
      stops: 0,
      status,
      delay_minutes: status === 'DELAYED' ? 25 : 0,
      base_fare: base,
      taxes,
      total_fare: base + taxes,
      currency: 'NPR',
      fare_category: category,
      fare_source: 'ESTIMATED',
      data_source: 'DEMO',
    };
  });
}

export function demoFlightFromId(id: string): DemoFlightSeed | null {
  const parsed = parseDemoFlightId(id);
  if (!parsed) return null;
  const flights = buildDemoFlights(parsed.origin, parsed.destination, parsed.date);
  return flights.find(f => f.flight_number.replace(/\s+/g, '') === parsed.flightNumber) || null;
}

export function demoFlightByNumber(flightNumber: string, date = todayIso()): DemoFlightSeed | null {
  const compact = flightNumber.replace(/\s+/g, '').toUpperCase();
  const routes = DEMO_ROUTES.filter(r => r.popular).slice(0, 5);
  for (const route of routes) {
    const match = buildDemoFlights(route.origin, route.destination, date).find(
      f => f.flight_number.replace(/\s+/g, '').toUpperCase() === compact
    );
    if (match) return match;
  }
  return buildDemoFlights('KTM', 'PKR', date).find(
    f => f.flight_number.replace(/\s+/g, '').toUpperCase() === compact
  ) || null;
}

export function buildDemoTracking(flightNumber: string, date = todayIso()): DemoFlightSeed {
  const requestedNumber = flightNumber.trim().toUpperCase();
  const seed = demoFlightByNumber(flightNumber, date) || buildDemoFlights('KTM', 'PKR', date)[0];
  const now = new Date();
  const departure = new Date(now.getTime() - 42 * 60000);
  const arrival = new Date(departure.getTime() + seed.duration_minutes * 60000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const toIso = (value: Date) =>
    `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}:00`;

  return {
    ...seed,
    flight_number: requestedNumber || seed.flight_number,
    scheduled_departure: toIso(departure),
    scheduled_arrival: toIso(arrival),
    status: 'EN_ROUTE',
    delay_minutes: 0,
    data_source: 'DEMO',
  };
}

export interface DemoFleetAircraft {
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

export const DEMO_FLEET: DemoFleetAircraft[] = [
  {
    id: 'ac-1',
    type: 'ATR 72-600',
    registration: '9N-ANH',
    manufacturer: 'ATR',
    model: '72-600',
    year_manufactured: 2019,
    capacity: 72,
    cabin_classes: [{ class: 'Economy', seats: 70 }, { class: 'Crew', seats: 2 }],
    range_km: 1528,
    cruise_speed_kmh: 510,
    status: 'active',
    total_flight_hours: 12480,
    last_maintenance: '2026-11-02',
    next_maintenance: '2027-02-02',
    routes: ['KTM-PKR', 'KTM-BHR', 'KTM-BDP'],
    amenities: ['Air conditioned', 'Cabin baggage 7kg', 'Check-in baggage 20kg'],
    image_url: null,
  },
  {
    id: 'ac-2',
    type: 'ATR 72-500',
    registration: '9N-AMK',
    manufacturer: 'ATR',
    model: '72-500',
    year_manufactured: 2014,
    capacity: 70,
    cabin_classes: [{ class: 'Economy', seats: 68 }, { class: 'Crew', seats: 2 }],
    range_km: 1326,
    cruise_speed_kmh: 480,
    status: 'active',
    total_flight_hours: 21840,
    last_maintenance: '2026-10-14',
    next_maintenance: '2027-01-14',
    routes: ['KTM-PKR', 'KTM-KEP', 'KTM-SIF'],
    amenities: ['Air conditioned', 'Cabin baggage 7kg', 'Check-in baggage 20kg'],
    image_url: null,
  },
  {
    id: 'ac-3',
    type: 'Airbus A320-200',
    registration: '9N-AKW',
    manufacturer: 'Airbus',
    model: 'A320-200',
    year_manufactured: 2018,
    capacity: 168,
    cabin_classes: [{ class: 'Economy', seats: 150 }, { class: 'Business', seats: 8 }, { class: 'Crew', seats: 10 }],
    range_km: 6100,
    cruise_speed_kmh: 840,
    status: 'active',
    total_flight_hours: 16220,
    last_maintenance: '2026-09-20',
    next_maintenance: '2027-01-20',
    routes: ['KTM-DXB', 'KTM-DEL', 'KTM-BKK'],
    amenities: ['In-flight Wi-Fi', 'Power outlets', 'Meal service', 'Entertainment system'],
    image_url: null,
  },
  {
    id: 'ac-4',
    type: 'Bombardier CRJ-200',
    registration: '9N-AGK',
    manufacturer: 'Bombardier',
    model: 'CRJ-200',
    year_manufactured: 2012,
    capacity: 50,
    cabin_classes: [{ class: 'Economy', seats: 48 }, { class: 'Crew', seats: 2 }],
    range_km: 3048,
    cruise_speed_kmh: 785,
    status: 'maintenance',
    total_flight_hours: 26940,
    last_maintenance: '2026-11-28',
    next_maintenance: '2027-01-05',
    routes: ['KTM-BIR', 'KTM-DHI'],
    amenities: ['Air conditioned', 'Check-in baggage 20kg'],
    image_url: null,
  },
  {
    id: 'ac-5',
    type: 'DHC-6-300 Twin Otter',
    registration: '9N-AZH',
    manufacturer: 'De Havilland Canada',
    model: 'DHC-6-300',
    year_manufactured: 2010,
    capacity: 19,
    cabin_classes: [{ class: 'Economy', seats: 18 }, { class: 'Crew', seats: 1 }],
    range_km: 1340,
    cruise_speed_kmh: 310,
    status: 'active',
    total_flight_hours: 31450,
    last_maintenance: '2026-08-30',
    next_maintenance: '2026-12-30',
    routes: ['PKR-JMO', 'KTM-JUM', 'KTM-TMI'],
    amenities: ['Mountain routes', 'Cabin baggage 5kg', 'Check-in baggage 15kg'],
    image_url: null,
  },
  {
    id: 'ac-6',
    type: 'Beechcraft 1900D',
    registration: '9N-AEE',
    manufacturer: 'Beechcraft',
    model: '1900D',
    year_manufactured: 2011,
    capacity: 19,
    cabin_classes: [{ class: 'Economy', seats: 18 }, { class: 'Crew', seats: 1 }],
    range_km: 2778,
    cruise_speed_kmh: 518,
    status: 'retired',
    total_flight_hours: 35210,
    last_maintenance: '2025-12-12',
    next_maintenance: '—',
    routes: ['KTM-BDP'],
    amenities: ['Air conditioned'],
    image_url: null,
  },
];

export interface DemoDataSource {
  id: string;
  name: string;
  type: 'live' | 'scheduled' | 'estimated' | 'historical' | 'demo' | 'unavailable';
  description: string;
  provider: string;
  last_updated: string;
  update_frequency: string;
  data_points: number;
  reliability_score: number;
  endpoints: string[];
  fields: string[];
  example: Record<string, unknown>;
  limitations: string[];
  usage: string[];
}

export const DEMO_DATA_SOURCES: DemoDataSource[] = [
  {
    id: 'schedule-feed',
    name: 'Airline Schedule Feed',
    type: 'scheduled',
    description: 'Published timetables and planned flight schedules from participating Nepali carriers.',
    provider: 'Airline schedule integration',
    last_updated: 'Today',
    update_frequency: 'Daily',
    data_points: 18400,
    reliability_score: 96,
    endpoints: ['/api/v1/flights/search', '/api/v1/flights/{id}'],
    fields: ['flight_number', 'origin', 'destination', 'scheduled_departure', 'scheduled_arrival'],
    example: { flight_number: 'U4 401', origin: 'KTM', destination: 'PKR', data_source: 'SCHEDULED' },
    limitations: ['Does not reflect real-time operational changes until the airline publishes them.'],
    usage: ['Flight search', 'Arrival planning', 'Route exploration'],
  },
  {
    id: 'live-tracking',
    name: 'Live Flight Tracking',
    type: 'live',
    description: 'ADS-B and radar-derived position reports for airborne aircraft, when a provider is configured.',
    provider: 'Flight tracking provider',
    last_updated: 'Live',
    update_frequency: 'Every 30 seconds',
    data_points: 4200,
    reliability_score: 91,
    endpoints: ['/api/v1/flights/{id}/tracking'],
    fields: ['latitude', 'longitude', 'altitude_ft', 'speed_kts', 'heading', 'timestamp'],
    example: { latitude: 27.8, longitude: 84.6, altitude_ft: 21000, data_source: 'LIVE' },
    limitations: ['Requires a configured tracking provider.', 'Coverage gaps can occur in mountainous terrain.'],
    usage: ['Live tracking', 'Flight detail', 'Progress estimates'],
  },
  {
    id: 'published-fares',
    name: 'Published Fare Inventory',
    type: 'scheduled',
    description: 'Airline-published fare rules and prices, including taxes and baggage allowances.',
    provider: 'Airline fare feeds',
    last_updated: 'Today',
    update_frequency: 'Daily',
    data_points: 7600,
    reliability_score: 94,
    endpoints: ['/api/v1/fares/search', '/api/v1/fares/comparison'],
    fields: ['category', 'base_fare', 'taxes', 'total_fare', 'valid_from', 'valid_until'],
    example: { category: 'ECONOMY', total_fare: 7600, currency: 'NPR', data_source: 'SCHEDULED' },
    limitations: ['Prices can change before ticketing.', 'Seat availability is verified only at the airline.'],
    usage: ['Flight results', 'Fare comparison', 'Booking handoff'],
  },
  {
    id: 'calculated-estimates',
    name: 'Calculated Estimates',
    type: 'estimated',
    description: 'Values derived from schedules and historical performance, always labeled as estimates.',
    provider: 'SKYTRACK calculations',
    last_updated: 'Live',
    update_frequency: 'On request',
    data_points: 3100,
    reliability_score: 78,
    endpoints: ['/api/v1/arrival-planner/calculate'],
    fields: ['estimated_arrival', 'progress_percentage', 'recommended_arrival_at_airport'],
    example: { estimated_arrival: '2026-12-09T11:05:00', data_source: 'ESTIMATED' },
    limitations: ['Estimates are not operational confirmations.', 'Accuracy depends on schedule and tracking quality.'],
    usage: ['Arrival planner', 'Fare calendar', 'Delay projections'],
  },
  {
    id: 'historical-records',
    name: 'Historical Performance Records',
    type: 'historical',
    description: 'Past on-time performance, delay records, and fare observations used for comparisons.',
    provider: 'SKYTRACK analytics store',
    last_updated: 'Yesterday',
    update_frequency: 'Daily',
    data_points: 52600,
    reliability_score: 88,
    endpoints: ['/api/v1/analytics/route/{origin}/{destination}'],
    fields: ['route', 'punctuality_percentage', 'delay_history', 'fare_variation'],
    example: { route: 'KTM-PKR', punctuality_percentage: 89.2, data_source: 'HISTORICAL' },
    limitations: ['Historical performance does not guarantee future operations.'],
    usage: ['Analytics', 'Punctuality charts', 'Fare trends'],
  },
  {
    id: 'demo-dataset',
    name: 'Demonstration Dataset',
    type: 'demo',
    description: 'Clearly-labeled sample content used to keep the interface previewable without a configured backend.',
    provider: 'SKYTRACK frontend',
    last_updated: 'On page load',
    update_frequency: 'Not applicable',
    data_points: 0,
    reliability_score: 0,
    endpoints: ['Client-side fallback'],
    fields: ['flight_number', 'route', 'schedule', 'fare_estimate'],
    example: { flight_number: 'U4 401', data_source: 'DEMO' },
    limitations: ['Never use demo values for real travel decisions or ticketing.'],
    usage: ['Local preview', 'Interface development', 'Empty-state validation'],
  },
  {
    id: 'unavailable',
    name: 'Unavailable Data',
    type: 'unavailable',
    description: 'Fields with no authorized source are shown as unavailable rather than estimated or invented.',
    provider: '—',
    last_updated: '—',
    update_frequency: '—',
    data_points: 0,
    reliability_score: 0,
    endpoints: [],
    fields: ['booking_verification', 'live_seat_maps', 'gate_changes'],
    example: { booking_verification: null, data_source: 'UNAVAILABLE' },
    limitations: ['Requires an official airline integration to become available.'],
    usage: ['Transparency indicators', 'Booking confirmation'],
  },
];

export interface DemoAnalytics {
  routes: {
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
  }[];
  airlines: {
    airline_code: string;
    airline_name: string;
    total_flights: number;
    on_time_percentage: number;
    avg_delay_minutes: number;
    cancellation_rate: number;
    avg_fare: number;
    customer_rating: number;
  }[];
  price_trends: { date: string; avg_price: number; min_price: number; max_price: number; booking_count: number }[];
  punctuality: { month: string; on_time: number; delayed: number; cancelled: number }[];
  fleet: {
    aircraft_type: string;
    total_aircraft: number;
    active_aircraft: number;
    avg_flight_hours: number;
    utilization_percentage: number;
    routes: string[];
  }[];
  summary: {
    total_flights_tracked: number;
    avg_on_time_rate: number;
    avg_fare: number;
    total_passengers: number;
    total_routes: number;
    active_airlines: number;
  };
}

export function buildDemoAnalytics(days = 30): DemoAnalytics {
  const now = new Date();
  const routes = DEMO_ROUTES.slice(0, 8).map((route, index) => ({
    route: `${route.origin}-${route.destination}`,
    origin: route.origin,
    destination: route.destination,
    total_flights: 40 + index * 12,
    on_time_percentage: route.on_time_rate,
    avg_delay_minutes: Number((11 - index * 0.6).toFixed(1)),
    avg_fare: route.avg_fare,
    min_fare: route.min_fare,
    max_fare: Math.round(route.min_fare * 1.75),
    popular_days: ['Friday', 'Sunday', 'Monday'],
    peak_hours: [8, 12, 17],
  }));

  const airlines = Object.entries(AIRLINE_META).map(([code, meta], index) => ({
    airline_code: code,
    airline_name: meta.name,
    total_flights: 180 - index * 28,
    on_time_percentage: 89 - index * 2.4,
    avg_delay_minutes: Number((8 + index * 1.7).toFixed(1)),
    cancellation_rate: Number((0.8 + index * 0.3).toFixed(1)),
    avg_fare: 8200 + index * 620,
    customer_rating: Number((4.6 - index * 0.2).toFixed(1)),
  }));

  const price_trends = Array.from({ length: days }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() - (days - 1 - index));
    const wave = Math.sin(index / 3.2) * 780 + Math.cos(index / 5.4) * 420;
    const avg = Math.round(8400 + wave);
    return {
      date: date.toISOString().slice(0, 10),
      avg_price: avg,
      min_price: Math.round(avg * 0.78),
      max_price: Math.round(avg * 1.24),
      booking_count: Math.max(18, Math.round(120 + Math.sin(index / 2.7) * 46)),
    };
  });

  const punctuality = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now);
    date.setMonth(now.getMonth() - (5 - index));
    const onTime = 82 + Math.round(Math.sin(index) * 4);
    return {
      month: date.toLocaleDateString('en-US', { month: 'short' }),
      on_time: onTime,
      delayed: 100 - onTime - 2,
      cancelled: 2,
    };
  });

  const fleetTypes = [...new Set(DEMO_FLEET.map(ac => ac.type))];
  const fleet = fleetTypes.map(type => {
    const members = DEMO_FLEET.filter(ac => ac.type === type);
    const active = members.filter(ac => ac.status === 'active').length;
    return {
      aircraft_type: type,
      total_aircraft: members.length,
      active_aircraft: active,
      avg_flight_hours: Math.round(members.reduce((sum, ac) => sum + ac.total_flight_hours, 0) / members.length),
      utilization_percentage: Math.round((active / members.length) * 100),
      routes: members.flatMap(ac => ac.routes).slice(0, 3),
    };
  });

  const totalFlights = routes.reduce((sum, route) => sum + route.total_flights, 0);

  return {
    routes,
    airlines,
    price_trends,
    punctuality,
    fleet,
    summary: {
      total_flights_tracked: totalFlights,
      avg_on_time_rate: Number((routes.reduce((sum, route) => sum + route.on_time_percentage, 0) / routes.length).toFixed(1)),
      avg_fare: Math.round(price_trends.reduce((sum, trend) => sum + trend.avg_price, 0) / price_trends.length),
      total_passengers: totalFlights * 58,
      total_routes: routes.length,
      active_airlines: airlines.length,
    },
  };
}
