/**
 * LIFELOG analytics engine.
 *
 * One centralised engine: activities are split into local calendar days once
 * (handling midnight crossings), then every report — daily, weekly, monthly,
 * yearly, goal — aggregates from that index. Reports are derived, never stored,
 * so editing or deleting a historical activity recalculates everything.
 *
 * Missing time is reported as "untracked". It is never assumed to be wasted.
 */
import {
  addDays,
  differenceInMinutes,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isAfter,
  parseISO,
  startOfDay,
  startOfMonth,
} from "date-fns";
import type { Activity, Goal } from "./types";
import { dayKey, normName } from "./format";

export interface NameTotal {
  key: string;
  name: string;
  minutes: number;
}

export interface DayBucket {
  date: string;
  total: number;
  count: number;
  names: Record<string, NameTotal>;
  /** minutes in this calendar day (1440, or 1380/1500 on DST changes) */
  dayMinutes: number;
}

export interface Segment {
  activity: Activity;
  start: Date;
  end: Date;
  minutes: number;
  continuesBefore: boolean;
  continuesAfter: boolean;
}

export type Index = Map<string, DayBucket>;

/** Split every activity across the local days it covers. */
export function buildIndex(activities: Activity[]): Index {
  const index: Index = new Map();
  for (const a of activities) {
    const s = parseISO(a.start);
    const e = parseISO(a.end);
    if (!(e > s)) continue;
    const key = normName(a.title);
    let cursor = startOfDay(s);
    while (cursor < e) {
      const next = addDays(cursor, 1);
      const segStart = s > cursor ? s : cursor;
      const segEnd = e < next ? e : next;
      const minutes = differenceInMinutes(segEnd, segStart);
      if (minutes > 0) {
        const k = dayKey(cursor);
        let b = index.get(k);
        if (!b) {
          b = { date: k, total: 0, count: 0, names: {}, dayMinutes: differenceInMinutes(next, cursor) };
          index.set(k, b);
        }
        b.total += minutes;
        b.count += 1;
        const n = (b.names[key] ??= { key, name: a.title.trim(), minutes: 0 });
        n.minutes += minutes;
      }
      cursor = next;
    }
  }
  return index;
}

export function segmentsForDay(activities: Activity[], day: Date): Segment[] {
  const ds = startOfDay(day);
  const de = addDays(ds, 1);
  const out: Segment[] = [];
  for (const a of activities) {
    const s = parseISO(a.start);
    const e = parseISO(a.end);
    if (e <= ds || s >= de) continue;
    const start = s > ds ? s : ds;
    const end = e < de ? e : de;
    out.push({
      activity: a,
      start,
      end,
      minutes: differenceInMinutes(end, start),
      continuesBefore: s < ds,
      continuesAfter: e > de,
    });
  }
  return out.sort((a, b) => +a.start - +b.start);
}

/** Untracked intervals of a day (only up to `until`, e.g. now, if given). */
export function gapsForDay(segments: Segment[], day: Date, until?: Date) {
  const ds = startOfDay(day);
  let de = addDays(ds, 1);
  if (until && until < de) de = until;
  const gaps: { start: Date; end: Date; minutes: number }[] = [];
  let cursor = ds;
  for (const s of segments) {
    if (s.start > cursor) {
      const end = s.start < de ? s.start : de;
      if (end > cursor) gaps.push({ start: cursor, end, minutes: differenceInMinutes(end, cursor) });
    }
    if (s.end > cursor) cursor = s.end;
  }
  if (cursor < de) gaps.push({ start: cursor, end: de, minutes: differenceInMinutes(de, cursor) });
  return gaps.filter((g) => g.minutes >= 1);
}

export function emptyBucket(d: Date): DayBucket {
  return {
    date: dayKey(d),
    total: 0,
    count: 0,
    names: {},
    dayMinutes: differenceInMinutes(addDays(startOfDay(d), 1), startOfDay(d)),
  };
}

export const bucketFor = (index: Index, d: Date) => index.get(dayKey(d)) ?? emptyBucket(d);

