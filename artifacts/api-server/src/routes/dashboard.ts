import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, invoicesTable, activityEventsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const invoices = await db.select().from(invoicesTable);

  let totalSentNum = 0;
  let totalReceivedNum = 0;
  let totalPendingNum = 0;
  let totalOverdueNum = 0;
  let countPending = 0;
  let countPaid = 0;
  let countOverdue = 0;
  let recentVolumeNum = 0;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  for (const inv of invoices) {
    const amount = parseFloat(inv.amount) || 0;
    if (inv.status === "paid") {
      totalSentNum += amount;
      totalReceivedNum += amount;
      countPaid++;
      if (inv.paidAt && inv.paidAt >= thirtyDaysAgo) {
        recentVolumeNum += amount;
      }
    }
    if (inv.status === "pending") {
      totalPendingNum += amount;
      countPending++;
    }
    if (inv.status === "overdue") {
      totalOverdueNum += amount;
      countOverdue++;
    }
  }

  res.json({
    totalSent: totalSentNum.toFixed(2),
    totalReceived: totalReceivedNum.toFixed(2),
    totalPending: totalPendingNum.toFixed(2),
    totalOverdue: totalOverdueNum.toFixed(2),
    countSent: countPaid,
    countReceived: countPaid,
    countPending,
    countPaid,
    countOverdue,
    recentVolume: recentVolumeNum.toFixed(2),
  });
});

router.get("/dashboard/activity", async (_req, res): Promise<void> => {
  const events = await db
    .select()
    .from(activityEventsTable)
    .orderBy(desc(activityEventsTable.timestamp))
    .limit(20);

  res.json(
    events.map((e) => ({
      ...e,
      timestamp: e.timestamp.toISOString(),
    }))
  );
});

export default router;
