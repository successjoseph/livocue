import { words } from "./matcher.ts";

/**
 * The speaker's notes as an ordered script: sentences, the words in them, and which slide each
 * sentence belongs to. The presenter view follows the speaker along this script.
 */

export interface ScriptWord {
  /** The word as written. */
  text: string;
  /** Its index among the script's content words, or -1 for small words that are not used for following. */
  tok: number;
}

export interface ScriptSentence {
  words: ScriptWord[];
  /** Range of content-word indexes in this sentence. firstTok > lastTok when it has none. */
  firstTok: number;
  lastTok: number;
}

export interface ScriptModel {
  sentences: ScriptSentence[];
  /** Content words in order, already shortened to their stems. */
  tokens: string[];
  tokenSentence: number[];
  /** For each main slide, in order, the first sentence it owns. */
  slideStart: number[];
}

export interface ScriptSlide {
  kind: string;
  layout: string;
  notes?: string;
}

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function splitSentences(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/\n+/)) {
    const line = raw.replace(/^#+\s*/, "").replace(/^[-*\u2022]\s*/, "").trim();
    if (!line) continue;
    for (const part of line.split(/(?<=[.!?])\s+/)) if (part.trim()) out.push(part.trim());
  }
  return out;
}

/** Builds the script from the notes and says which slide owns which sentences. */
export function buildScript(text: string, slides: ScriptSlide[]): ScriptModel | null {
  const raw = splitSentences(text);
  if (raw.length < 3) return null;
  const tokens: string[] = [];
  const tokenSentence: number[] = [];
  const sentences: ScriptSentence[] = raw.map((s, si) => {
    const first = tokens.length;
    const ws: ScriptWord[] = s.split(/\s+/).map((w) => {
      const t = words(w)[0];
      if (t === undefined) return { text: w, tok: -1 };
      tokens.push(t);
      tokenSentence.push(si);
      return { text: w, tok: tokens.length - 1 };
    });
    return { words: ws, firstTok: first, lastTok: tokens.length - 1 };
  });
  if (tokens.length < 8) return null;

  const normalised = raw.map(norm);
  const mains = slides.filter((s) => s.kind === "main");
  const slideStart: number[] = [];
  let prev = 0;
  mains.forEach((slide, i) => {
    let found = -1;
    const n = norm(slide.notes ?? "");
    if (n) {
      for (let j = prev; j < raw.length && found < 0; j++) if (normalised[j]!.length >= 12 && n.includes(normalised[j]!)) found = j;
      if (found < 0) {
        const head = n.split(" ").slice(0, 6).join(" ");
        for (let j = prev; j < raw.length && found < 0; j++) if (normalised[j]!.includes(head)) found = j;
      }
    }
    if (i === 0) found = 0;
    else if (found < 0 && slide.layout === "closing") found = Math.max(prev, raw.length - 2);
    prev = Math.max(prev, found < 0 ? prev : found);
    slideStart.push(prev);
  });
  return { sentences, tokens, tokenSentence, slideStart };
}

/** The index (among main slides) that owns a sentence. */
export function ownerOfSentence(model: ScriptModel, sentence: number): number {
  for (let i = model.slideStart.length - 1; i >= 0; i--) if (model.slideStart[i]! <= sentence) return i;
  return 0;
}

/** The first content word of a main slide's part of the script. */
export function firstTokenOfSlide(model: ScriptModel, index: number): number {
  const start = model.slideStart[index] ?? 0;
  for (let s = start; s < model.sentences.length; s++) if (model.sentences[s]!.firstTok <= model.sentences[s]!.lastTok) return model.sentences[s]!.firstTok;
  return 0;
}
