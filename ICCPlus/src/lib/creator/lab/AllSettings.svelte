<!-- All settings of a card or a row at the side of the page: what is set stands open, the rest folds, a search finds it. -->
{#if isThere}
    <SideDrawer title={choice ? choiceName(choice) : rowName(row)} label={choice ? 'All settings of the card' : 'All settings of the row'} about={() => (choice ? document.querySelector(`[data-place-row] [data-card="${CSS.escape(choice.id)}"]`) : undefined)} {onclose}>
        <div class="all">
            <input type="search" placeholder="Find a setting…" aria-label="Find a setting" bind:value={query} />
            {#key choice ?? row}
                {#if choice}
                    {#if isTaken}<p class="note">It is taken now: some settings wait until it is given back. Click it on the page.</p>{/if}
                    {#if !query.trim()}
                        <h4>Prices</h4>
                        {#each choice.scores ?? [] as score (score.idx)}
                            {@render entry(score, `${pointName(score)} ${isSimple(score) ? score.value : '…'}`, () => removeScore(choice, choice.scores.indexOf(score)), prices, needs(score))}
                        {/each}
                        <button class="add" disabled={isTaken} onclick={() => { open = putPrice(choice, price.lastPoint, 5); }}>+ Price</button>
                        <h4>Needs</h4>
                        <button class="add" class:is={choice.requireds.length} onclick={() => ask(choice)}>{choice.requireds.map(reqSentence).join(', ') || '+ Requirement'}</button>
                        <h4>Groups</h4>
                        <div class="chips">
                            {#each choice.groups ?? [] as id, i (id + i)}<span class="chip">{app.groups.find((group) => group.id === id)?.name || id}<button disabled={isTaken} aria-label="Leave the group" onclick={() => leaveGroup(choice, 'groups', i)}><Icon name="x" /></button></span>{/each}
                            <select aria-label="Add to a group" disabled={isTaken} value="" onchange={(e) => { joinGroup(choice, 'groups', e.currentTarget.value); e.currentTarget.value = ''; }}>
                                <option value="" hidden>+ Group</option>
                                {#each app.groups.filter(({ id }) => !choice.groups?.includes(id)) as group (group.id)}<option value={group.id}>{group.name || group.id}</option>{/each}
                            </select>
                        </div>
                        <h4>Parts</h4>
                        {#each choice.addons ?? [] as addon, i (addon)}
                            {@render entry(addon, plainText(addon.title) || plainText(addon.text).slice(0, 40) || `Part ${i + 1}`, () => removeAddon(choice, i), PART, needs(addon), i)}
                        {/each}
                        <button class="add" onclick={() => { open = addAddon(choice); }}>+ Part</button>
                        {#if choice.addons?.length}<Fields of={choice} fields={PARTS} flat />{/if}
                    {/if}
                    {@render also()}
                    <Fields of={choice} fields={[...CARD, ...CARD_PLACE]} {isTaken} {query} />
                {:else}
                    {#if !query.trim()}
                        <h4>Needs</h4>
                        <button class="add" class:is={row.requireds.length} onclick={() => ask(row)}>{row.requireds.map(reqSentence).join(', ') || '+ Requirement'}</button>
                    {/if}
                    {@render also()}
                    <Fields of={row} fields={ROW} {query} />
                {/if}
                {#if !query.trim()}
                    <details>
                        <summary>Name and id</summary>
                        <label class="pair">Your name for it<input value={(choice ?? row).debugTitle ?? ''} oninput={(e) => (choice ?? row).debugTitle = e.currentTarget.value} /></label>
                        <label class="pair">Id<input disabled={isTaken} value={(choice ?? row).id} onchange={(e) => rename(e.currentTarget)} /></label>
                        <small>Players never see them. Saved builds find a card by its id: change it before you publish.</small>
                    </details>
                    <details>
                        <summary>Move, copy, sort</summary>
                        <label class="pair">{choice ? 'To the row' : 'All cards to'}<select bind:value={target}><option value="">Choose a row</option>{#each others as other (other.id)}<option value={other.id}>{rowName(other)}</option>{/each}</select></label>
                        <div class="two"><button disabled={!target} onclick={() => send(false)}>Copy</button><button disabled={!target || isTaken} onclick={() => send(true)}>Move</button></div>
                        {#if !choice}<label class="pair">Sort the cards<select value="" onchange={(e) => { sortCards(row, e.currentTarget.value); e.currentTarget.value = ''; }}><option value="" hidden>By…</option>{#each SORT as [value, text] (value)}<option {value}>{t(text)}</option>{/each}</select></label>{/if}
                    </details>
                {/if}
            {/key}
        </div>
    </SideDrawer>
{/if}

{#snippet also()}
    {#if wished.length}
        <h4>Scene, dialogue, place</h4>
        {#each wished as one (one.name)}<button class="add {one.isOn ? 'is' : ''}" title={one.what} onclick={() => one.act()}>{one.name}</button>{/each}
    {/if}
{/snippet}
{#snippet entry(it: Score | Addon, name: string, remove: () => void, fields: Field[], rules: string, at?: number)}
    <details class="entry" open={open === it} ontoggle={(e) => { if (e.currentTarget.open) open = it; else if (open === it) open = undefined; }}>
        <summary><span>{name}</span></summary>
        {#if open === it}
            <Fields of={it} {fields} {isTaken} flat write={at === undefined && choice ? (values) => writePrice(choice, it as Score, values) : undefined} />
            <button class="add" class:is={it.requireds.length} onclick={() => ask(it)}>{rules || (at === undefined ? '+ Counts only when…' : '+ Shown only when…')}</button>
            {#if at !== undefined && choice}
                {@const part = it as Addon}
                <label class="check"><input type="checkbox" disabled={part.isActive} checked={part.isSelectable} onchange={(e) => { part.isSelectable = e.currentTarget.checked; setSelectable(choice, part, row); }} /> The player can take it</label>
                {#if part.isSelectable}
                    {@const own = part as SelectableAddon}
                    {#each own.scores ?? [] as score (score.idx)}
                        <div class="price"><Fields of={score} fields={PRICE.slice(0, 5)} isTaken={own.isActive} flat write={(values) => writePrice(own, score, values)} /><button class="add" disabled={own.isActive} onclick={() => removeScore(own, own.scores.indexOf(score))}>Delete this price</button></div>
                    {/each}
                    <button class="add" disabled={own.isActive} onclick={() => { addScore(own); own.scores.at(-1)!.id ||= app.pointTypes[0]?.id ?? ''; }}>+ Price</button>
                    <Fields of={own} fields={CARD} isTaken={own.isActive} />
                {/if}
                {#if choice.addons.length > 1}<div class="two"><button disabled={!at} onclick={() => swap(at - 1)}>Up</button><button disabled={at === choice.addons.length - 1} onclick={() => swap(at)}>Down</button></div>{/if}
            {/if}
            <button class="add" disabled={at === undefined ? isTaken : (it as Addon).isActive} onclick={remove}>Delete</button>
        {/if}
    </details>
{/snippet}

<script lang="ts">
    import Icon from './Icon.svelte';
    import { tick } from 'svelte';
    import { isPicture } from '$lib/store/editor/free';
    import { cardOn, letLoose } from './loose.svelte';
    import { sceneEdit } from './scene.svelte';
    import { talk } from './writing.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { app, pointTypeMap, rowMap } from '$core/store/state/app.svelte';
    import { plainText } from '$core/store/text/html';
    import type { Addon, Choice, Row, Score, SelectableAddon } from '$core/store/types';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import { addAddon, addScore, commitChoiceId, commitRowId, insertChoice, joinGroup, leaveGroup, moveChoices, putPrice, removeAddon, removeScore, setSelectable, writePrice } from '$lib/store/editor/objects';
    import type { Target } from '$lib/store/editor/requirements';
    import { sortCards } from '$lib/store/editor/rows';
    import { CARD, CARD_PLACE, PART, PARTS, PRICE, PRICE_TIMES, ROW, type Field } from './fields';
    import Fields from './Fields.svelte';
    import { cardEdit, form, isSimple, price } from './price.svelte';
    import { reqSentence } from './req-sentence';
    import { rule, showCard } from './rule.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { row, choice, onclose }: { row: Row; choice?: Choice; onclose: () => void } = $props();
    const SORT = [['1', 'Wide ones first'], ['2', 'Narrow ones first'], ['3', 'Long texts first'], ['4', 'Short texts first']];
    let query = $state(''), target = $state('');
    let open = $state.raw<object>();
    const isThere = $derived([...app.rows, ...app.backpack].includes(row) && (!choice || row.objects.includes(choice)));
    $effect(() => { if (!isThere) onclose(); });
    const isTaken = $derived(!!choice?.isActive);
    const prices = $derived(choice?.isSelectableMultiple && choice.isMultipleUseVariable ? [...PRICE, ...PRICE_TIMES] : PRICE);
    const others = $derived([...app.rows, ...app.backpack].filter((other) => other !== row));
    const pointName = (score: Score) => pointTypeMap.get(score.id)?.name || 'Points';
    const needs = (it: { requireds: Choice['requireds'] }) => it.requireds.map(reqSentence).join(', ');

    /** What has a window of its own. */
    type Extra = { name: string; what: string; isOn: boolean; act: () => void };
    const extras = $derived.by(() => {
        const it = choice ?? row, list: Extra[] = [], hasWords = choice ? !isPicture(choice) : !row.isButtonRow;
        if (hasWords) list.push({ name: it.scene ? t('Scene: change') : t('+ Scene'), what: t('Layers that change with the choices: a room, a person with several faces'), isOn: !!it.scene, act: openScene });
        if (hasWords) list.push({ name: it.talk ? t('Dialogue: change') : t('+ Dialogue'), what: t('Questions and answers; an answer can take a card'), isOn: !!it.talk, act: openTalk });
        if (choice && !choice.editorFree) list.push({ name: t('Place it anywhere'), what: t('Out of the grid: drag it, size it, turn it. Its rules stay.'), isOn: false, act: setFree });
        return list;
    });
    // The panel is closed first; then there are no `row` and `choice` any more.
    function openScene() {
        const next = { row, choice };
        onclose();
        sceneEdit.open = next;
    }
    function openTalk() {
        const next = choice ?? row;
        onclose();
        talk.open = next;
    }
    const wished = $derived(extras.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase())));
    /** Its window opens: how it stands is set there. */
    async function setFree() {
        const next = { row, choice: choice! };
        onclose();
        letLoose(next.row, [next.choice]);
        await tick();
        const at = cardOn(next.choice);
        if (at) cardEdit.open = { ...next, at };
    }
    /** Set on the page, by clicks; there the card is in sight. */
    function ask(it: object) {
        onclose();
        rule.data = it as Target;
    }
    function rename(field: HTMLInputElement) {
        const it = choice ?? row, from = it.id;
        it.id = field.value.trim();
        if (choice) commitChoiceId(choice, row, from);
        else commitRowId(row, from);
        field.value = it.id;
    }
    function swap(at: number) {
        choice!.addons.splice(at, 2, choice!.addons[at + 1], choice!.addons[at]);
    }
    function send(isMove: boolean) {
        const to = rowMap.get(target);
        if (!to) return;
        if (!choice) {
            if (isMove) moveChoices(row, 0, row.objects.length, to);
            else for (const it of [...row.objects]) insertChoice(to, it);
        } else if (isMove) {
            const [moved] = moveChoices(row, row.objects.indexOf(choice), 1, to);
            form.open = { row: to, choice: moved };
            setTimeout(() => showCard(moved.id));
        } else insertChoice(to, choice);
        target = '';
    }
</script>

<style>
    * { box-sizing:border-box; }
    select { appearance:auto; }
    .all { padding:0 16px 40px; font:14px/1.4 system-ui; }
    h4 { margin:16px 0 6px; font:600 14px system-ui; }
    small { font-size:12.5px; opacity:.72; }
    .note { margin:12px 0 0; padding:9px 12px; border-radius:9px; background:#85889430; }
    button { min-height:34px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    button:disabled { opacity:.5; }
    .add { display:block; width:100%; margin-top:6px; padding:6px 11px; background:transparent; box-shadow:inset 0 0 0 1px #8886; text-align:center; }
    .add.is { background:var(--input); box-shadow:none; text-align:left; }
    button:hover:not(:disabled) { background:#85889438; }
    input:not([type=checkbox]), select { width:100%; min-width:0; height:36px; padding:0 10px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .chips { display:flex; flex-wrap:wrap; gap:5px; }
    .chips select { flex:0 1 110px; width:auto; }
    .chip { display:inline-flex; align-items:center; padding-left:11px; border-radius:17px; background:var(--action); color:#fff; }
    .chip button, .chip button:hover:not(:disabled) { padding:0 11px 0 7px; background:transparent; }
    details:not(.entry) { border-top:1px solid #8883; }
    .all > :global(details:first-of-type) { margin-top:18px; }
    .entry { margin-top:6px; padding:0 11px; border-radius:9px; background:#85889422; }
    .entry[open] { padding-bottom:11px; }
    summary { display:flex; align-items:center; gap:10px; min-height:42px; font-weight:600; cursor:pointer; list-style:none; }
    summary::-webkit-details-marker { display:none; }
    summary::before { content:''; flex:none; width:7px; height:7px; margin:0 2px; border:solid currentColor; border-width:0 2px 2px 0; transform:rotate(-45deg); opacity:.7; }
    details[open] > summary::before { transform:rotate(45deg); }
    .entry summary { min-height:38px; font-weight:400; }
    summary span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .pair { display:grid; grid-template-columns:128px minmax(0, 1fr); align-items:center; gap:10px; padding:4px 0; }
    .two { display:grid; grid-template-columns:1fr 1fr; gap:6px; padding:4px 0 8px; }
    .check { display:flex; align-items:center; gap:10px; min-height:36px; }
    .check input { width:18px; height:18px; accent-color:var(--action); }
    .price { margin:6px 0; padding:4px 0 8px 10px; border-left:2px solid #8886; }
    @media (max-width:650px) { input:not([type=checkbox]), select { height:42px; font-size:16px; } button { min-height:42px; } }
</style>
