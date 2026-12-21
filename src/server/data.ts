import "server-only";
import type { Activity, Goal, Prefs, Profile } from "@/lib/types";
import { db } from "./db";

export interface Snapshot {
  profile: Profile;
  prefs: Prefs;
  activities: Activity[];
  goals: Goal[];
}

const day = (d: Date) => d.toISOString().slice(0, 10);

/** Everything the signed-in user owns, in the shape the app works with. */
export async function loadSnapshot(userId: string): Promise<Snapshot | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      preferences: true,
      activities: { orderBy: { start: "asc" } },
      goals: { orderBy: { createdAt: "asc" }, include: { milestones: { orderBy: { position: "asc" } } } },
    },
  });
  if (!user) return null;
  return {
    profile: { name: user.name, email: user.email, createdAt: user.createdAt.toISOString() },
    prefs: {
      weekStartsOn: user.preferences?.weekStartsOn === 0 ? 0 : 1,
      timeFormat: user.preferences?.timeFormat === "12h" ? "12h" : "24h",
    },
    activities: user.activities.map((a) => ({
      id: a.id,
      title: a.title,
      start: a.start.toISOString(),
      end: a.end.toISOString(),
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    })),
    goals: user.goals.map((g) => ({
      id: g.id,
      title: g.title,
      description: g.description,
      startDate: day(g.startDate),
      endDate: day(g.endDate),
      durationLabel: g.durationLabel,
      status: g.status,
      progress: g.progress,
      linkedNames: g.linkedNames,
      createdAt: g.createdAt.toISOString(),
      completedAt: g.completedAt?.toISOString() ?? null,
      milestones: g.milestones.map((m) => ({
        id: m.id,
        title: m.title,
        completed: m.completed,
        completedAt: m.completedAt?.toISOString() ?? null,
      })),
    })),
  };
}
