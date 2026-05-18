import { Navigate, useLocation } from "react-router-dom"
import { useAuthStore } from "@/store/authStore"

export default function ProtectedRoute({ children, requiredRole }) {
  const location = useLocation()
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const hasHydrated = useAuthStore((s) => s.hasHydrated)

  // Wait for Zustand to finish reading from localStorage before deciding to redirect
  if (!hasHydrated) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-sm text-slate-500">Loading…</div>
      </div>
    )
  }

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (requiredRole && user?.role !== requiredRole) {
    const fallback = user?.role === "ADMIN" ? "/admin" : "/dashboard"
    return <Navigate to={fallback} replace />
  }

  return children
}