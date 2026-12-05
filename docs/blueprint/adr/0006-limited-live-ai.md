# 0006. Live AI limited to uncertain cases

Status: Proposed

## Context
Calling a large model for every sentence costs too much and adds delay.

## Decision
During a presentation the large model is called only to:
1. Choose between two or more close matches.
2. Identify scripture mentioned without a chapter and verse.
3. Understand a spoken command.

AI calls are rate limited per session.

## Why
Most speech matches a slide through the vector store or the scripture parser. The model is reserved for cases they cannot settle.

## Consequences
- The presentation continues when the AI service is unavailable.
- Implied references are shown only above a confidence threshold.
