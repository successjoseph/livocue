import { AlertCircle, Check, FileText, Loader2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { StageBar } from "../components/Shell";
import { SlideView } from "../components/SlideView";
import { Button, Field, Input, Segmented } from "../components/ui";
import { q4Slides } from "../lib/mockData";
import { AiError, aiAvailable, aiSpeech } from "../lib/ai";
import { applySpeech, judgeSpeech, speechRequest } from "../lib/speechWriter";
import { prepareDeck, prepareDeckAI } from "../lib/prepare";
import { ReadError, readDocumentPages } from "../lib/readDocument";
import { attachSections, joinPages, sectionRef, splitSections, type DocPage } from "../lib/sections";
import { ACCEPT, screenFiles } from "../lib/planLimits";
import { useStore } from "../lib/store";
import { DEFAULT_TEMPLATE, TEMPLATES, getTemplate } from "../lib/templates";
import { PLAN, type Accent, type Theme, type Visuals } from "../lib/types";


interface Item {
  id: string;
  name: string;
  size: number;
  status: "processing" | "ready" | "error";
  progress: number;
  error?: string;
  text: string;
  /** The text page by page, for sections with page numbers (DOC-01). */
  pages: DocPage[];
}

const mb = (n: number) => (n / 1024 / 1024).toFixed(1);
/** Small files show in KB, so a 38 KB file does not read as 0.0 MB. */
const sizeLabel = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${mb(n)} MB`);
const stem = (name: string) => name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");

export function NewPresentation() {
  const { user, savePresentation } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState<"files" | "look" | "preparing">("files");
  const [writing, setWriting] = useState(false);
  const [tab, setTab] = useState<"upload" | "paste">(params.get("tab") === "paste" ? "paste" : "upload");
  const [items, setItems] = useState<Item[]>([]);
  const [pasted, setPasted] = useState("");
  const [title, setTitle] = useState("");
  const [presenter, setPresenter] = useState(user?.name ?? "");
  const [titleTouched, setTitleTouched] = useState(false);
  const [notice, setNotice] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const [templateId, setTemplateId] = useState<string>(DEFAULT_TEMPLATE);
  const [theme, setTheme] = useState<Theme>("chalk");
  const [visuals, setVisuals] = useState<Visuals>("illustrations");
  const [accent, setAccent] = useState<Accent>("valley-dusk");
  const template = getTemplate(templateId);
  /** Switching template resets colour and accent to that template's first choices. */
  function chooseTemplate(id: string) {
    const t = getTemplate(id);
    setTemplateId(t.id);
    setTheme(t.palettes[0]!.id);
    setAccent(t.accents[0]!.id);
  }
  const [progress, setProgress] = useState(0);
  const [prepError, setPrepError] = useState("");

  const suggested = items.find((i) => i.status === "ready")?.name;
  useEffect(() => {
    if (!titleTouched && suggested) setTitle(stem(suggested).replace(/^\w/, (c) => c.toUpperCase()));
  }, [suggested, titleTouched]);

  function addFiles(list: FileList | File[]) {
    const incoming = Array.from(list);
    const { accepted, problems } = screenFiles(incoming, items.length);
    setNotice(problems.join(" "));

    for (const f of accepted) {
      const id = `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((cur) => [...cur, { id, name: f.name, size: f.size, status: "processing", progress: 8, text: "", pages: [] }]);
      const read = readDocumentPages(f);
      let p = 8;
      const timer = setInterval(() => {
        p = Math.min(92, p + 6);
        setItems((cur) => cur.map((i) => (i.id === id && i.status === "processing" ? { ...i, progress: p } : i)));
      }, 220);
      Promise.all([read, new Promise((r) => setTimeout(r, 500))])
        .then(([pages]) => setItems((cur) => cur.map((i) => (i.id === id ? { ...i, status: "ready", progress: 100, text: joinPages(pages), pages } : i))))
        .catch((e) =>
          setItems((cur) =>
            cur.map((i) => (i.id === id ? { ...i, status: "error", error: e instanceof ReadError ? e.message : "Couldn't read text from this file. Try a text-based PDF or Word file." } : i)),
          ),
        )
        .finally(() => clearInterval(timer));
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    addFiles(e.dataTransfer.files);
  }

  const readyItems = items.filter((i) => i.status === "ready");
  const hasContent = tab === "upload" ? readyItems.length > 0 : pasted.trim().length >= 20;
  const busy = items.some((i) => i.status === "processing");
  const canContinue = hasContent && !busy && title.trim() !== "" && presenter.trim() !== "";

  const preview = useMemo(
    () => [
      { ...q4Slides[0]!, heading: title.trim() || "Your presentation", text: presenter || undefined },
      q4Slides[1]!,
      q4Slides.find((s) => s.layout === "quote")!,
    ],
    [title, presenter],
  );

  async function prepare(useAi = true) {
    setStep("preparing");
    setPrepError("");
    setProgress(6);
    const files = tab === "paste" ? ["Pasted text"] : readyItems.map((i) => i.name);
    const plain = tab === "paste" ? pasted : readyItems.map((i) => i.text).filter(Boolean).join("\n\n");
    const labelled = tab === "paste" ? pasted : readyItems.filter((i) => i.text).map((i) => `[File: ${i.name}]\n${i.text}`).join("\n\n");
    const base = { title: title.trim(), presenter: presenter.trim(), files, text: plain, template: templateId, theme, visuals, accent };
    const timer = setInterval(() => setProgress((p) => Math.min(90, p + 3)), 500);
    try {
      const ai = useAi && aiAvailable() && !user?.demo;
      let deck = ai ? await prepareDeckAI({ ...base, text: labelled }) : prepareDeck(base);
      deck.script = plain;
      deck.scriptSource = "notes";
      // DOC-01, DOC-02: divide the documents into sections with file and page, and point each slide at its own.
      const sections = tab === "paste" ? splitSections("Pasted text", [{ text: pasted }]) : readyItems.flatMap((i) => splitSections(i.name, i.pages));
      deck.slides = attachSections(deck.slides, sections);
      deck.sections = sections.map(sectionRef);
      // Notes, not a speech: have the AI write what to say, so the teleprompter has a script (AIL-05).
      if (ai && !judgeSpeech(plain).speech) {
        setWriting(true);
        try {
          const { sections } = await aiSpeech(speechRequest(deck));
          deck = applySpeech(deck, sections);
        } catch {
          // The slides are ready; the teleprompter falls back to the notes. The speech can be written later from Review.
        }
      }
      savePresentation(deck);
      navigate(`/p/${deck.id}`, { replace: true });
    } catch (e) {
      setPrepError(e instanceof AiError ? aiMessage(e) : "Something went wrong while preparing the slides.");
    } finally {
      clearInterval(timer);
    }
  }

  if (step === "preparing") {
    const simple = user?.demo || !aiAvailable();
    return (
      <div className="flex h-full flex-col">
        <StageBar step={1} back={{ to: "/presentations", label: "Presentations" }} />
        <div className="grid flex-1 place-items-center px-6">
          {prepError ? (
            <div className="w-full max-w-sm text-center" role="alert">
              <AlertCircle className="mx-auto size-6 text-bad" aria-hidden />
              <h1 className="mt-4 text-lg font-semibold">Couldn't prepare your slides</h1>
              <p className="mt-1 text-sm text-muted">{prepError}</p>
              <div className="mt-6 flex flex-col gap-2">
                <Button variant="primary" onClick={() => void prepare(true)}>Try again</Button>
                <Button onClick={() => void prepare(false)}>Build a simple deck instead</Button>
                <Button variant="ghost" onClick={() => setStep("look")}>Back</Button>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-sm text-center" role="status">
              <Loader2 className="mx-auto size-6 animate-spin text-accent" aria-hidden />
              <h1 className="mt-4 text-lg font-semibold">Preparing your slides</h1>
              <p className="mt-1 text-sm text-muted">{simple ? "Building a simple deck from your notes. Sign in with an account to have the AI write the slides." : writing ? "Your documents are notes rather than a speech, so the AI is writing what to say for the teleprompter." : "Reading your notes and writing the slides. This takes about half a minute."}</p>
              <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (step === "look") {
    return (
      <div className="flex h-full flex-col">
        <StageBar step={1} back={{ to: "/presentations", label: "Presentations" }} />
        <div className="grid flex-1 grid-cols-1 gap-8 overflow-y-auto p-4 sm:p-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 max-w-[760px]">
            <h1 className="text-[26px] font-semibold tracking-tight">Choose your look</h1>

            <Group label="Template">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {TEMPLATES.map((t) => (
                  <Choice key={t.id} selected={templateId === t.id} onClick={() => chooseTemplate(t.id)} label={t.name} hint={t.suits.slice(0, 2).join(" · ")}>
                    <SlideView slide={preview[0]!} template={t.id} theme={t.palettes[0]!.id} visuals={visuals} accent={t.accents[0]!.id} />
                  </Choice>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted">{template.description}</p>
            </Group>

            <Group label="Colour">
              <div className="grid grid-cols-3 gap-3">
                {template.palettes.map((p) => (
                  <Choice key={p.id} selected={theme === p.id} onClick={() => setTheme(p.id)} label={p.name} hint={p.mode === "dark" ? "Dark" : "Light"}>
                    <SlideView slide={preview[1]!} template={templateId} theme={p.id} visuals={visuals} accent={accent} />
                  </Choice>
                ))}
              </div>
            </Group>

            <Group label="Visuals">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {([["illustrations", "Illustrations"], ["photos", "Photos"], ["abstract", "Abstract"], ["none", "None"]] as [Visuals, string][]).map(([v, label]) => (
                  <Choice key={v} selected={visuals === v} onClick={() => setVisuals(v)} label={label}>
                    <SlideView slide={q4Slides[5]!} template={templateId} theme={theme} visuals={v} accent={accent} />
                  </Choice>
                ))}
              </div>
            </Group>

            <Group label="Accent">
              <div className="flex flex-wrap gap-3">
                {template.accents.map((a) => {
                  const mode = template.palettes.find((p) => p.id === theme)?.mode ?? "dark";
                  return (
                    <button
                      key={a.id}
                      aria-pressed={accent === a.id}
                      onClick={() => setAccent(a.id)}
                      className={`flex items-center gap-2.5 rounded-full border px-4 py-2 text-[13px] ${accent === a.id ? "border-ink bg-surface-2" : "border-line bg-surface text-muted hover:text-ink"}`}
                    >
                      <span className="size-4 rounded-full" style={{ background: mode === "dark" ? a.onDark.gradient : a.onLight.gradient }} />
                      {a.name}
                    </button>
                  );
                })}
              </div>
            </Group>

            <div className="mt-10 flex items-center justify-end gap-3">
              <Button variant="ghost" onClick={() => setStep("files")}>Back</Button>
              <Button variant="primary" onClick={() => void prepare(true)}>Prepare slides</Button>
            </div>
          </div>

          <aside className="rounded-2xl border border-line bg-sidebar p-4" aria-label="Preview">
            <div className="mb-3 flex items-baseline justify-between text-xs"><span className="font-medium">Preview</span><span className="text-faint">{template.name} · {template.palettes.find((p) => p.id === theme)?.name} · {template.accents.find((a) => a.id === accent)?.name}</span></div>
            <div className="space-y-3">
              {preview.map((s, i) => (
                <div key={i} className="overflow-hidden rounded-lg ring-1 ring-white/10"><SlideView slide={s} template={templateId} theme={theme} visuals={visuals} accent={accent} /></div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <StageBar step={1} back={{ to: "/presentations", label: "Presentations" }} />
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto w-full max-w-[600px]">
          <h1 className="text-[26px] font-semibold tracking-tight">New presentation</h1>

          <div className="mt-5 inline-flex">
            <Segmented value={tab} onChange={setTab} label="Add content by" options={[{ value: "upload", label: "Upload files" }, { value: "paste", label: "Paste text" }]} />
          </div>

          {tab === "upload" ? (
            <>
              <div
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={onDrop}
                className={`mt-4 flex flex-col items-center rounded-2xl border border-dashed px-6 py-12 text-center transition-colors ${drag ? "border-accent bg-accent/5" : "border-faint"}`}
              >
                <Upload className="size-5" aria-hidden />
                <p className="mt-3 text-sm font-medium">Drop your notes and documents here</p>
                <p className="mt-1 text-xs text-muted">or <button className="underline underline-offset-2 hover:text-ink" onClick={() => input.current?.click()}>browse files</button></p>
                <p className="mt-3 text-[11px] text-faint">PDF, Word or text · up to {PLAN.maxFiles} files &amp; {PLAN.maxFileMb} MB each</p>
                <input ref={input} type="file" multiple accept={ACCEPT.join(",")} className="sr-only" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} aria-label="Choose files" />
              </div>

              {notice && <p role="alert" className="mt-3 flex items-start gap-2 text-[13px] text-bad"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{notice}</p>}

              {items.length > 0 && (
                <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface" aria-label="Added files">
                  {items.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-4 py-3">
                      <FileText className="size-4 shrink-0 text-muted" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px]">{i.name}</p>
                        <p className={`text-[11px] ${i.status === "error" ? "text-bad" : "text-muted"}`}>
                          {i.status === "error" ? i.error : i.status === "processing" ? `${sizeLabel(i.size)} · Reading text` : sizeLabel(i.size)}
                        </p>
                      </div>
                      {i.status === "ready" && <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-xs"><Check className="size-3 text-ok" aria-hidden />Ready</span>}
                      {i.status === "processing" && <div className="h-1 w-20 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-warn transition-all" style={{ width: `${i.progress}%` }} /></div>}
                      {i.status === "error" && <button className="text-xs text-muted hover:text-ink" onClick={() => setItems((cur) => cur.filter((x) => x.id !== i.id))}>Remove</button>}
                      {i.status !== "error" && <button className="text-xs text-faint hover:text-ink" aria-label={`Remove ${i.name}`} onClick={() => setItems((cur) => cur.filter((x) => x.id !== i.id))}>×</button>}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <label className="mt-4 block">
              <span className="sr-only">Notes</span>
              <textarea value={pasted} onChange={(e) => setPasted(e.target.value)} rows={11} placeholder="Paste your notes or outline here. Separate each idea with a blank line." className="w-full resize-none rounded-2xl border border-line bg-surface p-4 text-sm placeholder:text-faint focus:border-accent/60 focus:outline-none" />
            </label>
          )}

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Presentation title" hint={!titleTouched && suggested ? `Suggested from ${suggested}` : undefined}>
              <Input value={title} onChange={(e) => { setTitle(e.target.value); setTitleTouched(true); }} placeholder="e.g. Q4 Business Review" />
            </Field>
            <Field label="Presenter name"><Input value={presenter} onChange={(e) => setPresenter(e.target.value)} placeholder="Your name" /></Field>
          </div>

          <div className="mt-8 flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
            <Button variant="primary" disabled={!canContinue} onClick={() => setStep("look")}>Continue</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function aiMessage(e: AiError): string {
  switch (e.code) {
    case "not-configured": return "The AI isn't set up on the server yet.";
    case "rate-limited": return "The AI is busy right now. Try again in a minute.";
    case "timeout": return "The AI took too long to answer.";
    case "network": return "Could not reach the AI service. Check your connection.";
    case "signed-out": return "Sign in with an account to use the AI.";
    case "no-text": return "There was not enough text to build slides from.";
    default: return "The AI couldn't turn these notes into slides.";
  }
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="mb-3 text-xs text-muted">{label}</h2>
      {children}
    </section>
  );
}

function Choice({ selected, onClick, label, hint, children }: { selected: boolean; onClick: () => void; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={selected} className={`rounded-xl border p-2 text-left transition-colors ${selected ? "border-ink bg-surface-2" : "border-line bg-surface hover:border-faint"}`}>
      <div className="overflow-hidden rounded-lg">{children}</div>
      <p className="mt-2 flex items-center gap-1.5 px-1 text-xs">{label}{selected && <Check className="size-3.5" aria-hidden />}</p>
      {hint && <p className="px-1 text-[11px] text-faint">{hint}</p>}
    </button>
  );
}
