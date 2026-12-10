import { useEffect } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { StageBar } from "../components/Shell";
import { describeSource } from "../lib/sections";
import { useStore } from "../lib/store";

/**
 * Debug view for QA (DOC-02): how the documents were divided into sections, with each section's
 * id, file, page and the slides that came from it.
 */
export function Sections() {
  const { id = "" } = useParams();
  const { hash } = useLocation();
  const { presentations } = useStore();
  const deck = presentations.find((p) => p.id === id);

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "center" });
  }, [hash]);

  if (!deck) return <Navigate to="/presentations" replace />;
  const sections = deck.sections ?? [];
  const slidesFor = (sid: string) => deck.slides.map((s, i) => ({ s, i })).filter(({ s }) => s.sectionId === sid);
  const files = [...new Set(sections.map((s) => s.file))];

  return (
    <div className="flex h-full flex-col">
      <StageBar title={deck.title} subtitle="Document sections · QA view" back={{ to: `/p/${deck.id}`, label: "Review" }} />
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-4xl">
          {!sections.length ? (
            <p className="text-sm text-muted">This presentation was made before documents were divided into sections. Make it again from its files to see them.</p>
          ) : (
            <>
              <p className="text-xs text-muted">
                {sections.length} sections from {files.length} {files.length === 1 ? "file" : "files"}. Each keeps its file and page; slides point to the section their notes came from.
              </p>
              <ol className="mt-4 space-y-2">
                {sections.map((s, n) => {
                  const used = slidesFor(s.id);
                  return (
                    <li key={s.id} id={s.id} className={`rounded-xl border bg-surface p-3 ${hash === `#${s.id}` ? "border-accent/60" : "border-line"}`}>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                        <span className="text-faint">#{n + 1}</span>
                        <code className="text-ink">{s.id}</code>
                        <span>{describeSource(s)}</span>
                        {s.heading && <span className="rounded bg-surface-2 px-1.5 py-0.5">{s.heading}</span>}
                        <span>{s.words} words</span>
                        <span className="ml-auto">
                          {used.length ? used.map(({ s: slide, i }) => <Link key={slide.id} to={`/p/${deck.id}`} className="ml-1 rounded-full border border-line px-2 py-0.5 hover:text-ink">Slide {i + 1}</Link>) : <span className="text-faint">No slide</span>}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{s.excerpt}</p>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
