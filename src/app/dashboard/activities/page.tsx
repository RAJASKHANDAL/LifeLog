"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { differenceInMinutes, format, parseISO } from "date-fns";
import { Search } from "lucide-react";
import { Empty, PageHeader, Reveal } from "@/components/ui";
import { ActivityModal, type ActivityDraft } from "@/components/tracker/ActivityModal";
import { fmtDur, fmtTime, normName } from "@/lib/format";
import { useColors } from "@/hooks/useLifelogData";
import { useLifelog } from "@/store/lifelog";

const PAGE = 30;

export default function ActivitiesPage() {
  const { activities, prefs } = useLifelog();
  const color = useColors();
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [draft, setDraft] = useState<ActivityDraft | null>(null);

  const groups = useMemo(() => {
    const nq = normName(q);
    const list = [...activities]
      .filter((a) => !nq || normName(a.title).includes(nq))
      .sort((a, b) => b.start.localeCompare(a.start));
    const map = new Map<string, typeof list>();
    for (const a of list) {
      const k = format(parseISO(a.start), "yyyy-MM-dd");
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(a);
    }
    return [...map.entries()];
  }, [activities, q]);

  const total = groups.reduce((s, [, l]) => s + l.reduce((x, a) => x + differenceInMinutes(parseISO(a.end), parseISO(a.start)), 0), 0);

  return (
    <Reveal>
      <PageHeader eyebrow="Activity history" title={<>Everything you <em className="text-ember">recorded</em></>}>
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input !w-72 !rounded-full !pl-10" placeholder="Search your activities" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} />
        </div>
      </PageHeader>
      {q && (
        <p data-reveal className="mb-6 text-sm text-muted">
          “{q}” — {groups.reduce((s, [, l]) => s + l.length, 0)} records · <span className="text-paper">{fmtDur(total)}</span> in total
        </p>
      )}
      {groups.length === 0 ? (
        <Empty title={q ? "No matching records" : "No records yet"}>
          <Link href="/dashboard/tracker" className="text-ember">Open the 24-hour tracker</Link> to add one.
        </Empty>
      ) : (
        <div className="space-y-8">
          {groups.slice(0, shown).map(([day, list]) => (
            <section key={day} data-reveal className="grid gap-3 md:grid-cols-[180px_1fr]">
              <Link href={`/dashboard/tracker?date=${day}`} className="group md:sticky md:top-6 md:self-start">
                <div className="serif text-2xl group-hover:text-ember">{format(parseISO(day), "EEE d MMM")}</div>
                <div className="font-mono text-[11px] text-faint">
                  {format(parseISO(day), "yyyy")} · {list.length} records
                </div>
              </Link>
              <ul className="card divide-y divide-line overflow-hidden">
                {list.map((a) => {
                  const s = parseISO(a.start);
                  const e = parseISO(a.end);
                  return (
                    <li key={a.id}>
                      <button onClick={() => setDraft({ activity: a })} className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-white/[0.03]">
                        <span className="w-28 shrink-0 font-mono text-[12px] text-muted">
                          {fmtTime(s, prefs)}–{fmtTime(e, prefs)}
                        </span>
                        <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: color(a.title) }} />
                        <span className="flex-1 truncate text-[14px]">{a.title}</span>
                        <span className="font-mono text-[12px] text-muted">{fmtDur(differenceInMinutes(e, s))}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {shown < groups.length && (
            <div className="text-center">
              <button onClick={() => setShown(shown + PAGE)} className="rounded-full border border-line-2 px-5 py-2 text-sm text-muted hover:text-paper">
                Show more days
              </button>
            </div>
          )}
        </div>
      )}
      <ActivityModal draft={draft} onClose={() => setDraft(null)} />
    </Reveal>
  );
}
