import { useCreateInvoice } from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation, Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { Loader2, Shield, ArrowLeft, Wallet, CheckCircle2 } from "lucide-react";
import { useWallet } from "@/contexts/wallet-context";
import { useEffect, useState } from "react";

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

const inputStyle: React.CSSProperties = {
  background: "var(--arc-navy-2)",
  border: "1px solid var(--arc-border)",
  borderRadius: 8,
  color: "var(--arc-white)",
  padding: "10px 14px",
  fontSize: 14,
  width: "100%",
  outline: "none",
  fontFamily: "'Space Grotesk', system-ui, sans-serif",
  boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 12,
  fontWeight: 600,
  color: "var(--arc-muted)",
  marginBottom: 6,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  fontFamily: "'Space Mono', monospace",
};

const sectionStyle: React.CSSProperties = {
  background: "var(--arc-card)",
  border: "1px solid var(--arc-border)",
  borderRadius: 12,
  padding: 24,
};

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={labelStyle}>{label}</label>
      {children}
      {hint && <p style={{ fontSize: 11, color: "var(--arc-muted-2)", margin: 0 }}>{hint}</p>}
      {error && <p style={{ fontSize: 11, color: "var(--arc-danger)", margin: 0 }}>{error}</p>}
    </div>
  );
}

