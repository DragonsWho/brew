# Bug reports for upstream ICC Plus 2 (wahaha303)

We found these while writing unit tests for cafeicc, a fork of ICC Plus 2
(github.com/wahaha303/ICC-Plus-Svelte). All are fixed in cafeicc since 2026-12-22. The letter DW sends is
`docs/upstream-letter.md`; this file keeps the details. Function
names are the ones in the upstream store. In the snippets, field values not shown are the
editor defaults.

---

## #5 – Edits to "Selected in Row / Group / All Rows" requirements are lost after save + reload

**Affected version:** 2.11.4. Present since 2.11.0 (the requirement rework, where the
"migrate requirements from before 2.11" step was added).

**What happens:** An author adds a "Selected in Row" comparison requirement, then changes its
Operator and Value in the editor, saves the project and loads it again. The requirement goes
back to the Operator and Value it had when it was created. The player then sees the old
condition.
**Expected:** The saved Operator and Value are kept.

**Steps to reproduce (editor):**
1. Make a row R1 with a choice C1. Open the requirements of C1.
2. Under "Comparison Requirement" pick Source "Selected in Row", Operator "≥ More or equal",
   Target "Number", and click "Add Comparison Requirement". Pick R1 as the row.
3. Edit the new requirement: set Operator to "≤ Less or equal" and Value to 3.
4. Save the project (project.json) and load it again.
5. The requirement now shows "≥ More or equal" and 1 again.
   The same happens with "Selected in Group" and "Selected in All Rows".

**Minimal project.json (the relevant part):**
```json
{
  "version": "2.11.4",
  "rows": [{ "id": "r1", "objects": [{ "id": "c1", "requireds": [{
    "required": true, "type": "selFromRows", "selRows": ["r1"], "cmpType": "number",
    "reqPoints": 3, "operator": "4",
    "selNum": 1, "selFromOperators": "1",
    "more": [], "requireds": [], "orRequired": [], "orRequireds": []
  }]}]}]
}
```
After loading, the requirement has `reqPoints: 1, operator: "2"`.

**Where:** `initializeApp` in the store calls `migrateReq(req, tempApp.appVersion)`. Project
files store their version as `version` and have no `appVersion`. So `compareVersion` falls back
to its default `'1.18.9'`, and the pre-2.11 migration runs on every load. For selFrom*
requirements it overwrites `reqPoints` with `selNum` and `operator` with the mapped
`selFromOperators`. The creator writes `selNum` / `selFromOperators` only at creation, so they
are stale. The `isNotRecalculatable` → `isNotRecalculateSelf` check (`< 2.10.0`) in the same
function reads `tempApp.appVersion` too and has the same problem.

**Suggested fix:** Read `tempApp.version` in both places and set `app.version = appVersion` after loading.
The gate alone is not enough: autosave and browser slots store `app` with the old version, so an old project would be
migrated again on its next load.

---

## #6 – Requirements with State "False" behave wrongly (Word, Or, comparisons)

**Affected version:** 2.11.4 (the requirement rework, since 2.11.0). We found this by reading the
code and pinned it in tests. We have not seen it in a real game yet, so some of it may be
intended.

**What happens / expected:**
- (a) **Word, State False:** this should mean "the word is NOT one of these texts". Instead it is
  met when the word IS one of them, exactly like State True.
- (b) **Or Requirement, State False, with no inner requirements:** it does not return a result of
  its own. It falls through to the Global Requirement check, which looks up the Or requirement's
  empty id and returns false. It works by accident. Any change to the code below it would change it.
- (c) **Point Type / Choice Selection / Selected in … comparisons with required unticked**
  (possible via the per-requirement toggle or by editing project.json) are never met. A negated
  comparison would be expected to mean "the comparison is false".

**Steps to reproduce (a) in the editor:**
1. Features → Words: create a word W1, Word Text "elf".
2. On a choice C1 add a "True/False Requirement": Target "Word", State "False", then
   "Add True/False Requirement". Select W1 and enter the text "elf".
3. Open the viewer. C1 is selectable, even though W1 is "elf" and the requirement says it must not be.

**Minimal project.json (the relevant part):**
```json
{ "id": "c1", "requireds": [{
  "required": false, "type": "word", "reqId": "w1",
  "orRequired": [{ "req": "elf" }],
  "more": [], "requireds": [], "orRequireds": []
}]}
```
with word `w1` whose current text is `"elf"` → the requirement is met (it should not be).

**Where:** function `checkReq` in the store, in the `else` branch (`req.required` false):
- `case 'word'` returns `true` when a text matches. It should return `false` there, and `true`
  when nothing matches.
- `case 'or'` has its `return` inside `if (req.orRequireds)`, with no `break` after it, so an
  undefined list falls into `case 'gid'`.
- The `else` branch has no case for `points` / `pointCompare` / `choice` / `selFrom*`, so they
  reach the final `return false`.

