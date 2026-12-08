import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildScript, firstTokenOfSlide } from "../src/lib/script.ts";
import { Follower } from "../src/lib/follow.ts";
import { words } from "../src/lib/matcher.ts";

// The notes the real test talk was read from, and the slides built from its sections.
const notes = readFileSync(new URL("../docs/qa/test-presentation/community-health-symposium-notes.md", import.meta.url), "utf8");
const section = (title) => {
  const m = notes.match(new RegExp(`## ${title}\\n+([\\s\\S]*?)(?=\\n## |$)`));
  return `${title}. ${m ? m[1].trim() : ""}`;
};
const mains = [
  { kind: "main", layout: "title" },
  { kind: "main", layout: "statement", notes: section("Why this matters") },
  { kind: "main", layout: "list", notes: section("Our three programmes") },
  { kind: "main", layout: "statement", notes: section("The mobile clinic") },
  { kind: "main", layout: "statement", notes: section("Understanding malaria") },
  { kind: "main", layout: "statement", notes: section("Clean water chemistry") },
  { kind: "main", layout: "list", notes: section("The digital skills programme") },
  { kind: "main", layout: "statement", notes: section("Funding") },
  { kind: "main", layout: "statement", notes: section("Risks") },
  { kind: "main", layout: "closing", notes: section("Closing") },
];
const model = buildScript(notes, mains);
const NAMES = ["title", "why", "programmes", "clinic", "malaria", "water", "digital", "funding", "risks", "closing"];

// Lines from a real run, read aloud by a person, with the recogniser's mistakes left in.
const talk = [
  [0, "ood evening everyone and welcome to the community held Symposium"],
  [23, "My name is Success Joseph and tonight I will walk you through how Greenfield Medical Outreach"],
  [31, "Plans to bring clinics Clean Water and basic Computing skills to 40 rural"],
  [38, "Communities in local states by the end of the year"],
  [50, "Nearly one in three families in our target communities live more than 10 kilometers from the nearest clinic"],
  [58, "With malaria"],
  [60, "Two days for for treatments"],
  [63, "Far more likely to suffer complications"],
  [67, "Distance is the single biggest barrier with"],
  [73, "Is built around closing that distance"],
  [75, "We have three programs that we run"],
  [83, "First the mobile clinic program"],
  [99, "Which sends a nurse and a pharmacist to every village twice a month"],
  [102, "Second the Clean Water Program"],
  [107, "Which installs borehole pumps and chlorine dispensers"],
  [111, "Third Digital skills program"],
  [115, "Which trains young people to keep health records on tablets"],
  [119, "Firstly let's look at the mobile clinic"],
  [127, "A mobile clinic is a converted Toyota highest fan"],
  [131, "With a vaccine fridge"],
  [133, "Small laboratory"],
  [137, "And a satellite internet link"],
  [142, "Each visit screens for malaria hypertension and diabetes"],
  [157, "Treated more than 2 000 patients"],
  [159, "Understanding malaria"],
  [165, "Malaria is caused by the parasites Plasmodium phosphorum which is carried by"],
  [168, "Tieno Feliz mosquito"],
  [173, "Red blood cells and hemoglobin"],
  [176, "Is broken down as the cells burst"],
  [180, "Patients feel exhausted and pale"],
  [185, "It with Artemis name combination therapy"],
  [190, "Pit diagnostic kits before any drug is given"],
  [194, "Her chemistry"],
  [197, "Water splits"],
  [206, "In sodium hypochlorite are two"],
  [215, "Vibrio cholera"],
  [225, "We check the pH stays between 6.5 and 8.5 and we test for nitrates and fluorides every month"],
  [229, "Digital skills program"],
  [232, "Learns to use tablets"],
  [235, "Cloud database"],
  [238, "And a simple encrypted backup"],
  [243, "They also learn why password manager matters"],
  [247, "Authentication protects patient privacy"],
  [251, "And why spreadsheets is not a database"],
  [255, "Our first cohort is 12 graduates"],
  [262, "Our 12 cohort of 12 graduates is already running Health records in six Villages"],
];

