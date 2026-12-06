# 0013. Speech engines and offline fallback

Status: Accepted

## Context
Live matching depends on speech-to-text that handles Bible names, local names and technical words. It must keep working if the internet drops, and it must work in Chrome and Safari, which together make up most browser use.

## Decision
Three engines behind one interface. Browser: the Web Speech API, forced on-device where Chrome supports it. Cloud: audio clips cut at pauses (up to 12 seconds, 16 kHz mono WAV) sent to `/api/transcribe`, which calls a Hugging Face ZeroGPU Space running Whisper large-v3-turbo. Auto: cloud first, falling back to Browser when offline or after repeated cloud failures, and returning when the connection is back. A vocabulary prompt of up to 20 terms from the deck is passed to help rare names.

## Why
In our tests on-device recognition was as good as or better than the cloud on free speech (about 22 percent word error against 28), while the cloud got hard Bible names right more often. Using both gives a strong main engine and an offline floor. A large hint list caused repeated words, so hints are capped.

## Consequences
- Safari has no forced on-device mode. A Transformers.js model would be the Safari offline fallback and is not built.
- The Space has a daily GPU allowance and `/api/transcribe` has no rate limit yet.
- Known faults: a phantom "Thank you." on near silence, and clips sometimes cut mid-phrase. Deferred.
- Nigerian names are often garbled by both engines.
