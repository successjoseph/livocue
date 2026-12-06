/**
 * Finds Bible references in speech: "Habakkuk chapter two verse two", "John 3:16",
 * "second Corinthians twelve nine", "Psalm twenty-three verses one to four".
 * Book names are matched loosely, so a misheard "tutoronomy" still finds Deuteronomy.
 * This file has no imports so it can run anywhere, including in plain Node tests.
 */

export interface Ref {
  book: string;
  chapter: number;
  /** First verse. Absent when the speaker named only a chapter. */
  from?: number;
  /** Last verse of a range. */
  to?: number;
  /** True when the speaker said "chapter" or "verse", or gave a verse. A bare "Mark 5" is not explicit. */
  explicit?: boolean;
}

interface Book {
  name: string;
  /** Books that come in numbered sets (1 and 2 Samuel). Absent for single books. */
  numbered?: number[];
  /** The part of the name used in speech, when it differs from the name. */
  spoken?: string;
}

const B = (name: string, numbered?: number[], spoken?: string): Book => ({ name, numbered, spoken });

export const BOOKS: Book[] = [
  B("Genesis"), B("Exodus"), B("Leviticus"), B("Numbers"), B("Deuteronomy"), B("Joshua"), B("Judges"), B("Ruth"),
  B("Samuel", [1, 2]), B("Kings", [1, 2]), B("Chronicles", [1, 2]), B("Ezra"), B("Nehemiah"), B("Esther"), B("Job"),
  B("Psalms", undefined, "psalm"), B("Proverbs"), B("Ecclesiastes"), B("Song of Solomon"), B("Isaiah"), B("Jeremiah"),
  B("Lamentations"), B("Ezekiel"), B("Daniel"), B("Hosea"), B("Joel"), B("Amos"), B("Obadiah"), B("Jonah"), B("Micah"),
  B("Nahum"), B("Habakkuk"), B("Zephaniah"), B("Haggai"), B("Zechariah"), B("Malachi"), B("Matthew"), B("Mark"),
  B("Luke"), B("John", [1, 2, 3]), B("Acts"), B("Romans"), B("Corinthians", [1, 2]), B("Galatians"), B("Ephesians"),
  B("Philippians"), B("Colossians"), B("Thessalonians", [1, 2]), B("Timothy", [1, 2]), B("Titus"), B("Philemon"),
  B("Hebrews"), B("James"), B("Peter", [1, 2]), B("Jude"), B("Revelation"),
];

/** Mishearings seen in real tests, and common alternative names. Spoken form -> book name. */
const ALIASES: Record<string, string> = {
  "have a cook": "Habakkuk",
  "habacuc": "Habakkuk",
  "song of songs": "Song of Solomon",
  "songs of solomon": "Song of Solomon",
  "revelations": "Revelation",
  "psalm": "Psalms",
  "canticles": "Song of Solomon",
};

// --- numbers in words -------------------------------------------------------------------------

