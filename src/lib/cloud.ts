import { collection, deleteDoc, doc, onSnapshot, setDoc, type Unsubscribe } from "firebase/firestore";
import { db } from "./firebase";
import type { Presentation, SessionRecord, Settings } from "./types";

/**
 * Per-person data in Firestore:
 *   users/{uid}/presentations/{id}
 *   users/{uid}/sessions/{id}
 *   users/{uid}/settings/main
 * Rules only let a signed-in person read and write their own branch.
 */

const WRITE_DELAY_MS = 700;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

/** Edits in the review screen arrive on every keystroke, so writes for one document are batched. */
function debounced(key: string, write: () => Promise<void>) {
  const old = timers.get(key);
  if (old) clearTimeout(old);
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key);
      write().catch((e) => console.error("Could not save to the cloud", e));
    }, WRITE_DELAY_MS),
  );
}

/** True while a local edit to this presentation has not been written yet. */
export function hasPendingWrite(id: string): boolean {
  return timers.has(`p:${id}`);
}

export function savePresentationCloud(uid: string, p: Presentation) {
  if (!db) return;
  const ref = doc(db, "users", uid, "presentations", p.id);
  debounced(`p:${p.id}`, () => setDoc(ref, p));
}

export function addSessionCloud(uid: string, s: SessionRecord) {
  if (!db) return;
  setDoc(doc(db, "users", uid, "sessions", s.id), s).catch((e) => console.error("Could not save to the cloud", e));
}

export function saveSettingsCloud(uid: string, s: Settings) {
  if (!db) return;
  debounced("settings", () => setDoc(doc(db!, "users", uid, "settings", "main"), s));
}

/**
 * Deletes the cloud copy. A save still waiting to be written is cancelled first; otherwise it would
 * land after the delete and bring the presentation back.
 */
export function deletePresentationCloud(uid: string, id: string) {
  const pending = timers.get(`p:${id}`);
  if (pending) {
    clearTimeout(pending);
    timers.delete(`p:${id}`);
  }
  if (!db) return;
  deleteDoc(doc(db, "users", uid, "presentations", id)).catch((e) => console.error("Could not delete", e));
}

export function deleteSessionCloud(uid: string, id: string) {
  if (!db) return;
  deleteDoc(doc(db, "users", uid, "sessions", id)).catch((e) => console.error("Could not delete", e));
}

interface Listeners {
  onPresentations: (list: Presentation[]) => void;
  onSessions: (list: SessionRecord[]) => void;
  onSettings: (s: Settings | null) => void;
}

/** Starts live listeners for one person. Returns a function that stops them. */
export function subscribeCloud(uid: string, l: Listeners): Unsubscribe {
  if (!db) return () => {};
  const stops = [
    onSnapshot(collection(db, "users", uid, "presentations"), (snap) => l.onPresentations(snap.docs.map((d) => d.data() as Presentation))),
    onSnapshot(collection(db, "users", uid, "sessions"), (snap) => l.onSessions(snap.docs.map((d) => d.data() as SessionRecord))),
    onSnapshot(doc(db, "users", uid, "settings", "main"), (snap) => l.onSettings(snap.exists() ? (snap.data() as Settings) : null)),
  ];
  return () => stops.forEach((stop) => stop());
}
