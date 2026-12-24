# Code map

Line counts are approximate.

## Where code lives (since 3.2)
- `core/` – **one copy shared by both apps**, imported as `$core/...` (alias in every vite config and
  `tsconfig.app.json`). Game engine, state, format, media, rendering of a game, viewer dialogs that
  both apps show, vendored UI parts both use. Rule: `core/` never imports from an app (`$lib`).
- `ICCPlus/src/lib/` (`$lib` in the editor) – editor only: `creator/`, `information/`, `store/editor/`,
  `store/Tiptap.svelte` etc., `viewer/ViewerMain.svelte` and `viewer/AppGlobalSettings.svelte` (editor variants).
- `ICCPlus_Viewer/src/lib/` (`$lib` in the viewer) – viewer only: `viewer/ViewerMain.svelte`,
  `viewer/AppGlobalSettings.svelte` (viewer variants). Everything else the viewer uses is in `core/`.
- App differences inside shared code go through `core/store/state/app-hooks.ts` (`appHooks.profile`
  + hooks), set in each app's `src/main.ts`. Full list: `docs/app-diffs.md`.
Below, `store/…`, `shared/…` mean `core/store/…`, `core/shared/…` unless marked editor-only.

## Apps
| App | Entry | What it is |
|---|---|---|
| `ICCPlus/` | `src/main.ts` → `src/App.svelte` | Menu → Creator (`lib/creator/CreatorMain.svelte`), Viewer mode (`lib/viewer/ViewerMain.svelte`), Help (`lib/information/`). Builds also a desktop variant (`vite.config.desktop.ts`). |
| `ICCPlus_Viewer/` | `src/main.ts` → `src/App.svelte` | Fetches `project.json` next to `index.html`, validates with `AppSchema`, `initializeApp`, renders `ViewerMain`. Build post-steps: `build-core.js`, `build-index.js`, `add-comment.js`, `build-local-index.js` (a local single-folder variant in `dist/local/`). |

## `core/store/` – state and game logic
Modules split mechanically from the former 11.6k-line `store.svelte.ts` (`tools/refactor/split.mjs`,
map `tools/refactor/maps/store.json`); importers import from the module directly, e.g.
`import { selectObject } from '$core/store/engine/select'`. `.svelte.ts` = module uses runes (`$state`).

