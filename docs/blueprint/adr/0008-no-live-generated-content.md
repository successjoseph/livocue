# 0008. No live generated content except scripture

Status: Accepted

## Context
Detecting quotations in live speech needs a model to read every sentence. That is too costly. Generating slide content live also risks showing something that was never reviewed.

## Decision
Quotations are found in the imported documents during Prepare and shown when the speaker says them. The system does not create quotations live.

The only content created live is a scripture slide, built from the Scripture Reference Library for a reference that has no slide yet.

A quotation slide shows the named author. When none is named, it shows the presenter's name or no attribution, as the user chooses in Review.

## Why
- Everything the audience sees was reviewed, except exact scripture text.
- It keeps live cost and delay low.

## Consequences
- When speech matches nothing, the app stays on the current slide or shows the title slide (see the blueprint).
- No recap is generated at the end. The closing slide is prepared.
