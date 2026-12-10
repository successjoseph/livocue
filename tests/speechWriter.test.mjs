import test from "node:test";
import assert from "node:assert/strict";
import { applySpeech, judgeSpeech, speechRequest } from "../src/lib/speechWriter.ts";
import { buildScript } from "../src/lib/script.ts";

const SPEECH = `Good morning, everyone. Thank you for coming out today, I know many of you travelled a long way to be here.
This quarter we did something we have never done before. We grew revenue by a third while keeping our costs flat, and I want to tell you how we did it.
First, we listened to our customers. You told us the onboarding took too long, so we rebuilt it from the ground up and cut it to a single afternoon.
Second, we invested in our people. Every one of you on the support team now has the tools you asked for, and it shows in the numbers.
Finally, let me say what comes next. We will take what we learned this quarter and use it to open two new regions before the end of the year.`;

const NOTES = `Q4 review
- Revenue up 33%
- Costs flat
- Onboarding rebuilt: one afternoon
- Support tooling
Next steps
- Two new regions
- Hiring plan
- Budget review in January`;

test("a written speech is recognised as a speech", () => {
  const v = judgeSpeech(SPEECH);
  assert.equal(v.speech, true, JSON.stringify(v));
});

test("bullet notes and an outline are not a speech", () => {
  assert.equal(judgeSpeech(NOTES).speech, false);
  assert.equal(judgeSpeech(NOTES.repeat(6)).speech, false);
});

test("a short paragraph is too little to teleprompt from", () => {
  assert.equal(judgeSpeech("We grew revenue this quarter and I am proud of it.").speech, false);
});

const deck = {
  id: "d",
  title: "Q4 review",
  presenter: "Ada",
  category: "Business",
  theme: "dark",
  visuals: "minimal",
  accent: "amber",
  status: "ready",
  editedAt: 0,
  files: [],
  slides: [
    { id: "t", kind: "main", layout: "title", heading: "Q4 review", variant: "left" },
    { id: "a", kind: "main", layout: "list", heading: "What changed", items: ["Revenue up 33%", "Costs flat"], variant: "left", notes: "Revenue up 33% Costs flat" },
    { id: "b", kind: "main", layout: "statement", heading: "Next", variant: "left", notes: "Two new regions" },
    { id: "c", kind: "main", layout: "closing", heading: "Thank you", variant: "centred" },
    { id: "q", kind: "aux", layout: "quote", heading: "Customers first, always and everywhere", variant: "centred" },
  ],
};

test("the request carries the main slides in order and hands quotes to a content slide", () => {
  const req = speechRequest(deck);
  assert.deepEqual(req.slides.map((s) => s.id), ["t", "a", "b", "c"]);
  assert.deepEqual(req.slides.find((s) => s.id === "a").quotes, ["Customers first, always and everywhere"]);
  assert.deepEqual(req.slides.find((s) => s.id === "t").quotes, []);
});

test("the AI's sections become the script, owned slide by slide", () => {
  const sections = [
    { slideId: "t", speech: "Good morning. Welcome to the fourth quarter review. I am Ada." },
    { slideId: "a", speech: "Revenue grew by a third this quarter. Our costs stayed flat the whole time." },
    { slideId: "b", speech: "Next year we open two new regions. That is where our growth comes from." },
    { slideId: "c", speech: "Thank you all for listening today. I will take your questions now." },
  ];
  const out = applySpeech(deck, sections);
  assert.equal(out.scriptSource, "ai");
  assert.equal(out.slides.find((s) => s.id === "b").notes, sections[2].speech);
  const model = buildScript(out.script, out.slides);
  assert.ok(model);
  assert.deepEqual(model.slideStart, [0, 3, 5, 7]);
});
