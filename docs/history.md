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

**After an undo** lookup maps, group lists and numbers follow (`index()`). If the difference can matter to the game being played, what is taken is
let go before and taken again after, by the functions that open a draft; so points are right and cards stay taken unless the rules no
longer allow it. With texts, pictures and looks nothing is touched. In 28 of those 1018 games points came out a little different, as they
do when such a draft is opened: play that depends on the order of clicks is not in a build code.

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
The server has the gzipped project of the last saves already, with pictures by hash, and drops the pictures no version names. What was
missing is only which saves stay. **Proposal: `docs/history-server.patch`** (against `cyoa_projects.go` and its test in the site repo; built
and tested in a copy). **No change of the schema**, no new route, no cron:
- `cpThin` at each save: the current one, and the last ones of the last 3 hours, 3 days and 3 weeks that have any: at most 10, which is
  `maxSelect` of `files` today. Counted by what is there, not by age: a game left for a year keeps its history.
- `cpLighten`: earlier versions with the pictures only they have weigh at most 40 MB a game; the oldest go.
- A save may carry `what`, a few words, stored in the JSON field `versions` and given back in the list; the list says `"history": true`.

The editor works without it. When the list says `history`, it sends `what` and saves to the account every 3 minutes instead of every
minute: the minutes are in the browser. A page that is left or hidden sends at once.

What it costs (gzipped projects of 1065 real games: half under 34 KB, 90 % under 152 KB, 99 % under 480 KB):

| An author, 3 hours of work | now | with the patch |
|---|---|---|
| saves (each one file written, mostly one deleted, one row updated) | up to 180 | up to 60 |
| sent, a game of 34 KB / 150 KB | 6 / 27 MB | 2 / 9 MB |
| stored a game | 6 × 34 / 150 KB | 10 × 34 / 150 KB, 0.3 / 1.5 MB |
| extra requests, extra queries | – | none |

Sending patches instead of whole projects would save perhaps nine tenths of the bytes sent, but the server would have to put chains
together or refuse to thin them out; at these sizes it is not worth it. If a history finer than hours is wanted on every device, the
way is that of the browser: rows by hash beside the pictures. That needs a new kind of file in `cyoa_project_pics`.
