import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import toast from "react-hot-toast"
import { AlertTriangle } from "lucide-react"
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
import { useCompanyCancelMutation } from "@/api/admin"
import { formatCurrency } from "@/lib/format"

const schema = z.object({
  reason: z
    .string()
    .min(5, "Reason must be at least 5 characters")
    .max(500, "Reason must be under 500 characters"),
  adminNote: z
    .string()
    .max(1000, "Admin note must be under 1000 characters")
    .optional()
    .or(z.literal("")),
})

export default function CompanyCancelModal({ open, onOpenChange, booking }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { reason: "", adminNote: "" },
  })

  useEffect(() => {
    if (!open) reset({ reason: "", adminNote: "" })
  }, [open, reset])

  const mutation = useCompanyCancelMutation({
    onSuccess: () => {
      toast.success(
        `Booking cancelled. Full refund of ${formatCurrency(
          booking?.totalPrice
        )} credited to ${booking?.user?.name || "agent"}.`
      )
      onOpenChange(false)
    },
    onError: (err) =>
      toast.error(err.response?.data?.error || "Cancellation failed"),
  })

  const onSubmit = (values) => {
    const data = { reason: values.reason }
    if (values.adminNote) data.adminNote = values.adminNote
    mutation.mutate({ id: booking.id, data })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Cancel Booking (Company)
          </DialogTitle>
          <DialogDescription>
            This will cancel the booking and credit a FULL refund (100%) to the
            agent's wallet. Use this for vehicle breakdowns, no-driver-available,
            or other company-side issues.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reason">
              Reason <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason"
              rows={3}
              placeholder="e.g. Vehicle breakdown, driver unavailable"
              {...register("reason")}
            />
            {errors.reason && (
              <p className="text-sm text-destructive">{errors.reason.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="adminNote">Admin Note (optional)</Label>
            <Textarea
              id="adminNote"
              rows={2}
              placeholder="Internal note..."
              {...register("adminNote")}
            />
            {errors.adminNote && (
              <p className="text-sm text-destructive">{errors.adminNote.message}</p>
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
              {mutation.isPending ? "Cancelling..." : "Cancel Booking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
