<!-- The card did not answer a click: why, said beside it. What holds has a tick, what is missing a cross; the cards that are meant light up. -->
<svelte:window onscrollcapture={place} onresize={place} onpointerdowncapture={(e) => { if (!node.contains(e.target as Element)) close(); }} onkeydown={(e) => { if (e.key === 'Escape') close(); }} />
<svelte:element this={'style'}>{marks}</svelte:element>
<div bind:this={node} class="why" class:above={isAbove} role="status" style:left="{left}px" style:top="{top}px" style:--tip="{tip}px">
    <header><b>Closed now</b>{#if choice.requireds.length}<button onclick={change}>Change</button>{/if}</header>
    {@render list(reasons)}
</div>
{#snippet list(items: Reason[])}
    <ul>
        {#each items as { met, text, now, card, parts }}
            <li class:met>
                <svg viewBox="0 0 24 24" aria-label={met ? 'yes' : 'missing'}><path d={met ? 'M5 12.500l4.500 4.500L19 7.500' : 'M7 7l10 10M17 7L7 17'}/></svg>
                <span>{#if card && choiceMap.has(card)}<button class="card" title="Show it" onclick={() => showCard(card)}>{text}</button>{:else}{text}{/if}{#if now}<small>{now}</small>{/if}</span>
                {#if parts?.length}{@render list(parts)}{/if}
            </li>
        {/each}
    </ul>
{/snippet}

<script lang="ts">
    import { onMount } from 'svelte';
    import { choiceMap } from '$core/store/state/app.svelte';
    import type { Choice } from '$core/store/types';
    import type { Reason } from '$lib/store/editor/why';
    import { rule, showCard, why } from './rule.svelte';

    let { choice, reasons, at, x }: { choice: Choice; reasons: Reason[]; at: HTMLElement; x: number } = $props();
    let node: HTMLElement;
    let left = $state(0), top = $state(0), tip = $state(0);
    let isAbove = $state(false);
    const GAP = 9;

    function place() {
        if (!at.isConnected) return close();
        const card = at.getBoundingClientRect(), { offsetWidth: width, offsetHeight: height } = node;
        if (card.bottom < 0 || card.top > innerHeight) return close();
        left = Math.max(8, Math.min(innerWidth - width - 8, x - width / 2));
        tip = Math.max(14, Math.min(width - 14, x - left));
        isAbove = card.bottom + GAP + height > innerHeight - 60 && card.top > height + GAP;
        top = isAbove ? card.top - GAP - height : Math.min(card.bottom + GAP, innerHeight - 60 - height);
    }
    onMount(place);
    function close() {
        why.open = undefined;
    }
    function change() {
        const it = choice; // gone with the window
        close();
        rule.data = it;
    }

    // The missing cards are ringed; the card itself shakes its head.
    const cards = $derived.by(() => {
        const result: string[] = [];
        const walk = (items: Reason[]) => { for (const { met, card, parts } of items) if (!met) { if (card) result.push(card); if (parts) walk(parts); } };
        walk(reasons);
        return result;
    });
    const marks = $derived(cards.map((id) => `[data-card="${CSS.escape(id)}"]`).join() + (cards.length ? '{outline:3px dashed #c62839 !important;outline-offset:2px;}' : ''));
    onMount(() => {
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) at.animate([{ translate: '0' }, { translate: '-5px' }, { translate: '4px' }, { translate: '-2px' }, { translate: '0' }], { duration: 260, easing: 'ease-out' });
    });
</script>

<style>
    .why { position:fixed; z-index:59; width:max-content; max-width:min(330px, calc(100vw - 16px)); padding:8px 14px 10px; border-radius:12px; color:var(--ink); background:var(--panel); box-shadow:0 0 0 1px #80838b66, 0 6px 22px #0006; font:14px/1.4 system-ui; text-align:left; }
    .why::before { content:''; position:absolute; top:-6px; left:var(--tip); width:12px; height:12px; margin-left:-6px; rotate:45deg; background:inherit; box-shadow:-1px -1px 0 #80838b66; }
    .above::before { top:auto; bottom:-6px; box-shadow:1px 1px 0 #80838b66; }
    header { display:flex; align-items:center; justify-content:space-between; gap:24px; min-height:28px; }
    b { font-weight:600; }
    header button { margin-right:-6px; padding:3px 10px; border:0; border-radius:7px; background:#85889430; color:inherit; font:inherit; }
    header button:hover { background:#85889458; }
    ul { margin:0; padding:0; list-style:none; }
    ul ul { padding-left:26px; }
    li { padding:2px 0; }
    li > svg { float:left; width:18px; height:18px; margin:1px 7px 0 0; fill:none; stroke:#c62839; stroke-width:2.6; stroke-linecap:round; stroke-linejoin:round; }
    li.met > svg { stroke:#1f8a4c; }
    li > span { display:block; padding-left:25px; }
    li.met > span { opacity:.7; }
    .card { padding:0; border:0; background:none; color:inherit; font:inherit; text-align:left; text-decoration:underline #8889 1px; text-underline-offset:3px; }
    .card:hover { text-decoration-color:currentColor; }
    small { margin-left:7px; font-size:12.5px; opacity:.75; }
    @media (prefers-reduced-motion:no-preference) {
        .why { animation:grow .15s ease-out; transform-origin:var(--tip) 0; }
        .above { transform-origin:var(--tip) 100%; }
        @keyframes grow { from { opacity:0; transform:scale(.9); } }
    }
</style>
