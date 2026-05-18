import * as XLSX from "xlsx"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { format } from "date-fns"
import { formatCurrency, formatDate, formatDateTime } from "./format"

// ─── Common helpers ───────────────────────────────────────────────────────

const stamp = () => format(new Date(), "yyyy-MM-dd-HHmmss")
const generatedLine = () => `Generated on ${format(new Date(), "MMM dd, yyyy 'at' h:mm a")}`

const truncate = (s, n) => {
  if (!s) return ""
  const str = String(s)
  return str.length > n ? `${str.slice(0, n - 1)}…` : str
}

const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

const typeLabel = (t) =>
  t === "AIRPORT_TRANSFER" ? "Airport Transfer" : t === "FULL_DAY" ? "Full Day" : t || ""

const refundTypeLabel = (t) =>
  ({
    CANCELLATION: "Cancellation",
    SERVICE_ISSUE: "Service Issue",
    COMPANY_CANCELLATION: "Company Cancel",
  }[t] || t || "")

// Render a filterSummary object into [k, v] rows for Excel sheet
function filterRows(filterSummary) {
  const rows = [["Filter", "Value"]]
  const entries = Object.entries(filterSummary || {}).filter(
    ([, v]) => v !== null && v !== undefined && v !== "" && v !== "ALL"
  )
  if (entries.length === 0) {
    rows.push(["(none)", "No filters applied"])
  } else {
    for (const [k, v] of entries) rows.push([k, String(v)])
  }
  rows.push([])
  rows.push(["Generated", format(new Date(), "MMM dd, yyyy 'at' h:mm a")])
  return rows
}

// One-line summary string for PDF subheader
function filterSummaryLine(filterSummary) {
  const entries = Object.entries(filterSummary || {}).filter(
    ([, v]) => v !== null && v !== undefined && v !== "" && v !== "ALL"
  )
  if (entries.length === 0) return "Filters: none"
  return entries.map(([k, v]) => `${k}: ${v}`).join(" | ")
}

function downloadPdfHeader(doc, title, filterSummary) {
  doc.setFont("helvetica", "bold")
  doc.setFontSize(16)
  const pageWidth = doc.internal.pageSize.getWidth()
  doc.text(title, pageWidth / 2, 14, { align: "center" })

  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  doc.text(generatedLine(), pageWidth / 2, 20, { align: "center" })

  const summary = filterSummaryLine(filterSummary)
  const wrapped = doc.splitTextToSize(summary, pageWidth - 20)
  doc.text(wrapped, 10, 26)

  // Return the y where table should start
  return 26 + wrapped.length * 4 + 2
}

function attachPageFooter(doc) {
  const pageCount = doc.internal.getNumberOfPages()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFont("helvetica", "normal")
    doc.setFontSize(9)
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 10, pageHeight - 8, {
      align: "right",
    })
  }
}

// ─── Bookings ─────────────────────────────────────────────────────────────

export function exportBookingsToExcel(bookings, filterSummary = {}) {
  const header = [
    "Booking ID",
    "Booking Date",
    "Pickup Date",
    "Type",
    "Pickup Zone",
    "Drop Zone",
    "Pickup Location",
    "Drop Location",
    "Passenger Name",
    "Passenger Phone",
    "Passenger Count",
    "Flight Number",
    "Agent Name",
    "Agent Email",
    "Company Name",
    "Total Price",
    "Status",
    "Child Seat",
    "Notes",
  ]

  const rows = bookings.map((b) => [
    b.id || "",
    b.createdAt ? formatDateTime(b.createdAt) : "",
    b.pickupDate ? formatDateTime(b.pickupDate) : "",
    typeLabel(b.bookingType),
    b.pickupZone || "",
    b.dropZone || "",
    b.pickupLocation || "",
    b.dropLocation || "",
    b.passengerName || "",
    b.passengerPhone || "",
    b.passengerCount ?? "",
    b.flightNumber || "",
    b.user?.name || "",
    b.user?.email || "",
    b.user?.companyName || "",
    num(b.totalPrice),
    b.status || "",
    Array.isArray(b.addOns) && b.addOns.includes("CHILD_SEAT") ? "Yes" : "",
    truncate(b.notes, 100),
  ])

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows])
  // Auto column widths (rough heuristic)
  ws["!cols"] = header.map((h, i) => {
    const maxLen = Math.max(
      h.length,
      ...rows.map((r) => String(r[i] ?? "").length)
    )
    return { wch: Math.min(maxLen + 2, 50) }
  })
  XLSX.utils.book_append_sheet(wb, ws, "Bookings")

  const filtersSheet = XLSX.utils.aoa_to_sheet(filterRows(filterSummary))
  filtersSheet["!cols"] = [{ wch: 24 }, { wch: 60 }]
  XLSX.utils.book_append_sheet(wb, filtersSheet, "Filters Applied")

  XLSX.writeFile(wb, `Suryami-Bookings-${stamp()}.xlsx`)
}

