/**
 * Spoken navigation commands (AIL-03, FR-062).
 *
 * A command is recognised only when a whole final segment from the recogniser is a command phrase,
 * such as "go back" or "show that verse again". Speech that merely contains the words, such as
 * "we should go back to basics", is never a command: the rest of the sentence makes it ordinary talk.
 * Polite or filler words around the phrase ("okay", "please", "LivoCue", "can you") are allowed.
 */

export type Command =
  | { kind: "next" }
  | { kind: "previous" }
  | { kind: "first" }
  | { kind: "last" }
  | { kind: "slide"; number: number }
  | { kind: "again"; what: "scripture" | "quote" | "any" }
  | { kind: "blank" }
  | { kind: "unblank" };

const NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
};

/** Words that may surround a command without making it ordinary speech. */
const FILLER = /^(?:(?:ok(?:ay)?|alright|right|so|um+|uh+|please|livo ?cue|hey livo ?cue|can you|could you|let'?s|let us|now|and|just)\s+)+|(?:\s+(?:please|now|thanks|thank you))+$/g;

const RULES: [RegExp, (m: RegExpMatchArray) => Command | null][] = [
  [/^(?:go |move )?(?:back|backwards)(?: one(?: slide)?| a slide)?$|^(?:go to |show )?(?:the )?previous slide$|^last slide please$/, () => ({ kind: "previous" })],
  [/^(?:go |move )?(?:forward|on)(?: one(?: slide)?| a slide)?$|^(?:go to |show )?(?:the )?next slide$|^next$/, () => ({ kind: "next" })],
  [/^(?:go |jump )?(?:back )?to the (?:title(?: slide)?|start|beginning|first slide)$|^(?:show )?(?:the )?title slide$/, () => ({ kind: "first" })],
  [/^(?:go |jump )?to the (?:closing|end|last) slide$|^(?:show )?(?:the )?closing slide$/, () => ({ kind: "last" })],
  [/^(?:go |jump |skip )?(?:to )?slide(?: number)? (\d{1,2}|[a-z]+)$/, (m) => {
    const n = /^\d+$/.test(m[1]!) ? Number(m[1]) : NUMBERS[m[1]!];
    return n ? { kind: "slide", number: n } : null;
  }],
  [/^(?:show|put up|bring up|bring back|go back to)(?: me)? (?:that|the) (verse|scripture|passage|bible verse|quote|quotation|slide) (?:again|back)$|^(?:show|bring back|go back to) (?:that|the) (verse|scripture|passage|quote|quotation)$/, (m) => {
    const w = m[1] ?? m[2] ?? "";
    return { kind: "again", what: /quot/.test(w) ? "quote" : w === "slide" ? "any" : "scripture" };
  }],
  [/^(?:blank|black out|hide)(?: the)? (?:screen|slides?|display)$|^(?:screen|go) (?:blank|black)$/, () => ({ kind: "blank" })],
  [/^(?:show|bring back|unhide)(?: the)? (?:screen|slides?|display)(?: again)?$|^unblank(?: the screen)?$/, () => ({ kind: "unblank" })],
];

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[“”"’.,!?;:]/g, (c) => (c === "’" ? "'" : " "))
    .replace(/\s+/g, " ")
    .trim()
    .replace(FILLER, "")
    .trim();
}

/** The command a final speech segment gives, or null when it is ordinary speech. */
export function parseCommand(text: string): Command | null {
  const t = normalise(text);
  if (!t || t.split(" ").length > 7) return null;
  for (const [re, make] of RULES) {
    const m = t.match(re);
    if (m) return make(m);
  }
  return null;
}

/** For the help list in the presenter view and in the docs. */
export const COMMAND_EXAMPLES = ["next slide", "go back", "go to slide 3", "back to the title slide", "show that verse again", "show the quote again", "blank the screen", "show the screen"];
