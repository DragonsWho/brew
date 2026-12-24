<Sheet title="Find a card" width={800} bare {onclose}>
    <div class="play">
        <!-- svelte-ignore a11y_autofocus -->
        <input type="search" aria-label="Words on the card" placeholder="Words on the card" autofocus bind:value={query} />
        {#if query.trim().length > 1}
            <div class="found" bind:clientWidth={width} style={background}>
                {#each found.slice(0, MOST) as { row, choice }, i (choice.id)}
                    {#if card}{@render card(row, choice, i, width)}{:else}<AppObject {row} {choice} windowWidth={width} isSearch={true} />{/if}
                {/each}
            </div>
            <p>{found.length ? found.length > MOST ? `The first ${MOST} of ${found.length}` : '' : 'No such card'}</p>
        {/if}
    </div>
</Sheet>
<script lang="ts">
    import type { Snippet } from 'svelte';
    import { plainText } from '../store/text/html';
    import Sheet from '../player/Sheet.svelte';
    import { app, choiceMap } from '../store/state/app.svelte';
    import { getSearchables } from '../store/search/searchables.svelte';
    import { hexToRgba } from '../store/styling/styling';
    import AppObject from './AppObject.svelte';
    import type { Choice, Row } from '../store/types';

    let { onclose, card }: {
        onclose: () => void;
        /** Editor only, instead of AppObject: row, choice, index, width. */
        card?: Snippet<[Row, Choice, number, number]>;
    } = $props();
    const MOST = 30;
    let query = $state('');
    let width = $state(0);

    const has = (html: string | undefined, words: string) => plainText(html ?? '').toLowerCase().includes(words);
    /** By the title first, then by the text; a part of a card stands for its card. */
    const found = $derived.by(() => {
        const words = query.trim().toLowerCase(), byTitle = new Map<string, { row: Row; choice: Choice }>(), byText = new Map(byTitle);
        if (words.length < 2) return [];
        for (const id of getSearchables()) {
            const one = choiceMap.get(id), whole = one && 'parentId' in one.choice && one.choice.parentId ? choiceMap.get(one.choice.parentId) : one;
            if (!one || !whole) continue;
            const to = has(one.choice.title, words) ? byTitle : has(one.choice.text, words) ? byText : undefined;
            to?.set(whole.choice.id, whole as { row: Row; choice: Choice });
        }
        return [...byTitle.values(), ...[...byText.values()].filter(({ choice }) => !byTitle.has(choice.id))];
    });
    const background = $derived([
        app.styling.backgroundImage && `background-image: url('${app.styling.backgroundImage}');`,
        `background-color: ${hexToRgba(app.styling.backgroundColor)};`,
        app.styling.isBackgroundRepeat ? 'background-repeat: repeat;' : app.styling.isBackgroundFitIn ? 'background-size: 100% 100%;' : 'background-size: cover;',
        app.useVW && 'font-size: 0.835vw;',
    ].filter(Boolean).join(' '));
</script>

<style>
    input { display:block; width:calc(100% - 36px); min-height:42px; margin:16px 18px; padding:8px 13px; border:1px solid var(--line); border-radius:9px; background:var(--field); color:inherit; font:16px/1.4 system-ui,sans-serif; }
    ::placeholder { color:var(--soft); opacity:1; }
    .found { display:flex; flex-direction:column; align-items:center; gap:8px; padding:0 8px; }
    .found:not(:empty) { padding:12px 8px; }
    p { margin:0; padding:0 18px; color:var(--soft); }
    p:not(:empty) { padding:12px 18px 16px; }
</style>
