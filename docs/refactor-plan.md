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
- [ ] 2.3 `selectUpdateScore` / `deselectUpdateScore` (~450 each), `checkPoints`, `selectedOneMore/Less`:
      extract repeated blocks; select/deselect pairs share code where they mirror each other.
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
- [ ] 4.1 (owner B) `docs/format.md`: the `project.json` format, generated from `format/schema.ts` + `types.ts`,
      with the version each field appeared in (diff upstream release tags).
- [ ] 4.1b Feature usage study (DW asked, 2026-12-20; owner B): rank every editor option by real use
      across the catalog, then adoption per version (field → release it appeared in, from 4.1).
      Old and still unused → hide in simple mode. Plan and results: `docs/map-ui.md`, `docs/map-ui-fields.md`.
- [ ] 4.2 Version detector: from the json (`version`) and, for catalog games, from the viewer files
      next to it (hash of the viewer bundle → engine version). Feeds the cafe "compatibility mode".
- [ ] 4.3 Our own fields: small namespace, to agree with wahaha303.

### 4.4 Compatibility mode (DW, 2026-12-21; owner B, engine hooks after A's 2.3/2.4)
Goal: open an old game, edit it (e.g. a mod), save it, and it still plays exactly as it did, bugs included.
A game's behaviour is set by its **engine version**, not by our latest code.
- [ ] 4.4a Behaviour catalogue `docs/compat.md`: every engine-logic change between upstream releases
      (source: changelog-list.ts fixes + diffs of the 138 cached tags), plus our known-issues #5–#8.
      Each entry: id, what differs, first version with the new behaviour, how a game can hit it,
      corpus games that hit it (if any).
- [ ] 4.4b `core/compat.ts`: a project's target version (`compat` field, default = stamped `version`;
      new projects = current) → `quirk(id)` true/false. Unit tests per quirk: old and new behaviour.
      Upstream's own load-time gates (`appVersion` < 2.10 / 2.11, see 2.2) become quirks too.
- [ ] 4.4c Engine reads `quirk(id)` where behaviour differs (after 2.3/2.4 so the switch sits in one place,
      not in select/deselect twins). Fixes of #5–#8 land as quirks: old projects keep the bug.
- [ ] 4.4d Detector in the browser: the bundle fingerprints of `engine_print.py` as a small JSON table +
      TS matcher; input = project.json + the viewer files next to it.
- [ ] 4.4e Cafe flow (phase 5 UI): "open from a cyoa.cafe link" → fetch project.json + viewer files →
      detect version → offer compatibility mode. No site change needed (checked 2026-12-21): the catalog API
      (`/api/collections/games/records`, `iframe_url`) and hosted games (`https://<author>.cyoa.cafe/<slug>/`,
      1226 cards) both send `Access-Control-Allow-Origin: *`. External `iframe_url` hosts: their own CORS.
      Some games embed project.json in `js/app.*.js` (no separate file): the loader must handle both.
- [ ] 4.4f Report the bugs to wahaha303 once each has a test (DW sends).

## Phase 5 – UI and cafe (author decides; not before phases 1–3)
Simple mode (hide advanced options), save/load to the cafe hosting, publish button, agent hooks.

## Upstream sync (any time)
New wahaha303 release → download tarball → commit on `upstream`, tag → `git diff upstream-vA upstream-vB`
→ classify (format change / logic fix / UI) → port by meaning onto `main` with a test. Never merge
`upstream` into `main` after phase 1 (the trees no longer match). Write each port in `docs/upstream-sync.md`.
