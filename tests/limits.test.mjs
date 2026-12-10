import test from "node:test";
import assert from "node:assert/strict";
import { _internal } from "../api/ai.ts";
import { CONFIG } from "../src/lib/config.ts";

const { take } = _internal;

test("a key is allowed up to its limit, then refused until the window moves on", () => {
  const limit = { max: 3, windowMs: 60_000 };
  const key = `test:${Math.random()}`;
  assert.equal(take(key, limit, 0).ok, true);
  assert.equal(take(key, limit, 1000).ok, true);
  assert.equal(take(key, limit, 2000).remaining, 0);
  const refused = take(key, limit, 3000);
  assert.equal(refused.ok, false);
  assert.equal(refused.retryAfter, 57);
  assert.equal(take(key, limit, 60_001).ok, true);
});

test("keys are counted separately", () => {
  const limit = { max: 1, windowMs: 60_000 };
  assert.equal(take(`a:${Math.random()}`, limit, 0).ok, true);
  assert.equal(take(`b:${Math.random()}`, limit, 0).ok, true);
});

test("the server allows more live AI calls an hour than one session can make", () => {
  const perHour = (3_600_000 / CONFIG.liveAi.minGapMs);
  assert.ok(_internal.LIMITS.match.max >= Math.min(perHour, CONFIG.liveAi.callsPerSession));
});
