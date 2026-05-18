import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import toast from "react-hot-toast"
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  Plane,
  PlayCircle,
  Receipt,
  StopCircle,
  User,
  XCircle,
} from "lucide-react"
import {
  Card,
  CardContent,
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
import RefundStatusBadge from "@/components/RefundStatusBadge"
import RefundTypeBadge from "@/components/RefundTypeBadge"
import LifecycleModal from "@/components/admin/LifecycleModal"
import CompanyCancelModal from "@/components/admin/CompanyCancelModal"
import { useAdminBookingQuery } from "@/api/admin"
import { formatDate, formatDateTime } from "@/lib/format"
import { formatPrice, formatCurrency, aedToUsd } from "@/lib/currency"
import { useCurrencyStore } from "@/store/currencyStore"

const CREDIT_TYPES = new Set(["CREDIT", "CREDIT_REFUND", "CREDIT_AMENDMENT"])

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {title}
    </div>
  )
}

function FieldRow({ label, value }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-medium">{value ?? "—"}</p>
    </div>
  )
}

export default function AdminBookingDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [lifecycleAction, setLifecycleAction] = useState(null)
  const [companyCancelOpen, setCompanyCancelOpen] = useState(false)

  const query = useAdminBookingQuery(id)
  const booking = query.data?.booking
  const currency = useCurrencyStore((s) => s.currency)

  const copyId = async () => {
    if (!booking?.id) return
    try {
      await navigator.clipboard.writeText(booking.id)
      toast.success("Booking ID copied")
    } catch {
      toast.error("Failed to copy")
    }
  }

  if (query.isLoading) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (query.isError || !booking) {
    return (
      <div className="p-6">
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="space-y-3 p-6 text-center">
            <p className="font-medium text-destructive">
              Booking not found or failed to load
            </p>
            <Button asChild variant="outline">
              <Link to="/admin/bookings">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Bookings
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const status = booking.status
  const isAirport = booking.bookingType === "AIRPORT_TRANSFER"
  const transactions = booking.transactions ?? []
  const refundRequests = booking.refundRequests ?? []
  const activeStates = new Set(["PENDING", "CONFIRMED", "ONGOING"])

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Button variant="ghost" size="sm" onClick={() => navigate("/admin/bookings")}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Bookings
      </Button>

      {/* Hero */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs uppercase tracking-wide text-slate-500">
                  Booking ID
                </span>
                <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-sm">
                  {booking.id}
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0"
                  onClick={copyId}
                  aria-label="Copy booking ID"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
              <StatusBadge status={status} className="text-sm px-3 py-1" />
              <p className="text-xs text-muted-foreground">
                Created on {formatDate(booking.createdAt)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {status === "PENDING" && (
                <Button onClick={() => setLifecycleAction("confirm")}>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Confirm Booking
                </Button>
              )}
              {status === "CONFIRMED" && (
                <Button
                  className="bg-purple-600 hover:bg-purple-700"
                  onClick={() => setLifecycleAction("start")}
                >
                  <PlayCircle className="mr-2 h-4 w-4" />
                  Start Ride
                </Button>
              )}
              {status === "ONGOING" && (
                <Button
                  className="bg-green-600 hover:bg-green-700"
                  onClick={() => setLifecycleAction("complete")}
                >
                  <StopCircle className="mr-2 h-4 w-4" />
                  Complete Ride
                </Button>
              )}
              {activeStates.has(status) && (
                <Button
                  variant="destructive"
                  onClick={() => setCompanyCancelOpen(true)}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Company Cancel
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Agent */}
      <Card>
        <CardHeader>
          <CardTitle>
            <SectionHeader icon={Building2} title="Agent" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FieldRow label="Name" value={booking.user?.name} />
            <FieldRow label="Email" value={booking.user?.email} />
            <FieldRow label="Company" value={booking.user?.companyName} />
          </div>
        </CardContent>
      </Card>

      {/* Passenger */}
      <Card>
        <CardHeader>
          <CardTitle>
            <SectionHeader icon={User} title="Passenger" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FieldRow label="Name" value={booking.passengerName} />
            <FieldRow
              label="Phone"
              value={
                booking.passengerPhone ? (
                  <a
                    href={`tel:${booking.passengerPhone}`}
                    className="text-blue-700 hover:underline"
                  >
                    {booking.passengerPhone}
                  </a>
                ) : null
              }
            />
            <FieldRow label="Number of passengers" value={booking.passengerCount} />
            <FieldRow
              label="Flight Number"
              value={isAirport ? booking.flightNumber || "—" : "—"}
            />
          </div>
          {Array.isArray(booking.addOns) && booking.addOns.includes("CHILD_SEAT") && (
            <div className="flex items-center gap-2 text-sm text-cyan-700 mt-3">
              <span>🪑</span>
              <span>Child seat requested</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Trip */}
      <Card>
        <CardHeader>
          <CardTitle>
            <SectionHeader icon={Calendar} title="Trip Details" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FieldRow
              label="Booking Type"
              value={
                <span className="inline-flex items-center gap-1.5">
                  {isAirport ? (
                    <Plane className="h-4 w-4" />
                  ) : (
                    <Clock className="h-4 w-4" />
                  )}
                  {isAirport ? "Airport Transfer" : "Full Day Rental"}
                </span>
              }
            />
            <FieldRow
              label="Pickup Date & Time"
              value={formatDateTime(booking.pickupDate)}
            />
          </div>

          {isAirport && (
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Route
              </p>
              <div className="mt-1 inline-flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-blue-50 text-blue-800 border-blue-200"
                >
                  {booking.pickupZone || "—"}
                </Badge>
                <ArrowRight className="h-4 w-4 text-slate-400" />
                <Badge
                  variant="outline"
                  className="bg-green-50 text-green-800 border-green-200"
                >
                  {booking.dropZone || "—"}
                </Badge>
                {booking.airportDirection === "ARRIVAL" && (
                  <Badge className="bg-blue-600">ARRIVAL</Badge>
                )}
                {booking.airportDirection === "DEPARTURE" && (
                  <Badge className="bg-purple-600">DEPARTURE</Badge>
                )}
              </div>
            </div>
          )}

          {!isAirport && booking.package && (
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Package</p>
              <p className="mt-1 text-sm font-medium">
                {booking.package.name}
                {booking.package.durationHours ? ` — ${booking.package.durationHours} hrs` : ""}
              </p>
            </div>
          )}

          {booking.vehicle && (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Vehicle</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">{booking.vehicle.name}</span>
                <Badge variant="outline" className="text-[10px]">{booking.vehicle.category}</Badge>
                <span className="text-xs text-muted-foreground">
                  Seats {booking.vehicle.seatingCapacity}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                Pickup Location
              </p>
              <p className="mt-0.5 whitespace-pre-line text-sm">
                {booking.pickupLocation || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                Drop Location
              </p>
              <p className="mt-0.5 whitespace-pre-line text-sm">
                {booking.dropLocation || "—"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pricing */}
      <Card>
        <CardHeader>
          <CardTitle>
            <SectionHeader icon={Receipt} title="Pricing" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(() => {
            const priceAED = booking.priceAED ?? booking.totalPrice
            const priceUSD = booking.priceUSD ?? aedToUsd(priceAED)
            const display = currency === "USD" ? priceUSD : priceAED
            return (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Charged in AED</span>
                  <span className="font-medium">{formatCurrency(priceAED, "AED")}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Equivalent in USD</span>
                  <span className="font-medium">{formatCurrency(priceUSD, "USD")}</span>
                </div>
                {booking.exchangeRate && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Exchange rate</span>
                    <span>1 USD = {booking.exchangeRate} AED</span>
                  </div>
                )}
                {booking.currency && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Booked in</span>
                    <Badge variant="outline">{booking.currency}</Badge>
                  </div>
                )}
                <div className="border-t pt-3 flex items-center justify-between">
                  <span className="text-sm font-medium">Total ({currency})</span>
                  <span className="text-2xl font-bold tracking-tight">
                    {formatCurrency(display, currency)}
                  </span>
                </div>
              </>
            )
          })()}
        </CardContent>
      </Card>

      {/* Notes */}
      {booking.notes && (
        <Card>
          <CardHeader>
            <CardTitle>
              <SectionHeader title="Special Instructions" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <blockquote className="border-l-4 border-slate-300 bg-slate-50 px-4 py-3 italic text-slate-700 whitespace-pre-line">
              {booking.notes}
            </blockquote>
          </CardContent>
        </Card>
      )}

      {/* Refund Requests */}
      {refundRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              <SectionHeader title="Refund Requests" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Suggested</TableHead>
                  <TableHead className="text-right">Approved</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reviewed By</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {refundRequests.map((r) => (
                  <TableRow
                    key={r.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => navigate(`/admin/refunds/${r.id}`)}
                  >
                    <TableCell>
                      <RefundTypeBadge type={r.requestType} />
                    </TableCell>
                    <TableCell className="text-right">
                      {formatPrice(r.suggestedAmount, currency)}
                    </TableCell>
                    <TableCell className="text-right">
                      {r.approvedAmount != null
                        ? formatPrice(r.approvedAmount, currency)
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <RefundStatusBadge status={r.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {r.adminId ? r.adminId.slice(-8) : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(r.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>
            <SectionHeader icon={Receipt} title="Wallet Activity" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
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
                {transactions.map((t) => {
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

      <LifecycleModal
        open={!!lifecycleAction}
        onOpenChange={(o) => !o && setLifecycleAction(null)}
        action={lifecycleAction || "confirm"}
        bookingId={booking.id}
      />
      <CompanyCancelModal
        open={companyCancelOpen}
        onOpenChange={setCompanyCancelOpen}
        booking={booking}
      />
    </div>
  )
}
