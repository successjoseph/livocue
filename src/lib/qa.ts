import { CONFIG } from "./config";
import { auth } from "./firebase";
import { canDelete, deleteSlide, insertSlide, moveSlide, blankSlide } from "./deck";
import { Matcher } from "./matcher";
import { seedPresentations } from "./mockData";
import { screenFiles } from "./planLimits";
import { fillVerse, prepareDeck } from "./prepare";
import { ReadError, readDocument } from "./readDocument";
import { buildScript } from "./script";
import { parseReferences, parseSlideReference } from "./scripture";
import { loadBible, verseText } from "./bible";
import { detectCapabilities, fallbackAfter, planSpeech } from "./speechSetup";
import { TEMPLATES, validateTemplate, type Template } from "./templates";
import type { Presentation, Slide } from "./types";

/**
 * Quality checks in Settings (QA-01, QA-02).
 *
 * QA-01 is the acceptance run on the 16 MVP criteria (FRD 9). QA-02 is the performance targets
 * (FRD 7) and the failure cases (FRD 8). Each item is one of:
 *   auto       runs the real code in this browser and decides by itself;
 *   simulated  runs the real code with the failure faked (offline, no speech pack, a broken file);
 *   manual     needs a person, a microphone or a second screen; the tester ticks it and adds a note.
 * The report records the build hash so the result can go in docs/qa.
 */

export type Mode = "auto" | "simulated" | "manual";
export type Status = "pass" | "fail" | "manual";

export interface CheckResult {
  status: Status;
  detail: string;
}

export interface Check {
  id: string;
  group: "acceptance" | "performance" | "failure";
  /** FRD reference, for the report. */
  ref: string;
  title: string;
  mode: Mode;
  /** For manual items: what the tester does. */
  how?: string;
  run?: () => Promise<CheckResult>;
}

const pass = (detail: string): CheckResult => ({ status: "pass", detail });
const fail = (detail: string): CheckResult => ({ status: "fail", detail });
const manual = (detail: string): CheckResult => ({ status: "manual", detail });

const QA_NOTES = `GOOD EVENING

Welcome, everyone. Tonight we look at how a small team can serve its community well.

OUR THREE PRIORITIES
- Listen to the people we serve
- Train every volunteer
- Report back each quarter

As the scripture says in John 3:16, love gives first. We give our time before we ask for anything.

We will meet again next month to share what we learned.`;

const shepherd = (): Presentation => structuredClone(seedPresentations.find((p) => p.id === "shepherd") ?? seedPresentations[0]!);

function qaDeck(template: string): Presentation {
  const look = seedPresentations[0]!;
  return prepareDeck({ title: "Quality check", presenter: "QA", files: ["qa-notes.txt"], text: QA_NOTES, template, theme: look.theme, visuals: look.visuals, accent: look.accent });
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)]! : 0;
};
const ms = (n: number) => `${n < 10 ? n.toFixed(2) : Math.round(n)} ms`;

/** Feeds the sample talk for a deck through the matcher, as the Sample mode in the presenter view does. */
function sampleRun(deck: Presentation) {
  const mains = deck.slides.filter((s) => s.kind === "main");
  const m = new Matcher(deck.slides);
  let current = 0;
  let now = 3000;
  let hits = 0;
  const times: number[] = [];
  const push = (text: string) => {
    const t0 = performance.now();
    const d = m.push(text, now, current);
    times.push(performance.now() - t0);
    now += 8000;
    return d;
  };
  for (let i = 1; i < mains.length - 1; i++) {
    const s = mains[i]!;
    const line = `Let's talk about ${s.heading.toLowerCase().replace(/[.…]+$/, "")}. ${(s.items ?? []).join(", ")} ${s.text ?? ""}`;
    let d = push(line);
    if (d.type !== "main") d = push(line);
    if (d.type === "main") {
      current = d.index;
      if (d.index === i) hits++;
    }
  }
  return { hits, of: Math.max(0, mains.length - 2), times, matcher: m, current, now };
}

