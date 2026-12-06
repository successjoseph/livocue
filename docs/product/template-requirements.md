# What each template needs

For the design team. Read decision record [0007](../blueprint/adr/0007-templates-as-metadata-and-payloads.md) first. A template is a fixed set of layouts with rules. The AI only picks the layout, variant and text. The app draws the slide and enforces the rules, so everything below must be decided by design, not left to the AI.

## Where we are

The app has one built-in look in three colour themes (Chalk, Paper, Bold), two accents (Valley Dusk, Canopy), eight layouts and two variants. The picture area has four modes (illustrations, photos, abstract, none). These are placeholders drawn in code. Each new template replaces or extends them.

## One template needs these things

### 1. Identity
- Name, a one-line description and who it suits (church, lecture, investor update, training).
- A preview image of the title slide and one content slide.

### 2. Colour
- 2 to 4 colour pairs (background and text). Each pair must reach a contrast ratio of at least 4.5 to 1 for body text and 3 to 1 for large headings. Give the ratio.
- One accent colour for rules, bullets and highlights, with the same contrast check against the background.
- A dark version and a light version, or a statement that it is one or the other.

### 3. Type
- Heading font and body font, with licence (must allow web embedding and offline use).
- Sizes for heading, supporting line, list item, label, quote, verse and source line, written as a share of slide width (the app sizes everything to the slide, so it looks the same on a phone and a projector).
- Minimum size at which the back of a room can still read it.

### 4. The eight layouts
Every template must supply all eight. For each one give: the text areas, the word or character limit of each, what happens when text is too long, and which variants exist.

| Layout | Used for | Text areas | Limit to confirm |
|---|---|---|---|
| Title | First slide | Label, title, presenter name | Title two lines |
| Statement | One main idea | Label, heading, supporting line | Heading under 12 words, supporting line under 500 characters |
| List | Two to four points | Label, heading, items | 2 to 4 items, each under 90 characters |
| Section | Divider between parts | Heading | Under 12 words |
| Image | Heading with a picture | Heading, picture slot | Picture ratio and safe area |
| Quote | A quotation (shown only when spoken) | Quotation, author, author note | Quotation up to 300 characters. Show "Add attribution" when the author is unknown |
| Scripture | A Bible passage (shown only when spoken) | Reference, verse text | Must fit a single verse up to a range of about eight verses, so it needs a size that shrinks in steps. Reference is always visible |
| Closing | Last slide | Heading, supporting line | Short |

### 5. Variants
- Left-aligned and centred for each layout that allows it.
- At least two arrangements of the list and statement layouts, because the same layout must never appear on two main slides in a row. Say how many arrangements each layout has.

### 6. Picture rules
- Where a picture can sit, its ratio and the safe margin from the edges.
- What shows when there is no picture (the app uses a gradient shape).
- Format and size of any supplied images or illustrations, and the licence.

### 7. Text fitting
- What happens when text is longer than the limit: shrink in steps down to a minimum size, then cut with an ellipsis. Give the minimum size.
- Longest title and heading the layout should handle without breaking.

### 8. Motion
- Transition between slides (cut, fade or slide), its length, and that it can be turned off.
- Quotes and scripture should appear as an overlay or a quick fade, and return to the main slide the same way.

### 9. Small-size check
- The presenter's screen shows slides as thumbnails about 110 pixels wide. The title and heading must still be readable at that size.

### 10. Data to hand over
Give the template as a file the app can read, not a picture. For each template the app needs: id, name, list of colour pairs, accent, fonts, a rule for each of the eight layouts (areas, limits, variants), motion settings, and the preview image. Design and engineering agree the file format together before the first template is built.

## Checks every template must pass
- All eight layouts filled with the longest allowed text, still inside the slide.
- Contrast ratios met for every colour pair.
- A scripture of eight verses fits.
- A quote with no author looks intentional.
- Readable as a thumbnail and on a projector.

## Open questions for the team
- How many templates in the first release (also in the blueprint's open questions).
- Whether users can pick a template per presentation or per slide (today it is per presentation).
- Whether users can upload their own logo or brand colours.
