import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { AlertTriangle, CheckCircle2, XCircle, Globe, Check } from "lucide-react";
import { formatSGD } from "../../lib/format";
import type { Id } from "../../../convex/_generated/dataModel";

const CATEGORIES = [
  { value: "localCustomerReceipts", label: "Local Customer Receipts" },
  { value: "overseasCustomerReceipts", label: "Overseas Customer Receipts" },
  { value: "localSupplierPayments", label: "Local Supplier Payments" },
  { value: "overseasSupplierPayments", label: "Overseas Supplier Payments" },
  { value: "payroll", label: "Payroll" },
  { value: "rentAndOverheads", label: "Rent & Overheads" },
  { value: "loanRepayments", label: "Loan Repayments" },
];

interface EditingState {
  field: string;
  value: string;
}

function ConfidenceBadge({ flags }: { flags?: string[] }) {
  if (!flags || flags.length === 0) return <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />;
  return <AlertTriangle size={14} className="text-amber-500 flex-shrink-0" />;
}

interface TxRow {
  _id: Id<"extractedTransactions">;
  description: string;
  amount: number;
  type: "inflow" | "outflow";
  category: string;
  isCrossBorder: boolean;
  weekNumber?: number;
  counterparty?: string;
  reviewStatus: "pending" | "accepted" | "rejected";
  confidenceFlags?: string[];
}

