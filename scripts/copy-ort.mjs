// Copies the on-device runtime (WebAssembly) from node_modules into public/ort so the site serves it
// itself. Runs before dev and build. The files are not committed.
import { copyFileSync, mkdirSync, existsSync } from "node:fs";

const from = "node_modules/onnxruntime-web/dist";
const to = "public/ort";
const files = ["ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"];
if (!existsSync(from)) {
  console.warn("onnxruntime-web is not installed; skipping runtime copy");
  process.exit(0);
}
mkdirSync(to, { recursive: true });
for (const f of files) copyFileSync(`${from}/${f}`, `${to}/${f}`);
console.log(`copied ${files.length} runtime files to ${to}`);
