"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDays, format, parseISO, startOfDay } from "date-fns";
import { ArrowUpRight, Plus, Target } from "lucide-react";
import { Button, Empty, Reveal, Section, Stat } from "@/components/ui";
import { MinutesBars } from "@/components/charts";
import { DayStrip } from "@/components/tracker/DayTimeline";
import { ActivityModal, type ActivityDraft } from "@/components/tracker/ActivityModal";
import { GoalCard } from "@/components/goals/GoalCard";
import { GoalModal } from "@/components/goals/GoalModal";
import { bucketFor, streaks } from "@/lib/analytics";
import { fmtDur, fmtTime, plural } from "@/lib/format";
import { goalView } from "@/lib/goals";
import { useColors, useIndex, useNow } from "@/hooks/useLifelogData";
import { useLifelog } from "@/store/lifelog";
import { OldLogImport } from "@/components/dashboard/Workspace";

export default function Dashboard() {
  const now = useNow();
  const router = useRouter();
  const index = useIndex();
  const color = useColors();
  const { profile, goals, activities, prefs, loadDemo, pending } = useLifelog();
  const [draft, setDraft] = useState<ActivityDraft | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const today = bucketFor(index, now);
  const active = goals.filter((g) => goalView(g, now) === "active");
  const st = streaks(index, now);
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfDay(now), i - 6)).map((d) => ({
    label: format(d, "EEE"),
    title: format(d, "EEEE d MMM"),
    minutes: bucketFor(index, d).total,
  }));
  const recent = [...activities].sort((a, b) => b.end.localeCompare(a.end)).slice(0, 7);
  const h = now.getHours();
  const greet = h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";

  return (
    <Reveal>
      <header data-reveal className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="eyebrow mb-3">{format(now, "EEEE · d MMMM yyyy")}</div>
          <h1 className="serif text-5xl leading-[0.95] md:text-6xl">
            {greet}, <em className="text-ember">{profile?.name.split(" ")[0]}</em>.
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setDraft({ start: new Date(Math.floor(+now / 900e3) * 900e3 - 3600e3), end: new Date(Math.floor(+now / 900e3) * 900e3) })}>
            <Plus size={16} /> Add activity
          </Button>
          <Button variant="outline" onClick={() => setGoalOpen(true)}>
            <Target size={16} /> Create goal
          </Button>
        </div>
      </header>

      <OldLogImport />

      {activities.length === 0 && goals.length === 0 && (
        <div data-reveal className="card mb-6 flex flex-col items-start gap-4 border-ember/30 p-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="serif text-2xl">Your log is empty — and that&apos;s the right start.</div>
            <p className="mt-1 text-sm text-muted">Record what you did today, or load clearly-labelled example data to explore the reports. You can clear it any time in Settings.</p>
          </div>
          <Button variant="outline" disabled={pending > 0} onClick={() => void loadDemo()}>Explore with example data</Button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label="Tracked today" value={fmtDur(today.total)} sub={`${Math.round((today.total / today.dayMinutes) * 100)}% of the day recorded`} accent />
        <Stat label="Activities today" value={today.count} />
        <Stat label="Active goals" value={active.length} sub={`${goals.length} in total`} />
        <Stat label="Tracking streak" value={<>{st.current}<span className="text-2xl text-muted"> {st.current === 1 ? "day" : "days"}</span></>} sub={`Longest ${plural(st.longest, "day")}`} />
      </div>

      <Section
        title="Today's timeline"
        eyebrow="24-hour preview"
        className="mb-5"
        action={
          <Link href="/dashboard/tracker" className="flex items-center gap-1 text-[12px] text-muted hover:text-paper">
            Open tracker <ArrowUpRight size={13} />
          </Link>
        }
      >
        <DayStrip day={now} now={now} height={56} />
      </Section>

      <div className="mb-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Section title="Weekly performance" eyebrow="Tracked hours · last 7 days">
          <MinutesBars data={week} highlight={6} />
        </Section>
        <Section
          title="Recent activity"
          eyebrow="Latest records"
          action={
            <Link href="/dashboard/activities" className="flex items-center gap-1 text-[12px] text-muted hover:text-paper">
              History <ArrowUpRight size={13} />
            </Link>
          }
        >
          {recent.length ? (
            <ul className="-mx-2 space-y-0.5">
              {recent.map((a) => (
                <li key={a.id}>
                  <button onClick={() => setDraft({ activity: a })} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/[0.04]">
                    <span className="h-2 w-2 rounded-sm" style={{ background: color(a.title) }} />
                    <span className="flex-1 truncate text-[13px]">{a.title}</span>
                    <span className="font-mono text-[11px] text-faint">
                      {format(parseISO(a.start), "d MMM")} · {fmtTime(parseISO(a.start), prefs)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No records yet.</p>
          )}
        </Section>
      </div>

      <div data-reveal className="mb-4 flex items-end justify-between">
        <h2 className="serif text-3xl">Active goals</h2>
        <Link href="/dashboard/goals" className="flex items-center gap-1 text-[12px] text-muted hover:text-paper">
          All goals <ArrowUpRight size={13} />
        </Link>
      </div>
      {active.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {active.map((g) => (
            <GoalCard key={g.id} goal={g} index={index} now={now} />
          ))}
        </div>
      ) : (
        <div data-reveal>
          <Empty title="No active goals">Goals are optional — but when you have one, write it in your own words.</Empty>
        </div>
      )}

      <ActivityModal draft={draft} onClose={() => setDraft(null)} />
      <GoalModal open={goalOpen} onClose={() => setGoalOpen(false)} onSaved={(id) => router.push(`/dashboard/goals/${id}`)} />
    </Reveal>
  );
}
