# Refactor plan

Principle: **behaviour and UI stay identical** until phase 5. Every step is proven by `docs/testing.md`.
Order: moves (mechanical, tool-driven) → tests that pin behaviour → rewrites under those tests.
Mark steps `[x]` with commit hash when done. Owners: A = refactor agent, B = test/infra agent
(lanes in `.coord/README.md`).

## Phase 0 – ground (done)
- [x] Repo: `upstream` branch with wahaha303 releases, `main` ours. `7345c23`
- [x] Clean checkout builds (upstream imported `@material/*` from SMUI 8 that SMUI 9 no longer has;
      pointed at the vendored `./mdc` copies). `6a57905`, `c0d386b`, tag `baseline-2.11.4`
- [x] `tools/difftest`: reference vs candidate on 237 real ICC+ 2.x games, viewer and editor's viewer mode.

## Phase 1 – cut the big files (A)
- [x] 1.1 `store.svelte.ts` (11.6k lines) → 24 modules + barrel, both apps, same map
      (`tools/refactor/maps/store.json`). 6 shared mutable `let`s lifted into `rt` (`state/runtime.ts`). `487bcce`
- [x] 1.2 Importers import from the modules directly (`tools/refactor/unbarrel.mjs`, 96 import statements), barrel removed. `3b50db0`
- [x] 1.3 `editor.svelte.ts` (1.7k) → 7 modules in `store/editor/` (`maps/editor.json`), importers rewritten, barrel removed. `b2cfd65`
- [x] 1.4 Store no longer imports editor code: `state/app-hooks.ts` (`restartAutoSave`, `shortcut`), installed by
      `editor/install.ts` from `src/main.ts`. Left: `format/load.ts` reads `categoryMap`/`textFonts` from
      `editor/state.svelte.ts` (plain data, imports nothing back) – resolve in phase 3. Shortcut on/off checked by
      hand in a browser ref vs cand (difftest does not see it). `b2cfd65`
- [x] 1.5 Big components into subcomponents, markup moved verbatim: `EditObject` (2.2k),
      `EditAddon` (1.7k), `InfoMain` (2k), `AppTemplates` (1.7k), `CreatorMain` (1k).
      Done 2026-12-21 (A; B committed the last four): EditObject → Object/ChoiceFn*.svelte (d3d0d81),
      EditAddon → Object/AddonFn*.svelte (c594d8c), InfoMain/AppTemplates data → .ts modules (e6d3562),
      CreatorMain row ops → lib/store/editor/rows.ts (99040de). Proof: verify --ui 28/28 with new addon
      sub-panel + row-script steps; creator test on all 17 corpus games with selectable addons: same 17,
      965 steps; Help page (25 pages, every panel open) byte-identical to baseline.
- [ ] 1.6 `types.ts` (1.3k): split by domain (styling / requirements / choice-row / app) if it helps; low priority.

## Phase 2 – pin and untangle the logic (A, tests by B)
- [~] 2.1 Unit tests (vitest) for pure parts (done: checkReq, discounts, migrateReq, removeNulls, width, schema; open: compareVersion – now exported from `format/migrate.ts`, expressions in custom reqs): `checkReq`/expressions, discounts, `compareVersion`,
      `migrateReq`, `removeNulls`, width math. Characterisation: record inputs/outputs from real games.
