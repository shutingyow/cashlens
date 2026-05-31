import Papa from "papaparse";

export type AmountFormat = "signed_single" | "parenthetical" | "separate_debit_credit";
export type DateFormat = "DD/MM/YYYY" | "MM/DD/YYYY" | "ISO";

export interface ColumnMapping {
  dateColumn: string;
  descriptionColumn: string;
  amountColumn?: string;
  debitColumn?: string;
  creditColumn?: string;
  referenceColumn?: string;
  amountFormat: AmountFormat;
  dateFormat: DateFormat;
  importCurrency: string;
}

export interface ColumnSuggestion {
  column: string;
  targetField: string;
  confidence: "high" | "medium" | "low";
}

const DATE_SYNONYMS = ["date", "txn date", "transaction date", "value date", "posting date", "trans date"];
// "reference" intentionally excluded — "Transaction Reference" columns are ref IDs, not descriptions
const DESC_SYNONYMS = ["description", "details", "narration", "particulars", "memo", "transaction details", "transaction description", "narrative"];
const AMOUNT_SYNONYMS = ["amount", "net amount", "transaction amount"];
// Use startsWith so "withdrawal (sgd)", "debit amount", etc. all match
const DEBIT_SYNONYMS = ["debit", "withdrawal", "dr", "charges", "payment out", "money out"];
const CREDIT_SYNONYMS = ["credit", "deposit", "cr", "receipts", "payment in", "money in"];

function normalize(s: string) {
  return s.toLowerCase().replace(/[_\-\s]+/g, " ").trim();
}

function matchesSynonym(normalized: string, synonyms: string[]): boolean {
  return synonyms.some((s) => normalized === s || normalized.startsWith(s));
}

export function detectColumns(headers: string[]): ColumnSuggestion[] {
  const suggestions: ColumnSuggestion[] = [];
  const normalised = headers.map(normalize);

  for (let i = 0; i < headers.length; i++) {
    const n = normalised[i];
    if (DATE_SYNONYMS.some((s) => n === s || n.startsWith(s))) {
      suggestions.push({ column: headers[i], targetField: "date", confidence: n === "date" ? "high" : "medium" });
    } else if (matchesSynonym(n, DEBIT_SYNONYMS)) {
      // Debit/credit checked before description to prevent "withdrawal" matching desc synonyms
      suggestions.push({ column: headers[i], targetField: "debit", confidence: "high" });
    } else if (matchesSynonym(n, CREDIT_SYNONYMS)) {
      suggestions.push({ column: headers[i], targetField: "credit", confidence: "high" });
    } else if (AMOUNT_SYNONYMS.some((s) => n === s || n.startsWith(s))) {
      suggestions.push({ column: headers[i], targetField: "amount", confidence: "medium" });
    } else if (DESC_SYNONYMS.some((s) => n === s || n.startsWith(s))) {
      suggestions.push({ column: headers[i], targetField: "description", confidence: n === "description" ? "high" : "medium" });
    }
  }

  return suggestions;
}

export function buildInitialMapping(headers: string[]): Partial<ColumnMapping> {
  const suggestions = detectColumns(headers);
  const mapping: Partial<ColumnMapping> = {
    amountFormat: "signed_single",
    dateFormat: "DD/MM/YYYY",
    importCurrency: "SGD",
  };

  const hasDebit = suggestions.find((s) => s.targetField === "debit");
  const hasCredit = suggestions.find((s) => s.targetField === "credit");

  if (hasDebit && hasCredit) {
    mapping.debitColumn = hasDebit.column;
    mapping.creditColumn = hasCredit.column;
    mapping.amountFormat = "separate_debit_credit";
  } else {
    const amount = suggestions.find((s) => s.targetField === "amount");
    if (amount) mapping.amountColumn = amount.column;
  }

  const date = suggestions.find((s) => s.targetField === "date");
  if (date) mapping.dateColumn = date.column;

  // Prefer high-confidence description match (exact "description") over medium (partial)
  const descSuggestions = suggestions.filter((s) => s.targetField === "description");
  const desc = descSuggestions.find((s) => s.confidence === "high") ?? descSuggestions[0];
  if (desc) mapping.descriptionColumn = desc.column;

  return mapping;
}

export function parseCSVHeaders(text: string): { headers: string[]; previewRows: Record<string, string>[] } {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    preview: 3,
    skipEmptyLines: true,
  });
  return {
    headers: result.meta.fields ?? [],
    previewRows: result.data,
  };
}

export function fingerprintHeaders(headers: string[]): string {
  return headers
    .map((h) => normalize(h))
    .sort()
    .join("|");
}

export function previewDateParse(raw: string, format: DateFormat): string {
  if (!raw) return "—";
  const clean = raw.trim();
  if (format === "ISO") return clean.substring(0, 10);
  const parts = clean.split(/[\/\-\.]/);
  if (parts.length < 3) return "invalid";
  const [a, b, c] = parts;
  if (format === "DD/MM/YYYY") return `${c}-${b.padStart(2, "0")}-${a.padStart(2, "0")}`;
  return `${c}-${a.padStart(2, "0")}-${b.padStart(2, "0")}`;
}