| Module | What |
|---|---|
| `state/app.svelte.ts` | `app` (the loaded project, `$state`) and `defaultApp`, both built by one `makeDefaultApp()` factory, lookup maps (`rowMap`, `choiceMap`, `activatedMap`, `pointTypeMap`, `groupMap`, `wordMap`, `variableMap`, …), `currentComponent`, `appVersion` |
| `state/styling-defaults.ts` | default styling objects (filter, text, images, row/object/addon, point bar, backpack) |
| `state/ui.svelte.ts` | dialog / snackbar / viewer-settings state |
| `state/runtime.ts` | `rt`: mutable flags shared across modules (`isActivating`, `tempEffectTimer`, `requestId`, `audioContext`, …) |
| `engine/select.ts` | entry points of play: `selectObject`, `deselectObject`, `selectedOneMore/Less` (multi-use). Each checks, waits (delay, dialogs, fade), then calls its `apply*`; the steps they share are small functions above them |
| `engine/load-build.ts` | build codes: `loadActivated`, `activateProc`; entry format in `parseEntry` |
| `engine/activation.ts` | `cleanActivated`, forced/random activation, discount counts |
| `engine/targets.ts` | the choices and rows that the lists of a mechanic name (activate, deactivate, discount, template, width) |
| `engine/recalculate.ts` | after a choice changes: scores of the other selected choices (`select/deselectUpdateScore`); its steps are shared with `updateScores` of `load-build.ts` and must stay synchronous |
| `engine/effects.ts` | side effects of a choice: activate/deactivate others, hide content, word/image dialogs, scroll |
| `engine/points.ts` | point checks and changes, variables; shared `simulateModifiedSum` / `undoModifiedSum` helpers (former 3 copies each) |
| `engine/discount.ts` | discounts (`calcStackDiscount`, select/deselect discount, shared helpers) |
| `engine/talk.ts`, `text/living.ts` | a dialogue under a heading or in one card; parts of a text by condition ([text.md](text.md)) |
| `engine/play-state.ts` | values of the project that play overwrites (word texts, variables, allowed choices, hidden content): `playSet` remembers the start value, `undoPlay(copy)` puts it back for a save |
| `engine/kept-play.ts` | the exact state of play as plain data: `playNow(tree)` compares the project with itself unplayed, `putPlay` puts it back; for the editor's history and for builds |
| `engine/exact-build.ts` | codes of builds: `exactCode()` = the ids every ICC Plus knows + one entry `BREW-STATE/1#<rules>.<packed state>`, `loadBuild(code)`; without that entry, or if the rules of the game have changed, as before (`load-build.ts`) |
| `engine/formula.ts` | author formulas (`==`, `{point}`), via `@antv/expr` |
| `engine/requirements.ts` | requirement evaluation (`checkReq`, `checkRequirements`, expressions via `@antv/expr`) |
| `engine/selection-queue.ts` | pending selections, delays, temp activation (`activateTempChoices`) |
| `format/schema.ts` | zod schemas of `project.json` (`AppSchema`, …), `removeNulls`, data-URL helpers |
| `format/load.ts` | `initializeApp`: the load as a list of named steps (editor reset → `normaliseProject` → clear maps → editor state reset → `applyToApp` → viewer settings → fonts → `buildMaps` → `finishLoad`) |
| `format/normalise.ts` | step 1: the parsed file normalised in place – old shapes → current (`normaliseRows`/`normaliseChoice`/…, `normaliseReqList`) |
| `format/index-maps.ts` | ids (generated, de-duplicated) and lookup maps (`rowMap`, `choiceMap`, …); dangling group / design-group ids dropped |
| `format/read.ts` | `readProject`: every way into the editor; mends broken places, refuses files of other programs |
| `format/migrate.ts` | `compareVersion`, `migrateReq` (<2.11 requirement shape) |
| `persist/saves.svelte.ts`, `persist/idb.ts` | save slots and auto save in IndexedDB (`createSlots`): the player's builds; the editor's projects in `project-slots.ts` |
| `media/bgm.svelte.ts`, `media/sfx.ts` | background music (YouTube / audio), sound effects |
| `styling/styling.ts` | CSS generation from styling, theme, templates, custom CSS |
| `text/labels.ts`, `text/words.ts` | ids, labels, word replacement |
| `layout/width.ts`, `layout/columns.ts` | choices-per-row width math; responsive column class of a choice |
| `export/image.ts` | "download build as image" |
| `editing/rows.ts` | `duplicateRow` (editor op living in the shared store) |
| `search/searchables.svelte.ts`, `util/async.ts` | small helpers |

Other files: `core/store/types.ts` (TS types of the format, ~1300 lines), `core/store/constants.ts`,
`core/store/ImageUpload.svelte`, `core/store/PictureInput.svelte`; editor-only in `ICCPlus/src/lib/store/`: `editor/` (editor only, split from the former `editor.svelte.ts` by `maps/editor.json`):
`state.svelte.ts` (fonts list, categories, menu state), `id-lists.svelte.ts` (derived id lists for
pickers), `labels.ts`, `project-slots.ts` (project slots, auto save), `zip-images.ts` (images as files of a zip), `rich-text.ts` (project text <-> text editor), `import-export.ts` (load from disk,
export, import rows/choices from other projects), `clipboard.ts` (copy/paste of choices, scores,
addons, requirements, groups), `ui-misc.ts` (shortcuts, dates, scrolling), `install.ts`
(`installEditorHooks`, called by `src/main.ts`), `download.ts` (save to disk, exports), `drafts.svelte.ts` (drafts of the browser), `account.svelte.ts` + `pack.ts` (drafts in the account), `publish.svelte.ts` (to the author's hosting), `shelf.svelte.ts` (things at hand), `lighten.ts` (AVIF), `check-game.ts`, `test-play.svelte.ts` (clear, bring back, test builds, stages), `agent-logic.ts` (the rules for the author's AI and its answer), **`history.svelte.ts`** (undo and redo of every edit; `tree.ts` its states, `what-changed.ts` their names), `versions.ts` (earlier states of a game in the browser), `palette.ts` + `paint.svelte.ts` (colors, the look), `skin.ts` + `skin-read.ts` (frames, effects), `free.ts` (cards let loose), `game-css.ts` (both as CSS of the game), `agent.ts` (texts for an AI), **`objects.ts`** (the only place that adds,
moves, renames and removes rows, choices and addons: ids, lookup maps, group lists, indexes), **`refs.ts`** (references follow
a changed id), `rows.ts` (row commands on top of it, page and backpack). `state/app-hooks.ts`: hooks the shared store calls
(`restartAutoSave`, `shortcut`) so it never imports editor code. Other editor-only files:
`Tiptap.svelte`, `PictureInput.svelte`, `ImageUpload.svelte`, `SanitizeExtensions.ts` (editor only).

