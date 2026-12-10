import test from "node:test";
import assert from "node:assert/strict";
import { COMMAND_EXAMPLES, parseCommand } from "../src/lib/commands.ts";

test("the defined command set is recognised", () => {
  const cases = {
    "Go back.": { kind: "previous" },
    "previous slide": { kind: "previous" },
    "Next slide, please.": { kind: "next" },
    "okay, go forward": { kind: "next" },
    "Go to slide 3": { kind: "slide", number: 3 },
    "slide number four": { kind: "slide", number: 4 },
    "Back to the title slide.": { kind: "first" },
    "go to the closing slide": { kind: "last" },
    "Show that verse again.": { kind: "again", what: "scripture" },
    "bring back the scripture": { kind: "again", what: "scripture" },
    "show the quote again": { kind: "again", what: "quote" },
    "Blank the screen.": { kind: "blank" },
    "show the screen again": { kind: "unblank" },
    "LivoCue, next slide": { kind: "next" },
  };
  for (const [said, want] of Object.entries(cases)) assert.deepEqual(parseCommand(said), want, said);
});

test("every example in the help list is a command", () => {
  for (const e of COMMAND_EXAMPLES) assert.notEqual(parseCommand(e), null, e);
});

test("ordinary speech that contains command words is never a command", () => {
  const talk = [
    "We should go back to basics with our customers.",
    "Let me show you the next slide in our journey, which is about growth.",
    "When I was a boy my father told me never to go back on a promise.",
    "The quote on the screen again reminds us why we started.",
    "Our revenue went forward by a third.",
    "Back in the day we had one office.",
    "Slide into the new year with confidence.",
    "The screen in the hall was blank for an hour last Sunday.",
    "And so the shepherd goes back for the one lost sheep.",
    "next week we meet again",
    "go back and read the verse at home",
  ];
  for (const t of talk) assert.equal(parseCommand(t), null, t);
});

test("a slide number that is not a number is ignored", () => {
  assert.equal(parseCommand("go to slide banana"), null);
});
