# Threat model

Draft. Written before real user data exists. Review again once real infrastructure exists. Read this before changing how documents, audio, accounts or credentials are handled.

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
| Wrong scripture text shown | Text always comes from the Scripture Reference Library, never generated. |

## Not covered yet

Vendor assessments, retention periods, incident response. These belong to Phase 3.
