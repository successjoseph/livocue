# 0019. Speech setup before every talk

Status: Accepted. Builds on [0013](0013-speech-engines-and-offline-fallback.md).

## Context
On-device recognition in Chrome needs a language pack, and many computers do not have one for Nigerian English. Without it the recogniser fails with "language-not-supported" in the middle of a talk. The PRD also asks for consent before audio is captured and for capture to be visible and under the presenter's control (LIVE-01, FR-049, FR-050, PRD 13).

## Decision
- Every presentation opens with **Before you present**: a microphone check that must hear the speaker, the speech engine that will be used, and a notice saying when LivoCue listens and where the audio goes. **Present without listening** skips the microphone.
- The engine is chosen in this order: on-device with an installed pack (en-NG, then en-GB, then en-US); install a missing pack from a button, which asks Chrome to download it; the browser's speech service; LivoCue's cloud engine; by hand when offline with nothing on the device.
- During the talk, if the browser's recogniser gives up, the cloud engine takes over and the presenter view says so.
- The presenter can pause and resume listening at any time. The header shows Listening or Not listening.
- The same check is in Settings, so the pack can be installed before the day.
- Languages and thresholds live in `src/lib/config.ts`.

## Why
- A failure found before the talk can be fixed; one found in front of the room cannot.
- The audio destination differs by engine, so the consent notice has to follow the engine actually chosen.

## Consequences
- Pack install depends on Chrome's `SpeechRecognition.install()`, which needs a click and may take a minute.
- `/api/transcribe` now has a rate limit per account and per address (AIL-04), which 0013 listed as missing.
