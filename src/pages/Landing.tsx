import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/Brand";

/* ---------- Content ---------- */

type Scene =
  | { place: string; speech: string; kind: "verse"; reference: string; text: string }
  | { place: string; speech: string; kind: "list"; title: string; points: string[] };

/** Sample moments for the live window at the top of the page. */
const SCENES: Scene[] = [
  {
    place: "Sunday service",
    speech: "...and that is why John chapter three, verse sixteen matters so much.",
    kind: "verse",
    reference: "John 3:16 (KJV)",
    text: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
  },
  {
    place: "Lecture",
    speech: "Once we know our stakeholders, the next stage is elicitation.",
    kind: "list",
    title: "Stage 2: Elicitation",
    points: ["Interviews and workshops", "Observation", "Questionnaires"],
  },
  {
    place: "Team meeting",
    speech: "So, three priorities for next quarter.",
    kind: "list",
    title: "Next quarter",
    points: ["Launch in two new cities", "Faster customer replies", "Hire a second designer"],
  },
];

const STEPS = [
  {
    title: "Prepare",
    text: "Add your notes and documents and pick a template. LivoCue builds the deck, with its own slide for every verse and quote it finds.",
  },
  {
    title: "Review",
    text: "Check every slide before the event. Change the words or layout, add images and reorder. Your audience only sees what you have approved.",
  },
  {
    title: "Present",
    text: "Open the presentation window on any screen and start speaking. The matching slide comes up as you reach each point.",
  },
];

const AUDIENCES = [
  {
    label: "Church",
    head: "Preach from your notes",
    text: "Each verse you mention appears on screen, word for word. Your media team can focus on everything else.",
    kicker: "Romans 12:2",
    slide: "Be not conformed to this world: but be ye transformed by the renewing of your mind.",
  },
  {
    label: "Lecture and class",
    head: "Teach facing the class",
    text: "Your points come up as you reach them, so your attention stays on your students.",
    kicker: "Week 4",
    slide: "Functional vs non-functional requirements",
  },
  {
    label: "Project defence",
    head: "Defend your project with confidence",
    text: "Your slides keep pace as you walk through your work, so your attention stays on the panel.",
    kicker: "Chapter 3",
    slide: "Methodology and system design",
  },
  {
    label: "Business",
    head: "Present from your own reports",
    text: "Figures and plans come straight from the documents you add, and appear when you reach them.",
    kicker: "Quarterly review",
    slide: "What we delivered this quarter",
  },
  {
    label: "Conference",
    head: "Keep your eyes on the audience",
    text: "Your key points and quotes appear as you say them. No need to keep checking the screen behind you.",
    kicker: "Keynote",
    slide: "Three lessons from building in public",
  },
];

const CONTROLS = [
  { head: "Move forward or back", text: "Use your keyboard or a presentation clicker at any time." },
  { head: "Jump to any slide", text: "Bring up any point, verse or quote in one step." },
  { head: "Blank the screen", text: "Clear the display when you want the room on you, then bring it back." },
  { head: "Pause the following", text: "Turn automatic following off and on whenever you like." },
];

const FAQS = [
  {
    q: "Do I need to make slides first?",
    a: "No. Add your notes or documents and LivoCue prepares the slides. You can then edit anything you like.",
  },
  { q: "What files can I add?", a: "PDF, Word and plain text documents." },
  {
    q: "What if the wrong slide comes up?",
    a: "Move to the right one yourself. LivoCue keeps your choice on screen and follows on from there.",
  },
  { q: "What happens if I go off script?", a: "The current slide stays up until you come back to your material." },
  {
    q: "Can I use it in a video call or livestream?",
    a: "Yes. Share the presentation window the same way you would share any other window.",
  },
];

/* ---------- Small building blocks ---------- */

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-accent font-semibold text-canvas transition hover:bg-accent-hover active:scale-[0.98]";

function Eyebrow({ children }: { children: string }) {
  return <span className="text-[13px] uppercase tracking-[0.12em] text-accent">{children}</span>;
}

function Highlight({ children }: { children: string }) {
  return <span className="font-serif font-normal italic text-accent">{children}</span>;
}

