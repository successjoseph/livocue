# 0012. Accounts and cloud data on Firebase

Status: Accepted

## Context
[0003](0003-desktop-app-with-local-and-cloud-copy.md) needs accounts and a cloud copy of every presentation. The blueprint lists the cloud service and its technology as open.

## Decision
Use Firebase for the first cloud service.

- **Sign-in:** Firebase Authentication with email and password, and Google.
- **Data:** Cloud Firestore, in the Johannesburg region, kept under each person's own user id: presentations, sessions and settings. The region cannot be changed later.
- **Access rules:** a signed-in person can read and write only their own records. Everything else is refused.
- **Demo mode:** a button on the sign-in screens opens a local demo account with sample data. It never touches the cloud, so the app can be shown without a real account.
- **Configuration:** the web settings are read from environment variables. The administrator key is never committed.

## Why
- Sign-in, Google sign-in and per-user access rules come ready-made, so the build days go on the product itself.
- Firestore data arrives live and works with the local copy the blueprint asks for.
- Johannesburg is the closest available region to the first users.

## Consequences
- The Firebase web settings are public by design. The administrator key is not: it grants full access and must stay out of the repository and the shipped app.
- File size and file count limits are checked only in the interface, not on the server. This is the open question in the blueprint about where limits are enforced.
- Firebase is a vendor and goes on the Phase 3 vendor list.
- Audio and transcripts are not stored yet. When they are, the retention policy applies.
- Moving away from Firebase later means moving accounts and data. Keep all cloud calls in one place in the code.
