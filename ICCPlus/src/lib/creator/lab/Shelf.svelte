<!-- The shelf (store/editor/shelf.svelte.ts): things at hand. From it they are dragged onto the page, also of another tab, or clicked and then put. -->
<SideDrawer title="Shelf" width={340} {onclose}>
    <div class="shelf" data-shelf role="group" aria-label="Things on the shelf">
        <div class="which" role="group" aria-label="Which shelf">
            {#each [[false, 'This game'], [true, 'All games']] as const as [all, name] (name)}
                <button aria-pressed={isCommon() === all} class:onto={onto === all} onclick={() => shelf.isCommon = all}
                    ondragover={(e) => { if (shelf.held && isCommon() !== all) { e.preventDefault(); onto = all; } }} ondragleave={() => onto = undefined}
                    ondrop={(e) => { onto = undefined; if (!shelf.held || isCommon() === all) return; e.preventDefault(); shelve(shelf.held, all); }}>{t(name)}</button>
            {/each}
        </div>
        {#if shelf.error}<p class="error" role="alert">{shelf.error}</p>{/if}
        {#each KINDS as [kind, title] (kind)}
            {@const list = things.filter((it) => it.kind === kind)}
            {#if list.length}
                <h4>{t(title)}</h4>
                {#each list as it (it.id)}
                    <div class="thing" class:held={shelf.held?.id === it.id} role="group" draggable={renamed !== it.id}
                        ondragstart={(e) => lift(e, it)} ondragend={() => shelf.held = undefined}>
                        {#if renamed === it.id}<input aria-label="Name" value={it.name ?? ''} placeholder={nameOfThing({ ...it, name: undefined }, reqSentence)} {@attach (el) => el.focus()} onblur={(e) => { rename(it, e.currentTarget.value); renamed = undefined; }} onkeydown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); e.currentTarget.blur(); } }} />
                        {:else}<button class="name" title={HOW[kind]} data-pick={kind === 'card' && it.of && !isForeign(it) && choiceMap.has(it.of) ? it.of : undefined} onclick={() => put(it)}>{#if it.data.image}{#key it.data.image}<u {@attach thumb(it, it.data.image)}></u>{/key}{/if}<span>{nameOfThing(it, reqSentence)}{#if kind === 'row'}<small>{it.data.objects.length} {many(it.data.objects.length, 'card', 'cards')}</small>{:else if it.name && kind === 'rules'}<small>{nameOfThing({ ...it, name: undefined }, reqSentence)}</small>{/if}</span></button>{/if}
                        <button class="small" aria-label="Name it" title="Name it" onclick={() => renamed = it.id}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500"/></svg></button>
                        <button class="small" aria-label="Take it off the shelf" title="Take it off the shelf" onclick={() => takeOff(it)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
                    </div>
                {/each}
            {/if}
        {/each}
        {#if !things.length}<p class="empty">Nothing here yet. Drag a card, a section or a price onto this panel, or press Copy in their windows.</p>
        {:else}<p>Drag it onto the game: a card between cards, or onto a card that shall need it. Or click it, then the place. It works in another tab with Brew, too.</p>{/if}
        {#if isCommon()}<p>{account.isOn ? 'This shelf is in your account on cyoa.cafe, too: your other devices have it.' : hasAccounts ? 'This shelf is in this browser. Connect cyoa.cafe in Save and open, and your other devices have it, too.' : 'This shelf is in this browser, for all your games.'}</p>{/if}
    </div>
</SideDrawer>

<script lang="ts">
    import { choiceMap } from '$core/store/state/app.svelte';
    import { account, hasAccounts } from '$lib/store/editor/account.svelte';
    import { isCommon, isForeign, MIME, nameOfThing, packed, rename, shelf, shelve, takeOff, thingsOn, typeOf, giveRules, type Thing, type ThingKind } from '$lib/store/editor/shelf.svelte';
    import { many, t } from '$lib/store/editor/words.svelte';
    import { stampOn } from './price.svelte';
    import { reqSentence } from './req-sentence';
    import { rule } from './rule.svelte';
    import SideDrawer from './SideDrawer.svelte';
    import { thumb } from './thumbs';

    let { onclose }: { onclose: () => void } = $props();
    const KINDS: [ThingKind, string][] = [['card', 'Cards'], ['row', 'Sections'], ['rules', 'Requirements'], ['price', 'Prices']];
    const HOW = $derived({ card: t('Drag it, or click and choose its place'), row: t('Drag it, or click and choose its place'), rules: t('Drag it onto a card, or click and then click cards'), price: t('Drag it onto a card, or click and then click cards') });
    const things = $derived(thingsOn(isCommon()));
    let renamed = $state<string>(), onto = $state<boolean>();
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
    :global(.drawer:has([data-shelf])) { z-index:63 !important; }
    .shelf { min-height:100%; padding:0 16px 24px; font:14px/1.4 system-ui; }
    .which { display:flex; gap:4px; margin-bottom:10px; }
    .which button { flex:1; min-height:36px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .which button[aria-pressed=true] { background:var(--action); color:#fff; }
    .which .onto { outline:2px dashed currentColor; outline-offset:-4px; }
    h4 { margin:14px 0 5px; font:600 13px system-ui; }
    p { margin:14px 0 0; font-size:13px; opacity:.8; }
    .empty { padding:26px 16px; border:2px dashed #8887; border-radius:11px; text-align:center; }
    .error { color:#b3261e; opacity:1; }
    :global(.studio-dark) .error { color:#ff8f9b; }
    .thing { display:flex; align-items:center; margin-bottom:5px; border-radius:9px; background:var(--input); cursor:grab; }
    .thing.held { opacity:.45; }
    .name { flex:1; min-width:0; display:flex; align-items:center; gap:9px; min-height:38px; padding:4px 4px 4px 11px; border:0; background:transparent; color:inherit; font:inherit; text-align:left; cursor:inherit; }
    .name span { min-width:0; overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:3; line-clamp:3; overflow-wrap:anywhere; }
    .name small { display:block; font-size:12.5px; opacity:.7; }
    u { flex:none; width:44px; height:32px; margin-left:-5px; border-radius:5px; background:#8883 center / cover no-repeat; }
    .small { flex:none; display:grid; place-items:center; width:30px; height:34px; padding:0; border:0; border-radius:8px; background:transparent; color:inherit; opacity:.6; }
    .small:hover { opacity:1; background:#85889438; }
    svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    input { flex:1; min-width:0; height:38px; padding:0 11px; border:0; border-radius:9px; background:transparent; color:inherit; font:inherit; }
    @media (max-width:650px) { .name, .which button { min-height:44px; } .small { width:42px; height:44px; } input { font-size:16px; } }
</style>
