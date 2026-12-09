import React from 'react';
import { motion } from 'framer-motion';
import { useParams, Link } from 'react-router-dom';
import {
  Plane, Globe, Building2, Cloud, Droplets, Wind, 
  Navigation, Car, Bus, ArrowLeft, RefreshCw, 
  CheckCircle, XCircle, Loader2, Sun, 
  
  Eye, 
  
  
  Phone, Mail
  ,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/utils/api';
import { useQuery } from '@tanstack/react-query';

interface AirportInfo {
  code: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  terminals: string[];
  runways: { id: string; length_m: number; surface: string }[];
  facilities: string[];
  airlines: string[];
  transport: { type: string; name: string; description: string; price: string; duration: string }[];
  weather: { temp_c: number; condition: string; humidity: number; wind_kmh: number; visibility_km: number };
  stats: { total_flights: number; on_time_rate: number; avg_delay_min: number; passengers_annual: number };
  nearby_hotels: { name: string; distance_km: number; price_range: string }[];
  contact: { phone: string; email: string; website: string };
}

export function AirportInfoPage() {
  const { code } = useParams<{ code: string }>();

  const { data: airport, isLoading, refetch } = useQuery<AirportInfo>({
    queryKey: ['airport', code],
    queryFn: () => api.airports.get(code!),
    enabled: !!code,
    staleTime: 300000,
  });

  if (isLoading && !airport) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading Airport Info...</h3>
        </div>
      </div>
    );
  }

  if (!airport) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-16 h-16 mx-auto text-red-400 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Airport Not Found</h3>
          <p className="text-slate-400 mb-6">Airport code "{code}" not found.</p>
          <Link to="/"><Button variant="primary">Back to Home</Button></Link>
        </div>
      </div>
    );
  }

  const weatherIcons: Record<string, React.ReactNode> = {
    Clear: <Sun className="w-8 h-8 text-amber-400" />,
    Cloudy: <Cloud className="w-8 h-8 text-slate-400" />,
    Rainy: <Droplets className="w-8 h-8 text-sky-400" />,
    Foggy: <Cloud className="w-8 h-8 text-slate-500" />,
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/"><Button variant="ghost" size="sm" icon={<ArrowLeft className="w-4 h-4" />}>Back</Button></Link>
              <h1 className="text-lg font-semibold text-white">{airport.name} ({airport.code})</h1>
            </div>
            <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RefreshCw className="w-4 h-4" />} disabled={isLoading}>Refresh</Button>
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
                    <Building2 className="w-8 h-8 text-sky-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">{airport.name}</h2>
                    <p className="text-slate-400">{airport.city}, {airport.country}</p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
                      <span className="flex items-center gap-1"><Globe className="w-3 h-3" /> {airport.timezone}</span>
                      <span className="flex items-center gap-1"><Plane className="w-3 h-3" /> {airport.stats.total_flights} flights</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 bg-slate-800/50 rounded-xl">
                  {weatherIcons[airport.weather.condition] || <Cloud className="w-8 h-8 text-slate-400" />}
                  <div>
                    <p className="text-2xl font-bold text-white">{airport.weather.temp_c}°C</p>
                    <p className="text-sm text-slate-400">{airport.weather.condition}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Droplets className="w-3 h-3" /> {airport.weather.humidity}%</span>
                      <span className="flex items-center gap-1"><Wind className="w-3 h-3" /> {airport.weather.wind_kmh} km/h</span>
                      <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {airport.weather.visibility_km} km</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Stats */}
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <CardHeader><CardTitle className="text-white">Airport Statistics</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">On-Time Rate</span>
                    <span className="font-medium text-emerald-400">{airport.stats.on_time_rate}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Avg Delay</span>
                    <span className="font-medium text-amber-400">{airport.stats.avg_delay_min} min</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Annual Passengers</span>
                    <span className="font-medium text-white">{airport.stats.passengers_annual.toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Facilities */}
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <CardHeader><CardTitle className="text-white">Facilities</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  {airport.facilities.map(f => (
                    <div key={f} className="flex items-center gap-2 text-sm text-slate-300">
                      <CheckCircle className="w-4 h-4 text-emerald-400" /> {f}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Terminals */}
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <CardHeader><CardTitle className="text-white">Terminals</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {airport.terminals.map(t => (
                    <div key={t} className="flex items-center gap-2 p-2 bg-slate-800/50 rounded-lg">
                      <Building2 className="w-4 h-4 text-sky-400" />
                      <span className="text-white">{t}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Transport */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-6">
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <CardHeader><CardTitle className="text-white">Ground Transport</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {airport.transport.map(t => (
                    <div key={t.type} className="p-4 bg-slate-800/50 rounded-xl">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center">
                          {t.type === 'taxi' ? <Car className="w-5 h-5 text-sky-400" /> :
                           t.type === 'bus' ? <Bus className="w-5 h-5 text-sky-400" /> :
                           t.type === 'shuttle' ? <Navigation className="w-5 h-5 text-sky-400" /> :
                           <Car className="w-5 h-5 text-sky-400" />}
                        </div>
                        <div>
                          <h4 className="font-medium text-white">{t.name}</h4>
                          <p className="text-xs text-slate-400">{t.type}</p>
                        </div>
                      </div>
                      <p className="text-sm text-slate-400 mb-2">{t.description}</p>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-amber-400 font-medium">{t.price}</span>
                        <span className="text-slate-400">{t.duration}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Airlines */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-6">
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <CardHeader><CardTitle className="text-white">Operating Airlines</CardTitle></CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {airport.airlines.map(a => (
                    <span key={a} className="px-3 py-2 bg-slate-800/50 rounded-lg text-slate-300 border border-slate-700/50">{a}</span>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Hotels */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-6">
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <CardHeader><CardTitle className="text-white">Nearby Hotels</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {airport.nearby_hotels.map(h => (
                    <div key={h.name} className="p-4 bg-slate-800/50 rounded-xl">
                      <h4 className="font-medium text-white mb-1">{h.name}</h4>
                      <div className="flex items-center gap-4 text-sm text-slate-400">
                        <span>{h.distance_km} km away</span>
                        <span className="text-amber-400">{h.price_range}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Contact */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-6">
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
              <CardHeader><CardTitle className="text-white">Contact Information</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-sky-400" />
                    <span className="text-slate-300">{airport.contact.phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-sky-400" />
                    <span className="text-slate-300">{airport.contact.email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5 text-sky-400" />
                    <a href={airport.contact.website} className="text-sky-400 hover:underline" target="_blank" rel="noopener noreferrer">{airport.contact.website}</a>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </main>
    </div>
  );
}