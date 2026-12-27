<!-- What the whole game has: points, words, groups… Short lists that are changed where they stand, at the side of the page. -->
<!-- On the window: the row under the pointer is moved in the page, and would lose a capture. -->
<svelte:window onpointermove={over} onpointerup={() => held = undefined} onpointercancel={() => held = undefined} />
<SideDrawer title={here ? t(here.title) : 'Points and lists'} onback={here && (() => open(undefined))} {onclose}>
    {#if !here}
        <div class="menu">
            {#each SECTIONS as s (s.id)}
                <button onclick={() => open(s.id)}><span>{t(s.title)}<small>{t(s.what)}</small></span>{#if s.count()}<b>{s.count()}</b>{/if}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
            {/each}
            {#if rare.length}<h4>Seldom needed</h4>{/if}
            {#each rare as [title, dialog, what] (title)}<button onclick={() => old = dialog}><span>{t(title)}<small>{t(what)}</small></span></button>{/each}
        </div>
    {:else}
        <div class="section">
            <p>{t(here.help)}</p>
            {#if here.id === 'backpack'}
                <label class="check"><input type="checkbox" checked={app.backpack.length > 0} disabled={app.backpack.length > 1 || !!app.backpack[0]?.objects.length} onchange={(e) => setBackpack(e.currentTarget.checked)} /> A backpack on the bar: everything taken so far</label>
                <label class="check"><input type="checkbox" bind:checked={app.importedChoicesIsOpen} /> A button to keep the build and bring it back</label>
                {#if app.backpack.length}<button class="wide" onclick={() => old = 'backpack'}>What is in the backpack</button>{/if}
            {:else}
                {#if all.length > 12}<input class="find" type="search" placeholder="Find…" aria-label="Find in the list" bind:value={query} />{/if}
                <ul>
                    {#each shown as item (item)}
                        <li>
                            {#if here.id === 'points'}{@render point(item as PointType)}
                            {:else if here.id === 'words'}{@render word(item as Word)}
                            {:else if here.id === 'groups'}{@render group(item as Group)}
                            {:else if here.id === 'shared'}{@render shared(item as GlobalRequirement)}
                            {:else if here.id === 'variables'}{@render variable(item as Variable)}
                            {:else}{@render sound(item as SoundEffect)}{/if}
                        </li>
                    {/each}
                </ul>
                {#if here.id === 'sounds'}
                    <label class="wide">+ {t(here.one)}<input type="file" accept=".mp3, .wav, .ogg, .m4a, .aac" onchange={async (e) => { const to = e.currentTarget; for (const file of to.files ?? []) await addSound(file); to.value = ''; }} /></label>
                {:else}<button class="wide" onclick={add}>+ {t(here.one)}</button>{/if}
                {#if app.categories.some((x) => x.type === here.old)}<button class="wide plain" onclick={() => old = here.old}>Categories</button>{/if}
            {/if}
        </div>
    {/if}
</SideDrawer>

{#snippet gone(item: object, what: string, uses: number, remove: () => void)}
    <button class="x" class:sure={sure === item} aria-label="Delete {what}" title="Delete" onclick={() => { if (uses && sure !== item) sure = item; else { sure = undefined; remove(); } }} onblur={() => sure = undefined}>{#if sure === item}Used {uses}×, delete?{:else}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>{/if}</button>
{/snippet}
{#snippet point(it: PointType)}
    <button class="hold" data-point-order={it.id} aria-label="Move {it.name}" title="Drag, or use the arrow keys"
        onkeydown={(e) => { const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (step) { e.preventDefault(); movePoint(it, app.pointTypes.indexOf(it) + step); const handle = e.currentTarget; void tick().then(() => handle.focus()); } }}
        onpointerdown={(e) => { if (!e.button) held = it; e.currentTarget.releasePointerCapture(e.pointerId); }}><i></i></button>
    <input aria-label="Name" value={it.name} oninput={(e) => editWords(it).rename(e.currentTarget.value)} />
    <input class="number" type="number" aria-label="Starts with" title="Starts with" {@attach numberField(() => it.initValue ?? it.startingSum, (n) => setStart(it, it.allowFloat ? n : Math.trunc(n)))} />
    <button class="x" aria-label="All settings of {it.name}" title="All settings" onclick={() => pointEdit.advanced = it}><i class="mdi mdi-cog"></i></button>
    {@render gone(it, it.name, sure === it ? pricesIn(it).length : pricesIn(it).length, () => removePoint(it))}
{/snippet}
{#snippet word(it: Word)}
    <input aria-label="Write in a text" value={it.id} onchange={(e) => { renameWord(it, e.currentTarget.value); e.currentTarget.value = it.id; count(); }} />
    <span class="arrow"><Icon name="right" /></span>
    <input aria-label="The player reads" placeholder="empty at first" bind:value={it.replaceText} />
    {@render gone(it, it.id, uses.get(it.id) ?? 0, () => removeWord(it))}
    <small>{uses.get(it.id) ? `in ${uses.get(it.id)} ${uses.get(it.id) === 1 ? 'text' : 'texts'}` : `not used yet: write ${it.id} in a title or a text`}</small>
{/snippet}
{#snippet group(it: Group)}
    <input aria-label="Name" bind:value={it.name} />
    <button class="put" title="Click the cards on the page that belong to it" onclick={() => { stampOn.ask = { kind: 'group', id: it.id }; onclose(); }}>Pick cards</button>
    <button class="x" aria-label="Settings of {it.name}" title="What the group does, its cards" aria-expanded={groupOpen === it.id} onclick={() => groupOpen = groupOpen === it.id ? undefined : it.id}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={GEAR}/></svg></button>
    {@render gone(it, it.name, it.elements.length, () => removeGroup(it))}
    {#if groupOpen === it.id}<GroupSettings group={it} onleave={onclose} />{:else if it.elements.length}<small class="cards">{it.elements.slice(0, 8).map((id) => titleOf(id)).join(', ')}{it.elements.length > 8 ? ` and ${it.elements.length - 8} more` : ''}</small>{/if}
{/snippet}
{#snippet shared(it: GlobalRequirement)}
    <input aria-label="Name" placeholder="Name, for example Rich" bind:value={it.name} />
    <button class="put" onclick={() => rule.data = rule.data === it ? undefined : it}>{it.requireds.length ? 'Change' : 'Set'}</button>
    {@render gone(it, it.name, uses.get(it.id) ?? 0, () => { if (rule.data === it) rule.data = undefined; removeShared(it); })}
    <small>{it.requireds.map(reqSentence).join(', ') || 'nothing needed yet'}{uses.get(it.id) ? ` · used ${uses.get(it.id)}×` : ''}</small>
{/snippet}
{#snippet variable(it: Variable)}
    <input aria-label="Name" value={it.id} onchange={(e) => { rename(it, variableMap, 'variable', e.currentTarget.value.trim()); e.currentTarget.value = it.id; count(); }} />
    <label class="check"><input type="checkbox" bind:checked={it.isTrue} /> on now</label>
    {@render gone(it, it.id, uses.get(it.id) ?? 0, () => removeVariable(it))}
{/snippet}
{#snippet sound(it: SoundEffect)}
    <button class="x" aria-label="Play {it.name}" title="Play" onclick={() => playSfx(it)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></button>
    <input aria-label="Name" bind:value={it.name} />
    <select aria-label="When it plays" value={whenOf(it)} onchange={(e) => setWhen(it, e.currentTarget.value)}>
        <option value="">for chosen cards</option><option value="on">any card taken</option><option value="off">any card dropped</option><option value="both">taken or dropped</option>
    </select>
    {@render gone(it, it.name, uses.get(it.id) ?? 0, () => removeSound(it))}
    <label class="volume">Volume <input type="range" min="0" max="1" step=".05" bind:value={it.volume} onchange={() => playSfx(it)} /></label>
{/snippet}

{#if old === 'defaults'}<AppDefaults open={true} onclose={() => old = ''} />
{:else if old === 'symbols'}<AppSymbols open={true} onclose={() => old = ''} />
{:else if old === 'backpack'}<AppBackpack open={true} onclose={() => old = ''} />
{:else if old}<AppCategories open={true} onclose={() => old = ''} type={old} />{/if}

<script lang="ts">
    let held: PointType | undefined;
    function over(e: PointerEvent) {
        if (!held) return;
        e.preventDefault();
        const id = document.elementFromPoint(e.clientX, e.clientY)?.closest('li')?.querySelector<HTMLElement>('[data-point-order]')?.dataset.pointOrder;
        const at = app.pointTypes.findIndex((one) => one.id === id);
        if (at >= 0) movePoint(held, at);
    }
    import Icon from './Icon.svelte';
    import { numberField } from './number-field.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { tick, untrack } from 'svelte';
    import { app, choiceMap, variableMap } from '$core/store/state/app.svelte';
    import { playSfx } from '$core/store/media/sfx';
    import type { Choice, GlobalRequirement, Group, PointType, SoundEffect, Variable, Word } from '$core/store/types';
    import { choiceName } from '$lib/store/editor/labels';
    import { addShared, addSound, addVariable, addWord, removeGroup, removeShared, removeSound, removeVariable, removeWord, rename, renameWord, usesOf, wordUses } from '$lib/store/editor/lists';
    import { addPoint, editWords, pricesIn, removePoint, setStart, movePoint } from '$lib/store/editor/objects';
    import { createNewRow } from '$lib/store/editor/rows';
    import { addGroup } from '$lib/store/editor/stamps';
    import AppBackpack from '../Features/AppBackpack.svelte';
    import AppCategories from '../Features/AppCategories.svelte';
    import AppDefaults from '../Features/AppDefaults.svelte';
    import AppSymbols from '../Features/AppSymbols.svelte';
    import GroupSettings from './GroupSettings.svelte';
    import { GEAR } from './icons';
    import { pointEdit, stampOn } from './price.svelte';
    import { reqSentence } from './req-sentence';
    import { rule } from './rule.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { onclose }: { onclose: () => void } = $props();
    let groupOpen = $state<string>();
    // In the order of how many of 146 real games use them.
    const SECTIONS = [
        { id: 'points', title: 'Points', one: 'Points', old: 'point', what: 'What cards cost and give', help: 'Name and what the player starts with. On the page: + on the point bar makes new ones, dragged onto a card they become a price.', list: () => app.pointTypes, add: addPoint },
        { id: 'groups', title: 'Groups', one: 'Group', old: 'group', what: 'Cards that belong together', help: 'A group does nothing by itself. Its gear says what it is for: only one of the cards, a requirement like “two of Magic”, a section that shows what was taken.', list: () => app.groups, add: () => addGroup(`Group ${app.groups.length + 1}`) },
        { id: 'words', title: 'Words', one: 'Word', old: 'word', what: 'Text that changes while playing', help: 'Write the left one in any text, the player reads the right one. A card can change it or ask the player: All settings of the card, Functions.', list: () => app.words, add: addWord },
        { id: 'sounds', title: 'Sounds', one: 'Sound file', old: 'sfx', what: 'Played when a card is taken', help: 'Short files, best under 100 KB.', list: () => app.soundEffects, add: undefined },
        { id: 'backpack', title: 'Backpack and build', one: '', old: '', what: 'What was taken, to look at and to keep', help: '', list: () => app.backpack, add: undefined },
        { id: 'shared', title: 'Shared requirements', one: 'Requirement', old: 'globalReq', what: 'One rule for many cards', help: 'Give a rule a name once and use it on any card: change it here and it changes everywhere.', list: () => app.globalRequirements ?? [], add: addShared },
        { id: 'variables', title: 'Switches', one: 'Switch', old: 'variable', what: 'On or off, by buttons and cards', help: 'A card or a button row turns it on or off; requirements can ask for it by its name.', list: () => app.variables, add: addVariable },
    ].map((s) => ({ ...s, count: () => s.list().length }));
    const RARE = [['New rows and cards', 'defaults', 'What they start with'], ['Design groups', 'designGroup', 'One look for chosen rows or cards'], ['Symbols', 'symbols', 'Signs to copy; clean-up of all pictures and looks']];

    // With the panel of settings: what new rows start with is there, pictures get lighter by themselves for the player.
    const rare = $derived(app.rowDesignGroups?.length || app.objectDesignGroups?.length ? RARE.filter(([, id]) => id === 'designGroup') : []);
    let at = $state<string>();
    const here = $derived(SECTIONS.find((s) => s.id === at));
    let old = $state('');
    let query = $state('');
    let sure = $state.raw<object>(); // asked once more before it goes
    let uses = $state.raw(new Map<string, number>());
    const all = $derived<{ id: string; name?: string }[]>(here?.list() ?? []);
    const shown = $derived(query.trim() ? all.filter((x) => `${x.name ?? ''} ${x.id}`.toLowerCase().includes(query.trim().toLowerCase())) : all);

    // Counted when a list is opened, not with every letter typed: a big game has thousands of texts.
    function count() {
        uses = untrack(() => at === 'words' ? wordUses() : at === 'shared' || at === 'variables' || at === 'sounds' ? usesOf(new Set(all.map(({ id }) => id))) : new Map());
    }
    async function open(id?: string) {
        at = id;
        query = '';
        await tick();
        count();
    }
    async function add() {
        here!.add!();
        query = '';
        await tick();
        const inputs = document.querySelectorAll<HTMLInputElement>('.drawer .section li:last-child > input');
        inputs[0]?.select();
        inputs[0]?.scrollIntoView({ block: 'nearest' });
    }
    const titleOf = (id: string) => choiceMap.has(id) ? choiceName(choiceMap.get(id)!.choice as Choice) : id;

    const whenOf = (it: SoundEffect) => !it.isDefault ? '' : it.onSelected && it.onDeselected ? 'both' : it.onDeselected ? 'off' : 'on';
    function setWhen(it: SoundEffect, when: string) {
        it.isDefault = !!when;
        it.onSelected = when === 'on' || when === 'both';
        it.onDeselected = when === 'off' || when === 'both';
    }
    function setBackpack(isOn: boolean) {
        if (!isOn) return void app.backpack.splice(0);
        createNewRow(-1, app.backpack);
        Object.assign(app.backpack[0], { title: 'Taken', titleText: '', isResultRow: true, resultGroupId: '', isEditModeOn: false });
    }
</script>

<style>
    .hold { flex:none; display:grid; place-items:center; width:24px; height:34px; padding:0; border:0; background:transparent; color:inherit; cursor:grab; touch-action:none; }
    .hold i { width:14px; height:6px; border:solid currentColor; border-width:2px 0; opacity:.45; }
    .menu, .section { padding:0 16px 30px; font:14px/1.4 system-ui; }
    .menu button { display:flex; align-items:center; gap:10px; width:100%; min-height:54px; padding:6px 10px; border:0; border-radius:9px; background:transparent; color:inherit; font:inherit; text-align:left; }
    .menu button:hover { background:#85889430; }
    .menu span { flex:1; font-weight:600; }
    .menu small { display:block; font-weight:400; }
    .menu b { min-width:24px; padding:1px 8px; border-radius:11px; background:#85889440; text-align:center; font-weight:600; }
    h4 { margin:18px 10px 4px; font:600 13px system-ui; opacity:.7; }
    small { font-size:12.5px; opacity:.75; }
    svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    p { margin:0 0 12px; opacity:.85; }
    ul { margin:0; padding:0; list-style:none; }
    li { display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding:7px 0; border-top:1px solid #8883; }
    li:last-child { border-bottom:1px solid #8883; }
    li > input, li select, .find { flex:1 1 90px; min-width:0; height:34px; padding:0 9px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; }
    li select { flex:0 1 142px; padding:0 4px; }
    li > .number { flex:0 0 84px; text-align:right; }
    li > small, .volume { flex:1 0 100%; padding-left:9px; }
    .arrow { opacity:.6; }
    .find { width:100%; margin-bottom:10px; }
    .x { display:grid; place-items:center; min-width:30px; height:32px; padding:0 6px; border:0; border-radius:7px; background:transparent; color:inherit; font:13px system-ui; opacity:.7; }
    .x:hover, .x:focus-visible { background:#85889438; opacity:1; }
    .sure { background:#a3263a !important; color:#fff; opacity:1; }
    .put { height:34px; padding:0 12px; border:0; border-radius:7px; background:#85889430; color:inherit; font:inherit; }
    .put:hover { background:#85889458; }
    .wide { display:block; width:100%; height:38px; margin-top:12px; border:1px dashed #80838bcc; border-radius:9px; background:transparent; color:inherit; font:inherit; line-height:36px; text-align:center; cursor:pointer; }
    .wide:hover { background:#85889430; }
    .wide input { display:none; }
    .plain { border-color:transparent; }
    .check { display:flex; align-items:center; gap:9px; min-height:36px; }
    .check input { width:17px; height:17px; accent-color:var(--action); }
    .volume { display:flex; align-items:center; gap:10px; font-size:13px; }
    .volume input { flex:1; accent-color:var(--action); }
</style>
