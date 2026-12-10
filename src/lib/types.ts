import type { SectionRef } from "./sections.ts";
import { CONFIG } from "./config.ts";
export type Layout = "title" | "statement" | "list" | "section" | "image" | "quote" | "scripture" | "closing";
/** Colour pair id within the presentation template (for example "chalk" in the LivoCue template). */
export type Theme = string;
export type Visuals = "illustrations" | "photos" | "abstract" | "none";
/** Accent id within the presentation template. */
export type Accent = string;
export type Variant = "left" | "centred";
export type DeckStatus = "ready" | "draft" | "preparing";

export interface Slide {
  id: string;
  layout: Layout;
  /** Main slides follow the planned order. Auxiliary slides are shown when the speaker refers to them. */
  kind: "main" | "aux";
  heading: string;
  text?: string;
  items?: string[];
  eyebrow?: string;
  author?: string;
  authorNote?: string;
  needsAttribution?: boolean;
  reference?: string;
  variant: Variant;
  /** Which arrangement of the layout to draw. Set by the template engine so repeated layouts look different. */
  arrangement?: number;
  source?: string;
  /** Short phrases the speaker is likely to say when this slide belongs on screen. Used by the live matcher. */
  cues?: string[];
  /** The passage from the source notes this slide covers. The speaker mostly talks from these, so the matcher listens for them. */
  notes?: string;
  /** The document section (DOC-02) this slide was made from. `source` names its file and page. */
  sectionId?: string;
  /** Scripture slides: true while the verse text has not been filled in from the Bible library. */
  verseMissing?: boolean;
}

export interface Presentation {
  id: string;
  title: string;
  presenter: string;
  category: string;
  /** Template id (a file in src/templates). Missing on older presentations, which use the LivoCue template. */
  template?: string;
  theme: Theme;
  visuals: Visuals;
  accent: Accent;
  status: DeckStatus;
  editedAt: number;
  files: string[];
  /** The speaker's notes as one text. The presenter view follows the speaker along it. */
  script?: string;
  /** "ai" when the documents held notes rather than a speech and the AI wrote the script. */
  scriptSource?: "notes" | "ai";
  /** The sections the documents were divided into, with file and page (DOC-01, DOC-02). Text is not stored twice. */
  sections?: SectionRef[];
  slides: Slide[];
}

export interface TranscriptLine {
  t: string;
  text: string;
  /** Slide label shown when the matcher moved to a slide on this line. */
  slideLabel?: string;
  quote?: boolean;
}

export interface SessionRecord {
  id: string;
  presentationId: string;
  title: string;
  category: string;
  date: number;
  minutes: number;
  slidesShown: number;
  quotesDisplayed: number;
  summary: string;
  topics: string[];
  actionItems: string[];
  transcript: TranscriptLine[];
}

export interface User {
  name: string;
  email: string;
  /** Firebase user id. Absent for the demo account. */
  uid?: string;
  /** True for the built-in demo account, which is never sent to Firebase. */
  demo?: boolean;
}

export interface Settings {
  microphoneId: string;
  bibleTranslation: string;
  whenNothingMatches: "keep" | "title";
  pauseAfterManualSeconds: 5 | 10 | 30;
  /** Slide transitions in the presentation window. Missing means on. */
  transitions?: boolean;
  /** Spoken navigation commands such as "next slide" and "show that verse again" (AIL-03). Missing means on. */
  spokenCommands?: boolean;
}

export const PLAN = CONFIG.plan;

export const BIBLE_TRANSLATIONS = [
  "King James Version (KJV)",
  "World English Bible (WEB)",
  "American Standard Version (ASV)",
];
