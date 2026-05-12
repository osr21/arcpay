import { useListInvoices, ListInvoicesStatus } from "@workspace/api-client-react";
import { formatCurrency, formatDate, truncateAddress } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Plus, Search, Filter, Shield } from "lucide-react";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { motion } from "framer-motion";

export default function InvoicesList() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  
  const statusParam = statusFilter !== "all" ? statusFilter as ListInvoicesStatus : undefined;
  
  const { data: invoices, isLoading } = useListInvoices(
    { status: statusParam }, 
    { query: { queryKey: ["/api/invoices", statusFilter] } }
  );

  const filteredInvoices = invoices?.filter(inv => 
    inv.title.toLowerCase().includes(search.toLowerCase()) || 
    inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    inv.toAddress.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground">Manage and track your cross-border invoices.</p>
        </div>
        <Link href="/invoices/new" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2" data-testid="button-create-invoice">
          <Plus className="mr-2 h-4 w-4" />
          Create Invoice
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search invoices..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-invoices"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-md border bg-card text-card-foreground shadow-sm">
        {isLoading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-8 w-24" />
              </div>
            ))}
          </div>
        ) : filteredInvoices?.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">
            <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <Search className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No invoices found</h3>
            <p className="mt-1">Try adjusting your filters or create a new invoice.</p>
          </div>
        ) : (
          <div className="relative w-full overflow-auto">
            <table className="w-full caption-bottom text-sm">
              <thead className="[&_tr]:border-b">
                <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Invoice</th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Client</th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Amount</th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Date</th>
                  <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">Action</th>
                </tr>
              </thead>
              <tbody className="[&_tr:last-child]:border-0">
                {filteredInvoices?.map((invoice, index) => (
                  <motion.tr 
                    key={invoice.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted group"
                  >
                    <td className="p-4 align-middle">
                      <div className="font-medium text-foreground">{invoice.title}</div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">{invoice.invoiceNumber}</div>
                    </td>
                    <td className="p-4 align-middle">
                      <div className="text-sm">{invoice.toEmail || 'No email provided'}</div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">{truncateAddress(invoice.toAddress)}</div>
                    </td>
                    <td className="p-4 align-middle">
                      <div className="font-mono font-medium flex items-center gap-1.5">
                        {invoice.privacyEnabled ? (
                          <>
                            <Shield className="h-3 w-3 text-muted-foreground" />
                            <span className="text-muted-foreground text-xs italic">Hidden</span>
                          </>
                        ) : (
                          formatCurrency(invoice.amount, invoice.currency)
                        )}
                      </div>
                    </td>
                    <td className="p-4 align-middle">
                      <InvoiceStatusBadge status={invoice.status} />
                    </td>
                    <td className="p-4 align-middle text-muted-foreground">
                      {formatDate(invoice.createdAt)}
                    </td>
                    <td className="p-4 align-middle text-right">
                      <Link href={`/invoices/${invoice.id}`} className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-8 px-3" data-testid={`link-view-invoice-${invoice.id}`}>
                        View
                      </Link>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
