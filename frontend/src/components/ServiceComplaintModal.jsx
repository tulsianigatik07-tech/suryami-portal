import { useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import toast from "react-hot-toast"
import { differenceInHours } from "date-fns"
import { AlertTriangle, Clock } from "lucide-react"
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
import { Textarea } from "@/components/ui/textarea"
import { useComplaintMutation } from "@/api/bookings"
import { formatCurrency } from "@/lib/format"

const COMPLAINT_WINDOW_HOURS = 24

const buildSchema = (maxAmount) =>
  z.object({
    reason: z
      .string()
      .min(10, "Reason must be at least 10 characters")
      .max(1000, "Reason must be under 1000 characters"),
    suggestedAmount: z.coerce
      .number({ invalid_type_error: "Enter a valid amount" })
      .min(1, "Minimum AED 1")
      .max(maxAmount, `Cannot exceed booking total (AED ${maxAmount})`),
  })

export default function ServiceComplaintModal({ open, onOpenChange, booking }) {
  const maxAmount = Number(booking?.totalPrice || 0)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(buildSchema(maxAmount)),
    defaultValues: { reason: "", suggestedAmount: 0 },
  })

  useEffect(() => {
    if (!open) reset({ reason: "", suggestedAmount: 0 })
  }, [open, reset])

  const windowInfo = useMemo(() => {
    if (!booking?.pickupDate) return null
    const hoursSince = differenceInHours(new Date(), new Date(booking.pickupDate))
    const remaining = COMPLAINT_WINDOW_HOURS - hoursSince
    return { hoursSince, remaining, expired: remaining <= 0 }
  }, [booking])

  const mutation = useComplaintMutation({
    onSuccess: (data, variables) => {
      toast.success(
        `Complaint filed. Refund of ${formatCurrency(variables.suggestedAmount)} requested — pending admin approval`
      )
      onOpenChange(false)
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || "Failed to file complaint")
    },
  })

  const onSubmit = (values) =>
    mutation.mutate({
      id: booking.id,
      reason: values.reason,
      suggestedAmount: Number(values.suggestedAmount),
    })

  const expired = windowInfo?.expired

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-600" />
            Report a Problem
          </DialogTitle>
          <DialogDescription>
            File a service complaint for this completed booking. Admin will review
            and decide on a refund.
          </DialogDescription>
        </DialogHeader>

        {windowInfo && (
          <div
            className={`rounded-md border p-3 text-sm flex items-start gap-2 ${
              expired
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-blue-200 bg-blue-50 text-blue-900"
            }`}
          >
            <Clock className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              {expired ? (
                <p>
                  <span className="font-semibold">Complaint window expired.</span>{" "}
                  Service complaints must be filed within 24 hours of pickup.
                </p>
              ) : (
                <p>
                  You have{" "}
                  <span className="font-semibold">
                    {windowInfo.remaining}h
                  </span>{" "}
                  remaining to file a complaint.
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reason">
              Reason <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason"
              rows={4}
              maxLength={1000}
              placeholder="Describe what went wrong (e.g. driver was late, vehicle was dirty, took wrong route)"
              disabled={expired}
              {...register("reason")}
            />
            {errors.reason && (
              <p className="text-sm text-destructive">{errors.reason.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="suggestedAmount">
              Suggested Refund Amount (AED){" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="suggestedAmount"
              type="number"
              step="1"
              min={1}
              max={maxAmount}
              disabled={expired}
              {...register("suggestedAmount")}
            />
            <p className="text-xs text-slate-500">
              Enter the amount you think should be refunded (max:{" "}
              {formatCurrency(maxAmount)} based on booking total)
            </p>
            {errors.suggestedAmount && (
              <p className="text-sm text-destructive">
                {errors.suggestedAmount.message}
              </p>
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
              className="bg-orange-600 hover:bg-orange-700"
              disabled={mutation.isPending || expired}
            >
              {mutation.isPending ? "Submitting..." : "Submit Complaint"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
