import { ChevronDown, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Field, Input, PageTitle, Segmented } from "../components/ui";
import { useStore } from "../lib/store";
import { BIBLE_TRANSLATIONS, PLAN, type Settings as SettingsType } from "../lib/types";
import { QualityChecks } from "../components/QualityChecks";
import { COMMAND_EXAMPLES } from "../lib/commands";
import { SpeechCheck } from "../components/SpeechCheck";

export function Settings() {
  const { user, settings, saveSettings, updateUser } = useStore();
  const [draft, setDraft] = useState<SettingsType>(settings);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2400);
    return () => clearTimeout(t);
  }, [saved]);

  const set = <K extends keyof SettingsType>(k: K, v: SettingsType[K]) => setDraft((d) => ({ ...d, [k]: v }));

  function save() {
    saveSettings(draft);
    if (user) updateUser({ name: name.trim() || user.name, email: email.trim() || user.email });
    setSaved(true);
  }

  return (
    <>
      <PageTitle>Settings</PageTitle>
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="space-y-5 rounded-2xl border border-line bg-surface p-6" aria-labelledby="presenting">
          <h2 id="presenting" className="text-sm font-medium">Presenting</h2>

          <div>
            <p className="mb-1.5 text-xs text-muted">Microphone and speech setup</p>
            <p className="mb-3 text-[11px] leading-relaxed text-faint">The same check runs before every presentation. Install the speech pack here ahead of time so the first talk starts straight away.</p>
            <SpeechCheck variant="settings" deviceId={draft.microphoneId} devicesChanged={(v) => set("microphoneId", v)} />
          </div>

          <Field label="Bible translation">
            <Select value={draft.bibleTranslation} onChange={(v) => set("bibleTranslation", v)} label="Bible translation">
              {BIBLE_TRANSLATIONS.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>

          <div>
            <p className="mb-1.5 text-xs text-muted">When nothing matches what I'm saying</p>
            <Segmented value={draft.whenNothingMatches} onChange={(v) => set("whenNothingMatches", v)} label="When nothing matches" options={[{ value: "keep", label: "Keep current slide" }, { value: "title", label: "Show title slide" }]} />
          </div>

          <div>
            <p className="mb-1.5 text-xs text-muted">After I move slides myself, pause auto-follow for</p>
            <Segmented value={draft.pauseAfterManualSeconds} onChange={(v) => set("pauseAfterManualSeconds", v)} label="Pause auto-follow for" options={[{ value: 5, label: "5s" }, { value: 10, label: "10s" }, { value: 30, label: "30s" }]} />
          </div>

          <div>
            <p className="mb-1.5 text-xs text-muted">Spoken commands</p>
            <Segmented value={draft.spokenCommands === false ? "off" : "on"} onChange={(v) => set("spokenCommands", v === "on")} label="Spoken commands" options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
            <p className="mt-1.5 text-[11px] leading-relaxed text-faint">Say a command on its own, such as {COMMAND_EXAMPLES.slice(0, 5).map((c) => `“${c}”`).join(", ")}. A sentence that only contains the words does nothing.</p>
          </div>

          <div>
            <p className="mb-1.5 text-xs text-muted">Slide transitions in the presentation window</p>
            <Segmented value={draft.transitions === false ? "off" : "on"} onChange={(v) => set("transitions", v === "on")} label="Slide transitions" options={[{ value: "on", label: "Use the template's" }, { value: "off", label: "Off (cut)" }]} />
          </div>
        </section>

        <div className="space-y-5">
          <section className="space-y-4 rounded-2xl border border-line bg-surface p-6" aria-labelledby="account">
            <h2 id="account" className="text-sm font-medium">Account</h2>
            <Field label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} readOnly={!user?.demo} aria-readonly={!user?.demo} className={user?.demo ? "" : "opacity-70"} /></Field>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="text-sm font-medium">Plan</h2>
            <p className="mt-3 text-[13px]">{PLAN.name} plan</p>
            <p className="mt-1 text-xs text-muted">{PLAN.maxFiles} files per presentation · {PLAN.maxFileMb} MB each</p>
          </section>

          <p className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-xs text-muted">
            <ShieldCheck className="size-4 shrink-0 text-ok" aria-hidden />Your audio and transcripts are never used to train AI.
          </p>

          <div className="flex items-center justify-end gap-3">
            {saved && <span role="status" className="text-xs text-ok">Saved</span>}
            <Button variant="primary" onClick={save}>Save changes</Button>
          </div>
        </div>
      </div>
      <div className="mt-5">
        <QualityChecks />
      </div>
    </>
  );
}

function Select({ value, onChange, label, children }: { value: string; onChange: (v: string) => void; label: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-full appearance-none rounded-lg border border-line bg-canvas px-3.5 pr-9 text-[13px] focus:border-accent/60 focus:outline-none">
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
    </div>
  );
}
