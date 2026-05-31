import { useState, useRef } from "react";
import { useMutation, useAction } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { FileText, CheckCircle2, AlertCircle, Globe, MapPin } from "lucide-react";
import { formatSGD } from "../../lib/format";

const CATEGORIES = [
  { value: "localCustomerReceipts", label: "Local customer receipt" },
  { value: "overseasCustomerReceipts", label: "Overseas customer receipt" },
  { value: "localSupplierPayments", label: "Local supplier payment" },
  { value: "overseasSupplierPayments", label: "Overseas supplier payment" },
  { value: "payroll", label: "Payroll" },
  { value: "rentAndOverheads", label: "Rent & overheads" },
  { value: "loanRepayments", label: "Loan repayment" },
];

type Stage = "idle" | "uploading" | "extracting" | "review" | "saving" | "done" | "error";

interface ExtractedData {
  documentType: string;
  vendorOrCustomerName: string;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  originalCurrency: string;
  originalAmount: number;
  totalAmountSGD: number;
  exchangeRate: number | null;
  transactionType: "inflow" | "outflow";
  category: string;
  isCrossBorder: boolean;
  description: string;
  confidence: number;
  notes: string;
}

const WEEK_START = new Date("2025-06-02").getTime();
function dateToWeek(iso: string): number {
  const diff = Math.floor((new Date(iso).getTime() - WEEK_START) / (7 * 24 * 60 * 60 * 1000));
  return Math.max(1, Math.min(13, diff + 1));
}

