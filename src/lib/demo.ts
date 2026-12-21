import { addDays, addMinutes, addMonths, format, startOfDay } from "date-fns";
import type { Activity, Goal } from "./types";
import { uid } from "./format";

/** Deterministic PRNG so the demo looks the same every time it is loaded. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Example data for exploring the app. It is opt-in, clearly labelled, and can be
 * cleared in Settings — LIFELOG never pre-fills a user's own workspace.
 */
export function makeDemo(now: Date): { activities: Activity[]; goals: Goal[] } {
  const r = rng(20261220);
  const activities: Activity[] = [];
  const today = startOfDay(now);
  const DAYS = 400;

  const push = (title: string, start: Date, minutes: number) => {
    const end = addMinutes(start, minutes);
    if (end > now) return;
    const iso = start.toISOString();
    activities.push({ id: uid(), title, start: iso, end: end.toISOString(), createdAt: iso, updatedAt: iso });
  };

  for (let i = DAYS; i >= 0; i--) {
    const day = addDays(today, -i);
    const roll = r();
    if (roll < 0.07 && i > 0) continue; // a few days without any records
    const partial = roll < 0.25;
    const dow = day.getDay();
    const weekend = dow === 0 || dow === 6;
    const phase = (DAYS - i) / DAYS; // habits evolve over the year
    const at = (h: number, m = 0) => addMinutes(day, h * 60 + m);

    // sleep from 23:00-ish into the next morning
    const wake = 6 * 60 + Math.round(r() * 60);
    if (i < DAYS) push("Sleep", addMinutes(day, -60 + Math.round(r() * 30)), wake + 60 - Math.round(r() * 20));

    if (r() < 0.55 + phase * 0.3) push("Exercise", at(0, wake + 10), 45 + Math.round(r() * 30));
    push("Breakfast", at(7, 45), 30);
    if (!weekend) {
      push("DSA Practice", at(8, 30), Math.round((90 + phase * 60 + r() * 60) / 15) * 15);
      if (!partial) push("Project Development", at(11, 0), 120 + Math.round(r() * 4) * 15);
      push("Lunch", at(13, 15), 45);
      if (!partial) push("DSA Practice", at(14, 15), 60 + Math.round(r() * 6) * 15);
      if (r() < 0.6 && !partial) push("Japanese", at(17, 0), 45 + Math.round(r() * 3) * 15);
    } else {
      push("Friends & Family", at(11, 0), 180 + Math.round(r() * 4) * 30);
      push("Lunch", at(14, 15), 60);
      if (r() < 0.5) push("Reading", at(16, 0), 90);
      if (r() < 0.4) push("Run", at(18, 0), 40 + Math.round(r() * 20));
    }
    if (!partial) {
      push("Dinner", at(19, 30), 45);
      push(r() < 0.5 ? "Reading" : "Personal Time", at(20, 30), 60 + Math.round(r() * 4) * 15);
    }
  }

  const d = (n: number) => format(addDays(today, n), "yyyy-MM-dd");
  const base = { createdAt: new Date().toISOString(), completedAt: null };
  const goals: Goal[] = [
    {
      ...base,
      id: uid(),
      title: "Master Data Structures and Algorithms",
      description: "Complete DSA preparation and solve programming problems consistently.",
      startDate: d(-45),
      endDate: format(addMonths(addDays(today, -45), 3), "yyyy-MM-dd"),
      durationLabel: "3 months",
      status: "active",
      linkedNames: ["DSA Practice"],
      progress: 45,
      milestones: [
        { id: uid(), title: "Arrays, strings & hashing", completed: true, completedAt: addDays(today, -30).toISOString() },
        { id: uid(), title: "Trees & graphs", completed: true, completedAt: addDays(today, -8).toISOString() },
        { id: uid(), title: "Dynamic programming", completed: false, completedAt: null },
        { id: uid(), title: "Two mock interviews", completed: false, completedAt: null },
      ],
    },
    {
      ...base,
      id: uid(),
      title: "Getting a Job",
      description: "Apply, interview and land a software role.",
      startDate: d(-20),
      endDate: format(addMonths(addDays(today, -20), 6), "yyyy-MM-dd"),
      durationLabel: "6 months",
      status: "active",
      linkedNames: ["DSA Practice", "Project Development"],
      progress: 20,
      milestones: [
        { id: uid(), title: "Resume rewritten", completed: true, completedAt: addDays(today, -12).toISOString() },
        { id: uid(), title: "20 applications sent", completed: false, completedAt: null },
      ],
    },
    {
      ...base,
      id: uid(),
      title: "Learning Japanese",
      description: "Reach JLPT N5 level.",
      startDate: d(-160),
      endDate: d(-160 + 182),
      durationLabel: "26 weeks",
      status: "paused",
      linkedNames: ["Japanese"],
      progress: 55,
      milestones: [],
    },
    {
      ...base,
      id: uid(),
      title: "Ship my portfolio site",
      description: "",
      startDate: d(-300),
      endDate: d(-300 + 60),
      durationLabel: "2 months",
      status: "completed",
      completedAt: addDays(today, -244).toISOString(),
      linkedNames: ["Project Development"],
      progress: 100,
      milestones: [],
    },
    {
      ...base,
      id: uid(),
      title: "Run a half marathon",
      description: "Train for the spring race.",
      startDate: d(12),
      endDate: format(addMonths(addDays(today, 12), 4), "yyyy-MM-dd"),
      durationLabel: "4 months",
      status: "active",
      linkedNames: ["Run"],
      progress: 0,
      milestones: [],
    },
  ];
  return { activities, goals };
}
