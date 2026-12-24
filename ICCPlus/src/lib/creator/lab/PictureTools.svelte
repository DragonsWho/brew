<!-- Pictures of rows and cards on the page: a file to drop, a double click opens the frame (PictureFrame.svelte). The edges to drag and
     the button are there only while that card or row is edited: its text is written or its settings are open. -->
<svelte:window onpointermove={move} onpointerup={drop} onpointercancel={drop} onscrollcapture={scrolled} ondblclick={open}
    ondragover={dragOver} ondragleave={(e) => { if (!e.relatedTarget) landing = undefined; }} ondropcapture={receive} onpastecapture={paste} />
{#if frame}
    {#key frame}<PictureFrame {...frame} find={() => pictureOf(frame!.item)} onreplace={(file) => put(frame!, file)} onclose={() => frame = undefined} />{/key}
{:else if found && (isEdited || drag)}
    {@const { rect, side, head } = found}
    <!-- Where an edge of the picture is the edge of the heading, the picture goes first: the heading answers beside its text. -->
    {#if head && !(rect && rect.left - head.left < 20)}
        <button class="edge x wide" aria-label="Width of the heading" style:left={head.left + 'px'} style:top={head.top + 'px'} style:height={head.height + 'px'} onmousedown={keepFocus} onpointerdown={(e) => press(e, 'head', -1)}></button>
    {/if}
    {#if head && !(rect && head.right - rect.right < 20)}
        <button class="edge x wide" aria-label="Width of the heading, right" style:left={head.right + 'px'} style:top={head.top + 'px'} style:height={head.height + 'px'} onmousedown={keepFocus} onpointerdown={(e) => press(e, 'head', 1)}></button>
    {/if}
    {#if rect}
        {#if side <= 0}<button class="edge x" aria-label="Width of the picture" style:left={rect.left + 'px'} style:top={rect.top + 'px'} style:height={rect.height + 'px'} onmousedown={keepFocus} onpointerdown={(e) => press(e, 'width', -1)}></button>{/if}
        {#if side >= 0}<button class="edge x" aria-label="Width of the picture, right" style:left={rect.right + 'px'} style:top={rect.top + 'px'} style:height={rect.height + 'px'} onmousedown={keepFocus} onpointerdown={(e) => press(e, 'width', 1)}></button>{/if}
        <button class="edge y" aria-label="Height of the picture" style:left={rect.left + 'px'} style:top={rect.bottom + 'px'} style:width={rect.width + 'px'} onmousedown={keepFocus} onpointerdown={(e) => press(e, 'height', 1)}></button>
    {/if}
    {#if rect && !drag}
        <button class="open fit" onmousedown={keepFocus} style:left={rect.left + rect.width / 2 + 'px'} style:top={Math.max(rect.top, 0) + 8 + 'px'} onclick={() => frame = { item: found!.item, row: found!.row, img: found!.img! }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 1v17h17M1 6h17v17"/></svg> Fit
        </button>
    {/if}
    {#if drag}<output style:left={drag.x + 'px'} style:top={drag.y + 'px'}>{drag.text}</output>{/if}
{/if}
{#if landing}
    <div class="landing" style:left={landing.rect.x + 'px'} style:top={landing.rect.y + 'px'} style:width={landing.rect.width + 'px'} style:height={landing.rect.height + 'px'}><span>{t(landing.label)}</span></div>
{/if}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { tick, untrack } from 'svelte';
    import { app, choiceMap } from '$core/store/state/app.svelte';
    import { snackbarVariables } from '$core/store/state/ui.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { joinSteps, mark } from '$lib/store/editor/history.svelte';
    import { paintOver } from '$lib/store/editor/paint.svelte';
    import { bareHeading, isWholeRow, setPictureWidth, pictureWidth } from '$lib/store/editor/picture-size';
    import PictureFrame from './PictureFrame.svelte';
    import { cardEdit, pictureAsk, rowEdit } from './price.svelte';
    import { writing } from './writing.svelte';

    type Found = { item: Row | Choice; row: Row; img?: HTMLImageElement; rect?: DOMRect; /** Which side of the texts it is on; 0: above or below them. */ side: number; head?: DOMRect };
    type Kind = 'head' | 'width' | 'height';
    let found = $state.raw<Found>();
    let drag = $state<{ kind: Kind; dir: number; x: number; y: number; text: string; ratio?: number }>();
    let frame = $state.raw<{ item: Row | Choice; row: Row; img: HTMLImageElement; ratio?: number; from?: { step: ReturnType<typeof mark> } }>();
    let landing = $state.raw<{ item: Row | Choice; row: Row; rect: DOMRect; label: string }>();
    /** The text beside it stays open for writing. */
    const keepFocus = (e: MouseEvent) => e.preventDefault();
    const isRow = (item: Row | Choice): item is Row => 'objects' in item;
    const isEdited = $derived(!!found && (writing.now?.item === found.item || (isRow(found.item) ? rowEdit.open?.row : cardEdit.open?.choice) === found.item));

    function find(el: Element): Found | undefined {
        const section = el.closest<HTMLElement>('[data-place-row]');
        const card = el.closest<HTMLElement>('[data-card]'), head = el.closest<HTMLElement>('.row-header');
        const home = card ? choiceMap.get(card.dataset.card!) : undefined;
        const row = home?.row ?? app.rows[Number(section?.dataset.placeRow)], item = home?.choice as Choice | undefined ?? row;
        if (!section || !row || !(card || head)) return;
        const at = el.closest('img');
        const img = at && !at.closest('p, h2, h3, .addon, .price') && (card ?? head)!.contains(at) ? at : undefined;
        const texts = img && [...(card ?? head)!.querySelectorAll('h2, h3, p')].find((x) => !x.closest('.addon'));
        const beside = img && texts && img.closest('.d-column, .col') !== texts.closest('.d-column, .col');
        const side = beside ? Math.sign(texts.getBoundingClientRect().left - img.getBoundingClientRect().left) : 0; // on the left: its right edge moves
        if (!img && !head) return;
        return { item, row, img, rect: img?.getBoundingClientRect(), side, head: head?.getBoundingClientRect() };
    }
    let pointer = { x: 0, y: 0 };
    function scrolled() {
        if (drag || frame || !found) return;
        const el = document.elementsFromPoint(pointer.x, pointer.y).find((x) => !x.closest('.edge, .open'));
        found = el && find(el);
    }
    function move(e: PointerEvent) {
        pointer = { x: e.clientX, y: e.clientY };
        if (drag) return resize(e);
        if (frame || e.buttons) return;
        const el = e.target as Element;
        if (!(el instanceof Element) || el.closest('.edge, .open')) return;
        if (nearEdge(e)) return; // the way from the picture to its edge
        found = find(el);
    }
    const nearEdge = ({ clientX: x, clientY: y }: PointerEvent) => {
        const r = found?.head ?? found?.rect;
        return !!r && x > r.left - 9 && x < r.right + 9 && y > r.top && y < r.bottom + 9 && !(x > r.left && x < r.right && y < r.bottom);
    };

    const pageOf = (row: Row) => document.querySelector(`[data-place-row="${app.rows.indexOf(row)}"] .row-bg`)!.getBoundingClientRect().width;
    let start = { x: 0, y: 0, rect: new DOMRect() };
    function press(e: PointerEvent, kind: Kind, dir: number) {
        if (e.button || !found) return;
        e.preventDefault();
        (e.target as Element).setPointerCapture(e.pointerId);
        start = { x: e.clientX, y: e.clientY, rect: (kind === 'head' ? found.head : found.rect)! };
        drag = { kind, dir, x: e.clientX, y: e.clientY, text: '' };
    }
    async function resize(e: PointerEvent) {
        const { kind, dir } = drag!, { item, row, img, side } = found!;
        const dx = (e.clientX - start.x) * dir;
        const to = (n: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, n)));
        let text = '';
        if (kind === 'head') {
            const outer = pageOf(row);
            const margin = to((outer - start.rect.width - dx * 2) / 2 / outer * 100, 0, 40);
            paintOver('row', { row }, { rowMargin: margin });
            text = `${100 - margin * 2}%`;
        } else if (kind === 'width') {
            // Cards of one row stay alike. The picture of a row may grow over its text, up to the whole page.
            const it = { item, row, isBeside: !!side };
            const box = isRow(item) && !side ? pageOf(row) : img!.closest(side ? '.row-header, [data-card]' : '.col, .d-column, .col-12')!.getBoundingClientRect().width;
            setPictureWidth(it, (start.rect.width + dx * (side ? 1 : 2)) / box * 100);
            text = `${pictureWidth(it)}%` + (isRow(item) || !isWholeRow(it) ? '' : ' – all cards of the row');
        } else {
            const height = Math.max(24, start.rect.height + e.clientY - start.y);
            drag!.ratio = start.rect.width / height;
            Object.assign(img!.style, { height: height + 'px', objectFit: 'cover' });
            text = `${Math.round(start.rect.width)} × ${Math.round(height)}`;
        }
        Object.assign(drag!, { x: e.clientX, y: e.clientY, text });
        await tick();
        const next = find(img ?? document.querySelector(`[data-place-row="${app.rows.indexOf(row)}"] .row-header`)!);
        if (next && drag) found = next;
    }
    function drop() {
        if (!drag || !found) return;
        const { kind, ratio } = drag, { item, row, img } = found;
        drag = undefined;
        if (kind !== 'height' || !ratio) return;
        Object.assign(img!.style, { height: '', objectFit: '' });
        frame = { item, row, img: img!, ratio };
    }
    function open(e: MouseEvent) {
        const hit = !frame && e.target instanceof Element ? find(e.target) : undefined;
        if (hit?.img) frame = { item: hit.item, row: hit.row, img: hit.img };
    }

    // From the window of a card or a row (PictureButtons.svelte).
    $effect(() => {
        const ask = pictureAsk.now;
        if (!ask) return;
        pictureAsk.now = undefined;
        untrack(() => {
            if (ask.what) return void put(ask, ask.what);
            const img = pictureOf(ask.item);
            if (img) frame = { item: ask.item, row: ask.row, img };
        });
    });

    // A file from the computer lands on a card or on a heading.
    const hasFile = (e: DragEvent) => !document.querySelector('.mdc-dialog--open') && !!e.dataTransfer?.types.includes('Files');
    function dragOver(e: DragEvent) {
        if (!hasFile(e)) return;
        e.preventDefault(); // or the browser would open the file instead of the editor
        if (frame) {
            landing = { item: frame.item, row: frame.row, rect: (pictureOf(frame.item) ?? frame.img).getBoundingClientRect(), label: t('This picture instead') };
            return;
        }
        const el = e.target as Element, card = el.closest<HTMLElement>('[data-card]'), section = el.closest<HTMLElement>('[data-place-row]');
        const home = card ? choiceMap.get(card.dataset.card!) : undefined, row = home?.row ?? app.rows[Number(section?.dataset.placeRow)];
        const item = home?.choice as Choice | undefined ?? row;
        const at = card ?? section?.querySelector('.row-header') ?? section;
        landing = item && at ? { item, row, rect: at.getBoundingClientRect(), label: card ? t('Picture of this card') : t('Picture of this row') } : undefined;
    }
    async function receive(e: DragEvent) {
        if (!hasFile(e)) return;
        e.preventDefault();
        const to = landing, file = [...e.dataTransfer!.files].find((x) => x.type.startsWith('image/'));
        landing = undefined;
        if (!to || !file) return;
        await put(to, file);
    }
    /** A copied picture: into the open frame, the card or the row whose window is open, else what is under the mouse. */
    function paste(e: ClipboardEvent) {
        const file = [...e.clipboardData?.files ?? []].find((x) => x.type.startsWith('image/'));
        if (!file || e.clipboardData?.getData('text/plain') || document.querySelector('.mdc-dialog--open')) return;
        const { open } = cardEdit, el = document.elementFromPoint(pointer.x, pointer.y);
        const card = el?.closest<HTMLElement>('[data-place-row] [data-card]'), home = card ? choiceMap.get(card.dataset.card!) : undefined;
        const row = home?.row ?? app.rows[Number(el?.closest<HTMLElement>('[data-place-row]')?.dataset.placeRow ?? -1)];
        const to = frame ?? (open ? { item: open.choice, row: open.row } : rowEdit.open ? { item: rowEdit.open.row, row: rowEdit.open.row } : row ? { item: home?.choice as Choice | undefined ?? row, row } : undefined);
        e.preventDefault();
        e.stopPropagation();
        if (!to) {
            snackbarVariables.labelText = t('Point at a card, then Ctrl+V: the picture goes there.');
            snackbarVariables.isOpen = true;
            return;
        }
        cardEdit.open = rowEdit.open = undefined;
        void put(to, file);
    }
    function pictureOf(item: Row | Choice) {
        const place = isRow(item) ? `[data-place-row="${app.rows.indexOf(item)}"] .row-header` : `[data-card="${CSS.escape(item.id)}"]`;
        return [...document.querySelectorAll<HTMLImageElement>(place + ' img')].find((x) => x.src === item.image || x.getAttribute('src') === item.image);
    }
    /** The file becomes the picture; with the frame open it takes the place of the one in it. */
    async function put(to: { item: Row | Choice; row: Row }, file: File) {
        const image = await new Promise<string>((done) => {
            const reader = new FileReader();
            reader.onload = () => done(reader.result as string);
            reader.readAsDataURL(file);
        });
        const from = frame?.from ?? { step: mark() };
        to.item.image = image;
        delete (to.item as { imageLink?: string }).imageLink;
        if (!frame && isRow(to.item) && to.item.title === '' && app.editorReadableIds) bareHeading(to.item);
        joinSteps(from.step);
        if (file.type === 'image/gif') return frame = undefined;
        await tick();
        const img = pictureOf(to.item);
        await img?.decode().catch(() => {});
        if (img) frame = { item: to.item, row: to.row, img, ratio: isRow(to.item) ? undefined : shapeOf(to.row, to.item), from };
    }
    // The shape most pictures of the row have already.
    function shapeOf(row: Row, but: Choice) {
        const ratios = row.objects.filter((x) => x !== but && x.image).map((x) => document.querySelector<HTMLImageElement>(`[data-card="${CSS.escape(x.id)}"] img`)).filter((x) => x?.naturalWidth).map((x) => x!.naturalWidth / x!.naturalHeight);
        return ratios.find((a) => ratios.filter((b) => Math.abs(a / b - 1) < .02).length > ratios.length / 2);
    }
</script>

<style>
    .edge { position:fixed; z-index:58; padding:0; border:0; background:transparent; touch-action:none; }
    .edge.x { width:14px; margin-left:-7px; cursor:ew-resize; }
    .edge.y { height:14px; margin-top:-7px; cursor:ns-resize; }
    .edge::after { content:''; position:absolute; inset:0; margin:auto; border-radius:3px; background:#2f8be6; box-shadow:0 0 0 1.5px #fff; opacity:.75; transition:opacity .12s, width .12s, height .12s; }
    .edge.x::after { width:5px; height:min(38px, 60%); }
    .edge.y::after { height:5px; width:min(38px, 60%); }
    .edge.wide::after { background:#6d717c; }
    .edge.x:hover::after { width:7px; height:min(60px, 80%); opacity:1; }
    .edge.y:hover::after { height:7px; width:min(60px, 80%); opacity:1; }
    .open { position:fixed; z-index:58; transform:translateX(-50%); display:flex; align-items:center; gap:6px; padding:5px 12px; border:0; border-radius:16px; color:#fff; background:#1d2029cc; font:500 13px system-ui; }
    .open:hover { background:#1d2029; }
    svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2.2; }
    output { position:fixed; z-index:64; pointer-events:none; transform:translate(14px, 14px); padding:3px 9px; border-radius:7px; background:#1d2029; color:#fff; font:500 13px system-ui; white-space:nowrap; }
    .landing { position:fixed; z-index:75; pointer-events:none; display:grid; place-items:center; border:3px dashed #2f8be6; border-radius:8px; background:#2f8be633; }
    .landing span { padding:5px 14px; border-radius:16px; background:#2f8be6; color:#fff; font:500 14px system-ui; }
    @media (prefers-reduced-motion:reduce) { .edge::after { transition:none; } }
</style>
