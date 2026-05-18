import { useMemo, useState, useEffect } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import toast from "react-hot-toast"
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plane,
  Plus,
  Receipt,
  Search,
  Clock,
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
import CurrencyToggle from "@/components/CurrencyToggle"
import { useBookingsQuery, fetchAllUserBookings } from "@/api/bookings"
import { formatDateTime } from "@/lib/format"
import { formatPrice } from "@/lib/currency"
import { useCurrencyStore } from "@/store/currencyStore"
import { useDebounce } from "@/hooks/useDebounce"
import {
  exportBookingsToExcel,
  exportBookingsToPDF,
} from "@/lib/exportUtils"

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "ONGOING", label: "Ongoing" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUND_PENDING", label: "Refund Pending" },
]

const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "price_high", label: "Price: High to Low" },
  { value: "price_low", label: "Price: Low to High" },
]

const PAGE_SIZE = 20

function shortId(id) {
  if (!id) return "—"
  return id.slice(-8).toUpperCase()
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

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <Receipt className="h-10 w-10 text-slate-400" />
      <p className="text-muted-foreground">No bookings found</p>
      <Button asChild>
        <Link to="/bookings/new">
          <Plus className="mr-2 h-4 w-4" />
          Create New Booking
        </Link>
      </Button>
    </div>
  )
}

export default function Bookings() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currency = useCurrencyStore((s) => s.currency)

  const status = searchParams.get("status") || "ALL"
  const page = Math.max(1, Number(searchParams.get("page") || 1))
  const sort = searchParams.get("sort") || "newest"

  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "")
  const debouncedSearch = useDebounce(searchInput, 300)

  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    if (debouncedSearch) next.set("q", debouncedSearch)
    else next.delete("q")
    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const queryParams = useMemo(() => {
    const params = { page, limit: PAGE_SIZE }
    if (status !== "ALL") params.status = status
    return params
  }, [status, page])

  const bookingsQuery = useBookingsQuery(queryParams, {
    refetchOnWindowFocus: true,
  })

  const allBookings = useMemo(
    () => bookingsQuery.data?.bookings ?? [],
    [bookingsQuery.data]
  )
  const pagination = bookingsQuery.data?.pagination

  const filtered = useMemo(() => {
    let list = allBookings
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.trim().toLowerCase()
      list = list.filter((b) => (b.passengerName || "").toLowerCase().includes(q))
    }
    const sorted = [...list]
    switch (sort) {
      case "oldest":
        sorted.sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )
        break
      case "price_high":
        sorted.sort((a, b) => Number(b.totalPrice) - Number(a.totalPrice))
        break
      case "price_low":
        sorted.sort((a, b) => Number(a.totalPrice) - Number(b.totalPrice))
        break
      case "newest":
      default:
        sorted.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
    }
    return sorted
  }, [allBookings, debouncedSearch, sort])

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value && value !== "ALL" && value !== "newest") next.set(key, value)
    else next.delete(key)
    if (key !== "page") next.delete("page")
    setSearchParams(next, { replace: true })
  }

  const goToPage = (p) => {
    const next = new URLSearchParams(searchParams)
    if (p > 1) next.set("page", String(p))
    else next.delete("page")
    setSearchParams(next)
  }

  const clearFilters = () => {
    setSearchInput("")
    setSearchParams(new URLSearchParams())
  }

  const hasActiveFilters =
    status !== "ALL" || sort !== "newest" || !!debouncedSearch

  const totalPages = pagination?.totalPages || 1
  const total = pagination?.total || 0
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const end = Math.min(page * PAGE_SIZE, total)

  // Export support
  const exportFilters = useMemo(() => {
    const f = {}
    if (status !== "ALL") f.status = status
    return f
  }, [status])

  const filterSummary = useMemo(
    () => ({
      status: status !== "ALL" ? status : null,
      sort: sort !== "newest" ? sort : null,
      search: debouncedSearch || null,
    }),
    [status, sort, debouncedSearch]
  )

  const [exportingExcel, setExportingExcel] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const exporting = exportingExcel || exportingPdf

  const applyClientSearch = (list) => {
    if (!debouncedSearch.trim()) return list
    const q = debouncedSearch.trim().toLowerCase()
    return list.filter((b) => (b.passengerName || "").toLowerCase().includes(q))
  }

  const runExport = async (kind) => {
    const setLoading = kind === "excel" ? setExportingExcel : setExportingPdf
    setLoading(true)
    const loadingToast = toast.loading(
      "Preparing export... fetching all matching bookings"
    )
    try {
      const all = await fetchAllUserBookings(exportFilters).catch((err) => {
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
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Link>
            </Button>
            <div>
              <h1 className="text-lg font-semibold leading-tight">My Bookings</h1>
              <p className="text-xs text-muted-foreground leading-tight">
                All your airport transfers and full-day rentals
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CurrencyToggle />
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
            <Button asChild size="sm">
              <Link to="/bookings/new">
                <Plus className="mr-2 h-4 w-4" />
                New Booking
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_200px_200px_auto] md:items-end">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">
                  Search by passenger
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Search name..."
                    className="pl-8"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Status</label>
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
                <label className="text-xs font-medium text-slate-600">Sort</label>
                <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            {bookingsQuery.isLoading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : bookingsQuery.isError ? (
              <div className="p-4">
                <ErrorCard
                  message="Failed to load bookings"
                  onRetry={() => bookingsQuery.refetch()}
                />
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState />
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Passenger</TableHead>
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
                        <TableHead>Status</TableHead>
                        <TableHead className="w-20"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((b) => (
                        <TableRow
                          key={b.id}
                          className="cursor-pointer hover:bg-slate-50"
                          onClick={() => navigate(`/bookings/${b.id}`)}
                        >
                          <TableCell className="font-mono text-xs">
                            {shortId(b.id)}
                          </TableCell>
                          <TableCell className="font-medium">
                            {b.passengerName}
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
                              : "—"}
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
                          <TableCell>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation()
                                navigate(`/bookings/${b.id}`)
                              }}
                            >
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile cards */}
                <div className="space-y-2 p-3 md:hidden">
                  {filtered.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => navigate(`/bookings/${b.id}`)}
                      className="w-full rounded-md border bg-white p-3 text-left transition hover:bg-slate-50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{b.passengerName}</p>
                          <p className="font-mono text-xs text-slate-500">
                            {shortId(b.id)}
                          </p>
                        </div>
                        <StatusBadge status={b.status} />
                      </div>
                      <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                        <TypeBadge type={b.bookingType} />
                        {b.bookingType === "AIRPORT_TRANSFER" && (
                          <span className="truncate text-xs">
                            {b.pickupZone} → {b.dropZone}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-slate-500">
                          {formatDateTime(b.pickupDate)}
                        </span>
                        <span className="font-semibold">
                          {formatPrice(b.priceAED ?? b.totalPrice, currency)}
                        </span>
                      </div>
                      {b.vehicle?.name && (
                        <p className="mt-1 text-xs text-slate-500">{b.vehicle.name}</p>
                      )}
                    </button>
                  ))}
                </div>
              </>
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
      </main>
    </div>
  )
}
