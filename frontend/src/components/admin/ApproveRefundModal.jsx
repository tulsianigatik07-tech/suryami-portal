import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import toast from "react-hot-toast"
import { CheckCircle2 } from "lucide-react"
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
import { useApproveRefundMutation } from "@/api/admin"
import { formatCurrency } from "@/lib/format"

const buildSchema = (max) =>
  z.object({
    approvedAmount: z.coerce
      .number({ invalid_type_error: "Enter a valid amount" })
      .min(0.01, "Amount must be greater than 0")
      .max(max, `Cannot exceed booking total (${formatCurrency(max)})`),
    adminNote: z
      .string()
      .max(1000, "Admin note must be under 1000 characters")
      .optional()
      .or(z.literal("")),
  })

export default function ApproveRefundModal({ open, onOpenChange, refund }) {
  const totalPrice = Number(refund?.booking?.totalPrice ?? 0)
  const suggested = Number(refund?.suggestedAmount ?? 0)
  const agentName = refund?.booking?.user?.name || "agent"

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(buildSchema(totalPrice || Infinity)),
    defaultValues: { approvedAmount: suggested, adminNote: "" },
  })

  useEffect(() => {
    if (open) reset({ approvedAmount: suggested, adminNote: "" })
    else reset({ approvedAmount: 0, adminNote: "" })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, suggested])

  const mutation = useApproveRefundMutation({
    onSuccess: (_data, variables) => {
      toast.success(
        `Refund approved. ${formatCurrency(
          variables.data.approvedAmount
        )} credited to ${agentName}'s wallet.`
      )
      onOpenChange(false)
    },
    onError: (err) =>
      toast.error(err.response?.data?.error || "Approval failed"),
  })

  const onSubmit = (values) => {
    const data = { approvedAmount: Number(values.approvedAmount) }
    if (values.adminNote) data.adminNote = values.adminNote
    mutation.mutate({ id: refund.id, data })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            Approve Refund Request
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
            <Label htmlFor="approvedAmount">
              Approved Amount (AED) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="approvedAmount"
              type="number"
              step="0.01"
              min={0}
              max={totalPrice || undefined}
              {...register("approvedAmount")}
            />
            <p className="text-xs text-slate-500">
              You can override the suggested amount if needed (max:{" "}
              {formatCurrency(totalPrice)})
            </p>
            {errors.approvedAmount && (
              <p className="text-sm text-destructive">
                {errors.approvedAmount.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="adminNote">Admin Note (optional)</Label>
            <Textarea
              id="adminNote"
              rows={2}
              placeholder="Internal note about this approval..."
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
            <Button
              type="submit"
              className="bg-green-600 hover:bg-green-700"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Approving..." : "Approve & Credit Wallet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
