# Blueprint

Read this before changing how the system is structured. Decisions behind it are in [adr/](adr/README.md).

## Purpose

Prepare a presentation from the speaker's own documents before the event. During the event, follow the speaker and show the matching slide. The presenter stays in control.

## Principles

1. Prepare ahead. Live work is limited to choosing what is shown.
2. Nothing is invented live. The audience sees only prepared slides, plus scripture taken directly from the Scripture Reference Library.
3. The presenter can always override the system.
4. The presentation survives a lost connection.
5. One workflow for every kind of presenter. No modes.

## System overview

```
PREPARE
  Imported documents
    -> Text extraction, page by page
    -> Sections with file and page (no embeddings, see 0017)
    -> AI slide preparation -> Slide payloads
    -> AI speech for the teleprompter, when the documents are notes
    -> Template engine -> Main and auxiliary slides
    -> Local copy + cloud copy

REVIEW
  Slides -> User edits -> Saved locally and in the cloud

PRESENT
  Before you present: mic check, speech engine and language pack, consent (0019)
  Microphone -> Speech-to-text -> Transcript
    -> Spoken commands (whole segment only)
    -> Matching (script follower + word matcher + scripture parser)
    -> AI disambiguation (only when needed)
    -> Presentation window -> Screen or sharing platform
```

## Components

| Component | Responsibility |
|---|---|
| Application shell | Dashboard, review editor, presenter view, presentation window, microphone and file access |
| Document processing | Text and page references from PDF, Word and plain text, divided into sections with stable ids |
| Section index and script model | Sections for provenance; the speaker's script with sentence and word positions for the follower ([0017](adr/0017-word-matcher-instead-of-embeddings.md)) |
| Scripture Reference Library | On-device scripture by book, chapter and verse, plus the reference parser |
| AI preparation | Turns processed documents into slide payloads |
| Template engine | Renders payloads using template metadata and enforces its rules |
| Live matcher | Chooses the slide for the current speech |
| Local store | Offline copy of every presentation. Desktop version only, in a future release ([0018](adr/0018-desktop-app-in-a-future-version.md)) |
| Cloud service | Accounts, cloud copies, plan limits, server-side AI and speech calls |

## Live matching rules

| Situation | Behaviour |
|---|---|
| Spoken scripture reference | Show its auxiliary slide immediately. If none exists, build it from the library, add it to the presentation, then show it. |
| Speech close to one slide | Show that slide. Slides after the current one count for more. |
| Speech close to several slides | Ask the AI to pick one. |
| Scripture mentioned without chapter and verse | Ask the AI to identify it. Show it only above the confidence threshold. |
| Spoken command | Carry it out, such as "go back" or "show that verse again", only when the whole phrase is the command. A sentence containing the words is ordinary speech. |
| Closing remarks | Show the closing slide. |
| Off script | Keep the current slide, or show the title slide, as the user chose. Remember the last matched main slide and resume from it. |
| Auxiliary slide stops matching | Return to the previous main slide after 10 seconds. |
| Manual action by the presenter | Pause automatic matching for a set period. |
| Rapid changes | Hold the current slide. Never flip back and forth. |

AI calls during a presentation are rate limited per session.

## Failure behaviour

| Failure | Result |
|---|---|
| Internet lost | Matching and scripture lookup continue on the device. Speech continues on the device if a language pack is installed, otherwise the presenter goes by hand. AI-assisted steps pause. |
| Speech service unavailable | The cloud engine takes over; if it fails too, the presenter continues by hand. |
| AI service unavailable | Close matches stay put. Review rebuilds slides without AI. |
| Local copy damaged | Restore from the cloud copy. |
| Presentation window closed | Reopen from the presenter view on the chosen display. |

## Current build

| Part | State |
|---|---|
| Interface: sign-in, library, new presentation, review editor, presenter view, presentation window, session summary, settings | Built as a web app from the Figma design ([0011](adr/0011-web-frontend-stack.md)) |
| Accounts and cloud copies | Built on Firebase ([0012](adr/0012-accounts-and-cloud-data-on-firebase.md)) |
| Document reading | Built. PDF, Word and text files are read in the browser, nothing uploaded for this step. PDFs keep page numbers; every slide names its file and page and links to its section (`/p/:id/sections`) |
| Slide preparation | Built. Groq `openai/gpt-oss-120b` through `/api/ai`, signed-in accounts only. The demo account uses the simple local builder ([0014](adr/0014-ai-preparation-on-the-server-with-groq.md)). Rate limited per account |
| Teleprompter speech | Built. When the documents are notes rather than a speech, the AI writes what to say, one section per slide, using only facts from the notes. Review can write or rewrite it |
| Review editing | Built. Edit, regenerate, add, delete and reorder slides; title and closing slides stay in place |
| Scripture parser | Built and tested ([0015](adr/0015-on-device-matcher-and-scripture-parser.md)) |
| Scripture library | Built. King James Version (public domain) in `public/bible/kjv.json`, loaded in the browser and kept in the offline cache plan |
| Live matcher | Built, on the device. A follower tracks the speaker along their notes and changes slides ahead of them ([0016](adr/0016-follow-the-speaker-along-the-script.md)); word scoring ([0015](adr/0015-on-device-matcher-and-scripture-parser.md)) handles scripture, quotes and decks without a script. Embeddings were tried and dropped as slower on our devices ([0017](adr/0017-word-matcher-instead-of-embeddings.md)) |
| Spoken commands | Built. Next, back, slide number, title, closing, show that verse or quote again, blank and show. On by default; can be turned off in Settings |
| Speech-to-text | Built: on-device Chrome recognition, a cloud Whisper engine on a Hugging Face Space, and Auto with fallback ([0013](adr/0013-speech-engines-and-offline-fallback.md)). Every talk starts with a mic check and speech setup that installs a missing Chrome language pack or falls back ([0019](adr/0019-speech-setup-before-every-talk.md)). Tested with a microphone in the lab only |
| Summaries and action items | Written by the AI from the real transcript, with a plain fallback |
| Presenter controls in Document Picture-in-Picture (Chrome), teleprompter script | Built |
| Presentation window on a chosen display | Built. Display menu through the Window Management API, one-click full screen on that display. Other browsers open on the current screen |
| Quality checks (QA-01, QA-02) | Built into Settings: the 16 acceptance criteria and the failure matrix, with a report carrying the build hash |
| CI, pre-commit hook, secrets check, central config | Built (`.github/workflows/ci.yml`, `.githooks/pre-commit`, `src/lib/config.ts`) |
| Desktop shell and local store | Future version ([0018](adr/0018-desktop-app-in-a-future-version.md)) |

## Research input

The research report in the project files supports these choices for the live matcher.

- Match on the device with embeddings first. Call an AI model only for unclear cases. Lightweight embeddings scored best in the study that compared them, and an AI model misread everyday remarks as the end of a talk.
- Use conservative thresholds and a cooldown, because a wrong jump is seen by the whole room.
- Treat closing detection as the riskiest rule. Give it the strictest threshold, and let the presenter's manual control always win.
- Keep scripture in an offline library, never generated.
- Test the chosen speech provider on the 66 Bible book names plus key terms from the deck. No public test set covers scripture speech, so the team builds a small one.

## Open questions

| Question | Owner | Needed by |
|---|---|---|
| Safari: offline speech and a presenter-controls fallback | Engineering | Future version |
| Number of templates in the first release | Design | Phase 1 |
| Whether free-plan file limits are also enforced in the cloud (AI calls already are) | Engineering | Before paid plans |
