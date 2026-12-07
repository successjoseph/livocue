# Documentation

Read the relevant file here before making a non-trivial change. These documents are binding, not archival.
If a change contradicts one, update the document in the same pull request.

## Folders

| Folder | Holds | Start here |
|---|---|---|
| `general/` | Glossary, contributing guide, changelog | [glossary.md](general/glossary.md) |
| `blueprint/` | System design and decision records | [blueprint.md](blueprint/blueprint.md) |
| `product/` | Requirements, roadmap, checklist | [roadmap.md](product/roadmap.md) |
| `research/` | Literature review, prior art, gap analysis | [README.md](research/README.md) |
| `engineering/` | Coding standards, branching, configuration | [README.md](engineering/README.md) |
| `qa/` | Test strategy and QA checklists | [README.md](qa/README.md) |
| `operations/` | Runbook, backups, service targets | [README.md](operations/README.md) |
| `security/` | Threat model, retention, vendors, legal drafts | [threat-model.md](security/threat-model.md) |

## Phases

| Phase | Goal | Documents written |
|---|---|---|
| 0. Planning | Agree what we are building | Requirements, blueprint, decision records, glossary, roadmap, checklist, threat model, research report |
| 1. Prototype | Prove Prepare, Review and Present end to end | Engineering standards, test strategy |
| 2. Version 1 | Complete the submission scope (8 build days, 1–8 December 2026) | Data dictionary, API reference |
| 3. Hardening | Prepare for real users | Vendor list, retention policy, privacy policy, terms of service, runbook |
| 4. Launch | Release and maintain | Changelog, service targets, postmortem template |

A folder that has only a README holds a document for a later phase. The README says what goes there and when.
