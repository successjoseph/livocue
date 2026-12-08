import { memo, useEffect, useRef } from "react";
import type { FollowState } from "../lib/follow";
import type { ScriptModel } from "../lib/script";

/**
 * The speaker's own notes, with the word they have reached marked and the lines ahead in view.
 * It scrolls with the speaker, holds its place when they improvise, and finds them again when they
 * pick the script up anywhere else.
 */
export function Reader({ model, state, slideCount, large = false }: { model: ScriptModel | null; state: FollowState | null; slideCount: number; large?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLParagraphElement>(null);

  const sentence = state?.sentence ?? 0;
  const pos = state?.pos ?? -1;
  // Keeps the marked word in the upper-middle of the box. The box is the offset parent, so offsetTop is
  // measured inside it, and every line stays rendered so nothing above shifts and makes the view jump.
  useEffect(() => {
    const parent = box.current;
    const el = parent?.querySelector<HTMLElement>("[data-now]") ?? current.current;
    if (!el || !parent) return;
    const top = el.offsetTop - parent.scrollTop;
    if (top < parent.clientHeight * 0.2 || top > parent.clientHeight * 0.55) {
      parent.scrollTo({ top: Math.max(0, el.offsetTop - parent.clientHeight * 0.3), behavior: "smooth" });
    }
  }, [pos, sentence, model]);

  if (!model) {
    return <p className="text-xs text-muted">Build this presentation again from your notes, and your script will appear here.</p>;
  }

  const status = state?.status ?? "idle";
  const starts = new Map<number, number>();
  model.slideStart.forEach((s, i) => {
    if (i > 0 && !starts.has(s)) starts.set(s, i);
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className={`mb-2 text-[11px] ${status === "off" ? "text-warn" : "text-muted"}`} aria-live="polite">
        {status === "idle" ? "Waiting for you to start" : status === "on" ? "Following your notes" : "Off script. Holding your place."}
      </p>
      <div ref={box} className={`relative min-h-0 flex-1 overflow-y-auto pr-1 leading-relaxed ${large ? "text-[20px]" : "text-[15px]"}`}>
        {model.sentences.map((s, si) => {
          const isCurrent = si === sentence;
          return (
            <div key={si}>
              {starts.has(si) && <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-accent">Slide {starts.get(si)! + 1} of {slideCount}</p>}
              <Line words={s.words} mode={isCurrent ? "current" : si < sentence ? "past" : "future"} pos={isCurrent ? pos : -1} innerRef={isCurrent ? current : undefined} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

type Words = ScriptModel["sentences"][number]["words"];

/**
 * One line of the script. Only the current line is redrawn as the marked word moves; the rest stay as
 * they are. The marked word has no padding, so it never changes how the line wraps.
 */
const Line = memo(function Line({ words, mode, pos, innerRef }: { words: Words; mode: "past" | "current" | "future"; pos: number; innerRef?: React.Ref<HTMLParagraphElement> }) {
  return (
    <p ref={innerRef} className={`py-1 ${mode === "current" ? "text-ink" : mode === "past" ? "text-faint" : "text-muted"}`}>
      {words.map((w, i) => {
        const spoken = mode === "current" && w.tok >= 0 && w.tok <= pos;
        const now = mode === "current" && w.tok >= 0 && w.tok === pos;
        return (
          <span key={i} data-now={now ? "" : undefined} className={now ? "rounded bg-accent/40 text-ink" : spoken ? "text-faint" : ""}>
            {w.text}{" "}
          </span>
        );
      })}
    </p>
  );
});
