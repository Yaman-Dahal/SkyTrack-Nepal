import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Plane,
  MapPin,
  Calendar,
  Bell,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  Luggage,
  ArrowRight,
  Globe,
  Shield,
  Clock,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';

const navigation = [
  { name: 'Search Flights', href: '/search', icon: Plane },
  { name: 'Fare Comparison', href: '/fare-comparison', icon: BarChart3 },
  { name: 'Flight Tracking', href: '/tracking', icon: MapPin },
  { name: 'Arrival Planner', href: '/arrival-planner', icon: Clock },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'Route Explorer', href: '/routes', icon: Globe },
  { name: 'Fleet Info', href: '/fleet', icon: Shield },
  { name: 'Airports', href: '/airports', icon: MapPin },
];

const userNavigation = [
  { name: 'My Journey', href: '/journey', icon: Luggage },
  { name: 'Notifications', href: '/notifications', icon: Bell },
];

export function Layout() {
  const location = useLocation();
  const { user, clearAuth } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Background pattern */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-1/2 h-full bg-gradient-to-b from-sky-500/10 via-transparent to-transparent" />
        <div className="absolute bottom-0 right-1/4 w-1/2 h-full bg-gradient-to-t from-amber-500/10 via-transparent to-transparent" />
      </div>

      {/* Header */}
      <header className="relative z-10 sticky top-0 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/50">
        <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <div className="flex h-16 items-center justify-between">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2" aria-label="SKYTRACK NEPAL Home">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-sky-700">
                <Plane className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">SKYTRACK NEPAL</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex md:items-center md:gap-6">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={clsx(
                    'flex items-center gap-2 text-sm font-medium transition-colors duration-200 rounded-lg px-3 py-2',
                    location.pathname === item.href || location.pathname.startsWith(item.href + '/')
                      ? 'text-sky-400 bg-sky-500/10'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                  )}
                >
                  <item.icon className="w-4 h-4" aria-hidden="true" />
                  {item.name}
                </Link>
              ))}
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-3">
              {/* Theme toggle would go here */}

              {user ? (
                <div className="relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="gap-2"
                  >
                    <User className="w-4 h-4" />
                    <span className="hidden sm:block">{user.full_name}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </Button>

                  {/* User dropdown */}
                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute right-0 mt-2 w-56 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl py-2 z-50"
                        role="menu"
                      >
                        <div className="px-4 py-2 border-b border-slate-800">
                          <p className="text-sm font-medium text-slate-100">{user.full_name}</p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                        {userNavigation.map((item) => (
                          <Link
                            key={item.name}
                            to={item.href}
                            onClick={() => setUserMenuOpen(false)}
                            className={clsx(
                              'flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors',
                              location.pathname === item.href
                                ? 'text-sky-400 bg-sky-500/10'
                                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/50'
                            )}
                            role="menuitem"
                          >
                            <item.icon className="w-4 h-4" />
                            {item.name}
                          </Link>
                        ))}
                        <div className="border-t border-slate-800 my-2" />
                        <button
                          onClick={() => {
                            clearAuth();
                            setUserMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                          role="menuitem"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link to="/login">
                  <Button variant="primary" size="sm">
                    Sign In
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              )}

              {/* Mobile menu button */}
              <Button
                variant="ghost"
                size="sm"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>
            </div>
          </div>
        </nav>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-slate-800 overflow-hidden"
            >
              <div className="px-4 py-4 space-y-2">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={clsx(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                      location.pathname === item.href
                        ? 'text-sky-400 bg-sky-500/10'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                    )}
                  >
                    <item.icon className="w-5 h-5" />
                    {item.name}
                  </Link>
                ))}
                {user ? (
                  <>
                    <div className="border-t border-slate-800 my-2" />
                    {userNavigation.map((item) => (
                      <Link
                        key={item.name}
                        to={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={clsx(
                          'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                          location.pathname === item.href
                            ? 'text-sky-400 bg-sky-500/10'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        )}
                      >
                        <item.icon className="w-5 h-5" />
                        {item.name}
                      </Link>
                    ))}
                    <div className="border-t border-slate-800 my-2" />
                    <button
                      onClick={() => {
                        clearAuth();
                        setMobileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                    >
                      <LogOut className="w-5 h-5" />
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <div className="border-t border-slate-800 my-2" />
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="primary" className="w-full justify-center">
                        Sign In
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="relative z-10" id="main-content">
        <AnimatePresence mode="wait">
          <Outlet />
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-800/50 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <Link to="/" className="flex items-center gap-2 mb-4">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-sky-700">
                  <Plane className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-bold text-white">SKYTRACK NEPAL</span>
              </Link>
              <p className="text-slate-400 text-sm leading-relaxed">
                Premium passenger experience platform for Nepal aviation.
                Accurate flight data, intelligent fare comparison, and seamless journey management.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-100 mb-4">Products</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/search" className="hover:text-sky-400 transition-colors">Flight Search</Link></li>
                <li><Link to="/fare-comparison" className="hover:text-sky-400 transition-colors">Fare Intelligence</Link></li>
                <li><Link to="/tracking" className="hover:text-sky-400 transition-colors">Flight Tracking</Link></li>
                <li><Link to="/arrival-planner" className="hover:text-sky-400 transition-colors">Arrival Planner</Link></li>
                <li><Link to="/analytics" className="hover:text-sky-400 transition-colors">Analytics</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-100 mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/routes" className="hover:text-sky-400 transition-colors">Route Explorer</Link></li>
                <li><Link to="/fleet" className="hover:text-sky-400 transition-colors">Fleet Information</Link></li>
                <li><Link to="/airports" className="hover:text-sky-400 transition-colors">Airport Guide</Link></li>
                <li><Link to="/data-sources" className="hover:text-sky-400 transition-colors">Data Sources</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-100 mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="#" className="hover:text-sky-400 transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-sky-400 transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-sky-400 transition-colors">Data Accuracy</a></li>
                <li><a href="#" className="hover:text-sky-400 transition-colors">Disclaimer</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-slate-800/50 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-500">
              © 2024 SKYTRACK NEPAL. All rights reserved.
            </p>
            <p className="text-xs text-slate-600">
              Data sourced from authorized aviation providers.{' '}
              <a href="/data-sources" className="text-sky-400 hover:underline">View sources</a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}