# Known upstream issues

Found while tidying. **Not fixed in the tidy phase** (fixing changes behaviour and would show up
as a difftest diff). Each gets fixed later on purpose, with a test, in its own commit.

| # | Where | What | Found |
|---|---|---|---|
| 1 | both apps | Clean checkout did not build: imports of `@material/*` (SMUI 8) absent from SMUI 9 and the lockfile; `package-lock.json` out of sync with `package.json`. **Fixed** (build only) in `6a57905`/`c0d386b`. | A, 2026-12-20 |
| 2 | viewer `format/load.ts` (`initializeApp`) | `if (typeof kRow.image)` / `kObj.image` / `kAddon.image` – always true; meant `typeof … !== 'undefined'`. Harmless today (the inner checks handle it). | A, 2026-12-20 |
| 3 | `package.json` engines | Dependencies require Node ≥ 24 (color picker), not declared. | A, 2026-12-20 |
| 4 | `ICCPlus/public/local_viewer.zip`, `web_viewer.zip` | The editor offers these prebuilt viewer archives for download; they are binaries from upstream, not built from `ICCPlus_Viewer/`. Our viewer changes would not reach them. Build them from our viewer later (phase 3). **Fixed** in `6cc264d`: built by `tools/build/viewer-zips.mjs` at the end of the viewer build, not in git. | A, 2026-12-20 |