- [x] 2.2 `initializeApp` (~1000 lines) → named steps in `format/load.ts` (254 lines) + `normalise.ts`, `index-maps.ts`,
      `migrate.ts`; code moved verbatim; the 5 copies of the requirement-list upgrade → `normaliseReqList` (4 identical,
      the row one also defaults nested `requireds`: a flag); rows/backpack twins → one function with a list parameter.
      Version gates were NOT pulled into per-version passes (that would reorder writes); they are few and listed here:
      no version / `2.0.0-beta` → `initStyling(..., old=true)` (rows, choices, design groups, app styling); no version →
      point types `isNotShownObjects/PointBar` (index-maps); `appVersion` < 2.10.0 → `isNotRecalculateSelf`; < 2.11.0 →
      `migrateReq`. The last two read `appVersion` (known-issues #5). Everything else is unconditional shape repair.
- [~] 2.3 `selectUpdateScore` / `deselectUpdateScore` (~450 each), `checkPoints`, `selectedOneMore/Less`:
      extract repeated blocks; select/deselect pairs share code where they mirror each other.
      Engine had ~1450 lines in exact 10-line duplicate windows (select 516, activation 374, points 267,
      discount 206, effects 82). Done in select.ts (B, 2026-12-21): loadForced, loadActivateOthers, freeRowSlot
      (`968cd3b`, gated on viewer --tier all), undoChoice, parseScoreValues (+ unit test), loadWordAndImage.
      Next: activation.ts (57/26/23-line twins), discount.ts (33/27/25), points.ts. Gate for engine dedups:
      viewer `--tier all` (extras covers the build-code load path) + editor quick.
- [ ] 2.4 Replace module-level mutable state (`rt`, maps) with one explicit engine state object –
      first step towards a testable engine without DOM.

## Phase 3 – one core, two apps (A)
Today `ICCPlus_Viewer/src/lib` is a copy of the editor's `lib` minus `creator/` with small diffs:
- store: editor-only reset (save slots, fonts, bgm, categories) in `initializeApp`; viewer-only
  external-image preload + AVIF detection + `localStorage` settings.
- `viewer/ViewerMain.svelte`, `viewer/AppGlobalSettings.svelte`, `types.ts`, `utils/canvas-size`.
- [x] 3.1 Every diff listed with a proposal per item: `docs/app-diffs.md`.
- [x] 3.2 Shared code in one place: `core/` (alias `$core`), 123 files, both apps import it. Before the move the
      differing files were made identical (`state/app`, `types`, `saves`, `schema`, `format/load.ts` with
      `appHooks.profile` + hooks, `canvas-size` newline). Tool: `tools/refactor/to-core.mjs`. `98ca3e1`
- [x] 3.3a One npm workspace, one lockfile, patches at root – done first (the shared `core/` needs one
      `node_modules`). Same resolved versions; viewer build byte-identical, editor identical except one
      path-derived Svelte CSS class hash. `a5536d5`
- [x] 3.3b Viewer app becomes a thin shell: ViewerMain and AppGlobalSettings shared in `core/viewer`. `c345eef`
      Editor's viewer archives built from our viewer (known-issues #4). `6cc264d`

## Phase 4 – the format as a contract
- [x] 4.1 (owner B) `docs/format.md`: the `project.json` format, generated from `format/schema.ts` + `types.ts`,
      with the version each field appeared in (diff upstream release tags).
- [x] 4.1b Feature usage study (DW asked, 2026-12-20; owner B): rank every editor option by real use
      across the catalog, then adoption per version (field → release it appeared in, from 4.1).
      Old and still unused → hide in simple mode. Plan and results: `docs/map-ui.md`, `docs/map-ui-fields.md`.
- [x] 4.2 Version detector: from the json (`version`) and, for catalog games, from the viewer files
      next to it (hash of the viewer bundle → engine version). Feeds the cafe "compatibility mode".
- [ ] 4.3 Our own fields: small namespace, to agree with wahaha303.

### 4.4 Compatibility mode (DW, 2026-12-21; owner B) – design in `docs/compat.md`
Edit with our editor, play with the game's own engine (its viewer files), save without lossy upgrades.
- [x] 4.4a Behaviour catalogue: `docs/compat-changelog.md` (142 upstream fixes that change play), design doc.
- [x] 4.4b Detector (pure TS + tests, `$lib/compat/detect.ts`; results in compat.md): index.html → viewer bundle → embedded version; cafe link → game address.
- [x] 4.4c Play on the game's own engine: sandboxed frame (`ICCPlus/public/play.html`, `$lib/compat/play.ts`), gate `compat-play.mjs`.
- [x] 4.4c2 Images in the editor: games keep relative paths (`images/x.webp`) that resolve against the editor,
      so the editor shows them blank (the play tab is fine). Resolve against the game's folder for display only;
      never rewrite the stored path.
      No site change needed: catalog API and hosted games send `Access-Control-Allow-Origin: *` (checked
      2026-12-21). Some games embed project.json in `js/app.*.js`: the loader handles both.
- [x] 4.4d Compatibility save: original file + the author's edits (`compat/patch.ts`), gate `compat-save.mjs`; the package ships the game's own viewer.
- [ ] 4.4e `quirk(id)` for our own fixes (known-issues #5–#8), after 2.3/2.4.
- [ ] 4.4f Report the bugs to wahaha303 once each has a test (DW sends).

### Order from 2026-12-22 (what still pays off)
1. UI first: the next work is what authors see (phase 5), the engine is behind tests now.
2. One place per operation instead of one state object (2.4): `store/editor/objects.ts` (rows and choices), `refs.ts` (ids),
   `Features/SlotDialog.svelte` (lists). 2.4 steps 5–7 (passing the state through every function) wait until something
   needs two projects at once.
3. 2.3: `select.ts`, `activation.ts` and the three score updates done (3500 → 2430 lines, `load-build.ts` and `recalculate.ts` are new); `discount.ts`, `effects.ts` and `points.ts` still hold near copies. Only with
   `tools/engine/bench.mjs` (`--tier all` and `--random 500`), one pair at a time.
4. 1.6 only when `types.ts` gets in the way.

## Phase 5 – UI and cafe (author decides; not before phases 1–3)
Simple mode (hide advanced options), save/load to the cafe hosting, publish button, agent hooks.

## Upstream sync (any time)
New wahaha303 release → download tarball → commit on `upstream`, tag → `git diff upstream-vA upstream-vB`
→ classify (format change / logic fix / UI) → port by meaning onto `main` with a test. Never merge
`upstream` into `main` after phase 1 (the trees no longer match). Write each port in `docs/upstream-sync.md`.
