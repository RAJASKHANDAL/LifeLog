"use client";

import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/ui";
import { HeroClock } from "./HeroClock";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const GOAL_EXAMPLES = [
  "Master Data Structures",
  "Getting a Job",
  "Learning Japanese",
  "Run a half marathon",
  "Finish my thesis",
  "Read 24 books",
  "Ship the side project",
  "Sleep before midnight",
];

const DAY = [
  { t: "06:00", e: "07:00", a: "Exercise", d: "1h", c: "#00a888", top: 0, h: 1 },
  { t: "07:00", e: "08:00", a: "Breakfast", d: "1h", c: "#d28e05", top: 1, h: 1 },
  { t: "08:00", e: "10:00", a: "DSA Preparation", d: "2h", c: "#338ced", top: 2, h: 2 },
  { t: "10:00", e: "11:00", a: "Break", d: "1h", c: "#9887ef", top: 4, h: 1 },
  { t: "11:00", e: "13:00", a: "Project Development", d: "2h", c: "#e76624", top: 5, h: 2 },
  { t: "13:00", e: "14:00", a: "Lunch", d: "1h", c: "#d28e05", top: 7, h: 1 },
  { t: "14:00", e: "16:00", a: "DSA Preparation", d: "2h", c: "#338ced", top: 8, h: 2 },
];

