import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STATUS_STYLES = {
  PENDING: "bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200",
  CONFIRMED: "bg-blue-100 text-blue-800 hover:bg-blue-100 border-blue-200",
  ONGOING: "bg-purple-100 text-purple-800 hover:bg-purple-100 border-purple-200",
  COMPLETED: "bg-green-100 text-green-800 hover:bg-green-100 border-green-200",
  CANCELLED: "bg-slate-200 text-slate-700 hover:bg-slate-200 border-slate-300",
  REFUND_PENDING: "bg-orange-100 text-orange-800 hover:bg-orange-100 border-orange-200",
}

export default function StatusBadge({ status, className }) {
  const style = STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200"
  return (
    <Badge variant="outline" className={cn("font-medium", style, className)}>
      {status?.replace(/_/g, " ")}
    </Badge>
  )
}
