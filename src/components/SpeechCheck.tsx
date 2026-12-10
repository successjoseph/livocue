import { CheckCircle2, Download, Loader2, Mic, MicOff, RefreshCw, ShieldCheck, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CONFIG } from "../lib/config";
import { detectCapabilities, installPack, languageName, planSpeech, type SpeechCapabilities, type SpeechPlan } from "../lib/speechSetup";
import { useMicrophone } from "../lib/useMicrophone";
import { Button } from "./ui";

/**
 * Mic check and speech setup (LIVE-01, FR-049, FR-050, PRD 13).
 *
 * Shown before every presentation and in Settings. It checks that the microphone can be opened and
 * actually hears the speaker, works out which speech engine will be used (asking Chrome to install
 * a missing language pack), and says plainly when listening starts and where the audio goes.
 */
export function SpeechCheck({
  deviceId,
  devicesChanged,
  onStart,
  onManual,
  variant = "preflight",
}: {
  deviceId: string;
  /** Called when the presenter picks another microphone. */
  devicesChanged?: (id: string) => void;
  /** Preflight only: the presenter is ready. */
  onStart?: (plan: SpeechPlan) => void;
  /** Preflight only: present without listening. */
  onManual?: () => void;
  variant?: "preflight" | "settings";
}) {
  const mic = useMicrophone(deviceId);
  const [heardMs, setHeardMs] = useState(0);
  const lastTick = useRef(0);
  const [caps, setCaps] = useState<SpeechCapabilities | null>(null);
  const [installing, setInstalling] = useState(false);
  const [installNote, setInstallNote] = useState("");

  const detect = useCallback(async () => setCaps(await detectCapabilities()), []);
  useEffect(() => {
    void detect();
    const again = () => void detect();
    window.addEventListener("online", again);
    window.addEventListener("offline", again);
    return () => {
      window.removeEventListener("online", again);
      window.removeEventListener("offline", again);
    };
  }, [detect]);

  // The mic passes once it has heard a voice-level sound for a short while, not a single click.
  useEffect(() => {
    const now = performance.now();
    const gap = lastTick.current ? Math.min(100, now - lastTick.current) : 0;
    lastTick.current = now;
    if (mic.level >= CONFIG.speech.micCheckLevel) setHeardMs((ms) => ms + gap);
  }, [mic.level]);
  useEffect(() => setHeardMs(0), [deviceId]);
  const heard = heardMs >= 400;

  const plan = caps ? planSpeech(caps) : null;

  async function install() {
    if (!plan?.installable) return;
    setInstalling(true);
    setInstallNote(`Asking Chrome to download the ${languageName(plan.installable)} speech pack. This can take a minute.`);
    const ok = await installPack(plan.installable);
    // Chrome reports success before the download finishes; poll until the pack shows as available.
    for (let i = 0; ok && i < 60; i++) {
      const fresh = await detectCapabilities();
      setCaps(fresh);
      if (planSpeech(fresh).engine === "device") break;
      await new Promise((r) => setTimeout(r, 2000));
    }
    setInstalling(false);
    setInstallNote(ok ? "" : "Chrome did not install the speech pack. You can still continue with the option below.");
  }

  const bars = Array.from({ length: 16 }, (_, i) => mic.level * 16 > i);
  const micOk = mic.state === "on" && heard;

  return (
    <div className={variant === "preflight" ? "mx-auto w-full max-w-xl space-y-4" : "space-y-4"}>
      {/* Step 1: microphone */}
      <section className="rounded-xl border border-line bg-surface p-4" aria-labelledby="mic-check">
        <h3 id="mic-check" className="flex items-center gap-2 text-sm font-medium">
          {micOk ? <CheckCircle2 className="size-4 text-ok" aria-hidden /> : mic.state === "denied" || mic.state === "unavailable" ? <MicOff className="size-4 text-warn" aria-hidden /> : <Mic className="size-4 text-muted" aria-hidden />}
          Microphone check
        </h3>
        {mic.devices.length > 1 && devicesChanged && (
          <label className="mt-3 block text-xs text-muted">
            Microphone
            <select value={deviceId} onChange={(e) => devicesChanged(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-line bg-canvas px-2 text-[13px] text-ink">
              <option value="default">System default</option>
              {mic.devices.filter((d) => d.deviceId !== "default").map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || "Microphone"}</option>)}
            </select>
          </label>
        )}
        <div className="mt-3 flex items-center gap-3" aria-live="polite">
          <span className="flex h-6 items-end gap-0.5" aria-hidden>
            {bars.map((on, i) => <span key={i} className={`w-1.5 rounded-sm ${on ? "bg-ok" : "bg-surface-2"}`} style={{ height: `${35 + (i % 4) * 18}%` }} />)}
          </span>
          <span className="text-xs text-muted">
            {mic.state === "requesting" && "Asking for the microphone…"}
            {mic.state === "denied" && <span className="text-warn">The browser blocked the microphone. Click the lock or camera icon in the address bar, allow the microphone, then reload.</span>}
            {mic.state === "unavailable" && <span className="text-warn">No microphone was found. Plug one in, then reload.</span>}
            {mic.state === "on" && (heard ? "We can hear you." : "Say a few words, as you would to the room.")}
          </span>
        </div>
      </section>

      {/* Step 2: speech engine */}
      <section className="rounded-xl border border-line bg-surface p-4" aria-labelledby="speech-engine">
        <h3 id="speech-engine" className="flex items-center gap-2 text-sm font-medium">
          {!plan ? <Loader2 className="size-4 animate-spin text-muted" aria-hidden /> : plan.engine === "device" ? <CheckCircle2 className="size-4 text-ok" aria-hidden /> : plan.engine === "manual" ? <TriangleAlert className="size-4 text-warn" aria-hidden /> : <CheckCircle2 className="size-4 text-accent" aria-hidden />}
          Speech recognition
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{plan ? plan.summary : "Checking what this browser can do…"}</p>
        {plan?.installable && plan.engine !== "device" && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" disabled={installing || !caps?.online} onClick={() => void install()}>
              {installing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
              {installing ? "Installing…" : `Install ${languageName(plan.installable)} speech pack`}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void detect()} aria-label="Check again"><RefreshCw className="size-4" aria-hidden />Check again</Button>
          </div>
        )}
        {installNote && <p className="mt-2 text-xs text-muted" role="status">{installNote}</p>}
        {caps && !caps.recognition && (
          <p className="mt-2 text-xs text-faint">For on-device recognition, present from Chrome or Edge on a computer.</p>
        )}
      </section>

      {/* Step 3: consent (FR-050, PRD 13) */}
      {plan && (
        <section className="rounded-xl border border-line bg-surface p-4" aria-labelledby="consent">
          <h3 id="consent" className="flex items-center gap-2 text-sm font-medium"><ShieldCheck className="size-4 text-ok" aria-hidden />When LivoCue listens</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-muted">
            <li>Listening starts when you press <strong className="text-ink">Start presenting</strong> and stops when you press <strong className="text-ink">End</strong>. A red Live dot shows while it listens.</li>
            <li>{plan.audioGoes}</li>
            <li>The text of what you said is saved with this presentation so you can review the session. Audio is never stored.</li>
            <li>Let your audience know the talk is being transcribed.</li>
          </ul>
        </section>
      )}

      {variant === "preflight" && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="ghost" onClick={onManual}>Present without listening</Button>
          <Button variant="primary" disabled={!plan || plan.engine === "manual" || !micOk} onClick={() => plan && onStart?.(plan)}>
            Start presenting
          </Button>
        </div>
      )}
      {variant === "preflight" && plan && !micOk && plan.engine !== "manual" && mic.state === "on" && (
        <p className="text-right text-[11px] text-faint">Start presenting unlocks once the microphone hears you.</p>
      )}
    </div>
  );
}
