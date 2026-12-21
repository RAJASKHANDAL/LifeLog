"use client";

import Link from "next/link";
import { addDays, format, isToday } from "date-fns";
import { PageHeader, Reveal, Section, Stat, Empty } from "@/components/ui";
import { DateNav } from "@/components/DateNav";
import { Donut } from "@/components/charts";
import { DayStrip } from "@/components/tracker/DayTimeline";
import { bucketFor, goalDayMinutes, untrackedMinutes } from "@/lib/analytics";
import { fmtDur } from "@/lib/format";
import { goalView } from "@/lib/goals";
import { useColors, useIndex, useNow } from "@/hooks/useLifelogData";
import { useDateParam } from "@/hooks/useDateParam";
import { useLifelog } from "@/store/lifelog";

export default function DailyReport() {
  const now = useNow();
  const [day, setDay] = useDateParam(now);
  const index = useIndex();
  const color = useColors();
  const goals = useLifelog((s) => s.goals);
  const b = bucketFor(index, day);
  const names = Object.values(b.names).sort((x, y) => y.minutes - x.minutes);
  const pct = Math.round((b.total / b.dayMinutes) * 100);
  const untracked = untrackedMinutes(b, day, now);
  const active = goals.filter((g) => goalView(g, now) === "active");

  return (
    <Reveal>
      <PageHeader eyebrow="Daily report card" title={<>Daily Report <em className="text-muted">— {format(day, "d MMMM yyyy")}</em></>}>
        <DateNav
          label={format(day, "EEE, d MMM yyyy")}
          onPrev={() => setDay(addDays(day, -1))}
          onNext={() => setDay(addDays(day, 1))}
          onToday={isToday(day) ? undefined : () => setDay(now)}
        />
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label="Total tracked time" value={fmtDur(b.total)} sub={`${pct}% of the day recorded`} accent />
        <Stat label="Number of activities" value={b.count} />
        <Stat label="Most time spent on" value={<span className="text-2xl">{names[0]?.name ?? "—"}</span>} sub={names[0] ? fmtDur(names[0].minutes) : undefined} />
        <Stat label="Untracked time" value={<span className="text-muted">{fmtDur(untracked)}</span>} sub={isToday(day) ? "So far today — not assumed wasted" : "Not recorded — not assumed wasted"} />
      </div>

      <Section title="Your day at a glance" eyebrow="24-hour strip" className="mb-5">
        <DayStrip day={day} now={now} height={52} />
      </Section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Section title="Daily activity distribution" eyebrow="Time per uniquely named activity">
          {names.length ? (
            <Donut
              items={names}
              untracked={untracked}
              colorOf={color}
              center={
                <div>
                  <div className="serif text-3xl">{fmtDur(b.total)}</div>
                  <div className="text-[11px] text-faint">tracked</div>
                </div>
              }
            />
          ) : (
            <Empty title="No records for this day">
              <Link href={`/dashboard/tracker?date=${format(day, "yyyy-MM-dd")}`} className="text-ember underline-offset-4 hover:underline">
                Open the tracker
              </Link>{" "}
              to write down what you did.
            </Empty>
          )}
        </Section>

        <div className="space-y-6">
          <Section title="Tracking completion" eyebrow="Metric 1 · how much of the day is recorded">
            <div className="flex items-end justify-between">
              <div className="serif text-6xl leading-none">{pct}<span className="text-3xl text-muted">%</span></div>
              <div className="text-right text-[12px] text-muted">
                {fmtDur(b.total)} of {fmtDur(b.dayMinutes)}
              </div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/5">
              <div className="h-full rounded-full bg-paper" style={{ width: `${pct}%` }} />
            </div>
          </Section>

          <Section title="Goal progress" eyebrow="Metric 2 · time towards your own goals">
            {active.length === 0 ? (
              <p className="text-sm text-muted">No active goals.</p>
            ) : (
              <ul className="space-y-4">
                {active.map((g) => {
                  const m = goalDayMinutes(index, g, day);
                  return (
                    <li key={g.id}>
                      <div className="flex items-baseline justify-between gap-3 text-[13px]">
                        <Link href={`/dashboard/goals/${g.id}`} className="truncate hover:text-ember">
                          {g.title}
                        </Link>
                        <span className="shrink-0 font-mono text-muted">
                          {g.linkedNames.length ? fmtDur(m, { zero: "0m" }) : "no linked activities"}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-faint">
                        <div className="h-1 flex-1 rounded-full bg-white/5">
                          <div className="h-full rounded-full bg-ember" style={{ width: `${g.progress}%` }} />
                        </div>
                        <span className="font-mono">{g.progress}% self-assessed</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-4 text-[12px] text-faint">Recorded time and achievement are kept separate on purpose.</p>
          </Section>
        </div>
      </div>
    </Reveal>
  );
}
