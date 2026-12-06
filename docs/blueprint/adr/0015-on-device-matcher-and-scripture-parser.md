# 0015. On-device matcher and scripture parser

Status: Accepted

## Context
Decision 0005 chose an embedded vector store and a scripture parser. The first build needs to work in the browser without an embedding model.

## Decision
The matcher scores the last 45 seconds of speech against each slide with weighted word scoring (heading, text, items, and AI-written cues). It favours the next slide, discounts far jumps, and moves only when the score clears a threshold, beats the current slide by 1.25 times, and the 4-second cooldown has passed, with two agreeing readings unless the score is strong. The closing slide needs closing words near the end. Quotes match by word overlap. A scripture parser reads spoken and written references first and takes priority. Unclear cases go to the AI at most once every 15 seconds and only act at confidence 0.7 or more. Speech that matches nothing follows the `whenNothingMatches` setting.

## Why
It is fast, offline and testable (14 tests). Conservative rules follow the research: a wrong jump is seen by the whole room.

## Consequences
- Embeddings and a vector store remain open. 0005 stays accepted as the direction.
- The scripture library file and translation are not chosen. Without it, scripture slides show the reference only.
- Presenter controls in a Chrome tab with Document Picture-in-Picture, and a Safari pop-up, would change 0003 (desktop shell) and are not decided.
