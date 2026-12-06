import { ChevronLeft, ChevronRight, EyeOff, MonitorUp, Quote, Square } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { SlideView } from "../components/SlideView";
import { Button } from "../components/ui";
import { openDisplayChannel } from "../lib/channel";
import { mmss } from "../lib/format";
import { useStore } from "../lib/store";
import type { Presentation, Slide, TranscriptLine } from "../lib/types";
import { useMicrophone } from "../lib/useMicrophone";

interface ScriptEvent {
  at: number;
  text: string;
  quote?: boolean;
  /** Slide the matcher moves to on this line. */
  slideId?: string;
}

/**
 * Stand-in for live transcription and matching: turns the deck into a timed script.
 * The real speech-to-text and matcher replace this and feed the same state.
 */
function buildScript(deck: Presentation): ScriptEvent[] {
  const mains = deck.slides.filter((s) => s.kind === "main");
  const aux = deck.slides.find((s) => s.kind === "aux");
  const events: ScriptEvent[] = [{ at: 3, text: "Good evening everyone, thank you for joining us." }];
  let at = 8;
  mains.slice(1, -1).forEach((s, i) => {
    events.push({ at, text: `Let's talk about ${s.heading.toLowerCase().replace(/[.…]+$/, "")}.`, slideId: s.id });
    at += 8;
    if (i === 0 && aux) {
      events.push({ at, text: aux.layout === "scripture" ? `${aux.reference}: “${aux.heading}”` : `“${aux.heading}”`, quote: aux.layout === "quote", slideId: aux.id });
      at += 16;
    }
  });
  const closing = mains[mains.length - 1];
  if (closing) events.push({ at, text: "Thank you all for joining us. Any questions?", slideId: closing.id });
  return events;
}

const label = (deck: Presentation, s: Slide) => {
  if (s.kind === "aux") return s.layout === "scripture" ? `Scripture · ${s.reference}` : `Quote${s.author ? ` · ${s.author}` : ""}`;
  const mains = deck.slides.filter((x) => x.kind === "main");
  return `Slide ${mains.indexOf(s) + 1} · ${s.heading}`;
};

export function Presenter() {
  const { id = "" } = useParams();
  const { presentations, settings, addSession } = useStore();
  const deck = presentations.find((p) => p.id === id);
  if (!deck) return <Navigate to="/presentations" replace />;
  return <Live key={deck.id} deck={deck} settings={settings} addSession={addSession} />;
}

