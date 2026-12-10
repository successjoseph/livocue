import type { Presentation, Slide } from "./types.ts";

/**
 * AI-written speech for the teleprompter (AIL-05).
 *
 * The teleprompter follows the speaker along a script. When the attached documents are a speech, the
 * script is the documents. When they are only bullet points, an outline or slide text, there is
 * nothing to read aloud, so the AI writes the speech from the slides and their notes.
 */

const BULLET = /^\s*([-*•▪●>]|\d+[.)]|[a-z][.)])\s+/i;
const FIRST_PERSON = /\b(i|i'm|i've|we|we're|we've|our|us|my|you|your|let's|let us)\b/gi;

export interface SpeechVerdict {
  speech: boolean;
  /** Share of the text's words that sit in full spoken sentences (not bullets, not short labels). */
  proseShare: number;
  /** Words addressed to or from people (I, we, you) per 100 words. */
  personal: number;
}

/**
 * Decides whether a document reads like something to say aloud. A speech is mostly whole sentences
 * that address people; notes are mostly bullets, fragments and headings.
 */
export function judgeSpeech(text: string): SpeechVerdict {
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  let total = 0;
  let prose = 0;
  for (const line of lines) {
    const n = line.split(/\s+/).length;
    total += n;
    const bullet = BULLET.test(line);
    const sentences = line.split(/(?<=[.!?])\s+/).filter((s) => /[.!?]["')\]]?$/.test(s.trim()) && s.split(/\s+/).length >= 6);
    if (!bullet && sentences.length) prose += sentences.reduce((sum, s) => sum + s.split(/\s+/).length, 0);
  }
  const personal = total ? ((text.match(FIRST_PERSON) ?? []).length / total) * 100 : 0;
  const proseShare = total ? prose / total : 0;
  const speech = total >= 80 && proseShare >= 0.6 && personal >= 1.5;
  return { speech, proseShare: Math.round(proseShare * 100) / 100, personal: Math.round(personal * 10) / 10 };
}

export interface SpeechSection {
  slideId: string;
  speech: string;
}

/** What the AI is sent: the main slides in order, with the source notes and any quotes or references. */
export function speechRequest(deck: Pick<Presentation, "title" | "presenter" | "slides">) {
  const aux = deck.slides.filter((s) => s.kind === "aux");
  const mains = deck.slides.filter((s) => s.kind === "main");
  // Quotes and verses are auxiliary slides. Give each to the main slide whose notes mention it, or
  // else spread them over the content slides (not the title or closing slide) in order.
  const content = mains.filter((m) => m.layout !== "title" && m.layout !== "closing");
  const owner = new Map<Slide, Slide>();
  aux.forEach((a, k) => {
    const home = mains.find((m) => belongsTo(a, m)) ?? content[k % Math.max(1, content.length)] ?? mains[0];
    if (home) owner.set(a, home);
  });
  return {
    title: deck.title,
    presenter: deck.presenter,
    slides: mains.map((s) => {
      const mine = aux.filter((a) => owner.get(a) === s);
      return {
        id: s.id,
        layout: s.layout,
        heading: s.heading,
        text: s.text,
        items: s.items,
        notes: s.notes,
        quotes: mine.filter((a) => a.layout === "quote").map((a) => a.heading),
        references: [s.reference, ...mine.filter((a) => a.layout === "scripture").map((a) => a.reference ?? a.heading)].filter((r): r is string => Boolean(r)),
      };
    }),
  };
}

function belongsTo(aux: Slide, main: Slide): boolean {
  const notes = (main.notes ?? "").toLowerCase();
  if (!notes) return false;
  const key = (aux.reference ?? aux.heading).toLowerCase().slice(0, 40);
  return key.length >= 6 && notes.includes(key);
}

/**
 * Puts the AI's speech into the deck: the script becomes the speech, and each main slide's notes
 * become its section, so the teleprompter knows which slide owns which sentences.
 */
export function applySpeech(deck: Presentation, sections: SpeechSection[]): Presentation {
  const byId = new Map(sections.map((s) => [s.slideId, s.speech.trim()]));
  const slides = deck.slides.map((s) => (s.kind === "main" && byId.get(s.id) ? { ...s, notes: byId.get(s.id) } : s));
  const script = slides
    .filter((s) => s.kind === "main" && byId.get(s.id))
    .map((s) => byId.get(s.id)!)
    .join("\n\n");
  return { ...deck, slides, script, scriptSource: "ai" };
}
