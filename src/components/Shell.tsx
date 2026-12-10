import { ChevronLeft, History, Home, Layers, LogOut, Menu, Mic, Settings as Cog, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { initials } from "../lib/format";
import { useAuth } from "../lib/auth";
import { useStore } from "../lib/store";
import { PLAN } from "../lib/types";
import { Logo } from "./Brand";

const NAV = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/presentations", label: "Presentations", icon: Layers, end: false },
  { to: "/sessions", label: "Sessions", icon: History, end: false },
  { to: "/settings", label: "Settings", icon: Cog, end: false },
];

/** Test bench shown only in demo mode. */
const LAB = { to: "/lab/speech", label: "Speech lab", icon: Mic, end: false };

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useStore();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function AppShell() {
  const { user, presentations } = useStore();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  // The plan limit is per presentation, so the meter shows the most recent one.
  const shown = Math.min(presentations[0]?.files.length ?? 0, PLAN.maxFiles);
  // On phones the sidebar is a drawer; it closes whenever the page changes.
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="flex h-full flex-col md:flex-row">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-sidebar px-3 md:hidden">
        <Logo size="sm" />
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          className="grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </header>

      {menuOpen && <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setMenuOpen(false)} aria-hidden />}

      <aside
        id="main-menu"
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] shrink-0 flex-col border-r border-line bg-sidebar p-3 transition-transform duration-200 md:static md:z-auto md:w-[220px] md:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between px-2 py-3">
          <Logo />
          <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink md:hidden">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <nav aria-label="Main" className="mt-3 flex flex-col gap-1">
          {(user?.demo ? [...NAV, LAB] : NAV).map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-11 items-center gap-2.5 md:h-9 rounded-lg px-2.5 text-[13px] transition-colors ${isActive ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface hover:text-ink"}`
              }
            >
              <Icon className="size-4" strokeWidth={1.8} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="rounded-xl border border-line bg-surface p-3">
            <div className="flex items-baseline justify-between text-[13px]">
              <span className="font-medium">{PLAN.name} plan</span>
              <span className="text-xs text-muted">{shown} of {PLAN.maxFiles} files</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-valuemin={0} aria-valuemax={PLAN.maxFiles} aria-valuenow={shown}>
              <div className="h-full rounded-full bg-ink" style={{ width: `${(shown / PLAN.maxFiles) * 100}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">{PLAN.maxFileMb} MB per file</p>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl px-1.5 py-1">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-medium">{initials(user?.name ?? "")}</span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-medium">{user?.name}</p>
              <p className="truncate text-[11px] text-muted">{user?.email}</p>
            </div>
            <button
              onClick={() => {
                void signOut().then(() => navigate("/login"));
              }}
              aria-label="Sign out"
              className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-ink"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1080px] px-4 py-5 sm:px-6 md:px-10 md:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

const STEPS = ["Prepare", "Review", "Present"] as const;

/** Top bar for the Prepare, Review and Present stages. */
export function StageBar({ step, title, subtitle, back = { to: "/presentations", label: "Presentations" }, children }: {
  step?: 1 | 2 | 3;
  title?: string;
  subtitle?: string;
  back?: { to: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <header className="relative flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line px-3 sm:px-4">
      <Link to={back.to} className="flex shrink-0 items-center gap-1 text-[13px] text-muted hover:text-ink" aria-label={`Back to ${back.label}`}>
        <ChevronLeft className="size-4" aria-hidden />
        <span className="hidden sm:inline">{back.label}</span>
      </Link>
      {title && (
        <div className="mr-auto min-w-0 border-l border-line pl-3 leading-tight sm:ml-2 sm:pl-4">
          <p className="truncate text-[13px] font-medium">{title}</p>
          {subtitle && <p className="truncate text-[11px] text-muted">{subtitle}</p>}
        </div>
      )}
      {step && <ol className="flex items-center gap-2 text-xs sm:gap-3 lg:absolute lg:left-1/2 lg:-translate-x-1/2" aria-label="Progress">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const active = n === step;
          return (
            <li key={label} className="flex items-center gap-3" aria-current={active ? "step" : undefined}>
              <span className="flex items-center gap-2">
                <span className={`grid size-5 place-items-center rounded-full text-[11px] font-semibold ${active ? "bg-accent text-[#1a0d02]" : n < step ? "bg-ok/25 text-ok" : "bg-surface-2 text-muted"}`}>{n}</span>
                <span className={`${active ? "text-ink" : "hidden text-muted sm:inline"}`}>{label}</span>
              </span>
              {n < 3 && <span className="h-px w-4 bg-line sm:w-10" />}
            </li>
          );
        })}
      </ol>}
      <div className="flex shrink-0 items-center gap-2">{children ?? <span className="hidden sm:block"><Logo size="sm" /></span>}</div>
    </header>
  );
}
