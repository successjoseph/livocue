import { VectorStore } from "./vectorStore.ts";

/** The slide fields the semantic index reads. */
export interface IndexSlide {
  id: string;
  kind: "main" | "aux";
  layout: string;
  heading: string;
  text?: string;
  items?: string[];
  cues?: string[];
  notes?: string;
}

/** Splits text into sentences of a useful size for an embedding model. */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 3);
}

/**
 * The pieces of text to embed for each main slide: its heading with its supporting line, each list
 * item, each cue, and each sentence of the notes passage. A slide scores by its best piece, so a long
 * slide is not diluted by its other parts.
 */
export function chunksFor(slides: IndexSlide[]): { owner: string; text: string }[] {
  const out: { owner: string; text: string }[] = [];
  for (const s of slides) {
    if (s.kind !== "main" || s.layout === "title" || s.layout === "closing") continue;
    const head = [s.heading, s.text].filter(Boolean).join(". ");
    if (head) out.push({ owner: s.id, text: head });
    for (const item of s.items ?? []) out.push({ owner: s.id, text: item });
    for (const cue of s.cues ?? []) if (cue.split(/\s+/).length >= 2) out.push({ owner: s.id, text: cue });
    for (const sentence of sentences(s.notes ?? "")) out.push({ owner: s.id, text: sentence });
  }
  return out;
}

export type EmbedFn = (texts: string[]) => Promise<Float32Array[]>;

/** Embeds a deck once, then scores speech against its slides. */
export class SemanticIndex {
  private store = new VectorStore();
  private mainIds: string[];
  private embed: EmbedFn;
  private slides: IndexSlide[];

  constructor(embed: EmbedFn, slides: IndexSlide[]) {
    this.embed = embed;
    this.slides = slides;
    this.mainIds = slides.filter((s) => s.kind === "main").map((s) => s.id);
  }

  /** Builds the vectors. `cached` lets the caller reuse vectors it saved earlier. */
  async build(cached?: { owner: string; vector: Float32Array }[]): Promise<{ owner: string; vector: Float32Array }[]> {
    if (cached?.length) {
      for (const c of cached) this.store.add(c.owner, c.vector);
      return cached;
    }
    const chunks = chunksFor(this.slides);
    const vectors = chunks.length ? await this.embed(chunks.map((c) => c.text)) : [];
    chunks.forEach((c, i) => this.store.add(c.owner, vectors[i]!));
    return this.store.all();
  }

  get ready() {
    return this.store.size > 0;
  }

  /** Similarity of the speech to each main slide, in the deck's main-slide order. */
  async scores(speech: string): Promise<number[]> {
    if (!this.ready || speech.trim().split(/\s+/).length < 3) return this.mainIds.map(() => 0);
    const [q] = await this.embed([speech]);
    const best = this.store.bestByOwner(q!);
    return this.mainIds.map((id) => best.get(id) ?? 0);
  }
}

/** A short fingerprint of what gets embedded, so saved vectors are reused only while the deck is unchanged. */
export function fingerprint(slides: IndexSlide[], model: string): string {
  const text = model + "|" + chunksFor(slides).map((c) => `${c.owner}:${c.text}`).join("\n");
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `${model}:${(h >>> 0).toString(36)}:${text.length}`;
}
