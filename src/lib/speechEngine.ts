import { CloudSession } from "./cloudSpeech";
import { SpeechSession, type SpeechEvent, type SpeechOptions } from "./speech";
import { fallbackAfter, type EngineChoice, type SpeechPlan } from "./speechSetup";

export type EngineMode = "browser" | "cloud" | "auto";

export interface Engine {
  start(): void | Promise<void>;
  stop(): void;
}

/**
 * Cloud first, on-device when the cloud is unreachable. It moves to the on-device engine when
 * the internet drops or the cloud keeps failing, and back to the cloud when the internet returns.
 */
class AutoSession implements Engine {
  private current: Engine | null = null;
  private kind: "cloud" | "browser" | null = null;
  private wanted = false;

  constructor(private opts: SpeechOptions, private emit: (e: SpeechEvent) => void) {}

  start() {
    this.wanted = true;
    window.addEventListener("online", this.onOnline);
    window.addEventListener("offline", this.onOffline);
    void this.use(navigator.onLine ? "cloud" : "browser");
  }

  stop() {
    this.wanted = false;
    window.removeEventListener("online", this.onOnline);
    window.removeEventListener("offline", this.onOffline);
    this.current?.stop();
    this.current = null;
  }

  private onOnline = () => {
    if (this.wanted && this.kind === "browser") {
      this.emit({ kind: "note", text: "Back online. Switching to the cloud engine." });
      void this.use("cloud");
    }
  };

  private onOffline = () => {
    if (this.wanted && this.kind === "cloud") {
      this.emit({ kind: "note", text: "Offline. Switching to on-device recognition." });
      void this.use("browser");
    }
  };

  private async use(kind: "cloud" | "browser") {
    this.current?.stop();
    this.kind = kind;
    let blocked = false;
    const forward = (e: SpeechEvent) => {
      if (e.kind === "error" && (e.error === "not-allowed" || e.error === "no-microphone")) blocked = true;
      if (e.kind === "error" && e.error === "cloud-failed") {
        if (this.wanted && this.kind === "cloud") {
          this.emit({ kind: "note", text: "Cloud engine unavailable. Switching to on-device recognition." });
          void this.use("browser");
        }
        return;
      }
      // Stopping one engine to start the other must not look like the session ending.
      if (e.kind === "end" && !e.wanted && this.wanted) return;
      this.emit(e);
    };
    this.current =
      kind === "cloud"
        ? new CloudSession(this.opts, forward)
        : new SpeechSession({ ...this.opts, onDevice: true }, forward);
    await this.current.start();
    if (!blocked) this.emit({ kind: "note", text: kind === "cloud" ? "Using the cloud engine." : "Using on-device recognition." });
  }
}

/**
 * Runs the engine the speech setup chose, and moves to the cloud engine if the browser's recogniser
 * gives up during the talk (for example "language-not-supported" when a pack is missing after all).
 */
class PlannedSession implements Engine {
  private current: Engine | null = null;
  private engine: EngineChoice;
  private wanted = false;

  constructor(private plan: SpeechPlan, private opts: SpeechOptions, private emit: (e: SpeechEvent) => void) {
    this.engine = plan.engine;
  }

  start() {
    this.wanted = true;
    this.use(this.engine);
  }

  stop() {
    this.wanted = false;
    this.current?.stop();
    this.current = null;
  }

  private use(engine: EngineChoice) {
    this.current?.stop();
    this.engine = engine;
    if (engine === "manual") {
      this.current = null;
      this.emit({ kind: "note", text: "Live following is off. Move the slides by hand." });
      return;
    }
    const forward = (e: SpeechEvent) => {
      if (e.kind === "error") {
        const next = fallbackAfter(this.engine, e.error, navigator.onLine);
        if (next && this.wanted) {
          this.emit({ kind: "note", text: `The browser's speech recognition stopped (${e.error}). Switching to LivoCue's cloud engine.` });
          this.use(next);
          return;
        }
      }
      // Stopping one engine to start the next must not look like the session ending.
      if (e.kind === "end" && !e.wanted && this.wanted) return;
      this.emit(e);
    };
    const opts = { ...this.opts, lang: this.plan.lang };
    this.current =
      engine === "cloud"
        ? new CloudSession(opts, forward)
        : new SpeechSession({ ...opts, onDevice: engine === "device" }, forward);
    void this.current.start();
  }
}

export function createPlannedSpeech(plan: SpeechPlan, opts: SpeechOptions, emit: (e: SpeechEvent) => void): Engine {
  return new PlannedSession(plan, opts, emit);
}

export function createSpeech(mode: EngineMode, opts: SpeechOptions, emit: (e: SpeechEvent) => void): Engine {
  if (mode === "cloud") return new CloudSession(opts, emit);
  if (mode === "auto") return new AutoSession(opts, emit);
  return new SpeechSession(opts, emit);
}
