import { useEffect } from "react"
import { useForm } from "react-hook-form"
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
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  useConfirmBookingMutation,
  useStartBookingMutation,
  useCompleteBookingMutation,
} from "@/api/admin"

const ACTION_CONFIG = {
  confirm: {
    title: "Confirm Booking",
    description: "Mark this booking as CONFIRMED. The agent will be notified.",
    button: "Confirm Booking",
    success: "Booking confirmed successfully",
    verb: "confirm",
  },
  start: {
    title: "Start Ride",
    description: "Mark this booking as ONGOING (ride started).",
    button: "Start Ride",
    success: "Booking started successfully",
    verb: "start",
  },
  complete: {
    title: "Complete Ride",
    description: "Mark this booking as COMPLETED.",
    button: "Complete Ride",
    success: "Booking completed successfully",
    verb: "complete",
  },
}

export default function LifecycleModal({ open, onOpenChange, action, bookingId }) {
  const cfg = ACTION_CONFIG[action] || ACTION_CONFIG.confirm

  const { register, handleSubmit, reset } = useForm({
    defaultValues: { adminNote: "" },
  })

  useEffect(() => {
    if (!open) reset({ adminNote: "" })
  }, [open, reset])

  const confirmM = useConfirmBookingMutation({
    onSuccess: () => {
      toast.success(cfg.success)
      onOpenChange(false)
    },
    onError: (err) => toast.error(err.response?.data?.error || `Failed to ${cfg.verb}`),
  })
  const startM = useStartBookingMutation({
    onSuccess: () => {
      toast.success(cfg.success)
      onOpenChange(false)
    },
    onError: (err) => toast.error(err.response?.data?.error || `Failed to ${cfg.verb}`),
  })
  const completeM = useCompleteBookingMutation({
    onSuccess: () => {
      toast.success(cfg.success)
      onOpenChange(false)
    },
    onError: (err) => toast.error(err.response?.data?.error || `Failed to ${cfg.verb}`),
  })

  const mutation =
    action === "confirm" ? confirmM : action === "start" ? startM : completeM

  const onSubmit = (values) => {
    const data = values.adminNote ? { adminNote: values.adminNote } : {}
    mutation.mutate({ id: bookingId, data })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{cfg.title}</DialogTitle>
          <DialogDescription>
            Are you sure you want to {cfg.verb} this booking? {cfg.description}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="adminNote">Admin Note (optional)</Label>
            <Textarea
              id="adminNote"
              rows={3}
              placeholder="Internal note about this action..."
              {...register("adminNote")}
            />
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
              {mutation.isPending ? "Working..." : cfg.button}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
