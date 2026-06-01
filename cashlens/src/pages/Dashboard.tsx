import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useNavigate } from "react-router-dom";
import { useT } from "../i18n";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { AlertTriangle, TrendingDown, ArrowRight, Building2, Upload, Landmark, Plus, GitBranch, Trash2 } from "lucide-react";
import { formatSGD, formatSGDCompact } from "../lib/format";
import ImportWizard from "../components/wizard/ImportWizard";
import QuickAddPanel from "../components/quickadd/QuickAddPanel";
import ScenarioPanel from "../components/scenario/ScenarioPanel";
import WelcomeScreen from "../components/WelcomeScreen";
import { useScenario } from "../hooks/useScenario";

function BalanceCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-1">{label}</p>
      <p className={`text-2xl font-bold tabular-nums ${color ?? "text-slate-900"}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}


function ScenarioTooltip({ active, payload, label, hasScenario }: { active?: boolean; payload?: { value: number; dataKey: string }[]; label?: string; hasScenario: boolean }) {
  if (!active || !payload?.length) return null;
  const actual = payload.find((p) => p.dataKey === "balance");
  const scenario = payload.find((p) => p.dataKey === "scenarioBalance");
  return (
    <div className="bg-[#1e293b] text-white px-3 py-2.5 rounded-xl shadow-lg text-sm space-y-1 min-w-[140px]">
      <p className="font-medium text-white/70 text-xs">{label}</p>
      {actual && <p className="tabular-nums">Actual: {formatSGD(actual.value)}</p>}
      {hasScenario && scenario && (
        <p className="tabular-nums text-violet-300">Scenario: {formatSGD(scenario.value)}</p>
      )}
    </div>
  );
}

export default function Dashboard() {
  const t = useT();
  const profile = useQuery(api.queries.getCompanyProfile);
  const weeks = useQuery(api.queries.getAllWeeks);
  const alert = useQuery(api.queries.getActiveAlert);
  const facilities = useQuery(api.queries.getCreditFacilities);
  const navigate = useNavigate();

  const [showWizard, setShowWizard] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showScenario, setShowScenario] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const clearAllData = useMutation(api.mutations.clearAllData);

  const baseWeeks = (weeks ?? []).map((w) => ({
    weekNumber: w.weekNumber,
    openingBalance: w.openingBalance,
    closingBalance: w.closingBalance,
    totalInflows: w.totalInflows,
    totalOutflows: w.totalOutflows,
  }));

  const {
    adjustments,
    scenarioWeeks,
    addAdjustment,
    removeAdjustment,
    clearAll,
    hasAdjustments,
    impact,
  } = useScenario(baseWeeks);
  const isLoading = profile === undefined || weeks === undefined || alert === undefined;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-[#1e293b] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const threshold = profile?.alertThreshold ?? 80000;

  const chartData = (weeks ?? []).map((w, i) => ({
    name: `W${w.weekNumber}`,
    balance: w.closingBalance,
    breach: w.closingBalance < threshold,
    warning: w.closingBalance >= threshold && w.closingBalance < threshold * 1.3,
    scenarioBalance: hasAdjustments ? (scenarioWeeks[i]?.closingBalance ?? w.closingBalance) : undefined,
  }));

  const breachWeeks = chartData.filter((w) => w.breach);
  const warningWeeks = chartData.filter((w) => w.warning);

  const getBarColor = (entry: { breach: boolean; warning: boolean }) => {
    if (entry.breach) return "#f87171";
    if (entry.warning) return "#fbbf24";
    return "#60a5fa";
  };

  const showAlertBanner = alert && !alert.isDismissed && alert.weekNumber <= 4;
  const hasAnyAlert = alert && !alert.isDismissed;

  // Show welcome screen for new users with no real data
  if (!profile?.hasRealData) {
    return (
      <>
        {showWizard && <ImportWizard onClose={() => setShowWizard(false)} />}
        {showQuickAdd && <QuickAddPanel onClose={() => setShowQuickAdd(false)} />}
        <WelcomeScreen
          companyName={profile?.name ?? "CashLens"}
          onImport={() => setShowWizard(true)}
          onScan={() => setShowQuickAdd(true)}
          onManual={() => setShowQuickAdd(true)}
        />
      </>
    );
  }

  return (
    <>
    {showWizard && <ImportWizard onClose={() => setShowWizard(false)} />}
    {showQuickAdd && <QuickAddPanel onClose={() => setShowQuickAdd(false)} />}
    {showScenario && (
      <ScenarioPanel
        adjustments={adjustments}
        onAdd={addAdjustment}
        onRemove={removeAdjustment}
        onClear={clearAll}
        onClose={() => setShowScenario(false)}
        impact={impact}
        threshold={threshold}
      />
    )}
    <div className="max-w-4xl mx-auto px-4 py-6 md:px-8 md:py-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1e293b] flex items-center justify-center flex-shrink-0 mt-0.5">
            <Building2 size={18} className="text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">{profile?.name}</h1>
            <p className="text-sm text-slate-500">{profile?.industry}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowScenario(true)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold flex-shrink-0 transition-colors ${
              hasAdjustments
                ? "bg-[#334155] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <GitBranch size={13} />
            {hasAdjustments ? t("dashboard.scenarioActive", { n: adjustments.length }) : t("dashboard.scenario")}
          </button>
          <button
            onClick={() => setShowWizard(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#1e293b] text-white rounded-xl text-xs font-semibold flex-shrink-0"
          >
            <Upload size={13} />
            {t("dashboard.import")}
          </button>
          {profile?.hasRealData && !confirmClear && (
            <button
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-1 px-2 py-2 rounded-xl text-xs text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0"
              title="Clear all imported data"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Clear data confirmation banner */}
      {confirmClear && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl p-4">
          <Trash2 size={16} className="text-red-400 flex-shrink-0" />
          <p className="text-sm text-red-700 flex-1">{t("dashboard.clearData")}</p>
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={() => setConfirmClear(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 transition-colors"
            >
              {t("common.cancel")}
            </button>
            <button
              onClick={async () => { await clearAllData(); setConfirmClear(false); }}
              className="px-3 py-1.5 text-xs font-semibold bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            >
              {t("dashboard.clearConfirm")}
            </button>
          </div>
        </div>
      )}

      {/* Alert banner — shown if alert falls within 4 weeks */}
      {showAlertBanner && (
        <button
          onClick={() => navigate("/alert")}
          className="w-full flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 text-left transition-colors hover:bg-amber-100 active:bg-amber-100"
        >
          <AlertTriangle size={20} className="text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-900">{t("dashboard.alertBannerTitle", { n: alert.weekNumber })}</p>
            <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
              {t("dashboard.alertBannerSub", { amount: formatSGD(alert.projectedBalance), threshold: formatSGD(alert.threshold) })}
            </p>
          </div>
          <ArrowRight size={16} className="text-amber-500 flex-shrink-0 mt-1" />
        </button>
      )}

      {/* Alert banner — shown if alert is in later weeks (5–13) */}
      {hasAnyAlert && !showAlertBanner && (
        <button
          onClick={() => navigate("/alert")}
          className="w-full flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left transition-colors hover:bg-slate-100"
        >
          <TrendingDown size={20} className="text-slate-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-700">{t("dashboard.cashDip", { n: alert.weekNumber })}</p>
            <p className="text-xs text-slate-500 mt-0.5">{t("dashboard.projectedBalance", { amount: formatSGD(alert.projectedBalance) })}</p>
          </div>
          <ArrowRight size={16} className="text-slate-400 flex-shrink-0 mt-1" />
        </button>
      )}

      {/* Balance cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <BalanceCard
          label={t("dashboard.currentBalance")}
          value={formatSGDCompact(profile?.currentBalance ?? 0)}
          sub={t("common.asOfToday")}
          color="text-slate-900"
        />
        <BalanceCard
          label={t("dashboard.alertThreshold")}
          value={formatSGDCompact(threshold)}
          sub={t("common.yourMinimum")}
          color="text-amber-600"
        />
        {breachWeeks.length > 0 ? (
          <BalanceCard
            label={t("dashboard.weeksAtRisk")}
            value={`${breachWeeks.length} ${t("common.week")}${breachWeeks.length > 1 ? "s" : ""}`}
            sub={breachWeeks.map((w) => w.name).join(", ")}
            color="text-red-600"
          />
        ) : (
          <BalanceCard
            label={t("dashboard.forecastStatus")}
            value={t("common.onTrack")}
            sub={t("dashboard.13weekHorizon")}
            color="text-emerald-600"
          />
        )}
        {facilities && facilities.length > 0 && (() => {
          const avail = facilities.reduce((s, f) => s + f.limitAmount - f.drawnAmount, 0);
          const total = (profile?.currentBalance ?? 0) + avail;
          return (
            <button
              onClick={() => navigate("/facilities")}
              className="bg-[#1e293b] rounded-2xl p-4 text-left shadow-sm hover:bg-[#334155] transition-colors"
            >
              <p className="text-xs font-medium text-white/50 uppercase tracking-widest mb-1">{t("dashboard.totalLiquidity")}</p>
              <p className="text-xl font-bold tabular-nums text-white">{formatSGDCompact(total)}</p>
              <p className="text-xs text-sky-300 mt-1">{formatSGDCompact(avail)} {t("dashboard.creditAvailable")}</p>
            </button>
          );
        })()}
      </div>

      {/* 13-week chart */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t("dashboard.title")}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {hasAdjustments ? t("dashboard.subtitleScenario") : t("dashboard.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap justify-end">
            {hasAdjustments && (
              <span className="flex items-center gap-1.5 text-violet-600 font-medium">
                <span className="w-6 border-t-2 border-violet-500 border-dashed inline-block" /> {t("dashboard.scenarioLabel")}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-400 inline-block" /> {t("common.ok")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" /> {t("common.nearLimit")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" /> {t("common.belowThreshold")}
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto -mx-1 px-1">
          <div style={{ minWidth: 320 }}>
            <ResponsiveContainer width="100%" height={220}>
              <ComposedChart data={chartData} barCategoryGap="25%" margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                  width={38}
                />
                <Tooltip content={<ScenarioTooltip hasScenario={hasAdjustments} />} cursor={{ fill: "#f1f5f9", radius: 4 }} />
                <ReferenceLine
                  y={threshold}
                  stroke="#f59e0b"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  label={{ value: t("dashboard.thresholdLabel"), position: "insideTopRight", fontSize: 10, fill: "#f59e0b" }}
                />
                <Bar dataKey="balance" radius={[4, 4, 0, 0]} opacity={hasAdjustments ? 0.5 : 1}>
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={getBarColor(entry)} />
                  ))}
                </Bar>
                {hasAdjustments && (
                  <Line
                    type="monotone"
                    dataKey="scenarioBalance"
                    stroke="#7c3aed"
                    strokeWidth={2.5}
                    strokeDasharray="6 3"
                    dot={{ fill: "#7c3aed", r: 3, strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {(breachWeeks.length > 0 || warningWeeks.length > 0) && !hasAdjustments && (
          <p className="text-xs text-slate-400 mt-3 text-center">
            {breachWeeks.length > 0 && `${breachWeeks.map((w) => w.name).join(", ")} below threshold`}
            {breachWeeks.length > 0 && warningWeeks.length > 0 && " · "}
            {warningWeeks.length > 0 && `${warningWeeks.map((w) => w.name).join(", ")} near limit`}
          </p>
        )}
        {hasAdjustments && (
          <button
            onClick={() => setShowScenario(true)}
            className="w-full mt-3 py-2 text-xs font-medium text-violet-600 hover:text-violet-800 transition-colors"
          >
            {t("dashboard.scenarioActive", { n: adjustments.length })}
          </button>
        )}
      </div>

      {/* Credit facilities strip */}
      {facilities && facilities.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Landmark size={14} className="text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-700">{t("dashboard.creditFacilities")}</h2>
            </div>
            <button
              onClick={() => navigate("/facilities")}
              className="text-xs text-[#1e293b] font-medium flex items-center gap-1"
            >
              {t("common.viewAll")} <ArrowRight size={12} />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
            {facilities.map((f) => {
              const available = f.limitAmount - f.drawnAmount;
              const utilPct = Math.round((f.drawnAmount / f.limitAmount) * 100);
              return (
                <button
                  key={f._id}
                  onClick={() => navigate("/facilities")}
                  className="bg-white border border-slate-100 rounded-xl p-3.5 text-left hover:border-slate-200 transition-colors shadow-sm"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1 truncate">{f.name}</p>
                  <p className="text-base font-bold text-emerald-600 tabular-nums">{formatSGDCompact(available)}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{t("common.available")} · {utilPct}% {t("common.drawn")}</p>
                  <div className="mt-2 h-1 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${utilPct >= 80 ? "bg-red-400" : utilPct >= 50 ? "bg-amber-400" : "bg-sky-400"}`}
                      style={{ width: `${utilPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>

    {/* Floating action button */}
    <button
      onClick={() => setShowQuickAdd(true)}
      className="fixed bottom-24 right-4 md:bottom-8 md:right-8 z-30 w-14 h-14 rounded-full bg-[#1e293b] text-white shadow-lg flex items-center justify-center hover:bg-[#334155] active:scale-95 transition-all"
      aria-label="Add transaction"
    >
      <Plus size={24} />
    </button>
    </>
  );
}
