"use client";

import Link from "next/link";
import { addWeeks, eachDayOfInterval, endOfWeek, format, isAfter, parseISO, startOfWeek } from "date-fns";
import { PageHeader, Reveal, Section, Stat } from "@/components/ui";
import { DateNav } from "@/components/DateNav";
import { ComparisonList, Legend, MinutesBars, NameBars } from "@/components/charts";
import { compare, goalMinutes, LEVEL_META, pctChange, rangeReport, trackingLevel } from "@/lib/analytics";
import { fmtDur, fmtPct, fmtVs } from "@/lib/format";
import { goalView } from "@/lib/goals";
import { useColors, useIndex, useNow } from "@/hooks/useLifelogData";
import { useDateParam } from "@/hooks/useDateParam";
import { useLifelog } from "@/store/lifelog";

export default function WeeklyReport() {
  const now = useNow();
  const [date, setDate] = useDateParam(now);
  const index = useIndex();
  const color = useColors();
  const { prefs, goals } = useLifelog();
  const opt = { weekStartsOn: prefs.weekStartsOn };
  const ws = startOfWeek(date, opt);
  const we = endOfWeek(date, opt);
  const ps = addWeeks(ws, -1);
  const pe = addWeeks(we, -1);
  const cur = rangeReport(index, ws, we, now);
  const prev = rangeReport(index, ps, pe, now);
  const cmp = compare(cur.byName, prev.byName);
  const totalChange = pctChange(cur.total, prev.total);
  const thisWeek = ws <= now && now <= we;
  const days = eachDayOfInterval({ start: ws, end: we });

  return (
    <Reveal>
      <PageHeader eyebrow="Weekly report" title={<>Week of <em className="text-ember">{format(ws, "d MMM")}</em></>}>
        <DateNav
          label={`${format(ws, "d MMM")} – ${format(we, "d MMM")}`}
          sub={`Week ${format(ws, "I")} · ${format(ws, "yyyy")}`}
          onPrev={() => setDate(addWeeks(ws, -1))}
          onNext={() => setDate(addWeeks(ws, 1))}
          onToday={thisWeek ? undefined : () => setDate(now)}
        />
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label="Total tracked time" value={fmtDur(cur.total)} sub={fmtVs(totalChange, "the previous week")} accent />
        <Stat label="Total activities" value={cur.count} sub={`${cur.activeDays} of 7 days recorded`} />
        <Stat label="Average daily tracking" value={fmtDur(cur.avgDaily)} sub="across recorded days" />
        <Stat label="Most recorded activity" value={<span className="text-2xl">{cur.byName[0]?.name ?? "—"}</span>} sub={cur.byName[0] ? fmtDur(cur.byName[0].minutes) : undefined} />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Section title="Daily activity chart" eyebrow="Tracked hours per day">
          <MinutesBars
            data={cur.days.map((d) => ({ label: format(parseISO(d.date), "EEE"), title: format(parseISO(d.date), "EEEE d MMM"), minutes: d.total }))}
          />
        </Section>
        <Section title="Daily tracking heatmap" eyebrow="Intensity = tracking completion">
          <div className="grid grid-cols-7 gap-2">
            {days.map((d, i) => {
              const b = cur.days[i];
              const lvl = trackingLevel(b);
              const future = isAfter(d, now);
              return (
                <Link
                  key={b.date}
                  href={`/dashboard/reports/daily?date=${b.date}`}
                  className="group text-center"
                  title={`${format(d, "EEEE")}: ${LEVEL_META[lvl].label} (${fmtDur(b.total)})`}
                >
                  <div
                    className="aspect-square rounded-lg border border-white/5 transition-transform group-hover:scale-105"
                    style={{ background: future ? "transparent" : LEVEL_META[lvl].color, borderStyle: future ? "dashed" : "solid" }}
                  />
                  <div className="mt-1.5 font-mono text-[10px] text-faint">{format(d, "EEEEE")}</div>
                </Link>
              );
            })}
          </div>
          <Legend />
        </Section>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Section title="Activity distribution" eyebrow="Time per activity this week">
          {cur.byName.length ? <NameBars items={cur.byName} colorOf={color} /> : <p className="text-sm text-muted">No records this week.</p>}
        </Section>
        <Section title="Weekly comparison" eyebrow="This week vs previous week">
          <ComparisonList rows={cmp} prevLabel="Prev." />
        </Section>
      </div>

      <Section title="Weekly goal progress" eyebrow="Time recorded on linked activities">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {goals
            .filter((g) => goalView(g, now) === "active")
            .map((g) => {
              const c = goalMinutes(index, g, eachDayOfInterval({ start: ws, end: we }));
              const p = goalMinutes(index, g, eachDayOfInterval({ start: ps, end: pe }));
              const ch = pctChange(c, p);
              return (
                <Link key={g.id} href={`/dashboard/goals/${g.id}`} className="rounded-2xl border border-line p-4 transition-colors hover:border-line-2">
                  <div className="eyebrow mb-2 truncate !text-[10px]">{g.title}</div>
                  {g.linkedNames.length ? (
                    <>
                      <div className="serif text-3xl">{fmtDur(c)}</div>
                      <div className="mt-1 font-mono text-[12px] text-muted">
                        Previous week {fmtDur(p)} · <span className={ch >= 0 ? "text-mint" : "text-ember-2"}>{fmtPct(ch)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-sm text-muted">Link activities to this goal to see time towards it.</div>
                  )}
                </Link>
              );
            })}
        </div>
      </Section>
    </Reveal>
  );
}
