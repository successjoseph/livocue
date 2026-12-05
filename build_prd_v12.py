"""Builds PRD 1.2 / FRD 1.1, following the structure and styling of the original document."""
from prd_style import *  # styles, helpers (P, H1, H2, bullets, numbered, fr, table, arrows), story, W

# ---------------- Cover ----------------
story.append(Spacer(1, 70 * mm))
P("AI-POWERED LIVE<br/>PRESENTATION ASSISTANT",
  ParagraphStyle("ct", fontName="UIB", fontSize=26, leading=32, textColor=NAVY, alignment=TA_CENTER, spaceAfter=14))
P("PRODUCT REQUIREMENTS DOCUMENT (PRD)<br/>AND FUNCTIONAL REQUIREMENTS DOCUMENT (FRD)",
  ParagraphStyle("cs", fontName="UI", fontSize=10.5, leading=15, textColor=MUTED, alignment=TA_CENTER, spaceAfter=18))
story.append(HRFlowable(width="38%", thickness=1.2, color=GREEN, spaceAfter=20))
table([["Document", "Details"],
       ["PRD Version", "1.2"],
       ["FRD Version", "1.1"],
       ["Status", "MVP Development"],
       ["Target Timeline", "8 Days"],
       ["Platform", "Desktop Application with Cloud Backup"],
       ["Workflow", "Prepare, Review and Present"]], [W * 0.28, W * 0.72])
story.append(Spacer(1, 22 * mm))
P("Prepared for product and engineering alignment",
  ParagraphStyle("cf", fontName="UI", fontSize=11, textColor=MUTED, alignment=TA_CENTER))
story.append(PageBreak())

# ================= PART ONE: PRD =================
P("PART ONE: PRODUCT REQUIREMENTS DOCUMENT (PRD)", h_part)

H1("1. Product Overview")
P("The AI-Powered Live Presentation Assistant prepares a presentation from a user's documents ahead of an "
  "event and, during the event, listens to the speaker and displays the slide that matches what is being said.")
P("Users import their documents and select a template. The system processes the documents, builds the "
  "presentation slides and supporting scripture and quote slides, and allows the user to review and edit them. "
  "During the presentation, the system transcribes the speaker and moves to the relevant slide. The presentation "
  "runs in a dedicated window that can be displayed on any screen or shared on any platform that supports window "
  "or screen sharing.")
P("The product is designed for churches, business meetings, conferences, classrooms, training sessions and "
  "other presentation environments.")

H1("2. Problem Statement")
P("Presenters often struggle to display relevant visual material while speaking. A pastor may need a Bible verse "
  "on screen; a business presenter may need a key figure; a lecturer may need a specific point from their notes.")
P("Existing tools require slides to be built manually and changed by hand, or require content to be searched for "
  "during the presentation. Most of this content already exists in the presenter's documents and can be prepared "
  "before the event. There is an opportunity to build an assistant that prepares the presentation in advance and "
  "follows the speaker live.")

H1("3. Product Vision")
P("To build an intelligent presentation assistant that prepares presentations from a speaker's own material and "
  "displays the right content as they speak.")

H1("4. Product Goals")
numbered(["Convert imported documents into a structured, template-based presentation.",
          "Identify scripture references and quotations and prepare dedicated slides for them.",
          "Allow users to review and edit every slide before presenting.",
          "Present through a dedicated window compatible with any display or sharing platform.",
          "Transcribe the speaker live and display the matching slide.",
          "Keep the presenter in control of the display at all times.",
          "Store presentations locally with a cloud copy for recovery.",
          "Generate transcripts and summaries after presentations."])

H1("5. Target Users")
bullets(["Primary users: pastors and church media teams; business presenters; conference speakers; teachers and "
         "lecturers.",
         "Secondary users: event production teams; training facilitators; corporate communication teams."])

