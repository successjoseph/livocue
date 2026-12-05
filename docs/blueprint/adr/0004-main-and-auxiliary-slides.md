# 0004. Main and auxiliary slides

Status: Proposed

## Context
Imported documents cannot be shown as they are. Speakers also refer to scripture and quotations outside the planned order.

## Decision
Documents are converted into slides. Slides are either main slides, which follow the planned sequence, or auxiliary slides, which are kept in a separate pool. Scripture and quotations are auxiliary. A title slide and a closing slide are always created.

When an auxiliary slide is needed and does not exist, it is built, added to the pool, and then shown. It is saved before it is displayed.

## Why
- The speaker can leave the sequence and return without losing their place.
- A verse or quotation that comes up again is reused.

## Consequences
- The app remembers the last matched main slide.
- After an auxiliary slide stops matching, the app returns to the previous main slide after 10 seconds.
- Auxiliary slides can be edited in Review like any other slide.
