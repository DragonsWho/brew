<!-- A row that is collapsed, or waits for its requirements: its title in the letters of the game, its cards tucked under it.
     Dashed cards: the player does not see them now. -->
<button class="fold" class:waits={isWaiting} aria-expanded="false" title={isWaiting ? `The player does not see this row yet: ${row.requireds.map(reqSentence).join(', ')}. Click to look at it.` : 'Open the row'} onclick={onopen}
    style:color={hexToRgba(text.rowTitleColor)} style:font-family="'{text.rowTitle}', system-ui">
    <span class="fold-title">{name}</span>
    <span class="cards">
        {#each row.objects.slice(0, MOST) as choice, i (choice)}
            <i style:--i={i} style:background={!isWaiting && back.objectBgColorIsOn ? hexToRgba(back.objectBgColor) : ''} style:border-color={box.objectBorderIsOn ? hexToRgba(box.objectBorderColor) : ''}></i>
        {/each}
        {#if row.objects.length > MOST}<small>+{row.objects.length - MOST}</small>{/if}
    </span>
</button>

<script lang="ts">
    import type { Row } from '$core/store/types';
    import { getStyling, hexToRgba } from '$core/store/styling/styling';
    import { rowName } from '$lib/store/editor/labels';
    import { reqSentence } from './req-sentence';

    let { row, isWaiting, onopen }: { row: Row; isWaiting: boolean; onopen: () => void } = $props();
    const MOST = 14;
    const text = $derived(getStyling('privateTextIsOn', row));
    const back = $derived(getStyling('privateBackgroundIsOn', row)), box = $derived(getStyling('privateObjectIsOn', row));
    const name = $derived(rowName(row));
</script>

<style>
    .fold { display:grid; justify-items:center; gap:7px; width:100%; padding:9px 12px 11px; border:0; background:transparent; transition:background-color .15s; }
    .fold:hover { background:#8882; }
    .fold:focus-visible { outline:2px solid currentColor; outline-offset:-3px; }
    .fold-title { max-width:min(60%, 700px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:20px; line-height:1.3; }
    .cards { display:flex; align-items:center; gap:4px; height:15px; }
    i { width:23px; height:15px; border:1.5px solid currentColor; border-radius:4px; transition:translate .16s; }
    .fold:hover i { translate:0 2px; }
    small { font:12px system-ui; opacity:.8; }
    .waits { opacity:.6; }
    .waits:hover { opacity:.9; }
    .waits i { border-style:dashed; }
    @media (prefers-reduced-motion:no-preference) {
        i { animation:tuck .22s ease-out backwards; animation-delay:calc(var(--i) * 14ms); }
        @keyframes tuck { from { opacity:0; transform:translateY(13px) scale(1.9); } }
    }
    @media (prefers-reduced-motion:reduce) { i { transition:none; } }
</style>
