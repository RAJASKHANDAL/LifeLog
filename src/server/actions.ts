"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { auth, signIn } from "./auth";
import { loadSnapshot, type Snapshot } from "./data";
import { db } from "./db";
import { activityInput, goalInput, goalPatch, id as idSchema, logInput, milestoneInput, nameInput, prefsInput, type LogInput } from "./validation";

// Server actions are public endpoints, so each one identifies the user from the
// session and scopes every query to that user. Client input is never trusted.

export type Result<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: "signed-out" | "invalid" | "overlap" | "missing" | "failed"; message: string };

class ActionError extends Error {
  constructor(
    readonly code: "overlap" | "missing",
    message: string
  ) {
    super(message);
  }
}
const missing = () => new ActionError("missing", "That item no longer exists. It may have been removed on another device.");

async function run<T>(fn: (userId: string) => Promise<T>): Promise<Result<T>> {
  const userId = (await auth())?.userId;
  if (!userId) return { ok: false, code: "signed-out", message: "Your session has ended. Please sign in again." };
  try {
    return { ok: true, data: await fn(userId) };
  } catch (e) {
    if (e instanceof ActionError) return { ok: false, code: e.code, message: e.message };
    if (e instanceof z.ZodError) return { ok: false, code: "invalid", message: e.issues[0]?.message ?? "Invalid data." };
    console.error("[lifelog] action failed", e);
    return { ok: false, code: "failed", message: "The server couldn't save that change." };
  }
}

export async function signInWithGoogle() {
  await signIn("google", { redirectTo: "/dashboard" });
}

export async function fetchSnapshot(): Promise<Result<Snapshot>> {
  return run(async (userId) => {
    const s = await loadSnapshot(userId);
    if (!s) throw missing();
    return s;
  });
}

/* ── Activities ─────────────────────────────────────────────── */

async function assertNoOverlap(userId: string, a: { id: string; start: Date; end: Date }) {
  const clash = await db.activity.findFirst({
    where: { userId, id: { not: a.id }, start: { lt: a.end }, end: { gt: a.start } },
    select: { title: true },
  });
  if (clash) throw new ActionError("overlap", `Not saved: it overlaps "${clash.title}".`);
}

export async function createActivity(input: unknown, allowOverlap: boolean): Promise<Result> {
  return run(async (userId) => {
    const a = activityInput.parse(input);
    if (allowOverlap !== true) await assertNoOverlap(userId, a);
    await db.activity.create({ data: { ...a, userId } });
  });
}

export async function editActivity(input: unknown, allowOverlap: boolean): Promise<Result> {
  return run(async (userId) => {
    const { id, ...a } = activityInput.parse(input);
    if (allowOverlap !== true) await assertNoOverlap(userId, { id, ...a });
    const { count } = await db.activity.updateMany({ where: { id, userId }, data: { ...a, updatedAt: new Date() } });
    if (!count) throw missing();
  });
}

export async function removeActivity(id: string): Promise<Result> {
  return run(async (userId) => {
    await db.activity.deleteMany({ where: { id: idSchema.parse(id), userId } });
  });
}

/* ── Goals ──────────────────────────────────────────────────── */

export async function createGoal(input: unknown): Promise<Result> {
  return run(async (userId) => {
    await db.goal.create({ data: { ...goalInput.parse(input), userId } });
  });
}

export async function editGoal(id: string, patch: unknown): Promise<Result> {
  return run(async (userId) => {
    const data = goalPatch.parse(patch);
    const { count } = await db.goal.updateMany({
      where: { id: idSchema.parse(id), userId },
      data: { ...data, ...(data.status && { completedAt: data.status === "completed" ? new Date() : null }) },
    });
    if (!count) throw missing();
  });
}

export async function removeGoal(id: string): Promise<Result> {
  return run(async (userId) => {
    await db.goal.deleteMany({ where: { id: idSchema.parse(id), userId } });
  });
}

export async function createMilestone(goalId: string, input: unknown): Promise<Result> {
  return run(async (userId) => {
    const m = milestoneInput.parse(input);
    const goal = await db.goal.findFirst({ where: { id: idSchema.parse(goalId), userId }, select: { id: true } });
    if (!goal) throw missing();
    await db.goalMilestone.create({ data: { ...m, goalId: goal.id } });
  });
}

