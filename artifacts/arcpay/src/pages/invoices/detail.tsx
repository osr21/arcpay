import { useGetInvoice, useUpdateInvoice, useDeleteInvoice, getGetInvoiceQueryKey, getListInvoicesQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatDate, formatDateTime, truncateAddress } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Link, useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Copy, ExternalLink, Shield, Trash2, Send, CheckCircle2, Clock } from "lucide-react";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useQueryClient } from "@tanstack/react-query";

export default function InvoiceDetail() {
  const [, params] = useRoute("/invoices/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: invoice, isLoading } = useGetInvoice(id, { 
    query: { enabled: !!id, queryKey: getGetInvoiceQueryKey(id) } 
  });

  const updateInvoice = useUpdateInvoice();
  const deleteInvoice = useDeleteInvoice();

  const handleCopyLink = () => {
    const url = `${window.location.origin}/pay/${id}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Link copied",
      description: "Payment link copied to clipboard.",
    });
  };

  const handleUpdateStatus = (status: "pending" | "cancelled") => {
    updateInvoice.mutate(
      { id, data: { status } },
      {
        onSuccess: (data) => {
          queryClient.setQueryData(getGetInvoiceQueryKey(id), data);
          toast({
            title: "Status updated",
            description: `Invoice marked as ${status}.`,
          });
        }
      }
    );
  };

  const handleDelete = () => {
    deleteInvoice.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
          toast({
            title: "Invoice deleted",
            description: "The invoice has been removed.",
          });
          setLocation("/invoices");
        }
      }
    );
  };

  if (isLoading || !invoice) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-[400px] md:col-span-2" />
          <Skeleton className="h-[300px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/invoices">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">{invoice.invoiceNumber}</h1>
              <InvoiceStatusBadge status={invoice.status} />
              {invoice.privacyEnabled && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded-md">
                  <Shield className="h-3.5 w-3.5" />
                  Amount Hidden
                </div>
              )}
            </div>
            <p className="text-muted-foreground mt-1">{invoice.title}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {invoice.status === "draft" && (
            <Button onClick={() => handleUpdateStatus("pending")} disabled={updateInvoice.isPending}>
              <Send className="mr-2 h-4 w-4" />
              Mark Pending
            </Button>
          )}
          {(invoice.status === "pending" || invoice.status === "overdue") && (
            <>
              <Button onClick={handleCopyLink} variant="secondary">
                <Copy className="mr-2 h-4 w-4" />
                Copy Payment Link
              </Button>
              <Button asChild>
                <Link href={`/pay/${id}`} target="_blank">
                  View Payment Page <ExternalLink className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Invoice Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex justify-between items-center py-4 border-b border-t">
                <span className="text-muted-foreground">Amount Due</span>
                <span className="text-4xl font-mono font-bold">
                  {formatCurrency(invoice.amount, invoice.currency)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-y-6 gap-x-4">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">From</h4>
                  <p className="font-mono text-sm">{truncateAddress(invoice.fromAddress)}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Billed To</h4>
                  <p className="font-mono text-sm">{truncateAddress(invoice.toAddress)}</p>
                  {invoice.toEmail && <p className="text-sm text-muted-foreground mt-1">{invoice.toEmail}</p>}
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Created</h4>
                  <p className="text-sm">{formatDate(invoice.createdAt)}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Due Date</h4>
                  <p className="text-sm">{invoice.dueDate ? formatDate(invoice.dueDate) : "Upon receipt"}</p>
                </div>
              </div>

              {invoice.description && (
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-2">Description</h4>
                  <div className="bg-muted/50 p-4 rounded-md text-sm whitespace-pre-wrap">
                    {invoice.description}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {invoice.status === "paid" && (
            <Card className="border-green-200 dark:border-green-900/50 bg-green-50/50 dark:bg-green-900/10">
              <CardHeader>
                <CardTitle className="flex items-center text-green-700 dark:text-green-400">
                  <CheckCircle2 className="mr-2 h-5 w-5" />
                  Payment Settlement
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Settled At</h4>
                  <p className="text-sm">{formatDateTime(invoice.paidAt)}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Source Chain</h4>
                  <p className="text-sm capitalize">{invoice.sourceChain || "Arc Network"}</p>
                </div>
                <div className="col-span-2">
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Transaction Hash</h4>
                  <a 
                    href={`https://explorer.arc.network/tx/${invoice.txHash}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="font-mono text-sm text-primary hover:underline flex items-center gap-1"
                  >
                    {invoice.txHash} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Management</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">ID</span>
                <span className="font-mono">{invoice.id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Network</span>
                <span className="font-medium flex items-center">
                  <span className="h-2 w-2 rounded-full bg-green-500 mr-2"></span>
                  Arc Network
                </span>
              </div>
              
              <div className="pt-4 mt-4 border-t space-y-3">
                {(invoice.status === "pending" || invoice.status === "overdue") && (
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => handleUpdateStatus("cancelled")}
                    disabled={updateInvoice.isPending}
                  >
                    <Clock className="mr-2 h-4 w-4" />
                    Cancel Invoice
                  </Button>
                )}
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="w-full justify-start">
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Invoice
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete this invoice. This action cannot be undone.
                        If the invoice has already been paid on-chain, the blockchain record will remain.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={handleDelete}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
