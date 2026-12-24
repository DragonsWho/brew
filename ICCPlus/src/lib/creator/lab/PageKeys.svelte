<!-- Copy, cut and paste on the page, and the bin while Shift is held (lab shelf). What is written or marked keeps the keys of the browser. -->
<svelte:window oncopy={(e) => take(e, false)} oncut={(e) => take(e, true)} onpaste={paste} {onkeydown} onkeyup={(e) => { if (e.key === 'Shift') bin = undefined; }} onblur={() => bin = undefined} onpointermove={(e) => look(e.shiftKey)} onscrollcapture={() => bin = undefined} />
{#if bin}<button class="bin" aria-label="Delete at once" title="Delete at once (Ctrl+Z brings it back)" style:left="{bin.x}px" style:top="{bin.y}px" onclick={(e) => { const it = bin!; e.stopPropagation(); bin = undefined; remove(it); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/></svg></button>{/if}

<script lang="ts">
    import { app, choiceMap } from '$core/store/state/app.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { dropChoice, dropRow } from '$lib/store/editor/rows';
    import { cardThing, giveRules, givePrices, isCommon, MIME, nameOfThing, packed, putCard, putRow, readThing, rowThing, shelve, thingsOn, type Thing } from '$lib/store/editor/shelf.svelte';
    import { showSnack } from '$lib/store/editor/ui-misc';
    import { t } from '$lib/store/editor/words.svelte';
    import { isKey, isUsual } from './keys.svelte';
    import { showPlacement } from './placement-motion';
    import { cardEdit, price, rowEdit } from './price.svelte';
    import { reqSentence } from './req-sentence';
    import { out } from './shelf-out';

    type Spot = { row: Row; choice?: Choice };
    let bin = $state.raw<Spot & { x: number; y: number }>();

    const isWriting = () => { const at = document.activeElement; return at instanceof HTMLElement && (at.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName) && !/^(checkbox|radio|range|button)$/.test((at as HTMLInputElement).type)); };
    const isBusy = () => isWriting() || !!document.querySelector('.mdc-dialog--open');
    /** The card or the row under the mouse; else that whose window is open. */
    function under(): Spot | undefined {
        const el = [...document.querySelectorAll(':hover')].at(-1), section = el?.closest<HTMLElement>('[data-place-row]');
        const card = el?.closest<HTMLElement>('[data-place-row] :is([data-card], [data-card-tools])'), id = card?.dataset.card ?? card?.dataset.cardTools;
        // A row that shows what was taken has copies; the card itself is meant.
        const choice = id === undefined ? undefined : choiceMap.get(id)?.choice as Choice | undefined, home = choice && app.rows.find(({ objects }) => objects.includes(choice));
        if (home) return { row: home, choice };
        const row = section && app.rows[Number(section.dataset.placeRow)];
        return row ? { row } : cardEdit.open ? { row: cardEdit.open.row, choice: cardEdit.open.choice } : rowEdit.open ? { row: rowEdit.open.row } : undefined;
    }

    function remove({ row, choice }: Spot) {
        cardEdit.open = rowEdit.open = undefined;
        if (choice) dropChoice(row, row.objects.indexOf(choice));
        else dropRow(app.rows, app.rows.indexOf(row));
    }
    function take(e: ClipboardEvent | undefined, isCut: boolean) {
        // A window has put something there itself (shelf-out.ts).
        if (e && out.now) return fill(e, out.now);
        if (e && !isUsual(isCut ? 'cut' : 'copy') || isBusy() || !getSelection()?.isCollapsed) return;
        const spot = under();
        if (!spot) return;
        const thing = spot.choice ? cardThing(spot.choice) : rowThing(spot.row);
        shelve(thing);
        if (e) fill(e, thing);
        else last = thing;
        if (isCut) remove(spot);
        showSnack(isCut ? t('On the shelf, no longer in the game.') : t('On the shelf.'));
    }
    let last: Thing | undefined;
    function fill(e: ClipboardEvent, thing: Thing) {
        e.preventDefault();
        last = undefined;
        // The name as text: then a picture copied before it is not there any more.
        e.clipboardData?.setData('text/plain', nameOfThing(thing, reqSentence));
        e.clipboardData?.setData(MIME, JSON.stringify(packed(thing)));
    }
    function paste(e: ClipboardEvent) {
        if (!isUsual('paste') || isBusy() || e.defaultPrevented) return;
        const thing = readThing(e.clipboardData?.getData(MIME) ?? '');
        if (!thing) return;
        e.preventDefault();
        put(thing);
    }
    function put(thing: Thing) {
        const spot = under();
        if (thing.kind === 'row') {
            const at = spot ? app.rows.indexOf(spot.row) + 1 : app.rows.length;
            putRow(thing, at);
            return void showPlacement(at);
        }
        if (!spot) return showSnack(t('Point at a card or a section, then press it again.'));
        if (thing.kind === 'card') {
            const { row, choice } = spot, at = choice ? row.objects.indexOf(choice) + 1 : row.objects.length;
            putCard(thing, row, at);
            void showPlacement(app.rows.indexOf(row), at);
        } else if (thing.kind === 'rules') giveRules(thing, spot.choice ?? spot.row);
        else if (spot.choice) price.look = givePrices(thing, spot.choice).map((score) => ({ score, isOpen: true }))[0];
    }
    function onkeydown(e: KeyboardEvent) {
        if (e.key === 'Shift' && !e.repeat) return look(true);
        for (const id of ['copy', 'cut', 'paste'] as const) {
            if (!isKey(e, id) || isUsual(id) || isBusy()) continue;
            e.preventDefault();
            if (id !== 'paste') take(undefined, id === 'cut');
            else { const thing = last ?? thingsOn(isCommon())[0]; if (thing) put(thing); }
        }
    }

    /** At the corner where the tools of the card are, over them. */
    function look(isHeld: boolean) {
        if (!isHeld || isBusy()) return void (bin = undefined);
        if (document.querySelector('.bin:hover')) return;
        const over = [...document.querySelectorAll(':hover')].at(-1), spot = over?.closest('[data-place-row]') ? under() : undefined;
        if (!spot) return void (bin = undefined);
        const at = spot.choice ? document.querySelector(`[data-place-row] [data-card="${CSS.escape(spot.choice.id)}"]`) : over!.closest('[data-place-row]')!.querySelector('.row-tools');
        const box = at?.getBoundingClientRect();
        if (!box?.width) return void (bin = undefined);
        bin = { ...spot, x: spot.choice ? box.right - 46 : box.left, y: Math.max(2, spot.choice ? box.top - 17 : box.top - 2) };
    }
</script>

<style>
    .bin { position:fixed; z-index:58; display:grid; place-items:center; width:40px; height:34px; padding:0; border:0; border-radius:17px; background:#c9283a; color:#fff; box-shadow:0 2px 10px #0007; cursor:pointer; }
    .bin:hover { background:#e0364a; }
    svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
</style>
