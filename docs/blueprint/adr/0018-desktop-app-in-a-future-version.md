# 0018. Desktop application in a future version

Status: Accepted. Supersedes [0003](0003-desktop-app-with-local-and-cloud-copy.md) for the first release.

## Context
[0003](0003-desktop-app-with-local-and-cloud-copy.md) chose a desktop application for window and display control, a long microphone session and offline use. [0011](0011-web-frontend-stack.md) built the interface as a web app to be wrapped in a desktop shell later. The first release has to ship on the web.

The browser now covers most of what 0003 asked for:
- Display choice: the Window Management API lists connected screens and opens the presentation window on the chosen one, with full screen there (WIN-01).
- Presenter controls next to the slides: Document Picture-in-Picture in Chrome.
- Offline speech: Chrome's on-device recognition with a language pack the presenter can install from the app.
- Cloud copy of every presentation in Firestore ([0012](0012-accounts-and-cloud-data-on-firebase.md)).

## Decision
The first release is the web app. The desktop application, its local store, installers, signing and automatic updates move to a future version. REL-01 and the desktop part of SETUP-01 stay in the backlog marked for that version.

## Why
- One codebase and no installers keep the team on the MVP.
- The browser features above meet the window and display needs on Chrome and Edge, where most presenters will be.

## Consequences
- A presentation needs the browser's cache or a connection to open. A full local copy waits for the desktop version.
- Safari and Firefox cannot list displays or recognise speech on the device. The app says so and offers the fallback (drag the window across; cloud or manual speech).
- SEC-01's line "no API credential ships inside the desktop app" applies to the web bundle for now: no server key is in `src/`, which CI checks.
