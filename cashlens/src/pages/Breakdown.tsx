import { useState } from "react";
import { useQuery } from "convex/react";
import { useLocation } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import { ChevronDown, ChevronUp, Globe, MapPin, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { formatSGD } from "../lib/format";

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
            Cross-border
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
              <Globe size={9} /> Cross-border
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
              <Globe size={9} /> Cross-border
            </span>
          )}
          <span className="text-[10px] font-semibold text-violet-500 bg-violet-50 px-1.5 py-0.5 rounded">Added</span>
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
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-0.5">Closing Balance</p>
            <p
              className={`text-2xl font-bold tabular-nums ${
                isBreach ? "text-red-600" : isWarning ? "text-amber-600" : "text-slate-900"
              }`}
            >
              {formatSGD(week.closingBalance)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 mb-0.5">Net movement</p>
            <p className={`text-base font-bold tabular-nums ${netFlow >= 0 ? "text-emerald-600" : "text-red-500"}`}>
              {netFlow >= 0 ? "+" : ""}{formatSGD(netFlow)}
            </p>
          </div>
        </div>
        {(isBreach || isWarning) && (
          <p className={`text-xs mt-2 font-medium ${isBreach ? "text-red-600" : "text-amber-600"}`}>
            {isBreach ? `⚠ Below ${formatSGD(threshold)} threshold` : `Near threshold — ${formatSGD(threshold)} limit`}
          </p>
        )}
      </div>

      <div className="px-5 py-4 space-y-4">
        {/* Inflows */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <ArrowUpRight size={14} className="text-emerald-500" />
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">Inflows</span>
              {hasCrossBorderInflows && <Globe size={12} className="text-indigo-400 ml-1" />}
            </div>
            <span className="text-sm font-bold text-emerald-600 tabular-nums">+{formatSGD(week.totalInflows)}</span>
          </div>
          <div>
            <CategoryRow label="Local customer receipts" amount={week.inflows.localCustomerReceipts} type="inflow" />
            <CategoryRow
              label="Overseas customer receipts"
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
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">Outflows</span>
              {hasCrossBorderOutflows && <Globe size={12} className="text-indigo-400 ml-1" />}
            </div>
            <span className="text-sm font-bold text-slate-700 tabular-nums">−{formatSGD(week.totalOutflows)}</span>
          </div>
          <div>
            <CategoryRow label="Local supplier payments" amount={week.outflows.localSupplierPayments} type="outflow" />
            <CategoryRow
              label="Overseas supplier payments"
              amount={week.outflows.overseasSupplierPayments}
              isCrossBorder
              type="outflow"
            />
            <CategoryRow label="Payroll" amount={week.outflows.payroll} type="outflow" />
            <CategoryRow label="Rent & overheads" amount={week.outflows.rentAndOverheads} type="outflow" />
            <CategoryRow label="Loan repayments" amount={week.outflows.loanRepayments} type="outflow" />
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
                {showTransactions ? "Hide" : "Show"} transactions ({totalTxCount})
                {confirmedTxs.length > 0 && (
                  <span className="text-[10px] font-semibold text-violet-500 bg-violet-50 px-1.5 py-0.5 rounded">
                    {confirmedTxs.length} added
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
        <div className="w-8 h-8 border-2 border-[#0f2044] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const threshold = profile?.alertThreshold ?? 80000;
  const currentWeek = weeks.find((w) => w.weekNumber === selectedWeek);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:px-8 md:py-8 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Cash Flow Breakdown</h1>
        <p className="text-sm text-slate-500 mt-0.5">Tap a week to see inflows, outflows, and transactions</p>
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
                      : "bg-[#0f2044] text-white shadow-md"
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
