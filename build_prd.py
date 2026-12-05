"""Builds the revised PRD & FRD as a PDF, styled to match the original document."""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer,
                                Table, TableStyle, PageBreak, KeepTogether)
from reportlab.platypus.flowables import HRFlowable
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

pdfmetrics.registerFont(TTFont("UI", "C:/Windows/Fonts/segoeui.ttf"))
pdfmetrics.registerFont(TTFont("UIB", "C:/Windows/Fonts/segoeuib.ttf"))
pdfmetrics.registerFontFamily("UI", normal="UI", bold="UIB")

NAVY = colors.HexColor("#17304F")
GREEN = colors.HexColor("#236B57")
TEXT = colors.HexColor("#2B2F36")
MUTED = colors.HexColor("#5A6B85")
ROW = colors.HexColor("#F3F5F7")
LINE = colors.HexColor("#DDE2E8")

TITLE = "AI-Powered Live Presentation Assistant"

body = ParagraphStyle("body", fontName="UI", fontSize=9.5, leading=14, textColor=TEXT, spaceAfter=5)
bullet = ParagraphStyle("bullet", parent=body, leftIndent=10, spaceAfter=3)
flow = ParagraphStyle("flow", parent=body, textColor=MUTED, spaceAfter=2)
h_part = ParagraphStyle("part", fontName="UIB", fontSize=19, leading=24, textColor=NAVY, spaceAfter=10)
h1 = ParagraphStyle("h1", fontName="UIB", fontSize=13, leading=17, textColor=GREEN, spaceBefore=8, spaceAfter=5)
h2 = ParagraphStyle("h2", fontName="UIB", fontSize=11, leading=15, textColor=GREEN, spaceBefore=6, spaceAfter=4)
cell = ParagraphStyle("cell", fontName="UI", fontSize=8.5, leading=11, textColor=TEXT)
cellh = ParagraphStyle("cellh", fontName="UIB", fontSize=8.5, leading=11, textColor=colors.white)

story = []
P = lambda t, s=body: story.append(Paragraph(t, s))
H1 = lambda t: P(t, h1)
H2 = lambda t: P(t, h2)


def bullets(items):
    for i in items:
        P("• " + i, bullet)


def numbered(items):
    for n, i in enumerate(items, 1):
        P(f"{n}. {i}", bullet)


def fr(code, name, text):
    P(f"{code}: {name}: {text}")


def table(rows, widths):
    data = [[Paragraph(c, cellh) for c in rows[0]]] + [[Paragraph(c, cell) for c in r] for r in rows[1:]]
    t = Table(data, colWidths=widths, repeatRows=1)
    style = [("BACKGROUND", (0, 0), (-1, 0), GREEN),
             ("VALIGN", (0, 0), (-1, -1), "TOP"),
             ("BOX", (0, 0), (-1, -1), 0.5, LINE),
             ("LINEBELOW", (0, 1), (-1, -1), 0.5, LINE),
             ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
             ("LEFTPADDING", (0, 0), (-1, -1), 6)]
    for r in range(2, len(data), 2):
        style.append(("BACKGROUND", (0, r), (-1, r), ROW))
    t.setStyle(TableStyle(style))
    story.append(t)
    story.append(Spacer(1, 6))


def arrows(steps):
    for n, s in enumerate(steps):
        P(s, flow)
        if n < len(steps) - 1:
            P("↓", flow)


W = A4[0] - 40 * mm

# ---------------- Cover ----------------
story.append(Spacer(1, 70 * mm))
P("AI-POWERED LIVE<br/>PRESENTATION ASSISTANT",
  ParagraphStyle("ct", fontName="UIB", fontSize=26, leading=32, textColor=NAVY, alignment=TA_CENTER, spaceAfter=14))
P("PRODUCT REQUIREMENTS DOCUMENT (PRD)<br/>AND FUNCTIONAL REQUIREMENTS DOCUMENT (FRD)",
  ParagraphStyle("cs", fontName="UI", fontSize=10.5, leading=15, textColor=MUTED, alignment=TA_CENTER, spaceAfter=18))
