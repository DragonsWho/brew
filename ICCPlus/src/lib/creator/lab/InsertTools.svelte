<script lang="ts">
    import { many, t } from '$lib/store/editor/words.svelte';
    import { pasteObject } from '$lib/store/editor/clipboard';
    import { removeGroup } from '$lib/store/editor/lists';
    import { addCount, askFor, countIn } from '$lib/store/editor/requirements';
    import GroupSettings from './GroupSettings.svelte';
    import { GEAR } from './icons';
    import { rule } from './rule.svelte';
    import { untrack } from 'svelte';
    import { isNarrow } from './phone.svelte';
    import PlacementTargets from './PlacementTargets.svelte';
    import { arrange, bar, isLine, isOwn, placeGroups, TOOLS, type Place } from './bar.svelte';
    import { shell, type Panel } from './shell.svelte';
    import { hexToRgba } from '$core/store/styling/styling';
    import { app, choiceMap, pointTypeMap } from '$core/store/state/app.svelte';
    import type { Choice, Row, Score } from '$core/store/types';
    import { addPoint, canReprice, putPrice } from '$lib/store/editor/objects';
    import { history, redo, undo } from '$lib/store/editor/history.svelte';
    import { lab } from './flags.svelte';
    import { paint } from './paint.svelte';
    import { pointEdit, price, putInPocket, stampOn } from './price.svelte';
    import { pasteRow } from '$lib/store/editor/rows';
    import { onlyOneKey, syncOnlyOnes } from '$lib/store/editor/only-one';
    import { addGroup, canStamp, has, nameOf, toggle, type Stamp } from '$lib/store/editor/stamps';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import { cardThing, giveRules, givePrices, isForeign, kindIn, nameOfThing, priceThing, putCard, putRow, readThing, rowThing, shelf, shelve, typeOf, type Thing, type ThingKind } from '$lib/store/editor/shelf.svelte';
    import { showSnack } from '$lib/store/editor/ui-misc';
    import { isOverShelf, putOver } from './shelf-out';
    import { sceneEdit } from './scene.svelte';
    import { reqSentence } from './req-sentence';

    let { canvas, insertRow, panel, show, onplay }: { canvas: HTMLDivElement; insertRow: (index: number) => void; panel?: Panel; show: (panel: Panel) => void; onplay: () => void } = $props();
    type Mode = 'row' | 'choice' | 'paste' | 'pasteRow' | 'price' | 'pocket' | 'stamp' | 'scene' | 'pasteChoice' | 'need' | /** Requirements or prices from the shelf. */ 'thing' | /** A price that is seen, from one card to another. */ 'tag';
    type Target = { row: number; choice?: number; card?: Choice; any?: Choice; label: string; rect: DOMRect; isPocket?: boolean };
    let mode = $state<Mode>();
    type Origin = { row: number; index?: number };
    let moving = $state<Origin>();
    let targets = $state<ReturnType<typeof PlacementTargets> | undefined>();
    let drag = $state<{ x:number; y:number }>();
    let press: { id:number; x:number; y:number; tool:Mode; origin?:Origin } | undefined;
    let clipboard = $state(false);
    // Which points a dragged price is in; the tag of the palette takes those used last.
    let pointId: string | undefined;
    // A price the player does not see, taken to the pocket of its card or back.
    let hidden: { choice: Choice; score: Score } | undefined;
    let hiddenText = $state('');
    /** From the shelf; of what comes from another tab only the kind is known until it is dropped. */
    let carried = $state.raw<{ kind: ThingKind; thing?: Thing }>();
    let isCopying = $state(false); // Ctrl while a card or a row is dragged: it stays, a copy goes
    /** A card of the shelf was dropped on this one: what they are to each other. */
    let wish = $state.raw<{ card: Choice; id: string; x: number; y: number }>();
    let stamp = $state<Stamp>();
    const dragged = $derived(mode === 'pocket' || mode === 'tag' ? hiddenText : mode === 'stamp' && stamp ? nameOf(stamp) : mode === 'price' ? (pointTypeMap.get(pointId ?? '') ?? app.pointTypes[0])?.name || t('Points') : '');
    let marks = $state(false); // the list of what can be put on cards is open
    let groupId = $state<string>(); // whose settings are open there
    let isSure = $state(false);
    let needed = $state(''); // the group that a card or a row shall ask for
    let newGroup = $state('');
    $effect(() => { void onlyOneKey(); untrack(syncOnlyOnes); });
    let target = $state<Target>();
    let isOpen = $state(false); // the sheet with the tools, on a phone
    let pointer: { x: number; y: number } | undefined;

    function select(next?: Mode) {
        mode = mode === next ? undefined : next;
        moving = undefined;
        if (press && canvas.hasPointerCapture(press.id)) canvas.releasePointerCapture(press.id);
        press = drag = undefined;
        target = pointer = hidden = price.moving = carried = undefined;
        isCopying = false;
        clipboard = marks = isOpen = false;
    }
    // ---- What the toolbar has ----
    const own = $derived(isOwn());
    const hasCopy = $derived(!!app.tmpRow?.length || !!app.tmpChoice?.length || !!app.tmpRequired?.length);
    const tools = $derived.by(() => {
        if (own) return bar.tools;
        const isShort = lab('tools-short'), has: [string, unknown][] = [['row', true], ['choice', true], ['price', lab('quick-prices')], ['look', lab('paint') && !(isShort && (lab('next-menu') || lab('top-bar')))],
            ['marks', lab('stamps')], ['clipboard', !isShort || hasCopy], ...['-1', 'undo', 'redo'].map((id): [string, unknown] => [id, lab('tool-undo') && !lab('top-bar')])];
        return has.flatMap(([id, is]) => is ? [id] : []);
    });
    function run(id: string, from: HTMLElement) {
        const drag = TOOLS[id].drag, wasOpen = isOpen;
        if (id === 'clipboard' && lab('shelf')) { select(); return show('shelf'); }
        const isAgain = id === 'marks' ? marks || mode === 'stamp' : clipboard;
        at = isFlat ? Math.min(from.offsetLeft, innerWidth - 290 - node!.getBoundingClientRect().left) : from.offsetTop;
        if (id === 'look' && !own) { select(); return void (paint.on = true); }
        if (id === 'undo') return undo();
        if (id === 'redo') return redo();
        if (drag) {
            if (drag === 'price') pointId = price.lastPoint;
            paint.on = false;
            return select(drag);
        }
        if (id === 'scene') {
            paint.on = false;
            return select('scene');
        }
        select();
        if (id === 'marks' || id === 'clipboard') {
            groupId = undefined;
            if (id === 'marks') marks = !isAgain;
            else clipboard = !isAgain;
            isOpen = wasOpen;
        }
        else if (id === 'find') shell.isFinding = true;
        else if (id === 'play') onplay();
        else if (id === 'point') pointEdit.open = { point: addPoint(), at: from.getBoundingClientRect(), isNew: true };
        else show(id as Panel);
    }

    // ---- Where it stands (lab own-bar) ----
    let node = $state<HTMLElement>(), at = $state(0); // along the toolbar: the button whose list is open
    let page = $state({ w: innerWidth, h: innerHeight });
    const size = $state({ w: 0, h: 0 });
    let held: { x: number; y: number } | undefined;
    let lift = $state<{ x: number; y: number }>();
    const EDGE = 90;
    const zone = $derived.by((): Place => !lift ? 'free' : lift.y > page.h - EDGE ? 'bottom' : lift.x < EDGE ? 'left' : lift.x > page.w - EDGE ? 'right' : lift.y < EDGE ? 'top' : 'free');
    const place = $derived<Place>(lift ? zone === 'bottom' ? 'bottom' : 'free' : bar.place);
    const lies = (to: Place) => to === 'top' || to === 'bottom' || to === 'free' && bar.isFlat;
    const isFlat = $derived(own && lies(lift ? zone : place));
    /** Carried along the bar it stays in it. */
    const isInBar = $derived(own && (lift ? zone === 'bottom' : bar.place === 'bottom'));
    const free = $derived.by(() => {
        const { x, y } = lift ?? bar, within = (n: number, most: number) => Math.max(6, Math.min(n - 12, most - 6));
        return { x: within(x, page.w - size.w), y: within(y, page.h - size.h) };
    });
    // Its lists open into the page.
    const popup = $derived(isFlat ? place === 'bottom' || place === 'free' && free.y > page.h / 2 ? 'up' : 'down' : place === 'left' || place === 'free' && free.x < page.w / 2 ? 'right' : 'left');
    /** The bar with the points: at the bottom the toolbar is a part of it. */
    const spot = $state({ left: 0, bottom: 0, height: 56, width: innerWidth, points: 0, end: 0 });
    const HANDLE = 14, MENU = 50;
    let pull = $state<number>(); // the points are carried: where their middle is
    const groups = $derived(placeGroups({ width: spot.width, start: MENU, end: spot.end, tools: isInBar ? size.w : 0, points: spot.points },
        lift && isInBar ? lift.x - HANDLE / 2 + size.w / 2 - spot.left - spot.width / 2 : bar.toolsX, pull ?? bar.pointsX));
    const iconColor = $derived(hexToRgba(app.styling.barIconColor));
    const where = $derived(place === 'free' ? `left:${free.x}px;top:${free.y}px` : place === 'bottom' ? `--left:${spot.left + groups.tools}px;--bottom:${spot.bottom}px;--height:${spot.height}px;--color:${iconColor}` : '');
    $effect(() => {
        const points = document.querySelector('.pointBar');
        if (!own || !points) return;
        const look = () => {
            const box = points.getBoundingClientRect(), widthOf = (el: Element | null | undefined) => el?.getBoundingClientRect().width ?? 0;
            const [middle, plus, backpack] = parts.map(widthOf);
            Object.assign(spot, { left: box.left, bottom: innerHeight - box.bottom, height: box.height, width: box.width, points: middle + plus, end: backpack });
        };
        const watch = new ResizeObserver(look);
        const end = points.querySelector('.bar-end'), parts = [points.querySelector('[class*=pointbar-center]'), end, end?.nextElementSibling];
        for (const el of [points, ...parts]) if (el) watch.observe(el);
        look();
        return () => watch.disconnect();
    });
    $effect(() => {
        if (!own) return;
        // lab.css puts the points there; the menu and the panels end above the bar.
        const set = { '--tools-width': `${isInBar ? size.w : 0}px`, '--points-at': `${groups.points}px`, '--foot': isNarrow() || spot.bottom > innerHeight / 2 ? '0px' : `${spot.height + spot.bottom}px` };
        for (const [name, value] of Object.entries(set)) document.body.style.setProperty(name, value);
    });
    $effect(() => () => { for (const name of ['--tools-width', '--points-at', '--foot']) document.body.style.removeProperty(name); });
    function gripDown(e: PointerEvent & { currentTarget: HTMLElement }) {
        if (e.button) return;
        held = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
    }
    function gripMove(e: PointerEvent) {
        if (!held || !lift && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 5) return;
        if (!lift) select();
        lift = { x: e.clientX, y: e.clientY };
    }
    function gripUp() {
        if (lift) arrange({ place: zone, ...(zone === 'free' ? lift : {}), ...(zone === 'bottom' ? whereNow() : {}) });
        else if (held) { select(); show('arrange'); }
        lift = held = undefined;
    }

    /** Both stay where they are seen now. */
    const whereNow = () => ({ toolsX: Math.round(groups.tools + size.w / 2 - spot.width / 2), pointsX: Math.round(groups.points + spot.points / 2 - spot.width / 2) });
    let pulled: { x: number; from: number } | undefined;
    function pullDown(e: PointerEvent & { currentTarget: HTMLElement }) {
        if (e.button) return;
        e.preventDefault();
        pulled = { x: e.clientX, from: whereNow().pointsX };
        e.currentTarget.setPointerCapture(e.pointerId);
    }
    function pullUp() {
        if (pull !== undefined) arrange(isInBar ? whereNow() : { pointsX: whereNow().pointsX });
        pulled = pull = undefined;
    }

    function pickStamp(next: Stamp) {
        select('stamp');
        stamp = next;
    }
    $effect(() => {
        if (!stampOn.ask) return;
        const next = stampOn.ask;
        stampOn.ask = undefined;
        untrack(() => pickStamp(next));
    });
    $effect(() => {
        if (!stampOn.need) return;
        const next = stampOn.need;
        stampOn.need = undefined;
        untrack(() => { select('need'); needed = next; });
    });
    // ---- The shelf (Shelf.svelte) ----
    const MODES = { card: 'choice', row: 'row', rules: 'thing', price: 'thing' } as const;
    function bring(kind: ThingKind, thing?: Thing) {
        select();
        paint.on = false;
        select(MODES[kind]);
        carried = { kind, thing };
    }
    $effect(() => {
        const next = stampOn.thing;
        if (!next) return;
        stampOn.thing = undefined;
        untrack(() => bring(next.kind, next));
    });
    $effect(() => { shelf.isOut = !!carried && (!!drag || !shelf.held); });
    const nameIt = (thing: Thing) => nameOfThing(thing, reqSentence);
    /** What is under the handle that is dragged. */
    const lifted = $derived.by(() => {
        const row = moving && app.rows[moving.row], card = moving?.index === undefined ? undefined : row?.objects[moving.index];
        return row && (card ? cardThing(card) : rowThing(row));
    });
    const source = $derived(carried?.thing ?? (isCopying ? lifted : undefined));
    const putCardThere = $derived.by(() => { const it = source; return it?.kind === 'card' ? (row: Row, at: number) => void putCard(it, row, at) : undefined; });
    const putRowThere = $derived.by(() => { const it = source; return it?.kind === 'row' ? (at: number) => void putRow(it, at) : undefined; });
    /** The card itself is in this game: others can ask for it. */
    const askable = $derived(carried?.kind === 'card' && carried.thing?.of && !isForeign(carried.thing) && choiceMap.has(carried.thing.of) ? carried.thing.of : undefined);
    const askWhat = $derived.by(() => { const id = askable; return id ? (card: Choice, x: number, y: number) => { wish = { card, id, x, y }; } : undefined; });
    const isOnShelf = $derived(!!drag && !carried && isOverShelf(drag.x, drag.y));

    // Dragged by the browser itself: so it goes from tab to tab, too.
    function dragOver(e: DragEvent) {
        const kind = lab('shelf') ? kindIn(e.dataTransfer) : undefined;
        if (!kind) return;
        const isHome = !e.defaultPrevented && isOverShelf(e.clientX, e.clientY);
        if (e.defaultPrevented || isHome) {
            if (isHome && !shelf.held) e.preventDefault(); // from another tab onto the shelf
            drag = target = pointer = undefined;
            return;
        }
        e.preventDefault();
        e.dataTransfer!.dropEffect = 'copy';
        if (carried?.kind !== kind) bring(kind, shelf.held);
        drag = { x: e.clientX, y: e.clientY };
        if (mode === 'thing') aim(e);
    }
    function dropped(e: DragEvent) {
        const kind = lab('shelf') ? kindIn(e.dataTransfer) : undefined;
        if (!kind) return;
        if (e.defaultPrevented) return select();
        e.preventDefault();
        const thing = shelf.held ?? readThing(e.dataTransfer!.getData(typeOf(kind)));
        if (!thing || thing.kind !== kind) return select();
        if (isOverShelf(e.clientX, e.clientY)) {
            if (!shelf.held) shelve(thing);
            return select();
        }
        carried = { kind, thing };
        if (mode === 'thing') putDown(e);
        else targets?.drop(e.clientX, e.clientY);
        select();
    }
    function ask(how: 'needs' | 'any' | 'not') {
        const { card, id } = wish!;
        wish = undefined;
        askFor(card, how, id);
        showSnack(`${choiceName(card)}: ${card.requireds.map(reqSentence).join(', ')}`);
    }
    function openGroup(id: string) {
        select();
        groupId = id;
        marks = true;
        isOpen = isNarrow();
    }
    const stampOf = (text = ''): Stamp => text === 'many' || text === 'info' ? { kind: text } : { kind: 'group', id: text.slice(6) };

    function grip(e: MouseEvent) {
        const el = e.target instanceof Element && e.target.closest('.move-choice, .move-row');
        if (!el || !canvas.contains(el)) return;
        const source = el.closest<HTMLElement>('[data-place-row]');
        if (source && el.classList.contains('move-row')) return { row:Number(source.dataset.placeRow) };
        const card = el.closest<HTMLElement>('[data-place-choice]');
        if (source && card) return { row:Number(source.dataset.placeRow), index:Number(card.dataset.placeChoice) };
        const id = el.closest<HTMLElement>('[data-card-tools]')?.dataset.cardTools;
        if (source && id) return { row:Number(source.dataset.placeRow), index:app.rows[Number(source.dataset.placeRow)].objects.findIndex((choice) => choice.id === id) };
    }

    function pressTool(e: PointerEvent) {
        if (!e.isPrimary || e.button !== 0) return;
        if (paint.on && !node?.contains(e.target as Node)) return; // there a press chooses what to color
        const origin = grip(e);
        const tool = origin ? (origin.index === undefined ? 'row' : 'choice') : e.target instanceof Element && e.target.closest<HTMLElement>('[data-drag-tool]')?.dataset.dragTool;
        if (tool === 'row' || tool === 'choice' || tool === 'paste' || tool === 'price' || tool === 'pocket' || tool === 'stamp' || tool === 'tag' && e.pointerType === 'mouse' && !rule.data) {
            if (tool === 'stamp') stamp = stampOf((e.target as Element).closest<HTMLElement>('[data-stamp]')?.dataset.stamp);
            if (tool === 'pocket' || tool === 'tag') {
                const el = (e.target as Element).closest<HTMLElement>('[data-score]')!;
                const choice = choiceMap.get(el.closest<HTMLElement>('[data-card]')?.dataset.card ?? '')?.choice as Choice | undefined;
                const score = choice?.scores[Number(el.dataset.score)];
                if (!choice || !score) return;
                hidden = { choice, score };
                hiddenText = el.textContent!.trim();
            }
            if (tool === 'price') pointId = (e.target as Element).closest<HTMLElement>('[data-price-point]')?.dataset.pricePoint ?? price.lastPoint;
            press = { id:e.pointerId, x:e.clientX, y:e.clientY, tool, origin };
        }
    }

    // Capture only after the threshold so a click still starts two-step placement.
    function move(e: PointerEvent) {
        if (!press || e.pointerId !== press.id) return;
        if (!drag) {
            if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5) return;
            canvas.setPointerCapture(press.id);
            paint.on = false;
            mode = press.tool;
            moving = press.origin;
            if (mode === 'pocket') {
                price.open = undefined;
                price.moving = hidden?.choice;
            }
            clipboard = marks = isOpen = false;
        }
        drag = { x:e.clientX, y:e.clientY };
        isCopying = !!moving && lab('shelf') && (e.ctrlKey || e.metaKey);
        if (mode === 'paste' || mode === 'price' || mode === 'pocket' || mode === 'stamp' || mode === 'tag') aim(e);
    }

    function release(e: PointerEvent) {
        if (!press || e.pointerId !== press.id) return;
        press = undefined;
        if (!drag) return;
        if (isOverShelf(e.clientX, e.clientY)) {
            const thing = hidden ? priceThing([hidden.score]) : lifted;
            if (thing) putOver(thing);
            return select();
        }
        if (mode === 'paste' || mode === 'price' || mode === 'pocket' || mode === 'stamp' || mode === 'tag') putDown(e);
        else targets?.drop(e.clientX, e.clientY);
        if (drag) select();
    }

    $effect(() => {
        const root = canvas;
        function click(e: MouseEvent) {
            const origin = grip(e);
            if (!origin) return;
            select(origin.index === undefined ? 'row' : 'choice');
            moving = origin;
        }
        root.addEventListener('click', click);
        return () => root.removeEventListener('click', click);
    });

    // Keep scrolling without requiring repeated pointer events. Leave wheel and
    // touchpad scrolling to the browser, including when the pointer is captured.
    const atEdge = $derived(drag && Math.min(drag.y, innerHeight - drag.y) < Math.min(112, innerHeight / 5));
    $effect(() => {
        if (!atEdge) return;
        let last = performance.now();
        let frame = requestAnimationFrame(scroll);
        function scroll(now: number) {
            if (!drag) return;
            const edge = Math.min(112, innerHeight / 5);
            const distance = Math.max(0, Math.min(drag.y, innerHeight - drag.y));
            const speed = 1.25 * (1 - distance / edge) ** 2;
            const step = Math.max(1, speed * Math.min(40, now - last));
            last = now;
            window.scrollBy({ top: drag.y < edge ? -step : step, behavior:'instant' });
            frame = requestAnimationFrame(scroll);
        }
        return () => cancelAnimationFrame(frame);
    });

    function locate(x: number, y: number): Target | undefined {
        const elements = document.elementsFromPoint(x, y);
        if (mode === 'price' || mode === 'tag' || mode === 'thing' && carried?.kind === 'price') {
            const hit = locateCard(elements);
            if (!hit?.card) return hit;
            if (mode === 'tag' && hit.card === hidden?.choice) return;
            if (mode !== 'price') return { ...hit, label: t('The same price on {}', choiceName(hit.card)) };
            return priceThere(hit.card) ? { ...hit, label: t('It has a price in these points: change it') } : hit;
        }
        if (mode === 'stamp') {
            const hit = locateCard(elements), card = hit?.any;
            if (!hit || !card || !stamp) return;
            const isFree = canStamp(stamp, card);
            return { ...hit, card: isFree ? card : undefined, label: !isFree ? t('Deselect this choice first') : has(stamp, card) ? t('Take off: {}', nameOf(stamp)) : t('Put on: {}', nameOf(stamp)) };
        }
        if (mode === 'pocket') return locatePocket(elements);
        const section = elements.find(el => el.hasAttribute('data-place-row'));
        if (!section || !canvas.contains(section)) return;
        const row = Number(section.getAttribute('data-place-row'));
        const data = app.rows[row];
        if (section.classList.contains('row-folded')) return;
        const card = elements.find(el => el.matches('[data-place-choice], [data-card]')) as HTMLElement | undefined;
        const at = card && (card.dataset.card === undefined ? Number(card.dataset.placeChoice) : data.objects.findIndex((x) => x.id === card.dataset.card));
        const index = at === -1 ? undefined : at;
        return { row, choice: index, label: mode === 'thing' ? t('Add to {}', index === undefined ? rowName(data) : choiceName(data.objects[index])) : mode === 'need' ? t('{} needs some of “{}”', index === undefined ? rowName(data) : choiceName(data.objects[index]), nameOf({ kind: 'group', id: needed })) : mode === 'scene' ? t('Scene of {}', index === undefined ? rowName(data) : choiceName(data.objects[index])) : index === undefined ? t('Apply to row {}', row + 1) : t('Apply to choice {}', index + 1),
            rect: (card ?? section.querySelector('.studio-row-form') ?? section).getBoundingClientRect() };
    }

    // A price goes on any card, whether its row is open for editing or not.
    function locateCard(elements: Element[]): Target | undefined {
        const el = elements.find((el) => el.matches('[data-card], [data-place-choice]')) as HTMLElement | undefined;
        if (!el || !canvas.contains(el)) return;
        const row = Number(el.closest<HTMLElement>('[data-place-row]')?.dataset.placeRow);
        const card = el.dataset.card === undefined ? app.rows[row]?.objects[Number(el.dataset.placeChoice)] : choiceMap.get(el.dataset.card)?.choice as Choice;
        if (!card) return;
        return { row, any: card, card: canReprice(card) ? card : undefined, label: canReprice(card) ? t('Drop the price here') : t('Deselect this choice first'), rect: el.getBoundingClientRect() };
    }

    // Only on its own card: into the pocket or out of it.
    function locatePocket(elements: Element[]): Target | undefined {
        const card = elements.find((el) => el.matches('[data-card]')) as HTMLElement | undefined;
        if (!card || !hidden || choiceMap.get(card.dataset.card!)?.choice !== hidden.choice) return;
        const pocket = elements.find((el) => el.matches('[data-pocket]'));
        return { row: 0, isPocket: !!pocket, label: pocket ? t('Put into the pocket') : t('Keep on the card'), rect: (pocket ?? card).getBoundingClientRect() };
    }

    /** One price in each kind of points: more of them is a larger price. */
    function priceThere(card: Choice) {
        const id = (pointTypeMap.get(pointId ?? '') ?? app.pointTypes[0])?.id, those = lab('one-price') ? card.scores?.filter((score) => score.id === id) ?? [] : [];
        return those.find((score) => !score.requireds?.length) ?? those[0];
    }

    // The cards that have it.
    const marked = $derived.by(() => {
        if (mode !== 'stamp' || !stamp) return '';
        const cards = app.rows.flatMap((row) => row.objects.filter((card) => has(stamp!, card)).map((card) => `[data-card="${CSS.escape(card.id)}"]`));
        return cards.length ? `:is(${cards}){outline:3px solid #2f6fd0 !important;outline-offset:-3px}:is(${cards})::after{content:${JSON.stringify(nameOf(stamp))} !important;position:absolute !important;inset:-9px auto auto 12px !important;width:auto !important;height:auto !important;opacity:1 !important;z-index:6;padding:1px 9px;border-radius:9px;background:#2f6fd0;color:#fff;font:600 12px/17px system-ui}:is(${cards}){position:relative;overflow:visible !important}` : '';
    });
    function aim(e: MouseEvent) {
        pointer = { x: e.clientX, y: e.clientY };
        target = locate(pointer.x, pointer.y);
    }

    function refresh() {
        if ((mode === 'paste' || mode === 'price' || mode === 'stamp' || mode === 'scene' || mode === 'need' || mode === 'thing') && pointer) target = locate(pointer.x, pointer.y);
    }

    function putDown(e: MouseEvent) {
        const hit = locate(e.clientX, e.clientY);
        if (!hit) return;
        const action = mode;
        if ((action === 'price' || action === 'stamp') && !hit.card) return;
        if (action === 'stamp') {
            toggle(stamp!, hit.card!);
            if (drag) select();
            else aim(e); // the next card
            return;
        }
        if (action === 'thing' || action === 'tag') {
            const thing = action === 'tag' ? priceThing([hidden!.score]) : carried?.thing, isDropped = !!drag;
            if (!thing || thing.kind === 'price' && !hit.card) return;
            if (thing.kind === 'price') {
                const [old] = givePrices(thing, hit.card!);
                if (old) price.look = { score: old, isOpen: isDropped };
            } else {
                const row = app.rows[hit.row], to = hit.choice === undefined ? row : row.objects[hit.choice];
                showSnack(giveRules(thing, to) ? `${hit.choice === undefined ? rowName(row) : choiceName(row.objects[hit.choice])}: ${to.requireds.map(reqSentence).join(', ')}` : t('It has these already.'));
            }
            if (isDropped) select();
            else aim(e); // the next card
            return;
        }
        if (action === 'pocket') {
            putInPocket(hidden!.score, !!hit.isPocket);
            return select();
        }
        select();
        if (action === 'price') {
            const old = priceThere(hit.card!);
            if (old) {
                price.lastPoint = old.id;
                price.look = { score: old, isOpen: true };
                return;
            }
            price.fresh = putPrice(hit.card!, pointId, 5);
            price.lastPoint = price.fresh.id;
            return;
        }
        const row = app.rows[hit.row];
        if (action === 'scene') {
            sceneEdit.open = { row, choice: hit.choice === undefined ? undefined : row.objects[hit.choice] };
            return;
        }
        if (action === 'need') {
            const to = hit.choice === undefined ? row : row.objects[hit.choice];
            addCount(to);
            countIn(to.requireds[to.requireds.length - 1], 'group:' + needed);
            rule.data = to;
            return;
        }
        if (action === 'paste') {
            const dest = hit.choice === undefined ? row : row.objects[hit.choice];
            dest.requireds.push(...JSON.parse(JSON.stringify(app.tmpRequired ?? [])));
        }
    }
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') { if (mode || wish) e.preventDefault(); select(); wish = undefined; } else if (moving && drag && (e.key === 'Control' || e.key === 'Meta')) isCopying = lab('shelf'); }}
    onkeyup={e => { if (e.key === 'Control' || e.key === 'Meta') isCopying = false; }}
    ondragover={dragOver} ondrop={dropped} ondragend={() => { if (carried) select(); }} ondragleave={(e) => { if (carried && drag && !e.relatedTarget) select(); }}
    onpointerdowncapture={(e) => { if (wish && !(e.target as Element).closest('.wish')) wish = undefined; pressTool(e); }} onpointermovecapture={move} onpointerupcapture={release}
    onpointercancel={() => { if (press) select(); }}
    onblur={() => { if (press) select(); }}
    onscrollcapture={refresh}
    onresize={() => { page = { w: innerWidth, h: innerHeight }; refresh(); }} />

