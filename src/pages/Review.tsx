import { ImagePlus, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { StageBar } from "../components/Shell";
import { SlideView } from "../components/SlideView";
import { Button, Segmented } from "../components/ui";
import { useStore } from "../lib/store";
import type { Layout, Slide, Variant } from "../lib/types";

const LAYOUTS: { value: Layout; label: string }[] = [
  { value: "statement", label: "Statement" },
  { value: "list", label: "List" },
  { value: "section", label: "Section" },
  { value: "image", label: "Image" },
];

const KIND_LABEL: Partial<Record<Layout, string>> = { quote: "Quote", scripture: "Scripture", title: "Title", closing: "Closing", list: "List", statement: "Statement", section: "Section", image: "Image" };

export function Review() {
  const { id } = useParams();
  const { presentations, savePresentation } = useStore();
  const navigate = useNavigate();
  const deck = presentations.find((p) => p.id === id);
  const [tab, setTab] = useState<"main" | "aux">("main");
  const [selected, setSelected] = useState<string>("");
  const [flash, setFlash] = useState("");

  useEffect(() => {
    if (deck && !deck.slides.some((s) => s.id === selected)) setSelected(deck.slides.find((s) => s.kind === tab)?.id ?? deck.slides[0]?.id ?? "");
  }, [deck, selected, tab]);

  if (!deck) return <Navigate to="/presentations" replace />;

  const list = deck.slides.filter((s) => s.kind === tab);
  const mainCount = deck.slides.filter((s) => s.kind === "main").length;
  const auxCount = deck.slides.length - mainCount;
  const slide = deck.slides.find((s) => s.id === selected);
  const index = slide ? deck.slides.filter((s) => s.kind === slide.kind).indexOf(slide) + 1 : 0;

  function patch(changes: Partial<Slide>) {
    if (!slide || !deck) return;
    savePresentation({ ...deck, slides: deck.slides.map((s) => (s.id === slide.id ? { ...s, ...changes } : s)) });
  }

  function regenerate() {
    setFlash("Slide regenerated from your notes.");
    setTimeout(() => setFlash(""), 2400);
  }

  const present = () => {
    window.open(`/window/${deck.id}`, "livocue-window", "popup,width=1280,height=720");
    navigate(`/p/${deck.id}/live`);
  };

  return (
    <div className="flex h-full flex-col">
      <StageBar title={deck.title} subtitle={`${deck.presenter} · ${deck.theme[0]!.toUpperCase() + deck.theme.slice(1)} theme · Saved`}>
        <Button variant="secondary" onClick={() => window.open(`/window/${deck.id}`, "livocue-preview", "popup,width=1280,height=720")}>Preview</Button>
        <Button variant="primary" onClick={present}>Present</Button>
      </StageBar>

      <div className="grid min-h-0 flex-1 grid-cols-[260px_1fr_280px]">
        <aside className="flex min-h-0 flex-col border-r border-line bg-sidebar">
          <div className="p-3">
            <Segmented value={tab} onChange={setTab} label="Slide group" options={[{ value: "main", label: `Main · ${mainCount}` }, { value: "aux", label: `Auxiliary · ${auxCount}` }]} />
          </div>
          <ol className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-4">
            {list.map((s, i) => (
              <li key={s.id}>
                <button
                  onClick={() => setSelected(s.id)}
                  aria-current={s.id === selected}
                  className={`flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${s.id === selected ? "border-accent/60 bg-surface-2" : s.needsAttribution && !s.author ? "border-warn/50 bg-warn/5" : "border-transparent hover:bg-surface"}`}
                >
                  <span className="w-3 shrink-0 text-center text-[11px] text-faint">{tab === "main" ? i + 1 : ""}</span>
                  <span className="w-[72px] shrink-0 overflow-hidden rounded ring-1 ring-white/10"><SlideView slide={s} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} /></span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-xs font-medium leading-snug">{s.heading}</span>
                    <span className={`block text-[11px] ${s.needsAttribution && !s.author ? "text-warn" : "text-muted"}`}>
                      {KIND_LABEL[s.layout]}{s.needsAttribution && !s.author ? " · Needs attribution" : ""}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </aside>

        <section className="flex min-h-0 flex-col items-center justify-center overflow-y-auto p-8">
          {slide ? (
            <div className="w-full max-w-[860px]">
              <div className="mb-3 flex items-center justify-between text-xs text-muted">
                <span>{slide.kind === "main" ? `Slide ${index} of ${mainCount}` : "Auxiliary"} · {KIND_LABEL[slide.layout]}</span>
                {slide.source && <span className="rounded-full border border-line px-3 py-1">Source: {slide.source}</span>}
              </div>
              <div className="overflow-hidden rounded-xl ring-1 ring-white/10">
                <SlideView slide={slide} theme={deck.theme} visuals={deck.visuals} accent={deck.accent} showSource />
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">This presentation has no slides yet.</p>
          )}
        </section>

        <aside className="min-h-0 overflow-y-auto border-l border-line bg-sidebar p-4" aria-label="Slide settings">
          <h2 className="text-sm font-medium">Slide settings</h2>
          {slide && (
            <div className="mt-4 space-y-5">
              {!["quote", "scripture", "title", "closing"].includes(slide.layout) && (
                <>
                  <div>
                    <p className="mb-2 text-xs text-muted">Layout</p>
                    <div className="grid grid-cols-2 gap-2">
                      {LAYOUTS.map((l) => (
                        <button key={l.value} aria-pressed={slide.layout === l.value} onClick={() => patch({ layout: l.value })} className={`rounded-lg border p-1.5 text-left text-[11px] ${slide.layout === l.value ? "border-ink bg-surface-2" : "border-line hover:border-faint"}`}>
                          <span className="mb-1 block h-8 rounded bg-canvas" />
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-xs text-muted">Variant</p>
                    <Segmented<Variant> value={slide.variant} onChange={(v) => patch({ variant: v })} label="Variant" options={[{ value: "left", label: "Left" }, { value: "centred", label: "Centred" }]} />
                  </div>
                </>
              )}

              <Text label={slide.layout === "quote" || slide.layout === "scripture" ? "Text" : "Heading"} value={slide.heading} onChange={(v) => patch({ heading: v })} />
              {slide.layout === "quote" && (
                <>
                  <Text label="Author" value={slide.author ?? ""} onChange={(v) => patch({ author: v || undefined, needsAttribution: v ? false : slide.needsAttribution })} placeholder="Who said it?" />
                  <Text label="Author note" value={slide.authorNote ?? ""} onChange={(v) => patch({ authorNote: v || undefined })} />
                </>
              )}
              {slide.layout !== "quote" && slide.layout !== "list" && <Text label="Supporting text" value={slide.text ?? ""} onChange={(v) => patch({ text: v || undefined })} />}
              {slide.layout === "list" && (
                <label className="block">
                  <span className="mb-1.5 block text-xs text-muted">Items, one per line</span>
                  <textarea rows={4} value={(slide.items ?? []).join("\n")} onChange={(e) => patch({ items: e.target.value.split("\n").filter(Boolean) })} className="w-full resize-none rounded-lg border border-line bg-surface p-2.5 text-[13px] focus:border-accent/60 focus:outline-none" />
                </label>
              )}

              <Button className="w-full justify-start" variant="secondary" disabled><ImagePlus className="size-4" aria-hidden />Add image (optional)</Button>
              <Button className="w-full" variant="secondary" onClick={regenerate}><RefreshCw className="size-4" aria-hidden />Regenerate this slide</Button>
              {flash && <p role="status" className="text-xs text-ok">{flash}</p>}
            </div>
          )}
          <p className="mt-8 text-[11px] leading-relaxed text-faint">Changes save automatically. <Link to={`/p/${deck.id}/live`} className="underline underline-offset-2">Go to presenter view</Link></p>
        </aside>
      </div>
    </div>
  );
}

function Text({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-muted">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] placeholder:text-faint focus:border-accent/60 focus:outline-none" />
    </label>
  );
}
