import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Plane, MapPin, Clock, Calendar, Building2, Search, Filter, ArrowLeft, RefreshCw,
  ChevronRight, Info, AlertTriangle, CheckCircle, XCircle, Loader2, Star, Target,
  Zap, Sun, Moon, Cloud, Droplets, Wind, Thermometer, Compass, Navigation, Home,
  Briefcase, Coffee, Wifi, Building as Restroom, Maximize2 as Elevator, Maximize2 as Stairs, Car, Bus, Bike, Activity, ArrowDown, ArrowUp, Timer, AlertOctagon, Eye, Download, Share2, FileText,
  QrCode, Ticket, Tag, Percent, DollarSign, TrendingUp, TrendingDown, BarChart2,
  LineChart, Calendar as CalendarIcon, ExternalLink, Shield, User, Settings,
  MoreVertical, EyeOff, Copy, Grid, List, Heart, Bell, Bookmark, BookmarkCheck,
  Trash2, Edit, Plus, Minus, X, Check, HelpCircle, MessageSquare, Phone, Mail,
  Building, RotateCcw, Check as CheckIcon, X as XIcon, Clock as ClockIcon,
  MapPin as MapPinIcon, UserCheck, UserPlus, Settings as SettingsIcon,
  MoreVertical as MoreVerticalIcon, FileText as FileTextIcon, QrCode as QrCodeIcon,
  Ticket as TicketIcon, Tag as TagIcon, Route,
} from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';

interface Aircraft {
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

export function FleetInfoPage() {
  const [filterStatus, setFilterStatus] = React.useState<string>('all');
  const [filterType, setFilterType] = React.useState<string>('all');

  const { data: fleet, isLoading, refetch } = useQuery<Aircraft[]>({
    queryKey: ['fleet', filterStatus, filterType],
    queryFn: () => api.fleet.list({ status: filterStatus, type: filterType }),
    staleTime: 300000,
  });

  const aircraft = fleet || [];
  const filtered = aircraft.filter(a => {
    if (filterStatus !== 'all' && a.status !== filterStatus) return false;
    if (filterType !== 'all' && a.type !== filterType) return false;
    return true;
  });

  const types = [...new Set(aircraft.map(a => a.type))];

  if (isLoading && !fleet) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading Fleet Information...</h3>
        </div>
      </div>
    );
  }

  const statusConfig: Record<string, { label: string; color: string; bgColor: string }> = {
    active: { label: 'Active', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20' },
    maintenance: { label: 'Maintenance', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20' },
    retired: { label: 'Retired', color: 'text-slate-400', bgColor: 'bg-slate-500/10 border-slate-500/20' },
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <h1 className="text-lg font-semibold text-white">Fleet Information</h1>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RefreshCw className="w-4 h-4" />} disabled={isLoading}>Refresh</Button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Stats */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                    <Plane className="w-6 h-6 text-sky-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Total Aircraft</p>
                    <p className="text-2xl font-bold text-white">{aircraft.length}</p>
                  </div>
                </div>
              </Card>
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Active</p>
                    <p className="text-2xl font-bold text-emerald-400">{aircraft.filter(a => a.status === 'active').length}</p>
                  </div>
                </div>
              </Card>
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                    <Settings className="w-6 h-6 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Maintenance</p>
                    <p className="text-2xl font-bold text-amber-400">{aircraft.filter(a => a.status === 'maintenance').length}</p>
                  </div>
                </div>
              </Card>
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
                    <User className="w-6 h-6 text-violet-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Total Capacity</p>
                    <p className="text-2xl font-bold text-violet-400">{aircraft.reduce((a, c) => a + c.capacity, 0)}</p>
                  </div>
                </div>
              </Card>
            </div>
          </motion.div>

          {/* Filters */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-6">
            <Card variant="outlined" padding="md" className="bg-slate-900/30 border-slate-800/50">
              <div className="flex flex-col sm:flex-row gap-4">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-40">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700">
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="retired">Retired</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-40">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700">
                    <SelectItem value="all">All Types</SelectItem>
                    {types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </Card>
          </motion.div>

          {/* Fleet Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((aircraft, index) => {
              const status = statusConfig[aircraft.status];
              return (
                <motion.div
                  key={aircraft.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * index }}
                >
                  <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 h-full">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                          <Plane className="w-6 h-6 text-sky-400" />
                        </div>
                        <div>
                          <h3 className="font-bold text-white">{aircraft.type}</h3>
                          <p className="text-xs text-slate-400">{aircraft.registration}</p>
                        </div>
                      </div>
                      <span className={clsx('px-2 py-1 text-xs font-medium rounded-full border', status.bgColor, status.color)}>
                        {status.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                        <p className="text-xs text-slate-400">Capacity</p>
                        <p className="font-medium text-white">{aircraft.capacity} seats</p>
                      </div>
                      <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                        <p className="text-xs text-slate-400">Range</p>
                        <p className="font-medium text-white">{aircraft.range_km.toLocaleString()} km</p>
                      </div>
                      <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                        <p className="text-xs text-slate-400">Speed</p>
                        <p className="font-medium text-white">{aircraft.cruise_speed_kmh} km/h</p>
                      </div>
                      <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                        <p className="text-xs text-slate-400">Flight Hours</p>
                        <p className="font-medium text-white">{aircraft.total_flight_hours.toLocaleString()}h</p>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      <p className="text-xs text-slate-400">Cabin Classes</p>
                      <div className="flex flex-wrap gap-1">
                        {aircraft.cabin_classes.map(c => (
                          <span key={c.class} className="px-2 py-1 text-xs bg-slate-800/50 rounded-full text-slate-300 border border-slate-700/50">
                            {c.class}: {c.seats}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      <p className="text-xs text-slate-400">Amenities</p>
                      <div className="flex flex-wrap gap-1">
                        {aircraft.amenities.map(a => (
                          <span key={a} className="px-2 py-1 text-xs bg-sky-500/10 text-sky-400 border border-sky-500/20 rounded-full">{a}</span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800/50 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Last Maintenance</span>
                        <span className="text-slate-300">{aircraft.last_maintenance}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Next Maintenance</span>
                        <span className="text-slate-300">{aircraft.next_maintenance}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Year Built</span>
                        <span className="text-slate-300">{aircraft.year_manufactured}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Manufacturer</span>
                        <span className="text-slate-300">{aircraft.manufacturer} {aircraft.model}</span>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50 text-center">
              <Plane className="w-16 h-16 mx-auto text-slate-600 mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No Aircraft Found</h3>
              <p className="text-slate-400">Try adjusting your filters.</p>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}