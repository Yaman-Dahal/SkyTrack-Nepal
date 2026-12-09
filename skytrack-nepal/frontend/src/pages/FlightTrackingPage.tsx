import React from 'react';
import { useSearchParams, useParams, Link, useNavigate } from 'react-router-dom';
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
  AirVent,
  Monitor,
  Shield as ShieldIcon,
  ArrowRight,
  Share2,
  Download,
  Printer,
  Bell,
  Heart,
  Search,
  Layers,
  RefreshCw,
  Maximize2,
  Minimize2,
  Target,
  Crosshair,
  Compass,
  Map,
  Radio,
} from 'lucide-react';
import { clsx } from 'clsx';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';

interface TrackingFlight {
  id: string;
  flight_number: string;
  airline_code: string;
  airline_name: string;
  airline_logo_url: string;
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
  progress_percent: number;
  current_latitude: number | null;
  current_longitude: number | null;
  current_altitude: number | null;
  current_speed: number | null;
  current_heading: number | null;
  last_update: string | null;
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

interface TrackingPoint {
  latitude: number;
  longitude: number;
  altitude: number;
  speed: number;
  heading: number;
  timestamp: string;
  accuracy_meters: number;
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

function _formatDuration(minutes: number): string {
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

// Nepal major airports for map reference
const nepalAirports = [
  { code: 'KTM', name: 'Tribhuvan International Airport', city: 'Kathmandu', lat: 27.6966, lng: 85.3591 },
  { code: 'BHR', name: 'Bharatpur Airport', city: 'Bharatpur', lat: 27.6781, lng: 84.4294 },
  { code: 'BDP', name: 'Bhadrapur Airport', city: 'Bhadrapur', lat: 26.5708, lng: 88.0792 },
  { code: 'BIR', name: 'Birgunj Airport', city: 'Birgunj', lat: 27.0633, lng: 84.4289 },
  { code: 'PKR', name: 'Pokhara Airport', city: 'Pokhara', lat: 28.2009, lng: 83.9821 },
  { code: 'SIF', name: 'Simara Airport', city: 'Simara', lat: 27.1595, lng: 84.9801 },
  { code: 'KEP', name: 'Nepalgunj Airport', city: 'Nepalgunj', lat: 28.1033, lng: 81.6665 },
  { code: 'DHI', name: 'Dhangadhi Airport', city: 'Dhangadhi', lat: 28.7533, lng: 80.5819 },
  { code: 'JUM', name: 'Jumla Airport', city: 'Jumla', lat: 29.2742, lng: 82.1933 },
  { code: 'BJH', name: 'Bajhang Airport', city: 'Bajhang', lat: 29.5392, lng: 81.2153 },
];

// Map lib - simple canvas-based map for tracking
function MapCanvas({
  flight,
  trackingPoints,
  width,
  height,
  showAirports = true,
  showRoute = true,
  showCurrentPosition = true,
}: {
  flight: TrackingFlight | null;
  trackingPoints: TrackingPoint[];
  width: number;
  height: number;
  showAirports?: boolean;
  showRoute?: boolean;
  showCurrentPosition?: boolean;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const animationRef = React.useRef<number>();

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !flight) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = width;
    canvas.height = height;

    // Nepal bounds for map projection
    const bounds = {
      minLat: 26.0,
      maxLat: 30.5,
      minLng: 80.0,
      maxLng: 88.5,
    };

    const project = (lat: number, lng: number) => {
      const x = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * width;
      const y = height - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * height;
      return { x, y };
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Background
      ctx.fillStyle = '#020617'; // slate-950
      ctx.fillRect(0, 0, width, height);

      // Grid lines
      ctx.strokeStyle = '#1e293b'; // slate-800
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 10; i++) {
        const y = (height / 10) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      for (let i = 0; i <= 10; i++) {
        const x = (width / 10) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Nepal outline (simplified)
      ctx.strokeStyle = '#334155'; // slate-700
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      // Rough Nepal shape
      const nepalPoints = [
        { lat: 26.3, lng: 80.1 },
        { lat: 26.3, lng: 88.1 },
        { lat: 30.1, lng: 88.1 },
        { lat: 30.1, lng: 80.1 },
      ].map(point => project(point.lat, point.lng));
      ctx.moveTo(nepalPoints[0].x, nepalPoints[0].y);
      nepalPoints.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.stroke();

      // Airports
      if (showAirports) {
        nepalAirports.forEach(airport => {
          const pos = project(airport.lat, airport.lng);
          const isOrigin = airport.code === flight.origin_code;
          const isDest = airport.code === flight.destination_code;

          ctx.fillStyle = isOrigin || isDest ? '#0ea5e9' : '#64748b'; // sky-500 or slate-500
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, isOrigin || isDest ? 6 : 3, 0, Math.PI * 2);
          ctx.fill();

          // Label for major airports
          if (isOrigin || isDest || ['KTM', 'PKR', 'BHR', 'BDP'].includes(airport.code)) {
            ctx.fillStyle = '#e2e8f0'; // slate-200
            ctx.font = '10px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(airport.code, pos.x, pos.y - 10);
          }
        });
      }

      // Route line
      if (showRoute && flight.origin_longitude && flight.destination_longitude) {
        const origin = project(flight.origin_latitude, flight.origin_longitude);
        const dest = project(flight.destination_latitude, flight.destination_longitude);

        // Great circle curve
        ctx.strokeStyle = '#0ea5e9'; // sky-500
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);

        // Curve control point
        const midX = (origin.x + dest.x) / 2;
        const midY = (origin.y + dest.y) / 2 - 50;
        ctx.quadraticCurveTo(midX, midY, dest.x, dest.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Progress along route
        if (flight.progress_percent > 0) {
          const progressX = origin.x + (dest.x - origin.x) * (flight.progress_percent / 100);
          const progressY = origin.y + (dest.y - origin.y) * (flight.progress_percent / 100) - 50 * Math.sin(Math.PI * flight.progress_percent / 100);

          ctx.strokeStyle = '#22c55e'; // emerald-500
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(origin.x, origin.y);
          ctx.quadraticCurveTo(midX, midY, progressX, progressY);
          ctx.stroke();
        }
      }

      // Tracking points trail
      if (trackingPoints.length > 1) {
        ctx.strokeStyle = '#f59e0b'; // amber-500
        ctx.lineWidth = 2;
        ctx.beginPath();
        trackingPoints.forEach((point, i) => {
          const pos = project(point.latitude, point.longitude);
          if (i === 0) ctx.moveTo(pos.x, pos.y);
          else ctx.lineTo(pos.x, pos.y);
        });
        ctx.stroke();

        // Points
        trackingPoints.forEach((point, i) => {
          const pos = project(point.latitude, point.longitude);
          const alpha = (i + 1) / trackingPoints.length;
          ctx.fillStyle = `rgba(245, 158, 11, ${alpha * 0.6})`;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 3, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Current position
      if (showCurrentPosition && flight.current_latitude && flight.current_longitude) {
        const pos = project(flight.current_latitude, flight.current_longitude);

        // Pulse ring
        const time = Date.now() / 1000;
        const pulseRadius = 10 + Math.sin(time * 3) * 5;
        ctx.strokeStyle = `rgba(34, 197, 94, ${0.5 + Math.sin(time * 3) * 0.3})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, pulseRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Aircraft icon
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate((flight.current_heading || 0) * Math.PI / 180);

        ctx.fillStyle = '#22c55e'; // emerald-500
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(-6, 4);
        ctx.lineTo(-2, 4);
        ctx.lineTo(-2, 10);
        ctx.lineTo(2, 10);
        ctx.lineTo(2, 4);
        ctx.lineTo(6, 4);
        ctx.closePath();
        ctx.fill();

        // Outline
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();

        // Label
        ctx.fillStyle = '#22c55e';
        ctx.font = 'bold 11px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(flight.flight_number, pos.x, pos.y - 20);

        if (flight.current_altitude) {
          ctx.fillStyle = '#94a3b8'; // slate-400
          ctx.font = '10px system-ui';
          ctx.fillText(`FL${Math.round(flight.current_altitude / 100)}`, pos.x, pos.y - 8);
        }
        if (flight.current_speed) {
          ctx.fillText(`${Math.round(flight.current_speed)} kt`, pos.x, pos.y + 4);
        }
      }

      // Origin marker
      const originPos = project(flight.origin_latitude, flight.origin_longitude);
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(originPos.x, originPos.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#020617';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(flight.origin_code, originPos.x, originPos.y);

      // Destination marker
      const destPos = project(flight.destination_latitude, flight.destination_longitude);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(destPos.x, destPos.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#020617';
      ctx.fillText(flight.destination_code, destPos.x, destPos.y);
    };

    const animate = () => {
      draw();
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [flight, trackingPoints, width, height, showAirports, showRoute, showCurrentPosition]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="w-full h-full rounded-xl"
      style={{ touchAction: 'none' }}
    />
  );
}

export function FlightTrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { flightId } = useParams<{ flightId: string }>();
  const navigate = useNavigate();
  const flightParam = searchParams.get('flight') || flightId || null;

  const [mapOptions, setMapOptions] = React.useState({
    showAirports: true,
    showRoute: true,
    showCurrentPosition: true,
    showTrail: true,
    mapStyle: 'dark' as 'dark' | 'light' | 'satellite',
  });

  const [selectedFlightId, setSelectedFlightId] = React.useState<string | null>(flightParam);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const { data: flight, isLoading, error, refetch } = useQuery<TrackingFlight>({
    queryKey: ['flights', 'tracking', selectedFlightId],
    queryFn: () => api.flights.getTracking(selectedFlightId!),
    enabled: !!selectedFlightId,
    staleTime: 15000,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'EN_ROUTE' || status === 'DEPARTED' || status === 'BOARDING') {
        return 15000;
      }
      if (status === 'CHECK_IN' || status === 'SCHEDULED') {
        return 60000;
      }
      return false;
    },
  });

  const { data: trackingPoints } = useQuery<TrackingPoint[]>({
    queryKey: ['flights', 'tracking-points', selectedFlightId],
    queryFn: () => api.flights.getTrackingPoints(selectedFlightId!),
    enabled: !!selectedFlightId && flight?.status === 'EN_ROUTE',
    staleTime: 10000,
    refetchInterval: 15000,
  });

  const handleFlightSearch = (flightNumber: string) => {
    const cleanNumber = flightNumber.trim().toUpperCase();
    if (cleanNumber) {
      setSearchParams({ flight: cleanNumber });
      setSelectedFlightId(cleanNumber);
    }
  };

  if (!selectedFlightId) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-2xl"
        >
          <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50 backdrop-blur-xl">
            <div className="text-center mb-8">
              <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center">
                <Plane className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">Live Flight Tracking</h1>
              <p className="text-slate-400">Enter a flight number to track real-time position and status</p>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Enter flight number (e.g., U4 401, BA 321)"
                  className="w-full pl-12 pr-4 py-4 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all"
                  onKeyDown={(e) => e.key === 'Enter' && handleFlightSearch(e.currentTarget.value)}
                  autoFocus
                />
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => {
                  const input = document.querySelector('input') as HTMLInputElement;
                  if (input?.value) handleFlightSearch(input.value);
                }}
                icon={<Plane className="w-4 h-4" />}
              >
                Track Flight
              </Button>

              <div className="pt-4 border-t border-slate-800/50">
                <p className="text-sm text-slate-500 mb-3">Popular flights to track:</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {['U4 401', 'U4 402', 'U4 403', 'U4 404', 'U4 405', 'U4 406'].map(fn => (
                    <Button
                      key={fn}
                      variant="ghost"
                      size="sm"
                      onClick={() => handleFlightSearch(fn)}
                      className="text-slate-300 hover:text-white hover:bg-sky-500/10 border-slate-700/50"
                    >
                      {fn}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
              <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                <Info className="w-5 h-5 text-sky-400" />
                Data Sources
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { label: 'LIVE', desc: 'Real-time ADS-B/radar', color: 'text-emerald-400' },
                  { label: 'SCHEDULED', desc: 'Published timetable', color: 'text-sky-400' },
                  { label: 'ESTIMATED', desc: 'Calculated position', color: 'text-amber-400' },
                  { label: 'HISTORICAL', desc: 'Past flight data', color: 'text-violet-400' },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-2">
                    <span className={clsx('px-2 py-0.5 rounded text-xs font-medium border', 'bg-slate-800/50 border-slate-700/50', item.color)}>
                      {item.label}
                    </span>
                    <span className="text-slate-400">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading flight {selectedFlightId}...</h3>
        </div>
      </div>
    );
  }

  if (error || !flight) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <Card variant="elevated" padding="xl" className="max-w-md text-center border-red-500/20">
          <AlertTriangle className="w-16 h-16 mx-auto text-red-400 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Flight Not Found</h3>
          <p className="text-slate-400 mb-6">Unable to load tracking data for <strong>{selectedFlightId}</strong>.</p>
          <div className="flex gap-3 justify-center">
            <Button variant="primary" onClick={() => refetch()}>
              <RotateCcw className="w-4 h-4" />
              Retry
            </Button>
            <Button variant="outline" onClick={() => {
              setSearchParams({});
              setSelectedFlightId(null);
            }}>
              New Search
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const status = statusConfig[flight.status] || statusConfig.SCHEDULED;
  const dataSource = getDataSourceBadge(flight.data_source);
  const isActive = ['CHECK_IN', 'BOARDING', 'DEPARTED', 'EN_ROUTE'].includes(flight.status);

  // Map container dimensions
  const mapHeight = isFullscreen ? 'calc(100vh - 80px)' : '600px';

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-16 flex-wrap items-center justify-between gap-2 py-2">
            <div className="flex items-center gap-4">
              <Link to="/tracking" className="flex items-center gap-2 text-slate-400 hover:text-sky-400 transition-colors">
                <RotateCcw className="w-5 h-5" />
              </Link>
              <h1 className="text-lg font-semibold text-white">Live Tracking</h1>
            </div>

            {/* Flight Search in Header */}
            <div className="order-3 flex w-full min-w-0 items-center gap-3 sm:order-none sm:mx-4 sm:w-auto sm:max-w-md sm:flex-1">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search flight..."
                  value={selectedFlightId || ''}
                  onChange={(e) => setSelectedFlightId(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.value && handleFlightSearch(e.currentTarget.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all text-sm"
                />
              </div>
              <Button variant="primary" size="sm" onClick={() => handleFlightSearch(selectedFlightId || '')} icon={<Plane className="w-4 h-4" />}>
                Track
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
              <Button variant="ghost" size="sm" onClick={() => setIsFullscreen(!isFullscreen)} icon={isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}>
                {isFullscreen ? 'Exit' : 'Fullscreen'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RefreshCw className="w-4 h-4" />} disabled={isLoading}>
                Refresh
              </Button>
              <Button variant="primary" size="sm" onClick={() => navigate(`/flight/${flight.id}`)} icon={<ArrowRight className="w-4 h-4" />}>
                Details
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Flight Header Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 backdrop-blur-xl relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-sky-500/5 via-transparent to-amber-500/5" />
              <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center">
                    <Plane className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-bold text-white">{flight.flight_number}</h2>
                      <span className={clsx('px-3 py-1 rounded-full text-sm font-medium border', status.bgColor, status.color)}>
                        {status.icon}
                        {status.label}
                      </span>
                    </div>
                    <p className="text-slate-400">{flight.airline_name} • {flight.aircraft_name}</p>
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-center gap-6 text-center">
                  <div>
                    <p className="text-3xl font-bold text-white">{flight.origin_code}</p>
                    <p className="text-slate-400">{flight.origin_city}</p>
                    <p className="text-xs text-sky-400">{flight.origin_terminal} • Gate {flight.origin_gate || 'TBA'}</p>
                  </div>

                  <div className="relative flex items-center justify-center lg:px-8">
                    <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-slate-700" />
                    <div className="relative flex items-center gap-4">
                      <div className="w-3 h-3 rounded-full bg-sky-500 border-2 border-slate-950 z-10" />
                      <Plane className="w-8 h-8 text-sky-400 rotate-90" />
                      <div className="w-3 h-3 rounded-full bg-sky-500 border-2 border-slate-950 z-10" />
                    </div>
                    {isActive && flight.current_latitude && (
                      <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-2 border-emerald-500 animate-pulse bg-emerald-500/20" />
                    )}
                  </div>

                  <div>
                    <p className="text-3xl font-bold text-white">{flight.destination_code}</p>
                    <p className="text-slate-400">{flight.destination_city}</p>
                    <p className="text-xs text-sky-400">{flight.destination_terminal} • Gate {flight.destination_gate || 'TBA'}</p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-3 text-right">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                      <MapPin className="w-6 h-6 text-sky-400" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-400">Progress</p>
                      <p className="text-2xl font-bold text-sky-400">{flight.progress_percent}%</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={clsx('px-2 py-0.5 text-xs font-medium rounded-full border', dataSource.bgColor, dataSource.color)}>
                      {dataSource.label}
                    </span>
                    {flight.last_update && (
                      <span className="text-xs text-slate-500">Updated {format(parseISO(flight.last_update), 'HH:mm:ss')}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-slate-400">Flight Progress</span>
                  <span className="text-white font-medium">{flight.progress_percent}% complete</span>
                </div>
                <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${flight.progress_percent}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 rounded-full"
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>{formatTime(flight.departure_time)} Departure</span>
                  <span>{formatTime(flight.arrival_time)} Arrival</span>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Map Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6"
          >
            <Card variant="elevated" padding="none" className="bg-slate-900/60 border-slate-800/50 overflow-hidden">
              <CardHeader className="px-6 py-4 border-b border-slate-800/50 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <CardTitle>Live Position Map</CardTitle>
                  <p className="text-slate-400 text-sm mt-1">Real-time aircraft position and route</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={mapOptions.mapStyle === 'dark' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setMapOptions({...mapOptions, mapStyle: 'dark'})}
                    icon={<Layers className="w-3 h-3" />}
                  >
                    Dark
                  </Button>
                  <Button
                    variant={mapOptions.mapStyle === 'light' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setMapOptions({...mapOptions, mapStyle: 'light'})}
                    icon={<Sunrise className="w-3 h-3" />}
                  >
                    Light
                  </Button>
                  <Button
                    variant={mapOptions.mapStyle === 'satellite' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setMapOptions({...mapOptions, mapStyle: 'satellite'})}
                    icon={<Map className="w-3 h-3" />}
                  >
                    Satellite
                  </Button>
                </div>
              </CardHeader>

              <div className="relative" style={{ height: mapHeight }}>
                <MapCanvas
                  flight={flight}
                  trackingPoints={trackingPoints || []}
                  width={1200}
                  height={isFullscreen ? window.innerHeight - 100 : 600}
                  showAirports={mapOptions.showAirports}
                  showRoute={mapOptions.showRoute}
                  showCurrentPosition={mapOptions.showCurrentPosition}
                />

                {/* Map Controls Overlay */}
                <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
                  <Card variant="outlined" padding="sm" className="bg-slate-900/80 backdrop-blur-xl border-slate-800/50 rounded-xl">
                    <div className="flex flex-col gap-1 p-2">
                      {[
                        { key: 'showAirports', label: 'Airports', icon: MapPin },
                        { key: 'showRoute', label: 'Route', icon: ArrowRight },
                        { key: 'showCurrentPosition', label: 'Aircraft', icon: Plane },
                        { key: 'showTrail', label: 'Trail', icon: Zap },
                      ].map(opt => (
                        <label key={opt.key} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-800/50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(mapOptions[opt.key as keyof typeof mapOptions])}
                            onChange={(e) => setMapOptions({...mapOptions, [opt.key]: e.target.checked})}
                            className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800"
                          />
                          <opt.icon className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-300">{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </Card>
                </div>

                {/* Legend */}
                <div className="absolute bottom-4 left-4 z-10">
                  <Card variant="outlined" padding="sm" className="bg-slate-900/80 backdrop-blur-xl border-slate-800/50 rounded-xl">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-sky-500" />
                        <span className="text-sm text-slate-300">Scheduled Route</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-1 bg-gradient-to-r from-sky-500 to-emerald-500 rounded" />
                        <span className="text-sm text-slate-300">Completed Progress</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-1 border-t-2 border-dashed border-slate-600" />
                        <span className="text-sm text-slate-300">Remaining Route</span>
                      </div>
                      {flight.current_latitude && (
                        <div className="flex items-center gap-2 border-t border-slate-800 pt-2 mt-2">
                          <Plane className="w-4 h-4 text-emerald-400 rotate-90" />
                          <span className="text-sm text-slate-300">Current Position</span>
                        </div>
                      )}
                      {trackingPoints && trackingPoints.length > 0 && (
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-amber-500/60" />
                          <span className="text-sm text-slate-300">Historical Track</span>
                        </div>
                      )}
                    </div>
                  </Card>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Flight Data Grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              {/* Status Card */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-3">
                  <div className={clsx('w-12 h-12 rounded-xl flex items-center justify-center', status.bgColor)}>
                    {status.icon}
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Current Status</p>
                    <p className={clsx('font-semibold', status.color)}>{status.label}</p>
                  </div>
                </div>
                <p className="text-sm text-slate-400 mt-3">{flight.status_description}</p>
              </Card>

              {/* Position Data */}
              {flight.current_latitude && flight.current_longitude && (
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <p className="text-sm text-slate-400 mb-3">Current Position</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Latitude</span>
                      <span className="text-white font-mono">{flight.current_latitude.toFixed(4)}°</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Longitude</span>
                      <span className="text-white font-mono">{flight.current_longitude.toFixed(4)}°</span>
                    </div>
                  </div>
                </Card>
              )}

              {/* Altitude & Speed */}
              {flight.current_altitude && (
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <p className="text-sm text-slate-400 mb-3">Altitude</p>
                  <p className="text-3xl font-bold text-white">FL{Math.round(flight.current_altitude / 100)}</p>
                  <p className="text-sm text-slate-400 mt-1">{Math.round(flight.current_altitude)} ft</p>
                </Card>
              )}

              {flight.current_speed && (
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <p className="text-sm text-slate-400 mb-3">Ground Speed</p>
                  <p className="text-3xl font-bold text-white">{Math.round(flight.current_speed)} kt</p>
                  <p className="text-sm text-slate-400 mt-1">{Math.round(flight.current_speed * 1.852)} km/h</p>
                </Card>
              )}

              {/* Heading */}
              {flight.current_heading !== null && flight.current_heading !== undefined && (
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <p className="text-sm text-slate-400 mb-3">Heading</p>
                  <div className="flex items-center gap-4">
                    <div className="relative w-20 h-20">
                      <svg viewBox="0 0 80 80" className="w-20 h-20">
                        <circle cx="40" cy="40" r="36" stroke="#334155" strokeWidth="2" fill="none" />
                        <path
                          d="M40 4 L40 36"
                          stroke="#0ea5e9"
                          strokeWidth="3"
                          fill="none"
                          strokeLinecap="round"
                        />
                        <polygon
                          points="40,4 36,16 44,16"
                          fill="#0ea5e9"
                          transform={`rotate(${flight.current_heading}, 40, 40)`}
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white">{Math.round(flight.current_heading)}°</p>
                      <p className="text-sm text-slate-400">
                        {['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(flight.current_heading / 45) % 8]}
                      </p>
                    </div>
                  </div>
                </Card>
              )}

              {/* Time Data */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <p className="text-sm text-slate-400 mb-3">Schedule</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Departure</span>
                    <span className="text-white">{formatTime(flight.departure_time)}</span>
                  </div>
                  {flight.actual_departure_time && (
                    <div className="flex justify-between text-emerald-400">
                      <span className="text-slate-400">Actual Dep.</span>
                      <span>{formatTime(flight.actual_departure_time)}</span>
                    </div>
                  )}
                  {flight.estimated_departure_time && !flight.actual_departure_time && (
                    <div className="flex justify-between text-amber-400">
                      <span className="text-slate-400">Est. Dep.</span>
                      <span>{formatTime(flight.estimated_departure_time)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-800 pt-2 mt-2">
                    <span className="text-slate-400">Arrival</span>
                    <span className="text-white">{formatTime(flight.arrival_time)}</span>
                  </div>
                  {flight.estimated_arrival_time && !flight.actual_arrival_time && (
                    <div className="flex justify-between text-amber-400">
                      <span className="text-slate-400">Est. Arr.</span>
                      <span>{formatTime(flight.estimated_arrival_time)}</span>
                    </div>
                  )}
                  {flight.actual_arrival_time && (
                    <div className="flex justify-between text-emerald-400">
                      <span className="text-slate-400">Actual Arr.</span>
                      <span>{formatTime(flight.actual_arrival_time)}</span>
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Timeline */}
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <CardHeader>
                <CardTitle>Flight Timeline</CardTitle>
              </CardHeader>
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
                              <span className="px-2 py-0.5 text-xs font-medium bg-sky-500/20 text-sky-400 rounded-full animate-pulse">
                                Now
                              </span>
                            )}
                            {event.completed && !event.current && (
                              <span className="px-2 py-0.5 text-xs font-medium bg-emerald-500/20 text-emerald-400 rounded-full">
                                Done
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
            </Card>
          </motion.div>
        </div>
      </main>
    </div>
  );
}