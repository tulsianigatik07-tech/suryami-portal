import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const TYPE_STYLES = {
  CREDIT: "bg-green-100 text-green-800 hover:bg-green-100 border-green-200",
  DEBIT: "bg-red-100 text-red-800 hover:bg-red-100 border-red-200",
  CREDIT_REFUND: "bg-blue-100 text-blue-800 hover:bg-blue-100 border-blue-200",
  DEBIT_AMENDMENT: "bg-red-100 text-red-800 hover:bg-red-100 border-red-200",
  CREDIT_AMENDMENT: "bg-green-100 text-green-800 hover:bg-green-100 border-green-200",
}

export default function TransactionTypeBadge({ type, className }) {
  const style = TYPE_STYLES[type] || "bg-slate-100 text-slate-700 border-slate-200"
  return (
    <Badge variant="outline" className={cn("font-medium", style, className)}>
      {type?.replace(/_/g, " ")}
    </Badge>
  )
}