story.append(HRFlowable(width="38%", thickness=1.2, color=GREEN, spaceAfter=20))
table([["Document", "Details"],
       ["PRD Version", "2.0"],
       ["FRD Version", "2.0"],
       ["Status", "Proposed for MVP Development"],
       ["Target Timeline", "8 Days"],
       ["Platform", "Desktop Application with Cloud Backup"],
       ["Workflow", "Prepare, Review, Present"]], [W * 0.28, W * 0.72])
story.append(Spacer(1, 22 * mm))
P("Prepared for product and engineering alignment",
  ParagraphStyle("cf", fontName="UI", fontSize=11, textColor=MUTED, alignment=TA_CENTER))
story.append(PageBreak())

# ---------------- PART ONE: PRD ----------------
P("PART ONE: PRODUCT REQUIREMENTS DOCUMENT (PRD)", h_part)

H1("1. Product Overview")
P("The AI-Powered Live Presentation Assistant turns a speaker's documents into a ready presentation before "
  "the event, then follows the speaker during the event and shows the right slide as they speak.")
P("Users add their notes and documents. The AI prepares a full slide deck from them, the user reviews and "
  "edits it, and during the presentation the system listens and moves to the matching slide. The presentation "
  "runs in its own window, so it can be shown on a projector or shared on any meeting or streaming platform "
  "that lets users pick a window or screen to share.")
P("The product is designed for churches, business meetings, conferences, classrooms, training sessions and "
  "other presentation settings.")

H1("2. Problem Statement")
P("Presenters either build slides by hand ahead of time or rely on someone to search for content while they "
  "speak. Both are slow. Searching live also risks showing unchecked content to an audience and depends on a "
  "fast connection at the worst possible moment.")
P("Most of what a speaker will say is already in their notes. Finding scripture, key points and supporting "
  "material can happen before the event, so the live part has one job: show the right prepared slide at the "
  "right time.")

H1("3. Product Vision")
P("To give every speaker a presentation that is built from their own notes and keeps pace with them as they speak.")

H1("4. Product Goals")
numbered(["Turn uploaded documents into a complete, tagged slide deck.",
          "Detect structured references, such as scripture, and give each its own slide.",
          "Let users review and edit every slide before presenting.",
          "Present in a dedicated window that any display or sharing platform can show.",
          "Follow the speaker live and move to the matching slide.",
          "Keep the presentation on screen and under the presenter's control if the connection drops.",
          "Save a transcript and summary after each presentation."])

H1("5. Target Users")
bullets(["Primary users: pastors and church media teams; business presenters; teachers and lecturers; "
         "conference speakers.",
         "Secondary users: event production teams; training facilitators; corporate communication teams."])

H1("6. MVP Scope")
P("There is one workflow for every user. The product has no separate modes for different industries or "
  "settings. Each presentation moves through three stages.")
H2("A. Prepare")
P("The user creates a presentation, or picks a template, and adds documents. The AI builds the deck: a title "
  "slide, content slides, one slide for each scripture or structured reference, supporting slides and a "
  "closing slide. Every slide receives tags and likely trigger phrases. Where a slide would benefit from a "
  "picture, the AI leaves a placeholder and asks the user to attach an image or screenshot.")
H2("B. Review")
P("The user opens the prepared presentation, checks each slide and edits anything: text, order, images and "
  "tags. The user may also present it exactly as prepared.")
H2("C. Present")
P("The user clicks Present. A separate window opens on the title slide. The system transcribes the speaker, "
  "matches what is said to the prepared slides and moves to the right one. When the speaker closes, it shows "
  "the closing slide. The presenter can move slides by hand at any time.")

