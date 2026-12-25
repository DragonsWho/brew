<!-- What a group of cards does, and which cards it has: in the list of marks (InsertTools) and in Points and lists (GamePanel). -->
<div class="group-settings">
    <h5>Its cards</h5>
    <div class="chips">
        {#each cards as { id, name } (id)}<span class="chip"><button class="name" title="Show it" onclick={() => showCard(id)}>{name}</button><button class="off" aria-label="Take {name} out" onclick={() => toggle({ kind: 'group', id: group.id }, choiceMap.get(id)!.choice as Choice)}><Icon name="x" /></button></span>{/each}
        <button class="more" onclick={() => { stampOn.ask = { kind: 'group', id: group.id }; onleave(); }}>+ Click cards</button>
    </div>
    <h5>What to do with it</h5>
    <p>A group does nothing until you choose something here. Players never see it.</p>
    <button class="deed" aria-pressed={!!group.editorOnlyOne} aria-label="Only one of {group.name || group.id}" onclick={() => setOnlyOne(group.id, !group.editorOnlyOne)}><b>{#if group.editorOnlyOne}<Icon name="check" /> {/if}Only one of them</b><small>The player can take one of these cards, wherever they stand. Like races: an elf is no orc.</small></button>
    <button class="deed" onclick={() => { stampOn.need = group.id; onleave(); }}><b>Something needs some of them…</b><small>Then click a card or a section. It opens when enough of the group is taken, like 2 of Magic.</small></button>
    {#if !uses.some(({ how }) => how === 'shows')}<button class="deed" onclick={() => { const row = addResultRow(group.id); onleave(); void tick().then(() => goTo(row.id)); }}><b>Show what was taken</b><small>A new section at the end of the game with the cards the player took from the group.</small></button>{/if}
    <p>A card can also take or drop the whole group: its window, “When it is taken”.</p>
    {#if uses.length}
        <h5>Where it is used</h5>
        {#each uses as one (one)}<button class="use" title="Show it" onclick={() => goTo(one.item.id)}>{say(one)}</button>{/each}
    {/if}
</div>

<script lang="ts">
    import Icon from './Icon.svelte';
    import { tick } from 'svelte';
    import { choiceMap } from '$core/store/state/app.svelte';
    import type { Choice, Group, Row } from '$core/store/types';
    import { addResultRow, usesOfGroup, type GroupUse } from '$lib/store/editor/groups';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import { setOnlyOne } from '$lib/store/editor/only-one';
    import { toggle } from '$lib/store/editor/stamps';
    import { t } from '$lib/store/editor/words.svelte';
    import { goTo } from './find';
    import { stampOn } from './price.svelte';
    import { showCard } from './rule.svelte';

    let { group, onleave }: { group: Group; /** The page is needed. */ onleave: () => void } = $props();
    const cards = $derived(group.elements.flatMap((id) => { const choice = choiceMap.get(id)?.choice as Choice | undefined; return choice ? [{ id, name: choiceName(choice) }] : []; }));
    const uses = $derived(usesOfGroup(group.id));
    function say({ how, item }: GroupUse) {
        const name = 'objects' in item ? rowName(item as Row) : choiceName(item as Choice);
        return how === 'needs' ? t('“{}” asks for it', name) : how === 'takes' ? t('“{}” takes all of it', name) : how === 'drops' ? t('“{}” drops all of it', name)
            : how === 'prices' ? t('“{}” changes its prices', name) : how === 'shows' ? t('“{}” shows what was taken from it', name) : t('“{}” names it', name);
    }
</script>

<style>
    .group-settings { flex:1 0 100%; min-width:0; font:14px/1.4 system-ui; }
    h5 { margin:12px 0 5px; font:600 13px system-ui; }
    p { margin:0 0 6px; font-size:12.5px; opacity:.75; }
    button { border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; cursor:pointer; }
    button:hover { background:color-mix(in srgb, var(--input), currentColor 12%); }
    .chips { display:flex; flex-wrap:wrap; gap:5px; max-height:170px; overflow:auto; }
    .chip { display:inline-flex; max-width:100%; border-radius:8px; background:var(--action); color:#fff; }
    .chip button, .chip button:hover { background:transparent; }
    .name { min-width:0; padding:4px 0 4px 10px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .off { flex:none; padding:4px 9px 4px 6px; }
    .more { padding:4px 11px; }
    .deed { display:block; width:100%; margin-bottom:5px; padding:7px 11px; text-align:left; }
    .deed b { display:block; font-weight:600; }
    .deed small { font-size:12.5px; opacity:.8; }
    .deed[aria-pressed=true] { background:var(--action); color:#fff; }
    .use { display:block; width:100%; margin-bottom:4px; padding:5px 11px; text-align:left; }
</style>
