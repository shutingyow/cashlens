import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import {
  Upload,
  RotateCcw,
  Plus,
  Trash2,
  Bell,
  BellOff,
  TrendingDown,
  RefreshCw,
} from "lucide-react";
import { formatSGD } from "../lib/format";
import { useT } from "../i18n";

type EventType =
  | "import_completed"
  | "import_reversed"
  | "transaction_added"
  | "duplicates_removed"
  | "alert_triggered"
  | "alert_dismissed"
  | "forecast_updated";

const EVENT_CONFIG: Record<
  EventType,
  { icon: React.ElementType; bg: string; iconColor: string; labelKey: string }
> = {
  import_completed: {
    icon: Upload,
    bg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    labelKey: "activity.importCompleted",
  },
  import_reversed: {
    icon: RotateCcw,
    bg: "bg-amber-50",
    iconColor: "text-amber-600",
    labelKey: "activity.importReversed",
  },
  transaction_added: {
    icon: Plus,
    bg: "bg-blue-50",
    iconColor: "text-blue-600",
    labelKey: "activity.transactionAdded",
  },
  duplicates_removed: {
    icon: Trash2,
    bg: "bg-slate-50",
    iconColor: "text-slate-500",
    labelKey: "activity.duplicatesRemoved",
  },
  alert_triggered: {
    icon: Bell,
    bg: "bg-red-50",
    iconColor: "text-red-500",
    labelKey: "activity.alertTriggered",
  },
  alert_dismissed: {
    icon: BellOff,
    bg: "bg-slate-50",
    iconColor: "text-slate-500",
    labelKey: "activity.alertDismissed",
  },
  forecast_updated: {
    icon: TrendingDown,
    bg: "bg-violet-50",
    iconColor: "text-violet-600",
    labelKey: "activity.forecastUpdated",
  },
};

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-SG", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

const TODAY_KEY = "activity.today";
const YESTERDAY_KEY = "activity.yesterday";

function formatDate(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return TODAY_KEY;
  if (d.toDateString() === yesterday.toDateString()) return YESTERDAY_KEY;
  return d.toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" });
}

interface LogEntry {
  _id: string;
  type: EventType;
  title: string;
  detail?: string;
  meta?: {
    rowCount?: number;
    weekNumber?: number;
    amount?: number;
    breachWeeks?: number;
    lowestBalance?: number;
    removed?: number;
    fileName?: string;
  };
  timestamp: number;
}

export default function Activity() {
  const t = useT();
  const entries = useQuery(api.activityLog.getActivityLog);

  if (entries === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-[#1e293b] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
          <RefreshCw size={24} className="text-slate-400" />
        </div>
        <h1 className="text-lg font-bold text-slate-900 mb-2">{t("activity.emptyTitle")}</h1>
        <p className="text-sm text-slate-500">
          {t("activity.emptySub")}
        </p>
      </div>
    );
  }

  // Group by date
  const grouped: { date: string; ts: number; items: LogEntry[] }[] = [];
  for (const entry of entries as LogEntry[]) {
    const dateLabel = formatDate(entry.timestamp);
    const existing = grouped.find((g) => g.date === dateLabel);
    if (existing) {
      existing.items.push(entry);
    } else {
      grouped.push({ date: dateLabel, ts: entry.timestamp, items: [entry] });
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-6 md:px-8 md:py-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">{t("activity.title")}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t("activity.sub")}</p>
      </div>

      <div className="space-y-6">
        {grouped.map((group) => (
          <div key={group.date}>
            {/* Date header */}
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                {group.date === TODAY_KEY || group.date === YESTERDAY_KEY ? t(group.date) : group.date}
              </span>
              <div className="flex-1 h-px bg-slate-100" />
            </div>

            {/* Events */}
            <div className="space-y-2">
              {group.items.map((entry) => {
                const config = EVENT_CONFIG[entry.type] ?? EVENT_CONFIG.forecast_updated;
                const Icon = config.icon;

                return (
                  <div
                    key={entry._id}
                    className="flex items-start gap-3 bg-white border border-slate-100 rounded-xl p-3.5 shadow-sm"
                  >
                    {/* Icon */}
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${config.bg}`}>
                      <Icon size={14} className={config.iconColor} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-800 leading-snug">
                          {entry.title}
                        </p>
                        <span className="text-[10px] text-slate-400 flex-shrink-0 mt-0.5 tabular-nums">
                          {formatTime(entry.timestamp)}
                        </span>
                      </div>

                      {entry.detail && (
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          {entry.detail}
                        </p>
                      )}

                      {/* Metadata chips */}
                      {entry.meta && (
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {entry.meta.rowCount !== undefined && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {entry.meta.rowCount !== 1 ? t("activity.rows", { n: entry.meta.rowCount }) : t("activity.row", { n: entry.meta.rowCount })}
                            </span>
                          )}
                          {entry.meta.weekNumber !== undefined && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              Week {entry.meta.weekNumber}
                            </span>
                          )}
                          {entry.meta.amount !== undefined && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {formatSGD(entry.meta.amount)}
                            </span>
                          )}
                          {entry.meta.lowestBalance !== undefined && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {t("activity.low", { amount: formatSGD(entry.meta.lowestBalance) })}
                            </span>
                          )}
                          {entry.meta.breachWeeks !== undefined && entry.meta.breachWeeks > 0 && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-red-50 text-red-600">
                              {entry.meta.breachWeeks !== 1 ? t("activity.breaches", { n: entry.meta.breachWeeks }) : t("activity.breach", { n: entry.meta.breachWeeks })}
                            </span>
                          )}
                          {entry.meta.removed !== undefined && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {t("activity.removed", { n: entry.meta.removed })}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