H1("7. Core Product Modules")
mods = [
    ("Module 1: Accounts and Limits",
     "Users can register, sign in and out, and see their presentation library. Each account has limits on the "
     "number of presentations and the storage it can use."),
    ("Module 2: Presentation Library",
     "Each presentation is one self-contained package: its slides, tags, attached images, source documents and "
     "pointers to where each detail came from. It is stored on the user's device and backed up to the cloud "
     "until the user deletes it. If the local copy fails, the app reloads it from the backup."),
    ("Module 3: Templates",
     "Users can pick a template before preparation. The AI arranges the prepared content using that template's "
     "layouts and styles."),
    ("Module 4: AI Preparation",
     "The AI reads the documents and produces the deck, including the title and closing slides, tags and "
     "trigger phrases for every slide, and requests for images where they would help. It must not invent "
     "scripture, quotations, figures or document references."),
    ("Module 5: Reference Library",
     "Scripture is structured data: book, chapter and verse. The app stores it locally and looks up any "
     "reference directly, so scripture text is always exact and never generated or searched for."),
    ("Module 6: Review Editor",
     "Users can view, edit, add, remove and reorder slides, attach images and screenshots, adjust tags, and ask "
     "the AI to redo a single slide."),
    ("Module 7: Presenter Window",
     "A clean window that shows only slides. It can be moved to any screen, set to full screen, or picked in any "
     "screen-sharing tool."),
    ("Module 8: Live Slide Matching",
     "The app transcribes the speaker and matches speech to the tags of the current presentation. A spoken "
     "reference such as Matthew 10:41 moves to its slide at once. Topic matches move only when the match is "
     "clear. Closing remarks bring up the closing slide. If the speaker quotes a verse that is not in the deck, "
     "the app creates its slide from the Reference Library and shows it. If nothing matches, the slide stays."),
    ("Module 9: Manual Control",
     "The presenter can always use the keyboard or a clicker to go forward, go back, jump to a slide or blank "
     "the screen. Any manual action pauses automatic matching for a short time. Teams with a media person can "
     "use an optional companion view on a second device."),
    ("Module 10: After the Presentation",
     "When the presentation ends, the system saves the transcript and produces a short summary, the main topics "
     "and any action items."),
]
for name, text in mods:
    H2(name)
    P(text)

H1("8. Key User Journey")
numbered(["User signs in.",
          "User creates a presentation, or picks a template.",
          "User adds documents.",
          "AI prepares the deck.",
          "User reviews and edits it, attaching images where asked.",
          "User clicks Present.",
          "User moves the presenter window to the projector, or shares it in a meeting tool.",
          "User speaks, and the slides follow.",
          "User moves slides by hand whenever needed.",
          "Closing remarks bring up the closing slide.",
          "User ends the presentation, and the transcript and summary are saved."])

H1("9. MVP Success Metrics")
bullets(["A usable deck, with title, closing and scripture slides, is prepared from uploaded documents.",
         "Spoken references reach the screen almost instantly.",
         "Topic matches move to the right slide within a few seconds.",
         "Wrong slide changes are rare, and manual control always works.",
         "The presentation stays on screen and controllable without a connection.",
         "The transcript and summary are saved after each presentation."])
P("Initial targets: show an explicitly spoken reference within about one second; complete topic matches within "
  "about two to three seconds of a finished sentence; show no content the user has not reviewed, except "
  "scripture taken directly from the Reference Library; and complete a full presentation from preparation to "
  "summary.")

H1("10. Out of Scope for MVP")
bullets(["Native Android and iOS applications.",
         "Direct integrations with meeting or presentation platforms. Window sharing already covers them.",
         "Live searching outside the prepared presentation.",
         "AI-generated images.",
         "Billing and subscriptions.",
         "Speaker identification.",
         "Multiple-language transcription.",
         "Several people editing one presentation at the same time.",
         "Video editing and streaming."])

H1("11. Technical Stack")
STACK = [["Layer", "Proposed Technology", "Responsibility"],
         ["Desktop App", "Cross-platform desktop framework", "Library, review editor, presenter window"],
         ["Local Storage", "On-device database and file store", "Offline copy of every presentation"],
         ["Cloud Backend", "Managed database, authentication and file storage", "Accounts, backups and limits"],
         ["Speech-to-Text", "Streaming transcription provider of choice", "Live transcript"],
         ["AI", "AI model of choice", "Preparing slides and tags, summaries"],
         ["Slide Matching", "Runs in the app against the current presentation", "Choosing the slide to show"],
         ["Reference Data", "Licensed or public-domain scripture dataset", "Exact scripture text by reference"],
         ["Deployment", "Desktop installers with automatic updates; managed cloud hosting",
          "Distribution and hosted services"]]
table(STACK, [W * 0.2, W * 0.42, W * 0.38])