## `core/shared/` – rendering a game
`item-style.ts` = CSS of a row, a choice and an addon from the project's design (one set of functions, fields told apart by
prefix); `page-style.ts` = the page around them; `shown-addons.ts` = which addons are on it. `SlotList` + `AskDialog` = the save slots of both apps. `PointBar`, `MusicBar`, `PlayDialogs` are used by the viewer and by the
editor's canvas; `Toggle` = one yes/no option.
`ViewRow`, `ViewObject` (a choice), `ViewAddon`, `ViewScore`, `ViewMultiChoice`, `ViewRequired`,
`AppPointBar`, `AppBuildForm`, `ViewSelectDialog`. DOM hooks used by tests: `.choice-<id>`,
`.choice-selected/-unselected`, `.choice-enabled/-disabled`, `.addon-<id>`, `.pointBar`, `.row-<id>`.

## Loading screen
`core/loader/`: `styles.ts` (the drawings), `config.ts` (which one a game has, written into the page by the export), `art.ts` (the same, with the author's code cleaned: use this one for a page), `progress.ts` (what it shows while the project comes). `ICCPlus_Viewer/build-loader.js` puts the first one into the built viewer.

## Viewer chrome
`core/player/` (always in English: only the editor is translated): what the player has besides the page, opened from `core/shared/PointBar.svelte` in the viewer and in the editor's play mode. `Builds` (this build,
those of the browser, those on cyoa.cafe, a code), `PlayMenu`, `Settings`, all in `Sheet`, colored like the game (`look.ts`). `build.ts`: the build as text and as
the site keeps it. `visit.svelte.ts`: what the player has is kept in the browser by itself, the next visit offers to go on (`GoOn`); whether the
browser asks before leaving (never on cyoa.cafe, elsewhere only with something unsaved). `cafe.svelte.ts`: the messages to the page of cyoa.cafe around the game. The site's `cheat_shim.js` depends on: the classes `pointBar`,
`pointbar-icons`, `pointbar-center--*`, the label `Open Import Window`, whose `contextmenu` sent by a script opens a hidden form with `Area To Import` and
`Import Choices`; it takes the code of a build from `window.brewBuildCode(limit)`. Test: `tools/difftest/player.mjs`.