H1("6. MVP Scope")
P("The product follows a single workflow for all users, made up of three stages.")
H2("A. Prepare")
P("The user creates a presentation, selects a template and imports one or more documents. The system processes "
  "the documents and generates main slides, a title slide, a closing slide and auxiliary slides for scripture "
  "and quotations.")
H2("B. Review")
P("The user views the prepared presentation and may edit, add, remove or reorder slides, attach images and "
  "confirm quote attributions. The user may also present without changes.")
H2("C. Present")
P("The system opens the presentation window on the title slide, transcribes the speaker and displays the matching "
  "main or auxiliary slide. The presenter may control slides manually at any time.")

H1("7. Core Product Modules")
mods = [
    ("Module 1: Authentication and User Management",
     "Users can create accounts, sign in and out, access their dashboard and view their usage against plan limits."),
    ("Module 2: Presentation Management",
     "Users can create presentations, select a template, import multiple documents, and open, present or delete "
     "presentations. Each presentation is stored on the user's device with a cloud copy retained until deletion."),
    ("Module 3: Document Processing and Knowledge Store",
     "The system extracts text from imported documents, divides it into sections, generates embeddings and stores "
     "them in an embedded vector store within the application. Each section retains its source file and page "
     "reference."),
    ("Module 4: Template Engine",
     "Each template contains a set of layouts and metadata defining text areas, word limits, approved font and "
     "colour pairings, layout variants, slide types and transitions. The AI supplies slide content as a "
     "structured payload, and the engine renders each slide according to the template rules."),
    ("Module 5: AI Slide Preparation",
     "The AI generates main slides from the processed documents, selects a layout for each slide, and creates the "
     "title slide, closing slide and auxiliary slides. It must not invent statistics, quotations, scripture "
     "passages or document references."),
    ("Module 6: Scripture Reference Library",
     "A structured scripture dataset organised by book, chapter and verse is stored within the application. "
     "Scripture is retrieved by direct reference lookup, and its text is never generated."),
    ("Module 7: Review and Editing",
     "Users can edit slide text, change layouts, add, remove and reorder slides, attach images and confirm "
     "quotation attributions before presenting."),
    ("Module 8: Live Transcription and Slide Matching",
     "The system transcribes the speaker and matches speech against the presentation's slides using the knowledge "
     "store and the scripture parser. AI is called only when matching is uncertain, when a scripture reference is "
     "implied, or when a spoken command is detected."),
    ("Module 9: Presentation Window and Presenter Controls",
     "A dedicated window displays slides only. The presenter can move forward and back, jump to a slide, blank the "
     "screen and pause automatic matching."),
    ("Module 10: Post-Presentation Records",
     "After a session, the system saves the transcript and generates a short summary, main topics and action items "
     "where applicable."),
]
for name, text in mods:
    H2(name)
    P(text)

H1("8. Key User Journey")
numbered(["User signs in.",
          "User creates a presentation and selects a template.",
          "User imports supporting documents.",
          "System processes the documents and prepares the slides.",
          "User reviews and edits the presentation.",
          "User selects Present, and the presentation window opens on the title slide.",
          "User displays the window on a screen or shares it on a meeting or streaming platform.",
          "System transcribes the speaker.",
          "System displays the matching main or auxiliary slide.",
          "Presenter controls slides manually where required.",
          "System displays the closing slide when closing remarks are detected.",
          "User ends the presentation.",
          "System saves the transcript and generates a summary."])

H1("9. MVP Success Metrics")
bullets(["Successful document import, processing and slide preparation.",
         "Accuracy of slide matching during live presentations.",
         "Time taken to display a matching slide after speech.",
         "Accuracy of scripture retrieval and source references.",
         "Successful manual control and recovery from failures.",
         "Successful transcript and summary generation."])
P("Initial targets: display explicitly spoken scripture references within approximately 1 second; display "
  "matching main slides within approximately 2 to 3 seconds of a completed sentence; display no content that has "
  "not been prepared, except scripture retrieved directly from the Scripture Reference Library; and successfully "
  "complete a full presentation session.")

