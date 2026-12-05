# 0010. Plan limits

Status: Proposed

## Context
Presentations need several imported files, and storage has a cost.

## Decision

| Plan | Maximum file size | Maximum files per presentation |
|---|---|---|
| Free | 5 MB | 5 |
| Paid | 30 MB | 10 |

Supported imports are PDF, Word and plain text. Files above the limit are rejected.

## Why
The limits keep free-tier storage and processing affordable while allowing real presentations.

## Consequences
- Limits are shown to the user as usage.
- Scanned documents may reach the limit sooner.
- Where limits are enforced is an open question in the blueprint.
