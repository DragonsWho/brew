# Letter to wahaha303 (ready to send, DW)

Everything below was checked against the 2.11.4 source. Longer notes with minimal project.json files:
`docs/upstream-reports.md`.

---

Hi! While writing tests for a fork of ICC Plus 2 we ran into a few bugs in 2.11.4. Thank you for the great work on it –
here is everything in one place, most important first.

**1. "Selected in Row / Group / All Rows" requirements lose edits after reload.**
Add such a requirement, change Operator or Value, save, load: the first values are back, in the viewer too.
`initializeApp` calls `migrateReq(req, tempApp.appVersion)`, but project files store `version`, so `compareVersion` always
gets its default 1.18.9 and the pre-2.11 migration runs on every load. The `isNotRecalculatable` check (< 2.10.0) reads the
same missing key.
*Fix:* use `tempApp.version` in both places, **and** set `app.version = appVersion` once the project is loaded. Without the
second part autosave and browser slots keep the old version number, so an old project is migrated again on its next load.

**2. The same migration changes the meaning of some old requirements.**
- No `selFromOperators` in the file: 2.10 viewers read that as "at least"; the migration writes operator `'1'` ("more
  than"). It should be `'2'`.
- `selNum: 0` with "at least": 2.10 viewers treat it as "nothing selected" (`!(selNum > n || (selNum === 0 && n > 0))`).
  After the migration it is `>= 0`, always true. `<= 0` keeps the old meaning. We know two published games with it.

**3. Custom requirement and score formulas: `==` never works.**
`@antv/expr` only knows `===` / `!==`. `{point:gold} == 10` throws, the error is caught, and the choice never unlocks
without any message. *Fix:* replace `==` / `!=` before `evaluate` (outside quoted text).

**4. A Word requirement with State "False" behaves like "True".**
In the `else` branch of `checkReq`, `case 'word'` returns `true` when a text matches. It should return `false` there and
`true` when none matches. Also, `case 'or'` in that branch falls through into `case 'gid'` when `orRequireds` is missing.

**5. Discounts.**
- The Minimum Score Cap is lost when another discount applies after it: 10, −15 with cap 0, then +3 shows −2 instead of 3.
  `expDiscount` keeps the uncapped value (`disCal`) and overwrites the capped one.
- "÷ Divide" with value 0 (the default value) gives Infinity. `evaluateNode` already guards against this,
  `calcStackDiscount` does not.

**6. Importing parts of a project (`importData`).**
- Row: the scores of every choice are reset by `clone.isSelectableMultiple`, but `clone` is the row. It should be the
  choice's own flag.
- Choice: inside the addon loop, `const req = clone.requireds[j]` should be `addon.requireds[j]`.
- Addon: `choiceMap.set(addon.id, {choice: choice.addons[i], …})` uses the index inside the imported file. When the choice
  already has addons, this points to a different one; it should be the addon that was just pushed.
