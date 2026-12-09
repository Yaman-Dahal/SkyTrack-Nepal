import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart2,
  LineChart,
  TrendingUp,
  TrendingDown,
  Plane,
  Clock,
  Calendar,
  DollarSign,
  MapPin,
  Building2,
  PieChart,
  Filter,
  Loader2,
  Download,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  Minus,
  Star,
  Target,
  Zap,
  Globe,
  Route,
  Timer,
  CheckCircle,
  AlertTriangle,
  Info,
  Settings,
  User,
  Search,
  MoreVertical,
  Share2,
  Eye,
  EyeOff,
  Plus,
  X,
  Check,
  HelpCircle,
  ExternalLink,
  Lock,
  CreditCard,
  Mail,
  Phone,
  Building,
  MapPin as MapPinIcon,
  ArrowLeft,
  RotateCcw,
  Check as CheckIcon,
  X as XIcon,
  Timer as TimerIcon,
  AlertOctagon,
  Car,
  Bus,
  Bike,
  Activity,
  Navigation,
  Home,
  Briefcase,
  Coffee,
  Wifi,
  Maximize2 as Elevator,
  Stars,
  ArrowDown as ArrowDownIcon,
  ArrowUp as ArrowUpIcon,
  Sun,
  Moon,
  Cloud,
  Droplets,
  Wind,
  Thermometer,
  Compass,
  Flag,
  Circle,
  Square,
  Triangle,
  Diamond,
  Hexagon,
  Bookmark,
  BookmarkCheck,
  Bell,
  BellOff,
  Trash2,
  Edit,
  Filter as FilterIcon,
  SortAsc,
  SortDesc,
  Archive,
  Clock as ClockIcon,
  UserCheck,
  UserPlus,
  Settings as SettingsIcon,
  MoreVertical as MoreVerticalIcon,
  FileText,
  QrCode,
  Ticket,
  Tag,
  Percent,
  Share2 as ShareIcon,
} from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart as RechartsLineChart,
  Line,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Area,
  AreaChart,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';

