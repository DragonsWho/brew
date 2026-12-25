<!-- Cards that another card takes or drops, clicked on the page. -->
<svelte:window onclickcapture={pick} ondblclickcapture={hold} onmousedowncapture={hold} onkeydowncapture={(e) => { if (e.key === 'Escape') { e.stopPropagation(); done(); } }} />
<svelte:element this={'style'}>{marks}</svelte:element>
<div bind:this={node} class="pick-cards" role="dialog" aria-label="Choose cards">
    <span><b>{choiceName(choice)}</b> {key === 'activateThisChoice' ? 'takes' : 'drops'}</span>
    {#each cards as { id, name } (id)}<span class="chip">{name}<button aria-label="Remove {t(name)}" onclick={() => toggleCard(choice, key, id)}><Icon name="x" /></button></span>{:else}<span class="ask">click cards on the page</span>{/each}
    {#if groups.length}<select aria-label="Group" value="" onchange={(e) => { toggleCard(choice, key, e.currentTarget.value); e.currentTarget.value = ''; }}><option value="" hidden>+ Group</option>{#each groups as { id, name } (id)}<option value={id}>{name || id}</option>{/each}</select>{/if}
    <button class="done" onclick={done}>Done</button>
</div>

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { app } from '$core/store/state/app.svelte';
    import type { Choice } from '$core/store/types';
    import { cardsOf, toggleCard, type CardList } from '$lib/store/editor/deeds';
    import { choiceName } from '$lib/store/editor/labels';
    import { markInList } from './rule.svelte';

    let { choice, key, done }: { choice: Choice; key: CardList; done: () => void } = $props();
    let node: HTMLElement;
    const cards = $derived(cardsOf(choice, key));
    const groups = $derived(app.groups.filter(({ id, elements }) => elements.length && !cards.some((one) => one.id === id)));

    const cardAt = (e: Event) => (node.contains(e.target as Node) ? null : (e.target as Element).closest<HTMLElement>('[data-card], [data-pick]'));
    function hold(e: Event) {
        if (!cardAt(e)) return;
        e.preventDefault();
        e.stopPropagation();
    }
    function pick(e: MouseEvent) {
        const card = cardAt(e);
        hold(e);
        if (card) toggleCard(choice, key, (card.dataset.card ?? card.dataset.pick)!);
    }
    const marks = $derived.by(() => {
        const at = (id: string) => `[data-card="${CSS.escape(id)}"]`, color = key === 'activateThisChoice' ? '#1f8a4c' : '#c62839';
        return `[data-pick]{cursor:copy !important}[data-card],[data-card] *{cursor:copy !important}[data-card]:hover{outline:3px solid ${color} !important;outline-offset:-3px}`
            + cards.map(({ id }) => `${at(id)}{outline:3px solid ${color} !important;outline-offset:-3px}` + markInList(id, color)).join('')
            + `${at(choice.id)}{outline:3px dashed var(--action, #454955) !important;outline-offset:-3px}`;
    });
</script>

<style>
    .pick-cards {
        position:fixed; z-index:63; left:50%; bottom:66px; transform:translateX(-50%); display:flex; flex-wrap:wrap; align-items:center; gap:6px; max-width:min(760px, calc(100vw - 12px)); max-height:40vh; overflow:auto;
        padding:10px 12px 10px 16px; border-radius:14px; color:var(--ink, #202127); background:var(--panel, #d5d6da); border:1px solid #80838b66; box-shadow:0 8px 32px #0006; font:14px/1.4 system-ui;
    }
    .ask { opacity:.75; }
    .chip { display:inline-flex; align-items:center; padding-left:10px; border-radius:15px; background:var(--action, #454955); color:#fff; }
    button, select { height:30px; border:0; border-radius:7px; background:transparent; color:inherit; font:inherit; }
    select { max-width:120px; background:var(--input, #fff); }
    .chip button { padding:0 9px 0 5px; }
    .done { margin-left:10px; padding:0 16px; background:var(--action, #454955); color:#fff; }
</style>
