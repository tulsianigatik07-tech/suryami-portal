import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import {
  Calendar,
  Clock,
  LogOut,
  Plus,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import StatusBadge from "@/components/StatusBadge"
import TransactionTypeBadge from "@/components/TransactionTypeBadge"
import TopupModal from "@/components/TopupModal"
import CurrencyToggle from "@/components/CurrencyToggle"
import { useAuthStore } from "@/store/authStore"
import { useCurrencyStore } from "@/store/currencyStore"
import { useWalletQuery } from "@/api/wallet"
import { useBookingsQuery } from "@/api/bookings"
import { formatDateTime, formatDate } from "@/lib/format"
import { formatPrice, aedToUsd, formatCurrency as formatCurrencyExplicit } from "@/lib/currency"

const PENDING_LIKE = new Set(["PENDING", "CONFIRMED", "ONGOING"])
const CREDIT_TYPES = new Set(["CREDIT", "CREDIT_REFUND", "CREDIT_AMENDMENT"])

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-4">
        <div className="shrink-0 rounded-lg bg-slate-100 p-2">
          <Icon className="h-5 w-5 text-slate-700" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold tracking-tight break-words leading-tight">
            {value}
          </p>
          {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

function ErrorCard({ message, onRetry }) {
  return (
    <Card className="border-destructive/40 bg-destructive/5">
      <CardContent className="p-4 flex items-center justify-between gap-3">
        <p className="text-sm text-destructive">{message}</p>
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const currency = useCurrencyStore((s) => s.currency)
  const [topupOpen, setTopupOpen] = useState(false)

  const walletQuery = useWalletQuery()
  const bookingsQuery = useBookingsQuery({ page: 1, limit: 20 })

  const bookings = bookingsQuery.data?.bookings ?? []
  const transactions = walletQuery.data?.transactions ?? []

  const stats = useMemo(() => {
    const total = bookings.length
    const pending = bookings.filter((b) => PENDING_LIKE.has(b.status)).length
    const now = new Date()
    const monthSpend = transactions
      .filter((t) => {
        if (t.type !== "DEBIT" && t.type !== "DEBIT_AMENDMENT") return false
        const d = new Date(t.createdAt)
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      })
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)
    return { total, pending, monthSpend }
  }, [bookings, transactions])

  const recentBookings = bookings.slice(0, 5)
  const recentTransactions = transactions.slice(0, 10)

  const handleLogout = () => {
    logout()
    try { localStorage.removeItem("suryami-country") } catch { /* noop */ }
    toast.success("Logged out")
    navigate("/welcome", { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="rounded-md bg-slate-900 px-2 py-1 text-xs font-semibold text-white">
              SAT
            </div>
            <span className="font-semibold">Suryami Airport Transfers</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium leading-tight">{user?.name}</p>
              <p className="text-xs text-muted-foreground leading-tight">
                {user?.email}
              </p>
            </div>
            <CurrencyToggle />
            <Badge variant="secondary">{user?.role}</Badge>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className="bg-gradient-to-br from-slate-900 to-slate-700 text-white">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2 text-slate-200">
                <Wallet className="h-4 w-4" />
                Wallet Balance
              </CardDescription>
            </CardHeader>
            <CardContent>
              {walletQuery.isLoading ? (
                <Skeleton className="h-10 w-40 bg-white/20" />
              ) : walletQuery.isError ? (
                <ErrorCard
                  message="Failed to load wallet"
                  onRetry={() => walletQuery.refetch()}
                />
              ) : (
                <>
                  <p className="text-4xl font-bold tracking-tight">
                    {formatPrice(walletQuery.data?.balance, currency)}
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {currency === "AED"
                      ? `≈ ${formatCurrencyExplicit(aedToUsd(walletQuery.data?.balance), "USD")}`
                      : `${formatCurrencyExplicit(walletQuery.data?.balance, "AED")}`}
                  </p>
                </>
              )}
              <Button
                className="mt-4 bg-white text-slate-900 hover:bg-slate-100"
                onClick={() => setTopupOpen(true)}
                disabled={walletQuery.isLoading || walletQuery.isError}
              >
                <Plus className="mr-2 h-4 w-4" />
                Top Up Wallet
              </Button>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
            {bookingsQuery.isLoading ? (
              <>
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
              </>
            ) : (
              <>
                <StatCard
                  icon={Receipt}
                  label="Total Bookings"
                  value={stats.total}
                />
                <StatCard
                  icon={Clock}
                  label="Active"
                  value={stats.pending}
                  hint="Pending / Confirmed / Ongoing"
                />
                <StatCard
                  icon={TrendingUp}
                  label="This Month Spend"
                  value={formatPrice(stats.monthSpend, currency)}
                />
              </>
            )}
          </div>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent Bookings</CardTitle>
              <CardDescription>Your latest transfers</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm">
                <Link to="/bookings">View All</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/bookings/new">
                  <Plus className="mr-2 h-4 w-4" />
                  New Booking
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {bookingsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : bookingsQuery.isError ? (
              <ErrorCard
                message="Failed to load bookings"
                onRetry={() => bookingsQuery.refetch()}
              />
            ) : recentBookings.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                <p className="text-muted-foreground">No bookings yet</p>
                <Button asChild>
                  <Link to="/bookings/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Booking
                  </Link>
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Passenger</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        Pickup
                      </span>
                    </TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentBookings.map((b) => (
                    <TableRow
                      key={b.id}
                      className="cursor-pointer hover:bg-slate-50"
                      onClick={() => navigate(`/bookings/${b.id}`)}
                    >
                      <TableCell className="font-medium">
                        {b.passengerName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {b.bookingType === "AIRPORT_TRANSFER"
                          ? `${b.pickupZone || "—"} → ${b.dropZone || "—"}`
                          : (b.package?.name || "Full Day")}
                      </TableCell>
                      <TableCell className="text-sm">
                        {formatDateTime(b.pickupDate)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatPrice(b.priceAED ?? b.totalPrice, currency)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={b.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Wallet Activity</CardTitle>
            <CardDescription>Last 10 transactions</CardDescription>
          </CardHeader>
          <CardContent>
            {walletQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : walletQuery.isError ? (
              <ErrorCard
                message="Failed to load transactions"
                onRetry={() => walletQuery.refetch()}
              />
            ) : recentTransactions.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">
                No transactions yet
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTransactions.map((t) => {
                    const isCredit = CREDIT_TYPES.has(t.type)
                    return (
                      <TableRow key={t.id}>
                        <TableCell className="text-sm">
                          {formatDate(t.createdAt)}
                        </TableCell>
                        <TableCell>
                          <TransactionTypeBadge type={t.type} />
                        </TableCell>
                        <TableCell
                          className={`text-right font-medium ${
                            isCredit ? "text-green-700" : "text-red-700"
                          }`}
                        >
                          {isCredit ? "+" : "−"}
                          {formatPrice(t.amount, currency)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-medium">
                            {t.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>

      <TopupModal open={topupOpen} onOpenChange={setTopupOpen} />
    </div>
  )
}