function run(lines, follower = new Follower(model)) {
  const history = [];
  const at = [];
  for (const [t, text] of lines) {
    history.push(...words(text));
    const st = follower.update(history.slice(-12), t * 1000);
    at.push({ t, text, ...st });
  }
  return at;
}

test("the script is split and owned by slides in order", () => {
  assert.ok(model);
  const starts = model.slideStart;
  assert.equal(starts.length, mains.length);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] >= starts[i - 1]);
  assert.ok(firstTokenOfSlide(model, 3) > firstTokenOfSlide(model, 2));
});

test("follows a real talk, section by section, with the recogniser's mistakes", () => {
  const out = run(talk);
  const slideAt = (needle) => NAMES[out.find((o) => o.text.includes(needle)).slide];
  assert.equal(slideAt("Nearly one in three"), "why");
  assert.equal(slideAt("Second the Clean Water Program"), "programmes");
  assert.equal(slideAt("A mobile clinic is a converted"), "clinic");
  assert.equal(slideAt("Understanding malaria"), "malaria");
  assert.equal(slideAt("Vibrio cholera"), "water");
  assert.equal(slideAt("Learns to use tablets"), "digital");
  // The slide never runs backwards while the speaker reads in order.
  for (let i = 1; i < out.length; i++) assert.ok(out[i].slide >= out[i - 1].slide - 0, `${out[i].text}`);
});

test("changes slide before the speaker finishes the section", () => {
  const out = run(talk);
  // The clinic slide is already showing by the first words of the clinic section.
  const first = out.find((o) => NAMES[o.slide] === "clinic");
  assert.ok(first.t <= 127, `clinic slide at ${first.t}s`);
});

test("holds its place when the speaker improvises, then resumes where they continue", () => {
  const f = new Follower(model);
  const before = run(talk, f).at(-1);
  const detour = [
    [270, "Here is this story about 12 million parameter models when run on a sweet sweet 7"],
    [273, "He moved up and down and moved left and right"],
    [284, "And after 12 times of moving left and right we found that there was 366 and one two three involved in three FF"],
  ];
  const away = run(detour, f).at(-1);
  assert.equal(away.status, "off");
  assert.equal(NAMES[away.slide], "digital");
  assert.ok(away.pos >= before.pos - 3 && away.pos <= before.pos + 3, "position held near the last matched word");

  // Back on script, but further on: the position finds the new place.
  const back = run([
    [300, "A word of encouragement"],
    [308, "Our Founder often reminds our founder often reminds the team of a line charade years ago"],
    [311, "Soon we can do so little"],
    [313, "Together we can do so much"],
  ], f).at(-1);
  assert.equal(back.status, "on");
  assert.ok(back.pos > before.pos);
});

test("a jump back to an earlier section is followed", () => {
  const f = new Follower(model);
  run(talk, f);
  const out = run([
    [400, "Going back to the mobile clinic a mobile clinic is a converted Toyota Hiace van"],
    [404, "with a vaccine fridge a small laboratory and a satellite internet link"],
  ], f).at(-1);
  assert.equal(NAMES[out.slide], "clinic");
});

test("a phrase that repeats stays with the nearest match inside the current slide", () => {
  const phrase = "clean water saves lives every single day";
  const m = [
    { kind: "main", layout: "title" },
    { kind: "main", layout: "statement", notes: `First. ${phrase} in our towns. We build wells and test the supply. Then ${phrase} for each family.` },
    { kind: "main", layout: "statement", notes: `Second. Funding comes from donors. ${phrase} is our promise.` },
  ];
  const mdl = buildScript(m.map((x) => x.notes ?? "").join(" "), m);
  const f = new Follower(mdl);
  const heard = (t) => words(t).filter((w) => w.length > 2);
  f.update(heard("we build wells and test the supply then"), 1000);
  const before = f.state().pos;
  const st = f.update(heard(phrase + " for each family"), 2000);
  assert.ok(st.pos >= before, "moves forward, not back to the first copy");
  const again = f.update(heard(phrase), 3000);
  assert.ok(again.pos >= before, "a repeated phrase does not drag the position back");
});
