# Environment and configuration

Read this before changing how the app is configured or deployed.

## Run it

```
npm install
npm run dev
```

The app opens at http://127.0.0.1:5173. `npm run build` checks types and builds. `npm run typecheck` checks types only.

## Firebase settings

The app reads five values from a file named `.env.local` in the project root. The file is ignored by git. `.env.example` lists the names.

| Name | Where to find it |
|---|---|
| VITE_FIREBASE_API_KEY | Firebase console, Project settings, Your apps |
| VITE_FIREBASE_AUTH_DOMAIN | Same page |
| VITE_FIREBASE_PROJECT_ID | Same page |
| VITE_FIREBASE_APP_ID | Same page |
| VITE_FIREBASE_MESSAGING_SENDER_ID | Same page |

Without them the app still runs, but only demo mode works. The same five names are set in Vercel for the production deployment.

## Administrator key

`firebase-admin-key.json` in the project root gives full access to the Firebase project. It is ignored by git. Never commit it, paste it into chat, or put it in the app. It is for scripts run on a trusted machine, such as clearing test data. Ask the owner for it.

## Firebase project

| Item | Value |
|---|---|
| Project id | livocue-app |
| Sign-in methods | Email and password, Google |
| Database | Cloud Firestore, region africa-south1 |
| Access rules | `firestore.rules`, deployed with `firebase deploy --only firestore:rules` |
| Allowed sign-in domains | localhost, the Firebase domains, livocue.vercel.app |

## Deployment

Production is https://livocue.vercel.app, deployed from the main branch. `vercel.json` sends every path to the app so links such as /presentations work when opened directly.
