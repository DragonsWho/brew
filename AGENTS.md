# cafeicc – agent guide

Fork of ICC Plus 2 (Interactive CYOA Creator Plus, wahaha303, MIT), working name **cafeicc**.
Goal: a clean, simple editor for new authors on cyoa.cafe, with code agents can work in.

**Current phase: tidy the code without changing behaviour or UI.** Any change that makes a game
play differently, or that changes what the user sees, is a bug in this phase.

## Read first
1. `docs/map.md` – where things are.
2. `docs/refactor-plan.md` – what is being done, in which order, what is done.
3. `docs/testing.md` – how we prove nothing broke. Run it before every commit that touches `src/`.
4. Coordination with the other agent: `.coord/README.md` (not in git; shared live board).

## Layout
- `ICCPlus/` – the editor app (also contains a viewer mode). Vite + Svelte 5 + TS.
- `ICCPlus_Viewer/` – the standalone viewer that ships next to a game's `project.json`.
  Today it is a near-copy of the editor's code (see plan, phase 3).
- `tools/difftest/` – differential tests (reference build vs candidate build on real games).
- `tools/refactor/` – mechanical code moves (`split.mjs` + maps).
- `docs/` – durable knowledge. `.difftest/`, `.coord/` – local, not in git.

## Git
- Branch `upstream`: only wahaha303 releases, one commit per release, tags `upstream-vX.Y.Z`.
  Never commit our work there. Tag `baseline-2.11.4` = upstream + the build fix; the test reference.
- `main`: our line. A second agent works in its own worktree/branch (see `.coord/README.md`).
- Commit small, one idea per commit; message says what moved and that difftest passed.

## Toolchain
- Node 24: `source ~/.nvm/nvm.sh && nvm use 24` (the machine default is 20).
- npm workspaces: run `npm install` at the repo ROOT (one `node_modules/`, one `package-lock.json`,
  `patches/` applied by the root `postinstall`). Never install inside an app folder.
- Build: `npm run build` in `ICCPlus/` (~1.5 min) or `ICCPlus_Viewer/` (~25 s). Output `dist/`.
- Types: `npx svelte-check --tsconfig ./tsconfig.app.json`. Known errors live only in vendored
  `src/lib/custom/` (third-party code copied in); app code must stay at zero.

## Rules
- Format first: any `project.json` that loads today must load the same. Unknown fields are kept.
- Moves before rewrites. A rewrite of logic needs difftest coverage of that logic first.
- Do not fix upstream bugs silently during the tidy phase: log them in `docs/known-issues.md`.
- Code comments: English, short, for agents. No game data or third-party projects in git
  (the corpus stays in `.difftest/`, which is ignored).
