import { format } from "date-fns";
import type { Prefs } from "./types";

export const DAY_KEY = "yyyy-MM-dd";
export const dayKey = (d: Date) => format(d, DAY_KEY);

/** "2h 30m", "45m", "8h" */
export function fmtDur(min: number, opts: { zero?: string } = {}) {
  const m = Math.round(min);
  if (m <= 0) return opts.zero ?? "0m";
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r}m`;
  if (!r) return `${h}h`;
  return `${h}h ${r}m`;
}

export const fmtHours = (min: number, digits = 1) => {
  const h = min / 60;
  return `${h % 1 === 0 ? h.toFixed(0) : h.toFixed(digits)}h`;
};

export function fmtTime(d: Date, prefs?: Pick<Prefs, "timeFormat">) {
  return format(d, prefs?.timeFormat === "12h" ? "h:mm a" : "HH:mm");
}

export function fmtPct(v: number) {
  if (!isFinite(v)) return "new";
  const s = v > 0 ? "+" : "";
  return `${s}${v.toFixed(Math.abs(v) < 10 ? 1 : 0)}%`;
}

/** "+8% vs last week", or a plain statement when there is nothing to compare with */
export const fmtVs = (v: number, period: string) => (isFinite(v) ? `${fmtPct(v)} vs ${period}` : `No records in ${period}`);

/** "1 day", "2 days" */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const normName = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
