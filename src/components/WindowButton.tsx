import { Check, ChevronDown, Monitor, MonitorUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { canListDisplays, listDisplays, openPresentationWindow, pickDisplay, rememberDisplay, rememberedDisplay, type Display } from "../lib/displays";
import { Button } from "./ui";

/**
 * Opens the presentation window on the chosen display (WIN-01). The first click asks the browser for
 * the list of screens; after that the window goes straight to the remembered one.
 */
export function WindowButton({ deckId }: { deckId: string }) {
  const [open, setOpen] = useState(false);
  const [displays, setDisplays] = useState<Display[] | null>(null);
  const [chosen, setChosen] = useState(rememberedDisplay);
  const [note, setNote] = useState("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  async function load(): Promise<Display[]> {
    const { displays: found, permitted } = await listDisplays();
    setDisplays(found);
    setNote(
      !canListDisplays()
        ? "This browser can only open the window on this screen. Drag it to the projector, then press Full screen."
        : !permitted
          ? "Allow window management when the browser asks, to choose a screen."
          : found.length === 1
            ? "Only one display is connected."
            : "",
    );
    return found;
  }

  async function present(d?: Display) {
    const list = displays ?? (await load());
    const target = d ?? pickDisplay(list, chosen);
    if (d) {
      rememberDisplay(d.id);
      setChosen(d.id);
    }
    openPresentationWindow(deckId, target);
    setOpen(false);
  }

  const current = displays ? pickDisplay(displays, chosen) : null;

  return (
    <div ref={box} className="relative flex">
      <Button size="sm" variant="secondary" className="rounded-r-none" onClick={() => void present()} title={current ? `Open on ${current.label}` : "Open the presentation window"}>
        <MonitorUp className="size-3.5" aria-hidden />Window
      </Button>
      <Button
        size="sm"
        variant="secondary"
        className="rounded-l-none border-l-0 px-1.5"
        aria-label="Choose display"
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          if (!displays) void load();
        }}
      >
        <ChevronDown className="size-3.5" aria-hidden />
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-72 rounded-xl border border-line bg-surface p-1.5 shadow-xl">
          <p className="px-2 pb-1 pt-0.5 text-[11px] uppercase tracking-[0.12em] text-muted">Show slides on</p>
          {!displays && <p className="px-2 py-1.5 text-xs text-muted">Finding displays…</p>}
          {displays?.map((d) => (
            <button key={d.id} role="menuitemradio" aria-checked={current?.id === d.id} onClick={() => void present(d)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-surface-2">
              <Monitor className="size-4 shrink-0 text-muted" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{d.label}</span>
                <span className="block text-[11px] text-faint">{d.width} × {d.height}{d.current ? " · this screen" : ""}{d.primary ? " · main" : ""}</span>
              </span>
              {current?.id === d.id && <Check className="size-4 text-accent" aria-hidden />}
            </button>
          ))}
          {note && <p className="px-2 pb-1 pt-1.5 text-[11px] leading-relaxed text-faint">{note}</p>}
        </div>
      )}
    </div>
  );
}
