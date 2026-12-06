# 0016. On-device embeddings and vector store

Status: Accepted

## Context
Decision 0005 chose an embedded vector store for live matching, and decision 0015 shipped word scoring first. Word scoring misses a speaker who describes a slide in different words ("the doctor and the hospital" for a slide about a clinic).

## Decision
Each deck is embedded in the browser with Transformers.js and the `Xenova/all-MiniLM-L6-v2` model (384 numbers per text, quantised, about 25 MB once). It runs in a Web Worker. A slide is split into pieces (heading with supporting line, each list item, each cue, each sentence of its notes passage), and a slide scores by its best piece. The vectors live in a small in-memory store, saved in IndexedDB under a fingerprint of the deck so they are rebuilt only when the deck changes. The last 20 seconds of speech are embedded and compared, and the result is added to the word score (weight 0.6, after mapping similarity 0.2 to 0.55 onto 0 to 1). Scripture and closing rules do not use it.

## Why
It follows meaning, not just words, and it runs on the device with no per-call cost. The matcher keeps working with words alone while the model loads or if it cannot run.

## Consequences
- The model (about 23 MB) is served by the site itself, with the runtime files copied from node_modules at build time, so it works offline once the page is loaded. It loads in about 1.4 s locally and embeds a sentence in about 13 ms.
- The weight and mapping come from a few test sentences with the real model (unrelated about 0.12, related 0.37 to 0.52), not from a live talk. Tune them from a recorded test.
- A larger or multilingual model can replace it by changing one constant.
- The model files are committed to the repository.
