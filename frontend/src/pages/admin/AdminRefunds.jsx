import { useEffect, useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import toast from "react-hot-toast"
import {
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Loader2,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { useAdminRefundsQuery, fetchAllAdminRefunds } from "@/api/admin"
import { formatDateTime } from "@/lib/format"
import { formatPrice } from "@/lib/currency"
import { useCurrencyStore } from "@/store/currencyStore"
import {
  exportRefundsToExcel,
  exportRefundsToPDF,
} from "@/lib/exportUtils"

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
]

const TYPE_OPTIONS = [
  { value: "ALL", label: "All Types" },
  { value: "CANCELLATION", label: "Cancellation" },
  { value: "SERVICE_ISSUE", label: "Service Issue" },
  { value: "COMPANY_CANCELLATION", label: "Company Cancel" },
]

const PAGE_SIZE = 20
const shortId = (id) => (id ? id.slice(-8).toUpperCase() : "—")

export default function AdminRefunds() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currency = useCurrencyStore((s) => s.currency)

  // Default status to PENDING when none set, but keep URL clean
  const status = searchParams.get("status") || "PENDING"
  const requestType = searchParams.get("type") || "ALL"
  const page = Math.max(1, Number(searchParams.get("page") || 1))

  // If first visit with no params, set default in URL
  useEffect(() => {
    if (!searchParams.get("status")) {
      const next = new URLSearchParams(searchParams)
      next.set("status", "PENDING")
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const queryParams = useMemo(() => {
    const p = { page, limit: PAGE_SIZE }
    if (status !== "ALL") p.status = status
    if (requestType !== "ALL") p.requestType = requestType
    return p
  }, [status, requestType, page])

  const query = useAdminRefundsQuery(queryParams, { refetchOnWindowFocus: true })
  const refunds = query.data?.refunds ?? []
  const pagination = query.data?.pagination
  const total = pagination?.total ?? 0
  const totalPages = pagination?.totalPages ?? 1
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const end = Math.min(page * PAGE_SIZE, total)

  // Always fetch pending count (separate from filter) for header
  const pendingQuery = useAdminRefundsQuery(
    { status: "PENDING", page: 1, limit: 1 },
    { refetchOnWindowFocus: true }
  )
  const pendingTotal = pendingQuery.data?.pagination?.total ?? 0

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value && value !== "ALL") next.set(key, value)
    else next.delete(key)
    next.delete("page")
    setSearchParams(next, { replace: true })
  }

  const goToPage = (p) => {
    const next = new URLSearchParams(searchParams)
    if (p > 1) next.set("page", String(p))
    else next.delete("page")
    setSearchParams(next)
  }

  const exportFilters = useMemo(() => {
    const f = {}
    if (status !== "ALL") f.status = status
    if (requestType !== "ALL") f.requestType = requestType
    return f
  }, [status, requestType])

  const filterSummary = useMemo(
    () => ({
      status: status !== "ALL" ? status : null,
      requestType:
        requestType !== "ALL"
          ? TYPE_OPTIONS.find((t) => t.value === requestType)?.label
          : null,
    }),
    [status, requestType]
  )

  const [exportingExcel, setExportingExcel] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const exporting = exportingExcel || exportingPdf

  const runExport = async (kind) => {
    const setLoading = kind === "excel" ? setExportingExcel : setExportingPdf
    setLoading(true)
    const loadingToast = toast.loading(
      "Preparing export... fetching all matching refunds"
    )
    try {
      const all = await fetchAllAdminRefunds(exportFilters).catch((err) => {
        throw new Error(
          err?.response?.data?.error ||
            "Failed to load data for export. Try again."
        )
      })
      if (all.length === 0) {
        toast.dismiss(loadingToast)
        toast("No refunds to export", { icon: "ℹ️" })
        return
      }
      try {
        if (kind === "excel") exportRefundsToExcel(all, filterSummary)
        else exportRefundsToPDF(all, filterSummary)
      } catch {
        throw new Error(
          "Failed to generate file. Try again or use a smaller filter."
        )
      }
      toast.dismiss(loadingToast)
      toast.success(`Exported ${all.length} refund${all.length === 1 ? "" : "s"}`)
    } catch (err) {
      toast.dismiss(loadingToast)
      toast.error(err.message || "Export failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Refund Requests</h1>
          <p className="text-sm text-muted-foreground">
            {pendingTotal > 0
              ? `${pendingTotal} pending refund${pendingTotal === 1 ? "" : "s"} awaiting review`
              : "No pending refunds"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={exporting}
            onClick={() => runExport("excel")}
          >
            {exportingExcel ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="mr-2 h-4 w-4" />
            )}
            {exportingExcel ? "Exporting..." : "Export Excel"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={exporting}
            onClick={() => runExport("pdf")}
          >
            {exportingPdf ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileText className="mr-2 h-4 w-4" />
            )}
            {exportingPdf ? "Exporting..." : "Export PDF"}
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">
                Status
              </label>
              <Select value={status} onValueChange={(v) => setParam("status", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">Type</label>
              <Select
                value={requestType}
                onValueChange={(v) => setParam("type", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {query.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : query.isError ? (
            <div className="p-6 text-center text-destructive">
              Failed to load refunds.{" "}
              <Button
                variant="link"
                onClick={() => query.refetch()}
                className="px-1"
              >
                Retry
              </Button>
            </div>
          ) : refunds.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">
              No refund requests found
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Refund ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Booking</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {refunds.map((r) => {
                  const pending = r.status === "PENDING"
                  return (
                    <TableRow
                      key={r.id}
                      className={`cursor-pointer hover:bg-slate-50 ${
                        pending ? "bg-yellow-50/60" : ""
                      }`}
                      onClick={() => navigate(`/admin/refunds/${r.id}`)}
                    >
                      <TableCell className="font-mono text-xs">
                        {shortId(r.id)}
                      </TableCell>
                      <TableCell>
                        <RefundTypeBadge type={r.requestType} />
                      </TableCell>
                      <TableCell className="text-sm">
                        <div className="font-medium">
                          {r.booking?.passengerName || "—"}
                        </div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {shortId(r.booking?.id)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatPrice(r.suggestedAmount, currency)}
                      </TableCell>
                      <TableCell>
                        <RefundStatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(r.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`/admin/refunds/${r.id}`)
                          }}
                        >
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {pagination && total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            Showing {start} to {end} of {total} refunds
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => goToPage(page - 1)}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => goToPage(page + 1)}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
