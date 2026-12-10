import { ChevronLeft, ChevronRight, EyeOff, Maximize2, Minimize2, PictureInPicture2, Quote, Square, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Reader } from "../components/Reader";
import { SlideView } from "../components/SlideView";
import { Button } from "../components/ui";
import { aiAvailable, AiError, aiMatch, aiSummarize } from "../lib/ai";
import { CONFIG } from "../lib/config";
import { openDisplayChannel } from "../lib/channel";
import { Follower, type FollowState } from "../lib/follow";
import { mmss } from "../lib/format";
import { Matcher, words as contentWords, type Decision } from "../lib/matcher";
import { openPip, pipSupported } from "../lib/pip";
import { exitFullscreen, toggleFullscreen, useIsFullscreen } from "../lib/fullscreen";
import { fillVerse, withBody } from "../lib/prepare";
import { holdSeconds } from "../lib/reading";
import { formatRef, parseSlideReference, type Ref } from "../lib/scripture";
import type { SpeechEvent } from "../lib/speech";
import { buildScript as buildDeckScript } from "../lib/script";
import { createPlannedSpeech } from "../lib/speechEngine";
import type { SpeechPlan } from "../lib/speechSetup";
import { SpeechCheck } from "../components/SpeechCheck";
import { parseCommand, type Command } from "../lib/commands";
import { WindowButton } from "../components/WindowButton";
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

/** Sample mode: turns the deck into a timed script, for demos without a microphone. */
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

