# Testing

What "nothing broke" means here: on real games, the candidate build behaves exactly like the
reference build (`baseline-2.11.4`). We compare observable behaviour, never internals, so the
tests survive any refactor.

## When
Rarely, on the author's word (2026-12-23): after serious changes – the engine, the format, saving, a big rebuild of the editor. Small changes go
without: a late bug costs less than the waiting. GitHub runs the unit tests, the full build and the types on every push, and does not deploy if they fail.

## Gates
One command for all of them (any worktree, Node 24 picked up by itself; last line is the verdict,
exit 0 = pass, logs in the shared `.difftest/verify/`):
```
tools/verify.sh                    # both apps: unit, build, svelte-check, the game with everything in it (zoo)
tools/verify.sh --games            # + 27 real games (~3 min more): now and then, or for work on compatibility; not for each change
tools/verify.sh --ui               # + the editor's own suites (~3 min more); needed for src/lib/creator, store/editor, compat
tools/verify.sh --app editor        # only the editor was changed: no viewer, no zoo
tools/verify.sh --weekly           # all of these + the walk through the dialogs of ICC Plus (~20 min): once a week, and after work on compatibility
tools/verify.sh --games --tier all --jobs 4
tools/verify.sh --app viewer --no-build
```
Except with `--weekly` the editor is built without its copy for old browsers (`NO_LEGACY=1`: 13 s instead of 90): such a `dist` is not for a release.
By hand:
1. Build both apps (`npm run build` in `ICCPlus/`, `ICCPlus_Viewer/`).
2. `npx svelte-check --tsconfig ./tsconfig.app.json` in both: zero errors outside `src/lib/custom/`.
3. Difftest quick, both apps (~1.5 min each):
   ```
   node tools/difftest/difftest.mjs run --app viewer --ref baseline-2.11.4 --cand ICCPlus_Viewer/dist --tier quick
   node tools/difftest/difftest.mjs run --app editor --ref baseline-2.11.4 --cand ICCPlus/dist --tier quick
   ```
   Must print `DIFF 0, crash 0`.
4. Before a phase milestone: `--tier all` (237 games, ~25 min with `--jobs 6`).

## The game with everything in it (`zoo-game.mjs`, played by `zoo.mjs`, 15 s)
One small game of our own: a row for each mechanic of the engine and for each odd case found in real games, with the clicks and what must come of
them written beside it (`'b → a b | 7'`: a click on b, a and b are taken, 7 points left). Played by our viewer, by our viewer after the editor
has opened and saved it, and by the original. A case must go the same way in the original and look the same after every click, unless it is marked
`fixed: <number in known-issues.md>`; then the original must play it otherwise.
The original plays once: its results are kept in `.difftest/zoo/` until the game or the test changes.
- **A bug found in a game gets a case here**, before it is fixed. So does a new engine function.
- `--only take,draw` some cases; `--keep zoo.json` the game as a file, to open it by hand; `--fields` which settings of real games no case has.
- Proven: six breakages of the engine put in by hand, each found.
- Blind spots: sound, scrolling, the backpack, saved builds, files of old engines (the last two: `extras.mjs`, `tools/unit`).

## Difftest (`tools/difftest/`, details in its README)
- Corpus: `project.json` of ICC+ 2.0–2.10 games from the cafe pipeline (`.difftest/corpus.json`,
  local only; third-party games never go into git). Quick tier: 28 games, 3 per minor version.
- Each game: load in both builds, then N steps of seeded random play (click an enabled choice /
  addon / multi-select counter / row button; close dialogs with their last button). `Math.random`
  is seeded in the page. After each step: snapshot of selected/enabled choices and addons,
  point bar, open dialogs, visible text. First difference is reported with the step.
- Proven: self-check (ref vs ref) is stable on quick tier for both apps; a one-line mutation in
  requirement logic produced DIFF in 10 of 28 quick games.
