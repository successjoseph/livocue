import type { Presentation, SessionRecord, Settings, Slide, TranscriptLine } from "./types";

const now = Date.now();
const H = 3600_000;
const D = 24 * H;

let n = 0;
const id = () => `s${++n}`;

const s = (p: Partial<Slide> & Pick<Slide, "layout" | "heading">): Slide => ({
  id: id(),
  kind: "main",
  variant: "left",
  ...p,
});

export const q4Slides: Slide[] = [
  s({ layout: "title", heading: "Q4 Business Review", eyebrow: "Yellow Basket · Investor update", text: "Tolu Adebayo, Founder" }),
  s({ layout: "statement", heading: "32%", eyebrow: "This year", text: "revenue growth, taking us to ₦48m in sales.", source: "q4-report.pdf · page 5" }),
  s({
    layout: "list",
    heading: "Three growth levers",
    items: ["Repeat customers", "Same-day delivery", "Office bulk orders"],
    source: "q4-report.pdf · page 7",
  }),
  s({ layout: "statement", heading: "Where the money goes", eyebrow: "Costs", text: "62% of spend is delivery and packaging.", source: "q4-report.pdf · page 9" }),
  s({ layout: "section", heading: "What we learned", eyebrow: "Part two" }),
  s({ layout: "image", heading: "Same-day delivery", text: "Orders placed before 11am arrive by 4pm, and customers noticed.", source: "investor-notes.docx" }),
  s({ layout: "statement", heading: "₦1.2m", eyebrow: "Office orders", text: "average monthly value from bulk office customers.", source: "q4-report.pdf · page 12" }),
  s({ layout: "closing", heading: "Thank you", text: "Questions and discussion", eyebrow: "Tolu Adebayo, Founder" }),
  s({
    kind: "aux",
    layout: "quote",
    heading: "Price is what you pay. Value is what you get.",
    author: "Warren Buffett",
    authorNote: "Investor, 2008 shareholder letter",
    source: "investor-notes.docx · page 3",
  }),
  s({
    kind: "aux",
    layout: "quote",
    heading: "I stopped going to the market. Yellow Basket comes to my office.",
    author: "Customer review",
    authorNote: "Lagos office customer",
    source: "q4-report.pdf · page 14",
  }),
  s({
    kind: "aux",
    layout: "quote",
    heading: "Faster than going to the market, and cheaper than the supermarket.",
    needsAttribution: true,
    source: "investor-notes.docx · page 6",
  }),
];

const shepherd: Slide[] = [
  s({ layout: "title", heading: "The Good Shepherd", eyebrow: "Sunday service", text: "Pastor Ade" }),
  s({ layout: "statement", heading: "He knows His sheep", eyebrow: "Opening", text: "A shepherd knows every one by name." }),
  s({ layout: "list", heading: "Three things a shepherd does", items: ["Leads", "Feeds", "Protects"] }),
  s({ layout: "closing", heading: "Go in peace", text: "See you next Sunday" }),
  s({ kind: "aux", layout: "scripture", heading: "The Lord is my shepherd; I shall not want.", reference: "Psalm 23:1", text: "King James Version" }),
  s({ kind: "aux", layout: "scripture", heading: "I am the good shepherd: the good shepherd giveth his life for the sheep.", reference: "John 10:11", text: "King James Version" }),
];

const filler = (title: string, presenter: string): Slide[] => [
  s({ layout: "title", heading: title, text: presenter }),
  s({ layout: "statement", heading: "Why this matters", text: "A short point drawn from your notes." }),
  s({ layout: "closing", heading: "Thank you", text: "Questions" }),
];

const make = (
  p: Pick<Presentation, "id" | "title" | "presenter" | "category" | "theme" | "visuals" | "status" | "editedAt" | "files"> & Partial<Pick<Presentation, "template" | "accent">> & {
    slides: Slide[];
  },
): Presentation => ({ accent: "valley-dusk", ...p });