export default function InvoiceNew() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createInvoice = useCreateInvoice();
  const { address, isConnected, connect } = useWallet();
  const [phase, setPhase] = useState<"idle" | "saving" | "done">("idle");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "", description: "", amount: "", currency: "USDC",
      fromAddress: address ?? "", toAddress: "", toEmail: "",
      privacyEnabled: false, status: "pending",
    },
  });

  const { register, handleSubmit, formState: { errors }, watch, setValue, getValues } = form;

  useEffect(() => {
    if (address) setValue("fromAddress", address);
  }, [address, setValue]);

  async function onSubmit(data: FormValues) {
    setPhase("saving");
    createInvoice.mutate(
      { data },
      {
        onSuccess: (result) => {
          setPhase("done");
          toast({ title: "Invoice created", description: `Invoice ${result.invoiceNumber} created successfully.` });
          setLocation(`/invoices/${result.id}`);
        },
        onError: () => {
          setPhase("idle");
          toast({ title: "Error", description: "Failed to create invoice. Please try again.", variant: "destructive" });
        },
      }
    );
  }

  const statusValue = watch("status");
  const privacyValue = watch("privacyEnabled");
  const isSubmitting = phase === "saving";

  return (
    <div style={{ maxWidth: 740, margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Link href="/invoices" style={{
          width: 36, height: 36, borderRadius: 8, border: "1px solid var(--arc-border)",
          background: "var(--arc-card)", display: "flex", alignItems: "center", justifyContent: "center",
          color: "var(--arc-muted)", textDecoration: "none", flexShrink: 0,
        }}>
          <ArrowLeft size={15} />
        </Link>
        <div>
          <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 11, letterSpacing: "0.15em", fontWeight: 700, marginBottom: 4 }}>{"{NEW INVOICE}"}</div>
          <h1 style={{ fontSize: 28, fontWeight: 600, color: "var(--arc-white)", margin: 0, letterSpacing: "-0.02em" }}>Create Invoice</h1>
        </div>
      </div>

      {/* Wallet banner */}
      {!isConnected ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(201,168,76,0.07)", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 10, padding: "12px 16px", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#C9A84C", fontSize: 13 }}>
            <Wallet size={16} />
            <span>Connect your wallet to auto-fill your sender address.</span>
          </div>
          <button
            onClick={connect}
            style={{ background: "rgba(201,168,76,0.12)", border: "1px solid rgba(201,168,76,0.3)", color: "#C9A84C", padding: "7px 14px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
          >
            Connect Wallet
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(0,212,200,0.07)", border: "1px solid rgba(0,212,200,0.18)", borderRadius: 10, padding: "12px 16px" }}>
          <CheckCircle2 size={15} style={{ color: "var(--arc-teal)", flexShrink: 0 }} />
          <span style={{ color: "var(--arc-teal)", fontSize: 13 }}>Wallet connected — sender address auto-filled.</span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "var(--arc-muted-2)", marginLeft: "auto" }}>
            {address?.slice(0, 10)}…{address?.slice(-4)}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: 20 }}>

        {/* Invoice details section */}
        <div style={sectionStyle}>
          <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 16 }}>{"{INVOICE DETAILS}"}</div>
          <div style={{ display: "grid", gap: 16 }}>
            <Field label="Title" error={errors.title?.message}>
              <input
                {...register("title")}
                placeholder="e.g. Q3 Development Retainer"
                data-testid="input-invoice-title"
                style={inputStyle}
              />
            </Field>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <Field label="Amount" error={errors.amount?.message}>
                <input
                  {...register("amount")}
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  data-testid="input-invoice-amount"
                  style={{ ...inputStyle, fontFamily: "'Space Mono', monospace" }}
                />
              </Field>
              <Field label="Currency">
                <select
                  {...register("currency")}
                  data-testid="select-invoice-currency"
                  style={{ ...inputStyle, cursor: "pointer" }}
                >
                  <option value="USDC">USDC (USD Coin)</option>
                  <option value="EURC">EURC (Euro Coin)</option>
                </select>
              </Field>
            </div>

            <Field label="Description (Optional)">
              <textarea
                {...register("description")}
                placeholder="Provide details about the services or goods..."
                rows={3}
                style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }}
              />
            </Field>
          </div>
        </div>

        {/* Client information section */}
        <div style={sectionStyle}>
          <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 16 }}>{"{CLIENT INFORMATION}"}</div>
          <div style={{ display: "grid", gap: 16 }}>
            <Field label="Your Wallet Address (From)" error={errors.fromAddress?.message}>
              <input
                {...register("fromAddress")}
                placeholder="0x..."
                style={{ ...inputStyle, fontFamily: "'Space Mono', monospace" }}
              />
            </Field>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <Field label="Client Wallet Address" error={errors.toAddress?.message}>
                <input
                  {...register("toAddress")}
                  placeholder="0x..."
                  data-testid="input-invoice-toaddress"
                  style={{ ...inputStyle, fontFamily: "'Space Mono', monospace" }}
                />
              </Field>
              <Field label="Client Email (Optional)" error={errors.toEmail?.message} hint="For email delivery of the payment link.">
                <input
                  {...register("toEmail")}
                  type="email"
                  placeholder="client@example.com"
                  style={inputStyle}
                />
              </Field>
            </div>

            <div style={{ maxWidth: 280 }}>
              <Field label="Due Date (Optional)">
                <input
                  {...register("dueDate")}
                  type="date"
                  style={{ ...inputStyle, colorScheme: "dark" }}
                />
              </Field>
            </div>
          </div>
        </div>

        {/* Advanced options */}
        <div style={sectionStyle}>
          <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 16 }}>{"{OPTIONS}"}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 10 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                  <Shield size={14} style={{ color: "var(--arc-teal)" }} />
                  <span style={{ color: "var(--arc-white)", fontSize: 14, fontWeight: 500 }}>On-Chain Privacy</span>
                </div>
                <p style={{ color: "var(--arc-muted)", fontSize: 12, margin: 0 }}>Hide the invoice amount on the public pay page.</p>
              </div>
              <Switch
                checked={privacyValue}
                onCheckedChange={(v) => setValue("privacyEnabled", v)}
                data-testid="switch-privacy"
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 10 }}>
              <div>
                <div style={{ color: "var(--arc-white)", fontSize: 14, fontWeight: 500, marginBottom: 3 }}>Save as Draft</div>
                <p style={{ color: "var(--arc-muted)", fontSize: 12, margin: 0 }}>Drafts are saved but cannot be paid until marked pending.</p>
              </div>
              <Switch
                checked={statusValue === "draft"}
                onCheckedChange={(v) => setValue("status", v ? "draft" : "pending")}
              />
            </div>

          </div>
        </div>

        {/* Footer actions */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
          <Link href="/invoices" style={{
            display: "inline-flex", alignItems: "center", padding: "11px 20px",
            background: "transparent", border: "1px solid var(--arc-border)", borderRadius: 8,
            color: "var(--arc-muted)", fontSize: 14, fontWeight: 500, textDecoration: "none",
          }}>
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            data-testid="button-submit-invoice"
            style={{
              display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 24px",
              background: isSubmitting ? "rgba(0,212,200,0.4)" : "var(--arc-teal)",
              color: "var(--arc-navy)", border: "none", borderRadius: 8,
              fontSize: 14, fontWeight: 700, cursor: isSubmitting ? "not-allowed" : "pointer",
              fontFamily: "'Space Grotesk', system-ui, sans-serif",
              boxShadow: isSubmitting ? "none" : "0 0 20px rgba(0,212,200,0.2)",
            }}
          >
            {isSubmitting ? (
              <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Saving…</>
            ) : (
              statusValue === "draft" ? "Save Draft" : "Create Invoice"
            )}
          </button>
        </div>
      </form>

      <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}
