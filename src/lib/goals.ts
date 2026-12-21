import { differenceInCalendarDays, isAfter, parseISO, startOfDay } from "date-fns";
import type { Goal } from "./types";

export type GoalView = "active" | "upcoming" | "paused" | "completed" | "abandoned";

export function goalView(g: Goal, now: Date): GoalView {
  if (g.status === "active" && isAfter(parseISO(g.startDate), startOfDay(now))) return "upcoming";
  return g.status;
}

export function goalTimeline(g: Goal, now: Date) {
  const start = parseISO(g.startDate);
  const end = parseISO(g.endDate);
  const total = Math.max(1, differenceInCalendarDays(end, start));
  const elapsed = Math.min(total, Math.max(0, differenceInCalendarDays(startOfDay(now), start) + 1));
  return { start, end, total, elapsed, remaining: Math.max(0, total - elapsed), timePct: (elapsed / total) * 100 };
}

export const VIEW_META: Record<GoalView, { label: string; dot: string }> = {
  active: { label: "Active", dot: "#9be7c4" },
  upcoming: { label: "Upcoming", dot: "#338ced" },
  paused: { label: "Paused", dot: "#d6a31c" },
  completed: { label: "Completed", dot: "#edeae3" },
  abandoned: { label: "Abandoned", dot: "#5f5d58" },
};
