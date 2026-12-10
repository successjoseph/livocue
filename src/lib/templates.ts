import livocue from "../templates/livocue.json" with { type: "json" };
import sanctuary from "../templates/sanctuary.json" with { type: "json" };
import lecture from "../templates/lecture.json" with { type: "json" };
import ledger from "../templates/ledger.json" with { type: "json" };
import workshop from "../templates/workshop.json" with { type: "json" };
import harvest from "../templates/harvest.json" with { type: "json" };
import midnight from "../templates/midnight.json" with { type: "json" };
import campus from "../templates/campus.json" with { type: "json" };
import clinic from "../templates/clinic.json" with { type: "json" };
import summit from "../templates/summit.json" with { type: "json" };
import bloom from "../templates/bloom.json" with { type: "json" };
import praise from "../templates/praise.json" with { type: "json" };
import atelier from "../templates/atelier.json" with { type: "json" };
import type { Layout, Slide } from "./types";

/**
 * Template engine (decision record 0007). A template is a JSON file in src/templates.
 * The AI picks layout, variant and text; the engine draws the slide from the template's rules.
 * The file format is described in docs/product/template-requirements.md, section 10.
 */

export interface Palette {
  id: string;
  name: string;
  mode: "dark" | "light";
  /** CSS background for the slide. */
  background: string;
  /** Every solid colour text can sit on. Contrast is checked against all of them. */
  stops: string[];
  ink: string;
  /** Opacity of ink used for supporting text. */
  mutedAlpha: number;
  panel: string;
  contrast: { ink: number; muted: number };
}

export interface AccentSet {
  id: string;
  name: string;
  onDark: { gradient: string; solid: string };
  onLight: { gradient: string; solid: string };
  contrast: Record<string, number>;
}

export interface Font {
  family: string;
  css: string;
  licence: string;
  package: string;
  weight: number;
}

export interface Area {
  name: string;
  maxChars?: number;
  maxWords?: number;
  maxLines?: number;
  minItems?: number;
  maxItems?: number;
  whenMissing?: string;
  alwaysVisible?: boolean;
  fit?: "steps";
}

export interface LayoutRule {
  use: string;
  areas: Area[];
  variants: ("left" | "centred")[];
  /** Number of arrangements; consecutive slides of the same layout cycle through them. */
  arrangements: number;
}

export interface Template {
  id: string;
  name: string;
  version: number;
  description: string;
  suits: string[];
  palettes: Palette[];
  accents: AccentSet[];
  fonts: { heading: Font; body: Font; quote: Font };
  /** Sizes as a share of slide width (cqw), so a slide looks the same on a phone and a projector. */
  type: { title: number; heading: number; statement: number; supporting: number; listItem: number; label: number; quote: number; verse: number; source: number; minimum: number };
  style: {
    radius: number;
    rule: "bar" | "line" | "none";
    listMarker: "icon" | "number" | "dash";
    decoration: "none" | "frame" | "band" | "grid" | "corner";
    headingCase: "none" | "upper";
    headingTracking: string;
    gradientHeadings: boolean;
    quoteMark: "serif" | "bar";
    defaultVariant?: "left" | "centred";
  };
  layouts: Record<Layout, LayoutRule>;
  picture: { position: "right"; ratio: string; width: number; safeMargin: number; fallback: "gradient-shape"; supplied: string[]; suppliedFormat: string };
  fitting: { overflow: "shrink-then-ellipsis"; stepFactor: number; minimum: number; longestTitleChars: number; longestHeadingChars: number };
  motion: { transition: "cut" | "fade" | "slide"; ms: number; overlay: "fade"; overlayMs: number; canDisable: boolean };
}

export const LAYOUTS: Layout[] = ["title", "statement", "list", "section", "image", "quote", "scripture", "closing"];

export const TEMPLATES: Template[] = [livocue, sanctuary, lecture, ledger, workshop, harvest, midnight, campus, clinic, summit, bloom, praise, atelier] as Template[];
export const DEFAULT_TEMPLATE = "livocue";

export function getTemplate(id: string | undefined): Template {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]!;
}

export interface Look {
  template: Template;
  palette: Palette;
  accent: AccentSet;
  /** Accent colours for this palette's mode. */
  gradient: string;
  accentSolid: string;
  muted: string;
}

/** Resolves a presentation's template, palette and accent. Unknown ids fall back to the template's first choice. */
export function resolveLook(templateId: string | undefined, paletteId: string | undefined, accentId: string | undefined): Look {
  const template = getTemplate(templateId);
  const palette = template.palettes.find((p) => p.id === paletteId) ?? template.palettes[0]!;
  const accent = template.accents.find((a) => a.id === accentId) ?? template.accents[0]!;
  const tone = palette.mode === "dark" ? accent.onDark : accent.onLight;
  return { template, palette, accent, gradient: tone.gradient, accentSolid: tone.solid, muted: withAlpha(palette.ink, palette.mutedAlpha) };
}

