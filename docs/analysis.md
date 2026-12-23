# Builds on the real engine (`ICCPlus/src/lib/analysis/`)

Editor only, no AI. `follow(authorProject(), builds)` takes the cards of each build one by one as a player could and gives back the build
code of what could be had, what was refused and why, and the points left. `authorProject()` gives the open game at rest, as a copy.

- `play.ts` strips texts, looks and sounds (`project.ts`) and hands the builds to a worker. The engine keeps its state in modules; a worker has
  modules of its own, so the open game cannot be touched. `worker.ts` puts empty stand-ins for `window` and `document` before the engine is read.
- `clock.ts` replaces the timers of the worker: a delay passes at once, dialogs are answered, a click that never ends breaks off.
- In the build `ICCPlus/build/plain-state.mjs` compiles `$state` of the worker to plain values, three times faster.
- `player.ts`: all that is wanted on a page first, in any order, then the next page, since pages may close behind the player. "Next" (a free card alone
  in its row that something waits for) and row buttons are pressed without being named. "Deselect when requirements are not met" of a row is done
  here as `ViewRow` does it. Conversations in a card (`talk`) and rows that play copies are not played.
  `money.ts` says which points are a budget nobody overdraws.
- `reload(project, codes)`: builds of real players, loaded as the game loads them. Players go back and choose another way while what they have taken stays,
  so taking the cards from the beginning gives other sums (Dragon Echo: wrong for 24 of 30; loaded, 28 are right to the point, the other two are cheats).

Until 2026-12-23 six kinds of automatic players played each game 300 times and a list of hints was made of it. Taken out: they do not know taste,
and half of the choices of a CYOA are taste. What can be said for certain is in `store/editor/check-game.ts`.