function TransactionCard({ tx, selected, onToggle }: { tx: TxRow; selected: boolean; onToggle: () => void }) {
  const [editing, setEditing] = useState<EditingState | null>(null);
  const update = useMutation(api.uploads.updateExtractedTransaction);

  const hasFlagsArray = tx.confidenceFlags && tx.confidenceFlags.length > 0;

  function isEditing(field: string) {
    return editing?.field === field;
  }

  async function saveEdit(field: string, rawValue: string) {
    setEditing(null);
    const updates: Record<string, unknown> = {};
    if (field === "amount") updates.amount = parseFloat(rawValue.replace(/[^0-9.]/g, "")) || tx.amount;
    if (field === "category") updates.category = rawValue;
    if (field === "weekNumber") updates.weekNumber = parseInt(rawValue, 10) || tx.weekNumber;
    if (field === "type") updates.type = rawValue as "inflow" | "outflow";
    if (field === "counterparty") updates.counterparty = rawValue;
    if (Object.keys(updates).length > 0) {
      const { id: _id, ...rest } = updates as Parameters<typeof update>[0];
      void _id;
      await update({ id: tx._id, ...rest });
    }
  }

  const rowBg = tx.reviewStatus === "rejected"
    ? "bg-slate-50 opacity-50"
    : hasFlagsArray
    ? "bg-amber-50 border-amber-200"
    : "bg-white";

  return (
    <div className={`border rounded-xl p-3.5 transition-colors ${rowBg} ${selected ? "ring-2 ring-[#1e293b]" : "border-slate-100"}`}>
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={onToggle}
          className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
            selected ? "bg-[#1e293b] border-[#1e293b]" : "border-slate-300 bg-white"
          }`}
        >
          {selected && <Check size={11} className="text-white" />}
        </button>

        <div className="flex-1 min-w-0">
          {/* Description + confidence */}
          <div className="flex items-start gap-2">
            <ConfidenceBadge flags={tx.confidenceFlags} />
            <p className="text-sm font-medium text-slate-800 leading-snug">{tx.description}</p>
          </div>

          {/* Fields row */}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {/* Amount */}
            {isEditing("amount") ? (
              <input
                autoFocus
                defaultValue={tx.amount}
                onBlur={(e) => saveEdit("amount", e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveEdit("amount", e.currentTarget.value)}
                className="w-24 text-xs border border-[#1e293b] rounded px-1.5 py-0.5 font-mono"
              />
            ) : (
              <button
                onClick={() => setEditing({ field: "amount", value: String(tx.amount) })}
                className={`text-xs font-bold tabular-nums ${tx.confidenceFlags?.includes("amount") ? "text-amber-600 underline decoration-dotted" : tx.type === "inflow" ? "text-emerald-600" : "text-slate-700"}`}
              >
                {tx.type === "inflow" ? "+" : "−"}{formatSGD(tx.amount)}
              </button>
            )}

            {/* Type */}
            <select
              value={tx.type}
              onChange={(e) => saveEdit("type", e.target.value)}
              className="text-[11px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border-0 focus:outline-none"
            >
              <option value="inflow">Inflow</option>
              <option value="outflow">Outflow</option>
            </select>

            {/* Category */}
            <select
              value={tx.category}
              onChange={(e) => saveEdit("category", e.target.value)}
              className={`text-[11px] font-medium px-1.5 py-0.5 rounded border-0 focus:outline-none ${
                tx.confidenceFlags?.includes("category") ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"
              }`}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>

            {/* Week */}
            {isEditing("weekNumber") ? (
              <input
                autoFocus
                type="number"
                min={1}
                max={13}
                defaultValue={tx.weekNumber ?? ""}
                onBlur={(e) => saveEdit("weekNumber", e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveEdit("weekNumber", e.currentTarget.value)}
                className="w-16 text-xs border border-[#1e293b] rounded px-1.5 py-0.5"
              />
            ) : (
              <button
                onClick={() => setEditing({ field: "weekNumber", value: String(tx.weekNumber ?? "") })}
                className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${
                  tx.confidenceFlags?.includes("date") ? "bg-amber-100 text-amber-800 underline decoration-dotted" : "bg-slate-100 text-slate-500"
                }`}
              >
                {tx.weekNumber ? `Week ${tx.weekNumber}` : "No week"}
              </button>
            )}

            {/* Cross-border */}
            {tx.isCrossBorder && (
              <span className="flex items-center gap-1 text-[10px] font-medium text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                <Globe size={9} /> Cross-border
              </span>
            )}
          </div>

          {/* Flags hint */}
          {hasFlagsArray && (
            <p className="text-[11px] text-amber-600 mt-1.5">
              Review: {tx.confidenceFlags!.join(", ")} {tx.confidenceFlags!.length > 1 ? "need" : "needs"} attention
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

interface Props {
  uploadId: Id<"uploads">;
  onDone: () => void;
}

export default function ReviewStep({ uploadId, onDone }: Props) {
  const upload = useQuery(api.uploads.getUpload, { uploadId });
  const transactions = useQuery(api.uploads.getExtractedTransactions, { uploadId });
  const reviewTransactions = useMutation(api.review.reviewTransactions);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);

  // Still extracting
  if (!upload || upload.status === "extracting" || !transactions) {
    return (
      <div className="flex flex-col items-center gap-3 py-12">
        <div className="w-8 h-8 border-2 border-[#1e293b] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500">Extracting transactions…</p>
        <p className="text-xs text-slate-400">This usually takes a few seconds.</p>
      </div>
    );
  }

  // Extraction failed
  if (upload.status === "failed") {
    return (
      <div className="text-center py-10 space-y-3">
        <XCircle size={32} className="mx-auto text-red-300" />
        <p className="text-sm font-medium text-slate-700">Extraction failed</p>
        <p className="text-xs text-slate-500 max-w-xs mx-auto">
          {upload.errorMessage ?? "Something went wrong processing this file."}
        </p>
        <p className="text-xs text-slate-400">Go back and check the column mapping, then try again.</p>
      </div>
    );
  }

  // Extracted successfully but 0 valid rows
  if (transactions.length === 0) {
    return (
      <div className="text-center py-10 space-y-3">
        <XCircle size={32} className="mx-auto text-slate-300" />
        <p className="text-sm font-medium text-slate-700">No transactions found</p>
        <p className="text-xs text-slate-500 max-w-xs mx-auto">
          The file was read but no valid rows could be extracted. Common causes:
        </p>
        <ul className="text-xs text-slate-400 text-left max-w-xs mx-auto space-y-1 list-disc list-inside">
          <li>Amount column wasn't mapped — go back and set it</li>
          <li>Wrong "Amount format" selected (e.g. signed vs debit/credit)</li>
          <li>All rows had zero or empty amounts</li>
        </ul>
      </div>
    );
  }

  const pending = transactions.filter((t) => t.reviewStatus === "pending");
  const flagged = pending.filter((t) => t.confidenceFlags && t.confidenceFlags.length > 0);
  const clean = pending.filter((t) => !t.confidenceFlags || t.confidenceFlags.length === 0);

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelected(new Set(pending.map((t) => t._id)));
  }

  function selectNone() {
    setSelected(new Set());
  }

  async function acceptSelected() {
    const ids = [...selected].filter((id) =>
      transactions!.find((t) => t._id === id && t.reviewStatus === "pending")
    );
    if (ids.length === 0) return;
    setSubmitting(true);
    await reviewTransactions({
      uploadId,
      decisions: ids.map((id) => ({
        extractedTransactionId: id as Id<"extractedTransactions">,
        action: "accept",
      })),
    });
    setSubmitting(false);
    onDone();
  }

  async function acceptAll() {
    setSubmitting(true);
    await reviewTransactions({
      uploadId,
      decisions: pending.map((t) => ({
        extractedTransactionId: t._id,
        action: "accept",
      })),
    });
    setSubmitting(false);
    onDone();
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">{pending.length} transactions to review</p>
          {flagged.length > 0 && (
            <p className="text-xs text-amber-600 mt-0.5 flex items-center gap-1">
              <AlertTriangle size={11} /> {flagged.length} flagged for attention
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={selectAll} className="text-xs text-slate-500 underline">All</button>
          <button onClick={selectNone} className="text-xs text-slate-500 underline">None</button>
        </div>
      </div>

      {/* Flagged first */}
      {flagged.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-600">Needs attention ({flagged.length})</p>
          {flagged.map((tx) => (
            <TransactionCard
              key={tx._id}
              tx={tx as TxRow}
              selected={selected.has(tx._id)}
              onToggle={() => toggleSelect(tx._id)}
            />
          ))}
        </div>
      )}

      {/* Clean rows */}
      {clean.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Ready to accept ({clean.length})</p>
          {clean.map((tx) => (
            <TransactionCard
              key={tx._id}
              tx={tx as TxRow}
              selected={selected.has(tx._id)}
              onToggle={() => toggleSelect(tx._id)}
            />
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-2.5 pt-2 sticky bottom-0 bg-white/95 backdrop-blur pb-2">
        <button
          onClick={acceptAll}
          disabled={submitting || pending.length === 0}
          className="w-full py-3 bg-[#1e293b] text-white rounded-xl text-sm font-semibold disabled:opacity-40"
        >
          {submitting ? "Saving…" : `Accept all ${pending.length} transactions`}
        </button>
        {selected.size > 0 && selected.size < pending.length && (
          <button
            onClick={acceptSelected}
            disabled={submitting}
            className="w-full py-2.5 border border-[#1e293b] text-[#1e293b] rounded-xl text-sm font-medium"
          >
            Accept selected ({selected.size})
          </button>
        )}
      </div>
    </div>
  );
}
