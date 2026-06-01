import { useState } from "react";
import { useQuery } from "convex/react";
import { useLocation } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import { ChevronDown, ChevronUp, Globe, MapPin, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { formatSGD } from "../lib/format";
import { useT } from "../i18n";

interface Week {
  weekNumber: number;
  label: string;
  openingBalance: number;
  closingBalance: number;
  totalInflows: number;
  totalOutflows: number;
  inflows: {
    localCustomerReceipts: number;
    overseasCustomerReceipts: number;
  };
  outflows: {
    localSupplierPayments: number;
    overseasSupplierPayments: number;
    payroll: number;
    rentAndOverheads: number;
    loanRepayments: number;
  };
  transactions: Array<{
    description: string;
    amount: number;
    type: "inflow" | "outflow";
    category: string;
    isCrossBorder: boolean;
    counterparty?: string;
  }>;
}

function CategoryRow({
  label,
  amount,
  isCrossBorder,
  type,
}: {
  label: string;
  amount: number;
  isCrossBorder?: boolean;
  type: "inflow" | "outflow";
}) {
  const t = useT();
  if (amount === 0) return null;
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
      <div className="flex items-center gap-2 min-w-0">
        {isCrossBorder ? (
          <Globe size={13} className="text-indigo-400 flex-shrink-0" />
        ) : (
          <MapPin size={13} className="text-slate-300 flex-shrink-0" />
        )}
        <span className="text-sm text-slate-600 truncate">{label}</span>
        {isCrossBorder && (
          <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-600 flex-shrink-0">
            {t("breakdown.crossBorder")}
          </span>
        )}
      </div>
      <span
        className={`text-sm font-semibold tabular-nums ml-4 flex-shrink-0 ${
          type === "inflow" ? "text-emerald-600" : "text-slate-700"
        }`}
      >
        {type === "inflow" ? "+" : "−"}{formatSGD(amount)}
      </span>
    </div>
  );
}

function TransactionRow({ tx }: { tx: Week["transactions"][0] }) {
  const t = useT();
  return (
    <div className="flex items-start gap-2.5 py-2.5 border-b border-slate-50 last:border-0">
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
          tx.type === "inflow" ? "bg-emerald-50" : "bg-slate-100"
        }`}
      >
        {tx.type === "inflow" ? (
          <ArrowUpRight size={12} className="text-emerald-600" />
        ) : (
          <ArrowDownLeft size={12} className="text-slate-500" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-slate-700 leading-snug">{tx.description}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[11px] text-slate-400">{tx.category}</span>
          {tx.isCrossBorder && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-indigo-500">
              <Globe size={9} /> {t("breakdown.crossBorder")}
            </span>
          )}
        </div>
      </div>
      <span
        className={`text-sm font-semibold tabular-nums ml-2 flex-shrink-0 ${
          tx.type === "inflow" ? "text-emerald-600" : "text-slate-600"
        }`}
      >
        {tx.type === "inflow" ? "+" : "−"}{formatSGD(tx.amount)}
      </span>
    </div>
  );
}

interface ConfirmedTx {
  _id: string;
  description: string;
  amount: number;
  type: "inflow" | "outflow";
  category: string;
  isCrossBorder: boolean;
  counterparty?: string;
}

function ConfirmedTransactionRow({ tx }: { tx: ConfirmedTx }) {
  const t = useT();
  return (
    <div className="flex items-start gap-2.5 py-2.5 border-b border-slate-50 last:border-0">
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
          tx.type === "inflow" ? "bg-emerald-50" : "bg-slate-100"
        }`}
      >
        {tx.type === "inflow" ? (
          <ArrowUpRight size={12} className="text-emerald-600" />
        ) : (
          <ArrowDownLeft size={12} className="text-slate-500" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-slate-700 leading-snug">{tx.description}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[11px] text-slate-400">{tx.category}</span>
          {tx.isCrossBorder && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-indigo-500">
              <Globe size={9} /> {t("breakdown.crossBorder")}
            </span>
          )}
          <span className="text-[10px] font-semibold text-violet-500 bg-violet-50 px-1.5 py-0.5 rounded">{t("common.addedBadge")}</span>
        </div>
      </div>
      <span className={`text-sm font-semibold tabular-nums ml-2 flex-shrink-0 ${
        tx.type === "inflow" ? "text-emerald-600" : "text-slate-600"
      }`}>
        {tx.type === "inflow" ? "+" : "−"}{formatSGD(tx.amount)}
      </span>
    </div>
  );
}

