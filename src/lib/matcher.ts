/**
 * Live matcher: decides which slide the speaker is on from what they have just said.
 * It runs on the device, needs no network, and is deterministic (the caller passes the clock).
 *
 * Rules:
 *  - Scripture references win. "Habakkuk chapter two verse two" shows that verse.
 *  - Otherwise each slide is scored against the last ~45 seconds of speech, using its heading,
 *    body and the cues the AI wrote for it. Words that appear on few slides count for more.
 *  - A move needs a clear win over the current slide, two agreeing readings (unless very strong),
 *    and a pause since the last move. The next slide gets a small head start, far jumps are harder.
 *  - The closing slide needs closing words and the talk to be nearly done.
 *  - When two slides are close, or the score is middling, it answers "unclear" so the caller can
 *    ask the AI. It never guesses.
 */
import { CONFIG } from "./config.ts";
import { parseReferences, parseSlideReference, refMatches, refNear, type Ref } from "./scripture.ts";

export interface MatchSlide {
  id: string;
  kind: "main" | "aux";
  layout: string;
  heading: string;
  text?: string;
  items?: string[];
  eyebrow?: string;
  reference?: string;
  cues?: string[];
  notes?: string;
}

export type Decision =
  | { type: "main"; index: number; why: string }
  | { type: "aux"; slideId: string; why: string }
  | { type: "reference"; ref: Ref; why: string }
  | { type: "unclear"; candidates: string[] }
  | { type: "offscript" }
  | { type: "stay" };

const STOP = new Set(
  "a an and are as at be but by for from had has have he her his i if in into is it its me my of on or our she so that the their them then there these they this to was we were what when which who will with you your about after all also been can do does just like more not now one out over some than very would".split(" "),
);

const MIN_SCORE = CONFIG.matcher.minScore;
const STRONG_SCORE = CONFIG.matcher.strongScore;
const BEAT_CURRENT_BY = CONFIG.matcher.beatCurrentBy;
const COOLDOWN_MS = CONFIG.matcher.cooldownMs;
const WINDOW_MS = CONFIG.matcher.windowMs;
const OFFSCRIPT_MS = CONFIG.matcher.offscriptMs;
const QUOTE_OVERLAP = CONFIG.matcher.quoteOverlap;
const CLOSING_WORDS = /\b(thank you|thanks (everyone|all|for)|any questions|in closing|to conclude|to close|that('s| is) all|let us pray|let's pray|god bless|amen)\b/i;

/** Lowercase words without common endings, so "deliveries" and "delivery" meet. */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/'s$/, ""))
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map(stem);
}

