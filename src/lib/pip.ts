/**
 * Document Picture-in-Picture: a small always-on-top window that can hold real page content.
 * Chrome and Edge have it. Safari and Firefox do not, so callers check pipSupported() first.
 */

interface PipApi {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
}

const api = (): PipApi | undefined => (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture;

export const pipSupported = () => Boolean(api());

/** Copies the page's styles into the new window so the same classes look the same there. */
function copyStyles(target: Window) {
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const css = Array.from(sheet.cssRules).map((r) => r.cssText).join("\n");
      const style = target.document.createElement("style");
      style.textContent = css;
      target.document.head.appendChild(style);
    } catch {
      if (sheet.href) {
        const link = target.document.createElement("link");
        link.rel = "stylesheet";
        link.href = sheet.href;
        target.document.head.appendChild(link);
      }
    }
  }
  target.document.documentElement.className = document.documentElement.className;
  target.document.body.className = document.body.className;
}

/** Must be called from a click or soon after one. Throws if the browser refuses. */
export async function openPip(width = 440, height = 680): Promise<Window> {
  const pip = api();
  if (!pip) throw new Error("not-supported");
  const win = await pip.requestWindow({ width, height });
  copyStyles(win);
  win.document.body.style.margin = "0";
  return win;
}