H1("12. Product Architecture")
P("Stage 1: Prepare")
arrows(["Uploaded Documents", "AI Preparation", "Slides, Tags and Reference Slides", "Template Applied",
        "Saved on Device and Backed Up to the Cloud"])
story.append(Spacer(1, 6))
P("Stage 2: Review")
arrows(["Prepared Presentation", "User Edits and Attaches Images", "Presentation Ready"])
story.append(Spacer(1, 6))
P("Stage 3: Present")
arrows(["Microphone Audio", "Live Transcript", "Slide Matching (Prepared Slides and Reference Library)",
        "Presenter Window", "Projector or Any Screen-Sharing Platform"])

H1("13. Security and Privacy")
bullets(["Users must be told when audio is being captured, and appropriate consent must be obtained.",
         "Service credentials must stay on the server and never ship inside the desktop app.",
         "Documents and presentations are private by default, and users can only open their own.",
         "Deleting a presentation removes both the device copy and the cloud backup.",
         "Audio and transcripts must not be used for model training without permission.",
         "The presenter window must never show notes, transcripts or controls."])

H1("14. Eight-Day Development Plan")
table([["Day", "Focus"],
       ["Day 1", "Architecture, project setup, and local and cloud data design."],
       ["Day 2", "Accounts, presentation library, device storage and cloud backup."],
       ["Day 3", "Document upload, text extraction and the Reference Library."],
       ["Day 4", "AI preparation: slides, title and closing slides, tags, image requests and templates."],
       ["Day 5", "Review editor."],
       ["Day 6", "Presenter window, live transcription and manual control."],
       ["Day 7", "Slide matching, closing detection, summaries and testing."],
       ["Day 8", "Bug fixing, installers and MVP demonstration."]], [W * 0.15, W * 0.85])

H1("15. Definition of Success")
P("The MVP is successful when a user can add documents, receive a prepared deck with title, closing and "
  "scripture slides, edit it, present it in its own window and have the slides follow their speech, with "
  "manual control available at all times. The system must also save the transcript and produce a summary.")
P("<b>Product principle:</b> Prepare before the event, review before the audience sees anything, and follow the "
  "speaker during it. One workflow serves every kind of presenter.")
story.append(PageBreak())

# ---------------- PART TWO: FRD ----------------
P("PART TWO: FUNCTIONAL REQUIREMENTS DOCUMENT (FRD)", h_part)

H1("1. Introduction")
P("This document defines how the AI-Powered Live Presentation Assistant behaves: what it must do, how users "
  "work with it, and how its modules connect.")

H1("2. User Roles")
H2("2.1 Presenter")
bullets(["Create presentations and choose templates.", "Add documents.", "Review and edit slides.",
         "Present and control slides.", "View transcripts and summaries."])
H2("2.2 Companion Controller (optional)")
bullets(["Move slides, blank the screen and pause automatic matching from a second device.",
         "Cannot edit slides or open the library."])
P("For the MVP, the presenter handles everything. A companion controller is not required.")
H2("2.3 Audience")
bullets(["Sees only the presenter window.", "Cannot see notes, transcripts or controls."])

H1("3. Functional Requirements")
H2("MODULE 1: ACCOUNTS AND LIMITS")
fr("FR-001", "User Registration", "The system shall allow new users to create accounts.")
fr("FR-002", "User Login", "The system shall allow registered users to sign in securely.")
fr("FR-003", "User Logout", "The system shall allow users to sign out securely.")
fr("FR-004", "Library", "The system shall display the user's presentations.")
fr("FR-005", "Usage Limits", "The system shall enforce limits on the number of presentations and storage per "
   "account, and show the user their current usage.")

H2("MODULE 2: PRESENTATION PACKAGE AND STORAGE")
fr("FR-006", "Create Presentation", "The system shall allow users to create a presentation with a title and an "
   "optional template.")
fr("FR-007", "Presentation Package", "The system shall keep each presentation's slides, tags, images, source "
   "documents and source pointers together as one package.")
