# Testing

What "nothing broke" means here: on real games, the candidate build behaves exactly like the
reference build (`baseline-2.11.4`). We compare observable behaviour, never internals, so the
tests survive any refactor.

## Gates (before every commit touching `src/`)
One command for all of them (any worktree, Node 24 picked up by itself; last line is the verdict,
exit 0 = pass, logs in the shared `.difftest/verify/`):
```
tools/verify.sh                    # both apps: build, svelte-check, difftest quick (~6 min)
tools/verify.sh --tier all --jobs 4
tools/verify.sh --app viewer --no-build
```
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
