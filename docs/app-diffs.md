# Editor vs viewer: every difference (plan 3.1)

State on `main` after phase 1 (2026-12-20). Both apps have the same module layout, so the diff is
per file. **Identical in both:** all of `store/engine/*`, `media/*`, `styling/*`, `text/*`,
`layout/*`, `export/*`, `editing/*`, `state/styling-defaults.ts`, `state/ui.svelte.ts`,
`state/runtime.ts`, `util/*`, all of `lib/shared/*` (game rendering), the shared parts of `lib/custom/*`.
Only-in-editor (stay editor-only): `lib/creator/`, `lib/information/`, `store/editor/`, `Tiptap.svelte`,
`CustomAutocomplete/ChipInput.svelte`, `SanitizeExtensions.ts`, `custom/{accordion,chip-input,svelte-awesome-color-picker}`.

Proposal column = how it is shared in phase 3.2. "Profile" = `appHooks.profile: 'editor' | 'viewer'`
set by each app at startup next to the hooks (`state/app-hooks.ts`).

| File | Editor | Viewer | Proposal |
|---|---|---|---|
| `format/load.ts` start of `initializeApp` | resets the previous project: music player, sfx buffers, audio context, `cleanActivated(false)`; defaults `useTextEditor` | – (loads one project per page) | hook `beforeLoad` (editor installs the reset). Behaviour in viewer unchanged. |
| `format/load.ts` row/choice/addon loops | – | collects external image URLs (`externalImages`) and detects AVIF (`hasAvif`) for preload | always collect (a Set, no side effect; the editor just does not read it). Keep the `typeof x` bug (known-issues #2) until fixed on purpose. |
| `format/load.ts` after copying fields | resets the fonts list `textFonts`, removes old font `<link>`s, clears `categoryMap`, `sfxMap`, BGM timers and state | restores viewer settings from `localStorage['settings']` (12 keys) | editor part → `beforeLoad`/`afterFieldsCopied` hook; viewer part → hook `afterFieldsCopied` installed by the viewer. |
| `format/load.ts` fonts loop | adds google fonts to `textFonts` (font picker) | – | editor hook `onGoogleFont(name)`; or move `textFonts` to shared state (harmless list) – pick the simpler at 3.2. |
| `format/load.ts` end | categories → `categoryMap`; `restartAutoSave`; shortcuts | – | already hooks (1.4) except `categoryMap` (editor data) → hook `afterLoad`. |
| `format/schema.ts` | – | `isAvif()` | move to shared (pure). |
| `state/app.svelte.ts` | `currentComponent = 'appMain'`; `defaultVariables` has id counters (`point`, `variable`, …) | `currentComponent = 'appCyoaViewer'`; `externalImages`, `hasAvif` | initial component set by the app at startup; id counters and image sets live in shared state (unused by the other app). |
| `persist/saves.svelte.ts` | the author's projects: `store/editor/project-slots.ts` | the player's builds: `buildSlots` | done: `createSlots(store, content, autoSave)` makes both; the dialogs share `core/shared/SlotList.svelte`. |
| `types.ts` | 5 point-bar background fields, `imageSourceTooltip`, `unselAddonRemoved`, `unmetAddonRemoved`, `MenuVariables`, id counter fields | lacks them | take the editor version (superset). Check: does the viewer **schema** keep those fields on load? (zod strips unknown keys unless `.passthrough()` – affects the viewer only if it re-saves, which it does not). |
| `lib/viewer/ViewerMain.svelte` | top bar: back to menu, "Download Image", "Load Project" | – | prop `showEditorBar`. |
| `lib/viewer/AppGlobalSettings.svelte` | closes directly | saves the 12 viewer settings to `localStorage` on close; label without final dot | prop/profile; keep each app's label text as is. |
| `App.svelte`, `main.ts`, `app.css`, `theme/*.scss`, `global.d.ts` | menu, creator, help; editor-only CSS (create boxes, tiptap); index signature on `Window` | loader for `project.json`; viewer-only CSS bits | stay per app (shell). CSS: shared core CSS + per-app extra; diff the 291 lines line by line at 3.2. |
| `utils/canvas-size.esm.min.js` | one statement differs | | check which is newer, keep one. |

## Order for 3.2
1. Pure moves first: shared files that are byte-identical → one copy (`core/`, alias `$core`),
   both apps import it. Verify both apps.
2. Then each row of the table, one commit each, viewer and editor difftest both green.
3. Viewer build post-steps (`build-core.js`, `build-index.js`, `add-comment.js`, `build-local-index.js`)
   stay with the viewer app.