{#if mode === 'row' || mode === 'pasteRow' || mode === 'choice' || mode === 'pasteChoice'}
    {#key isCopying}<PlacementTargets bind:this={targets} {canvas} moving={isCopying ? undefined : moving} drag={isOnShelf ? undefined : drag} close={() => select()}
        title={source && (isCopying ? `+ ${nameIt(source)}` : nameIt(source))} says={isOnShelf ? t('Onto the shelf') : isCopying ? t('A copy: choose its place') : askable ? t('Between cards: a copy. On a card: its requirement.') : carried ? t('Choose its place') : undefined}
        ontoCard={askWhat} skip={askable}
        placeCard={mode === 'pasteChoice' ? pasteObject : putCardThere} placeRow={mode === 'choice' || mode === 'pasteChoice' ? undefined : mode === 'pasteRow' ? pasteRow : putRowThere ?? insertRow} />{/key}
    {#if isOnShelf && drag && lifted}<span class="lifted" style:left={drag.x + 'px'} style:top={drag.y + 'px'}>{nameIt(lifted)}</span>{/if}
{:else if mode}
    <button class="aim" aria-label="Place item" onpointermove={aim} onclick={putDown}></button>
    {#if (mode === 'price' || mode === 'pocket' || mode === 'stamp' || mode === 'tag') && drag}
        <span class="lifted" style:left={drag.x + 'px'} style:top={drag.y + 'px'}>{dragged}</span>
    {/if}
    {#if target}
        {@const r = target.rect}
        <div class="marker paste" style:left={r.x+'px'} style:top={r.y+'px'}
            style:width={r.width+'px'} style:height={r.height+'px'}></div>
    {/if}
    <div class="hint">
        {isOnShelf ? 'Onto the shelf' : target?.label ?? (mode === 'thing' && carried?.thing ? `${nameIt(carried.thing)}: click cards` : mode === 'tag' ? 'Another card, or the shelf' : mode === 'stamp' && stamp ? `${nameOf(stamp)}: click cards` : mode === 'price' ? 'Choose a card' : mode === 'pocket' ? 'Drop it on its card or into the pocket there' : 'Choose a row or card')}
        {#if mode === 'stamp' && stamp?.kind === 'group'}{@const { id } = stamp}<button onclick={() => openGroup(id)}>What the group does…</button>{/if}
        <button aria-label="Cancel placement" onclick={() => select()}><kbd>Esc</kbd> ×</button>
    </div>
{/if}
{#if wish}
    <div class="wish" role="menu" aria-label="What they are to each other" style:left="{Math.max(130, Math.min(innerWidth - 130, wish.x))}px" style:top="{Math.max(8, Math.min(innerHeight - 190, wish.y - 20))}px">
        <b>{choiceName(wish.card)}</b>
        <button role="menuitem" onclick={() => ask('needs')}>Needs “{choiceName(choiceMap.get(wish.id)!.choice as Choice)}”</button>
        <button role="menuitem" onclick={() => ask('any')}>Needs it or another one</button>
        <button role="menuitem" onclick={() => ask('not')}>Not both together</button>
    </div>
{/if}
{#if own}
    <!-- The corner of the bar has the button of the menu, whatever else is moved; on a phone also one for the tools, they are in a sheet there. -->
    <div class="corner" style:height="{spot.height}px" style:left="{spot.left}px" style:bottom="{spot.bottom}px" style:color={iconColor}>
        <button aria-label="Menu" title="Menu" aria-expanded={shell.isMenu} onclick={() => { select(); shell.isMenu = !shell.isMenu; }}>{@render icon('menu')}</button>
        <button class="sheet" aria-label="Tools" onclick={() => { select(); isOpen = true; }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" stroke-linecap="round"/></svg></button>
    </div>
    <button class="grip points" class:lift={pull !== undefined} aria-label="Move the points along the bar" title="Drag the points along the bar" style:left="{spot.left + groups.points - HANDLE}px" style:bottom="{spot.bottom}px" style:height="{spot.height}px" style:color={iconColor}
        onpointerdown={pullDown} onpointermove={(e) => { if (pulled) pull = pulled.from + e.clientX - pulled.x; }} onpointerup={pullUp} onpointercancel={() => { pulled = pull = undefined; }}><i></i></button>
{:else if !isOpen && !mode}
    <button class="open-tools" aria-label="Tools" onclick={() => isOpen = true}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" stroke-linecap="round"/></svg></button>
{/if}
{#if isOpen}
    <button class="behind" aria-label="Close the tools" onclick={() => select()}></button>
{/if}
{#if lift && zone !== 'free'}<div class="dock at-{zone}"></div>{/if}
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<aside bind:this={node} bind:clientWidth={size.w} bind:clientHeight={size.h} aria-label="Insert tools" data-insert-tools class:is-open={isOpen} class:named={own ? bar.isNamed && place !== 'bottom' : lab('tool-names')} class:own class:flat={own && isFlat} class:busy={!!mode || marks || clipboard} class:lift={!!lift}
    data-place={own ? place : undefined} data-popup={own ? popup : undefined} style={own ? where : undefined} style:--at="{at}px" style:--n={tools.length}
    oncontextmenu={(e) => { if (own && !(e.target as Element).closest('section')) { e.preventDefault(); select(); if (panel !== 'arrange') show('arrange'); } }}>
    {#if own}
        <button class="grip" aria-label="Move or arrange the toolbar" title="Drag to another edge; click to arrange" onpointerdown={gripDown} onpointermove={gripMove} onpointerup={gripUp} onpointercancel={() => { lift = held = undefined; }}><i></i></button>
    {/if}
    {#each tools as id (id)}{@render tool(id)}{/each}
</aside>

{#snippet icon(id: string)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d={TOOLS[id].path} stroke-linecap="round"/></svg>{/snippet}
{#snippet tool(id: string)}
    {#if isLine(id)}<hr />
    {:else}
        {@const { name, label = name, what, drag } = TOOLS[id]}
        <button data-tool={id} data-shelf={id === 'clipboard' && lab('shelf') ? '' : undefined} class:onto={id === 'clipboard' && isOnShelf} data-drag-tool={drag} class:step={id === 'undo' || id === 'redo'} class:play={id === 'play'} title={own ? `${t(name)}: ${t(what)}` : id === 'undo' || id === 'redo' ? `${t(name)} (${what})` : t(label)} aria-label={t(label)}
            disabled={id === 'undo' ? !history.canUndo : id === 'redo' && !history.canRedo} aria-expanded={id === 'marks' ? marks : id === 'clipboard' && !lab('shelf') ? clipboard : undefined}
            aria-pressed={drag ? mode === drag : id === 'marks' ? mode === 'stamp' : id === 'scene' ? mode === 'scene' : panel && (id === panel || id === 'clipboard' && panel === 'shelf') ? true : undefined} onclick={(e) => run(id, e.currentTarget)}>
            {@render icon(id)}<b>{t(name)}</b>
            {#if id === 'clipboard' && !lab('shelf') && app.tmpRequired?.length}<small>{app.tmpRequired.length}</small>{/if}
        </button>
        {#if id === 'marks' && marks}{@render marksList()}{/if}
        {#if id === 'clipboard' && clipboard}{@render copied()}{/if}
    {/if}
{/snippet}
{#snippet head(title: string, back?: () => void)}
    <div class="head">
        {#if back}<button class="small" aria-label="Back to the marks" onclick={back}>←</button>{/if}
        <strong>{title}</strong>
        <button class="small" aria-label="Close the list" title="Close" onclick={() => select()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></button>
    </div>
{/snippet}
{#snippet marksList()}
    {@const group = app.groups.find(({ id }) => id === groupId)}
    <section class="marks">
        {#if group}
            {@render head(t('Group'), () => groupId = undefined)}
            <input aria-label="Name of the group" bind:value={group.name} />
            <GroupSettings {group} onleave={() => { if (mode === undefined) select(); }} />
            <button class="gone" onblur={() => isSure = false} onclick={() => { if (!isSure) isSure = true; else { isSure = false; groupId = undefined; removeGroup(group); } }}>{isSure ? 'Click again: the cards stay, the group goes' : 'Delete the group'}</button>
        {:else}
            {@render head(t('Marks'))}
            <p>Drag onto a card, or click and then click cards.</p>
            {@render chip({ kind: 'many' }, 'many', t('more than once'))}
            {@render chip({ kind: 'info' }, 'info', t('cannot be taken'))}
            <strong>Groups</strong>
            <p>Cards that share a rule: only one of them, or “needs 2 of these”. The gear says what a group does.</p>
            {#each app.groups as group (group.id)}
                <div class="group">
                    {@render chip({ kind: 'group', id: group.id }, 'group:' + group.id, `${group.elements.length} ${many(group.elements.length, 'card', 'cards')}${group.editorOnlyOne ? ` · ${t('only one')}` : ''}`)}
                    <button class="small" aria-label="Settings of {group.name || group.id}" title="What the group does, its cards" onclick={() => groupId = group.id}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={GEAR}/></svg></button>
                </div>
            {/each}
            <form onsubmit={(e) => { e.preventDefault(); if (newGroup.trim()) pickStamp({ kind: 'group', id: addGroup(newGroup.trim()).id }); newGroup = ''; }}>
                <input placeholder="New group…" aria-label="New group" bind:value={newGroup} />
            </form>
        {/if}
    </section>
{/snippet}
{#snippet copied()}
    <section>
        {@render head(t('Clipboard'))}
        {#if app.tmpRow?.length}
            <p>A section: click, then choose its place.</p>
            <button aria-label="Insert copied row" onclick={() => select('pasteRow')}>{rowName(app.tmpRow[0])}</button>
        {/if}
        {#if app.tmpChoice?.length}
            <p>A card: click, then choose its place.</p>
            <button aria-label="Insert copied card" onclick={() => select('pasteChoice')}>{choiceName(app.tmpChoice[0])}</button>
        {/if}
        {#if app.tmpRequired?.length}
            <p>Requirements: drag onto a card or a section, or click both.</p>
            <button data-drag-tool="paste" aria-label="Apply copied requirements" onclick={() => select('paste')}>
                {#each app.tmpRequired as rule}<span>{reqSentence(rule)}</span>{/each}
            </button>
        {/if}
        {#if !hasCopy}<p>Nothing is copied yet. Copy a card or a section, or press “Copy these” in the window of requirements, and it is here: for this game and for one open in another tab.</p>{/if}
    </section>
{/snippet}

{#snippet chip(what: Stamp, key: string, hint: string)}
    <button data-drag-tool="stamp" data-stamp={key} onclick={() => pickStamp(what)}>{nameOf(what)}<em>{hint}</em></button>
{/snippet}
{#if mode === 'stamp' && stamp}
    <svelte:element this={'style'}>{marked}</svelte:element>
{/if}

<style>
    .wish { position:fixed; z-index:65; transform:translateX(-50%); display:grid; width:250px; padding:6px; border-radius:11px; color:var(--ink); background:var(--panel); border:1px solid #80838b66; box-shadow:0 8px 28px #0006; font:14px/1.35 system-ui; }
    .wish b { padding:5px 10px 6px; }
    .wish button { min-height:36px; padding:5px 10px; border:0; border-radius:7px; background:transparent; color:inherit; font:inherit; text-align:left; }
    .wish button:hover, .wish button:focus-visible { background:#85889438; }
    .onto { outline:2px dashed currentColor; outline-offset:-2px; }
    .marks > strong { display:block; margin-top:12px; }
    .head { display:flex; align-items:center; gap:4px; margin:-6px -6px 4px 0; }
    .head strong { flex:1; font-size:15px; }
    section .small { flex:none; display:grid; place-items:center; width:34px; height:34px; margin:0; padding:0; background:transparent; cursor:pointer; }
    section .small:hover { background:#85889438; }
    .small svg { width:18px; height:18px; }
    .marks .gone { justify-content:center; margin-top:12px; background:transparent; box-shadow:inset 0 0 0 1px #8886; cursor:pointer; }
    .marks > button, .group > button:first-child { display:flex; justify-content:space-between; align-items:baseline; gap:10px; padding:7px 10px; margin-top:5px; }
    .group { display:flex; align-items:center; gap:4px; margin-top:5px; }
    .group > button:first-child { margin:0; }
    .group > :global(button:first-child) { flex:1; min-width:0; }
    .marks em { flex:none; font-size:12px; font-style:normal; opacity:.7; text-align:right; }
    .marks { max-height:70vh; overflow:auto; }
    .marks input { width:100%; height:34px; margin-top:5px; padding:0 10px; border:0; border-radius:6px; background:var(--input); color:inherit; font:inherit; }
    aside, .hint { position:fixed; z-index:62; display:flex; align-items:center; }
    aside, .hint, section { color:var(--ink); background:var(--panel); box-shadow:0 2px 12px #0003; border:1px solid #80838b66; font:14px/1.4 system-ui; border-radius:10px; padding:4px; }
    aside { top:50%; right:6px; transform:translateY(-50%); flex-direction:column; }
    svg { width:22px; height:22px; stroke:currentColor; fill:none; stroke-width:1.8; stroke-linejoin:round; vertical-align:middle; }
    button { color:inherit; background:transparent; border:0; border-radius:6px; padding:8px; }
    [data-drag-tool] { touch-action:none; user-select:none; }
    aside > button { width:38px; height:40px; font-size:21px; padding:0; position:relative; }
    button:hover { background:#85889438; }
    button[aria-pressed=true], button[aria-expanded=true], small { background:var(--action); color:white; }
    small { position:absolute; top:0; right:0; font:11px system-ui; padding:1px 4px; border-radius:10px; }
    section { position:absolute; right:calc(100% + 6px); width:min(300px, 75vw); padding:14px; }
    section p { margin:6px 0; }
    section button { width:100%; background:var(--input); text-align:left; cursor:grab; overflow-wrap:anywhere; max-height:40vh; overflow:auto; }
    span { display:block; }
    .lifted { position:fixed; z-index:64; pointer-events:none; transform:translate(-50%, -130%) rotate(-2deg); padding:6px 14px; border-radius:16px; color:var(--ink); background:var(--panel); box-shadow:0 10px 24px #10152645; font:14px/1.4 system-ui; }
    .aim, .marker { position:fixed; z-index:60; border-radius:0; }
    .aim, .aim:hover { inset:0; width:100%; height:100%; background:transparent; cursor:crosshair; }
    .marker { pointer-events:none; background:var(--accent); box-shadow:0 0 0 1px #fff9; }
    .paste { background:transparent; outline:3px solid var(--accent); outline-offset:-4px; }
    .hint { top:calc(var(--bar, 0px) + var(--bar-hint, 0px) + var(--room-top, 0px) + 10px); left:50%; transform:translateX(-50%); width:max-content; max-width:90vw; padding-left:14px; gap:10px; pointer-events:none; }
    kbd { font:inherit; }
    .hint button { white-space:nowrap; pointer-events:auto; }
    .open-tools, .behind, aside > button > b { display:none; }
    hr { width:26px; margin:4px 0; border:0; border-top:1px solid #8886; opacity:1; }
    .step:disabled { opacity:.35; }
    @media (min-width:651px) { .named > button { width:52px; height:52px; } .named > button > b { display:block; margin-top:2px; font:500 11px/1.2 system-ui; } .named small { right:6px; } }
    /* On a phone one button, and the tools in a sheet at the bottom: nothing lies over the page. */
    @media(max-width:650px) {
        .open-tools { display:grid; place-items:center; position:fixed; z-index:49; right:12px; bottom:calc(68px + env(safe-area-inset-bottom)); width:46px; height:46px; padding:0; border-radius:50%; color:#fff; background:var(--action); box-shadow:0 2px 12px #0006; }
        .behind, .behind:hover { display:block; position:fixed; z-index:61; inset:0; border-radius:0; background:#0004; }
        aside { top:auto; right:0; bottom:var(--under, 0px); left:0; transform:none; display:none; padding:10px 10px calc(14px + env(safe-area-inset-bottom)); border-width:1px 0 0; border-radius:16px 16px 0 0; box-shadow:0 -6px 26px #0005; }
        aside.is-open { display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; max-height:70dvh; overflow:auto; }
        aside > button { display:grid; justify-items:center; align-content:center; gap:5px; width:auto; height:66px; border-radius:10px; }
        aside > button > b { display:block; font:500 13px/1.2 system-ui; }
        small { right:calc(50% - 24px); }
        section { position:static; order:1; grid-column:1 / -1; width:auto; padding:4px 6px; border:0; box-shadow:none; }
        kbd, hr { display:none; }
    }
    /* ---- own-bar: stands at an edge, in the bar with the points, or anywhere ---- */
    .corner { position:fixed; z-index:6; display:flex; align-items:center; padding-left:5px; }
    .corner button { width:42px; height:42px; padding:0; }
    .corner button:hover { background:color-mix(in srgb, currentColor 16%, transparent); }
    .grip { display:none; }
    .own > button:disabled { opacity:.35; }
    @media (min-width:651px) {
        .own { --edge:6px; z-index:49; }
        .own.busy, .own.lift { z-index:62; }
        .own.flat { flex-direction:row; }
        .own > button:not(.grip) { width:40px; height:min(40px, calc((100vh - 100px) / var(--n))); }
        .own.flat > button:not(.grip) { height:40px; width:min(42px, calc((100vw - 60px) / var(--n))); }
        .own.named > button:not(.grip) { width:58px; height:min(52px, calc((100vh - 100px) / var(--n))); }
        .own.named.flat > button:not(.grip) { height:50px; }
        .flat hr { width:0; height:24px; margin:0 5px; border-top:0; border-left:1px solid #8888; }
        .own > .play { color:var(--accent); }
        .own[data-place=right] { right:calc(var(--edge) + var(--room-right, 0px)); }
        .own[data-place=left] { left:calc(var(--edge) + var(--room-left, 0px)); right:auto; }
        .own[data-place=top] { top:calc(6px + var(--room-top, 0px)); right:auto; left:50%; transform:translateX(-50%); }
        .own[data-place=free] { z-index:64; right:auto; transform:none; }
        .own[data-place=bottom] { z-index:6; top:auto; right:auto; left:var(--left); bottom:var(--bottom); height:var(--height); transform:none; padding:0 4px 0 0; color:var(--color); background:none; border:0; border-radius:0; box-shadow:none; }
        .own[data-place=bottom].busy { z-index:62; }
        .own[data-place=bottom] > .play { color:inherit; }
        .own[data-place=bottom] > button:not([aria-pressed=true], [aria-expanded=true]):hover { background:color-mix(in srgb, currentColor 16%, transparent); }
        :global(body:has(.map)) .own[data-place=right] { --edge:20px; }
        /* The handle is there when the mouse is on the toolbar. */
        .corner .sheet { display:none; }
        .grip { display:grid; place-items:center; flex:none; width:36px; height:12px; padding:0; cursor:grab; touch-action:none; opacity:0; transition:opacity .15s; }
        .own.flat > .grip, .points { width:14px; height:36px; }
        .points { position:fixed; z-index:6; }
        /* Those in the bar are seen both while the mouse is on it. */
        .own:is(:hover, .lift) > .grip, .grip:is(:hover, .lift, :focus-visible), .points:has(~ [data-place=bottom]:is(:hover, .lift)), :global(body:has(.studio-main .pointBar:hover)) :is(.points, .own[data-place=bottom] > .grip) { opacity:.6; }
        @media (hover:none) { .own > .grip, .points { opacity:.4; } }
        .own.lift > .grip, .points.lift { cursor:grabbing; }
        .grip i { width:20px; height:4px; border-radius:2px; background:currentColor; }
        .flat > .grip i, .points i { width:4px; height:20px; }
        .dock { position:fixed; z-index:61; border:2px dashed var(--accent); border-radius:12px; background:#8883; pointer-events:none; }
        .at-left, .at-right { top:20vh; bottom:20vh; width:52px; }
        .at-left { left:4px; }
        .at-right { right:4px; }
        .at-top { top:4px; left:20vw; right:20vw; height:52px; }
        .at-bottom { left:0; right:0; bottom:0; height:56px; border-radius:0; }
        [data-popup] section { right:auto; }
        [data-popup=left] section { right:calc(100% + 6px); }
        [data-popup=right] section { left:calc(100% + 6px); }
        [data-popup=down] section { left:var(--at); top:calc(100% + 6px); }
        [data-popup=up] section { left:var(--at); bottom:calc(100% + 6px); }
    }
    @media (max-width:650px) {
        .corner { padding-left:4px; }
        .corner button { width:44px; height:44px; }
        :global(.typing) .corner { visibility:hidden; }
    }
    @media(max-width:650px) and (prefers-reduced-motion:no-preference) {
        aside.is-open { animation:up .18s ease-out; }
        @keyframes up { from { translate:0 40px; opacity:0; } }
    }
</style>
