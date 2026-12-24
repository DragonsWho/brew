// Sections and cards by their words or id: the menu of the project and the window of Ctrl+K.
import { app } from '$core/store/state/app.svelte';
import { plainText } from '$core/store/text/html';
import { choiceName, rowName } from '$lib/store/editor/labels';
import { showCard } from './rule.svelte';

export type Hit = { id: string; name: string; where?: string; isRow?: boolean };
export function findPlaces(query: string): Hit[] {
    const wish = query.trim().toLowerCase(), hits: Hit[] = [];
    const has = (...texts: string[]) => texts.some((text) => plainText(text ?? '').toLowerCase().includes(wish));
    for (const row of app.rows) {
        if (has(row.title, row.titleText) || row.id.toLowerCase() === wish) hits.push({ id: row.id, name: rowName(row), isRow: true });
        for (const choice of row.objects) if (has(choice.title, choice.text) || choice.id.toLowerCase() === wish) hits.push({ id: choice.id, name: choiceName(choice), where: rowName(row) });
    }
    return hits;
}
export function goTo(id: string) {
    const at = app.rows.findIndex((row) => row.id === id);
    if (at >= 0) document.getElementById('studio-row-' + at)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    else showCard(id);
}
