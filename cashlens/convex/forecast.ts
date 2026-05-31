import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const recalculate = internalMutation({
  args: {},
  handler: async (ctx) => {
    const profile = await ctx.db.query("companyProfile").first();
    if (!profile) return;

    const weeks = await ctx.db
      .query("cashFlowWeeks")
      .collect()
      .then((r) => r.sort((a, b) => a.weekNumber - b.weekNumber));

    const confirmedTxs = await ctx.db
      .query("confirmedTransactions")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect();

    // Group confirmed transactions by week
    const byWeek: Record<number, typeof confirmedTxs> = {};
    for (const tx of confirmedTxs) {
      if (!byWeek[tx.weekNumber]) byWeek[tx.weekNumber] = [];
      byWeek[tx.weekNumber].push(tx);
    }

    const hasRealData = !!profile.hasRealData;

    let runningBalance = profile.currentBalance;

    for (const week of weeks) {
      const wn = week.weekNumber;
      const realTxs = byWeek[wn] ?? [];

      let inflows = { localCustomerReceipts: 0, overseasCustomerReceipts: 0 };
      let outflows = { localSupplierPayments: 0, overseasSupplierPayments: 0, payroll: 0, rentAndOverheads: 0, loanRepayments: 0 };

      if (hasRealData) {
        // Use only confirmed transactions — ignore seed baseline
        for (const tx of realTxs) {
          if (tx.type === "inflow") {
            if (tx.category === "overseasCustomerReceipts") inflows.overseasCustomerReceipts += tx.amount;
            else inflows.localCustomerReceipts += tx.amount;
          } else {
            switch (tx.category) {
              case "overseasSupplierPayments": outflows.overseasSupplierPayments += tx.amount; break;
              case "payroll": outflows.payroll += tx.amount; break;
              case "rentAndOverheads": outflows.rentAndOverheads += tx.amount; break;
              case "loanRepayments": outflows.loanRepayments += tx.amount; break;
              default: outflows.localSupplierPayments += tx.amount;
            }
          }
        }
      } else {
        // Additive on top of seed baseline
        inflows = { ...week.inflows };
        outflows = { ...week.outflows };
        for (const tx of realTxs) {
          if (tx.type === "inflow") {
            if (tx.category === "overseasCustomerReceipts") inflows.overseasCustomerReceipts += tx.amount;
            else inflows.localCustomerReceipts += tx.amount;
          } else {
            switch (tx.category) {
              case "overseasSupplierPayments": outflows.overseasSupplierPayments += tx.amount; break;
              case "payroll": outflows.payroll += tx.amount; break;
              case "rentAndOverheads": outflows.rentAndOverheads += tx.amount; break;
              case "loanRepayments": outflows.loanRepayments += tx.amount; break;
              default: outflows.localSupplierPayments += tx.amount;
            }
          }
        }
      }

      const totalInflows = inflows.localCustomerReceipts + inflows.overseasCustomerReceipts;
      const totalOutflows = Object.values(outflows).reduce((a, b) => a + b, 0);
      const closingBalance = runningBalance + totalInflows - totalOutflows;

      await ctx.db.patch(week._id, {
        openingBalance: runningBalance,
        closingBalance,
        totalInflows,
        totalOutflows,
        inflows,
        outflows,
      });

      runningBalance = closingBalance;
    }

    // Recalculate alert — find first week below threshold
    const threshold = profile.alertThreshold;
    const updatedWeeks = await ctx.db.query("cashFlowWeeks").collect()
      .then((r) => r.sort((a, b) => a.weekNumber - b.weekNumber));

    const breachWeek = updatedWeeks.find((w) => w.closingBalance < threshold);
    const existingAlerts = await ctx.db.query("alerts").collect();

    for (const alert of existingAlerts) {
      await ctx.db.delete(alert._id);
    }

    const lowestBalance = updatedWeeks.reduce(
      (min, w) => (w.closingBalance < min ? w.closingBalance : min),
      Infinity
    );
    const breachCount = updatedWeeks.filter((w) => w.closingBalance < threshold).length;

    if (breachWeek) {
      await ctx.db.insert("alerts", {
        isActive: true,
        weekNumber: breachWeek.weekNumber,
        projectedBalance: Math.round(breachWeek.closingBalance),
        threshold,
        causeTitle: "Cash position falls below your alert threshold",
        causeDetail: `Your projected balance drops to ${formatSGD(breachWeek.closingBalance)} in Week ${breachWeek.weekNumber}, which is below your ${formatSGD(threshold)} threshold. Review your upcoming outflows and receivables for that period.`,
        recommendedActionType: "review_receivables",
        recommendedActionText: "Review outstanding receivables",
        recommendedActionDetail: "Check for any overdue customer invoices that could be collected before the projected shortfall week.",
        isDismissed: false,
      });

      await ctx.scheduler.runAfter(0, internal.activityLog.writeLog, {
        type: "alert_triggered",
        title: `Cash alert — Week ${breachWeek.weekNumber}`,
        detail: `Projected balance drops to ${formatSGD(breachWeek.closingBalance)}, below ${formatSGD(threshold)} threshold`,
        meta: { weekNumber: breachWeek.weekNumber, lowestBalance: Math.round(breachWeek.closingBalance) },
      });
    }

    // Log forecast update
    await ctx.scheduler.runAfter(0, internal.activityLog.writeLog, {
      type: "forecast_updated",
      title: "Forecast recalculated",
      detail: `Lowest balance: ${formatSGD(lowestBalance)} · ${breachCount} week${breachCount !== 1 ? "s" : ""} below threshold`,
      meta: { breachWeeks: breachCount, lowestBalance: Math.round(lowestBalance) },
    });

    // Update forecast metadata
    const meta = await ctx.db.query("forecastMetadata").first();
    if (meta) {
      await ctx.db.patch(meta._id, { lastRecalculatedAt: Date.now() });
    } else {
      await ctx.db.insert("forecastMetadata", {
        baselineBalance: profile.currentBalance,
        lastRecalculatedAt: Date.now(),
        weekStartDate: new Date().toISOString().substring(0, 10),
      });
    }
  },
});

function formatSGD(amount: number): string {
  return `SGD ${Math.round(amount).toLocaleString("en-SG")}`;
}

export const getForecastMetadata = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("forecastMetadata").first();
  },
});

export const getConfirmedTransactionsByWeek = query({
  args: { weekNumber: v.number() },
  handler: async (ctx, { weekNumber }) => {
    return await ctx.db
      .query("confirmedTransactions")
      .withIndex("by_week", (q) => q.eq("weekNumber", weekNumber))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});
