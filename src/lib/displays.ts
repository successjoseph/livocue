/**
 * Choosing the screen for the presentation window (WIN-01, FR-068, FR-069, ADR 0002).
 *
 * Chrome and Edge can list every connected display through the Window Management API
 * (window.getScreenDetails). The browser asks the presenter once for permission. Other browsers only
 * know the current screen, so the window opens there and the presenter drags it across.
 */

export interface Display {
  id: string;
  label: string;
  primary: boolean;
  /** The screen this presenter view is on. */
  current: boolean;
  left: number;
  top: number;
  width: number;
  height: number;
}

interface ScreenDetailed extends Screen {
  label?: string;
  isPrimary?: boolean;
  isInternal?: boolean;
  availLeft: number;
  availTop: number;
}
interface ScreenDetails extends EventTarget {
  screens: ScreenDetailed[];
  currentScreen: ScreenDetailed;
}

export const canListDisplays = () => typeof window !== "undefined" && "getScreenDetails" in window;

const KEY = "livocue.display";
export const rememberedDisplay = () => localStorage.getItem(KEY) ?? "";
export const rememberDisplay = (id: string) => localStorage.setItem(KEY, id);

function fallback(): Display[] {
  const s = window.screen as ScreenDetailed;
  return [{ id: "current", label: "This screen", primary: true, current: true, left: s.availLeft ?? 0, top: s.availTop ?? 0, width: s.availWidth || 1280, height: s.availHeight || 720 }];
}

/** Lists the displays. May show the browser's permission prompt, so call it from a click. */
export async function listDisplays(): Promise<{ displays: Display[]; permitted: boolean }> {
  if (!canListDisplays()) return { displays: fallback(), permitted: false };
  try {
    const details = await (window as unknown as { getScreenDetails: () => Promise<ScreenDetails> }).getScreenDetails();
    const displays = details.screens.map((s, i) => ({
      id: `${s.label || "screen"}-${s.availLeft},${s.availTop}`,
      label: s.label || (s.isInternal ? "Built-in display" : `Display ${i + 1}`),
      primary: Boolean(s.isPrimary),
      current: s === details.currentScreen,
      left: s.availLeft,
      top: s.availTop,
      width: s.availWidth,
      height: s.availHeight,
    }));
    return { displays, permitted: true };
  } catch {
    return { displays: fallback(), permitted: false };
  }
}

/**
 * The display to use: the one chosen last time if it is still connected, otherwise the first screen
 * that is not showing the presenter view (a projector or second monitor), otherwise this screen.
 */
export function pickDisplay(displays: Display[], remembered = ""): Display {
  return displays.find((d) => d.id === remembered) ?? displays.find((d) => !d.current) ?? displays[0]!;
}

export function popupFeatures(d: Display): string {
  return `popup,left=${d.left},top=${d.top},width=${d.width},height=${d.height}`;
}

/** Opens (or moves) the presentation window on a display. The window offers full screen there. */
export function openPresentationWindow(deckId: string, d: Display): Window | null {
  const w = window.open(`/window/${deckId}?fs=1`, "livocue-window", popupFeatures(d));
  try {
    // An already-open window keeps its place; move it to the chosen display.
    w?.moveTo(d.left, d.top);
    w?.resizeTo(d.width, d.height);
  } catch {
    /* some browsers do not allow moving */
  }
  return w;
}
