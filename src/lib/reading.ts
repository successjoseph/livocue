import { CONFIG } from "./config.ts";
/**
 * How long a quote or scripture slide stays on screen: long enough to read it aloud at a normal pace.
 * A three-verse passage must not leave after 10 seconds, and a one-line quote must not linger.
 */

/** Words per minute when reading aloud at a normal, unhurried pace. */
export const READING_WPM = CONFIG.reading.wpm;
/** Extra time for the room to look up and find the slide. */
export const SETTLE_SECONDS = CONFIG.reading.settleSeconds;
export const MIN_HOLD_SECONDS = CONFIG.reading.minHoldSeconds;
export const MAX_HOLD_SECONDS = CONFIG.reading.maxHoldSeconds;

export function countWords(text: string | undefined): number {
  return (text ?? "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Seconds to keep an auxiliary slide up, from the words the audience reads on it. */
export function holdSeconds(slide: { heading?: string; text?: string; items?: string[]; author?: string; reference?: string; layout?: string }): number {
  // A scripture slide's text line is only the Bible's name, which nobody reads aloud.
  const parts = [slide.heading, slide.layout === "scripture" ? undefined : slide.text, ...(slide.items ?? []), slide.author, slide.reference];
  const words = parts.reduce((n, p) => n + countWords(p), 0);
  const seconds = Math.ceil((words / READING_WPM) * 60) + SETTLE_SECONDS;
  return Math.max(MIN_HOLD_SECONDS, Math.min(MAX_HOLD_SECONDS, seconds));
}
