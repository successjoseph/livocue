import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Play } from "lucide-react";
import { Logo } from "../components/Brand";
import loginPhoto from "../assets/figma/auth-login.jpg";
import registerPhoto from "../assets/figma/auth-register.jpg";
import { Button, Field, Input } from "../components/ui";
import { authMessage, useAuth } from "../lib/auth";
import { useStore } from "../lib/store";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#4285F4" d="M22.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h5.9a5.05 5.05 0 0 1-2.19 3.31v2.75h3.55c2.08-1.92 3.24-4.74 3.24-8.3Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.55-2.75c-.98.66-2.24 1.06-3.73 1.06-2.87 0-5.3-1.94-6.17-4.55H2.17v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.83 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.17a11 11 0 0 0 0 9.88l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.35c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.46 2.1 14.97 1 12 1A11 11 0 0 0 2.17 7.06l3.66 2.84C6.7 7.29 9.13 5.35 12 5.35Z" />
    </svg>
  );
}

function GoogleButton({ label, onError }: { label: string; onError: (m: string) => void }) {
  const { signInGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    onError("");
    try {
      await signInGoogle();
    } catch (e) {
      onError(authMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button type="button" onClick={go} disabled={busy} className="w-full">
      <GoogleMark />
      {label}
    </Button>
  );
}

function Divider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs text-faint" role="separator">
      <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** Small glass pill in the bottom-right corner that signs in as the demo account. */
function DemoButton() {
  const { startDemo } = useAuth();
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        startDemo();
        navigate("/");
      }}
      className="glass fixed bottom-4 right-4 z-10 inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs text-ink/90 transition hover:text-ink hover:brightness-125 active:scale-95"
    >
      <Play className="size-3" aria-hidden />
      Demo
    </button>
  );
}

function AuthLayout({ headline, body, photo, children }: { headline: string; body: string; photo: string; children: React.ReactNode }) {
  return (
    <div className="grid h-full grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-sidebar lg:block" aria-hidden="true">
        <img src={photo} alt="" className="absolute inset-0 size-full object-cover object-top" />
        <div className="absolute inset-0 bg-gradient-to-t from-canvas/95 via-canvas/45 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-canvas/70 to-transparent" />
        <div className="absolute left-8 top-7"><Logo /></div>
        <div className="absolute inset-x-8 bottom-10">
          <div className="mb-4 h-0.5 w-10 rounded bg-gradient-to-r from-pink to-accent" />
          <h2 className="max-w-md text-[34px] font-semibold leading-[1.1] tracking-tight">{headline}</h2>
          <p className="mt-3 max-w-md text-sm text-muted">{body}</p>
        </div>
      </section>
      <section className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-[360px]">
          <div className="mb-8 lg:hidden"><Logo /></div>
          {children}
        </div>
      </section>
      <DemoButton />
    </div>
  );
}

export function Login() {
  const { user } = useStore();
  const { signInEmail, resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setNote("");
    if (!EMAIL.test(email)) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    setError("");
    setBusy(true);
    try {
      await signInEmail(email.trim(), password);
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    setNote("");
    if (!EMAIL.test(email)) return setError("Enter your email above, then choose Forgot password.");
    setError("");
    try {
      await resetPassword(email.trim());
      setNote("If an account exists for that email, a reset link is on its way.");
    } catch (err) {
      setError(authMessage(err));
    }
  }

  return (
    <AuthLayout photo={loginPhoto} headline="Present like you rehearsed it." body="LivoCue listens while you speak and brings up the right slide, quote or verse at the right moment.">
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1 text-sm text-muted">Sign in to prepare and present.</p>
      <div className="mt-7"><GoogleButton label="Continue with Google" onError={setError} /></div>
      <Divider />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email"><Input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password"><Input type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        {note && <p role="status" className="text-sm text-ok">{note}</p>}
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
        <button type="button" onClick={forgot} className="block w-full text-center text-xs text-muted underline underline-offset-2 hover:text-ink">Forgot password?</button>
      </form>
      <p className="mt-5 text-center text-xs text-muted">
        New to LivoCue? <Link to="/register" className="text-ink underline underline-offset-2">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

export function Register() {
  const { user } = useStore();
  const { signUpEmail } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter your full name.");
    if (!EMAIL.test(email)) return setError("Enter a valid email address.");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    setError("");
    setBusy(true);
    try {
      await signUpEmail(name.trim(), email.trim(), password);
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout photo={registerPhoto} headline="Spend your time on the talk, not the slides." body="Drop in your notes. LivoCue builds the deck, then keeps up with you live.">
      <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-muted">Free to start. No card needed.</p>
      <div className="mt-7"><GoogleButton label="Sign up with Google" onError={setError} /></div>
      <Divider />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Full name"><Input autoComplete="name" placeholder="e.g. Ada Okafor" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Email"><Input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password"><Input type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? "Creating account…" : "Create account"}</Button>
      </form>
      <p className="mt-5 text-center text-xs text-muted">
        Already have an account? <Link to="/login" className="text-ink underline underline-offset-2">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
