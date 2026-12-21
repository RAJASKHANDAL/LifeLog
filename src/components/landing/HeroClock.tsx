"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

/** The example day from the product spec, drawn on a 24-hour dial. */
const ARCS = [
  { s: 0, e: 6, c: "#9887ef", n: "Sleeping" },
  { s: 6, e: 7, c: "#00a888", n: "Exercise" },
  { s: 7, e: 8, c: "#d28e05", n: "Breakfast" },
  { s: 8, e: 10, c: "#338ced", n: "DSA Preparation" },
  { s: 10, e: 11, c: "#5f5d58", n: "Break" },
  { s: 11, e: 13, c: "#e76624", n: "Project Development" },
  { s: 13, e: 14, c: "#d28e05", n: "Lunch" },
  { s: 14, e: 16, c: "#338ced", n: "DSA Preparation" },
  { s: 16, e: 18, c: "#e24d8b", n: "Personal Time" },
  { s: 22, e: 24, c: "#9887ef", n: "Sleeping" },
];

const R = 150;
const GAP = 0.06;

export function HeroClock() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const arcs = gsap.utils.toArray<SVGCircleElement>("[data-arc]");
        const tl = gsap.timeline({ delay: 0.6 });
        tl.from("[data-ring]", { scale: 0.6, opacity: 0, transformOrigin: "50% 50%", duration: 1.4, ease: "expo.out" });
        arcs.forEach((a) => {
          const len = Number(a.dataset.len);
          tl.fromTo(a, { strokeDasharray: `0 24` }, { strokeDasharray: `${len} ${24 - len}`, duration: 0.35 + len * 0.06, ease: "power2.inOut" }, "-=0.18");
        });
        tl.fromTo("[data-hand]", { rotate: 0 }, { rotate: 18 * 15, svgOrigin: "200 200", duration: 3.2, ease: "power2.inOut" }, 0.8);
        const o = { v: 0 };
        tl.to(o, { v: 20, duration: 3, ease: "power2.out", onUpdate: () => {
          const el = ref.current?.querySelector("[data-tracked]");
          if (el) el.textContent = String(Math.round(o.v));
        } }, 0.8);
        tl.from("[data-untracked]", { opacity: 0, duration: 0.8 }, "-=0.4");
        gsap.to("[data-spin]", { rotate: 360, svgOrigin: "200 200", duration: 120, repeat: -1, ease: "none" });
        gsap.to("[data-float]", { y: -10, duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut", stagger: 0.6 });
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className="relative mx-auto aspect-square w-full max-w-[560px]">
      <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label="An example day on a 24-hour dial: 20 hours tracked, 4 hours untracked">
        <g data-spin>
          {Array.from({ length: 96 }, (_, i) => (
            <line
              key={i}
              x1="200"
              y1="12"
              x2="200"
              y2={i % 4 === 0 ? 22 : 16}
              stroke="#edeae3"
              strokeOpacity={i % 24 === 0 ? 0.7 : i % 4 === 0 ? 0.25 : 0.1}
              transform={`rotate(${i * 3.75} 200 200)`}
            />
          ))}
        </g>
        <g data-ring>
          <circle cx="200" cy="200" r={R} fill="none" stroke="rgba(237,234,227,0.06)" strokeWidth="30" />
          {/* untracked 18–22 */}
          <circle
            data-untracked
            cx="200"
            cy="200"
            r={R}
            fill="none"
            stroke="rgba(237,234,227,0.35)"
            strokeWidth="1"
            pathLength={24}
            strokeDasharray="4 20"
            strokeDashoffset={-18}
            transform="rotate(-90 200 200)"
          />
          {ARCS.map((a, i) => {
            const len = a.e - a.s - GAP;
            return (
              <circle
                key={i}
                data-arc
                data-len={len}
                cx="200"
                cy="200"
                r={R}
                fill="none"
                stroke={a.c}
                strokeWidth="30"
                pathLength={24}
                strokeDasharray={`${len} ${24 - len}`}
                strokeDashoffset={-(a.s + GAP / 2)}
                transform="rotate(-90 200 200)"
              >
                <title>{`${a.n} · ${String(a.s).padStart(2, "0")}:00–${String(a.e % 24).padStart(2, "0")}:00`}</title>
              </circle>
            );
          })}
          <circle cx="200" cy="200" r="112" fill="none" stroke="rgba(237,234,227,0.08)" />
        </g>
        {[
          ["00", 200, 102],
          ["06", 300, 203],
          ["12", 200, 306],
          ["18", 100, 203],
        ].map(([t, x, y]) => (
          <text key={String(t)} x={x} y={y} fill="#7d7a73" fontSize="10" textAnchor="middle" fontFamily="var(--font-geist-mono)">
            {t}
          </text>
        ))}
        <g data-hand>
          <line x1="200" y1="82" x2="200" y2="36" stroke="#ff6a3d" strokeWidth="1.5" />
          <circle cx="200" cy="36" r="4" fill="#ff6a3d" />
        </g>
      </svg>

      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="text-center">
          <div className="serif text-7xl leading-none md:text-8xl">
            <span data-tracked>20</span>
            <span className="text-3xl text-muted">h</span>
          </div>
          <div className="eyebrow mt-2">tracked today</div>
        </div>
      </div>

      <div data-float className="absolute -bottom-[4%] right-[2%] rounded-2xl border border-dashed border-line-2 bg-ink/80 px-4 py-3 backdrop-blur">
        <div className="eyebrow !text-[10px]">18:00–22:00</div>
        <div className="text-sm text-muted">4h untracked — not wasted</div>
      </div>
    </div>
  );
}
