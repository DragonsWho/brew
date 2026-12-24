# CYOA Brew – agent guide

Fork of ICC Plus 2 (Interactive CYOA Creator Plus, wahaha303, MIT), named **CYOA Brew**. Working name `cafeicc`: storage keys, message types and the `cafeicc` field
of saved projects keep it, renaming them would lose what people have.
Goal: a clean, simple editor for new authors on cyoa.cafe, with code agents can work in.

**How a game plays must not change** unless an upstream bug is fixed on purpose (test + `docs/known-issues.md`). The editor's
UI is being rebuilt and simplified (`docs/studio.md`, plan phase 5); what the player sees is not.

## Read first
1. `docs/map.md` – where things are.
2. `docs/refactor-plan.md` – what is being done, in which order, what is done.
3. `docs/testing.md` – how we prove nothing broke. Only after serious changes; a small one needs none (GitHub checks the build on push).
4. Coordination with the other agent: `.coord/README.md` (not in git; shared live board).

## Layout
- `ICCPlus/` – the editor app (also contains a viewer mode). Vite + Svelte 5 + TS.
- `core/` – engine, format, rendering: one copy for both apps (`$core`). Never imports from an app.
- `ICCPlus_Viewer/` – the standalone viewer that ships next to a game's `project.json`: a thin shell over `core/`.
- `tools/difftest/` – differential tests (reference build vs candidate build on real games).
- `tools/refactor/` – mechanical code moves (`split.mjs` + maps).
- `docs/` – durable knowledge. `.difftest/`, `.coord/` – local, not in git.

## Git
- Branch `upstream`: only wahaha303 releases, one commit per release, tags `upstream-vX.Y.Z`.
  Never commit our work there. Tag `baseline-2.11.4` = upstream + the build fix; the test reference.
- `main`: our line. A second agent works in its own worktree/branch (see `.coord/README.md`).
- Commit small, one idea per commit; message says what moved.

## Toolchain
- Node 24: `source ~/.nvm/nvm.sh && nvm use 24` (the machine default is 20).
- npm workspaces: run `npm install` at the repo ROOT (one `node_modules/`, one `package-lock.json`,
  `patches/` applied by the root `postinstall`). Never install inside an app folder.
- Build: `npm run build` in `ICCPlus/` (~1.5 min) or `ICCPlus_Viewer/` (~25 s). Output `dist/`.
- Types: `npx svelte-check --tsconfig ./tsconfig.app.json`. Known errors live only in vendored
  `src/lib/custom/` (third-party code copied in); app code must stay at zero.

## Rules
- Rows, choices, addons: add, move, rename, remove only through `store/editor/objects.ts`; never write to `choiceMap` /
  `rowMap` or `index` in a component.
- Unused code fails the type check (`noUnusedLocals`).
- Texts of the editor: English in the source, other languages in `src/lib/words` (`docs/studio.md`, Languages). In scripts wrap them with `t()`.
- Format first: any `project.json` that loads today must load the same. Unknown fields are kept.
- Moves before rewrites. A rewrite of logic needs difftest coverage of that logic first.
- Do not fix upstream bugs silently: test + a line in `docs/known-issues.md`.
- Everything in git is in English: code, comments, docs, interface texts, commit messages, branch names. Other languages only as data the
  code needs (test samples, detecting the script of a game).
- Code comments: short, for agents. No game data or third-party projects in git
  (the corpus stays in `.difftest/`, which is ignored).
