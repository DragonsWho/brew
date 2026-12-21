# UI proposal: classic feel, clear for newcomers, ICC+ 2.x power still at hand

Phase 5 groundwork. Nothing here changes the editor by default: every item is a **UI lab flag**
(`ICCPlus/src/lib/creator/lab/`), off = today's upstream UI, so all test gates stay green. The author
turns flags on one by one (open the editor with `?lab`, purple "Lab" button bottom-right) and decides
what to keep. Screens off/on per flag: `node tools/difftest/labshot.mjs --build ICCPlus/dist`
(→ `.difftest/labshots/`).

Inputs: `docs/ui-classic-icc.md` (classic ICC / ICC Plus 1.x layout), `docs/map-ui.md` (every dialog
and control), `docs/feature-usage.md` + `docs/feature-adoption.md` (what 459 real games use).

## Principles
1. **Format first.** Never drop or rename a `project.json` field; hiding an option in the UI keeps
   the field and its value. A project made with any mode opens the same in upstream ICC+.
2. **Words over icons.** Classic ICC labelled its menus; 2.11 is icon-only with hover tooltips.
3. **Common first, rare behind "More".** Order and visibility follow real use, not the order
   features were added in. Nothing is removed – rare options stay one click away.
4. **Explain in place.** Classic put a one-line explanation in every design dialog and had an
   in-app FAQ; 2.11 hides explanations in tooltips. A short hint next to the control beats a manual.
5. **Familiar controls.** No home-made hotkeys or gestures; take them from apps people know.
6. **One change per flag.** The author judges each change alone; disputed variants = two flags.

## What the data says
- 256 of 789 editor fields are set by no game in the 2.x corpus; addon "Functions" 102 of 109 unused.
- After 2.0 upstream added 120 behaviour fields; 10 reached 10% of eligible games. Sound effects,
  weighted random and change-templates look made for one game each (single users).
- Widely used: points (93% of games), requirements (94%), scores (93%), multi-select (67%),
  groups (63%), private styling (62%), addons (56%); custom CSS 27%, words 24%, music 24%,
  variables 10%, design groups 7%, global requirements 4%.
- 2.x additions that did catch on and deserve a visible place: addons per row (52%), viewer tab
  title (37%), "Will Be Automatically Selected" (17%), "Not Recalculated by This Choice" (17%),
  addon "hide unless the choice is selected" (16%), selectable addons (13%).

## Flags
Status: ✅ in the lab · 🔜 next · ✗ dropped. Also in the lab: `design-hints` (one line on top of each design dialog).

### Menus
- ✅ `drawer-labels` – side menu always shows its labels (classic). CSS only.
- ✅ `features-grouped` – Features: 4 groups (Points and logic / Look / For the player / Project
  tools), ordered by use, one-line hints.
- ✅ `design-grouped` – Design: Rows/Choices/Addons × Box/Images table + "Whole project" with
  visible hints + import/export at the bottom.
- ✅ `settings-scope` – Global Settings: a "game" / "editor" tag on each option (what players see vs. author habits).
- 🔜 `settings-split` (after 1.5: needs the settings markup split into blocks first, else ~300 lines duplicated) – Global Settings: "This project" vs "My editor preferences" (shortcut keys,
  text editor, edit buttons, cropper position are editor habits stored in the project today).
- ✅ `saveload-sections` (was publish-section) – Save/Load: a "Publish" block (viewer config with the tab title, export
  web package) apart from save/load files.

### Row editor
- ✅ `row-toolbar-labels` – the row toolbar gets words next to icons ("New choice", "Several
  choices", "Choice list", "Requirement", "Row settings").

### Choice card (⏸ after 1.5 lands in EditObject)
- ✅ `choice-toolbar-labels` – "Points", "Addon", "Requirement", "Group" next to the icons.
- ✅ `functions-common-first` (choices and addons) – each Functions sub-panel shows options used by ≥10% of games; the rest
  under "More options (N)". Lists come from `feature-usage.md` (generated, not hand-picked).
- ✅ `functions-filter` (choices and addons) – a filter box over Functions: type "deselect" to find the 6 options with
  that word among ~130.
- ✗ `functions-columns` – dropped: choice cards are narrow (often 2–4 per row), two columns of checkboxes would squeeze them; the filter and common-first ideas cover the need.

### Addon card (⏸ after 1.5 lands in EditAddon)
- ✗ `addon-simple` – mostly there already: upstream shows addon Functions only for selectable addons (6 of 95 games); the rest is covered by functions-common-first. Original idea: title, text, image, width and "Selectable" first; Functions only for
  selectable addons and behind "More" (classic addons had no functions at all).

### Requirements
- ✅ `req-sentence` – under each requirement a plain sentence of what it checks ("Needs choice
  'Elf' selected", "Points 'Gold' ≥ 10"), built from the same data the engine reads.

### Newcomers
- ✅ `start-card` (read-only guide, 7 steps) – an empty project shows a "Getting started" card: create a row → add choices →
  points → requirements → preview → export, each step a button that does it. Classic had an FAQ.
- ✅ `templates-preview` – Style templates as mini previews (page, choice card, point bar) + a note that applying replaces the look.
- ✅ `style-on-start` – folded into start-card: the 8 looks as compact previews, one click applies.

## Questions for the author (answer by toggling, not in words)
- Keep "Choice" or classic "Object" wording? (2.x says Choice; flag later if wanted.)
- How far should "common first" go: ≥10% of games, or the classic set exactly?
- Does the drawer width (230 px) leave enough room on a laptop?
