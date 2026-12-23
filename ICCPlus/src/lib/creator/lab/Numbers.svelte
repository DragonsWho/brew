<!-- The numbers behind the hints: points left after each section, how often each card is taken. -->
<TrialBar />
{#if stats}
    <div class="line">
        <select aria-label="Points" bind:value={shown}>{#each points as point (point.id)}<option value={point.id}>{nameOfPoint(point.id)}</option>{/each}</select>
        <select aria-label="Players" bind:value={style}><option value="">All players</option>{#each STYLES as one (one)}<option value={one}>{KINDS[one]}</option>{/each}</select>
        <button disabled={play.isBusy || !typical} title="Load a typical play of this player" onclick={() => typical && loadPlay(typical.code)}>See a play</button>
    </div>
    {#if point}
        <h4>{nameOfPoint(point.id)} left after each section</h4>
        <ol>
            <li><span class="name">At the start</span><span class="band"></span><b>{point.start}</b></li>
            {#each point.sections.toSorted((a, b) => placeOf(a.row) - placeOf(b.row)) as section (section.row)}
                {@const mid = style ? section.styles[style] : section.left.median}
                <li>
                    <button class="name" onclick={() => goRow(section.row)}>{rowOf(section.row)}</button>
                    <span class="band" title="Half of the plays: {section.left.q1} to {section.left.q3}">
                        {#if !style}<i style:left="{at(section.left.q1)}%" style:width="{Math.max(1, at(section.left.q3) - at(section.left.q1))}%"></i>{/if}
                        {#if mid !== undefined}<u style:left="{at(mid)}%"></u>{/if}
                    </span>
                    <b class:out={point.isMoney && section.empty > section.n / 2}>{mid ?? '–'}</b>
                </li>
            {/each}
        </ol>
    {/if}
    <h4>Cards <select aria-label="Section" bind:value={from}><option value="">of all sections</option>{#each app.rows as row (row.id)}<option value={row.id}>{rowName(row)}</option>{/each}</select></h4>
    <table>
        <thead><tr>{#each HEADS as [key, name, title] (key)}<th aria-sort={sort === key ? (isUp ? 'ascending' : 'descending') : undefined}><button {title} onclick={() => { if (sort === key) isUp = !isUp; else [sort, isUp] = [key, key === 'name']; }}>{name}{sort === key ? (isUp ? ' ↑' : ' ↓') : ''}</button></th>{/each}</tr></thead>
        <tbody>
            {#each list.slice(0, isLong ? undefined : 40) as card (card.id)}
                <tr><td><button onclick={() => showCard(card.parent ?? card.id)}>{card.name}</button></td><td>{card.price ?? ''}</td><td>{card.taken}%</td><td>{card.could}%</td></tr>
            {/each}
        </tbody>
    </table>
    {#if list.length > 40 && !isLong}<button class="more" onclick={() => isLong = true}>and {list.length - 40} more</button>{/if}
{/if}

<script lang="ts">
    import { app, choiceMap, rowMap } from '$core/store/state/app.svelte';
    import type { Choice } from '$core/store/types';
    import { authorProject, priceTable, type Style } from '$lib/analysis';
    import { STYLES } from '$lib/analysis/types';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import { loadPlay, play } from '$lib/store/editor/test-play.svelte';
    import { showCard } from './rule.svelte';
    import { trial } from '$lib/store/editor/trial.svelte';
    import TrialBar from './TrialBar.svelte';

    const KINDS: Record<Style, string> = { random: 'Random', spender: 'Takes all it can', saver: 'Takes little', dear: 'The dearest first', drawbacks: 'Drawbacks first', theme: 'What fits together' };
    const HEADS = [['name', 'Card', ''], ['price', 'Price', 'Without conditions; below zero it gives'], ['taken', 'Taken', 'Of the plays that came to its section'], ['could', 'Could', 'Plays in which it could be taken at some moment']] as const;

    const stats = $derived(trial.stats), points = $derived((stats?.points ?? []).filter(({ id }) => app.pointTypes.some((point) => point.id === id && !point.editorMemory)).toSorted((a, b) => Number(b.isMoney) - Number(a.isMoney)));
    let shown = $derived(points[0]?.id ?? ''), style = $state<Style | ''>(''), from = $state(''), sort = $state<typeof HEADS[number][0]>('taken'), isUp = $state(false), isLong = $state(false);
    const point = $derived(points.find(({ id }) => id === shown)), typical = $derived(stats?.examples.find((one) => one.style === (style || 'random')));
    const low = $derived(point ? Math.min(0, ...point.sections.map(({ left }) => left.q1)) : 0), high = $derived(point ? Math.max(1, point.start, ...point.sections.flatMap(({ left, styles }) => [left.q3, ...Object.values(styles)])) : 1);
    const at = (value: number) => Math.max(0, Math.min(100, (value - low) / (high - low) * 100));
    const prices = $derived(stats ? new Map(priceTable(authorProject(), stats).cards.filter((card) => card.point === shown).map((card) => [card.id, card.price])) : new Map<string, number>());
    const list = $derived((stats?.cards ?? []).filter((card) => (!from || card.row === from) && card.there).map((card) => ({
        id: card.id, parent: card.parent, name: nameOf(card.id), price: prices.get(card.id), taken: Math.round(card.taken / card.there * 100), could: Math.round((card.open + card.given) / card.there * 100),
    })).toSorted((a, b) => (isUp ? 1 : -1) * (sort === 'name' ? a.name.localeCompare(b.name) : (a[sort] ?? 0) - (b[sort] ?? 0))));

    const nameOf = (id: string) => (choiceMap.has(id) ? choiceName(choiceMap.get(id)!.choice as Choice) : id);
    const nameOfPoint = (id: string) => app.pointTypes.find((one) => one.id === id)?.name.trim() || id;
    const rowOf = (id: string) => (rowMap.has(id) ? rowName(rowMap.get(id)!) : id);
    const placeOf = (id: string) => app.rows.findIndex((row) => row.id === id);
    const goRow = (id: string) => document.getElementById('studio-row-' + placeOf(id))?.scrollIntoView({ block: 'start', behavior: 'smooth' });
</script>

<style>
    h4 { display:flex; align-items:center; gap:8px; margin:18px 0 6px; font:600 14px/1.4 system-ui; }
    button, select { border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    select { min-width:0; height:32px; padding:0 8px; }
    .line { display:flex; gap:6px; }
    .line > * { flex:1; min-height:34px; }
    ol { margin:0; padding:0; list-style:none; }
    li { display:flex; align-items:center; gap:10px; min-height:28px; border-top:1px solid #8883; }
    .name { flex:1; min-width:0; padding:3px 0; border-radius:0; background:transparent; text-align:left; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .band { position:relative; flex:none; width:130px; height:12px; border-radius:4px; background:#85889430; }
    .band i, .band u { position:absolute; top:0; bottom:0; border-radius:4px; }
    .band i { background:var(--accent); opacity:.45; }
    .band u { width:3px; margin-left:-1px; background:currentColor; }
    li b { flex:none; min-width:34px; text-align:right; font-weight:600; font-variant-numeric:tabular-nums; }
    .out { color:#c62839; }
    table { width:100%; border-collapse:collapse; font-variant-numeric:tabular-nums; }
    td { padding:2px 0 2px 8px; border-top:1px solid #8883; text-align:right; }
    td:first-child, th:first-child { padding-left:0; text-align:left; }
    td button { padding:4px 0; border-radius:0; background:transparent; text-align:left; overflow-wrap:anywhere; }
    th { font-weight:400; text-align:right; }
    th button { min-height:30px; padding:0; background:transparent; font-weight:600; white-space:nowrap; }
    .more { width:100%; min-height:32px; margin-top:8px; }
</style>
