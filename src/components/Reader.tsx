import { memo, useEffect, useRef } from "react";
import type { FollowState } from "../lib/follow";
import { phrases, type ScriptModel } from "../lib/script";

/**
 * The speaker's own notes, with the word they have reached marked and the lines ahead in view.
 * It scrolls with the speaker, holds its place when they improvise, and finds them again when they
 * pick the script up anywhere else.
 */
export function Reader({ model, state, slideCount, large = false }: { model: ScriptModel | null; state: FollowState | null; slideCount: number; large?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLParagraphElement>(null);

  const heard = state?.sentence ?? 0;
  // Headings are hidden, so when the speaker is on one the next line of the script is the current one.
  let sentence = heard;
  while (model?.sentences[sentence]?.heading && sentence < model.sentences.length - 1) sentence++;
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
          const marker = starts.has(si) && <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-accent">Slide {starts.get(si)! + 1} of {slideCount}</p>;
          // Headings and titles from the document are not read aloud, so only the slide marker is kept.
          if (s.heading) return marker ? <div key={si}>{marker}</div> : null;
          return (
            <div key={si}>
              {marker}
              <Line words={s.words} mode={isCurrent ? "current" : si < sentence ? "past" : "future"} pos={isCurrent ? pos : -1} innerRef={isCurrent ? current : undefined} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

type Words = ScriptModel["sentences"][number]["words"];

/** Phrases this long or shorter are kept on one line. Longer ones may wrap inside, or they would overflow a narrow panel. */
const KEEP_TOGETHER = 36;

/**
 * One line of the script. Only the current line is redrawn as the marked word moves; the rest stay as
 * they are. The marked word has no padding, so it never changes how the line wraps.
 */
const Line = memo(function Line({ words, mode, pos, innerRef }: { words: Words; mode: "past" | "current" | "future"; pos: number; innerRef?: React.Ref<HTMLParagraphElement> }) {
  let i = 0;
  return (
    <p ref={innerRef} className={`py-1 ${mode === "current" ? "text-ink" : mode === "past" ? "text-faint" : "text-muted"}`}>
      {phrases(words).map((part, pi) => {
        const together = part.map((w) => w.text).join(" ").length <= KEEP_TOGETHER;
        return (
          <span key={pi}>
            {pi > 0 && " "}
            <span className={together ? "whitespace-nowrap" : ""}>
              {part.map((w, wi) => {
                const spoken = mode === "current" && w.tok >= 0 && w.tok <= pos;
                const now = mode === "current" && w.tok >= 0 && w.tok === pos;
                return (
                  <span key={i++}>
                    {wi > 0 && " "}
                    <span data-now={now ? "" : undefined} className={now ? "rounded bg-accent/40 text-ink" : spoken ? "text-faint" : ""}>{w.text}</span>
                  </span>
                );
              })}
            </span>
          </span>
        );
      })}
    </p>
  );
});
