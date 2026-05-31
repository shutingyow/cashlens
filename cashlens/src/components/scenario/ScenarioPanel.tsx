import { useState } from "react";
import { X, Plus, Trash2, TrendingUp, TrendingDown, ArrowRight, RotateCcw } from "lucide-react";
import { formatSGD } from "../../lib/format";
import type { ScenarioAdjustment, AdjustmentType } from "../../hooks/useScenario";

interface Props {
  adjustments: ScenarioAdjustment[];
  onAdd: (adj: Omit<ScenarioAdjustment, "id">) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onClose: () => void;
  impact: {
    lowestDelta: number;
    endDelta: number;
    breachDelta: number;
    scenarioLowest: number;
    scenarioEnd: number;
    scenarioBreaches: number;
  } | null;
  threshold: number;
}

const TYPE_OPTIONS: { value: AdjustmentType; label: string; description: string; icon: React.ElementType; color: string }[] = [
  {
    value: "inflow",
    label: "Add a receipt",
    description: "Customer pays early, new order, receivable collected",
    icon: TrendingUp,
    color: "text-emerald-600",
  },
  {
    value: "outflow",
    label: "Add a payment",
    description: "Unexpected expense, unplanned purchase, emergency cost",
    icon: TrendingDown,
    color: "text-red-500",
  },
  {
    value: "shift",
    label: "Shift a payment",
    description: "Delay or bring forward an existing outflow",
    icon: ArrowRight,
    color: "text-violet-600",
  },
];

const WEEK_LABELS = Array.from({ length: 13 }, (_, i) => ({ value: i + 1, label: `Week ${i + 1}` }));

function DeltaBadge({ value, invert = false }: { value: number; invert?: boolean }) {
  const positive = invert ? value < 0 : value > 0;
  const zero = value === 0;
  if (zero) return <span className="text-slate-400 text-xs">No change</span>;
  return (
    <span className={`text-xs font-semibold ${positive ? "text-emerald-600" : "text-red-500"}`}>
      {value > 0 ? "+" : ""}{formatSGD(value)}
    </span>
  );
}

