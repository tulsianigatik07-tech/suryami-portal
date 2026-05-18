import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import toast from "react-hot-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import CurrencyToggle from "@/components/CurrencyToggle"
import { useTopupMutation } from "@/api/wallet"
import { useCurrencyStore } from "@/store/currencyStore"
import {
  formatCurrency,
  aedToUsd,
  usdToAed,
  EXCHANGE_RATE_USD_TO_AED,
} from "@/lib/currency"

// Stored as AED. Quick amounts shown per currency.
const QUICK_AMOUNTS_AED = [500, 1000, 5000, 10000]
const QUICK_AMOUNTS_USD = [100, 250, 1000, 2500]

const topupSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: "Enter a valid amount" })
    .positive("Amount must be greater than 0"),
})

export default function TopupModal({ open, onOpenChange }) {
  const currency = useCurrencyStore((s) => s.currency)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(topupSchema),
    defaultValues: { amount: currency === "USD" ? 250 : 1000 },
  })

  useEffect(() => {
    if (!open) reset({ amount: currency === "USD" ? 250 : 1000 })
  }, [open, currency, reset])

  const inputAmount = Number(watch("amount") || 0)
  const aedEquivalent = currency === "USD" ? usdToAed(inputAmount) : inputAmount

  const mutation = useTopupMutation({
    onSuccess: (_data, variables) => {
      toast.success(`${formatCurrency(variables, "AED")} added to wallet`)
      onOpenChange(false)
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || "Top-up failed")
    },
  })

  const onSubmit = (values) => {
    // Always submit AED to backend
    const aedAmount = currency === "USD" ? usdToAed(values.amount) : values.amount
    if (aedAmount < 100) {
      toast.error(`Minimum top-up is ${formatCurrency(100, "AED")}`)
      return
    }
    if (aedAmount > 100000) {
      toast.error(`Maximum top-up is ${formatCurrency(100000, "AED")}`)
      return
    }
    mutation.mutate(aedAmount)
  }

  const quickAmounts = currency === "USD" ? QUICK_AMOUNTS_USD : QUICK_AMOUNTS_AED

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <DialogTitle>Top Up Wallet</DialogTitle>
              <DialogDescription>
                Add funds to your wallet. Mock top-up — no real payment processed.
              </DialogDescription>
            </div>
            <CurrencyToggle />
          </div>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount ({currency})</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min={0}
              {...register("amount")}
            />
            {errors.amount && (
              <p className="text-sm text-destructive">{errors.amount.message}</p>
            )}
            {inputAmount > 0 && (
              <p className="text-xs text-muted-foreground">
                {currency === "USD"
                  ? `≈ ${formatCurrency(aedEquivalent, "AED")} (charged at 1 USD = ${EXCHANGE_RATE_USD_TO_AED} AED)`
                  : `≈ ${formatCurrency(aedToUsd(inputAmount), "USD")}`}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {quickAmounts.map((amt) => (
              <Button
                key={amt}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setValue("amount", amt, { shouldValidate: true })}
              >
                {formatCurrency(amt, currency)}
              </Button>
            ))}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Processing..." : "Top Up"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
