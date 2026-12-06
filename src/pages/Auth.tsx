import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Logo } from "../components/Brand";
import { SlideView } from "../components/SlideView";
import { Button, Field, Input } from "../components/ui";
import { q4Slides } from "../lib/mockData";
import { useStore } from "../lib/store";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  return local.split(/[._-]+/).filter(Boolean).map((p) => p[0]!.toUpperCase() + p.slice(1)).join(" ") || "You";
}

function AuthLayout({ headline, body, children }: { headline: string; body: string; children: React.ReactNode }) {
  return (
    <div className="grid h-full grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-sidebar lg:block" aria-hidden="true">
        <div className="absolute inset-0 grid place-items-center p-12 opacity-90">
          <div className="w-full max-w-[640px] rotate-[-3deg] overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10">
            <SlideView slide={q4Slides[1]!} theme="chalk" />
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/40 to-transparent" />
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
    </div>
  );
}

export function Login() {
  const { user, signIn } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(email)) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    signIn({ name: nameFromEmail(email), email });
    navigate("/");
  }

  return (
    <AuthLayout headline="Present like you rehearsed it." body="LivoCue listens while you speak and brings up the right slide, quote or verse at the right moment.">
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1 text-sm text-muted">Sign in to prepare and present.</p>
      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        <Field label="Email"><Input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password"><Input type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <Button type="submit" variant="primary" className="w-full">Sign in</Button>
      </form>
      <p className="mt-5 text-center text-xs text-muted">
        New to LivoCue? <Link to="/register" className="text-ink underline underline-offset-2">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

export function Register() {
  const { user, signIn } = useStore();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter your full name.");
    if (!EMAIL.test(email)) return setError("Enter a valid email address.");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    signIn({ name: name.trim(), email });
    navigate("/");
  }

  return (
    <AuthLayout headline="Spend your time on the talk, not the slides." body="Drop in your notes. LivoCue builds the deck, then keeps up with you live.">
      <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-muted">Free to start. No card needed.</p>
      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        <Field label="Full name"><Input autoComplete="name" placeholder="e.g. Ada Okafor" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Email"><Input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password"><Input type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <Button type="submit" variant="primary" className="w-full">Create account</Button>
      </form>
      <p className="mt-5 text-center text-xs text-muted">
        Already have an account? <Link to="/login" className="text-ink underline underline-offset-2">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
