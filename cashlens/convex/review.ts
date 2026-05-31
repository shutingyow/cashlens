import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const reviewTransactions = mutation({
  args: {
    decisions: v.array(
      v.object({
        extractedTransactionId: v.id("extractedTransactions"),
        action: v.union(v.literal("accept"), v.literal("reject")),
      })
    ),
    uploadId: v.id("uploads"),
  },
  handler: async (ctx, { decisions, uploadId }) => {
    const now = Date.now();
    let accepted = 0;

    for (const { extractedTransactionId, action } of decisions) {
      await ctx.db.patch(extractedTransactionId, { reviewStatus: action === "accept" ? "accepted" : "rejected" });

      if (action === "accept") {
        const tx = await ctx.db.get(extractedTransactionId);
        if (!tx || tx.weekNumber == null) continue;

        const fp = tx.fingerprint ?? `${tx.date}|${tx.description}|${tx.amount}|${tx.type}`;

        const existing = await ctx.db
          .query("confirmedTransactions")
          .withIndex("by_fingerprint", (q) => q.eq("fingerprint", fp))
          .first();
        if (existing) continue;

        await ctx.db.insert("confirmedTransactions", {
          extractedTransactionId,
          uploadId,
          description: tx.description,
          amount: tx.amount,
          type: tx.type,
          category: tx.category,
          isCrossBorder: tx.isCrossBorder,
          counterparty: tx.counterparty,
          weekNumber: tx.weekNumber,
          isActive: true,
          confirmedAt: now,
          fingerprint: fp,
        });
        accepted++;
      }
    }

    const profile = await ctx.db.query("companyProfile").first();
    if (profile && !profile.hasRealData) {
      const hasAccepted = decisions.some((d) => d.action === "accept");
      if (hasAccepted) {
        await ctx.db.patch(profile._id, { hasRealData: true });
      }
    }

    // Log import confirmed
    if (accepted > 0) {
      const upload = await ctx.db.get(uploadId);
      const identity = await ctx.auth.getUserIdentity();
      await ctx.scheduler.runAfter(0, internal.activityLog.writeLog, {
        type: "import_completed",
        title: `${accepted} transaction${accepted > 1 ? "s" : ""} imported`,
        detail: upload?.fileName ? `From ${upload.fileName}` : undefined,
        meta: {
          uploadId: uploadId,
          fileName: upload?.fileName,
          rowCount: accepted,
        },
        userId: identity?.subject,
      });
    }

    await ctx.scheduler.runAfter(0, internal.forecast.recalculate, {});
  },
});

export const reverseImport = mutation({
  args: { uploadId: v.id("uploads") },
  handler: async (ctx, { uploadId }) => {
    const upload = await ctx.db.get(uploadId);
    const txs = await ctx.db
      .query("confirmedTransactions")
      .withIndex("by_upload", (q) => q.eq("uploadId", uploadId))
      .collect();

    for (const tx of txs) {
      await ctx.db.patch(tx._id, { isActive: false });
    }

    const identity = await ctx.auth.getUserIdentity();
    await ctx.scheduler.runAfter(0, internal.activityLog.writeLog, {
      type: "import_reversed",
      title: "Import reversed",
      detail: upload?.fileName ? `${upload.fileName} — ${txs.length} transaction${txs.length > 1 ? "s" : ""} removed from forecast` : undefined,
      meta: {
        uploadId: uploadId,
        fileName: upload?.fileName,
        rowCount: txs.length,
      },
      userId: identity?.subject,
    });

    await ctx.scheduler.runAfter(0, internal.forecast.recalculate, {});
  },
});
