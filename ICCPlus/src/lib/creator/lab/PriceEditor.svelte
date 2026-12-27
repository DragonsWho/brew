<!-- [ − 5 + ] next to a price: an amount, costs or gives, which points, delete. -->
<svelte:window onscrollcapture={place} onresize={place} onpointerdowncapture={outside} />
{#if open}
    <div bind:this={node} class="price-editor" role="dialog" aria-label="Price" style:left={x + 'px'} style:top={y + 'px'}>
        {#if ![base, ...set.cases.map(({ score }) => score)].every((score) => canReprice(open.choice, score))}
            <span class="note">A discount is working on this price: deselect the choice to change it</span>
        {:else}
            <div class="line">
                {@render sum(base)}
                {#if app.pointTypes.length > 0}
                    <select aria-label="Points" value={base.id} onchange={(e) => { price.lastPoint = e.currentTarget.value; moveSet(open.choice, set, e.currentTarget.value); }}>
                        {#each app.pointTypes as type (type.id)}<option value={type.id}>{type.name || type.id}</option>{/each}
                    </select>
                {/if}
                {#if !set.cases.length}<button class="key" class:has={base.requireds.length} aria-label="When the price counts" title={base.requireds.length ? base.requireds.map(reqSentence).join('\n') : 'Counts only when…'} onclick={() => { rule.data = base; price.open = undefined; }}><i class="mdi mdi-key"></i></button>{/if}
                <button aria-label="Delete price" title="Delete price" onclick={remove}><i class="mdi mdi-trash-can"></i></button>
            </div>
            {#each set.cases as { score, when } (score.idx)}
                <div class="line case" class:now={checkRequirements(score.requireds)}>
                    {@render sum(score)}
                    <button class="when" title="Change when" disabled={!canCases} onclick={() => askCase(score, when)}>when {sayCondition({ id: '', requireds: when }) ?? when.map(reqSentence).join(', ')}</button>
                    <button aria-label="Delete this case" title="Delete" disabled={!canCases} onclick={() => { dropCase(open.choice, set, score); if (open.score === score) open.score = base; }}><Icon name="x" /></button>
                </div>
            {/each}
            {#if set.cases.length || !base.requireds.length}
                <button class="more" disabled={!canCases} title={canCases ? 'A discount, or a higher price, while some other card is taken' : 'Deselect the choice first'} onclick={() => askCase()}>+ Another price when…</button>
            {/if}
        {/if}
    </div>
{/if}
{#snippet sum(score: Score)}
    {@const isGain = gives(score)}
    {#key flashes[score.idx]}
        <span class="kind" class:flash={flashes[score.idx]} role="radiogroup" aria-label="Takes or gives" title={typedMinus.means === 'takes' ? 'Typed before the amount: - takes, + gives' : 'Typed before the amount: - gives, + takes'}>
            <button role="radio" aria-checked={!isGain} onclick={() => turn(score, false)}>Takes</button>
            <button role="radio" aria-checked={isGain} onclick={() => turn(score, true)}>Gives</button>
        </span>
    {/key}
    <button class="step" aria-label="Less" onclick={() => put(score, Math.max(0, Math.abs(score.value) - 1))}>−</button>
    <input inputmode="decimal" autocomplete="off" aria-label="Amount" value={Math.abs(score.value)} {@attach (input) => { if (score === untrack(() => open?.score)) focus(input); }} oninput={(e) => type(score, e)}
        onkeydown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); price.open = undefined; } }} />
    <button class="step" aria-label="More" onclick={() => put(score, Math.abs(score.value) + 1)}>+</button>
{/snippet}

<script lang="ts">
    import Icon from './Icon.svelte';
    import { untrack } from 'svelte';
    import { checkRequirements } from '$core/store/engine/requirements';
    import { app } from '$core/store/state/app.svelte';
    import type { Requireds, Score } from '$core/store/types';
    import { canReprice, dropPrice, repriceScore } from '$lib/store/editor/objects';
    import { addCase, canChangeCases, changeCase, dropCase, moveSet, priceSet } from '$lib/store/editor/price-cases';
    import { sayCondition } from '$lib/store/editor/text-marks';
    import { endEditingWithClick } from './card-click';
    import { isNarrow, isTouch, showAbove } from './phone.svelte';
    import { price, priceWhen, PRICE_RULE, typedMinus } from './price.svelte';
    import { reqSentence } from './req-sentence';
    import { rule } from './rule.svelte';

    const open = $derived(price.open!);
    let node = $state<HTMLElement>();
    let x = $state(0);
    let y = $state(0);
    const set = $derived(open && (priceSet(open.choice, open.score) ?? { base: open.score, cases: [] }));
    const base = $derived(set?.base);
    const canCases = $derived(open && canChangeCases(open.choice, set));

    // A price of 0 has no sign: it stays what it was.
    let signs = $state<Record<string, boolean>>({});
    const gives = (score: Score) => (score.value ? score.value < 0 : signs[score.idx] ?? false);
    function put(score: Score, amount: number, isGain = gives(score)) {
        signs[score.idx] = isGain;
        repriceScore(open.choice, score, isGain ? -amount : amount);
    }
    const turn = (score: Score, toGain: boolean) => put(score, Math.abs(score.value), toGain);
    let flashes = $state<Record<string, number>>({});
    function type(score: Score, e: Event & { currentTarget: HTMLInputElement }) {
        const [, sign, digits] = e.currentTarget.value.replace(',', '.').match(/^\s*([-−+]?)\s*(.*)$/)!;
        if (sign) {
            turn(score, (sign === '+') === (typedMinus.means === 'takes'));
            flashes[score.idx] = (flashes[score.idx] ?? 0) + 1; // the switch shows what the sign did
            e.currentTarget.value = digits;
        }
        const value = parseFloat(digits);
        if (value >= 0) put(score, value);
    }
    function remove() {
        const { choice } = open, { cases } = set, first = base;
        price.open = undefined;
        for (const { score } of cases) dropCase(choice, priceSet(choice, first)!, score);
        dropPrice(choice, first);
    }

    /** The condition is chosen by clicking cards; then the amount for it is written here. */
    function askCase(score?: Score, when: Requireds[] = []) {
        priceWhen.ask = { choice: open.choice, base, score, at: open.at };
        rule.data = { id: PRICE_RULE, requireds: $state.snapshot(when) } as never;
        price.open = undefined;
    }
    $effect(() => {
        const asked = rule.data as { id?: string; requireds: Requireds[] } | undefined;
        if (asked?.id === PRICE_RULE) return () => { chosen = $state.snapshot(asked.requireds) as Requireds[]; };
        untrack(() => {
            const { ask } = priceWhen;
            priceWhen.ask = undefined;
            if (!ask) return;
            const { choice, at } = ask, now = priceSet(choice, ask.base);
            if (!now || !choice.scores.includes(ask.base)) return;
            let { score } = ask;
            if (chosen.length && score) changeCase(choice, now, score, chosen);
            else if (chosen.length) score = addCase(choice, now, chosen);
            chosen = [];
            const card = document.querySelector<HTMLElement>(`[data-card="${CSS.escape(choice.id)}"]`);
            if (!rule.data) price.open = { choice, score: score ?? ask.base, at: at.isConnected ? at : card ?? at };
        });
    });
    let chosen: Requireds[] = [];

    function place() {
        if (!open || !node) return;
        const at = open.at.getBoundingClientRect();
        const { width, height } = node.getBoundingClientRect();
        x = Math.max(6, Math.min(innerWidth - width - 6, at.left + at.width / 2 - width / 2));
        y = at.bottom + 6 + height < innerHeight ? at.bottom + 6 : at.top - height - 6;
    }
    $effect(() => {
        if (!open || !node) return;
        place();
        if (isNarrow()) showAbove(open.at, node);
    });
    function outside(e: PointerEvent) {
        const at = e.target as Node;
        if (open && !node?.contains(at) && !open.at.contains(at)) {
            endEditingWithClick();
            price.open = undefined;
        }
    }
    function focus(input: HTMLInputElement) {
        if (isTouch()) return; // − and + are enough, the keyboard would cover the card
        input.focus({ preventScroll: true });
        input.select();
    }
</script>

<style>
    .price-editor {
        position:fixed; z-index:62; display:flex; flex-direction:column; align-items:stretch; gap:2px; padding:4px; border-radius:10px;
        color:var(--ink, #202127); background:var(--panel, #d5d6da); border:1px solid #80838b66; box-shadow:0 4px 16px #0004; font:14px/1.4 system-ui;
    }
    .line { display:flex; flex-wrap:wrap; align-items:center; gap:2px; }
    .case { border-radius:6px; }
    .case.now { background:#85889426; }
    .line button:last-child { margin-left:auto; }
    button.when { max-width:210px; padding:0 8px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-align:left; }
    .more { opacity:.75; }
    button:disabled { opacity:.45; }
    button { min-width:34px; height:34px; border:0; border-radius:6px; background:transparent; color:inherit; font:inherit; }
    .step { font-size:20px; }
    .key { opacity:.6; }
    .key.has { opacity:1; background:#85889430; }
    button:hover { background:#85889438; }
    .kind { display:flex; padding:2px; border-radius:8px; background:#85889430; }
    .kind button { height:30px; padding:0 8px; font-weight:600; opacity:.55; }
    .kind [aria-checked=true] { background:var(--input, #fff); opacity:1; }
    .flash { animation:flash .9s ease-out; }
    @keyframes flash { 0%, 45% { box-shadow:0 0 0 3px var(--accent, #2f6fd0); } 100% { box-shadow:0 0 0 3px transparent; } }
    input, select { height:34px; border:0; border-radius:6px; background:var(--input, #fff); color:inherit; }
    input { width:64px; text-align:center; font-size:17px; font-weight:600; }
    select { max-width:130px; padding:0 6px; }
    .note { padding:6px 10px; }
    @media (prefers-reduced-motion:no-preference) {
        .price-editor { animation:grow .14s ease-out; transform-origin:50% 0; }
        @keyframes grow { from { opacity:0; transform:scale(.9); } }
    }
</style>
