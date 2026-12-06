import test from "node:test";
import assert from "node:assert/strict";
import { parseReferences, formatRef, refMatches } from "../src/lib/scripture.ts";

const one = (t) => parseReferences(t).map(formatRef);

test("spoken references in words", () => {
  assert.deepEqual(one("Turn with me to Habakkuk chapter two verse two"), ["Habakkuk 2:2"]);
  assert.deepEqual(one("John three sixteen"), ["John 3:16"]);
  assert.deepEqual(one("Romans eight twenty-eight"), ["Romans 8:28"]);
  assert.deepEqual(one("Psalm twenty-three verses one to four"), ["Psalms 23:1-4"]);
  assert.deepEqual(one("second Corinthians twelve nine"), ["2 Corinthians 12:9"]);
  assert.deepEqual(one("Second Timothy three sixteen to seventeen"), ["2 Timothy 3:16-17"]);
});

test("references the speech engine writes with digits", () => {
  assert.deepEqual(one("Genesis chapter 1 verse 1"), ["Genesis 1:1"]);
  assert.deepEqual(one("then John 3.16, Psalm 23, verse 1 to 4"), ["John 3:16", "Psalms 23:1-4"]);
  assert.deepEqual(one("First Thessalonians chapter 5:16-18"), ["1 Thessalonians 5:16-18"]);
  assert.deepEqual(one("1 John 4:8"), ["1 John 4:8"]);
});

test("misheard book names from real tests", () => {
  assert.deepEqual(one("finally tutoronomy 31:6"), ["Deuteronomy 31:6"]);
  assert.deepEqual(one("and Ecclesiases 3:1"), ["Ecclesiastes 3:1"]);
  assert.deepEqual(one("have a cook chapter 2:2"), ["Habakkuk 2:2"]);
});

test("ordinary speech is not a reference", () => {
  assert.deepEqual(one("good morning everyone, thank you for joining us"), []);
  assert.deepEqual(one("revenue grew by 25 percent in the fourth quarter"), []);
  assert.deepEqual(one("my friend John came to the meeting"), []);
});

test("bare numbers are not explicit", () => {
  const [r] = parseReferences("mark 5 percent");
  assert.equal(r?.explicit, false);
  assert.equal(parseReferences("Habakkuk chapter two")[0]?.explicit, true);
});

test("matching a spoken reference to a slide", () => {
  const spoken = parseReferences("Psalm 23 verse 1")[0];
  assert.ok(refMatches(spoken, { book: "Psalms", chapter: 23, from: 1 }));
  assert.ok(refMatches({ book: "Psalms", chapter: 23 }, { book: "Psalms", chapter: 23, from: 4 }));
  assert.ok(!refMatches(spoken, { book: "Psalms", chapter: 24, from: 1 }));
  assert.ok(!refMatches(spoken, { book: "Psalms", chapter: 23, from: 5 }));
});
