<!-- "The river can be taken when": a panel at the bottom; what it needs is clicked on the page. -->
<svelte:window onclickcapture={pick} ondblclickcapture={hold} onmousedowncapture={hold}
    onkeydowncapture={(e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }} />
<svelte:element this={'style'}>{marks}</svelte:element>

<div bind:this={node} class="rule-editor" role="dialog" tabindex="-1" aria-label="Requirements" ondragover={bring} ondragleave={leaveGoal} ondrop={bringIn}>
    <header>
        <span><b>{name}</b> {isVariant(data) ? 'is there when' : isTextRule(data) ? talk.open ? 'is there when' : 'are there when' : isPrice ? 'is another one when' : isShared(data) ? 'holds when' : isScore(data) ? 'counts when' : isTakeable(data) ? 'can be taken when' : isRow(data) ? 'is shown when' : 'is available when'}</span>
        {#if isTextRule(data) && !talk.open && data.requireds.length}<button class="else" onclick={() => addOtherwise((data as { id: string }).id)}>+ Otherwise</button>{/if}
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
        {@render line('needs', 'Needs', rules.needs)}
        {#each rules.when as req (req)}<div class="line"><span class="label">Needs</span>{@render chip(req)}{@render onlyIf(req)}</div>{/each}
        {#each rules.any as req (req)}<div class="line" class:active={slot === req} {@attach drop(req)}>{@render group(req)}{@render onlyIf(req)}{#if slot === req}<button class="another" title="Another list: any of these AND any of those" onclick={() => slot = 'any'}>and any of…</button>{/if}</div>{/each}
        {#if !rules.any.length || slot === 'any'}{@render line('any', 'Any of', [])}{/if}
        {@render line('not', 'Not with', rules.not)}
        {#each rules.points as req (req)}
            <div class="line" class:met={checkReq(req)}>
                <span class="label">Points</span>
                <select aria-label="Points" bind:value={req.reqId}>
                    {#each app.pointTypes as point (point.id)}<option value={point.id}>{point.name || point.id}</option>{/each}
                </select>
                {@render amount(req)}{@render cross(req)}{@render onlyIf(req)}
            </div>
        {/each}
        {#each rules.counts as req (req)}
            <div class="line" class:met={checkReq(req)}>
                <span class="label">Taken</span>
                {@render amount(req)}
                <span>from</span>
                <select aria-label="Taken from" value={placeOf(req)} onchange={(e) => countIn(req, e.currentTarget.value)}>
                    {#if placeOf(req) === 'several'}<option value="several">{reqSentence(req)}</option>{/if}
                    <option value="whole">the whole game</option>
                    <optgroup label="Rows">{#each app.rows as row, i (row)}<option value={'row:' + row.id}>{plainText(row.title) || `Row ${i + 1}`}</option>{/each}</optgroup>
                    {#if app.groups.length}<optgroup label="Groups">{#each app.groups as group (group.id)}<option value={'group:' + group.id}>{group.name || group.id}</option>{/each}</optgroup>{/if}
                </select>
                {@render cross(req)}{@render onlyIf(req)}
            </div>
        {/each}
        {#each rules.other as req (req)}
            <div class="line" class:met={checkReq(req)}><span class="label">Also</span>{@render sentence(req)}{@render cross(req)}</div>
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
            {#if lab('next-menu')}<button aria-expanded={shell.isMenu} title="All sections and their cards: click them there, too" onclick={() => shell.isMenu = !shell.isMenu}>☰ List of cards</button>{/if}
            {#if app.pointTypes.length}<button onclick={() => addPoints(data, app.pointTypes[0].id)}>+ Points</button>{/if}
            <button onclick={() => addCount(data)} title="At least so many choices taken from a row or a group">+ How many taken</button>
            {#if sharedOnes.length}<select aria-label="Shared requirement" title="A requirement with a name, from Features" value="" onchange={(e) => { addShared(data, e.currentTarget.value); e.currentTarget.value = ''; }}><option value="" hidden>+ Shared</option>{#each sharedOnes as it (it.id)}<option value={it.id}>{it.name || it.id}</option>{/each}</select>{/if}
            {#if data.requireds.length}<button title={lab('shelf') ? 'Onto the shelf: for another card or section' : 'For another card or section'} onclick={() => lab('shelf') ? shelveRules(data.requireds) : copyRequired(data.requireds)}>Copy these</button>{/if}
            {#if !lab('shelf') && app.tmpRequired?.length}<button title={app.tmpRequired.map(reqSentence).join('\n')} onclick={() => pasteRequired(data)}>Paste the copied</button>{/if}
            {@render written()}
            <button class="more" title="As text: and, or, if, sums, shared requirements" aria-label="As text" onclick={() => isText = true}><i class="mdi mdi-cog"></i></button>
        </footer>
    {/if}
</div>
{#if ghost}<span class="ghost chip any" style:left="{ghost.x}px" style:top="{ghost.y}px"><span class="name">{ghost.becomes}{ghost.text}</span></span>{/if}

{#snippet line(to: 'needs' | 'any' | 'not', label: string, items: Requireds[])}
    <div class="line" class:active={slot === to} {@attach drop(to)}>
        <span class="label">{t(label)}</span>
        {#each items as req (req)}{@render chip(req)}{/each}
        {@render more(to, label, items.length)}
    </div>
{/snippet}
{#snippet more(to: Slot, label: string, count: number)}
    <button class="chips" aria-pressed={isSlot(to)} aria-label={`${label}: choose on the page`} onclick={() => slot = to}>{isSlot(to) ? count ? '+ click more' : 'click a choice on the page' : count ? '+' : '–'}</button>
{/snippet}
<!-- A choice; dragged onto another one the two become a group. -->
{#snippet chip(req: Requireds, kind = req.required ? 'needs' : 'not')}
    <span class="chip {kind}" class:met={checkReq(req)} class:lifted={dragged === req} {@attach drop(req)}>
        <button class="name" title="Show it; drag it onto another: one of the two is enough" onpointerdown={(e) => lift(e, req)} onclick={() => { if (!wasDragged) showCard(idOf(req)); }}>{nameOf(req)}</button>
        {#if kind === 'not' && data.requireds.includes(req) && !isMutual(data, idOf(req)) && isTakeable(data) && choiceMap.has(idOf(req))}<button title="Only this side: the other one can still be taken after this. Click to forbid both ways." onclick={() => { toggleChoice(data, 'not', idOf(req), false); toggleChoice(data, 'not', idOf(req)); }}>→</button>{/if}
        <button aria-label={`Remove ${nameOf(req)}`} onclick={() => leave(req)}>×</button>
    </span>
{/snippet}
{#snippet group(req: Requireds)}
    <span class="label" class:met={checkReq(req)}>
        {#if req.orRequireds!.length > 1 || modeOf(req) !== 'any'}
            <select aria-label="How many of these" value={modeOf(req)} onchange={(e) => setMode(req, e.currentTarget.value as Mode)}>{#each modesFor(req.orRequireds!.length) as mode (mode)}<option value={mode}>{modeName(mode)}</option>{/each}</select>
        {:else}Any of{/if}
    </span>
    {#each req.orRequireds! as inner (inner)}
        {#if kindOf(inner) === 'any' && !inner.requireds?.length}
            <span class="box" class:active={slot === inner} class:lifted={dragged === inner} {@attach drop(inner)}>
                <button class="lift" aria-label="Move this group" title="Drag: out of here, or into another group" onpointerdown={(e) => lift(e, inner)}>⠿</button>{@render group(inner)}{@render cross(inner)}
            </span>
        {:else if inner.type === 'id' && !inner.requireds?.length}{@render chip(inner, inner.required ? 'any' : 'not')}
        {:else}<span class="chip any" class:met={checkReq(inner)}>{@render sentence(inner)}{@render cross(inner)}</span>{/if}
    {/each}
    {@render more(req, 'Any of', req.orRequireds!.length)}
{/snippet}
{#snippet onlyIf(req: Requireds)}
    {#if req.requireds?.length || isSlot({ when: req })}
        <span class="box when" class:active={isSlot({ when: req })}>
            <span title="Counts only while this is so">only if</span>
            {#each req.requireds as when (when)}
                {#if kindOf(when) === 'needs'}
                    <span class="chip any" class:met={checkReq(when)}><button class="name" onclick={() => showCard(idOf(when))}>{nameOf(when)}</button><button aria-label={`Remove ${nameOf(when)}`} onclick={() => req.requireds.splice(req.requireds.indexOf(when), 1)}>×</button></span>
                {:else}<span class="chip any" class:met={checkReq(when)}>{@render sentence(when)}<button aria-label="Remove" onclick={() => req.requireds.splice(req.requireds.indexOf(when), 1)}>×</button></span>{/if}
            {/each}
            {@render more({ when: req }, 'Only if', req.requireds.length)}
        </span>
    {:else}<button class="another" title="This counts only while another choice is taken" onclick={() => slot = { when: req }}>only if…</button>{/if}
{/snippet}
{#snippet sentence(req: Requireds)}<button class="sentence" title="Change it as text" onclick={() => isText = true}>{spell(req)}</button>{/snippet}
{#snippet cross(req: Requireds)}<button class="drop" aria-label="Remove" onclick={() => leave(req)}>×</button>{/snippet}
{#snippet written()}
    {#if !isScore(data) && !isRow(data) && !isShared(data) && data.requireds.length}
        <label title="The player reads the requirements on the card"><input type="checkbox" checked={data.requireds.some((req) => req.showRequired)} onchange={(e) => { for (const req of data.requireds) req.showRequired = e.currentTarget.checked; }} /> Written on the card</label>
    {/if}
{/snippet}
{#snippet amount(req: Requireds)}
    <select aria-label="Compare" value={req.operator} onchange={(e) => setOperator(req, e.currentTarget.value)}>
        {#each OPERATORS as [value, text]}<option {value}>{t(text)}</option>{/each}
    </select>
    <input class="number" type="number" aria-label="Number" bind:value={() => req.reqPoints, (n) => { if (typeof n === 'number') req.reqPoints = n; }} />
    <small>now {sidesOf(req)[0]}</small>
{/snippet}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import type { Attachment } from 'svelte/attachments';
    import { app, choiceMap, variableMap } from '$core/store/state/app.svelte';
    import { checkReq, sidesOf } from '$core/store/engine/requirements';
    import { dlgVariables } from '$core/store/state/ui.svelte';
    import { plainText } from '$core/store/text/html';
    import type { Addon, Choice, Requireds } from '$core/store/types';
    import { addCount, addPoints, askFor, addShared, countIn, idOf, isMutual, isRow, isScore, isShared, isTakeable, kindOf, modeOf, modesFor, modeName, nameGroups, placeOf, putAlone, putTogether, setMode, setOperator, sortRules, takeOut, toggleChoice, type Mode, type Slot, type Target } from '$lib/store/editor/requirements';
    import { copyRequired, pasteRequired } from '$lib/store/editor/clipboard';
    import { nameFor, writeRules } from '$lib/store/editor/rule-text';
    import { isOverShelf, putOver, shelveRules } from './shelf-out';
    import { giveRules, rulesThing, shelf } from '$lib/store/editor/shelf.svelte';
    import { reqSentence } from './req-sentence';
    import RuleText from './RuleText.svelte';
    import { openForm, PRICE_RULE } from './price.svelte';
    import { markInList, rule, showCard } from './rule.svelte';
    import { shell } from './shell.svelte';
    import { lab } from './flags.svelte';
    import { isVariant } from './scene.svelte';
    import { addOtherwise, isTextRule, talk } from './writing.svelte';

    const OPERATORS = [['2', 'at least'], ['4', 'at most'], ['3', 'exactly'], ['1', 'more than'], ['5', 'less than'], ['6', 'not']];
    let { data }: { data: Target } = $props();
    let node: HTMLElement;
    let isText = $state(false);
    let textField = $state<ReturnType<typeof RuleText>>();
    const rules = $derived(sortRules(data.requireds));
    const sharedOnes = $derived((app.globalRequirements ?? []).filter((it) => it !== data && it.requireds.length));
    const owner = $derived(isScore(data) ? [...choiceMap.values()].find(({ choice }) => choice.scores?.includes(data))?.choice : undefined);
    const isPrice = $derived('id' in data && data.id === PRICE_RULE);
    const name = $derived(isVariant(data) ? t('This picture') : isTextRule(data) ? talk.open ? t('This answer') : t('These words') : isPrice ? t('The price') : isShared(data) ? data.name || t('This requirement') : isScore(data) ? t('The price of {}', plainText(owner?.title ?? '') || t('this choice')) : plainText(data.title) || (isRow(data) ? t('This row') : t('This choice')));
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
        else if (!isShared(data)) {
            const at = [...choiceMap.values()].find(({ choice }) => choice === data || choice === owner || (choice as Choice).addons?.includes(data as Addon));
            if (at) openForm(at.row, at.choice as Choice);
        }
        close();
        dlgVariables.data = of as Choice;
        dlgVariables.isWord = false;
        dlgVariables.currentDialog = 'appRequirement-all';
    }

    // The page answers while the panel is open: a click on a card takes it, a click on points of the bar asks for them.
    const cardAt = (at: Element) => at.closest<HTMLElement>('[data-card], [data-place-choice], [data-pick]');
    function choiceAt(el: HTMLElement) {
        if (el.dataset.pick !== undefined) return choiceMap.get(el.dataset.pick)?.choice;
        if (el.dataset.card !== undefined) return choiceMap.get(el.dataset.card)?.choice;
        return app.rows[Number(el.closest<HTMLElement>('[data-place-row]')?.dataset.placeRow)]?.objects[Number(el.dataset.placeChoice)];
    }
    function hold(e: Event) {
        const at = e.target as Element;
        if (node.contains(at) || !cardAt(at) && !at.closest('[data-point]')) return;
        if (e.type === 'mousedown' && at.closest('[draggable=true]')) return; // from the shelf it can be dragged here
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
    const isSlot = (to: Slot) => slot === to || typeof slot === 'object' && typeof to === 'object' && 'when' in slot && 'when' in to && slot.when === to.when;
    function leave(req: Requireds) {
        // A ban leaves the other card too.
        if (data.requireds.includes(req) && ['needs', 'not'].includes(kindOf(req))) toggleChoice(data, kindOf(req) as Slot, idOf(req));
        else takeOut(data, req);
        if (slot === req || typeof slot === 'object') slot = sortRules(data.requireds).any[0] ?? 'needs';
    }
    // What the player reads about a group is a sentence of ours.
    $effect(() => nameGroups(data.requireds));

    // A chip is dragged onto another one, into a group or to another line.
    type Goal = Requireds | 'needs' | 'any' | 'not';
    const goals = new WeakMap<Element, Goal>();
    const drop = (goal: Goal): Attachment<HTMLElement> => (el) => { goals.set(el, goal); };
    let dragged = $state.raw<Requireds>();
    let wasDragged = false;
    let ghost = $state<{ x: number; y: number; text: string; becomes: string }>();
    let over: HTMLElement | undefined;
    function goalAt(x: number, y: number) {
        for (let el = document.elementFromPoint(x, y); el && node.contains(el); el = el.parentElement) if (goals.has(el)) return el as HTMLElement;
    }
    function lift(e: PointerEvent, req: Requireds) {
        const start = { x: e.clientX, y: e.clientY };
        wasDragged = false;
        if (e.button) return;
        e.preventDefault(); // no text is marked on the way
        const move = (e: PointerEvent) => {
            if (!dragged && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
            dragged = req;
            wasDragged = true;
            const el = goalAt(e.clientX, e.clientY), goal = el && goals.get(el);
            over?.classList.remove('over');
            over = goal !== undefined && goal !== req ? el : undefined;
            over?.classList.add('over');
            ghost = { x: e.clientX, y: e.clientY, text: req.type === 'or' ? modeName(modeOf(req)) : nameOf(req), becomes: typeof goal === 'object' && goal !== req && kindOf(goal) !== 'any' ? t('any of: {},', nameOf(goal)) + ' ' : '' };
        };
        const end = (e: Event) => {
            for (const [type, listener] of events) removeEventListener(type, listener as EventListener);
            const goal = over && goals.get(over);
            over?.classList.remove('over');
            over = ghost = dragged = undefined;
            if (e.type !== 'pointerup') return;
            const { clientX: x, clientY: y } = e as PointerEvent;
            if (isOverShelf(x, y)) putOver(rulesThing([req]));
            else if (goal !== undefined) land(req, goal);
        };
        const events = [['pointermove', move], ['pointerup', end], ['pointercancel', end]] as const;
        for (const [type, listener] of events) addEventListener(type, listener as EventListener);
    }
    function land(req: Requireds, goal: Goal) {
        if (typeof goal === 'object') slot = putTogether(data, req, goal) ?? slot;
        else if (goal === 'needs' && (req.required || req.type === 'or')) putAlone(data, req);
        else if (req.type === 'id' && (goal !== 'not' || req.required)) {
            leave(req);
            slot = toggleChoice(data, goal, idOf(req));
        }
    }

    // From the shelf (Shelf.svelte): a card becomes a requirement, a set is added.
    const isWanted = () => shelf.held && !isText && (shelf.held.kind === 'rules' || shelf.held.kind === 'card' && choiceMap.has(shelf.held.of ?? ''));
    function leaveGoal() {
        over?.classList.remove('over');
        over = undefined;
    }
    function bring(e: DragEvent) {
        if (!isWanted()) return;
        e.preventDefault();
        leaveGoal();
        over = shelf.held!.kind === 'rules' ? node : goalAt(e.clientX, e.clientY);
        over?.classList.add('over');
    }
    function bringIn(e: DragEvent) {
        if (!isWanted()) return;
        e.preventDefault();
        const it = shelf.held!, to = goalAt(e.clientX, e.clientY), goal = (to && goals.get(to)) ?? 'needs';
        leaveGoal();
        if (it.kind === 'rules') return void giveRules(it, data);
        const id = it.of!, isIn = (list: Requireds[]) => list.find((req) => req.type === 'id' && idOf(req) === id);
        if (typeof goal === 'string') askFor(data, goal, id);
        else if (kindOf(goal) === 'any') { if (!isIn(goal.orRequireds!)) toggleChoice(data, goal, id); }
        else if (idOf(goal) !== id) {
            askFor(data, 'needs', id);
            const req = isIn(data.requireds);
            if (req) land(req, goal);
        }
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
        for (const id of variableMap.keys()) if (result.length < 7 && id.toLowerCase().includes(text)) result.push({ id, title: id, row: t('variable') });
        return result;
    });

    // Marks on the cards of the page.
    const COLOR = { needs: '#1f8a4c', any: '#2f6fd0', not: '#c62839' };
    const marks = $derived.by(() => {
        const at = (id: string) => `[data-card="${CSS.escape(id)}"]`;
        const mark = (id: string, kind: keyof typeof COLOR, text: string) => `${at(id)}{outline:3px solid ${COLOR[kind]} !important;outline-offset:-3px;position:relative;overflow:visible !important}`
            + `${at(id)}::after{content:'${text}' !important;position:absolute !important;inset:auto !important;top:-9px !important;left:12px !important;width:auto !important;height:auto !important;opacity:1 !important;z-index:6;padding:1px 9px;border-radius:9px;background:${COLOR[kind]} !important;color:#fff;font:600 12px/1.5 system-ui;transform:none !important}` + markInList(id, COLOR[kind], text);
        const color = COLOR[typeof slot === 'object' ? 'any' : slot];
        return `[data-pick]{cursor:copy !important}[data-card],[data-card] *,[data-place-choice] *{cursor:copy !important}[data-card]:hover{outline:3px solid ${color} !important;outline-offset:-3px}`
            + rules.needs.map((req) => mark(idOf(req), 'needs', t('needed'))).join('')
            + rules.any.flatMap(function named(req): string[] { return req.type === 'or' ? req.orRequireds!.flatMap(named) : req.type === 'id' ? [mark(idOf(req), req.required ? 'any' : 'not', req.required ? 'one of' : 'not with')] : []; }).join('')
            + rules.when.map((req) => mark(idOf(req), req.required ? 'needs' : 'not', req.required ? t('needed') : t('not with'))).join('')
            + rules.not.map((req) => mark(idOf(req), 'not', 'not with')).join('')
            + (isTakeable(data) ? `${at(data.id)}{outline:3px dashed var(--action, #454955) !important;outline-offset:-3px}${at(data.id)},${at(data.id)} *{cursor:default !important}` : '');
    });
</script>

<style>
    .rule-editor {
        position:fixed; z-index:63; left:50%; bottom:66px; transform:translateX(-50%); width:min(760px, calc(100vw - 12px)); max-height:min(56vh, 460px); overflow:auto;
        padding:12px 14px; border-radius:14px; color:var(--ink, #202127); background:var(--panel, #d5d6da); border:1px solid #80838b66; box-shadow:0 8px 32px #0006; font:14px/1.4 system-ui;
    }
    @media (min-width:1000px) {
        :global(body:has(.drawer, .project-menu.at-right)) .rule-editor { left:calc(50% - 200px); max-width:calc(100vw - 420px); }
        :global(body:has(.drawer.left, .project-menu:not(.at-right, .at-top))) .rule-editor { left:calc(50% + 170px); max-width:calc(100vw - 420px); }
    }
    header { display:flex; align-items:center; justify-content:space-between; font-size:16px; margin-bottom:6px; }
    button { border:0; border-radius:7px; background:transparent; color:inherit; font:inherit; padding:5px 9px; }
    button:hover { background:#85889438; }
    .else { margin-left:auto; }
    .done { background:var(--action, #454955); color:#fff; padding:6px 16px; }
    .done:hover { background:var(--action, #454955); filter:brightness(1.15); }
    .line { display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding:4px 6px; border-radius:9px; min-height:40px; }
    .line.active { background:#85889430; }
    .label { min-width:66px; font-weight:600; }
    .label.met::before, .met > .label::before { content:'✓ '; color:#1f8a4c; }
    .label select { font-weight:600; field-sizing:content; }
    .chips { opacity:.75; border:1px dashed currentColor; }
    .another { opacity:0; transition:opacity .15s; }
    .line:hover .another, .line:focus-within .another { opacity:.75; }
    .box { display:inline-flex; flex-wrap:wrap; align-items:center; gap:6px; padding:3px 4px 3px 8px; border:1px solid #80838b88; border-radius:12px; background:#8881; }
    .box.active { background:#85889430; }
    .box .label { min-width:0; }
    .box .chips { padding:2px 8px; }
    .lift { padding:2px; opacity:.6; cursor:grab; touch-action:none; }
    :global(.rule-editor .over) { outline:2px dashed #2f6fd0; outline-offset:2px; }
    .lifted { opacity:.4; }
    .ghost { position:fixed; z-index:64; font:14px/1.4 system-ui; translate:12px -50%; pointer-events:none; box-shadow:0 4px 14px #0006; }
    .ghost .name { padding:4px 11px !important; }
    .chip { display:inline-flex; align-items:center; border-radius:15px; color:#fff; max-width:260px; }
    .chip button { padding:4px 9px; border-radius:15px; }
    .chip.met .name::before { content:'✓ '; }
    .chip .name { touch-action:none; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; padding-right:2px; }
    .needs { background:#1f8a4c; }
    .any { background:#2f6fd0; }
    .not { background:#c62839; }
    select, input:not([type=checkbox]) { height:32px; border:0; border-radius:6px; background:var(--input, #fff); color:inherit; padding:0 8px; font:inherit; max-width:220px; }
    .number { width:76px; }
    .sentence { text-align:left; }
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
