import { isHeadingLine } from "./script.ts";
import type { Slide } from "./types.ts";

/**
 * Document sections with provenance (DOC-01, DOC-02, FR-014, FR-015, FR-018).
 *
 * A document is read page by page where it has pages (PDF). Word and text files have no page numbers,
 * so they are one source with sections only. Each page is divided at headings and paragraph groups
 * into sections of a size the matcher can use, and every section keeps its file and page. Slides
 * then point back to the section their notes came from.
 */

export interface DocPage {
  /** 1-based page number. Absent for files without pages (Word, text). */
  page?: number;
  text: string;
}

export interface DocSection {
  /** Stable: the same file, page and text always give the same id. */
  id: string;
  file: string;
  page?: number;
  heading?: string;
  text: string;
}

/** What is stored with a presentation: the section without its full text. */
export interface SectionRef {
  id: string;
  file: string;
  page?: number;
  heading?: string;
  words: number;
  excerpt: string;
}

const MAX_WORDS = 140;
const wc = (t: string) => (t.match(/\S+/g) ?? []).length;
const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** FNV-1a, enough for short stable ids. */
function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

export function splitSections(file: string, pages: DocPage[]): DocSection[] {
  const out: DocSection[] = [];
  const used = new Set<string>();
  let heading: string | undefined;
  for (const { page, text } of pages) {
    let buf: string[] = [];
    const flush = () => {
      const body = buf.join("\n").trim();
      buf = [];
      if (!body) return;
      let id = `s-${hash(`${file}|${page ?? 0}|${body}`)}`;
      for (let n = 2; used.has(id); n++) id = `s-${hash(`${file}|${page ?? 0}|${body}|${n}`)}`;
      used.add(id);
      out.push(page === undefined ? { id, file, heading, text: body } : { id, file, page, heading, text: body });
    };
    // Paragraphs are separated by blank lines; PDF pages often have none, so long runs of lines are cut too.
    for (const para of text.split(/\n\s*\n/)) {
      const lines = para.split("\n").map((l) => l.trim()).filter(Boolean);
      if (!lines.length) continue;
      if (lines.length === 1 && isHeadingLine(lines[0]!)) {
        flush();
        heading = lines[0]!.replace(/^#+\s*/, "");
        continue;
      }
      for (const line of lines) {
        if (isHeadingLine(line) && wc(line) <= 8) {
          flush();
          heading = line.replace(/^#+\s*/, "");
          continue;
        }
        if (wc(buf.join(" ")) + wc(line) > MAX_WORDS && buf.length) flush();
        buf.push(line);
      }
      if (wc(buf.join(" ")) >= MAX_WORDS / 2) flush();
      else buf.push("");
    }
    flush();
  }
  return out;
}

export const joinPages = (pages: DocPage[]) => pages.map((p) => p.text).join("\n\n").trim();

export function sectionRef(s: DocSection): SectionRef {
  const words = wc(s.text);
  const excerpt = s.text.replace(/\s+/g, " ").slice(0, 160);
  const ref: SectionRef = { id: s.id, file: s.file, words, excerpt: excerpt.length < s.text.replace(/\s+/g, " ").length ? `${excerpt}…` : excerpt };
  if (s.page !== undefined) ref.page = s.page;
  if (s.heading) ref.heading = s.heading;
  return ref;
}

/** "notes.pdf, page 3" or "notes.docx". */
export const describeSource = (s: { file: string; page?: number }) => (s.page ? `${s.file}, page ${s.page}` : s.file);

/** The section a passage of notes came from: an exact match first, otherwise the one sharing most words. */
export function findSection(notes: string, sections: DocSection[]): DocSection | null {
  const n = norm(notes);
  if (!n || !sections.length) return null;
  const head = n.split(" ").slice(0, 10).join(" ");
  const normed = sections.map((s) => norm(s.text));
  const exact = normed.findIndex((t) => t.includes(head));
  if (exact >= 0) return sections[exact]!;
  const want = new Set(n.split(" ").filter((w) => w.length > 3));
  let best = -1;
  let bestScore = 0;
  normed.forEach((t, i) => {
    let hits = 0;
    for (const w of new Set(t.split(" "))) if (want.has(w)) hits++;
    const score = hits / Math.max(1, want.size);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return bestScore >= 0.5 ? sections[best]! : null;
}

/** Points each slide with notes at its section, and names the file and page as its source. */
export function attachSections(slides: Slide[], sections: DocSection[]): Slide[] {
  return slides.map((s) => {
    const hit = s.notes ? findSection(s.notes, sections) : null;
    return hit ? { ...s, sectionId: hit.id, source: describeSource(hit) } : s;
  });
}
