import { Router, type IRouter } from "express";
import { eq, desc, and, sql } from "drizzle-orm";
import { db, invoicesTable, activityEventsTable } from "@workspace/db";
import {
  ListInvoicesQueryParams,
  CreateInvoiceBody,
  GetInvoiceParams,
  UpdateInvoiceParams,
  UpdateInvoiceBody,
  DeleteInvoiceParams,
  PayInvoiceParams,
  PayInvoiceBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function toInvoiceResponse(inv: typeof invoicesTable.$inferSelect) {
  return {
    ...inv,
    paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
    createdAt: inv.createdAt.toISOString(),
    updatedAt: inv.updatedAt.toISOString(),
  };
}

function generateInvoiceNumber(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `ARC-${year}${month}-${rand}`;
}

router.get("/invoices", async (req, res): Promise<void> => {
  const params = ListInvoicesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conditions = [];
  if (params.data.status) {
    conditions.push(eq(invoicesTable.status, params.data.status));
  }

  const invoices = await db
    .select()
    .from(invoicesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(invoicesTable.createdAt));

  res.json(invoices.map(toInvoiceResponse));
});

router.post("/invoices", async (req, res): Promise<void> => {
  const parsed = CreateInvoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const invoiceNumber = generateInvoiceNumber();
  const [invoice] = await db
    .insert(invoicesTable)
    .values({
      ...parsed.data,
      invoiceNumber,
      status: parsed.data.status ?? "pending",
      privacyEnabled: parsed.data.privacyEnabled ?? false,
    })
    .returning();

  await db.insert(activityEventsTable).values({
    type: "created",
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    title: invoice.title,
    amount: invoice.amount,
    currency: invoice.currency,
    txHash: null,
  });

  res.status(201).json(toInvoiceResponse(invoice));
});

router.get("/invoices/:id", async (req, res): Promise<void> => {
  const params = GetInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [invoice] = await db
    .select()
    .from(invoicesTable)
    .where(eq(invoicesTable.id, params.data.id));

  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  res.json(toInvoiceResponse(invoice));
});

router.patch("/invoices/:id", async (req, res): Promise<void> => {
  const params = UpdateInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateInvoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [invoice] = await db
    .update(invoicesTable)
    .set(parsed.data)
    .where(eq(invoicesTable.id, params.data.id))
    .returning();

  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  if (parsed.data.status) {
    await db.insert(activityEventsTable).values({
      type: "updated",
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      title: invoice.title,
      amount: invoice.amount,
      currency: invoice.currency,
      txHash: null,
    });
  }

  res.json(toInvoiceResponse(invoice));
});

router.delete("/invoices/:id", async (req, res): Promise<void> => {
  const params = DeleteInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [invoice] = await db
    .delete(invoicesTable)
    .where(eq(invoicesTable.id, params.data.id))
    .returning();

  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/invoices/:id/pay", async (req, res): Promise<void> => {
  const params = PayInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = PayInvoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [invoice] = await db
    .update(invoicesTable)
    .set({
      status: "paid",
      paidAt: new Date(),
      txHash: parsed.data.txHash,
      sourceChain: parsed.data.sourceChain ?? null,
    })
    .where(eq(invoicesTable.id, params.data.id))
    .returning();

  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  await db.insert(activityEventsTable).values({
    type: "paid",
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    title: invoice.title,
    amount: invoice.amount,
    currency: invoice.currency,
    txHash: parsed.data.txHash,
  });

  res.json(toInvoiceResponse(invoice));
});

export default router;
