<!-- The shelf (store/editor/shelf.svelte.ts): a tray over the bar with the points, things lie on it as small cards. From it they are dragged onto the
     page, also of another tab, or clicked and then put; meanwhile only its head is left, so that the page can be seen. -->
<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.mdc-dialog--open, .aim, .veil, .side-panel, .price-editor, .point-editor, .rule-editor')) onclose(); }} onresize={look} />
<div class="tray" class:high={!!rule.data} class:low={shelf.isOut && !rule.data} data-shelf role="group" aria-label="Shelf" style:--under="{under}px" onpointerdown={() => shelf.isOut = false}>
    <header>
        <div class="which" role="group" aria-label="Which shelf">
            {#each [[false, 'This game'], [true, 'All games']] as const as [all, name] (name)}
                <button aria-pressed={isCommon() === all} class:onto={onto === all} title={all ? where : undefined} onclick={() => shelf.isCommon = all}
                    ondragover={(e) => { if (shelf.held && isCommon() !== all) { e.preventDefault(); onto = all; } }} ondragleave={() => onto = undefined}
                    ondrop={(e) => { onto = undefined; if (!shelf.held || isCommon() === all) return; e.preventDefault(); shelve(shelf.held, all); }}>{t(name)}</button>
            {/each}
        </div>
        {#if shelf.error}<p class="error" role="alert">{shelf.error}</p>{:else}<p>{#if things.length}Drag it onto the game, or click it and then the place{/if}</p>{/if}
        <button class="close" aria-label="Close the shelf" title="Close" onclick={onclose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </header>
    <div class="things">
        {#each things as it (it.id)}
            {@const { kind, data } = it}
            <div class="thing" data-kind={kind} class:held={shelf.held?.id === it.id} role="group" draggable="true" oncontextmenu={(e) => { if (e.shiftKey) return; e.preventDefault(); e.stopPropagation(); edit(it, e); }} ondragstart={(e) => lift(e, it)} ondragend={() => shelf.held = undefined}>
                <button class="name" title="{nameOfThing(it, reqSentence)}: {HOW[kind]}" data-pick={kind === 'card' && it.of && !isForeign(it) && choiceMap.has(it.of) ? it.of : undefined} onclick={() => put(it)}>
                    {#if data.image}{#key data.image}<u {@attach thumb(it, data.image)}></u>{/key}{/if}
                    <b>{#if ICONS[kind]}<svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[kind]}/></svg>{/if}{nameOfThing(it, reqSentence)}</b>
                    {#if kind === 'row'}<small>{data.objects.length} {many(data.objects.length, 'card', 'cards')}</small>
                    {:else if kind === 'card'}{#if data.scores?.length}<small class="cost">{nameOfThing({ ...it, kind: 'price', data: data.scores }, reqSentence)}</small>{/if}
                    {:else if kind === 'rules' && it.name}<small>{nameOfThing({ ...it, name: undefined }, reqSentence)}</small>{/if}
                </button>
                {#if kind !== 'rules'}<button class="note" class:none={!it.name} title={it.name ? 'Your note' : undefined} onclick={(e) => edit(it, e, true)}>{it.name || t('+ note')}</button>{/if}
                <span class="tools">
                    <button aria-label="Change it here" title="Change it here (right click)" onclick={(e) => edit(it, e)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500"/></svg></button>
                    <button aria-label="Take it off the shelf" title="Take it off the shelf" onclick={() => takeOff(it)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
                </span>
            </div>
        {:else}<p class="empty">Nothing here yet. Drag a card, a section or a price here, or press Copy in their windows.</p>{/each}
    </div>
</div>
{#if open}{#key open}<ShelfPanel {...open} onclose={() => open = undefined} onrules={askRules} />{/key}{/if}

<script lang="ts">
    import { onMount, untrack } from 'svelte';
    import { choiceMap } from '$core/store/state/app.svelte';
    import type { GlobalRequirement } from '$core/store/types';
    import { copyOf } from '$lib/store/editor/objects';
    import { account, hasAccounts } from '$lib/store/editor/account.svelte';
    import { isCommon, isForeign, MIME, nameOfThing, changeThing, packed, shelf, shelve, takeOff, thingsOn, typeOf, giveRules, type Thing, type ThingKind } from '$lib/store/editor/shelf.svelte';
    import { many, t } from '$lib/store/editor/words.svelte';
    import { TOOLS } from './bar.svelte';
    import { KEY } from './icons';
    import { stampOn } from './price.svelte';
    import { reqSentence } from './req-sentence';
    import { rule } from './rule.svelte';
    import ShelfPanel from './ShelfPanel.svelte';
    import { thumb } from './thumbs';

    let { onclose }: { onclose: () => void } = $props();
    const ICONS: Partial<Record<ThingKind, string>> = { row: 'M3 4h18v16H3zM3 9h18', rules: KEY, price: TOOLS.price.path };
    const HOW = $derived({ card: t('Drag it, or click and choose its place'), row: t('Drag it, or click and choose its place'), rules: t('Drag it onto a card, or click and then click cards'), price: t('Drag it onto a card, or click and then click cards') });
    const where = $derived(account.isOn ? t('This shelf is in your account on cyoa.cafe, too: your other devices have it.') : hasAccounts ? t('This shelf is in this browser. Connect cyoa.cafe in Save and open, and your other devices have it, too.') : t('This shelf is in this browser, for all your games.'));
    const things = $derived(thingsOn(isCommon()));
    let open = $state.raw<{ it: Thing; at: HTMLElement; isNote?: boolean }>(), onto = $state<boolean>();
    const edit = (it: Thing, e: MouseEvent, isNote = false) => { open = { it, at: (e.currentTarget as Element).closest<HTMLElement>('.thing') ?? e.currentTarget as HTMLElement, isNote }; };
    // Its requirements are set in the usual window, as those with a name of their own; closed, they go back to the shelf.
    let asked = $state.raw<{ id: string; list: GlobalRequirement }>();
    function askRules(id: string) {
        const it = things.find((one) => one.id === id);
        if (!it) return;
        const list: GlobalRequirement = $state({ id: '', name: nameOfThing(it, reqSentence), requireds: copyOf(it.kind === 'rules' ? it.data : it.data.requireds ?? []) });
        asked = { id, list };
        rule.data = list;
    }
    $effect(() => {
        if (!asked || rule.data === asked.list) return;
        const { id, list } = asked, it = things.find((one) => one.id === id);
        asked = undefined;
        if (it) untrack(() => changeThing(it, it.kind === 'rules' ? copyOf(list.requireds) : { ...copyOf(it.data), requireds: copyOf(list.requireds) }, it.name));
    });
    // Over the bar, if that is at the bottom.
    let under = $state(0);
    function look() {
        const bar = document.querySelector('.pointBar')?.getBoundingClientRect();
        under = bar && bar.height && bar.bottom > innerHeight - 20 ? innerHeight - bar.top : 0;
    }
    onMount(() => {
        look();
        const bar = document.querySelector('.pointBar'), sizes = new ResizeObserver(look);
        if (bar) sizes.observe(bar);
        return () => sizes.disconnect();
    });
    function lift(e: DragEvent, it: Thing) {
        if (!e.dataTransfer) return;
        const text = JSON.stringify(packed(it));
        e.dataTransfer.setData(typeOf(it.kind), text);
        e.dataTransfer.setData(MIME, text);
        e.dataTransfer.effectAllowed = 'copy';
        shelf.held = it;
    }
    function put(it: Thing) {
        // While requirements are set a card of this game is chosen by its data-pick (RuleEditor), a set goes in as it is.
        if (rule.data && it.kind === 'rules') giveRules(it, rule.data);
        else stampOn.thing = it;
    }
</script>

<style>
    * { box-sizing:border-box; }
    .tray { position:fixed; z-index:62; left:50%; bottom:calc(var(--under) + 8px); width:min(1080px, calc(100vw - 24px)); transform:translateX(-50%); padding:8px 10px 10px; border:1px solid #80838b66; border-radius:14px; color:var(--ink); background:var(--panel); box-shadow:0 8px 32px #0006; font:14px/1.35 system-ui; }
    /* The window of the requirements is at the bottom then. */
    .high { top:calc(var(--bar, 0px) + 10px); bottom:auto; }
    header { display:flex; align-items:center; gap:12px; }
    header p { flex:1; min-width:0; margin:0; font-size:13px; opacity:.7; text-align:center; }
    header .error { color:#b3261e; opacity:1; }
    :global(.studio-dark) header .error { color:#ff8f9b; }
    button { border:0; background:transparent; color:inherit; font:inherit; }
    .which { flex:none; display:flex; gap:3px; padding:3px; border-radius:10px; background:var(--input); }
    .which button { min-height:30px; padding:0 13px; border-radius:7px; }
    .which button[aria-pressed=true] { background:var(--action); color:#fff; }
    .which .onto { outline:2px dashed currentColor; outline-offset:-3px; }
    .close { flex:none; display:grid; place-items:center; width:34px; height:34px; padding:0; border-radius:8px; }
    .close:hover { background:#85889438; }
    .things { display:flex; flex-wrap:wrap; align-items:stretch; gap:9px; max-height:min(270px, 38vh); margin-top:2px; padding:9px 7px 4px 2px; overflow:auto; }
    .empty { flex:1; margin:0; padding:26px 16px; border:2px dashed #8887; border-radius:11px; text-align:center; opacity:.8; }
    .thing { position:relative; display:flex; flex-direction:column; width:140px; min-height:92px; border:1px solid #80838b55; border-radius:10px; background:var(--input); cursor:grab; }
    .thing:hover { border-color:#80838bcc; }
    .thing.held { opacity:.45; }
    /* Not classes: Bootstrap has a .card and a .row of its own. */
    [data-kind=row] { box-shadow:3px 3px 0 -1px var(--input), 3px 3px 0 0 #80838b88; }
    .name { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; width:100%; min-height:0; padding:8px; cursor:inherit; text-align:center; }
    .name:has(u) { justify-content:flex-start; padding-top:0; }
    u { flex:none; align-self:stretch; height:54px; margin:0 -8px 3px; border-radius:9px 9px 0 0; background:#8883 center / cover no-repeat; }
    b, small { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; line-clamp:2; max-width:100%; overflow:hidden; overflow-wrap:anywhere; }
    b { font-weight:600; }
    [data-kind=rules] b { -webkit-line-clamp:4; line-clamp:4; font-weight:500; font-size:13px; }
    b svg { display:inline-block; width:14px; height:14px; margin-right:5px; vertical-align:-2px; opacity:.75; }
    small { font-size:12px; line-height:1.3; opacity:.7; }
    .cost { opacity:.9; }
    .note { padding:3px 8px 4px; border-top:1px dashed #8886; font-size:12px; font-style:italic; text-align:center; overflow-wrap:anywhere; opacity:.85; }
    .none { border-color:transparent; opacity:0; }
    .thing:is(:hover, :focus-within) .none { opacity:.6; }
    :global(.tray ~ .side-panel) { z-index:64; }
    .tools { position:absolute; top:-9px; right:-6px; display:flex; gap:1px; border-radius:7px; background:var(--panel); box-shadow:0 1px 5px #0005; opacity:0; transition:opacity .12s; }
    .thing:is(:hover, :focus-within) .tools { opacity:1; }
    .tools button { display:grid; place-items:center; width:25px; height:25px; padding:0; border-radius:7px; }
    .tools button:hover { background:#85889450; }
    svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    /* Something of it is on its way: the page is what counts. Not display:none, or the browser would drop what it drags. */
    .low .things { height:0; margin:0; padding:0; overflow:hidden; }
    @media (hover:hover) { .low:hover .things { height:auto; margin-top:2px; padding:9px 7px 4px 2px; overflow:auto; } }
    @media (max-width:650px) {
        .tray { bottom:calc(var(--under) + 6px); width:calc(100vw - 12px); }
        header p:not(.error) { visibility:hidden; height:20px; overflow:hidden; }
        .which button { min-height:38px; }
        .close { width:44px; height:44px; }
        .things { flex-wrap:nowrap; overflow:auto hidden; }
        .thing { flex:none; min-height:104px; }
    }
    @media (hover:none) { .none { opacity:.6; } .tools { opacity:1; gap:4px; background:none; box-shadow:none; } .tools button { width:34px; height:30px; background:var(--panel); box-shadow:0 1px 5px #0005; } .name:not(:has(u)) { padding-top:26px; } }
    @media (prefers-reduced-motion:no-preference) {
        .tray { animation:up .16s ease-out; }
        @keyframes up { from { opacity:0; translate:0 14px; } }
    }
</style>
