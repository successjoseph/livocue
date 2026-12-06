import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { auth, authConfigured, googleProvider } from "./firebase";
import { useStore } from "./store";

interface AuthApi {
  configured: boolean;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (name: string, email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  startDemo: () => void;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthApi | null>(null);

const DEMO_USER = { name: "Demo Presenter", email: "demo@livocue.app", demo: true } as const;

const MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "That email and password don't match.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/user-not-found": "That email and password don't match.",
  "auth/wrong-password": "That email and password don't match.",
  "auth/email-already-in-use": "An account with this email already exists. Try signing in.",
  "auth/weak-password": "Use at least 8 characters for your password.",
  "auth/too-many-requests": "Too many attempts. Wait a moment and try again.",
  "auth/network-request-failed": "Can't reach the server. Check your connection.",
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups and try again.",
  "auth/operation-not-allowed": "This sign-in method isn't switched on yet.",
  "auth/configuration-not-found": "Sign-in isn't set up yet. Use the demo for now.",
};

/** Turns a Firebase error into one short sentence for the form. Returns "" when the person simply closed the popup. */
export function authMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return "";
  return MESSAGES[code] ?? "Something went wrong. Try again.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, signIn, signOut: clearUser } = useStore();
  const userRef = useRef(user);
  userRef.current = user;

  // Mirror the Firebase session into the store, which the rest of the app reads.
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (fb) => {
      if (fb) {
        signIn({ name: fb.displayName || fb.email?.split("@")[0] || "You", email: fb.email ?? "", uid: fb.uid });
      } else if (!userRef.current?.demo) {
        clearUser();
      }
    });
  }, [signIn, clearUser]);

  const signInEmail = useCallback(async (email: string, password: string) => {
    if (!auth) throw { code: "auth/configuration-not-found" };
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUpEmail = useCallback(async (name: string, email: string, password: string) => {
    if (!auth) throw { code: "auth/configuration-not-found" };
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    signIn({ name, email, uid: cred.user.uid });
  }, [signIn]);

  const signInGoogle = useCallback(async () => {
    if (!auth) throw { code: "auth/configuration-not-found" };
    await signInWithPopup(auth, googleProvider);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!auth) throw { code: "auth/configuration-not-found" };
    await sendPasswordResetEmail(auth, email);
  }, []);

  const startDemo = useCallback(() => signIn({ ...DEMO_USER }), [signIn]);

  const signOut = useCallback(async () => {
    if (auth && auth.currentUser) await firebaseSignOut(auth);
    clearUser();
  }, [clearUser]);

  const value = useMemo<AuthApi>(
    () => ({ configured: authConfigured, signInEmail, signUpEmail, signInGoogle, resetPassword, startDemo, signOut }),
    [signInEmail, signUpEmail, signInGoogle, resetPassword, startDemo, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