// ─── Browser-side CSV extraction ───────────────────────────────────────────

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  localCustomerReceipts: ["payment received", "customer payment", "sales receipt", "receipt from", "cr-"],
  overseasCustomerReceipts: ["overseas payment", "foreign receipt", "export receipt", "inward tt", "tt received", "telegraphic transfer in"],
  localSupplierPayments: ["supplier", "vendor payment", "purchase", "payable", "parts", "components", "supplies", "inv "],
  overseasSupplierPayments: ["overseas supplier", "import payment", "outward tt", "tt payment", "swift", "china", "malaysia sdn", "vietnam"],
  payroll: ["payroll", "salary", "wages", "staff", "cpf", "giro salary"],
  rentAndOverheads: ["rent", "utilities", "electricity", "water", "internet", "insurance", "admin", "subscription", "software"],
  loanRepayments: ["loan", "repayment", "instalment", "mortgage", "credit line"],
};

function guessCategory(description: string, type: "inflow" | "outflow"): { category: string; isCrossBorder: boolean; confidence: number } {
  const lower = description.toLowerCase();
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return { category: cat, isCrossBorder: cat.startsWith("overseas"), confidence: 0.75 };
    }
  }
  return type === "inflow"
    ? { category: "localCustomerReceipts", isCrossBorder: false, confidence: 0.4 }
    : { category: "localSupplierPayments", isCrossBorder: false, confidence: 0.4 };
}

function parseISODate(raw: string, format: DateFormat): string | null {
  if (!raw) return null;
  const clean = raw.trim();
  if (format === "ISO" || /^\d{4}-\d{2}-\d{2}/.test(clean)) return clean.substring(0, 10);
  const parts = clean.split(/[\/\-\.]/);
  if (parts.length < 3) return null;
  let day: string, month: string, year: string;
  if (format === "DD/MM/YYYY") { [day, month, year] = parts; }
  else { [month, day, year] = parts; }
  if (year.length === 2) year = "20" + year;
  const d = parseInt(day, 10), m = parseInt(month, 10), y = parseInt(year, 10);
  if (isNaN(d) || isNaN(m) || isNaN(y)) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

const WEEK_START = new Date("2025-06-02").getTime();

function dateToWeek(isoDate: string): number {
  const diff = Math.floor((new Date(isoDate).getTime() - WEEK_START) / (7 * 24 * 60 * 60 * 1000));
  return Math.max(1, Math.min(13, diff + 1));
}

function cleanAmount(s: string): number {
  return parseFloat(s.replace(/[,$\s()]/g, "")) || 0;
}

function parseRowAmount(
  row: Record<string, string>,
  mapping: ColumnMapping
): { amount: number; type: "inflow" | "outflow" } | null {
  if (mapping.amountFormat === "separate_debit_credit" && mapping.debitColumn && mapping.creditColumn) {
    const debit = cleanAmount(row[mapping.debitColumn] ?? "");
    const credit = cleanAmount(row[mapping.creditColumn] ?? "");
    if (credit > 0) return { amount: credit, type: "inflow" };
    if (debit > 0) return { amount: debit, type: "outflow" };
    return null;
  }
  const col = mapping.amountColumn;
  if (!col) return null;
  const raw = row[col] ?? "";
  const isParens = /^\(.*\)$/.test(raw.trim());
  const value = cleanAmount(raw);
  if (mapping.amountFormat === "parenthetical") {
    return (isParens || value < 0)
      ? { amount: Math.abs(value), type: "outflow" }
      : { amount: value, type: "inflow" };
  }
  if (value === 0) return null;
  return value < 0
    ? { amount: Math.abs(value), type: "outflow" }
    : { amount: value, type: "inflow" };
}

export interface ParsedTransaction {
  description: string;
  amount: number;
  type: "inflow" | "outflow";
  category: string;
  isCrossBorder: boolean;
  date?: string;
  weekNumber?: number;
  overallConfidence: number;
  confidenceFlags: string[];
  fingerprint: string;
}

export function parseCSVTransactions(csvText: string, mapping: ColumnMapping): ParsedTransaction[] {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const seen = new Set<string>();
  const transactions: ParsedTransaction[] = [];

  for (const row of result.data) {
    const description = (row[mapping.descriptionColumn] ?? "").trim();
    if (!description) continue;

    const amountResult = parseRowAmount(row, mapping);
    if (!amountResult || amountResult.amount <= 0) continue;

    const { amount, type } = amountResult;
    const rawDate = row[mapping.dateColumn] ?? "";
    const date = parseISODate(rawDate, mapping.dateFormat) ?? undefined;
    const weekNumber = date ? dateToWeek(date) : undefined;
    const { category, isCrossBorder, confidence } = guessCategory(description, type);

    const fp = `${date ?? "nodate"}|${description.substring(0, 40)}|${amount}|${type}`;
    if (seen.has(fp)) continue;
    seen.add(fp);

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

  return transactions;
}
