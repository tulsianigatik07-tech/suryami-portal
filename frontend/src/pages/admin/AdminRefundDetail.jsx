import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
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
import RefundStatusBadge from "@/components/RefundStatusBadge"
import RefundTypeBadge from "@/components/RefundTypeBadge"
import TransactionTypeBadge from "@/components/TransactionTypeBadge"
import ApproveRefundModal from "@/components/admin/ApproveRefundModal"
import RejectRefundModal from "@/components/admin/RejectRefundModal"
import { useAdminRefundQuery, useAdminBookingQuery } from "@/api/admin"
import { formatDate, formatDateTime } from "@/lib/format"
import { formatPrice } from "@/lib/currency"
import { useCurrencyStore } from "@/store/currencyStore"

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

const CREDIT_TYPES = new Set(["CREDIT", "CREDIT_REFUND", "CREDIT_AMENDMENT"])

export default function AdminRefundDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const currency = useCurrencyStore((s) => s.currency)
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)

  const refundQuery = useAdminRefundQuery(id)
  const refund = refundQuery.data?.refund

  // Fetch the parent booking to get user info (refund detail's booking is bare)
  const bookingId = refund?.bookingId
  const bookingQuery = useAdminBookingQuery(bookingId)
  const fullBooking = bookingQuery.data?.booking

  if (refundQuery.isLoading) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (refundQuery.isError || !refund) {
    return (
      <div className="p-6">
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="space-y-3 p-6 text-center">
            <p className="font-medium text-destructive">
              Refund not found or failed to load
            </p>
            <Button asChild variant="outline">
              <Link to="/admin/refunds">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Refunds
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isPending = refund.status === "PENDING"
  const isApproved = refund.status === "APPROVED"
  const transactions = refund.transactions ?? []

  // refund.booking shape from refundService.getRefundRequestById
  // is `booking: true` so it has all booking fields, but no nested user.
  // Use fullBooking from useAdminBookingQuery to get user data.
  const booking = refund.booking
  const refundForModal = { ...refund, booking: fullBooking || booking }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Button variant="ghost" size="sm" onClick={() => navigate("/admin/refunds")}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Refunds
      </Button>

      {/* Header card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs uppercase tracking-wide text-slate-500">
                  Refund ID
                </span>
                <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-sm">
                  {refund.id}
                </code>
              </div>
              <div className="flex items-center gap-2">
                <RefundTypeBadge type={refund.requestType} />
                <RefundStatusBadge status={refund.status} className="text-sm px-3 py-1" />
              </div>
              <p className="text-xs text-muted-foreground">
                Created on {formatDate(refund.createdAt)}
              </p>
              {refund.reason && (
                <div className="mt-3 rounded-md bg-slate-50 p-3 text-sm">
                  <p className="text-xs uppercase tracking-wide text-slate-500 mb-1">
                    Reason
                  </p>
                  <p className="whitespace-pre-line">{refund.reason}</p>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isPending && (
                <>
                  <Button
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => setApproveOpen(true)}
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Approve Refund
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => setRejectOpen(true)}
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject Refund
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Booking summary */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>
            <SectionHeader icon={Calendar} title="Booking Summary" />
          </CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link to={`/admin/bookings/${booking?.id}`}>
              View Full Booking
              <ExternalLink className="ml-1 h-3 w-3" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FieldRow label="Passenger" value={booking?.passengerName} />
            <FieldRow
              label="Booking Type"
              value={
                booking?.bookingType === "AIRPORT_TRANSFER"
                  ? "Airport Transfer"
                  : booking?.bookingType === "FULL_DAY"
                    ? "Full Day Rental"
                    : "—"
              }
            />
            <FieldRow
              label="Pickup Date"
              value={formatDateTime(booking?.pickupDate)}
            />
            {booking?.bookingType === "AIRPORT_TRANSFER" && (
              <div className="md:col-span-2">
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Route
                </p>
                <div className="mt-0.5 inline-flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className="bg-blue-50 text-blue-800 border-blue-200"
                  >
                    {booking?.pickupZone}
                  </Badge>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                  <Badge
                    variant="outline"
                    className="bg-green-50 text-green-800 border-green-200"
                  >
                    {booking?.dropZone}
                  </Badge>
                </div>
              </div>
            )}
            <FieldRow
              label="Total Price"
              value={formatPrice(booking?.priceAED ?? booking?.totalPrice, currency)}
            />
          </div>

          {fullBooking?.user && (
            <div className="mt-4 rounded-md border bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500 flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                Agent
              </p>
              <p className="mt-1 text-sm font-medium">
                {fullBooking.user.name}{" "}
                <span className="text-xs text-muted-foreground">
                  ({fullBooking.user.email})
                </span>
              </p>
              {fullBooking.user.companyName && (
                <p className="text-xs text-muted-foreground">
                  {fullBooking.user.companyName}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Refund details */}
      <Card>
        <CardHeader>
          <CardTitle>
            <SectionHeader icon={Receipt} title="Refund Details" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FieldRow
              label="Suggested Amount"
              value={formatPrice(refund.suggestedAmount, currency)}
            />
            <FieldRow
              label="Approved Amount"
              value={
                refund.approvedAmount != null
                  ? formatPrice(refund.approvedAmount, currency)
                  : "—"
              }
            />
            <FieldRow
              label="Status"
              value={<RefundStatusBadge status={refund.status} />}
            />
          </div>

          {isPending ? (
            <div className="rounded-md border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900">
              Awaiting your decision
            </div>
          ) : (
            <div className="space-y-2 rounded-md border bg-slate-50 p-3 text-sm">
              <FieldRow
                label="Reviewed By"
                value={refund.adminId ? `Admin · ${refund.adminId.slice(-8)}` : "—"}
              />
              <FieldRow
                label="Reviewed At"
                value={formatDateTime(refund.reviewedAt)}
              />
              {refund.adminNote && (
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Admin Note
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-sm">
                    {refund.adminNote}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transactions (only if approved + has txns) */}
      {isApproved && transactions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              <SectionHeader icon={Receipt} title="Refund Transactions" />
            </CardTitle>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>
      )}

      <ApproveRefundModal
        open={approveOpen}
        onOpenChange={setApproveOpen}
        refund={refundForModal}
      />
      <RejectRefundModal
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        refund={refundForModal}
      />
    </div>
  )
}
