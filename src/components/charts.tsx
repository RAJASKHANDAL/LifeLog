"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtDur, fmtPct } from "@/lib/format";
import { LEVEL_META, type Comparison, type NameTotal } from "@/lib/analytics";
import { OTHER, UNTRACKED } from "@/hooks/useLifelogData";

const tick = { fill: "#7d7a73", fontSize: 11, fontFamily: "var(--font-geist-mono)" };

function TipBox({ title, rows }: { title: string; rows: { label: string; value: string; color?: string }[] }) {
  return (
    <div className="rounded-xl border border-line-2 bg-ink/95 px-3 py-2 text-[12px] shadow-xl backdrop-blur">
      <div className="mb-1 text-muted">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2">
          {r.color && <span className="h-2 w-2 rounded-sm" style={{ background: r.color }} />}
          <span>{r.label}</span>
          <span className="ml-auto pl-4 font-mono">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Four even steps in round hours (0, 1, 2, 3, 4h), so little data doesn't give ticks like 0.65h. */
function hourTicks(maxMinutes: number) {
  const h = maxMinutes / 60;
  const step = [0.5, 1, 2, 3, 4, 6].find((s) => s * 4 >= h) ?? Math.ceil(h / 40) * 10;
  return [0, 1, 2, 3, 4].map((n) => n * step);
}

/** Single-series bars of minutes (rendered in hours). */
export function MinutesBars({
  data,
  height = 220,
  color = "#edeae3",
  highlight,
  label = "Tracked",
}: {
  data: { label: string; minutes: number; title?: string }[];
  height?: number;
  color?: string;
  highlight?: number;
  label?: string;
}) {
  const ticks = hourTicks(Math.max(0, ...data.map((d) => d.minutes)));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data.map((d) => ({ ...d, hours: d.minutes / 60 }))} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="rgba(237,234,227,0.06)" />
        <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
        <YAxis tick={tick} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}h`} width="auto" ticks={ticks} domain={[0, ticks[4]]} />
        <Tooltip
          cursor={{ fill: "rgba(255,255,255,0.04)", stroke: "none" }}
          content={({ active, payload }) =>
            active && payload?.[0] ? (
              <TipBox
                title={(payload[0].payload as { title?: string; label: string }).title ?? payload[0].payload.label}
                rows={[{ label, value: fmtDur(payload[0].payload.minutes), color }]}
              />
            ) : null
          }
        />
        <Bar dataKey="hours" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive animationDuration={900}>
          {data.map((d, i) => (
            <Cell key={i} fill={highlight === undefined || highlight === i ? color : `${color}55`} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Donut({
  items,
  untracked,
  colorOf,
  center,
}: {
  items: NameTotal[];
  untracked?: number;
  colorOf: (n: string) => string;
  center?: React.ReactNode;
}) {
  const top = items.slice(0, 7);
  const rest = items.slice(7).reduce((s, n) => s + n.minutes, 0);
  const data = [
    ...top.map((n) => ({ name: n.name, minutes: n.minutes, color: colorOf(n.name) })),
    ...(rest ? [{ name: "Other", minutes: rest, color: OTHER }] : []),
    ...(untracked && untracked > 0 ? [{ name: "Untracked", minutes: untracked, color: UNTRACKED }] : []),
  ];
  const total = data.reduce((s, d) => s + d.minutes, 0);
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[200px_1fr]">
      <div className="relative mx-auto h-[200px] w-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="minutes"
              nameKey="name"
              innerRadius={68}
              outerRadius={96}
              paddingAngle={1.2}
              stroke="#111113"
              strokeWidth={2}
              startAngle={90}
              endAngle={-270}
              animationDuration={900}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) =>
                active && payload?.[0] ? (
                  <TipBox
                    title={String(payload[0].name)}
                    rows={[
                      {
                        label: `${Math.round(((payload[0].value as number) / total) * 100)}%`,
                        value: fmtDur(payload[0].value as number),
                        color: (payload[0].payload as { color: string }).color,
                      },
                    ]}
                  />
                ) : null
              }
            />
          </PieChart>
        </ResponsiveContainer>
        {center && <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">{center}</div>}
      </div>
      <ul className="space-y-2">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-2.5 text-[13px]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: d.color, outline: d.name === "Untracked" ? "1px dashed #5f5d58" : undefined }} />
            <span className={d.name === "Untracked" ? "text-muted" : ""}>{d.name}</span>
            <span className="ml-auto font-mono text-muted">{fmtDur(d.minutes)}</span>
            <span className="w-10 text-right font-mono text-[11px] text-faint">{Math.round((d.minutes / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function NameBars({ items, colorOf, limit = 8 }: { items: NameTotal[]; colorOf: (n: string) => string; limit?: number }) {
  const max = items[0]?.minutes || 1;
  return (
    <ul className="space-y-4">
      {items.slice(0, limit).map((n) => (
        <li key={n.key}>
          <div className="mb-1 flex justify-between text-[13px]">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-sm" style={{ background: colorOf(n.name) }} />
              {n.name}
            </span>
            <span className="font-mono text-muted">{fmtDur(n.minutes)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/5">
            <div className="h-full rounded-full" style={{ width: `${(n.minutes / max) * 100}%`, background: colorOf(n.name) }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ComparisonList({ rows, prevLabel }: { rows: Comparison[]; prevLabel: string }) {
  if (!rows.length) return <p className="text-sm text-muted">Nothing to compare yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-faint">
            <th className="pb-2 font-normal">Activity</th>
            <th className="pb-2 text-right font-normal">Now</th>
            <th className="pb-2 text-right font-normal">{prevLabel}</th>
            <th className="pb-2 text-right font-normal">Change</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 8).map((r) => (
            <tr key={r.key} className="border-t border-line">
              <td className="py-2.5">{r.name}</td>
              <td className="py-2.5 text-right font-mono">{fmtDur(r.current, { zero: "—" })}</td>
              <td className="py-2.5 text-right font-mono text-muted">{fmtDur(r.previous, { zero: "—" })}</td>
              <td className="py-2.5 text-right font-mono">
                <span className={r.change > 0 ? "text-mint" : r.change < 0 ? "text-ember-2" : "text-muted"}>
                  {r.change > 0 ? "▲ " : r.change < 0 ? "▼ " : ""}
                  {fmtPct(r.change)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Legend() {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-faint">
      {LEVEL_META.map((l) => (
        <span key={l.label} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.color }} />
          {l.label}
        </span>
      ))}
      <span className="w-full text-faint/80">Colours describe how complete the record is — not a judgement of the day.</span>
    </div>
  );
}