fr("FR-008", "Device Copy", "The system shall store every presentation on the user's device.")
fr("FR-009", "Cloud Backup", "The system shall back up each presentation to the cloud after changes.")
fr("FR-010", "Recovery", "The system shall reload a presentation from the cloud backup if the device copy is "
   "missing or damaged.")
fr("FR-011", "Delete Presentation", "The system shall remove both the device copy and the cloud backup when a "
   "presentation is deleted.")

H2("MODULE 3: DOCUMENTS AND TEMPLATES")
fr("FR-012", "Upload Documents", "The system shall accept PDF and plain-text documents.")
fr("FR-013", "Validate Documents", "The system shall reject unsupported formats and files above the size limit.")
fr("FR-014", "Extract Text", "The system shall extract readable text from uploaded documents.")
fr("FR-015", "Choose Template", "The system shall let users pick a template before preparation.")
fr("FR-016", "Preparation Progress", "The system shall show progress while preparing and tell the user when the "
   "presentation is ready or if preparation has failed.")

H2("MODULE 4: AI PREPARATION")
fr("FR-017", "Build Slides", "The system shall build slides from the key points of the uploaded documents.")
fr("FR-018", "Title and Closing Slides", "The system shall always create a title slide and a closing slide.")
fr("FR-019", "Reference Slides", "The system shall detect scripture references, including verse ranges, and "
   "create one slide for each using exact text from the Reference Library.")
fr("FR-020", "Slide Tags", "The system shall give every slide tags and likely trigger phrases for live matching.")
fr("FR-021", "Source Pointers", "The system shall record the document and page each slide was drawn from.")
fr("FR-022", "Image Requests", "The system shall mark slides that would benefit from a picture and ask the user to "
   "attach an image or screenshot.")
fr("FR-023", "No Invented Content", "The system shall not invent scripture, quotations, figures or document "
   "references. Such content must come from the user's documents or the Reference Library.")

H2("MODULE 5: REFERENCE LIBRARY")
fr("FR-024", "Structured Lookup", "The system shall find scripture by book, chapter and verse.")
fr("FR-025", "Exact Text", "The system shall display scripture exactly as stored in the Reference Library.")
fr("FR-026", "Translation Choice", "The system shall let users choose from the translations available.")
fr("FR-027", "Offline Availability", "The system shall keep the Reference Library on the user's device.")

H2("MODULE 6: REVIEW EDITOR")
fr("FR-028", "Open Presentation", "The system shall open any prepared presentation for review.")
fr("FR-029", "Edit Slides", "The user shall be able to edit the text on any slide.")
fr("FR-030", "Arrange Slides", "The user shall be able to add, delete, duplicate and reorder slides.")
fr("FR-031", "Attach Images", "The user shall be able to attach images and screenshots to any slide.")
fr("FR-032", "Edit Tags", "The user shall be able to view and change the tags on each slide.")
fr("FR-033", "Redo a Slide", "The user shall be able to ask the AI to prepare a single slide again.")
fr("FR-034", "Preview", "The user shall be able to preview slides as the audience will see them.")

H2("MODULE 7: PRESENTER WINDOW")
fr("FR-035", "Open Presenter Window", "Clicking Present shall open a separate window on the title slide.")
fr("FR-036", "Any Screen", "The presenter window shall move to any connected display and switch to full screen.")
fr("FR-037", "Shareable Window", "The presenter window shall be a standard window that screen-sharing tools can "
   "select.")
fr("FR-038", "Clean Output", "The presenter window shall show slides only.")

H2("MODULE 8: LIVE TRANSCRIPTION AND SLIDE MATCHING")
fr("FR-039", "Microphone Permission", "The system shall request microphone permission before capturing audio.")
fr("FR-040", "Live Transcription", "The system shall convert speech to text during the presentation.")
fr("FR-041", "Microphone Status", "The system shall show the presenter, outside the presenter window, whether "
   "the microphone and transcription are working.")
fr("FR-042", "Reference Jump", "The system shall move to a reference's slide as soon as the reference is spoken.")
fr("FR-043", "Topic Matching", "The system shall match speech to slide tags and move only when the match is clear "
   "and the topic has held.")
fr("FR-044", "Unplanned Reference", "When a spoken scripture reference has no slide, the system shall create one "
   "from the Reference Library, show it and add it to the presentation.")
