<!-- The everyday settings of a row, beside its title; the rest is one button away (EditRow.svelte). -->
<SidePanel {at} {by} label="Row settings" title={rowName(row)} {onclose}
    tools={[isShort() ? { name: 'All settings', act: openAll } : { name: 'Requirements', act: needs, isOn: row.requireds.length > 0 }, { name: 'Copy', act: copy }, { name: 'Delete', act: drop }]}>
    {#if !row.isButtonRow}
        <section>
            {#if !row.title || !row.titleText}<div class="line first">{#if !row.title}<button onclick={() => writeIn('title')}>+ Title</button>{/if}{#if !row.titleText}<button onclick={() => writeIn('text')}>+ Text</button>{/if}</div>{/if}
            <PictureButtons item={row} {row} {onclose} />
            {#if row.image}<PicturePlace kind="row" template={row.template} onpick={(template) => row.template = template} />{/if}
            {#if !isShort() && lab('scenes')}<div class="line"><button title="Layers behind the row that change with the choices" onclick={() => { const open = { row }; onclose(); sceneEdit.open = open; }}>{row.scene ? 'Scene behind the row: change' : '+ Scene behind the row'}</button></div>{/if}
        </section>
    {/if}
    <section>
        <h4>Cards side by side</h4>
        <div class="line" role="group" aria-label="Cards side by side">
            {#each [1, 2, 3, 4, 5, 6, 8] as n (n)}{@const value = WIDTHS[n - 1].value}<button aria-pressed={row.objectWidth === value} onclick={() => row.objectWidth = value}>{n}</button>{/each}
        </div>
        {#if own}<small>Cards with a width of their own: {own}.</small>{/if}
    </section>
    <section>
        <h4>The player takes</h4>
        <div class="line" role="group" aria-label="The player takes">
            {#each [[0, 'Any number'], [1, '1'], [2, '2'], [3, '3']] as const as [n, name] (n)}<button aria-pressed={row.allowedChoices === n} style:flex={n ? 1 : 2.6} onclick={() => row.allowedChoices = n}>{t(name)}</button>{/each}
            <input type="number" min="1" aria-label="At most" placeholder="…" value={row.allowedChoices > 3 ? row.allowedChoices : ''} oninput={(e) => row.allowedChoices = Math.max(0, Math.trunc(e.currentTarget.valueAsNumber || 0))} />
        </div>
        {#if row.allowedChoices === 1}<small>Another card takes the place of the first.</small>{/if}
    </section>
    {#if isShort()}
        <section>
            <h4>Shown only when</h4>
            {#each row.requireds as one (one)}<button class="item" onclick={needs}><span>{reqSentence(one)}</span></button>{/each}
            <button class="item add" onclick={needs}><svg class="sign" viewBox="0 0 24 24" aria-hidden="true"><path d={KEY}/></svg>{row.requireds.length ? 'Change' : '+ Requirement'}</button>
        </section>
        {#if lab('living-text') && !row.isButtonRow}
            <section>
                <h4>Dialogue</h4>
                <button class="item add" title="A conversation under the heading; its answers can take cards" onclick={() => { const it = row; onclose(); talk.open = it; }}>{row.talk ? 'Change' : '+ Dialogue under the heading'}</button>
            </section>
        {/if}
    {/if}
    {#if lab('loose-cards') && !row.isResultRow && !row.isGroupRow}
        <section>
            <h4>Anywhere on the row</h4>
            <div class="line">
                <label class="file">+ Picture<input type="file" accept="image/*" onchange={(e) => { const file = e.currentTarget.files?.[0]; if (file) void addPicture(row, file); e.currentTarget.value = ''; }} /></label>
                {#if row.objects.length}
                    {#if row.objects.every((choice) => choice.editorFree)}<button onclick={() => putBack(row, row.objects)}>Cards into a grid</button>
                    {:else}<button onclick={() => letLoose(row, row.objects)}>All cards free</button>{/if}
                {/if}
            </div>
            <small>A picture may stick out, lie over cards, come with a choice: its pencil has the rest.</small>
        </section>
    {/if}
    <section>
        <h4>This row</h4>
        <select aria-label="Kind of row" value={kind} onchange={(e) => setKind(e.currentTarget.value)}>
            <option value="cards">Cards to take</option>
            <option value="info">Cards only to read</option>
            <option value="result">Shows what the player took</option>
            {#if kind === 'group'}<option value="group">Shows a group of cards</option>{/if}
            {#if kind === 'button'}<option value="button">A button</option>{/if}
        </select>
    </section>
    {#if !isShort()}<section><button class="all" onclick={openAll}>All settings</button></section>{/if}
</SidePanel>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { app, objectWidths } from '$core/store/state/app.svelte';
    import type { Row } from '$core/store/types';
    import { rowName } from '$lib/store/editor/labels';
    import { shelveRow } from './shelf-out';
    import { cloneRow, deleteRow } from '$lib/store/editor/rows';
    import { lab } from './flags.svelte';
    import { addPicture, letLoose, putBack } from './loose.svelte';
    import PictureButtons from './PictureButtons.svelte';
    import PicturePlace from './PicturePlace.svelte';
    import { showPlacement } from './placement-motion';
    import { openForm } from './price.svelte';
    import { rule } from './rule.svelte';
    import { KEY } from './icons';
    import { reqSentence } from './req-sentence';
    import { isShort, sceneEdit } from './scene.svelte';
    import { talk } from './writing.svelte';
    import SidePanel from './SidePanel.svelte';

    let { row, at, by, onclose }: { row: Row; at: HTMLElement; by?: { x: number; y: number }; onclose: () => void } = $props();
    const WIDTHS = objectWidths.filter((width) => width.text.endsWith('per row'));
    const own = $derived(row.overrideWidth ? 0 : row.objects.filter((choice) => choice.objectWidth && choice.objectWidth !== row.objectWidth).length);
    const kind = $derived(row.isButtonRow ? 'button' : row.isResultRow ? 'result' : row.isGroupRow ? 'group' : row.isInfoRow ? 'info' : 'cards');
    function needs() {
        const it = row;
        onclose();
        rule.data = it;
    }
    function openAll() {
        const it = row;
        onclose();
        openForm(it);
    }
    function copy() {
        const it = row, at = app.rows.indexOf(it);
        onclose();
        if (lab('shelf')) return shelveRow(it);
        cloneRow(it, at);
        showPlacement(at + 1);
    }
    function drop() {
        const it = row;
        onclose();
        deleteRow(it, app.rows.indexOf(it));
    }
    /** On the page, where the player will read it. */
    function writeIn(what: 'title' | 'text') {
        const place = at.closest('[data-place-row]')?.querySelector(`.row-header .in-place-text[data-prop="${what}"]`);
        onclose();
        place?.dispatchEvent(new Event('write'));
    }
    function setKind(next: string) {
        if (next === 'button' || next === 'group') return;
        Object.assign(row, { isButtonRow: false, isResultRow: next === 'result', isGroupRow: false, isInfoRow: next === 'info' });
    }
</script>

<style>
    .first { margin-bottom:6px; }
    .item { display:flex; align-items:center; gap:8px; width:100%; min-height:34px; height:auto !important; margin-bottom:5px; padding:5px 10px; text-align:left; }
    .item span { flex:1; }
    .add { margin:0; justify-content:center; background:transparent !important; box-shadow:inset 0 0 0 1px #8886; }
    .add:hover { background:#85889438 !important; }
    select { width:100%; padding:0 8px; }
    input { width:52px; text-align:center; }
    .file { flex:1; height:34px; border-radius:8px; background:var(--input); line-height:34px; text-align:center; cursor:pointer; }
    .file:hover { background:color-mix(in srgb, var(--input), currentColor 12%); }
    .file input { display:none; }
</style>
