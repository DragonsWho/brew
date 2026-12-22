<!-- [ − 5 + ] next to a price: an amount, costs or gives, which points, delete. -->
<svelte:window onscrollcapture={place} onresize={place} onpointerdowncapture={outside} />
{#if open}
    <div bind:this={node} class="price-editor" role="dialog" aria-label="Price" style:left={x + 'px'} style:top={y + 'px'}>
        {#if !canReprice(open.choice, open.score)}
            <span class="note">A discount is working on this price: deselect the choice to change it</span>
        {:else}
            <button class="kind" title="Takes or gives; type - or + before the amount to change it" onclick={() => turn(!isGain)}>{isGain ? 'Gives' : 'Takes'}</button>
            <button aria-label="Less" onclick={() => set(Math.max(0, amount - 1))}>−</button>
            <input inputmode="decimal" autocomplete="off" aria-label="Amount" value={amount} use:focus {oninput}
                onkeydown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); price.open = undefined; } }} />
            <button aria-label="More" onclick={() => set(amount + 1)}>+</button>
            {#if app.pointTypes.length > 0}
                <select aria-label="Points" value={open.score.id} onchange={(e) => { price.lastPoint = e.currentTarget.value; repriceScore(open.choice, open.score, open.score.value, e.currentTarget.value); }}>
                    {#each app.pointTypes as type (type.id)}<option value={type.id}>{type.name || type.id}</option>{/each}
                </select>
            {/if}
            {#if lab('rules')}<button class="key" class:has={open.score.requireds.length} aria-label="When the price counts" title={open.score.requireds.length ? open.score.requireds.map(reqSentence).join('\n') : 'Counts only when…'} onclick={() => { rule.data = open.score; price.open = undefined; }}><i class="mdi mdi-key"></i></button>{/if}
            <button aria-label="Delete price" title="Delete price" onclick={remove}><i class="mdi mdi-trash-can"></i></button>
        {/if}
    </div>
{/if}

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import { canReprice, dropPrice, repriceScore } from '$lib/store/editor/objects';
    import { endEditingWithClick } from './card-click';
    import { lab } from './flags.svelte';
    import { price } from './price.svelte';
    import { reqSentence } from './req-sentence';
    import { rule } from './rule.svelte';

    const open = $derived(price.open!);
    let node = $state<HTMLElement>();
    let x = $state(0);
    let y = $state(0);
    // A price of 0 has no sign: it stays what it was.
    let isGain = $state(false);
    $effect.pre(() => {
        if (open && open.score.value !== 0) isGain = open.score.value < 0;
    });

    const amount = $derived(open ? Math.abs(open.score.value) : 0);
    const set = (value: number) => repriceScore(open.choice, open.score, isGain ? -value : value);
    function turn(toGain: boolean) {
        const value = amount;
        isGain = toGain;
        set(value);
    }
    function oninput(e: Event & { currentTarget: HTMLInputElement }) {
        const [, sign, digits] = e.currentTarget.value.replace(',', '.').match(/^\s*([-−+]?)\s*(.*)$/)!;
        if (sign) {
            turn(sign === '+');
            e.currentTarget.value = digits;
        }
        const value = parseFloat(digits);
        if (value >= 0) set(value);
    }
    function remove() {
        const { choice, score } = open;
        price.open = undefined;
        dropPrice(choice, score);
    }

    function place() {
        if (!open || !node) return;
        const at = open.at.getBoundingClientRect();
        const { width, height } = node.getBoundingClientRect();
        x = Math.max(6, Math.min(innerWidth - width - 6, at.left + at.width / 2 - width / 2));
        y = at.bottom + 6 + height < innerHeight ? at.bottom + 6 : at.top - height - 6;
    }
    $effect(() => {
        if (open && node) place();
    });
    function outside(e: PointerEvent) {
        const at = e.target as Node;
        if (open && !node?.contains(at) && !open.at.contains(at)) {
            endEditingWithClick();
            price.open = undefined;
        }
    }
    function focus(input: HTMLInputElement) {
        input.focus({ preventScroll: true });
        input.select();
    }
</script>

<style>
    .price-editor {
        position:fixed; z-index:62; display:flex; align-items:center; gap:2px; padding:4px; border-radius:10px;
        color:var(--ink, #202127); background:var(--panel, #d5d6da); border:1px solid #80838b66; box-shadow:0 4px 16px #0004; font:14px/1.4 system-ui;
    }
    button { min-width:34px; height:34px; border:0; border-radius:6px; background:transparent; color:inherit; font:inherit; }
    button:not(.kind, .key, :last-child) { font-size:20px; }
    .key { opacity:.6; }
    .key.has { opacity:1; background:#85889430; }
    button:hover { background:#85889438; }
    .kind { padding:0 10px; font-weight:600; }
    input, select { height:34px; border:0; border-radius:6px; background:var(--input, #fff); color:inherit; }
    input { width:64px; text-align:center; font-size:17px; font-weight:600; }
    select { max-width:130px; padding:0 6px; }
    .note { padding:6px 10px; }
    @media (prefers-reduced-motion:no-preference) {
        .price-editor { animation:grow .14s ease-out; transform-origin:50% 0; }
        @keyframes grow { from { opacity:0; transform:scale(.9); } }
    }
</style>