fr("FR-045", "Closing Detection", "The system shall detect closing remarks and show the closing slide.")
fr("FR-046", "No Match", "The system shall stay on the current slide when nothing matches.")
fr("FR-047", "Stable Movement", "The system shall not switch back and forth between slides in quick succession.")

H2("MODULE 9: MANUAL CONTROL")
fr("FR-048", "Keyboard and Clicker", "The presenter shall be able to go forward and back with the keyboard or a "
   "clicker.")
fr("FR-049", "Blank Screen", "The presenter shall be able to blank the presenter window and bring it back.")
fr("FR-050", "Jump to Slide", "The presenter shall be able to jump to any slide.")
fr("FR-051", "Manual Priority", "Any manual action shall pause automatic matching for a set time.")
fr("FR-052", "Auto-Follow Switch", "The presenter shall be able to turn automatic matching on and off.")
fr("FR-053", "Companion Control", "The system may allow a second device to control slides.")

H2("MODULE 10: AFTER THE PRESENTATION")
fr("FR-054", "Save Transcript", "The system shall save the transcript when the presentation ends.")
fr("FR-055", "Generate Summary", "The system shall produce a short summary.")
fr("FR-056", "Key Topics", "The system shall list the main topics covered.")
fr("FR-057", "Action Items", "The system shall list possible action items where they apply.")
fr("FR-058", "Presentation History", "The user shall be able to open past transcripts and summaries for each "
   "presentation.")

H1("4. User Interface Requirements")
ui = [("4.1 Authentication Screens", ["Registration", "Login"]),
      ("4.2 Library", ["New presentation button", "Templates", "Presentation list", "Usage against limits"]),
      ("4.3 Prepare Screen", ["Presentation title", "Template choice", "Document upload", "Prepare button",
                              "Preparation progress"]),
      ("4.4 Review Editor", ["Slide list", "Slide editor", "Image placeholders with attach option", "Tags panel",
                             "Present button"]),
      ("4.5 Presenter Control View", ["Current and next slide", "Live transcript", "Microphone status",
                                      "Auto-follow switch", "Manual controls"]),
      ("4.6 Presenter Window", ["Slides only, full screen"]),
      ("4.7 After-Presentation Screen", ["Transcript", "Summary", "Key topics", "Action items"])]
for name, items in ui:
    H2(name)
    bullets(items)

H1("5. Core System Workflows")
wf = [("Workflow A: Prepare", ["User creates a presentation or picks a template.", "User adds documents.",
                               "System extracts the text.",
                               "AI builds slides, title and closing slides, and reference slides.",
                               "AI tags every slide and requests images where needed.",
                               "System saves the presentation on the device and backs it up."]),
      ("Workflow B: Review", ["User opens the presentation.", "User edits slides and attaches images.",
                              "System saves and backs up the changes."]),
      ("Workflow C: Present", ["User clicks Present and grants microphone access.",
                               "Presenter window opens on the title slide.", "System transcribes the speaker.",
                               "System matches speech to slides and moves to the right one.",
                               "Presenter moves slides by hand when needed.",
                               "Closing remarks bring up the closing slide."]),
      ("Workflow D: After the Presentation", ["User ends the presentation.", "System stops audio capture.",
                                              "System saves the transcript.",
                                              "AI produces the summary, key topics and action items.",
                                              "System saves the record with the presentation."])]
for name, steps in wf:
    H2(name)
    numbered(steps)

H1("6. Technical and Integration Requirements")
table([["Component", "Technology", "Responsibility"]] + STACK[1:], [W * 0.2, W * 0.42, W * 0.38])
H2("Main Data Entities")
numbered(["Profiles", "Presentations", "Templates", "Source Documents", "Slides", "Slide Tags",
          "Attached Images", "Reference Library", "Presentation Runs", "Transcripts", "Summaries"])
H2("Main System Integrations")
bullets(["Speech-to-text provider of choice for live transcription.",
         "AI model of choice for preparation and summaries.",
         "Cloud backend for accounts, backups and limits.",
         "Scripture dataset for the Reference Library."])

