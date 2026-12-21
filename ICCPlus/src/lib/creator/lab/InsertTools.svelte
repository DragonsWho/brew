<script lang="ts">
    import { tick } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { addChoice, pasteRow } from '$lib/store/editor/rows';
    import { reqSentence } from './req-sentence';

    let { canvas, insertRow }: { canvas: HTMLDivElement; insertRow: (index: number) => void } = $props();
    type Mode = 'row' | 'choice' | 'paste' | 'pasteRow';
    type Target = { row: number; choice?: number; label: string; rect: DOMRect };
    let mode = $state<Mode>();
    let clipboard = $state(false);
    let target = $state<Target>();
    let pointer: { x: number; y: number } | undefined;

    function select(next?: Mode) {
        mode = mode === next ? undefined : next;
        target = pointer = undefined;
        clipboard = false;
    }

    function locate(x: number, y: number): Target | undefined {
        const elements = document.elementsFromPoint(x, y);
        const section = elements.find(el => el.hasAttribute('data-place-row'));
        if (!section || !canvas.contains(section)) {
            if ((mode === 'row' || mode === 'pasteRow') && y >= canvas.getBoundingClientRect().bottom) {
                const rect = canvas.getBoundingClientRect();
                return { row: app.rows.length, label: 'At end of project', rect: new DOMRect(rect.left, rect.bottom, rect.width, 4) };
            }
            return;
        }
        const row = Number(section.getAttribute('data-place-row'));
        const data = app.rows[row];
        const box = section.getBoundingClientRect();
        if (mode === 'row' || mode === 'pasteRow') {
            const after = y > box.top + box.height / 2;
            return { row: row + Number(after), label: (after ? 'After' : 'Before') + ' row ' + (row + 1),
                rect: new DOMRect(box.left, (after ? box.bottom : box.top) - 2, box.width, 4) };
        }
        if (!data.isEditModeOn || section.classList.contains('row-folded')) return;
        const card = elements.find(el => el.hasAttribute('data-place-choice'));
        const index = card ? Number(card.getAttribute('data-place-choice')) : undefined;
        if (mode === 'paste') {
            return { row, choice: index, label: index === undefined ? 'Apply to row ' + (row + 1) : 'Apply to choice ' + (index + 1),
                rect: (card ?? section.querySelector('.studio-row-form') ?? section).getBoundingClientRect() };
        }
        if (data.isGroupRow || data.isResultRow) return;
        if (!data.objects.length) {
            return { row, choice: 0, label: 'First choice in row ' + (row + 1), rect: new DOMRect(box.left, box.bottom - 3, box.width, 4) };
        }
        if (!card || index === undefined) return;
        const r = card.getBoundingClientRect();
        const stacked = r.width > box.width * .9;
        const after = stacked ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
        return { row, choice: index + Number(after), label: (after ? 'After' : 'Before') + ' choice ' + (index + 1),
            rect: stacked ? new DOMRect(r.left, (after ? r.bottom : r.top) - 2, r.width, 4)
                : new DOMRect((after ? r.right : r.left) - 2, r.top, 4, r.height) };
    }

    function aim(e: MouseEvent) {
        pointer = { x: e.clientX, y: e.clientY };
        target = locate(pointer.x, pointer.y);
    }

    function refresh() {
        if (mode && pointer) target = locate(pointer.x, pointer.y);
    }

    async function place(e: MouseEvent) {
        const hit = locate(e.clientX, e.clientY);
        if (!hit) return;
        const action = mode;
        select();
        if (action === 'pasteRow') return pasteRow(hit.row);
        if (action === 'row') return insertRow(hit.row);
        const row = app.rows[hit.row];
        if (action === 'paste') {
            const dest = hit.choice === undefined ? row : row.objects[hit.choice];
            dest.requireds.push(...JSON.parse(JSON.stringify(app.tmpRequired ?? [])));
        } else if (action === 'choice' && hit.choice !== undefined) {
            addChoice(row, hit.choice);
            await tick();
            canvas.querySelector(`[data-place-row="${hit.row}"] [data-place-choice="${hit.choice}"]`)?.scrollIntoView({block: 'nearest'});
        }
    }
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') select(); }}
    onscrollcapture={refresh}
    onresize={refresh} />

