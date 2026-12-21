# difftest

Differential test: the same `project.json` and the same seeded random play in a reference build
and a candidate build; the observable state is compared after every step. See `docs/testing.md`.

```
source ~/.nvm/nvm.sh && nvm use 24 && npm install          # once, here
node difftest.mjs corpus --from "/data/uploader3/CYOA Harvester/games"   # once: .difftest/corpus.json
node difftest.mjs build baseline-2.11.4 --name baseline-2.11.4           # once: reference viewer + editor
node difftest.mjs run --app viewer --ref baseline-2.11.4 --cand ICCPlus_Viewer/dist --tier quick
node difftest.mjs run --app editor --ref baseline-2.11.4 --cand ICCPlus/dist --tier quick
```
Options: `--tier quick|all`, `--steps 25`, `--jobs 4`, `--seed 1`, `--only <id substring>`,
`--keep` (save full traces even without a diff). Reports: `.difftest/runs/<time>/report.json`,
plus one `<game>.json` per DIFF with both traces.

- `page.mjs` – functions run inside the page (snapshot, clickables, closeDialog, seedRandom).
- Chromium: `DIFFTEST_CHROME` env or the Playwright Chromium at `/data/codex-cache/ms-playwright/chromium-1208`.
- All network outside the build is blocked; `project.json` is served from the corpus file.
- Statuses: `same`, `DIFF`, `noload` (both builds failed to show the game), `crash` (harness error).

## Old formats (`--corpus old`, testing.md 3d)
```
node difftest.mjs corpus-old --from "/data/uploader3/CYOA Harvester/games"   # once: .difftest/corpus-old.json
node difftest.mjs run --corpus old --app viewer --ref baseline-2.11.4 --cand ../../ICCPlus_Viewer/dist --steps 3 --jobs 3
node difftest.mjs run --corpus old --app editor --ref baseline-2.11.4 --cand ../../ICCPlus/dist --steps 3 --jobs 3
```
Corpus: every `project.json` whose version is missing or not 2.x (version also searched at the file
end); `optimized/` copies skipped when the original exists, identical files deduped by hash, > 15 MB
skipped. `family`: `none` (no version, original ICC keys), `1.x` (no version but ICC+ 1.x keys:
`bgm*`, `comp*`, `checkDelete*`, `autoSave*`), `other` (a non-2.x version), `badjson` (does not parse).
Quick tier: 20 games spread over families and sizes. Same run as above (load snapshot, errors,
noload, optional seeded clicks – use `--steps 3` or `--steps 0` for load only). Without `--corpus`
everything uses `corpus.json` as before.

## Creator UI test (`creator.mjs`, testing.md 3b)
```
node creator.mjs run --ref baseline-2.11.4 --cand ../../ICCPlus/dist --tier quick --jobs 3   # ~14 min
node creator.mjs probe --build baseline-2.11.4 --only <id> [--verbose]   # one build, prints the walk
node creator.mjs run … --lists                                           # only the list dialogs, ~4 min
node creator.mjs again --run <run dir>                                   # compare saved traces again
```
Per game, in both builds: open the creator, load the project (Save/Load → file input), export it
("Save to Disk", download caught), then walk the UI. Each step opens one part and snapshots it:
title, every visible control as `kind|label|state` (checkbox on/off, field value, select text,
button text or icon), and its text. Steps: toolbar dialogs (Row List, Features + its 12 entries,
Design + 12, Save/Load + Project Stats + Viewer config, Search, Global Settings × 4 tabs + Custom CSS,
ID list); the row editor of the "richest" row (most kinds of choice panels, from the exported JSON)
with its toolbar dialogs; each accordion panel of the choice cards (Scores, Addons, Requirements,
Groups, Design Groups, Functions and its 4 sub-panels); a selectable addon's Functions / This Addon;
Choice Settings and Requirement. Last: an edit script (new row, row editor, new choice, type row and
choice titles) and a second export. Right after load it also runs "Export Playable Web Package": the zip's
file list (hashed names masked), its project.json, and whether the unpacked package loads as a game. Then
"Export Project with Separate Images": every zip entry with a hash of its bytes (image naming, dedup, content).
Diff = first differing step / exported JSON path.
- `absent` = the step found nothing to open in this game (no addons, no button row…): same in both builds.
- Tooltips and snackbars are dropped from text (timer / mouse noise).
- `--shots` saves a PNG per step into the run folder for eyeballing; pixels are not compared.
- Proven: self-check 27/28 on the quick tier before the tooltip filter (the one diff was a tooltip);
  see testing.md for the mutation check.
- Blind spots: dialogs below the first level of Features (point settings per point type, design
  group private styling), right-click context menus, drag & drop, image upload/cropper, typing
  into most fields (only titles are typed), every choice beyond the walked row.

## Viewer extras (`extras.mjs`, testing.md 3c)
```
node extras.mjs run --ref baseline-2.11.4 --cand ../../ICCPlus_Viewer/dist --tier quick --jobs 3   # ~3 min
node extras.mjs probe --build baseline-2.11.4 --only <id>
```
Standalone viewer: 8 seeded clicks → snapshot → side menu › Save/Load › save slot 1 → Build Form →
backpack dialog → "Download Image" (download caught) → reload → load slot 1 → snapshot. Save times
are masked. Reported: first differing step between builds, and `roundtrip` (state after load vs
before save) per game. `absent` = the game has no point bar / backpack, same in both builds.
