import { query } from "./_generated/server";
import { v } from "convex/values";

export const getCompanyProfile = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("companyProfile").first();
  },
});

export const getAllWeeks = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("cashFlowWeeks")
      .collect()
      .then((rows) => rows.sort((a, b) => a.weekNumber - b.weekNumber));
  },
});

export const getWeek = query({
  args: { weekNumber: v.number() },
  handler: async (ctx, { weekNumber }) => {
    const weeks = await ctx.db.query("cashFlowWeeks").collect();
    return weeks.find((w) => w.weekNumber === weekNumber) ?? null;
  },
});

export const getActiveAlert = query({
  args: {},
  handler: async (ctx) => {
    const alerts = await ctx.db.query("alerts").collect();
    return alerts.find((a) => a.isActive && !a.isDismissed) ?? null;
  },
});

export const getCreditFacilities = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("creditFacilities")
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});
