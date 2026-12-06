# Environment and configuration

Read this before changing how the app is configured or deployed.

## Run it

```
npm install
npm run dev
```

The app opens at http://127.0.0.1:5173. `npm run build` checks types and builds. `npm run typecheck` checks types only. `npm test` runs the scripture parser and matcher tests.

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

## Server settings

The functions in `/api` read these from Vercel (production) and from `.env.local` (local). None of them has the `VITE_` prefix, so none is sent to the browser. Never commit them or paste them into chat.

| Name | Used by | What it is |
|---|---|---|
| GROQ_API_KEY | `/api/ai` | Key from the Groq console |
| GROQ_MODEL | `/api/ai` | Optional. Defaults to `openai/gpt-oss-120b` |
| GROQ_BASE_URL | `/api/ai` | Optional. Defaults to the Groq OpenAI-compatible address |
| HF_SPACE | `/api/transcribe` | The Space as `owner/name` |
| HF_TOKEN | `/api/transcribe` | A Hugging Face token with read access to the Space |

`/api/ai` also needs `VITE_FIREBASE_API_KEY` on the server, to check the caller's sign-in. On a laptop, `.env.local` may hold the write token under another name for syncing the Space. The functions only read `HF_TOKEN`.

## Speech Space

`spaces/whisper` is the code for a Hugging Face ZeroGPU Space running Whisper large-v3-turbo. A GitHub Action (`.github/workflows/sync-space.yml`) copies it to the Space when it changes on main. It needs a GitHub secret `HF_TOKEN` (a token that can write to the Space) and a GitHub variable `HF_SPACE`. A free account has about five GPU minutes a day.

## Rotating a key

If a key or token appears anywhere it should not (chat, a log, a screenshot), revoke it at the provider, create a new one, update Vercel, `.env.local` and the GitHub secret, then redeploy.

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
