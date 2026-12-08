import test from "node:test";
import assert from "node:assert/strict";
import { buildScript, isHeadingLine, phrases } from "../src/lib/script.ts";
import { holdSeconds, MIN_HOLD_SECONDS } from "../src/lib/reading.ts";

test("headings in capitals and Markdown headings are recognised", () => {
  assert.equal(isHeadingLine("CLOSING REMARKS"), true);
  assert.equal(isHeadingLine("  OUR THREE PROGRAMMES  "), true);
  assert.equal(isHeadingLine("PART 2: THE SCIENCE"), true);
  assert.equal(isHeadingLine("## Welcome"), true);
});

test("acronyms inside a sentence do not make it a heading", () => {
  assert.equal(isHeadingLine("Our records live in an encrypted cloud database run by NASA and the WHO."), false);
  assert.equal(isHeadingLine("The NGO met the UN team."), false);
  assert.equal(isHeadingLine("Thank you for listening."), false);
  assert.equal(isHeadingLine("2024"), false);
  assert.equal(isHeadingLine("A"), false);
});

test("the script marks heading lines and keeps the spoken lines", () => {
  const notes = [
    "WELCOME",
    "Good evening everyone, and welcome to Clean Water Week. My name is Success Joseph.",
    "CLOSING REMARKS",
    "Thank you for listening. The WHO and the UN support this work.",
  ].join("\n");
  const model = buildScript(notes, [{ kind: "main", layout: "title" }, { kind: "main", layout: "closing" }]);
  assert.ok(model);
  const headings = model.sentences.filter((s) => s.heading).map((s) => s.words.map((w) => w.text).join(" "));
  assert.deepEqual(headings, ["WELCOME", "CLOSING REMARKS"]);
  const spoken = model.sentences.filter((s) => !s.heading).map((s) => s.words.map((w) => w.text).join(" "));
  assert.ok(spoken.includes("The WHO and the UN support this work."));
});

test("a sentence splits into phrases at punctuation", () => {
  const w = (t) => t.split(" ").map((text) => ({ text }));
  const parts = phrases(w("Good evening everyone, and welcome to Clean Water Week: thank you for coming.")).map((p) => p.map((x) => x.text).join(" "));
  assert.deepEqual(parts, ["Good evening everyone,", "and welcome to Clean Water Week:", "thank you for coming."]);
  assert.deepEqual(phrases(w("no punctuation here")).length, 1);
});

test("quotes and scripture stay up for their reading time", () => {
  // A short quote still gets the minimum.
  assert.equal(holdSeconds({ layout: "quote", heading: "Alone we can do so little; together we can do so much.", author: "Helen Keller" }), MIN_HOLD_SECONDS);
  // John 3:16 and its reference, 27 words: 13 seconds to read plus 3 to settle.
  const john = "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.";
  assert.equal(holdSeconds({ layout: "scripture", heading: john, text: "King James Version", reference: "John 3:16" }), 16);
  // Psalm 23:1-4, about 90 words, stays far longer than 10 seconds.
  const psalm = "The LORD is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters. He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake. Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.";
  assert.ok(holdSeconds({ layout: "scripture", heading: psalm, reference: "Psalm 23:1-4" }) >= 35);
  // A very long passage is capped.
  assert.equal(holdSeconds({ layout: "scripture", heading: "word ".repeat(2000) }), 120);
});
