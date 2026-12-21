import { z } from "zod";

const DAY_MS = 24 * 60 * 60 * 1000;

export const id = z.string().regex(/^[\w-]{8,64}$/);
const timestamp = z.iso.datetime({ offset: true }).transform((s) => new Date(s));
const date = z.iso.date().transform((s) => new Date(s));
const title = (max: number) => z.string().trim().min(1).max(max);

const span = <T extends { start: Date; end: Date }>(a: T) => a.end > a.start && +a.end - +a.start <= DAY_MS;
const SPAN_MESSAGE = "An activity must end after it starts and last at most 24 hours.";

export const activityInput = z.object({ id, title: title(80), start: timestamp, end: timestamp }).refine(span, SPAN_MESSAGE);

const goalFields = z.object({
  title: title(100),
  description: z.string().trim().max(400),
  startDate: date,
  endDate: date,
  durationLabel: z.string().max(40),
  linkedNames: z.array(title(80)).max(100),
  progress: z.number().int().min(0).max(100),
  status: z.enum(["active", "paused", "completed", "abandoned"]),
});
const ordered = (g: { startDate: Date; endDate: Date }) => g.endDate > g.startDate;

export const goalInput = goalFields.omit({ progress: true, status: true }).extend({ id }).refine(ordered, "A goal must end after it starts.");
export const goalPatch = goalFields.partial().refine(
  // dates only change together, so their order can always be checked
  ({ startDate, endDate }) => (startDate && endDate ? endDate > startDate : !startDate && !endDate),
  "A goal must end after it starts."
);
export const milestoneInput = z.object({ id, title: title(200) });
export const prefsInput = z.object({ weekStartsOn: z.union([z.literal(0), z.literal(1)]), timeFormat: z.enum(["24h", "12h"]) });
export const nameInput = title(80);

/** Whole-log payload: JSON import, example data, and records saved in the browser before accounts existed. */
export const logInput = z.object({
  activities: z
    .array(z.object({ id, title: title(80), start: timestamp, end: timestamp, createdAt: timestamp.optional() }).refine(span, SPAN_MESSAGE))
    .max(50_000),
  goals: z
    .array(
      goalFields
        .extend({
          id,
          createdAt: timestamp.optional(),
          completedAt: timestamp.nullish(),
          milestones: z.array(z.object({ id, title: title(200), completed: z.boolean(), completedAt: timestamp.nullish() })).max(200),
        })
        .refine(ordered, "A goal must end after it starts.")
    )
    .max(1_000),
  prefs: prefsInput.optional(),
});
export type LogInput = z.output<typeof logInput>;