**Suggested fix:** In the False branch, make `word` return true only when nothing matches. End
`or` with an explicit `return true` (or `break`). Then decide whether a negated comparison
should be the inverse of the True result, or should not be offered at all.

---

## #7a – "Minimum Score Cap" of a discount is lost when a second discount applies after it

**Affected version:** 2.11.4. The cap logic is older (2.9.x has "Fixed issue where low limit was
applied even when not set while using discount feature"). We have not found which version
introduced this behaviour.

**What happens:** A score has value 10. Discount A, with the Minimum Score Cap on, brings it below
the cap and it is held at the cap. Discount B then applies to the same score. B is computed from
the value before the cap, so the cap disappears.
Example: 10 → A (Discount Value 15, cap 0) → shown 0 → B (Discount Value 3, the opposite
direction) → final −2. Expected: 0 + 3 = 3, or at least never below A's cap.

**Steps to reproduce (editor):**
1. Make a point type and a choice T whose score costs 10 of it.
2. Choice A: tick "Discount Other Choices", choose T under "Choices to apply discount", pick the
   Operator that lowers the cost, Discount Value 15. Tick "Enable Minimum Score Cap" with
   Score Cap 0.
3. Choice B: tick "Discount Other Choices" on T with the opposite Operator, Discount Value 3, no cap.
4. In the viewer select A, then B. T's score shows −2 (it should be 3).

**Minimal project.json (the relevant part; operator codes as stored, "1" lowers the score value,
"2" raises it):**
```json
{ "id": "a", "discountOther": true, "isDisChoices": true, "discountChoices": ["t"],
  "discountOperator": "1", "discountValue": 15,
  "discountLowLimitIsOn": true, "discountLowLimit": 0 }
{ "id": "b", "discountOther": true, "isDisChoices": true, "discountChoices": ["t"],
  "discountOperator": "2", "discountValue": 3 }
{ "id": "t", "scores": [{ "id": "s", "value": 10 }] }
```

**Where:** function `expDiscount` in the store. It keeps two values: `disCal` (running, never
capped) and `disVal` (capped). Each active discount is applied to `disCal`, and then
`disVal = disCal` overwrites the capped value. So only the cap of the last active discount
counts. The stacking loops in `selectDiscount` / `deselectDiscount` clamp the running value
instead, so the two code paths do not agree.

**Suggested fix:** Apply the cap to the running value
(`disCal = Math.max(disCal, lowLimit)`), as the other discount paths do.

---

## #7b – A "÷ Divide" discount with Discount Value 0 makes the score Infinity

**Affected version:** 2.11.4 (divide is one of the discount operators; we have not checked when
it was added).

**What happens:** A discount with Operator "÷ Divide" and Discount Value 0 (the default value when
the discount is switched on) turns the target's score into Infinity (or NaN for 0 ÷ 0). That
breaks the point totals. Requirement formulas already guard ÷0 (they keep the left value);
discounts do not.

**Steps to reproduce:** Choice A: tick "Discount Other Choices", choose a target choice, Operator
"÷ Divide", leave Discount Value at 0. Select A in the viewer. The target's score and the point
bar go wrong (Infinity).

**Minimal project.json:**
```json
{ "id": "a", "discountOther": true, "isDisChoices": true, "discountChoices": ["t"],
  "discountOperator": "4", "discountValue": 0 }
```

**Where:** function `calcStackDiscount` in the store, `case '4': return scoreVal / value;` with no
zero check. In `evaluateNode` (requirements), `'4'` / `'5'` do have a guard.

**Suggested fix:** Return `scoreVal` unchanged when `value === 0`, as `evaluateNode` does. The
editor could also warn about a 0 divisor.

---

## #8 – Custom requirement with `==` is silently always false

**Affected version:** 2.11.4 (Custom Requirement came with the 2.11.0 rework).

**What happens:** An author writes a custom requirement such as `{point:gold} == 10`, as most
people would. The expression library (`@antv/expr`) only knows `===`. The parse error is
caught, logged with `console.warn`, and the requirement counts as false. The choice never
unlocks and the author gets no error in the editor.
**Expected:** `==` works, or the editor shows that the formula is invalid.

**Steps to reproduce (editor):**
1. Make a point type with id `gold` and starting value 10.
2. On a choice, "Add Custom Requirement" with the formula `{point:gold} == 10`.
3. In the viewer the choice stays locked. With `{point:gold} === 10` it unlocks.

**Minimal project.json (the relevant part):**
```json
{ "id": "c1", "requireds": [{ "required": true, "type": "custom",
  "reqId": "{point:gold} == 10",
  "more": [], "requireds": [], "orRequired": [], "orRequireds": [] }]}
```

**Where:** function `checkReq` in the store, `case 'custom'`. After substituting the
`{type:id}` placeholders it calls `evaluate(expression)` inside a `try`, and the `catch` returns
false. The same applies to custom point formulas evaluated with `@antv/expr`.

**Suggested fix:** Rewrite `==` / `!=` to `===` / `!==` before calling `evaluate`, or check the
formula when it is edited and show the error next to the field.
