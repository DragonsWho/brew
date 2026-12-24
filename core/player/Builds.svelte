<!-- The player's builds: what is taken now, those kept in this browser and on cyoa.cafe, and one from a code. -->
<Sheet title="Builds" {onclose}>
    <div class="play">
        {#if said}<p class="said" role="status">{said.text}{#if said.before !== undefined}<button class="small" onclick={() => void back()}>Undo</button>{/if}</p>{/if}

        <section>
            {#if count}
                <p class="sum"><b>{count} {count === 1 ? 'card' : 'cards'}</b>{#each points as { name, value }, i (i)}<span>{name} <b>{value}</b></span>{/each}</p>
                {#if parts.length}
                    <div class="parts">{#each parts as { row, cards }, i (i)}<p>{#if row}<span>{row}</span> {/if}{cards.join(', ')}</p>{/each}</div>
                {/if}
            {:else}
                <p class="soft">Nothing is taken yet.</p>
            {/if}
            {#if cafe.isHere}
                <div class="line">
                    {#if cafe.hasBuild}
                        <button class="main" disabled={!count || cafe.isSaving} onclick={() => saveToCafe()}>{cafe.isSaving ? 'Saving…' : 'Update my build on cyoa.cafe'}</button>
                        <button disabled={!count || cafe.isSaving} onclick={() => saveToCafe(true, true)}>Post a new one</button>
                        <button disabled={!count || cafe.isSaving} onclick={() => saveToCafe(false, true)}>Keep a new one private</button>
                    {:else}
                        <button class="main" disabled={!count || cafe.isSaving} onclick={() => saveToCafe(false)}>{cafe.isSaving ? 'Saving…' : 'Save on cyoa.cafe'}</button>
                        <button disabled={!count || cafe.isSaving} onclick={() => saveToCafe(true)}>Save and post in the comments</button>
                    {/if}
                </div>
                {#if cafe.note}<p class="soft" class:error={cafe.isError} role="status">{cafe.note}</p>{/if}
            {/if}
            <form class="line" onsubmit={(e) => { e.preventDefault(); void keep(); }}>
                <input type="text" aria-label="Name of the build" placeholder={newName} maxlength="80" bind:value={name} />
                <button class:main={!cafe.isHere} disabled={isEmpty || free < 0}>Save in this browser</button>
            </form>
            {#if free < 0}<p class="error">All {buildSlots.slots.length} places are taken. Delete a build first.</p>{/if}
            <div class="line">
                <button class="small" disabled={!count} onclick={() => void copy(buildAsText(), 'The list')}><Icon name="text" size={18} />Copy as text</button>
                <button class="small" disabled={isEmpty} onclick={() => void exactCode().then((code) => copy(code, 'The code'))}><Icon name="copy" size={16} />Copy the code</button>
            </div>
        </section>

        {#if cafe.builds?.length}
            <section>
                <h3>On cyoa.cafe</h3>
                <ul>
                    {#each cafe.builds as build, i (i)}
                        <li><span><b>{build.count} {build.count === 1 ? 'card' : 'cards'}</b><small>{[build.points.slice(0, 3).map(({ name, value }) => `${name} ${value}`).join(', '), when(build.time), build.isPublic ? 'in the comments' : 'only you see it'].filter(Boolean).join(' · ')}</small></span>
                            <button class="small" onclick={() => void load(build.code, 'The build from cyoa.cafe')}>Load</button></li>
                    {/each}
                </ul>
            </section>
        {/if}

        {#if kept.length || buildSlots.auto.stored || old.length || visits.last || visits.older}
            <section>
                <h3>In this browser</h3>
                <ul>
                    {#if visits.last}{@render visit(visits.last, 'Where you stopped last time')}{/if}
                    {#if visits.older}{@render visit(visits.older, 'And the time before')}{/if}
                    {#if buildSlots.auto.stored}{@render item(buildSlots.auto, () => fromSlot('auto', buildSlots.auto.name))}{/if}
                    {#each kept as { slot, i } (i)}{@render item(slot, () => fromSlot(i, slot.name), i)}{/each}
                    {#each old as slot, i (i)}{@render item(slot, async () => load(await loadOldBuild(slot.name), slot.name))}{/each}
                </ul>
            </section>
        {/if}

        <section>
            <h3>From a code</h3>
            <form class="line" onsubmit={(e) => { e.preventDefault(); void fromCode(); }}>
                <textarea rows="2" aria-label="Code of a build" placeholder="Paste a code here" bind:value={code}></textarea>
                <button disabled={!code.trim()}>Load</button>
            </form>
        </section>
    </div>
</Sheet>

{#snippet visit(one: Visit, name: string)}
    <li><span><b>{name}</b><small>{one.count} {one.count === 1 ? 'card' : 'cards'}, {when(one.time)}</small></span>
        <button class="small" onclick={() => void load(one.code, `“${name}”`)}>Load</button>
    </li>
{/snippet}
{#snippet item(slot: SaveSlot, open: () => unknown, i?: number)}
    <li><span><b>{slot.name}</b><small>{slot.time === 'Unknown' ? 'from an older version of the game' : slot.time}</small></span>
        <button class="small" onclick={() => void open()}>Load</button>
        {#if i !== undefined}
            {#if leaving === i}<button class="small gone" onclick={() => { leaving = -1; void buildSlots.remove(i); }}>Delete it</button>
            {:else}<button class="small bin" aria-label="Delete “{slot.name}”" onclick={() => leaving = i}><Icon name="bin" size={18} /></button>{/if}
        {/if}
    </li>
{/snippet}

<script lang="ts">
    import { onMount } from 'svelte';
    import Icon from './Icon.svelte';
    import Sheet from './Sheet.svelte';
    import { buildAsText, cardsOfBuild, partsOfBuild, pointsOfBuild, readCode } from './build';
    import { askForBuilds, cafe, saveToCafe } from './cafe.svelte';
    import { exactCode, loadBuild } from '../store/engine/exact-build';
    import { markSafe, visits, type Visit } from './visit.svelte';
    import { buildSlots, loadOldBuild, oldSaveSlots } from '../store/persist/saves.svelte';
    import { getSelectedObjectId } from '../store/text/labels';
    import type { SaveSlot } from '../store/types';

    let { onclose }: { onclose: () => void } = $props();
    onMount(() => {
        cafe.note = '';
        askForBuilds();
    });

    const parts = $derived(partsOfBuild()), points = $derived(pointsOfBuild());
    const count = $derived(cardsOfBuild()), isEmpty = $derived(!getSelectedObjectId());
    const kept = $derived(buildSlots.slots.map((slot, i) => ({ slot, i })).filter(({ slot }) => slot.stored));
    const free = $derived(buildSlots.slots.findIndex(({ stored }) => !stored));
    const old = $derived(oldSaveSlots.filter(({ stored }) => stored));
    const newName = $derived(`Build ${kept.length + 1}`);
    const when = (time: number) => new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

    let name = $state(''), code = $state(''), leaving = $state(-1);
    let said = $state<{ text: string; /** The build that was there before. */ before?: string }>();

    async function keep() {
        const called = name.trim() || newName;
        buildSlots.slots[free].name = called;
        await buildSlots.save(free);
        markSafe();
        name = '';
        said = { text: `“${called}” is saved in this browser.` };
    }
    async function load(text: string, from: string) {
        const before = await exactCode();
        await loadBuild(await readCode(text));
        visits.isOffered = false;
        markSafe();
        said = { text: `${from} is loaded.`, before };
    }
    async function fromSlot(i: number | 'auto', from: string) {
        const saved = await buildSlots.load(i);
        if (saved) await load(saved.app, `“${from}”`);
    }
    async function fromCode() {
        await load(code, 'The build');
        code = '';
    }
    async function back() {
        await loadBuild(said?.before ?? '');
        said = { text: 'You have what you had before.' };
    }
    async function copy(text: string, what: string) {
        try {
            await navigator.clipboard.writeText(text);
            if (what === 'The code') markSafe();
            said = { text: `${what} is copied.` };
        } catch {
            said = { text: 'The browser did not let the game copy it.' };
        }
    }
</script>

<style>
    section + section { margin-top:18px; padding-top:14px; border-top:1px solid var(--line); }
    p { margin:0; }
    h3 { margin:0 0 6px; font:650 14px/1.4 system-ui,sans-serif; }
    .sum { display:flex; flex-wrap:wrap; gap:2px 14px; max-height:90px; overflow:auto; font-variant-numeric:tabular-nums; }
    .sum span, .soft, small { color:var(--soft); }
    .sum span b { color:var(--ink); }
    .parts { max-height:132px; margin-top:8px; padding:8px 11px; overflow:auto; background:var(--field); border-radius:8px; font-size:14px; }
    .parts p + p { margin-top:4px; }
    .parts span { color:var(--soft); }
    .parts span { margin-right:4px; }
    .parts span::after { content:':'; }
    .line { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
    h3 + .line { margin-top:0; }
    input, textarea { flex:1 1 170px; min-width:0; min-height:36px; padding:7px 11px; border:1px solid var(--line); border-radius:8px; background:var(--field); color:inherit; font:15px/1.4 system-ui,sans-serif; resize:vertical; }
    ::placeholder { color:var(--soft); opacity:1; }
    ul { margin:0; padding:0; list-style:none; }
    li { display:flex; align-items:center; gap:8px; padding:7px 0; }
    li + li { border-top:1px solid var(--line); }
    li span { flex:1; min-width:0; }
    li b, small { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    li b { font-weight:600; }
    small { font-size:13px; }
    .bin { padding:6px 9px !important; }
    .gone { background:#c22f3d !important; color:#fff !important; border-color:transparent !important; }
    .said { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px; padding:7px 7px 7px 12px; min-height:50px; border-radius:8px; background:color-mix(in srgb,#2f9e5b 24%,var(--panel)); }
    .soft { margin-top:8px; }
    .error { margin-top:8px; color:color-mix(in srgb,#e5484d 70%,var(--ink)); }
    @media (max-width:600px) { .line > button:not(.small) { flex:1 1 auto; } input, textarea { font-size:16px; } }
</style>
