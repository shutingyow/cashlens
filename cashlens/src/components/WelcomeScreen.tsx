import { Upload, FileText, PenLine, TrendingUp, Bell, GitBranch } from "lucide-react";

interface Props {
  companyName: string;
  onImport: () => void;
  onScan: () => void;
  onManual: () => void;
}

// Placeholder chart — neutral bars showing the shape of a forecast without fake numbers
function PlaceholderChart() {
  // Heights represent a realistic-looking but clearly placeholder forecast shape
  const bars = [72, 65, 58, 70, 55, 48, 52, 61, 74, 80, 76, 85, 78];

  return (
    <div className="relative">
      {/* Chart area */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <div className="flex items-end justify-between gap-1.5 h-28 mb-3">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1">
              <div
                className="w-full rounded-sm bg-slate-200"
                style={{ height: `${h}%` }}
              />
            </div>
          ))}
        </div>
        {/* X axis labels */}
        <div className="flex justify-between px-0.5">
          {["W1", "", "", "W4", "", "", "W7", "", "", "W10", "", "", "W13"].map((label, i) => (
            <span key={i} className="flex-1 text-center text-[9px] text-slate-300 font-medium">
              {label}
            </span>
          ))}
        </div>
        {/* Overlay message */}
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/60 backdrop-blur-[2px]">
          <div className="text-center px-6">
            <p className="text-sm font-semibold text-slate-700">Your 13-week forecast</p>
            <p className="text-xs text-slate-400 mt-1">will appear here once you import your data</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WelcomeScreen({ companyName, onImport, onScan, onManual }: Props) {
  return (
    <div className="max-w-lg mx-auto px-4 py-8 md:px-8 md:py-12 space-y-8">

      {/* Header */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
          {companyName}
        </p>
        <h1 className="text-2xl font-bold text-slate-900 leading-tight">
          See your cash position<br />for the next 13 weeks.
        </h1>
        <p className="text-slate-500 text-sm leading-relaxed">
          Import your bank statement or transactions to get your forecast, automatic shortfall alerts, and scenario modelling — in under two minutes.
        </p>
      </div>

      {/* Placeholder chart */}
      <PlaceholderChart />

      {/* Feature chips */}
      <div className="flex flex-wrap gap-2">
        {[
          { icon: TrendingUp, label: "13-week forecast" },
          { icon: Bell, label: "Automatic alerts" },
          { icon: GitBranch, label: "Scenario modelling" },
        ].map(({ icon: Icon, label }) => (
          <span
            key={label}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-full text-xs font-medium text-slate-600"
          >
            <Icon size={12} className="text-slate-400" />
            {label}
          </span>
        ))}
      </div>

      {/* Primary CTA */}
      <div className="space-y-3">
        <button
          onClick={onImport}
          className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-[#1e293b] text-white rounded-xl text-sm font-semibold hover:bg-[#334155] transition-colors"
        >
          <Upload size={16} />
          Import a CSV or bank statement
        </button>

        {/* Secondary options */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={onScan}
            className="flex items-center justify-center gap-2 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
          >
            <FileText size={15} className="text-slate-400" />
            Scan an invoice
          </button>
          <button
            onClick={onManual}
            className="flex items-center justify-center gap-2 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
          >
            <PenLine size={15} className="text-slate-400" />
            Enter manually
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-400 text-center">
        Your data is private and never shared. You can clear it at any time.
      </p>
    </div>
  );
}