H1("10. Out of Scope for MVP")
bullets(["Native Android and iOS applications.",
         "Direct integrations with meeting and presentation platforms.",
         "Slide content generated during a live presentation, including live quotation detection.",
         "AI-generated images.",
         "Billing and payment processing.",
         "Advanced speaker identification.",
         "External web search.",
         "Complex spreadsheet analysis.",
         "Multiple-language transcription."])

H1("11. Technical Stack")
STACK = [["Layer", "Proposed Technology", "Responsibility"],
         ["Frontend", "TypeScript component-based UI framework",
          "Dashboard, review editor, presenter view and presentation window"],
         ["UI", "Utility-first styling with an accessible component library", "Styling and interface components"],
         ["Desktop Shell", "Cross-platform desktop runtime (Windows and macOS)",
          "Multi-display presentation window, microphone access and local file access"],
         ["Backend", "Serverless API routes",
          "Plan limits and server-side calls to AI and speech services, keeping credentials off the device"],
         ["Database", "Managed relational database with row-level access policies",
          "Accounts, presentation records, plan usage and cloud copies of slide data"],
         ["Local Database", "Embedded database on the device", "Offline copy of presentations, slides and transcripts"],
         ["Authentication", "Managed authentication service", "Registration, login and sessions"],
         ["Storage", "Managed private file storage", "Imported files, images and presentation backups"],
         ["Document Processing", "PDF and Word text extraction libraries",
          "Extracting text and page references from imported files"],
         ["Vector Search", "Embedded vector index on the device", "Matching speech to slides and document sections"],
         ["Embeddings", "Small embedding model running on the device",
          "Embeddings for document sections, slides and live speech"],
         ["Speech-to-Text", "Streaming speech-to-text service of choice", "Live transcription with custom vocabulary"],
         ["AI", "AI model of choice",
          "Slide preparation, live disambiguation, implied references and summaries"],
         ["Slide Rendering", "Template engine driven by template metadata", "Rendering slides from structured payloads"],
         ["Scripture Data", "Licensed or public-domain scripture dataset",
          "Scripture retrieval by book, chapter and verse"],
         ["Deployment", "Signed desktop installers with automatic updates; managed cloud hosting",
          "Distribution and hosted services"]]
table(STACK, [W * 0.2, W * 0.42, W * 0.38])

H1("12. Product Architecture")
P("Preparation workflow:")
arrows(["Imported Documents", "Text Extraction", "Embedded Vector Store", "AI Slide Preparation",
        "Template Engine", "Main and Auxiliary Slides", "User Review"])
story.append(Spacer(1, 6))
P("Live workflow:")
arrows(["Microphone Audio", "Speech-to-Text Service", "Live Transcript",
        "Slide Matching (Vector Store and Scripture Parser)", "AI Disambiguation (when required)",
        "Presentation Window", "Display or Screen-Sharing Platform"])

H1("13. Security and Privacy")
bullets(["Users must be informed when audio is being captured, and appropriate consent must be obtained.",
         "API keys must not be included in the desktop application.",
         "User documents and presentations must be private by default.",
         "Database access must use appropriate access control policies.",
         "Deleting a presentation must remove both the device copy and the cloud copy.",
         "Audio and transcripts must not be used for model training without appropriate permission."])

H1("14. Eight-Day Development Plan")
table([["Day", "Focus"],
       ["Day 1", "Architecture, project setup, data design and template metadata format."],
       ["Day 2", "Authentication, dashboard, presentation management, document import and plan limits."],
       ["Day 3", "Document processing, embedded vector store and Scripture Reference Library."],
       ["Day 4", "Template engine and AI slide preparation."],
       ["Day 5", "Review editor, presentation window and presenter controls."],
       ["Day 6", "Live transcription, slide matching and auxiliary slide handling."],
       ["Day 7", "AI disambiguation, spoken commands, closing detection, post-presentation records and testing."],
       ["Day 8", "Final integration, installers, deployment and MVP demonstration."]], [W * 0.15, W * 0.85])

