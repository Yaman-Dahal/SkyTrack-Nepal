import React from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plane,
  MapPin,
  Clock,
  Calendar,
  ChevronDown,
  ChevronUp,
  Filter,
  X,
  DollarSign,
  Sunrise,
  Sunset,
  RotateCcw,
  ExternalLink,
  Shield,
  Info,
  MapPin as MapPinIcon,
  Zap,
  TrendingUp,
} from 'lucide-react';
import { clsx } from 'clsx';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';

interface FlightResult {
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
}

interface SearchResponse {
  flights: FlightResult[];
  total: number;
  search_params: Record<string, unknown>;
}

const sortOptions = [
  { value: 'cheapest', label: 'Cheapest First', icon: DollarSign },
  { value: 'earliest', label: 'Earliest Departure', icon: Sunrise },
  { value: 'latest', label: 'Latest Departure', icon: Sunset },
  { value: 'duration', label: 'Shortest Duration', icon: Clock },
  { value: 'recommended', label: 'Recommended', icon: Zap },
];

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

function formatDate(dateString: string): string {
  return format(parseISO(dateString), 'EEE, MMM d');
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

function getFareSourceBadge(source: string) {
  const badges: Record<string, { label: string; color: string; bgColor: string }> = {
    PUBLISHED: { label: 'PUBLISHED', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
    LIVE_QUOTED: { label: 'LIVE QUOTED', color: 'text-sky-400', bgColor: 'bg-sky-500/10' },
    HISTORICAL: { label: 'HISTORICAL', color: 'text-violet-400', bgColor: 'bg-violet-500/10' },
    ESTIMATED: { label: 'ESTIMATED', color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
  };
  return badges[source] || { label: source, color: 'text-slate-400', bgColor: 'bg-slate-500/10' };
}

export function FlightResultsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const searchQuery = {
    origin: searchParams.get('origin') || 'KTM',
    destination: searchParams.get('destination') || 'PKR',
    departureDate: searchParams.get('departureDate') || '',
    returnDate: searchParams.get('returnDate') || undefined,
    passengers: parseInt(searchParams.get('passengers') || '1'),
    tripType: searchParams.get('tripType') || 'roundtrip',
    nationality: searchParams.get('nationality') || 'NP',
    promoCode: searchParams.get('promoCode') || undefined,
  };

  const [sortBy, setSortBy] = React.useState('recommended');
  const [filters, setFilters] = React.useState({
    stops: 'all',
    airlines: [] as string[],
    timeRange: 'anytime',
    priceRange: [0, 50000] as [number, number],
  });
  const [showFilters, setShowFilters] = React.useState(false);

  // Fetch flights
  const { data, isLoading, error, refetch } = useQuery<SearchResponse>({
    queryKey: ['flights', 'search', searchQuery],
    queryFn: () => api.flights.search(searchQuery),
    enabled: !!searchQuery.departureDate,
    staleTime: 30000,
  });

  // Extract unique airlines from results
  const airlines = React.useMemo(() => {
    if (!data?.flights) return [];
    return [...new Set(data.flights.map(f => f.airline_name))];
  }, [data]);

  // Filter and sort flights
  const filteredFlights = React.useMemo(() => {
    if (!data?.flights) return [];

    let flights = [...data.flights];

    // Filter by stops
    if (filters.stops === 'direct') {
      flights = flights.filter(f => f.stops === 0);
    } else if (filters.stops === '1-stop') {
      flights = flights.filter(f => f.stops === 1);
    } else if (filters.stops === '2+ stops') {
      flights = flights.filter(f => f.stops >= 2);
    }

    // Filter by airlines
    if (filters.airlines.length > 0) {
      flights = flights.filter(f => filters.airlines.includes(f.airline_name));
    }

    // Filter by time range
    if (filters.timeRange !== 'anytime') {
      flights = flights.filter(f => {
        const hour = parseISO(f.departure_time).getHours();
        switch (filters.timeRange) {
          case 'morning': return hour >= 5 && hour < 12;
          case 'afternoon': return hour >= 12 && hour < 17;
          case 'evening': return hour >= 17 && hour < 21;
          case 'night': return hour >= 21 || hour < 5;
        }
        return true;
      });
    }

    // Filter by price range
    flights = flights.filter(f =>
      f.fare.total_fare >= filters.priceRange[0] &&
      f.fare.total_fare <= filters.priceRange[1]
    );

    // Sort
    switch (sortBy) {
      case 'cheapest':
        flights.sort((a, b) => a.fare.total_fare - b.fare.total_fare);
        break;
      case 'earliest':
        flights.sort((a, b) => parseISO(a.departure_time).getTime() - parseISO(b.departure_time).getTime());
        break;
      case 'latest':
        flights.sort((a, b) => parseISO(b.departure_time).getTime() - parseISO(a.departure_time).getTime());
        break;
      case 'duration':
        flights.sort((a, b) => a.duration_minutes - b.duration_minutes);
        break;
      case 'recommended':
      default:
        // Score based on price, duration, and stops
        flights.sort((a, b) => {
          const scoreA = a.fare.total_fare * 0.5 + a.duration_minutes * 2 + a.stops * 1000;
          const scoreB = b.fare.total_fare * 0.5 + b.duration_minutes * 2 + b.stops * 1000;
          return scoreA - scoreB;
        });
    }

    return flights;
  }, [data, filters, sortBy]);

  const handleBook = (flight: FlightResult) => {
    navigate(`/booking/handoff?flight_id=${flight.id}&passengers=${searchQuery.passengers}`);
  };

  const clearFilters = () => {
    setFilters({
      stops: 'all',
      airlines: [],
      timeRange: 'anytime',
      priceRange: [0, 50000],
    });
  };

  const hasActiveFilters = filters.stops !== 'all' ||
    filters.airlines.length > 0 ||
    filters.timeRange !== 'anytime' ||
    filters.priceRange[0] > 0 ||
    filters.priceRange[1] < 50000;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-sky-500/10 flex items-center justify-center">
            <Plane className="w-8 h-8 text-sky-400 animate-spin" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Searching Flights...</h3>
          <p className="text-slate-400">Finding the best options for your journey</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Card variant="elevated" padding="xl" className="max-w-md text-center border-red-500/20">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-500/10 flex items-center justify-center">
            <Info className="w-8 h-8 text-red-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Search Failed</h3>
          <p className="text-slate-400 mb-6">Unable to fetch flight data. Please try again.</p>
          <Button variant="primary" onClick={() => refetch()}>
            <RotateCcw className="w-4 h-4" />
            Retry Search
          </Button>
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
              <Link to="/search" className="flex items-center gap-2 text-slate-400 hover:text-sky-400 transition-colors">
                <RotateCcw className="w-5 h-5" />
              </Link>
              <div>
                <p className="text-sm text-slate-500">{searchQuery.origin} → {searchQuery.destination}</p>
                <p className="text-lg font-semibold text-white">
                  {searchQuery.departureDate ? formatDate(searchQuery.departureDate) : 'Select date'}
                  {searchQuery.returnDate && ` • Return: ${formatDate(searchQuery.returnDate)}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-400 hidden sm:block">
                {data?.total || 0} flights found
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Filters Sidebar */}
            <aside className="lg:col-span-1">
              <div className="sticky top-24 space-y-6">
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 backdrop-blur-xl">
                  <div className="flex items-center justify-between mb-6">
                    <CardTitle className="text-lg">Filters</CardTitle>
                    {hasActiveFilters && (
                      <Button variant="ghost" size="sm" onClick={clearFilters} className="text-red-400 hover:text-red-300">
                        <X className="w-3.5 h-3.5" />
                        Clear All
                      </Button>
                    )}
                  </div>

                  <div className="space-y-6">
                    {/* Stops */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-3">Stops</label>
                      <div className="space-y-2">
                        {['all', 'direct', '1-stop', '2+ stops'].map((stop) => (
                          <label key={stop} className="flex items-center gap-3 cursor-pointer">
                            <input
                              type="radio"
                              name="stops"
                              value={stop}
                              checked={filters.stops === stop}
                              onChange={(e) => setFilters(prev => ({ ...prev, stops: e.target.value }))}
                              className="w-4 h-4 text-sky-600 border-slate-600 focus:ring-sky-500 bg-slate-800"
                            />
                            <span className="text-sm text-slate-300 capitalize">{stop.replace('-', ' ')}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Airlines */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-3">Airlines</label>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {airlines.map((airline) => (
                          <label key={airline} className="flex items-center gap-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={filters.airlines.includes(airline)}
                              onChange={(e) => setFilters(prev => ({
                                ...prev,
                                airlines: e.target.checked
                                  ? [...prev.airlines, airline]
                                  : prev.airlines.filter(a => a !== airline)
                              }))}
                              className="w-4 h-4 text-sky-600 border-slate-600 rounded focus:ring-sky-500 bg-slate-800"
                            />
                            <span className="text-sm text-slate-300 truncate">{airline}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Departure Time */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-3">Departure Time</label>
                      <div className="space-y-2">
                        {['anytime', 'morning', 'afternoon', 'evening', 'night'].map((time) => (
                          <label key={time} className="flex items-center gap-3 cursor-pointer">
                            <input
                              type="radio"
                              name="timeRange"
                              value={time}
                              checked={filters.timeRange === time}
                              onChange={(e) => setFilters(prev => ({ ...prev, timeRange: e.target.value }))}
                              className="w-4 h-4 text-sky-600 border-slate-600 focus:ring-sky-500 bg-slate-800"
                            />
                            <span className="text-sm text-slate-300 capitalize">{time}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Price Range */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-3">
                        Price Range: <span className="text-sky-400">NPR {filters.priceRange[0].toLocaleString()} - NPR {filters.priceRange[1].toLocaleString()}</span>
                      </label>
                      <div className="space-y-2">
                        <input
                          type="range"
                          min="0"
                          max="50000"
                          value={filters.priceRange[0]}
                          onChange={(e) => setFilters(prev => ({ ...prev, priceRange: [parseInt(e.target.value), prev.priceRange[1]] }))}
                          className="w-full h-2 bg-slate-800 rounded-lg appearance-none accent-sky-500"
                        />
                        <input
                          type="range"
                          min="0"
                          max="50000"
                          value={filters.priceRange[1]}
                          onChange={(e) => setFilters(prev => ({ ...prev, priceRange: [prev.priceRange[0], parseInt(e.target.value)] }))}
                          className="w-full h-2 bg-slate-800 rounded-lg appearance-none accent-amber-500"
                        />
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Quick Actions */}
                <Card variant="outlined" padding="lg" className="border-slate-800 bg-slate-900/30">
                  <h4 className="font-semibold text-white mb-4">Quick Actions</h4>
                  <div className="space-y-2">
                    <Link
                      to="/fare-comparison"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/50 hover:bg-sky-500/10 hover:border-sky-500/50 border border-slate-700/50 transition-all duration-200"
                    >
                      <TrendingUp className="w-5 h-5 text-amber-400" />
                      <span className="text-sm font-medium text-slate-300">Fare Calendar</span>
                    </Link>
                    <Link
                      to={`/tracking?origin=${searchQuery.origin}&destination=${searchQuery.destination}`}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/50 hover:bg-sky-500/10 hover:border-sky-500/50 border border-slate-700/50 transition-all duration-200"
                    >
                      <Plane className="w-5 h-5 text-sky-400" />
                      <span className="text-sm font-medium text-slate-300">Track This Route</span>
                    </Link>
                    <Link
                      to={`/arrival-planner?airport=${searchQuery.destination}`}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/50 hover:bg-sky-500/10 hover:border-sky-500/50 border border-slate-700/50 transition-all duration-200"
                    >
                      <MapPinIcon className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm font-medium text-slate-300">Plan Arrival</span>
                    </Link>
                  </div>
                </Card>
              </div>
            </aside>

            {/* Results List */}
            <div className="lg:col-span-3">
              {/* Sort Bar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <Filter className="w-5 h-5 text-slate-400" />
                  <span className="text-sm font-medium text-slate-300">
                    {filteredFlights.length} of {data?.total || 0} flights
                  </span>
                  {hasActiveFilters && (
                    <span className="px-2 py-0.5 text-xs font-medium text-sky-400 bg-sky-500/10 rounded-full">
                      Filters Active
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    options={sortOptions.map(o => ({ value: o.value, label: o.label }))}
                    className="w-48"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowFilters(!showFilters)}
                    className="hidden sm:flex gap-2"
                  >
                    <Filter className="w-4 h-4" />
                    Filters
                  </Button>
                </div>
              </div>

              {/* Mobile Filters Toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="sm:hidden w-full justify-center gap-2 mb-4"
              >
                <Filter className="w-4 h-4" />
                {showFilters ? 'Hide Filters' : 'Show Filters'}
              </Button>

              {/* Mobile Filters */}
              <AnimatePresence>
                {showFilters && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="sm:hidden mb-6 overflow-hidden"
                  >
                    <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                      <div className="space-y-6">
                        {/* Simplified mobile filters */}
                        <div>
                          <label className="block text-sm font-medium text-slate-300 mb-2">Stops</label>
                          <select
                            value={filters.stops}
                            onChange={(e) => setFilters(prev => ({ ...prev, stops: e.target.value }))}
                            className="w-full bg-slate-800 border-slate-700 text-slate-100 rounded-xl px-4 py-2"
                          >
                            <option value="all">All Flights</option>
                            <option value="direct">Direct Only</option>
                            <option value="1-stop">1 Stop</option>
                            <option value="2+ stops">2+ Stops</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-300 mb-2">Sort By</label>
                          <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="w-full bg-slate-800 border-slate-700 text-slate-100 rounded-xl px-4 py-2"
                          >
                            {sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Flight Cards */}
              <AnimatePresence mode="popLayout">
                {filteredFlights.length === 0 ? (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center py-16"
                  >
                    <Card variant="outlined" padding="xl" className="bg-slate-900/30 border-slate-800/50 max-w-md mx-auto">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-800/50 flex items-center justify-center">
                        <Plane className="w-8 h-8 text-slate-500" />
                      </div>
                      <h3 className="text-xl font-semibold text-white mb-2">No Flights Found</h3>
                      <p className="text-slate-400 mb-6">
                        Try adjusting your filters or search for a different date.
                      </p>
                      <Button variant="outline" onClick={clearFilters} className="w-full">
                        <X className="w-4 h-4" />
                        Clear All Filters
                      </Button>
                    </Card>
                  </motion.div>
                ) : (
                  <motion.div
                    key="results"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    {filteredFlights.map((flight, index) => (
                      <motion.div
                        key={flight.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="group"
                      >
                        <FlightCard flight={flight} onBook={handleBook} />
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Pagination would go here */}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function FlightCard({ flight, onBook }: { flight: FlightResult; onBook: (flight: FlightResult) => void }) {
  const dataSource = getDataSourceBadge(flight.data_source);
  const fareSource = getFareSourceBadge(flight.fare.fare_source);
  const departureDate = format(parseISO(flight.departure_time), 'EEE, MMM d');
  const departureTime = formatTime(flight.departure_time);
  const arrivalTime = formatTime(flight.arrival_time);
  const isOvernight = parseISO(flight.arrival_time).getDate() !== parseISO(flight.departure_time).getDate();

  return (
    <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 hover:border-sky-500/30 transition-colors duration-200">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Airline & Flight Info */}
        <div className="lg:col-span-1 flex flex-col items-start lg:items-center gap-4">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-sky-500/10">
            <Plane className="w-6 h-6 text-sky-400" />
            <div>
              <p className="font-semibold text-white">{flight.airline_code}</p>
              <p className="text-xs text-slate-400">{flight.flight_number}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={clsx('px-2 py-0.5 text-xs font-medium rounded-full border', dataSource.bgColor, dataSource.color)}>
              {dataSource.label}
            </span>
            <span className={clsx('px-2 py-0.5 text-xs font-medium rounded-full bg-slate-800 text-slate-400 border border-slate-700')}>
              {fareSource.label}
            </span>
          </div>

          <div className="text-center w-full">
            <p className="text-2xl font-bold text-white">{formatDuration(flight.duration_minutes)}</p>
            <p className="text-xs text-slate-400">Total Duration</p>
            {flight.stops > 0 && (
              <p className="text-xs text-amber-400 flex items-center justify-center gap-1 mt-1">
                <RotateCcw className="w-3 h-3" />
                {flight.stops} Stop{flight.stops > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>

        {/* Route & Times */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-lg font-semibold text-white">{flight.origin_code}</p>
                <p className="text-xs text-slate-400">{flight.origin_city}</p>
              </div>

              <div className="relative flex-1 mx-4">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-700" />
                <div className="relative flex items-center justify-between">
                  <div className="flex flex-col items-start -translate-x-1/2">
                    <div className="w-3 h-3 rounded-full bg-sky-500 border-2 border-slate-950 z-10" />
                    <p className="text-lg font-bold text-white -mt-1">{departureTime}</p>
                    <p className="text-xs text-slate-400">{departureDate}</p>
                  </div>
                  <div className="flex flex-col items-center -translate-x-1/2">
                    <Plane className="w-5 h-5 text-sky-400 rotate-90" />
                    {isOvernight && <span className="text-xs text-amber-400">+1 day</span>}
                  </div>
                  <div className="flex flex-col items-end translate-x-1/2">
                    <div className="w-3 h-3 rounded-full bg-sky-500 border-2 border-slate-950 z-10" />
                    <p className="text-lg font-bold text-white -mt-1">{arrivalTime}</p>
                    <p className="text-xs text-slate-400">{isOvernight ? format(parseISO(flight.arrival_time), 'EEE, MMM d') : departureDate}</p>
                  </div>
                </div>
              </div>

              <div className="text-left">
                <p className="text-lg font-semibold text-white">{flight.destination_code}</p>
                <p className="text-xs text-slate-400">{flight.destination_city}</p>
              </div>
            </div>
          </div>

          {/* Aircraft Info */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-400">
            <span className="flex items-center gap-1.5">
              <MapPinIcon className="w-3.5 h-3.5" />
              {flight.aircraft_name} ({flight.aircraft_code})
            </span>
            {flight.fare.baggage_included && (
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Shield className="w-3.5 h-3.5" />
                Baggage Included
              </span>
            )}
            {flight.fare.meals_included && (
              <span className="flex items-center gap-1.5 text-amber-400">
                <Sunrise className="w-3.5 h-3.5" />
                Meals Included
              </span>
            )}
            {flight.fare.seat_selection && (
              <span className="flex items-center gap-1.5 text-sky-400">
                <Zap className="w-3.5 h-3.5" />
                Seat Selection
              </span>
            )}
          </div>
        </div>

        {/* Price & Book */}
        <div className="lg:col-span-1 flex flex-col items-end gap-4">
          <div className="text-right w-full">
            <p className="text-3xl font-bold text-white">
              NPR {flight.fare.total_fare.toLocaleString()}
            </p>
            <p className="text-sm text-slate-400">Total for {flight.fare.currency}</p>
            <p className="text-xs text-slate-500 mt-1">
              Base: NPR {flight.fare.base_fare.toLocaleString()} + Taxes: NPR {flight.fare.taxes.toLocaleString()}
            </p>
          </div>

          <div className="flex flex-col gap-2 w-full">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => onBook(flight)}
              icon={<ExternalLink className="w-4 h-4" />}
                          >
              Book on Buddha Air
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => window.open(`/flight/${flight.id}`, '_blank')}
            >
              View Details
              <Info className="w-4 h-4" />
            </Button>
          </div>

          {/* Fare Category */}
          <div className="w-full text-right">
            <span className="px-3 py-1 text-xs font-medium rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {flight.fare.fare_category}
            </span>
          </div>
        </div>
      </div>

      {/* Expandable Details */}
      <div className="mt-6 pt-6 border-t border-slate-800/50 hidden lg:block">
        <div className="grid grid-cols-4 gap-6 text-sm">
          <div>
            <p className="text-slate-500 mb-1">Change Policy</p>
            <p className="text-slate-300">{flight.fare.change_policy}</p>
          </div>
          <div>
            <p className="text-slate-500 mb-1">Cancellation Policy</p>
            <p className="text-slate-300">{flight.fare.cancellation_policy}</p>
          </div>
          <div>
            <p className="text-slate-500 mb-1">Fare Source</p>
            <p className="text-slate-300">{flight.fare.fare_source}</p>
          </div>
          <div>
            <p className="text-slate-500 mb-1">Data Source</p>
            <p className="text-slate-300">{flight.data_source}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}