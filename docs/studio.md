# Brew's own interface ("Studio")

This is what the editor opens with. `?classic` opens the interface of ICC Plus 2: the tests against ICC Plus 2 use it, and it is the one
switch that is left (`lab/studio.ts`). The lab with its flags is gone since 2026-12-24: what was proposed there is either plain Brew
or deleted, so the names of flags below are history. A new proposal: a branch, not a flag.

## What to try

1. Choose Try the demo, take the forest path, then download JSON from the left tab.
   The example uses ordinary rows and choices. A blank row never adds sample text.
2. Edit the row. Change Allowed Choices, add a third choice, then open Advanced on just
   that choice. Lab → Show advanced settings reveals row fields, choice fields and uncommon
   functions across the project. Special row types keep their full controls.
3. Search Features for “sound”. Find a choice function by searching its label even when
   the common filter is on. Switch between Original and Studio without reloading.
4. Compare a long project using the outline and the full Row list. Alternate Menu keeps
   the existing top toolbar instead of the new sidebar.
5. Move the pointer to the left edge or tap the tab. Preview game
   renders player rows without changing which rows are open for editing. Press Escape
   to return. Choices made during preview remain selected until cleared.
6. The editor is dark until its author switches the theme, at home or in the menu. Light uses a grey desk and cool grey headers.
   Dark uses charcoal surfaces and a red accent. New Studio projects start with a grey background.
   Switching editor themes leaves the game colours alone.
7. Rename a row in its header. Aa toggles formatting for one field. The arrow folds
   the row locally. Row IDs stay stable across title changes. The middle note is saved
   as `editorNote` in JSON, visible to anyone with the file. Debug Title stays in
   Row settings because the player can use it as a fallback for an empty title.
8. Change Template, Choices per row and Allowed Choices above the text. Zero means
   unlimited selections. Use the buttons below the text to add or organise cards.
   The far-right button in the header folds the row without opening the side menu.
9. Use + on a choice to insert after it. Clone still duplicates it. New choice
   under the row text appends to the row and works when it has no choices.
10. The Requirements count toggles the summary list. The adjacent + opens the
    creation dialog, even when the list is closed. Only one rule editor opens at once.
11. The row header and editing form are limited to 1280 px. The cards and player
    preview keep the project's layout.

12. The right palette replaces the permanent row insertion strips. Choose Insert row
    to reveal broad targets above, between and below rows. Click Insert choice to reveal wide insertion areas, or drag
    the tool to a card. An empty row in edit mode accepts the first choice anywhere.
    Escape cancels. Game preview hides the palette.
13. Copy a requirement, open Clipboard and drag the entry to a card or row in edit mode.
    Clicking the entry and then the destination also works. Each paste makes an independent
    copy. The palette shares the existing clipboard, including its copied row slot.
    With `shelf` the button is the shelf (58).
14. Row settings expands layout, behaviour, sorting, copying, groups and private styling
    in place. In the requirements list, expand a comparison to see its fields side by side.

15. Drag a card by the six dots or click the handle and then a destination.
    A selected choice or one with a selected addon stays in its row until deselected.
    Moving keeps the existing IDs, groups, scores and requirements. While holding a
    card or tool, use the wheel or pause near the top or bottom to scroll. The small
    labels mark the destination while the whole gap remains clickable.

16. Use the same six-dot handle on a row header to move the entire section.
    Folded rows stay folded. A brief arrival animation marks the new position.
    System reduced-motion preferences disable the motion and highlight.

17. Double-click the title or text of a card in a closed row and type. Enter goes from the title to the text, Escape ends.
    One click selects the card, also on its text; the click that ends writing does nothing else. The wrench stays for everything else. A text whose HTML
    the check would change is left to the wrench.
18. Drag points from the point bar, or the tag from the palette, onto a card and type the amount. `-4` takes, `+4` gives,
    a bare number keeps the direction. Double-click a price on a card to change the amount, the direction or the points.
    Random and calculated scores open the form; a selected choice must be deselected first.
