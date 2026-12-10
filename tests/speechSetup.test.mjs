import test from "node:test";
import assert from "node:assert/strict";
import { fallbackAfter, planSpeech } from "../src/lib/speechSetup.ts";

const langs = ["en-NG", "en-GB", "en-US"];
const caps = (over) => ({ recognition: true, onDevice: true, packApi: true, packs: {}, online: true, ...over });

test("an installed pack means on-device recognition, preferring the first language", () => {
  const plan = planSpeech(caps({ packs: { "en-NG": "unavailable", "en-GB": "available", "en-US": "available" } }), langs);
  assert.equal(plan.engine, "device");
  assert.equal(plan.lang, "en-GB");
  assert.match(plan.audioGoes, /not sent anywhere/);
});

test("a missing pack that Chrome can download is offered for install, with the browser service meanwhile", () => {
  const plan = planSpeech(caps({ packs: { "en-NG": "unavailable", "en-GB": "unavailable", "en-US": "downloadable" } }), langs);
  assert.equal(plan.engine, "browser-service");
  assert.equal(plan.installable, "en-US");
});

test("no recognition in the browser falls back to the cloud engine when online", () => {
  const plan = planSpeech(caps({ recognition: false, onDevice: false, packApi: false }), langs);
  assert.equal(plan.engine, "cloud");
});

test("offline with nothing on the device means presenting by hand", () => {
  assert.equal(planSpeech(caps({ recognition: false, online: false }), langs).engine, "manual");
  const offline = planSpeech(caps({ online: false, packs: { "en-US": "downloadable" } }), langs);
  assert.equal(offline.engine, "manual");
  assert.equal(offline.installable, "en-US");
});

test("offline with a pack installed still recognises on the device", () => {
  assert.equal(planSpeech(caps({ online: false, packs: { "en-NG": "available" } }), langs).engine, "device");
});

test("a browser engine that rejects the language moves to the cloud when online", () => {
  assert.equal(fallbackAfter("device", "language-not-supported", true), "cloud");
  assert.equal(fallbackAfter("browser-service", "network", true), "cloud");
  assert.equal(fallbackAfter("device", "language-not-supported", false), null);
  assert.equal(fallbackAfter("device", "no-speech", true), null);
});
