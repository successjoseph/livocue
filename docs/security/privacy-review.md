# Security and privacy review (SEC-01)

Status: draft, December 2026. To be completed before release by the SEC-01 owner. Each line says what was checked and how, or what is still open.

| Promise (PRD 13, FRD 7) | Evidence | State |
|---|---|---|
| API credentials stay on the server | Groq, Hugging Face and Firebase Admin keys are read only in `api/`. `scripts/check-secrets.mjs` fails CI and the pre-commit hook if `src/` reads a server-only variable or a `VITE_` name looks secret, or a tracked file holds a token | Checked automatically |
| Users only reach their own presentations | `firestore.rules`: everything lives under `users/{uid}` and only that signed-in user can read or write it. `/api/ai` and `/api/transcribe` verify the Firebase ID token | Rules reviewed. Still to do: try two accounts against each other's documents in the Firebase rules playground and in the app |
| Audio capture is visible and consented | "Before you present" shows when LivoCue listens and where the audio goes for the chosen engine, before any capture. The presenter view shows Listening or Not listening and can pause at any time ([0019](../blueprint/adr/0019-speech-setup-before-every-talk.md)) | Built. Check on the deployed build with a microphone |
| Audio is not stored | On-device recognition keeps audio on the computer. Cloud clips go to `/api/transcribe` and the Whisper Space and are not saved. Only the transcript text is saved with the session | Built. Confirm the Space keeps no clips |
| Audio and transcripts are not used to train AI | Stated in Settings | Open: confirm in the Groq and Hugging Face terms and list both in the vendor list |
| Deleting a presentation removes both copies | Delete on each presentation card (Presentations page) asks first, then removes it from this browser and from Firestore, with an option to remove its session records too. Each session page has Delete session. A save still waiting to be written is cancelled so it cannot bring the presentation back. The web app keeps no separate local copy ([0018](../blueprint/adr/0018-desktop-app-in-a-future-version.md)) | Done in code. Open: check with a signed-in account that the Firestore documents are gone |
| Abuse and cost limits | `/api/ai` limits prepare, match, summarize and speech per account per hour; `/api/transcribe` limits per account and per address. Answers 429 with Retry-After | Built and unit-tested. Not yet tried against the deployed functions |
