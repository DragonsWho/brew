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
| `state/app.svelte.ts` | `app` (the loaded project, `$state`), `defaultApp`, lookup maps (`rowMap`, `choiceMap`, `activatedMap`, `pointTypeMap`, `groupMap`, `wordMap`, `variableMap`, …), `currentComponent`, `appVersion` |
| `state/styling-defaults.ts` | default styling objects (filter, text, images, row/object/addon, point bar, backpack) |
| `state/ui.svelte.ts` | dialog / snackbar / viewer-settings state |
| `state/runtime.ts` | `rt`: mutable flags shared across modules (`isActivating`, `tempEffectTimer`, `requestId`, `audioContext`, …) |
| `engine/select.ts` | entry points of play: `selectObject`, `deselectObject`, `selectedOneMore/Less` (multi-select), `checkSelectable`, `loadActivated` |
| `engine/activation.ts` | `cleanActivated`, forced/random activation, counts, `select/deselectUpdateScore` (largest functions) |
| `engine/effects.ts` | side effects of a choice: activate/deactivate others, hide content, word/image dialogs, scroll |
| `engine/points.ts` | point checks and changes, variables |
| `engine/discount.ts` | discounts |
| `engine/requirements.ts` | requirement evaluation (`checkReq`, `checkRequirements`, expressions via `@antv/expr`) |
| `engine/selection-queue.ts` | pending selections, delays, temp activation (`activateTempChoices`) |
| `format/schema.ts` | zod schemas of `project.json` (`AppSchema`, …), `removeNulls`, data-URL helpers |
| `format/load.ts` | `initializeApp`: the load as a list of named steps (editor reset → `normaliseProject` → clear maps → editor state reset → `applyToApp` → viewer settings → fonts → `buildMaps` → `finishLoad`) |
| `format/normalise.ts` | step 1: the parsed file normalised in place – old shapes → current (`normaliseRows`/`normaliseChoice`/…, `normaliseReqList`) |
| `format/index-maps.ts` | ids (generated, de-duplicated) and lookup maps (`rowMap`, `choiceMap`, …); dangling group / design-group ids dropped |
| `format/migrate.ts` | `compareVersion`, `migrateReq` (<2.11 requirement shape) |
| `persist/saves.svelte.ts` | IndexedDB: project save slots (editor), build saves/autosave (viewer) |
| `media/bgm.svelte.ts`, `media/sfx.ts` | background music (YouTube / audio), sound effects |
| `styling/styling.ts` | CSS generation from styling, theme, templates, custom CSS |
| `text/labels.ts`, `text/words.ts` | ids, labels, word replacement |
| `layout/width.ts` | choices-per-row width math |
| `export/image.ts` | "download build as image" |
| `editing/rows.ts` | `duplicateRow` (editor op living in the shared store) |
| `search/searchables.svelte.ts`, `util/async.ts` | small helpers |

Other files: `core/store/types.ts` (TS types of the format, ~1300 lines), `core/store/constants.ts`,
`core/store/ImageUpload.svelte`, `core/store/PictureInput.svelte`; editor-only in `ICCPlus/src/lib/store/`: `editor/` (editor only, split from the former `editor.svelte.ts` by `maps/editor.json`):
`state.svelte.ts` (fonts list, categories, menu state), `id-lists.svelte.ts` (derived id lists for
pickers), `labels.ts`, `autosave.ts` (project autosave/slots), `import-export.ts` (load from disk,
export, import rows/choices from other projects), `clipboard.ts` (copy/paste of choices, scores,
addons, requirements, groups), `ui-misc.ts` (shortcuts, dates, scrolling), `install.ts`
(`installEditorHooks`, called by `src/main.ts`). `state/app-hooks.ts`: hooks the shared store calls
(`restartAutoSave`, `shortcut`) so it never imports editor code. Other editor-only files:
`Tiptap.svelte`, `PictureInput.svelte`, `ImageUpload.svelte`, `SanitizeExtensions.ts` (editor only).

## `core/shared/` – rendering a game
`ViewRow`, `ViewObject` (a choice), `ViewAddon`, `ViewScore`, `ViewMultiChoice`, `ViewRequired`,
`AppPointBar`, `AppBuildForm`, `ViewSelectDialog`. DOM hooks used by tests: `.choice-<id>`,
`.choice-selected/-unselected`, `.choice-enabled/-disabled`, `.addon-<id>`, `.pointBar`, `.row-<id>`.

## Viewer chrome
`core/viewer/`: `AppSaveLoad` (build saves), `DlgBackpack`, `AppRow`, `AppObject`, `AppSearchForm`, `DlgCommon`.
Per app (`src/lib/viewer/`): `ViewerMain` (point bar, menu, music; the editor's has a top bar with back /
download image / load project) and `AppGlobalSettings` (the viewer's saves reader settings to localStorage).

## `ICCPlus/src/lib/creator/` – editor UI (editor only)
`CreatorMain`, `EditRow`, `EditObject` (choice dialog: 82 checkboxes, 34 text fields), `Object/EditAddon`,
`Features/*` (points, groups, variables, words, templates, …), `Design/*`. Map of what each dialog edits: TODO (see plan).

## `core/custom/`, `ICCPlus/src/lib/custom/` – vendored third-party code
Patched copies of SMUI parts. In `core/custom/`: textfield, select, autocomplete, tooltip. Editor only:
accordion, chip-input, `svelte-awesome-color-picker`. Not ours; type errors here are known. Root `patches/` = patch-package patches for node_modules (applied by the root `postinstall`).
