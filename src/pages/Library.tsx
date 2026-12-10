import { ArrowRight, ClipboardList, Plus, Search, Trash2, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Cue } from "../components/Brand";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { SlideView } from "../components/SlideView";
import { Button, PageTitle, StatusPill } from "../components/ui";
import { dayMonth, greeting, shortDate, timeAgo } from "../lib/format";
import { useStore } from "../lib/store";
import type { Presentation } from "../lib/types";

function NewButton() {
  return (
    <Link to="/new">
      <Button variant="primary"><Plus className="size-4" aria-hidden />New presentation</Button>
    </Link>
  );
}

function Card({ p }: { p: Presentation }) {
  const { sessions, deletePresentation } = useStore();
  const [asking, setAsking] = useState(false);
  const runs = sessions.filter((s) => s.presentationId === p.id).length;
  const aux = p.slides.filter((s) => s.kind === "aux");
  const quotes = aux.filter((s) => s.layout === "quote").length;
  const verses = aux.filter((s) => s.layout === "scripture").length;
  const detail = [`${p.slides.filter((s) => s.kind === "main").length} slides`, quotes ? `${quotes} quote${quotes > 1 ? "s" : ""}` : "", verses ? `${verses} scripture${verses > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
  return (
    <div className="group relative">
      <Link to={`/p/${p.id}`} className="block rounded-2xl border border-line bg-surface p-2.5 transition-colors hover:border-faint">
        <div className="overflow-hidden rounded-xl">
          <SlideView slide={p.slides[0]!} template={p.template} theme={p.theme} visuals={p.visuals} accent={p.accent} />
        </div>
        <div className="flex items-start justify-between gap-3 px-1.5 pb-1 pt-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{p.title}</p>
            <p className="mt-0.5 truncate text-xs text-muted">{p.category ? `${p.category} · ${detail}` : timeAgo(p.editedAt)}</p>
            <p className="mt-0.5 text-xs text-faint">{timeAgo(p.editedAt)}</p>
          </div>
          <StatusPill status={p.status} />
        </div>
      </Link>
      <button
        type="button"
        onClick={() => setAsking(true)}
        aria-label={`Delete ${p.title}`}
        title="Delete"
        className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg bg-black/55 text-white/80 transition-opacity hover:bg-bad/80 hover:text-white pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
      {asking && (
        <ConfirmDelete
          title={`Delete “${p.title}”?`}
          option={runs ? `Also delete its ${runs} session record${runs > 1 ? "s" : ""} (summaries and transcripts)` : undefined}
          onCancel={() => setAsking(false)}
          onConfirm={(withSessions) => deletePresentation(p.id, withSessions)}
        >
          This removes the slides, script and sections from this device and from your account. It cannot be undone.
        </ConfirmDelete>
      )}
    </div>
  );
}

export function Home() {
  const { user, presentations, sessions } = useStore();
  const navigate = useNavigate();
  const first = user?.name.split(" ")[0] ?? "";
  const recent = presentations.slice(0, 3);
  const last = sessions[0];

  if (presentations.length === 0) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
        <Cue className="size-28" />
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Your first presentation is a few minutes away</h1>
        <p className="mt-3 max-w-md text-sm text-muted">Add your notes or documents. LivoCue prepares the slides, you review them, then present while it follows along.</p>
        <div className="mt-6 flex gap-3">
          <Button variant="primary" onClick={() => navigate("/new")}>Upload documents</Button>
          <Button onClick={() => navigate("/new?tab=paste")}>Paste text</Button>
        </div>
        <p className="mt-8 text-xs text-faint">1 Prepare — 2 Review — 3 Present</p>
      </div>
    );
  }

  return (
    <>
      <PageTitle action={<NewButton />}>{greeting()}, {first}</PageTitle>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          { to: "/new", icon: Upload, label: "Upload documents" },
          { to: "/new?tab=paste", icon: ClipboardList, label: "Paste text" },
        ].map(({ to, icon: Icon, label }) => (
          <Link key={label} to={to} className="flex items-center gap-4 rounded-2xl border border-line bg-surface px-5 py-4 transition-colors hover:border-faint">
            <span className="grid size-10 place-items-center rounded-lg bg-surface-2"><Icon className="size-[18px]" strokeWidth={1.8} aria-hidden /></span>
            <span className="flex-1 text-sm font-medium">{label}</span>
            <ArrowRight className="size-4 text-muted" aria-hidden />
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-sm font-medium">Continue where you left off</h2>
        <Link to="/presentations" className="text-xs text-muted underline underline-offset-2 hover:text-ink">View all presentations</Link>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {recent.map((p) => <Card key={p.id} p={p} />)}
      </div>

      {last && (
        <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-line bg-surface px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.12em] text-faint">Last session · {dayMonth(last.date)} · {last.minutes} min</p>
            <p className="mt-1 text-[15px] font-medium">{last.title === "Q4 Business Review" ? "Investor rehearsal" : last.title}</p>
            <p className="mt-0.5 truncate text-xs text-muted">{last.actionItems.length} action item{last.actionItems.length === 1 ? "" : "s"}{last.actionItems[0] ? `, including “${last.actionItems[1] ?? last.actionItems[0]}”` : ""}</p>
          </div>
          <Link to={`/sessions/${last.id}`} className="shrink-0"><Button>View summary</Button></Link>
        </div>
      )}
    </>
  );
}

export function Presentations() {
  const { presentations } = useStore();
  const [q, setQ] = useState("");
  const list = useMemo(() => presentations.filter((p) => `${p.title} ${p.category}`.toLowerCase().includes(q.toLowerCase())), [presentations, q]);

  return (
    <>
      <PageTitle action={<NewButton />}>Presentations</PageTitle>
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="text-xs text-muted">All presentations · {presentations.length}</p>
        <label className="relative w-full sm:w-60">
          <span className="sr-only">Search presentations</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search presentations" className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-[13px] placeholder:text-faint focus:border-accent/60 focus:outline-none" />
        </label>
      </div>
      {list.length === 0 ? (
        <p className="mt-16 text-center text-sm text-muted">No presentations match “{q}”.</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((p) => <Card key={p.id} p={p} />)}</div>
      )}
    </>
  );
}

export function Sessions() {
  const { sessions } = useStore();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const list = sessions.filter((s) => s.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageTitle
        action={
          <label className="relative w-full sm:w-60">
            <span className="sr-only">Search sessions</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sessions" className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-[13px] placeholder:text-faint focus:border-accent/60 focus:outline-none" />
          </label>
        }
      >
        Sessions
      </PageTitle>
      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="text-[11px] uppercase tracking-[0.1em] text-faint">
              <th className="px-5 py-3 font-medium">Presentation</th>
              <th className="px-3 py-3 font-medium">Date</th>
              <th className="hidden px-3 py-3 font-medium sm:table-cell">Duration</th>
              <th className="hidden px-3 py-3 font-medium md:table-cell">Slides shown</th>
              <th className="hidden px-3 py-3 font-medium sm:table-cell">Summary</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id} onClick={() => navigate(`/sessions/${s.id}`)} className="cursor-pointer border-t border-line transition-colors hover:bg-surface-2/60">
                <td className="px-4 py-4 sm:px-5">
                  <Link to={`/sessions/${s.id}`} className="font-medium hover:underline">{s.title}</Link>
                  <p className="text-xs text-muted">{s.category}</p>
                </td>
                <td className="px-3 py-4 text-muted">{shortDate(s.date)}</td>
                <td className="hidden px-3 py-4 text-muted sm:table-cell">{s.minutes} min</td>
                <td className="hidden px-3 py-4 text-muted md:table-cell">{s.slidesShown}</td>
                <td className="hidden px-3 py-4 sm:table-cell"><span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-ok" />Ready</span></td>
                <td className="pr-4 text-muted"><ArrowRight className="size-3.5" aria-hidden /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="px-5 py-10 text-center text-sm text-muted">No sessions match “{q}”.</p>}
      </div>
    </>
  );
}