H1("15. Definition of Success")
P("The MVP is successful when a user can import documents, receive a prepared template-based presentation with "
  "title, closing and auxiliary slides, review it, present it in a dedicated window, and have the displayed slide "
  "follow their speech while retaining manual control. The system must also save the transcript and generate a "
  "post-presentation summary.")
P("<b>Product principle:</b> Prepare content before the presentation, and use live intelligence only to select "
  "what is displayed.")
story.append(PageBreak())

# ================= PART TWO: FRD =================
P("PART TWO: FUNCTIONAL REQUIREMENTS DOCUMENT (FRD)", h_part)

H1("1. Introduction")
P("This document defines the functional behaviour of the AI-Powered Live Presentation Assistant. It describes what "
  "the system must do, how users interact with it, and how the different modules communicate.")

H1("2. User Roles")
H2("2.1 Account Owner")
bullets(["Create presentations.", "Import documents and select templates.", "Review and edit slides.",
         "View transcripts and summaries."])
H2("2.2 Presenter")
bullets(["Start and end presentations.", "Control slides manually.", "Pause and resume automatic matching."])
P("For the MVP, the account owner is also the presenter.")
H2("2.3 Audience")
bullets(["View the presentation window.", "Cannot access the dashboard, transcript or controls."])

H1("3. Functional Requirements")

H2("MODULE 1: AUTHENTICATION AND USER MANAGEMENT")
fr("FR-001", "User Registration", "The system shall allow new users to create accounts using supported "
   "authentication methods.")
fr("FR-002", "User Login", "The system shall allow registered users to sign in securely.")
fr("FR-003", "User Logout", "The system shall allow users to securely log out.")
fr("FR-004", "User Dashboard", "The system shall display the user's presentations and provide access to "
   "presentation management.")
fr("FR-005", "Plan Limits", "The system shall enforce the file limits of the user's plan as defined in the table "
   "below and display current usage.")
table([["Plan", "Maximum File Size", "Maximum Files per Presentation"],
       ["Free", "5 MB", "5"],
       ["Paid", "30 MB", "10"]], [W * 0.2, W * 0.4, W * 0.4])

H2("MODULE 2: PRESENTATION MANAGEMENT")
fr("FR-006", "Create Presentation", "The system shall allow users to create a presentation with a title, presenter "
   "name and template.")
fr("FR-007", "Import Documents", "The system shall allow users to import multiple PDF, Word and plain-text "
   "documents into a presentation.")
fr("FR-008", "Validate Documents", "The system shall reject unsupported formats and files exceeding plan limits.")
fr("FR-009", "View Presentations", "The system shall display previously created presentations.")
fr("FR-010", "Local Storage", "The system shall store each presentation and its files on the user's device.")
fr("FR-011", "Cloud Copy", "The system shall maintain a cloud copy of each presentation until it is deleted.")
fr("FR-012", "Recovery", "The system shall restore a presentation from its cloud copy when the local copy is "
   "unavailable or damaged.")
fr("FR-013", "Delete Presentation", "The system shall delete both the local and cloud copies of a deleted "
   "presentation.")

H2("MODULE 3: DOCUMENT PROCESSING AND KNOWLEDGE STORE")
fr("FR-014", "Extract Document Text", "The system shall extract readable text from imported documents.")
fr("FR-015", "Process Documents", "The system shall divide extracted text into searchable sections.")
fr("FR-016", "Generate Embeddings", "The system shall generate embeddings for document sections and slides.")
fr("FR-017", "Store Knowledge", "The system shall store embeddings and metadata in the embedded vector store.")
fr("FR-018", "Source Attribution", "The system shall record the source file and page reference for each section "
   "and slide.")