export function exportBookingsToPDF(bookings, filterSummary = {}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
  const startY = downloadPdfHeader(
    doc,
    "Suryami Airport Transfers — Bookings Report",
    filterSummary
  )

  const head = [
    [
      "ID",
      "Booked",
      "Pickup",
      "Type",
      "Route",
      "Passenger",
      "Agent",
      "Price",
      "Status",
    ],
  ]

  const body = bookings.map((b) => [
    b.id ? b.id.slice(-8).toUpperCase() : "",
    b.createdAt ? formatDate(b.createdAt) : "",
    b.pickupDate ? formatDate(b.pickupDate) : "",
    truncate(typeLabel(b.bookingType), 12),
    b.bookingType === "AIRPORT_TRANSFER"
      ? `${b.pickupZone || "?"} → ${b.dropZone || "?"}`
      : "Full Day",
    truncate(b.passengerName, 24),
    truncate(b.user?.name || "", 24),
    formatCurrency(b.totalPrice),
    b.status || "",
  ])

  autoTable(doc, {
    head,
    body,
    startY,
    styles: { fontSize: 8, cellPadding: 2, overflow: "linebreak" },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 8, right: 8 },
  })

  attachPageFooter(doc)
  doc.save(`Suryami-Bookings-${stamp()}.pdf`)
}

// ─── Refunds ──────────────────────────────────────────────────────────────

export function exportRefundsToExcel(refunds, filterSummary = {}) {
  const header = [
    "Refund ID",
    "Booking ID",
    "Type",
    "Status",
    "Suggested Amount",
    "Approved Amount",
    "Reason",
    "Admin Note",
    "Created At",
    "Reviewed At",
    "Reviewed By",
    "Agent Name",
    "Agent Email",
    "Passenger Name",
    "Booking Total Price",
  ]

  const rows = refunds.map((r) => [
    r.id || "",
    r.booking?.id || r.bookingId || "",
    refundTypeLabel(r.requestType),
    r.status || "",
    num(r.suggestedAmount),
    r.approvedAmount != null ? num(r.approvedAmount) : "",
    r.reason || "",
    r.adminNote || "",
    r.createdAt ? formatDateTime(r.createdAt) : "",
    r.reviewedAt ? formatDateTime(r.reviewedAt) : "",
    r.adminId || "",
    r.booking?.user?.name || "",
    r.booking?.user?.email || "",
    r.booking?.passengerName || "",
    r.booking?.totalPrice != null ? num(r.booking.totalPrice) : "",
  ])

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows])
  ws["!cols"] = header.map((h, i) => {
    const maxLen = Math.max(
      h.length,
      ...rows.map((r) => String(r[i] ?? "").length)
    )
    return { wch: Math.min(maxLen + 2, 50) }
  })
  XLSX.utils.book_append_sheet(wb, ws, "Refunds")

  const filtersSheet = XLSX.utils.aoa_to_sheet(filterRows(filterSummary))
  filtersSheet["!cols"] = [{ wch: 24 }, { wch: 60 }]
  XLSX.utils.book_append_sheet(wb, filtersSheet, "Filters Applied")

  XLSX.writeFile(wb, `Suryami-Refunds-${stamp()}.xlsx`)
}

export function exportRefundsToPDF(refunds, filterSummary = {}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
  const startY = downloadPdfHeader(
    doc,
    "Suryami Airport Transfers — Refunds Report",
    filterSummary
  )

  const head = [
    [
      "Refund ID",
      "Booking",
      "Type",
      "Status",
      "Suggested",
      "Approved",
      "Passenger",
      "Created",
    ],
  ]

  const body = refunds.map((r) => [
    r.id ? r.id.slice(-8).toUpperCase() : "",
    r.booking?.id ? r.booking.id.slice(-8).toUpperCase() : "",
    refundTypeLabel(r.requestType),
    r.status || "",
    formatCurrency(r.suggestedAmount),
    r.approvedAmount != null ? formatCurrency(r.approvedAmount) : "—",
    truncate(r.booking?.passengerName, 24),
    r.createdAt ? formatDate(r.createdAt) : "",
  ])

  autoTable(doc, {
    head,
    body,
    startY,
    styles: { fontSize: 8, cellPadding: 2, overflow: "linebreak" },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 8, right: 8 },
  })

  attachPageFooter(doc)
  doc.save(`Suryami-Refunds-${stamp()}.pdf`)
}
