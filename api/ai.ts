/**
 * POST /api/ai?action=prepare | match | summarize
 * Server-side AI for LivoCue, through Groq (default model openai/gpt-oss-120b).
 * Needs a signed-in user: send Authorization: Bearer <Firebase ID token>.
 * GROQ_API_KEY stays here and never reaches the browser.
 *
 * prepare   { title, presenter, files: string[], text }                  -> { category, slides[] }
 * match     { recent, currentId, candidates: [{ id, label, summary }] }  -> { slideId | null, confidence }
 * summarize { title, transcript, topics? }                               -> { summary, topics[], actionItems[] }
 */
declare const process: { env: Record<string, string | undefined> };

// ---------------------------------------------------------------------------------------------
// Rate limits (AIL-04, FR-067). The same block is in api/ai.ts and api/transcribe.ts, because the
// functions are deployed separately: change both. Counts live in a warm instance's memory, so they guard
// against a runaway client or script rather than being an exact quota. Keep in step with src/lib/config.ts.

interface Limit {
  /** Requests allowed in the window. */
  max: number;
  windowMs: number;
}

const LIMITS = {
  /** Preparing a deck is the costly call. Twenty decks an hour is far beyond normal use. */
  prepare: { max: 20, windowMs: 60 * 60_000 },
  /** Live disambiguation. The app caps itself at 40 a session and one every 15 seconds. */
  match: { max: 120, windowMs: 60 * 60_000 },
  summarize: { max: 30, windowMs: 60 * 60_000 },
  /** Also used to write a speech for the teleprompter. */
  speech: { max: 20, windowMs: 60 * 60_000 },
  /** Cloud speech sends a short clip after each pause: about one clip every 2 to 4 seconds of talk. */
  transcribe: { max: 1800, windowMs: 60 * 60_000 },
  /** Transcribe without a sign-in (demo, Speech lab): much lower. */
  transcribeAnonymous: { max: 200, windowMs: 60 * 60_000 },
} satisfies Record<string, Limit>;

const hits = new Map<string, number[]>();

interface Verdict {
  ok: boolean;
  /** Seconds until another request would be allowed. 0 when ok. */
  retryAfter: number;
  remaining: number;
}

/** Records one request for `key` under `limit` and says whether it is allowed. */
function take(key: string, limit: Limit, now = Date.now()): Verdict {
  const since = now - limit.windowMs;
  const list = (hits.get(key) ?? []).filter((t) => t > since);
  if (list.length >= limit.max) {
    hits.set(key, list);
    return { ok: false, retryAfter: Math.max(1, Math.ceil((list[0]! + limit.windowMs - now) / 1000)), remaining: 0 };
  }
  list.push(now);
  hits.set(key, list);
  // Keep memory bounded on a long-lived instance.
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => t > since)) hits.delete(k);
  return { ok: true, retryAfter: 0, remaining: limit.max - list.length };
}

function tooMany(verdict: Verdict): Response {
  return new Response(JSON.stringify({ error: "rate-limited", detail: `Too many requests. Try again in ${verdict.retryAfter} seconds.` }), {
    status: 429,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Retry-After": String(verdict.retryAfter) },
  });
}

const MAX_BODY = 250_000;
const LAYOUTS = ["title", "statement", "list", "section", "image", "quote", "scripture", "closing"] as const;

type Json = Record<string, unknown>;

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']|["']$/g, "").trim();
const str = (v: unknown, max = 400): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const strList = (v: unknown, n: number, max = 120): string[] => (Array.isArray(v) ? v.map((x) => str(x, max)).filter(Boolean).slice(0, n) : []);

/** The signed-in user's id, or null. Checks the Firebase ID token with Google's lookup endpoint. */
async function signedIn(request: Request): Promise<string | null> {
  const auth = request.headers.get("authorization");
  const apiKey = process.env.VITE_FIREBASE_API_KEY;
  if (!auth?.startsWith("Bearer ") || !apiKey) return null;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: auth.slice(7) }),
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { users?: { localId?: string }[] };
  return data.users?.[0]?.localId ?? null;
}

class UpstreamError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** One chat call that must answer in JSON. */
async function askJson(system: string, user: string, maxTokens: number): Promise<Json> {
  // One quiet retry: a busy or malformed first answer should not make the user start over.
  try {
    return await askJsonOnce(system, user, maxTokens);
  } catch (e) {
    if (e instanceof UpstreamError && (e.status === 502 || e.status === 429)) return askJsonOnce(system, user, maxTokens);
    throw e;
  }
}

