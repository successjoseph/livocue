import test from "node:test";
import assert from "node:assert/strict";
import { LAYOUTS, TEMPLATES, assignArrangements, blend, contrastRatio, fitText, resolveLook, validateTemplate } from "../src/lib/templates.ts";

// The checks every template must pass (docs/product/template-requirements.md).

test("there are at least five templates, each with a unique id", () => {
  assert.ok(TEMPLATES.length >= 5);
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, TEMPLATES.length);
});

for (const t of TEMPLATES) {
  test(`${t.id}: passes validation (contrast, eight layouts, arrangements, fonts, motion)`, () => {
    assert.deepEqual(validateTemplate(t), []);
  });

  test(`${t.id}: contrast stated in the file matches the colours`, () => {
    for (const p of t.palettes) {
      const worst = Math.min(...p.stops.map((s) => contrastRatio(p.ink, s)));
      assert.ok(Math.abs(worst - p.contrast.ink) < 0.02, `${p.id}: file says ${p.contrast.ink}, actual ${worst.toFixed(2)}`);
      const muted = Math.min(...p.stops.map((s) => contrastRatio(blend(p.ink, p.mutedAlpha, s), s)));
      assert.ok(Math.abs(muted - p.contrast.muted) < 0.02);
    }
  });

  test(`${t.id}: supplies all eight layouts`, () => {
    assert.deepEqual(Object.keys(t.layouts).sort(), [...LAYOUTS].sort());
  });

  test(`${t.id}: an eight-verse scripture fits at or above the minimum size`, () => {
    const verse = "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life. ";
    const eight = verse.repeat(8).trim(); // about 1100 characters
    const inner = { w: 88, h: 56.25 - 12 };
    const fit = fitText(eight, { base: t.type.verse, min: t.fitting.minimum, width: inner.w * 0.84, height: inner.h * 0.72, lineHeight: 1.18 });
    assert.ok(fit.size >= t.fitting.minimum);
    const perLine = (inner.w * 0.84) / (fit.size * 0.5);
    const lines = Math.ceil(eight.length / perLine);
    assert.ok(lines <= fit.lines, `needs ${lines} lines, room for ${fit.lines} at ${fit.size}cqw`);
  });

  test(`${t.id}: a single short verse stays at full size`, () => {
    const fit = fitText("Jesus wept.", { base: t.type.verse, min: t.fitting.minimum, width: 74, height: 31.86 });
    assert.equal(fit.size, t.type.verse);
  });

  test(`${t.id}: quote with no author is marked "Add attribution"`, () => {
    const author = t.layouts.quote.areas.find((a) => a.name === "author");
    assert.equal(author?.whenMissing, "Add attribution");
  });

  test(`${t.id}: title and heading stay readable as a 110 px thumbnail (at least 5 px)`, () => {
    // At 110 px wide, 1 cqw is 1.1 px.
    assert.ok(t.type.title * 1.1 >= 5, `title ${t.type.title}cqw`);
    assert.ok(t.type.heading * 1.1 >= 4.5, `heading ${t.type.heading}cqw`);
  });
}

test("unknown colour or accent ids fall back to the template's first", () => {
  const look = resolveLook("sanctuary", "chalk", "valley-dusk");
  assert.equal(look.palette.id, "vigil");
  assert.equal(look.accent.id, "gold");
  assert.equal(resolveLook(undefined, "paper", "canopy").template.id, "livocue");
});

test("repeated list and statement slides cycle arrangements", () => {
  const s = (layout, kind = "main") => ({ id: Math.random().toString(), layout, kind, heading: "x", variant: "left" });
  const out = assignArrangements([s("title"), s("list"), s("statement"), s("list"), s("quote", "aux"), s("statement"), s("list")], "ledger");
  assert.deepEqual(out.map((x) => x.arrangement), [undefined, 0, 0, 1, undefined, 1, 0]);
});

test("text too long for the box shrinks no lower than the minimum", () => {
  const fit = fitText("word ".repeat(400), { base: 5, min: 1.6, width: 70, height: 30 });
  assert.equal(fit.size, 1.6);
  assert.ok(fit.lines >= 1);
});
