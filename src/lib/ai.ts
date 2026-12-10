import { CONFIG } from "./config";
import { auth } from "./firebase";

/** Client for /api/ai. Needs a real signed-in account; the demo account never calls the AI. */

export class AiError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export const aiAvailable = () => Boolean(auth?.currentUser);

async function call<T>(action: "prepare" | "match" | "summarize" | "speech", body: unknown, timeoutMs: number): Promise<T> {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new AiError("signed-out", "Sign in with an account to use AI.");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`/api/ai?action=${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; detail?: string } & T;
    if (!res.ok) throw new AiError(data.error ?? "upstream", data.detail ?? `Request failed (${res.status})`);
    return data;
  } catch (e) {
    if (e instanceof AiError) throw e;
    if ((e as Error).name === "AbortError") throw new AiError("timeout", "The AI took too long to answer.");
    throw new AiError("network", "Could not reach the AI service.");
  } finally {
    clearTimeout(timer);
  }
}

export interface AiSlide {
  kind: "main" | "aux";
  layout: string;
  heading: string;
  text?: string;
  items?: string[];
  eyebrow?: string;
  author?: string;
  authorNote?: string;
  needsAttribution?: boolean;
  reference?: string;
  variant: "left" | "centred";
  cues: string[];
  notes?: string;
  source?: string;
}

export const aiPrepare = (input: { title: string; presenter: string; files: string[]; text: string }) =>
  call<{ category: string; slides: AiSlide[] }>("prepare", input, 90_000);

export const aiMatch = (input: { recent: string; currentId: string; candidates: { id: string; label: string; summary: string }[] }) =>
  call<{ slideId: string | null; confidence: number }>("match", input, CONFIG.liveAi.timeoutMs);

export const aiSummarize = (input: { title: string; transcript: string }) =>
  call<{ summary: string; topics: string[]; actionItems: string[] }>("summarize", input, 20_000);

export const aiSpeech = (input: ReturnType<typeof import("./speechWriter").speechRequest>) =>
  call<{ sections: { slideId: string; speech: string }[] }>("speech", input, 90_000);