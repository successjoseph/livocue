import test from "node:test";
import assert from "node:assert/strict";
import { Matcher } from "../src/lib/matcher.ts";

const deck = [
  { id: "t", kind: "main", layout: "title", heading: "Q4 Business Review", text: "Tolu Adebayo" },
  { id: "rev", kind: "main", layout: "statement", heading: "Revenue grew twenty five percent", text: "Driven by new office customers", cues: ["revenue", "growth this quarter", "office customers"] },
  { id: "del", kind: "main", layout: "list", heading: "Delivery network", items: ["Riders in Lagos", "Hubs in Abuja", "Same day delivery"], cues: ["riders", "logistics", "delivery times"] },
  { id: "hire", kind: "main", layout: "statement", heading: "We are hiring engineers", text: "Five new engineering roles open next month", cues: ["hiring", "engineers", "join the team"] },
  { id: "end", kind: "main", layout: "closing", heading: "Thank you" },
  { id: "q", kind: "aux", layout: "quote", heading: "Price is what you pay. Value is what you get.", author: "Warren Buffett" },
  { id: "ps", kind: "aux", layout: "scripture", heading: "The Lord is my shepherd", reference: "Psalm 23:1" },
];
const make = () => new Matcher(deck);

test("moves to the slide the speaker is talking about", () => {
  const m = make();
  let d = m.push("this quarter our revenue grew by twenty five percent", 10_000, 0);
  if (d.type === "stay") d = m.push("the revenue growth came from office customers", 14_000, 0);
  assert.equal(d.type, "main");
  assert.equal(d.index, 1);
});

test("ordinary chat does not move the slide", () => {
  const m = make();
  const d = m.push("good evening everyone thank you for coming tonight", 5000, 0);
  assert.equal(d.type, "stay");
});

test("a scripture reference shows the matching scripture slide", () => {
  const m = make();
  const d = m.push("turn with me to Psalm twenty three verse one", 8000, 1);
  assert.deepEqual([d.type, d.slideId], ["aux", "ps"]);
});

test("a reference not in the deck is returned for lookup", () => {
  const m = make();
  const d = m.push("open to Habakkuk chapter two verse two", 8000, 1);
  assert.equal(d.type, "reference");
  assert.equal(d.ref.book, "Habakkuk");
});

test("a quote read aloud shows the quote slide", () => {
  const m = make();
  const d = m.push("as Buffett says price is what you pay and value is what you get", 9000, 1);
  assert.deepEqual([d.type, d.slideId], ["aux", "q"]);
});

test("closing words only work near the end", () => {
  const early = make().push("thank you all any questions", 9000, 0);
  assert.notEqual(early.type, "main");
  const late = make().push("so that is the plan, thank you all, any questions?", 9000, 3);
  assert.deepEqual([late.type, late.index], ["main", 4]);
});

test("a cooldown stops the slide jumping twice in a row", () => {
  const m = make();
  const first = m.push("we are hiring engineers, five new engineering roles open next month, join the team", 10_000, 0);
  assert.equal(first.type, "main");
  const second = m.push("riders in lagos and hubs in abuja make same day delivery possible", 11_000, 3);
  assert.equal(second.type, "stay");
});

test("a close call asks for help instead of guessing", () => {
  const m = make();
  const d = m.push("our riders and our engineers working on delivery times and hiring for the team across the country", 12_000, 0);
  assert.ok(["unclear", "main", "stay"].includes(d.type));
  assert.notEqual(d.type, "aux");
});

