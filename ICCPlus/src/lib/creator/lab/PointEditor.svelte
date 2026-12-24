<!-- The everyday settings of a point type, over the point bar; the gear opens all of them. -->
<svelte:window onpointerdowncapture={outside} onresize={place} onkeydown={(e) => { if (e.key === 'Escape') close(); }} />
{#if open}
    {@const point = open.point}
    {#key point}
        <div bind:this={node} class="point-editor" role="dialog" aria-label="Points" style:left={x + 'px'} style:bottom={y + 'px'}>
            <label class="name">Name <input value={point.name} oninput={(e) => words!.rename(e.currentTarget.value)} use:focus={!!open.isNew} /></label>
            <label class="start">Starts with <input type="number" step={point.allowFloat ? 'any' : 1} value={point.initValue ?? point.startingSum}
                oninput={(e) => { const n = e.currentTarget.valueAsNumber; if (!Number.isNaN(n)) setStart(point, point.allowFloat ? n : Math.trunc(n)); }} /></label>
            {#if words && !words.barHasName}
                <p class="note">The bar has its own text, not the name: see All settings.</p>
            {/if}
            <div class="words" role="group" aria-label="Price on a card">
                <span>Price on a card</span>
                <input aria-label="Text before" value={wordsOf(point, false)[0]} oninput={(e) => words!.setBefore(e.currentTarget.value)} />
                <b>5</b>
                <input aria-label="Text after" value={wordsOf(point, false)[1]} oninput={(e) => words!.setAfter(e.currentTarget.value)} />
            </div>
            <table>
                <thead><tr><th>Who sees it</th><td>Player</td><td>Me</td></tr></thead>
                <tbody>
                    <tr><th>On the bar</th>
                        {@render sees('Player sees it on the bar', !point.isNotShownPointBar, (on) => point.isNotShownPointBar = !on)}
                        {@render sees('I see it on the bar', !point.editorHidden, (on) => { if (on) delete point.editorHidden; else point.editorHidden = true; }, 'Off: waits in the pocket of the bar')}
                    </tr>
                    <tr><th>On cards</th>
                        {@render sees('Player sees it on cards', !point.isNotShownObjects, (on) => point.isNotShownObjects = !on)}
                        {@render sees('I see it on cards', !point.isNotShownObjects || !point.editorHiddenOnCards, (on) => { if (on) delete point.editorHiddenOnCards; else point.editorHiddenOnCards = true; },
                            point.isNotShownObjects ? 'Off: waits in the pocket of each card' : 'What the player sees, you see too', !point.isNotShownObjects)}
                    </tr>
                </tbody>
            </table>
            <label class="check"><input type="checkbox" checked={!point.belowZeroNotAllowed} onchange={(e) => point.belowZeroNotAllowed = !e.currentTarget.checked} /> Can go below zero</label>
            <div class="foot">
                <button onclick={() => { pointEdit.advanced = point; close(); }}><i class="mdi mdi-cog"></i> All settings</button>
                <button class="delete" class:sure={isSure} onclick={remove}><i class="mdi mdi-trash-can"></i> {isSure ? `Delete with ${used} ${used === 1 ? 'price' : 'prices'}?` : 'Delete'}</button>
            </div>
        </div>
    {/key}
{/if}
{#if pointEdit.advanced && lab('all-settings')}
    {@const point = pointEdit.advanced}
    {#key point}
        <SideDrawer title={point.name || 'Points'} label="All settings of the points" isOver width={384} onback={() => pointEdit.advanced = undefined} onclose={() => pointEdit.advanced = undefined}>
            <div class="whole">
                <Fields of={point} fields={POINT} isAllOpen />
                <label>Id<input value={point.id} onchange={(e) => e.currentTarget.value = rename(point, pointTypeMap, 'point', e.currentTarget.value.trim())} /></label>
            </div>
        </SideDrawer>
    {/key}
{:else if pointEdit.advanced}
    {@const point = pointEdit.advanced}
    <Dialog open escapeKeyAction={dlgVariables.currentDialog === 'none' ? 'close' : ''} surface$style="width: 800px; max-width: calc(100vw - 32px);" onSMUIDialogClosed={() => pointEdit.advanced = undefined}>
        <Title class="dialog-title" tabindex={0} autofocus>{point.name || 'Points'}</Title>
        <Content class="pb-0">
            <PointForm {point} />
            <Button onclick={() => { dlgVariables.point = point; dlgVariables.currentDialog = 'appPointSettings'; }}><Label>Colors and icon</Label></Button>
        </Content>
        <Actions><Button action="close"><Label class="dialog-actions--btn">Close</Label></Button></Actions>
    </Dialog>
{/if}

{#snippet sees(label: string, isOn: boolean, set: (on: boolean) => void, title = '', disabled = false)}
    <td><input type="checkbox" aria-label={t(label)} title={title && t(title)} {disabled} checked={isOn} onchange={(e) => set(e.currentTarget.checked)} /></td>
{/snippet}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import Button, { Label } from '@smui/button';
    import Dialog, { Actions, Content, Title } from '@smui/dialog';
    import { dlgVariables } from '$core/store/state/ui.svelte';
    import { pointTypeMap } from '$core/store/state/app.svelte';
    import { rename } from '$lib/store/editor/lists';
    import { POINT } from './fields';
    import Fields from './Fields.svelte';
    import { lab } from './flags.svelte';
    import SideDrawer from './SideDrawer.svelte';
    import { pricesIn, editWords, removePoint, setStart, wordsOf } from '$lib/store/editor/objects';
    import { untrack } from 'svelte';
    import PointForm from '../Features/PointForm.svelte';
    import { isTouch } from './phone.svelte';
    import { pointEdit } from './price.svelte';

    const open = $derived(pointEdit.open);
    const words = $derived(open && untrack(() => editWords(open.point)));
    let node = $state<HTMLElement>();
    let x = $state(0);
    let y = $state(0);
    let isSure = $state(false);
    let used = $state(0);

    $effect(() => {
        if (!open || !node) return;
        isSure = false;
        place();
    });
    function place() {
        if (!open || !node) return;
        const { width } = node.getBoundingClientRect();
        x = Math.max(6, Math.min(innerWidth - width - 6, open.at.left + open.at.width / 2 - width / 2));
        y = innerHeight - open.at.top + 14;
    }
    function close() {
        pointEdit.open = undefined;
    }
    function outside(e: PointerEvent) {
        if (open && !node?.contains(e.target as Node)) close();
    }
    // Points that are used take their prices with them: ask once more, in the same place.
    function remove() {
        used = pricesIn(open!.point).length;
        if (used && !isSure) {
            isSure = true;
            return;
        }
        const { point } = open!;
        close();
        removePoint(point);
    }
    function focus(input: HTMLInputElement, isOn: boolean) {
        if (!isOn || isTouch()) return;
        input.focus({ preventScroll: true });
        input.select();
    }
</script>

<style>
    * { box-sizing:border-box; }
    .whole { padding:0 16px 40px; }
    .whole > label { display:grid; grid-template-columns:128px 1fr; align-items:center; gap:10px; padding:10px 0; border-top:1px solid #8883; font:14px system-ui; }
    .whole > label input { min-width:0; height:36px; padding:0 10px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .point-editor {
        position:fixed; z-index:62; display:grid; grid-template-columns:1fr 92px; gap:8px; width:min(330px, calc(100vw - 12px)); padding:14px; border-radius:12px;
        color:var(--ink, #202127); background:var(--panel, #d5d6da); border:1px solid #80838b66; box-shadow:0 6px 24px #0005; font:14px/1.4 system-ui;
    }
    .name, .start { display:grid; gap:3px; }
    input:not([type=checkbox]) { width:100%; min-width:0; height:34px; padding:0 9px; border:0; border-radius:6px; background:var(--input, #fff); color:inherit; font:inherit; }
    .words, table, .check, .foot { grid-column:1 / -1; }
    .words { display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:9px; }
    .words span { grid-column:1 / -1; margin-bottom:-6px; }
    .words span + input { text-align:right; }
    .note { grid-column:1 / -1; margin:0; font-size:13px; opacity:.8; }
    .check { display:flex; align-items:center; gap:8px; cursor:pointer; }
    table { margin:4px 0; }
    thead { font-size:13px; opacity:.75; }
    th { font-weight:400; text-align:left; }
    td { width:64px; padding:4px 0; text-align:center; }
    td input { vertical-align:middle; }
    .check input, td input { width:17px; height:17px; accent-color:var(--action, #454955); }
    .foot { display:flex; justify-content:space-between; margin:4px -6px -6px; }
    .foot button { padding:7px 9px; border:0; border-radius:7px; background:transparent; color:inherit; }
    .foot button:hover { background:#85889438; }
    .foot .sure { background:#a3263a; color:#fff; }
    @media (prefers-reduced-motion:no-preference) {
        .point-editor { animation:rise .16s ease-out; transform-origin:50% 100%; }
        @keyframes rise { from { opacity:0; transform:translateY(8px) scale(.96); } }
    }
</style>