19. Double-click points on the bar for their everyday settings; "All settings" opens the rest, colors included. + adds a
    point type. The name is what the bar shows; the line under it is the text of a price on a card (ICC's default score
    text). Prices whose words were not changed by hand follow both. A price hidden from the player
    stays on the author's card with a crossed eye, or waits in the pocket of the card (a badge level with the prices).
    The point type decides (`editorHiddenOnCards`); dragging moves one price of one card (`editorHidden` of the score). Deleting used points asks once
    and takes their prices along. Points the player does not see are dimmed; those taken off the author's bar
    (`editorHidden` in JSON) wait in the pocket at its end. Features → Points keeps the list with slots for big games.
20. Folded rows show their picture and the number of choices. "Row 3" stands only where a row has no title.
21. A new game gets readable ids: `nameIds` (`store/editor/readable-ids.ts`) names rows and choices after their titles when
    the project file is saved, once and for good (`editorReadableIds` in JSON). Older games: IDs & titles → Make ids readable.
22. The key on a card, a price or a row heading opens "… can be taken when": click choices on the page into Needs, Any of or
    Not with; a ban is set on both choices. Points on the bar can be clicked too. The gear shows the same as text
    (`store/editor/rule-text.ts` has the grammar), where everything the engine knows can be written and what cannot stays
    untouched; Classic form leads to the old fields. In 146 real games 95 % of the lists need only the first view.
23. The brush opens paint mode: click a title, a price, a card, a heading, the page or the bar and change it for all cards, for
    the row or for that card (`store/editor/paint.svelte.ts`; a row or card gets its own copy of a design part when it is first
    needed). Without a selection: the palette of the
    game (`store/editor/palette.ts`: a main color, a harmony, a mood, eight roles; the other color fields follow from them; problems are told with
    a fix). Behind buttons: 20 ready looks (`lab/looks.ts`; `looks.test.ts` checks that every text can be read) and a task for the
    user's own AI with a field for its answer (`store/editor/agent.ts`; nothing is sent from here). A look
    keeps the author's pictures, widths and rules (hidden when taken…). Undo goes back step by step, also after Done.
24. Pictures on the page: drag their edges and the edges of the heading (`PictureTools.svelte`), drop a file on a card or a heading,
    Fit or a double click opens the picture in its frame (`PictureFrame.svelte`, `store/editor/crop.ts`): move, size, turn, shape,
    the same shape for all cards of the row. The cut replaces the picture, so every viewer shows the same.
25. New project: pick a look, then the page itself – a heading and three empty cards that show where to write (`InPlaceText.svelte`,
    ghosts) – not a form. The round + under a row adds a card; one from the toolbar can be
    dropped anywhere in a row, open for editing or not (`PlacementTargets.svelte`), and its title is written at once. Try the demo builds a cheat sheet (`lab/demo.ts`): small cards that say
    what they do and do it, a line under each heading says where that is set; Examples in the menu opens it in a tab of its own. What is copied in one tab can be inserted in another
    (`store/editor/shared-clip.ts`): points and words come along, requirements that name choices of the other game are left out.
26. Mark cards on the toolbar (`store/editor/stamps.ts`; what a group does and who names it: `GroupSettings`, `store/editor/groups.ts`): several times, only a text, groups – dragged onto a card or clicked onto
    many. A ready look can be dragged from the paint panel onto one card or row.
27. The scroll bar has the rows on it in colors (`ScrollMap.svelte`); not on touch screens.

## Design decisions

- Keep the classic sequence of add, list, features, design and save. Labels remove the
  need to hover. The outline uses debug titles first so authors can distinguish similar
  rows without changing player-facing text.
- Start with one decision the author can test immediately. A sample is opt-in because
  importing a project and starting from scratch should both leave the author's data alone.
- Put advanced controls next to their object. Frequency guides the existing Functions
  filter, not removal. Keep enabled functions discoverable and retain hidden values.
- Download JSON uses the same serializer as Save to Disk. Browser slots stay in Save / Load.
  A future cafe account integration should distinguish private drafts from publishing,
  show the saved revision and handle conflicting edits before replacing a draft.

## Languages

