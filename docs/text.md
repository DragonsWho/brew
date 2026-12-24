# Text inside text

What an author can do inside a title or a text, by mouse or by typing. The rule for this part of the editor: whatever the bar does can
be typed, the bar shows how, and nothing has to be learned to start.

| | By mouse: mark the words | Typed |
|---|---|---|
| Bold, slanted, underlined | **B** *I* U | `**words**` `*words*` `__words__` |
| A named style | Style | `!!shout!!` `~~whisper~~` `\|\|secret\|\|` `==marker==`, any by its number: `5##words##` |
| Only with some card | Show if…, then a click on the card | `{if Mage: You feel it. \| You see dust.}` |
| An explanation | Hint | `{hint mana: The breath of the world.}` |

- The condition is written like in the text form of requirements (`store/editor/rule-text.ts`): `{if Mage and gold >= 5: …}`,
  `{if not "The old key": …}`. One name needs no quotes. Conditions may stand inside each other.
- Typed marks are read when the writing ends (`text-marks.ts`). A pair counts only before and after a word: "Wow!! Really!!" and
  "2 * 3 * 4" stay. What cannot be read stays as typed and a line at the bottom says why.
- Copied words carry their marks, so a condition arrives whole in another card or in a dialogue. Writing a text is one step of Ctrl+Z.
- In the editor words that are not there now stand faintly; the player does not get them at all.

## What it becomes
- `<span data-if="if-1">` / `<span data-not="if-1">`; `if-1` is in `textRules` of the same card or row: `{ id, requireds }`, common requirements.
  A renamed card is followed by `renameRefs` like everywhere. `core/store/text/living.ts` takes the hidden parts out.
- `<span data-tip="…">`, shown by `core/shared/TextTip.svelte`; a finger opens it by a tap that does not take the card.
- `<span class="t-shout">`; the styles in use are in `app.textStyles` and become CSS of the game (`text-styles.ts`, `game-css.ts`):
  changing a style changes every place.
- A viewer of the original ICC Plus 2 shows styles, but both variants of a condition, no hints and no dialogue.

## A dialogue under a heading or in one card
Pencil on the row → + Dialogue under the heading; for a card: gear → + Dialogue. The whole of it is one text (`talk` of the row or the card), the page above plays it while it is written:

```
The merchant looks up. “What do you want?”
> Buy a sword
  “Five coins.”
  > Deal {take Sword}
    “A pleasure.”
  > Too much!
    “Then go.”
> {if Mage} Show the staff
  He bows. {back}
> Leave
```

`>` is an answer of the player, the reply stands below it, deeper is further to the right (or `>>`). `{if …}` opens an answer, `{take …}`
takes a card, `{back}` offers the answers beside this one once more, `{start}` the first ones. In the project the names are ids of `textRules` (`talk-text.ts`).
The player sees replies added below like in a chat; "Start over" also gives back what the dialogue took. What was said is not in the
project: it is in `talks` (`core/store/engine/talk.ts`) and goes into the code of a build as `shop/TALK#0.3`.

Taken from others: Ink for the shape of dialogues, Chapbook and Harlowe for the braces that read as a sentence. Left out on purpose:
variables set in the text, loops, links to other cards.
