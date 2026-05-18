import { useMemo, useState, useEffect } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import toast from "react-hot-toast"
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plane,
  Search,
  X,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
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
import StatusBadge from "@/components/StatusBadge"
import { useAdminBookingsQuery, fetchAllAdminBookings } from "@/api/admin"
import { useDebounce } from "@/hooks/useDebounce"
import { formatDate, formatDateTime } from "@/lib/format"
import { formatPrice } from "@/lib/currency"
import { useCurrencyStore } from "@/store/currencyStore"
import {
  exportBookingsToExcel,
  exportBookingsToPDF,
} from "@/lib/exportUtils"
import { countryFromPhone } from "@/lib/constants"

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "ONGOING", label: "Ongoing" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUND_PENDING", label: "Refund Pending" },
]

const TYPE_OPTIONS = [
  { value: "ALL", label: "All Types" },
  { value: "AIRPORT_TRANSFER", label: "Airport Transfer" },
  { value: "FULL_DAY", label: "Full Day" },
]

const DATE_KEYS = [
  "bookingDateFrom",
  "bookingDateTo",
  "pickupDateFrom",
  "pickupDateTo",
]

const PAGE_SIZE = 20

const shortId = (id) => (id ? id.slice(-8).toUpperCase() : "—")

// User typed YYYY-MM-DD. Convert "to" date to end-of-day so the backend includes
// records from the entire day, not just midnight.
const toIsoBound = (ymd, kind) => {
  if (!ymd) return undefined
  const d = new Date(`${ymd}T00:00:00`)
  if (Number.isNaN(d.getTime())) return undefined
  if (kind === "end") d.setHours(23, 59, 59, 999)
  return d.toISOString()
}

function TypeBadge({ type }) {
  const isAirport = type === "AIRPORT_TRANSFER"
  return (
    <Badge
      variant="outline"
      className={`font-medium ${
        isAirport
          ? "bg-blue-50 text-blue-800 border-blue-200"
          : "bg-purple-50 text-purple-800 border-purple-200"
      }`}
    >
      {isAirport ? (
        <Plane className="mr-1 h-3 w-3" />
      ) : (
        <Clock className="mr-1 h-3 w-3" />
      )}
      {isAirport ? "Airport" : "Full Day"}
    </Badge>
  )
}

function FilterPill({ label, onClear }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
      {label}
      <button
        type="button"
        onClick={onClear}
        className="rounded-full p-0.5 hover:bg-slate-200"
        aria-label={`Clear ${label}`}
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  )
}

