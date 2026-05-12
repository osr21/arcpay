import { useCreateInvoice } from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Shield, ArrowLeft, Wallet, CheckCircle2, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { useWallet } from "@/contexts/wallet-context";
import { useEffect, useState } from "react";
import { useRegisterInvoice } from "@/hooks/use-register-invoice";
import { contractsDeployed, getExplorerUrl } from "@/lib/onchain";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  amount: z.string().min(1, "Amount is required").refine(
    (val) => !isNaN(Number(val)) && Number(val) > 0,
    { message: "Amount must be a positive number" }
  ),
  currency: z.enum(["USDC", "EURC"]),
  fromAddress: z.string().min(1, "Sender address is required"),
  toAddress: z.string().min(1, "Recipient address is required"),
  toEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  dueDate: z.string().optional(),
  privacyEnabled: z.boolean().default(false),
  status: z.enum(["draft", "pending"]).default("pending"),
});

type FormValues = z.infer<typeof formSchema>;

type SubmitPhase = "idle" | "saving" | "registering" | "done";

export default function InvoiceNew() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createInvoice = useCreateInvoice();
  const { address, isConnected, connect } = useWallet();
  const { isRegistering, registration, register } = useRegisterInvoice();
  const [phase, setPhase] = useState<SubmitPhase>("idle");
  const isContractsDeployed = contractsDeployed();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      amount: "",
      currency: "USDC",
      fromAddress: address ?? "",
      toAddress: "",
      toEmail: "",
      privacyEnabled: false,
      status: "pending",
    },
  });

  useEffect(() => {
    if (address) form.setValue("fromAddress", address);
  }, [address, form]);

  async function onSubmit(data: FormValues) {
    setPhase("saving");
    createInvoice.mutate(
      { data },
      {
        onSuccess: async (result) => {
          // Redirect immediately — don't block on chain confirmation
          setPhase("done");
          toast({
            title: "Invoice created",
            description: `Invoice ${result.invoiceNumber} created successfully.`,
          });
          setLocation(`/invoices/${result.id}`);

          // ── Step 2 (optional): register on-chain in background ─────────
          if (isContractsDeployed && isConnected && data.status === "pending") {
            register({
              dbId: result.id,
              invoiceNumber: result.invoiceNumber,
              fromAddress: data.fromAddress,
              toAddress: data.toAddress,
              amount: data.amount,
              currency: data.currency as "USDC" | "EURC",
              privacyEnabled: data.privacyEnabled,
            }).catch(() => { /* background — errors surfaced by the hook */ });
          }
        },
        onError: () => {
          setPhase("idle");
          toast({
            title: "Error",
            description: "Failed to create invoice. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  }

  const isSubmitting = phase === "saving" || phase === "registering";

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/invoices">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Create Invoice</h1>
          <p className="text-muted-foreground">Generate a new cross-border stablecoin invoice.</p>
        </div>
      </div>

      {/* Wallet banner */}
      {!isConnected ? (
        <div className="flex items-center justify-between rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3">
          <div className="flex items-center gap-3 text-sm text-amber-800 dark:text-amber-300">
            <Wallet className="h-4 w-4 flex-shrink-0" />
            <span>
              Connect your wallet to auto-fill your address
              {isContractsDeployed ? " and register the invoice on-chain." : "."}
            </span>
          </div>
          <Button
            size="sm" variant="outline" onClick={connect}
            className="border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50"
          >
            Connect Wallet
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/30 px-4 py-3 text-sm text-green-800 dark:text-green-300">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          <span>
            Wallet connected
            {isContractsDeployed
              ? " — invoice will be registered on-chain after saving."
              : " — your address has been filled in as the sender."}
          </span>
          <span className="font-mono text-xs ml-auto opacity-70">
            {address?.slice(0, 10)}…{address?.slice(-4)}
          </span>
        </div>
      )}

      {/* On-chain registration result */}
      {registration && (
        <div className="flex items-center gap-3 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 px-4 py-3 text-sm text-blue-800 dark:text-blue-300">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-blue-500" />
          <span>Invoice registered on-chain (ID #{registration.onChainId.toString()})</span>
          <a
            href={`${getExplorerUrl()}/tx/${registration.txHash}`}
            target="_blank" rel="noreferrer"
            className="ml-auto flex items-center gap-1 text-xs underline opacity-70 hover:opacity-100"
          >
            <ExternalLink className="h-3 w-3" />
            View
          </a>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Invoice details */}
          <Card>
            <CardHeader>
              <CardTitle>Invoice Details</CardTitle>
              <CardDescription>Basic information about the invoice and settlement amount.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <FormField control={form.control} name="title" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Q3 Development Retainer" {...field} data-testid="input-invoice-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="amount" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input placeholder="0.00" type="number" step="0.01" {...field} data-testid="input-invoice-amount" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="currency" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-invoice-currency">
                          <SelectValue placeholder="Select a currency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="USDC">USDC (USD Coin)</SelectItem>
                        <SelectItem value="EURC">EURC (Euro Coin)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Provide details about the services or goods..." className="resize-none" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          {/* Client information */}
          <Card>
            <CardHeader>
              <CardTitle>Client Information</CardTitle>
              <CardDescription>Where to send the invoice and the payment destination.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <FormField control={form.control} name="toAddress" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Wallet Address</FormLabel>
                    <FormControl>
                      <Input placeholder="0x..." className="font-mono text-sm" {...field} data-testid="input-invoice-toaddress" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="toEmail" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Email (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="client@example.com" type="email" {...field} />
                    </FormControl>
                    <FormDescription>For email delivery of the payment link.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="dueDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date (Optional)</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          {/* Advanced options */}
          <Card>
            <CardHeader>
              <CardTitle>Advanced Options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="privacyEnabled" render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base flex items-center gap-2">
                      <Shield className="h-4 w-4 text-primary" />
                      On-Chain Privacy
                    </FormLabel>
                    <FormDescription>Hide the invoice amount on the public Arc Network explorer.</FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-privacy" />
                  </FormControl>
                </FormItem>
              )} />

              <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Save as Draft</FormLabel>
                    <FormDescription>Save without marking as pending. Drafts cannot be paid.</FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value === "draft"}
                      onCheckedChange={(checked) => field.onChange(checked ? "draft" : "pending")}
                    />
                  </FormControl>
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button variant="outline" type="button" asChild>
              <Link href="/invoices">Cancel</Link>
            </Button>
            <Button type="submit" disabled={isSubmitting} data-testid="button-submit-invoice">
              {phase === "saving" && <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving…</>}
              {phase === "registering" && (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Registering on-chain…
                  {isRegistering && <span className="ml-1 opacity-60 text-xs">(confirm in wallet)</span>}
                </>
              )}
              {(phase === "idle" || phase === "done") && (
                form.watch("status") === "draft" ? "Save Draft" : "Create Invoice"
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
