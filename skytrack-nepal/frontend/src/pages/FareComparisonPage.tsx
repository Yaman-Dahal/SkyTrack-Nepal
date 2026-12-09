import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plane,
  MapPin,
  Clock,
  Calendar,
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
  Shield,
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
} from 'lucide-react';
import { clsx } from 'clsx';
import { format, parseISO, addDays, differenceInDays, eachDayOfInterval } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  Legend,
} from 'recharts';

interface FareData {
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

interface FareComparisonResponse {
  route: {
    origin: string;
    destination: string;
    origin_name: string;
    destination_name: string;
  };
  date_range: {
    start: string;
    end: string;
  };
  fares: FareData[];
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

interface MultiFareComparison {
  airlines: {
    airline_code: string;
    airline_name: string;
    fares: FareData[];
  }[];
  date_range: {
    start: string;
    end: string;
  };
}

const fareSourceConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  PUBLISHED: { label: 'PUBLISHED', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20' },
  LIVE_QUOTED: { label: 'LIVE QUOTED', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20' },
  HISTORICAL: { label: 'HISTORICAL', color: 'text-violet-400', bgColor: 'bg-violet-500/10 border-violet-500/20' },
  ESTIMATED: { label: 'ESTIMATED', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20' },
};

const fareCategoryConfig: Record<string, { label: string; color: string; bgColor: string; icon: React.ReactNode }> = {
  ECONOMY: { label: 'Economy', color: 'text-slate-400', bgColor: 'bg-slate-500/10 border-slate-500/20', icon: <Armchair className="w-4 h-4" /> },
  PREMIUM_ECONOMY: { label: 'Premium Economy', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20', icon: <Armchair className="w-4 h-4" /> },
  BUSINESS: { label: 'Business', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20', icon: <Shield className="w-4 h-4" /> },
  FIRST: { label: 'First', color: 'text-yellow-400', bgColor: 'bg-yellow-500/10 border-yellow-500/20', icon: <Star className="w-4 h-4" /> },
};

function formatCurrency(amount: number, currency = 'NPR'): string {
  return new Intl.NumberFormat('en-NP', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

function formatShortDate(dateString: string): string {
  return format(parseISO(dateString), 'MMM d');
}

function formatDayName(dateString: string): string {
  return format(parseISO(dateString), 'EEE');
}

export function FareComparisonPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const origin = searchParams.get('origin') || 'KTM';
  const destination = searchParams.get('destination') || 'BHR';
  const startDate = searchParams.get('start_date') || format(new Date(), 'yyyy-MM-dd');
  const endDate = searchParams.get('end_date') || format(addDays(new Date(), 30), 'yyyy-MM-dd');
  const passengers = parseInt(searchParams.get('passengers') || '1', 10);
  const cabinClass = searchParams.get('cabin_class') || 'ECONOMY';

  const [viewMode, setViewMode] = React.useState<'calendar' | 'chart' | 'table'>('calendar');
  const [selectedDate, setSelectedDate] = React.useState<string | null>(null);
  const [showCategories, setShowCategories] = React.useState<string[]>(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST']);

  const { data: fareData, isLoading, error, refetch } = useQuery<FareComparisonResponse>({
    queryKey: ['fares', 'comparison', origin, destination, startDate, endDate, cabinClass],
    queryFn: () => api.fares.getComparison(origin, destination, startDate, endDate, cabinClass),
    enabled: !!origin && !!destination,
    staleTime: 60000,
  });

  const { data: multiAirlineData } = useQuery<MultiFareComparison>({
    queryKey: ['fares', 'multi-airline', origin, destination, startDate, endDate],
    queryFn: () => api.fares.getMultiAirlineComparison(origin, destination, startDate, endDate),
    enabled: !!origin && !!destination,
    staleTime: 120000,
  });

  const handleSearch = (params: {
    origin: string;
    destination: string;
    start_date: string;
    end_date: string;
    passengers: number;
    cabin_class: string;
  }) => {
    setSearchParams({
      origin: params.origin,
      destination: params.destination,
      start_date: params.start_date,
      end_date: params.end_date,
      passengers: params.passengers.toString(),
      cabin_class: params.cabin_class,
    });
  };

  const getFareForDate = (date: string) => {
    return fareData?.fares.find(f => f.date === date);
  };

  const isCheapest = (date: string) => {
    return fareData?.summary.cheapest_date === date;
  };

  const isMostExpensive = (date: string) => {
    return fareData?.summary.most_expensive_date === date;
  };

  const getCategoryConfig = (category: string) => {
    return fareCategoryConfig[category] || { label: category, color: 'text-slate-400', bgColor: 'bg-slate-500/10 border-slate-500/20', icon: <Tag className="w-4 h-4" /> };
  };

  const getSourceConfig = (source: string) => {
    return fareSourceConfig[source] || { label: source, color: 'text-slate-400', bgColor: 'bg-slate-500/10 border-slate-500/20' };
  };

  // Chart data preparation
  const chartData = fareData?.fares.map(f => ({
    date: formatShortDate(f.date),
    day: formatDayName(f.date),
    total: f.total_fare,
    base: f.base_fare,
    taxes: f.taxes,
    category: f.fare_category,
    source: f.fare_source,
    availability: f.availability,
  })) || [];

  const categoryChartData = fareData?.fare_categories.map(c => ({
    category: c.category,
    min: c.min_fare,
    max: c.max_fare,
    avg: c.avg_fare,
    count: c.count,
  })) || [];

  const airlineChartData = multiAirlineData?.airlines.flatMap(airline =>
    airline.fares.map(f => ({
      date: formatShortDate(f.date),
      airline: airline.airline_code,
      total: f.total_fare,
    }))
  ) || [];

  if (isLoading && !fareData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading fare data...</h3>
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
            <div className="flex items-center gap-4">
              <Link to="/fare-comparison" className="flex items-center gap-2 text-slate-400 hover:text-sky-400 transition-colors">
                <ArrowRight className="w-5 h-5 rotate-180" />
              </Link>
              <h1 className="text-lg font-semibold text-white">Fare Comparison</h1>
            </div>

            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RefreshCw className="w-4 h-4" />} disabled={isLoading}>
                Refresh
              </Button>
              <Link to={`/search?origin=${origin}&destination=${destination}`}>
                <Button variant="outline" size="sm" icon={<Search className="w-4 h-4" />}>
                  New Search
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Search Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 backdrop-blur-xl">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">From</label>
                  <Select value={origin} onValueChange={v => handleSearch({...{origin, destination, start_date: startDate, end_date: endDate, passengers, cabin_class: cabinClass}, origin: v})}>
                    <SelectTrigger className="bg-slate-800/50 border-slate-700/50">
                      <SelectValue placeholder="Origin" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700">
                      {['KTM', 'PKR', 'BHR', 'BDP', 'BIR', 'SIF', 'KEP', 'DHI', 'JUM', 'BJH'].map(code => (
                        <SelectItem key={code} value={code}>{code}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-center text-slate-500">
                  <Plane className="w-5 h-5 rotate-90" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">To</label>
                  <Select value={destination} onValueChange={v => handleSearch({...{origin, destination, start_date: startDate, end_date: endDate, passengers, cabin_class: cabinClass}, destination: v})}>
                    <SelectTrigger className="bg-slate-800/50 border-slate-700/50">
                      <SelectValue placeholder="Destination" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700">
                      {['KTM', 'PKR', 'BHR', 'BDP', 'BIR', 'SIF', 'KEP', 'DHI', 'JUM', 'BJH'].map(code => (
                        <SelectItem key={code} value={code}>{code}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Start Date</label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={e => handleSearch({...{origin, destination, start_date: startDate, end_date: endDate, passengers, cabin_class: cabinClass}, start_date: e.target.value})}
                    className="bg-slate-800/50 border-slate-700/50"
                    min={format(new Date(), 'yyyy-MM-dd')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">End Date</label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={e => handleSearch({...{origin, destination, start_date: startDate, end_date: endDate, passengers, cabin_class: cabinClass}, end_date: e.target.value})}
                    className="bg-slate-800/50 border-slate-700/50"
                    min={startDate}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Cabin Class</label>
                  <Select value={cabinClass} onValueChange={v => handleSearch({...{origin, destination, start_date: startDate, end_date: endDate, passengers, cabin_class: cabinClass}, cabin_class: v})}>
                    <SelectTrigger className="bg-slate-800/50 border-slate-700/50">
                      <SelectValue placeholder="Class" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700">
                      <SelectItem value="ECONOMY">Economy</SelectItem>
                      <SelectItem value="PREMIUM_ECONOMY">Premium Economy</SelectItem>
                      <SelectItem value="BUSINESS">Business</SelectItem>
                      <SelectItem value="FIRST">First</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Passengers</label>
                  <Select value={passengers.toString()} onValueChange={v => handleSearch({...{origin, destination, start_date: startDate, end_date: endDate, passengers, cabin_class: cabinClass}, passengers: parseInt(v)})}>
                    <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-full">
                      <SelectValue placeholder="1" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700">
                      {[1,2,3,4,5,6,7,8,9].map(n => (
                        <SelectItem key={n} value={n.toString()}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="primary" size="sm" onClick={() => refetch()} icon={<RefreshCw className="w-4 h-4" />} disabled={isLoading}>
                  Search Fares
                </Button>
                <Button variant="outline" size="sm" onClick={() => {
                  handleSearch({
                    origin: 'KTM',
                    destination: 'PKR',
                    start_date: format(new Date(), 'yyyy-MM-dd'),
                    end_date: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
                    passengers: 1,
                    cabin_class: 'ECONOMY',
                  });
                }}>
                  KTM → PKR (30 days)
                </Button>
                <Button variant="outline" size="sm" onClick={() => {
                  handleSearch({
                    origin: 'KTM',
                    destination: 'BHR',
                    start_date: format(new Date(), 'yyyy-MM-dd'),
                    end_date: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
                    passengers: 1,
                    cabin_class: 'ECONOMY',
                  });
                }}>
                  KTM → BHR (30 days)
                </Button>
              </div>
            </Card>
          </motion.div>

          {error && !fareData && (
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-red-500/20 text-center">
              <AlertCircle className="w-12 h-12 mx-auto text-red-400 mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Unable to Load Fares</h3>
              <p className="text-slate-400 mb-4">Fare data for this route is temporarily unavailable.</p>
              <Button variant="primary" onClick={() => refetch()}>
                <RefreshCw className="w-4 h-4" />
                Retry
              </Button>
            </Card>
          )}

          {fareData && (
            <>
              {/* Summary Cards */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="mb-6"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                        <TrendingDown className="w-6 h-6 text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-400">Lowest Fare</p>
                        <p className="text-2xl font-bold text-emerald-400">{formatCurrency(fareData.summary.min_fare, fareData.summary.currency)}</p>
                        <p className="text-xs text-slate-500">{formatShortDate(fareData.summary.cheapest_date)}</p>
                      </div>
                    </div>
                  </Card>

                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center">
                        <TrendingUp className="w-6 h-6 text-red-400" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-400">Highest Fare</p>
                        <p className="text-2xl font-bold text-red-400">{formatCurrency(fareData.summary.max_fare, fareData.summary.currency)}</p>
                        <p className="text-xs text-slate-500">{formatShortDate(fareData.summary.most_expensive_date)}</p>
                      </div>
                    </div>
                  </Card>

                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                        <DollarSign className="w-6 h-6 text-sky-400" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-400">Average Fare</p>
                        <p className="text-2xl font-bold text-sky-400">{formatCurrency(fareData.summary.avg_fare, fareData.summary.currency)}</p>
                        <p className="text-xs text-slate-500">{fareData.fares.length} dates analyzed</p>
                      </div>
                    </div>
                  </Card>

                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                        <Percent className="w-6 h-6 text-amber-400" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-400">Price Spread</p>
                        <p className="text-2xl font-bold text-amber-400">
                          {fareData.summary.avg_fare > 0
                            ? `${Math.round(((fareData.summary.max_fare - fareData.summary.min_fare) / fareData.summary.avg_fare) * 100)}%`
                            : 'N/A'}
                        </p>
                        <p className="text-xs text-slate-500">Volatility indicator</p>
                      </div>
                    </div>
                  </Card>

                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
                        <CalendarDays className="w-6 h-6 text-violet-400" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-400">Date Range</p>
                        <p className="text-lg font-bold text-white">{formatShortDate(fareData.date_range.start)} - {formatShortDate(fareData.date_range.end)}</p>
                        <p className="text-xs text-slate-500">{differenceInDays(parseISO(fareData.date_range.end), parseISO(fareData.date_range.start)) + 1} days</p>
                      </div>
                    </div>
                  </Card>
                </div>
              </motion.div>

              {/* View Mode Tabs */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="mb-6"
              >
                <Card variant="outlined" padding="sm" className="bg-slate-900/30 border-slate-800/50">
                  <div className="flex gap-2">
                    {[
                      { key: 'calendar', label: 'Calendar', icon: CalendarIcon },
                      { key: 'chart', label: 'Price Chart', icon: LineChart },
                      { key: 'table', label: 'Data Table', icon: Grid },
                    ].map(tab => (
                      <Button
                        key={tab.key}
                        variant={viewMode === tab.key ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode(tab.key as 'calendar' | 'chart' | 'table')}
                        className="flex-1"
                        icon={<tab.icon className="w-4 h-4" />}
                      >
                        {tab.label}
                      </Button>
                    ))}
                  </div>
                </Card>
              </motion.div>

              {/* Calendar View */}
              <AnimatePresence mode="wait">
                {viewMode === 'calendar' && (
                  <motion.div
                    key="calendar"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="mb-6"
                  >
                    <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                        <div>
                          <CardTitle>Fare Calendar</CardTitle>
                          <p className="text-slate-400 text-sm mt-1">Click a date to see details. Green = cheapest, Red = most expensive</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-4 text-sm text-slate-400">
                            <div className="flex items-center gap-1">
                              <div className="w-3 h-3 rounded bg-emerald-500" />
                              <span>Cheapest</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <div className="w-3 h-3 rounded bg-red-500" />
                              <span>Expensive</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <div className="w-3 h-3 rounded bg-sky-500" />
                              <span>Selected</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 text-sm text-slate-300">
                              <input
                                type="checkbox"
                                checked={showCategories.includes('ECONOMY')}
                                onChange={e => setShowCategories(prev => e.target.checked ? [...prev, 'ECONOMY'] : prev.filter(c => c !== 'ECONOMY'))}
                                className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800"
                              />
                              Economy
                            </label>
                            <label className="flex items-center gap-1 text-sm text-slate-300">
                              <input
                                type="checkbox"
                                checked={showCategories.includes('BUSINESS')}
                                onChange={e => setShowCategories(prev => e.target.checked ? [...prev, 'BUSINESS'] : prev.filter(c => c !== 'BUSINESS'))}
                                className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800"
                              />
                              Business
                            </label>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="pt-0">
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-slate-800">
                                <th className="text-left py-3 px-2 text-sm font-medium text-slate-400 w-24">Week</th>
                                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                                  <th key={day} className="text-center py-3 px-2 text-sm font-medium text-slate-500">{day}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {(() => {
                                const start = parseISO(fareData.date_range.start);
                                const end = parseISO(fareData.date_range.end);
                                const days = eachDayOfInterval({ start, end });

                                // Group by week
                                const weeks: { weekStart: Date; days: Date[] }[] = [];
                                let currentWeek: Date[] = [];

                                days.forEach((day, i) => {
                                  currentWeek.push(day);
                                  if (day.getDay() === 0 || i === days.length - 1) {
                                    weeks.push({ weekStart: currentWeek[0], days: [...currentWeek] });
                                    currentWeek = [];
                                  }
                                });

                                return weeks.map((week, weekIndex) => (
                                  <tr key={weekIndex}>
                                    <td className="py-2 px-2 text-sm text-slate-500 font-mono">
                                      {format(week.weekStart, 'MMM d')}
                                    </td>
                                    {(() => {
                                      const cells = [];
                                      // Empty cells before first day
                                      for (let i = 0; i < week.days[0].getDay(); i++) {
                                        cells.push(<td key={`empty-${i}`} className="py-3 px-2" />);
                                      }
                                      week.days.forEach(day => {
                                        const dateStr = format(day, 'yyyy-MM-dd');
                                        const fare = getFareForDate(dateStr);
                                        const show = !fare || showCategories.includes(fare.fare_category);

                                        cells.push(
                                          <td key={dateStr} className="py-2 px-1">
                                            {show && fare ? (
                                              <button
                                                onClick={() => setSelectedDate(dateStr)}
                                                className={clsx(
                                                  'relative w-full h-20 rounded-xl border transition-all duration-200 flex flex-col items-center justify-center p-2',
                                                  selectedDate === dateStr
                                                    ? 'border-sky-500 bg-sky-500/10 shadow-lg shadow-sky-500/10'
                                                    : 'border-slate-700/50 hover:border-sky-500/50 hover:bg-slate-800/50',
                                                  isCheapest(dateStr) && 'ring-2 ring-emerald-500',
                                                  isMostExpensive(dateStr) && 'ring-2 ring-red-500',
                                                  !showCategories.includes(fare.fare_category) && 'opacity-40'
                                                )}
                                              >
                                                <span className="text-xs font-medium text-slate-400">{format(day, 'd')}</span>
                                                <span className="text-lg font-bold text-white">{formatCurrency(fare.total_fare, fare.currency)}</span>
                                                <span className="text-xs text-slate-500 capitalize">{fare.fare_category.toLowerCase().replace('_', ' ')}</span>
                                                <span className={clsx('absolute top-1 right-1 px-1 py-0.5 text-[10px] font-medium rounded', getSourceConfig(fare.fare_source).bgColor, getSourceConfig(fare.fare_source).color)}>
                                                  {getSourceConfig(fare.fare_source).label}
                                                </span>
                                              </button>
                                            ) : (
                                              <div className="w-full h-20 rounded-xl border border-slate-700/50 flex flex-col items-center justify-center p-2 opacity-40">
                                                <span className="text-xs font-medium text-slate-500">{format(day, 'd')}</span>
                                                <span className="text-lg font-bold text-slate-600">—</span>
                                              </div>
                                            )}
                                          </td>
                                        );
                                      });
                                      // Empty cells after last day
                                      for (let i = week.days[week.days.length - 1].getDay() + 1; i < 7; i++) {
                                        cells.push(<td key={`empty-end-${i}`} className="py-3 px-2" />);
                                      }
                                      return cells;
                                    })()}
                                  </tr>
                                ));
                              })()}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Selected Date Details */}
                    {selectedDate && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-6"
                      >
                        <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                          <CardHeader className="flex items-center justify-between">
                            <div>
                              <CardTitle>Fare Details for {format(parseISO(selectedDate), 'EEEE, MMMM d, yyyy')}</CardTitle>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => setSelectedDate(null)} icon={<XCircle className="w-4 h-4" />}>
                              Close
                            </Button>
                          </CardHeader>
                          <CardContent className="pt-0">
                            {(() => {
                              const fare = getFareForDate(selectedDate);
                              if (!fare) return <p className="text-slate-400">No data available</p>;

                              return (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                  <div className="md:col-span-2 space-y-4">
                                    <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                                      <div className="flex items-center justify-between mb-4">
                                        <h4 className="font-semibold text-white">Price Breakdown</h4>
                                        <span className={clsx('px-2 py-1 text-xs font-medium rounded-full border', getSourceConfig(fare.fare_source).bgColor, getSourceConfig(fare.fare_source).color)}>
                                          {getSourceConfig(fare.fare_source).label}
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <p className="text-sm text-slate-400">Base Fare</p>
                                          <p className="text-xl font-bold text-white">{formatCurrency(fare.base_fare, fare.currency)}</p>
                                        </div>
                                        <div>
                                          <p className="text-sm text-slate-400">Taxes & Fees</p>
                                          <p className="text-xl font-bold text-white">{formatCurrency(fare.taxes, fare.currency)}</p>
                                        </div>
                                        <div className="col-span-2 border-t border-slate-700 pt-4">
                                          <p className="text-sm text-slate-400">Total Fare</p>
                                          <p className="text-2xl font-bold text-sky-400">{formatCurrency(fare.total_fare, fare.currency)}</p>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                                        <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                                          <Tag className="w-5 h-5 text-sky-400" />
                                          Fare Category
                                        </h4>
                                        <p className="text-lg font-medium text-white capitalize">{fare.fare_category.toLowerCase().replace('_', ' ')}</p>
                                        <p className="text-sm text-slate-400 mt-1">Source: {fare.fare_source}</p>
                                      </div>
                                      <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                                        <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                                          <User className="w-5 h-5 text-emerald-400" />
                                          Availability
                                        </h4>
                                        <p className="text-lg font-medium text-white">{fare.seats_remaining} seats left</p>
                                        <p className="text-sm text-slate-400 mt-1">{fare.availability}% available</p>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-4">
                                    <Button
                                      variant="primary"
                                      size="lg"
                                      className="w-full"
                                      onClick={() => window.open(`/booking/handoff?origin=${origin}&destination=${destination}&date=${selectedDate}`, '_blank')}
                                      icon={<ArrowRight className="w-4 h-4" />}
                                                                          >
                                      Book This Fare
                                    </Button>

                                    <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                                      <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                                        <Info className="w-5 h-5 text-sky-400" />
                                        Data Source Info
                                      </h4>
                                      <p className="text-sm text-slate-400">
                                        This fare is classified as <strong className="text-white">{fare.fare_source}</strong>.
                                        <Link to="/data-sources" className="text-sky-400 hover:underline ml-1">
                                          Learn more
                                        </Link>
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                          </CardContent>
                        </Card>
                      </motion.div>
                    )}
                  </motion.div>
                )}

                {/* Chart View */}
                {viewMode === 'chart' && (
                  <motion.div
                    key="chart"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-6"
                  >
                    {/* Price Trend Chart */}
                    <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                      <CardHeader>
                        <CardTitle>Price Trend Over Time</CardTitle>
                        <p className="text-slate-400 text-sm mt-1">Total fare including taxes</p>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                              <defs>
                                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                              <XAxis
                                dataKey="date"
                                tick={{ fill: '#94a3b8', fontSize: 11 }}
                                axisLine={{ stroke: '#334155' }}
                                tickLine={{ stroke: '#334155' }}
                                interval="preserveStartEnd"
                              />
                              <YAxis
                                tick={{ fill: '#94a3b8', fontSize: 11 }}
                                axisLine={{ stroke: '#334155' }}
                                tickLine={{ stroke: '#334155' }}
                                tickFormatter={val => formatCurrency(val, fareData?.summary.currency || 'NPR').replace('NPR', '').trim()}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#0f172a',
                                  border: '1px solid #334155',
                                  borderRadius: '12px',
                                  boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
                                }}
                                labelStyle={{ color: '#e2e8f0' }}
                                formatter={(value: number) => [formatCurrency(value, fareData?.summary.currency || 'NPR'), 'Total Fare']}
                                labelFormatter={(label: string) => {
                                  const item = chartData.find(d => d.date === label);
                                  return item ? `${item.day}, ${label}` : label;
                                }}
                              />
                              <Area
                                type="monotone"
                                dataKey="total"
                                stroke="#0ea5e9"
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#colorPrice)"
                              />
                              <Line
                                type="monotone"
                                dataKey="total"
                                stroke="#0ea5e9"
                                strokeWidth={2}
                                dot={false}
                                activeDot={{ r: 6, fill: '#0ea5e9', strokeWidth: 2 }}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Category Comparison */}
                    <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                      <CardHeader>
                        <CardTitle>Fare by Category</CardTitle>
                        <p className="text-slate-400 text-sm mt-1">Min, Avg, Max for each cabin class</p>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={categoryChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                              <XAxis
                                dataKey="category"
                                tick={{ fill: '#94a3b8', fontSize: 11 }}
                                axisLine={{ stroke: '#334155' }}
                                tickLine={{ stroke: '#334155' }}
                              />
                              <YAxis
                                tick={{ fill: '#94a3b8', fontSize: 11 }}
                                axisLine={{ stroke: '#334155' }}
                                tickLine={{ stroke: '#334155' }}
                                tickFormatter={val => formatCurrency(val, fareData?.summary.currency || 'NPR').replace('NPR', '').trim()}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#0f172a',
                                  border: '1px solid #334155',
                                  borderRadius: '12px',
                                }}
                                formatter={(value: number) => [formatCurrency(value, fareData?.summary.currency || 'NPR'), 'Fare']}
                              />
                              <Legend />
                              <Bar dataKey="min" name="Min" fill="#22c55e" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="avg" name="Avg" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="max" name="Max" fill="#ef4444" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Multi-Airline Comparison */}
                    {multiAirlineData && multiAirlineData.airlines.length > 1 && (
                      <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                        <CardHeader>
                          <CardTitle>Airline Comparison</CardTitle>
                          <p className="text-slate-400 text-sm mt-1">Compare fares across airlines for this route</p>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%">
                              <RechartsLineChart data={airlineChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                                <XAxis
                                  dataKey="date"
                                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                                  axisLine={{ stroke: '#334155' }}
                                  tickLine={{ stroke: '#334155' }}
                                  interval="preserveStartEnd"
                                />
                                <YAxis
                                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                                  axisLine={{ stroke: '#334155' }}
                                  tickLine={{ stroke: '#334155' }}
                                  tickFormatter={val => formatCurrency(val, fareData?.summary.currency || 'NPR').replace('NPR', '').trim()}
                                />
                                <Tooltip
                                  contentStyle={{
                                    backgroundColor: '#0f172a',
                                    border: '1px solid #334155',
                                    borderRadius: '12px',
                                  }}
                                  formatter={(value: number, name: string) => [formatCurrency(value, fareData?.summary.currency || 'NPR'), name]}
                                />
                                {multiAirlineData.airlines.map((airline, index) => (
                                  <Line
                                    key={airline.airline_code}
                                    type="monotone"
                                    dataKey="total"
                                    name={airline.airline_code}
                                    stroke={['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#ec4899'][index % 6]}
                                    strokeWidth={2}
                                    dot={false}
                                    activeDot={{ r: 6, fill: ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#ec4899'][index % 6], strokeWidth: 2 }}
                                  />
                                ))}
                              </RechartsLineChart>
                            </ResponsiveContainer>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </motion.div>
                )}

                {/* Table View */}
                {viewMode === 'table' && (
                  <motion.div
                    key="table"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="mb-6"
                  >
                    <Card variant="elevated" padding="none" className="bg-slate-900/60 border-slate-800/50 overflow-hidden">
                      <CardHeader className="px-6 py-4 border-b border-slate-800/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                          <CardTitle>Fare Data Table</CardTitle>
                          <p className="text-slate-400 text-sm mt-1">All fares for the selected date range</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" icon={<Download className="w-4 h-4" />}>
                            Export CSV
                          </Button>
                          <Button variant="ghost" size="sm" icon={<Copy className="w-4 h-4" />}>
                            Copy
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-slate-800 bg-slate-900/50">
                                <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Date</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Day</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Category</th>
                                <th className="text-right py-3 px-4 text-sm font-medium text-slate-400">Base Fare</th>
                                <th className="text-right py-3 px-4 text-sm font-medium text-slate-400">Taxes</th>
                                <th className="text-right py-3 px-4 text-sm font-medium text-slate-400">Total</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Source</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-slate-400">Availability</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-slate-400">Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {fareData.fares.map((fare, index) => (
                                <tr
                                  key={index}
                                  className={clsx(
                                    'border-b border-slate-800/50 transition-colors',
                                    selectedDate === fare.date ? 'bg-sky-500/10' : 'hover:bg-slate-800/30'
                                  )}
                                  onClick={() => setSelectedDate(fare.date)}
                                >
                                  <td className="py-3 px-4 text-sm font-mono text-white">{formatShortDate(fare.date)}</td>
                                  <td className="py-3 px-4 text-sm text-slate-400">{formatDayName(fare.date)}</td>
                                  <td className="py-3 px-4">
                                    <span className={clsx('px-2 py-1 text-xs font-medium rounded-full border', getCategoryConfig(fare.fare_category).bgColor, getCategoryConfig(fare.fare_category).color)}>
                                      {getCategoryConfig(fare.fare_category).label}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-right text-sm text-slate-300 font-mono">{formatCurrency(fare.base_fare, fare.currency)}</td>
                                  <td className="py-3 px-4 text-right text-sm text-slate-400 font-mono">{formatCurrency(fare.taxes, fare.currency)}</td>
                                  <td className={clsx('py-3 px-4 text-right text-lg font-bold', isCheapest(fare.date) ? 'text-emerald-400' : isMostExpensive(fare.date) ? 'text-red-400' : 'text-white')}>
                                    {formatCurrency(fare.total_fare, fare.currency)}
                                    {isCheapest(fare.date) && <span className="ml-2 text-xs text-emerald-400">Best</span>}
                                    {isMostExpensive(fare.date) && <span className="ml-2 text-xs text-red-400">Peak</span>}
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className={clsx('px-2 py-1 text-xs font-medium rounded-full border', getSourceConfig(fare.fare_source).bgColor, getSourceConfig(fare.fare_source).color)}>
                                      {getSourceConfig(fare.fare_source).label}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <div className="flex items-center justify-center gap-2">
                                      <div className="w-20 h-2 bg-slate-800 rounded-full overflow-hidden">
                                        <div
                                          className="h-full bg-emerald-500 transition-all"
                                          style={{ width: `${fare.availability}%` }}
                                        />
                                      </div>
                                      <span className="text-xs text-slate-400">{fare.seats_remaining}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <Button variant="ghost" size="sm" icon={<ArrowRight className="w-4 h-4" />} onClick={(e) => { e.stopPropagation(); window.open(`/booking/handoff?origin=${origin}&destination=${destination}&date=${fare.date}`, '_blank'); }}>
                                      Book
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Fare Categories Summary */}
              {fareData && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="mb-6"
                >
                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <CardHeader>
                      <CardTitle>Available Fare Categories</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {fareData.fare_categories.map(cat => {
                          const config = getCategoryConfig(cat.category);
                          return (
                            <div
                              key={cat.category}
                              className={clsx(
                                'p-4 rounded-xl border transition-all',
                                showCategories.includes(cat.category)
                                  ? 'border-sky-500/50 bg-sky-500/5'
                                  : 'border-slate-700/50 hover:border-sky-500/50'
                              )}
                              onClick={() => setShowCategories(prev => prev.includes(cat.category) ? prev.filter(c => c !== cat.category) : [...prev, cat.category])}
                            >
                              <div className="flex items-center gap-3 mb-3">
                                <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', config.bgColor)}>
                                  {config.icon}
                                </div>
                                <div>
                                  <h4 className="font-semibold text-white">{config.label}</h4>
                                  <p className="text-xs text-slate-400">{cat.count} dates available</p>
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-2 text-sm">
                                <div className="text-center p-2 bg-slate-800/50 rounded-lg">
                                  <p className="text-emerald-400 font-bold">{formatCurrency(cat.min_fare, fareData.summary.currency)}</p>
                                  <p className="text-xs text-slate-500">Min</p>
                                </div>
                                <div className="text-center p-2 bg-slate-800/50 rounded-lg">
                                  <p className="text-sky-400 font-bold">{formatCurrency(cat.avg_fare, fareData.summary.currency)}</p>
                                  <p className="text-xs text-slate-500">Avg</p>
                                </div>
                                <div className="text-center p-2 bg-slate-800/50 rounded-lg">
                                  <p className="text-red-400 font-bold">{formatCurrency(cat.max_fare, fareData.summary.currency)}</p>
                                  <p className="text-xs text-slate-500">Max</p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {/* Data Source Disclaimer */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <Card variant="outlined" padding="lg" className="bg-slate-900/30 border-slate-800/50">
                  <div className="flex items-start gap-4">
                    <Info className="w-5 h-5 text-sky-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-slate-400">
                      <p className="font-medium text-slate-300 mb-2">Data Source Transparency</p>
                      <p>All fares displayed include a source classification badge indicating data origin:</p>
                      <ul className="list-disc list-inside mt-2 space-y-1">
                        {Object.entries(fareSourceConfig).map(([key, config]) => (
                          <li key={key} className="flex items-center gap-2">
                            <span className={clsx('px-2 py-0.5 text-xs font-medium rounded-full border', config.bgColor, config.color)}>
                              {config.label}
                            </span>
                            <span>
                              {key === 'PUBLISHED' && 'Official published fares from airline'}
                              {key === 'LIVE_QUOTED' && 'Real-time quoted fares from booking engine'}
                              {key === 'HISTORICAL' && 'Historical average fares from past bookings'}
                              {key === 'ESTIMATED' && 'Estimated fares based on historical patterns'}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3">
                        <Link to="/data-sources" className="text-sky-400 hover:underline">
                          View full data sources methodology →
                        </Link>
                      </p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}