function ConfidencePill({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = pct >= 80 ? "bg-emerald-100 text-emerald-700" : pct >= 60 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-600";
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${color}`}>
      {pct}% confidence
    </span>
  );
}

interface Props {
  onDone: () => void;
}

export default function InvoiceScanForm({ onDone }: Props) {
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const extractInvoice = useAction(api.invoiceExtract.extractInvoice);
  const addManualTransaction = useMutation(api.mutations.addManualTransaction);

  const [stage, setStage] = useState<Stage>("idle");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>("");
  const [extracted, setExtracted] = useState<ExtractedData | null>(null);
  const [_storageId, setStorageId] = useState<string>("");

  // Editable review fields
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState(0);
  const [type, setType] = useState<"inflow" | "outflow">("outflow");
  const [category, setCategory] = useState("localSupplierPayments");
  const [weekNumber, setWeekNumber] = useState(1);
  const [isCrossBorder, setIsCrossBorder] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  async function processFile(file: File) {
    setError("");
    setStage("uploading");

    try {
      const uploadUrl = await generateUploadUrl();
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      const { storageId: sid } = await res.json();
      setStorageId(sid);
      setStage("extracting");

      const data = await extractInvoice({
        storageId: sid,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
      }) as ExtractedData;

      setExtracted(data);

      // Pre-fill editable state from extracted data
      setDescription(data.description || "");
      setAmount(data.totalAmountSGD || 0);
      setType(data.transactionType || "outflow");
      setCategory(data.category || "localSupplierPayments");
      setIsCrossBorder(data.isCrossBorder || false);

      const dateForWeek = data.dueDate || data.invoiceDate;
      setWeekNumber(dateForWeek ? dateToWeek(dateForWeek) : 1);

      setStage("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Extraction failed. Check that ANTHROPIC_API_KEY is set in Convex.");
      setStage("error");
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  const [duplicateWarning, setDuplicateWarning] = useState(false);

  async function handleConfirm(force = false) {
    if (duplicateWarning && !force) return;
    setSubmitting(true);
    setDuplicateWarning(false);
    setStage("saving");
    const result = await addManualTransaction({
      description,
      amount,
      type,
      category,
      isCrossBorder,
      weekNumber,
      counterparty: extracted?.vendorOrCustomerName || undefined,
      sourceNote: `invoice:${extracted?.invoiceNumber ?? "scanned"}`,
    });
    if (result?.duplicate) {
      setSubmitting(false);
      setStage("review");
      setDuplicateWarning(true);
      return;
    }
    setStage("done");
    setTimeout(onDone, 1200);
  }

  if (stage === "done") {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <CheckCircle2 size={36} className="text-emerald-500" />
        <p className="text-sm font-semibold text-slate-800">Invoice added to forecast</p>
        <p className="text-xs text-slate-400">Forecast updated</p>
      </div>
    );
  }

  if (stage === "idle" || stage === "error") {
    return (
      <div className="space-y-4">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${
            dragging ? "border-[#0f2044] bg-blue-50" : "border-slate-200 hover:border-slate-300 bg-white"
          }`}
        >
          <FileText size={28} className="mx-auto text-slate-300 mb-3" />
          <p className="text-sm font-medium text-slate-700">Drop invoice here or tap to browse</p>
          <p className="text-xs text-slate-400 mt-1">PDF, JPG, or PNG — Claude will extract the details</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && processFile(e.target.files[0])}
          />
        </div>

        {stage === "error" && (
          <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl p-3.5">
            <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-700 leading-relaxed">{error}</p>
          </div>
        )}

        <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
          <p className="text-xs font-semibold text-slate-500 mb-1">Supported document types</p>
          <p className="text-xs text-slate-400 leading-relaxed">
            Supplier invoices · Customer receipts · Utility bills · Bank payment confirmations
          </p>
        </div>
      </div>
    );
  }

  if (stage === "uploading" || stage === "extracting") {
    return (
      <div className="flex flex-col items-center gap-4 py-12">
        <div className="w-10 h-10 border-2 border-[#0f2044] border-t-transparent rounded-full animate-spin" />
        <div className="text-center">
          <p className="text-sm font-semibold text-slate-800">
            {stage === "uploading" ? "Uploading file…" : "Reading invoice with Claude…"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {stage === "extracting" ? "Extracting amounts, dates, and categories" : "This takes a moment"}
          </p>
        </div>
      </div>
    );
  }

  if (stage === "review" && extracted) {
    return (
      <div className="space-y-4">
        {/* Extraction summary */}
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs font-semibold text-slate-500">Extracted from document</p>
            <ConfidencePill value={extracted.confidence} />
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{extracted.notes}</p>
          {extracted.exchangeRate && (
            <p className="text-xs text-slate-500 mt-1">
              {extracted.originalCurrency} {extracted.originalAmount.toLocaleString()} → SGD at {extracted.exchangeRate} rate
            </p>
          )}
        </div>

        {/* Editable amount */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Amount (SGD)</label>
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-[#0f2044] transition-colors">
            <span className="text-slate-400 text-sm">SGD</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="flex-1 outline-none text-base font-semibold tabular-nums bg-transparent text-slate-900"
            />
          </div>
        </div>

        {/* Type toggle */}
        <div className="grid grid-cols-2 gap-2">
          {(["outflow", "inflow"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                type === t
                  ? t === "inflow" ? "bg-emerald-500 text-white" : "bg-[#0f2044] text-white"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {t === "inflow" ? "Money in" : "Money out"}
            </button>
          ))}
        </div>

        {/* Description */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#0f2044] transition-colors"
          />
        </div>

        {/* Category */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Category</label>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setIsCrossBorder(e.target.value.startsWith("overseas"));
            }}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#0f2044] transition-colors"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <div className="flex items-center gap-1.5 mt-2">
            {isCrossBorder ? (
              <><Globe size={11} className="text-indigo-500" /><span className="text-[11px] text-indigo-600 font-medium">Cross-border transaction</span></>
            ) : (
              <><MapPin size={11} className="text-slate-400" /><span className="text-[11px] text-slate-400">Local transaction</span></>
            )}
          </div>
        </div>

        {/* Week */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Forecast week</label>
          <div className="flex gap-1.5 flex-wrap">
            {Array.from({ length: 13 }, (_, i) => i + 1).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeekNumber(w)}
                className={`w-9 h-9 rounded-lg text-xs font-semibold transition-colors ${
                  weekNumber === w ? "bg-[#0f2044] text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        {/* Duplicate warning */}
        {duplicateWarning && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
            <p className="text-xs font-semibold text-amber-800">This transaction already exists in your forecast</p>
            <p className="text-xs text-amber-700 leading-relaxed">
              A transaction with the same description, amount, and week was already added. Adding it again would double-count it.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => { setDuplicateWarning(false); setStage("idle"); setExtracted(null); }}
                className="flex-1 py-2 bg-amber-100 text-amber-800 rounded-lg text-xs font-semibold"
              >
                Discard
              </button>
              <button
                onClick={() => handleConfirm(true)}
                className="flex-1 py-2 border border-amber-300 text-amber-700 rounded-lg text-xs font-medium"
              >
                Add anyway
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        {!duplicateWarning && (
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              onClick={() => handleConfirm()}
              disabled={submitting || !description || amount <= 0}
              className="w-full py-3 bg-[#0f2044] text-white rounded-xl text-sm font-semibold disabled:opacity-40"
            >
              {submitting ? "Saving…" : `Add ${formatSGD(amount)} to Week ${weekNumber}`}
            </button>
            <button
              onClick={() => { setStage("idle"); setExtracted(null); }}
              className="w-full py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium"
            >
              Scan a different file
            </button>
          </div>
        )}
      </div>
    );
  }

  return null;
}
