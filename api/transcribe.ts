/**
 * POST /api/transcribe
 * Body: a short WAV clip. Optional header x-prompt: URL-encoded vocabulary hint text.
 * Optional header Authorization: Bearer <Firebase ID token>.
 * Forwards the clip to the Gradio Space named by HF_SPACE and returns { text }.
 * The Hugging Face token (HF_TOKEN) stays here and never reaches the browser.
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

/** The caller's address, for limits on requests without a sign-in. */
function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `ip:${forwarded || request.headers.get("x-real-ip") || "unknown"}`;
}

function tooMany(verdict: Verdict): Response {
  return new Response(JSON.stringify({ error: "rate-limited", detail: `Too many requests. Try again in ${verdict.retryAfter} seconds.` }), {
    status: 429,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Retry-After": String(verdict.retryAfter) },
  });
}

const MAX_BYTES = 2 * 1024 * 1024;

/** Environment values pasted into a dashboard often carry spaces, newlines or quotes. */
function clean(value: string | undefined): string {
  return (value ?? "").trim().replace(/^["']|["']$/g, "").trim();
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

/**
 * Accepts "owner/name", the Space's page address (huggingface.co/spaces/owner/name),
 * or its direct address (https://owner-name.hf.space), and returns the direct address.
 */
export function spaceBase(id: string): string {
  const value = id.trim();
  if (/^https?:\/\/[^/]+\.hf\.space/i.test(value)) return value.replace(/\/+$/, "");
  const match = value.match(/(?:huggingface\.co\/spaces\/)?([^/\s]+)\/([^/\s?#]+)\/?$/i);
  const [owner, name] = match ? [match[1]!, match[2]!] : [value, ""];
  return `https://${`${owner}-${name}`.toLowerCase().replace(/[/_.]/g, "-").replace(/-+$/, "")}.hf.space`;
}

/** Says whose token this is, for error messages. Never includes the token itself. */
async function describeToken(token: string): Promise<string> {
  if (!token) return "No HF_TOKEN is set.";
  try {
    const res = await fetch("https://huggingface.co/api/whoami-v2", { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return `HF_TOKEN was rejected by Hugging Face (${res.status}).`;
    const me = (await res.json()) as { name?: string; auth?: { accessToken?: { role?: string } } };
    return `HF_TOKEN belongs to ${me.name ?? "unknown"} with role ${me.auth?.accessToken?.role ?? "unknown"}.`;
  } catch {
    return "Could not check HF_TOKEN.";
  }
}

/** Checks a Firebase ID token with Google's lookup endpoint and returns the user's id, or null. */
async function validIdToken(idToken: string, apiKey: string): Promise<string | null> {
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { users?: { localId?: string }[] };
  return data.users?.[0]?.localId ?? null;
}

/** Reads the final value from a Gradio server-sent-event stream. */
export function parseGradioEvents(stream: string): string {
  let event = "";
  for (const raw of stream.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) {
      const data = line.slice(5).trim();
      if (event === "complete") {
        const parsed: unknown = JSON.parse(data);
        return Array.isArray(parsed) ? String(parsed[0] ?? "") : "";
      }
      if (event === "error") throw new Error(`Space error: ${data}`);
    }
  }
  throw new Error("Space returned no result");
}

export async function POST(request: Request): Promise<Response> {
  const space = clean(process.env.HF_SPACE);
  if (!space) return json({ error: "not-configured" }, 500);

  const auth = request.headers.get("authorization");
  let key = clientKey(request);
  if (auth?.startsWith("Bearer ")) {
    const apiKey = process.env.VITE_FIREBASE_API_KEY;
    const uid = apiKey ? await validIdToken(auth.slice(7), apiKey) : null;
    if (!uid) return json({ error: "unauthorized" }, 401);
    key = `uid:${uid}`;
  }
  // AIL-04: a signed-in user gets a talk's worth of clips an hour; anonymous callers far fewer.
  const verdict = take(`transcribe:${key}`, key.startsWith("uid:") ? LIMITS.transcribe : LIMITS.transcribeAnonymous);
  if (!verdict.ok) return tooMany(verdict);

  const audio = await request.arrayBuffer();
  if (audio.byteLength < 1000) return json({ error: "empty-audio" }, 400);
  if (audio.byteLength > MAX_BYTES) return json({ error: "too-large" }, 413);

  let prompt = "";
  try {
    prompt = decodeURIComponent(request.headers.get("x-prompt") ?? "").slice(0, 1500);
  } catch {
    /* ignore a malformed prompt header */
  }

  const base = spaceBase(space);
  const token = clean(process.env.HF_TOKEN);
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  try {
    const form = new FormData();
    form.append("files", new Blob([audio], { type: "audio/wav" }), "clip.wav");
    const up = await fetch(`${base}/gradio_api/upload`, { method: "POST", headers, body: form });
    if (!up.ok) {
      const body = (await up.text()).replace(/\s+/g, " ").slice(0, 200);
      throw new Error(`Upload failed (${up.status}) at ${base}/gradio_api/upload: ${body}. ${await describeToken(token)}`);
    }
    const [path] = (await up.json()) as string[];
    if (!path) throw new Error("Upload returned no path");

    const start = await fetch(`${base}/gradio_api/call/transcribe`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ data: [{ path, meta: { _type: "gradio.FileData" } }, prompt] }),
    });
    if (!start.ok) throw new Error(`Call failed (${start.status})`);
    const { event_id } = (await start.json()) as { event_id: string };

    const result = await fetch(`${base}/gradio_api/call/transcribe/${event_id}`, { headers });
    if (!result.ok) throw new Error(`Result failed (${result.status})`);
    return json({ text: parseGradioEvents(await result.text()) });
  } catch (e) {
    return json({ error: "upstream", detail: (e as Error).message }, 502);
  }
}
