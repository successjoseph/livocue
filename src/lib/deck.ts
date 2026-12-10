import type { Slide } from "./types.ts";

/**
 * Editing the order of a deck in Review (REV-02, FR-044).
 *
 * Main slides keep their planned order, with the title slide first and the closing slide last.
 * Those two stay where they are: they cannot be moved or deleted, and nothing moves past them.
 * Auxiliary slides have no order the speaker follows, so they can be added and deleted but not moved.
 */

const PINNED = new Set(["title", "closing"]);

export function isPinned(slide: Slide): boolean {
  return slide.kind === "main" && PINNED.has(slide.layout);
}

export function canDelete(slides: Slide[], id: string): boolean {
  const slide = slides.find((s) => s.id === id);
  if (!slide || isPinned(slide)) return false;
  if (slide.kind === "aux") return true;
  // Keep at least one content slide between the title and the closing slide.
  return slides.filter((s) => s.kind === "main" && !isPinned(s)).length > 1;
}

export function deleteSlide(slides: Slide[], id: string): Slide[] {
  return canDelete(slides, id) ? slides.filter((s) => s.id !== id) : slides;
}

/** Whether a main slide can move one place earlier (-1) or later (+1). */
export function canMove(slides: Slide[], id: string, by: -1 | 1): boolean {
  const mains = slides.filter((s) => s.kind === "main");
  const i = mains.findIndex((s) => s.id === id);
  if (i < 0 || isPinned(mains[i]!)) return false;
  const neighbour = mains[i + by];
  return !!neighbour && !isPinned(neighbour);
}

/** Swaps a main slide with the main slide next to it. Auxiliary slides keep their places. */
export function moveSlide(slides: Slide[], id: string, by: -1 | 1): Slide[] {
  if (!canMove(slides, id, by)) return slides;
  const mains = slides.filter((s) => s.kind === "main");
  const i = mains.findIndex((s) => s.id === id);
  const a = slides.indexOf(mains[i]!);
  const b = slides.indexOf(mains[i + by]!);
  const next = slides.slice();
  [next[a], next[b]] = [next[b]!, next[a]!];
  return next;
}

/**
 * Adds a slide after the given one. A new main slide goes after `afterId` (or before the closing
 * slide when that is the title or nothing is selected); a new auxiliary slide goes at the end.
 */
export function insertSlide(slides: Slide[], slide: Slide, afterId?: string): Slide[] {
  const next = slides.slice();
  if (slide.kind === "aux") {
    next.push(slide);
    return next;
  }
  const after = next.find((s) => s.id === afterId);
  if (after && after.kind === "main" && after.layout !== "closing") {
    next.splice(next.indexOf(after) + 1, 0, slide);
    return next;
  }
  const closing = next.findIndex((s) => s.kind === "main" && s.layout === "closing");
  if (closing >= 0) next.splice(closing, 0, slide);
  else next.push(slide);
  return next;
}

export function blankSlide(kind: "main" | "aux", id: string): Slide {
  return kind === "main"
    ? { id, kind, layout: "statement", variant: "left", heading: "New slide", text: "Write the point here." }
    : { id, kind, layout: "quote", variant: "centred", heading: "Type the quotation here", needsAttribution: true };
}
