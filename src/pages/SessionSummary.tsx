import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { Button } from "../components/ui";
import { dayMonth } from "../lib/format";
import { useStore } from "../lib/store";

export function SessionSummary() {
  const { id } = useParams();
  const { sessions, presentations, deleteSession } = useStore();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const s = sessions.find((x) => x.id === id);
  const [done, setDone] = useState<Record<number, boolean>>({});
  if (!s) return <Navigate to="/sessions" replace />;
  const deck = presentations.find((p) => p.id === s.presentationId);

  const stats = [
    { label: "Date", value: dayMonth(s.date) },
    { label: "Duration", value: `${s.minutes} min` },
    { label: "Slides shown", value: String(s.slidesShown) },
    { label: "Quotes displayed", value: String(s.quotesDisplayed) },
  ];

  return (
    <>
      <Link to="/sessions" className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"><ChevronLeft className="size-3.5" aria-hidden />Sessions</Link>
      <p className="mt-3 text-[11px] uppercase tracking-[0.12em] text-faint">Last session · {s.title}</p>
      <h1 className="mt-1 text-[28px] font-semibold tracking-tight">Session summary</h1>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((x) => (
              <div key={x.label} className="rounded-xl border border-line bg-surface px-4 py-3.5">
                <p className="text-xl font-semibold">{x.value}</p>
                <p className="mt-0.5 text-[11px] text-muted">{x.label}</p>
              </div>
            ))}
          </div>

          <Panel title="Summary"><p className="text-[13px] leading-relaxed">{s.summary}</p></Panel>

          <Panel title="Key topics">
            {s.topics.length ? <ul className="flex flex-wrap gap-2">{s.topics.map((t) => <li key={t} className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs">{t}</li>)}</ul> : <p className="text-[13px] text-muted">No topics were recorded.</p>}
          </Panel>

          <Panel title="Action items">
            {s.actionItems.length ? (
              <ul className="space-y-3">
                {s.actionItems.map((a, i) => (
                  <li key={a}>
                    <label className="flex cursor-pointer items-start gap-3 text-[13px]">
                      <input type="checkbox" checked={!!done[i]} onChange={() => setDone((d) => ({ ...d, [i]: !d[i] }))} className="mt-0.5 size-4 accent-[#ff7a1f]" />
                      <span className={done[i] ? "text-muted line-through" : ""}>{a}</span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : <p className="text-[13px] text-muted">No action items for this session.</p>}
          </Panel>
        </div>

        <aside className="flex max-h-[calc(100vh-9rem)] min-h-[320px] flex-col rounded-2xl border border-line bg-surface p-5" aria-label="Transcript">
          <h2 className="mb-3 text-[11px] uppercase tracking-[0.12em] text-muted">Transcript</h2>
          <ol className="min-h-0 flex-1 space-y-3 overflow-y-auto text-[13px]">
            {s.transcript.length === 0 && <li className="text-muted">No transcript was saved for this session.</li>}
            {s.transcript.map((l, i) => (
              <li key={i} className="flex gap-3">
                <span className="shrink-0 text-[11px] text-faint">{l.t}</span>
                <span>{l.slideLabel && <span className="mb-1 block w-fit rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted">{l.slideLabel}</span>}{l.text}</span>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setAsking(true)}>Delete session</Button>
            {deck && <Link to={`/p/${deck.id}`}><Button size="sm">Open presentation</Button></Link>}
          </div>
          {asking && (
            <ConfirmDelete
              title="Delete this session record?"
              onCancel={() => setAsking(false)}
              onConfirm={() => {
                deleteSession(s.id);
                navigate("/sessions", { replace: true });
              }}
            >
              This removes the summary, action items and transcript from this device and from your account. The presentation itself is kept. It cannot be undone.
            </ConfirmDelete>
          )}
        </aside>
      </div>
    </>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="mb-3 text-[11px] uppercase tracking-[0.12em] text-faint">{title}</h2>
      {children}
    </section>
  );
}
