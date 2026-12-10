# LivoCue

**Live + Voice + Cue.** Presentations that follow the speaker.

LivoCue turns your documents into a ready slide deck before the event. During the event, it listens to you and shows the right slide as you speak. You stay in control the whole time.

Built for pastors and church media teams, lecturers, teachers, students defending projects, business presenters and conference speakers.

## How it works

| Stage | What you do | What LivoCue does |
|---|---|---|
| **Prepare** | Import documents and pick a template | Builds the deck, with a title slide, a closing slide and slides for scripture and quotations. If your documents are notes rather than a speech, writes what to say for the teleprompter |
| **Review** | Check the deck and edit anything | Keeps every slide editable: edit, regenerate, add, delete, reorder. Each slide links to the page it came from |
| **Present** | Check your microphone, click Start presenting and speak | Opens the presentation window on the screen you choose and follows your speech. Say "next slide" or "show that verse again" to steer it |

The presentation window works with any screen or any meeting platform that lets you share a window.

## Research

The build is justified by a literature review, a prior-art review of six tools, and a gap analysis.
Read [docs/research](docs/research/README.md) before disputing scope.

## Design

- [Prototype](https://www.figma.com/proto/rXFD97Zvi4JeCQQAcPFG9e/Livocue?node-id=1-215&starting-point-node-id=1%3A215)
- [Canvas](https://www.figma.com/design/rXFD97Zvi4JeCQQAcPFG9e)

## Team

| Name | Role |
|---|---|
| John | Product and project management |
| Success | Lead developer |
| Sydney | Developer |
| Joseph | Developer |
| Trust | Product designer |
| Melvina | Researcher and product designer |

The name LivoCue was suggested by Melvina.

## Status

The MVP scope is built as a web app (https://livocue.vercel.app/login):
- registration and sign-in including Google;
- document import with page references;
- the Scripture Reference Library and parser;
- AI slide preparation and AI teleprompter speech;
- review editing;
- a mic check and speech setup before every talk;
- live following of the speaker, with spoken commands;
- the presentation window on a chosen display;
- quality checks for the acceptance run in Settings.

What remains: the recorded acceptance run and failure matrix on the demo machine (QA-01, QA-02) and the security and privacy review (SEC-01). The desktop application is planned for a future version ([decision record 0018](docs/blueprint/adr/0018-desktop-app-in-a-future-version.md)).

The board tracks the remaining work only; everything landed before the board existed still counts
toward the submission scope. The day-by-day plan is [docs/product/roadmap.md](docs/product/roadmap.md).

Submission: Wednesday 9 December 2026, before midday.

## Built with

| Layer | Choice |
|---|---|
| App | React, Vite, TypeScript and Tailwind on Vercel ([0011](docs/blueprint/adr/0011-web-frontend-stack.md)) |
| Accounts and data | Firebase Auth and Firestore ([0012](docs/blueprint/adr/0012-accounts-and-cloud-data-on-firebase.md)) |
| AI in the product | Groq `openai/gpt-oss-120b` behind `/api/ai`: slide preparation, teleprompter speech, unclear matches and session summaries ([0014](docs/blueprint/adr/0014-ai-preparation-on-the-server-with-groq.md)) |
| Speech | Chrome on-device recognition, with a cloud Whisper engine as fallback ([0013](docs/blueprint/adr/0013-speech-engines-and-offline-fallback.md), [0019](docs/blueprint/adr/0019-speech-setup-before-every-talk.md)) |
| Building the product | **Claude Code** (Anthropic's coding agent). It wrote and reviewed code, tests and documentation in pull requests that the team reviews. Commits it made carry a `Co-Authored-By: Claude` line |

## Repository

| Folder | Contents |
|---|---|
| `docs/` | Product requirements, blueprint, decisions, research, roadmap and checklists |
| `src/` | Application source |
| `backend/` | Server-side services |
| `tests/` | Automated tests |

Read the relevant file in `docs/` before making a non-trivial change. Start with [docs/README.md](docs/README.md).

## License

MIT. See [LICENSE](LICENSE).
