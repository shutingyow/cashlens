import { mutation, internalMutation, internalQuery, query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const createUpload = mutation({
  args: {
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileType: v.union(v.literal("pdf"), v.literal("csv")),
    documentType: v.union(
      v.literal("invoice"),
      v.literal("bank_statement"),
      v.literal("csv_transactions"),
      v.literal("unknown")
    ),
    csvHeadersFingerprint: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const uploadId = await ctx.db.insert("uploads", {
      storageId: args.storageId,
      fileName: args.fileName,
      fileType: args.fileType,
      documentType: args.documentType,
      status: "uploaded",
      uploadedAt: Date.now(),
      csvHeadersFingerprint: args.csvHeadersFingerprint,
    });
    return uploadId;
  },
});

export const applyColumnMapping = mutation({
  args: {
    uploadId: v.id("uploads"),
    mapping: v.object({
      dateColumn: v.string(),
      descriptionColumn: v.string(),
      amountColumn: v.optional(v.string()),
      debitColumn: v.optional(v.string()),
      creditColumn: v.optional(v.string()),
      referenceColumn: v.optional(v.string()),
      amountFormat: v.union(
        v.literal("signed_single"),
        v.literal("parenthetical"),
        v.literal("separate_debit_credit")
      ),
      dateFormat: v.union(
        v.literal("DD/MM/YYYY"),
        v.literal("MM/DD/YYYY"),
        v.literal("ISO")
      ),
      importCurrency: v.string(),
    }),
    saveMapping: v.boolean(),
  },
  handler: async (ctx, { uploadId, mapping, saveMapping }) => {
    await ctx.db.patch(uploadId, {
      csvColumnMapping: mapping,
      status: "extracting",
    });

    if (saveMapping) {
      const upload = await ctx.db.get(uploadId);
      if (upload?.csvHeadersFingerprint) {
        const existing = await ctx.db
          .query("savedCsvMappings")
          .withIndex("by_fingerprint", (q) =>
            q.eq("headersFingerprint", upload.csvHeadersFingerprint!)
          )
          .first();
        if (existing) {
          await ctx.db.patch(existing._id, { mapping, lastUsedAt: Date.now() });
        } else {
          await ctx.db.insert("savedCsvMappings", {
            headersFingerprint: upload.csvHeadersFingerprint,
            mapping,
            lastUsedAt: Date.now(),
          });
        }
      }
    }

    await ctx.scheduler.runAfter(0, internal.csvExtract.extractCsv, { uploadId });
  },
});

export const setUploadStatus = internalMutation({
  args: {
    uploadId: v.id("uploads"),
    status: v.union(
      v.literal("uploaded"),
      v.literal("extracting"),
      v.literal("ready"),
      v.literal("failed")
    ),
    errorMessage: v.optional(v.string()),
    rowCount: v.optional(v.number()),
  },
  handler: async (ctx, { uploadId, status, errorMessage, rowCount }) => {
    await ctx.db.patch(uploadId, {
      status,
      ...(errorMessage !== undefined && { errorMessage }),
      ...(rowCount !== undefined && { rowCount }),
    });
  },
});

export const saveExtractedTransactions = internalMutation({
  args: {
    uploadId: v.id("uploads"),
    transactions: v.array(
      v.object({
        description: v.string(),
        amount: v.number(),
        type: v.union(v.literal("inflow"), v.literal("outflow")),
        category: v.string(),
        isCrossBorder: v.boolean(),
        counterparty: v.optional(v.string()),
        date: v.optional(v.string()),
        weekNumber: v.optional(v.number()),
        overallConfidence: v.optional(v.number()),
        confidenceFlags: v.optional(v.array(v.string())),
        fingerprint: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, { uploadId, transactions }) => {
    for (const tx of transactions) {
      // Skip duplicates by fingerprint
      if (tx.fingerprint) {
        const existing = await ctx.db
          .query("extractedTransactions")
          .withIndex("by_fingerprint", (q) => q.eq("fingerprint", tx.fingerprint!))
          .first();
        if (existing) continue;
      }
      await ctx.db.insert("extractedTransactions", {
        uploadId,
        ...tx,
        reviewStatus: "pending",
      });
    }
  },
});

export const getUploadInternal = internalQuery({
  args: { uploadId: v.id("uploads") },
  handler: async (ctx, { uploadId }) => {
    return await ctx.db.get(uploadId);
  },
});

export const getUploads = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("uploads").order("desc").collect();
  },
});

export const getUpload = query({
  args: { uploadId: v.id("uploads") },
  handler: async (ctx, { uploadId }) => {
    return await ctx.db.get(uploadId);
  },
});

export const getExtractedTransactions = query({
  args: { uploadId: v.id("uploads") },
  handler: async (ctx, { uploadId }) => {
    const rows = await ctx.db
      .query("extractedTransactions")
      .withIndex("by_upload", (q) => q.eq("uploadId", uploadId))
      .collect();
    // Pending first, then accepted, then rejected
    return rows.sort((a, b) => {
      const order = { pending: 0, accepted: 1, rejected: 2 };
      return order[a.reviewStatus] - order[b.reviewStatus];
    });
  },
});

export const getSavedCsvMapping = query({
  args: { headersFingerprint: v.string() },
  handler: async (ctx, { headersFingerprint }) => {
    return await ctx.db
      .query("savedCsvMappings")
      .withIndex("by_fingerprint", (q) => q.eq("headersFingerprint", headersFingerprint))
      .first();
  },
});

export const saveTransactionsDirectly = mutation({
  args: {
    uploadId: v.id("uploads"),
    mapping: v.object({
      dateColumn: v.string(),
      descriptionColumn: v.string(),
      amountColumn: v.optional(v.string()),
      debitColumn: v.optional(v.string()),
      creditColumn: v.optional(v.string()),
      referenceColumn: v.optional(v.string()),
      amountFormat: v.union(
        v.literal("signed_single"),
        v.literal("parenthetical"),
        v.literal("separate_debit_credit")
      ),
      dateFormat: v.union(
        v.literal("DD/MM/YYYY"),
        v.literal("MM/DD/YYYY"),
        v.literal("ISO")
      ),
      importCurrency: v.string(),
    }),
    transactions: v.array(
      v.object({
        description: v.string(),
        amount: v.number(),
        type: v.union(v.literal("inflow"), v.literal("outflow")),
        category: v.string(),
        isCrossBorder: v.boolean(),
        date: v.optional(v.string()),
        weekNumber: v.optional(v.number()),
        overallConfidence: v.number(),
        confidenceFlags: v.array(v.string()),
        fingerprint: v.string(),
      })
    ),
    saveMapping: v.boolean(),
    csvHeadersFingerprint: v.optional(v.string()),
  },
  handler: async (ctx, { uploadId, mapping, transactions, saveMapping, csvHeadersFingerprint }) => {
    // Save mapping to upload record
    await ctx.db.patch(uploadId, {
      csvColumnMapping: mapping,
      status: "ready",
      rowCount: transactions.length,
    });

    // Save mapping for future re-use
    if (saveMapping && csvHeadersFingerprint) {
      const existing = await ctx.db
        .query("savedCsvMappings")
        .withIndex("by_fingerprint", (q) => q.eq("headersFingerprint", csvHeadersFingerprint))
        .first();
      if (existing) {
        await ctx.db.patch(existing._id, { mapping, lastUsedAt: Date.now() });
      } else {
        await ctx.db.insert("savedCsvMappings", {
          headersFingerprint: csvHeadersFingerprint,
          mapping,
          lastUsedAt: Date.now(),
        });
      }
    }

    // Insert all transactions for this upload (within-file dedup already done client-side via seen Set)
    // Cross-import dedup is handled later at the reviewTransactions confirm stage
    for (const tx of transactions) {
      await ctx.db.insert("extractedTransactions", {
        uploadId,
        ...tx,
        reviewStatus: "pending",
        counterparty: undefined,
      });
    }
  },
});

export const updateExtractedTransaction = mutation({
  args: {
    id: v.id("extractedTransactions"),
    description: v.optional(v.string()),
    amount: v.optional(v.number()),
    type: v.optional(v.union(v.literal("inflow"), v.literal("outflow"))),
    category: v.optional(v.string()),
    weekNumber: v.optional(v.number()),
    isCrossBorder: v.optional(v.boolean()),
    counterparty: v.optional(v.string()),
  },
  handler: async (ctx, { id, ...updates }) => {
    const clean = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined)
    );
    if (Object.keys(clean).length > 0) {
      // Clear confidence flags for edited fields
      await ctx.db.patch(id, { ...clean, confidenceFlags: [] });
    }
  },
});
