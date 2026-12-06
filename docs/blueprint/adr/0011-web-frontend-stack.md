# 0011. Web frontend stack

Status: Proposed

## Context
The Figma design needed a working frontend quickly, and the team needed something every member can open in a browser. [0003](0003-desktop-app-with-local-and-cloud-copy.md) decided the product is a desktop application. The window and display control it asks for are not built yet.

## Decision
Build the interface as a web application and wrap it in a desktop shell later.

| Layer | Choice |
|---|---|
| Build tool | Vite |
| Interface | React with TypeScript |
| Styling | Tailwind CSS, with the design colours and fonts as shared tokens |
| Routing | React Router |
| Hosting during development | Vercel, deployed from the main branch |

The presentation window and the presenter view talk to each other through the browser's broadcast channel, so they work the same way once a desktop shell opens them as separate windows.

## Why
- One codebase serves the browser today and a desktop shell later.
- Teammates can review the real interface without installing anything.
- Slides use container-relative sizes, so they render the same in a thumbnail, the editor and the presentation window.

## Consequences
- The desktop shell (installers, signing, updates, display selection) is still to build. Until then the product runs in a browser, so the offline and window-control parts of 0003 are not yet met.
- Microphone access, file access and window placement must be re-checked inside the shell.
- Choosing the shell technology is a separate decision.
