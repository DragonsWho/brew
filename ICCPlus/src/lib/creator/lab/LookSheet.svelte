<!-- One picture of the look, for an AI that cannot see the page: cards of this game in every state, low, high and wide, and as on a phone. -->
<div class="sheet" bind:this={node} style:background-color={hexToRgba(app.styling.backgroundColor)} style:background-image={app.styling.backgroundImage ? `url('${app.styling.backgroundImage}')` : 'none'} style:--k="1">
    <div class="wide">
        {#if row}<ViewRow {row} windowWidth={1200} open />{/if}
        <div class="cards">
            {#each cards.slice(0, 4) as [label, choice] (label)}
                <div><b>{label}</b><div class="d-flex"><ViewObject {row} {choice} windowWidth={1200} /></div></div>
            {/each}
        </div>
        <div class="cards low">
            {#each cards.slice(4) as [label, choice] (label)}
                <div><b>{label}</b><div class="d-flex"><ViewObject {row} {choice} windowWidth={1200} /></div></div>
            {/each}
        </div>
    </div>
    <div class="phone">
        <b>phone</b>
        {#if row}<ViewRow {row} windowWidth={360} open />{/if}
        {#each [cards[0], cards[1], cards[4]] as [label, choice] (label)}
            <div class="d-flex small"><ViewObject {row} {choice} windowWidth={360} /></div>
        {/each}
    </div>
</div>

<script module lang="ts">
    import { mount, unmount } from 'svelte';
    import { toBlob } from 'html-to-image';
    import LookSheet from './LookSheet.svelte';

    /** The picture as a PNG. It is laid out behind the page, where nobody sees it. */
    export async function drawSheet(): Promise<Blob> {
        const place = document.body.appendChild(Object.assign(document.createElement('div'), { style: 'position:fixed; left:0; top:0; z-index:-1; pointer-events:none' }));
        place.inert = true;
        const sheet = mount(LookSheet, { target: place }) as { picture: () => HTMLElement };
        try {
            await document.fonts.ready;
            await Promise.all([...place.querySelectorAll('img')].map((img) => { img.loading = 'eager'; return img.decode().catch(() => {}); }));
            await new Promise((done) => setTimeout(done, 80));
            const blob = await toBlob(sheet.picture(), { pixelRatio: 1, imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=' });
            if (!blob) throw new Error('The browser could not draw the picture.');
            return blob;
        } finally {
            void unmount(sheet);
            place.remove();
        }
    }
</script>

<script lang="ts">
    import ViewObject from '$core/shared/ViewObject.svelte';
    import ViewRow from '$core/shared/ViewRow.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { hexToRgba } from '$core/store/styling/styling';
    import { plainText } from '$core/store/text/html';
    import type { Choice, Row } from '$core/store/types';
    import { newRequirement } from '$lib/store/editor/requirements';

    const BLANK = { title: '', image: '', debugTitle: '', requireds: [], isEditModeOn: false };
    let node: HTMLElement;
    export const picture = () => node;

    // Copies: nothing of the game is touched, and none of them is known to the engine.
    const real = app.rows.flatMap((r) => r.objects.map((choice) => ({ r, choice }))).filter(({ choice }) => !choice.isPrivateStyling);
    const length = (choice: Choice) => plainText(choice.text).length;
    const byLength = real.filter(({ choice }) => choice.title || choice.text).toSorted((a, b) => length(a.choice) - length(b.choice));
    const usual = byLength.find(({ choice }) => choice.image) ?? byLength[Math.floor(byLength.length / 2)];
    const none = { ...BLANK, template: 1, objectWidth: 'col-12', allowedChoices: 0, currentChoices: 0, objects: [] };
    const row = { ...(usual ? $state.snapshot(usual.r) : none), id: 'look-sheet', requireds: [], isPrivateStyling: false, isInfoRow: true } as unknown as Row;
    if (!row.title) row.title = 'A row of cards';
    const words = 'Some words about this card, long enough for a few lines, so that one sees how the text stands inside the frame.';
    const copy = (from: Choice | undefined, change: Partial<Choice>) => ({ ...BLANK, index: 0, template: 1, scores: [], groups: [], objectWidth: '', isSelectableMultiple: false, title: 'A card', text: words, ...(from ? $state.snapshot(from) : {}), isActive: false, requireds: [], addons: [], ...change, id: 'look-' + Math.random().toString(36).slice(2, 7) }) as Choice;
    const never = [newRequirement('id', { reqId: 'look-nothing', required: true, showRequired: false })];
    const long = byLength.at(-1)?.choice, short = byLength[0]?.choice;
    const cards: [string, Choice][] = [
        ['usual', copy(usual?.choice, {})], ['taken', copy(usual?.choice, { isActive: true })], ['locked', copy(usual?.choice, { requireds: never })],
        ['much text', copy(long, { text: long && length(long) > 200 ? long.text.slice(0, 1200) : words + ' ' + words })],
        ['low', copy(short, { image: '', text: '', scores: [] })], ['low, taken', copy(short, { image: '', text: '', scores: [], isActive: true })],
    ];
</script>

<style>
    .sheet { display:flex; gap:26px; width:1240px; padding:24px; background-size:cover; }
    .wide { flex:1; min-width:0; }
    .cards { display:grid; grid-template-columns:repeat(4, 1fr); gap:20px 14px; align-items:start; margin-top:16px; }
    .low { grid-template-columns:1fr 2fr; }
    .phone { width:300px; }
    .phone .small { margin-top:14px; }
    b { display:inline-block; margin-bottom:6px; padding:1px 7px; border-radius:4px; background:#000c; color:#fff; font:12px/1.4 system-ui; }
    .d-flex { display:flex; text-align:center; }
</style>
