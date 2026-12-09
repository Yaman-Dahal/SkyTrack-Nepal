import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  Check,
  X,
  Timer,
  AlertOctagon,
  Car,
  Bus,
  Bike,
  Navigation,
  Home,
  Briefcase,
  Coffee,
  Wifi as WifiIcon,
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
  Bookmark,
  BookmarkCheck,
  Bell as BellIcon,
  BellOff,
  Trash2,
  Edit,
  Plus as PlusIcon,
  Filter as FilterIcon,
  SortAsc,
  SortDesc,
  Archive,
  Clock as ClockIcon,
  MapPin as MapPinSolid,
  UserCheck,
  UserPlus,
  Settings,
  MoreVertical,
  Share2 as ShareIcon,
  FileText,
  QrCode,
  Ticket,
  Tag as TagIcon,
} from 'lucide-react';
import { clsx } from 'clsx';
import { format, parseISO, differenceInDays, isBefore, isAfter, startOfDay } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/utils/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';

interface SavedFlight {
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

interface Journey {
  id: string;
  name: string;
  description: string;
  flights: string[]; // saved flight IDs
  start_date: string;
  end_date: string;
  status: 'planning' | 'active' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
  tags: string[];
  color: string;
}

interface Reminder {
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

interface MyJourneyData {
  saved_flights: SavedFlight[];
  journeys: Journey[];
  reminders: Reminder[];
  stats: {
    total_flights: number;
    upcoming_flights: number;
    completed_flights: number;
    total_distance_km: number;
    airlines_flown: number;
    countries_visited: number;
  };
}

const fareSourceConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  PUBLISHED: { label: 'PUBLISHED', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20' },
  LIVE_QUOTED: { label: 'LIVE QUOTED', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20' },
  HISTORICAL: { label: 'HISTORICAL', color: 'text-violet-400', bgColor: 'bg-violet-500/10 border-violet-500/20' },
  ESTIMATED: { label: 'ESTIMATED', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20' },
};

const journeyStatusConfig: Record<string, { label: string; color: string; bgColor: string; icon: React.ReactNode }> = {
  planning: { label: 'Planning', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20', icon: <Edit className="w-4 h-4" /> },
  active: { label: 'Active', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20', icon: <Plane className="w-4 h-4" /> },
  completed: { label: 'Completed', color: 'text-violet-400', bgColor: 'bg-violet-500/10 border-violet-500/20', icon: <CheckCircle className="w-4 h-4" /> },
  cancelled: { label: 'Cancelled', color: 'text-red-400', bgColor: 'bg-red-500/10 border-red-500/20', icon: <XCircle className="w-4 h-4" /> },
};

const reminderTypeConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  check_in: { label: 'Check-in', color: 'text-sky-400', icon: <ClockIcon className="w-4 h-4" /> },
  departure: { label: 'Departure', color: 'text-amber-400', icon: <Plane className="w-4 h-4" /> },
  arrival: { label: 'Arrival', color: 'text-emerald-400', icon: <Flag className="w-4 h-4" /> },
  custom: { label: 'Custom', color: 'text-violet-400', icon: <BellIcon className="w-4 h-4" /> },
};

function formatCurrency(amount: number, currency = 'NPR'): string {
  return new Intl.NumberFormat('en-NP', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

function formatDateTime(dateString: string): string {
  return format(parseISO(dateString), 'EEEE, MMMM d, yyyy \'at\' h:mm a');
}

function formatDate(dateString: string): string {
  return format(parseISO(dateString), 'MMM d, yyyy');
}

function formatTime(dateString: string): string {
  return format(parseISO(dateString), 'h:mm a');
}

function getRelativeTime(dateString: string): string {
  const diff = differenceInDays(parseISO(dateString), startOfDay(new Date()));
  if (diff < 0) return `${Math.abs(diff)} days ago`;
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return `In ${diff} days`;
}

export function MyJourneyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = React.useState<'flights' | 'journeys' | 'reminders'>('flights');
  const [filterStatus, setFilterStatus] = React.useState<string>('all');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [showCreateJourney, setShowCreateJourney] = React.useState(false);
  const [newJourneyName, setNewJourneyName] = React.useState('');
  const [selectedFlightsForJourney, setSelectedFlightsForJourney] = React.useState<string[]>([]);

  const { data: journeyData, isLoading, refetch } = useQuery<MyJourneyData>({
    queryKey: ['my-journey'],
    queryFn: () => api.journey.getAll(),
    staleTime: 30000,
  });

  const deleteFlightMutation = useMutation({
    mutationFn: (id: string) => api.journey.deleteSavedFlight(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-journey'] });
      toast.success('Flight removed');
    },
    onError: () => toast.error('Failed to remove flight'),
  });

  const deleteJourneyMutation = useMutation({
    mutationFn: (id: string) => api.journey.deleteJourney(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-journey'] });
      toast.success('Journey deleted');
    },
    onError: () => toast.error('Failed to delete journey'),
  });

  const toggleReminderMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => api.journey.toggleReminder(id, enabled),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-journey'] }),
  });

  const createJourneyMutation = useMutation({
    mutationFn: (data: { name: string; flight_ids: string[] }) => api.journey.createJourney(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-journey'] });
      toast.success('Journey created');
      setShowCreateJourney(false);
      setNewJourneyName('');
      setSelectedFlightsForJourney([]);
    },
    onError: () => toast.error('Failed to create journey'),
  });

  const flights = journeyData?.saved_flights || [];
  const journeys = journeyData?.journeys || [];
  const reminders = journeyData?.reminders || [];
  const stats = journeyData?.stats || { total_flights: 0, upcoming_flights: 0, completed_flights: 0, total_distance_km: 0, airlines_flown: 0, countries_visited: 0 };

  const upcomingFlights = flights.filter(f => isAfter(parseISO(f.departure_time), new Date()));
  const pastFlights = flights.filter(f => isBefore(parseISO(f.departure_time), new Date()));

  const filteredFlights = flights.filter(f => {
    if (filterStatus !== 'all' && f.status !== filterStatus) return false;
    if (searchQuery && !f.flight_number.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !f.origin.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !f.destination.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !f.airline_name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleFlightClick = (flight: SavedFlight) => {
    navigate(`/flight/${flight.flight_number}?date=${format(parseISO(flight.departure_time), 'yyyy-MM-dd')}`);
  };

  const handleAddToJourney = (flightId: string) => {
    setSelectedFlightsForJourney(prev => prev.includes(flightId)
      ? prev.filter(id => id !== flightId)
      : [...prev, flightId]
    );
  };

  if (isLoading && !journeyData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading My Journey...</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <h1 className="text-lg font-semibold text-white">My Journey</h1>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RotateCcw className="w-4 h-4" />} disabled={isLoading}>
                Refresh
              </Button>
              <Link to="/search">
                <Button variant="primary" size="sm" icon={<PlusIcon className="w-4 h-4" />}>
                  New Search
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Stats Overview */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                    <Plane className="w-6 h-6 text-sky-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Total Flights</p>
                    <p className="text-2xl font-bold text-white">{stats.total_flights}</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <ClockIcon className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Upcoming</p>
                    <p className="text-2xl font-bold text-emerald-400">{stats.upcoming_flights}</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-violet-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Completed</p>
                    <p className="text-2xl font-bold text-violet-400">{stats.completed_flights}</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                    <Route className="w-6 h-6 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Distance (km)</p>
                    <p className="text-2xl font-bold text-amber-400">{stats.total_distance_km.toLocaleString()}</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Airlines</p>
                    <p className="text-2xl font-bold text-emerald-400">{stats.airlines_flown}</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
                    <MapPinSolid className="w-6 h-6 text-violet-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Countries</p>
                    <p className="text-2xl font-bold text-violet-400">{stats.countries_visited}</p>
                  </div>
                </div>
              </Card>
            </div>
          </motion.div>

          {/* Tab Navigation */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6"
          >
            <Card variant="outlined" padding="sm" className="bg-slate-900/30 border-slate-800/50">
              <div className="flex gap-2">
                {[
                  { key: 'flights', label: 'Saved Flights', icon: Bookmark, count: flights.length },
                  { key: 'journeys', label: 'Journeys', icon: Flag, count: journeys.length },
                  { key: 'reminders', label: 'Reminders', icon: BellIcon, count: reminders.filter(r => r.is_active).length },
                ].map(tab => (
                  <Button
                    key={tab.key}
                    variant={activeTab === tab.key ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setActiveTab(tab.key as typeof activeTab)}
                    className="flex-1"
                    icon={<tab.icon className="w-4 h-4" />}
                  >
                    {tab.label} <span className="text-xs bg-slate-700/50 px-2 py-0.5 rounded">{tab.count}</span>
                  </Button>
                ))}
              </div>
            </Card>
          </motion.div>

          {/* Saved Flights Tab */}
          <AnimatePresence mode="wait">
            {activeTab === 'flights' && (
              <motion.div
                key="flights"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Filters */}
                <Card variant="outlined" padding="md" className="bg-slate-900/30 border-slate-800/50">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        placeholder="Search flights..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="pl-10 bg-slate-800/50 border-slate-700/50"
                      />
                    </div>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-40">
                        <SelectValue placeholder="All Status" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700">
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                        <SelectItem value="CHECK_IN">Check-in</SelectItem>
                        <SelectItem value="BOARDING">Boarding</SelectItem>
                        <SelectItem value="DEPARTED">Departed</SelectItem>
                        <SelectItem value="EN_ROUTE">En Route</SelectItem>
                        <SelectItem value="LANDED">Landed</SelectItem>
                        <SelectItem value="CANCELLED">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="sm" onClick={() => setShowCreateJourney(true)} icon={<PlusIcon className="w-4 h-4" />} disabled={selectedFlightsForJourney.length === 0}>
                      Create Journey ({selectedFlightsForJourney.length})
                    </Button>
                  </div>
                </Card>

                {/* Flight List */}
                {filteredFlights.length === 0 ? (
                  <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50 text-center">
                    <Bookmark className="w-16 h-16 mx-auto text-slate-600 mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Saved Flights</h3>
                    <p className="text-slate-400 mb-6">Save flights from search results to track them here.</p>
                    <Link to="/search">
                      <Button variant="primary" icon={<PlusIcon className="w-4 h-4" />}>
                        Search Flights
                      </Button>
                    </Link>
                  </Card>
                ) : (
                  <>
                    {/* Upcoming Flights */}
                    {upcomingFlights.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                          <ClockIcon className="w-5 h-5 text-emerald-400" />
                          Upcoming Flights ({upcomingFlights.length})
                        </h3>
                        <div className="space-y-3">
                          {upcomingFlights
                            .filter(f => filteredFlights.includes(f))
                            .sort((a, b) => parseISO(a.departure_time).getTime() - parseISO(b.departure_time).getTime())
                            .map((flight, index) => (
                              <motion.div
                                key={flight.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.05 * index }}
                              >
                                <FlightCard
                                  flight={flight}
                                  onClick={() => handleFlightClick(flight)}
                                  onAddToJourney={() => handleAddToJourney(flight.id)}
                                  isSelected={selectedFlightsForJourney.includes(flight.id)}
                                  onDelete={() => deleteFlightMutation.mutate(flight.id)}
                                  onToggleReminder={(enabled) => toggleReminderMutation.mutate({ id: flight.id, enabled })}
                                />
                              </motion.div>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Past Flights */}
                    {pastFlights.length > 0 && (
                      <div className="mt-8">
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                          <CheckCircle className="w-5 h-5 text-violet-400" />
                          Past Flights ({pastFlights.length})
                        </h3>
                        <div className="space-y-3">
                          {pastFlights
                            .filter(f => filteredFlights.includes(f))
                            .sort((a, b) => parseISO(b.departure_time).getTime() - parseISO(a.departure_time).getTime())
                            .map((flight, index) => (
                              <motion.div
                                key={flight.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.05 * index }}
                              >
                                <FlightCard
                                  flight={flight}
                                  onClick={() => handleFlightClick(flight)}
                                  onAddToJourney={() => handleAddToJourney(flight.id)}
                                  isSelected={selectedFlightsForJourney.includes(flight.id)}
                                  onDelete={() => deleteFlightMutation.mutate(flight.id)}
                                  onToggleReminder={(enabled) => toggleReminderMutation.mutate({ id: flight.id, enabled })}
                                />
                              </motion.div>
                            ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </motion.div>
            )}

            {/* Journeys Tab */}
            {activeTab === 'journeys' && (
              <motion.div
                key="journeys"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                  <h3 className="text-lg font-semibold text-white">Your Journeys</h3>
                  <Button variant="primary" onClick={() => setShowCreateJourney(true)} icon={<PlusIcon className="w-4 h-4" />}>
                    Create Journey
                  </Button>
                </div>

                {journeys.length === 0 ? (
                  <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50 text-center">
                    <Flag className="w-16 h-16 mx-auto text-slate-600 mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Journeys Yet</h3>
                    <p className="text-slate-400 mb-6">Group your saved flights into journeys to organize multi-city trips.</p>
                    <Button variant="primary" onClick={() => setShowCreateJourney(true)} icon={<PlusIcon className="w-4 h-4" />}>
                      Create Your First Journey
                    </Button>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {journeys.map((journey, index) => (
                      <motion.div
                        key={journey.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 * index }}
                      >
                        <JourneyCard
                          journey={journey}
                          flightCount={journey.flights.length}
                          onDelete={() => deleteJourneyMutation.mutate(journey.id)}
                        />
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* Reminders Tab */}
            {activeTab === 'reminders' && (
              <motion.div
                key="reminders"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <h3 className="text-lg font-semibold text-white">Upcoming Reminders</h3>

                {reminders.filter(r => r.is_active).length === 0 ? (
                  <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50 text-center">
                    <BellOff className="w-16 h-16 mx-auto text-slate-600 mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Active Reminders</h3>
                    <p className="text-slate-400 mb-6">Enable reminders on saved flights or create custom reminders.</p>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {reminders
                      .filter(r => r.is_active)
                      .sort((a, b) => parseISO(a.trigger_at).getTime() - parseISO(b.trigger_at).getTime())
                      .map((reminder, index) => (
                        <motion.div
                          key={reminder.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.05 * index }}
                        >
                          <ReminderCard reminder={reminder} />
                        </motion.div>
                      ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Create Journey Modal */}
      <AnimatePresence>
        {showCreateJourney && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowCreateJourney(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">Create New Journey</h3>
                <Button variant="ghost" size="sm" onClick={() => setShowCreateJourney(false)} icon={<X className="w-5 h-5" />} />
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Journey Name</label>
                  <Input
                    value={newJourneyName}
                    onChange={e => setNewJourneyName(e.target.value)}
                    placeholder="e.g., Nepal Adventure 2024"
                    className="bg-slate-800/50 border-slate-700/50"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Select Flights ({selectedFlightsForJourney.length} selected)</label>
                  <div className="max-h-60 overflow-y-auto space-y-2 border border-slate-700/50 rounded-xl p-3 bg-slate-800/30">
                    {upcomingFlights.map(flight => (
                      <label key={flight.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-700/50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedFlightsForJourney.includes(flight.id)}
                          onChange={() => handleAddToJourney(flight.id)}
                          className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-white truncate">{flight.airline_name} {flight.flight_number}</p>
                          <p className="text-xs text-slate-400">{flight.origin} → {flight.destination} • {formatDate(flight.departure_time)}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button variant="outline" className="flex-1" onClick={() => setShowCreateJourney(false)}>
                    Cancel
                  </Button>
                  <Button variant="primary" className="flex-1" onClick={() => createJourneyMutation.mutate({ name: newJourneyName, flight_ids: selectedFlightsForJourney })} disabled={!newJourneyName.trim() || selectedFlightsForJourney.length === 0 || createJourneyMutation.isPending}>
                    {createJourneyMutation.isPending ? 'Creating...' : 'Create Journey'}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Flight Card Component
function FlightCard({ flight, onClick, onAddToJourney, isSelected, onDelete: _onDelete, onToggleReminder }: {
  flight: SavedFlight;
  onClick: () => void;
  onAddToJourney: () => void;
  isSelected: boolean;
  onDelete: () => void;
  onToggleReminder: (enabled: boolean) => void;
}) {
  const sourceConfig = fareSourceConfig[flight.fare_source] || { label: flight.fare_source, color: 'text-slate-400', bgColor: 'bg-slate-500/10 border-slate-500/20' };

  return (
    <Card
      variant={isSelected ? 'elevated' : 'outlined'}
      padding="md"
      className={clsx(
        'bg-slate-900/60 transition-all cursor-pointer',
        isSelected ? 'border-sky-500/50 bg-sky-500/5 ring-1 ring-sky-500/20' : 'border-slate-700/50 hover:border-sky-500/50'
      )}
      onClick={onClick}
    >
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center flex-shrink-0">
          <Plane className="w-6 h-6 text-sky-400" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h4 className="font-semibold text-white truncate">{flight.airline_name} {flight.flight_number}</h4>
            <span className={clsx('px-2 py-0.5 text-xs font-medium rounded-full border', sourceConfig.bgColor, sourceConfig.color)}>
              {sourceConfig.label}
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-400">
            <span className="flex items-center gap-1 font-medium text-white">{flight.origin} → {flight.destination}</span>
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatTime(flight.departure_time)}</span>
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(flight.departure_time)}</span>
            <span className="flex items-center gap-1 capitalize">{flight.cabin_class.toLowerCase().replace('_', ' ')}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className="font-bold text-white">{formatCurrency(flight.fare_total, flight.currency)}</p>
            <p className="text-xs text-slate-400">{getRelativeTime(flight.departure_time)}</p>
          </div>

          <div className="flex flex-col gap-1">
            <Button
              variant="ghost"
              size="sm"
              icon={flight.reminder_enabled ? <BellIcon className="w-4 h-4 text-amber-400" /> : <BellOff className="w-4 h-4 text-slate-500" />}
              onClick={e => { e.stopPropagation(); onToggleReminder(!flight.reminder_enabled); }}
              className={flight.reminder_enabled ? 'text-amber-400' : ''}
            />
            <Button
              variant="ghost"
              size="sm"
              icon={isSelected ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <PlusIcon className="w-4 h-4 text-slate-400" />}
              onClick={e => { e.stopPropagation(); onAddToJourney(); }}
            />
            <Button
              variant="ghost"
              size="sm"
              icon={<MoreVertical className="w-4 h-4 text-slate-400" />}
              onClick={e => { e.stopPropagation(); }}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

// Journey Card Component
function JourneyCard({ journey, flightCount, onDelete }: {
  journey: Journey;
  flightCount: number;
  onDelete: () => void;
}) {
  const statusConfig = journeyStatusConfig[journey.status];

  return (
    <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 h-full">
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: journey.color + '20', borderColor: journey.color }}>
          {statusConfig.icon}
        </div>
        <Button variant="ghost" size="sm" onClick={onDelete} icon={<Trash2 className="w-4 h-4 text-red-400" />} className="opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      <h3 className="font-bold text-white mb-2">{journey.name}</h3>
      <p className="text-sm text-slate-400 mb-4 line-clamp-2">{journey.description || 'No description'}</p>

      <div className="flex items-center gap-4 text-sm text-slate-400 mb-4">
        <span className="flex items-center gap-1"><Plane className="w-3 h-3" /> {flightCount} flights</span>
        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(journey.start_date)} - {formatDate(journey.end_date)}</span>
      </div>

      <div className="flex items-center gap-2">
        <span className={clsx('px-2 py-1 text-xs font-medium rounded-full border flex items-center gap-1', statusConfig.bgColor, statusConfig.color)}>
          {statusConfig.icon}
          {statusConfig.label}
        </span>
        {journey.tags.map(tag => (
          <span key={tag} className="px-2 py-1 text-xs bg-slate-800/50 rounded-full text-slate-300 border border-slate-700/50">#{tag}</span>
        ))}
      </div>
    </Card>
  );
}

// Reminder Card Component
function ReminderCard({ reminder }: { reminder: Reminder }) {
  const typeConfig = reminderTypeConfig[reminder.type];
  const isUpcoming = isAfter(parseISO(reminder.trigger_at), new Date());

  return (
    <Card variant="outlined" padding="md" className="bg-slate-900/60 border-slate-700/50">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: typeConfig.color + '20' }}>
          {typeConfig.icon}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-medium text-white truncate">{reminder.title}</h4>
            <span className={clsx('px-2 py-0.5 text-xs font-medium rounded-full', typeConfig.color)}>{typeConfig.label}</span>
          </div>
          <p className="text-sm text-slate-400 truncate">{reminder.message}</p>
          <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDateTime(reminder.trigger_at)}</span>
            <span className={clsx('flex items-center gap-1', isUpcoming ? 'text-emerald-400' : 'text-slate-400')}>
              {isUpcoming ? 'Upcoming' : 'Past'}
            </span>
          </div>
        </div>

        <Button variant="ghost" size="sm" icon={<Trash2 className="w-4 h-4 text-red-400" />} />
      </div>
    </Card>
  );
}