export default function ScenarioPanel({
  adjustments,
  onAdd,
  onRemove,
  onClear,
  onClose,
  impact,
}: Props) {
  const [showForm, setShowForm] = useState(adjustments.length === 0);
  const [type, setType] = useState<AdjustmentType>("inflow");
  const [weekNumber, setWeekNumber] = useState(1);
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [shiftToWeek, setShiftToWeek] = useState(2);

  function handleAdd() {
    if (!amount || parseFloat(amount) <= 0 || !label.trim()) return;
    onAdd({
      type,
      label: label.trim(),
      weekNumber,
      amount: parseFloat(amount),
      shiftToWeek: type === "shift" ? shiftToWeek : undefined,
    });
    setAmount("");
    setLabel("");
    setShowForm(false);
  }

  const TYPE_COLOR_MAP: Record<AdjustmentType, string> = {
    inflow: "text-emerald-600 bg-emerald-50",
    outflow: "text-red-500 bg-red-50",
    shift: "text-violet-600 bg-violet-50",
  };
  const TYPE_PREFIX: Record<AdjustmentType, string> = {
    inflow: "+",
    outflow: "−",
    shift: "→",
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/40 backdrop-blur-sm">
      <div className="flex flex-col bg-slate-50 rounded-t-3xl mt-auto md:mt-0 md:rounded-none md:ml-auto md:h-full md:w-[460px] shadow-2xl max-h-[92dvh] md:max-h-dvh overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-slate-100 bg-white flex-shrink-0">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Scenario</p>
            <p className="text-base font-bold text-slate-900 mt-0.5">Model a what-if</p>
          </div>
          <div className="flex items-center gap-2">
            {adjustments.length > 0 && (
              <button
                onClick={() => { onClear(); setShowForm(true); }}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 transition-colors px-2 py-1"
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Impact summary — shown when there are adjustments */}
          {impact && adjustments.length > 0 && (
            <div className="mx-5 mt-4 bg-[#1e293b] rounded-2xl p-4 text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/50 mb-3">Scenario impact</p>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[10px] text-white/50 mb-0.5">Lowest week</p>
                  <p className="text-sm font-bold tabular-nums">{formatSGD(impact.scenarioLowest)}</p>
                  <DeltaBadge value={impact.lowestDelta} />
                </div>
                <div>
                  <p className="text-[10px] text-white/50 mb-0.5">End balance</p>
                  <p className="text-sm font-bold tabular-nums">{formatSGD(impact.scenarioEnd)}</p>
                  <DeltaBadge value={impact.endDelta} />
                </div>
                <div>
                  <p className="text-[10px] text-white/50 mb-0.5">Below threshold</p>
                  <p className={`text-sm font-bold ${impact.scenarioBreaches > 0 ? "text-red-300" : "text-emerald-300"}`}>
                    {impact.scenarioBreaches} weeks
                  </p>
                  <DeltaBadge value={impact.breachDelta} invert />
                </div>
              </div>
            </div>
          )}

          {/* Existing adjustments */}
          {adjustments.length > 0 && (
            <div className="px-5 mt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                Adjustments ({adjustments.length})
              </p>
              {adjustments.map((adj) => (
                <div key={adj.id} className="flex items-center gap-3 bg-white border border-slate-100 rounded-xl p-3.5 shadow-sm">
                  <span className={`text-xs font-bold px-2 py-1 rounded-lg ${TYPE_COLOR_MAP[adj.type]}`}>
                    {TYPE_PREFIX[adj.type]}{adj.type === "shift" ? `W${adj.weekNumber}→W${adj.shiftToWeek}` : formatSGD(adj.amount)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{adj.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {adj.type === "shift"
                        ? `Move ${formatSGD(adj.amount)} from W${adj.weekNumber} to W${adj.shiftToWeek}`
                        : `Week ${adj.weekNumber}`}
                    </p>
                  </div>
                  <button
                    onClick={() => onRemove(adj.id)}
                    className="text-slate-300 hover:text-red-400 transition-colors flex-shrink-0"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add form */}
          {showForm ? (
            <div className="px-5 mt-4 pb-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                {adjustments.length === 0 ? "Add your first adjustment" : "Add another adjustment"}
              </p>

              {/* Type selector */}
              <div className="space-y-2">
                {TYPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => setType(opt.value)}
                      className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-colors ${
                        type === opt.value
                          ? "border-[#1e293b] bg-[#1e293b]/5"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <Icon size={16} className={`${opt.color} flex-shrink-0 mt-0.5`} />
                      <div>
                        <p className={`text-sm font-semibold ${type === opt.value ? "text-[#1e293b]" : "text-slate-700"}`}>
                          {opt.label}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">{opt.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Week selector */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">
                  {type === "shift" ? "Move FROM week" : "Week"}
                </label>
                <div className="flex gap-1.5 flex-wrap">
                  {WEEK_LABELS.map(({ value }) => (
                    <button
                      key={value}
                      onClick={() => setWeekNumber(value)}
                      className={`w-9 h-9 rounded-lg text-xs font-semibold transition-colors ${
                        weekNumber === value
                          ? "bg-[#1e293b] text-white"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>

              {/* Shift to week */}
              {type === "shift" && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Move TO week</label>
                  <div className="flex gap-1.5 flex-wrap">
                    {WEEK_LABELS.filter((w) => w.value !== weekNumber).map(({ value }) => (
                      <button
                        key={value}
                        onClick={() => setShiftToWeek(value)}
                        className={`w-9 h-9 rounded-lg text-xs font-semibold transition-colors ${
                          shiftToWeek === value
                            ? "bg-violet-600 text-white"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Amount */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Amount (SGD)</label>
                <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-[#1e293b] transition-colors">
                  <span className="text-slate-400 text-sm">SGD</span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    placeholder="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="flex-1 outline-none text-base font-semibold tabular-nums bg-transparent text-slate-900"
                  />
                </div>
              </div>

              {/* Label */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1.5">Label</label>
                <input
                  type="text"
                  placeholder={
                    type === "inflow"
                      ? "e.g. Apex Electronics pays early"
                      : type === "outflow"
                      ? "e.g. Emergency equipment repair"
                      : "e.g. Delay China supplier to W9"
                  }
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#1e293b] transition-colors"
                />
              </div>

              <div className="flex gap-2.5">
                <button
                  onClick={handleAdd}
                  disabled={!amount || parseFloat(amount) <= 0 || !label.trim()}
                  className="flex-1 py-3 bg-[#1e293b] text-white rounded-xl text-sm font-semibold disabled:opacity-40"
                >
                  Apply to scenario
                </button>
                {adjustments.length > 0 && (
                  <button
                    onClick={() => setShowForm(false)}
                    className="px-4 py-3 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="px-5 mt-4 pb-6">
              <button
                onClick={() => setShowForm(true)}
                className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-slate-200 rounded-xl text-sm font-medium text-slate-500 hover:border-slate-300 hover:text-slate-600 transition-colors"
              >
                <Plus size={16} /> Add another adjustment
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
