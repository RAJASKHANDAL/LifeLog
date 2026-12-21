"use client";

import { useMemo, useState } from "react";
import { addDays, addMinutes, differenceInMinutes, format, parse, parseISO, startOfDay } from "date-fns";
import { AlertTriangle, Moon } from "lucide-react";
import { Button, Field, Modal, Segmented } from "@/components/ui";
import { useLifelog } from "@/store/lifelog";
import { overlapping } from "@/lib/analytics";
import { fmtDur, fmtTime } from "@/lib/format";
import { useActivityNames } from "@/hooks/useLifelogData";
import type { Activity } from "@/lib/types";

export interface ActivityDraft {
  /** existing activity to edit */
  activity?: Activity;
  /** default start when creating */
  start?: Date;
  end?: Date;
}

export function ActivityModal({ draft, onClose }: { draft: ActivityDraft | null; onClose: () => void }) {
  return (
    <Modal
      open={!!draft}
      onClose={onClose}
      title={draft?.activity ? "Edit activity" : "Add activity"}
      eyebrow="What did you do?"
    >
      {draft && <ActivityForm key={draft.activity?.id ?? String(draft.start)} draft={draft} onDone={onClose} />}
    </Modal>
  );
}

function ActivityForm({ draft, onDone }: { draft: ActivityDraft; onDone: () => void }) {
  const { activities, addActivity, updateActivity, deleteActivity, prefs } = useLifelog();
  const names = useActivityNames();

  const initStart = draft.activity ? parseISO(draft.activity.start) : draft.start ?? new Date();
  const initEnd = draft.activity ? parseISO(draft.activity.end) : draft.end ?? addMinutes(initStart, 60);
  const initMin = Math.max(1, differenceInMinutes(initEnd, initStart));

  const [mode, setMode] = useState<"range" | "quick">("range");
  const [title, setTitle] = useState(draft.activity?.title ?? "");
  const [date, setDate] = useState(format(initStart, "yyyy-MM-dd"));
  const [startT, setStartT] = useState(format(initStart, "HH:mm"));
  const [endT, setEndT] = useState(format(initEnd, "HH:mm"));
  const [durH, setDurH] = useState(String(Math.floor(initMin / 60)));
  const [durM, setDurM] = useState(String(initMin % 60));
  const [confirmOverlap, setConfirmOverlap] = useState(false);

  const computed = useMemo(() => {
    const base = startOfDay(parse(date, "yyyy-MM-dd", new Date()));
    const start = parse(startT, "HH:mm", base);
    if (isNaN(+start)) return null;
    let end: Date;
    if (mode === "range") {
      end = parse(endT, "HH:mm", base);
      if (isNaN(+end)) return null;
      if (end <= start) end = addDays(end, 1); // crosses midnight
    } else {
      const mins = (parseInt(durH || "0") || 0) * 60 + (parseInt(durM || "0") || 0);
      if (mins <= 0) return null;
      end = addMinutes(start, mins);
    }
    const minutes = differenceInMinutes(end, start);
    return { start, end, minutes, crosses: format(end, "yyyy-MM-dd") !== format(start, "yyyy-MM-dd") };
  }, [date, startT, endT, durH, durM, mode]);

  const clashes = useMemo(
    () => (computed ? overlapping(activities, computed.start, computed.end, draft.activity?.id) : []),
    [activities, computed, draft.activity?.id]
  );

  const tooLong = computed && computed.minutes > 24 * 60;
  const canSave = !!computed && title.trim().length > 0 && !tooLong;

  const save = () => {
    if (!computed || !canSave) return;
    if (clashes.length && !confirmOverlap) {
      setConfirmOverlap(true);
      return;
    }
    const payload = { title, start: computed.start, end: computed.end };
    if (draft.activity) updateActivity(draft.activity.id, payload, confirmOverlap);
    else addActivity(payload, confirmOverlap);
    onDone();
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <Field label="Activity" hint="Write it in your own words">
        <input
          autoFocus
          className="input"
          list="lifelog-names"
          placeholder="What did you actually do?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
        />
        <datalist id="lifelog-names">
          {names.slice(0, 40).map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </Field>

      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] text-muted">Record with</span>
        <Segmented
          value={mode}
          onChange={(v) => {
            if (v === "quick" && computed) {
              setDurH(String(Math.floor(computed.minutes / 60)));
              setDurM(String(computed.minutes % 60));
            }
            if (v === "range" && computed) setEndT(format(computed.end, "HH:mm"));
            setMode(v);
          }}
          options={[
            { value: "range", label: "Start & end" },
            { value: "quick", label: "Start & duration" },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label="Start time">
          <input type="time" className="input font-mono" value={startT} onChange={(e) => setStartT(e.target.value)} required />
        </Field>
        {mode === "range" ? (
          <Field label="End time" hint={computed?.crosses ? "next day" : undefined}>
            <input type="time" className="input font-mono" value={endT} onChange={(e) => setEndT(e.target.value)} required />
          </Field>
        ) : (
          <Field label="Duration">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input type="number" min={0} max={24} className="input pr-8 font-mono" value={durH} onChange={(e) => setDurH(e.target.value)} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-faint">h</span>
              </div>
              <div className="relative flex-1">
                <input type="number" min={0} max={59} className="input pr-8 font-mono" value={durM} onChange={(e) => setDurM(e.target.value)} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-faint">m</span>
              </div>
            </div>
          </Field>
        )}
        <div className="flex flex-col justify-end">
          <div className="rounded-xl border border-line bg-white/[0.02] px-4 py-2.5">
            <div className="text-[11px] uppercase tracking-wider text-faint">{mode === "range" ? "Duration" : "Ends at"}</div>
            <div className="font-mono text-[15px]">
              {computed ? (mode === "range" ? fmtDur(computed.minutes) : fmtTime(computed.end, prefs)) : "—"}
            </div>
          </div>
        </div>
      </div>

      {computed?.crosses && (
        <p className="flex items-center gap-2 text-[13px] text-muted">
          <Moon size={14} className="text-mint" /> Crosses midnight — ends {format(computed.end, "EEE d MMM")} at {fmtTime(computed.end, prefs)}. Time is split across both days in reports.
        </p>
      )}
      {tooLong && <p className="text-[13px] text-[#ff8a84]">A single record can be at most 24 hours.</p>}

      {clashes.length > 0 && (
        <div className="rounded-xl border border-[#d6a31c]/30 bg-[#d6a31c]/[0.07] p-4 text-[13px]">
          <div className="mb-1.5 flex items-center gap-2 font-medium text-[#f3c55a]">
            <AlertTriangle size={14} /> Overlaps {clashes.length} existing record{clashes.length > 1 ? "s" : ""}
          </div>
          <ul className="space-y-0.5 text-muted">
            {clashes.slice(0, 3).map((c) => (
              <li key={c.id}>
                {c.title} · {fmtTime(parseISO(c.start), prefs)}–{fmtTime(parseISO(c.end), prefs)}
              </li>
            ))}
          </ul>
          {confirmOverlap && <p className="mt-2 text-paper">Press save again to keep both records.</p>}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-2">
        {draft.activity ? (
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              deleteActivity(draft.activity!.id);
              onDone();
            }}
          >
            Delete
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSave}>
            {confirmOverlap ? "Save anyway" : draft.activity ? "Save changes" : "Add activity"}
          </Button>
        </div>
      </div>
    </form>
  );
}
