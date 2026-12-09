import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Database, Globe, Shield, CheckCircle, AlertTriangle, Info, Clock, Plane,
  MapPin, DollarSign, Calendar, Building2, User, Settings, Search, Filter,
  ArrowLeft, RefreshCw, ChevronRight, Eye, Download, Share2, FileText,
  QrCode, Ticket, Tag, Percent, TrendingUp, TrendingDown, BarChart2, LineChart,
  Calendar as CalendarIcon, ExternalLink, Lock, CreditCard, HelpCircle,
  MessageSquare, Phone, Mail, Building as MapPinAlt, RotateCcw, Check, X, Timer,
  AlertOctagon, Car, Bus, Bike, Activity, Navigation, Home, Briefcase, Coffee, Loader2,
  Wifi, Building as Restroom, Maximize2 as Elevator, Maximize2 as Stairs, ArrowDown, ArrowUp, Zap, Sun, Moon, Cloud,
  Droplets, Wind, Thermometer, Compass, Route, Flag, Target, Circle, Square,
  Triangle, Diamond, Hexagon, Bookmark, BookmarkCheck, Bell, BellOff, Trash2,
  Edit, Plus, Minus, Grid, List, EyeOff, Copy, MoreVertical, Star, Tag as TagIcon,
} from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';

interface DataSource {
  id: string;
  name: string;
  type: 'live' | 'scheduled' | 'estimated' | 'historical' | 'demo' | 'unavailable';
  description: string;
  provider: string;
  last_updated: string;
  update_frequency: string;
  data_points: number;
  reliability_score: number;
  endpoints: string[];
  fields: string[];
  example: Record<string, unknown>;
  limitations: string[];
  usage: string[];
}

