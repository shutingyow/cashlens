import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const csvColumnMapping = v.object({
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
});

export default defineSchema({
  companyProfile: defineTable({
    name: v.string(),
    industry: v.string(),
    currentBalance: v.number(),
    alertThreshold: v.number(),
    currency: v.string(),
    hasRealData: v.optional(v.boolean()),
  }),

  cashFlowWeeks: defineTable({
    weekNumber: v.number(),
    label: v.string(),
    openingBalance: v.number(),
    closingBalance: v.number(),
    totalInflows: v.number(),
    totalOutflows: v.number(),
    inflows: v.object({
      localCustomerReceipts: v.number(),
      overseasCustomerReceipts: v.number(),
    }),
    outflows: v.object({
      localSupplierPayments: v.number(),
      overseasSupplierPayments: v.number(),
      payroll: v.number(),
      rentAndOverheads: v.number(),
      loanRepayments: v.number(),
    }),
    transactions: v.array(
      v.object({
        description: v.string(),
        amount: v.number(),
        type: v.union(v.literal("inflow"), v.literal("outflow")),
        category: v.string(),
        isCrossBorder: v.boolean(),
        counterparty: v.optional(v.string()),
      })
    ),
  }).index("by_week_number", ["weekNumber"]),

  alerts: defineTable({
    isActive: v.boolean(),
    weekNumber: v.number(),
    projectedBalance: v.number(),
    threshold: v.number(),
    causeTitle: v.string(),
    causeDetail: v.string(),
    recommendedActionType: v.union(
      v.literal("overdraft"),
      v.literal("relationship_manager"),
      v.literal("review_receivables")
    ),
    recommendedActionText: v.string(),
    recommendedActionDetail: v.string(),
    isDismissed: v.boolean(),
  }),

  uploads: defineTable({
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileType: v.union(v.literal("pdf"), v.literal("csv")),
    documentType: v.union(
      v.literal("invoice"),
      v.literal("bank_statement"),
      v.literal("csv_transactions"),
      v.literal("unknown")
    ),
    status: v.union(
      v.literal("uploaded"),
      v.literal("extracting"),
      v.literal("ready"),
      v.literal("failed")
    ),
    errorMessage: v.optional(v.string()),
    uploadedAt: v.number(),
    rowCount: v.optional(v.number()),
    csvColumnMapping: v.optional(csvColumnMapping),
    csvHeadersFingerprint: v.optional(v.string()),
  })
    .index("by_status", ["status"])
    .index("by_csv_fingerprint", ["csvHeadersFingerprint"]),

  extractedTransactions: defineTable({
    uploadId: v.id("uploads"),
    description: v.string(),
    amount: v.number(),
    type: v.union(v.literal("inflow"), v.literal("outflow")),
    category: v.string(),
    isCrossBorder: v.boolean(),
    counterparty: v.optional(v.string()),
    date: v.optional(v.string()),
    weekNumber: v.optional(v.number()),
    reviewStatus: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("rejected")
    ),
    overallConfidence: v.optional(v.number()),
    confidenceFlags: v.optional(v.array(v.string())),
    fingerprint: v.optional(v.string()),
  })
    .index("by_upload", ["uploadId"])
    .index("by_review_status", ["reviewStatus"])
    .index("by_fingerprint", ["fingerprint"]),

  confirmedTransactions: defineTable({
    extractedTransactionId: v.optional(v.id("extractedTransactions")),
    uploadId: v.optional(v.id("uploads")),
    description: v.string(),
    amount: v.number(),
    type: v.union(v.literal("inflow"), v.literal("outflow")),
    category: v.string(),
    isCrossBorder: v.boolean(),
    counterparty: v.optional(v.string()),
    weekNumber: v.number(),
    isActive: v.boolean(),
    confirmedAt: v.number(),
    fingerprint: v.string(),
  })
    .index("by_week", ["weekNumber"])
    .index("by_active", ["isActive"])
    .index("by_fingerprint", ["fingerprint"])
    .index("by_upload", ["uploadId"]),

  forecastMetadata: defineTable({
    baselineBalance: v.number(),
    lastRecalculatedAt: v.number(),
    weekStartDate: v.string(),
  }),

  savedCsvMappings: defineTable({
    headersFingerprint: v.string(),
    mapping: csvColumnMapping,
    lastUsedAt: v.number(),
  }).index("by_fingerprint", ["headersFingerprint"]),

  creditFacilities: defineTable({
    name: v.string(),
    facilityType: v.union(
      v.literal("overdraft"),
      v.literal("invoice_financing"),
      v.literal("trade_finance"),
      v.literal("revolving_credit")
    ),
    currency: v.string(),
    limitAmount: v.number(),
    drawnAmount: v.number(),
    interestRatePercent: v.number(),
    ratePeriod: v.union(v.literal("per_annum"), v.literal("per_30_days"), v.literal("per_90_days")),
    maturityDays: v.optional(v.number()),
    description: v.string(),
    usageNote: v.string(),
    isActive: v.boolean(),
  }),
});
