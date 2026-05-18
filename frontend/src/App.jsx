import { Routes, Route, Navigate } from "react-router-dom"
import Welcome from "@/pages/Welcome"
import AuthPage from "@/pages/AuthPage"
import Login from "@/pages/Login"
import Signup from "@/pages/Signup"
import Dashboard from "@/pages/Dashboard"
import Bookings from "@/pages/Bookings"
import BookingDetail from "@/pages/BookingDetail"
import CreateBooking from "@/pages/CreateBooking"
import AdminLayout from "@/components/AdminLayout"
import AdminDashboard from "@/pages/admin/AdminDashboard"
import AdminBookings from "@/pages/admin/AdminBookings"
import AdminBookingDetail from "@/pages/admin/AdminBookingDetail"
import AdminRefunds from "@/pages/admin/AdminRefunds"
import AdminRefundDetail from "@/pages/admin/AdminRefundDetail"
import AdminZones from "@/pages/admin/AdminZones"
import ProtectedRoute from "@/components/ProtectedRoute"
import { useAuthStore } from "@/store/authStore"

const COUNTRY_KEY = "suryami-country"

function readSavedCountry() {
  try {
    return localStorage.getItem(COUNTRY_KEY)
  } catch {
    return null
  }
}

function RootRedirect() {
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  if (token) {
    return <Navigate to={user?.role === "ADMIN" ? "/admin" : "/dashboard"} replace />
  }
  const country = readSavedCountry()
  if (country === "UAE") {
    return <Navigate to="/auth/uae" replace />
  }
  return <Navigate to="/welcome" replace />
}

function LegacyAuthRedirect() {
  return <Navigate to="/auth/uae" replace />
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/auth/:country" element={<AuthPage />} />

      {/* Legacy: route old /login + /signup to /auth/uae */}
      <Route path="/login" element={<LegacyAuthRedirect />} />
      <Route path="/signup" element={<LegacyAuthRedirect />} />

      {/* Agent routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute requiredRole="AGENT">
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bookings"
        element={
          <ProtectedRoute requiredRole="AGENT">
            <Bookings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bookings/new"
        element={
          <ProtectedRoute requiredRole="AGENT">
            <CreateBooking />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bookings/:id"
        element={
          <ProtectedRoute requiredRole="AGENT">
            <BookingDetail />
          </ProtectedRoute>
        }
      />

      {/* Admin routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="ADMIN">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="bookings" element={<AdminBookings />} />
        <Route path="bookings/:id" element={<AdminBookingDetail />} />
        <Route path="zones" element={<AdminZones />} />
        <Route path="refunds" element={<AdminRefunds />} />
        <Route path="refunds/:id" element={<AdminRefundDetail />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

// Re-export for tree-shaking warmth
export { Login, Signup }
export default App
