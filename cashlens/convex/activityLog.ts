import { query, internalMutation } from "./_generated/server";
import { v } from "convex/values";

const metaValidator = v.optional(v.object({
  uploadId: v.optional(v.string()),
  fileName: v.optional(v.string()),
  rowCount: v.optional(v.number()),
  weekNumber: v.optional(v.number()),
  amount: v.optional(v.number()),
  description: v.optional(v.string()),
  breachWeeks: v.optional(v.number()),
  lowestBalance: v.optional(v.number()),
  removed: v.optional(v.number()),
}));

const eventType = v.union(
  v.literal("import_completed"),
  v.literal("import_reversed"),
  v.literal("transaction_added"),
  v.literal("duplicates_removed"),
  v.literal("alert_triggered"),
  v.literal("alert_dismissed"),
  v.literal("forecast_updated")
);

export const writeLog = internalMutation({
  args: {
    type: eventType,
    title: v.string(),
    detail: v.optional(v.string()),
    meta: metaValidator,
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("activityLog", {
      ...args,
      timestamp: Date.now(),
    });
  },
});

export const getActivityLog = query({
  args: {},
  handler: async (ctx) => {
    const entries = await ctx.db
      .query("activityLog")
      .withIndex("by_timestamp")
      .order("desc")
      .take(200);
    return entries;
  },
});
