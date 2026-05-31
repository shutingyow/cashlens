import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { ChevronDown } from "lucide-react";
import {
  buildInitialMapping,
  previewDateParse,
  parseCSVTransactions,
  type ColumnMapping,
  type AmountFormat,
  type DateFormat,
} from "../../lib/csvHelpers";
import type { Id } from "../../../convex/_generated/dataModel";

const TARGET_FIELDS = [
  { value: "date", label: "Date" },
  { value: "description", label: "Description" },
  { value: "amount", label: "Amount" },
  { value: "debit", label: "Debit (outflow)" },
  { value: "credit", label: "Credit (inflow)" },
  { value: "reference", label: "Reference" },
  { value: "ignore", label: "Ignore" },
];

interface Props {
  uploadId: Id<"uploads">;
  headers: string[];
  previewRows: Record<string, string>[];
  headersFingerprint: string;
  csvText: string;
  onDone: () => void;
}

export default function ColumnMappingStep({ uploadId, headers, previewRows, headersFingerprint, csvText, onDone }: Props) {
  const savedMapping = useQuery(api.uploads.getSavedCsvMapping, { headersFingerprint });
  const saveTransactionsDirectly = useMutation(api.uploads.saveTransactionsDirectly);

  const [columnAssignments, setColumnAssignments] = useState<Record<string, string>>({});
  const [amountFormat, setAmountFormat] = useState<AmountFormat>("signed_single");
  const [dateFormat, setDateFormat] = useState<DateFormat>("DD/MM/YYYY");
  const [saveMapping, setSaveMapping] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Seed from saved mapping or auto-detect
  useEffect(() => {
    if (savedMapping !== undefined) {
      if (savedMapping) {
        const m = savedMapping.mapping;
        const assignments: Record<string, string> = {};
        if (m.dateColumn) assignments[m.dateColumn] = "date";
        if (m.descriptionColumn) assignments[m.descriptionColumn] = "description";
        if (m.amountColumn) assignments[m.amountColumn] = "amount";
        if (m.debitColumn) assignments[m.debitColumn] = "debit";
        if (m.creditColumn) assignments[m.creditColumn] = "credit";
        if (m.referenceColumn) assignments[m.referenceColumn] = "reference";
        setColumnAssignments(assignments);
        setAmountFormat(m.amountFormat);
        setDateFormat(m.dateFormat);
      } else {
        const detected = buildInitialMapping(headers);
        const assignments: Record<string, string> = {};
        if (detected.dateColumn) assignments[detected.dateColumn] = "date";
        if (detected.descriptionColumn) assignments[detected.descriptionColumn] = "description";
        if (detected.amountColumn) assignments[detected.amountColumn] = "amount";
        if (detected.debitColumn) assignments[detected.debitColumn] = "debit";
        if (detected.creditColumn) assignments[detected.creditColumn] = "credit";
        setColumnAssignments(assignments);
        if (detected.amountFormat) setAmountFormat(detected.amountFormat);
      }
    }
  }, [savedMapping, headers]);

  function getField(col: string) {
    return columnAssignments[col] ?? "ignore";
  }

  function setField(col: string, field: string) {
    setColumnAssignments((prev) => {
      const next = { ...prev };
      if (field === "ignore") {
        delete next[col];
      } else {
        for (const k of Object.keys(next)) { if (next[k] === field) delete next[k]; }
        next[col] = field;
      }
      // Auto-switch amount format when user assigns both debit and credit
      const hasDebit = Object.values(next).includes("debit");
      const hasCredit = Object.values(next).includes("credit");
      if (hasDebit && hasCredit) setAmountFormat("separate_debit_credit");
      else if (Object.values(next).includes("amount")) setAmountFormat("signed_single");
      return next;
    });
  }


  function buildMapping(): ColumnMapping | null {
    const dateCol = Object.keys(columnAssignments).find((k) => columnAssignments[k] === "date");
    const descCol = Object.keys(columnAssignments).find((k) => columnAssignments[k] === "description");
    if (!dateCol || !descCol) return null;

    const amtCol = Object.keys(columnAssignments).find((k) => columnAssignments[k] === "amount");
    const debitCol = Object.keys(columnAssignments).find((k) => columnAssignments[k] === "debit");
    const creditCol = Object.keys(columnAssignments).find((k) => columnAssignments[k] === "credit");

    if (amountFormat === "separate_debit_credit" && (!debitCol || !creditCol)) return null;
    if (amountFormat !== "separate_debit_credit" && !amtCol) return null;

    return {
      dateColumn: dateCol,
      descriptionColumn: descCol,
      amountColumn: amtCol,
      debitColumn: debitCol,
      creditColumn: creditCol,
      amountFormat,
      dateFormat,
      importCurrency: "SGD",
    };
  }

  const mapping = buildMapping();
  const isValid = mapping !== null;

  async function handleConfirm() {
    if (!mapping) return;
    setSubmitting(true);
    // Parse CSV in the browser — avoids any server-side fetch/parse issues
    const transactions = parseCSVTransactions(csvText, mapping);
    await saveTransactionsDirectly({
      uploadId,
      mapping,
      transactions,
      saveMapping,
      csvHeadersFingerprint: headersFingerprint,
    });
    onDone();
  }

  const dateColName = Object.keys(columnAssignments).find((k) => columnAssignments[k] === "date");

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-slate-900">Map your CSV columns</h3>
        <p className="text-sm text-slate-500 mt-0.5">Tell us which column contains what. We've made our best guess.</p>
      </div>

      {savedMapping && (
        <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700">
          <span>✓</span>
          <span>Remembered your mapping from a previous import — review and confirm.</span>
        </div>
      )}

      {/* Column assignments */}
      <div className="space-y-2">
        {headers.map((col) => {
          const field = getField(col);
          const preview = previewRows.slice(0, 2).map((r) => r[col] ?? "").filter(Boolean);
          return (
            <div key={col} className="bg-white border border-slate-100 rounded-xl p-3">
              <div className="flex items-center justify-between gap-3 mb-2">
                <p className="text-sm font-medium text-slate-700 truncate flex-1">{col}</p>
                <div className="relative flex-shrink-0">
                  <select
                    value={field}
                    onChange={(e) => setField(col, e.target.value)}
                    className="appearance-none text-xs font-medium bg-slate-100 text-slate-700 pl-2.5 pr-7 py-1.5 rounded-lg border-0 focus:outline-none focus:ring-2 focus:ring-[#1e293b]"
                  >
                    {TARGET_FIELDS.map((f) => (
                      <option key={f.value} value={f.value}>{f.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                </div>
              </div>
              {preview.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {preview.map((v, i) => (
                    <span key={i} className="text-[11px] text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded font-mono truncate max-w-[140px]">
                      {v}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Amount format */}
      <div className="bg-white border border-slate-100 rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Amount Format</p>
        {[
          { value: "signed_single", label: "Single column — positive = inflow, negative = outflow" },
          { value: "parenthetical", label: "Single column — (brackets) = outflow" },
          { value: "separate_debit_credit", label: "Separate Debit and Credit columns" },
        ].map((opt) => (
          <label key={opt.value} className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="radio"
              name="amountFormat"
              value={opt.value}
              checked={amountFormat === opt.value}
              onChange={() => setAmountFormat(opt.value as AmountFormat)}
              className="mt-0.5 accent-[#1e293b]"
            />
            <span className="text-sm text-slate-600">{opt.label}</span>
          </label>
        ))}
      </div>

      {/* Date format */}
      <div className="bg-white border border-slate-100 rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Date Format</p>
        {(["DD/MM/YYYY", "MM/DD/YYYY", "ISO"] as DateFormat[]).map((fmt) => (
          <label key={fmt} className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2.5">
              <input
                type="radio"
                name="dateFormat"
                value={fmt}
                checked={dateFormat === fmt}
                onChange={() => setDateFormat(fmt)}
                className="accent-[#1e293b]"
              />
              <span className="text-sm text-slate-600">{fmt}</span>
            </div>
            {dateColName && previewRows[0]?.[dateColName] && (
              <span className="text-xs font-mono text-slate-400">
                {previewRows[0][dateColName]} → {previewDateParse(previewRows[0][dateColName], fmt)}
              </span>
            )}
          </label>
        ))}
      </div>

      {/* Save mapping */}
      <label className="flex items-center gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={saveMapping}
          onChange={(e) => setSaveMapping(e.target.checked)}
          className="accent-[#1e293b] w-4 h-4"
        />
        <span className="text-sm text-slate-600">Remember this mapping for future imports</span>
      </label>

      <button
        disabled={!isValid || submitting}
        onClick={handleConfirm}
        className="w-full py-3 bg-[#1e293b] text-white rounded-xl text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {submitting ? "Processing…" : "Confirm mapping & extract transactions"}
      </button>
    </div>
  );
}
