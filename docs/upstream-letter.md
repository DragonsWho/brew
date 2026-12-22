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
- Ids: when an imported id is taken, `idMaps.set(newId, oldId)` is read as `idMaps.get(oldId)`, so requirements and
  functions inside the imported row or choice keep pointing at the originals. `remapIdList` also drops `/ON#`.

**7. Opening a row for editing rewrites its texts.**
Tiptap normalises the HTML and the result is written back without any edit: `<br>` and empty paragraphs change, a plain
`Choice` becomes `<p>Choice</p>`. Open a row, close it, save, compare the files. *Fix:* write back only when the document
differs from the one that was parsed.

**8. A broken sound effect stops the whole project from loading.**
`loadSfx` throws when `decodeAudioData` fails and `initializeApp` never finishes. *Fix:* catch it per sound.

**9. "Change template / width / colour" effects keep the old start value.**
After the effect ends, `defaultTemplate`, `defaultWidth`, `defaultBgColor` and the others stay. When the author later picks
another template or colour, Clear Selected brings the old one back. *Fix:* delete them when the last effect ends.
Next to it: the point bar's text colour is restored from the default ICON colour.

**10. Copying and deleting rows and choices.**
- Paste on a choice (right click): the new choice goes before it, but `choiceMap` gets `row.objects[num + 1]`, the old one.
- Row settings, "copy choices to another row": the addons keep their ids, so each id exists twice.
- Deleting a row leaves its selectable addons in `choiceMap`; cloning a multi-select choice keeps its counter.
- Defaults, "Id to title": groups, requirements and functions keep the old ids, so the game breaks.

**11. Multi-use choices.**
- `selectedOneMoreL`: a choice that activates random choices is restored wrong from a build code; from its second use on, a
  use gets the choices drawn by the next uses as well (the end of the slice counts the start twice).
- `updateCount`: inside `for (let k…)` over `score.discounts` it reads `score.discounts[j]` (the number of the use). With more
  uses than discounts: "Cannot read properties of undefined (reading 'id')", and the click stops halfway.

**12. Choices that select each other hang the tab.**
A row that allows one choice, with a choice that activates its neighbour and its own selectable addon: one click and the page
is frozen. We stop a chain after 10 000 selections without a pause and show a message; the longest chain we have seen in a
real game is 272.

**13. "Multiply / Divide / Set point type" on several choices.**
- `undoModifiedSum` and `simulateModifiedSum` read `mdChoice.startingSumAtMultiply[i]` of every later choice, where `i` is the
  position in the list of the choice being deselected. Choice A multiplies points X and Y, choice B only Y: select A, select
  B, deselect A → "Cannot read properties of undefined (reading 'value')". With lists of equal length but different points the
  wrong numbers are used. *Fix:* look the point type up by its id.
- A choice that multiplies and divides the same point type undoes both twice.
- Deselecting "Set" restores the sum from before it and loses everything bought in between; deselecting that purchase then
  gives free points.
- Division by zero: the check reads `dividedWithThis`, the field is `divideWithThis`.
- "Clear Selected" removes the multiply and divide marks but not `setPointtypeIsOnCheck`.

**14. Several discounts on one score.**
- `deselectDiscount`: when some discounts are still active and the best non-stackable one is not better, `disVal` stays
  `score.value`: the full price is charged. Two stackable −3 and one non-stackable −1 on a price of 20: select all, deselect
  one −3 → 20 instead of 17. *Fix:* start from `actVal` in the `actNum.length > 0` branch.
- `selectDiscount`: `score.discounts[j].state = INACTIVE` should be `score.discounts[actNum[j]]`.
- `fillDiscount`: after the non-stackable one wins, `disVal = actVal` should be `nonStackVal`.

**15. Viewer, Settings.**
- Closing the dialog writes every value to localStorage `settings`, and `initializeApp` lays them over the next game. Many games
  on one site (GitHub Pages, neocities, a catalogue) share localStorage, so opening Settings in one game changes the look of
  all others. *Fix:* store only what the reader has changed.
