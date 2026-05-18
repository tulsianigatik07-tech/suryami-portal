import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import toast from "react-hot-toast"
import { XCircle } from "lucide-react"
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
import { useRejectRefundMutation } from "@/api/admin"
import { formatCurrency } from "@/lib/format"

const schema = z.object({
  adminNote: z
    .string()
    .min(5, "Reason must be at least 5 characters")
    .max(1000, "Reason must be under 1000 characters"),
})

export default function RejectRefundModal({ open, onOpenChange, refund }) {
  const suggested = Number(refund?.suggestedAmount ?? 0)
  const agentName = refund?.booking?.user?.name || "agent"

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { adminNote: "" },
  })

  useEffect(() => {
    if (!open) reset({ adminNote: "" })
  }, [open, reset])

  const mutation = useRejectRefundMutation({
    onSuccess: () => {
      toast.success("Refund rejected. Agent has been notified.")
      onOpenChange(false)
    },
    onError: (err) =>
      toast.error(err.response?.data?.error || "Rejection failed"),
  })

  const onSubmit = (values) => {
    mutation.mutate({
      id: refund.id,
      data: { adminNote: values.adminNote },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-destructive" />
            Reject Refund Request
          </DialogTitle>
          <DialogDescription>
            Agent {agentName} requested {formatCurrency(suggested)} refund.
            {refund?.reason && (
              <>
                <br />
                <span className="italic">"{refund.reason}"</span>
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="adminNote">
              Reason for Rejection <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="adminNote"
              rows={4}
              placeholder="Explain why you're rejecting this refund"
              {...register("adminNote")}
            />
            <p className="text-xs text-destructive">
              Note: This will mark the booking as CANCELLED but NO money will be
              returned to the agent.
            </p>
            {errors.adminNote && (
              <p className="text-sm text-destructive">
                {errors.adminNote.message}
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
              variant="destructive"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Rejecting..." : "Reject Refund"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
