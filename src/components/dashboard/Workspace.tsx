"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button, Modal } from "@/components/ui";
import { useLifelog } from "@/store/lifelog";
import type { Snapshot } from "@/server/data";
import type { Activity, Goal } from "@/lib/types";

const REFRESH_AFTER = 60_000;

/** Fills the store with the server's data before anything below it renders, then keeps the two in step. */
export function Workspace({ initial, children }: { initial: Snapshot; children: ReactNode }) {
  useState(() => useLifelog.getState().hydrate(initial));

  useEffect(() => {
    let hiddenAt = 0;
    // pick up changes made on another device when the user comes back to this tab
    const onVisible = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > REFRESH_AFTER) void useLifelog.getState().refresh();
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (useLifelog.getState().pending > 0) e.preventDefault();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, []);

  return (
    <>
      {children}
      <SaveError />
    </>
  );
}

function SaveError() {
  const { syncError, dismissError } = useLifelog();
  if (!syncError) return null;
  return (
    <div role="alert" className="fixed inset-x-4 bottom-4 z-[70] mx-auto flex max-w-lg items-start gap-3 rounded-2xl border border-[#c2453f]/50 bg-ink-2 p-4 text-sm shadow-2xl">
      <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#ff8a84]" />
      <span className="flex-1">{syncError}</span>
      <button onClick={dismissError} aria-label="Dismiss" className="text-muted hover:text-paper">
        <X size={16} />
      </button>
    </div>
  );
}

/** Where the app kept everything before accounts existed. */
const OLD_KEY = "lifelog:v1";

function readOldLog(): { activities: Activity[]; goals: Goal[] } | null {
  try {
    const s = JSON.parse(localStorage.getItem(OLD_KEY) ?? "null")?.state;
    if (!Array.isArray(s?.activities) || !Array.isArray(s?.goals)) return null;
    return s.activities.length + s.goals.length > 0 ? { activities: s.activities, goals: s.goals } : null;
  } catch {
    return null;
  }
}

/** Offers to move records saved in this browser into the account. The local copy goes only once that succeeded. */
export function OldLogImport() {
  const mergeData = useLifelog((s) => s.mergeData);
  const [old, setOld] = useState(readOldLog);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  if (!old) return null;

  const forget = () => {
    localStorage.removeItem(OLD_KEY);
    setOld(null);
  };

  return (
    <div className="card mb-6 flex flex-col items-start gap-4 border-ember/30 p-6 md:flex-row md:items-center md:justify-between">
      <div>
        <div className="serif text-2xl">Records found in this browser</div>
        <p className="mt-1 text-sm text-muted">
          {old.activities.length} activities and {old.goals.length} goals were saved here before you had an account. Add them to it?
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="ghost" disabled={busy} onClick={() => setConfirm(true)}>Discard</Button>
        <Button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            if (await mergeData(old)) forget();
            setBusy(false);
          }}
        >
          {busy ? "Adding…" : "Add to my account"}
        </Button>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Discard these records?" eyebrow="Please confirm">
        <p className="mb-6 text-sm text-muted">They exist only in this browser, so this permanently deletes them. Your account is not affected.</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
          <Button variant="danger" onClick={forget}>Discard</Button>
        </div>
      </Modal>
    </div>
  );
}
