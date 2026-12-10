import { CONFIG } from "./config.ts";

/**
 * Speech setup before a talk (LIVE-01, FR-049 to FR-053, ADR 0013).
 *
 * Chrome can recognise speech on the device once it has a language pack for the language. Not every
 * computer has one installed, and not every browser can install one. This module finds out what the
 * browser can do, asks Chrome to install a missing pack, and picks the best engine that will work:
 *
 *   1. On-device recognition with an installed pack. Private, fast, works offline.
 *   2. On-device after installing the pack (Chrome downloads it once, with the presenter's go-ahead).
 *   3. The browser's own speech service (audio goes to the browser maker), when no pack can be had.
 *   4. LivoCue's cloud engine (Whisper behind /api/transcribe), when the browser has no recognition
 *      at all or rejects the language. Needs the internet.
 *   5. No live following: the presenter moves slides by hand. Only when nothing above can work.
 */

/** What Chrome reports for a language pack. */
export type PackStatus = "available" | "downloadable" | "downloading" | "unavailable" | "unknown";

export type EngineChoice = "device" | "browser-service" | "cloud" | "manual";

export interface SpeechCapabilities {
  /** The browser has a SpeechRecognition constructor. */
  recognition: boolean;
  /** The browser can be asked to recognise on the device (processLocally). */
  onDevice: boolean;
  /** The browser can report and install language packs. */
  packApi: boolean;
  /** Pack status per language, in order of preference. */
  packs: Record<string, PackStatus>;
  online: boolean;
}

export interface SpeechPlan {
  engine: EngineChoice;
  /** Language the engine listens for. */
  lang: string;
  /** A language pack Chrome could install to move this plan up to on-device recognition. */
  installable?: string;
  /** One sentence for the presenter: what will happen to their voice. */
  summary: string;
  /** Where the audio goes, for the consent notice. */
  audioGoes: string;
}

export const LANGS: readonly string[] = [CONFIG.speech.lang, ...CONFIG.speech.langFallbacks];

/** Picks the best engine for what the browser can do. Pure, so it can be tested without a browser. */
export function planSpeech(caps: SpeechCapabilities, langs: readonly string[] = LANGS): SpeechPlan {
  const ready = langs.find((l) => caps.packs[l] === "available");
  const installable = langs.find((l) => caps.packs[l] === "downloadable" || caps.packs[l] === "downloading");

  if (caps.recognition && caps.onDevice && ready) {
    return {
      engine: "device",
      lang: ready,
      summary: ready === langs[0] ? "Speech is recognised on this computer." : `Speech is recognised on this computer, listening for ${languageName(ready)}.`,
      audioGoes: "Your voice is processed on this computer and is not sent anywhere.",
    };
  }
  if (caps.recognition && caps.online) {
    // On-device is not ready. Prefer LivoCue's cloud engine over the browser's service when the
    // browser cannot install a pack, because it knows the deck's vocabulary; keep the browser service
    // as the choice when a pack can be installed, so the offer to install stays meaningful.
    if (installable) {
      return {
        engine: "browser-service",
        lang: langs[0]!,
        installable,
        summary: `This computer has no ${languageName(installable)} speech pack yet. Install it for private, offline recognition, or continue with the browser's speech service.`,
        audioGoes: "Until the speech pack is installed, your voice is sent to your browser's speech service to be turned into text.",
      };
    }
    return {
      engine: "browser-service",
      lang: langs[0]!,
      summary: "This browser cannot recognise speech on the device, so it uses its own speech service.",
      audioGoes: "Your voice is sent to your browser's speech service to be turned into text.",
    };
  }
  if (caps.online) {
    return {
      engine: "cloud",
      lang: langs[0]!,
      summary: "This browser has no speech recognition, so LivoCue's cloud speech engine listens instead.",
      audioGoes: "Short clips of your voice are sent to LivoCue's speech server, turned into text and not kept.",
    };
  }
  return {
    engine: "manual",
    lang: langs[0]!,
    installable,
    summary: installable
      ? `You are offline and this computer has no ${languageName(installable)} speech pack. Present by hand, or connect to install the pack.`
      : "You are offline and this browser cannot recognise speech on the device. Move the slides by hand.",
    audioGoes: "Nothing is recorded.",
  };
}

/** What to try next when the chosen engine fails during the talk. */
export function fallbackAfter(engine: EngineChoice, error: string, online: boolean): EngineChoice | null {
  const browserGaveUp = ["language-not-supported", "not-supported", "service-not-allowed", "network", "audio-capture"].includes(error);
  if ((engine === "device" || engine === "browser-service") && browserGaveUp) return online ? "cloud" : null;
  if (engine === "cloud" && error === "cloud-failed") return null; // the cloud engine already falls back itself
  return null;
}

export function languageName(lang: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(lang) ?? lang;
  } catch {
    return lang;
  }
}

// ---------------------------------------------------------------------------------------------
// Browser side. Chrome 139 and later: SpeechRecognition.available() and .install(). Older builds
// had availableOnDevice() and installOnDevice(). Both are tried.

interface PackApi {
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>;
  install?: (o: { langs: string[]; processLocally: boolean }) => Promise<boolean>;
  availableOnDevice?: (lang: string) => Promise<string>;
  installOnDevice?: (lang: string) => Promise<boolean>;
}

function recognitionCtor(): (PackApi & { prototype: object }) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: PackApi & { prototype: object }; webkitSpeechRecognition?: PackApi & { prototype: object } };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function normalise(status: string | undefined): PackStatus {
  return status === "available" || status === "downloadable" || status === "downloading" || status === "unavailable" ? status : "unknown";
}

export async function packStatus(lang: string): Promise<PackStatus> {
  const C = recognitionCtor();
  try {
    if (C?.available) return normalise(await C.available({ langs: [lang], processLocally: true }));
    if (C?.availableOnDevice) return normalise(await C.availableOnDevice(lang));
  } catch {
    /* treated as unknown */
  }
  return "unknown";
}

/**
 * Asks Chrome to download the speech pack. Chrome may show its own prompt, and the download can take
 * a minute. Call it from a click: browsers only allow it after a user gesture.
 */
export async function installPack(lang: string): Promise<boolean> {
  const C = recognitionCtor();
  try {
    if (C?.install) return await C.install({ langs: [lang], processLocally: true });
    if (C?.installOnDevice) return await C.installOnDevice(lang);
  } catch {
    /* fall through */
  }
  return false;
}

export async function detectCapabilities(langs: readonly string[] = LANGS): Promise<SpeechCapabilities> {
  const C = recognitionCtor();
  const packApi = Boolean(C && (C.available || C.availableOnDevice));
  const packs: Record<string, PackStatus> = {};
  if (packApi) for (const l of langs) packs[l] = await packStatus(l);
  return {
    recognition: Boolean(C),
    onDevice: Boolean(C && "processLocally" in C.prototype),
    packApi,
    packs,
    online: typeof navigator === "undefined" ? true : navigator.onLine,
  };
}
