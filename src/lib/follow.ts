import { CONFIG } from "./config.ts";
import { editDistance } from "./matcher.ts";
import { ownerOfSentence, type ScriptModel } from "./script.ts";

/**
 * Follows the speaker along the script. It keeps a position (the last script word the speaker was
 * heard saying), finds it again after the speaker improvises or jumps, and reports which slide owns
 * the words just ahead, so the slide can change a little before the speaker reaches it.
 */

export type FollowStatus = "idle" | "on" | "off";

export interface FollowState {
  /** Index of the last script word matched, or -1 before the talk starts. */
  pos: number;
  status: FollowStatus;
  sentence: number;
  /** Main slide that owns the words just ahead of the speaker. */
  slide: number;
}

const WINDOW = CONFIG.follower.window; // spoken words compared at a time
const LEAD = CONFIG.follower.lead; // script words ahead of the speaker used to choose the slide
const BACK = CONFIG.follower.back; // how far back from the position the nearby search looks
const FORWARD = CONFIG.follower.forward; // how far forward
const OFF_AFTER_MS = CONFIG.follower.offAfterMs; // without a match this long, the speaker is off script

export class Follower {
  private model: ScriptModel;
  private vocab: Set<string>;
  private byInitial = new Map<string, string[]>();
  private cache = new Map<string, string>();
  private pos = -1;
  private lastAcceptAt = 0;
  private pending: number | null = null;
  private status: FollowStatus = "idle";

  constructor(model: ScriptModel) {
    this.model = model;
    this.vocab = new Set(model.tokens);
    for (const t of this.vocab) {
      const list = this.byInitial.get(t[0]!) ?? [];
      list.push(t);
      this.byInitial.set(t[0]!, list);
    }
  }

  /** A heard word that is a near miss of a script word is read as that word. */
  private canon(w: string): string {
    if (this.vocab.has(w) || w.length < 5) return w;
    const cached = this.cache.get(w);
    if (cached !== undefined) return cached;
    const allow = w.length >= 9 ? 2 : 1;
    let best = w;
    let bestD = allow + 1;
    for (const t of this.byInitial.get(w[0]!) ?? []) {
      if (Math.abs(t.length - w.length) > allow) continue;
      const d = editDistance(w, t, allow);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    this.cache.set(w, best);
    return best;
  }

  /** How many of the spoken words, read backwards, line up with the script ending at `end`. */
  private score(spoken: string[], end: number): number {
    const tokens = this.model.tokens;
    let j = end;
    let hits = 0;
    for (let i = spoken.length - 1; i >= 0 && j >= 0; i--) {
      let k = j;
      const floor = Math.max(0, j - 3);
      while (k >= floor && tokens[k] !== spoken[i]) k--;
      if (k >= floor) {
        hits++;
        j = k - 1;
      }
    }
    return hits + (tokens[end] === spoken[spoken.length - 1] ? 0.5 : 0);
  }

  state(): FollowState {
    const n = this.model.tokens.length;
    const at = Math.max(0, Math.min(n - 1, this.pos));
    const ahead = Math.max(0, Math.min(n - 1, this.pos + LEAD));
    return {
      pos: this.pos,
      status: this.status,
      sentence: this.model.tokenSentence[at]!,
      slide: this.pos < 0 ? 0 : ownerOfSentence(this.model, this.model.tokenSentence[ahead]!),
    };
  }

  /** Puts the position at a script word, for example when the presenter moves a slide by hand. */
  jumpTo(tok: number, now: number) {
    this.pos = Math.max(-1, tok - 1);
    this.status = "on";
    this.lastAcceptAt = now;
    this.pending = null;
  }

  /** `spoken` is the recent speech as content words, newest last, including the grey in-progress words. */
  update(spoken: string[], now: number): FollowState {
    const s = spoken.slice(-WINDOW).map((w) => this.canon(w));
    if (s.length < 3) return this.state();
    const tokens = this.model.tokens;
    const last = tokens.length - 1;
    // Near the last position first. Longer windows are tried first; a short window can still lock on
    // when the longer one is spoiled by a misheard word.
    const from = this.pos < 0 ? 0 : Math.max(0, this.pos - BACK);
    const to = Math.min(last, (this.pos < 0 ? 0 : this.pos) + FORWARD);
    for (const w of [WINDOW, 6, 4, 3]) {
      if (w > s.length) continue;
      const part = s.slice(-w);
      const need = w <= 4 ? 3 : Math.ceil(w * 0.6);
      // A phrase can match several places in the script. Among equal matches the one closest to the last
      // position wins (ahead of it on a tie), and one inside the current slide beats one in another slide
      // unless the other slide matches better.
      const here = Math.max(this.pos, 0);
      const owner = this.pos < 0 ? -1 : ownerOfSentence(this.model, this.model.tokenSentence[this.pos]!);
      const inside = { e: -1, sc: 0, d: Infinity };
      const outside = { e: -1, sc: 0, d: Infinity };
      for (let e = from; e <= to; e++) {
        const sc = this.score(part, e);
        if (sc <= 0) continue;
        const slot = owner < 0 || ownerOfSentence(this.model, this.model.tokenSentence[e]!) === owner ? inside : outside;
        const d = Math.abs(e - here);
        if (sc > slot.sc || (sc === slot.sc && (d < slot.d || (d === slot.d && e > slot.e)))) {
          slot.e = e;
          slot.sc = sc;
          slot.d = d;
        }
      }
      const pick = inside.e >= 0 && inside.sc >= outside.sc ? inside : outside;
      const best = pick.e;
      const bestScore = pick.sc;
      if (best >= 0 && bestScore >= need) return this.accept(best, now);
    }

    // Not found nearby: the speaker may have jumped. Look through the whole script.
    if (s.length >= 5) {
      let g = -1;
      let gScore = 0;
      for (let e = 0; e <= last; e++) {
        const sc = this.score(s, e);
        if (sc > gScore) {
          gScore = sc;
          g = e;
        }
      }
      if (g >= 0 && gScore >= Math.max(4, Math.ceil(s.length * 0.7))) {
        // Two readings in a row must agree before the position jumps far.
        if (this.pending !== null && Math.abs(this.pending - g) <= 8) return this.accept(g, now);
        this.pending = g;
        return this.state();
      }
    }
    this.pending = null;
    if (this.pos >= 0 && now - this.lastAcceptAt > OFF_AFTER_MS) this.status = "off";
    return this.state();
  }

  private accept(e: number, now: number): FollowState {
    this.pos = e;
    this.lastAcceptAt = now;
    this.status = "on";
    this.pending = null;
    return this.state();
  }
}
