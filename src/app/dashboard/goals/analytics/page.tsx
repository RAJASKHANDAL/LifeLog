"use client";

import Link from "next/link";
import { addDays, eachDayOfInterval, isAfter } from "date-fns";
import { Empty, PageHeader, Reveal, Section, Stat } from "@/components/ui";
import { MinutesBars } from "@/components/charts";
import { goalDayMinutes } from "@/lib/analytics";
import { fmtDur } from "@/lib/format";
import { goalTimeline, goalView, VIEW_META } from "@/lib/goals";
import { useIndex, useNow } from "@/hooks/useLifelogData";
import { useLifelog } from "@/store/lifelog";

export default function GoalAnalytics() {
  const now = useNow();
  const index = useIndex();
  const goals = useLifelog((s) => s.goals);

  const rows = goals.map((g) => {
    const t = goalTimeline(g, now);
    const days = eachDayOfInterval({ start: t.start, end: addDays(t.end, -1) }).filter((d) => !isAfter(d, now));
    const per = days.map((d) => goalDayMinutes(index, g, d));
    const total = per.reduce((s, m) => s + m, 0);
    const tracked = per.filter((m) => m > 0).length;
    return { g, t, view: goalView(g, now), total, tracked, elapsed: days.length, avg: tracked ? total / tracked : 0 };
  });
  const by = (v: string) => rows.filter((r) => r.view === v).length;

  return (
    <Reveal>
      <PageHeader eyebrow="Goal progress analytics" title={<>How your <em className="text-ember">goals</em> are evolving</>} />
      {goals.length === 0 ? (
        <Empty title="No goals yet">
          <Link href="/dashboard/goals" className="text-ember">Create a goal</Link> to see analytics here.
        </Empty>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-5 lg:grid-cols-5">
            <Stat label="Goals created" value={goals.length} accent />
            <Stat label="Active" value={by("active")} />
            <Stat label="Upcoming / paused" value={`${by("upcoming")} / ${by("paused")}`} />
            <Stat label="Completed" value={by("completed")} />
            <Stat label="Abandoned" value={by("abandoned")} />
          </div>

          <Section title="Total time associated with each goal" eyebrow="Linked activities, within each goal's period" className="mb-5">
            <MinutesBars data={rows.map((r) => ({ label: r.g.title.length > 14 ? r.g.title.slice(0, 13) + "…" : r.g.title, title: r.g.title, minutes: r.total }))} color="#ff6a3d" label="Goal time" />
          </Section>

          <Section title="Goal comparison" eyebrow="Time recorded vs. your own progress assessment">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[13px]">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="pb-3 font-normal">Goal</th>
                    <th className="pb-3 font-normal">Status</th>
                    <th className="pb-3 text-right font-normal">Day</th>
                    <th className="pb-3 text-right font-normal">Days tracked</th>
                    <th className="pb-3 text-right font-normal">Total time</th>
                    <th className="pb-3 text-right font-normal">Avg / tracked day</th>
                    <th className="pb-3 pl-6 font-normal">Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ g, t, view, total, tracked, elapsed, avg }) => (
                    <tr key={g.id} className="border-t border-line">
                      <td className="py-3 pr-4">
                        <Link href={`/dashboard/goals/${g.id}`} className="hover:text-ember">{g.title}</Link>
                      </td>
                      <td className="py-3">
                        <span className="flex items-center gap-2 text-muted">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: VIEW_META[view].dot }} />
                          {VIEW_META[view].label}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono text-muted">{t.elapsed}/{t.total}</td>
                      <td className="py-3 text-right font-mono">{g.linkedNames.length ? `${tracked}/${elapsed}` : "—"}</td>
                      <td className="py-3 text-right font-mono">{g.linkedNames.length ? fmtDur(total) : "—"}</td>
                      <td className="py-3 text-right font-mono text-muted">{g.linkedNames.length ? fmtDur(avg, { zero: "—" }) : "—"}</td>
                      <td className="py-3 pl-6">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-28 rounded-full bg-white/5">
                            <div className="h-full rounded-full bg-ember" style={{ width: `${g.progress}%` }} />
                          </div>
                          <span className="font-mono text-[12px]">{g.progress}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </Reveal>
  );
}
