# Creator UI map

How the editor UI is put together: which dialog opens from where, what each one edits, and
which options real games actually use. Paths relative to `ICCPlus/src/lib/creator/`.
The per-control list (label → field → usage) is generated: `docs/map-ui-fields.md`
(`python3 tools/uimap/uimap.py`). Regenerate it after moving or renaming controls.

## How dialogs are opened (for the creator UI test, testing.md 3b)
Dialogs are not routes: each parent keeps a `currentDialog` string and renders one child
dialog with `{#if}`. Shared dialogs (requirements, row/choice settings, confirmations, image
upload) are driven by the store objects `dlgVariables`, `imgDialog`, `wordDialog`
(`store/state/ui.svelte.ts`) and rendered once in `CreatorMain.svelte`.

**Left toolbar (`CreatorMain`).** Buttons are icon-only with a tooltip; select by icon class.
| Icon | Tooltip | Opens |
|---|---|---|
| `mdi-folder-plus` | Create New Row | (action) new row at the top |
| `mdi-format-list-bulleted` | Open Row List | `AppRowList` |
| `mdi-tools` | Open Features | `AppFeature` (menu, below) |
| `mdi-pencil` | Modify Design | `AppDesign` (menu, below) |
| `mdi-content-save` | Save/Load Project | `AppSaveLoad` → Project Stats (`AppProjectStats`), Viewer config (`AppViewerConfig`), confirm (`DlgCommon`) |
| `mdi-magnify` | Search Choice | `AppSearchForm` |
| `mdi-theme-light-dark` | Toggle Dark/Light Theme | (action) |
| `mdi-cog` | Global Settings | `AppGlobalSettings` → Custom CSS (`AppCustomCSS`) |
| `mdi-select-off` | Clear Selected Choices | (action) `cleanActivated()` |
| `mdi-clipboard-list` | See ID/Title List | `Features/AppIdSearch` |
Point bar icons (when the project has point types / backpack / import): `AppBuildForm`, `DlgBackpack`.

**Features menu (`AppFeature`)** – a list of named buttons:
Manage Points / Variables / Groups / Words / Design Groups / Global Requirements → all go through
`Features/AppCategories` (category list + item list) into `AppPoints` (→ `AppPointSettings` per point),
`AppVariables`, `AppGroups`, `AppWords`, `AppDesignGroups` (→ `AppPrivateDesign`), `AppGlobalRequirements`.
Direct: Manage Backpack and Choice Import (`Features/AppBackpack`), Manage Defaults (`AppDefaults`),
Style Template (`AppTemplates`: 8 premade styles, buttons only, 1650 lines of style data),
Symbols and Image Compression (`AppSymbols`), ID / Name List (`AppIdSearch`),
Manage Sound Effects (`AppSoundEffects`).

**Design menu (`AppDesign`)** – Manage Row / Row Image / Choice / Choices Image / Addon /
Addon Image / Filter / Background / Text / Point-Bar / Multi Choice / Backpack Design →
`Design/AppRowDesign`, `AppRowImage`, `AppChoiceDesign`, `AppChoiceImage`, `AppAddonDesign`,
`AppAddonImage`, `AppFilter`, `AppBackground`, `AppText`, `AppPointbar`, `AppMultiChoice`, `AppBackpack`.
Without `data` they edit `app.styling`. The same ten design dialogs (minus point bar and backpack)
are reused with `data` = a row (`AppRowSettings`), a choice (`AppObjectSettings`, no row dialogs)
or a design group (`AppPrivateDesign`): then they edit that object's private `styling`, each behind
its own on/off switch (`privateTextIsOn`, `privateFilterIsOn`, …).

**Inline editors (not dialogs).** The wrench on a row (`row.isEditModeOn`) turns `AppRow` into
`EditRow` and its choices (`AppObject`) into `EditObject` cards; addons of a choice render as
`Object/EditAddon` inside the card. All three are edited in place on the page.
- `EditRow` toolbar: new choice, `AppCreateMultipleChoice`, `AppObjectList`, `AppRequirement`,
  `AppRowSettings` (`mdi-cog`); "Button settings" → `AppButtonSettings`; image → `ImageUpload`.
- `EditObject` toolbar: move, delete (confirm), `AppObjectSettings` (`mdi-cog`), clone, add score /
  addon / requirement / group / design group. Accordion panels: Scores (`EditScore`), Addons,
  Requirements (`EditRequired` → `EditInnerReq`, recursive), Groups, Design Groups, and
  **Functions** with four sub-panels: This Choice, Other Choices, Effects, Miscellaneous.
- `EditAddon`: the same layout as `EditObject` for an addon (its own scores, requirements, groups,
  the same four Functions sub-panels).

## What each part edits (counts from `map-ui-fields.md`)
"Fields" = distinct project fields bound to a control. "Unused" = no game in the corpus sets it to a
non-default value. "≥10" = set in at least 10 of the 95 games.

