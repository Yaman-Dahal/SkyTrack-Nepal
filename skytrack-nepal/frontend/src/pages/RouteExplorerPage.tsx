import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Plane, MapPin, Clock, Calendar, Route as RouteIcon, Globe, Building2, Search, Filter,
  ArrowLeft, RefreshCw, ChevronRight, Info, AlertTriangle, CheckCircle, XCircle,
  Loader2, Star, Target, Zap, Sun, Moon, Cloud, Droplets, Wind, Thermometer,
  Compass, Navigation, Home, Briefcase, Coffee, Wifi,
  Car, Bus, Bike, ArrowDown, ArrowUp, Timer, AlertOctagon, Eye, Download,
  Share2, FileText, QrCode, Ticket, Tag, Percent, DollarSign, TrendingUp,
  TrendingDown, BarChart2, LineChart, Calendar as CalendarIcon, ExternalLink,
  Shield, User, Settings, MoreVertical, EyeOff, Copy, Grid, List, Heart, Bell,
  Bookmark, BookmarkCheck, Trash2, Edit, Plus, Minus, X, Check, HelpCircle,
  MessageSquare, Phone, Mail, Building, RotateCcw, Check as CheckIcon,
  X as XIcon, Clock as ClockIcon, MapPin as MapPinIcon, UserCheck, UserPlus,
  Settings as SettingsIcon, MoreVertical as MoreVerticalIcon, FileText as FileTextIcon,
  QrCode as QrCodeIcon, Ticket as TicketIcon, Tag as TagIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';

interface Route {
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

export function RouteExplorerPage() {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterAirline, setFilterAirline] = React.useState('all');
  const [sortBy, setSortBy] = React.useState<'distance' | 'duration' | 'fare' | 'frequency'>('distance');

  const { data: routes, isLoading, refetch } = useQuery<Route[]>({
    queryKey: ['routes', searchQuery, filterAirline, sortBy],
    queryFn: () => api.routes.list({ search: searchQuery, airline: filterAirline, sort: sortBy }),
    staleTime: 300000,
  });

  const allRoutes = routes || [];
  const filteredRoutes = allRoutes.filter(r => {
    if (searchQuery && !r.origin_city.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !r.destination_city.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !r.origin.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !r.destination.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterAirline !== 'all' && !r.airlines.includes(filterAirline)) return false;
    return true;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
  };

  const formatDuration = (min: number) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  if (isLoading && !routes) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading Routes...</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <h1 className="text-lg font-semibold text-white">Route Explorer</h1>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RefreshCw className="w-4 h-4" />} disabled={isLoading}>Refresh</Button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Filters */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
            <Card variant="outlined" padding="md" className="bg-slate-900/30 border-slate-800/50">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    placeholder="Search routes by city or airport..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-10 bg-slate-800/50 border-slate-700/50"
                  />
                </div>
                <Select value={filterAirline} onValueChange={setFilterAirline}>
                  <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-40">
                    <SelectValue placeholder="All Airlines" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700">
                    <SelectItem value="all">All Airlines</SelectItem>
                    <SelectItem value="U4">Buddha Air</SelectItem>
                    <SelectItem value="YT">Yeti Airlines</SelectItem>
                    <SelectItem value="S2">Shree Airlines</SelectItem>
                    <SelectItem value="RA">Nepal Airlines</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={(value) => setSortBy(value as typeof sortBy)}>
                  <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-40">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700">
                    <SelectItem value="distance">Distance</SelectItem>
                    <SelectItem value="duration">Duration</SelectItem>
                    <SelectItem value="fare">Fare</SelectItem>
                    <SelectItem value="frequency">Frequency</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </Card>
          </motion.div>

          {/* Route Stats */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                    <RouteIcon className="w-6 h-6 text-sky-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Total Routes</p>
                    <p className="text-2xl font-bold text-white">{allRoutes.length}</p>
                  </div>
                </div>
              </Card>
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Airports</p>
                    <p className="text-2xl font-bold text-emerald-400">{new Set(allRoutes.flatMap(r => [r.origin, r.destination])).size}</p>
                  </div>
                </div>
              </Card>
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                    <Plane className="w-6 h-6 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Airlines</p>
                    <p className="text-2xl font-bold text-amber-400">{new Set(allRoutes.flatMap(r => r.airlines)).size}</p>
                  </div>
                </div>
              </Card>
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-violet-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Avg Fare</p>
                    <p className="text-xl font-bold text-violet-400">{formatCurrency(allRoutes.reduce((a, r) => a + r.avg_fare, 0) / (allRoutes.length || 1))}</p>
                  </div>
                </div>
              </Card>
            </div>
          </motion.div>

          {/* Routes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRoutes.map((route, index) => (
              <motion.div
                key={route.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * index }}
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 h-full hover:border-sky-500/50 transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center">
                        <RouteIcon className="w-5 h-5 text-sky-400" />
                      </div>
                      <div>
                        <h3 className="font-bold text-white">{route.origin} → {route.destination}</h3>
                        <p className="text-xs text-slate-400">{route.origin_city} → {route.destination_city}</p>
                      </div>
                    </div>
                    {route.popular && (
                      <span className="px-2 py-0.5 text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full flex items-center gap-1">
                        <Star className="w-3 h-3" /> Popular
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                      <p className="text-xs text-slate-400">Distance</p>
                      <p className="font-medium text-white">{route.distance_km} km</p>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                      <p className="text-xs text-slate-400">Duration</p>
                      <p className="font-medium text-white">{formatDuration(route.duration_min)}</p>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                      <p className="text-xs text-slate-400">Avg Fare</p>
                      <p className="font-medium text-amber-400">{formatCurrency(route.avg_fare)}</p>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                      <p className="text-xs text-slate-400">On-Time</p>
                      <p className="font-medium text-emerald-400">{route.on_time_rate}%</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-4">
                    {route.airlines.map(a => (
                      <span key={a} className="px-2 py-1 text-xs bg-sky-500/10 text-sky-400 border border-sky-500/20 rounded-full">{a}</span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-800/50">
                    <span className="text-xs text-slate-400">{route.frequency}</span>
                    <Link to={`/search?origin=${route.origin}&destination=${route.destination}`}>
                      <Button variant="ghost" size="sm" icon={<Plane className="w-3 h-3" />}>Search Flights</Button>
                    </Link>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          {filteredRoutes.length === 0 && (
            <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50 text-center">
              <RouteIcon className="w-16 h-16 mx-auto text-slate-600 mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No Routes Found</h3>
              <p className="text-slate-400">Try adjusting your search or filters.</p>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}