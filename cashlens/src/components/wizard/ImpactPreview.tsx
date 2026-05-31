import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { TrendingDown, CheckCircle2 } from "lucide-react";
import { formatSGD } from "../../lib/format";

interface Props {
  onConfirm: () => void;
  onBack: () => void;
}

interface TooltipPayload {
  value: number;
  dataKey: string;
}

function DeltaTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipPayload[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const balance = payload.find((p) => p.dataKey === "balance");
  return (
    <div className="bg-[#1e293b] text-white px-3 py-2 rounded-xl shadow-lg text-sm">
      <p className="font-medium mb-0.5">{label}</p>
      {balance && <p className="tabular-nums">{formatSGD(balance.value)}</p>}
    </div>
  );
}

export default function ImpactPreview({ onConfirm, onBack }: Props) {
  const weeks = useQuery(api.queries.getAllWeeks);
  const profile = useQuery(api.queries.getCompanyProfile);
  const isLoading = weeks === undefined || profile === undefined;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-2 border-[#1e293b] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const threshold = profile?.alertThreshold ?? 80000;

  const chartData = (weeks ?? []).map((w) => ({
    name: `W${w.weekNumber}`,
    balance: w.closingBalance,
    breach: w.closingBalance < threshold,
    warning: w.closingBalance >= threshold && w.closingBalance < threshold * 1.3,
  }));

  const endBalance = chartData[chartData.length - 1]?.balance ?? 0;
  const lowestWeek = chartData.reduce((min, w) => w.balance < min.balance ? w : min, chartData[0]);
  const breachCount = chartData.filter((w) => w.breach).length;

  const getBarColor = (entry: { breach: boolean; warning: boolean }) => {
    if (entry.breach) return "#ef4444";
    if (entry.warning) return "#f59e0b";
    return "#10b981";
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-slate-900">Impact on your forecast</h3>
        <p className="text-sm text-slate-500 mt-0.5">This is how your 13-week cash position looks with your imported transactions.</p>
      </div>

      {/* Updated chart */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">Updated 13-Week Forecast</p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData} barCategoryGap="25%" margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis
              tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              axisLine={false}
              tickLine={false}
              width={34}
            />
            <Tooltip content={<DeltaTooltip />} cursor={{ fill: "#f1f5f9", radius: 4 }} />
            <Bar dataKey="balance" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={getBarColor(entry)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* KPI delta cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white rounded-xl border border-slate-100 p-3 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">End of Period</p>
          <p className="text-base font-bold text-slate-900 tabular-nums">{formatSGD(endBalance)}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Week 13 close</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-3 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">Lowest Week</p>
          <p className={`text-base font-bold tabular-nums ${lowestWeek?.breach ? "text-red-600" : "text-slate-900"}`}>
            {formatSGD(lowestWeek?.balance ?? 0)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">{lowestWeek?.name}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-3 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">Below Threshold</p>
          <p className={`text-base font-bold tabular-nums ${breachCount > 0 ? "text-red-600" : "text-emerald-600"}`}>
            {breachCount} week{breachCount !== 1 ? "s" : ""}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">{formatSGD(threshold)} limit</p>
        </div>
      </div>

      {/* Status summary */}
      <div className={`rounded-xl border p-3.5 flex items-start gap-3 ${breachCount === 0 ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}>
        {breachCount === 0
          ? <CheckCircle2 size={18} className="text-emerald-500 flex-shrink-0 mt-0.5" />
          : <TrendingDown size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
        }
        <p className={`text-sm leading-relaxed ${breachCount === 0 ? "text-emerald-800" : "text-amber-800"}`}>
          {breachCount === 0
            ? "Your forecast looks healthy across all 13 weeks. No cash shortfalls projected."
            : `${breachCount} week${breachCount > 1 ? "s" : ""} projected below your ${formatSGD(threshold)} threshold. Review the alert detail after confirming.`
          }
        </p>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2.5">
        <button
          onClick={onConfirm}
          className="w-full py-3 bg-[#1e293b] text-white rounded-xl text-sm font-semibold"
        >
          Confirm — update my forecast
        </button>
        <button
          onClick={onBack}
          className="w-full py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium"
        >
          Back to review
        </button>
      </div>
    </div>
  );
}