function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${alpha})`;
}

// ---- Contrast (WCAG 2) ----

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Ink with opacity, flattened onto a background, as a hex colour. */
export function blend(fg: string, alpha: number, bg: string): string {
  const f = fg.replace("#", "");
  const g = bg.replace("#", "");
  return "#" + [0, 2, 4].map((i) => Math.round(parseInt(f.slice(i, i + 2), 16) * alpha + parseInt(g.slice(i, i + 2), 16) * (1 - alpha)).toString(16).padStart(2, "0")).join("");
}

// ---- Text fitting ----

export interface Fit {
  /** Font size in cqw. */
  size: number;
  /** Lines to show before the ellipsis. */
  lines: number;
}

/**
 * Shrinks text in steps until it fits the box, down to the minimum size, then cuts with an ellipsis.
 * Width and height are in cqw (the slide is 100 wide and 56.25 high). Uses an average glyph width,
 * which is good enough to choose a step; the CSS line clamp catches the rest.
 */
export function fitText(text: string, opts: { base: number; min: number; width: number; height: number; lineHeight?: number; glyph?: number; step?: number }): Fit {
  const lineHeight = opts.lineHeight ?? 1.2;
  const glyph = opts.glyph ?? 0.5;
  const step = opts.step ?? 0.88;
  const needed = (size: number) => estimateLines(text, opts.width / (size * glyph));
  let size = opts.base;
  while (size * step >= opts.min && needed(size) * size * lineHeight > opts.height) size *= step;
  if (needed(size) * size * lineHeight > opts.height) size = Math.max(opts.min, size * step);
  size = Math.max(size, opts.min);
  const lines = Math.max(1, Math.floor(opts.height / (size * lineHeight)));
  return { size: Math.round(size * 100) / 100, lines };
}

/** Lines needed with word wrap at the given characters per line. */
export function estimateLines(text: string, perLine: number): number {
  const max = Math.max(1, Math.floor(perLine));
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const len = word.length;
    if (used === 0) used = len;
    else if (used + 1 + len <= max) used += 1 + len;
    else {
      lines++;
      used = len;
    }
    while (used > max) {
      lines++;
      used -= max;
    }
  }
  return lines;
}

// ---- Layout variety ----

/** Gives repeated main-slide layouts different arrangements, so the same look never shows twice in a row. */
export function assignArrangements(slides: Slide[], templateId: string | undefined): Slide[] {
  const template = getTemplate(templateId);
  const seen: Partial<Record<Layout, number>> = {};
  return slides.map((s) => {
    if (s.kind !== "main") return s;
    const n = seen[s.layout] ?? 0;
    seen[s.layout] = n + 1;
    const count = template.layouts[s.layout]?.arrangements ?? 1;
    return count > 1 ? { ...s, arrangement: n % count } : s;
  });
}

// ---- Validation ----

/** Checks a template file against the requirements. Returns a list of problems; empty means valid. */
export function validateTemplate(t: Template): string[] {
  const errors: string[] = [];
  if (!t.id || !t.name) errors.push("id and name are required");
  if (t.palettes.length < 2 || t.palettes.length > 4) errors.push(`${t.id}: needs 2 to 4 colour pairs, has ${t.palettes.length}`);
  for (const p of t.palettes) {
    for (const stop of p.stops) {
      const ink = contrastRatio(p.ink, stop);
      if (ink < 4.5) errors.push(`${t.id}/${p.id}: ink on ${stop} is ${ink.toFixed(2)}, needs 4.5`);
      const muted = contrastRatio(blend(p.ink, p.mutedAlpha, stop), stop);
      if (muted < 4.5) errors.push(`${t.id}/${p.id}: supporting text on ${stop} is ${muted.toFixed(2)}, needs 4.5`);
    }
  }
  if (t.accents.length === 0) errors.push(`${t.id}: needs an accent`);
  for (const a of t.accents) {
    for (const p of t.palettes) {
      const solid = p.mode === "dark" ? a.onDark.solid : a.onLight.solid;
      for (const stop of p.stops) {
        const r = contrastRatio(solid, stop);
        if (r < 3) errors.push(`${t.id}/${a.id} on ${p.id}: ${r.toFixed(2)}, needs 3`);
      }
    }
  }
  for (const l of LAYOUTS) {
    const rule = t.layouts[l];
    if (!rule) errors.push(`${t.id}: missing layout ${l}`);
    else if (rule.variants.length === 0) errors.push(`${t.id}/${l}: needs at least one variant`);
  }
  if ((t.layouts.list?.arrangements ?? 0) < 2) errors.push(`${t.id}: list needs at least 2 arrangements`);
  if ((t.layouts.statement?.arrangements ?? 0) < 2) errors.push(`${t.id}: statement needs at least 2 arrangements`);
  for (const f of [t.fonts.heading, t.fonts.body]) if (!/licen[cs]e/i.test(f.licence)) errors.push(`${t.id}: font ${f.family} needs a licence`);
  if (t.type.minimum < 1.4) errors.push(`${t.id}: minimum size ${t.type.minimum} is too small for the back of a room`);
  if (!["cut", "fade", "slide"].includes(t.motion.transition)) errors.push(`${t.id}: unknown transition ${t.motion.transition}`);
  return errors;
}