/** Names and terms from the deck, to help the speech engine with words it would otherwise miss. */
function deckVocabulary(deck: Presentation): string[] {
  const found = new Map<string, number>();
  const add = (w: string) => found.set(w, (found.get(w) ?? 0) + 1);
  for (const s of deck.slides) {
    const ref = s.reference ? parseSlideReference(s.reference) : null;
    if (ref) add(ref.book.replace(/^\d\s/, ""));
    for (const text of [s.heading, s.text, s.eyebrow, s.author, ...(s.items ?? []), ...(s.cues ?? [])]) {
      for (const w of (text ?? "").match(/\b[A-Z][a-zA-Z'-]{3,}\b/g) ?? []) add(w);
    }
  }
  for (const w of deck.presenter.split(/\s+/)) if (w.length > 2) add(w);
  return [...found.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([w]) => w);
}

const label = (deck: Presentation, s: Slide) => {
  if (s.kind === "aux") return s.layout === "scripture" ? `Scripture · ${s.reference}` : `Quote${s.author ? ` · ${s.author}` : ""}`;
  const mains = deck.slides.filter((x) => x.kind === "main");
  return `Slide ${mains.indexOf(s) + 1} · ${s.heading}`;
};

export function Presenter() {
  const { id = "" } = useParams();
  const { presentations, settings, addSession, user, saveSettings } = useStore();
  const deck = presentations.find((p) => p.id === id);
  const [plan, setPlan] = useState<SpeechPlan | null>(null);
  // Scripture slides saved before the Bible library existed get their verse text now, in memory only.
  const [filled, setFilled] = useState<Slide[] | null>(null);
  useEffect(() => {
    if (!deck?.slides.some((s) => s.verseMissing)) {
      setFilled(null);
      return;
    }
    let dead = false;
    void (async () => {
      const copy = deck.slides.map((s) => ({ ...s }));
      for (const s of copy) if (s.verseMissing) await fillVerse(s);
      if (!dead) setFilled(copy);
    })();
    return () => {
      dead = true;
    };
  }, [deck]);
  // Slides with only a heading show supporting text from their notes. Kept stable so the matcher is not rebuilt.
  const shownDeck = useMemo(() => (deck ? { ...deck, slides: (filled ?? deck.slides).map(withBody) } : null), [deck, filled]);
  if (!deck || !shownDeck) return <Navigate to="/presentations" replace />;
  // Every presentation starts with a mic check and speech setup (LIVE-01).
  if (!plan) {
    const manual: SpeechPlan = { engine: "manual", lang: CONFIG.speech.lang, summary: "", audioGoes: "Nothing is recorded." };
    return (
      <div className="flex h-full flex-col overflow-y-auto">
        <div className="border-b border-line px-6 py-4">
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted">Before you present</p>
          <h1 className="mt-1 text-lg font-semibold">{deck.title}</h1>
        </div>
        <div className="flex-1 px-6 py-6">
          <SpeechCheck
            deviceId={settings.microphoneId}
            devicesChanged={(microphoneId) => saveSettings({ ...settings, microphoneId })}
            onStart={setPlan}
            onManual={() => setPlan(manual)}
          />
        </div>
      </div>
    );
  }
  return <Live key={deck.id} deck={shownDeck} settings={settings} addSession={addSession} demo={Boolean(user?.demo)} plan={plan} />;
}

function Live({ deck, settings, addSession, demo, plan }: { deck: Presentation; settings: ReturnType<typeof useStore>["settings"]; addSession: ReturnType<typeof useStore>["addSession"]; demo: boolean; plan: SpeechPlan }) {
  const navigate = useNavigate();
  const mains = useMemo(() => deck.slides.filter((s) => s.kind === "main"), [deck.slides]);
  const auxes = useMemo(() => deck.slides.filter((s) => s.kind === "aux"), [deck.slides]);
  const script = useMemo(() => buildScript(deck), [deck.slides]); // eslint-disable-line react-hooks/exhaustive-deps
  const matcher = useMemo(() => new Matcher(deck.slides), [deck.slides]);
  // The speaker's notes as a script, followed word by word. Decks built before this have none.
  const model = useMemo(() => (deck.script ? buildDeckScript(deck.script, deck.slides) : null), [deck.script, deck.slides]);
  const follower = useMemo(() => (model ? new Follower(model) : null), [model]);
  const [follow, setFollow] = useState<FollowState | null>(null);
  const spoken = useRef<string[]>([]);
  const target = useRef({ index: -1, count: 0 });
  const offSince = useRef(0);
  const returned = useRef(false);
  // After the presenter moves a slide by hand it stays put until the speaker reaches a different part of the script.
  const override = useRef<{ speakerSlide: number } | null>(null);
  // LIVE-01: the presenter can stop and restart listening at any time. No microphone at all when presenting by hand.
  const [listening, setListening] = useState(plan.engine !== "manual");
  const mic = useMicrophone(settings.microphoneId, listening);

  const [sec, setSec] = useState(0);
  const [mainIdx, setMainIdx] = useState(0);
  const [aux, setAux] = useState<Slide | null>(null);
  const [auxLeft, setAuxLeft] = useState(0);
  const [pauseLeft, setPauseLeft] = useState(0);
  const [auto, setAuto] = useState(true);
  const [blank, setBlank] = useState(false);
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [, setInterim] = useState("");
  const [note, setNote] = useState("");
  const [source, setSource] = useState<"live" | "sample">("live");
  const [engine, setEngine] = useState("Starting");
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  const shown = useRef(new Set<string>([mains[0]?.id ?? ""]));
  // The talk fills this tab as an overlay, and the controls float in a Picture-in-Picture window.
  // Where the browser has no Picture-in-Picture, the overlay stays off and the controls stay here.
  const canPip = useMemo(() => pipSupported(), []);
  const [stage, setStage] = useState(canPip);
  const [pip, setPip] = useState<Window | null>(null);
  const full = useIsFullscreen();
  const pipRef = useRef<Window | null>(null);

  const current = aux ?? mains[mainIdx] ?? mains[0]!;
  const next = mains[mainIdx + 1];
  const channel = useRef<ReturnType<typeof openDisplayChannel> | null>(null);
  const stateRef = useRef({ slide: current, blank });
  stateRef.current = { slide: current, blank };

  // Latest values for code that runs outside a render (speech callbacks).
  const live = useRef({ sec, mainIdx, auto, pauseLeft, aux: false });
  live.current = { sec, mainIdx, auto, pauseLeft, aux: aux !== null };
  const lastAi = useRef(0);
  const aiCalls = useRef(0);
  const lastAux = useRef({ id: "", at: 0 });
  const commandRef = useRef<(c: Command) => string>(() => "");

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

  const showMain = useCallback(
    (index: number, why: string) => {
      const target = mains[index];
      if (!target) return;
      shown.current.add(target.id);
      setMainIdx(index);
      setAux(null);
      setAuxLeft(0);
      matcher.noteMove(Date.now());
      setNote(`${why} · ${target.source ?? deck.files[0] ?? "your notes"}`);
    },
    [mains, matcher, deck.files],
  );

  const showAux = useCallback(
    (target: Slide, why: string) => {
      // Speech is matched many times a second while the same words are still in the window. Without this
      // the same quote or verse restarts its timer each time, never leaves, and blocks the slides behind it.
      // The slide stays up as long as it takes to read aloud, and cannot restart its timer during that time.
      const now = Date.now();
      const hold = holdSeconds(target);
      if (lastAux.current.id === target.id && now - lastAux.current.at < Math.max(20, hold) * 1000) return;
      lastAux.current = { id: target.id, at: now };
      shown.current.add(target.id);
      setAux(target);
      setAuxLeft(hold);
      setNote(`${why} · ${target.source ?? "Bible library"}`);
    },
    [],
  );

  /** Moves the reader and, a little ahead of the speaker, the slide. */
  const followSpeech = useCallback(
    (tokens: string[], final: boolean) => {
      if (!follower) return;
      const { mainIdx: idx, auto: on, pauseLeft: paused, aux: auxShown } = live.current;
      const now = Date.now();
      const st = follower.update(spoken.current.concat(tokens).slice(-14), now);
      setFollow(st);
      if (final) spoken.current = spoken.current.concat(tokens).slice(-40);
      if (st.status === "off") {
        if (!offSince.current) offSince.current = now;
        // Off script for a while: do what the setting says. The reader keeps the last matched word.
        if (settings.whenNothingMatches === "title" && !returned.current && now - offSince.current > 30_000 && on && paused === 0 && !auxShown) {
          returned.current = true;
          showMain(0, "Off script, back to the title");
        }
        return;
      }
      offSince.current = 0;
      returned.current = false;
      if (override.current) {
        if (st.slide === override.current.speakerSlide) {
          target.current = { index: -1, count: 0 };
          return;
        }
        override.current = null;
      }
      if (st.status !== "on" || !on || paused > 0 || auxShown || st.slide === idx) {
        target.current = { index: -1, count: 0 };
        return;
      }
      // Two readings in a row, so one stray word cannot change the slide.
      target.current = target.current.index === st.slide ? { index: st.slide, count: target.current.count + 1 } : { index: st.slide, count: 1 };
      if (target.current.count >= 2) {
        target.current = { index: -1, count: 0 };
        showMain(st.slide, "Following your notes");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [follower, settings.whenNothingMatches, showMain],
  );

  /** Speech has been understood. Decide what it means for the screen. */
  const onSpeech = useCallback(
    (e: SpeechEvent) => {
      if (e.kind === "interim") {
        setInterim(e.text);
        // The grey text is used too, so a slide can follow the speaker without waiting for a pause.
        const { mainIdx: idx, auto: follow, pauseLeft: paused } = live.current;
        if (e.text) followSpeech(contentWords(e.text), false);
        if (!e.text || !follow || paused > 0) return;
        const d = matcher.push(e.text, Date.now(), idx, { interim: true });
        if (d.type === "main" && !follower) showMain(d.index, d.why);
        else if (d.type === "aux") {
          const target = deck.slides.find((s) => s.id === d.slideId);
          if (target) showAux(target, d.why);
        }
        return;
      }
      if (e.kind === "note") {
        if (/cloud engine\./i.test(e.text) && /^(Using|.*Switching to LivoCue)/.test(e.text)) setEngine("Cloud");
        else if (/^Using on-device/.test(e.text)) setEngine("On-device");
        else if (/^Live following is off/.test(e.text)) setEngine("Off");
        if (/Switching to/.test(e.text)) setNote(e.text);
        return;
      }
      if (e.kind === "start") return setProblem("");
      if (e.kind === "error") {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") setProblem("The microphone is blocked. Allow it in the browser, or switch to Sample.");
        else if (e.error === "language-not-supported") setProblem("This browser can't recognise speech offline for this language.");
        return;
      }
      if (e.kind !== "final" || !e.text) return;

      setInterim("");
      // AIL-03: a whole segment that is a command acts like the matching button. Ordinary speech never does.
      const command = settings.spokenCommands === false ? null : parseCommand(e.text);
      if (command) {
        const done = commandRef.current(command);
        setNote(`Spoken command: ${done}`);
        setLines((l) => [...l, { t: mmss(live.current.sec), text: e.text, slideLabel: `Command · ${done}` }]);
        return;
      }
      const { sec: t, mainIdx: idx, auto: follow, pauseLeft: paused } = live.current;
      const canMove = follow && paused === 0;
      followSpeech(contentWords(e.text), true);
      const d: Decision = matcher.push(e.text, Date.now(), idx, { whenNothingMatches: settings.whenNothingMatches });
      let slideLabel: string | undefined;
      let quote = false;

      if (canMove && d.type === "main" && !follower) {
        slideLabel = label(deck, mains[d.index]!);
        showMain(d.index, d.why);
      } else if (canMove && d.type === "aux") {
        const target = deck.slides.find((s) => s.id === d.slideId);
        if (target) {
          slideLabel = label(deck, target);
          quote = target.layout === "quote";
          showAux(target, d.why);
        }
      } else if (canMove && d.type === "reference") {
        showReference(d.ref);
        slideLabel = `Scripture · ${formatRef(d.ref)}`;
      } else if (canMove && d.type === "offscript" && !follower) {
        slideLabel = label(deck, mains[0]!);
        showMain(0, "Off script, back to the title");
      } else if (canMove && d.type === "unclear") {
        void askAi(d.candidates);
      }
      setLines((l) => [...l, { t: mmss(t), text: e.text, quote, slideLabel }]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matcher, deck, mains, settings.whenNothingMatches, settings.spokenCommands, showMain, showAux, follower, followSpeech],
  );

  /** A verse the speaker named that is not in the deck: look it up in the Bible library. */
  function showReference(ref: Ref) {
    const slide: Slide = { id: `ref-${formatRef(ref)}`, kind: "aux", layout: "scripture", variant: "left", heading: "", reference: formatRef(ref), verseMissing: true };
    void fillVerse(slide).then(() => showAux(slide, `Verse named aloud`));
  }

  /**
   * The matcher could not decide between slides. Ask the AI, within the session's budget (AIL-04):
   * a minimum gap between calls and a cap per session. Past the cap, or when the AI is slow, busy or
   * rate limited, the on-device matcher keeps deciding alone and the talk carries on.
   */
  async function askAi(candidates: string[]) {
    const budget = CONFIG.liveAi;
    if (demo || !aiAvailable() || Date.now() - lastAi.current < budget.minGapMs) return;
    if (aiCalls.current >= budget.callsPerSession) return;
    lastAi.current = Date.now();
    aiCalls.current += 1;
    const options = candidates.map((id) => matcher.describe(id)).filter((c): c is NonNullable<typeof c> => c !== null);
    const here = mains[live.current.mainIdx];
    if (!here || options.length < 2) return;
    try {
      const r = await aiMatch({ recent: matcher.recent(), currentId: here.id, candidates: options });
      const { auto: follow, pauseLeft: paused } = live.current;
      const index = r.slideId ? mains.findIndex((s) => s.id === r.slideId) : -1;
      if (index >= 0 && r.confidence >= budget.minConfidence && follow && paused === 0) showMain(index, "AI chose this slide");
    } catch (e) {
      // The matcher stays where it is. A rate limit ends AI help for this session.
      if (e instanceof AiError && e.code === "rate-limited") aiCalls.current = budget.callsPerSession;
    }
  }

  // Live speech.
  // Keyed on the words themselves so the speech engine is never restarted by a re-render.
  const vocabKey = useMemo(() => deckVocabulary(deck).join("|"), [deck.slides, deck.presenter]); // eslint-disable-line react-hooks/exhaustive-deps
  const speechRef = useRef(onSpeech);
  speechRef.current = onSpeech;
  useEffect(() => {
    if (source !== "live") {
      setEngine("Sample");
      return;
    }
    if (!listening) {
      setEngine(plan.engine === "manual" ? "Off" : "Paused");
      return;
    }
    setEngine(plan.engine === "manual" ? "Off" : plan.engine === "device" ? "On-device" : plan.engine === "cloud" ? "Cloud" : "Browser service");
    const speech = createPlannedSpeech(plan, { lang: plan.lang, onDevice: plan.engine === "device", phrases: vocabKey ? vocabKey.split("|") : [] }, (e) => speechRef.current(e));
    void speech.start();
    return () => speech.stop();
  }, [source, vocabKey, plan, listening]);

  // Each second: count down the auxiliary return and the manual pause, and run the sample script.
  useEffect(() => {
    if (sec === 0) return;
    if (pauseLeft > 0) setPauseLeft((p) => p - 1);
    if (aux && auxLeft > 0) {
      if (auxLeft === 1) {
        setAux(null);
        setAuxLeft(0);
      } else setAuxLeft((l) => l - 1);
    }
    if (source !== "sample") return;
    const ev = script.find((e) => e.at === sec);
    if (!ev) return;
    const target = ev.slideId ? deck.slides.find((s) => s.id === ev.slideId) : undefined;
    const follows = auto && pauseLeft === 0 && target;
    setLines((l) => [...l, { t: mmss(sec), text: ev.text, quote: ev.quote, slideLabel: follows ? label(deck, target) : undefined }]);
    if (!follows) return;
    if (target.kind === "aux") showAux(target, `Matched “${ev.text.replace(/[“”]/g, "").slice(0, 28)}”`);
    else showMain(mains.indexOf(target), `Matched “${ev.text.replace(/[“”]/g, "").slice(0, 28)}”`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sec]);

  const manual = useCallback((to: number) => {
    const index = Math.max(0, Math.min(mains.length - 1, to));
    setMainIdx(index);
    setAux(null);
    setAuxLeft(0);
    setPauseLeft(settings.pauseAfterManualSeconds);
    matcher.noteMove(Date.now());
    const s = mains[index];
    if (s) shown.current.add(s.id);
    // The reader keeps following the speaker. The slide the presenter chose stays until the speaker moves on.
    if (follower) override.current = { speakerSlide: follower.state().slide };
  }, [mains, matcher, settings.pauseAfterManualSeconds, follower]);

  // Spoken commands (AIL-03) run the same actions as the buttons and keys. Returns what was done.
  const lastShown = useRef<Partial<Record<"scripture" | "quote" | "any", Slide>>>({});
  useEffect(() => {
    if (!aux) return;
    lastShown.current.any = aux;
    if (aux.layout === "scripture" || aux.layout === "quote") lastShown.current[aux.layout] = aux;
  }, [aux]);
  commandRef.current = (c: Command): string => {
    const idx = live.current.mainIdx;
    switch (c.kind) {
      case "next":
        manual(aux ? idx : idx + 1);
        return aux ? "Back to the slide" : "Next slide";
      case "previous":
        manual(aux ? idx : idx - 1);
        return aux ? "Back to the slide" : "Previous slide";
      case "first":
        manual(0);
        return "Title slide";
      case "last":
        manual(mains.length - 1);
        return "Closing slide";
      case "slide":
        if (c.number > mains.length) return `There is no slide ${c.number}`;
        manual(c.number - 1);
        return `Slide ${c.number}`;
      case "again": {
        const s = lastShown.current[c.what];
        if (!s) return c.what === "quote" ? "No quote shown yet" : "No verse shown yet";
        shown.current.add(s.id);
        setAux(s);
        setAuxLeft(holdSeconds(s));
        setPauseLeft(settings.pauseAfterManualSeconds);
        return label(deck, s);
      }
      case "blank":
        setBlank(true);
        return "Screen blanked";
      case "unblank":
        setBlank(false);
        return "Screen shown";
    }
  };

  const openControls = useCallback(async () => {
    if (pipRef.current) return;
    try {
      const win = await openPip(1100, 620);
      pipRef.current = win;
      win.addEventListener("pagehide", () => {
        pipRef.current = null;
        setPip(null);
      });
      setPip(win);
    } catch {
      /* The browser wants a click first. The overlay shows a button for it. */
    }
  }, []);

  function leaveStage() {
    setStage(false);
    exitFullscreen();
    pipRef.current?.close();
  }

  useEffect(() => {
    if (canPip) void openControls();
    return () => pipRef.current?.close();
  }, [canPip, openControls]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); manual(mainIdx + 1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); manual(mainIdx - 1); }
      else if (e.key.toLowerCase() === "b") setBlank((b) => !b);
      else if (e.key.toLowerCase() === "f" && stage) toggleFullscreen();
      else if (e.key === "Escape" && stage) leaveStage();
    };
    window.addEventListener("keydown", onKey);
    pip?.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      pip?.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manual, mainIdx, pip, stage]);

  async function end() {
    setSaving(true);
    const minutes = Math.max(1, Math.round(sec / 60));
    const quotes = [...shown.current].filter((id) => auxes.find((a) => a.id === id && a.layout === "quote")).length;
    let summary = `You presented “${deck.title}” for ${minutes} min and showed ${shown.current.size} slides.`;
    let topics = mains.slice(1, -1).map((s) => s.heading).slice(0, 6);
    let actionItems: string[] = [];
    if (!demo && aiAvailable() && lines.length >= 4) {
      try {
        const r = await aiSummarize({ title: deck.title, transcript: lines.map((l) => `[${l.t}] ${l.text}`).join("\n") });
        if (r.summary) summary = r.summary;
        if (r.topics.length) topics = r.topics;
        actionItems = r.actionItems;
      } catch {
        /* Keep the plain summary. */
      }
    }
    const record = {
      id: `ses${Date.now().toString(36)}`,
      presentationId: deck.id,
      title: deck.title,
      category: deck.category,
      date: Date.now(),
      minutes,
      slidesShown: shown.current.size,
      quotesDisplayed: quotes,
      summary,
      topics,
      actionItems,
      transcript: lines,
    };
    addSession(record);
    navigate(`/sessions/${record.id}`, { replace: true });
  }

  const micLabel = mic.state === "on" ? "Mic on" : mic.state === "denied" ? "Mic blocked" : mic.state === "requesting" ? "Mic starting" : "Mic off";
  const bars = [0.35, 0.7, 0.5, 0.9, 0.4].map((b) => Math.max(0.15, Math.min(1, b * (0.4 + mic.level * 1.4))));

  const compact = (
    <div className="flex h-screen flex-col gap-3 bg-sidebar p-3 text-xs text-ink">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="flex items-center gap-2" role="status">
          {listening && source === "live" ? <span className="size-2 animate-pulse rounded-full bg-bad" aria-hidden /> : <span className="size-2 rounded-full bg-faint" aria-hidden />}
          {listening && source === "live" ? "Listening" : "Not listening"} · {mmss(sec)}
        </span>
        {plan.engine !== "manual" && source === "live" && (
          <button onClick={() => setListening((l) => !l)} aria-pressed={!listening} className="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-muted hover:text-ink">
            {listening ? "Pause listening" : "Resume listening"}
          </button>
        )}
        <span className={`flex items-center gap-2 ${mic.state === "on" ? "" : "text-warn"}`}><span className={`size-2 rounded-full ${mic.state === "on" ? "bg-ok" : "bg-warn"}`} aria-hidden />{micLabel}</span>
        <span className="text-muted">Speech: {engine}</span>
      </div>
      <div className="flex min-h-0 flex-1 gap-3">
        <div className="flex w-[44%] min-w-0 flex-col gap-2">
        <div className={`relative overflow-hidden rounded-lg ${blank ? "bg-surface-2" : "ring-1 ring-white/15"}`}>
          {blank ? <div className="grid aspect-video place-items-center text-muted">Screen is blank</div> : <SlideView slide={current} template={deck.template} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} />}
          {next && (
            <div className="absolute bottom-2 right-2 w-[30%] overflow-hidden rounded-md shadow-lg ring-1 ring-white/30">
              <SlideView slide={next} template={deck.template} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} />
              <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[9px] uppercase tracking-wide text-white">Next</span>
            </div>
          )}
        </div>
          {aux && <p className="text-warn">Returns to slide {mainIdx + 1} in {auxLeft}s</p>}
          {note && <p className="text-muted"><span className="mr-2 inline-block h-3 w-0.5 translate-y-0.5 rounded bg-accent" />{note}</p>}
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col rounded-lg border border-line bg-surface p-4">
          <p className="mb-2 text-[11px] uppercase tracking-[0.12em] text-muted">Your script{deck.scriptSource === "ai" && <span className="ml-2 normal-case tracking-normal text-faint">· written by AI</span>}</p>
          <Reader model={model} state={follow} slideCount={mains.length} large />
        </div>
      </div>
      <div className="flex flex-nowrap items-center gap-3 whitespace-nowrap">
        <Button size="sm" variant="secondary" onClick={() => manual(mainIdx - 1)} aria-label="Previous slide"><ChevronLeft className="size-3.5" aria-hidden />Back</Button>
        <Button size="sm" variant="primary" onClick={() => manual(mainIdx + 1)} aria-label="Next slide">Next<ChevronRight className="size-3.5" aria-hidden /></Button>
        <span className="text-muted">Slide {mainIdx + 1} of {mains.length}</span>
        <Button size="sm" variant="secondary" aria-pressed={blank} onClick={() => setBlank((b) => !b)}><EyeOff className="size-3.5" aria-hidden />{blank ? "Show" : "Blank"}</Button>
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-muted">
          <span>Auto-follow{pauseLeft > 0 ? ` paused ${pauseLeft}s` : ""}</span>
          <button role="switch" aria-checked={auto} aria-label="Auto-follow" onClick={() => setAuto((a) => !a)} className={`h-5 w-9 rounded-full p-0.5 transition-colors ${auto ? "bg-accent" : "bg-surface-2"}`}>
            <span className={`block size-4 rounded-full bg-white transition-transform ${auto ? "translate-x-4" : ""}`} />
          </button>
        </label>
        <Button size="sm" variant="danger" disabled={saving} onClick={() => void end()}><Square className="size-3 fill-current" aria-hidden />{saving ? "Saving…" : "End"}</Button>
      </div>
      {problem && <p role="alert" className="text-warn">{problem}</p>}
    </div>
  );

  return (
    <div className="flex h-full flex-col">
      {pip && createPortal(compact, pip.document.body)}
      {stage && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black" role="dialog" aria-label="Presentation">
          {blank ? null : (
            <div className="w-full" style={{ maxWidth: "calc(100vh * 16 / 9)" }}>
              <SlideView slide={current} template={deck.template} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} />
            </div>
          )}
          <div className="absolute right-3 top-3 flex items-center gap-2">
            <button onClick={() => toggleFullscreen()} aria-label={full ? "Exit full screen" : "Full screen"} title={full ? "Exit full screen (F)" : "Full screen (F)"} className={`flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-white/70 transition hover:bg-white/20 hover:opacity-100 ${full ? "opacity-30" : "opacity-80"}`}>
              {full ? <Minimize2 className="size-3.5" aria-hidden /> : <Maximize2 className="size-3.5" aria-hidden />}{full ? "" : "Full screen"}
            </button>
            <button onClick={leaveStage} aria-label="Leave the presentation" title="Leave (Esc)" className="grid size-7 place-items-center rounded-full bg-white/10 text-white/60 opacity-40 transition hover:bg-white/20 hover:opacity-100">
              <X className="size-4" aria-hidden />
            </button>
          </div>
          {!pip && (
            <button onClick={() => void openControls()} className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-white/70 opacity-60 transition hover:bg-white/20 hover:opacity-100">
              <PictureInPicture2 className="size-3.5" aria-hidden />Open controls
            </button>
          )}
        </div>
      )}
      <header className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 border-b border-line px-3 py-2 text-xs sm:px-5 lg:h-12 lg:flex-nowrap lg:py-0">
        <span className="flex items-center gap-2" role="status">
          {listening && source === "live" ? <span className="size-2 animate-pulse rounded-full bg-bad" aria-hidden /> : <span className="size-2 rounded-full bg-faint" aria-hidden />}
          {listening && source === "live" ? "Listening" : "Not listening"} · {mmss(sec)}
        </span>
        {plan.engine !== "manual" && source === "live" && (
          <button onClick={() => setListening((l) => !l)} aria-pressed={!listening} className="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-muted hover:text-ink">
            {listening ? "Pause listening" : "Resume listening"}
          </button>
        )}
        <span className={`flex items-center gap-2 ${mic.state === "on" ? "" : "text-warn"}`}>
          <span className={`size-2 rounded-full ${mic.state === "on" ? "bg-ok" : "bg-warn"}`} aria-hidden />{micLabel}
          <span className="hidden h-3.5 items-end gap-0.5 sm:flex" aria-hidden>{bars.map((h, i) => <span key={i} className="w-0.5 rounded bg-ok" style={{ height: `${h * 100}%` }} />)}</span>
        </span>
        <span className="hidden text-muted md:inline">Speech: {engine}</span>
        <span className="hidden min-w-0 truncate font-medium lg:inline">{deck.title}</span>
        <div className="flex w-full flex-wrap items-center gap-2 sm:gap-3 lg:ml-auto lg:w-auto lg:flex-nowrap">
          <label className="flex cursor-pointer items-center gap-2 text-muted">
            <span>Auto-follow{pauseLeft > 0 ? ` paused ${pauseLeft}s` : ""}</span>
            <button role="switch" aria-checked={auto} aria-label="Auto-follow" onClick={() => setAuto((a) => !a)} className={`h-5 w-9 rounded-full p-0.5 transition-colors ${auto ? "bg-accent" : "bg-surface-2"}`}>
              <span className={`block size-4 rounded-full bg-white transition-transform ${auto ? "translate-x-4" : ""}`} />
            </button>
          </label>
          <Button size="sm" variant="secondary" aria-pressed={blank} aria-label="Blank screen" onClick={() => setBlank((b) => !b)}><EyeOff className="size-3.5" aria-hidden />{blank ? "Show" : "Blank"}</Button>
          {canPip && !stage && <Button size="sm" variant="secondary" onClick={() => { setStage(true); if (!full) toggleFullscreen(); void openControls(); }}><PictureInPicture2 className="size-3.5" aria-hidden />Present here</Button>}
          <span className="hidden md:contents"><WindowButton deckId={deck.id} /></span>
          <Button size="sm" variant="danger" className="ml-auto lg:ml-0" disabled={saving} onClick={() => void end()}><Square className="size-3 fill-current" aria-hidden />{saving ? "Saving…" : "End"}</Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-3 sm:p-5 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6 lg:overflow-hidden">
        <section className="flex shrink-0 flex-col justify-center lg:min-h-0">
          <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-muted">
            <span>On screen now · {blank ? "Blank" : aux ? (aux.layout === "quote" ? "Quote" : "Scripture") : "Slide"}</span>
            {aux && <span className="normal-case tracking-normal text-warn">Returns to slide {mainIdx + 1} in {auxLeft}s</span>}
          </div>
          <div className={`rounded-xl p-0.5 ${blank ? "bg-surface-2" : "bg-gradient-to-br from-pink via-accent to-warn shadow-[0_0_60px_-10px_rgba(255,122,31,.45)]"}`}>
            <div className="overflow-hidden rounded-[10px] bg-black">
              {blank ? <div className="grid aspect-video place-items-center text-sm text-muted">Screen is blank. Press B to bring it back.</div> : <SlideView slide={current} template={deck.template} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} />}
            </div>
          </div>
          <p className="mt-3 min-h-4 text-xs text-muted">{note && <><span className="mr-2 inline-block h-3 w-0.5 translate-y-0.5 rounded bg-accent" />{note}</>}</p>
          {problem && <p role="alert" className="mt-1 text-xs text-warn">{problem}</p>}
        </section>

        <aside className="flex flex-col gap-4 lg:min-h-0">
          <div className="hidden sm:block">
            <p className="mb-2 text-[11px] uppercase tracking-[0.12em] text-muted">Up next · Slide {Math.min(mainIdx + 2, mains.length)}</p>
            {next ? <div className="overflow-hidden rounded-lg ring-1 ring-white/10"><SlideView slide={next} template={deck.template} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} /></div> : <p className="text-sm text-muted">This is the last slide.</p>}
          </div>
          <div className="flex h-[55vh] min-h-[260px] flex-col rounded-xl border border-line bg-surface p-4 lg:h-auto lg:min-h-0 lg:flex-1">
            <div className="mb-3 flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-muted">
              <span>Your script{deck.scriptSource === "ai" && <span className="ml-2 normal-case tracking-normal text-faint">· written by AI</span>}</span>
              <span className="flex rounded-full border border-line p-0.5 normal-case tracking-normal" role="radiogroup" aria-label="Transcript source">
                {(["live", "sample"] as const).map((v) => (
                  <button key={v} role="radio" aria-checked={source === v} onClick={() => setSource(v)} className={`rounded-full px-2 py-0.5 text-[11px] ${source === v ? "bg-surface-2 text-ink" : "text-faint hover:text-ink"}`}>
                    {v === "live" ? "Live" : "Sample"}
                  </button>
                ))}
              </span>
            </div>
            <Reader model={model} state={follow} slideCount={mains.length} />
          </div>
        </aside>
      </div>

      <footer className="shrink-0 border-t border-line bg-sidebar px-2 py-2 sm:px-4 sm:py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => manual(mainIdx - 1)} aria-label="Previous slide" className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-ink"><ChevronLeft className="size-4" /></button>
          <ol className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1">
            {mains.map((s, i) => (
              <li key={s.id} className="shrink-0">
                <button onClick={() => manual(i)} aria-label={`Go to slide ${i + 1}`} aria-current={!aux && i === mainIdx} className={`block w-20 overflow-hidden rounded-md ring-2 transition sm:w-28 ${!aux && i === mainIdx ? "ring-accent" : "ring-transparent opacity-70 hover:opacity-100"}`}>
                  <SlideView slide={s} template={deck.template} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} />
                </button>
              </li>
            ))}
            {auxes.length > 0 && <li className="mx-1 h-8 w-px shrink-0 bg-line" aria-hidden />}
            {auxes.map((s) => (
              <li key={s.id} className="shrink-0">
                <button
                  onClick={() => { shown.current.add(s.id); setAux(s); setAuxLeft(holdSeconds(s)); }}
                  aria-label={`Show ${label(deck, s)}`}
                  className={`relative block w-20 overflow-hidden rounded-md ring-2 sm:w-28 ${aux?.id === s.id ? "ring-accent" : "ring-transparent opacity-70 hover:opacity-100"}`}
                >
                  <SlideView slide={s} template={deck.template} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} />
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