fr("FR-019", "Processing Status", "The system shall indicate whether a document is processing, ready or failed.")

H2("MODULE 4: TEMPLATE ENGINE")
fr("FR-020", "Template Layouts", "Each template shall provide layouts for title, section, statement, list, image, "
   "scripture, quotation and closing slides.")
fr("FR-021", "Template Metadata", "Each template shall define text areas, word limits, approved font and colour "
   "pairings, layout variants and transitions.")
fr("FR-022", "Slide Types", "The system shall classify each slide as title, main, auxiliary scripture, auxiliary "
   "quotation or closing.")
fr("FR-023", "Slide Payload", "The system shall receive slide content from the AI as a structured payload "
   "specifying slide type, layout, variant, text and source.")
fr("FR-024", "Rendering", "The system shall render each slide from its payload according to the template metadata.")
fr("FR-025", "Validation", "The system shall reject payloads that break template rules and request a corrected "
   "payload.")
fr("FR-026", "Text Fitting", "The system shall resize text within approved limits or split the slide when text "
   "exceeds its area.")
fr("FR-027", "Contrast Check", "The system shall verify that text and background colours meet the template's "
   "readability requirements.")
fr("FR-028", "Layout Variety", "The system shall prevent the same layout from appearing on consecutive main slides.")

H2("MODULE 5: AI SLIDE PREPARATION")
fr("FR-029", "Generate Main Slides", "The system shall generate main slides from the processed documents.")
fr("FR-030", "Select Layouts", "The AI shall select a layout and variant suited to each slide's content.")
fr("FR-031", "Title and Closing Slides", "The system shall generate a title slide showing the presentation title and "
   "presenter name, and a closing slide.")
fr("FR-032", "Scripture Slides", "The system shall create an auxiliary scripture slide for each scripture reference "
   "found in the documents.")
fr("FR-033", "Quotation Slides", "The system shall create an auxiliary quotation slide for each quotation found in "
   "the documents.")
fr("FR-034", "Quotation Attribution", "Quotation slides shall show the named author. Where no author is named, the "
   "slide shall show the presenter's name or no attribution, as selected by the user.")
fr("FR-035", "Image Requests", "The system shall mark slides that require an image, including author photographs on "
   "quotation slides, and request the image from the user.")
fr("FR-036", "Content Accuracy", "The AI shall not invent statistics, quotations, scripture passages or document "
   "references.")

H2("MODULE 6: SCRIPTURE REFERENCE LIBRARY")
fr("FR-037", "Structured Lookup", "The system shall retrieve scripture by book, chapter and verse, including verse "
   "ranges.")
fr("FR-038", "Scripture Accuracy", "The system shall display scripture exactly as stored in the dataset.")
fr("FR-039", "Translation Selection", "The system shall allow users to select from the available translations.")
fr("FR-040", "Reference Parsing", "The system shall detect written and spoken scripture references, including "
   "numbers spoken as words.")
fr("FR-041", "Offline Availability", "The Scripture Reference Library shall be available without an internet "
   "connection.")

H2("MODULE 7: REVIEW AND EDITING")
fr("FR-042", "View Presentation", "The system shall display all main and auxiliary slides for review.")
fr("FR-043", "Edit Slides", "The user shall be able to edit slide text and change layouts and variants.")
fr("FR-044", "Arrange Slides", "The user shall be able to add, remove and reorder slides.")
fr("FR-045", "Attach Images", "The user shall be able to attach images and screenshots to slides.")
fr("FR-046", "Confirm Attributions", "The user shall be able to confirm or change quotation attributions.")
fr("FR-047", "Regenerate Slide", "The user shall be able to request that the AI prepare a single slide again.")
fr("FR-048", "Preview", "The user shall be able to preview slides as they will appear to the audience.")

