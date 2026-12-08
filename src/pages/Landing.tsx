import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpenText, FileText, Mic, MonitorPlay, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { Logo } from "../components/Brand";

/* ---------- Content ---------- */

type Slide =
  | { tag: string; theme: Theme; kind: "title"; kicker: string; title: string }
  | { tag: string; theme: Theme; kind: "verse"; kicker: string; title: string }
  | { tag: string; theme: Theme; kind: "list"; kicker: string; title: string; points: string[] }
  | { tag: string; theme: Theme; kind: "stat"; kicker: string; title: string; value: string };

type Theme = "dark" | "orange" | "pink" | "mint" | "cream" | "navy" | "amber";

/** Each slide in the river has its own colours. Orange, pink and the dark green come from the app. */
const THEMES: Record<Theme, { bg: string; text: string; kicker: string; sub: string; chip: string; shape: string }> = {
  dark: { bg: "linear-gradient(135deg,#26312d,#151c1a)", text: "#edf1ee", kicker: "#ff7a1f", sub: "#c9d1cd", chip: "rgba(255,255,255,0.12)", shape: "rgba(255,122,31,0.22)" },
  orange: { bg: "linear-gradient(135deg,#ff8a2e,#ff5a36)", text: "#151c1a", kicker: "#4a1d05", sub: "#3b1a08", chip: "rgba(0,0,0,0.12)", shape: "rgba(255,255,255,0.25)" },
  pink: { bg: "linear-gradient(135deg,#ff4d83,#c92a8f)", text: "#ffffff", kicker: "#ffe0ea", sub: "#fff1f5", chip: "rgba(255,255,255,0.2)", shape: "rgba(255,255,255,0.18)" },
  mint: { bg: "linear-gradient(135deg,#4fd9b2,#1aa57f)", text: "#07281f", kicker: "#0b4a39", sub: "#0b3a2d", chip: "rgba(0,0,0,0.1)", shape: "rgba(255,255,255,0.28)" },
  cream: { bg: "linear-gradient(135deg,#fff6e8,#ffe3c4)", text: "#151c1a", kicker: "#c2490a", sub: "#4a3a30", chip: "rgba(21,28,26,0.08)", shape: "rgba(255,122,31,0.22)" },
  navy: { bg: "linear-gradient(135deg,#2a3a7a,#111836)", text: "#ffffff", kicker: "#ffb066", sub: "#d5dbf5", chip: "rgba(255,255,255,0.14)", shape: "rgba(255,61,119,0.28)" },
  amber: { bg: "linear-gradient(135deg,#ffd166,#f5a524)", text: "#2a1a02", kicker: "#7a3d00", sub: "#3d2802", chip: "rgba(0,0,0,0.1)", shape: "rgba(255,255,255,0.35)" },
};

/** Sample slides that flow past in the river beside the headline. */
const RIVER: Slide[][] = [
  [
    { tag: "Lecture", theme: "mint", kind: "list", kicker: "Week 4", title: "Stage 2: Elicitation", points: ["Interviews and workshops", "Observation", "Questionnaires"] },
    { tag: "Church", theme: "cream", kind: "verse", kicker: "Romans 12:2", title: "Be not conformed to this world: but be ye transformed by the renewing of your mind." },
    { tag: "Project defence", theme: "navy", kind: "title", kicker: "Chapter 3", title: "Methodology and system design" },
    { tag: "Business", theme: "orange", kind: "stat", kicker: "Quarterly review", value: "+38%", title: "Faster customer replies" },
    { tag: "Conference", theme: "dark", kind: "title", kicker: "Keynote", title: "Three lessons from building in public" },
  ],
  [
    { tag: "Students", theme: "amber", kind: "list", kicker: "Revision", title: "Exam week plan", points: ["Past questions", "Group study", "Rest well"] },
    { tag: "Conference", theme: "pink", kind: "title", kicker: "Panel", title: "What the next five years hold" },
    { tag: "Church", theme: "navy", kind: "verse", kicker: "Psalm 23:1", title: "The Lord is my shepherd; I shall not want." },
    { tag: "Business", theme: "cream", kind: "list", kicker: "Next quarter", title: "Our priorities", points: ["Two new cities", "Faster replies", "Hire a designer"] },
    { tag: "Project defence", theme: "mint", kind: "list", kicker: "Chapter 1", title: "Research questions", points: ["The problem", "The aim", "The scope"] },
  ],
  [
    { tag: "Lecture", theme: "orange", kind: "title", kicker: "Week 6", title: "Functional vs non-functional requirements" },
    { tag: "Students", theme: "dark", kind: "verse", kicker: "Helen Keller", title: "Alone we can do so little; together we can do so much." },
    { tag: "Church", theme: "pink", kind: "verse", kicker: "John 3:16", title: "For God so loved the world, that he gave his only begotten Son." },
    { tag: "Conference", theme: "cream", kind: "stat", kicker: "Workshop", value: "3", title: "Takeaways to act on" },
    { tag: "Business", theme: "navy", kind: "title", kicker: "Annual report", title: "What we delivered this year" },
  ],
];

