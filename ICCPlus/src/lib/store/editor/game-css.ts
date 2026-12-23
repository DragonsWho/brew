// What the editor draws with CSS of the game: the skin (skin.ts), the cards let loose (free.ts) and the text styles. It stands between two marks at the
// head of "Custom CSS"; what the author wrote there stays as it is. A game with none of them is not touched.
import { app } from '$core/store/state/app.svelte';
import type { Choice, Row } from '$core/store/types';
import { freeCss } from './free';
import { readPalette } from './palette';
import { skinCss, withSkin, type Skin } from './skin';
import { textCss } from './text-styles';

/** The CSS of a skin on the cards of this game. */
export function skinOnPage(skin: Skin): string {
    // The rows and the cards that stand closer or wider than the rest of the game.
    const own = (item: Row | Choice, name: string) => (item.isPrivateStyling && item.privateObjectIsOn && item.styling ? [[name, Number(item.styling.objectMargin) || 0]] : []);
    const margins = Object.fromEntries(app.rows.flatMap((row) => [...own(row, 'row-' + row.id), ...row.objects.flatMap((choice) => own(choice, 'choice-' + choice.id))]));
    return skinCss(skin, readPalette(app.styling), { margin: Number(app.styling.objectMargin) || 0, margins });
}
export function gameCss(): string {
    const parts = app.editorSkin ? [skinOnPage(app.editorSkin as Skin)] : [];
    parts.push(freeCss(app.rows), textCss());
    return withSkin(app.customCSS ?? '', parts.filter(Boolean).join('\n'));
}
