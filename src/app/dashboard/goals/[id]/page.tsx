"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { addDays, eachDayOfInterval, eachWeekOfInterval, endOfWeek, format, isAfter, isSameDay, max as maxDate, min as minDate } from "date-fns";
import { ArrowLeft, Check, CheckCircle2, Pause, Pencil, Play, Plus, Trash2, XCircle } from "lucide-react";
import { Button, Empty, Modal, PageHeader, Reveal, Section, Stat } from "@/components/ui";
import { MinutesBars } from "@/components/charts";
import { GoalModal } from "@/components/goals/GoalModal";
import { goalDayMinutes, goalMinutes } from "@/lib/analytics";
import { fmtDur } from "@/lib/format";
import { goalTimeline, goalView, VIEW_META } from "@/lib/goals";
import { useIndex, useNow } from "@/hooks/useLifelogData";
import { useLifelog } from "@/store/lifelog";

const RAMP = ["#1d1d20", "#4a2418", "#8a3a1f", "#d4542a", "#ff8f6b"];

export default function GoalDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const now = useNow();
  const index = useIndex();
  const { goals, prefs, setGoalStatus, deleteGoal, setGoalProgress, addMilestone, toggleMilestone, deleteMilestone } = useLifelog();
  const goal = goals.find((g) => g.id === id);
  const [edit, setEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [ms, setMs] = useState("");

  if (!goal) {
    return (
      <Empty title="Goal not found">
        <Link href="/dashboard/goals" className="text-ember">Back to goals</Link>
      </Empty>
    );
  }

  const view = goalView(goal, now);
  const t = goalTimeline(goal, now);
  const days = eachDayOfInterval({ start: t.start, end: addDays(t.end, -1) });
  const elapsedDays = days.filter((d) => !isAfter(d, now));
  const perDay = days.map((d) => goalDayMinutes(index, goal, d));
  const tracked = elapsedDays.filter((_, i) => perDay[i] > 0).length;
  const total = goalMinutes(index, goal, elapsedDays);
  const maxDay = Math.max(1, ...perDay);
  const opt = { weekStartsOn: prefs.weekStartsOn };
  const weeks = eachWeekOfInterval({ start: t.start, end: addDays(t.end, -1) }, opt).map((w, i) => {
    const s = maxDate([w, t.start]);
    const e = minDate([endOfWeek(w, opt), addDays(t.end, -1)]);
    return { label: `W${i + 1}`, title: `${format(s, "d MMM")} – ${format(e, "d MMM")}`, minutes: goalMinutes(index, goal, eachDayOfInterval({ start: s, end: e })) };
  });
  const done = goal.milestones.filter((m) => m.completed).length;

  return (
    <Reveal>
      <Link href="/dashboard/goals" data-reveal className="mb-6 inline-flex items-center gap-2 text-[13px] text-muted hover:text-paper">
        <ArrowLeft size={14} /> All goals
      </Link>
      <PageHeader
        eyebrow={`${VIEW_META[view].label} · ${goal.durationLabel}`}
        title={goal.title}
      >
        <Button variant="outline" size="sm" onClick={() => setEdit(true)}>
          <Pencil size={14} /> Edit
        </Button>
        {goal.status === "active" && (
          <Button variant="outline" size="sm" onClick={() => setGoalStatus(goal.id, "paused")}>
            <Pause size={14} /> Pause
          </Button>
        )}
        {goal.status !== "active" && (
          <Button variant="outline" size="sm" onClick={() => setGoalStatus(goal.id, "active")}>
            <Play size={14} /> {goal.status === "paused" ? "Resume" : "Reactivate"}
          </Button>
        )}
        {goal.status !== "completed" && (
          <Button size="sm" onClick={() => setGoalStatus(goal.id, "completed")}>
            <CheckCircle2 size={14} /> Mark completed
          </Button>
        )}
        {goal.status !== "abandoned" && goal.status !== "completed" && (
          <Button variant="ghost" size="sm" onClick={() => setGoalStatus(goal.id, "abandoned")}>
            <XCircle size={14} /> Abandon
          </Button>
        )}
        <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)} aria-label="Delete goal">
          <Trash2 size={14} />
        </Button>
      </PageHeader>
      {goal.description && <p data-reveal className="-mt-4 mb-8 max-w-2xl text-muted">{goal.description}</p>}

      <div className="mb-6 grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Started" value={<span className="text-2xl">{format(t.start, "d MMM yyyy")}</span>} />
        <Stat label="Ends" value={<span className="text-2xl">{format(t.end, "d MMM yyyy")}</span>} />
        <Stat label="Duration" value={`${t.total}`} sub={t.total === 1 ? "day" : "days"} />
        <Stat label="Days completed" value={t.elapsed} sub={`${t.remaining} remaining`} accent />
        <Stat label="Daily tracking" value={<>{tracked}<span className="text-muted">/{elapsedDays.length}</span></>} sub="days with goal time" />
        <Stat label="Total time" value={<span className="text-3xl">{fmtDur(total)}</span>} sub="on linked activities" />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Section title="Goal timeline" eyebrow={`${t.total} days · each cell is one day`}>
          {goal.linkedNames.length === 0 && (
            <p className="mb-4 text-[13px] text-muted">
              Link activity names to this goal (Edit) to colour each day by the time you recorded on it.
            </p>
          )}
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${days.length > 120 ? 12 : 18}px, 1fr))` }}>
            {days.map((d, i) => {
              const future = isAfter(d, now);
              const m = perDay[i];
              const lvl = m === 0 ? 0 : Math.min(4, 1 + Math.floor((m / maxDay) * 3.999));
              return (
                <Link
                  key={i}
                  href={`/dashboard/tracker?date=${format(d, "yyyy-MM-dd")}`}
                  title={`Day ${String(i + 1).padStart(2, "0")} · ${format(d, "EEE d MMM")} · ${future ? "upcoming" : fmtDur(m, { zero: "no goal time" })}`}
                  className="aspect-square rounded-[4px] transition-transform hover:scale-125"
                  style={{
                    background: future ? "transparent" : RAMP[lvl],
                    outline: isSameDay(d, now) ? "2px solid #ff6a3d" : future ? "1px dashed rgba(237,234,227,0.1)" : undefined,
                    outlineOffset: isSameDay(d, now) ? 1 : -1,
                  }}
                />
              );
            })}
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-[11px] text-faint">
            Less {RAMP.map((c) => <span key={c} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />)} More goal time
          </div>
        </Section>

        <Section title="Your progress assessment" eyebrow="You decide — not the clock">
          <div className="serif mb-4 text-7xl leading-none">
            {goal.progress}
            <span className="text-3xl text-muted">%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={goal.progress}
            onChange={(e) => setGoalProgress(goal.id, +e.target.value)}
            className="w-full accent-[#ff6a3d]"
            aria-label="Progress"
          />
          <div className="mt-4 flex justify-between text-[12px] text-faint">
            <span>Time elapsed {Math.round(t.timePct)}%</span>
            <span>Milestones {done}/{goal.milestones.length}</span>
          </div>
          <p className="mt-5 border-t border-line pt-4 text-[12px] leading-relaxed text-faint">
            Time spent on a goal and achievement of a goal are not the same thing. LIFELOG never marks a goal completed for you.
          </p>
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Weekly progress" eyebrow="Linked time per goal week">
          <MinutesBars data={weeks} color="#ff6a3d" label="Goal time" />
          {goal.linkedNames.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {goal.linkedNames.map((n) => (
                <span key={n} className="rounded-full border border-line px-2.5 py-0.5 text-[12px] text-muted">{n}</span>
              ))}
            </div>
          )}
        </Section>

        <Section title="Milestones" eyebrow="Optional">
          <ul className="mb-4 space-y-1">
            {goal.milestones.map((m) => (
              <li key={m.id} className="group flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.03]">
                <button
                  onClick={() => toggleMilestone(goal.id, m.id)}
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors ${m.completed ? "border-ember bg-ember text-ink" : "border-line-2"}`}
                  aria-label={m.completed ? "Mark incomplete" : "Mark complete"}
                >
                  {m.completed && <Check size={13} strokeWidth={3} />}
                </button>
                <span className={`flex-1 text-[14px] ${m.completed ? "text-muted line-through decoration-faint" : ""}`}>{m.title}</span>
                {m.completedAt && <span className="font-mono text-[11px] text-faint">{format(new Date(m.completedAt), "d MMM")}</span>}
                <button onClick={() => deleteMilestone(goal.id, m.id)} className="text-faint opacity-0 hover:text-paper group-hover:opacity-100" aria-label="Delete milestone">
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (ms.trim()) addMilestone(goal.id, ms);
              setMs("");
            }}
          >
            <input className="input" placeholder="Add a milestone in your words" value={ms} onChange={(e) => setMs(e.target.value)} />
            <Button type="submit" variant="outline" aria-label="Add milestone">
              <Plus size={16} />
            </Button>
          </form>
        </Section>
      </div>

      <GoalModal open={edit} goal={goal} onClose={() => setEdit(false)} />
      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this goal?" eyebrow="Can't be undone">
        <p className="mb-6 text-sm text-muted">The goal and its milestones are removed. Your recorded activities stay untouched.</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              deleteGoal(goal.id);
              router.push("/dashboard/goals");
            }}
          >
            Delete goal
          </Button>
        </div>
      </Modal>
    </Reveal>
  );
}
