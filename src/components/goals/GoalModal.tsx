"use client";

import { useState } from "react";
import { addDays, addMonths, addWeeks, addYears, differenceInCalendarDays, format, parseISO } from "date-fns";
import clsx from "clsx";
import { X } from "lucide-react";
import { Button, Field, Modal } from "@/components/ui";
import { useLifelog } from "@/store/lifelog";
import { useActivityNames } from "@/hooks/useLifelogData";
import { normName } from "@/lib/format";
import type { Goal } from "@/lib/types";

const PRESETS = [
  { id: "1w", label: "1 week", fn: (d: Date) => addWeeks(d, 1) },
  { id: "2w", label: "2 weeks", fn: (d: Date) => addWeeks(d, 2) },
  { id: "1m", label: "1 month", fn: (d: Date) => addMonths(d, 1) },
  { id: "3m", label: "3 months", fn: (d: Date) => addMonths(d, 3) },
  { id: "6m", label: "6 months", fn: (d: Date) => addMonths(d, 6) },
  { id: "1y", label: "1 year", fn: (d: Date) => addYears(d, 1) },
  { id: "custom", label: "Custom", fn: (d: Date) => d },
] as const;

export function GoalModal({
  open,
  goal,
  onClose,
  onSaved,
}: {
  open: boolean;
  goal?: Goal;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={goal ? "Edit goal" : "Create new goal"} eyebrow="In your own words" width="max-w-xl">
      {open && <GoalForm goal={goal} onDone={(id) => { onClose(); if (id) onSaved?.(id); }} />}
    </Modal>
  );
}

function GoalForm({ goal, onDone }: { goal?: Goal; onDone: (id?: string) => void }) {
  const { addGoal, updateGoal } = useLifelog();
  const allNames = useActivityNames();
  const [title, setTitle] = useState(goal?.title ?? "");
  const [description, setDescription] = useState(goal?.description ?? "");
  const [startDate, setStartDate] = useState(goal?.startDate ?? format(new Date(), "yyyy-MM-dd"));
  const [preset, setPreset] = useState<string>(goal ? "custom" : "3m");
  const [customDays, setCustomDays] = useState(
    goal ? String(differenceInCalendarDays(parseISO(goal.endDate), parseISO(goal.startDate))) : "30"
  );
  const [linked, setLinked] = useState<string[]>(goal?.linkedNames ?? []);
  const [linkInput, setLinkInput] = useState("");

  const start = parseISO(startDate);
  const p = PRESETS.find((x) => x.id === preset)!;
  const end = preset === "custom" ? addDays(start, Math.max(1, parseInt(customDays) || 1)) : p.fn(start);
  const days = differenceInCalendarDays(end, start);
  const valid = title.trim() && !isNaN(+start) && days > 0;

  const addLink = (n: string) => {
    const v = n.trim();
    if (!v || linked.some((l) => normName(l) === normName(v))) return;
    setLinked([...linked, v]);
    setLinkInput("");
  };

  const save = () => {
    if (!valid) return;
    const data = {
      title: title.trim(),
      description: description.trim(),
      startDate,
      endDate: format(end, "yyyy-MM-dd"),
      durationLabel: preset === "custom" ? `${days} days` : p.label,
      linkedNames: linked,
    };
    if (goal) {
      updateGoal(goal.id, data);
      onDone(goal.id);
    } else onDone(addGoal(data));
  };

  const suggestions = allNames.filter((n) => !linked.some((l) => normName(l) === normName(n))).slice(0, 8);

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field label="Goal name">
        <input autoFocus className="input" placeholder="Write your own goal" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />
      </Field>
      <Field label="Description" hint="Optional">
        <textarea className="input min-h-[84px] resize-none" placeholder="Why does it matter to you?" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={400} />
      </Field>
      <div>
        <div className="mb-1.5 text-[13px] text-muted">Duration</div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((x) => (
            <button
              type="button"
              key={x.id}
              onClick={() => setPreset(x.id)}
              className={clsx(
                "rounded-full border px-3.5 py-1.5 text-[13px] transition-colors",
                preset === x.id ? "border-paper bg-paper text-ink" : "border-line-2 text-muted hover:text-paper"
              )}
            >
              {x.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start date">
          <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
        </Field>
        {preset === "custom" ? (
          <Field label="Length (days)">
            <input type="number" min={1} max={3650} className="input font-mono" value={customDays} onChange={(e) => setCustomDays(e.target.value)} />
          </Field>
        ) : (
          <div />
        )}
      </div>
      <div className="flex items-center justify-between rounded-2xl border border-line bg-white/[0.02] px-4 py-3">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-faint">End date · calculated</div>
          <div className="serif text-2xl">{isNaN(+end) ? "—" : format(end, "d MMMM yyyy")}</div>
        </div>
        <div className="text-right font-mono text-[13px] text-muted">{days > 0 ? `${days} days` : ""}</div>
      </div>

      <div>
        <div className="mb-1.5 flex justify-between text-[13px] text-muted">
          <span>Count these activities towards this goal</span>
          <span className="text-[12px] text-faint">Optional</span>
        </div>
        <div className="flex flex-wrap gap-2 rounded-xl border border-line-2 bg-ink-2 p-2">
          {linked.map((l) => (
            <span key={l} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] py-1 pl-3 pr-1.5 text-[13px]">
              {l}
              <button type="button" onClick={() => setLinked(linked.filter((x) => x !== l))} className="rounded-full p-0.5 text-muted hover:text-paper" aria-label={`Remove ${l}`}>
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            className="min-w-[160px] flex-1 bg-transparent px-2 py-1 text-[14px] outline-none placeholder:text-faint"
            placeholder="Type an activity name, press Enter"
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLink(linkInput);
              }
            }}
          />
        </div>
        {suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]">
            <span className="text-faint">From your records:</span>
            {suggestions.map((s) => (
              <button type="button" key={s} onClick={() => addLink(s)} className="rounded-full border border-line px-2.5 py-0.5 text-muted hover:border-line-2 hover:text-paper">
                + {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={() => onDone()}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid}>
          {goal ? "Save goal" : "Create goal"}
        </Button>
      </div>
    </form>
  );
}