export interface RangeReport {
  days: DayBucket[];
  total: number;
  count: number;
  activeDays: number;
  /** days in range that are not in the future */
  elapsedDays: number;
  avgDaily: number;
  byName: NameTotal[];
  best: DayBucket | null;
  least: DayBucket | null;
}

export function rangeReport(index: Index, start: Date, end: Date, now: Date): RangeReport {
  const days = eachDayOfInterval({ start, end }).map((d) => bucketFor(index, d));
  const today = startOfDay(now);
  const elapsed = days.filter((d) => !isAfter(parseISO(d.date), today));
  const names: Record<string, NameTotal> = {};
  let total = 0;
  let count = 0;
  for (const d of days) {
    total += d.total;
    count += d.count;
    for (const n of Object.values(d.names)) {
      const t = (names[n.key] ??= { key: n.key, name: n.name, minutes: 0 });
      t.minutes += n.minutes;
    }
  }
  const active = days.filter((d) => d.count > 0);
  const sorted = [...active].sort((a, b) => b.total - a.total);
  return {
    days,
    total,
    count,
    activeDays: active.length,
    elapsedDays: elapsed.length,
    avgDaily: active.length ? total / active.length : 0,
    byName: Object.values(names).sort((a, b) => b.minutes - a.minutes),
    best: sorted[0] ?? null,
    least: sorted.length > 1 ? sorted[sorted.length - 1] : null,
  };
}

export interface Comparison {
  key: string;
  name: string;
  current: number;
  previous: number;
  /** percentage change; Infinity when previous was 0 */
  change: number;
}

export function compare(cur: NameTotal[], prev: NameTotal[]): Comparison[] {
  const map = new Map<string, Comparison>();
  for (const c of cur) map.set(c.key, { key: c.key, name: c.name, current: c.minutes, previous: 0, change: Infinity });
  for (const p of prev) {
    const e = map.get(p.key);
    if (e) e.previous = p.minutes;
    else map.set(p.key, { key: p.key, name: p.name, current: 0, previous: p.minutes, change: -100 });
  }
  for (const c of map.values()) c.change = pctChange(c.current, c.previous);
  return [...map.values()].sort((a, b) => b.current + b.previous - (a.current + a.previous));
}

export function pctChange(cur: number, prev: number) {
  if (prev === 0) return cur === 0 ? 0 : Infinity;
  return ((cur - prev) / prev) * 100;
}

/**
 * Tracking completion level of a day — describes how complete the record is,
 * never a judgement of the day itself.
 */
export function trackingLevel(b: DayBucket): 0 | 1 | 2 | 3 | 4 {
  if (!b.count) return 0;
  const r = b.total / b.dayMinutes;
  if (r >= 0.85) return 4;
  if (r >= 0.65) return 3;
  if (r >= 0.4) return 2;
  return 1;
}

export const LEVEL_META = [
  { label: "No records", color: "#26262a" },
  { label: "Low", color: "#c2453f" },
  { label: "Moderate", color: "#d6a31c" },
  { label: "Good", color: "#7cc576" },
  { label: "High", color: "#2f9e5a" },
] as const;

/** Goal-associated minutes over a set of days. */
export function goalMinutes(index: Index, goal: Goal, days: Date[]) {
  const keys = new Set(goal.linkedNames.map(normName));
  if (!keys.size) return 0;
  let m = 0;
  for (const d of days) {
    const b = index.get(dayKey(d));
    if (!b) continue;
    for (const k of keys) m += b.names[k]?.minutes ?? 0;
  }
  return m;
}

export function goalDayMinutes(index: Index, goal: Goal, d: Date) {
  return goalMinutes(index, goal, [d]);
}

export function streaks(index: Index, now: Date) {
  const keys = [...index.values()].filter((b) => b.count > 0).map((b) => b.date).sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of keys) {
    if (prev && dayKey(addDays(parseISO(prev), 1)) === k) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
    prev = k;
  }
  let current = 0;
  let cursor = startOfDay(now);
  if (!index.get(dayKey(cursor))?.count) cursor = addDays(cursor, -1);
  while (index.get(dayKey(cursor))?.count) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  return { longest, current };
}

