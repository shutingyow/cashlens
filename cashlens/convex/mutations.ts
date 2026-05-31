import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

async function getUserId(ctx: { auth: { getUserIdentity: () => Promise<{ subject: string } | null> } }) {
  const identity = await ctx.auth.getUserIdentity();
  return identity?.subject;
}

export const clearAllData = mutation({
  args: {},
  handler: async (ctx) => {
    // Delete all confirmed transactions
    const confirmed = await ctx.db.query("confirmedTransactions").collect();
    for (const tx of confirmed) await ctx.db.delete(tx._id);

    // Delete all extracted transactions
    const extracted = await ctx.db.query("extractedTransactions").collect();
    for (const tx of extracted) await ctx.db.delete(tx._id);

    // Reset hasRealData flag
    const profile = await ctx.db.query("companyProfile").first();
    if (profile) await ctx.db.patch(profile._id, { hasRealData: false });

    const userId = await getUserId(ctx);
    await ctx.scheduler.runAfter(0, internal.activityLog.writeLog, {
      type: "import_reversed",
      title: "All data cleared",
      detail: "All imported transactions removed — forecast reset to sample data",
      userId,
    });

    await ctx.scheduler.runAfter(0, internal.forecast.recalculate, {});
    return { cleared: confirmed.length };
  },
});

export const dismissAlert = mutation({
  args: { alertId: v.id("alerts") },
  handler: async (ctx, { alertId }) => {
    const alert = await ctx.db.get(alertId);
    await ctx.db.patch(alertId, { isDismissed: true });
    await ctx.scheduler.runAfter(0, internal.activityLog.writeLog, {
      type: "alert_dismissed",
      title: "Alert dismissed",
      detail: alert ? `Week ${alert.weekNumber} shortfall alert acknowledged` : undefined,
      meta: { weekNumber: alert?.weekNumber },
      userId: await getUserId(ctx),
    });
  },
});

export const addManualTransaction = mutation({
  args: {
    description: v.string(),
    amount: v.number(),
    type: v.union(v.literal("inflow"), v.literal("outflow")),
    category: v.string(),
    isCrossBorder: v.boolean(),
    weekNumber: v.number(),
    counterparty: v.optional(v.string()),
    sourceNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const fp = `${args.description.substring(0, 60)}|${args.amount}|${args.type}|w${args.weekNumber}`;

    const existing = await ctx.db
      .query("confirmedTransactions")
      .withIndex("by_fingerprint", (q) => q.eq("fingerprint", fp))
      .first();

    if (existing) {
      return { duplicate: true, existingWeek: existing.weekNumber };
    }

    await ctx.db.insert("confirmedTransactions", {
      description: args.description,
      amount: args.amount,
      type: args.type,
      category: args.category,
      isCrossBorder: args.isCrossBorder,
      counterparty: args.counterparty,
      weekNumber: args.weekNumber,
      isActive: true,
      confirmedAt: Date.now(),
      fingerprint: fp,
      extractedTransactionId: undefined,
      uploadId: undefined,
    });

    const profile = await ctx.db.query("companyProfile").first();
    if (profile && !profile.hasRealData) {
      await ctx.db.patch(profile._id, { hasRealData: true });
    }

    const userId = await getUserId(ctx);
    const sourceLabel = args.sourceNote?.startsWith("invoice:") ? "invoice scan" : "manual entry";

    await ctx.scheduler.runAfter(0, internal.activityLog.writeLog, {
      type: "transaction_added",
      title: `Transaction added via ${sourceLabel}`,
      detail: `${args.type === "inflow" ? "+" : "−"}SGD ${args.amount.toLocaleString()} — ${args.description.substring(0, 60)} (Week ${args.weekNumber})`,
      meta: { weekNumber: args.weekNumber, amount: args.amount, description: args.description.substring(0, 60) },
      userId,
    });

    await ctx.scheduler.runAfter(0, internal.forecast.recalculate, {});
    return { duplicate: false };
  },
});

export const removeDuplicateTransactions = mutation({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db
      .query("confirmedTransactions")
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    const seen = new Map<string, string>();
    const toDelete: string[] = [];
    const sorted = [...all].sort((a, b) => a.confirmedAt - b.confirmedAt);

    for (const tx of sorted) {
      const contentFp = `${tx.description.substring(0, 60)}|${tx.amount}|${tx.type}|w${tx.weekNumber}`;
      if (seen.has(contentFp)) {
        toDelete.push(tx._id);
      } else {
        seen.set(contentFp, tx._id);
        if (tx.fingerprint !== contentFp) {
          await ctx.db.patch(tx._id as any, { fingerprint: contentFp });
        }
      }
    }

    for (const id of toDelete) {
      await ctx.db.delete(id as any);
    }

    if (toDelete.length > 0) {
      await ctx.scheduler.runAfter(0, internal.forecast.recalculate, {});
      await ctx.scheduler.runAfter(0, internal.activityLog.writeLog, {
        type: "duplicates_removed",
        title: `${toDelete.length} duplicate transaction${toDelete.length > 1 ? "s" : ""} removed`,
        detail: "Deduplication run — oldest entry kept for each duplicate",
        meta: { removed: toDelete.length },
        userId: await getUserId(ctx),
      });
    }

    return { removed: toDelete.length };
  },
});
