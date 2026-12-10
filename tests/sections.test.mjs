import test from "node:test";
import assert from "node:assert/strict";
import { attachSections, findSection, sectionRef, splitSections } from "../src/lib/sections.ts";

const pdf = [
  { page: 1, text: "OPENING\nWelcome to the community health symposium. Today we look at clean water in three villages.\n\nWe start with what the wells showed last year." },
  { page: 2, text: "FINDINGS\nTwo of the three wells failed the spring test. Families walked an extra hour for water.\n\nCLOSING REMARKS\nThank you to every volunteer who carried samples." },
];

test("sections keep their file, page and heading", () => {
  const s = splitSections("notes.pdf", pdf);
  assert.ok(s.length >= 3);
  assert.deepEqual(s.map((x) => x.page), [...s.map((x) => x.page)].sort());
  const findings = s.find((x) => x.text.includes("wells failed"));
  assert.equal(findings.page, 2);
  assert.equal(findings.heading, "FINDINGS");
  assert.equal(s.find((x) => x.text.includes("volunteer")).heading, "CLOSING REMARKS");
});

test("ids are stable for the same file and text, and unique", () => {
  const a = splitSections("notes.pdf", pdf).map((x) => x.id);
  const b = splitSections("notes.pdf", pdf).map((x) => x.id);
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, a.length);
  assert.notDeepEqual(splitSections("other.pdf", pdf).map((x) => x.id), a);
});

test("text files have one source with no page numbers", () => {
  const s = splitSections("notes.txt", [{ text: "First point about water.\n\nSecond point about wells." }]);
  assert.ok(s.every((x) => x.page === undefined && x.file === "notes.txt"));
});

test("long runs of lines are cut into sections of usable size", () => {
  const line = "the volunteers measured the water at every well and wrote the results down";
  const s = splitSections("long.pdf", [{ page: 1, text: Array(40).fill(line).join("\n") }]);
  assert.ok(s.length >= 3);
  assert.ok(s.every((x) => x.text.split(/\s+/).length <= 140));
});

test("slides point back to the section and page their notes came from", () => {
  const sections = splitSections("notes.pdf", pdf);
  const slides = attachSections(
    [
      { id: "a", kind: "main", layout: "statement", heading: "Findings", variant: "left", notes: "Two of the three wells failed the spring test." },
      { id: "b", kind: "main", layout: "closing", heading: "Thank you", variant: "left" },
    ],
    sections,
  );
  assert.equal(slides[0].source, "notes.pdf, page 2");
  assert.ok(slides[0].sectionId);
  assert.equal(slides[1].sectionId, undefined);
  assert.equal(findSection("nothing to do with anything here at all", sections), null);
});

test("the stored reference has no full text, only an excerpt", () => {
  const ref = sectionRef(splitSections("notes.pdf", pdf)[0]);
  assert.equal(ref.text, undefined);
  assert.ok(ref.excerpt.length <= 161);
});
