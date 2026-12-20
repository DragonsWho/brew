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
