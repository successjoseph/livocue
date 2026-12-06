# 0016. On-device embeddings and vector store

Status: Accepted

## Context
Decision 0005 chose an embedded vector store for live matching, and decision 0015 shipped word scoring first. Word scoring misses a speaker who describes a slide in different words ("the doctor and the hospital" for a slide about a clinic).

## Decision
Each deck is embedded in the browser with Transformers.js and the `Xenova/all-MiniLM-L6-v2` model (384 numbers per text, quantised, about 25 MB once). It runs in a Web Worker. A slide is split into pieces (heading with supporting line, each list item, each cue, each sentence of its notes passage), and a slide scores by its best piece. The vectors live in a small in-memory store, saved in IndexedDB under a fingerprint of the deck so they are rebuilt only when the deck changes. The last 20 seconds of speech are embedded and compared, and the result is added to the word score (weight 0.6, after mapping similarity 0.25 to 0.65 onto 0 to 1). Scripture and closing rules do not use it.

## Why
It follows meaning, not just words, and it runs on the device with no per-call cost. The matcher keeps working with words alone while the model loads or if it cannot run.

## Consequences
- The first run needs the internet to fetch the model and its runtime files. After that they are cached by the browser.
- The weight and the similarity mapping were chosen without a live talk. Tune them from a recorded test.
- A larger or multilingual model can replace it by changing one constant.
- Hosting the model and runtime ourselves, for first-run offline use, is open.
