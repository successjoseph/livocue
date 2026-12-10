import { CheckCircle2, CircleDashed, ClipboardCopy, Download, Loader2, Play, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { CHECKS, loadMarks, report, saveMarks, verdict, type Check, type CheckResult, type ManualMark, type Status } from "../lib/qa";
import { Button } from "./ui";

/** Settings > Quality checks: QA-01 acceptance run and QA-02 performance and failure matrix. */
export function QualityChecks() {
  const [results, setResults] = useState<Record<string, CheckResult>>({});
  const [running, setRunning] = useState<string | null>(null);
  const [marks, setMarks] = useState<Record<string, ManualMark>>(loadMarks);
  const [copied, setCopied] = useState(false);

  const statuses = useMemo(() => {
    const out: Record<string, Status> = {};
    // Failure cases first, because criterion 16 is decided by them.
    for (const c of [...CHECKS.filter((c) => c.group === "failure"), ...CHECKS.filter((c) => c.group !== "failure")]) out[c.id] = verdict(c, results[c.id], marks[c.id], out);
    return out;
  }, [results, marks]);

  async function runAll() {
    for (const c of CHECKS) {
      if (!c.run) continue;
      setRunning(c.id);
      let r: CheckResult;
      try {
        r = await c.run();
      } catch (e) {
        r = { status: "fail", detail: `The check stopped with an error: ${(e as Error).message}` };
      }
      setResults((cur) => ({ ...cur, [c.id]: r }));
    }
    setRunning(null);
  }

  function mark(id: string, change: Partial<ManualMark> | null) {
    setMarks((cur) => {
      const next = { ...cur };
      if (change === null) delete next[id];
      else next[id] = { ...{ ok: true, note: "" }, ...cur[id], ...change, at: Date.now() };
      saveMarks(next);
      return next;
    });
  }

  const text = () => report(results, marks, statuses);
  async function copy() {
    await navigator.clipboard.writeText(text());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text()], { type: "text/markdown" }));
    a.download = `qa-${__BUILD__}-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const count = (s: Status) => Object.values(statuses).filter((v) => v === s).length;
  const ran = Object.keys(results).length > 0;

  return (
    <section className="space-y-4 rounded-2xl border border-line bg-surface p-6" aria-labelledby="quality">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="quality" className="text-sm font-medium">Quality checks</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
            The MVP acceptance run (QA-01) and the performance and failure checks (QA-02). Automatic checks run the real code in this browser. Tick the others after trying them, then save the report to <code className="text-ink">docs/qa</code>. Build <code className="text-ink">{__BUILD__}</code>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" onClick={() => void runAll()} disabled={running !== null}>
            {running ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Play className="size-4" aria-hidden />}
            {running ? "Running…" : ran ? "Run again" : "Run checks"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void copy()}><ClipboardCopy className="size-4" aria-hidden />{copied ? "Copied" : "Copy report"}</Button>
          <Button size="sm" variant="secondary" onClick={download}><Download className="size-4" aria-hidden />Download</Button>
        </div>
      </div>

      <p className="text-xs text-muted" role="status" aria-live="polite">
        <span className="text-ok">{count("pass")} pass</span> · <span className={count("fail") ? "text-bad" : ""}>{count("fail")} fail</span> · {count("manual")} to check
      </p>

      <Group title="QA-01 · Acceptance criteria (FRD 9)" checks={CHECKS.filter((c) => c.group === "acceptance")} {...{ results, statuses, marks, running, mark }} />
      <Group title="QA-02 · Performance (FRD 7)" checks={CHECKS.filter((c) => c.group === "performance")} {...{ results, statuses, marks, running, mark }} />
      <Group title="QA-02 · Failure cases (FRD 8)" note="In every case the presenter must be able to carry on by hand." checks={CHECKS.filter((c) => c.group === "failure")} {...{ results, statuses, marks, running, mark }} />
    </section>
  );
}

function Group({ title, note, checks, results, statuses, marks, running, mark }: {
  title: string;
  note?: string;
  checks: Check[];
  results: Record<string, CheckResult>;
  statuses: Record<string, Status>;
  marks: Record<string, ManualMark>;
  running: string | null;
  mark: (id: string, change: Partial<ManualMark> | null) => void;
}) {
  return (
    <div>
      <h3 className="text-[11px] uppercase tracking-[0.12em] text-muted">{title}</h3>
      {note && <p className="mt-1 text-[11px] text-faint">{note}</p>}
      <ol className="mt-2 divide-y divide-line rounded-xl border border-line">
        {checks.map((c, i) => {
          const status = statuses[c.id] ?? "manual";
          const r = results[c.id];
          const needsTick = c.id !== "ac-16" && r?.status !== "pass" && r?.status !== "fail";
          const m = marks[c.id];
          return (
            <li key={c.id} className="flex gap-3 px-3 py-2.5">
              <span className="mt-0.5 shrink-0" aria-label={status}>
                {running === c.id ? <Loader2 className="size-4 animate-spin text-muted" /> : status === "pass" ? <CheckCircle2 className="size-4 text-ok" /> : status === "fail" ? <XCircle className="size-4 text-bad" /> : <CircleDashed className="size-4 text-faint" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px]">
                  <span className="text-faint">{i + 1}. </span>{c.title}
                  <span className="ml-2 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted">{c.mode}</span>
                </p>
                {(r?.detail || c.how) && <p className="mt-0.5 text-xs leading-relaxed text-muted">{r?.detail ?? c.how}</p>}
                {r?.detail && c.how && <p className="mt-0.5 text-xs leading-relaxed text-faint">{c.how}</p>}
                {needsTick && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Segment label="Passed" on={m?.ok === true} onClick={() => (m?.ok === true ? mark(c.id, null) : mark(c.id, { ok: true }))} />
                    <Segment label="Failed" on={m?.ok === false} onClick={() => (m?.ok === false ? mark(c.id, null) : mark(c.id, { ok: false }))} />
                    {m && (
                      <input
                        aria-label={`Note for ${c.title}`}
                        placeholder={m.ok ? "What you tried (optional)" : "Steps to repeat the failure"}
                        value={m.note}
                        onChange={(e) => mark(c.id, { note: e.target.value })}
                        className="h-7 min-w-0 flex-1 basis-[220px] rounded-md border border-line bg-canvas px-2 text-xs"
                      />
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Segment({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`h-7 rounded-md border px-2.5 text-xs ${on ? (label === "Passed" ? "border-ok/50 bg-ok/10 text-ok" : "border-bad/50 bg-bad/10 text-bad") : "border-line text-muted hover:text-ink"}`}>
      {label}
    </button>
  );
}
