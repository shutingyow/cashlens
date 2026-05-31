import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { CheckCircle2 } from "lucide-react";

const CATEGORIES = [
  { value: "localCustomerReceipts", label: "Local customer receipt", type: "inflow" },
  { value: "overseasCustomerReceipts", label: "Overseas customer receipt", type: "inflow" },
  { value: "localSupplierPayments", label: "Local supplier payment", type: "outflow" },
  { value: "overseasSupplierPayments", label: "Overseas supplier payment", type: "outflow" },
  { value: "payroll", label: "Payroll", type: "outflow" },
  { value: "rentAndOverheads", label: "Rent & overheads", type: "outflow" },
  { value: "loanRepayments", label: "Loan repayment", type: "outflow" },
];

interface Props {
  onDone: () => void;
}

export default function ManualEntryForm({ onDone }: Props) {
  const addManualTransaction = useMutation(api.mutations.addManualTransaction);

  const [type, setType] = useState<"inflow" | "outflow">("outflow");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("localSupplierPayments");
  const [weekNumber, setWeekNumber] = useState(1);
  const [counterparty, setCounterparty] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const filteredCategories = CATEGORIES.filter((c) => c.type === type);

  function handleTypeChange(t: "inflow" | "outflow") {
    setType(t);
    const first = CATEGORIES.find((c) => c.type === t);
    if (first) setCategory(first.value);
  }

  const isCrossBorder = category.startsWith("overseas");
  const isValid = amount && parseFloat(amount) > 0 && description.trim();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setSubmitting(true);
    const result = await addManualTransaction({
      description: description.trim(),
      amount: parseFloat(amount),
      type,
      category,
      isCrossBorder,
      weekNumber,
      counterparty: counterparty.trim() || undefined,
      sourceNote: "manual",
    });
    setSubmitting(false);
    if (result?.duplicate) {
      alert(`A transaction matching this description, amount, and week already exists in your forecast.`);
      return;
    }
    setDone(true);
    setTimeout(onDone, 1200);
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <CheckCircle2 size={36} className="text-emerald-500" />
        <p className="text-sm font-semibold text-slate-800">Transaction added</p>
        <p className="text-xs text-slate-400">Forecast updated</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Inflow / Outflow toggle */}
      <div className="grid grid-cols-2 gap-2">
        {(["outflow", "inflow"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => handleTypeChange(t)}
            className={`py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              type === t
                ? t === "inflow"
                  ? "bg-emerald-500 text-white"
                  : "bg-[#0f2044] text-white"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {t === "inflow" ? "Money in" : "Money out"}
          </button>
        ))}
      </div>

      {/* Amount */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Amount (SGD)</label>
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-[#0f2044] transition-colors">
          <span className="text-slate-400 text-sm font-medium">SGD</span>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="flex-1 outline-none text-base font-semibold tabular-nums bg-transparent text-slate-900"
            required
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Description</label>
        <input
          type="text"
          placeholder="e.g. Apex Electronics overdue invoice"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#0f2044] transition-colors"
          required
        />
      </div>

      {/* Counterparty (optional) */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">
          Counterparty <span className="normal-case font-normal text-slate-300">(optional)</span>
        </label>
        <input
          type="text"
          placeholder="Company or person name"
          value={counterparty}
          onChange={(e) => setCounterparty(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#0f2044] transition-colors"
        />
      </div>

      {/* Category */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Category</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#0f2044] transition-colors"
        >
          {filteredCategories.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      {/* Week */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">
          Forecast week
        </label>
        <div className="flex gap-1.5 flex-wrap">
          {Array.from({ length: 13 }, (_, i) => i + 1).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWeekNumber(w)}
              className={`w-9 h-9 rounded-lg text-xs font-semibold transition-colors ${
                weekNumber === w
                  ? "bg-[#0f2044] text-white"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              {w}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-1.5">Week {weekNumber} of 13</p>
      </div>

      <button
        type="submit"
        disabled={!isValid || submitting}
        className="w-full py-3 bg-[#0f2044] text-white rounded-xl text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {submitting ? "Saving…" : "Add to forecast"}
      </button>
    </form>
  );
}