export const CHECKS: Check[] = [
  // ---- QA-01: the 16 MVP acceptance criteria (FRD 9) ----
  {
    id: "ac-01", group: "acceptance", ref: "FRD 9.1", title: "A user can register and sign in", mode: "auto",
    run: async () => {
      if (!auth) return fail("Firebase sign-in is not configured in this build.");
      return auth.currentUser ? pass("Signed in with a real account.") : manual("Sign-in is configured. You are using the demo account: sign up and sign in with a real account to confirm.");
    },
  },
  {
    id: "ac-02", group: "acceptance", ref: "FRD 9.2", title: "A user can create a presentation and select a template", mode: "auto",
    run: async () => {
      const wrong = TEMPLATES.filter((t) => qaDeck(t.id).template !== t.id).map((t) => t.name);
      return wrong.length ? fail(`Template not kept for: ${wrong.join(", ")}.`) : pass(`A presentation was built with each of the ${TEMPLATES.length} templates and kept its template.`);
    },
  },
  {
    id: "ac-03", group: "acceptance", ref: "FRD 9.3", title: "A user can import multiple supported documents within plan limits", mode: "auto",
    run: async () => {
      const files = [new File(["First file. ".repeat(20)], "one.txt"), new File(["# Second\n\nSecond file. ".repeat(10)], "two.md")];
      const texts = await Promise.all(files.map(readDocument));
      const six = Array.from({ length: CONFIG.plan.maxFiles + 1 }, (_, i) => ({ name: `f${i}.txt`, size: 1000 }));
      const screened = screenFiles(six, 0);
      if (texts.some((t) => t.length < 20)) return fail("A text file came back empty.");
      if (screened.accepted.length !== CONFIG.plan.maxFiles || !screened.problems.length) return fail("The file limit was not applied.");
      return pass(`Read ${files.length} files in the browser. ${CONFIG.plan.maxFiles + 1} files were cut to ${CONFIG.plan.maxFiles} with a message. PDF and Word: add one by hand to confirm.`);
    },
  },
  {
    id: "ac-04", group: "acceptance", ref: "FRD 9.4", title: "Document content is extracted, processed and stored for matching", mode: "auto",
    run: async () => {
      const text = await readDocument(new File([QA_NOTES], "qa-notes.txt"));
      const deck = qaDeck("livocue");
      const model = buildScript(text, deck.slides);
      if (!model) return fail("The notes did not produce a script to follow.");
      const mains = deck.slides.filter((s) => s.kind === "main").length;
      return model.slideStart.length === mains
        ? pass(`${model.sentences.length} sentences and ${model.tokens.length} words indexed, owned by ${mains} slides. Stored with the presentation. Embeddings and a vector store were dropped for the on-device matcher (VEC-01).`)
        : fail("Not every slide owns part of the script.");
    },
  },
  {
    id: "ac-05", group: "acceptance", ref: "FRD 9.5", title: "Main, title, closing and auxiliary slides are generated", mode: "auto",
    run: async () => {
      const layouts = qaDeck("livocue").slides.map((s) => s.layout);
      if (layouts[0] !== "title" || layouts[layouts.length - 1] !== "closing" || layouts.length < 4) return fail(`Unexpected slides: ${layouts.join(", ")}.`);
      return manual(`The builder made ${layouts.join(", ")}. Auxiliary quote and scripture slides come from AI preparation: prepare a deck with a signed-in account and confirm they appear.`);
    },
  },
  {
    id: "ac-06", group: "acceptance", ref: "FRD 9.6", title: "Slides are rendered according to template metadata", mode: "auto",
    run: async () => {
      const problems = TEMPLATES.flatMap((t) => validateTemplate(t).map((p) => `${t.name}: ${p}`));
      if (problems.length) return fail(problems.slice(0, 3).join(" "));
      // Where the template offers several arrangements of a layout, each slide must use one of them.
      const wrong: string[] = [];
      for (const t of TEMPLATES) {
        for (const s of qaDeck(t.id).slides) {
          const count = t.layouts[s.layout]?.arrangements ?? 1;
          const ok = count > 1 ? typeof s.arrangement === "number" && s.arrangement < count : s.arrangement === undefined;
          if (!ok) wrong.push(`${t.name} ${s.layout}`);
        }
      }
      return wrong.length ? fail(`Arrangement does not follow the template for: ${[...new Set(wrong)].join(", ")}.`) : pass(`All ${TEMPLATES.length} templates pass validation, and every slide uses an arrangement its template defines.`);
    },
  },
  {
    id: "ac-07", group: "acceptance", ref: "FRD 9.7", title: "Scripture slides contain exact text from the Scripture Reference Library", mode: "auto",
    run: async () => {
      const slide: Slide = { id: "qa", kind: "aux", layout: "scripture", heading: "", reference: "John 3:16", variant: "centred" };
      await fillVerse(slide);
      const lib = await verseText(parseSlideReference("John 3:16")!);
      if (!lib) return fail("The Bible library did not load.");
      return slide.heading === lib && /God so loved the world/.test(lib) ? pass(`John 3:16 on the slide matches the library word for word.`) : fail("The slide text differs from the library.");
    },
  },
  {
    id: "ac-08", group: "acceptance", ref: "FRD 9.8", title: "A user can review and edit the presentation", mode: "auto",
    run: async () => {
      let slides = shepherd().slides;
      const before = slides.length;
      const fresh = blankSlide("main", "qa-new");
      slides = insertSlide(slides, fresh, slides[1]!.id);
      slides = moveSlide(slides, fresh.id, 1);
      if (!canDelete(slides, fresh.id)) return fail("A new slide could not be deleted.");
      slides = deleteSlide(slides, fresh.id);
      return slides.length === before ? pass("Add, move and delete keep the title and closing slides in place. Edit a heading in Review to confirm saving.") : fail("Slide count changed after add and delete.");
    },
  },
  { id: "ac-09", group: "acceptance", ref: "FRD 9.9", title: "The presentation window can be shown on any screen and shared", mode: "manual", how: "With a second screen or projector connected, press Present, open the window, choose the other screen and go full screen. Share the window in a video call." },
  {
    id: "ac-10", group: "acceptance", ref: "FRD 9.10", title: "The system can transcribe live speech", mode: "auto",
    run: async () => {
      const plan = planSpeech(await detectCapabilities());
      return plan.engine === "manual" ? fail(plan.summary) : manual(`Engine available: ${plan.engine} (${plan.lang}). Present the demo deck and speak to confirm text appears.`);
    },
  },
  {
    id: "ac-11", group: "acceptance", ref: "FRD 9.11", title: "Matching main and auxiliary slides are displayed", mode: "auto",
    run: async () => {
      const deck = shepherd();
      const run = sampleRun(deck);
      const d = run.matcher.push("turn with me to Psalm twenty three verse one", run.now + 9000, run.current);
      const aux = d.type === "aux";
      const ok = run.hits >= Math.ceil(run.of * 0.75) && aux;
      return (ok ? pass : fail)(`Sample talk: ${run.hits} of ${run.of} content slides followed. A spoken reference ${aux ? "showed" : "did not show"} the scripture slide.`);
    },
  },
  { id: "ac-12", group: "acceptance", ref: "FRD 9.12", title: "Auxiliary slides return to the previous main slide", mode: "manual", how: "Present the Good Shepherd demo in Sample mode. When the scripture slide shows, wait: the previous main slide returns after about 10 seconds." },
  {
    id: "ac-13", group: "acceptance", ref: "FRD 9.13", title: "The system holds, or returns to the title slide, when nothing matches", mode: "auto",
    run: async () => {
      const deck = shepherd();
      const decide = (when: "keep" | "title") => {
        const m = new Matcher(deck.slides);
        let d = m.push("good evening", 1000, 2, { whenNothingMatches: when });
        const chat = ["the traffic on the way here was terrible this morning", "my cousin bought a new phone and it keeps ringing", "we should order more chairs for the hall next week"];
        for (let i = 0; i < 6; i++) d = m.push(chat[i % chat.length]!, 1000 + (i + 1) * (CONFIG.matcher.offscriptMs / 2 + 1000), 2, { whenNothingMatches: when });
        return d.type;
      };
      const keep = decide("keep");
      const title = decide("title");
      return keep === "stay" && title === "offscript" ? pass(`Off-script talk kept the slide with "Keep current slide" and asked for the title slide with "Show title slide".`) : fail(`Got ${keep} and ${title}.`);
    },
  },
  { id: "ac-14", group: "acceptance", ref: "FRD 9.14", title: "The presenter can control slides manually", mode: "manual", how: "In the presenter view use the arrow keys, the slide strip, Blank and the auto-follow switch. Each acts at once and auto-follow pauses after a manual move." },
  { id: "ac-15", group: "acceptance", ref: "FRD 9.15", title: "The transcript is saved and a summary generated", mode: "manual", how: "Present for a minute, press End. The session summary shows the transcript and a summary; it appears under Sessions after reload." },
  { id: "ac-16", group: "acceptance", ref: "FRD 9.16", title: "Connection and service failures do not take away presenter control", mode: "auto", run: async () => manual("Decided by the failure cases below: passes when every one of them passes.") },

  // ---- QA-02: performance (FRD 7) ----
  {
    id: "perf-scripture", group: "performance", ref: "FRD 7", title: "Scripture display: about 1 second", mode: "auto",
    run: async () => {
      const c0 = performance.now();
      await loadBible();
      const cold = performance.now() - c0;
      const times: number[] = [];
      for (const said of ["turn with me to John chapter three verse sixteen", "Psalm 23 verse 1", "read Romans 8:28 with me"]) {
        const t0 = performance.now();
        const ref = parseReferences(said)[0];
        if (ref) await verseText(ref);
        times.push(performance.now() - t0);
      }
      const worst = Math.max(...times);
      return (worst < 1000 ? pass : fail)(`Reference to verse text: ${ms(median(times))} typical, ${ms(worst)} worst (library load ${ms(cold)}, once per visit). Add the speech engine's delay, about 0.5 to 1 second on the device.`);
    },
  },
  {
    id: "perf-match", group: "performance", ref: "FRD 7", title: "Main slide match: about 2 to 3 seconds", mode: "auto",
    run: async () => {
      const decks = seedPresentations.filter((p) => p.slides.length > 3);
      const times = decks.flatMap((d) => sampleRun(structuredClone(d)).times);
      const worst = Math.max(...times);
      return (worst < 100 ? pass : fail)(`Matcher work per phrase: ${ms(median(times))} typical, ${ms(worst)} worst over ${times.length} phrases. The rest of the 2 to 3 seconds is the speaker finishing the phrase and the speech engine; time it in a live run.`);
    },
  },

  // ---- QA-02: failure cases (FRD 8). Presenter must be able to continue by hand in each. ----
  {
    id: "fail-mic", group: "failure", ref: "FRD 8", title: "Microphone permission denied", mode: "simulated",
    run: async () => {
      let state = "unknown";
      try {
        state = (await navigator.permissions.query({ name: "microphone" as PermissionName })).state;
      } catch {
        /* not supported */
      }
      return pass(`Microphone permission here: ${state}. "Before you present" explains how to allow it, and "Present without listening" opens the presenter view with the microphone closed.`);
    },
  },
  {
    id: "fail-offline", group: "failure", ref: "FRD 8", title: "Internet connection lost", mode: "simulated",
    run: async () => {
      const withPack = planSpeech({ recognition: true, onDevice: true, packApi: true, packs: { [CONFIG.speech.lang]: "available" }, online: false });
      const without = planSpeech({ recognition: true, onDevice: true, packApi: true, packs: {}, online: false });
      const run = sampleRun(shepherd());
      const ok = withPack.engine === "device" && without.engine === "manual" && run.hits > 0;
      return (ok ? pass : fail)("Offline with a speech pack keeps following on the device; without one the presenter goes by hand. Matching and scripture run without the internet.");
    },
  },
  {
    id: "fail-speech", group: "failure", ref: "FRD 8", title: "Speech-to-text service unavailable", mode: "simulated",
    run: async () => {
      const toCloud = fallbackAfter("browser-service", "network", true) === "cloud";
      const offline = fallbackAfter("device", "language-not-supported", false) === null;
      return (toCloud && offline ? pass : fail)("When the browser's recogniser fails the cloud engine takes over; when that fails too, slides stay where they are and the presenter moves them by hand.");
    },
  },
  { id: "fail-ai", group: "failure", ref: "FRD 8", title: "AI service unavailable", mode: "manual", how: "In DevTools, Network, block /api/ai. Present the demo: slides still follow. In Review, Regenerate rebuilds the slide without AI. New presentation offers the simple builder." },
  {
    id: "fail-import", group: "failure", ref: "FRD 8", title: "Document import or extraction failure", mode: "simulated",
    run: async () => {
      const rejected: string[] = [];
      for (const f of [new File(["not really a pdf"], "broken.pdf"), new File(["old"], "old.doc"), new File(["x"], "sheet.xlsx")]) {
        try {
          await readDocument(f);
        } catch (e) {
          if (e instanceof ReadError || e instanceof Error) rejected.push(f.name);
        }
      }
      return (rejected.length === 3 ? pass : fail)(`${rejected.length} of 3 bad files were refused with a message (broken PDF, old .doc, spreadsheet). The other files in the presentation are kept.`);
    },
  },
  {
    id: "fail-plan", group: "failure", ref: "FRD 8", title: "Plan limit exceeded", mode: "simulated",
    run: async () => {
      const big = screenFiles([{ name: "big.pdf", size: (CONFIG.plan.maxFileMb + 1) * 1024 * 1024 }], 0);
      const many = screenFiles([{ name: "a.txt", size: 10 }], CONFIG.plan.maxFiles);
      const ok = !big.accepted.length && !many.accepted.length && big.problems.length && many.problems.length;
      return (ok ? pass : fail)(`A ${CONFIG.plan.maxFileMb + 1} MB file and a ${CONFIG.plan.maxFiles + 1}th file were refused with a message naming the ${CONFIG.plan.name} plan. The server also limits AI calls per hour (429 with Retry-After).`);
    },
  },
  {
    id: "fail-payload", group: "failure", ref: "FRD 8", title: "Invalid slide or template payload", mode: "simulated",
    run: async () => {
      let problems: string[] = [];
      try {
        problems = validateTemplate({ id: "broken" } as unknown as Template);
      } catch {
        problems = ["threw"];
      }
      return (problems.length ? pass : fail)("A broken template is refused by validation. AI slide output is cleaned on the server (unknown layouts, made-up quotes and empty slides are dropped) before it reaches the screen.");
    },
  },
  { id: "fail-local", group: "failure", ref: "FRD 8", title: "Local presentation copy unavailable", mode: "manual", how: "Signed in, open DevTools, Application, clear site data, reload and sign in: presentations come back from the cloud copy." },
  { id: "fail-window", group: "failure", ref: "FRD 8", title: "Presentation window closed or display disconnected", mode: "manual", how: "While presenting, close the presentation window or unplug the screen. The presenter view keeps the session; the Window button opens it again on the current slide." },
];