/* ---------- Live window ---------- */

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Types out what the speaker says, then shows the matching slide, then moves to the next sample. */
function LiveWindow() {
  const reduced = usePrefersReducedMotion();
  const [sceneIndex, setSceneIndex] = useState(0);
  const [chars, setChars] = useState(0);
  const [hold, setHold] = useState(0);
  const scene = SCENES[sceneIndex];
  const done = chars >= scene.speech.length;

  useEffect(() => {
    // With reduced motion the speech appears whole and the samples change slowly.
    const tick = window.setInterval(
      () => {
        if (reduced) {
          setSceneIndex((i) => (i + 1) % SCENES.length);
          return;
        }
        if (!done) setChars((c) => c + 1);
        else if (hold < 48) setHold((h) => h + 1);
        else {
          setSceneIndex((i) => (i + 1) % SCENES.length);
          setChars(0);
          setHold(0);
        }
      },
      reduced ? 6000 : 70,
    );
    return () => window.clearInterval(tick);
  }, [reduced, done, hold]);

  const typed = reduced ? scene.speech : scene.speech.slice(0, chars);
  const showSlide = reduced || (done && hold >= 6);

  return (
    <div className="flex min-w-0 flex-col gap-3.5" aria-label="Example of LivoCue following a speaker" role="img">
      <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface px-[18px] py-4">
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.06em] text-muted">
          <span className="flex items-center gap-2">
            <span className="size-2 animate-pulse rounded-full bg-pink" />
            You're saying
          </span>
          <span>{scene.place}</span>
        </div>
        <p className="min-h-[52px] text-[17px] leading-relaxed">
          {typed}
          <span className="ml-0.5 inline-block h-[18px] w-0.5 translate-y-[3px] animate-pulse bg-pink" />
        </p>
      </div>

      <span className="pl-1 text-xs uppercase tracking-[0.06em] text-muted">Your audience sees</span>

      <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-[#0f1513]">
        <div
          className={`absolute inset-0 flex flex-col justify-center gap-3.5 px-[9%] py-[8%] transition-opacity duration-500 ${
            showSlide ? "opacity-100" : "opacity-0"
          }`}
        >
          {scene.kind === "verse" ? (
            <>
              <span className="text-xs uppercase tracking-[0.14em] text-accent sm:text-[13px]">{scene.reference}</span>
              <p className="font-serif text-xl leading-tight sm:text-[30px]">{scene.text}</p>
            </>
          ) : (
            <>
              <p className="font-serif text-2xl leading-none sm:text-4xl">{scene.title}</p>
              <span className="h-0.5 w-12 bg-pink" />
              <ul className="flex flex-col gap-1.5">
                {scene.points.map((point) => (
                  <li key={point} className="flex gap-2.5 text-sm text-[#c9d1cd] sm:text-lg">
                    <span className="text-accent">•</span>
                    {point}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Sections ---------- */

function Header() {
  return (
    <header className="border-b border-line">
      <nav className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-[18px]" aria-label="Main">
        <a href="#top" aria-label="LivoCue home">
          <Logo />
        </a>
        <div className="hidden items-center gap-7 text-[15px] text-muted md:flex">
          <a href="#how" className="transition hover:text-ink">How it works</a>
          <a href="#who" className="transition hover:text-ink">Who it's for</a>
          <a href="#control" className="transition hover:text-ink">Control</a>
          <a href="#faq" className="transition hover:text-ink">FAQ</a>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="px-4 py-2.5 text-[15px] font-medium transition hover:text-accent-hover">
            Sign in
          </Link>
          <Link to="/register" className={`${primaryButton} px-[18px] py-2.5 text-[15px]`}>
            Get started
          </Link>
        </div>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-14 px-6 pb-24 pt-16 md:pt-[88px]">
      <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-6">
        <h1 className="text-[40px] font-semibold leading-[1.04] tracking-tight sm:text-[60px]">
          The presentation assistant that <Highlight>follows your voice.</Highlight>
        </h1>
        <p className="max-w-[520px] text-[19px] leading-relaxed text-muted">
          LivoCue turns your notes and documents into slides before the event. While you speak, it shows the matching
          slide, verse or quote. You stay in control the whole time.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/register" className={`${primaryButton} px-6 py-[15px] text-base`}>
            Create your free account
          </Link>
          <a href="#how" className="rounded-xl border border-line px-[22px] py-[15px] text-base font-medium transition hover:bg-surface">
            See how it works
          </a>
        </div>
        <p className="text-sm text-muted">Free to start. No card needed.</p>
      </div>
      <div className="min-w-0 flex-[1_1_520px]">
        <LiveWindow />
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-4 border-t border-line bg-sidebar">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-11 px-6 py-[88px]">
        <div className="flex max-w-[640px] flex-col gap-3">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="text-[32px] font-semibold leading-tight sm:text-[40px]">Prepare, review, present.</h2>
        </div>
        <ol className="grid gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-7">
              <span className="font-serif text-[44px] leading-none text-accent">{i + 1}</span>
              <h3 className="text-[22px] font-semibold">{step.title}</h3>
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
  return (
    <section id="who" className="mx-auto flex max-w-[1200px] scroll-mt-4 flex-col gap-9 px-6 py-[88px]">
      <div className="flex max-w-[640px] flex-col gap-3">
        <Eyebrow>Who it's for</Eyebrow>
        <h2 className="text-[32px] font-semibold leading-tight sm:text-[40px]">Wherever you speak to a room.</h2>
      </div>
      <div className="flex flex-wrap gap-2.5">
        {AUDIENCES.map((a, i) => (
          <button
            key={a.label}
            type="button"
            aria-pressed={i === active}
            onClick={() => setActive(i)}
            className={`rounded-full border px-[18px] py-[11px] text-[15px] font-medium transition ${
              i === active ? "border-accent bg-accent text-canvas" : "border-line text-ink hover:bg-surface"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-8 rounded-[20px] border border-line bg-surface p-6 sm:p-9" aria-live="polite">
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5">
          <h3 className="text-[28px] font-semibold">{audience.head}</h3>
          <p className="text-[17px] leading-relaxed text-muted">{audience.text}</p>
        </div>
        <div className="flex aspect-video min-w-0 flex-[1_1_420px] flex-col justify-center gap-2.5 rounded-[14px] border border-line bg-[#0f1513] px-[8%] py-[6%]">
          <span className="text-xs uppercase tracking-[0.14em] text-accent">{audience.kicker}</span>
          <p className="font-serif text-2xl leading-snug sm:text-[30px]">{audience.slide}</p>
        </div>
      </div>
    </section>
  );
}

function Control() {
  return (
    <section id="control" className="scroll-mt-4 border-t border-line bg-sidebar">
      <div className="mx-auto flex max-w-[1200px] flex-wrap gap-12 px-6 py-[88px]">
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5">
          <Eyebrow>Control</Eyebrow>
          <h2 className="text-[32px] font-semibold leading-tight sm:text-[40px]">You decide what the room sees.</h2>
          <p className="text-[17px] leading-relaxed text-muted">
            LivoCue follows along. Whenever you step in, it waits for you and picks up again from where you are.
          </p>
        </div>
        <ul className="grid min-w-0 flex-[1_1_520px] gap-4 sm:grid-cols-2">
          {CONTROLS.map((c) => (
            <li key={c.head} className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface p-[22px]">
              <span className="text-[17px] font-semibold">{c.head}</span>
              <span className="text-[15px] leading-relaxed text-muted">{c.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function TrustAndScreens() {
  return (
    <section className="mx-auto grid max-w-[1200px] gap-5 px-6 py-[88px] md:grid-cols-2">
      <div className="flex flex-col gap-4 rounded-[20px] border border-line p-7 sm:p-9">
        <h2 className="text-[30px] font-semibold">Your content, checked by you</h2>
        <p className="leading-relaxed text-muted">
          Every slide comes from the documents you add. Verses appear exactly as written. LivoCue is AI-assisted, and
          you review every slide before anyone else sees it.
        </p>
      </div>
      <div className="flex flex-col gap-4 rounded-[20px] border border-line p-7 sm:p-9">
        <h2 className="text-[30px] font-semibold">Works on any screen</h2>
        <p className="leading-relaxed text-muted">
          Show it on a projector, a TV or a second monitor. You can also share the presentation window in any video call
          or livestream tool that supports screen sharing.
        </p>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-4 border-t border-line bg-sidebar">
      <div className="mx-auto flex max-w-[820px] flex-col gap-7 px-6 py-[88px]">
        <h2 className="text-[32px] font-semibold sm:text-[40px]">Questions</h2>
        <div>
          {FAQS.map((f, i) => (
            <details key={f.q} open={i === 0} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-[22px] text-lg font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="text-xl text-accent transition group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="pb-[22px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCall() {
  return (
    <section className="mx-auto flex max-w-[1200px] flex-col items-center gap-5 px-6 py-24 text-center">
      <h2 className="max-w-[760px] text-[36px] font-semibold leading-[1.08] sm:text-5xl">
        Prepare your next talk with <Highlight>LivoCue.</Highlight>
      </h2>
      <p className="text-lg text-muted">Free to start. No card needed.</p>
      <Link to="/register" className={`${primaryButton} px-7 py-4 text-[17px]`}>
        Create your free account
      </Link>
      <Link to="/login" className="text-[15px] text-muted transition hover:text-ink">
        Already have an account? Sign in
      </Link>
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
    <div className="min-h-full bg-canvas text-ink">
      <Header />
      <main>
        <Hero />
        <HowItWorks />
        <WhoItsFor />
        <Control />
        <TrustAndScreens />
        <Faq />
        <FinalCall />
      </main>
      <Footer />
    </div>
  );
}