const STEPS = [
  {
    icon: FileText,
    title: "Prepare",
    text: "Add your notes and documents and pick a template. LivoCue builds the deck, with its own slide for every verse and quote it finds.",
  },
  {
    icon: SlidersHorizontal,
    title: "Review",
    text: "Check every slide before the event. Change the words or layout, add images and reorder. Your audience only sees what you have approved.",
  },
  {
    icon: Mic,
    title: "Present",
    text: "Open the presentation window on any screen and start speaking. The matching slide comes up as you reach each point.",
  },
];

/** Business, conference and project defence come first. */
const AUDIENCES = [
  {
    label: "Business",
    theme: "orange" as Theme,
    head: "Present from your own reports",
    text: "Figures and plans come straight from the documents you add, and appear when you reach them.",
    kicker: "Quarterly review",
    slide: "What we delivered this quarter",
  },
  {
    label: "Conference",
    theme: "navy" as Theme,
    head: "Keep your eyes on the audience",
    text: "Your key points and quotes appear as you say them. No need to keep checking the screen behind you.",
    kicker: "Keynote",
    slide: "Three lessons from building in public",
  },
  {
    label: "Project defence",
    theme: "mint" as Theme,
    head: "Defend your project with confidence",
    text: "Your slides keep pace as you walk through your work, so your attention stays on the panel.",
    kicker: "Chapter 3",
    slide: "Methodology and system design",
  },
  {
    label: "Church",
    theme: "pink" as Theme,
    head: "Preach from your notes",
    text: "Each verse you mention appears on screen, word for word. Your media team can focus on everything else.",
    kicker: "Romans 12:2",
    slide: "Be not conformed to this world: but be ye transformed by the renewing of your mind.",
  },
  {
    label: "Lecture and class",
    theme: "amber" as Theme,
    head: "Teach facing the class",
    text: "Your points come up as you reach them, so your attention stays on your students.",
    kicker: "Week 4",
    slide: "Functional vs non-functional requirements",
  },
];

const FAQS = [
  {
    q: "Do I need to make slides first?",
    a: "No. Add your notes or documents and LivoCue prepares the slides. You can then edit anything you like.",
  },
  { q: "What files can I add?", a: "PDF, Word and plain text documents." },
  {
    q: "What happens if I go off script?",
    a: "The current slide stays up while you speak freely, and LivoCue picks up again when you return to your material. If you prefer, you can set it to go back to your title slide after a while.",
  },
  {
    q: "Can I use it in a video call or livestream?",
    a: "Yes. Share the presentation window the same way you would share any other window.",
  },
];

/* ---------- Look: a bright page that keeps the app's colours ---------- */

/** The app's tokens, switched to a light palette for this page only. Orange and pink stay as the highlights. */
const LIGHT: CSSProperties = {
  "--color-canvas": "#ffffff",
  "--color-sidebar": "#f6f8f6",
  "--color-surface": "#ffffff",
  "--color-surface-2": "#eef2ef",
  "--color-line": "#e3e9e5",
  "--color-ink": "#151c1a",
  "--color-muted": "#56635d",
} as CSSProperties;

const SLIDE_BG = "bg-[linear-gradient(135deg,#26312d,#151c1a)]";

const primaryButton =
  "group inline-flex items-center justify-center gap-2 rounded-full bg-accent font-semibold text-[#151c1a] shadow-[0_8px_24px_-8px_rgba(255,122,31,0.7)] transition hover:-translate-y-0.5 hover:bg-accent-hover active:translate-y-0 active:scale-[0.98]";

