import { aiPrepare, type AiSlide } from "./ai";
import { BIBLE_NAME, verseText } from "./bible";
import { parseSlideReference } from "./scripture";
import { isHeadingLine, splitSentences } from "./script";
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
  return withBody(slide);
}

/** Layouts that need supporting text under the heading. */
const BODY_LAYOUTS = new Set(["statement", "section", "image"]);
const BODY_MAX_CHARS = 200;

const letters = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * A statement or section slide with only a heading gets its supporting text from the notes it covers:
 * the first sentences that are not the heading itself, up to about two lines.
 */
export function withBody<S extends { layout: string; heading: string; text?: string; notes?: string }>(slide: S): S {
  if (!BODY_LAYOUTS.has(slide.layout) || slide.text?.trim() || !slide.notes?.trim()) return slide;
  const heading = letters(slide.heading.replace(/…$/, ""));
  const sentences = splitSentences(slide.notes).filter((s) => !isHeadingLine(s) && letters(s) !== heading && !(heading && letters(s).startsWith(heading) && letters(s).length - heading.length < 12));
  let body = "";
  for (const s of sentences) {
    if (body && body.length + s.length + 1 > BODY_MAX_CHARS) {
      // A very short body takes the start of the next sentence too, trimmed below.
      if (body.length < 80) body = `${body} ${s}`;
      break;
    }
    body = body ? `${body} ${s}` : s;
  }
  if (!body) return slide;
  if (body.length > BODY_MAX_CHARS) body = `${body.slice(0, BODY_MAX_CHARS).replace(/\s+\S*$/, "")}…`;
  return { ...slide, text: body };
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

  // A heading line on its own ("OUR THREE PROGRAMMES", "## Welcome") becomes the heading of the next
  // paragraph's slide, not a slide of its own with nothing under it.
  let pendingHeading = "";
  paragraphs.forEach((p, i) => {
    if (!p.includes("\n") && isHeadingLine(p)) {
      pendingHeading = headingCase(p.replace(/^#+\s*/, ""));
      return;
    }
    const lines = p.split("\n").map((l) => l.replace(/^[-*•]\s*/, "").trim()).filter(Boolean);
    const source = input.files[0];
    const given = pendingHeading;
    pendingHeading = "";
    if (lines.length >= 3 && lines.every((l) => l.length < 70)) {
      slides.push({ id: sid(), kind: "main", layout: "list", variant: "left", heading: given || `Point ${i + 1}`, items: lines.slice(0, 4), source, notes: p });
    } else if (given) {
      slides.push(withBody({ id: sid(), kind: "main", layout: "statement", variant: "left", heading: given, source, notes: p }));
    } else {
      const [first, ...rest] = p.split(/(?<=[.!?])\s+/);
      slides.push(withBody({ id: sid(), kind: "main", layout: "statement", variant: "left", heading: shorten(first!, 8), text: rest.join(" ") || undefined, source, notes: p }));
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

/** "OUR THREE PROGRAMMES" -> "Our three programmes". Headings already in mixed case are kept. */
function headingCase(text: string): string {
  const t = text.trim();
  if (t !== t.toUpperCase()) return t;
  return t.charAt(0) + t.slice(1).toLowerCase();
}

function shorten(text: string, words: number): string {
  const w = text.split(/\s+/);
  return w.length <= words ? text.replace(/[.!?]$/, "") : `${w.slice(0, words).join(" ")}…`;
}

/**
 * Builds one main slide again from the notes it covers. With AI (a signed-in account) the notes go
 * through the same preparation as a whole deck and the first content slide is kept. Without AI, or
 * when `useAi` is false, the slide is rebuilt on the device: heading from the first sentence, body
 * from the next ones. The slide keeps its id, notes, source and position.
 */
export async function regenerateSlide(slide: Slide, deck: { title: string; presenter: string }, useAi: boolean): Promise<Slide> {
  const notes = (slide.notes ?? [slide.heading, slide.text, ...(slide.items ?? [])].filter(Boolean).join(". ")).trim();
  if (useAi && notes.length >= 20) {
    const { slides } = await aiPrepare({ title: deck.title, presenter: deck.presenter, files: slide.source ? [slide.source] : [], text: notes });
    const fresh = slides.find((s) => s.kind === "main" && s.layout !== "title" && s.layout !== "closing") ?? slides.find((s) => s.kind === "main");
    if (fresh) {
      return withBody({
        ...slide,
        layout: (fresh.layout === "title" || fresh.layout === "closing" ? "statement" : fresh.layout) as Layout,
        heading: fresh.heading || slide.heading,
        text: fresh.text,
        items: fresh.items,
        eyebrow: fresh.eyebrow,
        cues: fresh.cues.length ? fresh.cues : slide.cues,
      });
    }
  }
  const sentences = splitSentences(notes).filter((s) => !isHeadingLine(s));
  if (!sentences.length) return slide;
  const [first, ...rest] = sentences;
  const heading = shorten(first!, 8);
  // The body comes from the sentences after the one the heading was taken from.
  const body = withBody<{ layout: string; heading: string; text?: string; notes?: string }>({ layout: "statement", heading, notes: rest.join(" ") }).text ??(heading.endsWith("…") ? first : undefined);
  const layout: Layout = slide.layout === "list" && slide.items?.length ? "list" : "statement";
  return { ...slide, layout, heading, text: body ?? slide.text, notes: slide.notes ?? notes };
}