{#if mode}
    <button class="aim" aria-label="Place item" onpointermove={aim} onclick={place}
        ondragover={e => { e.preventDefault(); aim(e); }} ondrop={e => { e.preventDefault(); place(e); }}></button>
    {#if target}
        {@const r = target.rect}
        <div class="marker" class:paste={mode === 'paste'} style:left={r.x+'px'} style:top={r.y+'px'}
            style:width={r.width+'px'} style:height={r.height+'px'}></div>
    {/if}
    <div class="hint">
        {target?.label ?? (mode === 'row' || mode === 'pasteRow' ? 'Choose a row edge' : mode === 'choice' ? 'Point at a card or an empty row in edit mode' : 'Choose a row or card in edit mode')}
        <button aria-label="Cancel placement" onclick={() => select()}>Esc ×</button>
    </div>
{/if}
<aside aria-label="Insert tools">
    <button title="Insert row" aria-label="Insert row" aria-pressed={mode === 'row'} onclick={() => select('row')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h18v8H3zM3 17h9m5-4v8m-4-4h8"/></svg>
    </button>
    <button title="Insert choice" aria-label="Insert choice" aria-pressed={mode === 'choice'} onclick={() => select('choice')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20H3V4h18v8M7 8h10M7 12h5m5 1v8m-4-4h8"/></svg>
    </button>
    <button title="Clipboard" aria-label="Clipboard" aria-expanded={clipboard} onclick={() => { const open = !clipboard; select(); clipboard = open; }}>
        <i class="mdi mdi-clipboard-outline"></i>
        {#if app.tmpRequired?.length}<small>{app.tmpRequired.length}</small>{/if}
    </button>
    {#if clipboard}
        <section>
            <strong>Clipboard</strong>
            {#if app.tmpRow?.length}
                <button onclick={() => select('pasteRow')}>Insert copied row</button>
            {/if}
            {#if app.tmpRequired?.length}
                <p>Click or drag to apply a copy.</p>
                <button draggable="true" aria-label="Apply copied requirements" onclick={() => select('paste')}
                    ondragstart={e => { e.dataTransfer?.setData('text/plain', 'Requirements'); mode = 'paste'; }}
                    ondragend={() => select()}>
                    {#each app.tmpRequired as rule}<span>{reqSentence(rule)}</span>{/each}
                </button>
            {:else}
                <p>Copy a requirement using its clipboard icon. It will appear here.</p>
            {/if}
        </section>
    {/if}
</aside>

<style>
    aside, .hint { position:fixed; z-index:62; display:flex; align-items:center; }
    aside, .hint, section { color:var(--ink); background:var(--panel); box-shadow:0 2px 12px #0003; border:1px solid #80838b66; font:14px/1.4 system-ui; border-radius:10px; padding:4px; }
    aside { top:50%; right:6px; transform:translateY(-50%); flex-direction:column; }
    svg { width:22px; height:22px; stroke:currentColor; fill:none; stroke-width:1.8; stroke-linejoin:round; vertical-align:middle; }
    button { color:inherit; background:transparent; border:0; border-radius:6px; padding:8px; }
    aside > button { width:38px; height:40px; font-size:21px; padding:0; position:relative; }
    button:hover { background:#85889438; }
    button[aria-pressed=true], button[aria-expanded=true], small { background:var(--action); color:white; }
    small { position:absolute; top:0; right:0; font:11px system-ui; padding:1px 4px; border-radius:10px; }
    section { position:absolute; right:calc(100% + 6px); width:min(270px, 75vw); padding:14px; }
    section p { margin:6px 0; }
    section button { width:100%; background:var(--input); text-align:left; cursor:grab; overflow-wrap:anywhere; max-height:40vh; overflow:auto; }
    span { display:block; }
    .aim, .marker { position:fixed; z-index:60; border-radius:0; }
    .aim, .aim:hover { inset:0; width:100%; height:100%; background:transparent; cursor:crosshair; }
    .marker { pointer-events:none; background:var(--accent); box-shadow:0 0 0 1px #fff9; }
    .paste { background:transparent; outline:3px solid var(--accent); outline-offset:-4px; }
    .hint { top:10px; left:50%; transform:translateX(-50%); width:max-content; max-width:90vw; padding-left:14px; gap:10px; pointer-events:none; }
    .hint button { white-space:nowrap; pointer-events:auto; }
    @media(max-width:650px) {
        aside { top:auto; bottom:105px; transform:none; flex-direction:row; }
        section { bottom:calc(100% + 6px); right:0; }
    }
</style>
