# History: undo, redo, versions

Two things. **Steps** (Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y) live in memory while the editor is open. **Versions** are earlier saved states of a
game: in the browser, and a few of them in the account. The project file knows of neither.

## Steps (`store/editor/history.svelte.ts`, `tree.ts`, `what-changed.ts`)
**How an edit is noticed.** Each card, each row and each field of `app` is read once inside an effect of its own. When something in it
changes the effect notes "changed" and reads nothing until somebody looks again. So no place in the editor tells of its edits, a new
option is covered the day it is written, and dragging a slider costs one note.

**What a step is made of.** When the gesture is over, what was noted is read again into a tree of plain objects that never change; all
that did not change is the same object as in the step before. A state is one reference, two states are compared by looking only where
the references differ, pictures are shared texts. Undo compares two trees and writes the difference into the live project; cards and rows
that stay keep their objects. No patches, no inverse operations.

Weighed against it: comparing the whole project after an edit (110 ms on 751 cards, 210 ms on 3131: too slow for every click), and
closures at every place (what there was: each forgotten place is a lost edit).

| Development build, headless Chromium | 751 cards | 3131 cards | 2436 cards, 5 MB | 7333 cards, 30 MB |
|---|---|---|---|---|
| first reading, once, when a moment is free | 76 ms | 166 ms | 223 ms | 1 s |
| a step: text, deleted card, look | 1–2 ms | 4–6 ms | 2–3 ms | 5–7 ms |
| a step that changes every card | 127 ms | 128 ms | 192 ms | 1.1 s |
| undo of a text, with drawing the page | 8 ms | 29 ms | 30 ms | 134 ms |
| memory: watching / 100 steps | 13 / <1 MB | 23 / 1 MB | 35 / <1 MB | 190 / 1 MB |

The last 200 steps are kept, fewer when their texts and pictures together pass 250 MB.

**One step** is: a press of the mouse until it is let go; the writing in one field until it is left; else what changes until nothing
has changed for 0.3 s. A slider or a color field moved again within 1.5 s goes on with its step. Inside a field that was written in,
Ctrl+Z is the browser's. A picture that is dropped and then cut is one step (`mark`, `joinSteps`), Cancel goes back (`undoTo`), Escape
while dragging too (`dropStep`). What happens by itself after an undo or a load (CSS made of frames, a font that arrives) belongs to
the state reached and does not end redo.

**Not an edit**: what is taken, points, words and variables changed by play, rolled prices, copies of rows made by a card
(`/D#1`), open panels, the clipboard, the volume. `tree.ts` reads the author's value where play has written over it. Checked on 1018 real
games, 25 random clicks each: 2 of them made a step (saved in the middle of a play, the click put a value right).

**After an undo** lookup maps, group lists and numbers follow (`index()`). The game being played goes on (`kept-play.ts`), by the first of these
that fits:
1. Nothing taken has to do with the edit (`matters`: texts and looks never; else whether a taken card, or an id, group, point or row its
   fields name, was changed): play is not touched.
2. It was not played on since the step: each step keeps what play had written into the project before and after it (`Play`), and that is put
   back as it was. A card deleted while it was taken comes back taken.
3. Only amounts of prices differ (`onlyPrices`): the cards that have paid pay the other amount, a discount on it is counted again. Nothing is
   taken anew.
4. Else what is taken is taken anew by the functions that open a draft, once before the edit goes and once after; only the difference between
   the two counts (`onlyEdit`), the rest stays as the clicks have left it.

The ids of a build code say what is taken, not in which order (since then the exact state goes with them, `engine/exact-build.ts`), so taking it anew alone changed something in every ninth real game.
`node tools/engine/undo.mjs` checks this on all of `.difftest/logic`: 25 clicks, then seven kinds of edits, each undone, done and undone.

Not caught: the word typed by a player in a card that asks for one and the value of a random price as a field (play writes there too);
edits inside a copied row; anything outside the project (theme, folded rows).

## Versions in the browser (`versions.ts`, database `cafeiccVersions`)
Every save of the draft (a minute after a change, Ctrl+S, leaving the page) leaves a version if the author has changed something.
It is a list of parts stored under the hash of their content: each row gzipped, the rest of the project, each picture and sound as a
file. An unchanged row or picture is there already. Unlike a chain of patches any version can go without touching the others.

Kept: all of the last hour, then the last one of each hour (a day), day (two weeks), week (half a year), and what the visit before this
one has left. At most 100 MB a game beside its newest version; when the browser is full half of them go; a version is never a reason for
the draft not to be saved.

Measured on 751 cards: first version 156 KB, an edited card or row 2–5 KB; 80 pictures (18 MB) once. A save with these pictures takes
50 ms longer than the 400 ms it took before.

Save / Load → Versions of this game: time, what changed since the one before, Open. It opens as a game of its own, the present one is
kept first. A game with its own engine is known by its address and is opened in place; what was there is a version. The former
draft "/before" is turned into a version once.

## Versions in the account
The server (`cyoa_projects.go` in the site repo) has the gzipped project of the last saves, with pictures by hash, and drops the pictures
no version names. No field of the schema was added, no route, no cron:
- `cpThin` at each save: at most 10 versions, which is `maxSelect` of `files`: the current one, the last 3 saved by hand, then the last ones
  of the last hours, days and weeks that have any, the nearest of each first. Counted by what is there, not by age: a game left for a
  year keeps its history.
- `cpLighten`: earlier versions with the pictures only they have weigh at most 40 MB a game; the oldest go, those saved by hand last.
- A save carries `what`, a few words, and `mine`; both stand in the JSON field `versions` and come back in the list.
- The list says `"history": true`. Then the editor saves to the account every 3 minutes instead of every minute: the minutes are in the
  browser. A page that is left or hidden, and a save by hand, are sent at once. With an older server the editor works as before.

**Saved by hand**: Ctrl+S and "Keep now". Such a version is marked `isMine` / `mine` and has places of its own (30 in the browser, 3 in the
account), so the clock does not push it out. Of those within ten minutes the last one counts.

What it costs (gzipped projects of 1065 real games: half under 34 KB, 90 % under 152 KB, 99 % under 480 KB): an author's 3 hours of work
are up to 60 saves instead of 180, 2–9 MB sent instead of 6–27 MB, 0.3–1.5 MB kept for a game without its pictures.

Sending patches instead of whole projects would save perhaps nine tenths of the bytes sent, but the server would have to put chains
together or refuse to thin them out; at these sizes it is not worth it.

## Nothing is lost between two saves
The draft is written 1.5 s after a change (`keepDraft(false, true)`: only the draft, its version and the account wait for the minute). A page that
is closed has no time for the database, so `saveOnLeaving` puts the game into `localStorage` (`brew-rescue <id>`) and the next start makes it
the draft (`takeRescued`). Only a game too large for that, or one with its own engine, makes the browser ask before leaving.
