import { CONFIG } from "./config";
/**
 * Thin wrapper over the browser's built-in speech recognition (Chrome, Edge, Safari).
 * Keeping it behind this one small interface means a server-side streaming engine can
 * replace it later without touching the matcher.
 */

export interface SpeechOptions {
  lang: string;
  /** Ask the browser to recognise on the device instead of sending audio to a web service. */
  onDevice: boolean;
  /** Words to bias recognition towards (for example Bible book names). */
  phrases: string[];
}

export type SpeechEvent =
  | { kind: "start" }
  | { kind: "end"; wanted: boolean }
  | { kind: "interim"; text: string }
  | { kind: "final"; text: string; confidence: number }
  | { kind: "error"; error: string }
  | { kind: "restart"; reason: string }
  | { kind: "note"; text: string };

// The standard names are not in every TypeScript DOM lib, so keep a loose local shape.
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  phrases?: unknown;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onspeechstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }>;
}

type Ctor = new () => Recognition;

function getCtor(): Ctor | null {
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechSupport() {
  const Ctor = getCtor();
  const proto = Ctor?.prototype as object | undefined;
  return {
    supported: Boolean(Ctor),
    onDevice: Boolean(proto && "processLocally" in proto),
    phrases: Boolean(proto && "phrases" in proto),
  };
}

/** If no result or speech event arrives for this long while running, restart quietly. */
const STALL_MS = CONFIG.speech.stallMs; // pauses in a talk are normal, so only a long silence counts as a stall

export class SpeechSession {
  private rec: Recognition | null = null;
  private wanted = false;
  private lastActivity = 0;
  private timer = 0;
  private restarts = 0;

  constructor(private opts: SpeechOptions, private emit: (e: SpeechEvent) => void) {}

  start() {
    const Ctor = getCtor();
    if (!Ctor) {
      this.emit({ kind: "error", error: "not-supported" });
      return;
    }
    this.wanted = true;
    this.restarts = 0;
    this.spawn(Ctor);
    this.timer = window.setInterval(() => {
      if (this.wanted && Date.now() - this.lastActivity > STALL_MS) {
        this.emit({ kind: "restart", reason: `no activity for ${STALL_MS / 1000}s` });
        this.lastActivity = Date.now();
        try {
          this.rec?.abort();
        } catch {
          /* onend will restart it */
        }
      }
    }, 2000);
  }

  stop() {
    this.wanted = false;
    window.clearInterval(this.timer);
    try {
      this.rec?.stop();
    } catch {
      /* already stopped */
    }
  }

  get restartCount() {
    return this.restarts;
  }

  private spawn(Ctor: Ctor) {
    const rec = new Ctor();
    rec.lang = this.opts.lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    if (this.opts.onDevice) {
      if ("processLocally" in rec) rec.processLocally = true;
      else this.emit({ kind: "note", text: "This browser has no on-device option, so audio goes to its speech service." });
    }
    if (this.opts.phrases.length) {
      const Phrase = (window as unknown as { SpeechRecognitionPhrase?: new (text: string, boost?: number) => unknown }).SpeechRecognitionPhrase;
      if (Phrase && "phrases" in rec) {
        try {
          rec.phrases = this.opts.phrases.map((p) => new Phrase(p, 1));
        } catch (e) {
          this.emit({ kind: "note", text: `Phrase hints were rejected: ${(e as Error).message}` });
        }
      } else {
        this.emit({ kind: "note", text: "This browser does not support phrase hints." });
      }
    }

    rec.onstart = () => {
      this.lastActivity = Date.now();
      this.emit({ kind: "start" });
    };
    rec.onspeechstart = () => {
      this.lastActivity = Date.now();
    };
    rec.onresult = (e) => {
      this.lastActivity = Date.now();
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]!;
        const alt = r[0]!;
        // The engine sometimes leaks its own sentence markers, such as "</S>".
        const text = alt.transcript.replace(/<\/?s>/gi, " ").replace(/\s+/g, " ").trim();
        if (r.isFinal) this.emit({ kind: "final", text, confidence: alt.confidence });
        else this.emit({ kind: "interim", text });
      }
    };
    rec.onerror = (e) => {
      // "no-speech" and "aborted" are routine in continuous mode; the restart below handles them.
      if (e.error !== "no-speech" && e.error !== "aborted") this.emit({ kind: "error", error: e.error });
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "language-not-supported") this.wanted = false;
    };
    rec.onend = () => {
      this.emit({ kind: "end", wanted: this.wanted });
      if (!this.wanted) {
        window.clearInterval(this.timer);
        return;
      }
      this.restarts++;
      this.emit({ kind: "restart", reason: "engine ended by itself" });
      window.setTimeout(() => {
        if (this.wanted) this.spawn(Ctor);
      }, 250);
    };

    this.rec = rec;
    try {
      rec.start();
    } catch (e) {
      this.emit({ kind: "error", error: (e as Error).message });
    }
  }
}

export const BIBLE_BOOKS = [
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "Samuel", "Kings",
  "Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon",
  "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah",
  "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew", "Mark", "Luke", "John", "Acts",
  "Romans", "Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "Thessalonians", "Timothy", "Titus",
  "Philemon", "Hebrews", "James", "Peter", "Jude", "Revelation",
];
