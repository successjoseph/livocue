# Roadmap

Read this before planning work. The requirements are in the PRD and FRD in this folder: [AI_Powered_Live_Presentation_Assistant_PRD_FRD_v1.2.pdf](AI_Powered_Live_Presentation_Assistant_PRD_FRD_v1.2.pdf). The PRD and FRD are the source of truth for scope and priorities (P0, P1, P2).

## Phase 0: Planning

Agree the idea, roles, name and documents. See the [checklist](checklist.md) and the research in
[../research/README.md](../research/README.md).

## Phase 1 and 2: Build (8 days, 1–8 December 2026)

Submission: **Wednesday 9 December 2026, before midday**. Status recorded on Monday 7 December.

| Day | Date | Focus | Status |
|---|---|---|---|
| 1 | Tue 1 Dec | Architecture, project setup, data design, template metadata format | Done |
| 2 | Wed 2 Dec | Authentication, dashboard, presentation management, document import, plan limits | Done |
| 3 | Thu 3 Dec | Document processing, vector store, Scripture Reference Library | Done |
| 4 | Fri 4 Dec | Template engine and AI slide preparation | Done |
| 5 | Sat 5 Dec | Review editor, presentation window, presenter controls | Done |
| 6 | Sun 6 Dec | Live transcription, slide matching, auxiliary slide handling | Built, under test |
| 7 | Mon 7 Dec | AI disambiguation, spoken commands, error handling, acceptance pass | Built; acceptance pass in Settings > Quality checks |
| 8 | Tue 8 Dec | Final integration, deployment, demonstration. Code freeze 20:00 | Planned |

The MVP scope is built. What remains is the recorded acceptance run (QA-01), the failure matrix with a real
microphone and a second screen (QA-02), and the security and privacy review (SEC-01). The desktop application
is a future version ([decision record 0018](../blueprint/adr/0018-desktop-app-in-a-future-version.md)).

Build P0 first. Defer P1 and P2 until the Prepare, Review and Present flow is stable. Anything that cannot
land by 8 December 20:00 goes to the backlog with the reason written on the card.

## Future version

- Desktop application with a local store, installers, signing and automatic updates (REL-01, desktop part of SETUP-01).
- Safari offline speech and a presenter-controls fallback.

## Phase 3: Hardening

Security review, vendor list, retention policy, privacy policy and terms of service (lawyer review required), runbook.

## Phase 4: Launch

First release, changelog, service targets.
