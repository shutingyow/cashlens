import { useState, useCallback, useMemo } from "react";

export type AdjustmentType = "inflow" | "outflow" | "shift";

export interface ScenarioAdjustment {
  id: string;
  type: AdjustmentType;
  label: string;
  weekNumber: number;          // target week (or source week for shift)
  amount: number;              // positive always
  shiftToWeek?: number;        // only for shift type
}

export interface WeekSnapshot {
  weekNumber: number;
  openingBalance: number;
  closingBalance: number;
  totalInflows: number;
  totalOutflows: number;
}

function recomputeChain(
  base: WeekSnapshot[],
  adjustments: ScenarioAdjustment[]
): WeekSnapshot[] {
  // Apply adjustments to a copy of base data
  const modified = base.map((w) => ({
    ...w,
    totalInflows: w.totalInflows,
    totalOutflows: w.totalOutflows,
  }));

  for (const adj of adjustments) {
    if (adj.type === "inflow") {
      const w = modified.find((x) => x.weekNumber === adj.weekNumber);
      if (w) w.totalInflows += adj.amount;
    } else if (adj.type === "outflow") {
      const w = modified.find((x) => x.weekNumber === adj.weekNumber);
      if (w) w.totalOutflows += adj.amount;
    } else if (adj.type === "shift" && adj.shiftToWeek !== undefined) {
      // Move outflow from source week to target week
      const src = modified.find((x) => x.weekNumber === adj.weekNumber);
      const dst = modified.find((x) => x.weekNumber === adj.shiftToWeek);
      if (src) src.totalOutflows -= adj.amount;
      if (dst) dst.totalOutflows += adj.amount;
    }
  }

  // Recompute chained opening/closing balances
  let balance = base[0]?.openingBalance ?? 0;
  return modified.map((w) => {
    const closing = balance + w.totalInflows - w.totalOutflows;
    const result = { ...w, openingBalance: balance, closingBalance: closing };
    balance = closing;
    return result;
  });
}

export function useScenario(baseWeeks: WeekSnapshot[]) {
  const [adjustments, setAdjustments] = useState<ScenarioAdjustment[]>([]);

  const scenarioWeeks = useMemo(
    () => recomputeChain(baseWeeks, adjustments),
    [baseWeeks, adjustments]
  );

  const addAdjustment = useCallback((adj: Omit<ScenarioAdjustment, "id">) => {
    setAdjustments((prev) => [
      ...prev,
      { ...adj, id: `${Date.now()}-${Math.random()}` },
    ]);
  }, []);

  const removeAdjustment = useCallback((id: string) => {
    setAdjustments((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const clearAll = useCallback(() => setAdjustments([]), []);

  const hasAdjustments = adjustments.length > 0;

  // Compute impact summary
  const impact = useMemo(() => {
    if (!hasAdjustments || baseWeeks.length === 0) return null;
    const threshold = 80000; // will be passed from parent in real usage
    const baseLowest = Math.min(...baseWeeks.map((w) => w.closingBalance));
    const scenarioLowest = Math.min(...scenarioWeeks.map((w) => w.closingBalance));
    const baseEnd = baseWeeks[baseWeeks.length - 1]?.closingBalance ?? 0;
    const scenarioEnd = scenarioWeeks[scenarioWeeks.length - 1]?.closingBalance ?? 0;
    const baseBreaches = baseWeeks.filter((w) => w.closingBalance < threshold).length;
    const scenarioBreaches = scenarioWeeks.filter((w) => w.closingBalance < threshold).length;
    return {
      lowestDelta: scenarioLowest - baseLowest,
      endDelta: scenarioEnd - baseEnd,
      breachDelta: scenarioBreaches - baseBreaches,
      scenarioLowest,
      scenarioEnd,
      scenarioBreaches,
    };
  }, [baseWeeks, scenarioWeeks, hasAdjustments]);

  return {
    adjustments,
    scenarioWeeks,
    addAdjustment,
    removeAdjustment,
    clearAll,
    hasAdjustments,
    impact,
  };
}
