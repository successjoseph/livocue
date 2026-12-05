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
    -> Text extraction
    -> Sections + embeddings -> Vector store
    -> AI slide preparation -> Slide payloads
    -> Template engine -> Main and auxiliary slides
    -> Local copy + cloud copy

REVIEW
  Slides -> User edits -> Saved locally and in the cloud

PRESENT
  Microphone -> Speech-to-text -> Transcript
    -> Matching (vector store + scripture parser)
    -> AI disambiguation (only when needed)
    -> Presentation window -> Screen or sharing platform
```

## Components

| Component | Responsibility |
|---|---|
| Application shell | Dashboard, review editor, presenter view, presentation window, microphone and file access |
| Document processing | Text and page references from PDF, Word and plain text |
| Vector store | On-device index of document sections and slides |
| Scripture Reference Library | On-device scripture by book, chapter and verse, plus the reference parser |
| AI preparation | Turns processed documents into slide payloads |
| Template engine | Renders payloads using template metadata and enforces its rules |
| Live matcher | Chooses the slide for the current speech |
| Local store | Offline copy of every presentation |
| Cloud service | Accounts, cloud copies, plan limits, server-side AI and speech calls |

## Live matching rules

| Situation | Behaviour |
|---|---|
| Spoken scripture reference | Show its auxiliary slide immediately. If none exists, build it from the library, add it to the presentation, then show it. |
| Speech close to one slide | Show that slide. Slides after the current one count for more. |
| Speech close to several slides | Ask the AI to pick one. |
| Scripture mentioned without chapter and verse | Ask the AI to identify it. Show it only above the confidence threshold. |
| Spoken command | Carry it out, such as going back to a previous point. |
| Closing remarks | Show the closing slide. |
| Off script | Keep the current slide, or show the title slide, as the user chose. Remember the last matched main slide and resume from it. |
| Auxiliary slide stops matching | Return to the previous main slide after 10 seconds. |
| Manual action by the presenter | Pause automatic matching for a set period. |
| Rapid changes | Hold the current slide. Never flip back and forth. |

AI calls during a presentation are rate limited per session.

## Failure behaviour

| Failure | Result |
|---|---|
| Internet lost | Matching against the vector store and scripture lookup continue. AI-assisted steps pause. |
| Speech service unavailable | Presenter continues by hand. |
| AI service unavailable | Close matches go to the best vector match or stay put. |
| Local copy damaged | Restore from the cloud copy. |
| Presentation window closed | Reopen from the presenter view. |

## Open questions

| Question | Owner | Needed by |
|---|---|---|
| Scripture translation and its licence | Team | Phase 1 |
| Technology choices for each layer in the requirements | Engineering | Phase 1 |
| Speech provider and embedding model | Engineering | Phase 1 |
| Number of templates in the first release | Design | Phase 1 |
| Research findings on existing tools and the gap this fills | Research | Phase 1 |
| Whether free-plan limits are enforced locally, in the cloud, or both | Engineering | Phase 2 |
