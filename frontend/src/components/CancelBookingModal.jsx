import { useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import toast from "react-hot-toast"
import { differenceInHours } from "date-fns"
import { AlertTriangle, XCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useCancelBookingMutation } from "@/api/bookings"
import { formatCurrency, formatPrice } from "@/lib/currency"

const schema = z.object({
  reason: z
    .string()
    .min(5, "Reason must be at least 5 characters")
    .max(500, "Reason must be under 500 characters"),
})

function calcRefund(totalPrice, hoursUntil) {
  const total = Number(totalPrice || 0)
  if (hoursUntil >= 24) return { pct: 100, amount: total, label: "Full refund applies" }
  if (hoursUntil >= 12) return { pct: 75, amount: total * 0.75, label: "Partial refund (12-24h tier)" }
  if (hoursUntil >= 6) return { pct: 50, amount: total * 0.5, label: "Partial refund (6-12h tier)" }
  return { pct: 0, amount: 0, label: "No refund applies" }
}

export default function CancelBookingModal({ open, onOpenChange, booking }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { reason: "" },
  })

  useEffect(() => {
    if (!open) reset({ reason: "" })
  }, [open, reset])

  const refund = useMemo(() => {
    if (!booking?.pickupDate) return null
    const hours = differenceInHours(new Date(booking.pickupDate), new Date())
    const baseAED = booking.priceAED ?? booking.totalPrice
    return { hours, ...calcRefund(baseAED, hours) }
  }, [booking])

  const mutation = useCancelBookingMutation({
    onSuccess: (data) => {
      const amt = data?.refundCalculation?.refundAmount ?? refund?.amount ?? 0
      toast.success(
        `Booking cancelled. Refund of ${formatCurrency(amt, "AED")} requested — pending admin approval`
      )
      onOpenChange(false)
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || "Cancellation failed")
    },
  })

  const onSubmit = (values) =>
    mutation.mutate({ id: booking.id, reason: values.reason })

  const tierColor =
    refund?.pct === 100
      ? "border-green-200 bg-green-50 text-green-900"
      : refund?.pct === 0
        ? "border-red-200 bg-red-50 text-red-900"
        : "border-amber-200 bg-amber-50 text-amber-900"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-destructive" />
            Cancel Booking
          </DialogTitle>
          <DialogDescription>
            Cancellation triggers a refund request. Refund amount depends on time
            until pickup.
          </DialogDescription>
        </DialogHeader>

        {refund && (
          <div className={`rounded-md border p-3 text-sm ${tierColor}`}>
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="font-semibold">
                  {refund.pct}% refund ({formatCurrency(refund.amount, "AED")} / {formatPrice(refund.amount, "USD")})
                </p>
                <p className="text-xs mt-0.5 opacity-80">
                  {refund.hours > 0
                    ? `~${refund.hours}h until pickup — ${refund.label}`
                    : `Pickup time has passed — ${refund.label}`}
                </p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reason">
              Reason for cancellation <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason"
              rows={3}
              placeholder="Why are you cancelling this booking?"
              {...register("reason")}
            />
            {errors.reason && (
              <p className="text-sm text-destructive">{errors.reason.message}</p>
            )}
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
            <Button
              type="submit"
              variant="destructive"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Cancelling..." : "Confirm Cancellation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
