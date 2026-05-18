import { format, formatDistanceToNow, parseISO } from "date-fns"
import { formatPrice } from "./currency"

const toDate = (value) => (value instanceof Date ? value : parseISO(value))

// formatCurrency now expects priceAED + display currency.
// Signature: formatCurrency(amountAED, currency = "AED")
// Existing callers passing only one argument get AED-formatted output.
export const formatCurrency = formatPrice

export function formatDate(dateString) {
  if (!dateString) return "—"
  return format(toDate(dateString), "MMM dd, yyyy")
}

export function formatDateTime(dateString) {
  if (!dateString) return "—"
  return format(toDate(dateString), "MMM dd, yyyy 'at' h:mm a")
}

export function formatRelativeTime(dateString) {
  if (!dateString) return "—"
  return formatDistanceToNow(toDate(dateString), { addSuffix: true })
}
