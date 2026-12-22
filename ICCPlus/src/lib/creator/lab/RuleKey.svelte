<!-- The key of a card or a row: opens its requirements. On a card always there when it has some, otherwise while the mouse is on it. -->
<button class="rule-key" class:on-card={!inBar} class:has={data.requireds.length} class:open={rule.data === data} aria-label="Requirements"
    title={data.requireds.length ? data.requireds.map(reqSentence).join('\n') : 'objects' in data ? 'When is this row shown?' : 'What does this choice need?'}
    onclickcapture={(e) => { e.stopPropagation(); rule.data = rule.data === data ? undefined : data; }}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4.500"/><path d="M12.500 12H22M18 12v4M21.500 12v3"/></svg>{#if data.requireds.length > 1}{data.requireds.length}{/if}
</button>

<script lang="ts">
    import type { Choice, Row } from '$core/store/types';
    import { reqSentence } from './req-sentence';
    import { rule } from './rule.svelte';

    let { data, inBar = false }: { data: Choice | Row; inBar?: boolean } = $props();
</script>

<style>
    .rule-key { display:inline-flex; grid-auto-flow:column; align-items:center; gap:2px; height:24px; padding:0 4px; border:0; border-radius:6px; background:transparent; color:inherit; font:600 12px/1 system-ui; opacity:.55; transition:opacity .12s; }
    svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; }
    .on-card { position:absolute; z-index:2; top:9px; right:38px; color:grey; opacity:0; }
    .has, .open, .rule-key:hover, .rule-key:focus-visible, :global(:hover) > .on-card { opacity:1; }
    .rule-key:hover, .open { color:var(--ink, #202127); background:#fff6; }
</style>
