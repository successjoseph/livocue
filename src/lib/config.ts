/**
 * Central registry of tunable numbers (SETUP-04; FR-005, FR-059, FR-061, FR-067).
 *
 * Every limit and threshold the product team or QA may want to change lives here, with the reason
 * for its value. Change a number here, not in the module that uses it. The QA page in Settings
 * reads these values, so what QA measures against is always what the app runs with.
 *
 * Server-side limits for /api/ai and /api/transcribe are in api/_ratelimit.ts, because the API
 * functions are built separately from the app. Keep the two in step.
 */

export const CONFIG = {
  /** Free plan (FR-005, FR-008, ADR 0010). */
  plan: {
    name: "Free",
    maxFiles: 5,
    maxFileMb: 5,
  },

  /** Word-scoring matcher for decks without a script, scripture and quotes (ADR 0015). */
  matcher: {
    /** Lowest score that may change the slide. */
    minScore: 0.22,
    /** Score that changes the slide without waiting for a second sentence. */
    strongScore: 0.42,
    /** A rival slide must beat the slide on screen by this factor. Stops flapping between two slides (FR-066). */
    beatCurrentBy: 1.2,
    /** No two automatic changes closer together than this. */
    cooldownMs: 4000,
    /** Speech older than this is not scored. */
    windowMs: 45_000,
    /** Without a match for this long, the speaker is treated as off script (FR-063). */
    offscriptMs: 30_000,
    /** Share of a quotation's words that must be heard before the quote slide shows (FR-058). */
    quoteOverlap: 0.6,
  },

  /** Follower that tracks the speaker along their script (ADR 0016). */
  follower: {
    /** Spoken words compared at a time. */
    window: 10,
    /** Script words ahead of the speaker used to choose the slide, so it changes a little early. */
    lead: 5,
    /** How far back from the position the nearby search looks. */
    back: 40,
    /** How far forward the nearby search looks. */
    forward: 120,
    /** Without a match this long, the speaker is off script. */
    offAfterMs: 6000,
  },

  /** How long quote and scripture slides stay up (FR-059). */
  reading: {
    /** Words per minute when reading aloud at a normal, unhurried pace. */
    wpm: 130,
    /** Extra time for the room to look up and find the slide. */
    settleSeconds: 3,
    minHoldSeconds: 10,
    maxHoldSeconds: 120,
  },

  /** Live AI during a talk (FR-060, FR-067, ADR 0006). */
  liveAi: {
    /** At most this many AI calls in one session. After that the on-device matcher decides alone. */
    callsPerSession: 40,
    /** Minimum gap between two AI calls. */
    minGapMs: 15_000,
    /** Below this confidence the AI's answer is ignored. */
    minConfidence: 0.7,
    /** An AI answer slower than this is dropped; the talk does not wait for it. */
    timeoutMs: 6000,
  },

  /** Speech to text (FR-051, FR-053, ADR 0013). */
  speech: {
    /** Language the recognisers listen for first. The speech setup falls back along `langFallbacks`. */
    lang: "en-NG",
    /** Tried in order when the device has no on-device pack for `lang` and cannot install one. */
    langFallbacks: ["en-GB", "en-US"],
    /** Without any speech result for this long during a talk, speech is treated as stalled. */
    stallMs: 60_000,
    /** Cloud engine: failed clips in a row before falling back to the on-device engine. */
    cloudFailsBeforeFallback: 2,
    /** Mic check before presenting: the level (0 to 1) that counts as hearing the speaker. */
    micCheckLevel: 0.05,
  },
} as const;

export type Config = typeof CONFIG;