interface RouteAnalytics {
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

interface AirlinePerformance {
  airline_code: string;
  airline_name: string;
  total_flights: number;
  on_time_percentage: number;
  avg_delay_minutes: number;
  cancellation_rate: number;
  avg_fare: number;
  customer_rating: number;
}

interface PriceTrend {
  date: string;
  avg_price: number;
  min_price: number;
  max_price: number;
  booking_count: number;
}

interface PunctualityData {
  month: string;
  on_time: number;
  delayed: number;
  cancelled: number;
}

interface FleetUtilization {
  aircraft_type: string;
  total_aircraft: number;
  active_aircraft: number;
  avg_flight_hours: number;
  utilization_percentage: number;
  routes: string[];
}

interface AnalyticsData {
  routes: RouteAnalytics[];
  airlines: AirlinePerformance[];
  price_trends: PriceTrend[];
  punctuality: PunctualityData[];
  fleet: FleetUtilization[];
  summary: {
    total_flights_tracked: number;
    avg_on_time_rate: number;
    avg_fare: number;
    total_passengers: number;
    total_routes: number;
    active_airlines: number;
  };
}

const COLORS = ['#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#84cc16'];

export function AnalyticsPage() {
  const [activeTab, setActiveTab] = React.useState<'overview' | 'routes' | 'airlines' | 'prices' | 'punctuality' | 'fleet'>('overview');
  const [timeRange, setTimeRange] = React.useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const selectedRoute = 'all';
  const selectedAirline = 'all';

  const { data: analyticsData, isLoading, refetch } = useQuery<AnalyticsData>({
    queryKey: ['analytics', timeRange, selectedRoute, selectedAirline],
    queryFn: () => api.analytics.getDashboard({ time_range: timeRange, route: selectedRoute, airline: selectedAirline }),
    staleTime: 300000,
  });

  const routes = analyticsData?.routes || [];
  const airlines = analyticsData?.airlines || [];
  const priceTrends = analyticsData?.price_trends || [];
  const punctuality = analyticsData?.punctuality || [];
  const fleet = analyticsData?.fleet || [];
  const summary = analyticsData?.summary || {
    total_flights_tracked: 0,
    avg_on_time_rate: 0,
    avg_fare: 0,
    total_passengers: 0,
    total_routes: 0,
    active_airlines: 0,
  };

  const formatCurrency = (amount: number, currency = 'NPR') => {
    return new Intl.NumberFormat('en-NP', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
  };

  if (isLoading && !analyticsData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading Analytics...</h3>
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
            <h1 className="text-lg font-semibold text-white">Analytics Dashboard</h1>

            <div className="flex items-center gap-2">
              <Select value={timeRange} onValueChange={(value) => setTimeRange(value as typeof timeRange)}>
                <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="7d">Last 7 Days</SelectItem>
                  <SelectItem value="30d">Last 30 Days</SelectItem>
                  <SelectItem value="90d">Last 90 Days</SelectItem>
                  <SelectItem value="1y">Last Year</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RefreshCw className="w-4 h-4" />} disabled={isLoading}>
                Refresh
              </Button>
              <Button variant="outline" size="sm" icon={<Download className="w-4 h-4" />}>
                Export
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Summary Cards */}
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
                    <p className="text-sm text-slate-400">Flights Tracked</p>
                    <p className="text-2xl font-bold text-white">{summary.total_flights_tracked.toLocaleString()}</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">On-Time Rate</p>
                    <p className="text-2xl font-bold text-emerald-400">{summary.avg_on_time_rate}%</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Avg Fare</p>
                    <p className="text-xl font-bold text-amber-400">{formatCurrency(summary.avg_fare)}</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
                    <User className="w-6 h-6 text-violet-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Passengers</p>
                    <p className="text-2xl font-bold text-violet-400">{summary.total_passengers.toLocaleString()}</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center">
                    <Route className="w-6 h-6 text-rose-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Active Routes</p>
                    <p className="text-2xl font-bold text-rose-400">{summary.total_routes}</p>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Airlines</p>
                    <p className="text-2xl font-bold text-indigo-400">{summary.active_airlines}</p>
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
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as typeof activeTab)} className="w-full">
              <TabsList className="grid w-full grid-cols-6 bg-slate-900/30 border border-slate-800/50 rounded-xl p-1">
                <TabsTrigger value="overview" className="flex items-center justify-center gap-2">
                  <BarChart2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Overview</span>
                </TabsTrigger>
                <TabsTrigger value="routes" className="flex items-center justify-center gap-2">
                  <Route className="w-4 h-4" />
                  <span className="hidden sm:inline">Routes</span>
                </TabsTrigger>
                <TabsTrigger value="airlines" className="flex items-center justify-center gap-2">
                  <Building2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Airlines</span>
                </TabsTrigger>
                <TabsTrigger value="prices" className="flex items-center justify-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  <span className="hidden sm:inline">Prices</span>
                </TabsTrigger>
                <TabsTrigger value="punctuality" className="flex items-center justify-center gap-2">
                  <Timer className="w-4 h-4" />
                  <span className="hidden sm:inline">Punctuality</span>
                </TabsTrigger>
                <TabsTrigger value="fleet" className="flex items-center justify-center gap-2">
                  <Plane className="w-4 h-4" />
                  <span className="hidden sm:inline">Fleet</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </motion.div>

          <AnimatePresence mode="wait">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Price Trend */}
                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <CardHeader>
                      <CardTitle className="text-white">Price Trends</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={priceTrends}>
                            <defs>
                              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                              labelStyle={{ color: '#f8fafc' }}
                            />
                            <Area type="monotone" dataKey="avg_price" stroke="#0ea5e9" fillOpacity={1} fill="url(#colorPrice)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Punctuality Overview */}
                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <CardHeader>
                      <CardTitle className="text-white">Punctuality Overview</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsBarChart data={punctuality}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                              labelStyle={{ color: '#f8fafc' }}
                            />
                            <Legend />
                            <Bar dataKey="on_time" stackId="a" fill="#10b981" name="On Time" />
                            <Bar dataKey="delayed" stackId="a" fill="#f59e0b" name="Delayed" />
                            <Bar dataKey="cancelled" stackId="a" fill="#ef4444" name="Cancelled" />
                          </RechartsBarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Top Routes */}
                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <CardHeader>
                      <CardTitle className="text-white">Top Routes by Volume</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {routes.slice(0, 5).map((route, index) => (
                          <div key={route.route} className="flex items-center gap-4">
                            <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-400 font-bold text-sm">
                              {index + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="font-medium text-white">{route.origin} → {route.destination}</p>
                                <p className="text-sm text-slate-400">{route.total_flights} flights</p>
                              </div>
                              <div className="w-full h-2 bg-slate-800 rounded-full mt-2 overflow-hidden">
                                <div
                                  className="h-full bg-sky-500 rounded-full"
                                  style={{ width: `${(route.total_flights / (routes[0]?.total_flights || 1)) * 100}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Airline Performance */}
                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <CardHeader>
                      <CardTitle className="text-white">Airline Performance</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {airlines.slice(0, 5).map((airline) => (
                          <div key={airline.airline_code} className="flex items-center gap-4 p-3 bg-slate-800/50 rounded-xl">
                            <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center">
                              <Building2 className="w-5 h-5 text-sky-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-white">{airline.airline_name}</p>
                              <div className="flex items-center gap-4 mt-1 text-sm text-slate-400">
                                <span>{airline.total_flights} flights</span>
                                <span className={clsx('flex items-center gap-1',
                                  airline.on_time_percentage >= 80 ? 'text-emerald-400' : 'text-amber-400'
                                )}>
                                  {airline.on_time_percentage}% on-time
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-medium text-white">{airline.customer_rating}/5</p>
                              <p className="text-xs text-slate-400">Rating</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            )}

            {/* Routes Tab */}
            {activeTab === 'routes' && (
              <motion.div
                key="routes"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card variant="elevated" padding="none" className="bg-slate-900/60 border-slate-800/50 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-slate-800/50">
                          <th className="text-left p-4 text-sm font-medium text-slate-400">Route</th>
                          <th className="text-left p-4 text-sm font-medium text-slate-400">Flights</th>
                          <th className="text-left p-4 text-sm font-medium text-slate-400">On-Time %</th>
                          <th className="text-left p-4 text-sm font-medium text-slate-400">Avg Delay</th>
                          <th className="text-left p-4 text-sm font-medium text-slate-400">Avg Fare</th>
                          <th className="text-left p-4 text-sm font-medium text-slate-400">Fare Range</th>
                          <th className="text-left p-4 text-sm font-medium text-slate-400">Peak Hours</th>
                        </tr>
                      </thead>
                      <tbody>
                        {routes.map((route, index) => (
                          <tr key={route.route} className={clsx('border-t border-slate-800/50', index % 2 === 0 ? 'bg-slate-900/30' : '')}>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-sky-400" />
                                <span className="font-medium text-white">{route.origin} → {route.destination}</span>
                              </div>
                            </td>
                            <td className="p-4 text-slate-300">{route.total_flights}</td>
                            <td className="p-4">
                              <span className={clsx('font-medium',
                                route.on_time_percentage >= 85 ? 'text-emerald-400' :
                                route.on_time_percentage >= 70 ? 'text-amber-400' : 'text-red-400'
                              )}>
                                {route.on_time_percentage}%
                              </span>
                            </td>
                            <td className="p-4 text-slate-300">{route.avg_delay_minutes} min</td>
                            <td className="p-4 text-slate-300">{formatCurrency(route.avg_fare)}</td>
                            <td className="p-4 text-slate-300">{formatCurrency(route.min_fare)} - {formatCurrency(route.max_fare)}</td>
                            <td className="p-4 text-slate-300">{route.peak_hours.join(', ') || 'N/A'}:00</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </motion.div>
            )}

            {/* Airlines Tab */}
            {activeTab === 'airlines' && (
              <motion.div
                key="airlines"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {airlines.map((airline, index) => (
                    <motion.div
                      key={airline.airline_code}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * index }}
                    >
                      <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 h-full">
                        <div className="flex items-center gap-4 mb-4">
                          <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                            <Building2 className="w-6 h-6 text-sky-400" />
                          </div>
                          <div>
                            <h3 className="font-bold text-white">{airline.airline_name}</h3>
                            <p className="text-sm text-slate-400">{airline.airline_code}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-slate-800/50 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-400">Flights</p>
                            <p className="text-lg font-bold text-white">{airline.total_flights}</p>
                          </div>
                          <div className="bg-slate-800/50 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-400">On-Time</p>
                            <p className={clsx('text-lg font-bold', airline.on_time_percentage >= 80 ? 'text-emerald-400' : 'text-amber-400')}>
                              {airline.on_time_percentage}%
                            </p>
                          </div>
                          <div className="bg-slate-800/50 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-400">Avg Delay</p>
                            <p className="text-lg font-bold text-amber-400">{airline.avg_delay_minutes}m</p>
                          </div>
                          <div className="bg-slate-800/50 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-400">Rating</p>
                            <p className="text-lg font-bold text-violet-400">{airline.customer_rating}/5</p>
                          </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-800/50">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-400">Cancellation Rate</span>
                            <span className={clsx('font-medium', airline.cancellation_rate > 3 ? 'text-red-400' : 'text-emerald-400')}>
                              {airline.cancellation_rate}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-sm mt-2">
                            <span className="text-slate-400">Avg Fare</span>
                            <span className="font-medium text-white">{formatCurrency(airline.avg_fare)}</span>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Prices Tab */}
            {activeTab === 'prices' && (
              <motion.div
                key="prices"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <CardHeader>
                    <CardTitle className="text-white">Price Trends Over Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsLineChart data={priceTrends}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                          <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                          <YAxis stroke="#94a3b8" fontSize={12} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                            labelStyle={{ color: '#f8fafc' }}
                          />
                          <Legend />
                          <Line type="monotone" dataKey="avg_price" stroke="#0ea5e9" name="Avg Price" strokeWidth={2} />
                          <Line type="monotone" dataKey="min_price" stroke="#10b981" name="Min Price" strokeWidth={2} />
                          <Line type="monotone" dataKey="max_price" stroke="#ef4444" name="Max Price" strokeWidth={2} />
                        </RechartsLineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <CardHeader>
                      <CardTitle className="text-white">Booking Volume</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsBarChart data={priceTrends}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                              labelStyle={{ color: '#f8fafc' }}
                            />
                            <Bar dataKey="booking_count" fill="#8b5cf6" name="Bookings" />
                          </RechartsBarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                    <CardHeader>
                      <CardTitle className="text-white">Price Distribution by Route</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {routes.map((route) => (
                          <div key={route.route} className="flex items-center gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <p className="text-sm font-medium text-white">{route.origin} → {route.destination}</p>
                                <p className="text-sm text-slate-400">{formatCurrency(route.avg_fare)}</p>
                              </div>
                              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-emerald-500 to-sky-500 rounded-full"
                                  style={{ width: `${Math.min(100, (route.avg_fare / (routes.reduce((a, b) => Math.max(a, b.avg_fare), 0) || 1)) * 100)}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            )}

            {/* Punctuality Tab */}
            {activeTab === 'punctuality' && (
              <motion.div
                key="punctuality"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <CardHeader>
                    <CardTitle className="text-white">Monthly Punctuality Trends</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={punctuality}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                          <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                          <YAxis stroke="#94a3b8" fontSize={12} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                            labelStyle={{ color: '#f8fafc' }}
                          />
                          <Legend />
                          <Bar dataKey="on_time" stackId="a" fill="#10b981" name="On Time" />
                          <Bar dataKey="delayed" stackId="a" fill="#f59e0b" name="Delayed" />
                          <Bar dataKey="cancelled" stackId="a" fill="#ef4444" name="Cancelled" />
                        </RechartsBarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Fleet Tab */}
            {activeTab === 'fleet' && (
              <motion.div
                key="fleet"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {fleet.map((item, index) => (
                    <motion.div
                      key={item.aircraft_type}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * index }}
                    >
                      <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 h-full">
                        <div className="flex items-center gap-4 mb-4">
                          <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                            <Plane className="w-6 h-6 text-sky-400" />
                          </div>
                          <div>
                            <h3 className="font-bold text-white">{item.aircraft_type}</h3>
                            <p className="text-sm text-slate-400">{item.active_aircraft}/{item.total_aircraft} active</p>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm text-slate-400">Utilization</span>
                              <span className="text-sm font-medium text-white">{item.utilization_percentage}%</span>
                            </div>
                            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-sky-500 rounded-full"
                                style={{ width: `${item.utilization_percentage}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm text-slate-400">Avg Flight Hours</span>
                              <span className="text-sm font-medium text-white">{item.avg_flight_hours}h</span>
                            </div>
                            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${Math.min(100, (item.avg_flight_hours / 12) * 100)}%` }}
                              />
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-800/50">
                            <p className="text-xs text-slate-400 mb-2">Operated Routes</p>
                            <div className="flex flex-wrap gap-1">
                              {item.routes.map(route => (
                                <span key={route} className="px-2 py-1 text-xs bg-slate-800/50 rounded-full text-slate-300 border border-slate-700/50">
                                  {route}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}