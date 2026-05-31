import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Upload, FileText, Table2, X, AlertCircle } from "lucide-react";
import { parseCSVHeaders, fingerprintHeaders } from "../../lib/csvHelpers";
import type { Id } from "../../../convex/_generated/dataModel";

interface QueuedFile {
  file: File;
  fileType: "pdf" | "csv";
  documentType: "invoice" | "bank_statement" | "csv_transactions" | "unknown";
  csvText?: string;
  csvHeaders?: string[];
  headersFingerprint?: string;
  status: "pending" | "uploading" | "done" | "error";
  uploadId?: Id<"uploads">;
  error?: string;
}

function detectDocumentType(file: File): QueuedFile["documentType"] {
  const name = file.name.toLowerCase();
  if (file.type === "text/csv" || name.endsWith(".csv")) return "csv_transactions";
  if (name.includes("statement") || name.includes("bank")) return "bank_statement";
  if (name.includes("invoice") || name.includes("inv")) return "invoice";
  return "unknown";
}

const DOCTYPE_LABELS: Record<QueuedFile["documentType"], string> = {
  csv_transactions: "CSV — Transactions",
  bank_statement: "PDF — Bank Statement",
  invoice: "PDF — Invoice",
  unknown: "PDF — Unknown",
};

interface Props {
  onCsvReady: (uploadId: Id<"uploads">, headers: string[], previewRows: Record<string, string>[], headersFingerprint: string, csvText: string) => void;
  onNonCsvDone: () => void;
}

export default function UploadStep({ onCsvReady, onNonCsvDone }: Props) {
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const createUpload = useMutation(api.uploads.createUpload);

  function addFiles(files: FileList | File[]) {
    const arr = Array.from(files);
    const newEntries: QueuedFile[] = arr.map((f) => {
      const fileType = f.type === "text/csv" || f.name.endsWith(".csv") ? "csv" : "pdf";
      const documentType = detectDocumentType(f);
      return { file: f, fileType, documentType, status: "pending" };
    });
    setQueue((q) => [...q, ...newEntries]);
  }

  function removeFile(idx: number) {
    setQueue((q) => q.filter((_, i) => i !== idx));
  }

  function updateQueue(idx: number, patch: Partial<QueuedFile>) {
    setQueue((q) => q.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  async function uploadAll() {
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (item.status !== "pending") continue;
      updateQueue(i, { status: "uploading" });
      try {
        // For CSVs, read text for header detection
        let csvText: string | undefined;
        let csvHeaders: string[] | undefined;
        let headersFingerprint: string | undefined;

        if (item.fileType === "csv") {
          csvText = await item.file.text();
          const { headers } = parseCSVHeaders(csvText);
          csvHeaders = headers;
          headersFingerprint = fingerprintHeaders(headers);
        }

        const uploadUrl = await generateUploadUrl();
        const res = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": item.file.type || "application/octet-stream" },
          body: item.file,
        });
        const { storageId } = await res.json();

        const uploadId = await createUpload({
          storageId,
          fileName: item.file.name,
          fileType: item.fileType,
          documentType: item.documentType,
          csvHeadersFingerprint: headersFingerprint,
        });

        updateQueue(i, { status: "done", uploadId, csvText, csvHeaders, headersFingerprint });
      } catch (e) {
        updateQueue(i, { status: "error", error: String(e) });
      }
    }
  }

  function handleContinue() {
    // Find first CSV that's done
    const csvItem = queue.find((q) => q.fileType === "csv" && q.status === "done");
    if (csvItem && csvItem.uploadId && csvItem.csvHeaders && csvItem.csvText && csvItem.headersFingerprint) {
      const { headers, previewRows } = parseCSVHeaders(csvItem.csvText);
      onCsvReady(csvItem.uploadId, headers, previewRows, csvItem.headersFingerprint, csvItem.csvText);
    } else {
      onNonCsvDone();
    }
  }

  const allDone = queue.length > 0 && queue.every((q) => q.status === "done" || q.status === "error");
  const anyPending = queue.some((q) => q.status === "pending");

  return (
    <div className="space-y-6">
      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${
          dragging ? "border-[#0f2044] bg-blue-50" : "border-slate-200 hover:border-slate-300 bg-white"
        }`}
      >
        <Upload size={28} className="mx-auto text-slate-300 mb-3" />
        <p className="text-sm font-medium text-slate-700">Drop files here or tap to browse</p>
        <p className="text-xs text-slate-400 mt-1">PDF invoices, bank statements, or CSV transaction exports</p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.pdf"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
      </div>

      {/* File type guide */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-start gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-100">
          <FileText size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-slate-700">PDF Documents</p>
            <p className="text-xs text-slate-400 mt-0.5">Invoices, bank statements</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-100">
          <Table2 size={16} className="text-emerald-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-slate-700">CSV Files</p>
            <p className="text-xs text-slate-400 mt-0.5">Xero, QuickBooks, bank exports</p>
          </div>
        </div>
      </div>

      {/* Queue */}
      {queue.length > 0 && (
        <div className="space-y-2">
          {queue.map((item, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-3 p-3 rounded-xl border ${
                item.status === "error" ? "bg-red-50 border-red-200" : "bg-white border-slate-100"
              }`}
            >
              {item.fileType === "csv" ? (
                <Table2 size={16} className="text-emerald-500 flex-shrink-0" />
              ) : (
                <FileText size={16} className="text-red-400 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 truncate">{item.file.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                    item.fileType === "csv" ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"
                  }`}>
                    {DOCTYPE_LABELS[item.documentType]}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {(item.file.size / 1024).toFixed(0)} KB
                  </span>
                </div>
                {item.status === "error" && (
                  <p className="text-xs text-red-500 mt-0.5 flex items-center gap-1">
                    <AlertCircle size={11} /> {item.error ?? "Upload failed"}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {item.status === "uploading" && (
                  <div className="w-4 h-4 border-2 border-[#0f2044] border-t-transparent rounded-full animate-spin" />
                )}
                {item.status === "done" && <span className="text-emerald-500 text-sm">✓</span>}
                {(item.status === "pending" || item.status === "error") && (
                  <button onClick={() => removeFile(idx)} className="text-slate-300 hover:text-slate-500">
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-3">
        {anyPending && (
          <button
            onClick={uploadAll}
            className="w-full py-3 bg-[#0f2044] text-white rounded-xl text-sm font-semibold"
          >
            Upload {queue.filter((q) => q.status === "pending").length} file{queue.filter((q) => q.status === "pending").length > 1 ? "s" : ""}
          </button>
        )}
        {allDone && (
          <button
            onClick={handleContinue}
            className="w-full py-3 bg-[#0f2044] text-white rounded-xl text-sm font-semibold"
          >
            Continue →
          </button>
        )}
      </div>
    </div>
  );
}
