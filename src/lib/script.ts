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
  /** A heading or title line from the document, such as "CLOSING REMARKS". The speaker does not say it, so the teleprompter hides it. */
  heading?: boolean;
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

/**
 * A line is a heading when it stands on its own line and is either a Markdown heading ("## Welcome")
 * or written all in capitals ("CLOSING REMARKS"). Capitals inside an ordinary sentence, such as an
 * acronym, do not count, because the rest of that line has small letters.
 */
export function isHeadingLine(raw: string): boolean {
  const line = raw.trim();
  if (/^#{1,6}\s/.test(line)) return true;
  const letters = line.replace(/[^\p{L}]/gu, "");
  if (letters.length < 2 || letters !== letters.toUpperCase() || letters === letters.toLowerCase()) return false;
  return line.split(/\s+/).length <= 12;
}

interface RawSentence {
  text: string;
  heading: boolean;
}

function splitWithHeadings(text: string): RawSentence[] {
  const out: RawSentence[] = [];
  for (const raw of text.split(/\n+/)) {
    const heading = isHeadingLine(raw);
    const line = raw.replace(/^#+\s*/, "").replace(/^[-*\u2022]\s*/, "").trim();
    if (!line) continue;
    for (const part of line.split(/(?<=[.!?])\s+/)) if (part.trim()) out.push({ text: part.trim(), heading });
  }
  return out;
}

export function splitSentences(text: string): string[] {
  return splitWithHeadings(text).map((s) => s.text);
}

/** Builds the script from the notes and says which slide owns which sentences. */
export function buildScript(text: string, slides: ScriptSlide[]): ScriptModel | null {
  const split = splitWithHeadings(text);
  const raw = split.map((s) => s.text);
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
    return split[si]!.heading ? { words: ws, firstTok: first, lastTok: tokens.length - 1, heading: true } : { words: ws, firstTok: first, lastTok: tokens.length - 1 };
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

/**
 * Splits a sentence into phrases that end at punctuation, so the teleprompter breaks a line after a
 * comma or a colon rather than in the middle of a phrase.
 */
export function phrases<W extends { text: string }>(words: W[]): W[][] {
  const out: W[][] = [];
  let part: W[] = [];
  for (const w of words) {
    part.push(w);
    if (/[,;:.!?\u2014\u2013)"\u201d]$/.test(w.text)) {
      out.push(part);
      part = [];
    }
  }
  if (part.length) out.push(part);
  return out;
}