export default function AdminBookings() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currency = useCurrencyStore((s) => s.currency)

  const status = searchParams.get("status") || "ALL"
  const bookingType = searchParams.get("type") || "ALL"
  const page = Math.max(1, Number(searchParams.get("page") || 1))
  const bookingDateFrom = searchParams.get("bookingDateFrom") || ""
  const bookingDateTo = searchParams.get("bookingDateTo") || ""
  const pickupDateFrom = searchParams.get("pickupDateFrom") || ""
  const pickupDateTo = searchParams.get("pickupDateTo") || ""
  const hasChildSeat = searchParams.get("hasChildSeat") === "true"

  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "")
  const debouncedSearch = useDebounce(searchInput, 300)

  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    if (debouncedSearch) next.set("q", debouncedSearch)
    else next.delete("q")
    if (next.toString() !== searchParams.toString())
      setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const queryParams = useMemo(() => {
    const p = { page, limit: PAGE_SIZE }
    if (status !== "ALL") p.status = status
    if (bookingType !== "ALL") p.bookingType = bookingType
    const bdf = toIsoBound(bookingDateFrom, "start")
    const bdt = toIsoBound(bookingDateTo, "end")
    const pdf = toIsoBound(pickupDateFrom, "start")
    const pdt = toIsoBound(pickupDateTo, "end")
    if (bdf) p.bookingDateFrom = bdf
    if (bdt) p.bookingDateTo = bdt
    if (pdf) p.pickupDateFrom = pdf
    if (pdt) p.pickupDateTo = pdt
    if (hasChildSeat) p.hasChildSeat = true
    return p
  }, [
    status,
    bookingType,
    page,
    bookingDateFrom,
    bookingDateTo,
    pickupDateFrom,
    pickupDateTo,
    hasChildSeat,
  ])

  const query = useAdminBookingsQuery(queryParams, {
    refetchOnWindowFocus: true,
  })

  const allBookings = useMemo(() => query.data?.bookings ?? [], [query.data])
  const pagination = query.data?.pagination

  const filtered = useMemo(() => {
    if (!debouncedSearch.trim()) return allBookings
    const q = debouncedSearch.trim().toLowerCase()
    return allBookings.filter(
      (b) =>
        (b.passengerName || "").toLowerCase().includes(q) ||
        (b.user?.name || "").toLowerCase().includes(q) ||
        (b.user?.companyName || "").toLowerCase().includes(q)
    )
  }, [allBookings, debouncedSearch])

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value && value !== "ALL") next.set(key, value)
    else next.delete(key)
    next.delete("page")
    setSearchParams(next, { replace: true })
  }

  const clearParam = (key) => setParam(key, "")

  const clearAll = () => {
    setSearchInput("")
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  const goToPage = (p) => {
    const next = new URLSearchParams(searchParams)
    if (p > 1) next.set("page", String(p))
    else next.delete("page")
    setSearchParams(next)
  }

  const hasActiveFilters =
    status !== "ALL" ||
    bookingType !== "ALL" ||
    !!debouncedSearch ||
    hasChildSeat ||
    DATE_KEYS.some((k) => searchParams.get(k))

  const total = pagination?.total ?? 0
  const totalPages = pagination?.totalPages ?? 1
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const end = Math.min(page * PAGE_SIZE, total)

  // Backend filters that drive the export fetch (no page/limit/search).
  const exportFilters = useMemo(() => {
    const f = {}
    if (status !== "ALL") f.status = status
    if (bookingType !== "ALL") f.bookingType = bookingType
    const bdf = toIsoBound(bookingDateFrom, "start")
    const bdt = toIsoBound(bookingDateTo, "end")
    const pdf = toIsoBound(pickupDateFrom, "start")
    const pdt = toIsoBound(pickupDateTo, "end")
    if (bdf) f.bookingDateFrom = bdf
    if (bdt) f.bookingDateTo = bdt
    if (pdf) f.pickupDateFrom = pdf
    if (pdt) f.pickupDateTo = pdt
    if (hasChildSeat) f.hasChildSeat = true
    return f
  }, [
    status,
    bookingType,
    bookingDateFrom,
    bookingDateTo,
    pickupDateFrom,
    pickupDateTo,
    hasChildSeat,
  ])

  const filterSummary = useMemo(
    () => ({
      status: status !== "ALL" ? status : null,
      bookingType:
        bookingType !== "ALL"
          ? TYPE_OPTIONS.find((t) => t.value === bookingType)?.label
          : null,
      search: debouncedSearch || null,
      bookingDateFrom: bookingDateFrom || null,
      bookingDateTo: bookingDateTo || null,
      pickupDateFrom: pickupDateFrom || null,
      pickupDateTo: pickupDateTo || null,
    }),
    [
      status,
      bookingType,
      debouncedSearch,
      bookingDateFrom,
      bookingDateTo,
      pickupDateFrom,
      pickupDateTo,
    ]
  )

  const [exportingExcel, setExportingExcel] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const exporting = exportingExcel || exportingPdf

  const applyClientSearch = (list) => {
    if (!debouncedSearch.trim()) return list
    const q = debouncedSearch.trim().toLowerCase()
    return list.filter(
      (b) =>
        (b.passengerName || "").toLowerCase().includes(q) ||
        (b.user?.name || "").toLowerCase().includes(q) ||
        (b.user?.companyName || "").toLowerCase().includes(q)
    )
  }

  const runExport = async (kind) => {
    const setLoading = kind === "excel" ? setExportingExcel : setExportingPdf
    setLoading(true)
    const loadingToast = toast.loading(
      "Preparing export... fetching all matching bookings"
    )
    try {
      const all = await fetchAllAdminBookings(exportFilters).catch((err) => {
        throw new Error(
          err?.response?.data?.error ||
            "Failed to load data for export. Try again."
        )
      })
      const final = applyClientSearch(all)
      if (final.length === 0) {
        toast.dismiss(loadingToast)
        toast("No bookings to export", { icon: "ℹ️" })
        return
      }
      try {
        if (kind === "excel") exportBookingsToExcel(final, filterSummary)
        else exportBookingsToPDF(final, filterSummary)
      } catch {
        throw new Error(
          "Failed to generate file. Try again or use a smaller date range."
        )
      }
      toast.dismiss(loadingToast)
      toast.success(`Exported ${final.length} booking${final.length === 1 ? "" : "s"}`)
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
          <h1 className="text-2xl font-bold tracking-tight">All Bookings</h1>
          <p className="text-sm text-muted-foreground">
            Manage every booking in the system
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

      {/* Filters */}
      <Card>
        <CardContent className="space-y-3 p-4">
          {/* Row 1: search/status/type */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px_180px]">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">
                Search (passenger / agent / company)
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Search..."
                  className="pl-8"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">
                Status
              </label>
              <Select
                value={status}
                onValueChange={(v) => setParam("status", v)}
              >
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
                value={bookingType}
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

          {/* Row 2: date ranges */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-md border border-slate-200 bg-slate-50/50 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                Booking Date
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-500">From</label>
                  <Input
                    type="date"
                    value={bookingDateFrom}
                    onChange={(e) =>
                      setParam("bookingDateFrom", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500">To</label>
                  <Input
                    type="date"
                    value={bookingDateTo}
                    onChange={(e) => setParam("bookingDateTo", e.target.value)}
                    min={bookingDateFrom || undefined}
                  />
                </div>
              </div>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50/50 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                Pickup Date
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-500">From</label>
                  <Input
                    type="date"
                    value={pickupDateFrom}
                    onChange={(e) => setParam("pickupDateFrom", e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500">To</label>
                  <Input
                    type="date"
                    value={pickupDateTo}
                    onChange={(e) => setParam("pickupDateTo", e.target.value)}
                    min={pickupDateFrom || undefined}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="filter-child-seat"
              checked={hasChildSeat}
              onChange={(e) => {
                const next = new URLSearchParams(searchParams)
                if (e.target.checked) next.set("hasChildSeat", "true")
                else next.delete("hasChildSeat")
                next.delete("page")
                setSearchParams(next, { replace: true })
              }}
              className="cursor-pointer"
            />
            <label htmlFor="filter-child-seat" className="text-sm cursor-pointer">
              Child seat only
            </label>
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-slate-500">
                Active filters:
              </span>
              {status !== "ALL" && (
                <FilterPill
                  label={`Status: ${status}`}
                  onClear={() => clearParam("status")}
                />
              )}
              {bookingType !== "ALL" && (
                <FilterPill
                  label={`Type: ${
                    TYPE_OPTIONS.find((t) => t.value === bookingType)?.label
                  }`}
                  onClear={() => clearParam("type")}
                />
              )}
              {debouncedSearch && (
                <FilterPill
                  label={`Search: "${debouncedSearch}"`}
                  onClear={() => {
                    setSearchInput("")
                  }}
                />
              )}
              {bookingDateFrom && (
                <FilterPill
                  label={`Booked from ${formatDate(bookingDateFrom)}`}
                  onClear={() => clearParam("bookingDateFrom")}
                />
              )}
              {bookingDateTo && (
                <FilterPill
                  label={`Booked to ${formatDate(bookingDateTo)}`}
                  onClear={() => clearParam("bookingDateTo")}
                />
              )}
              {pickupDateFrom && (
                <FilterPill
                  label={`Pickup from ${formatDate(pickupDateFrom)}`}
                  onClear={() => clearParam("pickupDateFrom")}
                />
              )}
              {pickupDateTo && (
                <FilterPill
                  label={`Pickup to ${formatDate(pickupDateTo)}`}
                  onClear={() => clearParam("pickupDateTo")}
                />
              )}
              {hasChildSeat && (
                <FilterPill
                  label="Child seat only"
                  onClear={() => clearParam("hasChildSeat")}
                />
              )}
              <Button
                variant="link"
                size="sm"
                className="h-auto px-1 text-xs"
                onClick={clearAll}
              >
                Clear all
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table */}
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
              Failed to load bookings.{" "}
              <Button
                variant="link"
                onClick={() => query.refetch()}
                className="px-1"
              >
                Retry
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <p className="text-muted-foreground">
                {hasActiveFilters
                  ? "No bookings match these filters."
                  : "No bookings found"}
              </p>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={clearAll}>
                  Clear all filters
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Passenger</TableHead>
                  <TableHead title="Child seat" className="text-center">🪑</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Pickup
                    </span>
                  </TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Booking Date
                    </span>
                  </TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((b) => (
                  <TableRow
                    key={b.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => navigate(`/admin/bookings/${b.id}`)}
                  >
                    <TableCell className="font-mono text-xs">
                      {shortId(b.id)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {b.passengerName}
                    </TableCell>
                    <TableCell className="text-center">
                      {Array.isArray(b.addOns) && b.addOns.includes("CHILD_SEAT") ? "🪑" : ""}
                    </TableCell>
                    <TableCell className="text-sm">
                      <div>{b.user?.name || "—"}</div>
                      <div className="text-xs text-muted-foreground">
                        {b.user?.companyName || ""}
                      </div>
                    </TableCell>
                    <TableCell>
                      <TypeBadge type={b.bookingType} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {b.vehicle?.name || "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {b.bookingType === "AIRPORT_TRANSFER"
                        ? `${b.pickupZone || "—"} → ${b.dropZone || "—"}`
                        : (b.package?.name || "—")}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDateTime(b.pickupDate)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPrice(b.priceAED ?? b.totalPrice, currency)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDateTime(b.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {(() => {
                        const c = countryFromPhone(b.passengerPhone)
                        return c ? (
                          <span className="inline-flex items-center gap-1">
                            <span>{c.flag}</span>
                            <span>{c.name}</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )
                      })()}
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

      {pagination && total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            Showing {start} to {end} of {total} bookings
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