H2("MODULE 8: LIVE TRANSCRIPTION AND SLIDE MATCHING")
fr("FR-049", "Microphone Permission", "The system shall request microphone permission before capturing audio.")
fr("FR-050", "Start and Stop Capture", "The presenter shall be able to start and stop audio capture.")
fr("FR-051", "Live Transcription", "The system shall convert speech into text using the configured speech-to-text "
   "provider.")
fr("FR-052", "Custom Vocabulary", "The system shall supply the speech-to-text provider with scripture book names and "
   "key terms from the presentation.")
fr("FR-053", "Audio Status", "The system shall indicate to the presenter whether capture and transcription are "
   "active or disconnected.")
fr("FR-054", "Slide Matching", "The system shall match completed transcript segments against slides using the "
   "embedded vector store.")
fr("FR-055", "Sequence Weighting", "The system shall give greater weight to the slides following the current main "
   "slide.")
fr("FR-056", "Scripture Display", "The system shall display the matching auxiliary scripture slide when a reference "
   "is spoken.")
fr("FR-057", "Unprepared Scripture", "When a spoken reference has no slide, the system shall create an auxiliary "
   "scripture slide from the Scripture Reference Library, add it to the presentation and then display it.")
fr("FR-058", "Quotation Display", "The system shall display a prepared quotation slide when the quotation is spoken.")
fr("FR-059", "Auxiliary Return", "The system shall return to the previous main slide 10 seconds after an auxiliary "
   "slide stops matching the speech.")
fr("FR-060", "AI Disambiguation", "When two or more slides match closely, the system shall request the AI to select "
   "the most relevant slide.")
fr("FR-061", "Implied References", "The system shall use the AI to identify scripture referred to without a chapter "
   "and verse, and display it only when confidence meets the configured threshold.")
fr("FR-062", "Spoken Commands", "The system shall recognise spoken navigation commands such as returning to a "
   "previous point or showing a verse again.")
fr("FR-063", "Unmatched Speech", "When no slide matches, the system shall keep the current slide or display the "
   "title slide, as selected by the user, and record the last matched main slide.")
fr("FR-064", "Resume Position", "The system shall resume matching from the last matched main slide when speech "
   "returns to prepared content.")
fr("FR-065", "Closing Detection", "The system shall display the closing slide when closing remarks are detected.")
fr("FR-066", "Stable Display", "The system shall prevent rapid switching between slides.")
fr("FR-067", "AI Call Limits", "The system shall limit the frequency of live AI requests per session.")

H2("MODULE 9: PRESENTATION WINDOW AND PRESENTER CONTROLS")
fr("FR-068", "Open Presentation Window", "The system shall open a separate presentation window on the title slide.")
fr("FR-069", "Display Selection", "The presentation window shall support any connected display and full-screen "
   "mode.")
fr("FR-070", "Screen Sharing", "The presentation window shall be selectable by window and screen-sharing tools.")
fr("FR-071", "Display Independence", "The presentation window shall not show the dashboard, transcript or controls.")
fr("FR-072", "Manual Navigation", "The presenter shall be able to move forward and back using the keyboard or a "
   "presentation clicker.")
fr("FR-073", "Jump to Slide", "The presenter shall be able to display any main or auxiliary slide.")
fr("FR-074", "Blank Screen", "The presenter shall be able to blank and restore the presentation window.")
fr("FR-075", "Manual Priority", "A manual action shall pause automatic matching for a configured period.")
fr("FR-076", "Automatic Matching Control", "The presenter shall be able to pause and resume automatic matching.")

H2("MODULE 10: POST-PRESENTATION RECORDS")
fr("FR-077", "Save Transcript", "The system shall save the transcript against the presentation.")
fr("FR-078", "Generate Summary", "The system shall generate a summary after the presentation ends.")
fr("FR-079", "Identify Key Topics", "The system shall identify the major topics discussed.")
fr("FR-080", "Generate Action Items", "The system shall identify possible action items where applicable.")
fr("FR-081", "View Previous Sessions", "The user shall be able to access previous transcripts and summaries.")

