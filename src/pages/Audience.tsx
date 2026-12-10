import { Maximize2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { SlideView } from "../components/SlideView";
import { openDisplayChannel, type DisplayState } from "../lib/channel";
import { toggleFullscreen, useIsFullscreen } from "../lib/fullscreen";
import { useStore } from "../lib/store";
import { getTemplate } from "../lib/templates";

/**
 * The presentation window. Shows slides only: no controls, notes or transcript.
 * Open it in its own window and pick it in any screen-sharing tool.
 */
export function AudienceWindow() {
  const { id = "" } = useParams();
  const { presentations, settings } = useStore();
  const deck = presentations.find((p) => p.id === id);
  const [state, setState] = useState<DisplayState | null>(null);
  const full = useIsFullscreen();
  const [askFull, setAskFull] = useState(() => new URLSearchParams(window.location.search).get("fs") === "1");
  // The button hides when the mouse is still, so it does not show in a shared window.
  const [awake, setAwake] = useState(true);
  useEffect(() => {
    let timer = setTimeout(() => setAwake(false), 3000);
    const wake = () => {
      setAwake(true);
      clearTimeout(timer);
      timer = setTimeout(() => setAwake(false), 2500);
    };
    window.addEventListener("mousemove", wake);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", wake);
    };
  }, []);

  useEffect(() => {
    const ch = openDisplayChannel(id);
    ch.listen(setState);
    ch.requestState();
    return () => ch.close();
  }, [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "f" || e.key === "F") toggleFullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!deck) return <div className="grid h-full place-items-center bg-black text-sm text-muted">This presentation could not be found.</div>;

  const slide = state?.slide ?? deck.slides[0];
  // Template motion: main slides use the template transition; quotes and scripture fade in as a quick overlay.
  const motion = getTemplate(deck.template).motion;
  const overlay = slide?.kind === "aux";
  const kind = settings.transitions === false ? "cut" : overlay ? "fade" : motion.transition;
  const ms = overlay ? motion.overlayMs : motion.ms;
  const animation = kind === "cut" || ms === 0 ? undefined : `lc-${kind} ${ms}ms ease-out`;

  return (
    <div className="group relative grid h-full w-full place-items-center bg-black" title="Press F or double-click for full screen" onDoubleClick={() => toggleFullscreen()}>
      {!full && askFull && (
        // Opened on a chosen display: one click puts it full screen there (browsers need a click for this).
        <button onClick={() => { setAskFull(false); toggleFullscreen(); }} className="absolute inset-0 z-20 grid place-items-center bg-black/70 text-white">
          <span className="flex flex-col items-center gap-3">
            <Maximize2 className="size-10" aria-hidden />
            <span className="text-xl font-semibold">Click to present full screen on this display</span>
            <span className="text-sm text-white/70">Or press F. Press Esc to leave full screen.</span>
          </span>
        </button>
      )}
      {!full && awake && !askFull && (
        <button onClick={() => toggleFullscreen()} className="absolute right-4 top-4 z-10 flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm text-white shadow-lg backdrop-blur transition hover:bg-white/25">
          <Maximize2 className="size-4" aria-hidden />Full screen
        </button>
      )}
      {state?.blank || !slide ? null : (
        <div key={slide.id} className="w-full" style={{ maxWidth: "calc(100vh * 16 / 9)", animation }}>
          <SlideView slide={slide} template={deck.template} theme={state?.theme ?? deck.theme} visuals={state?.visuals ?? deck.visuals} accent={deck.accent} />
        </div>
      )}
    </div>
  );
}
