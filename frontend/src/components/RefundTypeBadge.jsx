import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STYLES = {
  CANCELLATION: "bg-blue-50 text-blue-800 hover:bg-blue-50 border-blue-200",
  SERVICE_ISSUE: "bg-orange-50 text-orange-800 hover:bg-orange-50 border-orange-200",
  COMPANY_CANCELLATION: "bg-purple-50 text-purple-800 hover:bg-purple-50 border-purple-200",
}

const LABELS = {
  CANCELLATION: "Cancellation",
  SERVICE_ISSUE: "Service Issue",
  COMPANY_CANCELLATION: "Company Cancel",
}

export default function RefundTypeBadge({ type, className }) {
  const style = STYLES[type] || "bg-slate-100 text-slate-700 border-slate-200"
  return (
    <Badge variant="outline" className={cn("font-medium", style, className)}>
      {LABELS[type] || type?.replace(/_/g, " ")}
    </Badge>
  )
}