- Blind spots: text inputs never typed; deep states beyond ~25 random clicks; images (external
  blocked), audio, animations; the creator UI itself (only the editor's viewer mode is played).

## Suites added 2026-12-22
- **Guided clicks** (`difftest.mjs run --guided`, part of verify): prefers choices whose engine functions are rare in the
  corpus. Random clicks alone ran 7 % of `discount.ts`.
- **hostile** (`hostile.mjs`, both apps): a project whose every text tries to run a script.
- **player** (`player.mjs`, viewer): the bar, the builds window, and a game in a frame with the real `cheat_shim.js` of the site (`--shim <file>`), saved there and loaded back.
- **exact** (`exact.mjs`, viewer): real games of the corpus after random clicks, saved as a code, opened anew, loaded: all that play has made must be as it was.
- **slots** (`slots.mjs`, both apps): save slots, also after older engines and other pages left theirs in the browser.
- **compat-save**, **own-play**, **studio** (`compat-save.mjs`, `compat-play.mjs`, `studio.mjs`): see `docs/compat.md` and
  `docs/studio.md`. They run after the difftests with the machine to themselves, like the UI walk.
- **Styles** (`node tools/difftest/styles.mjs --ref <build> --cand <build> --tier all --random 40`, 3 min; not part of verify):
  the snapshots do not see CSS. Compares the inline styles of rows, choices and addons, also with every design field set at
  random. Run it after changes in `core/shared/item-style.ts` or the `View*` components.
- **Options** (`options.mjs`, 40 s): every checkbox and switch the editor shows (about 700, also those that appear only
  after another one), switched on and off with real clicks in one small project. Compared: what it changes in the project
  and what is shown then. Part of `--ui`.
- **List dialogs** in the UI walk (`creator.mjs … --lists` runs only them): clone, rename, move, delete, create in every
  list behind Features and Design, then the exports are compared.
- **Undo** (`tools/unit/history.test.ts`): random edits through the editor's functions, all undone and done again, with and without a game
  being played; the state is compared each time and the lookup maps are checked. `studio.mjs` does the same by hand.
- A suite that failed on one game runs it again alone; a different second result counts as `flaky`, not as `DIFF`.
- Pages are waited for (`quiet()`: no dialog moving, no DOM change for 100 ms), never slept on.
- Known fixes: the UI walk accepts exactly the differences our fixes make (`exportDiff` in `creator.mjs`), nothing else.
- An error inside a scripted step is a crash. Swallowed on both sides it looks like "same": that hid a broken selector once.

## Engine bench (`tools/engine/bench.mjs`)
`node tools/engine/bench.mjs --ref <commit> [--tier all | --random 500] [--steps 60] [--seed 1]` – run it after every change in `core/store/`.
Two versions of `core/` play the same seeded random actions on real games in Node, without a page (vitest compiles the
modules, time is virtual), and the whole state of the game is hashed after every action: points, choices, words, styles,
waiting activations. The quick tier (27 games, 1620 actions) took about 1 min next to a running gate, all 146 games
(8760 actions) under 8 min. On a difference it prints the action and the first field that differs. It does not see the page: the
viewer difftest stays the gate before a push.
- `--random 500 --from 0`: games of `random-game.mjs` instead of the corpus, every mechanic in combinations no real game
  has. The first run found 29 differences in 200 games where the corpus had none. Use it for any change in `engine/`.
- `--coverage`: lists the lines of `engine/` that did not run, per file in `.difftest/engine/`. Look before changing a branch.
- `--shrink LOOP` (or another regex on the trace) with `--random`: the smallest version of the game that keeps the trouble.
- A difference right after a new `setTimeout` in the engine can be the bench's own: a dialog is answered between two timers.
  Compare the reference with the same commit plus a bare timer before looking for a bug.
- One more `await` on a path changes the order in which waits that are called off together end (a choice that cleans the
  build while others are delayed): about 1 game in 500 differs without a difference in logic. To check, add `await null`
  to the reference at that place and compare again.
 Commits before `98ca3e1` have no `core/store/engine/select.ts` and cannot be a `--ref`.

## Planned suites (owner B unless noted)
- **3a Format round-trip:** load each corpus project into the creator, export/save, compare the
  JSON of ref vs cand (normalised key order). Pins serialisation and `initializeApp` side effects.
- [x] **3b Creator UI test** (`tools/difftest/creator.mjs`, details in its README): load each quick-tier
  project into the creator, export it, walk ~45 UI steps (toolbar dialogs, Features/Design entries,
  Global Settings tabs, row editor + its dialogs, every accordion panel of the choice cards incl.
  the four Functions sub-panels, a selectable addon's Functions, choice settings), then a short edit
  script (new row, new choice, titles typed) and a second export. Per step: control list
  `kind|label|state` + text; ref vs cand; exported JSON compared. Gate for any change in
  `src/lib/creator/` (plan 1.5): `tools/verify.sh --app editor --ui` (~20 min).
  Proven: self-check 27/28 before the tooltip filter (the one diff was a hover tooltip, now dropped);
  a removed checkbox ("Cannot Be Reset Manually" in EditObject) gave DIFF 28/28, each at the step
  "Choice > Functions > This Choice" and nowhere earlier.
- [x] **3c Viewer extras** (`tools/difftest/extras.mjs`, part of `verify.sh` for the viewer, ~3 min):
  8 seeded clicks, save to slot 1 via the side menu, build form, backpack + "Download Image" (download
  caught), reload, load slot 1; ref vs cand per step, and per build "roundtrip" = state after load equals
  state before save. Proven: self-check 28/28 same, roundtrip same in all 28; a viewer that drops the first
  choice when loading a slot → DIFF 24/28 at "Load slot 1" (the other 4 had nothing selected).
- [x] **3d Old formats** (`difftest.mjs corpus-old` + `run --corpus old`, details in its README):
  projects without version / ICC+ 1.x / original ICC; load snapshot + page errors + noload, plus
  3 seeded clicks. Pins the migration paths of `initializeApp` (plan 2.2).
  Corpus: 363 games after dedupe (original ICC 256, ICC+ 1.x by keys 98, unparsable JSON 9; no
  file carries a non-2.x version). Proven: self-check on the quick tier (20) stable twice in both
  apps (18 same, 2 noload). Ref vs lane-b candidate: quick 18 same / 2 noload in viewer and editor;
  all 363 in viewer: 351 same, 0 DIFF, 12 noload (9 unparsable JSON, 3 that do not load in the
  reference either).
- [x] **3e Unit tests (vitest)** – harness done: `npm test` at the repo root (`tools/unit/vitest.config.mts`,
  tests in `tools/unit/*.test.ts`, aliases `$core` / `$lib`, svelte plugin for `.svelte.ts`), first step of
  `verify.sh`. Pure modules run in node; modules that pull the store need `// @vitest-environment happy-dom`
  because the store reads `window` at import (plan 2.4 removes that). First tests: layout/width, schema
  (`removeNulls`, data URLs, unknown fields kept), `migrateReq` characterisation. Plan 2.1 adds the rest
  (owner A writes hooks/exports; `compareVersion` is exported from `format/migrate.ts`).
- [x] **3f `tools/verify.sh`:** one command for all gates; prints a one-line verdict.

## Compatibility round trip (`tools/difftest/roundtrip.mjs`, plan 4.4d)
`node tools/difftest/roundtrip.mjs --editor ICCPlus/dist --jobs 3` (~15 min): every corpus game that ships an
exact upstream viewer (`.difftest/engine-print.json`) is opened and saved by our editor, then played on its
OWN viewer – original vs saved json, same seeded clicks. Not a commit gate; run it after changes to loading,
saving or the format. 2026-12-21: 36/36 same (engines 2.0.8 … 2.10.13).

## Speed

`node tools/difftest/perf.mjs --build baseline-2.11.4 --build <dist>`: loading and clicks in the biggest games of the corpus, `--profile`
shows where the time goes. Measure on an idle machine; build with `--minify false` for readable names.

## Before a release
`node tools/difftest/upgrade.mjs <dist of what is live> ICCPlus/dist` – games kept in the browser by the live editor are opened by the new one on the same
address: nothing may be lost or changed. What is live: build `origin/main` into a folder of its own (`npx vite build --outDir <folder>`).
