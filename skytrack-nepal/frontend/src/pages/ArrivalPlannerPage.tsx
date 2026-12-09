import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Plane,
  MapPin,
  Clock,
  Calendar,
  ChevronRight,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Shield,
  User,
  Luggage,
  Utensils,
  Armchair,
  Wifi,
  Monitor,
  ArrowRight,
  Share2,
  Download,
  Printer,
  Bell,
  Heart,
  Search,
  Filter,
  CalendarDays,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Minus,
  Plus,
  Grid,
  List,
  Eye,
  EyeOff,
  Copy,
  Info,
  AlertCircle,
  Star,
  Tag,
  Percent,
  ArrowUpDown,
  RefreshCw,
  BarChart2,
  LineChart,
  Calendar as CalendarIcon,
  ExternalLink,
  Check,
  Lock,
  CreditCard,
  HelpCircle,
  MessageSquare,
  Phone,
  Mail,
  Building2,
  MapPin as MapPinIcon,
  ArrowLeft,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  X,
  Timer,
  AlertOctagon,
  Car,
  Bus,
  Bike,
  Activity,
  Navigation,
  MapPin as MapPinSolid,
  Home,
  Briefcase,
  Coffee,
  Wifi as WifiIcon,
  Building as Restroom,
  Maximize2 as Elevator,
  Maximize2 as Stairs,
  ArrowDown,
  ArrowUp,
  Zap,
  Sun,
  Moon,
  Cloud,
  Droplets,
  Wind,
  Thermometer,
  Compass,
  Route,
  Flag,
  Target,
  Circle,
  Square,
  Triangle,
  Diamond,
  Hexagon,
} from 'lucide-react';
import { clsx } from 'clsx';
import { format, parseISO, addMinutes, isBefore } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';

interface AirportInfo {
  code: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
  terminal_info: {
    terminals: string[];
    gates: string[];
    lounges: string[];
    services: string[];
  };
  transport_options: {
    type: string;
    name: string;
    duration_minutes: number;
    cost_estimate: number;
    currency: string;
    description: string;
    operating_hours: string;
  }[];
  facilities: {
    name: string;
    type: string;
    terminal: string;
    description: string;
  }[];
}