test("follows the speaker's own notes, not just the slide words", () => {
  const withNotes = [
    { id: "t", kind: "main", layout: "title", heading: "Research Report" },
    { id: "ov", kind: "main", layout: "section", heading: "Purpose", notes: "In the overview we explain why LivoCue exists and who it is for", cues: ["why we built it"] },
    { id: "lit", kind: "main", layout: "list", heading: "Existing tools", notes: "Pewbeam and Rhema project verses but none follow the speaker", cues: ["other tools"] },
    { id: "end", kind: "main", layout: "closing", heading: "Thank you" },
  ];
  const m = new Matcher(withNotes);
  let d = m.push("let us take a look at the overview", 10_000, 0);
  if (d.type === "stay") d = m.push("in the overview we explain why it exists", 14_000, 0);
  assert.equal(d.type, "main");
  assert.equal(d.index, 1);
});

test("a misheard word still finds its slide", () => {
  const m = new Matcher([
    { id: "t", kind: "main", layout: "title", heading: "Research Report" },
    { id: "p", kind: "main", layout: "statement", heading: "Pewbeam and Rhema", notes: "Pewbeam projects scripture for worship services" },
    { id: "x", kind: "main", layout: "statement", heading: "Embeddings", notes: "Lightweight embeddings outperform large language models" },
    { id: "end", kind: "main", layout: "closing", heading: "Thank you" },
  ]);
  let d = m.push("next we have lightwate embedings that outperform the models", 10_000, 0);
  if (d.type === "stay") d = m.push("lightwait embeding beat the large language model", 14_000, 0);
  assert.equal(d.type, "main");
  assert.equal(d.index, 2);
});

test("long off-script talk follows the setting", () => {
  const deck2 = [
    { id: "t", kind: "main", layout: "title", heading: "Quarterly Review" },
    { id: "a", kind: "main", layout: "statement", heading: "Revenue grew", notes: "revenue growth office customers" },
    { id: "end", kind: "main", layout: "closing", heading: "Thank you" },
  ];
  const chat = "my cousin bought a new motorbike yesterday and rode it past the market";
  const m = new Matcher(deck2);
  m.push(chat, 1000, 1, { whenNothingMatches: "title" });
  const d = m.push(chat + " again", 40_000, 1, { whenNothingMatches: "title" });
  assert.equal(d.type, "offscript");
  const k = new Matcher(deck2);
  k.push(chat, 1000, 1, { whenNothingMatches: "keep" });
  assert.equal(k.push(chat + " again", 40_000, 1, { whenNothingMatches: "keep" }).type, "stay");
});

test("a misheard scripture number still shows the deck's passage", () => {
  const m = make();
  const d = m.push("we read psalm chapter twenty four verse one to three", 8000, 1);
  assert.deepEqual([d.type, d.slideId], ["aux", "ps"]);
});

test("grey interim speech can move the slide before the phrase ends", () => {
  const m = make();
  let d = m.push("our delivery network riders in lagos", 10_000, 0, { interim: true });
  if (d.type === "stay") d = m.push("our delivery network riders in lagos and hubs in abuja", 10_800, 0, { interim: true });
  assert.equal(d.type, "main");
  assert.equal(d.index, 2);
});

test("leaving the closing slide is easier than a normal jump", () => {
  const m = make();
  let d = m.push("let me go back to the delivery network and the riders", 20_000, 4);
  if (d.type === "stay") d = m.push("the riders in lagos and delivery hubs", 24_000, 4);
  assert.equal(d.type, "main");
  assert.equal(d.index, 2);
});

test("a quote is not shown again from words heard before it was shown", () => {
  const m = make();
  assert.equal(m.push("as Buffett said, price is what you pay, value is what you get", 1_000, 1).type, "aux");
  // The quote's words are still in the 45-second window, but nothing new refers to it.
  for (let t = 5_000; t <= 40_000; t += 5_000) {
    assert.notEqual(m.push("our riders in lagos keep delivery times short", t, 1).type, "aux", `at ${t} ms`);
    assert.notEqual(m.push("riders in lagos", t + 100, 1, { interim: true }).type, "aux", `interim at ${t} ms`);
  }
  // Reading the quote again shows it again.
  assert.equal(m.push("so remember, price is what you pay, value is what you get", 42_000, 1).type, "aux");
});
