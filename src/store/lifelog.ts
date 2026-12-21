"use client";

import { create } from "zustand";
import type { Activity, Goal, GoalStatus, Milestone, Prefs, Profile } from "@/lib/types";
import { uid } from "@/lib/format";
import { makeDemo } from "@/lib/demo";
import * as server from "@/server/actions";
import type { Result } from "@/server/actions";
import type { Snapshot } from "@/server/data";

type Log = { activities: Activity[]; goals: Goal[]; prefs?: Prefs };
type Span = { title: string; start: Date; end: Date };

interface State {
  profile: Profile | null;
  prefs: Prefs;
  activities: Activity[];
  goals: Goal[];
  /** Changes not yet confirmed by the server. */
  pending: number;
  /** Shown to the user when a change could not be saved. */
  syncError: string | null;
  dismissError: () => void;

  hydrate: (s: Snapshot) => void;
  refresh: () => Promise<void>;

  setName: (name: string) => Promise<boolean>;
  updatePrefs: (p: Partial<Prefs>) => void;

  addActivity: (a: Span, allowOverlap: boolean) => void;
  updateActivity: (id: string, a: Span, allowOverlap: boolean) => void;
  deleteActivity: (id: string) => void;

  addGoal: (g: Omit<Goal, "id" | "createdAt" | "milestones" | "progress" | "completedAt" | "status">) => string;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  /** For the slider: updates at once, saves when the user stops moving it. */
  setGoalProgress: (id: string, progress: number) => void;
  setGoalStatus: (id: string, status: GoalStatus) => void;
  deleteGoal: (id: string) => void;
  addMilestone: (goalId: string, title: string) => void;
  toggleMilestone: (goalId: string, mId: string) => void;
  deleteMilestone: (goalId: string, mId: string) => void;

  loadDemo: () => Promise<boolean>;
  /** Replaces the whole log. */
  importData: (d: Log) => Promise<boolean>;
  /** Adds to the log, keeping what is there. */
  mergeData: (d: Log) => Promise<boolean>;
  clearAll: () => Promise<boolean>;
}

const now = () => new Date().toISOString();
const OFFLINE = "Couldn't reach the server.";

const mapGoal = (goals: Goal[], id: string, fn: (g: Goal) => Goal) => goals.map((g) => (g.id === id ? fn(g) : g));

/**
 * The browser's working copy of the user's log. Changes appear immediately and are
 * then saved by a server action; if saving fails, the server's version is restored.
 */
