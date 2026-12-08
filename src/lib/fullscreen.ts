import { useEffect, useState } from "react";

/**
 * Full screen for the presentation. Browsers only allow it from a click or a key press, so it is offered
 * as a button and the F key, never started on its own.
 */
export function toggleFullscreen(el: HTMLElement = document.documentElement): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  else void el.requestFullscreen?.().catch(() => undefined);
}

export function exitFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}

export function useIsFullscreen(): boolean {
  const [on, setOn] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const update = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  return on;
}

/** Window features for a presentation window as large as the screen. */
export function screenSizedPopup(): string {
  const w = window.screen?.availWidth || 1280;
  const h = window.screen?.availHeight || 720;
  return `popup,width=${w},height=${h},left=0,top=0`;
}
