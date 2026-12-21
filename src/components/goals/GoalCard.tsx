"use client";

import Link from "next/link";
import { eachDayOfInterval, format, min as minDate } from "date-fns";
import { ArrowUpRight } from "lucide-react";
import { goalMinutes, type Index } from "@/lib/analytics";
import { fmtDur } from "@/lib/format";
import { goalTimeline, goalView, VIEW_META } from "@/lib/goals";
import type { Goal } from "@/lib/types";

export function GoalCard({ goal, index, now }: { goal: Goal; index: Index; now: Date }) {
  const view = goalView(goal, now);
  const t = goalTimeline(goal, now);
  const lastDay = minDate([now, t.end]);
  const minutes = t.elapsed > 0 && lastDay >= t.start ? goalMinutes(index, goal, eachDayOfInterval({ start: t.start, end: lastDay })) : 0;
  const done = goal.milestones.filter((m) => m.completed).length;
  return (
    <Link
      href={`/dashboard/goals/${goal.id}`}
      data-reveal
      className="card group relative flex flex-col overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1 hover:border-line-2"
    >
      <div className="mb-6 flex items-center justify-between">
        <span className="flex items-center gap-2 text-[12px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: VIEW_META[view].dot }} />
          {VIEW_META[view].label}
        </span>
        <ArrowUpRight size={16} className="text-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-paper" />
      </div>
      <h3 className="serif mb-1 text-[28px] leading-[1.05]">{goal.title}</h3>
      <p className="mb-6 line-clamp-2 text-[13px] text-muted">{goal.description || " "}</p>

      <div className="mt-auto space-y-3">
        <div className="flex justify-between font-mono text-[11px] text-faint">
          <span>{format(t.start, "d MMM yy")}</span>
          <span>
            Day {t.elapsed} / {t.total}
          </span>
          <span>{format(t.end, "d MMM yy")}</span>
        </div>
        <div className="relative h-1.5 rounded-full bg-white/5">
          <div className="absolute inset-y-0 left-0 rounded-full bg-paper/25" style={{ width: `${t.timePct}%` }} />
          <div className="absolute inset-y-0 left-0 rounded-full bg-ember" style={{ width: `${goal.progress}%` }} />
        </div>
        <div className="flex justify-between text-[12px]">
          <span className="text-muted">
            <span className="text-paper">{goal.progress}%</span> progress
          </span>
          <span className="text-muted">
            {goal.linkedNames.length ? <><span className="text-paper">{fmtDur(minutes)}</span> recorded</> : "No linked activities"}
          </span>
        </div>
        {goal.milestones.length > 0 && (
          <div className="text-[12px] text-faint">
            {done}/{goal.milestones.length} milestones
          </div>
        )}
      </div>
    </Link>
  );
}
