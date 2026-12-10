# Templates

Each file here is one template, in the format agreed in [template-requirements.md](../../docs/product/template-requirements.md) section 10 and decision record [0007](../../docs/blueprint/adr/0007-templates-as-metadata-and-payloads.md). The app reads them through `src/lib/templates.ts`; `tests/templates.test.mjs` runs the required checks on every file.

| Template | Suits | Colour pairs | Accents |
|---|---|---|---|
| LivoCue | General, investor update, pitch | Chalk, Paper, Bold | Valley Dusk, Canopy |
| Sanctuary | Church service, Bible study | Vigil, Linen, Vesper | Gold |
| Lecture Hall | Lecture, class, project defence | Whiteboard, Chalkboard | Ink Blue, Marker Red |
| Ledger | Investor update, business review | Slate, Statement | Emerald, Signal |
| Workshop | Training, onboarding | Cream, Sky, Night | Coral, Violet |
| Harvest | Community meeting, NGO report, agriculture | Soil, Millet | Maize, Leaf |
| Midnight | Product launch, tech talk, demo day | Deep, Frost | Aurora, Pulse |
| Campus | Seminar, project defence, class presentation | Notebook, Library | Crest, Ivy |
| Clinic | Health talk, medical seminar, wellness | Ward, Night shift | Teal, Coral |
| Summit | Keynote, conference, town hall | Stage, Press | Volt, Flare |
| Bloom | Wedding, celebration, award night | Blush, Plum | Rose gold, Lilac |
| Praise | Youth fellowship, praise night, Bible study | Glory, Dawn | Gold, Flame |
| Atelier | Portfolio, creative pitch, agency proposal | Gallery, Studio | Terracotta, Cobalt |

## Fields

- `palettes`: 2 to 4 colour pairs. `stops` lists every solid colour text can sit on (both ends of a gradient); `contrast` is the worst case over the stops and must be at least 4.5 for `ink` and the supporting text (`ink` at `mutedAlpha`).
- `accents`: one colour for light slides and one for dark, each at least 3 to 1 against every stop.
- `fonts`: heading, body and quote font with licence. Both current fonts are SIL OFL 1.1 and bundled, so they work offline.
- `type`: sizes as a percentage of slide width. `minimum` is the smallest size text may shrink to before it is cut with an ellipsis.
- `layouts`: all eight layouts with their text areas, limits, variants and number of arrangements (list and statement have two, so repeated slides look different).
- `picture`: slot ratio, width, safe margin and what shows with no picture.
- `motion`: transition between main slides (`cut`, `fade` or `slide`) and its length; quotes and scripture always use a quick fade. Users can turn transitions off in Settings.

## Adding a template

Copy a file, change `id` and the values, add it to the import list in `src/lib/templates.ts`, and run `npm test`. A failing contrast or missing layout is reported by name.

Preview images are not stored: the New presentation page draws live previews of the title slide and a content slide from the file.
