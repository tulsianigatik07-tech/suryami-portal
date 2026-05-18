export const EXCHANGE_RATE_USD_TO_AED = 3.67
export const SUPPORTED_CURRENCIES = ["AED", "USD"]

export function aedToUsd(amountAED) {
  if (amountAED === null || amountAED === undefined || amountAED === "") return null
  const num = typeof amountAED === "string" ? Number(amountAED) : amountAED
  if (Number.isNaN(num)) return null
  return Math.round((num / EXCHANGE_RATE_USD_TO_AED) * 100) / 100
}

export function usdToAed(amountUSD) {
  if (amountUSD === null || amountUSD === undefined || amountUSD === "") return null
  const num = typeof amountUSD === "string" ? Number(amountUSD) : amountUSD
  if (Number.isNaN(num)) return null
  return Math.round(num * EXCHANGE_RATE_USD_TO_AED * 100) / 100
}

export function formatCurrency(amount, currency = "AED") {
  if (amount === null || amount === undefined || amount === "") return "—"
  const num = typeof amount === "string" ? Number(amount) : amount
  if (Number.isNaN(num)) return "—"
  const formatter = new Intl.NumberFormat(currency === "AED" ? "en-AE" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return formatter.format(num)
}

export function formatPrice(priceAED, displayCurrency = "AED") {
  if (priceAED === null || priceAED === undefined || priceAED === "") return "—"
  const num = typeof priceAED === "string" ? Number(priceAED) : priceAED
  if (Number.isNaN(num)) return "—"
  if (displayCurrency === "USD") {
    return formatCurrency(aedToUsd(num), "USD")
  }
  return formatCurrency(num, "AED")
}