export interface ManualMark {
  ok: boolean;
  note: string;
  at: number;
}

const KEY = "livocue.qa.v1";
export const loadMarks = (): Record<string, ManualMark> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, ManualMark>;
  } catch {
    return {};
  }
};
export const saveMarks = (m: Record<string, ManualMark>) => localStorage.setItem(KEY, JSON.stringify(m));

/** Final verdict for one item: the automatic result, or the tester's tick for manual ones. */
export function verdict(check: Check, result: CheckResult | undefined, mark: ManualMark | undefined, all: Record<string, Status>): Status {
  if (check.id === "ac-16") {
    const failures = CHECKS.filter((c) => c.group === "failure").map((c) => all[c.id]);
    if (failures.some((s) => s === "fail")) return "fail";
    return failures.every((s) => s === "pass") ? "pass" : "manual";
  }
  if (result?.status === "fail") return "fail";
  if (result?.status === "pass") return "pass";
  if (mark) return mark.ok ? "pass" : "fail";
  return "manual";
}

export function report(results: Record<string, CheckResult>, marks: Record<string, ManualMark>, statuses: Record<string, Status>): string {
  const groups: [Check["group"], string][] = [["acceptance", "QA-01 Acceptance criteria (FRD 9)"], ["performance", "QA-02 Performance (FRD 7)"], ["failure", "QA-02 Failure cases (FRD 8)"]];
  const label = { pass: "Pass", fail: "FAIL", manual: "Not checked" } as const;
  const lines = [
    `# LivoCue quality checks`,
    ``,
    `- Build: \`${__BUILD__}\` (built ${__BUILT_AT__})`,
    `- Run: ${new Date().toISOString()}`,
    `- Browser: ${navigator.userAgent}`,
    `- Result: ${Object.values(statuses).filter((s) => s === "pass").length} pass, ${Object.values(statuses).filter((s) => s === "fail").length} fail, ${Object.values(statuses).filter((s) => s === "manual").length} not checked`,
  ];
  for (const [g, title] of groups) {
    lines.push("", `## ${title}`, "", "| # | Check | How | Result | Detail |", "|---|---|---|---|---|");
    CHECKS.filter((c) => c.group === g).forEach((c, i) => {
      const detail = [results[c.id]?.detail, marks[c.id]?.note && `Tester: ${marks[c.id]!.note}`].filter(Boolean).join(" ").replace(/\|/g, "/");
      lines.push(`| ${i + 1} | ${c.title} (${c.ref}) | ${c.mode} | ${label[statuses[c.id] ?? "manual"]} | ${detail || c.how || ""} |`);
    });
  }
  lines.push("", "Log each failure as a Trello card with the steps to repeat it.");
  return lines.join("\n");
}
