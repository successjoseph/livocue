import type { Slide, Theme, Visuals } from "./types";

/** What the presentation window should show. Sent from the presenter view over a same-origin channel. */
export interface DisplayState {
  slide: Slide | null;
  theme: Theme;
  visuals: Visuals;
  blank: boolean;
}

type Message = { type: "state"; state: DisplayState } | { type: "hello" };

export function openDisplayChannel(presentationId: string) {
  const channel = new BroadcastChannel(`livocue:display:${presentationId}`);
  return {
    send(state: DisplayState) {
      channel.postMessage({ type: "state", state } satisfies Message);
    },
    requestState() {
      channel.postMessage({ type: "hello" } satisfies Message);
    },
    listen(onState: (s: DisplayState) => void, onHello?: () => void) {
      channel.onmessage = (e: MessageEvent<Message>) => {
        if (e.data.type === "state") onState(e.data.state);
        else onHello?.();
      };
    },
    close() {
      channel.close();
    },
  };
}
