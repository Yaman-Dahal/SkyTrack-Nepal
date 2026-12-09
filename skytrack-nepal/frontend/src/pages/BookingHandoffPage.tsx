import React from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  Power,
  AirVent,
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
  ShieldCheck,
  X,
  Timer,
  AlertOctagon,
} from 'lucide-react';
import { clsx } from 'clsx';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';

interface HandoffData {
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
  passenger_info: {
    adults: number;
    children: number;
    infants: number;
  };
  requirements: {
    passport_required: boolean;
    visa_required: boolean;
    vaccination_required: boolean;
    check_in_deadline: string;
    baggage_allowance: string;
  };
  data_sources: {
    flight_schedule: string;
    fare: string;
    availability: string;
  };
}

interface HandoffResponse {
  success: boolean;
  data: HandoffData;
  message: string;
}

const fareSourceConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  PUBLISHED: { label: 'PUBLISHED', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20' },
  LIVE_QUOTED: { label: 'LIVE QUOTED', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20' },
  HISTORICAL: { label: 'HISTORICAL', color: 'text-violet-400', bgColor: 'bg-violet-500/10 border-violet-500/20' },
  ESTIMATED: { label: 'ESTIMATED', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20' },
};

const requirementStatusConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  required: { icon: <AlertCircle className="w-5 h-5 text-amber-400" />, color: 'text-amber-400', label: 'Required' },
  recommended: { icon: <Info className="w-5 h-5 text-sky-400" />, color: 'text-sky-400', label: 'Recommended' },
  not_required: { icon: <CheckCircle className="w-5 h-5 text-emerald-400" />, color: 'text-emerald-400', label: 'Not Required' },
  unknown: { icon: <HelpCircle className="w-5 h-5 text-slate-400" />, color: 'text-slate-400', label: 'Unknown' },
};

function formatCurrency(amount: number, currency = 'NPR'): string {
  return new Intl.NumberFormat('en-NP', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

function formatDateTime(dateString: string): string {
  return format(parseISO(dateString), 'EEEE, MMMM d, yyyy \'at\' h:mm a');
}

function formatTime(dateString: string): string {
  return format(parseISO(dateString), 'h:mm a');
}

export function BookingHandoffPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const origin = searchParams.get('origin');
  const destination = searchParams.get('destination');
  const date = searchParams.get('date');
  const flightNumber = searchParams.get('flight_number');
  const cabinClass = searchParams.get('cabin_class') || 'ECONOMY';
  const passengers = parseInt(searchParams.get('passengers') || '1', 10);
  const children = parseInt(searchParams.get('children') || '0', 10);
  const infants = parseInt(searchParams.get('infants') || '0', 10);

  const [countdown, setCountdown] = React.useState(0);
  const [isRedirecting, setIsRedirecting] = React.useState(false);
  const [redirectError, setRedirectError] = React.useState<string | null>(null);

  const { data: handoffData, isLoading, error, refetch } = useQuery<HandoffResponse>({
    queryKey: ['booking', 'handoff', origin, destination, date, flightNumber, cabinClass, passengers, children, infants],
    queryFn: () => api.booking.getHandoff({
      origin: origin!,
      destination: destination!,
      date: date!,
      flight_number: flightNumber,
      cabin_class: cabinClass,
      passengers,
      children,
      infants,
    }),
    enabled: !!origin && !!destination && !!date,
    staleTime: 30000,
    retry: 1,
  });

  // Countdown timer
  React.useEffect(() => {
    if (!handoffData?.data.expires_at) return;

    const updateCountdown = () => {
      const now = new Date();
      const expiry = new Date(handoffData.data.expires_at);
      const diff = Math.max(0, Math.floor((expiry.getTime() - now.getTime()) / 1000));
      setCountdown(diff);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [handoffData?.data.expires_at]);

  const handleRedirect = async () => {
    if (!handoffData?.data.handoff_url) return;

    setIsRedirecting(true);
    setRedirectError(null);

    try {
      // Open in new tab
      window.open(handoffData.data.handoff_url, '_blank', 'noopener,noreferrer');

      // Track the redirect
      await api.booking.trackHandoff(handoffData.data.booking_reference);

      // Navigate to My Journey to track this booking
      setTimeout(() => {
        navigate('/journey');
      }, 2000);
    } catch {
      setRedirectError('Failed to open booking page. Please try again.');
      setIsRedirecting(false);
    }
  };

  const handleCopyReference = () => {
    if (handoffData?.data.booking_reference) {
      navigator.clipboard.writeText(handoffData.data.booking_reference);
    }
  };

  const getSourceConfig = (source: string) => {
    return fareSourceConfig[source] || { label: source, color: 'text-slate-400', bgColor: 'bg-slate-500/10 border-slate-500/20' };
  };

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading && !handoffData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Preparing booking handoff...</h3>
          <p className="text-slate-400 mt-2">Connecting to Buddha Air booking system</p>
        </div>
      </div>
    );
  }

  if (error && !handoffData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-red-500/20 max-w-md w-full text-center">
          <AlertOctagon className="w-16 h-16 mx-auto text-red-400 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Unable to Create Handoff</h3>
          <p className="text-slate-400 mb-6">We couldn't prepare the booking redirect. This may be due to seat availability changes or a temporary system issue.</p>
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

  const data = handoffData?.data;
  const flight = data?.flight_details;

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
              <h1 className="text-lg font-semibold text-white">Booking Handoff</h1>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Shield className="w-4 h-4" />
              <span>Secure redirect to Buddha Air</span>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Progress Indicator */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center justify-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center">
                  <Check className="w-5 h-5 text-emerald-400" />
                </div>
                <span className="text-sm font-medium text-emerald-400 hidden sm:block">Flight Selected</span>
              </div>
              <div className="hidden md:block w-24 h-1 bg-slate-700 rounded-full">
                <div className="w-1/2 h-full bg-emerald-500 rounded-full" />
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-sky-500/20 border border-sky-500/50 flex items-center justify-center">
                  <ExternalLink className="w-5 h-5 text-sky-400" />
                </div>
                <span className="text-sm font-medium text-sky-400 hidden sm:block">Redirect to Airline</span>
              </div>
              <div className="hidden md:block w-24 h-1 bg-slate-700 rounded-full">
                <div className="w-1/2 h-full bg-sky-500 rounded-full" />
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-slate-700/50 border border-slate-600 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-slate-400" />
                </div>
                <span className="text-sm font-medium text-slate-400 hidden sm:block">Confirmed</span>
              </div>
            </div>
          </motion.div>

          {/* Countdown Timer */}
          {data && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mb-6"
            >
              <Card variant="outlined" padding="md" className="bg-slate-900/30 border-slate-800/50">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <Timer className="w-6 h-6 text-amber-400" />
                    <div>
                      <p className="text-sm text-slate-400">Handoff Link Expires In</p>
                      <p className="text-2xl font-mono font-bold text-amber-400">{formatCountdown(countdown)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Info className="w-4 h-4" />
                    <span>Complete your booking on Buddha Air before this expires</span>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content - Flight Details & Redirect */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="lg:col-span-2 space-y-6"
            >
              {/* Flight Summary Card */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-sky-500/10 flex items-center justify-center">
                      <Plane className="w-8 h-8 text-sky-400" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">{flight?.airline_name || 'Buddha Air'}</h2>
                      <p className="text-slate-400">{flight?.flight_number} • {flight?.cabin_class?.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={clsx('px-3 py-1 text-xs font-medium rounded-full border', getSourceConfig(flight?.fare_source || 'ESTIMATED').bgColor, getSourceConfig(flight?.fare_source || 'ESTIMATED').color)}>
                      {getSourceConfig(flight?.fare_source || 'ESTIMATED').label}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <MapPinIcon className="w-5 h-5 text-slate-400 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-slate-400">From</p>
                          <p className="font-semibold text-white text-lg">{flight?.origin}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <MapPinIcon className="w-5 h-5 text-sky-400 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-slate-400">To</p>
                          <p className="font-semibold text-white text-lg">{flight?.destination}</p>
                        </div>
                      </div>
                    </div>
                    <div className="relative hidden md:block">
                      <div className="absolute left-2.5 top-0 bottom-0 w-0.5 bg-slate-700" />
                      <div className="flex flex-col items-center gap-4 pl-8">
                        <div className="w-2 h-2 rounded-full bg-slate-400 border-2 border-slate-950" />
                        <div className="w-2 h-2 rounded-full bg-sky-400 border-2 border-slate-950" />
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Clock className="w-5 h-5 text-slate-400 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-slate-400">Departure</p>
                          <p className="font-semibold text-white">{flight?.departure_time ? formatTime(flight.departure_time) : '—'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Clock className="w-5 h-5 text-sky-400 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-slate-400">Arrival</p>
                          <p className="font-semibold text-white">{flight?.arrival_time ? formatTime(flight.arrival_time) : '—'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-6 border-t border-slate-800/50 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl">
                      <Armchair className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-400">Cabin</p>
                        <p className="font-medium text-white capitalize">{flight?.cabin_class?.toLowerCase().replace('_', ' ')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl">
                      <Luggage className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-400">Baggage</p>
                        <p className="font-medium text-white">{data?.requirements.baggage_allowance || 'Standard'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl">
                      <Calendar className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-400">Date</p>
                        <p className="font-medium text-white">{flight?.departure_time ? format(parseISO(flight.departure_time), 'MMM d, yyyy') : '—'}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Fare Breakdown */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <CardHeader>
                  <CardTitle>Fare Breakdown</CardTitle>
                  <p className="text-slate-400 text-sm mt-1">Total for {passengers} adult{passengers > 1 ? 's' : ''}{children > 0 ? `, ${children} child${children > 1 ? 'ren' : ''}` : ''}{infants > 0 ? `, ${infants} infant${infants > 1 ? 's' : ''}` : ''}</p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <div className="flex justify-between text-slate-300">
                      <span>Base Fare ({flight?.cabin_class?.replace('_', ' ')})</span>
                      <span className="font-mono text-white">{formatCurrency((flight?.fare_total || 0) * 0.85, flight?.currency || 'NPR')}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>Taxes & Fees</span>
                      <span className="font-mono text-white">{formatCurrency((flight?.fare_total || 0) * 0.15, flight?.currency || 'NPR')}</span>
                    </div>
                    <div className="border-t border-slate-700 pt-3 flex justify-between">
                      <span className="font-semibold text-white">Total</span>
                      <span className="font-bold text-sky-400 text-lg font-mono">{formatCurrency(flight?.fare_total || 0, flight?.currency || 'NPR')}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-4 text-center">
                    Final price confirmed on Buddha Air booking page. No hidden fees.
                  </p>
                </CardContent>
              </Card>

              {/* Travel Requirements */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Travel Requirements
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { key: 'passport', label: 'Passport', status: data?.requirements.passport_required ? 'required' : 'not_required', detail: 'Valid for 6+ months' },
                      { key: 'visa', label: 'Visa', status: data?.requirements.visa_required ? 'required' : 'not_required', detail: data?.requirements.visa_required ? 'Required for entry' : 'Not required for domestic' },
                      { key: 'vaccination', label: 'Vaccination', status: data?.requirements.vaccination_required ? 'recommended' : 'not_required', detail: data?.requirements.vaccination_required ? 'Check latest guidelines' : 'Not required' },
                    ].map(req => {
                      const config = requirementStatusConfig[req.status];
                      return (
                        <div key={req.key} className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                          <div className="flex items-center gap-3 mb-2">
                            {config.icon}
                            <div>
                              <p className="font-medium text-white">{req.label}</p>
                              <p className="text-xs text-slate-400">{req.detail}</p>
                            </div>
                          </div>
                          <span className={clsx('text-xs font-medium px-2 py-1 rounded-full', config.color)}>
                            {config.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 pt-6 border-t border-slate-800/50">
                    <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl">
                      <Clock className="w-5 h-5 text-amber-400" />
                      <div>
                        <p className="text-xs text-slate-400">Check-in Deadline</p>
                        <p className="font-medium text-white">{data?.requirements.check_in_deadline || '60 minutes before departure'}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Redirect Action */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <CardContent className="pt-0">
                    <div className="text-center py-8">
                      <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-sky-500/10 flex items-center justify-center">
                        <ExternalLink className="w-10 h-10 text-sky-400" />
                      </div>
                      <h3 className="text-2xl font-bold text-white mb-2">Redirect to Buddha Air</h3>
                      <p className="text-slate-400 mb-6 max-w-md mx-auto">
                        You will be redirected to Buddha Air's official booking portal to complete your reservation.
                        Your flight details and fare are pre-filled. No payment is processed on SkyTrack Nepal.
                      </p>

                      {redirectError && (
                        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                          {redirectError}
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Button
                          variant="primary"
                          size="lg"
                          className="w-full sm:w-auto min-w-[280px]"
                          onClick={handleRedirect}
                          disabled={isRedirecting || countdown <= 0}
                          icon={isRedirecting ? <Loader2 className="w-5 h-5 animate-spin" /> : <ExternalLink className="w-5 h-5" />}
                                                  >
                          {isRedirecting ? 'Redirecting...' : 'Continue to Buddha Air'}
                        </Button>
                        <Button
                          variant="outline"
                          size="lg"
                          className="w-full sm:w-auto"
                          onClick={handleCopyReference}
                          icon={<Copy className="w-5 h-5" />}
                        >
                          Copy Reference
                        </Button>
                      </div>

                      <p className="mt-4 text-xs text-slate-500">
                        Booking Reference: <span className="font-mono text-slate-300">{data?.booking_reference}</span>
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Security Notice */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <Card variant="outlined" padding="md" className="bg-slate-900/30 border-slate-800/50">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-slate-400">
                      <p className="font-medium text-slate-300 mb-1">Secure Booking Handoff</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>No payment information is collected or stored by SkyTrack Nepal</li>
                        <li>You are redirected to Buddha Air's official SSL-secured booking portal</li>
                        <li>Booking reference <span className="font-mono">{data?.booking_reference}</span> links this session to your reservation</li>
                        <li>Fare source: <span className={clsx('font-medium', getSourceConfig(flight?.fare_source || 'ESTIMATED').color)}>{getSourceConfig(flight?.fare_source || 'ESTIMATED').label}</span></li>
                      </ul>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </motion.div>

            {/* Sidebar - Booking Reference & Support */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, x: 0 }}
              className="space-y-6"
            >
              {/* Booking Reference Card */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 sticky top-24">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="w-5 h-5" />
                    Booking Reference
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 text-center">
                      <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Reference Code</p>
                      <p className="font-mono text-2xl font-bold text-white letter-spacing-wide">{data?.booking_reference}</p>
                    </div>

                    <div className="flex items-center gap-2 p-3 bg-slate-800/50 rounded-xl">
                      <Copy className="w-5 h-5 text-slate-400" />
                      <Button variant="ghost" size="sm" className="flex-1 text-left" onClick={handleCopyReference}>
                        Copy to Clipboard
                      </Button>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between text-slate-300">
                        <span>Status</span>
                        <span className="font-medium text-amber-400">Pending Airline Confirmation</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>Expires</span>
                        <span className="font-medium text-white font-mono">{data?.expires_at ? formatDateTime(data.expires_at) : '—'}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>Created</span>
                        <span className="font-medium text-white font-mono">{new Date().toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-700/50">
                      <p className="text-xs text-slate-500 text-center">
                        Save this reference. You'll need it to manage your booking on Buddha Air's website.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Support Card */}
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 sticky top-24" style={{ top: '320px' }}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5" />
                    Need Help?
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <a href="https://www.buddhaair.com/contact" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 transition-colors">
                      <Building2 className="w-5 h-5 text-sky-400" />
                      <div>
                        <p className="font-medium text-white">Buddha Air Support</p>
                        <p className="text-xs text-slate-400">Official airline customer service</p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-500 ml-auto" />
                    </a>

                    <a href="tel:+97714477777" className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 transition-colors">
                      <Phone className="w-5 h-5 text-emerald-400" />
                      <div>
                        <p className="font-medium text-white">Call Buddha Air</p>
                        <p className="text-xs text-slate-400">+977 1 447 7777</p>
                      </div>
                    </a>

                    <a href="mailto:booking@buddhaair.com" className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 transition-colors">
                      <Mail className="w-5 h-5 text-amber-400" />
                      <div>
                        <p className="font-medium text-white">Email Support</p>
                        <p className="text-xs text-slate-400">booking@buddhaair.com</p>
                      </div>
                    </a>

                    <div className="pt-3 border-t border-slate-700/50">
                      <p className="text-xs text-slate-500 text-center">
                        For SkyTrack Nepal platform issues, visit our
                        <Link to="/data-sources" className="text-sky-400 hover:underline">Help Center</Link>
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Important Notes */}
              <Card variant="outlined" padding="lg" className="bg-slate-900/30 border-slate-800/50 sticky top-24" style={{ top: '580px' }}>
                <div className="space-y-3 text-sm text-slate-400">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-slate-300">Fare May Change</p>
                      <p>Final price is confirmed on Buddha Air's booking page. The fare shown here is <strong className="text-white">{getSourceConfig(flight?.fare_source || 'ESTIMATED').label}</strong>.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-sky-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-slate-300">Seat Not Guaranteed</p>
                      <p>This handoff reserves your search parameters. Seat confirmation occurs only after payment on Buddha Air.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Calendar className="w-5 h-5 text-violet-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-slate-300">Check-in Online</p>
                      <p>Online check-in opens 24 hours before departure on Buddha Air's website or app.</p>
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