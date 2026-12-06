import { CloudSession } from "./cloudSpeech";
import { SpeechSession, type SpeechEvent, type SpeechOptions } from "./speech";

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

export function createSpeech(mode: EngineMode, opts: SpeechOptions, emit: (e: SpeechEvent) => void): Engine {
  if (mode === "cloud") return new CloudSession(opts, emit);
  if (mode === "auto") return new AutoSession(opts, emit);
  return new SpeechSession(opts, emit);
}
