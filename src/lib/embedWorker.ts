/// <reference lib="webworker" />
import { env, pipeline } from "@huggingface/transformers";

/**
 * Runs the embedding model off the main thread, so the slides and the microphone never wait for it.
 * The model files are downloaded once, then kept by the browser and used offline.
 */

// Everything is served by this site, so the first run needs no other host and works offline.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/models/";
const wasm = env.backends.onnx.wasm;
if (wasm) {
  wasm.wasmPaths = { mjs: "/ort/ort-wasm-simd-threaded.mjs", wasm: "/ort/ort-wasm-simd-threaded.wasm" };
}

type Request = { id: number; texts: string[]; model: string };
let extractor: ((texts: string[], opts: Record<string, unknown>) => Promise<{ data: Float32Array; dims: number[] }>) | null = null;

self.onmessage = async (e: MessageEvent<Request>) => {
  const { id, texts, model } = e.data;
  try {
    if (!extractor) {
      (self as DedicatedWorkerGlobalScope).postMessage({ id, status: "loading" });
      extractor = (await pipeline("feature-extraction", model, { dtype: "q8" })) as unknown as typeof extractor;
      (self as DedicatedWorkerGlobalScope).postMessage({ id, status: "ready" });
    }
    const out = await extractor!(texts, { pooling: "mean", normalize: true });
    const dim = out.dims[1]!;
    const vectors = texts.map((_, i) => out.data.slice(i * dim, (i + 1) * dim));
    (self as DedicatedWorkerGlobalScope).postMessage({ id, vectors });
  } catch (err) {
    (self as DedicatedWorkerGlobalScope).postMessage({ id, error: (err as Error).message });
  }
};
