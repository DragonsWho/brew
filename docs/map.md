# Code map

Paths are relative to an app folder (`ICCPlus/` or `ICCPlus_Viewer/`). Line counts are approximate.

## Apps
| App | Entry | What it is |
|---|---|---|
| `ICCPlus/` | `src/main.ts` → `src/App.svelte` | Menu → Creator (`lib/creator/CreatorMain.svelte`), Viewer mode (`lib/viewer/ViewerMain.svelte`), Help (`lib/information/`). Builds also a desktop variant (`vite.config.desktop.ts`). |
| `ICCPlus_Viewer/` | `src/main.ts` → `src/App.svelte` | Fetches `project.json` next to `index.html`, validates with `AppSchema`, `initializeApp`, renders `ViewerMain`. Build post-steps: `build-core.js`, `build-index.js`, `add-comment.js`, `build-local-index.js` (a local single-folder variant in `dist/local/`). |

## `src/lib/store/` – state and game logic (shared by both apps, duplicated today)
Modules split mechanically from the former 11.6k-line `store.svelte.ts` (`tools/refactor/split.mjs`,
map `tools/refactor/maps/store.json`); importers import from the module directly, e.g.
`import { selectObject } from '$lib/store/engine/select'`. `.svelte.ts` = module uses runes (`$state`).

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
| `format/load.ts` | `initializeApp` (load + version migration, ~1000 lines), `compareVersion`, `migrateReq` |
| `persist/saves.svelte.ts` | IndexedDB: project save slots (editor), build saves/autosave (viewer) |
| `media/bgm.svelte.ts`, `media/sfx.ts` | background music (YouTube / audio), sound effects |
| `styling/styling.ts` | CSS generation from styling, theme, templates, custom CSS |
| `text/labels.ts`, `text/words.ts` | ids, labels, word replacement |
| `layout/width.ts` | choices-per-row width math |
| `export/image.ts` | "download build as image" |
| `editing/rows.ts` | `duplicateRow` (editor op living in the shared store) |
| `search/searchables.svelte.ts`, `util/async.ts` | small helpers |

Other files in `store/`: `types.ts` (TS types of the format, ~1300 lines), `constants.ts`,
`editor/` (editor only, split from the former `editor.svelte.ts` by `maps/editor.json`):
`state.svelte.ts` (fonts list, categories, menu state), `id-lists.svelte.ts` (derived id lists for
pickers), `labels.ts`, `autosave.ts` (project autosave/slots), `import-export.ts` (load from disk,
export, import rows/choices from other projects), `clipboard.ts` (copy/paste of choices, scores,
addons, requirements, groups), `ui-misc.ts` (shortcuts, dates, scrolling), `install.ts`
(`installEditorHooks`, called by `src/main.ts`). `state/app-hooks.ts`: hooks the shared store calls
(`restartAutoSave`, `shortcut`) so it never imports editor code. Other editor-only files:
`Tiptap.svelte`, `PictureInput.svelte`, `ImageUpload.svelte`, `SanitizeExtensions.ts` (editor only).

## `src/lib/shared/` – rendering a game (identical in both apps)
`ViewRow`, `ViewObject` (a choice), `ViewAddon`, `ViewScore`, `ViewMultiChoice`, `ViewRequired`,
`AppPointBar`, `AppBuildForm`, `ViewSelectDialog`. DOM hooks used by tests: `.choice-<id>`,
`.choice-selected/-unselected`, `.choice-enabled/-disabled`, `.addon-<id>`, `.pointBar`, `.row-<id>`.

## `src/lib/viewer/` – viewer chrome
`ViewerMain` (point bar, menu, music), `AppSaveLoad` (build saves), `DlgBackpack`, `AppGlobalSettings`, …
Differs slightly between the two apps.

## `src/lib/creator/` – editor UI (editor only)
`CreatorMain`, `EditRow`, `EditObject` (choice dialog: 82 checkboxes, 34 text fields), `Object/EditAddon`,
`Features/*` (points, groups, variables, words, templates, …), `Design/*`. Map of what each dialog edits: TODO (see plan).

## `src/lib/custom/` – vendored third-party code
Patched copies of SMUI parts (textfield, select, autocomplete, chip-input, accordion, tooltip) and
`svelte-awesome-color-picker`. Not ours; type errors here are known. `patches/` = patch-package patches.
