import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const invoicesTable = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  amount: text("amount").notNull(),
  currency: text("currency").notNull().default("USDC"),
  status: text("status").notNull().default("pending"),
  fromAddress: text("from_address").notNull(),
  toAddress: text("to_address").notNull(),
  toEmail: text("to_email"),
  dueDate: text("due_date"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  txHash: text("tx_hash"),
  onChainId: text("on_chain_id"),
  privacyEnabled: boolean("privacy_enabled").notNull().default(false),
  sourceChain: text("source_chain"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertInvoiceSchema = createInsertSchema(invoicesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoicesTable.$inferSelect;

export const activityEventsTable = pgTable("activity_events", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  invoiceId: integer("invoice_id").notNull().references(() => invoicesTable.id, { onDelete: "cascade" }),
  invoiceNumber: text("invoice_number").notNull(),
  title: text("title").notNull(),
  amount: text("amount").notNull(),
  currency: text("currency").notNull(),
  txHash: text("tx_hash"),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const insertActivityEventSchema = createInsertSchema(activityEventsTable).omit({
  id: true,
  timestamp: true,
});
export type InsertActivityEvent = z.infer<typeof insertActivityEventSchema>;
export type ActivityEvent = typeof activityEventsTable.$inferSelect;
