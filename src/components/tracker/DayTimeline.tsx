"use client";

import { useEffect, useMemo, useRef } from "react";
import { addHours, addMinutes, differenceInMinutes, format, isToday, startOfDay } from "date-fns";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Plus } from "lucide-react";
import { gapsForDay, segmentsForDay } from "@/lib/analytics";
import { fmtDur, fmtTime } from "@/lib/format";
import { useLifelog } from "@/store/lifelog";
import { useColors } from "@/hooks/useLifelogData";
import type { Activity } from "@/lib/types";

const HOUR = 64;

export function DayTimeline({
  day,
  now,
  onAdd,
  onEdit,
}: {
  day: Date;
  now: Date;
  onAdd: (start: Date, end: Date) => void;
  onEdit: (a: Activity) => void;
}) {
  const activities = useLifelog((s) => s.activities);
  const prefs = useLifelog((s) => s.prefs);
  const color = useColors();
  const ds = startOfDay(day);
  const today = isToday(day);
  const segments = useMemo(() => segmentsForDay(activities, day), [activities, day]);
  const gaps = useMemo(() => gapsForDay(segments, day, today ? now : undefined), [segments, day, today, now]);
  const scroller = useRef<HTMLDivElement>(null);
  const scope = useRef<HTMLDivElement>(null);

  // lay out overlapping segments in side-by-side lanes
  const laid = useMemo(() => {
    const lanesEnd: number[] = [];
    return segments.map((s) => {
      let lane = lanesEnd.findIndex((e) => e <= +s.start);
      if (lane === -1) {
        lane = lanesEnd.length;
        lanesEnd.push(+s.end);
      } else lanesEnd[lane] = +s.end;
      return { ...s, lane };
    }).map((s, _, arr) => ({
      ...s,
      lanes: Math.max(1, ...arr.filter((o) => o.start < s.end && o.end > s.start).map((o) => o.lane + 1)),
    }));
  }, [segments]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const target = today ? Math.max(0, (differenceInMinutes(now, ds) / 60 - 3) * HOUR) : 6 * HOUR;
    el.scrollTo({ top: target, behavior: "instant" as ScrollBehavior });
    // only when the day changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [+ds]);

  useGSAP(
    () => {
      gsap.from("[data-block]", {
        scaleY: 0,
        transformOrigin: "top",
        opacity: 0,
        duration: 0.7,
        ease: "expo.out",
        stagger: 0.035,
      });
    },
    { scope, dependencies: [+ds] }
  );

  const y = (d: Date) => (differenceInMinutes(d, ds) / 60) * HOUR;
  const nowY = today ? y(now) : -1;

  return (
    <div ref={scroller} className="relative h-[70vh] min-h-[520px] overflow-y-auto rounded-2xl border border-line bg-ink-2/60 scroll-thin">
      <div ref={scope} className="relative" style={{ height: HOUR * 24 }}>
        {/* hour grid */}
        {Array.from({ length: 24 }, (_, h) => (
          <button
            key={h}
            type="button"
            onClick={() => onAdd(addHours(ds, h), addHours(ds, h + 1))}
            className="group absolute inset-x-0 flex text-left"
            style={{ top: h * HOUR, height: HOUR }}
            aria-label={`Add activity at ${String(h).padStart(2, "0")}:00`}
          >
            {/* the line starts after the label so it doesn't strike through the time */}
            <span className="absolute left-16 right-0 top-0 h-px bg-line" />
            <span className={`w-16 shrink-0 pl-4 font-mono text-[11px] text-faint ${h ? "-translate-y-2" : "translate-y-1"}`}>
              {String(h).padStart(2, "0")}:00
            </span>
            <span className="ml-auto mr-3 mt-2 hidden items-center gap-1 text-[11px] text-faint group-hover:flex">
              <Plus size={12} /> add
            </span>
          </button>
        ))}

        {/* untracked gaps */}
        {gaps.map((g) => (
          <button
            key={+g.start}
            type="button"
            onClick={() => onAdd(g.start, g.minutes > 180 ? addMinutes(g.start, 60) : g.end)}
            className="hatch absolute left-16 right-3 rounded-lg border border-dashed border-line-2/70 text-left opacity-70 transition-opacity hover:opacity-100"
            style={{ top: y(g.start) + 1, height: Math.max(2, y(g.end) - y(g.start) - 2) }}
            title="Untracked time — click to record it"
          >
            {y(g.end) - y(g.start) > 26 && (
              <span className="absolute left-3 top-1.5 font-mono text-[10px] uppercase tracking-wider text-faint">
                Untracked · {fmtDur(g.minutes)}
              </span>
            )}
          </button>
        ))}

        {/* activities */}
        {laid.map((s) => {
          const c = color(s.activity.title);
          const h = Math.max(18, y(s.end) - y(s.start) - 2);
          const width = `calc((100% - 5rem) / ${s.lanes})`;
          return (
            <button
              data-block
              key={s.activity.id}
              type="button"
              onClick={() => onEdit(s.activity)}
              className="group absolute overflow-hidden rounded-lg border text-left transition-[filter] hover:brightness-125"
              style={{
                top: y(s.start) + 1,
                height: h,
                left: `calc(4rem + ${width} * ${s.lane})`,
                width: `calc(${width} - 4px)`,
                background: `linear-gradient(180deg, ${c}38, ${c}1f)`,
                borderColor: `${c}66`,
              }}
            >
              <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: c }} />
              <span className="block px-3 py-1.5">
                <span className="block truncate text-[13px] font-medium leading-tight">
                  {s.continuesBefore && "↑ "}
                  {s.activity.title}
                  {s.continuesAfter && " ↓"}
                </span>
                {h > 36 && (
                  <span className="block font-mono text-[11px] text-paper/60">
                    {fmtTime(s.start, prefs)}–{fmtTime(s.end, prefs)} · {fmtDur(s.minutes)}
                  </span>
                )}
              </span>
            </button>
          );
        })}

        {today && (
          <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: nowY }}>
            <span className="ml-[3.7rem] h-2.5 w-2.5 rounded-full bg-ember shadow-[0_0_0_4px_rgba(255,106,61,0.25)]" />
            <span className="h-px flex-1 bg-ember" />
            <span className="mr-3 rounded bg-ember px-1.5 font-mono text-[10px] text-ink">{format(now, "HH:mm")}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** Compact horizontal 24h strip used on the dashboard and daily report. */
export function DayStrip({ day, now, height = 44 }: { day: Date; now: Date; height?: number }) {
  const activities = useLifelog((s) => s.activities);
  const color = useColors();
  const ds = startOfDay(day);
  const segments = useMemo(() => segmentsForDay(activities, day), [activities, day]);
  const x = (d: Date) => (differenceInMinutes(d, ds) / 1440) * 100;
  return (
    <div>
      <div className="hatch relative overflow-hidden rounded-xl border border-line" style={{ height }}>
        {segments.map((s) => (
          <div
            key={s.activity.id}
            className="absolute inset-y-0 border-x border-ink-2"
            style={{ left: `${x(s.start)}%`, width: `${x(s.end) - x(s.start)}%`, background: color(s.activity.title) }}
            title={`${s.activity.title} · ${fmtDur(s.minutes)}`}
          />
        ))}
        {isToday(day) && <div className="absolute inset-y-0 w-px bg-paper" style={{ left: `${x(now)}%` }} />}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-faint">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h}>{String(h).padStart(2, "0")}:00</span>
        ))}
      </div>
    </div>
  );
}
