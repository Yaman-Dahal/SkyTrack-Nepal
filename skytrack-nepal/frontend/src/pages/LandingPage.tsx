import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plane,
  MapPin,
  Calendar,
  Users,
  Search,
  BarChart3,
  MapPin as MapPinIcon,
  Clock,
  Shield,
  Globe,
  ArrowRight,
  Sparkles,
  Zap,
  CheckCircle,
  TrendingUp,
} from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const airports = [
  { code: 'KTM', name: 'Tribhuvan International Airport', city: 'Kathmandu' },
  { code: 'BWA', name: 'Gautam Buddha Airport', city: 'Bhairahawa' },
  { code: 'PKR', name: 'Pokhara Airport', city: 'Pokhara' },
  { code: 'BDP', name: 'Bhadrapur Airport', city: 'Bhadrapur' },
  { code: 'DHI', name: 'Dhangadhi Airport', city: 'Dhangadhi' },
  { code: 'KEP', name: 'Nepalgunj Airport', city: 'Nepalgunj' },
  { code: 'SIF', name: 'Simara Airport', city: 'Simara' },
  { code: 'VNS', name: 'Biratnagar Airport', city: 'Biratnagar' },
  { code: 'JMO', name: 'Jomsom Airport', city: 'Jomsom' },
  { code: 'TMI', name: 'Tumlingtar Airport', city: 'Tumlingtar' },
];

const features = [
  {
    icon: Sparkles,
    title: 'Real-time Flight Data',
    description: 'Live flight tracking with official data sources. Never fabricated, always classified.',
    color: 'from-sky-500 to-cyan-500',
  },
  {
    icon: Zap,
    title: 'Fare Intelligence',
    description: 'Compare fares across categories with historical trends and price predictions.',
    color: 'from-amber-500 to-orange-500',
  },
  {
    icon: Shield,
    title: 'Official Booking Handoff',
    description: 'Seamless redirect to Buddha Air portal. No payment processing, no fake confirmations.',
    color: 'from-emerald-500 to-teal-500',
  },
  {
    icon: Globe,
    title: 'Complete Journey Management',
    description: 'Save flights, create journeys, set reminders, and manage notifications in one place.',
    color: 'from-violet-500 to-purple-500',
  },
  {
    icon: TrendingUp,
    title: 'Analytics & Insights',
    description: 'Route analytics, airline punctuality, fleet info, and airport activity dashboards.',
    color: 'from-rose-500 to-pink-500',
  },
  {
    icon: CheckCircle,
    title: 'Data Transparency',
    description: 'Every data point shows its source: LIVE, SCHEDULED, ESTIMATED, HISTORICAL, or DEMO.',
    color: 'from-indigo-500 to-blue-500',
  },
];