While working write only the English texts. The other languages are brought up to date now and then, all at once, by Sonnet (`fill`), not with each change (the author's word).
English is what everybody gets until they choose; the list goes Korean, Chinese, Spanish, German, French, Russian, Portuguese, Hindi, Japanese. One without a file yet is not in it.

The source is plain English, and English texts are the keys. `tools/words/plugin.mjs` runs before the Svelte compiler and looks up every text in the markup of
`creator/lab` (and of `CreatorMain`, `AppRow`, `AppObject`): texts with their `{values}` as one sentence, and `title`, `placeholder`, `label`, `aria-label`, `data-hint`.
Nothing has to be written for that. What markup gets from a table or a script is wrapped by hand: `t(field.name)`, `showSnack(t('Kept.'))`, `many(n, 'card', 'cards')`
(`store/editor/words.svelte.ts`). `translate="no"` leaves an element alone.

- `src/lib/words/<id>.json` – English text → translation, loaded only when chosen. A missing one is shown in English.
- `node tools/words/words.mjs` says what each language misses; `… fill ko ja` lets Claude translate the missing ones and drops the old ones; a new language is a line in
  `LANGUAGES` and in `NAMES`. Look a changed file over before the commit.
- `… pseudo` and `localStorage['brew-language'] = 'xx'`: a text without ⟦ ⟧ on the page is not translated yet.
- Find elements by a class or a data attribute, never by `aria-label`: it is translated.
- Not translated: what goes into the game (`Cost:`, `Required:` and the other defaults), texts for an AI, the rule language, the old windows, the notes of the lab (only
  Russian has them).

## Local regression test

Run the editor locally, then run
`DIFFTEST_CHROME=/usr/bin/chromium node tools/difftest/studio.mjs http://localhost:8192/`.
The test uses a fresh browser context and a generated example. It needs no catalog data.
28. No bars between rows (`page-tools`). `RowTools.svelte` lies on the upper border of the row, a little right of its title (the first row has some room above it in the editor), `CardTools.svelte` on the
    corner of a card: at rest the grip, the key if something is needed, the note. The pencil opens a small window with the everyday
    settings (`RowPanel`, `CardPanel` in `SidePanel`), its last button `FormDrawer.svelte`: the old forms at the side of the page.
    A collapsed row (`FoldedRow.svelte`) is its title in the letters of the game and the row in small: as many cards a line, their
    pictures (`thumbs.ts`), lines where they have a title and a text; dashed: it waits for a requirement. A click on a card leads to it.
    An empty heading holds its place with a hint until something is written on the cards of the row; then it is as the player sees it, and the
    pencil of the row offers + Title and + Text.
    `PictureButtons.svelte`: a file for a card or a row goes into the frame on the page, and so does a copied picture (Ctrl+V: the card or row whose
    window is open, else the one under the mouse). The old window for pictures is in All settings only. No links to other sites are made (the author's
    word); those of an opened game are copied into it from the tab Check (`store/editor/bring-home.ts`).
    `layers.ts`: what a loose card overlaps (cards and headings, in any row), the lowest first; one step always passes one card. Rows lie as wholes (`editorLift`).
    `RightClick.svelte`: the right click on a card or a row opens the same window as its pencil, on the empty page a menu (new row, paste); with
    Shift, or where one writes, it is the menu of the browser.
    A click shows a waiting row to the author only (`open` of `core/viewer/AppRow`, never set by the viewer).
29. The palette keeps how it was made in the project (`editorPalette`), so the panel opens as it was left. One color is chosen in
    `ColorPick.svelte`: hues of the palette, each large; hatched where a text could not be read; All colors for the rest.
30. Fonts live in the project (`store/editor/fonts.ts`): a Google font becomes a `data:` style sheet in `customFonts`, which every viewer
    loads. Only the scripts the texts use; `tidyFonts` before saving adds new ones and drops fonts nobody uses. Fonts an older game
    links to are left as they are.
31. The frame of a picture also says where it stands and how wide picture and text are (`picture-size.ts`); a file dropped while it is
    open takes the place of the picture. Cancel goes back to the step before (`undoTo`), Done is one step (`joinSteps`).
    ICC leaves out the free sides of a heading without a title: widths set there use no sides, so a title written later moves nothing.
32. A blank game has the look `PLAIN`: six cards a row, borders, the tone of the editor; it follows the theme until someone colors it.
33. Requirements in groups: a chip dragged onto another makes "any of", a list says any / all / at least / at most / none
    (`modeOf` in `store/editor/requirements.ts`: the engine has only `required` and `orNum`), "only if…" is a condition of a condition.
    The card reads "Required: A or B": `customText` written by us (`editorText`), again before every save because titles change;
    not if the author has set own words in Defaults. New requirements are written on the card unless the game hides some (`isWritten`).
34. A click on a closed card says why (`WhyClosed.svelte`, `store/editor/why.ts`): each condition with what is true now, too few
    points, a full row. Only on the page of the author.
35. Features is a panel (`features-panel`, `GamePanel.svelte` in `SideDrawer.svelte`): short lists changed in place
    (`store/editor/lists.ts`), each with its uses. A word in [brackets] takes the texts along when it is renamed. A shared requirement
    uses the panel of the key (`isShared`), and stands there as "+ Shared". Categories, defaults, design groups: the old windows.
36. Design in the menu is the brush (`design-in-paint`): spacing and "Same height" on the clicked card or page; the twelve old dialogs
    under "Every detail".
37. Save / Load is a panel (`save-window`, `SaveWindow.svelte`). Drafts (`store/editor/drafts.svelte.ts`) keep themselves: one a game
    (`app.editorGameId`; a game with its own engine by its address, so its file gets nothing new); its earlier states are versions
    ([history.md](history.md)). Written a minute after a change, five for games over 8 MB, on leaving the page and by Ctrl+S; the open game is kept before
    another one takes its place; the demo only when asked. `Place` is the interface a server would implement.
    The name of a game is `viewerConfig.title`, one field in three places (`GameName.svelte`: settings, saves, loading screen); without it the first heading. The note beside it
    (`app.editorGameNote`) tells saves of one game apart; players do not get it, the account gets both as one name (`fullName`). "Save a separate copy" (`putAside`) makes another draft and the work goes
    on in the open one, which is the published one. A game opened from the list leaves the panel there; one that was only looked at is not saved again, so the list does not move.
    An earlier state opens as a copy with the note "as of …" and becomes a draft only when it is changed (`drafts.passing`). The open game can be deleted, then nothing is open.
    Each draft has a small first picture (`small-picture.ts`), made after the save, never waited for.
38. Lighter pictures (`store/editor/lighten.ts`, `lighten.worker.ts`): only the copy given to players. Width = 1.5 × the place on a 1920
    page, at least 640; patterns keep their size; GIF, animated WebP / PNG, SVG and AVIF stay; so does a picture that would not get 10 %
    lighter. AVIF is made by libavif as wasm (`@jsquash/avif`, Apache-2.0, 3.5 MB, loaded on use): no browser writes it.
    Measured: 573 pictures, 32 → 11 MB in 22 s.
39. `store/editor/check-game.ts` lists what to look at before publishing. Tried on 146 real games: 7 cards "never", all real mistakes.
    A requirement is asked only at the click, so "not itself" (a button that hides) and bans of other cards are not errors.
40. Drafts in the account of cyoa.cafe (`store/editor/account.svelte.ts`, `pack.ts`; server: site repo, `cyoa_projects.go`). Shown only on
    `*.cyoa.cafe`, or on this computer with `&site=http://127.0.0.1:…`. A popup of the site gives a key for the drafts alone. Each kept draft
    is sent on: pictures lightened, then every picture and sound once by its hash, the project gzipped with `pic:<hash>:<type>` in their
    place. A save names the state it was made from; if the account has another one, the author picks: open it, or go on as a copy.
    A page that closed too early is caught up by the next one (`sendAll`). Games with their own engine stay in the browser.
    Measured, 573 pictures: first save 20 s (AVIF), next 0.6 s, opening 0.9 s against a local server.
    On the site: `brew.cyoa.cafe` is GitHub Pages of this repo, a push to `main` publishes it. Spare way: `tools/pack-hosting.mjs`, an archive for the hosting.
41. Publishing on cyoa.cafe (`store/editor/publish.svelte.ts`; site repo, `PublishFromEditor.tsx`), shown where the account is. The editor
    packs the game and hands the file to a window of the site; that window, logged in as the author, shows title and address and uploads to
    the author's subdomain by the ordinary hosting routes, then offers a catalog card. No key of the editor can publish: a project opened
    here may carry a script. The hosted game is remembered per game in this browser; elsewhere the site guesses it by the address.
42. Frames and effects (`store/editor/skin.ts`, `skin-read.ts`, `game-css.ts`; `lab/Skins.svelte`, `skins.ts`): Design → Frames and effects.
    A skin is data in `app.editorSkin` (pieces, or a frame in nine parts, ornaments, texture, effects, colors of lines), compiled into CSS of the game between
    two marks at the head of `customCSS`; the author's own CSS below stays. Any ICC Plus 2 viewer shows it. The border is 1 px and only the
    image is wide, or low cards would grow. Colors in the SVG are names in braces, so one drawing serves all states and palettes.
    What comes from outside goes through `readSvg` / `readCss`: no scripts, links, `fixed`, selectors outside the game.
    Built of pieces (`pieces.ts`, `stickers.ts`, `lab/Pieces.svelte`): lines that follow the shape of the card, stickers, a sprinkle, a
    pattern. The ready ones are such sets too; a drawing from outside stands beside.
    Samples in the panel must not have the class `choice`, or the skin of the game is drawn on them. Moving stickers move only on the card
    under the mouse and on taken ones.
43. Ask your AI (`store/editor/agent.ts`, `lab/AskAgent.svelte`, `LookSheet.svelte`): a text to copy, an answer to paste, a picture of cards in
    every state to show back, "what should it change". The AI turns settings, never code. Slips it cannot see are found here: weak contrast,
    lines of a frame that break at a corner (`brokenSeams`). Checked with an outside model: first answer usable, second round mended its corners.
44. Cards and pictures anywhere (`store/editor/free.ts`; `lab/LooseCards.svelte`, `LoosePanel.svelte`, `loose.svelte.ts`): pencil on a card →
    Place it anywhere; pencil on a row → + Picture. For the rules the card stays in its row; the place (`choice.editorFree`, percents of the
    row's width) becomes CSS. A picture is a card without frame that cannot be taken; with a requirement it comes and goes. On phones cards
    are a list again, pictures are hidden unless told otherwise. Motion of one's own: steps of a keyframe animation, by hand (`motionTask` asks an AI for them, not shown now).
45. Frames, second round. The lines are one SVG without a size, laid out in px and percents (`linesSvg`): a repeated `border-image` left
    hairlines between its tiles on wide cards, drawn by a graphics card at some widths only. It is scaled as a whole by `--k`.
    - Cards take turns by their number, seven places in the turn: `variants` (more lists of pieces), `isVaried` (stickers mirrored, a
      sprinkle thrown anew from the same few drawings), `tilt`, `fills` (colors and pictures of taken cards).
    - Sizes: a piece may be `on` small cards (a title alone, class `choice-small` from ViewObject) or large ones (a container query from
      640 px on the column); `--k` is .8, 1, 1.3, 1.55, and .7 on phones.
    - `strips`: under the titles, between the rows, on the points bar. Again one SVG in percents (`stripSvg`).
    - "Colors" lists each color of a skin; changing one changes it everywhere (`recolor.ts`). `ArtPick.svelte` has a sign or emoji and
      "Upload your own" for beads, stickers, sprinkles, patterns and strips alike.
    - `lab/presets.json`: frames made after descriptions of catalog games, with palette and fonts (`Preset`). A frame that stands out
      over its card moves the cards apart to 10 px.
    - Third round. Lines are drawn in `lines.ts`: rope, stripe, zigzag, wave, barbed wire, drips and icicles are shapes bent around the
      corner (`Weave`, `fit`), a corner holds whole periods and so does a side (`fitted`): the SVG
      is a picture that knows its own size, so `@media` in it chooses among some twenty numbers of periods and the row stretches a little to
      fit; one `<pattern>` is the whole side, so no tiles meet. Needs a `calc()` width on a `<rect>` (Chrome, Firefox, Safari; an inner `<svg>`
      does not take one). `third`: every other stripe. What hangs below a card pushes the row under it away (`--below`). `sides`, `x` / `y` of a line; shapes fold, tab, arch have corners that differ (`cornerPath(…, corner)`), the
      clip of the card uses the same paths. `on` may be a list. A drawing several versions share stands once in the CSS.
    - `rowTitle` in a palette: titles of the rows apart from those of the cards. `roomFor`: how far apart the cards of a frame stand.
    - A row of "Made of" under the mouse is lit up on the page (`lightUp`, a second style element, nothing is saved); a click on a
      sticker or a line on the page opens its row (`piece-at.ts`, by geometry; `made-of.svelte.ts`).
    - Presets: 36. Text contrast and stickers over the text are checked in `skin.test.ts`; drawings instead of emoji, which differ by system.
46. Living text (`docs/text.md`): marked words get a bar (`lab/TextTools.svelte`), the same can be typed; a dialogue is one text of one card.
47. **Another price when… (flag `price-cases`).** `store/editor/price-cases.ts` reads and writes "5, but 3 with the Elf" as plain prices of one
    point type whose requirements exclude each other: the common one says "not" to every case, a case says "not" to the cases before it. No new
    fields, every viewer plays it. All 6173 pairs made by hand in 239 of 1065 real games are read; three and more prices without such an order
    (`not A, not B | A | B`) stay separate prices, because with both cards taken they charge twice. The condition is picked in RuleEditor on a
    draft (`PRICE_RULE`), written when it closes.
48. **When it is taken (flag `deeds`).** `store/editor/deeds.ts` + `lab/Deeds.svelte` in the panel of a card: the eight functions games use, each
    a phrase over the same fields as the forms; what the card does besides is named and opens all settings. `lab/PickCards.svelte` picks the
    cards on the page. A new function goes into `DEEDS` with every field its form clears.
49. **Only one of these (flag `only-one`).** A group marked `editorOnlyOne`: each of its cards holds one requirement with `editorGroup`, "none of
    the others". `only-one.ts` writes it again when the group changes (an effect in InsertTools); it never writes where nothing changed.
50. **Memory.** "Remembers [met the witch]" is a point type with `editorMemory` that the player never sees, and a price of -1. `{if met the witch: …}`
    asks for at least 1. The functions are in `deeds.ts`.
51. Ctrl+Z for everything and versions of a game ([history.md](history.md)): `store/editor/history.svelte.ts` watches each card, row and field, so
    no place has to tell of its edits; `versions.ts` keeps what every save leaves. Undo and redo stand in the menu and in the look panel.
52. **Test and balance** (`lab/TestPanel.svelte`; the pill `PlayPill.svelte` opens it while something is taken). Two tabs:
    - *Check* – `store/editor/check-game.ts`: rules that cannot be met, read off the project and told anew after every change. One closed card closes what needs it.
      Only what is certain. Automatic players and hints about taste or prices were tried and taken out: authors put in cards nobody is meant to take.
      Also tried and taken out (last in commit a1d3fbb, `lib/analysis`): builds an AI has thought up, and builds of players from cyoa.cafe. Those were
      made for the old prices, so of course they do not fit the new ones, and a new game has none. Statistics of players belong on the site.
    - *Test builds* – `store/editor/test-play.svelte.ts`. A play is a build code. Clear and bring back; test builds in the project (`app.editorBuilds`, ids in
      them follow `renameRefs`); `stageTo(row)` shows the play up to a row and keeps the part behind it, so one can change something there and go on.
      What a kept card has taken by itself stays with it. `sections()` counts the points left after each row from what the taken cards have paid, no replay.
    - Not shown: *Balance with AI* (`lab/AskLogic.svelte`, `CopyTask.svelte`, `store/editor/agent-logic.ts`), put aside until an agent can work on the game
      directly (MCP), which is to be built on `agent-logic.ts`. A question about prices only, the game as a text, the answer as a list of `Change` with before, after and why. Nothing is changed before
      the author presses the button; all of it is one step of undo. A change that cannot be made says why, and that text can be copied back.
    Preview from the menu starts with nothing taken and gives back what was.
53. **On a phone** (`lab/phone.svelte.ts`, `lab/phone.css`; test `tools/difftest/studio-phone.mjs`). Narrow (650 px): the toolbar is one button that
    opens a sheet; every window beside a card is a sheet at the bottom, above the keyboard (`--under`). By touch: pencil and grip are always
    there, the rest comes with the settings (what slides out on hover eats the first tap); a text opens by a double tap, its tools by "Aa". What is empty in an older
    game shows its place while the settings are open (`.offered`); one tap there closes them and writes.
    Buttons beside a text need `keepFocus`: Safari takes the focus from the text otherwise. The home page offers the last game and four
    more, of this browser and of the account (`allGames`). On Android a long press is the right click (`RightClick.svelte`), not on a handle: that one is about to be dragged.
    Safari has no such event. An old dialog that leaves the page while open keeps its lock on the body: `studio.css` lets the page scroll again.
54. In new games the cards of a line that is not full stand in the middle (`defaultRowJustify`, the "Choices Justify" of a row). Older games stay as they are.
55. One color picker everywhere in the Studio (`ColorPick.svelte`): fitting hues, hatched where a text could not be read. Words, text styles and
    "Change the background" of a card have it too. The dialogs of ICC Plus 2 still have the old one (`ColorPicker` with `ChromeVariant`; it knows transparency, ours does not).
56. The frame, the settings and the looks:
    - Looks (`looks.ts`): 20 of each mood, four full rows; `MIX` is the first page. `tools/unit/looks.test.ts` checks that all can be read.
    - `shell.svelte.ts`: the frame. One menu (`ProjectMenu`), one bar, one panel at a time (`PANELS`); `roomFor` moves the page aside, `--bar` is the height of the bar.
    - `Fields.svelte` shows every settings table: `fields.ts` (cards, parts, prices, rows, points, the game) and `look-fields.ts` (what the design windows had). A new setting is a line there:
      `on` / `clear` / `after` say what else changes in the project, `under` whose child it is, `when` if it makes sense now, `lock` that it waits while the card is taken.
    - `bar.svelte.ts` (`own-bar`): what the toolbar and the menu have, where the toolbar and the panels stand; kept in `brew-frame` of the browser, never in the project. The menu and the panels lie over the game, above the bar (`--foot`); `SideDrawer` opens at the other side when it would cover the card it is `about`, on a phone it is the lower half with a handle. The button of the menu is always in the left corner; its list of sections unfolds into cards, and while cards are chosen (`rule.data`, `cardPick`, a {take} of a dialogue) a click there chooses, too (`data-pick`). `short-window` keeps the windows of a card and a row to the everyday things (`isShort`), the rest is in `AllSettings`; `placeGroups` stands the tools and the points in the bar. `TOOLS` is the list of
      tools: a new one is a line there and a case in `run` of `InsertTools`. `START` is what everybody begins with; "Copy this setup" in `Arrange` gives it as text. At the bottom the toolbar lies
      over the left end of the point bar (`--tools-width` keeps the points off it), so `core/shared/PointBar` knows nothing about it. `--room-<side>` is the room an open panel takes.
    - `FindWindow` (`find-window`): Ctrl+K, Ctrl+Q; `find.ts` searches for it and for the menu.
    - `AllSettings`, `SettingsPanel`, the drawer in `PointEditor` and "Every detail" in `Paint` are made of it.
57. The keyboard of a phone (`phone.svelte.ts`): what is written on the page is kept between the bar and the tools over the keyboard (`keepInSight`), Enter in a lone field closes it.
58. The shelf (`shelf`): `store/editor/shelf.svelte.ts` has what lies there, `lab/Shelf.svelte` shows it: a tray over the point bar, at the top while requirements are set; `shelf.isOut` leaves only its head. A `Thing` is a card, a row, a list of requirements or of prices. Two shelves:
    - this game: `app.editorShelf`, in the project file, outside undo (`NOT_THE_GAME`), taken out of every export for players (`forPlayers` in `download.ts`);
    - all games: IndexedDB `brewShelf`; tabs hear of a change by a BroadcastChannel. With an account it is one more "game" there, `brew-shelf` (`syncShelf` in `account.svelte.ts`): the later
      change of each thing counts, a removed one stays as `gone` for 90 days. It takes one of the places the account has for drafts.
    - A thing on its way out of its game is `packed`: with the points, words and pictures it uses (`shared-clip.ts`). `settle` puts in what is missing and drops requirements of cards that are not there.
    - Onto the shelf: the pointer drags of `InsertTools`, `LooseCards` and `RuleEditor` end over `[data-shelf]`; Copy in the windows (`shelf-out.ts`). From it: dragged by the browser itself
      (`dragstart` with `application/x-brew…`), so it works between tabs; `dragOver` / `dropped` in `InsertTools`. Clicked: `stampOn.thing`. The middle of a card is a place, too (`ontoCard`): it asks for the card that is dropped.
    - Ctrl while a card or a row is dragged: a copy. `PageKeys.svelte`: Ctrl+C / X / V by the events of the browser (or the author's own keys), the red bin while Shift is held.
    - `one-price`: points dropped on a card that has a price in them open that price (`price.look`).
59. The keys: `lab/keys.svelte.ts` is the list, `Keys.svelte` changes them (Arrange), kept in `brew-keys`. A new one is a line in `DEEDS` and `START`, and `isKey(e, id)` where it is heard.
60. The loading screen (`LoaderSettings.svelte`): a tab of the settings, a panel from Save (`LoaderPanel.svelte`). One table in `core/loader/styles.ts` for the export, the preview and the viewer's build. A drawing knows one
    number, `--part` (0 to 1), set by `core/loader/progress.ts` in the viewer; a new one is an entry in `LOADERS`, a new background one in `BACKS`. `loaderOf()` says which one a game has: `viewerConfig.loadingStyle`,
    and where nobody has touched the fields of ICC, `FIRST_LOADER`, the dots of cyoa.cafe. A ring of ICC its author has colored stays that ring, but it cannot be chosen: a game of Brew should not look like one of ICC.
    - `wheel` is drawn by its settings (`wheelOf()`). The cat is a joke and stays hidden there, not among the styles. Its fur does not follow the game, only what is behind it does.
    - Only CSS moves the drawings, by transform and opacity where it can be: the page is busy with the project while they run. The dots follow a formula, written down as keyframes by `wave()`.
    - Colors: `loadingColors` `game` (nothing said) follows the palette of the game (`store/editor/loader-colors.ts`), in the preview and when the page is packed; a blank game has none, there the style keeps its own.
      `style`, or `own` as soon as a color is chosen by hand. The fields hold what was seen last.
    - `own`: a picture (`loadingArtImage`, a file of the packed game), or SVG / HTML (`loadingArt`); `loadingCss` goes after the CSS of every style. Take a loader for a page from `core/loader/art.ts`, it cleans that code.
    - `LoaderStage.svelte` shows what `writeLoader()` writes, in a frame without scripts: the preview is the page of the player, and the author's CSS cannot reach the editor.
    - `loadingWords` is written only when chosen. Without it the style decides, but a game with a name shows it also over a drawing that says nothing (the dots).
    - The tab of the browser: `tabTitle()`, the author's title or the first heading. Test: `tools/difftest/loader.mjs`.
61. Signs in the interface are drawings (`Icon.svelte`, `icons.ts`), never letters like arrows and crosses: those look different with every font. × stays only where it means "times".
62. The list of games in Save (`SaveWindow.svelte`):
    - A game and its copies are one line (`families.ts`). A copy knows the first game it is from (`app.editorGameOf`); the account keeps only names, there it is known by `fullName`.
    - Deleted (`letGo`, `finishLeaving` in `drafts.svelte.ts`): out of the lists at once, really deleted after 10 seconds, until then "Bring back" stands in its place. Written down in `brew-deleted`, so a page closed
      meanwhile finishes it the next time. The account is told last (`finishDeleted`), and keeps a state another device has sent since.
    - `ComparePanel.svelte`: the open game against a copy, `differences()` in `what-changed.ts` on two `treeOf()` trees. What is taken in play is no difference; against one that only the account has, pictures are left out (it has them lighter).
63. The cover (`cover.ts`, `CoverPanel.svelte`): `app.editorCover`, outside undo, not in the game of the players. The same format as all tools of the site: 3:4 of a page 1920 wide, WebP 960 x 1280, quality 80.
    `CoverPage.svelte` takes the photo: the player's rows in a frame of their own, 1920 wide and in the light theme; `setPageWidth` tells the cards that width instead of that of the window.
    Publishing sends it along (`cyoa-publish-game`), the site puts it into the form of a new card; a card that is there already keeps its own.

## The start of a game
What is taken in the editor when the game is saved is taken when it begins (`app.activated`, as in ICC Plus), and "Start over" clears it. A card with "Taken at the start of the game"
(`isTakenAtStart`, our own field, All settings → Taking it) is taken when the game opens and again after everything is cleared, as far as its needs, the row and the points allow
(`takeAtStart` in `core/store/engine/activation.ts`). A build or the last visit comes back as it was, without it if the player gave it back. Other viewers do not know the field: there the
card is only part of `activated`. Not the same as "Stays taken when everything is cleared": that one keeps what is taken, and does not take anything again.
