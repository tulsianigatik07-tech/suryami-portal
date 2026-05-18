import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import toast from "react-hot-toast"
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Copy,
  MapPin,
  Plane,
  Receipt,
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
import CancelBookingModal from "@/components/CancelBookingModal"
import ServiceComplaintModal from "@/components/ServiceComplaintModal"
import CurrencyToggle from "@/components/CurrencyToggle"
import { useBookingQuery } from "@/api/bookings"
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

function LoadingSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  )
}

export default function BookingDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [complaintOpen, setComplaintOpen] = useState(false)

  const bookingQuery = useBookingQuery(id)
  const booking = bookingQuery.data?.booking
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

  if (bookingQuery.isLoading) return <LoadingSkeleton />

  if (bookingQuery.isError || !booking) {
    return (
      <div className="mx-auto max-w-md p-6">
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="space-y-3 p-6 text-center">
            <p className="text-destructive font-medium">
              Booking not found or failed to load
            </p>
            <Button asChild variant="outline">
              <Link to="/bookings">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Bookings
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isAirport = booking.bookingType === "AIRPORT_TRANSFER"
  const status = booking.status
  const transactions = booking.transactions ?? []
  const refundRequest =
    booking.refundRequests?.[0] || booking.refundRequest || null
  const showCancel = status === "PENDING" || status === "CONFIRMED"
  const showComplaint = status === "COMPLETED"
  const isOngoing = status === "ONGOING"
  const isPostCancel = status === "CANCELLED" || status === "REFUND_PENDING"

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      <header className="sticky top-0 z-10 border-b bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/bookings")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <h1 className="text-lg font-semibold">Booking Detail</h1>
          </div>
          <CurrencyToggle />
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        {/* Card 1: Header / Hero */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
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
                <div className="flex items-center gap-3">
                  <StatusBadge status={status} className="text-sm px-3 py-1" />
                </div>
                <p className="text-xs text-muted-foreground">
                  Created on {formatDate(booking.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {showCancel && (
                  <Button
                    variant="destructive"
                    onClick={() => setCancelOpen(true)}
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Cancel Booking
                  </Button>
                )}
                {showComplaint && (
                  <Button
                    className="bg-orange-600 hover:bg-orange-700"
                    onClick={() => setComplaintOpen(true)}
                  >
                    <AlertTriangle className="mr-2 h-4 w-4" />
                    Report a Problem
                  </Button>
                )}
                {isOngoing && (
                  <span className="text-sm text-muted-foreground">
                    Ride in progress — no actions available
                  </span>
                )}
                {isPostCancel && (
                  <span className="text-sm text-muted-foreground">
                    Cancellation processed — refund handled by admin
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Passenger */}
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
              <FieldRow
                label="Number of passengers"
                value={booking.passengerCount}
              />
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

        {/* Card 3: Trip */}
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
                  {!booking.airportDirection && (
                    <Badge variant="outline">Zone Transfer</Badge>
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

        {/* Card 4: Pricing */}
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
                    <span className="text-sm font-medium">
                      Total ({currency})
                    </span>
                    <span className="text-2xl font-bold tracking-tight">
                      {formatCurrency(display, currency)}
                    </span>
                  </div>
                </>
              )
            })()}
            {refundRequest && (
              <div className="rounded-md border border-orange-200 bg-orange-50 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-orange-900 font-medium">
                    Refund Requested
                  </span>
                  <span className="font-semibold text-orange-900">
                    {formatPrice(
                      refundRequest.refundAmount ?? refundRequest.suggestedAmount,
                      currency
                    )}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-orange-800">Refund Status</span>
                  <Badge variant="outline" className="bg-white">
                    {refundRequest.status}
                  </Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card 5: Notes (conditional) */}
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

        {/* Card 6: Transactions */}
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
      </main>

      <CancelBookingModal
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        booking={booking}
      />
      <ServiceComplaintModal
        open={complaintOpen}
        onOpenChange={setComplaintOpen}
        booking={booking}
      />
    </div>
  )
}
