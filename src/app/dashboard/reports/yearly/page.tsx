"use client";

import Link from "next/link";
import { addYears, eachMonthOfInterval, endOfMonth, endOfYear, format, getDay, isAfter, isSameYear, parseISO, startOfYear } from "date-fns";
import { ArrowUpRight, Gift } from "lucide-react";
import { PageHeader, Reveal, Section, Stat } from "@/components/ui";
import { DateNav } from "@/components/DateNav";
import { ComparisonList, Donut, MinutesBars } from "@/components/charts";
import { compare, mostConsistent, pctChange, rangeReport, type RangeReport } from "@/lib/analytics";
import { fmtDur, fmtVs, plural } from "@/lib/format";
import { useColors, useIndex, useNow } from "@/hooks/useLifelogData";
import { useDateParam } from "@/hooks/useDateParam";
import { useLifelog } from "@/store/lifelog";

const HEAT = ["#1d1d20", "#4a2418", "#8a3a1f", "#d4542a", "#ff8f6b"];

function longestStreak(r: RangeReport) {
  let best = 0;
  let run = 0;
  for (const d of r.days) {
    run = d.count ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export default function YearlyReport() {
  const now = useNow();
  const [date, setDate] = useDateParam(now);
  const index = useIndex();
  const color = useColors();
  const { goals, prefs } = useLifelog();
  const ys = startOfYear(date);
  const ye = endOfYear(date);
  const cur = rangeReport(index, ys, ye, now);
  const prev = rangeReport(index, addYears(ys, -1), addYears(ye, -1), now);
  const months = eachMonthOfInterval({ start: ys, end: ye }).map((m) => {
    const r = rangeReport(index, m, endOfMonth(m), now);
    return { m, r, label: format(m, "MMM"), title: format(m, "MMMM yyyy"), minutes: r.total };
  });
  const bestMonth = [...months].sort((a, b) => b.r.activeDays - a.r.activeDays || b.minutes - a.minutes)[0];
  const consistent = mostConsistent(cur);
  const y = format(ys, "yyyy");
  const created = goals.filter((g) => g.createdAt.startsWith(y) || g.startDate.startsWith(y)).length;
  const completed = goals.filter((g) => g.status === "completed" && (g.completedAt ?? g.endDate).startsWith(y)).length;

  // heatmap columns (weeks)
  const lead = (getDay(ys) - prefs.weekStartsOn + 7) % 7;
  const cells = [...Array.from({ length: lead }, () => null), ...cur.days];
  const cols = Math.ceil(cells.length / 7);

  return (
    <Reveal>
      <PageHeader eyebrow="Yearly report" title={<>{y} — <em className="text-ember">your year in review</em></>}>
        <DateNav
          label={y}
          onPrev={() => setDate(addYears(ys, -1))}
          onNext={() => setDate(addYears(ys, 1))}
          onToday={isSameYear(ys, now) ? undefined : () => setDate(now)}
        >
          <Link href={`/dashboard/wrapped?date=${y}-12-31`} className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-ember to-[#9887ef] px-5 text-sm font-medium text-ink">
            <Gift size={16} /> Play Wrapped
          </Link>
        </DateNav>
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label="Total tracked hours" value={Math.round(cur.total / 60).toLocaleString()} sub={fmtVs(pctChange(cur.total, prev.total), String(+y - 1))} accent />
        <Stat label="Total active days" value={cur.activeDays} sub={`Longest streak ${plural(longestStreak(cur), "day")}`} />
        <Stat label="Most recorded activity" value={<span className="text-2xl">{cur.byName[0]?.name ?? "—"}</span>} sub={cur.byName[0] ? plural(Math.round(cur.byName[0].minutes / 60), "hour") : undefined} />
        <Stat label="Goals" value={<>{completed}<span className="text-muted"> / {created}</span></>} sub="completed / created" />
      </div>

      <Section title="365-day activity heatmap" eyebrow="Tracked hours per day" className="mb-5">
        <div className="overflow-x-auto pb-2 scroll-thin">
          <div className="grid w-max grid-flow-col gap-[3px]" style={{ gridTemplateRows: "repeat(7, 12px)", gridTemplateColumns: `repeat(${cols}, 12px)` }}>
            {cells.map((b, i) => {
              if (!b) return <div key={`e${i}`} />;
              const d = parseISO(b.date);
              const future = isAfter(d, now);
              const h = b.total / 60;
              const lvl = !b.count ? 0 : h < 6 ? 1 : h < 11 ? 2 : h < 16 ? 3 : 4;
              return (
                <Link
                  key={b.date}
                  href={`/dashboard/reports/daily?date=${b.date}`}
                  className="h-3 w-3 rounded-[3px] transition-transform hover:scale-150"
                  style={{ background: future ? "transparent" : HEAT[lvl], outline: future ? "1px solid rgba(237,234,227,0.05)" : undefined }}
                  title={`${format(d, "EEE d MMM")} · ${fmtDur(b.total, { zero: "no records" })}`}
                />
              );
            })}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-faint">
          Less {HEAT.map((c) => <span key={c} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />)} More
        </div>
      </Section>

      <div className="mb-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Section title="Monthly tracking comparison" eyebrow="Recorded hours per month">
          <MinutesBars data={months} highlight={months.indexOf(bestMonth)} color="#ff6a3d" />
          <p className="mt-2 text-[12px] text-faint">Highlighted: your most consistent month, {bestMonth.title}.</p>
        </Section>
        <div className="grid gap-5">
          <Stat label="Best-performing month" value={<span className="text-3xl">{bestMonth.r.activeDays ? format(bestMonth.m, "MMMM") : "—"}</span>} sub={`${plural(bestMonth.r.activeDays, "active day")} · ${fmtDur(bestMonth.minutes)}`} />
          <Stat label="Most consistent activity" value={<span className="text-3xl">{consistent?.name ?? "—"}</span>} sub={consistent ? `Recorded on ${plural(consistent.days, "day")}` : undefined} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Activity-wise annual distribution" eyebrow={y}>
          {cur.byName.length ? <Donut items={cur.byName} colorOf={color} center={<div><div className="serif text-3xl">{Math.round(cur.total / 60)}h</div><div className="text-[11px] text-faint">recorded</div></div>} /> : <p className="text-sm text-muted">No records this year.</p>}
        </Section>
        <Section
          title="Year-over-year comparison"
          eyebrow={`${y} vs ${+y - 1}`}
          action={
            <Link href="/dashboard/goals/analytics" className="flex items-center gap-1 text-[12px] text-muted hover:text-paper">
              Goal statistics <ArrowUpRight size={13} />
            </Link>
          }
        >
          <ComparisonList rows={compare(cur.byName, prev.byName)} prevLabel={String(+y - 1)} />
        </Section>
      </div>
    </Reveal>
  );
}
