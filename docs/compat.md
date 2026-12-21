# Compatibility mode

DW, 2026-12-21: open an old game (for example to make a mod of it), edit it, save it, and it still plays
exactly as before, bugs included. Earlier decision (wiki `decisions.md`, 2026-12-20): old games need
their own engines; the version comes from the viewer files next to the game, not only from the json.

## Why not emulate old bugs in our engine

`docs/compat-changelog.md` lists 142 upstream fixes between 2.0 and 2.11.4 that can change how a finished
game plays (64 of them in 2.9.x alone): discounts, forced/deactivated choices, multi-select, score
recalculation, requirements. Re-creating each as a switch in one engine would mean 142 branches through
the hottest code, each needing a test against the old build – and still miss what the changelog never
mentioned. The exact old behaviour already exists: the old viewer itself.

## Design: edit with ours, play with theirs

| layer | what | how |
|---|---|---|
| detect | which engine the game was made for | the viewer bundle next to the game embeds its version (`="2.9.16",x={selFilterBlurIsOn`, every v2 tag); vue-cli bundle (`app.<hex8>.js`) = 1.x; no viewer = project `version` stamp (less reliable, see `engine-versions.md`) |
| play | preview / test the edited game | the game's own viewer files, run on our origin: a service worker under `play/` serves `project.json` from the editor and fetches every other file from the game's address (cyoa.cafe hosting and the catalog API send `Access-Control-Allow-Origin: *`) |
| save | a project.json the old viewer still reads | no lossy upgrades on save in compatibility mode (today's load-time migrations are listed in `refactor-plan.md` 2.2: `migrateReq` < 2.11, `isNotRecalculateSelf` < 2.10, old styling init); fields newer than the target version → warning, from `format-versions.md` (field → first release) |
| publish | the game keeps its engine | "save with viewer" ships the same viewer version (from the game's own files), not ours |
| ours | our own fixes | `quirk(id)` in our engine only for changes made by us (known-issues #5–#8 first): projects targeting an upstream version keep upstream behaviour, new cafeicc projects get the fix |

Result: bug-for-bug behaviour for any game whose viewer we can reach (1226 cards on our hosting + local
copies), no old-engine code in our tree, and our engine is free to be fixed.

## Detector results (2026-12-21, `ICCPlus/src/lib/compat/detect.ts`)

- All 138 upstream v2 tags (betas included) are read correctly from their bundle.
- 40 newest games on cafe hosting: 29 ICC Plus 2.x with an exact version (2.4.0 … 2.11.4), 7 classic
  ICC / ICC Plus 1.x (vue-cli bundle, no version marker), 4 without a recognisable viewer.
- The project stamp differs from the shipped engine in 9 of the 29 (e.g. saved by the 2.11.4 editor,
  played on a 2.10.11 viewer): the viewer, not the stamp, decides how the game plays.
- 2.9+ viewers load the app through `js/core.js`; the detector follows it.

## Round trip on the games' own viewers (2026-12-21, `tools/difftest/roundtrip.mjs`)

46 corpus games ship an exact upstream viewer next to project.json. Each was opened in our editor, saved
("Save to Disk"), and played with 25 seeded clicks on ITS OWN viewer: original json vs saved json (stamp
2.11.4 as today) vs saved json with the original stamp kept.
- 36 games, engines 2.0.8 … 2.10.13: identical in all three. Our load + save does not break old viewers.
- 6 were `js/project.json` copies without a viewer (now skipped), 1 does not load even as original,
  3 projects over 50 MB crash the headless browser in the editor step even one at a time – check those by hand.
- So a compatibility save does not need format downgrades for these engines today; what it needs is the
  game's own viewer for play/publish (4.4c) and warnings when new-version fields are used (4.4d).

## What our save changes in a project (`tools/difftest/savediff.mjs`, no clicks, 2026-12-21)
The click round trip above is weak evidence (25 random clicks rarely reach rare mechanics). savediff compares the
original project.json with the one our editor saves, field by field. Quick tier, 28 games (2.0.7 … 2.10.6):
**every game changes**, 71 field patterns. Most are added defaults an old viewer ignores (`addonJustify`,
`default*`, `viewerConfig`, `numMultipleTimesMinus: 0`, `false` flags dropped). Some can change play on the
game's own viewer:
- requirements rewritten by the load migrations: `reqPoints` 0 → 3 / 1, `operator` "" → "2" (2.4.8, 2.9.22,
  2.10.6 – known-issues #5 runs on every load), an empty `orRequireds` entry added (9 games);
- score flags added: `isNotRecalculateSelf: true` (2.5.8, 2.6.8), `cmpType: 0`;
- groups: a 2.0.7 game loses `rows[].groups[]` membership and gets different `groups[].elements`;
- saved play state reset: `multipleUseVariable` 4 → 0, `forcedActivated`, `activatedFrom` dropped.
**So the compatibility save is needed** (4.4d): for a project that targets an old engine, write the ORIGINAL
file with only the author's edits applied (diff "state after load" → "state at save", patch the raw json),
never the re-normalised project. savediff is the gate for it: it must show only the author's edits.

## Newer-field warning (4.4d, lab open-from-cafe)
Only fields the game's own file uses, or the author changed after opening, count: loading fills in defaults of
newer fields (a 2.7.6 game gets `defaultRowWidth` etc.), those are not the author's use. Live check: Magician
(2.7.6), Perfect Common Sense (2.9.29), Sanctuary of Dusk (2.9.23) – none; DanMachi CYOA (viewer 2.8.10, saved by
editor 2.9.6) – 10 fields from 2.9.0 (`viewerConfig`, loading screen, `smallerScreenPx`) its own viewer ignores.

## Open questions

- Games without a reachable viewer (bare json): ask the user for the source link (decision 2026-12-20),
  else offer the closest upstream build of the stamped version (built repo `wahaha303/ICCPlus`, per tag).
- 1.x (vue-cli) games: same play path works (the proxy is engine-agnostic); saving must keep the 1.x
  shape – our loader upgrades 1.x on load, so a 1.x round trip needs its own check.
- Pipeline-rewritten viewers (12 games, `engine-versions.md`): a broken XHR loader string; the proxy
  can serve `project.json` under the rewritten path too.

## Steps (plan 4.4)

- 4.4a `docs/compat-changelog.md` (done, generated) + this design.
- 4.4b detector (pure TS, unit tests): index.html → viewer bundle → version; cafe link → game address. Done.
- 4.4c play proxy (service worker) + lab flag "open from cafe": load a game by link, play it on its engine.
- 4.4d compatibility save: NEEDED (savediff: our save rewrites requirements/groups of old games); plan:
  patch the original json with the author's edits only. Round trip 36/36 was too weak to show it. Newer-field warning done (lab
  open-from-cafe): `compat/newer-fields.ts` + `compat/field-versions.json` (generated by
  `tools/fieldver/field_versions_json.py` from fieldver's result.json). Remaining: ship the game's own viewer on export.
- 4.4e `quirk(id)` for our own fixes (#5–#8), after plan 2.3/2.4.
- 4.4f bugs to wahaha303 once each has a test (DW sends).