/** Data-driven monthly insights. Each one is a plain statement of recorded fact. */
export function monthlyInsights(index: Index, month: Date, now: Date): string[] {
  const out: string[] = [];
  const ms = startOfMonth(month);
  const me = endOfMonth(month);
  const cur = rangeReport(index, ms, me, now);
  if (!cur.activeDays) return out;
  const top = cur.byName[0];
  const monthName = format(ms, "MMMM");

  if (top) {
    const mid = addDays(ms, 14);
    const a = rangeReport(index, ms, mid, now).byName.find((n) => n.key === top.key)?.minutes ?? 0;
    const b = rangeReport(index, addDays(mid, 1), me, now).byName.find((n) => n.key === top.key)?.minutes ?? 0;
    if (a !== b && a + b > 0) {
      out.push(
        `You recorded more ${top.name} time during the ${b > a ? "second" : "first"} half of ${monthName} (${Math.round(Math.max(a, b) / 60)}h vs ${Math.round(Math.min(a, b) / 60)}h).`
      );
    }
  }

  const pm = startOfMonth(addDays(ms, -1));
  const prev = rangeReport(index, pm, endOfMonth(pm), now);
  if (prev.activeDays) {
    const cmp = compare(cur.byName, prev.byName).filter((c) => c.current && c.previous);
    const biggest = cmp.sort((x, y) => Math.abs(y.change) - Math.abs(x.change))[0];
    if (biggest) {
      out.push(
        `Your ${biggest.name} time ${biggest.change >= 0 ? "increased" : "decreased"} ${Math.abs(biggest.change).toFixed(0)}% compared to ${format(pm, "MMMM")}.`
      );
    }
    const diff = pctChange(cur.total, prev.total);
    if (isFinite(diff)) {
      out.push(`Total recorded time is ${diff >= 0 ? "up" : "down"} ${Math.abs(diff).toFixed(0)}% on ${format(pm, "MMMM")}.`);
    }
  }

  const weekday: { sum: number; n: number }[] = Array.from({ length: 7 }, () => ({ sum: 0, n: 0 }));
  for (const d of cur.days) {
    const dt = parseISO(d.date);
    if (isAfter(dt, now)) continue;
    const w = weekday[getDay(dt)];
    w.sum += d.total / d.dayMinutes;
    w.n += 1;
  }
  const bestW = weekday
    .map((w, i) => ({ i, avg: w.n ? w.sum / w.n : 0 }))
    .sort((a, b) => b.avg - a.avg)[0];
  if (bestW && bestW.avg > 0) {
    const name = format(addDays(new Date(2024, 0, 7), bestW.i), "EEEE");
    out.push(`${name} was your most consistently tracked day of the week (${Math.round(bestW.avg * 100)}% of the day recorded on average).`);
  }

  const consistent = cur.byName
    .map((n) => ({ n, days: cur.days.filter((d) => d.names[n.key]).length }))
    .sort((a, b) => b.days - a.days)[0];
  if (consistent && consistent.days > 1) {
    out.push(`${consistent.n.name} appears on ${consistent.days} different days — your most frequently recorded activity.`);
  }
  return out;
}

/** Most consistent activity = recorded on the most distinct days. */
export function mostConsistent(r: RangeReport) {
  let best: { name: string; days: number } | null = null;
  for (const n of r.byName) {
    const days = r.days.filter((d) => d.names[n.key]).length;
    if (!best || days > best.days) best = { name: n.name, days };
  }
  return best;
}

export function overlapping(activities: Activity[], start: Date, end: Date, excludeId?: string) {
  return activities.filter((a) => {
    if (a.id === excludeId) return false;
    const s = parseISO(a.start);
    const e = parseISO(a.end);
    return s < end && e > start;
  });
}

/**
 * Untracked minutes of a day. For today only the elapsed part of the day counts —
 * hours that haven't happened yet are not "untracked".
 */
export function untrackedMinutes(b: DayBucket, day: Date, now: Date) {
  const ds = startOfDay(day);
  const de = addDays(ds, 1);
  if (now >= de) return Math.max(0, b.dayMinutes - b.total);
  if (now <= ds) return 0;
  return Math.max(0, differenceInMinutes(now, ds) - b.total);
}
