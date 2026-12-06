# Glossary

Keep this in step with the requirements and the blueprint.

| Term | Meaning |
|---|---|
| **Presentation** | One package: its slides, tags, images, source documents and source references. |
| **Prepare** | The stage where documents are imported and the AI builds the deck. |
| **Review** | The stage where the user checks and edits the deck. |
| **Present** | The stage where the system listens to the speaker and shows slides. |
| **Main slide** | A slide in the presentation's planned sequence. |
| **Auxiliary slide** | A slide kept apart from the sequence, shown when the speaker refers to it. Scripture slides and quotation slides are auxiliary. |
| **Title slide** | The first slide. Shows the title and the presenter's name. |
| **Closing slide** | The last slide. Shown when closing remarks are detected. |
| **Presentation window** | The window that shows slides only. Shown on a screen or shared on a meeting platform. |
| **Presenter view** | The presenter's own screen: current and next slide, transcript, status and controls. |
| **Template** | A set of layouts, variants and rules that decide how slides look. |
| **Template metadata** | The rules inside a template: text areas, word limits, approved colour pairs, slide types, transitions. |
| **Layout** | One arrangement of text and images, such as statement, three points or quotation. |
| **Variant** | A colour or alignment option inside a layout. |
| **Slide payload** | The structured data the AI returns for one slide. The template engine renders the slide from it. |
| **Tag** | A keyword or trigger phrase attached to a slide, used for live matching. |
| **Embedding** | A list of numbers that represents the meaning of a piece of text. |
| **Vector store** | The small on-device index that finds the slide whose embedding is closest to what the speaker said. |
| **Matching** | Choosing which slide fits the current speech. |
| **Disambiguation** | Choosing between two or more close matches. |
| **Implied reference** | A scripture mentioned without a chapter and verse. |
| **Scripture Reference Library** | The on-device scripture dataset, looked up by book, chapter and verse. |
| **Plan limits** | The file size and file count allowed for a free or paid account. |
| **Off script** | Speech that matches no slide. |
| **Demo mode** | A local account with sample presentations, opened from the sign-in screens, for showing the app without a real account. |
| **Cues** | Short phrases the AI writes for a slide, saying what the speaker is likely to say when it is due. Used by the matcher. |
| **On-device recognition** | Speech-to-text done by the browser on the computer, with no internet needed. |
| **Cloud engine** | The Whisper model on the Hugging Face Space that turns short audio clips into text. |
| **Auto engine** | Uses the cloud engine and falls back to on-device recognition when offline or when the cloud fails. |
| **Matcher** | The on-device code that scores what the speaker said against each slide and decides when to move. |
| **Speech lab** | A demo-mode page at `/lab/speech` for comparing speech engines. |