H1("7. Non-Functional Requirements")
nfr = [("Performance", ["Spoken references should reach the screen almost instantly.",
                        "Slide changes should never stutter or lag behind the speaker.",
                        "Preparation should finish within minutes for typical documents."]),
       ("Reliability", ["A lost connection must not stop the presentation.",
                        "Manual control must work at all times.",
                        "Automatic matching should resume when the connection returns."]),
       ("Security", ["Service credentials must stay on the server.",
                     "Users must only open their own presentations and documents.",
                     "Cloud backups must not be publicly accessible."]),
       ("Usability", ["Prepare, Review and Present should be clear from the first screen.",
                      "Presenter controls should work with one key or one click.",
                      "Slides should stay clean and readable from a distance."]),
       ("Privacy", ["The presenter must always see when the microphone is on.",
                    "Appropriate consent must be obtained.",
                    "Users control how long transcripts are kept and can delete them."])]
for name, items in nfr:
    H2(name)
    bullets(items)

H1("8. Error Handling")
bullets(["Microphone permission denied.", "Connection lost during a presentation.",
         "Transcription service unavailable.", "AI service unavailable during preparation.",
         "Document upload or text extraction failure.", "Device copy missing or damaged.",
         "Storage or presentation limit reached.", "Presenter window closed or display disconnected."])
P("If transcription or matching fails, the presentation stays on screen and the presenter continues by hand.")

H1("9. MVP Acceptance Criteria")
numbered(["A user can register and sign in.",
          "A user can create a presentation, with or without a template.",
          "A user can upload a supported document.",
          "The AI prepares a deck with title, content, reference and closing slides.",
          "Scripture slides show exact text from the Reference Library.",
          "Every slide has tags and a source pointer.",
          "The AI asks for images where a slide needs one.",
          "A user can edit, reorder and add images to slides.",
          "Presentations are stored on the device and backed up to the cloud.",
          "Present opens a separate window that can be shown on any screen or shared.",
          "Spoken references move to the right slide.",
          "Topic matching moves to the right slide.",
          "Closing remarks bring up the closing slide.",
          "Manual control works at all times and takes priority.",
          "The transcript and summary are saved.",
          "The presentation continues when the connection drops."])

H1("10. Development Priority")
table([["Priority", "Requirements"],
       ["P0: Must Have", "Accounts; presentation package with device storage and cloud backup; document upload "
        "and extraction; AI preparation with title, closing and reference slides; Reference Library; review "
        "editor; presenter window; live transcription; reference and topic matching; manual control."],
       ["P1: Important", "Templates; image requests; closing detection; transcripts and summaries; action items; "
        "usage limits; improved error handling."],
       ["P2: Future", "Word and PowerPoint uploads; companion controller; more structured reference sources; "
        "multiple languages; advanced layouts; mobile apps."]], [W * 0.2, W * 0.8])

H1("11. Final Product Requirement")
P("The most important requirement is that the system completes this flow:")
P("<b>Prepare → Review → Present</b>, and while presenting: <b>Listen → Match → Show</b>.")
P("Everything the audience sees is prepared and reviewed before the event, apart from scripture taken directly "
  "from the Reference Library. The presenter must always keep control of what is on screen.")
P("<b>Implementation note:</b> The eight-day schedule requires strict focus on P0 features. Advanced capabilities "
  "should wait until the Prepare, Review and Present flow is stable.")


def footer(c, doc):
    c.saveState()
    c.setStrokeColor(LINE)
    c.line(20 * mm, 15 * mm, A4[0] - 20 * mm, 15 * mm)
    c.setFont("UI", 7.5)
    c.setFillColor(MUTED)
    c.drawString(20 * mm, 10.5 * mm, f"{TITLE} | PRD & FRD")
    c.drawRightString(A4[0] - 20 * mm, 10.5 * mm, f"Page {doc.page}")
    c.restoreState()


out = "AI_Powered_Live_Presentation_Assistant_PRD_FRD_v2.pdf"
doc = BaseDocTemplate(out, pagesize=A4, title=f"{TITLE} | PRD & FRD",
                      leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=22 * mm)
doc.addPageTemplates([PageTemplate(frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="f")],
                                   onPage=footer)])
doc.build(story)
print("wrote", out)
