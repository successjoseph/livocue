import { useEffect, useRef } from "react";
import type { FollowState } from "../lib/follow";
import type { ScriptModel } from "../lib/script";

/**
 * The speaker's own notes, with the word they have reached marked and the lines ahead in view.
 * It scrolls with the speaker, holds its place when they improvise, and finds them again when they
 * pick the script up anywhere else.
 */
export function Reader({ model, state, slideCount }: { model: ScriptModel | null; state: FollowState | null; slideCount: number }) {
  const box = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLParagraphElement>(null);

  const sentence = state?.sentence ?? 0;
  useEffect(() => {
    const el = current.current;
    const parent = box.current;
    if (!el || !parent) return;
    parent.scrollTo({ top: Math.max(0, el.offsetTop - parent.offsetTop - 28), behavior: "smooth" });
  }, [sentence, model]);

  if (!model) {
    return <p className="text-xs text-muted">Build this presentation again from your notes, and your script will appear here.</p>;
  }

  const pos = state?.pos ?? -1;
  const status = state?.status ?? "idle";
  const starts = new Map<number, number>();
  model.slideStart.forEach((s, i) => {
    if (i > 0 && !starts.has(s)) starts.set(s, i);
  });
  const from = Math.max(0, sentence - 3);
  const to = Math.min(model.sentences.length, sentence + 24);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className={`mb-2 text-[11px] ${status === "off" ? "text-warn" : "text-muted"}`} aria-live="polite">
        {status === "idle" ? "Waiting for you to start" : status === "on" ? "Following your notes" : "Off script. Holding your place."}
      </p>
      <div ref={box} className="relative min-h-0 flex-1 overflow-y-auto pr-1 text-[15px] leading-relaxed">
        {model.sentences.slice(from, to).map((s, k) => {
          const si = from + k;
          const isCurrent = si === sentence;
          return (
            <div key={si}>
              {starts.has(si) && <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-accent">Slide {starts.get(si)! + 1} of {slideCount}</p>}
              <p ref={isCurrent ? current : undefined} className={`py-1 ${isCurrent ? "text-ink" : si < sentence ? "text-faint" : "text-muted"}`}>
                {s.words.map((w, i) => {
                  const spoken = w.tok >= 0 && w.tok <= pos;
                  const now = w.tok >= 0 && w.tok === pos;
                  return (
                    <span key={i} className={now ? "rounded bg-accent/40 px-0.5 text-ink" : spoken ? "text-faint" : isCurrent ? "text-ink" : ""}>
                      {w.text}{" "}
                    </span>
                  );
                })}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