export function Landing() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // ── Hero
        const split = SplitText.create("[data-hero-line]", { type: "chars" });
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.from(split.chars, { yPercent: 150, duration: 1.3, stagger: 0.025 }, 0.15)
          .from("[data-hero-fade]", { y: 24, opacity: 0, duration: 1, stagger: 0.08 }, 0.7)
          .from("[data-nav]", { y: -30, opacity: 0, duration: 1 }, 0.3);

        gsap.to("[data-hero-title]", {
          yPercent: -18,
          opacity: 0.2,
          ease: "none",
          scrollTrigger: { trigger: "[data-hero]", start: "top top", end: "bottom top", scrub: true },
        });

        // ── Marquee, with scroll-velocity skew
        const marquee = gsap.to("[data-marquee-track]", { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
        ScrollTrigger.create({
          onUpdate: (self) => {
            const v = self.getVelocity() / 300;
            marquee.timeScale(1 + Math.min(6, Math.abs(v)));
            // "auto" replaces only the earlier skew tween; `true` would also kill the scrolling tween above
            gsap.to("[data-marquee-track]", { skewX: gsap.utils.clamp(-8, 8, -v), duration: 0.4, overwrite: "auto" });
            gsap.to(marquee, { timeScale: 1, duration: 1.2, delay: 0.1, overwrite: "auto" });
          },
        });

        // ── Generic reveals
        gsap.utils.toArray<HTMLElement>("[data-rise]").forEach((el) => {
          gsap.from(el, {
            y: 60,
            opacity: 0,
            duration: 1.2,
            ease: "expo.out",
            scrollTrigger: { trigger: el, start: "top 88%" },
          });
        });
        gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
          const s = SplitText.create(el, { type: "lines", mask: "lines" });
          // The default mask is only as tall as the line, which cuts off g, p and y.
          s.masks.forEach((m) => {
            (m as HTMLElement).style.overflow = "visible";
            m.classList.add("reveal-mask");
          });
          gsap.from(s.lines, {
            yPercent: 150,
            duration: 1.2,
            ease: "expo.out",
            stagger: 0.08,
            scrollTrigger: { trigger: el, start: "top 85%" },
          });
        });

        // ── Tracker demo blocks
        gsap.from("[data-block]", {
          scaleY: 0,
          opacity: 0,
          transformOrigin: "top center",
          ease: "power2.out",
          stagger: 0.25,
          scrollTrigger: { trigger: "[data-tracker]", start: "top 70%", end: "bottom 60%", scrub: 1 },
        });
        gsap.from("[data-gap]", {
          opacity: 0,
          scrollTrigger: { trigger: "[data-gap]", start: "top 80%", end: "top 50%", scrub: true },
        });

        // ── Report cards
        gsap.from("[data-report]", {
          y: 100,
          opacity: 0,
          rotate: (i) => (i % 2 ? 3 : -3),
          duration: 1.2,
          ease: "expo.out",
          stagger: 0.12,
          scrollTrigger: { trigger: "[data-reports]", start: "top 75%" },
        });
        gsap.from("[data-bar]", {
          scaleY: 0,
          transformOrigin: "bottom",
          duration: 1,
          ease: "expo.out",
          stagger: 0.04,
          scrollTrigger: { trigger: "[data-reports]", start: "top 60%" },
        });

        // ── Counters
        gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
          const target = Number(el.dataset.count);
          const o = { v: 0 };
          gsap.to(o, {
            v: target,
            duration: 2,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 85%" },
            onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString("en-US")),
          });
        });

        // ── Wrapped card parallax
        gsap.fromTo(
          "[data-wrapped]",
          { scale: 0.86, borderRadius: 64 },
          { scale: 1, borderRadius: 28, ease: "none", scrollTrigger: { trigger: "[data-wrapped]", start: "top bottom", end: "top 25%", scrub: true } }
        );
        gsap.to("[data-blob]", { rotate: 360, duration: 30, repeat: -1, ease: "none" });

        // ── CTA
        gsap.from("[data-cta] .char", {
          yPercent: 150,
          stagger: 0.02,
          duration: 1,
          ease: "expo.out",
          scrollTrigger: { trigger: "[data-cta]", start: "top 75%" },
        });
      });

      // ── Pinned horizontal "three layers" (desktop only)
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const track = document.querySelector<HTMLElement>("[data-h-track]");
        if (!track) return;
        const dist = () => track.scrollWidth - window.innerWidth;
        gsap.to(track, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: "[data-h-section]",
            start: "top top",
            end: () => `+=${dist()}`,
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
          },
        });
        gsap.to("[data-h-progress]", {
          scaleX: 1,
          ease: "none",
          scrollTrigger: { trigger: "[data-h-section]", start: "top top", end: () => `+=${dist()}`, scrub: true },
        });
      });
    },
    { scope: root }
  );

  return (
    <div ref={root} className="relative overflow-x-clip">
      {/* NAV */}
      <header data-nav className="fixed inset-x-0 top-0 z-40">
        <div className="mx-auto mt-4 flex max-w-[1400px] items-center justify-between rounded-full border border-line bg-ink/60 px-5 py-2.5 backdrop-blur-xl md:mx-6 xl:mx-auto">
          <Logo />
          <nav className="hidden items-center gap-8 text-[13px] text-muted md:flex">
            <a href="#layers" className="hover:text-paper">How it works</a>
            <a href="#tracker" className="hover:text-paper">Tracker</a>
            <a href="#reports" className="hover:text-paper">Reports</a>
            <a href="#principles" className="hover:text-paper">Principles</a>
          </nav>
          <Link href="/start" className="group inline-flex items-center gap-2 rounded-full bg-paper px-4 py-2 text-[13px] font-medium text-ink">
            Start logging <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section data-hero className="relative flex min-h-[100svh] flex-col justify-end px-6 pb-16 pt-32 md:px-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_75%_35%,rgba(255,106,61,0.18),transparent_70%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(237,234,227,0.04)_1px,transparent_1px)] bg-[size:calc(100%/12)_100%]" />

        <div className="absolute right-[5vw] top-[18vh] hidden w-[min(32vw,56vh,460px)] lg:block">
          <HeroClock />
        </div>
        <div className="relative mx-auto w-full max-w-[1400px]">
          <div data-hero-fade className="eyebrow mb-10 flex items-center gap-3">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ember" /> Personal life analytics · 24 hours · 365 days
          </div>
          <h1 data-hero-title className="serif text-[clamp(3.2rem,7.6vw,8.5rem)] leading-[0.9] tracking-[-0.03em]">
            <span data-hero-line className="reveal-mask block">Your time.</span>
            <span data-hero-line className="reveal-mask block">Your goals.</span>
            <span data-hero-line className="reveal-mask block italic text-ember">Your progress.</span>
          </h1>
          <div className="mt-16 grid gap-8 border-t border-line pt-10 md:grid-cols-[1fr_auto] md:items-end">
            <p data-hero-fade className="max-w-xl text-lg leading-relaxed text-muted md:text-xl">
              Record what you actually did, hour by hour. Get honest reports —{" "}
              <span className="text-paper">without being told how to live.</span>
            </p>
            <div data-hero-fade className="flex flex-wrap gap-3">
              <Link href="/start" className="group inline-flex h-14 items-center gap-3 rounded-full bg-ember px-7 font-medium text-ink transition-transform hover:scale-[1.03]">
                Start your log <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
              </Link>
              <a href="#layers" className="inline-flex h-14 items-center rounded-full border border-line-2 px-7 text-paper hover:border-paper/40">
                See how it works
              </a>
            </div>
          </div>
          <div className="mt-12 lg:hidden">
            <HeroClock />
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <section className="border-y border-line py-8">
        <div className="mb-5 px-6 md:px-10">
          <div className="eyebrow">Goals people write for themselves — LIFELOG suggests none of them</div>
        </div>
        <div className="overflow-hidden">
          <div data-marquee-track className="flex w-max">
            {[0, 1].map((k) => (
              <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
                {GOAL_EXAMPLES.map((g) => (
                  <span key={g} className="serif flex items-center whitespace-nowrap px-5 text-2xl italic text-paper/85 md:text-4xl">
                    {g}
                    <span className="ml-10 text-sm not-italic text-ember md:text-base">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* THREE LAYERS — pinned horizontal */}
      <section id="layers" data-h-section className="relative lg:h-screen lg:overflow-hidden">
        <div className="absolute inset-x-10 top-10 z-10 hidden h-px bg-line lg:block">
          <div data-h-progress className="h-full origin-left scale-x-0 bg-ember" />
        </div>
        <div data-h-track className="flex flex-col gap-6 px-6 py-24 lg:h-full lg:w-max lg:flex-row lg:items-center lg:gap-0 lg:px-0 lg:py-0">
          <div className="flex shrink-0 flex-col justify-center lg:w-[42vw] lg:px-16">
            <div className="eyebrow mb-6">Three layers, working together</div>
            <h2 data-split className="serif text-[clamp(3rem,6vw,6.5rem)] leading-[0.92]">
              Want.<br />Do.<br /><em className="text-ember">Understand.</em>
            </h2>
            <p className="mt-8 max-w-md text-muted">Scroll through the loop that sits underneath every screen in LIFELOG.</p>
          </div>

          <LayerPanel n="01" title="Goal Management" q="What do I want to achieve?" body="Name it yourself, pick a duration, and the end date is calculated for you. Pause, resume, complete — completion is always your call.">
            <div className="rounded-2xl border border-line-2 bg-ink p-6 font-mono text-[13px]">
              <div className="mb-5 text-[11px] tracking-[0.2em] text-muted">MASTER DSA</div>
              <div className="grid grid-cols-2 gap-y-3 text-muted">
                <span>Started</span><span className="text-paper">20 Dec 2026</span>
                <span>Ends</span><span className="text-paper">20 Mar 2027</span>
                <span>Duration</span><span className="text-paper">90 days</span>
                <span>Days completed</span><span className="text-paper">12</span>
                <span>Days remaining</span><span className="text-paper">78</span>
              </div>
              <div className="mt-6 grid grid-cols-[repeat(30,1fr)] gap-[3px]">
                {Array.from({ length: 90 }, (_, i) => (
                  <span key={i} className="aspect-square rounded-[2px]" style={{ background: i < 12 ? ["#d4542a", "#ff8f6b", "#8a3a1f"][i % 3] : "rgba(237,234,227,0.06)" }} />
                ))}
              </div>
            </div>
          </LayerPanel>

          <LayerPanel n="02" title="Time Tracking" q="What am I actually doing?" body="A full 24-hour timeline for every day. Three fields: time, activity, duration — written in your own words.">
            <div className="space-y-2 rounded-2xl border border-line-2 bg-ink p-5">
              {DAY.slice(0, 5).map((r) => (
                <div key={r.t + r.a} className="flex items-center gap-3 rounded-lg border border-white/5 px-3 py-2.5" style={{ background: `${r.c}1f` }}>
                  <span className="h-6 w-[3px] rounded" style={{ background: r.c }} />
                  <span className="w-24 font-mono text-[11px] text-muted">{r.t}–{r.e}</span>
                  <span className="flex-1 text-sm">{r.a}</span>
                  <span className="font-mono text-[11px] text-muted">{r.d}</span>
                </div>
              ))}
            </div>
          </LayerPanel>

          <LayerPanel n="03" title="Life Analytics" q="How am I progressing?" body="One analytics engine computes every report from your records. Edit last Tuesday and every chart updates.">
            <div className="rounded-2xl border border-line-2 bg-ink p-6">
              <div className="mb-1 flex justify-between text-[12px] text-muted"><span>Weekly recorded time · DSA</span><span className="font-mono text-mint">+33.3%</span></div>
              <div className="serif mb-6 text-5xl">20h</div>
              <div className="flex h-36 items-end gap-2">
                {[38, 52, 64, 44, 80, 30, 58].map((h, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-2">
                    <div className="w-full rounded-t-[4px]" style={{ height: `${h}%`, background: i === 4 ? "#ff6a3d" : "rgba(237,234,227,0.75)" }} />
                    <span className="font-mono text-[10px] text-faint">{"MTWTFSS"[i]}</span>
                  </div>
                ))}
              </div>
            </div>
          </LayerPanel>
          <div className="hidden shrink-0 lg:block lg:w-[8vw]" />
        </div>
      </section>

      {/* TRACKER */}
      <section id="tracker" className="px-6 py-24 md:px-10 md:py-32">
        <div className="mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <div className="eyebrow mb-6">The heart of LIFELOG</div>
            <h2 data-split className="serif mb-8 text-[clamp(2.4rem,4vw,4rem)] leading-[1]">
              A 24-hour tracker that tells the <em className="text-ember">truth</em> about your day.
            </h2>
            <div data-rise className="mb-8 grid grid-cols-3 border-y border-line">
              {[["01", "Time"], ["02", "Activity"], ["03", "Duration"]].map(([n, l]) => (
                <div key={n} className="border-r border-line py-4 pr-4 last:border-r-0 [&:not(:first-child)]:pl-4">
                  <div className="font-mono text-[11px] text-ember">{n}</div>
                  <div className="serif mt-1 text-2xl">{l}</div>
                </div>
              ))}
            </div>
            <ul data-rise className="space-y-3 text-[15px] text-muted">
              {[
                "Minute-level precision, with start & end or start & duration entry.",
                "Activities that cross midnight are split across both days automatically.",
                "Overlapping records are detected before they're saved.",
                "Edit any previous day — every report recalculates.",
                "Untracked time stays untracked. It is never classified as wasted.",
              ].map((t) => (
                <li key={t} className="flex gap-3 border-b border-line pb-3 last:border-b-0">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-ember" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div data-tracker className="card relative overflow-hidden p-4 md:p-6">
            <div className="mb-5 flex items-center justify-between px-2">
              <div>
                <div className="eyebrow">Sunday</div>
                <div className="serif text-2xl">20 December 2026</div>
              </div>
              <div className="text-right font-mono text-[12px] text-muted">
                <div><span className="text-paper">20h</span> tracked</div>
                <div>4h untracked</div>
              </div>
            </div>
            <div className="relative" style={{ height: 13 * HOUR }}>
              {Array.from({ length: 13 }, (_, i) => (
                <div key={i} className="absolute inset-x-0 flex border-t border-line" style={{ top: i * HOUR }}>
                  <span className="w-14 -translate-y-2 font-mono text-[10px] text-faint">{String(6 + i).padStart(2, "0")}:00</span>
                </div>
              ))}
              {DAY.map((r) => (
                <div
                  key={r.t}
                  data-block
                  className="absolute left-14 right-1 overflow-hidden rounded-lg border px-3 py-1.5"
                  style={{ top: r.top * HOUR + 2, height: r.h * HOUR - 4, background: `linear-gradient(180deg, ${r.c}40, ${r.c}1c)`, borderColor: `${r.c}70` }}
                >
                  <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: r.c }} />
                  <div className="text-[13px] font-medium">{r.a}</div>
                  {r.h > 1 && <div className="font-mono text-[11px] text-paper/60">{r.t}–{r.e} · {r.d}</div>}
                </div>
              ))}
              <div data-block className="absolute left-14 right-1 overflow-hidden rounded-lg border px-3 py-1.5" style={{ top: 10 * HOUR + 2, height: 2 * HOUR - 4, background: "linear-gradient(180deg, #e24d8b40, #e24d8b1c)", borderColor: "#e24d8b70" }}>
                <span className="absolute inset-y-0 left-0 w-[3px] bg-[#e24d8b]" />
                <div className="text-[13px] font-medium">Personal Time</div>
                <div className="font-mono text-[11px] text-paper/60">16:00–18:00 · 2h</div>
              </div>
              <div data-gap className="hatch absolute left-14 right-1 grid place-items-center rounded-lg border border-dashed border-line-2" style={{ top: 12 * HOUR + 2, height: HOUR - 4 }}>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">Untracked · not wasted</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* REPORTS */}
      <section id="reports" className="border-t border-line px-6 py-24 md:px-10 md:py-32">
        <div className="mx-auto max-w-[1400px]">
          <div className="mb-12 grid gap-6 md:grid-cols-2 md:items-end">
            <h2 data-split className="serif text-[clamp(2.4rem,4.4vw,4.5rem)] leading-[0.95]">
              Facts, <em className="text-ember">not assumptions.</em>
            </h2>
            <p data-rise className="max-w-md leading-relaxed text-muted md:justify-self-end">
              Record 10 hours and LIFELOG reports 10 tracked hours. Tracking completion and goal progress are measured separately — so recorded time is never confused with achievement.
            </p>
          </div>

          <div data-reports className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <ReportCard k="Daily" title="Report card" stat="18h" statLabel="tracked">
              <svg viewBox="0 0 120 120" className="mx-auto h-24 w-24 -rotate-90">
                {[
                  [0, 33, "#338ced"], [34, 50, "#e76624"], [51, 58, "#00a888"], [59, 100, "#9887ef"],
                ].map(([a, b, c]) => (
                  <circle key={String(c)} cx="60" cy="60" r="44" fill="none" stroke={c as string} strokeWidth="16" pathLength={100} strokeDasharray={`${(b as number) - (a as number)} 100`} strokeDashoffset={-(a as number)} />
                ))}
              </svg>
            </ReportCard>
            <ReportCard k="Weekly" title="Seven-day overview" stat="+8%" statLabel="vs last week">
              <div className="flex h-24 items-end gap-1.5">
                {[60, 75, 52, 88, 70, 40, 66].map((h, i) => (
                  <div key={i} data-bar className="flex-1 rounded-t-[4px] bg-paper/80" style={{ height: `${h}%` }} />
                ))}
              </div>
            </ReportCard>
            <ReportCard k="Monthly" title="Calendar & insights" stat="28" statLabel="active days">
              <div className="mx-auto grid w-full max-w-[150px] grid-cols-7 gap-1">
                {Array.from({ length: 31 }, (_, i) => (
                  <span key={i} className="aspect-square rounded-[3px] opacity-85" style={{ background: ["#2f9e5a", "#7cc576", "#2f9e5a", "#d6a31c", "#2f9e5a", "#c2453f", "#26262a", "#7cc576"][(i * 5) % 8] }} />
                ))}
              </div>
            </ReportCard>
            <ReportCard k="Yearly" title="365-day heatmap" stat="3,500" statLabel="hours">
              <div className="mx-auto grid w-full max-w-[220px] grid-flow-col grid-rows-7 gap-[3px]">
                {Array.from({ length: 7 * 18 }, (_, i) => (
                  <span key={i} className="aspect-square rounded-[2px]" style={{ background: ["#1d1d20", "#4a2418", "#8a3a1f", "#d4542a", "#ff8f6b"][(i * 7 + (i >> 3)) % 5] }} />
                ))}
              </div>
            </ReportCard>
          </div>

          <div className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-4">
            {[
              [24, "hours on every timeline"],
              [1440, "minutes, each one countable"],
              [365, "days in a year in review"],
              [0, "predefined goals or categories"],
            ].map(([n, l]) => (
              <div key={String(l)} className="bg-ink p-6 md:p-7">
                <div className="serif text-5xl md:text-[3.25rem]"><span data-count={n}>0</span></div>
                <div className="mt-2 text-[13px] text-muted">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WRAPPED */}
      <section className="px-4 py-24 md:px-6">
        <div data-wrapped className="relative mx-auto max-w-[1500px] overflow-hidden bg-[#130a06] px-8 py-24 md:px-20 md:py-36">
          <div data-blob className="pointer-events-none absolute -right-1/4 -top-1/2 h-[140%] w-[90%] rounded-full bg-[conic-gradient(from_0deg,#ff6a3d,#e24d8b,#9887ef,#338ced,#ff6a3d)] opacity-40 blur-[120px]" />
          <div className="relative grid gap-12 lg:grid-cols-2 lg:items-end">
            <div>
              <div className="eyebrow mb-6 !text-paper/70">LIFELOG Wrapped · illustration</div>
              <h2 data-split className="serif text-[clamp(3rem,7vw,7.5rem)] leading-[0.88]">
                Your 2026<br /><em>in review.</em>
              </h2>
            </div>
            <ul className="space-y-1 text-xl md:text-2xl">
              {[
                ["You tracked", 280, "days."],
                ["You recorded", 850, "hours of studying."],
                ["You completed", 5, "goals."],
              ].map(([a, n, b]) => (
                <li key={String(b)} data-rise className="flex items-baseline gap-3 border-b border-white/15 py-4">
                  <span className="text-paper/70">{a}</span>
                  <span className="serif text-5xl md:text-6xl" data-count={n}>0</span>
                  <span className="text-paper/70">{b}</span>
                </li>
              ))}
              <li data-rise className="pt-4 text-paper/70">Your most consistent month was <span className="serif text-3xl italic text-paper">August.</span></li>
            </ul>
          </div>
        </div>
      </section>

      {/* PRINCIPLES */}
      <section id="principles" className="px-6 pb-12 pt-24 md:px-10 md:pb-16 md:pt-32">
        <div className="mx-auto max-w-[1400px]">
          <div className="eyebrow mb-10">Three product decisions</div>
          <div className="grid gap-10 md:grid-cols-3 md:gap-8 lg:gap-12">
            {[
              ["No predefined goals or activities.", "No forced categories, no suggested goals, no prefilled routines. Everything is written by you."],
              ["Actual time tracking, not checkboxes.", "What you did, when you did it, and for how long. The system handles every calculation."],
              ["Reports show facts, not assumptions.", "If you record 10 hours, you see 10 tracked hours. LIFELOG doesn't guess what happened in the other 14."],
            ].map(([t, d], i) => (
              <div key={t} data-rise className="group border-t border-line pt-6 transition-colors duration-500 hover:border-ember">
                <span className="font-mono text-sm text-ember">0{i + 1}</span>
                <h3 className="serif mt-4 text-[1.75rem] leading-[1.05] md:text-[2rem]">{t}</h3>
                <p className="mt-4 max-w-sm leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden px-6 pb-16 pt-16 md:px-10 md:pt-20">
        <div className="mx-auto max-w-[1400px]">
          <h2 data-cta className="serif text-[clamp(2.6rem,6vw,6.5rem)] leading-[0.95] tracking-[-0.025em]">
            <CharLine text="Understand how" />
            <CharLine text="you're living." italic />
          </h2>
          <div className="mt-12 flex flex-col gap-8 border-t border-line pt-10 md:flex-row md:items-center md:justify-between">
            <p className="max-w-md text-muted">The ultimate purpose isn&apos;t to fill every hour of your day. It&apos;s to make sure your time is going towards things that matter to you.</p>
            <Link href="/start" className="group inline-flex h-16 items-center gap-4 self-start rounded-full bg-paper pl-8 pr-3 text-lg font-medium text-ink">
              Start your log — free
              <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-paper transition-transform duration-500 group-hover:rotate-45">
                <ArrowUpRight size={20} />
              </span>
            </Link>
          </div>
        </div>
        <footer className="mx-auto mt-24 flex max-w-[1400px] flex-col gap-6 border-t border-line pt-8 text-[13px] text-faint md:flex-row md:items-center md:justify-between">
          <Logo />
          <span>Your Time. Your Goals. Your Progress.</span>
          <span className="flex gap-5">
            <Link href="/privacy" className="hover:text-paper">Privacy</Link>
            <Link href="/terms" className="hover:text-paper">Terms</Link>
            <span>Private by design · your records are yours alone</span>
          </span>
        </footer>
      </section>
    </div>
  );
}

function CharLine({ text, italic }: { text: string; italic?: boolean }) {
  return (
    <span className={`reveal-mask block pb-[0.08em] ${italic ? "italic text-ember" : ""}`}>
      {text.split("").map((c, i) => (
        <span key={i} className="char inline-block whitespace-pre">
          {c}
        </span>
      ))}
    </span>
  );
}

function LayerPanel({ n, title, q, body, children }: { n: string; title: string; q: string; body: string; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 items-center lg:h-full lg:w-[min(80vw,1000px)] lg:border-l lg:border-line lg:px-14">
      <div className="card grid w-full gap-8 p-6 md:p-10 xl:grid-cols-[1fr_1.1fr] xl:items-center">
        <div>
          <div className="mb-10 flex items-center gap-3 font-mono text-[12px] text-muted">
            <span className="text-ember">{n}</span> <span className="h-px w-10 bg-line-2" /> {title}
          </div>
          <h3 className="serif mb-5 text-4xl leading-[1] md:text-5xl">{q}</h3>
          <p className="text-muted">{body}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Pixel height of one hour on the landing-page timeline. */
const HOUR = 40;

function ReportCard({ k, title, stat, statLabel, children }: { k: string; title: string; stat: string; statLabel: string; children: React.ReactNode }) {
  return (
    <div data-report className="card group flex min-h-[290px] flex-col justify-between p-6 transition-colors hover:border-line-2">
      <div className="flex items-start justify-between">
        <div>
          <div className="eyebrow mb-1">{k}</div>
          <div className="text-[15px]">{title}</div>
        </div>
        <ArrowUpRight size={18} className="text-faint transition-all group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-ember" />
      </div>
      <div className="flex flex-1 items-center py-6">
        <div className="w-full">{children}</div>
      </div>
      <div className="flex items-baseline gap-2 border-t border-line pt-4">
        <span className="serif text-3xl">{stat}</span>
        <span className="text-[13px] text-muted">{statLabel}</span>
      </div>
    </div>
  );
}
