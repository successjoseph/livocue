import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { defaultSettings, seedPresentations, seedSessions } from "./mockData";
import type { Presentation, SessionRecord, Settings, User } from "./types";

interface State {
  user: User | null;
  presentations: Presentation[];
  sessions: SessionRecord[];
  settings: Settings;
}

interface Store extends State {
  signIn: (user: User) => void;
  signOut: () => void;
  savePresentation: (p: Presentation) => void;
  addSession: (s: SessionRecord) => void;
  saveSettings: (s: Settings) => void;
  updateUser: (u: User) => void;
}

const KEY = "livocue:v1";
const initial: State = { user: null, presentations: seedPresentations, sessions: seedSessions, settings: defaultSettings };

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial, ...(JSON.parse(raw) as Partial<State>) };
  } catch {
    /* ignore corrupt storage and start fresh */
  }
  return initial;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const signIn = useCallback((user: User) => setState((s) => ({ ...s, user })), []);
  const signOut = useCallback(() => setState((s) => ({ ...s, user: null })), []);
  const updateUser = useCallback((user: User) => setState((s) => ({ ...s, user })), []);
  const saveSettings = useCallback((settings: Settings) => setState((s) => ({ ...s, settings })), []);
  const addSession = useCallback((session: SessionRecord) => setState((s) => ({ ...s, sessions: [session, ...s.sessions] })), []);
  const savePresentation = useCallback(
    (p: Presentation) =>
      setState((s) => {
        const exists = s.presentations.some((x) => x.id === p.id);
        const next = { ...p, editedAt: Date.now() };
        return { ...s, presentations: exists ? s.presentations.map((x) => (x.id === p.id ? next : x)) : [next, ...s.presentations] };
      }),
    [],
  );

  const value = useMemo<Store>(
    () => ({ ...state, signIn, signOut, savePresentation, addSession, saveSettings, updateUser }),
    [state, signIn, signOut, savePresentation, addSession, saveSettings, updateUser],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}
