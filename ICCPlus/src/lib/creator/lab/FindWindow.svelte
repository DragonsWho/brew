<!-- Ctrl+K (lab find-window): one field for sections, cards and what the editor can do. Arrows and Enter, as everywhere. -->
<svelte:window onkeydown={(e) => {
    if (isKey(e, 'find')) { e.preventDefault(); shell.isMenu = false; shell.isFinding = !shell.isFinding; query = ''; at = 0; }
}} />
{#if shell.isFinding}
    <button class="behind" tabindex="-1" aria-label="Close" onclick={close}></button>
    <div class="find" role="dialog" aria-label="Find">
        <input {@attach (el) => el.focus()} type="search" role="combobox" aria-expanded="true" aria-controls="find-hits" aria-label="Find a section, a card or a tool" placeholder="Find a section, a card or a tool…" bind:value={query} oninput={() => at = 0} onkeydown={keys} />
        <div class="hits" id="find-hits" role="listbox" bind:this={list}>
            {#each hits as hit, i (hit.key)}
                {#if i === 0 || hits[i - 1].kind !== hit.kind}<h3>{t(hit.kind)}</h3>{/if}
                <button role="option" aria-selected={i === at} onpointermove={() => at = i} onclick={() => take(hit)}>
                    {#if hit.path}<svg viewBox="0 0 24 24" aria-hidden="true"><path d={hit.path}/></svg>{/if}<span>{hit.name}</span>{#if hit.more}<small>{hit.more}</small>{/if}
                </button>
            {:else}<p>Nothing with “{query.trim()}”.</p>{/each}
        </div>
    </div>
{/if}

<script lang="ts">
    import { many, t } from '$lib/store/editor/words.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { redo, undo } from '$lib/store/editor/history.svelte';
    import { rowName } from '$lib/store/editor/labels';
    import { TOOLS } from './bar.svelte';
    import { lab } from './flags.svelte';
    import { isKey } from './keys.svelte';
    import { findPlaces, goTo } from './find';
    import { shell, type Panel } from './shell.svelte';

    let { show, onplay, onnew }: { show: (panel: Panel) => void; onplay: () => void; onnew: () => void } = $props();
    type Line = { key: string; kind: string; name: string; more?: string; path?: string; run: () => void };
    let query = $state(''), at = $state(0), list = $state<HTMLElement>();

    const panel = (id: Exclude<Panel, 'arrange' | 'shelf'>): Line => ({ key: id, kind: 'Tools', name: t(TOOLS[id].label && id !== 'look' ? TOOLS[id].label! : TOOLS[id].name), more: t(TOOLS[id].what), path: TOOLS[id].path, run: () => show(id) });
    const tool = (id: string, name: string, run: () => void): Line => ({ key: id, kind: 'Tools', name: t(name), path: TOOLS[id].path, run });
    const LINES = $derived([panel('look'), panel('lists'), panel('check'), panel('save'), panel('settings'), ...(lab('shelf') ? [tool('clipboard', 'Shelf', () => show('shelf'))] : []), tool('play', 'Play as a reader', () => onplay()), tool('row', 'New section', () => onnew()), tool('undo', 'Undo', undo), tool('redo', 'Redo', redo)]);
    const hits = $derived.by((): Line[] => {
        if (!shell.isFinding) return [];
        const wish = query.trim().toLowerCase();
        const sections = app.rows.map((row): Line => ({ key: 'row ' + row.id, kind: 'Sections', name: rowName(row), more: `${row.objects.length} ${many(row.objects.length, 'card', 'cards')}`, run: () => goTo(row.id) }));
        if (!wish) return [...LINES, ...sections];
        const found = findPlaces(wish).slice(0, 40).map(({ id, name, where, isRow }): Line => ({ key: (isRow ? 'row ' : 'card ') + id, kind: isRow ? 'Sections' : 'Cards', name, more: where, run: () => goTo(id) }));
        // A kind at a time, or its heading would come twice.
        return [...LINES.filter(({ name, more }) => `${name} ${more ?? ''}`.toLowerCase().includes(wish)), ...found.filter(({ kind }) => kind === 'Sections'), ...found.filter(({ kind }) => kind === 'Cards')];
    });
    function close() {
        shell.isFinding = false;
        query = '';
        at = 0;
    }
    function take(hit?: Line) {
        if (!hit) return;
        close();
        hit.run();
    }
    function keys(e: KeyboardEvent) {
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (step && hits.length) {
            at = (at + step + hits.length) % hits.length;
            requestAnimationFrame(() => list?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }));
        }
        else if (e.key === 'Enter') take(hits[at]);
        else if (e.key === 'Escape') close();
        else return;
        e.preventDefault();
        e.stopPropagation();
    }
</script>

<style>
    * { box-sizing:border-box; }
    .behind { position:fixed; inset:0; z-index:66; border:0; background:#0005; }
    .find { position:fixed; z-index:67; top:min(12vh, 110px); left:50%; transform:translateX(-50%); width:min(560px, calc(100vw - 20px)); max-height:min(68vh, calc(var(--seen, 100dvh) - 30px)); display:flex; flex-direction:column; padding:10px; border:1px solid #80838b66; border-radius:14px; color:var(--ink); background:var(--panel); box-shadow:0 16px 50px #0007; font:14px/1.4 system-ui; }
    input { flex:none; height:44px; padding:0 14px; border:0; border-radius:9px; background:var(--input); color:inherit; font:16px system-ui; }
    .hits { overflow:auto; margin-top:6px; }
    h3 { margin:10px 12px 4px; font:600 12.5px system-ui; opacity:.65; }
    .hits button { display:flex; align-items:center; gap:11px; width:100%; min-height:38px; padding:4px 12px; border:0; border-radius:8px; background:transparent; color:inherit; font:inherit; text-align:left; }
    .hits [aria-selected=true] { background:#85889448; }
    span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    small { margin-left:auto; max-width:50%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12.5px; opacity:.65; }
    svg { flex:none; width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    p { margin:14px 12px; opacity:.75; }
    @media (max-width:650px) { .find { top:10px; } }
</style>
