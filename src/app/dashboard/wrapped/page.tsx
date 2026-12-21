"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { eachMonthOfInterval, endOfMonth, endOfYear, format, startOfYear } from "date-fns";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { mostConsistent, rangeReport } from "@/lib/analytics";
import { useColors, useIndex, useNow } from "@/hooks/useLifelogData";
import { useDateParam } from "@/hooks/useDateParam";
import { useLifelog } from "@/store/lifelog";
import { plural } from "@/lib/format";

const BG = [
  "radial-gradient(120% 80% at 20% 10%, #ff6a3d 0%, #3b1408 45%, #0a0a0b 80%)",
  "radial-gradient(120% 80% at 80% 20%, #338ced 0%, #0d2140 45%, #0a0a0b 80%)",
  "radial-gradient(120% 80% at 30% 90%, #9887ef 0%, #221a4a 45%, #0a0a0b 80%)",
  "radial-gradient(120% 80% at 70% 80%, #00a888 0%, #08332a 45%, #0a0a0b 80%)",
  "radial-gradient(120% 80% at 50% 0%, #e24d8b 0%, #3d0f22 45%, #0a0a0b 80%)",
  "radial-gradient(120% 80% at 10% 50%, #d28e05 0%, #3a2703 45%, #0a0a0b 80%)",
];

