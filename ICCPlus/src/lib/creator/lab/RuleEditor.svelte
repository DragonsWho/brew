<!-- "The river can be taken when": a panel at the bottom; what it needs is clicked on the page. -->
<svelte:window onclickcapture={pick} ondblclickcapture={hold} onmousedowncapture={hold}
    onkeydowncapture={(e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }} />
<svelte:element this={'style'}>{marks}</svelte:element>

<div bind:this={node} class="rule-editor" role="dialog" aria-label="Requirements">
    <header>
        <span><b>{name}</b> {isScore(data) ? 'counts when' : isTakeable(data) ? 'can be taken when' : isRow(data) ? 'is shown when' : 'is available when'}</span>
        <button class="done" onclick={close}>Done</button>
    </header>
    {#if isScore(data) && owner?.isActive}
        <p>Deselect the choice to change when its price counts.</p>
    {:else if isText}
        <RuleText bind:this={textField} {data} />
        <footer>
            <button onclick={() => isText = false}>← Simple</button>
            {@render written()}
            <button class="more" title="The classic form: every setting and every word of each requirement" onclick={classic}>Classic form</button>
        </footer>
    {:else}
        {@render cards('needs', 'Needs', rules.needs)}
        {#each rules.any as req (req)}{@render cards(req, 'Any of', req.orRequireds!)}{/each}
        {#if !rules.any.length || slot === 'any'}{@render cards('any', 'Any of', [])}{/if}
        {@render cards('not', 'Not with', rules.not)}
        {#each rules.points as req (req)}
            <div class="line">
                <span class="label">Points</span>
                <select aria-label="Points" bind:value={req.reqId}>
                    {#each app.pointTypes as point (point.id)}<option value={point.id}>{point.name || point.id}</option>{/each}
                </select>
                {@render amount(req)}
            </div>
        {/each}
        {#each rules.counts as req (req)}
            <div class="line">
                <span class="label">Taken</span>
                {@render amount(req)}
                <span>from</span>
                <select aria-label="Taken from" value={placeOf(req)} onchange={(e) => countIn(req, e.currentTarget.value)}>
                    {#if placeOf(req) === 'several'}<option value="several">{reqSentence(req)}</option>{/if}
                    <option value="whole">the whole game</option>
                    <optgroup label="Rows">{#each app.rows as row, i (row)}<option value={'row:' + row.id}>{plainText(row.title) || `Row ${i + 1}`}</option>{/each}</optgroup>
                    {#if app.groups.length}<optgroup label="Groups">{#each app.groups as group (group.id)}<option value={'group:' + group.id}>{group.name || group.id}</option>{/each}</optgroup>{/if}
                </select>
            </div>
        {/each}
        {#each rules.other as req (req)}
            <div class="line"><span class="label">Also</span><button class="sentence" title="Change it as text" onclick={() => isText = true}>{spell(req)}</button>{@render drop(req)}</div>
        {/each}
        <footer>
            <div class="find">
                <input type="search" placeholder="Find a choice…" aria-label="Find a choice" bind:value={search}
                    onkeydown={(e) => { if (e.key === 'Enter' && found.length) take(found[0].id); }} />
                {#if found.length}
                    <div class="found">
                        {#each found as { id, title, row } (id)}<button onclick={() => take(id)}>{title}<small>{row}</small></button>{/each}
                    </div>
                {/if}
            </div>
            {#if app.pointTypes.length}<button onclick={() => addPoints(data, app.pointTypes[0].id)}>+ Points</button>{/if}
            <button onclick={() => addCount(data)} title="At least so many choices taken from a row or a group">+ How many taken</button>
            {@render written()}
            <button class="more" title="As text: and, or, if, sums, shared requirements" aria-label="As text" onclick={() => isText = true}><i class="mdi mdi-cog"></i></button>
        </footer>
    {/if}
</div>

{#snippet cards(to: Slot, label: string, items: Requireds[])}
    <div class="line" class:active={slot === to}>
        {#if typeof to === 'object'}
            <span class="label">
                {#if items.length > 1}At least <select aria-label="How many of these" bind:value={to.orNum}>{#each items as _, i}<option value={i + 1}>{i + 1}</option>{/each}</select> of{:else}{label}{/if}
            </span>
        {:else}
            <span class="label">{label}</span>
        {/if}
        <button class="chips" aria-pressed={slot === to} aria-label={`${label}: choose on the page`} onclick={() => slot = to}>{slot === to ? items.length ? '+ click more' : 'click a choice on the page' : items.length ? '+' : '–'}</button>
        {#each items as req (req)}
            <span class="chip {typeof to === 'string' ? to : 'any'}">
                <button class="name" title="Show it" onclick={() => show(idOf(req))}>{nameOf(req)}</button>
                {#if to === 'not' && !isMutual(data, idOf(req)) && isTakeable(data) && choiceMap.has(idOf(req))}<button title="Only this side: the other one can still be taken after this. Click to forbid both ways." onclick={() => { toggleChoice(data, 'not', idOf(req), false); toggleChoice(data, 'not', idOf(req)); }}>→</button>{/if}
                <button aria-label={`Remove ${nameOf(req)}`} onclick={() => slot = toggleChoice(data, to, idOf(req)) === 'any' && slot === to ? 'any' : slot}>×</button>
            </span>
        {/each}
        {#if typeof to === 'object' && slot === to}<button class="another" title="Another list: any of these AND any of those" onclick={() => slot = 'any'}>and any of…</button>{/if}
    </div>
{/snippet}
{#snippet written()}
    {#if !isScore(data) && !isRow(data) && data.requireds.length}
        <label title="The player reads the requirements on the card"><input type="checkbox" checked={data.requireds.some((req) => req.showRequired)} onchange={(e) => { for (const req of data.requireds) req.showRequired = e.currentTarget.checked; }} /> Written on the card</label>
    {/if}
{/snippet}
{#snippet amount(req: Requireds)}
    <select aria-label="Compare" value={req.operator} onchange={(e) => setOperator(req, e.currentTarget.value)}>
        {#each OPERATORS as [value, text]}<option {value}>{text}</option>{/each}
    </select>
    <input class="number" type="number" aria-label="Number" bind:value={() => req.reqPoints, (n) => { if (typeof n === 'number') req.reqPoints = n; }} />
    {@render drop(req)}
{/snippet}
{#snippet drop(req: Requireds)}<button class="drop" aria-label="Remove" onclick={() => data.requireds.splice(data.requireds.indexOf(req), 1)}>×</button>{/snippet}

<script lang="ts">
    import { app, choiceMap, variableMap } from '$core/store/state/app.svelte';
    import { dlgVariables } from '$core/store/state/ui.svelte';
    import { plainText } from '$core/store/text/html';
    import type { Addon, Choice, Requireds } from '$core/store/types';
    import { addCount, addPoints, countIn, idOf, isMutual, isRow, isScore, isTakeable, placeOf, setOperator, sortRules, toggleChoice, type Slot, type Target } from '$lib/store/editor/requirements';
    import { nameFor, writeRules } from '$lib/store/editor/rule-text';
    import { reqSentence } from './req-sentence';
    import RuleText from './RuleText.svelte';
    import { openForm } from './price.svelte';
    import { rule } from './rule.svelte';

    const OPERATORS = [['2', 'at least'], ['4', 'at most'], ['3', 'exactly'], ['1', 'more than'], ['5', 'less than'], ['6', 'not']];
    let { data }: { data: Target } = $props();
    let node: HTMLElement;
    let isText = $state(false);
    let textField = $state<ReturnType<typeof RuleText>>();
    const rules = $derived(sortRules(data.requireds));
    const owner = $derived(isScore(data) ? [...choiceMap.values()].find(({ choice }) => choice.scores?.includes(data))?.choice : undefined);
    const name = $derived(isScore(data) ? `The price of ${plainText(owner?.title ?? '') || 'this choice'}` : plainText(data.title) || (isRow(data) ? 'This row' : 'This choice'));
    // svelte-ignore state_referenced_locally
    let slot = $state<Slot>(rules.any.length && !rules.needs.length ? rules.any[0] : rules.not.length && !rules.needs.length ? 'not' : 'needs');

    const titleOf = (id: string) => plainText(choiceMap.get(id)?.choice.title ?? '') || choiceMap.get(id)?.choice.debugTitle || id;
    function nameOf(req: Requireds) {
        const times = req.reqId.split('/ON#')[1];
        return titleOf(idOf(req)) + (times ? ` ×${times}` : '');
    }
    function spell(req: Requireds) {
        const { text, kept } = writeRules([req]);
        return kept.length ? reqSentence(req) : text;
    }
    function take(id: string) {
        slot = toggleChoice(data, slot, id);
    }
    function close() {
        rule.data = undefined;
    }
    // The lists with all settings are in the form of the choice or the row; the old dialog adds to them.
    function classic() {
        const of = data; // gone with the panel
        if (isRow(data)) openForm(data);
        else {
            const at = [...choiceMap.values()].find(({ choice }) => choice === data || choice === owner || (choice as Choice).addons?.includes(data as Addon));
            if (at) openForm(at.row, at.choice as Choice);
        }
        close();
        dlgVariables.data = of;
        dlgVariables.isWord = false;
        dlgVariables.currentDialog = 'appRequirement-all';
    }

    // The page answers while the panel is open: a click on a card takes it, a click on points of the bar asks for them.
    const cardAt = (at: Element) => at.closest<HTMLElement>('[data-card], [data-place-choice]');
    function choiceAt(el: HTMLElement) {
        if (el.dataset.card !== undefined) return choiceMap.get(el.dataset.card)?.choice;
        return app.rows[Number(el.closest<HTMLElement>('[data-place-row]')?.dataset.placeRow)]?.objects[Number(el.dataset.placeChoice)];
    }
    function hold(e: Event) {
        const at = e.target as Element;
        if (node.contains(at) || !cardAt(at) && !at.closest('[data-point]')) return;
        e.preventDefault();
        e.stopPropagation();
    }
    function pick(e: MouseEvent) {
        const at = e.target as Element;
        if (node.contains(at)) return;
        const card = cardAt(at), point = at.closest<HTMLElement>('[data-point]')?.dataset.point;
        if (!card && !point) return;
        hold(e);
        const id = point ?? choiceAt(card!)?.id;
        if (!id) return;
        if (isText) textField?.insert(nameFor(id, point ? 'point' : 'choice'));
        else if (point) addPoints(data, id);
        else take(id);
    }
    function show(id: string) {
        const card = document.querySelector(`[data-card="${CSS.escape(id)}"]`) ?? document.getElementById('studio-row-' + app.rows.indexOf(choiceMap.get(id)?.row as never));
        card?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }

    let search = $state('');
    const found = $derived.by(() => {
        const text = search.trim().toLowerCase();
        if (!text) return [];
        const result: { id: string; title: string; row: string }[] = [];
        for (const [id, { choice, row }] of choiceMap) {
            if (choice === (data as unknown as Choice) || !`${titleOf(id)} ${id}`.toLowerCase().includes(text)) continue;
            result.push({ id, title: titleOf(id), row: plainText(row.title) });
            if (result.length === 7) return result;
        }
        for (const id of variableMap.keys()) if (result.length < 7 && id.toLowerCase().includes(text)) result.push({ id, title: id, row: 'variable' });
        return result;
    });

    // Marks on the cards of the page.
    const COLOR = { needs: '#1f8a4c', any: '#2f6fd0', not: '#c62839' };
    const marks = $derived.by(() => {
        const at = (id: string) => `[data-card="${CSS.escape(id)}"]`;
        const mark = (id: string, kind: keyof typeof COLOR, text: string) => `${at(id)}{outline:3px solid ${COLOR[kind]} !important;outline-offset:-3px;position:relative;overflow:visible !important}`
            + `${at(id)}::after{content:'${text}' !important;position:absolute !important;inset:auto !important;top:-9px !important;left:12px !important;width:auto !important;height:auto !important;opacity:1 !important;z-index:6;padding:1px 9px;border-radius:9px;background:${COLOR[kind]} !important;color:#fff;font:600 12px/1.5 system-ui;transform:none !important}`;
        const color = COLOR[typeof slot === 'object' ? 'any' : slot];
        return `[data-card],[data-card] *,[data-place-choice] *{cursor:copy !important}[data-card]:hover{outline:3px solid ${color} !important;outline-offset:-3px}`
            + rules.needs.map((req) => mark(idOf(req), 'needs', 'needed')).join('')
            + rules.any.flatMap((req) => req.orRequireds!.map((x) => mark(idOf(x), 'any', 'any of'))).join('')
            + rules.not.map((req) => mark(idOf(req), 'not', 'not with')).join('')
            + (isTakeable(data) ? `${at(data.id)}{outline:3px dashed var(--action, #454955) !important;outline-offset:-3px}${at(data.id)},${at(data.id)} *{cursor:default !important}` : '');
    });
</script>

<style>
    .rule-editor {
        position:fixed; z-index:63; left:50%; bottom:66px; transform:translateX(-50%); width:min(760px, calc(100vw - 12px)); max-height:min(56vh, 460px); overflow:auto;
        padding:12px 14px; border-radius:14px; color:var(--ink, #202127); background:var(--panel, #d5d6da); border:1px solid #80838b66; box-shadow:0 8px 32px #0006; font:14px/1.4 system-ui;
    }
    header { display:flex; align-items:center; justify-content:space-between; font-size:16px; margin-bottom:6px; }
    button { border:0; border-radius:7px; background:transparent; color:inherit; font:inherit; padding:5px 9px; }
    button:hover { background:#85889438; }
    .done { background:var(--action, #454955); color:#fff; padding:6px 16px; }
    .done:hover { background:var(--action, #454955); filter:brightness(1.15); }
    .line { display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding:4px 6px; border-radius:9px; min-height:40px; }
    .line.active { background:#85889430; }
    .label { min-width:66px; font-weight:600; }
    .chips { order:1; opacity:.75; border:1px dashed currentColor; }
    .another { order:2; opacity:.75; }
    .chip { display:inline-flex; align-items:center; border-radius:15px; color:#fff; max-width:260px; }
    .chip button { padding:4px 9px; border-radius:15px; }
    .chip .name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; padding-right:2px; }
    .needs { background:#1f8a4c; }
    .any { background:#2f6fd0; }
    .not { background:#c62839; }
    select, input:not([type=checkbox]) { height:32px; border:0; border-radius:6px; background:var(--input, #fff); color:inherit; padding:0 8px; font:inherit; max-width:220px; }
    .number { width:76px; }
    .sentence { flex:1; text-align:left; }
    footer { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-top:6px; padding-top:8px; border-top:1px solid #80838b55; }
    footer label { display:flex; align-items:center; gap:6px; margin-left:auto; }
    footer input[type=checkbox] { width:16px; height:16px; accent-color:var(--action, #454955); }
    .more { margin-left:auto; font-size:18px; padding:2px 8px; }
    :global(label) + .more { margin-left:0; font-size:inherit; }
    .find { position:relative; }
    .found { position:fixed; bottom:64px; z-index:1; display:grid; width:min(340px, 90%); padding:5px; border-radius:10px; background:var(--panel, #d5d6da); border:1px solid #80838b66; box-shadow:0 4px 18px #0005; }
    .found button { display:flex; justify-content:space-between; gap:12px; text-align:left; }
    small { opacity:.65; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    @media (prefers-reduced-motion:no-preference) {
        .rule-editor { animation:up .18s ease-out; }
        @keyframes up { from { opacity:0; translate:0 24px; } }
    }
</style>