function stem(w: string): string {
  if (w.length > 5 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

interface Profile {
  slide: MatchSlide;
  weights: Map<string, number>;
  norm: number;
  quote: Set<string> | null;
  ref: Ref | null;
}

export class Matcher {
  private mains: Profile[];
  private auxes: Profile[];
  private idf = new Map<string, number>();
  private heard: { at: number; words: string[]; text: string }[] = [];
  private lastMove = -Infinity;
  private pending: { key: string; count: number } | null = null;
  private lastMatchAt = 0;
  private lastCandidates = "";
  /** When each auxiliary slide was last chosen. Words heard before that cannot choose it again. */
  private fired = new Map<string, number>();

  constructor(slides: MatchSlide[]) {
    const profiles = slides.map((slide) => this.profile(slide));
    this.mains = profiles.filter((p) => p.slide.kind === "main");
    this.auxes = profiles.filter((p) => p.slide.kind === "aux");
    const mainsOnly = this.mains.filter((p) => p.slide.layout !== "title" && p.slide.layout !== "closing");
    const n = Math.max(1, mainsOnly.length);
    const df = new Map<string, number>();
    for (const p of mainsOnly) for (const t of p.weights.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    for (const [t, d] of df) this.idf.set(t, Math.log(1 + n / d));
    for (const p of this.mains) this.finish(p);
    for (const t of this.idf.keys()) this.vocab.push(t);
  }

  private vocab: string[] = [];
  private fixed = new Map<string, string>();

  /**
   * Fast recognition often mishears a word by a letter or two. A heard word that is not in the
   * deck but is a near miss of a deck word is read as that deck word.
   */
  private fix(w: string): string {
    if (this.idf.has(w) || w.length < 5) return w;
    const cached = this.fixed.get(w);
    if (cached !== undefined) return cached;
    const allow = w.length >= 9 ? 2 : 1;
    let best = w;
    let bestD = allow + 1;
    for (const t of this.vocab) {
      if (Math.abs(t.length - w.length) > allow || t[0] !== w[0]) continue;
      const d = editDistance(w, t, allow);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    this.fixed.set(w, best);
    return best;
  }

  private profile(slide: MatchSlide): Profile {
    const weights = new Map<string, number>();
    const add = (text: string | undefined, weight: number) => {
      for (const w of words(text ?? "")) weights.set(w, (weights.get(w) ?? 0) + weight);
    };
    add(slide.heading, 3);
    add(slide.eyebrow, 1);
    add(slide.text, 1);
    for (const item of slide.items ?? []) add(item, 1.5);
    for (const cue of slide.cues ?? []) add(cue, 2);
    add(slide.notes, 1.2);
    const quote = slide.layout === "quote" ? new Set(words(slide.heading)) : null;
    const ref = slide.layout === "scripture" && slide.reference ? parseSlideReference(slide.reference) : null;
    return { slide, weights, norm: 1, quote: quote && quote.size >= 3 ? quote : null, ref };
  }

  private finish(p: Profile) {
    let sum = 0;
    for (const [t, w] of p.weights) sum += (w * (this.idf.get(t) ?? 1)) ** 2;
    p.norm = Math.sqrt(sum) || 1;
  }

  /** How well the recent speech fits one slide, from 0 to 1. */
  private score(p: Profile, window: Map<string, number>, windowNorm: number): number {
    let dot = 0;
    for (const [t, w] of window) {
      const sw = p.weights.get(t);
      if (sw) dot += w * (this.idf.get(t) ?? 1) * sw * (this.idf.get(t) ?? 1);
    }
    return dot / (p.norm * windowNorm);
  }

  /** Feed one finished phrase of speech. `current` is the index of the main slide on screen. */
  push(text: string, now: number, current: number, opts: { whenNothingMatches?: "keep" | "title"; interim?: boolean } = {}): Decision {
    const ws = words(text).map((w) => this.fix(w));
    // Interim text is the grey, still-changing line from the recogniser. It is used to find the slide
    // sooner, but it is not remembered, because the final version replaces it.
    const interim = Boolean(opts.interim);
    const base = this.heard.filter((h) => now - h.at <= WINDOW_MS);
    if (!interim) this.heard = base.concat({ at: now, words: ws, text });
    const heard = interim ? base.concat({ at: now, words: ws, text }) : this.heard;
    const spokenText = heard.map((h) => h.text).join(" ");

    // 1. Scripture references.
    for (const ref of interim ? [] : parseReferences(text)) {
      const hit = this.auxes.find((a) => a.ref && refMatches(ref, a.ref)) ?? this.auxes.find((a) => a.ref && refNear(ref, a.ref));
      if (hit) return this.fire(hit.slide.id, now, `Reference ${ref.book} ${ref.chapter}`);
      if (ref.explicit) return { type: "reference", ref, why: `Reference ${ref.book} ${ref.chapter}` };
    }

    // 2. Quotes the speaker reads out. The quote's words stay in the window for 45 seconds, so only words
    // heard after the quote was last shown count. Otherwise it comes back each time it leaves the screen.
    for (const a of this.auxes) {
      if (!a.quote) continue;
      const since = this.fired.get(a.slide.id) ?? -Infinity;
      const heardSet = new Set(heard.filter((h) => h.at > since || (interim && h.at === now)).flatMap((h) => h.words));
      let hits = 0;
      for (const w of a.quote) if (heardSet.has(w)) hits++;
      // Short quotes need every word; longer ones need most of them.
      const need = a.quote.size < 5 ? 1 : QUOTE_OVERLAP;
      if (hits / a.quote.size >= need) {
        // An interim line is still the same sentence; its final version must not count as new evidence.
        if (interim) return { type: "aux", slideId: a.slide.id, why: "Quote read aloud" };
        return this.fire(a.slide.id, now, "Quote read aloud");
      }
    }

    // 3. Main slides.
    const window = new Map<string, number>();
    for (const h of heard) for (const w of h.words) window.set(w, (window.get(w) ?? 0) + 1);
    let wsum = 0;
    for (const [t, w] of window) wsum += (w * (this.idf.get(t) ?? 1)) ** 2;
    const windowNorm = Math.sqrt(wsum) || 1;

    const last = this.mains.length - 1;
    const scores = this.mains.map((p, i) => {
      if (p.slide.layout === "title" || p.slide.layout === "closing") return 0;
      let s = this.score(p, window, windowNorm);
      const delta = i - current;
      // After the closing slide, going back or moving on is made easier, not harder.
      if (current === last) s *= 1.3;
      else if (delta === 1) s *= 1.15;
      else if (delta < 0 || delta > 2) s *= 0.8;
      return s;
    });

    // The closing slide needs closing words and the talk to be nearly over.
    const closing = this.mains[last];
    if (closing?.slide.layout === "closing" && current >= last - 2 && current !== last && !interim && CLOSING_WORDS.test(text)) {
      return this.commit(last, now, "Closing words", true);
    }

    let best = -1;
    scores.forEach((s, i) => {
      if (best < 0 || s > scores[best]!) best = i;
    });
    const top = best >= 0 ? scores[best]! : 0;
    const cur = scores[current] ?? 0;

    if (top > 0.1) this.lastMatchAt = now;
    else if (!interim && ws.length >= 3 && now - this.lastMatchAt > OFFSCRIPT_MS && heardWords(heard) >= 15) {
      this.lastMatchAt = now;
      return opts.whenNothingMatches === "title" ? { type: "offscript" } : { type: "stay" };
    }

    if (best >= 0 && best !== current && top >= MIN_SCORE && top >= cur * BEAT_CURRENT_BY) {
      const strong = top >= STRONG_SCORE;
      return this.commit(best, now, `Matched “${this.mains[best]!.slide.heading.slice(0, 40)}”`, strong);
    }

    // Close calls go to the caller, which may ask the AI.
    const ranked = scores.map((s, i) => ({ s, i })).filter((x) => x.i !== current).sort((a, b) => b.s - a.s);
    const second = ranked[1]?.s ?? 0;
    const middling = top >= 0.15 && top < MIN_SCORE;
    const tie = ranked[0] !== undefined && top >= 0.2 && second >= top * 0.85 && top >= cur;
    if (!interim && (middling || tie) && spokenText.split(/\s+/).length >= 8) {
      const ids = ranked.slice(0, 4).filter((x) => x.s > 0.1).map((x) => this.mains[x.i]!.slide.id);
      const key = ids.join(",");
      if (ids.length >= 2 && key !== this.lastCandidates) {
        this.lastCandidates = key;
        return { type: "unclear", candidates: ids };
      }
    }
    this.pending = null;
    return { type: "stay" };
  }

  private fire(slideId: string, now: number, why: string): Decision {
    this.fired.set(slideId, now);
    return { type: "aux", slideId, why };
  }

  private commit(index: number, now: number, why: string, strong: boolean): Decision {
    if (now - this.lastMove < COOLDOWN_MS) return { type: "stay" };
    const key = String(index);
    if (!strong) {
      if (this.pending?.key !== key) {
        this.pending = { key, count: 1 };
        return { type: "stay" };
      }
      this.pending.count++;
    }
    this.pending = null;
    this.lastMove = now;
    return { type: "main", index, why };
  }

  /** The caller moved the slide by hand or by AI; wait before moving it again. */
  noteMove(now: number) {
    this.lastMove = now;
    this.pending = null;
  }

  /** What the AI needs to choose between slides. */
  describe(id: string): { id: string; label: string; summary: string } | null {
    const p = [...this.mains, ...this.auxes].find((x) => x.slide.id === id);
    if (!p) return null;
    const s = p.slide;
    return { id, label: s.heading.slice(0, 100), summary: [s.text, ...(s.items ?? []), ...(s.cues ?? []), s.notes?.slice(0, 160)].filter(Boolean).join("; ").slice(0, 280) };
  }

  recent(): string {
    return this.heard.map((h) => h.text).join(" ").slice(-700);
  }
}

const heardWords = (heard: { text: string }[]) => heard.reduce((n, h) => n + h.text.split(/\s+/).length, 0);

/** Edit distance, giving up early once it is certain to be above `max`. */
export function editDistance(a: string, b: string, max: number): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      low = Math.min(low, row[j]!);
    }
    if (low > max) return max + 1;
    prev = row;
  }
  return prev[b.length]!;
}
