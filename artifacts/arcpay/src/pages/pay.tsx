import { useGetInvoice, usePayInvoice, getGetInvoiceQueryKey } from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate, truncateAddress } from "@/lib/utils";
import { Loader2, Shield, Hexagon, CheckCircle2, ArrowRight } from "lucide-react";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

export default function PayPage() {
  const [, params] = useRoute("/pay/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const [isWalletConnected, setIsWalletConnected] = useState(false);
  const [selectedChain, setSelectedChain] = useState("arc");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: invoice, isLoading } = useGetInvoice(id, { 
    query: { enabled: !!id, queryKey: getGetInvoiceQueryKey(id) } 
  });

  const payInvoice = usePayInvoice();

  const mockBalance = 5000.00; // Simulated user balance

  const handleConnect = () => {
    // Simulate wallet connection delay
    setTimeout(() => {
      setIsWalletConnected(true);
    }, 800);
  };

  const handlePay = () => {
    if (!invoice) return;
    
    // Simulate mock tx hash
    const txHash = "0x" + Array(64).fill("0").map(() => Math.floor(Math.random() * 16).toString(16)).join("");
    
    payInvoice.mutate(
      { 
        id, 
        data: { 
          fromAddress: "0x" + Array(40).fill("0").map(() => Math.floor(Math.random() * 16).toString(16)).join(""), // Mock payer address
          txHash,
          sourceChain: selectedChain
        } 
      },
      {
        onSuccess: (data) => {
          queryClient.setQueryData(getGetInvoiceQueryKey(id), data);
          toast({
            title: "Payment Successful",
            description: "The transaction has been settled on-chain.",
          });
        }
      }
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Invoice Not Found</CardTitle>
            <CardDescription>The requested invoice does not exist or has been removed.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary/30 flex flex-col">
      {/* Public Header */}
      <header className="bg-background border-b py-4 px-6 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <Hexagon className="h-6 w-6 text-primary fill-primary/20" />
          <span className="font-sans font-bold tracking-tight">ArcPay Checkout</span>
        </div>
        <div className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-green-500"></span>
          Arc Network Live
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="w-full max-w-4xl grid gap-8 md:grid-cols-5 items-start">
          
          {/* Invoice Summary */}
          <div className="md:col-span-3 space-y-6">
            <div>
              <InvoiceStatusBadge status={invoice.status} />
              <h1 className="text-4xl font-bold tracking-tight mt-4 mb-2">{invoice.title}</h1>
              <p className="text-xl text-muted-foreground font-mono">Invoice #{invoice.invoiceNumber}</p>
            </div>

            <Card className="shadow-sm">
              <CardContent className="p-0">
                <div className="bg-muted/50 p-6 border-b flex justify-between items-end">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Amount Due</p>
                    <div className="text-4xl font-mono font-bold flex items-center gap-3">
                      {invoice.privacyEnabled ? (
                        <>
                          <Shield className="h-6 w-6 text-muted-foreground" />
                          <span className="text-muted-foreground italic text-2xl">Hidden</span>
                        </>
                      ) : (
                        formatCurrency(invoice.amount, invoice.currency)
                      )}
                    </div>
                  </div>
                  {invoice.privacyEnabled && (
                    <Badge variant="outline" className="bg-background">Private Transaction</Badge>
                  )}
                </div>
                
                <div className="p-6 grid sm:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Billed By</h4>
                    <p className="font-mono text-sm bg-muted/50 p-2 rounded border inline-block">{truncateAddress(invoice.fromAddress)}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Billed To</h4>
                    <p className="font-mono text-sm bg-muted/50 p-2 rounded border inline-block">{truncateAddress(invoice.toAddress)}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Issue Date</h4>
                    <p className="text-sm font-medium">{formatDate(invoice.createdAt)}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Due Date</h4>
                    <p className="text-sm font-medium">{invoice.dueDate ? formatDate(invoice.dueDate) : "Upon receipt"}</p>
                  </div>
                </div>

                {invoice.description && (
                  <div className="p-6 border-t bg-background">
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Description</h4>
                    <p className="text-sm">{invoice.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Payment Widget */}
          <div className="md:col-span-2">
            <Card className="sticky top-24 shadow-md border-primary/20 border-2">
              <CardHeader className="bg-primary/5 pb-4">
                <CardTitle className="text-lg">Payment Settlement</CardTitle>
                <CardDescription>Secure cross-chain settlement</CardDescription>
              </CardHeader>
              
              {invoice.status === "paid" ? (
                <CardContent className="pt-6 text-center space-y-4">
                  <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                  <h3 className="text-xl font-bold">Payment Complete</h3>
                  <p className="text-sm text-muted-foreground">
                    This invoice was fully settled on {formatDate(invoice.paidAt)}.
                  </p>
                  <Button variant="outline" className="w-full" asChild>
                    <a href={`https://explorer.arc.network/tx/${invoice.txHash}`} target="_blank" rel="noreferrer">
                      View Transaction Receipt
                    </a>
                  </Button>
                </CardContent>
              ) : invoice.status === "cancelled" ? (
                <CardContent className="pt-6 text-center">
                  <h3 className="text-xl font-bold text-muted-foreground">Invoice Cancelled</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    This invoice is no longer valid and cannot be paid.
                  </p>
                </CardContent>
              ) : (
                <>
                  <CardContent className="pt-6 space-y-6">
                    <div className="space-y-3">
                      <label className="text-sm font-medium">Select Source Chain</label>
                      <Select value={selectedChain} onValueChange={setSelectedChain} disabled={!isWalletConnected}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select network" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="arc">Arc Network (Native)</SelectItem>
                          <SelectItem value="ethereum">Ethereum</SelectItem>
                          <SelectItem value="base">Base</SelectItem>
                          <SelectItem value="arbitrum">Arbitrum</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground flex justify-between">
                        <span>Est. Settlement:</span>
                        <span className="font-medium text-foreground">
                          {selectedChain === "arc" ? "< 1 second" : "~2 minutes"}
                        </span>
                      </p>
                    </div>

                    {isWalletConnected && (
                      <div className="bg-muted p-4 rounded-lg space-y-2 border">
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-muted-foreground">Wallet Balance</span>
                          <span className="font-mono font-medium">{formatCurrency(mockBalance, invoice.currency)}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-muted-foreground">Amount Required</span>
                          <span className="font-mono font-medium">{formatCurrency(invoice.amount, invoice.currency)}</span>
                        </div>
                        <div className="pt-2 border-t mt-2 flex justify-between items-center text-sm font-bold">
                          <span>Remaining</span>
                          <span className="font-mono text-primary">
                            {formatCurrency(mockBalance - parseFloat(invoice.amount), invoice.currency)}
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                  
                  <CardFooter className="flex-col gap-3 pt-2 pb-6 px-6">
                    {!isWalletConnected ? (
                      <Button className="w-full h-12 text-lg" onClick={handleConnect}>
                        Connect Wallet to Pay
                      </Button>
                    ) : (
                      <Button 
                        className="w-full h-12 text-lg group" 
                        onClick={handlePay}
                        disabled={payInvoice.isPending}
                      >
                        {payInvoice.isPending ? (
                          <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing...</>
                        ) : (
                          <>Pay {formatCurrency(invoice.amount, invoice.currency)} <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" /></>
                        )}
                      </Button>
                    )}
                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground w-full">
                      <Shield className="h-3 w-3" />
                      <span>Secured by Arc Network Contracts</span>
                    </div>
                  </CardFooter>
                </>
              )}
            </Card>
          </div>

        </div>
      </main>
    </div>
  );
}
// Required import for Badge component used dynamically
import { Badge } from "@/components/ui/badge";