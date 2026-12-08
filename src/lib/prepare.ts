import { aiPrepare, type AiSlide } from "./ai";
import { BIBLE_NAME, verseText } from "./bible";
import { parseSlideReference } from "./scripture";
import { assignArrangements, getTemplate } from "./templates";
import type { Accent, Layout, Presentation, Slide, Theme, Visuals } from "./types";

export interface PrepareInput {
  title: string;
  presenter: string;
  files: string[];
  /** Plain text from pasted notes or text files. Empty when only binary files were added. */
  text: string;
  /** Template id (a file in src/templates). */
  template: string;
  theme: Theme;
  visuals: Visuals;
  accent: Accent;
}

let counter = 0;
const sid = () => `g${Date.now().toString(36)}${++counter}`;

/**
 * AI preparation: sends the document text to /api/ai (Groq), then fills in scripture text
 * from the Bible library. Throws AiError when the AI cannot be used; the caller decides whether
 * to offer prepareDeck, the plain local builder below.
 */
export async function prepareDeckAI(input: PrepareInput): Promise<Presentation> {
  const { category, slides: raw } = await aiPrepare({ title: input.title, presenter: input.presenter, files: input.files, text: input.text });
  const slides: Slide[] = await Promise.all(raw.map((r) => toSlide(r)));
  // The first slide always carries the title and presenter the user typed.
  const first = slides.find((s) => s.kind === "main");
  if (first && first.layout === "title") {
    first.heading = input.title;
    first.text = input.presenter;
  }
  return {
    id: `p${Date.now().toString(36)}`,
    title: input.title,
    presenter: input.presenter,
    category,
    template: input.template,
    theme: input.theme,
    visuals: input.visuals,
    accent: input.accent,
    status: "ready",
    editedAt: Date.now(),
    files: input.files,
    slides: assignArrangements(slides, input.template),
  };
}

async function toSlide(r: AiSlide): Promise<Slide> {
  const slide: Slide = {
    id: sid(),
    kind: r.kind,
    layout: r.layout as Layout,
    variant: r.variant,
    heading: r.heading,
    text: r.text,
    items: r.items,
    eyebrow: r.eyebrow,
    author: r.author,
    authorNote: r.authorNote,
    needsAttribution: r.needsAttribution,
    reference: r.reference,
    source: r.source,
    cues: r.cues,
    notes: r.notes,
  };
  if (slide.layout === "scripture") await fillVerse(slide);
  return slide;
}

/** Puts the verse text from the Bible library on a scripture slide. Leaves a marker when it is not available. */
export async function fillVerse(slide: Slide): Promise<void> {
  const ref = slide.reference ? parseSlideReference(slide.reference) : null;
  const text = ref ? await verseText(ref) : null;
  if (text) {
    slide.heading = text;
    slide.text = BIBLE_NAME;
    slide.verseMissing = false;
  } else {
    slide.heading = slide.reference ? `Read ${slide.reference}` : "Scripture";
    slide.text = "The verse text appears here once the Bible library is installed.";
    slide.verseMissing = true;
  }
}

/**
 * Plain local builder, no AI. Builds a deck from the text it is given:
 * a title slide, one slide per paragraph, and a closing slide.
 * Used for the demo account, and when the AI cannot be reached and the user chooses it.
 */
export function prepareDeck(input: PrepareInput): Presentation {
  const paragraphs = input.text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 12);

  const slides: Slide[] = [
    { id: sid(), kind: "main", layout: "title", variant: "left", heading: input.title, text: input.presenter },
  ];

  paragraphs.forEach((p, i) => {
    const lines = p.split("\n").map((l) => l.replace(/^[-*•]\s*/, "").trim()).filter(Boolean);
    const source = input.files[0];
    if (lines.length >= 3 && lines.every((l) => l.length < 70)) {
      slides.push({ id: sid(), kind: "main", layout: "list", variant: "left", heading: `Point ${i + 1}`, items: lines.slice(0, 4), source, notes: p });
    } else {
      const [first, ...rest] = p.split(/(?<=[.!?])\s+/);
      slides.push({ id: sid(), kind: "main", layout: "statement", variant: "left", heading: shorten(first, 8), text: rest.join(" ") || undefined, source, notes: p });
    }
  });

  if (paragraphs.length === 0) {
    slides.push({ id: sid(), kind: "main", layout: "statement", variant: "left", heading: "Your key point", text: "Edit this slide in Review.", source: input.files[0] });
  }

  slides.push({ id: sid(), kind: "main", layout: "closing", variant: "left", heading: "Thank you", text: input.presenter });

  return {
    id: `p${Date.now().toString(36)}`,
    title: input.title,
    presenter: input.presenter,
    category: "Presentation",
    template: input.template,
    theme: input.theme,
    visuals: input.visuals,
    accent: input.accent,
    status: "ready",
    editedAt: Date.now(),
    files: input.files,
    // The local builder has no AI to choose alignment, so it uses the template's preferred variant.
    slides: assignArrangements(
      slides.map((s) => ({ ...s, variant: getTemplate(input.template).style.defaultVariant ?? s.variant })),
      input.template,
    ),
  };
}

function shorten(text: string, words: number): string {
  const w = text.split(/\s+/);
  return w.length <= words ? text.replace(/[.!?]$/, "") : `${w.slice(0, words).join(" ")}…`;
}
