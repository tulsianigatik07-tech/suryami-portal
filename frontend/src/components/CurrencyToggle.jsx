import { useCurrencyStore } from "@/store/currencyStore"
import { SUPPORTED_CURRENCIES } from "@/lib/currency"
import { cn } from "@/lib/utils"

export default function CurrencyToggle({ className }) {
  const currency = useCurrencyStore((s) => s.currency)
  const setCurrency = useCurrencyStore((s) => s.setCurrency)

  return (
    <div
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 p-0.5",
        className
      )}
      role="group"
      aria-label="Select display currency"
    >
      {SUPPORTED_CURRENCIES.map((code) => {
        const active = currency === code
        return (
          <button
            key={code}
            type="button"
            onClick={() => setCurrency(code)}
            aria-pressed={active}
            className={cn(
              "px-2.5 py-1 text-xs font-semibold rounded-sm transition",
              active
                ? "bg-slate-900 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {code}
          </button>
        )
      })}
    </div>
  )
}
