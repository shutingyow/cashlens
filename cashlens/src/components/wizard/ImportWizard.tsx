import { useState } from "react";
import { X, CheckCircle2 } from "lucide-react";
import UploadStep from "./UploadStep";
import ColumnMappingStep from "./ColumnMappingStep";
import ReviewStep from "./ReviewStep";
import ImpactPreview from "./ImpactPreview";
import type { Id } from "../../../convex/_generated/dataModel";

type Step = "upload" | "mapping" | "review" | "impact" | "done";

const STEPS: { key: Step; label: string }[] = [
  { key: "upload", label: "Upload" },
  { key: "mapping", label: "Map columns" },
  { key: "review", label: "Review" },
  { key: "impact", label: "Preview" },
];

interface CsvContext {
  uploadId: Id<"uploads">;
  headers: string[];
  previewRows: Record<string, string>[];
  headersFingerprint: string;
  csvText: string;
}

interface Props {
  onClose: () => void;
}

export default function ImportWizard({ onClose }: Props) {
  const [step, setStep] = useState<Step>("upload");
  const [csvCtx, setCsvCtx] = useState<CsvContext | null>(null);

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  function handleCsvReady(
    uploadId: Id<"uploads">,
    headers: string[],
    previewRows: Record<string, string>[],
    headersFingerprint: string,
    csvText: string
  ) {
    setCsvCtx({ uploadId, headers, previewRows, headersFingerprint, csvText });
    setStep("mapping");
  }

  function handleNonCsvDone() {
    // For now, non-CSV PDFs go straight to done
    setStep("done");
  }

  if (step === "done") {
    return (
      <WizardShell stepIndex={-1} onClose={onClose} hideSteps>
        <div className="text-center py-8 space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto">
            <CheckCircle2 size={32} className="text-emerald-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Forecast updated</h2>
            <p className="text-sm text-slate-500 mt-1">Your transactions have been imported and your 13-week forecast reflects your data.</p>
          </div>
          <button
            onClick={onClose}
            className="w-full py-3 bg-[#1e293b] text-white rounded-xl text-sm font-semibold"
          >
            View my forecast
          </button>
        </div>
      </WizardShell>
    );
  }

  return (
    <WizardShell stepIndex={stepIndex} onClose={onClose}>
      {step === "upload" && (
        <UploadStep
          onCsvReady={handleCsvReady}
          onNonCsvDone={handleNonCsvDone}
        />
      )}

      {step === "mapping" && csvCtx && (
        <ColumnMappingStep
          uploadId={csvCtx.uploadId}
          headers={csvCtx.headers}
          previewRows={csvCtx.previewRows}
          headersFingerprint={csvCtx.headersFingerprint}
          csvText={csvCtx.csvText}
          onDone={() => setStep("review")}
        />
      )}

      {step === "review" && csvCtx && (
        <ReviewStep
          uploadId={csvCtx.uploadId}
          onDone={() => setStep("impact")}
        />
      )}

      {step === "impact" && (
        <ImpactPreview
          onConfirm={() => setStep("done")}
          onBack={() => setStep("review")}
        />
      )}
    </WizardShell>
  );
}

function WizardShell({
  children,
  stepIndex,
  onClose,
  hideSteps,
}: {
  children: React.ReactNode;
  stepIndex: number;
  onClose: () => void;
  hideSteps?: boolean;
}) {
  return (
    // Full-screen overlay
    <div className="fixed inset-0 z-50 flex flex-col bg-black/40 backdrop-blur-sm">
      {/* Panel */}
      <div className="flex flex-col bg-slate-50 rounded-t-3xl mt-auto md:mt-0 md:rounded-none md:ml-auto md:h-full md:w-[480px] shadow-2xl max-h-[92dvh] md:max-h-dvh overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-slate-100 bg-white flex-shrink-0">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Import Data</p>
            {!hideSteps && stepIndex >= 0 && (
              <p className="text-base font-bold text-slate-900 mt-0.5">{STEPS[stepIndex]?.label}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Step indicator */}
        {!hideSteps && (
          <div className="flex items-center gap-1 px-5 py-3 bg-white border-b border-slate-100 flex-shrink-0">
            {STEPS.map((s, i) => (
              <div key={s.key} className="flex items-center gap-1 flex-1">
                <div className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i < stepIndex ? "bg-emerald-400" : i === stepIndex ? "bg-[#1e293b]" : "bg-slate-200"
                }`} />
              </div>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {children}
        </div>
      </div>
    </div>
  );
}