export default function Wrapped() {
  const now = useNow(60_000);
  const [date] = useDateParam(now);
  const index = useIndex();
  const color = useColors();
  const goals = useLifelog((s) => s.goals);
  const ys = startOfYear(date);
  const y = format(ys, "yyyy");
  const r = rangeReport(index, ys, endOfYear(ys), now);
  const months = eachMonthOfInterval({ start: ys, end: endOfYear(ys) }).map((m) => ({ m, r: rangeReport(index, m, endOfMonth(m), now) }));
  const best = [...months].sort((a, b) => b.r.activeDays - a.r.activeDays || b.r.total - a.r.total)[0];
  const consistent = mostConsistent(r);
  const completed = goals.filter((g) => g.status === "completed" && (g.completedAt ?? g.endDate).startsWith(y)).length;
  let streak = 0, run = 0;
  for (const d of r.days) { run = d.count ? run + 1 : 0; streak = Math.max(streak, run); }
  const top = r.byName[0];

  const slides = [
    { k: "intro", eyebrow: "LIFELOG Wrapped", big: <>Your <em>{y}</em><br />in review</>, sub: "Not how productive you think you were. What you actually did." },
    { k: "days", eyebrow: "Showing up", num: r.activeDays, unit: r.activeDays === 1 ? "day tracked" : "days tracked", sub: `That's ${Math.round((r.activeDays / Math.max(1, r.elapsedDays)) * 100)}% of the days so far this year.` },
    { k: "hours", eyebrow: "Every hour counted", num: Math.round(r.total / 60), unit: Math.round(r.total / 60) === 1 ? "hour recorded" : "hours recorded", sub: "Sleep, work, rest, people — all of it is part of a life." },
    { k: "top", eyebrow: "Your most tracked activity", big: <em>{top?.name ?? "—"}</em>, sub: top ? `${plural(Math.round(top.minutes / 60), "hour")} across the year.` : "" },
    { k: "month", eyebrow: "Most consistent month", big: <em>{best?.r.activeDays ? format(best.m, "MMMM") : "—"}</em>, sub: best ? `${plural(best.r.activeDays, "day")} recorded. ${consistent ? `${consistent.name} showed up on ${plural(consistent.days, "day")} this year.` : ""}` : "" },
    { k: "goals", eyebrow: "Goals", num: completed, unit: completed === 1 ? "goal completed" : "goals completed", sub: `Longest tracking streak: ${plural(streak, "day")} in a row.` },
    { k: "list", eyebrow: "Where your time went", list: r.byName.slice(0, 6) },
    { k: "outro", eyebrow: "See you next year", big: <>Your time.<br />Your goals.<br /><em>Your progress.</em></>, sub: "" },
  ];

  const [i, setI] = useState(0);
  const scope = useRef<HTMLDivElement>(null);
  const go = useCallback((d: number) => setI((v) => Math.min(slides.length - 1, Math.max(0, v + d))), [slides.length]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go]);

  useGSAP(
    () => {
      const tl = gsap.timeline();
      tl.fromTo("[data-bg]", { scale: 1.15, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 1.4, ease: "expo.out" })
        .from("[data-w]", { y: 60, opacity: 0, rotate: 2, duration: 1, ease: "expo.out", stagger: 0.09 }, 0.05);
      const num = scope.current?.querySelector<HTMLElement>("[data-num]");
      if (num) {
        const target = +num.dataset.num!;
        const o = { v: 0 };
        tl.to(o, { v: target, duration: 1.6, ease: "power3.out", onUpdate: () => { num.textContent = Math.round(o.v).toLocaleString(); } }, 0.1);
      }
      tl.from("[data-bar]", { scaleX: 0, transformOrigin: "left", duration: 1.1, ease: "expo.out", stagger: 0.08 }, 0.3);
      gsap.fromTo("[data-progress]", { scaleX: 0 }, { scaleX: 1, duration: 6, ease: "none", transformOrigin: "left", onComplete: () => go(1) });
    },
    { scope, dependencies: [i] }
  );

  const s = slides[i];
  const max = r.byName[0]?.minutes || 1;

  return (
    <div ref={scope} className="fixed inset-0 z-50 overflow-hidden bg-ink">
      <div data-bg className="absolute inset-0" style={{ background: BG[i % BG.length] }} />
      <div className="absolute inset-x-0 top-0 z-10 flex gap-1.5 p-4">
        {slides.map((_, j) => (
          <div key={j} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20">
            {j < i && <div className="h-full bg-white" />}
            {j === i && <div data-progress className="h-full bg-white" />}
          </div>
        ))}
      </div>
      <Link href={`/dashboard/reports/yearly?date=${y}-06-01`} className="absolute right-4 top-8 z-20 rounded-full bg-black/30 p-2 backdrop-blur hover:bg-black/50" aria-label="Close Wrapped">
        <X size={18} />
      </Link>
      <button className="absolute inset-y-0 left-0 z-10 w-1/3" onClick={() => go(-1)} aria-label="Previous slide" />
      <button className="absolute inset-y-0 right-0 z-10 w-2/3" onClick={() => go(1)} aria-label="Next slide" />

      <div key={s.k} className="relative mx-auto flex h-full max-w-5xl flex-col justify-center px-8">
        <div data-w className="eyebrow mb-6 !text-paper/70">{s.eyebrow} · {y}</div>
        {s.big && <h1 data-w className="serif text-[clamp(3.5rem,11vw,9rem)] leading-[0.9] [&_em]:text-paper/70">{s.big}</h1>}
        {s.num !== undefined && (
          <div data-w className="flex flex-wrap items-baseline gap-x-6">
            <span data-num={s.num} className="serif text-[clamp(6rem,22vw,16rem)] leading-[0.85]">0</span>
            <span className="serif text-4xl italic text-paper/70 md:text-6xl">{s.unit}</span>
          </div>
        )}
        {s.list && (
          <ul className="max-w-3xl space-y-4">
            {s.list.map((n, j) => (
              <li key={n.key} data-w>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <span className="serif text-3xl md:text-4xl"><span className="mr-3 font-mono text-sm text-paper/50">0{j + 1}</span>{n.name}</span>
                  <span className="font-mono text-paper/70">{Math.round(n.minutes / 60)}h</span>
                </div>
                <div className="h-2 rounded-full bg-white/10">
                  <div data-bar className="h-full rounded-full" style={{ width: `${(n.minutes / max) * 100}%`, background: color(n.name) }} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {s.sub && <p data-w className="mt-8 max-w-xl text-lg text-paper/75">{s.sub}</p>}
      </div>

      <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3">
        <button onClick={() => go(-1)} className="rounded-full bg-black/30 p-2.5 backdrop-blur hover:bg-black/50" aria-label="Previous"><ChevronLeft size={18} /></button>
        <span className="font-mono text-[12px] text-paper/70">{i + 1} / {slides.length}</span>
        <button onClick={() => go(1)} className="rounded-full bg-black/30 p-2.5 backdrop-blur hover:bg-black/50" aria-label="Next"><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}
