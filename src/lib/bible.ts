import { formatRef, type Ref } from "./scripture";

/**
 * Offline Bible library. Verse text always comes from a file we ship, never from the AI.
 * The file is served from /bible/kjv.json and looks like:
 *   { "Genesis": { "1": { "1": "In the beginning God created the heaven and the earth." } } }
 * Numbered books use their full name as the key ("1 John", "2 Timothy"). Until the file exists,
 * lookups return null and the screen shows the reference alone.
 */

type Library = Record<string, Record<string, Record<string, string>>>;

let loaded: Promise<Library | null> | null = null;

export function loadBible(): Promise<Library | null> {
  loaded ??= fetch("/bible/kjv.json")
    .then((r) => (r.ok && (r.headers.get("content-type") ?? "").includes("json") ? (r.json() as Promise<Library>) : null))
    .catch(() => null);
  return loaded;
}

export const BIBLE_NAME = "King James Version";

/** The verse text for a reference, or null when the library or the verse is missing. */
export async function verseText(ref: Ref): Promise<string | null> {
  const lib = await loadBible();
  const chapter = lib?.[ref.book]?.[String(ref.chapter)];
  if (!chapter) return null;
  const from = ref.from ?? 1;
  const to = ref.to ?? ref.from ?? Math.max(...Object.keys(chapter).map(Number));
  const parts: string[] = [];
  for (let v = from; v <= to; v++) {
    const t = chapter[String(v)];
    if (t) parts.push(t.trim());
  }
  return parts.length ? parts.join(" ") : null;
}

export { formatRef };
