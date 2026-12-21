"use client";

import Link from "next/link";
import {
  addMonths,
  eachDayOfInterval,
  eachWeekOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDay,
  isAfter,
  isSameMonth,
  isToday,
  max as maxDate,
  min as minDate,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { Lightbulb } from "lucide-react";
import { PageHeader, Reveal, Section, Stat } from "@/components/ui";
import { DateNav } from "@/components/DateNav";
import { ComparisonList, Legend, MinutesBars, NameBars } from "@/components/charts";
import { compare, goalMinutes, LEVEL_META, monthlyInsights, pctChange, rangeReport, trackingLevel } from "@/lib/analytics";
import { fmtDur, fmtVs, plural } from "@/lib/format";
import { goalView } from "@/lib/goals";
import { useColors, useIndex, useNow } from "@/hooks/useLifelogData";
import { useDateParam } from "@/hooks/useDateParam";
import { useLifelog } from "@/store/lifelog";

export default function MonthlyReport() {
  const now = useNow();
  const [date, setDate] = useDateParam(now);
  const index = useIndex();
  const color = useColors();
  const { prefs, goals } = useLifelog();
  const ms = startOfMonth(date);
  const me = endOfMonth(date);
  const pm = addMonths(ms, -1);
  const cur = rangeReport(index, ms, me, now);
  const prev = rangeReport(index, pm, endOfMonth(pm), now);
  const insights = monthlyInsights(index, ms, now);
  const opt = { weekStartsOn: prefs.weekStartsOn };
  const lead = (getDay(ms) - prefs.weekStartsOn + 7) % 7;
  const weeks = eachWeekOfInterval({ start: ms, end: me }, opt).map((w) => {
    const s = maxDate([w, ms]);
    const e = minDate([endOfWeek(w, opt), me]);
    const r = rangeReport(index, s, e, now);
    return { label: `${format(s, "d")}–${format(e, "d")}`, title: `${format(s, "d MMM")} – ${format(e, "d MMM")}`, minutes: r.total };
  });
  const weekdays = eachDayOfInterval({ start: startOfWeek(now, opt), end: endOfWeek(now, opt) }).map((d) => format(d, "EEE"));

  return (
    <Reveal>
      <PageHeader eyebrow="Monthly report" title={<>{format(ms, "MMMM")} <em className="text-ember">{format(ms, "yyyy")}</em></>}>
        <DateNav
          label={format(ms, "MMMM yyyy")}
          onPrev={() => setDate(addMonths(ms, -1))}
          onNext={() => setDate(addMonths(ms, 1))}
          onToday={isSameMonth(ms, now) ? undefined : () => setDate(now)}
        />
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label="Total time recorded" value={fmtDur(cur.total)} sub={fmtVs(pctChange(cur.total, prev.total), format(pm, "MMMM"))} accent />
        <Stat label="Total active days" value={cur.activeDays} sub={`of ${plural(cur.elapsedDays, "day")} so far`} />
        <Stat label="Average daily tracking" value={fmtDur(cur.avgDaily)} />
        <Stat label="Most recorded activity" value={<span className="text-2xl">{cur.byName[0]?.name ?? "—"}</span>} sub={cur.byName[0] ? fmtDur(cur.byName[0].minutes) : undefined} />
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <Section title="Monthly calendar" eyebrow="Tracking completeness per day">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {weekdays.map((w) => (
              <div key={w} className="pb-1 text-center font-mono text-[10px] uppercase text-faint">
                {w}
              </div>
            ))}
            {Array.from({ length: lead }, (_, i) => (
              <div key={`l${i}`} />
            ))}
            {cur.days.map((b) => {
              const d = parseISO(b.date);
              const lvl = trackingLevel(b);
              const future = isAfter(d, now);
              return (
                <Link
                  key={b.date}
                  href={`/dashboard/reports/daily?date=${b.date}`}
                  className="group relative flex aspect-square flex-col justify-between rounded-xl border p-1.5 transition-transform hover:-translate-y-0.5 sm:p-2"
                  style={{
                    background: future ? "transparent" : `${LEVEL_META[lvl].color}${lvl ? "40" : ""}`,
                    borderColor: future ? "rgba(237,234,227,0.08)" : lvl ? `${LEVEL_META[lvl].color}90` : "rgba(237,234,227,0.06)",
                    borderStyle: future ? "dashed" : "solid",
                  }}
                  title={`${format(d, "EEEE d MMM")} · ${LEVEL_META[lvl].label} · ${fmtDur(b.total)}`}
                >
                  <span className={`font-mono text-[11px] ${isToday(d) ? "text-ember" : "text-paper/80"}`}>{format(d, "d")}</span>
                  {b.total > 0 && <span className="hidden font-mono text-[10px] text-paper/70 sm:block">{Math.round(b.total / 60)}h</span>}
                </Link>
              );
            })}
          </div>
          <Legend />
        </Section>

        <div className="space-y-6">
          <Section title="Monthly insights" eyebrow="Drawn from your records">
            {insights.length ? (
              <ul className="space-y-3">
                {insights.map((t) => (
                  <li key={t} className="flex gap-3 text-[14px] leading-relaxed">
                    <Lightbulb size={16} className="mt-0.5 shrink-0 text-ember" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Record a few days to see patterns here.</p>
            )}
          </Section>
          <div className="grid grid-cols-2 gap-5">
            <Stat label="Best-tracked day" value={<span className="text-2xl">{cur.best ? format(parseISO(cur.best.date), "EEE d") : "—"}</span>} sub={cur.best ? fmtDur(cur.best.total) : undefined} />
            <Stat label="Least-tracked day" value={<span className="text-2xl">{cur.least ? format(parseISO(cur.least.date), "EEE d") : "—"}</span>} sub={cur.least ? fmtDur(cur.least.total) : undefined} />
          </div>
        </div>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Section title="Daily tracked time" eyebrow="Every day of the month">
          <MinutesBars data={cur.days.map((d) => ({ label: format(parseISO(d.date), "d"), title: format(parseISO(d.date), "EEE d MMM"), minutes: d.total }))} />
        </Section>
        <Section title="Weekly comparisons" eyebrow="Recorded time per week">
          <MinutesBars data={weeks} color="#9887ef" />
        </Section>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Section title="Time spent on each activity" eyebrow={format(ms, "MMMM")}>
          {cur.byName.length ? <NameBars items={cur.byName} colorOf={color} limit={8} /> : <p className="text-sm text-muted">No records this month.</p>}
        </Section>
        <Section title="Previous-month comparison" eyebrow={`${format(ms, "MMM")} vs ${format(pm, "MMM")}`}>
          <ComparisonList rows={compare(cur.byName, prev.byName)} prevLabel={format(pm, "MMM")} />
        </Section>
      </div>

      <Section title="Goal progress" eyebrow="Linked time this month">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {goals
            .filter((g) => ["active", "paused"].includes(goalView(g, now)))
            .map((g) => (
              <Link key={g.id} href={`/dashboard/goals/${g.id}`} className="rounded-2xl border border-line p-4 hover:border-line-2">
                <div className="eyebrow mb-2 truncate !text-[10px]">{g.title}</div>
                <div className="serif text-3xl">{fmtDur(goalMinutes(index, g, eachDayOfInterval({ start: ms, end: me })))}</div>
                <div className="mt-2 flex items-center gap-2 text-[11px] text-faint">
                  <div className="h-1 flex-1 rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-ember" style={{ width: `${g.progress}%` }} />
                  </div>
                  {g.progress}% self-assessed
                </div>
              </Link>
            ))}
        </div>
      </Section>
    </Reveal>
  );
}