H1("4. User Interface Requirements")
ui = [("4.1 Authentication Screens", ["Registration", "Login"]),
      ("4.2 Dashboard", ["Create presentation button", "Presentation list", "Plan usage"]),
      ("4.3 Create Presentation Screen", ["Presentation title and presenter name", "Template selection",
                                          "Multiple document import", "Processing status", "Prepare button"]),
      ("4.4 Review Editor", ["Main slide list", "Auxiliary slide list", "Slide editor with layout and variant options",
                             "Image requests", "Present button"]),
      ("4.5 Presenter View", ["Current and next slide", "Live transcript and audio status",
                              "Automatic matching control", "Manual navigation controls", "Auxiliary slide list"]),
      ("4.6 Presentation Window", ["Full-screen slide display", "Template transitions"]),
      ("4.7 Post-Presentation Screen", ["Session transcript", "Summary", "Key topics", "Action items"])]
for name, items in ui:
    H2(name)
    bullets(items)

H1("5. Core System Workflows")
wf = [("Workflow A: Preparation", ["User creates a presentation and selects a template.",
                                   "User imports documents.",
                                   "System validates and extracts the documents.",
                                   "System stores sections and embeddings in the vector store.",
                                   "AI generates slide payloads.",
                                   "Template engine renders main, title, closing and auxiliary slides.",
                                   "System stores the presentation locally and in the cloud."]),
      ("Workflow B: Review", ["User opens the presentation.",
                              "User edits slides, attaches images and confirms attributions.",
                              "System saves the changes locally and in the cloud."]),
      ("Workflow C: Live Presentation", ["User selects Present and grants microphone access.",
                                         "System opens the presentation window on the title slide.",
                                         "System transcribes the speaker.",
                                         "System matches speech to main and auxiliary slides.",
                                         "AI resolves uncertain matches, implied references and commands.",
                                         "System displays the selected slide.",
                                         "System returns from auxiliary slides to the previous main slide.",
                                         "System displays the closing slide when closing remarks are detected."]),
      ("Workflow D: Post-Presentation", ["User ends the session.", "System stops audio capture.",
                                         "System saves the transcript.",
                                         "AI generates the summary, key topics and action items.",
                                         "System saves the session record."])]
for name, steps in wf:
    H2(name)
    numbered(steps)

H1("6. Technical and Integration Requirements")
table([["Component", "Technology", "Responsibility"]] + STACK[1:], [W * 0.2, W * 0.42, W * 0.38])
H2("Main Data Entities")
numbered(["Profiles", "Plans and Usage", "Presentations", "Imported Files", "Knowledge Sections and Embeddings",
          "Templates and Template Metadata", "Slides", "Auxiliary Slides", "Scripture Dataset",
          "Transcript Segments", "Session Summaries"])
H2("Main System Integrations")
bullets(["Speech-to-text provider for live transcription.",
         "Large language model provider for slide preparation, disambiguation and summaries.",
         "Embedding model for document and speech embeddings.",
         "Cloud backend for authentication, cloud copies and plan limits."])

H1("7. Non-Functional Requirements")
nfr = [("Performance", ["Slide matching should run with minimal delay.",
                        "The presenter view should remain responsive during live sessions.",
                        "Scripture lookup and display should be near-instant."]),
       ("Reliability", ["The system should handle temporary network interruptions.",
                        "Slide matching and scripture lookup should continue without an internet connection where "
                        "the speech-to-text provider allows.",
                        "Failed AI requests should not interrupt the presentation.",
                        "The presenter should retain manual control at all times."]),
       ("Security", ["API credentials must remain on the server.",
                     "Cloud copies must not be publicly accessible.",
                     "Users must only access authorised presentations and documents."]),
       ("Usability", ["The Prepare, Review and Present stages should be clear to new users.",
                      "Presenter controls should require a single action.",
                      "Slides should remain readable at a distance."]),
       ("Privacy", ["Audio capture must be visible to the presenter.",
                    "Appropriate consent must be obtained.",
                    "Session records should follow the product's retention and deletion policies."])]
