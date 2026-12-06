# 0014. AI preparation on the server with Groq

Status: Accepted

## Context
The AI that reads notes and builds slides, answers unclear matches and writes summaries needs a key that must not reach the browser.

## Decision
One server function, `/api/ai`, with three actions: prepare, match, summarize. It calls Groq with `openai/gpt-oss-120b` (overridable by `GROQ_MODEL`) and asks for JSON. It accepts only requests carrying a valid Firebase sign-in token. The demo account never calls it and uses the simple local builder.

## Why
Keeps the key on the server and gives one place to enforce rules in code: scripture headings are blanked, quote slides whose text is not in the notes are dropped, lists are capped at four, and every field is sanitised. Verse text never comes from the AI (see 0008).

## Consequences
- Needs `GROQ_API_KEY` in Vercel and `.env.local`.
- Real output quality is untested until the key is added.
- Document text is sent to Groq. The privacy policy must say so.
