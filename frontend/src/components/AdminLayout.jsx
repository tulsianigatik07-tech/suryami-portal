import { NavLink, Outlet, useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import {
  LayoutDashboard,
  Receipt,
  RefreshCcw,
  LogOut,
  ShieldCheck,
  Map,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuthStore } from "@/store/authStore"
import { useAdminRefundsQuery } from "@/api/admin"
import CurrencyToggle from "@/components/CurrencyToggle"
import { cn } from "@/lib/utils"

function NavItem({ to, end, icon: Icon, label, badge }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition",
          isActive
            ? "bg-slate-800 text-white"
            : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
        )
      }
    >
      <Icon className="h-4 w-4" />
      <span className="flex-1">{label}</span>
      {badge != null && badge > 0 && (
        <Badge className="bg-red-600 hover:bg-red-600 text-white">{badge}</Badge>
      )}
    </NavLink>
  )
}

export default function AdminLayout() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  const pendingRefundsQuery = useAdminRefundsQuery(
    { status: "PENDING", page: 1, limit: 1 },
    { refetchInterval: 30_000 }
  )
  const pendingCount = pendingRefundsQuery.data?.pagination?.total ?? 0

  const handleLogout = () => {
    logout()
    try { localStorage.removeItem("suryami-country") } catch { /* noop */ }
    toast.success("Logged out")
    navigate("/welcome", { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b bg-slate-900 text-white">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="rounded-md bg-white px-2 py-1 text-xs font-bold text-slate-900">
              SAT
            </div>
            <span className="font-semibold">Suryami Admin</span>
            <Badge className="ml-2 bg-amber-500 hover:bg-amber-500 text-white">
              <ShieldCheck className="mr-1 h-3 w-3" />
              Admin
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <CurrencyToggle />
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium leading-tight">{user?.name}</p>
              <p className="text-xs text-slate-300 leading-tight">
                {user?.email}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        {/* Side nav */}
        <aside className="md:sticky md:top-[57px] md:h-[calc(100vh-57px)] w-full shrink-0 border-r bg-slate-900 md:w-56">
          <nav className="space-y-1 p-3">
            <NavItem
              to="/admin"
              end
              icon={LayoutDashboard}
              label="Dashboard"
            />
            <NavItem
              to="/admin/bookings"
              icon={Receipt}
              label="Bookings"
            />
            <NavItem
              to="/admin/zones"
              icon={Map}
              label="Zones"
            />
            <NavItem
              to="/admin/refunds"
              icon={RefreshCcw}
              label="Refunds"
              badge={pendingCount}
            />
          </nav>
        </aside>

        {/* Main */}
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
