import { fingerprint, SemanticIndex, type IndexSlide } from "./semantic.ts";

/**
 * Client for the embedding worker, and the saved copy of a deck's vectors.
 * The model is small (about 25 MB once). It is downloaded the first time and kept by the browser.
 */

export const EMBED_MODEL = "Xenova/all-MiniLM-L6-v2";

export type EmbedStatus = "idle" | "loading" | "ready" | "failed";

let worker: Worker | null = null;
let nextId = 1;
const waiting = new Map<number, { ok: (v: Float32Array[]) => void; fail: (e: Error) => void }>();
let status: EmbedStatus = "idle";
const listeners = new Set<(s: EmbedStatus) => void>();

const setStatus = (s: EmbedStatus) => {
  status = s;
  listeners.forEach((l) => l(s));
};

export const onEmbedStatus = (l: (s: EmbedStatus) => void) => {
  listeners.add(l);
  l(status);
  return () => listeners.delete(l);
};

function start(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL("./embedWorker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent<{ id: number; status?: string; vectors?: Float32Array[]; error?: string }>) => {
    const { id, status: st, vectors, error } = e.data;
    if (st === "loading") return setStatus("loading");
    if (st === "ready") return setStatus("ready");
    const w = waiting.get(id);
    if (!w) return;
    waiting.delete(id);
    if (error || !vectors) {
      setStatus("failed");
      w.fail(new Error(error ?? "embedding failed"));
    } else w.ok(vectors);
  };
  worker.onerror = () => setStatus("failed");
  return worker;
}

export function embed(texts: string[]): Promise<Float32Array[]> {
  const w = start();
  return new Promise((ok, fail) => {
    const id = nextId++;
    waiting.set(id, { ok, fail });
    w.postMessage({ id, texts, model: EMBED_MODEL });
  });
}

// ---- saved vectors (IndexedDB) -------------------------------------------------------------

const DB = "livocue-vectors";
const open = () =>
  new Promise<IDBDatabase>((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("decks");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });

async function load(key: string): Promise<{ owner: string; vector: Float32Array }[] | undefined> {
  try {
    const db = await open();
    return await new Promise((ok) => {
      const req = db.transaction("decks").objectStore("decks").get(key);
      req.onsuccess = () => ok(req.result as { owner: string; vector: Float32Array }[] | undefined);
      req.onerror = () => ok(undefined);
    });
  } catch {
    return undefined;
  }
}

async function save(key: string, value: { owner: string; vector: Float32Array }[]) {
  try {
    const db = await open();
    db.transaction("decks", "readwrite").objectStore("decks").put(value, key);
  } catch {
    /* Saving is only a speed-up. */
  }
}

/** Builds (or reloads) the semantic index for a deck. Resolves to null if the model cannot run. */
export async function buildDeckIndex(slides: IndexSlide[]): Promise<SemanticIndex | null> {
  try {
    const key = fingerprint(slides, EMBED_MODEL);
    const index = new SemanticIndex(embed, slides);
    const cached = await load(key);
    const vectors = await index.build(cached);
    if (!cached) void save(key, vectors);
    return index.ready ? index : null;
  } catch {
    return null;
  }
}
