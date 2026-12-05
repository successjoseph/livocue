# 0002. Dedicated presentation window

Status: Accepted

## Context
Presenters use many platforms. Integrating with each presentation or meeting tool needs deep permissions, and the set of platforms is open ended.

## Decision
LivoCue shows slides in its own window. We do not integrate with other platforms.

## Why
Any tool that can present lets the user pick a window or a screen. A standard window therefore works everywhere, including platforms we have never heard of.

## Consequences
- No integration work and no platform permissions.
- The window shows slides only. Notes, transcript and controls stay in the presenter view.
- The window must be selectable by screen-sharing tools and usable on any connected display.