export const useLifelog = create<State>()((set, get) => {
  // bumped by every change, so a slow refresh can never overwrite something newer
  let version = 0;
  const sliderTimers = new Map<string, ReturnType<typeof setTimeout>>();

  const track = async <T,>(call: () => Promise<Result<T>>): Promise<Result<T>> => {
    set((s) => ({ pending: s.pending + 1 }));
    try {
      return await call();
    } catch {
      return { ok: false, code: "failed", message: OFFLINE };
    } finally {
      set((s) => ({ pending: s.pending - 1 }));
    }
  };

  const load = async (force: boolean) => {
    for (let tries = 0; tries < 5; tries++) {
      const before = version;
      const r = await track(server.fetchSnapshot);
      if (!r.ok) return false;
      if (before === version) {
        set(r.data);
        return true;
      }
      if (!force) return true;
    }
    return false;
  };

  /** Apply a change locally, save it, and roll back to the server's copy if that fails. */
  const save = async (change: (s: State) => Partial<State>, call: () => Promise<Result>) => {
    version++;
    set(change);
    const r = await track(call);
    if (r.ok) return true;
    if (r.code === "signed-out") {
      window.location.reload(); // the dashboard sends signed-out visitors to /start
      return false;
    }
    const restored = await load(true);
    set({
      syncError: restored
        ? `${r.message} Your last change was undone.`
        : `${r.message} Your last change is not saved. Check your connection, then reload the page.`,
    });
    return false;
  };

  /** Whole-log operations wait for the server instead of showing a result early. */
  const replaceWith = async (call: () => Promise<Result<Snapshot>>) => {
    const r = await track(call);
    if (r.ok) {
      version++;
      set(r.data);
      return true;
    }
    if (r.code === "signed-out") window.location.reload();
    set({ syncError: `${r.message} Nothing was changed.` });
    return false;
  };

  const cancelSlider = (id: string) => {
    if (!sliderTimers.has(id)) return;
    clearTimeout(sliderTimers.get(id));
    sliderTimers.delete(id);
    set((s) => ({ pending: s.pending - 1 }));
  };

  return {
    profile: null,
    prefs: { weekStartsOn: 1, timeFormat: "24h" },
    activities: [],
    goals: [],
    pending: 0,
    syncError: null,
    dismissError: () => set({ syncError: null }),

    hydrate: (s) => {
      version++;
      set(s);
    },
    refresh: async () => {
      if (get().pending === 0) await load(false);
    },

    setName: (name) =>
      save(
        (s) => ({ profile: s.profile && { ...s.profile, name } }),
        () => server.saveName(name)
      ),
    updatePrefs: (p) => {
      const prefs = { ...get().prefs, ...p };
      void save(
        () => ({ prefs }),
        () => server.savePrefs(prefs)
      );
    },

    addActivity: ({ title, start, end }, allowOverlap) => {
      const a = { id: uid(), title: title.trim(), start: start.toISOString(), end: end.toISOString() };
      void save(
        (s) => ({ activities: [...s.activities, { ...a, createdAt: now(), updatedAt: now() }] }),
        () => server.createActivity(a, allowOverlap)
      );
    },
    updateActivity: (id, { title, start, end }, allowOverlap) => {
      const a = { id, title: title.trim(), start: start.toISOString(), end: end.toISOString() };
      void save(
        (s) => ({ activities: s.activities.map((x) => (x.id === id ? { ...x, ...a, updatedAt: now() } : x)) }),
        () => server.editActivity(a, allowOverlap)
      );
    },
    deleteActivity: (id) =>
      void save(
        (s) => ({ activities: s.activities.filter((a) => a.id !== id) }),
        () => server.removeActivity(id)
      ),

    addGoal: (g) => {
      const goal = { ...g, id: uid() };
      void save(
        (s) => ({
          goals: [...s.goals, { ...goal, createdAt: now(), status: "active", milestones: [], progress: 0, completedAt: null }],
        }),
        () => server.createGoal(goal)
      );
      return goal.id;
    },
    updateGoal: (id, patch) =>
      void save(
        (s) => ({ goals: mapGoal(s.goals, id, (g) => ({ ...g, ...patch })) }),
        () => server.editGoal(id, patch)
      ),
    setGoalProgress: (id, progress) => {
      cancelSlider(id);
      version++;
      set((s) => ({ goals: mapGoal(s.goals, id, (g) => ({ ...g, progress })), pending: s.pending + 1 }));
      sliderTimers.set(
        id,
        setTimeout(() => {
          cancelSlider(id);
          get().updateGoal(id, { progress });
        }, 500)
      );
    },
    setGoalStatus: (id, status) =>
      void save(
        (s) => ({
          goals: mapGoal(s.goals, id, (g) => ({ ...g, status, completedAt: status === "completed" ? now() : null })),
        }),
        () => server.editGoal(id, { status })
      ),
    deleteGoal: (id) => {
      cancelSlider(id);
      void save(
        (s) => ({ goals: s.goals.filter((g) => g.id !== id) }),
        () => server.removeGoal(id)
      );
    },
    addMilestone: (goalId, title) => {
      const m: Milestone = { id: uid(), title: title.trim(), completed: false, completedAt: null };
      void save(
        (s) => ({ goals: mapGoal(s.goals, goalId, (g) => ({ ...g, milestones: [...g.milestones, m] })) }),
        () => server.createMilestone(goalId, { id: m.id, title: m.title })
      );
    },
    toggleMilestone: (goalId, mId) => {
      const completed = !get()
        .goals.find((g) => g.id === goalId)
        ?.milestones.find((m) => m.id === mId)?.completed;
      void save(
        (s) => ({
          goals: mapGoal(s.goals, goalId, (g) => ({
            ...g,
            milestones: g.milestones.map((m) => (m.id === mId ? { ...m, completed, completedAt: completed ? now() : null } : m)),
          })),
        }),
        () => server.setMilestone(mId, completed)
      );
    },
    deleteMilestone: (goalId, mId) =>
      void save(
        (s) => ({ goals: mapGoal(s.goals, goalId, (g) => ({ ...g, milestones: g.milestones.filter((m) => m.id !== mId) })) }),
        () => server.removeMilestone(mId)
      ),

    loadDemo: () => replaceWith(() => server.replaceLog(makeDemo(new Date()))),
    importData: ({ activities, goals, prefs }) => replaceWith(() => server.replaceLog({ activities, goals, prefs })),
    mergeData: ({ activities, goals }) => replaceWith(() => server.mergeLog({ activities, goals })),
    clearAll: () =>
      save(
        () => ({ activities: [], goals: [] }),
        () => server.clearLog()
      ),
  };
});
