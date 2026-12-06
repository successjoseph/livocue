import test from "node:test";
import assert from "node:assert/strict";
import { chunksFor, SemanticIndex, fingerprint } from "../src/lib/semantic.ts";
import { VectorStore, strength } from "../src/lib/vectorStore.ts";
import { Matcher } from "../src/lib/matcher.ts";

// A stand-in for the model: words are folded into 64 buckets, with a few synonyms sharing a bucket.
const SYN = { doctor: "clinic", nurse: "clinic", hospital: "clinic", money: "funding", cost: "funding", naira: "funding" };
const bucket = (w) => [...(SYN[w] ?? w)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 64, 7);
const fakeEmbed = async (texts) =>
  texts.map((t) => {
    const v = new Float32Array(64);
    for (const w of t.toLowerCase().match(/[a-z]+/g) ?? []) v[bucket(w)] += 1;
    const n = Math.hypot(...v) || 1;
    return v.map((x) => x / n);
  });

const slides = [
  { id: "t", kind: "main", layout: "title", heading: "Symposium" },
  { id: "c", kind: "main", layout: "statement", heading: "Mobile clinic", notes: "A nurse visits every village twice a month. The van carries vaccines." },
  { id: "f", kind: "main", layout: "statement", heading: "Funding", notes: "The plan costs forty two million naira over eighteen months." },
  { id: "end", kind: "main", layout: "closing", heading: "Thank you" },
  { id: "q", kind: "aux", layout: "quote", heading: "Alone we can do so little together we can do so much" },
];

test("chunks come from main content slides only", () => {
  const owners = new Set(chunksFor(slides).map((c) => c.owner));
  assert.deepEqual([...owners].sort(), ["c", "f"]);
});

test("the store returns the closest owner", async () => {
  const [a, b, q] = await fakeEmbed(["clinic nurse village", "funding naira plan", "the doctor at the hospital"]);
  const s = new VectorStore();
  s.add("c", a);
  s.add("f", b);
  assert.equal(s.nearest(q, 1)[0].owner, "c");
});

test("meaning scores rank the right slide, in main-slide order", async () => {
  const idx = new SemanticIndex(fakeEmbed, slides);
  await idx.build();
  const sc = await idx.scores("we need money to cover the cost of the programme");
  assert.equal(sc.length, 4);
  assert.ok(sc[2] > sc[1], `funding ${sc[2]} should beat clinic ${sc[1]}`);
  assert.equal(sc[0], 0);
});

test("meaning moves a slide when no words match", () => {
  const m = new Matcher(slides);
  const speech = "the doctor and the hospital team";
  assert.equal(m.push(speech, 10_000, 0).type, "stay");
  const m2 = new Matcher(slides);
  const meaning = [0, 0.8, 0.1, 0];
  let d = m2.push(speech, 10_000, 0, { semantic: meaning });
  if (d.type === "stay") d = m2.push(speech + " visit", 14_000, 0, { semantic: meaning });
  assert.equal(d.type, "main");
  assert.equal(d.index, 1);
});

test("saved vectors are reused only for the same deck", () => {
  const a = fingerprint(slides, "m");
  assert.equal(a, fingerprint(slides, "m"));
  assert.notEqual(a, fingerprint([...slides, { id: "x", kind: "main", layout: "statement", heading: "New", notes: "Something else entirely here." }], "m"));
  assert.ok(strength(0.1) === 0 && strength(0.7) === 1);
});
