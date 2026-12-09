import React from 'react'
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { LandingPage } from '@/pages/LandingPage'
import { FlightSearchPage } from '@/pages/FlightSearchPage'
import { FlightResultsPage } from '@/pages/FlightResultsPage'
import { FlightDetailPage } from '@/pages/FlightDetailPage'
import { FlightTrackingPage } from '@/pages/FlightTrackingPage'
import { FareComparisonPage } from '@/pages/FareComparisonPage'
import { BookingHandoffPage } from '@/pages/BookingHandoffPage'
import { ArrivalPlannerPage } from '@/pages/ArrivalPlannerPage'
import { MyJourneyPage } from '@/pages/MyJourneyPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { AirportInfoPage } from '@/pages/AirportInfoPage'
import { RouteExplorerPage } from '@/pages/RouteExplorerPage'
import { FleetInfoPage } from '@/pages/FleetInfoPage'
import { LoginPage } from '@/pages/LoginPage'
import { DataSourcesPage } from '@/pages/DataSourcesPage'
import { useAuthStore } from '@/stores/authStore'

function ProtectedRoute() {
  const { user, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-sky-500 border-t-transparent" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/data-sources" element={<DataSourcesPage />} />
      <Route element={<Layout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/search" element={<FlightSearchPage />} />
        <Route path="/results" element={<FlightResultsPage />} />
        <Route path="/flight/:id" element={<FlightDetailPage />} />
        <Route path="/tracking" element={<FlightTrackingPage />} />
        <Route path="/tracking/:flightId" element={<FlightTrackingPage />} />
        <Route path="/fare-comparison" element={<FareComparisonPage />} />
        <Route path="/booking-handoff" element={<BookingHandoffPage />} />
        <Route path="/arrival-planner" element={<ArrivalPlannerPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/journey" element={<MyJourneyPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/airport/:code" element={<AirportInfoPage />} />
        <Route path="/routes" element={<RouteExplorerPage />} />
        <Route path="/fleet" element={<FleetInfoPage />} />
      </Route>
    </Routes>
  )
}

export default App