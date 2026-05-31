import { useState } from "react";
import { X, PenLine, Scan } from "lucide-react";
import ManualEntryForm from "./ManualEntryForm";
import InvoiceScanForm from "./InvoiceScanForm";

type Tab = "manual" | "scan";

interface Props {
  onClose: () => void;
}

export default function QuickAddPanel({ onClose }: Props) {
  const [tab, setTab] = useState<Tab>("scan");

  return (
    // Full-screen overlay
    <div className="fixed inset-0 z-50 flex flex-col bg-black/40 backdrop-blur-sm">
      {/* Panel — bottom sheet on mobile, right panel on desktop */}
      <div className="flex flex-col bg-slate-50 rounded-t-3xl mt-auto md:mt-0 md:rounded-none md:ml-auto md:h-full md:w-[440px] shadow-2xl max-h-[92dvh] md:max-h-dvh overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-slate-100 bg-white flex-shrink-0">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Quick Add</p>
            <p className="text-base font-bold text-slate-900 mt-0.5">Add a transaction</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1 px-5 py-3 bg-white border-b border-slate-100 flex-shrink-0">
          <button
            onClick={() => setTab("scan")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              tab === "scan"
                ? "bg-[#1e293b] text-white"
                : "bg-slate-100 text-slate-500 hover:bg-slate-200"
            }`}
          >
            <Scan size={13} />
            Scan invoice
          </button>
          <button
            onClick={() => setTab("manual")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              tab === "manual"
                ? "bg-[#1e293b] text-white"
                : "bg-slate-100 text-slate-500 hover:bg-slate-200"
            }`}
          >
            <PenLine size={13} />
            Enter manually
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {tab === "scan" ? (
            <InvoiceScanForm onDone={onClose} />
          ) : (
            <ManualEntryForm onDone={onClose} />
          )}
        </div>
      </div>
    </div>
  );
}