const sourceTypeConfig: Record<string, { label: string; color: string; bgColor: string; icon: React.ReactNode; description: string }> = {
  live: { label: 'LIVE', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20', icon: <CheckCircle className="w-4 h-4" />, description: 'Real-time data from official sources' },
  scheduled: { label: 'SCHEDULED', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20', icon: <Clock className="w-4 h-4" />, description: 'Published schedules and timetables' },
  estimated: { label: 'ESTIMATED', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20', icon: <AlertTriangle className="w-4 h-4" />, description: 'Calculated or predicted values' },
  historical: { label: 'HISTORICAL', color: 'text-violet-400', bgColor: 'bg-violet-500/10 border-violet-500/20', icon: <Database className="w-4 h-4" />, description: 'Past data for reference' },
  demo: { label: 'DEMO', color: 'text-pink-400', bgColor: 'bg-pink-500/10 border-pink-500/20', icon: <Info className="w-4 h-4" />, description: 'Demonstration data for development' },
  unavailable: { label: 'UNAVAILABLE', color: 'text-red-400', bgColor: 'bg-red-500/10 border-red-500/20', icon: <X className="w-4 h-4" />, description: 'Data not available from any source' },
};

export function DataSourcesPage() {
  const [selectedSource, setSelectedSource] = React.useState<string | null>(null);
  const [filterType, setFilterType] = React.useState<string>('all');

  const { data: sources, isLoading, refetch } = useQuery<DataSource[]>({
    queryKey: ['data-sources'],
    queryFn: () => api.dataSources.list(),
    staleTime: 600000,
  });

  const allSources = sources || [];
  const filteredSources = filterType === 'all'
    ? allSources
    : allSources.filter(s => s.type === filterType);

  if (isLoading && !sources) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading Data Sources...</h3>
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
              <Link to="/"><Button variant="ghost" size="sm" icon={<ArrowLeft className="w-4 h-4" />}>Back</Button></Link>
              <h1 className="text-lg font-semibold text-white">Data Sources & Transparency</h1>
            </div>
            <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RefreshCw className="w-4 h-4" />} disabled={isLoading}>
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Hero */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-sky-500/10 flex items-center justify-center">
                    <Database className="w-8 h-8 text-sky-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">Data Transparency</h2>
                    <p className="text-slate-400 max-w-2xl mt-2">
                      Every data point in SKYTRACK NEPAL is classified by its source. We never fabricate prices, locations, or availability.
                      Learn about our data sources, update frequencies, and reliability scores.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-white">{allSources.length}</p>
                    <p className="text-sm text-slate-400">Data Sources</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-emerald-400">
                      {allSources.filter(s => s.type === 'live').length}
                    </p>
                    <p className="text-sm text-slate-400">Live Sources</p>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Source Type Legend */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-6">
            <Card variant="outlined" padding="md" className="bg-slate-900/30 border-slate-800/50">
              <h3 className="text-sm font-medium text-slate-300 mb-3">Data Source Classification</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {Object.entries(sourceTypeConfig).map(([key, config]) => (
                  <div key={key} className={clsx('flex items-center gap-2 px-3 py-2 rounded-lg border', config.bgColor)}>
                    <span className={config.color}>{config.icon}</span>
                    <div>
                      <p className={clsx('text-xs font-bold', config.color)}>{config.label}</p>
                      <p className="text-xs text-slate-500">{config.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>

          {/* Filters */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mb-6">
            <Card variant="outlined" padding="md" className="bg-slate-900/30 border-slate-800/50">
              <div className="flex flex-col sm:flex-row gap-4">
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-40">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700">
                    <SelectItem value="all">All Types</SelectItem>
                    {Object.entries(sourceTypeConfig).map(([key, config]) => (
                      <SelectItem key={key} value={key}>{config.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </Card>
          </motion.div>

          {/* Source List */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Source Cards */}
            <div className="lg:col-span-2 space-y-4">
              {filteredSources.map((source, index) => {
                const config = sourceTypeConfig[source.type];
                const isSelected = selectedSource === source.id;

                return (
                  <motion.div
                    key={source.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * index }}
                  >
                    <Card
                      variant={isSelected ? 'elevated' : 'outlined'}
                      padding="lg"
                      className={clsx(
                        'bg-slate-900/60 transition-all cursor-pointer',
                        isSelected ? 'border-sky-500/50 bg-sky-500/5' : 'border-slate-700/50 hover:border-sky-500/30'
                      )}
                      onClick={() => setSelectedSource(isSelected ? null : source.id)}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={clsx('w-12 h-12 rounded-xl flex items-center justify-center', config.bgColor)}>
                            {config.icon}
                          </div>
                          <div>
                            <h3 className="font-bold text-white">{source.name}</h3>
                            <p className="text-sm text-slate-400">{source.provider}</p>
                          </div>
                        </div>
                        <span className={clsx('px-2 py-1 text-xs font-bold rounded-full border', config.bgColor, config.color)}>
                          {config.label}
                        </span>
                      </div>

                      <p className="text-sm text-slate-400 mb-4">{source.description}</p>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                          <p className="text-xs text-slate-400">Update Freq</p>
                          <p className="text-sm font-medium text-white">{source.update_frequency}</p>
                        </div>
                        <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                          <p className="text-xs text-slate-400">Data Points</p>
                          <p className="text-sm font-medium text-white">{source.data_points.toLocaleString()}</p>
                        </div>
                        <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                          <p className="text-xs text-slate-400">Reliability</p>
                          <p className={clsx('text-sm font-medium',
                            source.reliability_score >= 90 ? 'text-emerald-400' :
                            source.reliability_score >= 70 ? 'text-amber-400' : 'text-red-400'
                          )}>{source.reliability_score}%</p>
                        </div>
                        <div className="bg-slate-800/50 rounded-lg p-2 text-center">
                          <p className="text-xs text-slate-400">Last Updated</p>
                          <p className="text-sm font-medium text-white">{source.last_updated}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1 mb-3">
                        {source.fields.slice(0, 6).map(field => (
                          <span key={field} className="px-2 py-1 text-xs bg-slate-800/50 rounded-full text-slate-300 border border-slate-700/50">
                            {field}
                          </span>
                        ))}
                        {source.fields.length > 6 && (
                          <span className="px-2 py-1 text-xs text-slate-500">+{source.fields.length - 6} more</span>
                        )}
                      </div>

                      {isSelected && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="mt-4 pt-4 border-t border-slate-800/50 space-y-4"
                        >
                          <div>
                            <h4 className="text-sm font-medium text-white mb-2">Endpoints</h4>
                            <div className="space-y-1">
                              {source.endpoints.map(ep => (
                                <div key={ep} className="flex items-center gap-2 text-sm text-slate-400">
                                  <Globe className="w-3 h-3 text-sky-400" />
                                  <code className="text-xs bg-slate-800/50 px-2 py-1 rounded">{ep}</code>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div>
                            <h4 className="text-sm font-medium text-white mb-2">Usage</h4>
                            <div className="flex flex-wrap gap-2">
                              {source.usage.map(u => (
                                <span key={u} className="px-2 py-1 text-xs bg-sky-500/10 text-sky-400 border border-sky-500/20 rounded-full">{u}</span>
                              ))}
                            </div>
                          </div>

                          <div>
                            <h4 className="text-sm font-medium text-white mb-2">Limitations</h4>
                            <ul className="space-y-1">
                              {source.limitations.map((l, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-slate-400">
                                  <AlertTriangle className="w-3 h-3 text-amber-400 mt-0.5 flex-shrink-0" />
                                  {l}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <h4 className="text-sm font-medium text-white mb-2">Example Data</h4>
                            <pre className="bg-slate-950 rounded-lg p-3 text-xs text-slate-300 overflow-x-auto">
                              {JSON.stringify(source.example, null, 2)}
                            </pre>
                          </div>
                        </motion.div>
                      )}
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            {/* Sidebar - Principles */}
            <div className="space-y-4">
              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 sticky top-24">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-emerald-400" />
                    Data Principles
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { title: 'No Fabrication', desc: 'We never invent prices, locations, or availability. Every value is sourced or clearly marked as estimated.', icon: <Shield className="w-4 h-4 text-emerald-400" /> },
                      { title: 'Source Classification', desc: 'Every data item displays its source type (LIVE, SCHEDULED, ESTIMATED, HISTORICAL, DEMO, UNAVAILABLE).', icon: <Database className="w-4 h-4 text-sky-400" /> },
                      { title: 'No Payment Processing', desc: 'SKYTRACK does not process payments. All bookings redirect to official airline portals.', icon: <CreditCard className="w-4 h-4 text-amber-400" /> },
                      { title: 'Transparent Fares', desc: 'Fare sources are never mixed. Each fare is clearly labeled with its origin.', icon: <DollarSign className="w-4 h-4 text-violet-400" /> },
                      { title: 'Real-Time Updates', desc: 'Live data is refreshed at regular intervals. Stale data is clearly indicated.', icon: <RefreshCw className="w-4 h-4 text-rose-400" /> },
                      { title: 'Privacy First', desc: 'User data is encrypted and never shared with third parties without consent.', icon: <Lock className="w-4 h-4 text-indigo-400" /> },
                    ].map((principle, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-800/50 flex items-center justify-center flex-shrink-0">
                          {principle.icon}
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-white">{principle.title}</h4>
                          <p className="text-xs text-slate-400 mt-1">{principle.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-amber-400" />
                    FAQ
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { q: 'Where do flight prices come from?', a: 'Prices are sourced from airline published fares, live quotes, or historical data. Each is clearly labeled.' },
                      { q: 'Are prices guaranteed?', a: 'No. Prices may change before booking. Always verify on the airline\'s official site.' },
                      { q: 'Can I book directly on SKYTRACK?', a: 'No. We redirect you to the official airline booking portal. SKYTRACK does not process payments.' },
                      { q: 'How often is flight status updated?', a: 'Live tracking data updates every 30 seconds. Scheduled data is updated daily.' },
                      { q: 'What happens if data is unavailable?', a: 'We clearly mark it as UNAVAILABLE rather than showing estimated or fabricated data.' },
                    ].map((faq, i) => (
                      <div key={i} className="pt-3 border-t border-slate-800/50 first:border-0 first:pt-0">
                        <h4 className="text-sm font-medium text-white mb-1">{faq.q}</h4>
                        <p className="text-xs text-slate-400">{faq.a}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}