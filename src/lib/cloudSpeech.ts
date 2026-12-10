import { CONFIG } from "./config";
import { auth } from "./firebase";
import type { SpeechEvent, SpeechOptions } from "./speech";

/**
 * Cloud speech engine. Listens to the microphone, cuts speech into short clips at natural pauses,
 * and sends each clip to /api/transcribe. Text arrives a few seconds after it is spoken.
 */

const TARGET_RATE = 16_000;
const SPEECH_LEVEL = 0.012; // microphone level (0 to 1) above which we treat the input as speech
const PAUSE_S = 0.7; // silence that ends a clip
const MAX_CLIP_S = 12;
const MIN_SPEECH_S = 0.4;
const FAILS_BEFORE_GIVING_UP = CONFIG.speech.cloudFailsBeforeFallback;

function downsample(input: Float32Array, fromRate: number): Float32Array {
  if (fromRate === TARGET_RATE) return input;
  const ratio = fromRate / TARGET_RATE;
  const out = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j]!;
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

function encodeWav(samples: Float32Array): ArrayBuffer {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, TARGET_RATE, true);
  v.setUint32(28, TARGET_RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return buf;
}

export class CloudSession {
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private node: ScriptProcessorNode | null = null;
  private wanted = false;
  private chain: Promise<void> = Promise.resolve();
  private fails = 0;
  private startedAt = 0;

  // Clip being built.
  private frames: Float32Array[] = [];
  private preRoll: Float32Array[] = [];
  private speaking = false;
  private speechSamples = 0;
  private silenceSamples = 0;
  private totalSamples = 0;

  constructor(private opts: SpeechOptions, private emit: (e: SpeechEvent) => void) {}

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.emit({ kind: "error", error: "no-microphone" });
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch {
      this.emit({ kind: "error", error: "not-allowed" });
      return;
    }
    this.wanted = true;
    this.startedAt = Date.now();
    this.ctx = new AudioContext();
    const rate = this.ctx.sampleRate;
    const source = this.ctx.createMediaStreamSource(this.stream);
    this.node = this.ctx.createScriptProcessor(4096, 1, 1);
    const mute = this.ctx.createGain();
    mute.gain.value = 0;
    this.node.onaudioprocess = (e) => this.onFrame(new Float32Array(e.inputBuffer.getChannelData(0)), rate);
    source.connect(this.node);
    this.node.connect(mute).connect(this.ctx.destination);
    this.emit({ kind: "start" });
  }

  stop() {
    if (!this.wanted) return;
    this.wanted = false;
    this.flush(this.ctx?.sampleRate ?? TARGET_RATE);
    this.node?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close();
    this.chain = this.chain.then(() => this.emit({ kind: "end", wanted: false }));
  }

  get restartCount() {
    return 0;
  }

  private onFrame(frame: Float32Array, rate: number) {
    if (!this.wanted) return;
    let sum = 0;
    for (const s of frame) sum += s * s;
    const loud = Math.sqrt(sum / frame.length) > SPEECH_LEVEL;

    if (!this.speaking) {
      this.preRoll.push(frame);
      if (this.preRoll.length > 3) this.preRoll.shift();
      if (!loud) return;
      this.speaking = true;
      this.frames = [...this.preRoll];
      this.preRoll = [];
      this.totalSamples = this.frames.reduce((n, f) => n + f.length, 0);
    } else {
      this.frames.push(frame);
      this.totalSamples += frame.length;
    }

    if (loud) {
      this.speechSamples += frame.length;
      this.silenceSamples = 0;
    } else this.silenceSamples += frame.length;

    if (this.silenceSamples >= PAUSE_S * rate || this.totalSamples >= MAX_CLIP_S * rate) this.flush(rate);
  }

  private flush(rate: number) {
    const frames = this.frames;
    const enough = this.speechSamples >= MIN_SPEECH_S * rate;
    this.frames = [];
    this.speaking = false;
    this.speechSamples = 0;
    this.silenceSamples = 0;
    this.totalSamples = 0;
    if (!frames.length || !enough) return;

    const joined = new Float32Array(frames.reduce((n, f) => n + f.length, 0));
    let offset = 0;
    for (const f of frames) {
      joined.set(f, offset);
      offset += f.length;
    }
    const wav = encodeWav(downsample(joined, rate));
    const at = Date.now() - this.startedAt;
    // Clips upload at the same time so one slow clip does not hold up the rest. Results are
    // still shown in the order they were spoken.
    const result = this.request(wav);
    this.chain = this.chain.then(() => this.show(result, at));
  }

  private request(wav: ArrayBuffer): Promise<{ text?: string; took: string; error?: string }> {
    const sentAt = Date.now();
    const took = () => ((Date.now() - sentAt) / 1000).toFixed(1);
    return (async () => {
      try {
        const headers: Record<string, string> = { "Content-Type": "audio/wav" };
        if (this.opts.phrases.length) headers["x-prompt"] = encodeURIComponent(this.opts.phrases.join(", "));
        const token = await auth?.currentUser?.getIdToken();
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch("/api/transcribe", { method: "POST", headers, body: wav });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const { text } = (await res.json()) as { text: string };
        return { text, took: took() };
      } catch (e) {
        return { took: took(), error: (e as Error).message };
      }
    })();
  }

  private async show(pending: ReturnType<CloudSession["request"]>, at: number) {
    const r = await pending;
    const secs = `${Math.round(at / 1000)}s`;
    if (r.error !== undefined) {
      this.fails++;
      this.emit({ kind: "note", text: `Cloud engine failed: ${r.error}` });
      if (this.fails >= FAILS_BEFORE_GIVING_UP && this.wanted) this.emit({ kind: "error", error: "cloud-failed" });
      return;
    }
    this.fails = 0;
    // Whisper sometimes writes a run of dots or other symbols for noise. That is not speech.
    const letters = (r.text ?? "").replace(/[^\p{L}\p{N}]/gu, "");
    if (letters.length >= 2) {
      this.emit({ kind: "final", text: (r.text ?? "").trim(), confidence: 1 });
      this.emit({ kind: "note", text: `Clip at ${secs} transcribed in ${r.took}s.` });
    } else this.emit({ kind: "note", text: `Clip at ${secs} had no speech (${r.took}s).` });
  }
}
