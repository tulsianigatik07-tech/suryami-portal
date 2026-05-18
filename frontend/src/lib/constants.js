export const BOOKING_TYPES = [
  { value: "AIRPORT_TRANSFER", label: "Airport Transfer" },
  { value: "FULL_DAY", label: "Full Day" },
]

// Operating countries — order matters for prefix matching (longer dials first)
export const COUNTRIES = [
  { code: "AE", name: "UAE", dial: "+971", flag: "🇦🇪" },
  { code: "SA", name: "Saudi Arabia", dial: "+966", flag: "🇸🇦" },
  { code: "OM", name: "Oman", dial: "+968", flag: "🇴🇲" },
  { code: "QA", name: "Qatar", dial: "+974", flag: "🇶🇦" },
  { code: "BH", name: "Bahrain", dial: "+973", flag: "🇧🇭" },
  { code: "KW", name: "Kuwait", dial: "+965", flag: "🇰🇼" },
  { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
  { code: "GB", name: "UK", dial: "+44", flag: "🇬🇧" },
  { code: "US", name: "USA", dial: "+1", flag: "🇺🇸" },
]

export function countryFromPhone(phone) {
  if (!phone) return null
  const cleaned = phone.replace(/[\s\-()]/g, "")
  const sorted = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length)
  return sorted.find((c) => cleaned.startsWith(c.dial)) || null
}