export const seedPresentations: Presentation[] = [
  make({
    id: "q4", title: "Q4 Business Review", presenter: "Tolu Adebayo", category: "Investor update", theme: "chalk",
    visuals: "illustrations", status: "ready", editedAt: now - 2 * H, files: ["q4-report.pdf", "investor-notes.docx"], slides: q4Slides,
  }),
  make({
    id: "shepherd", title: "Sunday Service: The Good Shepherd", presenter: "Pastor Ade", category: "Church service", template: "sanctuary", theme: "linen", accent: "gold",
    visuals: "illustrations", status: "draft", editedAt: now - 1 * D, files: ["sermon-notes.docx"], slides: shepherd,
  }),
  make({
    id: "netsec", title: "Network Security in Nigerian SMEs", presenter: "Tolu Adebayo", category: "Project defence", template: "lecture", theme: "whiteboard", accent: "ink-blue",
    visuals: "photos", status: "preparing", editedAt: now - 3 * D, files: ["thesis-chapter-4.pdf"], slides: filler("Network Security in Nigerian SMEs", "Tolu Adebayo"),
  }),
  make({
    id: "pitch", title: "Pitch: Yellow Basket for Offices", presenter: "Tolu Adebayo", category: "Sales pitch", template: "ledger", theme: "slate", accent: "emerald",
    visuals: "illustrations", status: "draft", editedAt: now - 4 * D, files: ["pitch-notes.docx"], slides: filler("Fresh food for your office, every week", "Tolu Adebayo"),
  }),
  make({
    id: "onboarding", title: "Onboarding 101", presenter: "Tolu Adebayo", category: "Training session", template: "workshop", theme: "cream", accent: "coral",
    visuals: "illustrations", status: "ready", editedAt: now - 6 * D, files: ["handbook.pdf"], slides: filler("Welcome to the team", "Tolu Adebayo"),
  }),
];

const q4Transcript: TranscriptLine[] = [
  { t: "12:31", text: "So why do customers pay a little more for us than the market?" },
  { t: "12:38", text: "Because we save them the trip and the stress. Warren Buffett said," },
  { t: "12:46", text: "“Price is what you pay. Value is what you get.”", slideLabel: "Quote · Warren Buffett", quote: true },
  { t: "12:52", text: "Three things drove that growth. The first is repeat customers.", slideLabel: "Slide 3 · Three growth levers" },
  { t: "12:58", text: "Second, same-day delivery, which customers noticed straight away.", slideLabel: "Slide 6 · Same-day delivery" },
];

export const seedSessions: SessionRecord[] = [
  {
    id: "ses1", presentationId: "q4", title: "Q4 Business Review", category: "Investor update", date: new Date("2026-11-30T17:00:00").getTime(),
    minutes: 18, slidesShown: 16, quotesDisplayed: 3,
    summary:
      "Tolu took investors through Q4. Revenue grew 32% to ₦48m, driven by WhatsApp reorders, same-day delivery and office bulk orders. Investors asked most about delivery costs and when the Yaba hub will pay for itself.",
    topics: ["Revenue growth", "Repeat customers", "Same-day delivery", "Office orders", "Delivery costs", "Yaba hub payback"],
    actionItems: [
      "Add the delivery cost breakdown investors asked about to slide 9",
      "Shorten the market section to under two minutes",
      "Send the Yaba hub payback figures by Friday",
    ],
    transcript: q4Transcript,
  },
  { id: "ses2", presentationId: "shepherd", title: "Sunday Service: The Good Shepherd", category: "Church service", date: new Date("2026-11-29T10:00:00").getTime(), minutes: 48, slidesShown: 31, quotesDisplayed: 0, summary: "A sermon on Psalm 23 and John 10.", topics: ["Psalm 23", "John 10"], actionItems: [], transcript: [] },
  { id: "ses3", presentationId: "netsec", title: "Network Security in Nigerian SMEs", category: "Project defence", date: new Date("2026-11-24T14:00:00").getTime(), minutes: 12, slidesShown: 14, quotesDisplayed: 0, summary: "Practice defence run.", topics: ["Network security"], actionItems: [], transcript: [] },
  { id: "ses4", presentationId: "pitch", title: "Pitch: Yellow Basket for Offices", category: "Practice run", date: new Date("2026-11-20T11:00:00").getTime(), minutes: 24, slidesShown: 19, quotesDisplayed: 1, summary: "Pitch rehearsal.", topics: ["Office delivery"], actionItems: [], transcript: [] },
  { id: "ses5", presentationId: "onboarding", title: "Onboarding 101", category: "Training session", date: new Date("2026-11-14T09:00:00").getTime(), minutes: 22, slidesShown: 22, quotesDisplayed: 0, summary: "New hire training.", topics: ["Onboarding"], actionItems: [], transcript: [] },
];

export const defaultSettings: Settings = {
  microphoneId: "default",
  bibleTranslation: "King James Version (KJV)",
  whenNothingMatches: "keep",
  pauseAfterManualSeconds: 10,
};