function Live({ deck, settings, addSession }: { deck: Presentation; settings: ReturnType<typeof useStore>["settings"]; addSession: ReturnType<typeof useStore>["addSession"] }) {
  const navigate = useNavigate();
  const mains = useMemo(() => deck.slides.filter((s) => s.kind === "main"), [deck]);
  const auxes = useMemo(() => deck.slides.filter((s) => s.kind === "aux"), [deck]);
  const script = useMemo(() => buildScript(deck), [deck]);
  const mic = useMicrophone(settings.microphoneId);

  const [sec, setSec] = useState(0);
  const [mainIdx, setMainIdx] = useState(0);
  const [aux, setAux] = useState<Slide | null>(null);
  const [auxLeft, setAuxLeft] = useState(0);
  const [pauseLeft, setPauseLeft] = useState(0);
  const [auto, setAuto] = useState(true);
  const [blank, setBlank] = useState(false);
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [note, setNote] = useState("");
  const shown = useRef(new Set<string>([mains[0]?.id ?? ""]));

  const current = aux ?? mains[mainIdx] ?? mains[0]!;
  const next = mains[mainIdx + 1];
  const channel = useRef<ReturnType<typeof openDisplayChannel> | null>(null);
  const stateRef = useRef({ slide: current, blank });
  stateRef.current = { slide: current, blank };

  const publish = useCallback(() => {
    channel.current?.send({ slide: stateRef.current.slide, theme: deck.theme, visuals: deck.visuals, blank: stateRef.current.blank });
  }, [deck.theme, deck.visuals]);

  useEffect(() => {
    const ch = openDisplayChannel(deck.id);
    channel.current = ch;
    ch.listen(() => undefined, publish);
    publish();
    return () => {
      ch.close();
      channel.current = null;
    };
  }, [deck.id, publish]);

  useEffect(publish, [current, blank, publish]);

  useEffect(() => {
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Each second: run the script, count down the auxiliary return and the manual pause.
  useEffect(() => {
    if (sec === 0) return;
    if (pauseLeft > 0) setPauseLeft((p) => p - 1);
    if (aux && auxLeft > 0) {
      if (auxLeft === 1) {
        setAux(null);
        setAuxLeft(0);
      } else setAuxLeft((l) => l - 1);
    }
    const ev = script.find((e) => e.at === sec);
    if (!ev) return;
    const target = ev.slideId ? deck.slides.find((s) => s.id === ev.slideId) : undefined;
    const follows = auto && pauseLeft === 0 && target;
    setLines((l) => [...l, { t: mmss(sec), text: ev.text, quote: ev.quote, slideLabel: follows ? label(deck, target) : undefined }]);
    if (!follows) return;
    shown.current.add(target.id);
    if (target.kind === "aux") {
      setAux(target);
      setAuxLeft(10);
    } else {
      setMainIdx(mains.indexOf(target));
      setAux(null);
      setAuxLeft(0);
    }
    setNote(`Matched “${ev.text.replace(/[“”]/g, "").slice(0, 28)}” · ${target.source ?? deck.files[0] ?? "your notes"}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sec]);

  const manual = useCallback((to: number) => {
    setMainIdx(Math.max(0, Math.min(mains.length - 1, to)));
    setAux(null);
    setAuxLeft(0);
    setPauseLeft(settings.pauseAfterManualSeconds);
    const s = mains[Math.max(0, Math.min(mains.length - 1, to))];
    if (s) shown.current.add(s.id);
  }, [mains, settings.pauseAfterManualSeconds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); manual(mainIdx + 1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); manual(mainIdx - 1); }
      else if (e.key.toLowerCase() === "b") setBlank((b) => !b);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [manual, mainIdx]);

  function end() {
    const quotes = [...shown.current].filter((id) => auxes.find((a) => a.id === id && a.layout === "quote")).length;
    const record = {
      id: `ses${Date.now().toString(36)}`,
      presentationId: deck.id,
      title: deck.title,
      category: deck.category,
      date: Date.now(),
      minutes: Math.max(1, Math.round(sec / 60)),
      slidesShown: shown.current.size,
      quotesDisplayed: quotes,
      summary: `You presented “${deck.title}” for ${Math.max(1, Math.round(sec / 60))} min and showed ${shown.current.size} slides.`,
      topics: mains.slice(1, -1).map((s) => s.heading).slice(0, 6),
      actionItems: [],
      transcript: lines,
    };
    addSession(record);
    navigate(`/sessions/${record.id}`, { replace: true });
  }

  const micLabel = mic.state === "on" ? "Mic on" : mic.state === "denied" ? "Mic blocked" : mic.state === "requesting" ? "Mic starting" : "Mic off";
  const bars = [0.35, 0.7, 0.5, 0.9, 0.4].map((b) => Math.max(0.15, Math.min(1, b * (0.4 + mic.level * 1.4))));

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-12 shrink-0 items-center gap-5 border-b border-line px-5 text-xs">
        <span className="flex items-center gap-2"><span className="size-2 animate-pulse rounded-full bg-bad" aria-hidden />Live {mmss(sec)}</span>
        <span className={`flex items-center gap-2 ${mic.state === "on" ? "" : "text-warn"}`}>
          <span className={`size-2 rounded-full ${mic.state === "on" ? "bg-ok" : "bg-warn"}`} aria-hidden />{micLabel}
          <span className="flex h-3.5 items-end gap-0.5" aria-hidden>{bars.map((h, i) => <span key={i} className="w-0.5 rounded bg-ok" style={{ height: `${h * 100}%` }} />)}</span>
        </span>
        <span className="font-medium">{deck.title}</span>
        <div className="ml-auto flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-muted">
            <span>Auto-follow{pauseLeft > 0 ? ` paused ${pauseLeft}s` : ""}</span>
            <button role="switch" aria-checked={auto} aria-label="Auto-follow" onClick={() => setAuto((a) => !a)} className={`h-5 w-9 rounded-full p-0.5 transition-colors ${auto ? "bg-accent" : "bg-surface-2"}`}>
              <span className={`block size-4 rounded-full bg-white transition-transform ${auto ? "translate-x-4" : ""}`} />
            </button>
          </label>
          <Button size="sm" variant="secondary" aria-pressed={blank} aria-label="Blank screen" onClick={() => setBlank((b) => !b)}><EyeOff className="size-3.5" aria-hidden />{blank ? "Show" : "Blank"}</Button>
          <Button size="sm" variant="secondary" onClick={() => window.open(`/window/${deck.id}`, "livocue-window", "popup,width=1280,height=720")}><MonitorUp className="size-3.5" aria-hidden />Window</Button>
          <Button size="sm" variant="danger" onClick={end}><Square className="size-3 fill-current" aria-hidden />End</Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[1fr_320px] gap-6 p-5">
        <section className="flex min-h-0 flex-col justify-center">
          <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-muted">
            <span>On screen now · {blank ? "Blank" : aux ? (aux.layout === "quote" ? "Quote" : "Scripture") : "Slide"}</span>
            {aux && <span className="normal-case tracking-normal text-warn">Returns to slide {mainIdx + 1} in {auxLeft}s</span>}
          </div>
          <div className={`rounded-xl p-0.5 ${blank ? "bg-surface-2" : "bg-gradient-to-br from-pink via-accent to-warn shadow-[0_0_60px_-10px_rgba(255,122,31,.45)]"}`}>
            <div className="overflow-hidden rounded-[10px] bg-black">
              {blank ? <div className="grid aspect-video place-items-center text-sm text-muted">Screen is blank. Press B to bring it back.</div> : <SlideView slide={current} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} />}
            </div>
          </div>
          <p className="mt-3 min-h-4 text-xs text-muted">{note && <><span className="mr-2 inline-block h-3 w-0.5 translate-y-0.5 rounded bg-accent" />{note}</>}</p>
        </section>

        <aside className="flex min-h-0 flex-col gap-4">
          <div>
            <p className="mb-2 text-[11px] uppercase tracking-[0.12em] text-muted">Up next · Slide {Math.min(mainIdx + 2, mains.length)}</p>
            {next ? <div className="overflow-hidden rounded-lg ring-1 ring-white/10"><SlideView slide={next} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} /></div> : <p className="text-sm text-muted">This is the last slide.</p>}
          </div>
          <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-line bg-surface p-4">
            <div className="mb-3 flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-muted">
              <span>Live transcript</span><span className="rounded-full border border-line px-2 py-0.5 normal-case tracking-normal text-faint">Sample</span>
            </div>
            <ol className="min-h-0 flex-1 space-y-3 overflow-y-auto text-[13px]" aria-live="polite">
              {lines.map((l, i) => (
                <li key={i} className={`flex gap-3 ${l.slideLabel ? "rounded-md bg-surface-2 px-2 py-1.5" : ""}`}>
                  <span className="shrink-0 text-[11px] text-faint">{l.t}</span>
                  <span>{l.text}{l.slideLabel && <span className="mt-1 block text-[11px] text-accent">{l.slideLabel}</span>}</span>
                </li>
              ))}
              <li className="flex items-center gap-2 text-xs text-faint"><span className="size-1.5 rounded-full bg-bad" aria-hidden />Listening…</li>
            </ol>
          </div>
        </aside>
      </div>

      <footer className="shrink-0 border-t border-line bg-sidebar px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => manual(mainIdx - 1)} aria-label="Previous slide" className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-ink"><ChevronLeft className="size-4" /></button>
          <ol className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1">
            {mains.map((s, i) => (
              <li key={s.id} className="shrink-0">
                <button onClick={() => manual(i)} aria-label={`Go to slide ${i + 1}`} aria-current={!aux && i === mainIdx} className={`block w-28 overflow-hidden rounded-md ring-2 transition ${!aux && i === mainIdx ? "ring-accent" : "ring-transparent opacity-70 hover:opacity-100"}`}>
                  <SlideView slide={s} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} />
                </button>
              </li>
            ))}
            {auxes.length > 0 && <li className="mx-1 h-8 w-px shrink-0 bg-line" aria-hidden />}
            {auxes.map((s) => (
              <li key={s.id} className="shrink-0">
                <button
                  onClick={() => { shown.current.add(s.id); setAux(s); setAuxLeft(10); }}
                  aria-label={`Show ${label(deck, s)}`}
                  className={`relative block w-28 overflow-hidden rounded-md ring-2 ${aux?.id === s.id ? "ring-accent" : "ring-transparent opacity-70 hover:opacity-100"}`}
                >
                  <SlideView slide={s} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} />
                  <Quote className="absolute right-1 top-1 size-3 text-white/80" aria-hidden />
                </button>
              </li>
            ))}
          </ol>
          <button onClick={() => manual(mainIdx + 1)} aria-label="Next slide" className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-ink"><ChevronRight className="size-4" /></button>
        </div>
      </footer>
    </div>
  );
}
