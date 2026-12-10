# Architecture Decision Records

One decision per file, numbered in order. Never renumber or delete a record. To reverse a decision, write a new record that supersedes the old one.

Every record carries a status: **Accepted**, or **Superseded** once a later record reverses it.

| No. | Decision | Status |
|---|---|---|
| [0001](0001-one-workflow-prepare-review-present.md) | One workflow: Prepare, Review, Present | Accepted |
| [0002](0002-dedicated-presentation-window.md) | Dedicated presentation window | Accepted |
| [0003](0003-desktop-app-with-local-and-cloud-copy.md) | Desktop application with local and cloud copy | Superseded by 0018 for the first release |
| [0004](0004-main-and-auxiliary-slides.md) | Main and auxiliary slides | Accepted |
| [0005](0005-embedded-vector-store-and-scripture-parser.md) | Embedded vector store and scripture parser for live matching | Superseded by 0017 (embeddings); the scripture parser stands |
| [0006](0006-limited-live-ai.md) | Live AI limited to uncertain cases | Accepted |
| [0007](0007-templates-as-metadata-and-payloads.md) | Templates as metadata with structured slide payloads | Accepted |
| [0008](0008-no-live-generated-content.md) | No live generated content except scripture | Accepted |
| [0009](0009-presenter-control-without-operator.md) | Presenter control without a required operator | Accepted |
| [0010](0010-plan-limits.md) | Plan limits | Accepted |
| [0011](0011-web-frontend-stack.md) | Web frontend stack | Accepted |
| [0012](0012-accounts-and-cloud-data-on-firebase.md) | Accounts and cloud data on Firebase | Accepted |
| [0013](0013-speech-engines-and-offline-fallback.md) | Speech engines and offline fallback | Accepted |
| [0014](0014-ai-preparation-on-the-server-with-groq.md) | AI preparation on the server with Groq | Accepted |
| [0015](0015-on-device-matcher-and-scripture-parser.md) | On-device matcher and scripture parser | Accepted |
| [0016](0016-follow-the-speaker-along-the-script.md) | Follow the speaker along the script | Accepted |
| [0017](0017-word-matcher-instead-of-embeddings.md) | Word matcher instead of embeddings | Accepted |
| [0018](0018-desktop-app-in-a-future-version.md) | Desktop application in a future version | Accepted |
| [0019](0019-speech-setup-before-every-talk.md) | Speech setup before every talk | Accepted |

## Template

```
# NNNN. Title

Status: Accepted | Superseded by NNNN

## Context
## Decision
## Why
## Consequences
```