| UI part | Edits | Controls | Fields | Unused | ≥10 |
|---|---|---|---|---|---|
| `EditObject` | `Choice` | 139 | 139 | 46 | 38 |
| `Object/EditAddon` | `Addon` | 120 | 120 | **103** | 7 |
| `EditRow` | `Row` | 33 | 33 | 0 | 25 |
| `Object/EditScore` | `Score` | 19 | 19 | 2 | 5 |
| `Object/EditRequired`, `EditInnerReq` | `Requireds` | 22 | 16 | 0 | 13 |
| `AppButtonSettings` | `Row` (button row) | 14 | 14 | 7 | 0 |
| `Features/AppPoints`, `AppPointSettings` | `PointType` | 40 | 39 | 14 | 14 |
| `Features/AppDefaults` | `App.default*` | 29 | 29 | 12 | 6 |
| `Features/AppSoundEffects` | `App.soundEffects` | 7 | 7 | 7 | 0 |
| Groups / Words / Variables / Design groups / Global reqs | lists on `App` | 16 | 11 | 2 | 7 |
| `AppGlobalSettings` | `App` flags | 37 | 31 | 14 | 7 |
| `AppViewerConfig` | `App.viewerConfig` | 11 | 11 | 1 | 9 |
| `Design/AppFilter` | `styling` (filters) | 93 | 92 | 24 | 39 |
| `Design/AppText` | `styling` (text) | 44 | 43 | 0 | 43 |
| `Design/AppRowDesign`, `AppChoiceDesign` | `styling` | 93 | 91 | 5 | 75 |
| `Design/AppAddonDesign` | `styling` (addons) | 50 | 49 | 12 | 19 |
| `Design/*Image` (row / choice / addon) | `styling` (images) | 58 | 55 | 3 | 38 |
| `Design/AppBackground`, `AppPointbar`, `AppMultiChoice`, `AppBackpack` | `styling` | 48 | 44 | 7 | 24 |

## For a future simple mode (input, not a decision)
- **Core set that almost every game uses:** row title/text/id, choices per row, allowed choices,
  row template; choice title/text/id/image, choices per row; scores (point type, value, text
  before/after); point types (id, name, starting sum, text before number, below-zero rule);
  multi-select (selectable multiple times, the plus limit); "cannot be selected/deselected manually";
  requirements; "force other choices active" / "deactivate other choices"; text and row/choice design.
- **Addons are used, their functions are not:** addon title/text/layout are common, but 103 of 120
  addon fields are untouched – the whole Functions block of `EditAddon` is a candidate to fold away.
- **EditObject:** 46 of 139 choice fields untouched, spread over all four Functions sub-panels
  (unused / controls: This Choice 9/30, Other Choices 20/47, Effects 9/32, Miscellaneous 6/19).
  No sub-panel can be hidden whole; a simple mode needs a per-option list.
- **EditAddon Functions:** This Addon 15/20, Other Choices 45/47, Effects 23/23, Miscellaneous 19/19
  unused – 102 of 109.
- **Design dialogs are used a lot** (styles are copied from templates and tweaked) – keep them,
  but they are many near-identical dialogs (row / choice / addon variants) – a merge candidate later.

## Next: feature usage study (DW, 2026-12-20)
Upstream adds features faster than it polishes the UI; some options look made for one author's
one game. Plan:
1. Rank all editor functions by real use across the whole catalog (not only the 95-game difftest
   corpus: all ICC+ project.json in the cafe pipeline, deduplicated), counted per game and per
   instance. Output: a sorted list, the input for the simple mode and for UI cuts.
2. Per version: for each field, the release it appeared in (plan 4.1, diff of upstream tags),
   then how many games made with later versions use it – adoption over time. A field that is
   old and still unused is a removal/hiding candidate; a new one is not judged yet.

Status: step 1 → `docs/feature-usage.md` (459 unique games), field → release → `docs/format-versions.md`
(plan 4.1), step 2 → `docs/feature-adoption.md`. Headline: after 2.0 upstream added 120 behaviour
fields and 10 of them reached 10% of eligible games; 149 behaviour fields are used by no game and
43 by exactly one (sound effects, weighted random, change-templates look made for one game each).

## Caveats
- Corpus: 95 unique ICC+ 2.x projects (2.1–2.10, mostly 2.6–2.10) from the cafe pipeline; no 2.11.
  A field added in 2.10/2.11 shows "unused" because it is new (sound effects, some addon options),
  not because nobody wants it. Phase 4.1 (field → version it appeared in) will tell these apart.
- "Default" is guessed as the most common value of a field across the corpus; fields whose
  default is rare (e.g. a value most authors change) count as used only when set to something else.
- Controls are found by pattern (`bind:value/checked`, `Tiptap dataProp`); a control wired by
  `onchange` only, or a field written by code (toolbar actions, context menus), is not listed.
- The count is "projects that use the field", not "how often": one choice in one game is enough.
