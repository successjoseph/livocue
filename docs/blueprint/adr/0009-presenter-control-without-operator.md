# 0009. Presenter control without a required operator

Status: Accepted

## Context
The first requirements document required an operator to approve live AI suggestions.

## Decision
No operator is required. Review is the approval step. During a presentation the presenter can always:
- Move forward and back with the keyboard or a clicker.
- Jump to any slide.
- Blank the screen.
- Pause and resume automatic matching.

A manual action pauses automatic matching for a set period.

## Why
All displayed content was reviewed beforehand, so live approval adds delay and needs a second person.

## Consequences
- A second-device controller is a later option, not part of the first release.
- Wrong or early slide changes are handled by the matching rules and manual override.
