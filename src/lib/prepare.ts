import type { Accent, Presentation, Slide, Theme, Visuals } from "./types";

export interface PrepareInput {
  title: string;
  presenter: string;
  files: string[];
  /** Plain text from pasted notes or text files. Empty when only binary files were added. */
  text: string;
  theme: Theme;
  visuals: Visuals;
  accent: Accent;
}

let counter = 0;
const sid = () => `g${Date.now().toString(36)}${++counter}`;

/**
 * Stand-in for the AI preparation step. Builds a deck from the text it is given:
 * a title slide, one slide per paragraph, and a closing slide.
 * The real preparer replaces this function and returns the same Presentation shape.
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
      slides.push({ id: sid(), kind: "main", layout: "list", variant: "left", heading: `Point ${i + 1}`, items: lines.slice(0, 4), source });
    } else {
      const [first, ...rest] = p.split(/(?<=[.!?])\s+/);
      slides.push({ id: sid(), kind: "main", layout: "statement", variant: "left", heading: shorten(first, 8), text: rest.join(" ") || undefined, source });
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
    theme: input.theme,
    visuals: input.visuals,
    accent: input.accent,
    status: "ready",
    editedAt: Date.now(),
    files: input.files,
    slides,
  };
}

function shorten(text: string, words: number): string {
  const w = text.split(/\s+/);
  return w.length <= words ? text.replace(/[.!?]$/, "") : `${w.slice(0, words).join(" ")}…`;
}
