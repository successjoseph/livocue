import test from "node:test";
import assert from "node:assert/strict";
import { screenFiles } from "../src/lib/planLimits.ts";

const plan = { name: "Free", maxFiles: 5, maxFileMb: 5 };

test("files over the per-file size are refused with the plan named", () => {
  const r = screenFiles([{ name: "big.pdf", size: 6 * 1024 * 1024 }], 0, plan);
  assert.equal(r.accepted.length, 0);
  assert.match(r.problems[0], /Free plan allows 5 MB/);
});

test("only the room left in the presentation is accepted", () => {
  const files = Array.from({ length: 4 }, (_, i) => ({ name: `f${i}.txt`, size: 10 }));
  const r = screenFiles(files, 3, plan);
  assert.equal(r.accepted.length, 2);
  assert.deepEqual(r.problems, ["Only 5 files fit in one presentation."]);
});

test("unsupported types are refused", () => {
  const r = screenFiles([{ name: "sheet.xlsx", size: 10 }, { name: "notes.md", size: 10 }], 0, plan);
  assert.deepEqual(r.accepted.map((f) => f.name), ["notes.md"]);
  assert.equal(r.problems.length, 1);
});
