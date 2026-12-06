import { useEffect, useMemo, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button, Field, PageTitle, Segmented } from "../components/ui";
import { BIBLE_BOOKS, speechSupport, type SpeechEvent } from "../lib/speech";
import { createSpeech, type Engine, type EngineMode } from "../lib/speechEngine";

interface Line {
  at: number;
  text: string;
  confidence: number;
}
interface Entry {
  at: number;
  text: string;
  tone: "info" | "warn" | "bad";
}

const LANGS = [
  { value: "en-NG", label: "English (Nigeria)" },
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s']/g, " ").split(/\s+/).filter(Boolean);

/** Word error rate: edits needed to turn the heard words into the spoken words, over spoken length. */
function wordErrorRate(spoken: string, heard: string): number | null {
  const a = norm(spoken);
  const b = norm(heard);
  if (!a.length) return null;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length]! / a.length;
}

/** Test bench for the browser's built-in speech recognition. Not part of the product flow. */
export function SpeechLab() {
  const support = useMemo(speechSupport, []);
  const [lang, setLang] = useState("en-NG");
  const [onDevice, setOnDevice] = useState<"off" | "on">("off");
  const [hints, setHints] = useState<"off" | "on">("off");
  const [running, setRunning] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [interim, setInterim] = useState("");
  const [log, setLog] = useState<Entry[]>([]);
  const [spoken, setSpoken] = useState("");
  const [restarts, setRestarts] = useState(0);
  const [mode, setMode] = useState<EngineMode>("browser");
  const session = useRef<Engine | null>(null);
  const t0 = useRef(0);

  useEffect(() => () => session.current?.stop(), []);

  function push(text: string, tone: Entry["tone"] = "info") {
    setLog((l) => [...l.slice(-199), { at: Date.now() - t0.current, text, tone }]);
  }

  function handle(e: SpeechEvent) {
    switch (e.kind) {
      case "start": push("Listening"); break;
      case "end": push(e.wanted ? "Engine stopped by itself" : "Stopped", e.wanted ? "warn" : "info"); if (!e.wanted) setRunning(false); break;
      case "interim": setInterim(e.text); break;
      case "final":
        setInterim("");
        if (e.text) setLines((l) => [...l, { at: Date.now() - t0.current, text: e.text, confidence: e.confidence }]);
        break;
      case "error": push(`Error: ${e.error}`, "bad"); break;
      case "restart": setRestarts((n) => n + 1); push(`Restarted (${e.reason})`, "warn"); break;
      case "note": push(e.text, "warn"); break;
    }
  }

  function start() {
    t0.current = Date.now();
    setLines([]);
    setLog([]);
    setInterim("");
    setRestarts(0);
    session.current = createSpeech(mode, { lang, onDevice: onDevice === "on", phrases: hints === "on" ? BIBLE_BOOKS : [] }, handle);
    void session.current.start();
    setRunning(true);
  }

  function stop() {
    session.current?.stop();
    setRunning(false);
  }

  const heard = lines.map((l) => l.text).join(" ");
  const wer = wordErrorRate(spoken, heard);
  const stamp = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      <PageTitle>Speech lab</PageTitle>
      <p className="max-w-[640px] text-sm text-muted">
        Tests the browser's built-in speech recognition. Read a passage aloud, paste what you said below, and the score shows how many words were wrong.
        Try each setting with the same passage, and leave it running for several minutes to see whether the engine drops out.
      </p>

      {!support.supported && (
        <p role="alert" className="rounded-lg border border-bad/30 bg-bad/10 p-3 text-sm text-bad">This browser has no built-in speech recognition.</p>
      )}

      <Field label="Engine" hint="Browser uses the built-in engine. Cloud sends short clips to the Whisper service. Auto uses the cloud and falls back to on-device when offline.">
        <div className="max-w-[420px]">
          <Segmented label="Engine" value={mode} onChange={setMode} options={[{ value: "browser", label: "Browser" }, { value: "cloud", label: "Cloud" }, { value: "auto", label: "Auto" }]} />
        </div>
      </Field>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Language">
          <select value={lang} onChange={(e) => setLang(e.target.value)} disabled={running} className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm">
            {LANGS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </Field>
        <Field label="On-device recognition" hint={support.onDevice ? "Keeps audio on this computer. Needs the language pack." : "Not available in this browser."}>
          <Segmented label="On-device recognition" value={onDevice} onChange={setOnDevice} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
        </Field>
        <Field label="Bible name hints" hint={support.phrases ? "Gives the engine the 66 book names." : "Not available in this browser."}>
          <Segmented label="Bible name hints" value={hints} onChange={setHints} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
        </Field>
      </div>

      <div className="flex items-center gap-3">
        {running ? (
          <Button variant="danger" onClick={stop}><Square className="size-4" aria-hidden />Stop</Button>
        ) : (
          <Button variant="primary" onClick={start} disabled={!support.supported}><Mic className="size-4" aria-hidden />Start listening</Button>
        )}
        <span className="text-xs text-muted">{running ? "Listening" : "Idle"} · {lines.length} phrases · {restarts} restarts</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="Transcript" className="min-h-[220px] rounded-xl border border-line bg-surface p-4">
          <h2 className="mb-3 text-xs uppercase tracking-wider text-muted">What it heard</h2>
          <ul className="space-y-2 text-sm">
            {lines.map((l, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-9 shrink-0 text-xs text-faint tabular-nums">{stamp(l.at)}</span>
                <span className="flex-1">{l.text}</span>
                <span className="text-xs text-faint tabular-nums">{Math.round(l.confidence * 100)}%</span>
              </li>
            ))}
            {interim && <li className="pl-12 text-muted">{interim}</li>}
            {!lines.length && !interim && <li className="text-faint">Nothing yet.</li>}
          </ul>
        </section>

        <section aria-label="Event log" className="max-h-[320px] overflow-y-auto rounded-xl border border-line bg-surface p-4">
          <h2 className="mb-3 text-xs uppercase tracking-wider text-muted">Engine events</h2>
          <ul className="space-y-1 text-xs">
            {log.map((e, i) => (
              <li key={i} className={e.tone === "bad" ? "text-bad" : e.tone === "warn" ? "text-warn" : "text-muted"}>
                <span className="mr-2 text-faint tabular-nums">{stamp(e.at)}</span>{e.text}
              </li>
            ))}
            {!log.length && <li className="text-faint">No events yet.</li>}
          </ul>
        </section>
      </div>

      <section aria-label="Score">
        <Field label="What you actually said (paste the passage you read)">
          <textarea
            value={spoken}
            onChange={(e) => setSpoken(e.target.value)}
            rows={4}
            className="w-full rounded-lg border border-line bg-surface p-3.5 text-sm text-ink placeholder:text-faint focus:border-accent/60 focus:outline-none"
            placeholder="Turn with me to Habakkuk chapter two, verse two…"
          />
        </Field>
        <p className="mt-2 text-sm">
          {wer === null ? <span className="text-muted">Paste the passage to see a score.</span> : <>Word error rate <strong>{Math.round(wer * 100)}%</strong> <span className="text-muted">(lower is better)</span></>}
        </p>
      </section>
    </div>
  );
}
