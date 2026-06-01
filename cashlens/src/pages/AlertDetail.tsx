import React from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useNavigate } from "react-router-dom";
import { useT } from "../i18n";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Phone,
  FileSearch,
  ChevronLeft,
  TrendingDown,
  Landmark,
  FileText,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { formatSGD, formatSGDCompact } from "../lib/format";
import type { Id } from "../../convex/_generated/dataModel";

const ACTION_CONFIG = {
  overdraft: {
    icon: CreditCard,
    color: "bg-blue-50 border-blue-200 text-blue-700",
    iconColor: "text-blue-500",
    badge: "bg-blue-100 text-blue-700",
  },
  relationship_manager: {
    icon: Phone,
    color: "bg-purple-50 border-purple-200 text-purple-700",
    iconColor: "text-purple-500",
    badge: "bg-purple-100 text-purple-700",
  },
  review_receivables: {
    icon: FileSearch,
    color: "bg-emerald-50 border-emerald-200 text-emerald-700",
    iconColor: "text-emerald-500",
    badge: "bg-emerald-100 text-emerald-700",
  },
} as const;

// Mini bar chart showing all 13 weeks — each bar tappable
function MiniForecaStChart({
  weeks,
  threshold,
  breachWeek,
  onWeekClick,
}: {
  weeks: { weekNumber: number; closingBalance: number }[];
  threshold: number;
  breachWeek: number;
  onWeekClick: (w: number) => void;
}) {
  const max = Math.max(...weeks.map((w) => Math.max(w.closingBalance, 0)));

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1" style={{ height: 72 }}>
        {weeks.map((w) => {
          const pct = max > 0 ? Math.max(4, (Math.max(w.closingBalance, 0) / max) * 72) : 4;
          const isBreach = w.closingBalance < threshold;
          const isWarning = !isBreach && w.closingBalance < threshold * 1.3;
          const isBreachWeek = w.weekNumber === breachWeek;
          const color = isBreach ? "#ef4444" : isWarning ? "#f59e0b" : "#60a5fa";

          return (
            <button
              key={w.weekNumber}
              onClick={() => onWeekClick(w.weekNumber)}
              title={`W${w.weekNumber}: ${formatSGD(w.closingBalance)}`}
              style={{ height: pct, backgroundColor: color }}
              className={`flex-1 rounded-sm transition-opacity hover:opacity-70 relative ${
                isBreachWeek ? "ring-2 ring-offset-1 ring-red-400" : ""
              }`}
            />
          );
        })}
      </div>
      {/* Week labels — sparse */}
      <div className="flex items-center">
        {weeks.map((w) => (
          <button
            key={w.weekNumber}
            onClick={() => onWeekClick(w.weekNumber)}
            className={`flex-1 text-center text-[9px] transition-colors ${
              w.weekNumber === breachWeek
                ? "text-red-500 font-bold"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            {w.weekNumber % 2 === 1 || w.weekNumber === breachWeek ? w.weekNumber : ""}
          </button>
        ))}
      </div>
    </div>
  );
}

// Tappable week chip linking to Breakdown
function WeekChip({
  weekNumber,
  balance,
  label,
  status,
  onClick,
}: {
  weekNumber: number;
  balance: number;
  label?: string;
  status: "ok" | "warning" | "breach";
  onClick: () => void;
}) {
  const colors = {
    ok: "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100",
    warning: "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100",
    breach: "bg-red-50 border-red-200 text-red-700 hover:bg-red-100",
  };

  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-colors ${colors[status]}`}
    >
      <div>
        <p className="text-[11px] font-semibold">W{weekNumber}{label ? ` — ${label}` : ""}</p>
        <p className="text-xs tabular-nums font-bold">{formatSGDCompact(balance)}</p>
      </div>
      <ExternalLink size={11} className="flex-shrink-0 opacity-50" />
    </button>
  );
}

export default function AlertDetail() {
  const t = useT();
  const alert = useQuery(api.queries.getActiveAlert);
  const profile = useQuery(api.queries.getCompanyProfile);
  const weeks = useQuery(api.queries.getAllWeeks);
  const facilities = useQuery(api.queries.getCreditFacilities);
  const dismissAlert = useMutation(api.mutations.dismissAlert);
  const navigate = useNavigate();

  const isLoading = alert === undefined || profile === undefined || weeks === undefined;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-[#1e293b] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!alert || alert.isDismissed) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={32} className="text-emerald-500" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 mb-2">{t("alert.noActiveTitle")}</h1>
        <p className="text-sm text-slate-500 mb-6">
          {t("alert.noActiveSub")}
        </p>
        <button
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1e293b] text-white rounded-xl text-sm font-medium"
        >
          <ChevronLeft size={16} />
          {t("alert.backToDashboard")}
        </button>
      </div>
    );
  }

  const threshold = profile?.alertThreshold ?? 80000;
  const shortfall = threshold - alert.projectedBalance;
  const actionConfig = ACTION_CONFIG[alert.recommendedActionType];
  const ActionIcon = actionConfig.icon;

  // Derive context from real cashflow data
  const sortedWeeks = [...(weeks ?? [])].sort((a, b) => a.weekNumber - b.weekNumber);

  // Find breach streak (consecutive weeks below threshold)
  const breachWeeks = sortedWeeks.filter((w) => w.closingBalance < threshold);
  const lastBreach = breachWeeks[breachWeeks.length - 1];

  // Find recovery week (first above-threshold week after last breach)
  const recoveryWeek = sortedWeeks.find(
    (w) => w.weekNumber > (lastBreach?.weekNumber ?? 0) && w.closingBalance >= threshold
  );

  // Worst week (lowest balance)
  const worstWeek = sortedWeeks.reduce(
    (min, w) => (w.closingBalance < min.closingBalance ? w : min),
    sortedWeeks[0] ?? { weekNumber: alert.weekNumber, closingBalance: alert.projectedBalance }
  );

  // Context weeks: 2 before breach, the breach week, 2 after
  const breachWk = alert.weekNumber;
  const contextWeeks = sortedWeeks.filter(
    (w) => w.weekNumber >= Math.max(1, breachWk - 2) && w.weekNumber <= Math.min(13, breachWk + 2)
  );

  function weekStatus(balance: number): "ok" | "warning" | "breach" {
    if (balance < threshold) return "breach";
    if (balance < threshold * 1.3) return "warning";
    return "ok";
  }

  function goToWeek(weekNumber: number) {
    navigate("/breakdown", { state: { week: weekNumber } });
  }

  const handleDismiss = async () => {
    await dismissAlert({ alertId: alert._id as Id<"alerts"> });
    navigate("/");
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 md:px-8 md:py-8 space-y-5">
      {/* Back button */}
      <button
        onClick={() => navigate("/")}
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors -ml-1"
      >
        <ChevronLeft size={16} />
        Dashboard
      </button>

      {/* Alert header */}
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-red-500" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-red-500 mb-1">{t("alert.tag")}</p>
            <h1 className="text-lg font-bold text-red-900 leading-tight">
              {t("alert.title", { amount: formatSGD(alert.projectedBalance), n: alert.weekNumber })}
            </h1>
            <p className="text-sm text-red-600 mt-1.5">
              {t("alert.shortfall", { shortfall: formatSGD(shortfall), threshold: formatSGD(threshold) })}
              {breachWeeks.length > 1 && ` · ${t("alert.weeksAffected", { n: breachWeeks.length })}`}
            </p>
          </div>
        </div>
      </div>

      {/* Mini forecast chart */}
      {sortedWeeks.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{t("alert.forecastTitle")}</p>
            <p className="text-[10px] text-slate-400">{t("alert.tapWeek")}</p>
          </div>
          <MiniForecaStChart
            weeks={sortedWeeks}
            threshold={threshold}
            breachWeek={alert.weekNumber}
            onWeekClick={goToWeek}
          />
        </div>
      )}

      {/* What's driving it — with real data */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center gap-2 mb-3">
          <TrendingDown size={16} className="text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">{t("alert.whatsDriving")}</h2>
        </div>
        <p className="text-sm font-medium text-slate-900 mb-2">{alert.causeTitle}</p>
        <p className="text-sm text-slate-600 leading-relaxed">{alert.causeDetail}</p>

        {/* Dynamic context chips — tappable, navigate to Breakdown */}
        <div className="mt-4 space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{t("alert.keyWeeks")}</p>
          <div className="flex flex-wrap gap-2">
            {contextWeeks.map((w) => (
              <WeekChip
                key={w.weekNumber}
                weekNumber={w.weekNumber}
                balance={w.closingBalance}
                label={
                  w.weekNumber === worstWeek.weekNumber
                    ? t("alert.lowestPoint")
                    : w.weekNumber === alert.weekNumber
                    ? t("alert.breach")
                    : undefined
                }
                status={weekStatus(w.closingBalance)}
                onClick={() => goToWeek(w.weekNumber)}
              />
            ))}
            {recoveryWeek && (
              <WeekChip
                weekNumber={recoveryWeek.weekNumber}
                balance={recoveryWeek.closingBalance}
                label={t("alert.recovery")}
                status="ok"
                onClick={() => goToWeek(recoveryWeek.weekNumber)}
              />
            )}
          </div>
        </div>

        {/* Net flow for breach week */}
        {sortedWeeks.find((w) => w.weekNumber === alert.weekNumber) && (() => {
          const bw = sortedWeeks.find((w) => w.weekNumber === alert.weekNumber)!;
          const net = bw.totalInflows - bw.totalOutflows;
          return (
            <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-slate-50">
              <div>
                <p className="text-[10px] text-slate-400 mb-0.5">{t("alert.weekIn", { n: bw.weekNumber })}</p>
                <p className="text-xs font-bold text-emerald-600 tabular-nums">{formatSGD(bw.totalInflows)}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 mb-0.5">{t("alert.weekOut", { n: bw.weekNumber })}</p>
                <p className="text-xs font-bold text-slate-700 tabular-nums">{formatSGD(bw.totalOutflows)}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 mb-0.5">{t("alert.net")}</p>
                <p className={`text-xs font-bold tabular-nums ${net >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                  {net >= 0 ? "+" : ""}{formatSGD(net)}
                </p>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Recommended action */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3 px-1">{t("alert.firstAction")}</p>
        <div className={`rounded-2xl border p-4 ${actionConfig.color}`}>
          <div className="flex items-start gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${actionConfig.badge}`}>
              <ActionIcon size={16} className={actionConfig.iconColor} />
            </div>
            <div>
              <p className="text-sm font-semibold leading-snug mb-1">{alert.recommendedActionText}</p>
              <p className="text-xs leading-relaxed opacity-90">{alert.recommendedActionDetail}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Credit facilities */}
      {facilities && facilities.length > 0 && (() => {
        const FACILITY_ICONS: Record<string, React.ElementType> = {
          overdraft: CreditCard,
          trade_finance: Landmark,
          invoice_financing: FileText,
          revolving_credit: CreditCard,
        };
        const availableFacilities = facilities.filter((f) => f.limitAmount - f.drawnAmount > 0);
        if (availableFacilities.length === 0) return null;
        return (
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{t("alert.ifNeeded")}</p>
              <button
                onClick={() => navigate("/facilities")}
                className="text-xs text-[#1e293b] font-medium flex items-center gap-1"
              >
                All facilities <ArrowRight size={11} />
              </button>
            </div>
            <div className="space-y-2.5">
              {availableFacilities.map((f) => {
                const available = f.limitAmount - f.drawnAmount;
                const FIcon = FACILITY_ICONS[f.facilityType] ?? CreditCard;
                return (
                  <button
                    key={f._id}
                    onClick={() => navigate("/facilities")}
                    className="w-full flex items-center gap-3 bg-white border border-slate-100 rounded-xl p-4 text-left hover:border-slate-200 transition-colors shadow-sm"
                  >
                    <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center flex-shrink-0">
                      <FIcon size={15} className="text-slate-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{f.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5 leading-tight line-clamp-1">
                        {f.usageNote.split(".")[0]}.
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold text-emerald-600 tabular-nums">{formatSGD(available)}</p>
                      <p className="text-[10px] text-slate-400">{t("common.available")}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-1">
        <button
          onClick={handleDismiss}
          className="flex-1 py-3 px-5 bg-[#1e293b] text-white rounded-xl text-sm font-semibold transition-colors hover:bg-[#334155]"
        >
          {t("alert.acknowledge")}
        </button>
        <button
          onClick={() => goToWeek(alert.weekNumber)}
          className="flex-1 py-3 px-5 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors"
        >
          {t("alert.viewWeek", { n: alert.weekNumber })}
          <ExternalLink size={14} />
        </button>
      </div>

      <p className="text-xs text-slate-400 text-center pb-2">
        {t("alert.disclaimer")}
      </p>
    </div>
  );
}
