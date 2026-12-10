import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { addSessionCloud, deletePresentationCloud, deleteSessionCloud, hasPendingWrite, savePresentationCloud, saveSettingsCloud, subscribeCloud } from "./cloud";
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
  /** Removes a presentation from this device and the account. With `withSessions`, its session records go too. */
  deletePresentation: (id: string, withSessions: boolean) => void;
  deleteSession: (id: string) => void;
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
  const uid = state.user?.uid;
  const uidRef = useRef(uid);
  uidRef.current = uid;

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  // Signed-in people (not the demo) get their data from Firestore, live.
  useEffect(() => {
    if (!uid) return;
    return subscribeCloud(uid, {
      onPresentations: (remote) =>
        setState((s) => {
          // Keep the local copy of anything with an edit that has not been written yet.
          const merged = remote.map((r) => (hasPendingWrite(r.id) ? (s.presentations.find((x) => x.id === r.id) ?? r) : r));
          const localOnly = s.presentations.filter((x) => hasPendingWrite(x.id) && !remote.some((r) => r.id === x.id));
          return { ...s, presentations: [...localOnly, ...merged].sort((a, b) => b.editedAt - a.editedAt) };
        }),
      onSessions: (remote) => setState((s) => ({ ...s, sessions: [...remote].sort((a, b) => b.date - a.date) })),
      onSettings: (remote) => remote && setState((s) => ({ ...s, settings: { ...defaultSettings, ...remote } })),
    });
  }, [uid]);

  const signIn = useCallback(
    (user: User) =>
      setState((s) => {
        if (s.user?.uid === user.uid && s.user?.demo === user.demo) return { ...s, user: { ...s.user, ...user } };
        // A different person: never show the previous person's data.
        if (user.demo) return { ...initial, user };
        return { ...initial, presentations: [], sessions: [], user };
      }),
    [],
  );
  const signOut = useCallback(() => setState({ ...initial }), []);
  const updateUser = useCallback((patch: User) => setState((s) => ({ ...s, user: s.user ? { ...s.user, ...patch } : patch })), []);
  const saveSettings = useCallback((settings: Settings) => {
    setState((s) => ({ ...s, settings }));
    if (uidRef.current) saveSettingsCloud(uidRef.current, settings);
  }, []);
  const addSession = useCallback((session: SessionRecord) => {
    setState((s) => ({ ...s, sessions: [session, ...s.sessions] }));
    if (uidRef.current) addSessionCloud(uidRef.current, session);
  }, []);
  const savePresentation = useCallback((p: Presentation) => {
    const next = { ...p, editedAt: Date.now() };
    setState((s) => {
      const exists = s.presentations.some((x) => x.id === p.id);
      return { ...s, presentations: exists ? s.presentations.map((x) => (x.id === p.id ? next : x)) : [next, ...s.presentations] };
    });
    if (uidRef.current) savePresentationCloud(uidRef.current, next);
  }, []);

  const stateRef = useRef(state);
  stateRef.current = state;
  const deletePresentation = useCallback((id: string, withSessions: boolean) => {
    const gone = withSessions ? stateRef.current.sessions.filter((x) => x.presentationId === id).map((x) => x.id) : [];
    if (uidRef.current) {
      deletePresentationCloud(uidRef.current, id);
      for (const sid of gone) deleteSessionCloud(uidRef.current, sid);
    }
    setState((s) => ({ ...s, presentations: s.presentations.filter((x) => x.id !== id), sessions: s.sessions.filter((x) => !gone.includes(x.id)) }));
  }, []);
  const deleteSession = useCallback((id: string) => {
    setState((s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== id) }));
    if (uidRef.current) deleteSessionCloud(uidRef.current, id);
  }, []);

  const value = useMemo<Store>(
    () => ({ ...state, signIn, signOut, savePresentation, addSession, saveSettings, updateUser, deletePresentation, deleteSession }),
    [state, signIn, signOut, savePresentation, addSession, saveSettings, updateUser, deletePresentation, deleteSession],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}
