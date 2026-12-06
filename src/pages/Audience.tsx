import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { SlideView } from "../components/SlideView";
import { openDisplayChannel, type DisplayState } from "../lib/channel";
import { useStore } from "../lib/store";

/**
 * The presentation window. Shows slides only: no controls, notes or transcript.
 * Open it in its own window and pick it in any screen-sharing tool.
 */
export function AudienceWindow() {
  const { id = "" } = useParams();
  const { presentations } = useStore();
  const deck = presentations.find((p) => p.id === id);
  const [state, setState] = useState<DisplayState | null>(null);

  useEffect(() => {
    const ch = openDisplayChannel(id);
    ch.listen(setState);
    ch.requestState();
    return () => ch.close();
  }, [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "f" || e.key === "F") void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!deck) return <div className="grid h-full place-items-center bg-black text-sm text-muted">This presentation could not be found.</div>;

  const slide = state?.slide ?? deck.slides[0];

  return (
    <div className="grid h-full w-full place-items-center bg-black" title="Press F for full screen">
      {state?.blank || !slide ? null : (
        <div className="w-full" style={{ maxWidth: "calc(100vh * 16 / 9)" }}>
          <SlideView slide={slide} theme={state?.theme ?? deck.theme} visuals={state?.visuals ?? deck.visuals} accent={deck.accent} />
        </div>
      )}
    </div>
  );
}
