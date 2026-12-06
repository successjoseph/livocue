/**
 * The on-device vector store. It holds one embedding per piece of text and finds the closest ones.
 * Vectors are normalised, so the dot product is the cosine similarity. A deck has a few hundred
 * pieces at most, so a plain scan is fast and needs no index.
 */

export interface VectorEntry {
  /** What the vector belongs to, for example a slide id. */
  owner: string;
  vector: Float32Array;
}

export const dot = (a: Float32Array, b: Float32Array): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
};

export class VectorStore {
  private entries: VectorEntry[] = [];

  constructor(entries: VectorEntry[] = []) {
    this.entries = entries;
  }

  get size() {
    return this.entries.length;
  }

  add(owner: string, vector: Float32Array) {
    this.entries.push({ owner, vector });
  }

  all(): VectorEntry[] {
    return this.entries;
  }

  /** The best similarity for each owner. Owners with no vectors are left out. */
  bestByOwner(query: Float32Array): Map<string, number> {
    const best = new Map<string, number>();
    for (const e of this.entries) {
      const s = dot(query, e.vector);
      if (s > (best.get(e.owner) ?? -1)) best.set(e.owner, s);
    }
    return best;
  }

  /** The closest `k` owners, best first. */
  nearest(query: Float32Array, k = 3): { owner: string; score: number }[] {
    return [...this.bestByOwner(query)]
      .map(([owner, score]) => ({ owner, score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }
}

/** Turns a similarity into a 0 to 1 strength. In a test with the real model, unrelated text scored about 0.12, a related sentence 0.37 and a close paraphrase 0.52. */
export const strength = (similarity: number): number => Math.max(0, Math.min(1, (similarity - 0.2) / 0.35));
