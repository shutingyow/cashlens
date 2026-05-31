import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const dismissAlert = mutation({
  args: { alertId: v.id("alerts") },
  handler: async (ctx, { alertId }) => {
    await ctx.db.patch(alertId, { isDismissed: true });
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
    // Content-based fingerprint — no timestamp so identical invoices are caught
    const fp = `${args.description.substring(0, 60)}|${args.amount}|${args.type}|w${args.weekNumber}`;

    const existing = await ctx.db
      .query("confirmedTransactions")
      .withIndex("by_fingerprint", (q) => q.eq("fingerprint", fp))
      .first();

    if (existing) {
      // Return early — caller surfaces this as a duplicate warning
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

    // Group by content fingerprint (description + amount + type + week)
    const seen = new Map<string, string>(); // fp → _id of first occurrence
    const toDelete: string[] = [];

    // Sort oldest-first so we keep the original
    const sorted = [...all].sort((a, b) => a.confirmedAt - b.confirmedAt);

    for (const tx of sorted) {
      const contentFp = `${tx.description.substring(0, 60)}|${tx.amount}|${tx.type}|w${tx.weekNumber}`;
      if (seen.has(contentFp)) {
        toDelete.push(tx._id);
      } else {
        seen.set(contentFp, tx._id);
        // Normalise the stored fingerprint to content-based going forward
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
    }

    return { removed: toDelete.length };
  },
});
