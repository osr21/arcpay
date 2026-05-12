import { Badge } from "@/components/ui/badge";
import { InvoiceStatus } from "@workspace/api-client-react";

export function InvoiceStatusBadge({ status }: { status: string }) {
  let colorClass = "";
  
  switch (status) {
    case "pending":
      colorClass = "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800";
      break;
    case "paid":
      colorClass = "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800";
      break;
    case "overdue":
      colorClass = "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800";
      break;
    case "draft":
      colorClass = "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700";
      break;
    case "cancelled":
      colorClass = "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
      break;
    default:
      colorClass = "bg-primary/10 text-primary border-primary/20";
  }

  return (
    <Badge variant="outline" className={`${colorClass} uppercase text-[10px] font-bold tracking-wider rounded-sm px-2 py-0.5`}>
      {status}
    </Badge>
  );
}
