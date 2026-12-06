import test from "node:test";
import assert from "node:assert/strict";
import { _internal } from "../api/ai.ts";

const notes = 'Our founder often reminds the team of a line: "Alone we can do so little; together we can do so much." We read it every week.';
const files = ["notes.docx"];

test("a quote slide headed with a label is repaired from the notes", () => {
  const out = _internal.repairQuotes([{ kind: "aux", layout: "quote", heading: "Our founder", variant: "centred", cues: [] }], notes, files);
  assert.equal(out.length, 1);
  assert.equal(out[0].heading, "Alone we can do so little; together we can do so much.");
});

test("a quote the AI missed is added, and an invented one is dropped", () => {
  const out = _internal.repairQuotes([{ kind: "aux", layout: "quote", heading: "Never give up on your dreams today", variant: "centred", cues: [] }], notes, files);
  assert.equal(out.length, 1);
  assert.match(out[0].heading, /Alone we can do so little/);
});
