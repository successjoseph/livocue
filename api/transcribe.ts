/**
 * POST /api/transcribe
 * Body: a short WAV clip. Optional header x-prompt: URL-encoded vocabulary hint text.
 * Optional header Authorization: Bearer <Firebase ID token>.
 * Forwards the clip to the Gradio Space named by HF_SPACE and returns { text }.
 * The Hugging Face token (HF_TOKEN) stays here and never reaches the browser.
 */
declare const process: { env: Record<string, string | undefined> };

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

/** Checks a Firebase ID token with Google's lookup endpoint. */
async function validIdToken(idToken: string, apiKey: string): Promise<boolean> {
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  return res.ok;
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
  if (auth?.startsWith("Bearer ")) {
    const apiKey = process.env.VITE_FIREBASE_API_KEY;
    if (!apiKey || !(await validIdToken(auth.slice(7), apiKey))) return json({ error: "unauthorized" }, 401);
  }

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