export function LandingPage() {
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
  const [searchForm, setSearchForm] = React.useState({
    origin: 'KTM',
    destination: 'PKR',
    departureDate: tomorrow,
    returnDate: nextWeek,
    passengers: 1,
    tripType: 'roundtrip',
    nationality: 'NP',
    promoCode: '',
  });

  const [isSearching, setIsSearching] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    const params = new URLSearchParams();
    params.set('origin', searchForm.origin);
    params.set('destination', searchForm.destination);
    params.set('departureDate', searchForm.departureDate);
    if (searchForm.returnDate) params.set('returnDate', searchForm.returnDate);
    params.set('passengers', searchForm.passengers.toString());
    params.set('tripType', searchForm.tripType);
    params.set('nationality', searchForm.nationality);
    if (searchForm.promoCode) params.set('promoCode', searchForm.promoCode);
    setTimeout(() => {
      setIsSearching(false);
      window.location.href = `/results?${params.toString()}`;
    }, 500);
  };

  const swapAirports = () => {
    setSearchForm(prev => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin,
    }));
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-32 lg:pt-32 lg:pb-40">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-1/2 h-full bg-gradient-to-b from-sky-500/10 via-transparent to-transparent" />
          <div className="absolute bottom-0 right-1/4 w-1/2 h-full bg-gradient-to-t from-amber-500/10 via-transparent to-transparent" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-sky-500/5 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-sm font-medium mb-8"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-400" />
            </span>
            Live flight data • Official Buddha Air booking • Transparent pricing
          </motion.div>

          {/* Headline */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-center max-w-4xl mx-auto mb-10"
          >
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight leading-[1.1] mb-6">
              Your Gateway to{' '}
              <span className="bg-gradient-to-r from-sky-400 via-white to-amber-400 bg-clip-text text-transparent">
                Nepal Aviation
              </span>
            </h1>
            <p className="text-xl sm:text-2xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Search flights, compare fares, track live movements, and manage your entire journey —
              all powered by verified aviation data with full source transparency.
            </p>
          </motion.div>

          {/* Search Form */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="max-w-4xl mx-auto"
          >
            <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 backdrop-blur-xl">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Trip Type */}
                <div className="flex gap-2 p-1 bg-slate-800/50 rounded-xl">
                  {['roundtrip', 'oneway', 'multicity'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSearchForm(prev => ({ ...prev, tripType: type }))}
                      className={clsx(
                        'flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200',
                        searchForm.tripType === type
                          ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/25'
                          : 'text-slate-400 hover:text-slate-100'
                      )}
                    >
                      {type === 'roundtrip' && 'Round Trip'}
                      {type === 'oneway' && 'One Way'}
                      {type === 'multicity' && 'Multi-City'}
                    </button>
                  ))}
                </div>

                {/* Origin & Destination */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-5">
                    <label htmlFor="origin" className="block text-sm font-medium text-slate-300 mb-1.5">
                      From
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <Select
                        id="origin"
                        value={searchForm.origin}
                        onChange={(e) => setSearchForm(prev => ({ ...prev, origin: e.target.value }))}
                        options={airports.map(a => ({ value: a.code, label: `${a.code} — ${a.city}` }))}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-2 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={swapAirports}
                      className="p-2 rounded-xl bg-slate-800/50 text-slate-400 hover:bg-sky-600 hover:text-white transition-all duration-200"
                      aria-label="Swap origin and destination"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                    </button>
                  </div>

                  <div className="lg:col-span-5">
                    <label htmlFor="destination" className="block text-sm font-medium text-slate-300 mb-1.5">
                      To
                    </label>
                    <div className="relative">
                      <MapPinIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <Select
                        id="destination"
                        value={searchForm.destination}
                        onChange={(e) => setSearchForm(prev => ({ ...prev, destination: e.target.value }))}
                        options={airports.map(a => ({ value: a.code, label: `${a.code} — ${a.city}` }))}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>

                {/* Dates & Passengers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="departureDate" className="block text-sm font-medium text-slate-300 mb-1.5">
                      Departure
                    </label>
                    <Input
                      id="departureDate"
                      type="date"
                      value={searchForm.departureDate}
                      min={today}
                      onChange={(e) => setSearchForm(prev => ({ ...prev, departureDate: e.target.value }))}
                      icon={<Calendar className="w-5 h-5" />}
                      required
                    />
                  </div>

                  <div className={clsx(searchForm.tripType === 'oneway' && 'hidden')}>
                    <label htmlFor="returnDate" className="block text-sm font-medium text-slate-300 mb-1.5">
                      Return
                    </label>
                    <Input
                      id="returnDate"
                      type="date"
                      value={searchForm.returnDate}
                      min={searchForm.departureDate || today}
                      onChange={(e) => setSearchForm(prev => ({ ...prev, returnDate: e.target.value }))}
                      icon={<Calendar className="w-5 h-5" />}
                      required={searchForm.tripType !== 'oneway'}
                    />
                  </div>

                  <div>
                    <label htmlFor="passengers" className="block text-sm font-medium text-slate-300 mb-1.5">
                      Passengers
                    </label>
                    <Select
                      id="passengers"
                      value={searchForm.passengers.toString()}
                      onChange={(e) => setSearchForm(prev => ({ ...prev, passengers: parseInt(e.target.value) }))}
                      options={Array.from({ length: 9 }, (_, i) => ({
                        value: String(i + 1),
                        label: `${i + 1} ${i === 0 ? 'Passenger' : 'Passengers'}`,
                      }))}
                      icon={<Users className="w-5 h-5" />}
                    />
                  </div>

                  <div>
                    <label htmlFor="nationality" className="block text-sm font-medium text-slate-300 mb-1.5">
                      Nationality
                    </label>
                    <Select
                      id="nationality"
                      value={searchForm.nationality}
                      onChange={(e) => setSearchForm(prev => ({ ...prev, nationality: e.target.value }))}
                      options={[
                        { value: 'NP', label: 'Nepal (NP)' },
                        { value: 'IN', label: 'India (IN)' },
                        { value: 'US', label: 'United States (US)' },
                        { value: 'GB', label: 'United Kingdom (GB)' },
                        { value: 'CN', label: 'China (CN)' },
                        { value: 'OTHER', label: 'Other' },
                      ]}
                      icon={<Globe className="w-5 h-5" />}
                    />
                  </div>
                </div>

                {/* Promo Code */}
                <div>
                  <label htmlFor="promoCode" className="block text-sm font-medium text-slate-300 mb-1.5">
                    Promo Code (Optional)
                  </label>
                  <Input
                    id="promoCode"
                    type="text"
                    placeholder="Enter promo code"
                    value={searchForm.promoCode}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, promoCode: e.target.value }))}
                    icon={<Search className="w-5 h-5" />}
                  />
                </div>

                {/* Search Button */}
                <Button
                  type="submit"
                  variant="primary"
                  size="xl"
                  className="w-full py-4 text-lg"
                  loading={isSearching}
                  icon={<Search className="w-5 h-5" />}
                >
                  Search Flights
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </form>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="py-16 border-y border-slate-800/50 bg-slate-950/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div className="p-4">
              <div className="text-3xl font-bold text-sky-400 mb-1">500+</div>
              <div className="text-slate-400 text-sm">Daily Flights Tracked</div>
            </div>
            <div className="p-4">
              <div className="text-3xl font-bold text-amber-400 mb-1">10</div>
              <div className="text-slate-400 text-sm">Nepal Airports Covered</div>
            </div>
            <div className="p-4">
              <div className="text-3xl font-bold text-emerald-400 mb-1">99.9%</div>
              <div className="text-slate-400 text-sm">Data Accuracy Rate</div>
            </div>
            <div className="p-4">
              <div className="text-3xl font-bold text-violet-400 mb-1">24/7</div>
              <div className="text-slate-400 text-sm">Live Data Updates</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 lg:py-32 bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Everything You Need for{' '}
              <span className="bg-gradient-to-r from-sky-400 to-amber-400 bg-clip-text text-transparent">
                Seamless Travel
              </span>
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Built for travelers who demand accuracy, transparency, and a premium experience.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="group"
              >
                <Card variant="outlined" padding="lg" className="h-full border-slate-800 hover:border-sky-500/50 transition-colors duration-300">
                  <CardHeader>
                    <div className={clsx('w-12 h-12 rounded-xl bg-gradient-to-br mb-4', feature.color)}>
                      <feature.icon className="w-7 h-7 text-white" />
                    </div>
                    <CardTitle>{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-400 leading-relaxed">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 lg:py-32 bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative rounded-3xl bg-gradient-to-br from-sky-600/20 via-slate-900 to-amber-600/20 p-8 sm:p-12 lg:p-16 text-center overflow-hidden border border-slate-800/50"
          >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-from)_0%,_transparent_70%)] from-sky-500/10 to-transparent" />
            <div className="relative z-10 max-w-3xl mx-auto">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6">
                Ready to Experience{' '}
                <span className="bg-gradient-to-r from-sky-300 to-amber-300 bg-clip-text text-transparent">
                  Smarter Travel?
                </span>
              </h2>
              <p className="text-lg sm:text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
                Join thousands of travelers who trust SKYTRACK NEPAL for accurate flight data,
                intelligent fare comparison, and seamless journey management.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link to="/search">
                  <Button variant="primary" size="xl" icon={<Plane className="w-5 h-5" />}>
                    Search Flights Now
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
                <Link to="/fare-comparison">
                  <Button variant="outline" size="xl" icon={<BarChart3 className="w-5 h-5" />}>
                    Compare Fares
                  </Button>
                </Link>
              </div>
              <p className="mt-6 text-sm text-slate-500">
                No account required • Data from official sources • Transparent pricing
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Data Source Disclaimer */}
      <section className="py-12 bg-slate-950 border-t border-slate-800/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/data-sources"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-sky-400 transition-colors"
          >
            <Shield className="w-4 h-4" />
            View Data Sources & Accuracy Methodology
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}