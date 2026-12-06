# Threat model

Draft. Updated as accounts and cloud data went live. Review again once real infrastructure exists. Read this before changing how documents, audio, accounts or credentials are handled.

## What we protect

| Asset | Why it matters |
|---|---|
| Imported documents | Often private: company material, sermon notes |
| Audio and transcripts | Personal data, captured live |
| Presentations in the cloud | Contain the user's documents in slide form |
| Service credentials | Pay for AI and speech services |
| The presentation window | Anything shown is public to the audience |

## Threats and responses

| Threat | Response |
|---|---|
| Service credentials shipped inside the desktop app | Credentials stay on the server. The app calls server endpoints. |
| One user reads another user's cloud copies | Access policies on every record and file. Cloud storage is private by default. |
| Audio captured without the speaker knowing | Visible microphone indicator in the presenter view. Consent before capture. |
| An imported document tells the AI to do something else | AI output is accepted only as a structured slide payload that passes template validation. The AI has no tools or network access. |
| Malicious or oversized files | Allowed formats only. Size and count limits. Extraction runs on the device, not as executable content. |
| Notes or transcript appear on the audience screen | The presentation window renders slides only. |
| Tampered installer or update | Signed installers and signed updates. |
| Transcripts used to train models | Contracts and settings with providers must disable training on user data. |
| Stored sessions kept too long | Retention policy and user deletion. Deleting a presentation removes the local and cloud copies. |
| Firebase administrator key leaks | The key is kept out of the repository by the ignore file and never shipped in the app. If it is ever exposed, delete it in the Google Cloud console and create a new one. |
| Someone reads the Firebase web settings in the page source | They are public by design. Protection comes from the access rules, which refuse any request that is not from the owner of the record. |
| A previous user's data stays in the browser after sign-out | Signing out clears the local copy. A different person signing in on the same browser starts from empty. |
| Demo account mistaken for real storage | The demo account is local only and never written to the cloud. |
| Audio sent to the cloud speech engine | Only short clips, only when the cloud or Auto engine is chosen. Nothing is stored by the function. On-device recognition sends nothing. |
| `/api/transcribe` used by strangers to burn the daily GPU allowance | Known gap. It accepts calls without a sign-in so demo mode works. Add rate limits before the site is public. |
| `/api/ai` used without an account | Requires a valid Firebase sign-in token, checked on the server. The demo account never calls it. |
| Text in an uploaded document tries to steer the AI | Same response as above: output is sanitised into slide fields, scripture headings are blanked, quote slides are dropped unless the text is in the notes, lists are capped. |
| Keys pasted into chat or read from a terminal | Keys live in Vercel, GitHub and the git-ignored `.env.local`. Anything exposed is revoked and replaced. This happened once with Hugging Face tokens; all were rotated. |
| Collaborators clone the repository | The repository is public and holds no secrets. Anything sensitive stays out of commits. |
| Embedding model and runtime files fetched from third-party hosts | The model comes from Hugging Face and the runtime files from a public CDN on first use, then stay in the browser. Pin versions. Hosting both ourselves is an open item. If they cannot load, matching uses words alone. |
| Wrong scripture text shown | Text always comes from the Scripture Reference Library, never generated. |

## Not covered yet

Vendor assessments, retention periods, incident response. These belong to Phase 3.
