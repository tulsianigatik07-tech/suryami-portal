import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STYLES = {
  PENDING: "bg-yellow-100 text-yellow-900 hover:bg-yellow-100 border-yellow-300",
  APPROVED: "bg-green-100 text-green-800 hover:bg-green-100 border-green-200",
  REJECTED: "bg-red-100 text-red-800 hover:bg-red-100 border-red-200",
}

export default function RefundStatusBadge({ status, className }) {
  const style = STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200"
  return (
    <Badge variant="outline" className={cn("font-medium", style, className)}>
      {status}
    </Badge>
  )
}