for name, items in nfr:
    H2(name)
    bullets(items)

H1("8. Error Handling")
bullets(["Microphone permission denied.", "Internet connection lost.", "Speech-to-text service unavailable.",
         "AI service unavailable.", "Document import or extraction failure.", "Plan limit exceeded.",
         "Invalid slide payload.", "Local presentation copy unavailable.", "Presentation window closed or display "
         "disconnected."])
P("Where transcription, matching or AI services fail, the presenter should be able to continue the presentation "
  "manually.")

H1("9. MVP Acceptance Criteria")
numbered(["A user can register and sign in.",
          "A user can create a presentation and select a template.",
          "A user can import multiple supported documents within plan limits.",
          "The system can extract, process and store document content in the vector store.",
          "The system can generate main, title, closing and auxiliary slides.",
          "Slides are rendered according to template metadata.",
          "Scripture slides contain exact text from the Scripture Reference Library.",
          "A user can review and edit the presentation.",
          "The presentation window can be displayed on any screen and shared.",
          "The system can transcribe live speech.",
          "The system can display matching main and auxiliary slides.",
          "The system returns from auxiliary slides to the previous main slide.",
          "The system holds or returns to the title slide when no slide matches.",
          "The presenter can control slides manually.",
          "The system saves the transcript and generates a summary.",
          "The system handles basic connection and service failures without losing presenter control."])

H1("10. Development Priority")
table([["Priority", "Requirements"],
       ["P0: Must Have", "Authentication; presentation management; multiple document import with plan limits; text "
        "extraction; embedded vector store; template engine; AI slide preparation; title, closing and scripture "
        "slides; Scripture Reference Library; review editor; presentation window; live transcription; slide "
        "matching; auxiliary slide return; unmatched speech handling; manual controls; local and cloud copies."],
       ["P1: Important", "Quotation slides; image requests; AI disambiguation; implied references; spoken commands; "
        "closing detection; custom vocabulary; post-presentation summaries; additional templates; improved error "
        "handling."],
       ["P2: Future", "PowerPoint import; charts from document figures; icon and animation libraries; second-device "
        "control; multiple languages; mobile applications; meeting platform integrations."]],
      [W * 0.2, W * 0.8])

H1("11. Final Product Requirement")
P("The most important requirement is that the system must successfully complete this flow:")
P("<b>Prepare → Review → Present</b>, with the live flow <b>Listen → Transcribe → Match → Display</b>.")
P("All displayed content must be prepared and reviewed before the presentation, except scripture retrieved directly "
  "from the Scripture Reference Library. The presenter must always retain control over what the audience sees.")
P("<b>Implementation note:</b> This document defines the intended MVP behaviour. The eight-day schedule requires "
  "strict prioritisation of P0 features; advanced capabilities should be deferred until the core workflow is "
  "stable.")


def footer(c, doc):
    c.saveState()
    c.setStrokeColor(LINE)
    c.line(20 * mm, 15 * mm, A4[0] - 20 * mm, 15 * mm)
    c.setFont("UI", 7.5)
    c.setFillColor(MUTED)
    c.drawString(20 * mm, 10.5 * mm, f"{TITLE} | PRD & FRD")
    c.drawRightString(A4[0] - 20 * mm, 10.5 * mm, f"Page {doc.page}")
    c.restoreState()


out = "AI_Powered_Live_Presentation_Assistant_PRD_FRD_v1.2.pdf"
doc = BaseDocTemplate(out, pagesize=A4, title=f"{TITLE} | PRD & FRD",
                      leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=22 * mm)
doc.addPageTemplates([PageTemplate(frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="f")],
                                   onPage=footer)])
doc.build(story)
print("wrote", out)
