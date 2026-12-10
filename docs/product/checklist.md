# Checklist

## Phase 0

- [x] Idea chosen: live presentation assistant
- [x] Name chosen: LivoCue
- [x] Roles assigned (see the root README)
- [x] PRD and FRD version 1.2 written
- [x] Repository created
- [x] Blueprint, decision records, glossary, roadmap and threat model drafted
- [x] Researcher delivers findings: existing tools, gap, sources
- [x] Project board set up (Trello: LivoCue)
- [x] Design starts: dashboard, review editor, presenter view, presentation window
- [x] Technology choices made for each layer in the PRD (see decision records 0011 to 0019). No embedding model: word matcher kept (0017)
- [x] Scripture translation and licence decided: King James Version (public domain)
- [ ] Focus area chosen from the club's list

## Phase 1

- [ ] Engineering standards, branching policy and contributing guide
- [x] Test script (`npm test`: scripture parser and matcher)
- [x] Pre-commit hook that runs the secrets check and the tests (`.githooks/pre-commit`), and CI on every pull request
- [x] Central registry for shared values such as plan limits and thresholds (`src/lib/config.ts`)
- [ ] Prepare, Review and Present working end to end (built; needs the Groq key in Vercel, the Bible file and a real-microphone test)
- [x] Frontend built from the Figma design and live on Vercel
- [x] Sign in and sign up with email and Google, plus a demo mode for presentations of the app
- [x] Presentations, sessions and settings saved per account in the cloud (Firestore), private to each person
- [x] Document reading: text from PDF, Word and plain text files, in the browser
- [x] Slide preparation by AI: Groq `openai/gpt-oss-120b` behind `/api/ai`, with cues for matching (decision record 0014)
- [x] Scripture reference parser (spoken and written references, number words, sound-alike names)
- [x] Scripture Reference Library: `public/bible/kjv.json`, King James Version, all 66 books and 31,102 verses
- [x] Live matcher on the device: word scoring, thresholds, cooldown, closing rule, quotes (decision record 0015)
- [x] Embeddings tried (VEC-01) and dropped: slower on our devices than the word matcher (decision record 0017)
- [x] AI for unclear cases and for session summaries
- [x] Live speech-to-text: on-device Chrome recognition, cloud Whisper large-v3-turbo on a Hugging Face Space, and Auto with fallback (decision record 0013)
- [x] Speech lab at `/lab/speech` (demo mode only) for comparing engines
- [x] Rate limits on `/api/ai` and `/api/transcribe`, per account and per address
- [ ] Test live speech driving slides with a real microphone and a real talk
- [x] Presenter controls in a Chrome tab with Document Picture-in-Picture
- [x] Mic check, speech setup, language pack install and consent before every talk (decision record 0019)
- [x] AI speech for the teleprompter when the documents are notes
- [x] Slide order editing in Review: add, delete, move
- [x] Sections with file and page; slides link to their source section
- [x] Presentation window on a chosen display
- [x] Spoken navigation commands
- [x] Quality checks for QA-01 and QA-02 in Settings
- [ ] Acceptance run recorded in `docs/qa` with the build hash

## Future version

- [ ] Desktop shell around the web app, local store, installers, signing and updates (decision records 0003, 0011, 0018)
- [ ] Safari offline speech (Transformers.js) and a pop-up fallback for presenter controls
