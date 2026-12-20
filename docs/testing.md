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
- **3b Creator UI test:** with a project loaded, open every toolbar dialog (Features/*, Design/*,
  global settings, save/load) and `EditObject`/`EditAddon`/`EditRow` on the first items. Per dialog:
  list of control labels + states (checked, values) + screenshot; ref vs cand; no `pageerror`.
  This is what unblocks moving big components (plan 1.5). Also a short edit script: add row,
  add choice, set title, add requirement → export → compare JSON.
- **3c Viewer extras:** build save → reload → load build; backpack dialog content; "download as
  image" does not throw.
- **3d Old formats:** projects without version / ICC+ 1.x / original ICC (about 600 in the pipeline):
  load only, compare first snapshot. Pins the migration paths of `initializeApp` (plan 2.2).
- **3e Unit tests (vitest):** pure functions after phase 1; characterisation data recorded from
  difftest runs (plan 2.1). Owner A writes the hooks, B the harness.
- [x] **3f `tools/verify.sh`:** one command for all gates; prints a one-line verdict.
