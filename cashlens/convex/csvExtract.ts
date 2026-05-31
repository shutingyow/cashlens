"use node";
import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import Papa from "papaparse";

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  localCustomerReceipts: ["payment received", "customer payment", "sales receipt", "invoice payment", "receipt from"],
  overseasCustomerReceipts: ["overseas payment", "foreign receipt", "export receipt", "tt received", "telegraphic transfer in"],
  localSupplierPayments: ["supplier", "vendor payment", "purchase", "payable", "parts", "components", "supplies"],
  overseasSupplierPayments: ["overseas supplier", "import payment", "foreign vendor", "china", "malaysia", "tt payment", "swift"],
  payroll: ["salary", "payroll", "wages", "staff", "cpf", "giro salary"],
  rentAndOverheads: ["rent", "utilities", "electricity", "water", "internet", "insurance", "admin", "subscription", "software"],
  loanRepayments: ["loan", "repayment", "instalment", "mortgage", "credit line", "overdraft repayment"],
};

function guessCategory(description: string, type: "inflow" | "outflow"): { category: string; isCrossBorder: boolean; confidence: number } {
  const lower = description.toLowerCase();

  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        const isCrossBorder = cat.startsWith("overseas");
        return { category: cat, isCrossBorder, confidence: 0.75 };
      }
    }
  }

  // Fallback by type
  if (type === "inflow") {
    return { category: "localCustomerReceipts", isCrossBorder: false, confidence: 0.4 };
  }
  return { category: "localSupplierPayments", isCrossBorder: false, confidence: 0.4 };
}

function parseDate(raw: string, format: string): string | null {
  if (!raw) return null;
  const clean = raw.trim();

  if (format === "ISO" || /^\d{4}-\d{2}-\d{2}/.test(clean)) {
    return clean.substring(0, 10);
  }

  const parts = clean.split(/[\/\-\.]/);
  if (parts.length < 3) return null;

  let day: string, month: string, year: string;
  if (format === "DD/MM/YYYY") {
    [day, month, year] = parts;
  } else {
    [month, day, year] = parts;
  }

  if (year.length === 2) year = "20" + year;
  const d = parseInt(day, 10);
  const m = parseInt(month, 10);
  const y = parseInt(year, 10);
  if (isNaN(d) || isNaN(m) || isNaN(y)) return null;

  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function dateToWeekNumber(isoDate: string): number {
  // Simple mapping: treat each date as falling into weeks 1-13 from "today"
  // For the prototype, we bucket by day-of-year offset from a fixed start
  // Week 1 = days 0-6, Week 2 = days 7-13, etc.
  const start = new Date("2025-06-02"); // prototype week 1 start
  const d = new Date(isoDate);
  const diff = Math.floor((d.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000));
  const week = diff + 1;
  if (week < 1) return 1;
  if (week > 13) return 13;
  return week;
}

function parseAmount(
  row: Record<string, string>,
  mapping: {
    amountColumn?: string;
    debitColumn?: string;
    creditColumn?: string;
    amountFormat: string;
  }
): { amount: number; type: "inflow" | "outflow" } | null {
  const clean = (s: string) => parseFloat(s.replace(/[,$\s()]/g, "")) || 0;

  if (mapping.amountFormat === "separate_debit_credit" && mapping.debitColumn && mapping.creditColumn) {
    const debit = clean(row[mapping.debitColumn] ?? "");
    const credit = clean(row[mapping.creditColumn] ?? "");
    if (credit > 0) return { amount: credit, type: "inflow" };
    if (debit > 0) return { amount: debit, type: "outflow" };
    return null;
  }

  const col = mapping.amountColumn;
  if (!col) return null;
  const raw = row[col] ?? "";
  const isParenthetical = /^\(.*\)$/.test(raw.trim());
  const value = clean(raw);

  if (mapping.amountFormat === "parenthetical") {
    if (isParenthetical || value < 0) return { amount: Math.abs(value), type: "outflow" };
    return { amount: value, type: "inflow" };
  }

  // signed_single
  if (value < 0) return { amount: Math.abs(value), type: "outflow" };
  return { amount: value, type: "inflow" };
}

function fingerprint(tx: { date?: string | null; description: string; amount: number; type: string }): string {
  return `${tx.date ?? "nodate"}|${tx.description.substring(0, 40)}|${tx.amount}|${tx.type}`;
}

export const extractCsv = internalAction({
  args: { uploadId: v.id("uploads") },
  handler: async (ctx, { uploadId }) => {
    try {
    const upload = await ctx.runQuery(internal.uploads.getUploadInternal, { uploadId });
    if (!upload || !upload.csvColumnMapping) {
      await ctx.runMutation(internal.uploads.setUploadStatus, {
        uploadId,
        status: "failed",
        errorMessage: "No column mapping found.",
      });
      return;
    }

    const url = await ctx.storage.getUrl(upload.storageId);
    if (!url) {
      await ctx.runMutation(internal.uploads.setUploadStatus, {
        uploadId,
        status: "failed",
        errorMessage: "Could not retrieve file.",
      });
      return;
    }

    const csvText = await fetch(url).then((r) => r.text());
    const mapping = upload.csvColumnMapping;

    const parsed = Papa.parse<Record<string, string>>(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    const transactions: Parameters<typeof ctx.runMutation<typeof internal.uploads.saveExtractedTransactions>>[1]["transactions"] = [];

    for (const row of parsed.data) {
      const rawDate = row[mapping.dateColumn] ?? "";
      const description = (row[mapping.descriptionColumn] ?? "").trim();
      if (!description) continue;

      const amountResult = parseAmount(row, mapping);
      if (!amountResult || amountResult.amount <= 0) continue;

      const { amount, type } = amountResult;
      const date = parseDate(rawDate, mapping.dateFormat) ?? undefined;
      const weekNumber = date ? dateToWeekNumber(date) : undefined;
      const { category, isCrossBorder, confidence } = guessCategory(description, type);
      const fp = fingerprint({ date, description, amount, type });

      const confidenceFlags: string[] = [];
      if (confidence < 0.6) confidenceFlags.push("category");
      if (!date) confidenceFlags.push("date");

      transactions.push({
        description,
        amount,
        type,
        category,
        isCrossBorder,
        date,
        weekNumber,
        overallConfidence: date ? confidence : confidence * 0.7,
        confidenceFlags,
        fingerprint: fp,
      });
    }

    await ctx.runMutation(internal.uploads.saveExtractedTransactions, {
      uploadId,
      transactions,
    });

    await ctx.runMutation(internal.uploads.setUploadStatus, {
      uploadId,
      status: "ready",
      rowCount: transactions.length,
    });
    } catch (err) {
      await ctx.runMutation(internal.uploads.setUploadStatus, {
        uploadId,
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "Extraction failed unexpectedly.",
      });
    }
  },
});
