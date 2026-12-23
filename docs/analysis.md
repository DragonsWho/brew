# Automatic players, hints, prices (`ICCPlus/src/lib/analysis/`)

Editor only, no AI. `play(project, options)` plays a game some hundred times on the real engine; `findings(stats, project)` says in plain
words what an author should look at; `priceTable(project, stats?)` adds up prices; `playOn(project, code, { style, seed })` finishes one
play. `authorProject()` gives the open game at rest, as a copy. Types and their meaning: `types.ts`.

## How it runs
- `play.ts` strips texts, looks and sounds (`project.ts`) and hands the plays to 1–4 workers. The engine keeps its state in modules; a worker
  has modules of its own, so the open game cannot be touched. `worker.ts` puts empty stand-ins for `window` and `document` before the
  engine is read. No iframe is needed. Stopping = ending the workers.
- `clock.ts` replaces the timers of the worker: a delay passes at once, dialogs are answered, a click that never ends breaks the play off.
- In the build `ICCPlus/build/plain-state.mjs` compiles `$state` of the worker to plain values, three times faster. The dev server gives the
  worker the same modules as the page: same results, slower.
- After each play "clear" is called; if anything is not as after loading (copied rows, a changed limit) the project is loaded again.
- Tallies (`tally.ts`) are counts that can be added, so the result does not depend on the number of workers. When `maxMs` is over the plays
  done so far count (`isCut`).

## The players (`player.ts`)
Six kinds, top to bottom, then a second look at what has opened. Rows with 1–3 allowed cards are treated as a question nearly everybody
answers. Row buttons and "deselect when requirements are not met" of a row are done here as `ViewRow` does them.
`money.ts` decides which points are a budget. Where it cannot know, the panel asks the author once (`unsurePoints`, answer in `point.editorIsBudget`). Many games do not hold points at zero: players then hold themselves. Points that start at 0 and
may go below are a budget only if the first row that names them gives some. "Needs at least 0 of these points" counts as a price, not a rule.
A free card that a row waits for turns the page ("Next"): alone in its row it is always pressed, else nearly always (`door`). A card that gives five
times what the next one gives and twice the start is a sandbox mode: left alone (`cheatsOf`). `stats.lost`: most players did not come to a large
last part; the panel says so, the hints about it rest on few plays.

`follow(project, builds)` takes given builds instead: all that is wanted on a page first, then the next page, since pages may close behind the player.
Not played: conversations in a card (`talk`), rows that play copies, cards that clear everything (nobody restarts on purpose).

## Hints (`findings.ts`)
At most 12, three of a kind. *Certain* ones are added up from the project or seen in every click: `unpaid` ("ever"), `unreached` ("ever"),
`dead-click`, `never-short` ("is never short"), `unused-points`, `no-floor`, `price`, `free-card` (certain as a fact, but often meant).
The rest is what the players met: `unpaid` ("Nobody could"), `skipped-row`, `gone-early`, `never-together`, `no-choice`, `row-limit`, `closer`,
`free-lunch`, `unreached` ("None of 300"). Players do not aim at anything, so an ending that wants a plan looks shut to them.
Left out after reading real games, keep it so: points not on the point bar; tokens for one or two cards (`isToken`); rows without a word of
their own (hidden with their cards); requirements far beyond reach (a way to hide a card); buttons that take themselves back.
What `check-game.ts` says (needs itself, names something deleted) is not repeated.
