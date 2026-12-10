# LivoCue

**Live + Voice + Cue.** Presentations that follow the speaker.

LivoCue turns your documents into a ready slide deck before the event. During the event, it listens to you and shows the right slide as you speak. You stay in control the whole time.

Built for pastors and church media teams, lecturers, teachers, students defending projects, business presenters and conference speakers.

## How it works

| Stage | What you do | What LivoCue does |
|---|---|---|
| **Prepare** | Import documents and pick a template | Builds the deck, with a title slide, a closing slide and slides for scripture and quotations |
| **Review** | Check the deck and edit anything | Keeps every slide editable |
| **Present** | Click Present and speak | Opens a presentation window and follows your speech |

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

Roughly 70% built across an 8-day build (1–8 December 2026). Working in the live prototype
(https://livocue.vercel.app/login): registration and sign-in including Google, document import and
reading, the Scripture Reference Library and parser, AI slide preparation, the presentation window,
and live following of the speaker. Around 30% remains, mostly error handling, editing and
regeneration, packaging and tests.

The board tracks the remaining work only; everything landed before the board existed still counts
toward the submission scope. The day-by-day plan is [docs/product/roadmap.md](docs/product/roadmap.md).

Submission: Wednesday 9 December 2026, before midday.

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