function Eyebrow({ children }: { children: string }) {
  return (
    <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#b84708] shadow-sm">
      <span className="size-1.5 rounded-full bg-accent" aria-hidden />
      {children}
    </span>
  );
}

function Highlight({ children }: { children: string }) {
  return <span className="font-serif font-normal italic text-[#e2610f]">{children}</span>;
}

/* ---------- Slide card and the river ---------- */

function SlideCard({ slide }: { slide: Slide }) {
  const t = THEMES[slide.theme];
  return (
    <div
      className="relative aspect-video shrink-0 overflow-hidden rounded-2xl p-5 shadow-[0_18px_40px_-18px_rgba(21,28,26,0.5)] ring-1 ring-black/5"
      style={{ background: t.bg, color: t.text }}
    >
      <span className="absolute -bottom-12 -right-12 size-44 rounded-full" style={{ background: t.shape }} aria-hidden />
      <span className="absolute -right-4 top-1/3 size-16 rounded-full" style={{ background: t.shape }} aria-hidden />
      <span
        className="absolute right-4 top-4 inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-medium"
        style={{ background: t.chip }}
      >
        {slide.tag}
      </span>
      <div className="relative flex h-full flex-col justify-end gap-1.5 pt-5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: t.kicker }}>
          {slide.kicker}
        </span>
        {slide.kind === "stat" && <span className="font-serif text-[44px] leading-none">{slide.value}</span>}
        <p className={`max-w-[85%] font-serif leading-tight ${slide.kind === "verse" ? "text-[16px]" : "text-[22px]"}`}>{slide.title}</p>
        {slide.kind === "list" && (
          <ul className="flex flex-col gap-1 text-[13px]" style={{ color: t.sub }}>
            {slide.points.map((point) => (
              <li key={point} className="flex gap-1.5">
                <span style={{ color: t.kicker }}>•</span>
                {point}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** One row of slides that drifts left or right forever and never stops. */
function RiverRow({ slides, seconds, reverse }: { slides: Slide[]; seconds: number; reverse?: boolean }) {
  const copy = (
    <div className="flex gap-4 pr-4">
      {slides.map((s) => (
        <div key={s.title} className="w-[300px] shrink-0 sm:w-[400px]">
          <SlideCard slide={s} />
        </div>
      ))}
    </div>
  );
  return (
    <div className="river">
      <div className={`river-track flex w-max ${reverse ? "river-reverse" : ""}`} style={{ ["--river-seconds" as string]: `${seconds}s` }}>
        {copy}
        {copy}
      </div>
    </div>
  );
}

function River() {
  return (
    <div
      className="flex flex-col gap-4 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
      aria-hidden
    >
      <RiverRow slides={RIVER[0]} seconds={60} />
      <RiverRow slides={RIVER[1]} seconds={72} reverse />
      <RiverRow slides={RIVER[2]} seconds={66} />
    </div>
  );
}

/* ---------- Sections ---------- */

function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-white/80 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-6 py-3.5" aria-label="Main">
        <a href="#top" aria-label="LivoCue home">
          <Logo />
        </a>
        <div className="hidden items-center gap-1 rounded-full border border-line bg-white/70 p-1 text-[14px] text-muted shadow-sm md:flex">
          {[
            ["#how", "How it works"],
            ["#who", "Who it's for"],
            ["#faq", "FAQ"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="rounded-full px-4 py-1.5 transition hover:bg-sidebar hover:text-ink">
              {label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <Link to="/login" className="rounded-full px-4 py-2 text-[14px] font-medium transition hover:bg-sidebar">
            Sign in
          </Link>
          <Link to="/register" className={`${primaryButton} px-5 py-2 text-[14px]`}>
            Get started
          </Link>
        </div>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <img src="/landing/hero.svg" alt="" className="absolute inset-0 size-full object-cover object-center" />
      <div className="absolute inset-0 bg-white/30" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-white" aria-hidden />

      <div className="relative mx-auto flex max-w-[1200px] flex-col gap-14 px-6 pb-14 pt-14 lg:pt-20">
        <div className="flex min-w-0 flex-col gap-7">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-white/90 px-3.5 py-1.5 text-[13px] font-medium shadow-sm backdrop-blur">
            <span className="size-2 animate-pulse rounded-full bg-pink" aria-hidden />
            Prepare · Review · Present
          </span>
          <h1 className="text-[42px] font-semibold leading-[1.02] tracking-tight sm:text-[64px]">
            The presentation assistant that <Highlight>follows your voice.</Highlight>
          </h1>
          <p className="max-w-[520px] text-[19px] leading-relaxed text-muted">
            LivoCue turns your notes and documents into slides before the event. While you speak, it shows the matching
            slide, verse or quote.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/register" className={`${primaryButton} px-7 py-4 text-base`}>
              Create your free account
              <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <a href="#how" className="rounded-full border border-line bg-white/90 px-6 py-4 text-base font-medium shadow-sm backdrop-blur transition hover:bg-white">
              See how it works
            </a>
          </div>
          <p className="text-sm text-muted">Free to start. No card needed.</p>
        </div>
      </div>
      <div className="relative pb-20">
        <div className="min-w-0">
          <River />
          <p className="sr-only">Sample slides for lectures, students, project defences, church services, conferences and business meetings.</p>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-16 bg-sidebar">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12 px-6 py-24">
        <div className="flex max-w-[640px] flex-col gap-4">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="text-[34px] font-semibold leading-tight tracking-tight sm:text-[44px]">Prepare, review, present.</h2>
        </div>
        <ol className="grid gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="group relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-line bg-white p-8 shadow-[0_1px_0_rgba(21,28,26,0.04),0_20px_40px_-28px_rgba(21,28,26,0.25)] transition hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(255,122,31,0.35)]"
            >
              <span className="absolute right-6 top-3 font-serif text-[88px] leading-none text-accent/10" aria-hidden>
                {i + 1}
              </span>
              <span className="grid size-12 place-items-center rounded-2xl bg-[#fff1e4] text-[#e2610f]">
                <step.icon className="size-6" aria-hidden />
              </span>
              <h3 className="text-[24px] font-semibold">{step.title}</h3>
              <p className="leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function WhoItsFor() {
  const [active, setActive] = useState(0);
  const audience = AUDIENCES[active];
  const t = THEMES[audience.theme];

  // Moves to the next audience by itself. Choosing one restarts the count.
  useEffect(() => {
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % AUDIENCES.length), 5000);
    return () => window.clearTimeout(timer);
  }, [active]);
  return (
    <section id="who" className="mx-auto flex max-w-[1200px] scroll-mt-16 flex-col gap-10 px-6 py-24">
      <div className="flex max-w-[640px] flex-col gap-4">
        <Eyebrow>Who it's for</Eyebrow>
        <h2 className="text-[34px] font-semibold leading-tight tracking-tight sm:text-[44px]">Wherever you speak to a room.</h2>
      </div>
      <div className="flex flex-wrap gap-2.5" role="tablist" aria-label="Audiences">
        {AUDIENCES.map((a, i) => (
          <button
            key={a.label}
            type="button"
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            className={`rounded-full border px-5 py-2.5 text-[15px] font-medium transition ${
              i === active
                ? "border-[#151c1a] bg-[#151c1a] text-white shadow-lg"
                : "border-line bg-white text-ink hover:border-accent/60 hover:bg-[#fff8f2]"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>
      <div
        className="relative grid items-center gap-8 overflow-hidden rounded-[32px] border border-line bg-gradient-to-br from-[#fff7ef] via-white to-[#fff2f6] p-6 shadow-[0_30px_60px_-40px_rgba(21,28,26,0.35)] sm:p-10 lg:grid-cols-[1fr_1.1fr]"
        aria-live="polite"
      >
        <div className="absolute -right-24 -top-24 size-72 rounded-full bg-accent/15 blur-3xl" aria-hidden />
        <div className="relative flex min-w-0 flex-col gap-4">
          <h3 className="text-[30px] font-semibold leading-tight">{audience.head}</h3>
          <p className="text-[17px] leading-relaxed text-muted">{audience.text}</p>
        </div>
        <div
          key={active}
          className="relative flex aspect-video min-w-0 animate-[slide-in_0.5s_ease-out] flex-col justify-center gap-3 overflow-hidden rounded-2xl px-[8%] py-[6%] shadow-[0_30px_50px_-24px_rgba(21,28,26,0.5)] ring-1 ring-black/5"
          style={{ background: t.bg, color: t.text }}
        >
          <span className="absolute -bottom-16 -right-16 size-64 rounded-full" style={{ background: t.shape }} aria-hidden />
          <span className="absolute -right-5 top-1/4 size-24 rounded-full" style={{ background: t.shape }} aria-hidden />
          <span className="relative text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: t.kicker }}>
            {audience.kicker}
          </span>
          <p className="relative max-w-[85%] font-serif text-2xl leading-snug sm:text-[30px]">{audience.slide}</p>
          <span className="relative h-0.5 w-12" style={{ background: t.kicker }} aria-hidden />
        </div>
      </div>
    </section>
  );
}

function TrustAndScreens() {
  const cards = [
    {
      icon: ShieldCheck,
      title: "Your content, checked by you",
      text: "Every slide comes from the documents you add. Verses appear exactly as written. LivoCue is AI-assisted, and you review every slide before anyone else sees it.",
    },
    {
      icon: MonitorPlay,
      title: "Works on any screen",
      text: "Show it on a projector, a TV or a second monitor. You can also share the presentation window in any video call or livestream tool that supports screen sharing.",
    },
  ];
  return (
    <section className="bg-sidebar">
      <div className="mx-auto grid max-w-[1200px] gap-5 px-6 py-24 md:grid-cols-2">
        {cards.map((c) => (
          <div key={c.title} className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-8 shadow-[0_20px_40px_-30px_rgba(21,28,26,0.3)] sm:p-10">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#e6f8f2] text-[#12906f]">
              <c.icon className="size-6" aria-hidden />
            </span>
            <h2 className="text-[28px] font-semibold leading-tight">{c.title}</h2>
            <p className="leading-relaxed text-muted">{c.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16">
      <div className="mx-auto flex max-w-[820px] flex-col gap-8 px-6 py-24">
        <div className="flex flex-col gap-4">
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="text-[34px] font-semibold tracking-tight sm:text-[44px]">Questions</h2>
        </div>
        <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_20px_40px_-30px_rgba(21,28,26,0.3)]">
          {FAQS.map((f, i) => (
            <details key={f.q} open={i === 0} className="group border-b border-line last:border-b-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-7 py-5 text-lg font-medium transition hover:bg-sidebar [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#fff1e4] text-lg text-[#e2610f] transition group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="px-7 pb-6 leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCall() {
  return (
    <section className="mx-auto max-w-[1200px] px-6 pb-24">
      <div className={`relative flex flex-col items-center gap-5 overflow-hidden rounded-[36px] ${SLIDE_BG} px-6 py-20 text-center text-[#edf1ee]`}>
        <div className="absolute -left-20 -top-24 size-80 rounded-full bg-accent/30 blur-3xl" aria-hidden />
        <div className="absolute -bottom-28 -right-16 size-80 rounded-full bg-pink/25 blur-3xl" aria-hidden />
        <BookOpenText className="relative size-8 text-accent" aria-hidden />
        <h2 className="relative max-w-[760px] text-[36px] font-semibold leading-[1.08] tracking-tight sm:text-5xl">
          Prepare your next talk with <span className="font-serif font-normal italic text-accent">LivoCue.</span>
        </h2>
        <p className="relative text-lg text-[#c9d1cd]">Free to start. No card needed.</p>
        <Link to="/register" className={`${primaryButton} relative px-8 py-4 text-[17px]`}>
          Create your free account
          <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
        </Link>
        <Link to="/login" className="relative text-[15px] text-[#c9d1cd] transition hover:text-white">
          Already have an account? Sign in
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line">
      {/* Add Privacy, Terms and a contact link here once those pages exist. */}
      <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-4 px-6 py-7 text-sm text-muted">
        <span>© 2026 LivoCue</span>
        <div className="flex gap-6">
          <Link to="/login" className="transition hover:text-ink">Sign in</Link>
          <Link to="/register" className="transition hover:text-ink">Create an account</Link>
        </div>
      </div>
    </footer>
  );
}

/** The public page at "/" for visitors who are not signed in. */
export function Landing() {
  return (
    <div className="min-h-full bg-white text-ink" style={LIGHT}>
      <Header />
      <main>
        <Hero />
        <HowItWorks />
        <WhoItsFor />
        <TrustAndScreens />
        <Faq />
        <FinalCall />
      </main>
      <Footer />
    </div>
  );
}
