# 0007. Templates as metadata with structured slide payloads

Status: Accepted

## Context
Asking the AI to design every slide is slow and gives inconsistent results. A single layout would make every slide look the same.

## Decision
- A template is a fixed set of layouts with metadata: text areas, word limits, approved font and colour pairs, variants, slide types and transitions.
- The AI returns each slide as a structured payload: slide type, layout, variant, text and source.
- The template engine renders the slide and enforces the rules.

The AI chooses the layout, variant and text. The engine handles rendering, text fitting, contrast checks and layout variety.

## Why
- Consistent, readable slides with no redesign on every run.
- Variety comes from many layouts and variants, not from the AI inventing designs.
- Fewer words per slide.

## Consequences
- Invalid payloads are rejected and regenerated.
- The same layout never appears on consecutive main slides.
- Templates need enough layouts to avoid repetition. Design owns this.
