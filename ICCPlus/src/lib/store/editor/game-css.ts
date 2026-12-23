// What the editor draws with CSS of the game: the skin (skin.ts), the cards let loose (free.ts) and the text styles. It stands between two marks at the
// head of "Custom CSS"; what the author wrote there stays as it is. A game with none of them is not touched.
import { app } from '$core/store/state/app.svelte';
import { freeCss } from './free';
import { readPalette } from './palette';
import { skinCss, withSkin, type Skin } from './skin';
import { textCss } from './text-styles';

export function gameCss(): string {
    const skin = app.editorSkin as Skin | undefined, parts: string[] = [];
    if (skin) {
        // The rows whose cards stand closer or wider than in the rest of the game.
        const margins = Object.fromEntries(app.rows.filter((row) => row.isPrivateStyling && row.privateObjectIsOn && row.styling).map((row) => [row.id, Number(row.styling!.objectMargin) || 0]));
        parts.push(skinCss(skin, readPalette(app.styling), { margin: Number(app.styling.objectMargin) || 0, margins }));
    }
    parts.push(freeCss(app.rows), textCss());
    return withSkin(app.customCSS ?? '', parts.filter(Boolean).join('\n'));
}
