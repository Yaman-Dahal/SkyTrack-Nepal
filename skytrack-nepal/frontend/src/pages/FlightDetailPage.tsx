import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plane,
  MapPin,
  Clock,
  Calendar,
  MapPin as MapPinIcon,
  Shield,
  Sunrise,
  Zap,
  RotateCcw,
  ExternalLink,
  Info,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Settings,
  User,
  Luggage,
  Utensils,
  Armchair,
  Wifi,
  Power,
  AirVent,
  Monitor,
  Shield as ShieldIcon,
  ArrowRight,
  Share2,
  Download,
  Printer,
  Bell,
  Heart,
} from 'lucide-react';
import { clsx } from 'clsx';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';

interface FlightDetail {
  id: string;
  flight_number: string;
  airline_code: string;
  airline_name: string;
  airline_logo_url: string;
  aircraft_code: string;
  aircraft_name: string;
  aircraft_config: string;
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
  departure_time: string;
  arrival_time: string;
  duration_minutes: number;
  stops: number;
  status: string;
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
  fare: {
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
  };
  data_source: string;
  timeline: TimelineEvent[];
}

interface TimelineEvent {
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

const statusConfig: Record<string, { label: string; color: string; bgColor: string; icon: React.ReactNode }> = {
  SCHEDULED: { label: 'Scheduled', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20', icon: <Plane className="w-4 h-4" /> },
  CHECK_IN: { label: 'Check-in Open', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20', icon: <User className="w-4 h-4" /> },
  BOARDING: { label: 'Boarding', color: 'text-orange-400', bgColor: 'bg-orange-500/10 border-orange-500/20', icon: <Luggage className="w-4 h-4" /> },
  DEPARTED: { label: 'Departed', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20', icon: <Plane className="w-4 h-4" /> },
  EN_ROUTE: { label: 'En Route', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20', icon: <Plane className="w-4 h-4" /> },
  LANDED: { label: 'Landed', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20', icon: <CheckCircle className="w-4 h-4" /> },
  DELAYED: { label: 'Delayed', color: 'text-red-400', bgColor: 'bg-red-500/10 border-red-500/20', icon: <AlertTriangle className="w-4 h-4" /> },
  CANCELLED: { label: 'Cancelled', color: 'text-red-400', bgColor: 'bg-red-500/10 border-red-500/20', icon: <XCircle className="w-4 h-4" /> },
  DIVERTED: { label: 'Diverted', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20', icon: <RotateCcw className="w-4 h-4" /> },
};

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

function formatTime(dateString: string): string {
  return format(parseISO(dateString), 'HH:mm');
}

function getDataSourceBadge(source: string) {
  const badges: Record<string, { label: string; color: string; bgColor: string }> = {
    LIVE: { label: 'LIVE', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20' },
    SCHEDULED: { label: 'SCHEDULED', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20' },
    ESTIMATED: { label: 'ESTIMATED', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20' },
    HISTORICAL: { label: 'HISTORICAL', color: 'text-violet-400', bgColor: 'bg-violet-500/10 border-violet-500/20' },
    DEMO: { label: 'DEMO', color: 'text-rose-400', bgColor: 'bg-rose-500/10 border-rose-500/20' },
    UNAVAILABLE: { label: 'UNAVAILABLE', color: 'text-slate-500', bgColor: 'bg-slate-500/10 border-slate-500/20' },
  };
  return badges[source] || badges.UNAVAILABLE;
}

export function FlightDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: flight, isLoading, error, refetch } = useQuery<FlightDetail>({
    queryKey: ['flights', 'detail', id],
    queryFn: () => api.flights.getDetail(id!),
    enabled: !!id,
    staleTime: 30000,
    refetchInterval: (query) => {
      if (query.state.data?.status === 'EN_ROUTE' || query.state.data?.status === 'BOARDING' || query.state.data?.status === 'CHECK_IN') {
        return 30000;
      }
      return false;
    },
  });

  const [expandedSections, setExpandedSections] = React.useState<Record<string, boolean>>({
    amenities: true,
    policies: true,
    timeline: true,
    aircraft: false,
  });

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading Flight Details...</h3>
        </div>
      </div>
    );
  }

  if (error || !flight) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Card variant="elevated" padding="xl" className="max-w-md text-center border-red-500/20">
          <AlertTriangle className="w-16 h-16 mx-auto text-red-400 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Flight Not Found</h3>
          <p className="text-slate-400 mb-6">Unable to load flight details. The flight may not exist or data is temporarily unavailable.</p>
          <div className="flex gap-3 justify-center">
            <Button variant="primary" onClick={() => refetch()}>
              <RotateCcw className="w-4 h-4" />
              Retry
            </Button>
            <Button variant="outline" onClick={() => navigate('/search')}>
              Back to Search
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const status = statusConfig[flight.status] || statusConfig.SCHEDULED;
  const dataSource = getDataSourceBadge(flight.data_source);
  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/search" className="flex items-center gap-2 text-slate-400 hover:text-sky-400 transition-colors">
                <RotateCcw className="w-5 h-5" />
              </Link>
              <Link to={`/tracking?flight=${flight.flight_number}`} className="text-sm text-slate-400 hover:text-sky-400 transition-colors">
                Live Tracking
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" icon={<Share2 className="w-4 h-4" />}>
                Share
              </Button>
              <Button variant="ghost" size="sm" icon={<Download className="w-4 h-4" />}>
                Download
              </Button>
              <Button variant="ghost" size="sm" icon={<Printer className="w-4 h-4" />}>
                Print
              </Button>
              <Button variant="ghost" size="sm" icon={<Bell className="w-4 h-4" />}>
                Alert Me
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          {/* Flight Header Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 backdrop-blur-xl relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-sky-500/5 via-transparent to-amber-500/5" />
              <div className="relative">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                  {/* Airline & Flight */}
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center">
                      <Plane className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-bold text-white">{flight.flight_number}</h1>
                        <span className={clsx('px-3 py-1 rounded-full text-sm font-medium border', status.bgColor, status.color)}>
                          {status.icon}
                          {status.label}
                        </span>
                      </div>
                      <p className="text-slate-400 mt-1">{flight.airline_name}</p>
                    </div>
                  </div>

                  {/* Route */}
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-center gap-6 text-center lg:text-left">
                    <div>
                      <p className="text-4xl font-bold text-white">{flight.origin_code}</p>
                      <p className="text-slate-400">{flight.origin_city}</p>
                      <p className="text-xs text-slate-500">{flight.origin_name}</p>
                      {flight.origin_terminal && <p className="text-xs text-sky-400 mt-1">Terminal {flight.origin_terminal}</p>}
                      {flight.origin_gate && <p className="text-xs text-amber-400 mt-1">Gate {flight.origin_gate}</p>}
                    </div>

                    <div className="relative flex items-center justify-center lg:px-8">
                      <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-slate-700" />
                      <div className="relative flex items-center gap-4">
                        <div className="w-3 h-3 rounded-full bg-sky-500 border-2 border-slate-950 z-10" />
                        <Plane className="w-8 h-8 text-sky-400 rotate-90" />
                        <div className="w-3 h-3 rounded-full bg-sky-500 border-2 border-slate-950 z-10" />
                      </div>
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 text-center">
                        <p className="text-xs text-slate-400">{formatDuration(flight.duration_minutes)}</p>
                        {flight.stops > 0 && <p className="text-xs text-amber-400">{flight.stops} Stop{flight.stops > 1 ? 's' : ''}</p>}
                      </div>
                    </div>

                    <div>
                      <p className="text-4xl font-bold text-white">{flight.destination_code}</p>
                      <p className="text-slate-400">{flight.destination_city}</p>
                      <p className="text-xs text-slate-500">{flight.destination_name}</p>
                      {flight.destination_terminal && <p className="text-xs text-sky-400 mt-1">Terminal {flight.destination_terminal}</p>}
                      {flight.destination_gate && <p className="text-xs text-amber-400 mt-1">Gate {flight.destination_gate}</p>}
                    </div>
                  </div>

                  {/* Times & Actions */}
                  <div className="flex flex-col items-end gap-4 text-right">
                    <div>
                      <p className="text-2xl font-bold text-white">{formatTime(flight.departure_time)}</p>
                      <p className="text-sm text-slate-400">{format(parseISO(flight.departure_time), 'EEE, MMM d')}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="primary" size="lg" onClick={() => navigate(`/booking/handoff?flight_id=${flight.id}`)} icon={<ExternalLink className="w-4 h-4" />}>
                        Book Now
                      </Button>
                      <Button variant="outline" size="lg" onClick={() => navigate(`/tracking?flight=${flight.flight_number}`)} icon={<Plane className="w-4 h-4" />}>
                        Track
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={clsx('px-2 py-0.5 text-xs font-medium rounded-full border', dataSource.bgColor, dataSource.color)}>
                        {dataSource.label}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Arrival Time */}
                <div className="mt-6 pt-6 border-t border-slate-800/50 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-sky-500/10">
                      <MapPinIcon className="w-6 h-6 text-sky-400" />
                      <div>
                        <p className="text-sm text-slate-400">Arrival</p>
                        <p className="text-xl font-bold text-white">{formatTime(flight.arrival_time)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
                      <Calendar className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-sm text-slate-400">Date</p>
                        <p className="text-lg font-semibold text-white">{format(parseISO(flight.arrival_time), 'EEE, MMM d, yyyy')}</p>
                      </div>
                    </div>
                    {flight.actual_arrival_time && (
                      <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                        <CheckCircle className="w-5 h-5 text-emerald-400" />
                        <div>
                          <p className="text-sm text-emerald-400">Actual Arrival</p>
                          <p className="text-lg font-bold text-emerald-300">{formatTime(flight.actual_arrival_time)}</p>
                        </div>
                      </div>
                    )}
                    {flight.estimated_arrival_time && !flight.actual_arrival_time && (
                      <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                        <Clock className="w-5 h-5 text-amber-400" />
                        <div>
                          <p className="text-sm text-amber-400">Estimated Arrival</p>
                          <p className="text-lg font-bold text-amber-300">{formatTime(flight.estimated_arrival_time)}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Status Description */}
                  <div className="text-right lg:text-left">
                    <p className="text-slate-300">{flight.status_description}</p>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Timeline */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <CardHeader className="flex items-center justify-between">
                    <div>
                      <CardTitle>Flight Timeline</CardTitle>
                      <p className="text-slate-400 text-sm mt-1">Track your flight progress through each phase</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => toggleSection('timeline')}>
                      {expandedSections.timeline ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  </CardHeader>
                  <AnimatePresence>
                    {expandedSections.timeline && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <CardContent className="pt-0">
                          <div className="relative">
                            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-slate-700" />
                            {flight.timeline.map((event, index) => (
                              <motion.div
                                key={event.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="relative pl-16 pb-8 last:pb-0"
                              >
                                <div className="absolute left-6 top-0 flex items-center justify-center">
                                  <div className={clsx(
                                    'w-3 h-3 rounded-full border-2 border-slate-950 z-10 transition-colors',
                                    event.completed ? 'bg-emerald-500' :
                                    event.current ? 'bg-sky-500 animate-pulse' :
                                    'bg-slate-700'
                                  )} />
                                </div>
                                <div className="flex items-start gap-4">
                                  <div className={clsx(
                                    'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors',
                                    event.completed ? 'bg-emerald-500/20 text-emerald-400' :
                                    event.current ? 'bg-sky-500/20 text-sky-400' :
                                    'bg-slate-800/50 text-slate-500'
                                  )}>
                                    {event.icon === 'Plane' && <Plane className="w-5 h-5" />}
                                    {event.icon === 'User' && <User className="w-5 h-5" />}
                                    {event.icon === 'Luggage' && <Luggage className="w-5 h-5" />}
                                    {event.icon === 'CheckCircle' && <CheckCircle className="w-5 h-5" />}
                                    {event.icon === 'AlertTriangle' && <AlertTriangle className="w-5 h-5" />}
                                    {event.icon === 'RotateCcw' && <RotateCcw className="w-5 h-5" />}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-3">
                                      <h4 className={clsx('font-semibold', event.current ? 'text-sky-400' : 'text-white')}>
                                        {event.label}
                                      </h4>
                                      {event.current && (
                                        <span className="px-2 py-0.5 text-xs font-medium bg-sky-500/20 text-sky-400 rounded-full">
                                          Current
                                        </span>
                                      )}
                                      {event.completed && !event.current && (
                                        <span className="px-2 py-0.5 text-xs font-medium bg-emerald-500/20 text-emerald-400 rounded-full">
                                          Completed
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-sm text-slate-400 mt-1">{event.description}</p>
                                    <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500">
                                      <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        Scheduled: {formatTime(event.scheduled_time)}
                                      </span>
                                      {event.actual_time && (
                                        <span className="flex items-center gap-1 text-emerald-400">
                                          <CheckCircle className="w-3 h-3" />
                                          Actual: {formatTime(event.actual_time)}
                                        </span>
                                      )}
                                      {event.estimated_time && !event.actual_time && (
                                        <span className="flex items-center gap-1 text-amber-400">
                                          <Clock className="w-3 h-3" />
                                          Est: {formatTime(event.estimated_time)}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        </CardContent>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>

              {/* Amenities & Services */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <CardHeader className="flex items-center justify-between">
                    <div>
                      <CardTitle>Amenities & Services</CardTitle>
                      <p className="text-slate-400 text-sm mt-1">Onboard features for {flight.aircraft_name}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => toggleSection('amenities')}>
                      {expandedSections.amenities ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  </CardHeader>
                  <AnimatePresence>
                    {expandedSections.amenities && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <CardContent className="pt-0">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {[
                              { icon: Wifi, label: 'WiFi', available: flight.wifi_available, desc: 'In-flight internet' },
                              { icon: Power, label: 'Power', available: flight.power_outlets, desc: 'Seat power outlets' },
                              { icon: AirVent, label: 'AC', available: flight.air_conditioning, desc: 'Climate control' },
                              { icon: Utensils, label: 'Meals', available: flight.meal_service !== 'None', desc: flight.meal_service },
                              { icon: Monitor, label: 'Entertainment', available: flight.entertainment_system, desc: 'Personal screens' },
                              { icon: Armchair, label: 'Seat Selection', available: flight.fare.seat_selection, desc: 'Choose your seat' },
                              { icon: Luggage, label: 'Baggage', available: flight.fare.baggage_included, desc: flight.baggage_allowance },
                              { icon: ShieldIcon, label: 'Insurance', available: false, desc: 'Travel protection' },
                            ].map((item) => (
                              <div
                                key={item.label}
                                className={clsx(
                                  'p-4 rounded-xl border transition-colors',
                                  item.available
                                    ? 'bg-emerald-500/10 border-emerald-500/20'
                                    : 'bg-slate-800/50 border-slate-700/50 opacity-60'
                                )}
                              >
                                <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center mb-3', item.available ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700/50 text-slate-500')}>
                                  <item.icon className="w-5 h-5" />
                                </div>
                                <h4 className={clsx('font-semibold', item.available ? 'text-white' : 'text-slate-500')}>
                                  {item.label}
                                </h4>
                                <p className={clsx('text-xs mt-1', item.available ? 'text-slate-400' : 'text-slate-600')}>
                                  {item.desc}
                                </p>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>

              {/* Policies */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <CardHeader className="flex items-center justify-between">
                    <div>
                      <CardTitle>Fare Policies</CardTitle>
                      <p className="text-slate-400 text-sm mt-1">{flight.fare.fare_category} fare rules</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => toggleSection('policies')}>
                      {expandedSections.policies ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  </CardHeader>
                  <AnimatePresence>
                    {expandedSections.policies && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <CardContent className="pt-0">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <RotateCcw className="w-5 h-5 text-sky-400" />
                                Changes
                              </h4>
                              <p className="text-slate-400">{flight.fare.change_policy}</p>
                            </div>
                            <div>
                              <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <XCircle className="w-5 h-5 text-red-400" />
                                Cancellations
                              </h4>
                              <p className="text-slate-400">{flight.fare.cancellation_policy}</p>
                            </div>
                            <div>
                              <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <Luggage className="w-5 h-5 text-amber-400" />
                                Baggage
                              </h4>
                              <p className="text-slate-400">{flight.baggage_allowance}</p>
                            </div>
                            <div>
                              <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <Info className="w-5 h-5 text-sky-400" />
                                Fare Details
                              </h4>
                              <p className="text-slate-400">
                                Category: {flight.fare.fare_category} • Source: {flight.fare.fare_source}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>

              {/* Aircraft Info */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <CardHeader className="flex items-center justify-between">
                    <div>
                      <CardTitle>Aircraft Information</CardTitle>
                      <p className="text-slate-400 text-sm mt-1">{flight.aircraft_name} ({flight.aircraft_code})</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => toggleSection('aircraft')}>
                      {expandedSections.aircraft ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  </CardHeader>
                  <AnimatePresence>
                    {expandedSections.aircraft && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <CardContent className="pt-0">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <h4 className="font-semibold text-white mb-3">Configuration</h4>
                              <p className="text-slate-400">{flight.aircraft_config}</p>
                            </div>
                            <div>
                              <h4 className="font-semibold text-white mb-3">Seat Map</h4>
                              {flight.seat_map_url && (
                                <Button variant="outline" size="sm" icon={<ExternalLink className="w-4 h-4" />} onClick={() => window.open(flight.seat_map_url, '_blank')}>
                                  View Seat Map
                                </Button>
                              )}
                            </div>
                            <div className="md:col-span-2">
                              <h4 className="font-semibold text-white mb-3">Route Details</h4>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                  <p className="text-slate-500">Origin</p>
                                  <p className="text-white">{flight.origin_name}</p>
                                </div>
                                <div>
                                  <p className="text-slate-500">Destination</p>
                                  <p className="text-white">{flight.destination_name}</p>
                                </div>
                                <div>
                                  <p className="text-slate-500">Distance</p>
                                  <p className="text-white">~{Math.round(flight.duration_minutes * 8)} km</p>
                                </div>
                                <div>
                                  <p className="text-slate-500">Duration</p>
                                  <p className="text-white">{formatDuration(flight.duration_minutes)}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              {/* Fare Summary */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="sticky top-24"
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 backdrop-blur-xl">
                  <CardHeader>
                    <CardTitle>Fare Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Base Fare ({flight.fare.currency})</span>
                      <span className="text-white">NPR {flight.fare.base_fare.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Taxes & Fees</span>
                      <span className="text-white">NPR {flight.fare.taxes.toLocaleString()}</span>
                    </div>
                    <div className="border-t border-slate-800 pt-4">
                      <div className="flex justify-between text-lg font-bold">
                        <span className="text-white">Total</span>
                        <span className="text-sky-400">NPR {flight.fare.total_fare.toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 text-right">Per passenger</p>
                    </div>
                    <div className="pt-4 border-t border-slate-800">
                      <Button
                        variant="primary"
                        size="lg"
                        className="w-full"
                        onClick={() => navigate(`/booking/handoff?flight_id=${flight.id}`)}
                        icon={<ExternalLink className="w-4 h-4" />}
                                              >
                        Book on Buddha Air
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="text-center text-xs text-slate-500">
                      Redirected to official Buddha Air booking portal
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card variant="outlined" padding="lg" className="border-slate-800 bg-slate-900/30 mt-4">
                  <h4 className="font-semibold text-white mb-4">Quick Actions</h4>
                  <div className="space-y-2">
                    <Link
                      to={`/tracking?flight=${flight.flight_number}`}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/50 hover:bg-sky-500/10 hover:border-sky-500/50 border border-slate-700/50 transition-all duration-200"
                    >
                      <Plane className="w-5 h-5 text-sky-400" />
                      <span className="text-sm font-medium text-slate-300">Live Tracking</span>
                    </Link>
                    <Link
                      to={`/arrival-planner?airport=${flight.destination_code}`}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/50 hover:bg-sky-500/10 hover:border-sky-500/50 border border-slate-700/50 transition-all duration-200"
                    >
                      <MapPinIcon className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm font-medium text-slate-300">Plan Arrival</span>
                    </Link>
                    <button
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/50 hover:bg-sky-500/10 hover:border-sky-500/50 border border-slate-700/50 transition-all duration-200 w-full text-left"
                    >
                      <Heart className="w-5 h-5 text-rose-400" />
                      <span className="text-sm font-medium text-slate-300">Save Flight</span>
                    </button>
                    <button
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/50 hover:bg-sky-500/10 hover:border-sky-500/50 border border-slate-700/50 transition-all duration-200 w-full text-left"
                    >
                      <Bell className="w-5 h-5 text-amber-400" />
                      <span className="text-sm font-medium text-slate-300">Set Alerts</span>
                    </button>
                    <button
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/50 hover:bg-sky-500/10 hover:border-sky-500/50 border border-slate-700/50 transition-all duration-200 w-full text-left"
                    >
                      <Share2 className="w-5 h-5 text-sky-400" />
                      <span className="text-sm font-medium text-slate-300">Share Flight</span>
                    </button>
                  </div>
                </Card>

                {/* Data Source Info */}
                <Card variant="outlined" padding="md" className="bg-slate-900/30 border-slate-800/50 mt-4">
                  <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
                    <Info className="w-4 h-4" />
                    <span>Data Source</span>
                  </div>
                  <span className={clsx('px-3 py-1 text-xs font-medium rounded-full border', dataSource.bgColor, dataSource.color)}>
                    {dataSource.label}
                  </span>
                  <p className="text-xs text-slate-500 mt-2">
                    This flight data is classified as {dataSource.label.toLowerCase()}.{' '}
                    <Link to="/data-sources" className="text-sky-400 hover:underline">
                      Learn more
                    </Link>
                  </p>
                </Card>
              </motion.div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}