function WeekDetail({ week, threshold, confirmedTxs }: { week: Week; threshold: number; confirmedTxs: ConfirmedTx[] }) {
  const t = useT();
  const [showTransactions, setShowTransactions] = useState(false);
  const netFlow = week.totalInflows - week.totalOutflows;
  const isBreach = week.closingBalance < threshold;
  const isWarning = !isBreach && week.closingBalance < threshold * 1.3;

  const hasCrossBorderInflows = week.inflows.overseasCustomerReceipts > 0;
  const hasCrossBorderOutflows = week.outflows.overseasSupplierPayments > 0;

  const totalTxCount = week.transactions.length + confirmedTxs.length;

  return (
    <div
      className={`bg-white rounded-2xl shadow-sm border overflow-hidden ${
        isBreach ? "border-red-200" : isWarning ? "border-amber-200" : "border-slate-100"
      }`}
    >
      {/* Week summary header */}
      <div className={`px-5 py-4 ${isBreach ? "bg-red-50" : isWarning ? "bg-amber-50" : "bg-slate-50"}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-0.5">{t("breakdown.closingBalance")}</p>
            <p
              className={`text-2xl font-bold tabular-nums ${
                isBreach ? "text-red-600" : isWarning ? "text-amber-600" : "text-slate-900"
              }`}
            >
              {formatSGD(week.closingBalance)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 mb-0.5">{t("breakdown.netMovement")}</p>
            <p className={`text-base font-bold tabular-nums ${netFlow >= 0 ? "text-emerald-600" : "text-red-500"}`}>
              {netFlow >= 0 ? "+" : ""}{formatSGD(netFlow)}
            </p>
          </div>
        </div>
        {(isBreach || isWarning) && (
          <p className={`text-xs mt-2 font-medium ${isBreach ? "text-red-600" : "text-amber-600"}`}>
            {isBreach ? t("breakdown.belowThreshold", { threshold: formatSGD(threshold) }) : t("breakdown.nearThreshold", { threshold: formatSGD(threshold) })}
          </p>
        )}
      </div>

      <div className="px-5 py-4 space-y-4">
        {/* Inflows */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <ArrowUpRight size={14} className="text-emerald-500" />
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">{t("breakdown.inflows")}</span>
              {hasCrossBorderInflows && <Globe size={12} className="text-indigo-400 ml-1" />}
            </div>
            <span className="text-sm font-bold text-emerald-600 tabular-nums">+{formatSGD(week.totalInflows)}</span>
          </div>
          <div>
            <CategoryRow label={t("breakdown.localCustomerReceipts")} amount={week.inflows.localCustomerReceipts} type="inflow" />
            <CategoryRow
              label={t("breakdown.overseasCustomerReceipts")}
              amount={week.inflows.overseasCustomerReceipts}
              isCrossBorder
              type="inflow"
            />
          </div>
        </div>

        <div className="border-t border-slate-100" />

        {/* Outflows */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <ArrowDownLeft size={14} className="text-slate-400" />
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">{t("breakdown.outflows")}</span>
              {hasCrossBorderOutflows && <Globe size={12} className="text-indigo-400 ml-1" />}
            </div>
            <span className="text-sm font-bold text-slate-700 tabular-nums">−{formatSGD(week.totalOutflows)}</span>
          </div>
          <div>
            <CategoryRow label={t("breakdown.localSupplierPayments")} amount={week.outflows.localSupplierPayments} type="outflow" />
            <CategoryRow
              label={t("breakdown.overseasSupplierPayments")}
              amount={week.outflows.overseasSupplierPayments}
              isCrossBorder
              type="outflow"
            />
            <CategoryRow label={t("breakdown.payroll")} amount={week.outflows.payroll} type="outflow" />
            <CategoryRow label={t("breakdown.rentAndOverheads")} amount={week.outflows.rentAndOverheads} type="outflow" />
            <CategoryRow label={t("breakdown.loanRepayments")} amount={week.outflows.loanRepayments} type="outflow" />
          </div>
        </div>

        {/* Transactions drill-down */}
        {totalTxCount > 0 && (
          <>
            <button
              onClick={() => setShowTransactions((v) => !v)}
              className="w-full flex items-center justify-between pt-2 text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors"
            >
              <span className="flex items-center gap-2">
                {showTransactions ? t("breakdown.hideTransactions", { n: totalTxCount }) : t("breakdown.showTransactions", { n: totalTxCount })}
                {confirmedTxs.length > 0 && (
                  <span className="text-[10px] font-semibold text-violet-500 bg-violet-50 px-1.5 py-0.5 rounded">
                    {t("breakdown.addedCount", { n: confirmedTxs.length })}
                  </span>
                )}
              </span>
              {showTransactions ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showTransactions && (
              <div className="border-t border-slate-100 pt-3">
                {confirmedTxs.map((tx) => (
                  <ConfirmedTransactionRow key={tx._id} tx={tx} />
                ))}
                {week.transactions.map((tx, i) => (
                  <TransactionRow key={i} tx={tx} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function Breakdown() {
  const t = useT();
  const location = useLocation();
  const weeks = useQuery(api.queries.getAllWeeks);
  const profile = useQuery(api.queries.getCompanyProfile);
  const [selectedWeek, setSelectedWeek] = useState<number>(
    (location.state as { week?: number } | null)?.week ?? 1
  );
  const confirmedTxs = useQuery(api.forecast.getConfirmedTransactionsByWeek, { weekNumber: selectedWeek });

  const isLoading = weeks === undefined || profile === undefined || confirmedTxs === undefined;
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-[#1e293b] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const threshold = profile?.alertThreshold ?? 80000;
  const currentWeek = weeks.find((w) => w.weekNumber === selectedWeek);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:px-8 md:py-8 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t("breakdown.title")}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t("breakdown.sub")}</p>
      </div>

      {/* Week selector */}
      <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
        <div className="flex gap-2 pb-1" style={{ width: "max-content" }}>
          {weeks.map((w) => {
            const isBreach = w.closingBalance < threshold;
            const isWarning = !isBreach && w.closingBalance < threshold * 1.3;
            const isSelected = selectedWeek === w.weekNumber;

            return (
              <button
                key={w.weekNumber}
                onClick={() => setSelectedWeek(w.weekNumber)}
                className={`flex-shrink-0 w-12 h-12 rounded-xl text-sm font-semibold transition-all flex flex-col items-center justify-center gap-0.5 ${
                  isSelected
                    ? isBreach
                      ? "bg-red-500 text-white shadow-md"
                      : isWarning
                      ? "bg-amber-400 text-white shadow-md"
                      : "bg-[#1e293b] text-white shadow-md"
                    : isBreach
                    ? "bg-red-50 text-red-500 border border-red-200"
                    : isWarning
                    ? "bg-amber-50 text-amber-600 border border-amber-200"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300"
                }`}
              >
                <span className="text-[10px] font-medium opacity-70">W</span>
                <span className="text-sm font-bold leading-none">{w.weekNumber}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Week detail */}
      {currentWeek && (
        <WeekDetail
          week={currentWeek as Week}
          threshold={threshold}
          confirmedTxs={(confirmedTxs ?? []) as ConfirmedTx[]}
        />
      )}
    </div>
  );
}
