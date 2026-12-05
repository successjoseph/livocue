# 0003. Desktop application with local and cloud copy

Status: Proposed

## Context
The first requirements document proposed a web application. LivoCue needs a presentation window on a chosen display, a long microphone session and a presentation that survives a lost connection.

## Decision
Build a cross-platform desktop application. Every presentation is stored on the device, with a cloud copy kept until the user deletes it.

## Why
- A desktop application controls windows and displays reliably.
- A local copy keeps the presentation working offline.
- The cloud copy restores a presentation if the local copy fails.

## Consequences
- Installers, signing and automatic updates are needed.
- This changes the stack proposed in the first requirements document. The team must confirm it.
- Deleting a presentation removes both copies.