- `app.allowDeselect`, `app.isSingleFile` and `app.backPackWidth` do not exist (they live in `viewerSettings` and
  `app.styling`), so these three are never remembered.

**16. Filters and addon design** (`ViewObject`, `ViewAddon`).
- `sepia(${filterStyle.selFilterGray}%)`: Sepia uses the value of Gray, in all six places.
- Addon image with its own design: `height: ${imgHeight}px` lacks the `;`, the browser drops the height and the border radius
  after it. The project's value is read from `objectImageStyle` instead of `addonImageStyle`.
- Addon background image: `isObjectBackgroundRepeat` / `isObjectBackgroundFitIn` are read instead of `isAddonBackground…`, so
  "Does it repeat?" and "Does it fit in?" do nothing.

**17. Not taken back.**
- `deselectActivateOther`, random activation by a choice that is not multi-use: `activatedRandom` holds `id/ON#2` and is looked up
  in `choiceMap` without splitting, so the uses given to a drawn multi-use choice stay forever. After a loaded build the items
  are `id/RON#2`.
- `cleanActivated`: rows lose `templateStack` / `widthStack`, but keep the changed template and width. For choices
  `defaultTemplate` / `defaultWidth` stay in the project, and a later "clear" undoes a value the author has set since.

**18. `deselectDiscount`, limited discount used several times.** The list of indexes to remove is filled once per score, so a choice with two
scores removes two entries of `appliedDisChoices` per place, the second one belonging to another choice. That choice keeps its
discount although the limit is exceeded. *Fix:* a set of indexes.

**19. `checkRequirements`, type `gid`.** A global requirement that needs itself (A needs B, B needs A) recurses until the stack
overflows, and no choice that uses it can be shown. *Fix:* keep the ids being checked; one that comes up again is not met.

**20. Editor, deleting a group of a choice.** `deleteGroup` in EditObject and EditAddon removes the row's id from `group.rowElements`,
though `row.groups` still has the group. The group misses the row until the project is loaded again. *Fix:* touch only `elements`.

**21. Editor, menu of the "Group" and "Design Group" buttons.** `groupContext` / `dGroupContext` do not set `importType` and `parent`, so Import
adds the file to the object of the previous menu. *Fix:* reset both, and hide Export / Import there.

**22. Project as a zip.** `imageSeparation` names the `bgImage` files of backpack choices `R1C1_Change`, like those of the page: with both
present one image is lost. `replaceImages` does not know `barBackgroundImage`, `backpackBgImage`, `image` / `negativeImage` of points.
The last `.json` of the archive is taken for the project. *Fix:* `BR1C1_Change`; prefer `project.json`; add the missing fields.

**23. Save slots.** `initBuildSaves` / `initStoreSaves`: a key like `/game/slot-0` starts with `/`, the index becomes `NaN` and the handler throws,
so on a site with a game in the root and another in a folder the remaining slots look empty (and get overwritten).
`cyoaPlusDB` can be made without `cyoaStore` when only builds were migrated; the editor then never saves. In the migration
`item.title` should be `item.value.title`, and the old database is deleted before its slots are written. More than 99 old builds
throw as well. `setOldSave` puts a `$state` proxy, which cannot be cloned, so the ICC Plus 1 auto save is lost.
*Fix:* accept only `slot-N` / `autoSave` after the path, add missing stores with a version bump, write first and delete then.

**24. Image dialog.** `processNextImage` has no `onerror`: after one image that cannot be loaded `isProcessing` stays true and nothing is
compressed until the dialog is opened again. `autoCompressFlag` is set only by a click, so a dropped file is never compressed.

**25. Texts that reach the page unchecked.** Some `{@html}` and `innerHTML` places miss `DOMPurify.sanitize`. *Send the list of places by mail
first, not in public.* *Fix:* one helper for all of them (`core/store/text/html.ts`).