interface FlightArrivalData {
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
  origin_airport: AirportInfo;
  destination_airport: AirportInfo;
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

interface ArrivalPlanResponse {
  success: boolean;
  data: FlightArrivalData;
  message: string;
}

const transportIcons: Record<string, React.ReactNode> = {
  taxi: <Car className="w-5 h-5" />,
  rideshare: <Car className="w-5 h-5" />,
  bus: <Bus className="w-5 h-5" />,
  shuttle: <Bus className="w-5 h-5" />,
  train: <Navigation className="w-5 h-5" />,
  metro: <Navigation className="w-5 h-5" />,
  walk: <Activity className="w-5 h-5" />,
  bike: <Bike className="w-5 h-5" />,
  rental: <Car className="w-5 h-5" />,
  private: <Car className="w-5 h-5" />,
};

const facilityIcons: Record<string, React.ReactNode> = {
  wifi: <WifiIcon className="w-5 h-5" />,
  restroom: <Restroom className="w-5 h-5" />,
  elevator: <Elevator className="w-5 h-5" />,
  stairs: <Stairs className="w-5 h-5" />,
  lounge: <Coffee className="w-5 h-5" />,
  restaurant: <Utensils className="w-5 h-5" />,
  shop: <Briefcase className="w-5 h-5" />,
  baggage: <Luggage className="w-5 h-5" />,
  information: <Info className="w-5 h-5" />,
  medical: <HelpCircle className="w-5 h-5" />,
  prayer: <Home className="w-5 h-5" />,
  smoking: <Zap className="w-5 h-5" />,
  charging: <Zap className="w-5 h-5" />,
};

function formatCurrency(amount: number, currency = 'NPR'): string {
  return new Intl.NumberFormat('en-NP', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

function formatTime(dateString: string): string {
  return format(parseISO(dateString), 'h:mm a');
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

function getStatusConfig(status: string) {
  const configs: Record<string, { label: string; color: string; bgColor: string; icon: React.ReactNode }> = {
    on_time: { label: 'On Time', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20', icon: <CheckCircle className="w-4 h-4" /> },
    early: { label: 'Early', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20', icon: <ArrowUp className="w-4 h-4" /> },
    delayed: { label: 'Delayed', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20', icon: <AlertTriangle className="w-4 h-4" /> },
    landed: { label: 'Landed', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20', icon: <CheckCircle className="w-4 h-4" /> },
    unknown: { label: 'Unknown', color: 'text-slate-400', bgColor: 'bg-slate-500/10 border-slate-500/20', icon: <HelpCircle className="w-4 h-4" /> },
  };
  return configs[status] || configs.unknown;
}

function getWeatherIcon(condition: string) {
  const icons: Record<string, React.ReactNode> = {
    clear: <Sun className="w-6 h-6 text-amber-400" />,
    sunny: <Sun className="w-6 h-6 text-amber-400" />,
    cloudy: <Cloud className="w-6 h-6 text-slate-400" />,
    overcast: <Cloud className="w-6 h-6 text-slate-500" />,
    rain: <Cloud className="w-6 h-6 text-sky-400" />,
    drizzle: <Droplets className="w-6 h-6 text-sky-400" />,
    thunderstorm: <Zap className="w-6 h-6 text-amber-400" />,
    snow: <Cloud className="w-6 h-6 text-blue-400" />,
    fog: <Cloud className="w-6 h-6 text-slate-400" />,
    mist: <Cloud className="w-6 h-6 text-slate-400" />,
  };
  return icons[condition.toLowerCase()] || <Cloud className="w-6 h-6 text-slate-400" />;
}

export function ArrivalPlannerPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const flightNumber = searchParams.get('flight_number');
  const date = searchParams.get('date') || format(new Date(), 'yyyy-MM-dd');

  const [selectedTransport, setSelectedTransport] = React.useState<string | null>(null);
  const [showFacilities, setShowFacilities] = React.useState(false);
  const [arrivalTimeReference, setArrivalTimeReference] = React.useState<'scheduled' | 'estimated' | 'actual'>('estimated');

  const { data: arrivalData, isLoading, error, refetch } = useQuery<ArrivalPlanResponse>({
    queryKey: ['arrival', 'planner', flightNumber, date],
    queryFn: () => api.arrival.getPlan(flightNumber!, date),
    enabled: !!flightNumber,
    staleTime: 60000,
    retry: 1,
  });

  const data = arrivalData?.data;
  const flight = data?.flight;
  const destAirport = data?.destination_airport;
  const statusConfig = data ? getStatusConfig(data.arrival_status) : getStatusConfig('unknown');

  const getReferenceTime = () => {
    switch (arrivalTimeReference) {
      case 'scheduled': return flight?.scheduled_arrival;
      case 'estimated': return flight?.estimated_arrival;
      case 'actual': return flight?.actual_arrival;
    }
  };

  const referenceTime = getReferenceTime();
  const isPast = referenceTime ? isBefore(parseISO(referenceTime), new Date()) : false;

  if (isLoading && !arrivalData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading arrival plan...</h3>
          <p className="text-slate-400 mt-2">Fetching flight status and airport info</p>
        </div>
      </div>
    );
  }

  if (error && !arrivalData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-red-500/20 max-w-md w-full text-center">
          <AlertOctagon className="w-16 h-16 mx-auto text-red-400 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Unable to Load Arrival Plan</h3>
          <p className="text-slate-400 mb-6">Flight data is temporarily unavailable.</p>
          <div className="flex flex-col gap-3">
            <Button variant="primary" onClick={() => refetch()} icon={<RotateCcw className="w-4 h-4" />}>
              Try Again
            </Button>
            <Button variant="outline" onClick={() => navigate('/search')} icon={<ArrowLeft className="w-4 h-4" />}>
              Back to Search
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50 max-w-md w-full text-center">
          <Search className="w-16 h-16 mx-auto text-slate-400 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Enter Flight Details</h3>
          <p className="text-slate-400 mb-6">Please provide a flight number and date to generate an arrival plan.</p>
          <Link to="/search">
            <Button variant="primary" icon={<ArrowLeft className="w-4 h-4" />}>
              Search Flights
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/search" className="text-slate-400 hover:text-sky-400 transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <h1 className="text-lg font-semibold text-white">Arrival Planner</h1>
            </div>

            <div className="flex items-center gap-4">
              <Select value={arrivalTimeReference} onValueChange={(value) => setArrivalTimeReference(value as 'scheduled' | 'estimated' | 'actual')} className="w-40">
                <SelectTrigger className="bg-slate-800/50 border-slate-700/50">
                  <SelectValue placeholder="Time Ref" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="estimated">Estimated</SelectItem>
                  <SelectItem value="actual">Actual</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RefreshCw className="w-4 h-4" />} disabled={isLoading}>
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Flight Header Card */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-2xl bg-sky-500/10 flex items-center justify-center flex-shrink-0">
                    <Plane className="w-10 h-10 text-sky-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-2xl font-bold text-white">{flight?.airline_name} {flight?.flight_number}</h2>
                      <span className={clsx('px-3 py-1 text-sm font-medium rounded-full border flex items-center gap-1', statusConfig.bgColor, statusConfig.color)}>
                        {statusConfig.icon}
                        {statusConfig.label}
                        {data?.delay_minutes > 0 && <span className="ml-1">(+{data.delay_minutes}m)</span>}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-slate-400 text-sm">
                      <span className="flex items-center gap-1">{flight?.origin} → {flight?.destination}</span>
                      <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {format(parseISO(date), 'MMM d, yyyy')}</span>
                      <span className="flex items-center gap-1"><MapPinIcon className="w-4 h-4" /> {flight?.aircraft_type}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-4 lg:flex-row">
                  <div className="text-right">
                    <p className="text-xs text-slate-400 uppercase tracking-wider">Reference Time ({arrivalTimeReference})</p>
                    <p className="text-3xl font-bold font-mono text-white">{referenceTime ? formatTime(referenceTime) : '—'}</p>
                    {referenceTime && (
                      <p className="text-sm text-slate-400 mt-1">{format(parseISO(referenceTime), 'EEEE, MMM d')}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-center p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 min-w-[120px]">
                      <p className="text-xs text-slate-400 uppercase tracking-wider">Time to Arrival</p>
                      <p className="text-2xl font-bold font-mono text-sky-400">
                        {data?.time_to_arrival > 0 ? formatDuration(data.time_to_arrival) : (isPast ? 'Arrived' : '—')}
                      </p>
                    </div>

                    {flight?.gate && (
                      <div className="text-center p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 min-w-[100px]">
                        <p className="text-xs text-slate-400 uppercase tracking-wider">Gate</p>
                        <p className="text-2xl font-bold font-mono text-white">{flight.gate}</p>
                      </div>
                    )}

                    {flight?.terminal && (
                      <div className="text-center p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 min-w-[100px]">
                        <p className="text-xs text-slate-400 uppercase tracking-wider">Terminal</p>
                        <p className="text-2xl font-bold font-mono text-white">{flight.terminal}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="mt-8 pt-8 border-t border-slate-800/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex-1 h-1 bg-slate-700" />
                    <div className={clsx('w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border-4',
                      isBefore(new Date(), parseISO(flight?.scheduled_departure || '')) ? 'border-slate-700 bg-slate-800' : 'border-emerald-500 bg-emerald-500/20'
                    )}>
                      <Plane className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="flex-1 h-1 bg-slate-700" />
                    <div className={clsx('w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border-4',
                      data?.arrival_status === 'landed' ? 'border-emerald-500 bg-emerald-500/20' :
                      isBefore(new Date(), parseISO(flight?.estimated_arrival || '')) ? 'border-slate-700 bg-slate-800' : 'border-sky-500 bg-sky-500/20'
                    )}>
                      <Flag className="w-5 h-5 text-sky-400" />
                    </div>
                    <div className="flex-1 h-1 bg-slate-700" />
                    <div className={clsx('w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border-4',
                      'border-slate-700 bg-slate-800'
                    )}>
                      <Luggage className="w-5 h-5 text-slate-400" />
                    </div>
                    <div className="flex-1 h-1 bg-slate-700" />
                    <div className={clsx('w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border-4',
                      'border-slate-700 bg-slate-800'
                    )}>
                      <Car className="w-5 h-5 text-slate-400" />
                    </div>
                  </div>
                </div>
                <div className="flex justify-between mt-2 px-5">
                  <div className="text-center w-20">
                    <p className="text-xs text-slate-400">Depart</p>
                    <p className="text-xs font-mono text-white">{flight?.scheduled_departure ? formatTime(flight.scheduled_departure) : '—'}</p>
                  </div>
                  <div className="text-center w-20">
                    <p className="text-xs text-slate-400">Arrive</p>
                    <p className="text-xs font-mono text-white">{referenceTime ? formatTime(referenceTime) : '—'}</p>
                  </div>
                  <div className="text-center w-20">
                    <p className="text-xs text-slate-400">Baggage</p>
                    <p className="text-xs font-mono text-white">{flight?.baggage_claim || 'TBD'}</p>
                  </div>
                  <div className="text-center w-20">
                    <p className="text-xs text-slate-400">Transport</p>
                    <p className="text-xs font-mono text-white">Onward</p>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Destination Airport Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="lg:col-span-2 space-y-6"
            >
              {/* Weather Card */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                      {getWeatherIcon(data?.weather.condition || 'clear')}
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">Weather at {destAirport?.city}</h3>
                      <p className="text-sm text-slate-400">Source: {data?.weather.source || 'Live'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-white">{data?.weather.temperature}°C</p>
                    <p className="text-sm text-slate-400 capitalize">{data?.weather.condition}</p>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-3 bg-slate-800/50 rounded-xl">
                      <p className="text-xs text-slate-400">Humidity</p>
                      <p className="font-bold text-white">{data?.weather.humidity}%</p>
                    </div>
                    <div className="p-3 bg-slate-800/50 rounded-xl">
                      <p className="text-xs text-slate-400">Wind</p>
                      <p className="font-bold text-white">{data?.weather.wind_speed} km/h</p>
                      <p className="text-xs text-slate-400">{data?.weather.wind_direction}</p>
                    </div>
                    <div className="p-3 bg-slate-800/50 rounded-xl">
                      <p className="text-xs text-slate-400">Visibility</p>
                      <p className="font-bold text-white">{data?.weather.visibility} km</p>
                    </div>
                    <div className="p-3 bg-slate-800/50 rounded-xl">
                      <p className="text-xs text-slate-400">Feels Like</p>
                      <p className="font-bold text-white">{Math.round(data?.weather.temperature || 0) - 2}°C</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Transport Options */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Car className="w-5 h-5" />
                      Ground Transport from {destAirport?.name}
                    </CardTitle>
                    <p className="text-slate-400 text-sm mt-1">Options to reach your destination in {destAirport?.city}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowFacilities(!showFacilities)}
                    icon={showFacilities ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  >
                    {showFacilities ? 'Hide Facilities' : 'Show Facilities'}
                  </Button>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    {destAirport?.transport_options?.map((transport, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 * index }}
                        className={clsx(
                          'flex items-center gap-4 p-4 rounded-xl border transition-all',
                          selectedTransport === transport.type
                            ? 'border-sky-500/50 bg-sky-500/5'
                            : 'border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/30'
                        )}
                        onClick={() => setSelectedTransport(selectedTransport === transport.type ? null : transport.type)}
                      >
                        <div className={clsx('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0',
                          selectedTransport === transport.type ? 'bg-sky-500/20' : 'bg-slate-800/50'
                        )}>
                          {transportIcons[transport.type] || <Car className="w-6 h-6 text-slate-400" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium text-white truncate">{transport.name}</h4>
                            <span className="font-bold text-sky-400 whitespace-nowrap">{formatCurrency(transport.cost_estimate, transport.currency)}</span>
                          </div>
                          <p className="text-sm text-slate-400 truncate">{transport.description}</p>
                          <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-500">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDuration(transport.duration_minutes)}</span>
                            <span className="flex items-center gap-1"><Sun className="w-3 h-3" /> {transport.operating_hours}</span>
                          </div>
                        </div>
                        {selectedTransport === transport.type && (
                          <CheckCircle className="w-5 h-5 text-sky-400" />
                        )}
                      </motion.div>
                    ))}
                  </div>

                  {selectedTransport && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-4 p-4 rounded-xl bg-sky-500/5 border border-sky-500/20"
                    >
                      <h4 className="font-medium text-sky-400 mb-2">Selected: {destAirport?.transport_options?.find(t => t.type === selectedTransport)?.name}</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-slate-400">Duration</p>
                          <p className="font-medium text-white">{formatDuration(destAirport?.transport_options?.find(t => t.type === selectedTransport)?.duration_minutes || 0)}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Cost</p>
                          <p className="font-medium text-white">{formatCurrency(destAirport?.transport_options?.find(t => t.type === selectedTransport)?.cost_estimate || 0, destAirport?.transport_options?.find(t => t.type === selectedTransport)?.currency || 'NPR')}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Hours</p>
                          <p className="font-medium text-white">{destAirport?.transport_options?.find(t => t.type === selectedTransport)?.operating_hours}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Type</p>
                          <p className="font-medium text-white capitalize">{selectedTransport}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </CardContent>
              </Card>

              {/* Airport Facilities */}
              <AnimatePresence>
                {showFacilities && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Building2 className="w-5 h-5" />
                          Airport Facilities at {destAirport?.name}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {destAirport?.facilities?.map((facility, index) => (
                            <motion.div
                              key={index}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.05 * index }}
                              className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                                  {facilityIcons[facility.type] || <Info className="w-5 h-5 text-slate-400" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-medium text-white truncate">{facility.name}</h4>
                                  <p className="text-xs text-slate-400">Terminal {facility.terminal} • {facility.type}</p>
                                </div>
                              </div>
                              <p className="text-sm text-slate-500 mt-2">{facility.description}</p>
                            </motion.div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Arrival Procedure */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Arrival Procedure
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-4">
                    {[
                      { step: 1, title: 'Aircraft Lands', icon: <Plane className="w-5 h-5" />, description: 'Flight touches down at destination airport', time: flight?.estimated_arrival },
                      { step: 2, title: 'Taxi to Gate', icon: <ArrowRight className="w-5 h-5" />, description: `Proceeds to ${flight?.terminal ? `Terminal ${flight.terminal}` : 'assigned terminal'}`, time: flight?.estimated_arrival ? addMinutes(parseISO(flight.estimated_arrival), 10).toISOString() : null },
                      { step: 3, title: 'Disembark', icon: <ArrowDown className="w-5 h-5" />, description: 'Passengers exit aircraft via jet bridge or stairs', time: flight?.estimated_arrival ? addMinutes(parseISO(flight.estimated_arrival), 15).toISOString() : null },
                      { step: 4, title: 'Immigration (if intl)', icon: <Shield className="w-5 h-5" />, description: 'Passport control for international arrivals', time: flight?.estimated_arrival ? addMinutes(parseISO(flight.estimated_arrival), 30).toISOString() : null },
                      { step: 5, title: 'Baggage Claim', icon: <Luggage className="w-5 h-5" />, description: `Collect luggage at ${flight?.baggage_claim || 'designated carousel'}`, time: flight?.estimated_arrival ? addMinutes(parseISO(flight.estimated_arrival), 45).toISOString() : null },
                      { step: 6, title: 'Customs (if intl)', icon: <Building2 className="w-5 h-5" />, description: 'Customs declaration for international arrivals', time: flight?.estimated_arrival ? addMinutes(parseISO(flight.estimated_arrival), 55).toISOString() : null },
                      { step: 7, title: 'Exit to Transport', icon: <Car className="w-5 h-5" />, description: 'Proceed to ground transport area', time: flight?.estimated_arrival ? addMinutes(parseISO(flight.estimated_arrival), 60).toISOString() : null },
                    ].map((step, index) => {
                      const isCompleted = step.time ? isBefore(parseISO(step.time), new Date()) : false;
                      const isCurrent = step.time && !isCompleted && index > 0 &&
                        (index === 1 || isBefore(parseISO(step.time), addMinutes(new Date(), 30)));

                      return (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.05 * index }}
                          className={clsx('flex items-start gap-4', isCurrent && 'bg-sky-500/5 rounded-xl p-2 -ml-2 -mr-2 -mt-1 -mb-1')}
                        >
                          <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border-2',
                            isCompleted ? 'border-emerald-500 bg-emerald-500/20' :
                            isCurrent ? 'border-sky-500 bg-sky-500/20 animate-pulse' :
                            'border-slate-700 bg-slate-800/50'
                          )}>
                            {isCompleted ? (
                              <Check className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <span className={clsx('text-sm font-bold', isCurrent ? 'text-sky-400' : 'text-slate-400')}>{step.step}</span>
                            )}
                          </div>
                          <div className="flex-1 pt-1">
                            <div className="flex items-center justify-between">
                              <h4 className={clsx('font-medium', isCompleted ? 'text-slate-300' : isCurrent ? 'text-white' : 'text-white')}>
                                {step.title}
                              </h4>
                              {step.time && (
                                <span className={clsx('text-xs font-mono', isCompleted ? 'text-slate-400' : 'text-sky-400')}>
                                  ~{formatTime(step.time)}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-slate-400 mt-1">{step.description}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Right Column - Sidebar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="space-y-6"
            >
              {/* Destination Airport Info */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 sticky top-24">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPinSolid className="w-5 h-5" />
                    Destination Airport
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-4">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-white">{destAirport?.code}</p>
                      <p className="text-slate-400">{destAirport?.name}</p>
                      <p className="text-sm text-slate-500">{destAirport?.city}, {destAirport?.country}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="p-3 bg-slate-800/50 rounded-xl">
                        <p className="text-xs text-slate-400">Timezone</p>
                        <p className="font-mono text-sm text-white">{destAirport?.timezone}</p>
                      </div>
                      <div className="p-3 bg-slate-800/50 rounded-xl">
                        <p className="text-xs text-slate-400">Terminals</p>
                        <p className="font-mono text-sm text-white">{destAirport?.terminal_info?.terminals?.length || 0}</p>
                      </div>
                      <div className="p-3 bg-slate-800/50 rounded-xl">
                        <p className="text-xs text-slate-400">Gates</p>
                        <p className="font-mono text-sm text-white">{destAirport?.terminal_info?.gates?.length || 0}</p>
                      </div>
                    </div>

                    {destAirport?.terminal_info?.lounges?.length && (
                      <div>
                        <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Lounges</p>
                        <div className="flex flex-wrap gap-2">
                          {destAirport.terminal_info.lounges.map((lounge, i) => (
                            <span key={i} className="px-2 py-1 text-xs bg-slate-800/50 rounded-full text-slate-300 border border-slate-700/50">{lounge}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t border-slate-700/50">
                      <Link to={`/airport/${destAirport?.code}`} className="flex items-center justify-center gap-2 text-sm text-sky-400 hover:underline">
                        <ExternalLink className="w-4 h-4" />
                        View Full Airport Guide
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 sticky top-24" style={{ top: '420px' }}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="w-5 h-5" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2">
                    <Button variant="outline" className="w-full justify-start" icon={<Share2 className="w-4 h-4" />} onClick={() => navigator.share?.({ title: `Arrival Plan: ${flight?.flight_number}`, url: window.location.href })}>
                      Share Arrival Plan
                    </Button>
                    <Button variant="outline" className="w-full justify-start" icon={<Download className="w-4 h-4" />}>
                      Download as PDF
                    </Button>
                    <Button variant="outline" className="w-full justify-start" icon={<Printer className="w-4 h-4" />}>
                      Print Version
                    </Button>
                    <Button variant="outline" className="w-full justify-start" icon={<Bell className="w-4 h-4" />}>
                      Set Arrival Alert
                    </Button>
                    <Button variant="outline" className="w-full justify-start" icon={<Calendar className="w-4 h-4" />}>
                      Add to Calendar
                    </Button>
                    <Link to={`/tracking?flight=${flight?.flight_number}&date=${date}`}>
                      <Button variant="primary" className="w-full justify-start" icon={<Plane className="w-4 h-4" />}>
                        Live Tracking
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>

              {/* Important Notes */}
              <Card variant="outlined" padding="lg" className="bg-slate-900/30 border-slate-800/50 sticky top-24" style={{ top: '620px' }}>
                <div className="space-y-3 text-sm text-slate-400">
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-sky-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-slate-300">Times Are Estimates</p>
                      <p>All times shown are based on {arrivalTimeReference} data. Actual times may vary due to weather, traffic, or operational changes.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-slate-300">International Arrivals</p>
                      <p>Allow extra time for immigration and customs. Have passport and arrival card ready.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Luggage className="w-5 h-5 text-violet-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-slate-300">Baggage Claim</p>
                      <p>Check display screens for carousel assignment. Report missing bags immediately at airline desk.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Car className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-slate-300">Transport Costs</p>
                      <p>Estimates are approximate. Confirm rates with driver/app before starting journey.</p>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}

// Need to import navigate
