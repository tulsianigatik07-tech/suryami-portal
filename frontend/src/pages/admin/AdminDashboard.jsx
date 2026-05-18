import { useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Calendar,
  DollarSign,
  Receipt,
} from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
import RefundTypeBadge from "@/components/RefundTypeBadge"
import { useAdminBookingsQuery, useAdminRefundsQuery } from "@/api/admin"
import { formatDateTime } from "@/lib/format"
import { formatPrice } from "@/lib/currency"
import { useCurrencyStore } from "@/store/currencyStore"

const ACTIVE = new Set(["PENDING", "CONFIRMED", "ONGOING"])

function StatCard({ icon: Icon, label, value, hint, onClick, accent }) {
  return (
    <Card
      className={onClick ? "cursor-pointer transition hover:shadow-md" : ""}
      onClick={onClick}
    >
      <CardContent className="flex items-start gap-3 p-4">
        <div className={`rounded-lg p-2 ${accent || "bg-slate-100"}`}>
          <Icon className="h-5 w-5 text-slate-700" />
        </div>
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold tracking-tight">{value}</p>
          {hint && (
            <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const currency = useCurrencyStore((s) => s.currency)

  const allBookingsQuery = useAdminBookingsQuery({ page: 1, limit: 100 })
  const pendingRefundsQuery = useAdminRefundsQuery({
    status: "PENDING",
    page: 1,
    limit: 5,
  })

  const stats = useMemo(() => {
    const list = allBookingsQuery.data?.bookings ?? []
    const total = allBookingsQuery.data?.pagination?.total ?? list.length
    const active = list.filter((b) => ACTIVE.has(b.status)).length
    const revenue = list
      .filter((b) => b.status === "COMPLETED")
      .reduce((sum, b) => sum + Number(b.totalPrice || 0), 0)
    return { total, active, revenue }
  }, [allBookingsQuery.data])

  const pendingRefundCount = pendingRefundsQuery.data?.pagination?.total ?? 0

  const recentBookings = (allBookingsQuery.data?.bookings ?? []).slice(0, 5)
  const pendingRefunds = pendingRefundsQuery.data?.refunds ?? []

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of all bookings and refund activity
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {allBookingsQuery.isLoading ? (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        ) : (
          <>
            <StatCard
              icon={Calendar}
              label="Total Bookings"
              value={stats.total}
              hint="All time"
            />
            <StatCard
              icon={AlertCircle}
              label="Pending Refunds"
              value={pendingRefundCount}
              hint="Awaiting review"
              accent="bg-yellow-100"
              onClick={() => navigate("/admin/refunds?status=PENDING")}
            />
            <StatCard
              icon={Activity}
              label="Active Bookings"
              value={stats.active}
              hint="Pending / Confirmed / Ongoing"
              accent="bg-blue-100"
            />
            <StatCard
              icon={DollarSign}
              label="Total Revenue"
              value={formatPrice(stats.revenue, currency)}
              hint="Completed bookings"
              accent="bg-green-100"
            />
          </>
        )}
      </div>

      {/* Quick actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild variant="outline">
              <Link to="/admin/bookings">
                <Receipt className="mr-2 h-4 w-4" />
                View All Bookings
              </Link>
            </Button>
            <Button asChild>
              <Link to="/admin/refunds?status=PENDING">
                <AlertCircle className="mr-2 h-4 w-4" />
                Review Refund Queue
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Recent Bookings</CardTitle>
              <CardDescription>Latest 5 bookings</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/bookings">
                View All <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {allBookingsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : recentBookings.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No bookings yet
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Passenger</TableHead>
                    <TableHead>Agent</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentBookings.map((b) => (
                    <TableRow
                      key={b.id}
                      className="cursor-pointer hover:bg-slate-50"
                      onClick={() => navigate(`/admin/bookings/${b.id}`)}
                    >
                      <TableCell className="font-medium">
                        {b.passengerName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {b.user?.name || "—"}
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
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Pending Refunds</CardTitle>
              <CardDescription>Awaiting your decision</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/refunds?status=PENDING">
                View All <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {pendingRefundsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : pendingRefunds.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No pending refunds
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Passenger</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingRefunds.map((r) => (
                    <TableRow
                      key={r.id}
                      className="cursor-pointer hover:bg-slate-50"
                      onClick={() => navigate(`/admin/refunds/${r.id}`)}
                    >
                      <TableCell>
                        <RefundTypeBadge type={r.requestType} />
                      </TableCell>
                      <TableCell className="text-sm">
                        {r.booking?.passengerName || "—"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatPrice(r.suggestedAmount, currency)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(r.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