`core/viewer/`: `DlgBackpack`, `AppRow`, `AppObject`, `AppSearchForm`, `DlgCommon`.
Per app (`src/lib/viewer/`): `ViewerMain` (point bar, menu, music; the editor's has a top bar with back /
download image / load project) and `AppGlobalSettings` (the viewer's saves reader settings to localStorage).

## `ICCPlus/src/lib/creator/` – editor UI (editor only)
`CreatorMain`, `EditRow`, `EditObject` (choice form; `mount-later.ts` makes the forms of a big row in turn), `Object/*`, `Features/*` (points, groups, variables, words, templates, …),
`Design/*`.
- **`Toggle.svelte`** – one yes/no option of the project: `<Toggle of={choice} key="isNotResult" clear>Label</Toggle>`. `on` = fields
  set with it, `clear` = fields that leave with it. Every checkbox of the editor goes through it (`tools/refactor/toggles.mjs`
  made them); a new option is one line.
- `Object/Functions.svelte` – the Functions of a choice **and** of a selectable addon: `FnThis`, `FnOther`, `FnEffects`, `FnMisc`.
  What only one of them has is under `isAddon`.
- `Design/DesignDialog.svelte` – the shell of the 12 design dialogs: title, own look of a row / choice / design group
  (`flag`, `defaults`), preview, image picker. A dialog is its fields.
- `Features/style-templates.ts` – the 8 style templates as `BASE` + `template()` overrides (byte-identical to the old literals, `tools/unit/defaults-snapshot.test.ts`).
- `options.ts` – shared Select option lists (row templates, widths, …) for EditRow/EditObject/EditAddon/AppDefaults.
- `design-io.ts` – shared import/export of design (styling) files and private-design menu entries.
- `Features/SlotDialog.svelte` – the shell of every list dialog (points, groups, words, variables, global requirements, design groups, sounds): cards, categories, create / clone / move / delete. A list adds its fields as a snippet; `IdField`, `CategorySelect`, `RequirementPanel` are the shared parts.
- `AppRow`, `AppObject` wrap `core/viewer/AppRow`, `AppObject` and add the edit forms through snippets.
- `PrivateDesignMenu.svelte` – Import/Export + design-dialog buttons of a private-styling block. Map of what each dialog edits: TODO (see plan).

## `ICCPlus/src/lib/creator/lab/` – the new interface (off with `?classic`, editor only)
- `studio.ts` – `isStudio`, false with `?classic`; `studio.css`, `phone.css`. How it all works: `docs/studio.md`.
- `OpenFromCafe.svelte` – open a published game by link, play it on its own engine (uses `$lib/compat`).
- `looks.ts`, `Looks.svelte` – the ready looks; `req-sentence.ts` – a requirement as a plain sentence.

## `ICCPlus/src/lib/compat/` – compatibility mode (editor only, `docs/compat.md`)
- `detect.ts` – parse a cafe/game link, find the game's address and the engine it ships with (pure, injected fetch).
- `session.svelte.ts` – the open compat project: original json, engine, what to save (`projectToSave`), the `cafeicc` mark.
- `patch.ts` – original json + the author's edits (`patchProject`); which fields belong to play, not to the author.
- `open-link.ts` – open a game by link, `playOnOwnEngine`.
- `play.ts` + `ICCPlus/public/play.html` – the game's own page in a sandboxed frame with the editor's `project.json`.
- `viewer-files.ts` – all files of the game's own viewer, for the web package.
- `paths.ts` – image paths of a linked game made absolute for display, original text restored on save/export.
- `newer-fields.ts` – warning about fields the game's engine does not know.

## `core/custom/`, `ICCPlus/src/lib/custom/` – vendored third-party code
Patched copies of SMUI parts. In `core/custom/`: textfield, select, autocomplete, tooltip. Editor only:
accordion, chip-input, `svelte-awesome-color-picker`. Not ours; type errors here are known. Root `patches/` = patch-package patches for node_modules (applied by the root `postinstall`).

## Tools, CI
- `tools/difftest/zoo-game.mjs` – one small game with every mechanic and odd case, each with its clicks and results; played by `zoo.mjs` (`docs/testing.md`).
- `tools/difftest/roundtrip.mjs` – compat probe: does a game play the same on its own viewer after our editor opened and saved it; `tools/difftest/lib.mjs` has `play()` and `firstDiff()`.
- `tools/words/` – the editor in other languages: the build plugin and the tool that lists and translates texts (`docs/studio.md`, Languages).
- `tools/fieldver/changelog_logic.py` – upstream changelog → `docs/compat-changelog.md` (fixes that can change play).
- `.github/workflows/build.yml` – CI on push (build, unit tests, types); main is published to GitHub Pages (`/` editor, `/viewer/`).

## Docs
- `docs/compat.md` – compatibility mode design; `docs/compat-changelog.md` – upstream behaviour changes by version (generated).
- `docs/upstream-reports.md` – bug reports for upstream ICC Plus 2; `docs/known-issues.md` – known quirks (#9 row/choice import, #10 template 2 text).
- `docs/engine-state.md` – inventory of engine state (prep for refactor-plan 2.4).
