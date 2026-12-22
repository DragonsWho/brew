<!-- A row that is collapsed, or waits for its requirements: its title in the letters of the game and the row in small,
     as many cards a line as in the game. What a card lacks is missing here too: picture, title, text.
     Dashed cards: the player does not see them now. -->
<button class="fold" class:waits={isWaiting} aria-expanded="false" title={isWaiting ? `The player does not see this row yet: ${row.requireds.map(reqSentence).join(', ')}. Click to look at it.` : 'Open the row'} onclick={(e) => onopen(numberOf(e.target as Element))}
    style:color={hexToRgba(text.rowTitleColor)} style:font-family="'{text.rowTitle}', system-ui">
    <span class="fold-title">{name}</span>
    {#if row.objects.length}
    <span class="cards" style:--h="{height}px" style:justify-content={row.rowJustify || undefined}>
        {#each row.objects.slice(0, shown) as choice, i (choice)}
            <i data-number={i} class:side={sideOf(choice) !== ''} class:right={sideOf(choice) === 'right'} class:whole={height < 16} style:--i={i} style:width="{share(choice) * 100}%" title={titleOf(choice)}
                ><b style:color={hexToRgba(text.objectTitleColor)} style:background-color={back.objectBgColorIsOn ? hexToRgba(back.objectBgColor) : ''} style:border-color={box.objectBorderIsOn ? hexToRgba(box.objectBorderColor) : ''}>
                    {#if choice.image}<u {@attach thumb(choice, choice.image)}></u>{/if}
                    {#if height >= (choice.image ? 26 : 14) && (hasText(choice.title) || hasText(choice.text))}<em class:title={hasText(choice.title)} class:text={hasText(choice.text)}></em>{/if}
                </b></i>
        {/each}
    </span>
    {/if}
    {#if row.objects.length > shown}<small>+{row.objects.length - shown}</small>{/if}
</button>

<script lang="ts">
    import type { Choice, Row } from '$core/store/types';
    import { widthToNum } from '$core/store/layout/width';
    import { getStyling, hexToRgba } from '$core/store/styling/styling';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import { reqSentence } from './req-sentence';
    import { thumb } from './thumbs';

    /** `onopen`: with the number of the card that was clicked. */
    let { row, isWaiting, onopen }: { row: Row; isWaiting: boolean; onopen: (number?: number) => void } = $props();
    const LINES = 8;
    const text = $derived(getStyling('privateTextIsOn', row));
    const back = $derived(getStyling('privateBackgroundIsOn', row)), box = $derived(getStyling('privateObjectIsOn', row));
    const name = $derived(rowName(row));
    const share = (choice: Choice) => widthToNum(row.overrideWidth ? row.objectWidth : choice.objectWidth || row.objectWidth);
    // How the cards fall into lines; more lines are lower.
    const { lines, shown } = $derived.by(() => {
        let lines = 1, filled = 0, shown = 0;
        for (const choice of row.objects) {
            if (filled + share(choice) > 1.001) { lines++; filled = 0; }
            if (lines > LINES) break;
            filled += share(choice);
            shown++;
        }
        return { lines: Math.min(lines, LINES), shown };
    });
    const height = $derived(Math.max(11, Math.min(34, Math.floor(110 / lines))));
    const hasText = (html: string) => !!html && /[^\s]/.test(html.replace(/<[^>]*>|&nbsp;/g, ''));
    const sideOf = (choice: Choice) => row.choicesShareTemplate || !choice.image ? '' : choice.template === 2 ? 'left' : choice.template === 3 ? 'right' : '';
    const titleOf = (choice: Choice) => {
        const missing = [!choice.image && 'picture', !hasText(choice.title) && 'title', !hasText(choice.text) && 'text'].filter(Boolean);
        return choiceName(choice) + (missing.length ? `\nno ${missing.join(', no ')}` : '');
    };
    function numberOf(at: Element) {
        const number = at.closest<HTMLElement>('[data-number]')?.dataset.number;
        return number === undefined ? undefined : Number(number);
    }
</script>

<style>
    .fold { display:grid; justify-items:center; gap:7px; width:100%; padding:9px 12px 11px; border:0; background:transparent; transition:background-color .15s; }
    .fold:hover { background:#8882; }
    .fold:focus-visible { outline:2px solid currentColor; outline-offset:-3px; }
    .fold-title { max-width:min(60%, 700px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:20px; line-height:1.3; }
    .cards { display:flex; flex-wrap:wrap; width:min(330px, 80%); }
    i { height:var(--h); padding:1.5px; transition:translate .16s, scale .16s; }
    i:hover { scale:1.25; z-index:1; }
    b { display:flex; flex-direction:column; width:100%; height:100%; overflow:hidden; border:1.5px solid currentColor; border-radius:4px; }
    /* The picture, and lines for the title and the text. A missing picture leaves its place empty. */
    u { flex:1; min-height:0; background:#8884 center/cover no-repeat; }
    u:global([data-broken]) { background:repeating-linear-gradient(45deg, #c62839aa 0 3px, transparent 3px 6px); }
    em { display:flex; flex-direction:column; align-items:center; gap:2px; margin-top:auto; padding:2.5px 0; }
    em.title::before, em.text::after { content:''; height:2px; border-radius:1px; background:currentColor; }
    em.title::before { width:46%; opacity:.95; }
    em.text::after { width:72%; opacity:.45; }
    .side b { flex-direction:row; }
    .side.right b { flex-direction:row-reverse; }
    .side em { flex:1; margin:auto 0; }
    .whole b { border-width:1px; border-radius:3px; }
    .whole { padding:1px; }
    small { font:12px system-ui; opacity:.8; }
    .waits { opacity:.6; }
    .waits:hover { opacity:.9; }
    .waits b { border-style:dashed; }
    @media (prefers-reduced-motion:no-preference) {
        i { animation:tuck .22s ease-out backwards; animation-delay:calc(min(var(--i), 24) * 10ms); }
        @keyframes tuck { from { opacity:0; transform:translateY(13px) scale(1.9); } }
    }
    @media (prefers-reduced-motion:reduce) { i { transition:none; } }
</style>