export async function setMilestone(id: string, completed: boolean): Promise<Result> {
  return run(async (userId) => {
    const done = z.boolean().parse(completed);
    const { count } = await db.goalMilestone.updateMany({
      where: { id: idSchema.parse(id), goal: { userId } },
      data: { completed: done, completedAt: done ? new Date() : null },
    });
    if (!count) throw missing();
  });
}

export async function removeMilestone(id: string): Promise<Result> {
  return run(async (userId) => {
    await db.goalMilestone.deleteMany({ where: { id: idSchema.parse(id), goal: { userId } } });
  });
}

/* ── Profile & preferences ──────────────────────────────────── */

export async function saveName(name: string): Promise<Result> {
  return run(async (userId) => {
    await db.user.update({ where: { id: userId }, data: { name: nameInput.parse(name) } });
  });
}

export async function savePrefs(input: unknown): Promise<Result> {
  return run(async (userId) => {
    const p = prefsInput.parse(input);
    await db.userPreferences.upsert({ where: { userId }, update: p, create: { ...p, userId } });
  });
}

/* ── Whole log ──────────────────────────────────────────────── */

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];
const CHUNK = 1000;
const TX = { timeout: 60_000, maxWait: 10_000 };

/** Existing ids are skipped, so repeating an interrupted import never duplicates records. */
async function insertLog(tx: Tx, userId: string, log: LogInput) {
  for (let i = 0; i < log.activities.length; i += CHUNK) {
    await tx.activity.createMany({ data: log.activities.slice(i, i + CHUNK).map((a) => ({ ...a, userId })), skipDuplicates: true });
  }
  await tx.goal.createMany({
    data: log.goals.map((g) => ({
      id: g.id,
      userId,
      title: g.title,
      description: g.description,
      startDate: g.startDate,
      endDate: g.endDate,
      durationLabel: g.durationLabel,
      status: g.status,
      progress: g.progress,
      linkedNames: g.linkedNames,
      createdAt: g.createdAt,
      completedAt: g.completedAt,
    })),
    skipDuplicates: true,
  });
  // only attach milestones to goals this user really owns
  const owned = new Set(
    (await tx.goal.findMany({ where: { userId, id: { in: log.goals.map((g) => g.id) } }, select: { id: true } })).map((g) => g.id)
  );
  await tx.goalMilestone.createMany({
    data: log.goals.filter((g) => owned.has(g.id)).flatMap((g) => g.milestones.map((m) => ({ ...m, goalId: g.id }))),
    skipDuplicates: true,
  });
}

const wipe = async (tx: Tx, userId: string) => {
  await tx.activity.deleteMany({ where: { userId } });
  await tx.goal.deleteMany({ where: { userId } });
};

/** Replaces the user's log in one transaction: it either fully succeeds or changes nothing. */
export async function replaceLog(input: unknown): Promise<Result<Snapshot>> {
  return run(async (userId) => {
    const log = logInput.parse(input);
    // fresh ids, so a file exported from another account can't collide with its records
    log.activities.forEach((a) => (a.id = randomUUID()));
    log.goals.forEach((g) => {
      g.id = randomUUID();
      g.milestones.forEach((m) => (m.id = randomUUID()));
    });
    await db.$transaction(async (tx) => {
      await wipe(tx, userId);
      await insertLog(tx, userId, log);
      if (log.prefs) await tx.userPreferences.upsert({ where: { userId }, update: log.prefs, create: { ...log.prefs, userId } });
    }, TX);
    return (await loadSnapshot(userId))!;
  });
}

/** Adds records to the log without touching what is already there. */
export async function mergeLog(input: unknown): Promise<Result<Snapshot>> {
  return run(async (userId) => {
    const log = logInput.parse(input);
    await db.$transaction((tx) => insertLog(tx, userId, log), TX);
    return (await loadSnapshot(userId))!;
  });
}

export async function clearLog(): Promise<Result> {
  return run(async (userId) => {
    await db.$transaction((tx) => wipe(tx, userId), TX);
  });
}
