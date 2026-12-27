<!-- The everyday settings of a card, beside it; the rest is one button away (AllSettings.svelte). -->
<SidePanel {at} side label="Card settings" title={isPicture(choice) ? 'Picture' : choiceName(choice)} {onclose}
    tools={[{ name: 'All settings', act: openAll }, { name: 'Copy', act: copy }, { name: 'Delete', act: drop }]}>
    <section>
        <PictureButtons item={choice} {row} {onclose} />
        {#if choice.image && !isPicture(choice)}<PicturePlace kind="choice" template={choice.template} onpick={(template) => choice.template = template} />{/if}
    </section>
    {#if isPicture(choice)}<LoosePanel {row} {choice} />
    {:else}
    <section>
        <h4>The player can take it</h4>
        <div class="line" role="group" aria-label="The player can take it">
            <button aria-pressed={taken === 'once'} disabled={choice.isActive} onclick={() => setTaken('once')}>Once</button>
            <button style:flex="1.7" aria-pressed={taken === 'many'} disabled={choice.isActive} onclick={() => setTaken('many')}>Several times</button>
            <button aria-pressed={taken === 'info'} disabled={choice.isActive} onclick={() => setTaken('info')}>Never</button>
        </div>
        {#if choice.isActive}<small>It is taken now: click the card first, then change this.</small>
        {:else if taken === 'many' && choice.isMultipleUseVariable}
            <label class="line">At most <input type="number" min="1" value={choice.numMultipleTimesPluss} oninput={(e) => { const n = Math.trunc(e.currentTarget.valueAsNumber); if (n > 0) choice.numMultipleTimesPluss = n; }} /> times</label>
        {:else if taken === 'info'}<small>Only a text to read.</small>{/if}
    </section>
    <section>
        <h4>Prices</h4>
        {#each (choice.scores ?? []).filter((score) => !isMemory(score)) as score (score)}
            <button class="item" onclick={(e) => { if (isSimple(score)) price.open = { score, choice, at: e.currentTarget }; else openAll(); }}><span>{score.beforeText} <b>{isSimple(score) ? Math.abs(score.value) : '…'}</b> {score.afterText}</span>{#if score.requireds.length}<Icon name="key" />{/if}</button>
        {/each}
        <button class="item add" onclick={newPrice}>+ Price</button>
    </section>
    {/if}
    <section>
        <h4>Needs</h4>
        {#each choice.requireds as rule (rule)}<button class="item" onclick={needs}><span>{reqSentence(rule)}</span></button>{/each}
        <button class="item add" onclick={needs}><svg class="sign" viewBox="0 0 24 24" aria-hidden="true"><path d={KEY}/></svg>{choice.requireds.length ? 'Change' : '+ Requirement'}</button>
    </section>
    {#if !isPicture(choice)}
    <Deeds {choice} {openAll} {pickFor} />
    {#if choice.talk}
    <section>
        <h4>Dialogue</h4>
        <button class="item add" onclick={() => { const it = choice; onclose(); talk.open = it; }}>{choice.talk ? 'Change' : '+ Dialogue in this card'}</button>
    </section>
    {/if}
    {#if choice.editorFree}<LoosePanel {row} {choice} />{/if}
    {/if}
</SidePanel>

<script lang="ts">
    import Icon from './Icon.svelte';
    import { tick } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { isPicture } from '$lib/store/editor/free';
    import { choiceName } from '$lib/store/editor/labels';
    import { putPrice } from '$lib/store/editor/objects';
    import { deleteChoice } from '$lib/store/editor/rows';
    import { toggle } from '$lib/store/editor/stamps';
    import { isMemory, type CardList } from '$lib/store/editor/deeds';
    import Deeds from './Deeds.svelte';
    import PictureButtons from './PictureButtons.svelte';
    import PicturePlace from './PicturePlace.svelte';
    import LoosePanel from './LoosePanel.svelte';
    import { cardPick, isSimple, openForm, price } from './price.svelte';
    import { reqSentence } from './req-sentence';
    import { rule } from './rule.svelte';
    import { talk } from './writing.svelte';
    import { KEY } from './icons';
    import { shelveCard } from './shelf-out';
    import SidePanel from './SidePanel.svelte';

    let { row, choice, at, onclose }: { row: Row; choice: Choice; at: HTMLElement; onclose: () => void } = $props();
    const taken = $derived(choice.isNotSelectable ? 'info' : choice.isSelectableMultiple ? 'many' : 'once');
    function setTaken(next: string) {
        if (next === taken) return;
        if (choice.isNotSelectable) toggle({ kind: 'info' }, choice);
        if (choice.isSelectableMultiple !== (next === 'many') && (choice.isSelectableMultiple || next === 'many')) toggle({ kind: 'many' }, choice);
        if (next === 'info') toggle({ kind: 'info' }, choice);
    }
    async function newPrice(e: MouseEvent) {
        const list = (e.currentTarget as Element).parentElement!;
        // One price in each kind of points: the next kind, or the one that is there already.
        const free = (id: string | undefined) => !!id && !choice.scores?.some((score) => score.id === id);
        const point = free(price.lastPoint) ? price.lastPoint : app.pointTypes.find(({ id }) => free(id))?.id;
        const old = !point ? choice.scores?.find((score) => isSimple(score) && !isMemory(score)) : undefined;
        const score = old ?? putPrice(choice, point, 5);
        await tick();
        const shown = choice.scores.filter((one) => !isMemory(one)).indexOf(score);
        price.open = { score, choice, at: list.querySelectorAll<HTMLElement>('.item:not(.add)')[shown] };
    }
    // Closed first; then there are no `row` and `choice` any more.
    function copy() {
        const it = choice;
        onclose();
        return shelveCard(it);
    }
    function drop() {
        const [from, it] = [row, choice];
        onclose();
        deleteChoice(from, it);
    }
    function needs() {
        const it = choice;
        onclose();
        rule.data = it;
    }
    function pickFor(key: CardList) {
        const open = { row, choice, at };
        onclose();
        cardPick.open = { ...open, key };
    }
    function openAll() {
        const [at, it] = [row, choice];
        onclose();
        openForm(at, it);
    }
</script>

<style>
    .item { display:flex; align-items:center; gap:8px; width:100%; min-height:34px; height:auto !important; margin-bottom:5px; padding:5px 10px; text-align:left; }
    .item span { flex:1; }
    .add { margin:0; justify-content:center; background:transparent !important; box-shadow:inset 0 0 0 1px #8886; }
    .add:hover { background:#85889438 !important; }
    label { gap:8px; margin-top:7px; }
    label input { width:70px; text-align:center; }
</style>