const UNITS: Record<string, number> = {
  zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11,
  twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const ORDINALS: Record<string, number> = { first: 1, "1st": 1, second: 2, "2nd": 2, third: 3, "3rd": 3 };

/** Splits speech into lowercase words, turning "3:16" into "3 16" and "thirty-one" into "thirty one". */
function tokenise(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/(\d+)\s*[-–]\s*(\d+)/g, "$1 to $2")
    .replace(/(\d+)\s*[:.]\s*(\d+)/g, "$1 $2")
    .replace(/[^a-z0-9\s'-]/g, " ")
    .replace(/-/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Reads a number starting at tokens[i]. Handles digits and words up to the hundreds. */
function readNumber(tokens: string[], i: number): { value: number; used: number } | null {
  const t = tokens[i];
  if (t === undefined) return null;
  if (/^\d+$/.test(t)) return { value: Number(t), used: 1 };
  let used = 0;
  let value = 0;
  let seen = false;
  let j = i;
  if (UNITS[tokens[j]!] !== undefined && tokens[j + 1] === "hundred") {
    value = UNITS[tokens[j]!]! * 100;
    j += 2;
    used += 2;
    seen = true;
    if (tokens[j] === "and") {
      j++;
      used++;
    }
  }
  const tens = tokens[j] !== undefined ? TENS[tokens[j]!] : undefined;
  if (tens !== undefined) {
    value += tens;
    j++;
    used++;
    seen = true;
    const unit = tokens[j] !== undefined ? UNITS[tokens[j]!] : undefined;
    if (unit !== undefined && unit >= 1 && unit <= 9) {
      value += unit;
      used++;
    }
  } else if (tokens[j] !== undefined && UNITS[tokens[j]!] !== undefined && (!seen || value >= 100)) {
    value += UNITS[tokens[j]!]!;
    used++;
    seen = true;
  }
  return seen ? { value, used } : null;
}

// --- loose book matching ----------------------------------------------------------------------

function distance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]!;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = prev[j]!;
      prev[j] = Math.min(prev[j]! + 1, prev[j - 1]! + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = keep;
    }
  }
  return prev[b.length]!;
}

/** Sound-alike key: first letter, then consonants only, with look-alike letters merged. */
function skeleton(word: string): string {
  const w = word.replace(/ph/g, "f").replace(/ck|c(?=[aou])|q/g, "k").replace(/c/g, "s").replace(/z/g, "s");
  return w[0] + w.slice(1).replace(/[aeiouyhw]/g, "").replace(/(.)\1+/g, "$1");
}

interface Found {
  book: string;
  used: number;
}

/** Looks for a book name starting at tokens[i]. Tries aliases, exact names, then close matches. */
function findBook(tokens: string[], i: number): Found | null {
  for (const len of [3, 2]) {
    const phrase = tokens.slice(i, i + len).join(" ");
    if (phrase.length > 0 && ALIASES[phrase]) return { book: ALIASES[phrase]!, used: len };
  }
  const w = tokens[i];
  if (!w || w.length < 3) return null;
  if (w === "song" && tokens[i + 1] === "of" && (tokens[i + 2] === "solomon" || tokens[i + 2] === "songs")) return { book: "Song of Solomon", used: 3 };
  if (ALIASES[w]) return { book: ALIASES[w]!, used: 1 };
  let best: { book: string; score: number } | null = null;
  for (const b of BOOKS) {
    if (b.name.includes(" ")) continue;
    const names = [b.name.toLowerCase(), ...(b.spoken ? [b.spoken] : [])];
    for (const n of names) {
      if (w === n) return { book: b.name, used: 1 };
      if (w.length < 4 || Math.abs(w.length - n.length) > 3) continue;
      const d = distance(w, n);
      const sk = distance(skeleton(w), skeleton(n));
      // Close in spelling, or close in sound with a similar length.
      const ratio = d / Math.max(w.length, n.length);
      const ok = ratio <= 0.3 || (sk <= 1 && ratio <= 0.45);
      if (ok) {
        const score = Math.min(ratio, 0.45) + sk * 0.05;
        if (!best || score < best.score) best = { book: b.name, score };
      }
    }
  }
  return best ? { book: best.book, used: 1 } : null;
}

// --- finding references -----------------------------------------------------------------------

const FILLER = new Set(["chapter", "chapters", "verse", "verses", "versus", "and", "the", "book", "of", "to", "through", "from"]);

/** Every Bible reference in the text, in the order spoken. */
export function parseReferences(text: string): Ref[] {
  const tokens = tokenise(text);
  const refs: Ref[] = [];
  for (let i = 0; i < tokens.length; i++) {
    let prefix: number | undefined;
    let start = i;
    // "first", "second", "third" or a digit directly before the book name: 1 John, second Corinthians.
    const first = tokens[i]!;
    if (ORDINALS[first] !== undefined) {
      prefix = ORDINALS[first];
      start = i + 1;
    } else if (/^[123]$/.test(first) && tokens[i + 1] !== undefined && !/^\d+$/.test(tokens[i + 1]!)) {
      prefix = Number(first);
      start = i + 1;
    }
    const found = findBook(tokens, start);
    if (!found) continue;
    const meta = BOOKS.find((b) => b.name === found.book)!;
    if (meta.numbered && prefix !== undefined && !meta.numbered.includes(prefix)) continue;
    // A numbered book needs its number ("1 John"); a bare "John" is the Gospel.
    const book = meta.numbered && prefix !== undefined ? `${prefix} ${meta.name}` : meta.name;
    if (meta.numbered && prefix === undefined && meta.name !== "John") continue;

    let j = start + found.used;
    let said = false;
    while (tokens[j] !== undefined && FILLER.has(tokens[j]!) && tokens[j] !== "to") {
      if (tokens[j] === "chapter" || tokens[j] === "chapters") said = true;
      j++;
    }
    const chapter = readNumber(tokens, j);
    if (!chapter) continue;
    j += chapter.used;
    const ref: Ref = { book, chapter: chapter.value };

    while (tokens[j] !== undefined && (tokens[j] === "verse" || tokens[j] === "verses" || tokens[j] === "versus" || tokens[j] === "and")) {
      if (tokens[j] !== "and") said = true;
      j++;
    }
    const from = readNumber(tokens, j);
    if (from && from.value > 0 && from.value < 177) {
      ref.from = from.value;
      j += from.used;
      if (tokens[j] === "to" || tokens[j] === "through") {
        const to = readNumber(tokens, j + 1);
        if (to && to.value > from.value && to.value < 177) {
          ref.to = to.value;
          j += 1 + to.used;
        }
      }
    }
    ref.explicit = said || ref.from !== undefined;
    refs.push(ref);
    i = Math.max(i, j - 1);
  }
  return refs;
}

export function formatRef(r: Ref): string {
  const verses = r.from === undefined ? "" : r.to === undefined ? `:${r.from}` : `:${r.from}-${r.to}`;
  return `${r.book} ${r.chapter}${verses}`;
}

/** True when the spoken reference points at the verse (or chapter) a slide shows. */
export function refMatches(spoken: Ref, shown: Ref): boolean {
  if (spoken.book !== shown.book || spoken.chapter !== shown.chapter) return false;
  if (spoken.from === undefined || shown.from === undefined) return true;
  const sTo = spoken.to ?? spoken.from;
  const hTo = shown.to ?? shown.from;
  return spoken.from <= hTo && shown.from <= sTo;
}

/**
 * Recognition often mishears numbers ("1:9" as "1:19", "23" as "24"). A spoken reference that is in the
 * same book as a slide's, within one chapter and ten verses, is read as that slide's passage.
 */
export function refNear(spoken: Ref, shown: Ref): boolean {
  if (spoken.book !== shown.book || !spoken.explicit) return false;
  if (Math.abs(spoken.chapter - shown.chapter) > 1) return false;
  if (spoken.from === undefined || shown.from === undefined) return false;
  return Math.abs(spoken.from - shown.from) <= 10;
}

/** Parses a reference written on a slide, such as "Psalm 23:1" or "2 Timothy 3:16-17". */
export function parseSlideReference(text: string): Ref | null {
  return parseReferences(text)[0] ?? null;
}
