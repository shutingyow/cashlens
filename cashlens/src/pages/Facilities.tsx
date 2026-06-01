import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { formatSGD } from "../lib/format";
import {
  CreditCard,
  Landmark,
  FileText,
  RefreshCw,
  Phone,
  ChevronRight,
  Info,
} from "lucide-react";

type FacilityType = "overdraft" | "invoice_financing" | "trade_finance" | "revolving_credit";
type RatePeriod = "per_annum" | "per_30_days" | "per_90_days";

interface Facility {
  _id: string;
  name: string;
  facilityType: FacilityType;
  currency: string;
  limitAmount: number;
  drawnAmount: number;
  interestRatePercent: number;
  ratePeriod: RatePeriod;
  maturityDays?: number;
  description: string;
  usageNote: string;
}

const FACILITY_META: Record<FacilityType, { icon: React.ElementType; color: string; bg: string; labelKey: string }> = {
  overdraft: {
    icon: CreditCard,
    color: "text-violet-600",
    bg: "bg-violet-50 border-violet-200",
    labelKey: "facilities.overdraft",
  },
  trade_finance: {
    icon: Landmark,
    color: "text-blue-600",
    bg: "bg-blue-50 border-blue-200",
    labelKey: "facilities.tradeFinance",
  },
  invoice_financing: {
    icon: FileText,
    color: "text-emerald-600",
    bg: "bg-emerald-50 border-emerald-200",
    labelKey: "facilities.invoiceFinancing",
  },
  revolving_credit: {
    icon: RefreshCw,
    color: "text-amber-600",
    bg: "bg-amber-50 border-amber-200",
    labelKey: "facilities.revolvingCredit",
  },
};

const RATE_PERIOD_KEY: Record<RatePeriod, string> = {
  per_annum: "facilities.perAnnum",
  per_30_days: "facilities.per30Days",
  per_90_days: "facilities.per90Days",
};

function UtilisationBar({ drawn, limit }: { drawn: number; limit: number }) {
  const pct = limit > 0 ? Math.min((drawn / limit) * 100, 100) : 0;
  const color =
    pct >= 80 ? "bg-red-400" : pct >= 50 ? "bg-amber-400" : "bg-emerald-400";
  return (
    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function FacilityCard({ facility }: { facility: Facility }) {
  const t = useT();
  const [expanded, setExpanded] = React.useState(false);
  const meta = FACILITY_META[facility.facilityType];
  const Icon = meta.icon;
  const available = facility.limitAmount - facility.drawnAmount;
  const utilPct = Math.round((facility.drawnAmount / facility.limitAmount) * 100);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start gap-3">
          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center flex-shrink-0 ${meta.bg}`}>
            <Icon size={16} className={meta.color} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded-md border ${meta.bg} ${meta.color}`}>
                {t(meta.labelKey)}
              </span>
              {facility.maturityDays && (
                <span className="text-[10px] text-slate-400">{facility.maturityDays}{t("facilities.dayRevolving")}</span>
              )}
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mt-1 leading-snug">{facility.name}</h3>
          </div>
        </div>

        {/* Amounts */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div>
            <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide mb-0.5">{t("facilities.available")}</p>
            <p className="text-base font-bold text-emerald-600 tabular-nums leading-tight">{formatSGD(available)}</p>
          </div>
          <div>
            <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide mb-0.5">{t("facilities.drawn")}</p>
            <p className="text-base font-bold text-slate-700 tabular-nums leading-tight">{formatSGD(facility.drawnAmount)}</p>
          </div>
          <div>
            <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide mb-0.5">{t("facilities.limit")}</p>
            <p className="text-base font-bold text-slate-400 tabular-nums leading-tight">{formatSGD(facility.limitAmount)}</p>
          </div>
        </div>

        {/* Utilisation bar */}
        <div className="mt-3 space-y-1">
          <UtilisationBar drawn={facility.drawnAmount} limit={facility.limitAmount} />
          <p className="text-[10px] text-slate-400">
            {utilPct}{t("facilities.utilised")} · {facility.interestRatePercent}% {t(RATE_PERIOD_KEY[facility.ratePeriod])}
          </p>
        </div>
      </div>

      {/* Expandable detail */}
      <div className="border-t border-slate-50">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="w-full flex items-center justify-between px-5 py-3 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <Info size={12} />
            {expanded ? t("facilities.hideDetails") : t("facilities.showDetails")}
          </span>
          <ChevronRight size={14} className={`transition-transform ${expanded ? "rotate-90" : ""}`} />
        </button>

        {expanded && (
          <div className="px-5 pb-5 space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">{facility.description}</p>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1">{t("facilities.usageNote")}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{facility.usageNote}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Need React for useState in FacilityCard
import React from "react";
import { useT } from "../i18n";

export default function Facilities() {
  const t = useT();
  const facilities = useQuery(api.queries.getCreditFacilities);
  const profile = useQuery(api.queries.getCompanyProfile);
  const weeks = useQuery(api.queries.getAllWeeks);

  const isLoading = facilities === undefined || profile === undefined || weeks === undefined;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-[#1e293b] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const cashBalance = profile?.currentBalance ?? 0;
  const totalLimit = facilities.reduce((s, f) => s + f.limitAmount, 0);
  const totalDrawn = facilities.reduce((s, f) => s + f.drawnAmount, 0);
  const totalAvailableCredit = totalLimit - totalDrawn;
  const totalLiquidity = cashBalance + totalAvailableCredit;

  // Lowest projected week balance for context
  const lowestBalance = weeks.reduce(
    (min, w) => (w.closingBalance < min ? w.closingBalance : min),
    Infinity
  );
  const threshold = profile?.alertThreshold ?? 80000;
  const shortfall = Math.max(0, threshold - lowestBalance);

  return (
    <div className="max-w-lg mx-auto px-4 py-6 md:px-8 md:py-8 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t("facilities.title")}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t("facilities.sub")}</p>
      </div>

      {/* Liquidity summary */}
      <div className="bg-[#1e293b] rounded-2xl p-5 text-white">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/50 mb-3">{t("facilities.liquidityTitle")}</p>
        <div className="flex items-end gap-2 mb-4">
          <p className="text-3xl font-bold tabular-nums">{formatSGD(totalLiquidity)}</p>
          <p className="text-sm text-white/50 mb-1">{t("facilities.effectiveHeadroom")}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
          <div>
            <p className="text-xs text-white/50 mb-0.5">{t("facilities.cashBalance")}</p>
            <p className="text-base font-semibold tabular-nums">{formatSGD(cashBalance)}</p>
          </div>
          <div>
            <p className="text-xs text-white/50 mb-0.5">{t("facilities.undrawnCredit")}</p>
            <p className="text-base font-semibold tabular-nums text-emerald-300">{formatSGD(totalAvailableCredit)}</p>
          </div>
        </div>

        {shortfall > 0 && (
          <div className="mt-3 pt-3 border-t border-white/10">
            <p className="text-xs text-amber-300">
              {t("facilities.shortfallCovered", { amount: formatSGD(shortfall) })}
            </p>
          </div>
        )}
      </div>

      {/* Facility cards */}
      <div className="space-y-4">
        {facilities.map((f) => (
          <FacilityCard key={f._id} facility={f as Facility} />
        ))}
      </div>

      {/* Speak to RM CTA */}
      <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-4">
        <div className="w-9 h-9 rounded-xl bg-[#1e293b] flex items-center justify-center flex-shrink-0">
          <Phone size={15} className="text-emerald-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">{t("facilities.rmTitle")}</p>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            {t("facilities.rmSub")}
          </p>
        </div>
      </div>
    </div>
  );
}
