"use client";

import { useMemo, useState, useEffect } from "react";
import { parseISO } from "date-fns";
import { useLifelog } from "@/store/lifelog";
import { buildIndex } from "@/lib/analytics";
import { normName } from "@/lib/format";

export const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];
export const OTHER = "#5f5d58";
export const UNTRACKED = "#2a2a2e";

export function useIndex() {
  const activities = useLifelog((s) => s.activities);
  return useMemo(() => buildIndex(activities), [activities]);
}

/**
 * Colour follows the entity: slots are assigned once from all-time totals, so a
 * name keeps the same colour in every report, period and filter. Past eight
 * names, the rest fold into a neutral "other" ink.
 */
export function useColors() {
  const activities = useLifelog((s) => s.activities);
  return useMemo(() => {
    const totals = new Map<string, number>();
    for (const a of activities) {
      const k = normName(a.title);
      totals.set(k, (totals.get(k) ?? 0) + (+parseISO(a.end) - +parseISO(a.start)));
    }
    const order = [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    const map = new Map(order.map((k, i) => [k, SERIES[i] ?? OTHER]));
    return (name: string) => map.get(normName(name)) ?? OTHER;
  }, [activities]);
}

/** Current time, ticking every 30s. Only used inside browser-only boundaries. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function useActivityNames() {
  const activities = useLifelog((s) => s.activities);
  return useMemo(() => {
    const m = new Map<string, { name: string; count: number }>();
    for (const a of activities) {
      const k = normName(a.title);
      const e = m.get(k);
      if (e) e.count += 1;
      else m.set(k, { name: a.title.trim(), count: 1 });
    }
    return [...m.values()].sort((a, b) => b.count - a.count).map((x) => x.name);
  }, [activities]);
}
