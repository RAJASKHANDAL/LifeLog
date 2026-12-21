"use client";

import { useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { Download, Upload } from "lucide-react";
import { Button, Field, Modal, PageHeader, Reveal, Section, Segmented } from "@/components/ui";
import { useLifelog } from "@/store/lifelog";

export default function SettingsPage() {
  const { profile, prefs, activities, goals, setName: saveName, updatePrefs, loadDemo, clearAll, importData, pending } = useLifelog();
  const [name, setName] = useState(profile?.name ?? "");
  const [saved, setSaved] = useState(false);
  const [confirm, setConfirm] = useState<null | "clear" | "logout" | "demo">(null);
  const [msg, setMsg] = useState("");
  const [importFile, setImportFile] = useState<File | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), profile, prefs, activities, goals }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `lifelog-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const onImport = async (f: File) => {
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.activities) || !Array.isArray(d.goals)) throw new Error("bad");
      setMsg("Importing…");
      if (!(await importData(d))) return setMsg("");
      setMsg(`Imported ${d.activities.length} records and ${d.goals.length} goals.`);
    } catch {
      setMsg("That file isn't a LIFELOG export.");
    }
  };

  return (
    <Reveal>
      <PageHeader eyebrow="Settings" title={<>Your <em className="text-ember">private</em> workspace</>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Profile">
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!name.trim() || !(await saveName(name.trim()))) return;
              setSaved(true);
              setTimeout(() => setSaved(false), 1800);
            }}
          >
            <Field label="Name">
              <input className="input" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Email" hint="From your Google account">
              <input className="input opacity-60" type="email" value={profile?.email ?? ""} readOnly />
            </Field>
            <Button type="submit">{saved ? "Saved ✓" : "Save profile"}</Button>
          </form>
        </Section>

        <Section title="Preferences">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm">Week starts on</div>
                <div className="text-[12px] text-faint">Used by weekly and monthly reports</div>
              </div>
              <Segmented value={String(prefs.weekStartsOn) as "0" | "1"} onChange={(v) => updatePrefs({ weekStartsOn: +v as 0 | 1 })} options={[{ value: "1", label: "Monday" }, { value: "0", label: "Sunday" }]} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="text-sm">Time format</div>
              <Segmented value={prefs.timeFormat} onChange={(v) => updatePrefs({ timeFormat: v })} options={[{ value: "24h", label: "24-hour" }, { value: "12h", label: "12-hour" }]} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm">Timezone</div>
                <div className="text-[12px] text-faint">Days are grouped in your local time; timestamps stored in UTC</div>
              </div>
              <span className="font-mono text-[13px] text-muted">{tz}</span>
            </div>
          </div>
        </Section>

        <Section title="Your data" eyebrow={`${activities.length} records · ${goals.length} goals`}>
          <p className="mb-5 text-sm text-muted">
            Your log is saved to your account and only you can see it. Export a copy any time. Importing a file replaces your current records.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportData}><Download size={15} /> Export JSON</Button>
            <Button variant="outline" onClick={() => file.current?.click()}><Upload size={15} /> Import JSON</Button>
            <input ref={file} type="file" accept="application/json" hidden onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = ""; // lets the same file be chosen again
                if (f) setImportFile(f);
              }} />
          </div>
          {msg && <p className="mt-3 text-[13px] text-mint">{msg}</p>}
        </Section>

        <Section title="Example data & reset">
          <p className="mb-5 text-sm text-muted">Example data is only for exploring. It replaces your current records.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setConfirm("demo")}>Load example data</Button>
            <Button variant="danger" onClick={() => setConfirm("clear")}>Clear all records & goals</Button>
            <Button variant="ghost" onClick={() => setConfirm("logout")}>Sign out</Button>
          </div>
        </Section>
      </div>

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm === "clear" ? "Clear everything?" : confirm === "demo" ? "Load example data?" : "Sign out?"}
        eyebrow="Please confirm"
      >
        <p className="mb-6 text-sm text-muted">
          {confirm === "clear" && "All activities and goals in your account will be permanently removed, on every device."}
          {confirm === "demo" && "Your current activities and goals will be replaced by example data."}
          {confirm === "logout" && "Your records stay safe in your account. Sign in again any time."}
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button>
          <Button
            variant={confirm === "demo" ? "primary" : "danger"}
            disabled={pending > 0}
            onClick={() => {
              if (confirm === "clear") void clearAll();
              if (confirm === "demo") void loadDemo();
              // a full page load, so nothing of this account stays in memory
              if (confirm === "logout") void signOut({ redirectTo: "/" });
              setConfirm(null);
            }}
          >
            Confirm
          </Button>
        </div>
      </Modal>

      <Modal open={!!importFile} onClose={() => setImportFile(null)} title="Replace your records?" eyebrow="Please confirm">
        <p className="mb-6 text-sm text-muted">
          Importing {importFile?.name} replaces all {activities.length} records and {goals.length} goals in your account.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setImportFile(null)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              if (importFile) void onImport(importFile);
              setImportFile(null);
            }}
          >
            Replace
          </Button>
        </div>
      </Modal>
    </Reveal>
  );
}
