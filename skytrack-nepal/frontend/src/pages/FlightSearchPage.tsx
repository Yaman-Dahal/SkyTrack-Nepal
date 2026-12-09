import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plane,
  MapPin,
  Calendar,
  Users,
  Search,
  Globe,
  Clock,
  ArrowLeft,
  X,
  ChevronDown,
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

export function FlightSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchForm, setSearchForm] = React.useState({
    origin: searchParams.get('origin') || 'KTM',
    destination: searchParams.get('destination') || 'PKR',
    departureDate: searchParams.get('departureDate') || '',
    returnDate: searchParams.get('returnDate') || '',
    passengers: parseInt(searchParams.get('passengers') || '1'),
    tripType: searchParams.get('tripType') || 'roundtrip',
    nationality: searchParams.get('nationality') || 'NP',
    promoCode: searchParams.get('promoCode') || '',
  });
  const [isSearching, setIsSearching] = React.useState(false);

  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  React.useEffect(() => {
    if (!searchForm.departureDate) {
      setSearchForm(prev => ({ ...prev, departureDate: tomorrow }));
    }
    if (!searchForm.returnDate && searchForm.tripType === 'roundtrip') {
      const returnDate = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
      setSearchForm(prev => ({ ...prev, returnDate }));
    }
  }, [searchForm.departureDate, searchForm.returnDate, searchForm.tripType, tomorrow]);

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
    setSearchParams(params, { replace: true });
    setTimeout(() => setIsSearching(false), 500);
  };

  const swapAirports = () => {
    setSearchForm(prev => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin,
    }));
  };

  const clearForm = () => {
    setSearchForm({
      origin: 'KTM',
      destination: 'PKR',
      departureDate: tomorrow,
      returnDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      passengers: 1,
      tripType: 'roundtrip',
      nationality: 'NP',
      promoCode: '',
    });
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Page Header */}
      <header className="border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <Plane className="w-6 h-6 text-sky-400" />
              <span className="text-xl font-bold text-white">Flight Search</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link to="/fare-comparison" className="text-sm text-slate-400 hover:text-sky-400 transition-colors">
                Fare Comparison
              </Link>
              <Link to="/tracking" className="text-sm text-slate-400 hover:text-sky-400 transition-colors">
                Live Tracking
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Search Form Sidebar */}
            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="sticky top-24"
              >
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 backdrop-blur-xl">
                  <CardHeader className="mb-6">
                    <CardTitle className="text-lg">Search Flights</CardTitle>
                    <p className="text-slate-400 text-sm mt-1">Find your perfect flight</p>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <form onSubmit={handleSubmit} className="space-y-5">
                      {/* Trip Type */}
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">Trip Type</label>
                        <div className="flex gap-1 p-1 bg-slate-800/50 rounded-xl">
                          {['roundtrip', 'oneway', 'multicity'].map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setSearchForm(prev => ({ ...prev, tripType: type }))}
                              className={clsx(
                                'flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all duration-200',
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
                      </div>

                      {/* Origin & Destination */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <label htmlFor="origin" className="block text-sm font-medium text-slate-300 w-20 shrink-0">
                            From
                          </label>
                          <div className="relative flex-1">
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

                        <button
                          type="button"
                          onClick={swapAirports}
                          className="mx-auto flex items-center justify-center p-1.5 rounded-xl bg-slate-800/50 text-slate-400 hover:bg-sky-600 hover:text-white transition-all duration-200"
                          aria-label="Swap origin and destination"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                          </svg>
                        </button>

                        <div className="flex items-center gap-2">
                          <label htmlFor="destination" className="block text-sm font-medium text-slate-300 w-20 shrink-0">
                            To
                          </label>
                          <div className="relative flex-1">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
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

                      {/* Dates */}
                      <div className="space-y-4">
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

                        {searchForm.tripType !== 'oneway' && (
                          <div>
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
                              required
                            />
                          </div>
                        )}
                      </div>

                      {/* Passengers & Nationality */}
                      <div className="grid grid-cols-2 gap-4">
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
                              label: `${i + 1}`,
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
                              { value: 'NP', label: 'Nepal' },
                              { value: 'IN', label: 'India' },
                              { value: 'US', label: 'USA' },
                              { value: 'GB', label: 'UK' },
                              { value: 'CN', label: 'China' },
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
                          placeholder="Enter code"
                          value={searchForm.promoCode}
                          onChange={(e) => setSearchForm(prev => ({ ...prev, promoCode: e.target.value }))}
                          icon={<Search className="w-5 h-5" />}
                        />
                      </div>

                      {/* Search Button */}
                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        className="w-full py-3"
                        loading={isSearching}
                        icon={<Search className="w-5 h-5" />}
                      >
                        Search Flights
                      </Button>

                      {/* Clear Button */}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="w-full"
                        onClick={clearForm}
                      >
                        Clear Form
                        <X className="w-4 h-4" />
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Quick Links */}
                <div className="mt-6 space-y-2">
                  <Link
                    to="/fare-comparison"
                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all duration-200"
                  >
                    <BarChart3 className="w-5 h-5 text-amber-400" />
                    <span className="text-sm font-medium text-slate-300">Fare Calendar</span>
                  </Link>
                  <Link
                    to="/tracking"
                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all duration-200"
                  >
                    <Plane className="w-5 h-5 text-sky-400" />
                    <span className="text-sm font-medium text-slate-300">Live Flight Tracking</span>
                  </Link>
                  <Link
                    to="/arrival-planner"
                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all duration-200"
                  >
                    <Clock className="w-5 h-5 text-emerald-400" />
                    <span className="text-sm font-medium text-slate-300">Arrival Planner</span>
                  </Link>
                </div>
              </motion.div>
            </div>

            {/* Results Area */}
            <div className="lg:col-span-3">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Route Summary */}
                <Card variant="outlined" padding="md" className="border-slate-800 bg-slate-900/30">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-3 p-3 rounded-xl bg-sky-500/10">
                        <Plane className="w-6 h-6 text-sky-400" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Route</p>
                        <p className="text-lg font-semibold text-white">
                          {searchForm.origin} → {searchForm.destination}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-sm text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        <span>{searchForm.departureDate ? new Date(searchForm.departureDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Select date'}</span>
                      </div>
                      {searchForm.returnDate && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(searchForm.returnDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        <span>{searchForm.passengers} {searchForm.passengers === 1 ? 'Passenger' : 'Passengers'}</span>
                      </div>
                    </div>
                    <Link
                      to="/search"
                      className="flex items-center gap-1.5 text-sm text-sky-400 hover:text-sky-300 transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Modify Search
                    </Link>
                  </div>
                </Card>

                {/* Results Placeholder */}
                <Card variant="outlined" padding="lg" className="bg-slate-900/30 border-slate-800/50">
                  <div className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-sky-500/10 flex items-center justify-center">
                      <Plane className="w-8 h-8 text-sky-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">Search for Flights</h3>
                    <p className="text-slate-400 mb-6 max-w-md mx-auto">
                      Fill in the search form and click "Search Flights" to find available flights
                      between {searchForm.origin} and {searchForm.destination}.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-slate-500">
                      <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800/50">
                        <MapPin className="w-3.5 h-3.5" />
                        {searchForm.origin} → {searchForm.destination}
                      </span>
                      <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800/50">
                        <Calendar className="w-3.5 h-3.5" />
                        {searchForm.departureDate}
                      </span>
                      <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800/50">
                        <Users className="w-3.5 h-3.5" />
                        {searchForm.passengers} Pax
                      </span>
                    </div>
                  </div>
                </Card>

                {/* Popular Routes */}
                <Card variant="default" padding="lg" className="bg-slate-900/30 border-slate-800/50">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Popular Routes from {searchForm.origin}</h3>
                    <Link to="/routes" className="text-sm text-sky-400 hover:text-sky-300 flex items-center gap-1">
                      View All
                      <ChevronDown className="w-4 h-4" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {airports
                      .filter(a => a.code !== searchForm.origin)
                      .slice(0, 8)
                      .map((airport) => (
                        <Link
                          key={airport.code}
                          to={`/search?origin=${searchForm.origin}&destination=${airport.code}&departureDate=${searchForm.departureDate}`}
                          className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all duration-200 text-center"
                        >
                          <p className="text-lg font-bold text-white">{airport.code}</p>
                          <p className="text-xs text-slate-400 truncate">{airport.city}</p>
                        </Link>
                      ))}
                  </div>
                </Card>
              </motion.div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// Need to import BarChart3
import { BarChart3 } from 'lucide-react';