async function askJsonOnce(system: string, user: string, maxTokens: number): Promise<Json> {
  const key = clean(process.env.GROQ_API_KEY);
  if (!key) throw new UpstreamError(500, "not-configured");
  const base = clean(process.env.GROQ_BASE_URL) || "https://api.groq.com/openai/v1";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: clean(process.env.GROQ_MODEL) || "openai/gpt-oss-120b",
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      temperature: 0.2,
      max_completion_tokens: maxTokens,
      reasoning_effort: "low",
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) throw new UpstreamError(res.status === 429 ? 429 : 502, `Groq ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new UpstreamError(502, "Groq returned no content");
  try {
    return JSON.parse(content) as Json;
  } catch {
    throw new UpstreamError(502, "Groq returned text that is not JSON");
  }
}

// ---------------------------------------------------------------------------------------------
// prepare

const PREPARE_SYSTEM = `You turn a speaker's notes and documents into a slide deck for a live presentation. Answer with one JSON object only.

Shape:
{
  "category": "short label, for example Church service, Investor update, Lecture, Project defence, Training session, Presentation",
  "slides": [
    {
      "kind": "main" | "aux",
      "layout": "title" | "statement" | "list" | "section" | "image" | "quote" | "scripture" | "closing",
      "heading": "string",
      "text": "optional supporting line",
      "items": ["list layout only: 2 to 4 short items"],
      "eyebrow": "optional small label above the heading",
      "author": "quote layout: who said it",
      "authorNote": "quote layout: their role or source",
      "reference": "scripture layout: for example Psalm 23:1",
      "variant": "left" | "centred",
      "notes": "the sentences from the notes that this slide covers, copied as the speaker wrote them, up to 500 characters",
      "cues": ["3 to 6 short phrases or keywords the speaker is likely to SAY when this slide should be on screen"],
      "source": "name of the file the content came from"
    }
  ]
}

Rules:
- "main" slides follow the talk in order. The first main slide is layout "title" and the last is layout "closing". Use 6 to 18 main slides, fewer for short notes.
- "aux" slides are shown only when the speaker refers to them: layout "quote" for quotations and layout "scripture" for Bible verses.
- Quotes: the heading of a quote slide is the full quotation, at least 4 words, never a label such as "Our founder". Copy the words exactly as they appear in the notes. Never write a quotation yourself. Only include an author the notes give; otherwise leave author empty.
- Scripture: give only the "reference" (book chapter:verse, or a range). Leave "heading" as an empty string. The verse text is filled in later from a Bible library, so never write verse text yourself.
- Headings are short (under 12 words). Do not invent facts, numbers or names that are not in the notes.
- Every "statement", "section" and "image" slide needs "text": one or two short sentences (under 200 characters) taken from that slide's notes, so the slide is never a heading alone. A "list" slide needs "items" instead.
- "notes" is the part of the notes this slide is about, copied word for word (trim to the most relevant sentences). The speaker mostly talks from the notes, so this is what the live matcher listens for. Every main slide needs notes, including the title and closing slides (use the opening and closing lines of the notes).
- "cues" are what the speaker would say aloud, in the speaker's own words from the notes, including names and key terms. Every slide needs cues.
- Write in the same language as the notes.`;

function sanitiseSlides(raw: unknown, files: string[]): Json[] {
  if (!Array.isArray(raw)) return [];
  const out: Json[] = [];
  for (const item of raw.slice(0, 40)) {
    if (typeof item !== "object" || item === null) continue;
    const s = item as Json;
    const layout = LAYOUTS.find((l) => l === s.layout);
    if (!layout) continue;
    const kind = layout === "quote" || layout === "scripture" ? "aux" : s.kind === "aux" ? "aux" : "main";
    const slide: Json = {
      kind,
      layout,
      heading: str(s.heading, 300),
      variant: s.variant === "centred" ? "centred" : "left",
      cues: strList(s.cues, 8),
    };
    const notes = str(s.notes, 700);
    if (notes) slide.notes = notes;
    const text = str(s.text, 500);
    if (text) slide.text = text;
    if (layout === "list") slide.items = strList(s.items, 4, 90);
    const eyebrow = str(s.eyebrow, 80);
    if (eyebrow) slide.eyebrow = eyebrow;
    if (layout === "quote") {
      const author = str(s.author, 80);
      if (author) slide.author = author;
      else slide.needsAttribution = true;
      const note = str(s.authorNote, 120);
      if (note) slide.authorNote = note;
    }
    if (layout === "scripture") {
      // Verse text is never taken from the AI. It is filled in from the Bible library.
      slide.reference = str(s.reference, 60);
      slide.heading = "";
      if (!slide.reference) continue;
    }
    const source = str(s.source, 120);
    slide.source = files.includes(source) ? source : files[0];
    out.push(slide);
  }
  return out;
}

/**
 * A quote slide must hold a real quotation from the notes (at least 4 words). The AI sometimes puts a
 * label such as "Our founder" in the heading. Try its text field, then a quoted passage from the notes,
 * and drop the slide if neither works. Quoted passages the AI missed are added.
 */
function repairQuotes(slides: Json[], notes: string, files: string[]): Json[] {
  const letters = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const source = letters(notes);
  const wordCount = (t: string) => letters(t).split(" ").filter(Boolean).length;
  const valid = (t: string) => wordCount(t) >= 4 && source.includes(letters(t));
  const quoted = [...notes.matchAll(/["“]([^"”]{15,400})["”]/g)].map((m) => m[1]!.trim()).filter(valid);
  const used = new Set<string>();
  const out: Json[] = [];
  for (const s of slides) {
    if (s.layout !== "quote") {
      out.push(s);
      continue;
    }
    const heading = String(s.heading ?? "");
    const text = String(s.text ?? "");
    if (valid(heading)) used.add(letters(heading));
    else if (valid(text)) {
      s.heading = text;
      delete s.text;
      used.add(letters(text));
    } else {
      const spare = quoted.find((q) => !used.has(letters(q)));
      if (!spare) continue;
      s.heading = spare;
      used.add(letters(spare));
    }
    out.push(s);
  }
  for (const q of quoted) {
    if (used.has(letters(q))) continue;
    used.add(letters(q));
    out.push({ kind: "aux", layout: "quote", heading: q.slice(0, 300), variant: "centred", cues: [], needsAttribution: true, source: files[0] });
  }
  return out;
}

async function prepare(body: Json): Promise<Response> {
  const text = typeof body.text === "string" ? body.text.slice(0, 60_000) : "";
  if (text.trim().length < 20) return reply({ error: "no-text" }, 400);
  const files = strList(body.files, 5, 120);
  const user = `Title: ${str(body.title, 160)}\nPresenter: ${str(body.presenter, 80)}\nFiles: ${files.join(", ") || "Pasted text"}\n\nNotes:\n${text}`;
  const result = await askJson(PREPARE_SYSTEM, user, 9000);
  // A quotation must appear in the notes. Anything the AI made up is dropped.
  const letters = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const source = letters(text);
  const slides = repairQuotes(sanitiseSlides(result.slides, files), text, files);
  if (slides.filter((s) => s.kind === "main").length < 2) return reply({ error: "bad-output" }, 502);
  return reply({ category: str(result.category, 60) || "Presentation", slides });
}

// ---------------------------------------------------------------------------------------------
// match: only called when the on-device matcher cannot decide

const MATCH_SYSTEM = `You help a live presentation tool decide which slide a speaker is on. You get the last few sentences the speaker said, the slide currently showing, and candidate slides. Answer with one JSON object only: {"slideId": "<id of the best slide, or null>", "confidence": <number from 0 to 1>}.
Rules: choose a slide only if the speech clearly refers to it. If the speaker is off-script, still on the current slide, or you are unsure, answer null. Never choose the closing slide unless the speaker is clearly wrapping up.`;

async function match(body: Json): Promise<Response> {
  const candidates = Array.isArray(body.candidates)
    ? (body.candidates as Json[]).slice(0, 12).map((c) => ({ id: str(c.id, 40), label: str(c.label, 120), summary: str(c.summary, 300) }))
    : [];
  if (!candidates.length) return reply({ error: "no-candidates" }, 400);
  const user = JSON.stringify({ recent: str(body.recent, 800), currentId: str(body.currentId, 40), candidates });
  const result = await askJson(MATCH_SYSTEM, user, 600);
  const id = typeof result.slideId === "string" && candidates.some((c) => c.id === result.slideId) ? result.slideId : null;
  const conf = typeof result.confidence === "number" ? Math.max(0, Math.min(1, result.confidence)) : 0;
  return reply({ slideId: id, confidence: id ? conf : 0 });
}

// ---------------------------------------------------------------------------------------------
// summarize

const SUMMARY_SYSTEM = `You write a short record of a talk from its transcript. Answer with one JSON object only: {"summary": "2 or 3 plain sentences", "topics": ["up to 6 short topics"], "actionItems": ["follow-ups the speaker promised or asked for, up to 6; empty if none"]}. Use only what is in the transcript. Do not invent anything.`;

async function summarize(body: Json): Promise<Response> {
  const transcript = String(body.transcript ?? "").slice(0, 60_000);
  if (transcript.trim().length < 40) return reply({ error: "no-transcript" }, 400);
  const result = await askJson(SUMMARY_SYSTEM, `Title: ${str(body.title, 160)}\n\nTranscript:\n${transcript}`, 2500);
  return reply({ summary: str(result.summary, 800), topics: strList(result.topics, 6, 60), actionItems: strList(result.actionItems, 6, 160) });
}

// ---------------------------------------------------------------------------------------------
// speech: writes a spoken script for the teleprompter when the documents are notes, not a speech

const SPEECH_SYSTEM = `You write the words a speaker will say aloud, for a teleprompter. You get the deck's slides in order, with each slide's points and the source notes it came from. Answer with one JSON object only:
{"sections": [{"slideId": "<id of a main slide, in the order given>", "speech": "what the speaker says while this slide is on screen"}]}

Rules:
- One section for every main slide, in the order given, using the given ids.
- Write natural spoken sentences in the first person, as the presenter would say them to the room. No headings, bullet points, stage directions or markdown.
- Title slide: a short welcome that names the talk and the presenter. Closing slide: a short close and thanks.
- Each content slide: 3 to 6 sentences that explain its points. Use only facts, names and numbers from the slides and notes. Do not invent statistics, stories, quotations or scripture.
- When a quotation or Bible reference belongs to a slide, say it there: introduce it, then read the quotation word for word, or name the reference, for example "John 3:16".
- Keep the speaker's own wording where the notes have it.`;

async function speech(body: Json): Promise<Response> {
  const slides = Array.isArray(body.slides)
    ? (body.slides as Json[]).slice(0, 60).map((s) => ({
        id: str(s.id, 40),
        layout: str(s.layout, 20),
        heading: str(s.heading, 300),
        text: str(s.text, 400),
        items: strList(s.items, 6, 160),
        notes: str(s.notes, 1500),
        quotes: strList(s.quotes, 4, 400),
        references: strList(s.references, 4, 60),
      }))
    : [];
  if (slides.filter((s) => s.id).length < 2) return reply({ error: "no-slides" }, 400);
  const user = JSON.stringify({ title: str(body.title, 160), presenter: str(body.presenter, 80), slides });
  const result = await askJson(SPEECH_SYSTEM, user, 9000);
  const ids = new Set(slides.map((s) => s.id));
  const sections = Array.isArray(result.sections)
    ? (result.sections as Json[])
        .map((s) => ({ slideId: str(s.slideId, 40), speech: str(s.speech, 3000) }))
        .filter((s) => ids.has(s.slideId) && s.speech.split(" ").length >= 4)
    : [];
  if (sections.length < 2) return reply({ error: "bad-output" }, 502);
  return reply({ sections });
}

// ---------------------------------------------------------------------------------------------

/** Exposed for tests only. */
export const _internal = { prepare, match, summarize, speech, repairQuotes, take, LIMITS };

export async function POST(request: Request): Promise<Response> {
  const uid = await signedIn(request);
  if (!uid) return reply({ error: "unauthorized" }, 401);
  const action = new URL(request.url).searchParams.get("action");
  if (action === "prepare" || action === "match" || action === "summarize" || action === "speech") {
    const verdict = take(`${action}:${uid}`, LIMITS[action]);
    if (!verdict.ok) return tooMany(verdict);
  }
  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply({ error: "too-large" }, 413);
  let body: Json;
  try {
    body = JSON.parse(raw) as Json;
  } catch {
    return reply({ error: "bad-json" }, 400);
  }
  try {
    if (action === "prepare") return await prepare(body);
    if (action === "match") return await match(body);
    if (action === "summarize") return await summarize(body);
    if (action === "speech") return await speech(body);
    return reply({ error: "unknown-action" }, 400);
  } catch (e) {
    if (e instanceof UpstreamError) return reply({ error: e.status === 500 ? "not-configured" : e.status === 429 ? "rate-limited" : "upstream", detail: e.message }, e.status);
    return reply({ error: "upstream", detail: (e as Error).message }, 502);
  }
}
