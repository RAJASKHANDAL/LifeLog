"use client";

import { useMemo, useState } from "react";
import { addDays, format, isToday, startOfDay } from "date-fns";
import { Plus } from "lucide-react";
import { Button, PageHeader, Reveal, Section } from "@/components/ui";
import { DateNav } from "@/components/DateNav";
import { DayTimeline } from "@/components/tracker/DayTimeline";
import { ActivityModal, type ActivityDraft } from "@/components/tracker/ActivityModal";
import { useColors, useIndex, useNow } from "@/hooks/useLifelogData";
import { useDateParam } from "@/hooks/useDateParam";
import { bucketFor, segmentsForDay, untrackedMinutes } from "@/lib/analytics";
import { fmtDur, fmtTime } from "@/lib/format";
import { useLifelog } from "@/store/lifelog";

export default function TrackerPage() {
  const now = useNow();
  const [day, setDay] = useDateParam(now);
  const [draft, setDraft] = useState<ActivityDraft | null>(null);
  const index = useIndex();
  const color = useColors();
  const activities = useLifelog((s) => s.activities);
  const prefs = useLifelog((s) => s.prefs);
  const bucket = bucketFor(index, day);
  const today = isToday(day);
  const segments = useMemo(() => segmentsForDay(activities, day), [activities, day]);
  const names = Object.values(bucket.names).sort((a, b) => b.minutes - a.minutes);
  const pct = Math.round((bucket.total / bucket.dayMinutes) * 100);
  const untracked = untrackedMinutes(bucket, day, now);

  const quickAdd = () => {
    const base = today ? now : new Date(startOfDay(day).getTime() + 9 * 3600e3);
    const start = new Date(base);
    start.setMinutes(Math.floor(start.getMinutes() / 15) * 15, 0, 0);
    setDraft({ start, end: new Date(+start + 3600e3) });
  };

  return (
    <Reveal deps={[]}>
      <PageHeader
        eyebrow={today ? "Today · 24-hour tracker" : "24-hour tracker"}
        title={
          <>
            {format(day, "EEEE")}, <em className="text-ember">{format(day, "d MMMM")}</em>
          </>
        }
      >
        <DateNav
          label={format(day, "EEE, d MMM yyyy")}
          onPrev={() => setDay(addDays(day, -1))}
          onNext={() => setDay(addDays(day, 1))}
          onToday={today ? undefined : () => setDay(now)}
        >
          <input
            type="date"
            className="input !w-auto !rounded-full !py-1.5 text-[13px]"
            value={format(day, "yyyy-MM-dd")}
            onChange={(e) => e.target.value && setDay(new Date(e.target.value + "T00:00"))}
            aria-label="Pick a date"
          />
          <Button onClick={quickAdd}>
            <Plus size={16} /> Add activity
          </Button>
        </DateNav>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div data-reveal>
          <DayTimeline
            day={day}
            now={now}
            onAdd={(start, end) => setDraft({ start, end })}
            onEdit={(a) => setDraft({ activity: a })}
          />
          <p className="mt-3 text-[12px] text-faint">
            Click any hour or hatched gap to record it. Hatched areas are <span className="text-muted">untracked</span> — not wasted, just not written down.
          </p>
        </div>

        <div className="space-y-6">
          <Section title="Day summary" eyebrow="Recorded facts">
            <div className="mb-6 grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="serif text-3xl">{fmtDur(bucket.total)}</div>
                <div className="text-[11px] text-faint">tracked</div>
              </div>
              <div>
                <div className="serif text-3xl text-muted">{fmtDur(untracked)}</div>
                <div className="text-[11px] text-faint">{today ? "untracked so far" : "untracked"}</div>
              </div>
              <div>
                <div className="serif text-3xl">{bucket.count}</div>
                <div className="text-[11px] text-faint">records</div>
              </div>
            </div>
            <div className="mb-1 flex justify-between text-[12px] text-muted">
              <span>Tracking completion</span>
              <span className="font-mono">{pct}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
              <div className="h-full rounded-full bg-paper transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
            {names.length > 0 && (
              <ul className="mt-6 space-y-2.5">
                {names.map((n) => (
                  <li key={n.key}>
                    <div className="mb-1 flex justify-between text-[13px]">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-sm" style={{ background: color(n.name) }} />
                        {n.name}
                      </span>
                      <span className="font-mono text-muted">{fmtDur(n.minutes)}</span>
                    </div>
                    <div className="h-1 rounded-full bg-white/5">
                      <div className="h-full rounded-full" style={{ width: `${(n.minutes / names[0].minutes) * 100}%`, background: color(n.name) }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Records" eyebrow={`${segments.length} entries`}>
            {segments.length === 0 ? (
              <p className="text-sm text-muted">Nothing recorded for this day yet.</p>
            ) : (
              <ul className="-mx-2 max-h-80 space-y-0.5 overflow-y-auto scroll-thin">
                {segments.map((s) => (
                  <li key={s.activity.id}>
                    <button
                      onClick={() => setDraft({ activity: s.activity })}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/[0.04]"
                    >
                      <span className="w-24 shrink-0 font-mono text-[11px] text-faint">
                        {fmtTime(s.start, prefs)}–{fmtTime(s.end, prefs)}
                      </span>
                      <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: color(s.activity.title) }} />
                      <span className="flex-1 truncate text-[13px]">{s.activity.title}</span>
                      <span className="font-mono text-[11px] text-muted">{fmtDur(s.minutes)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
      <ActivityModal draft={draft} onClose={() => setDraft(null)} />
    </Reveal>
  );
}
