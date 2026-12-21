<!-- The dialog of a list of named things (points, groups, words...): cards three in a row, all of them or one category. -->
<Dialog
    bind:open
    {escapeKeyAction}
    surface$style="width: 1920px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
>
    {#if showAll}
        <Title class="dialog-title" tabindex={0} autofocus>
            {title}
        </Title>
    {:else}
        <div class="d-row align-items-center justify-end">
            <Title class="dialog-title pe-4" tabindex={0} autofocus>
                {title}
            </Title>
            <Wrapper text="Swap Slots">
                <IconButton class="mdi mdi-swap-horizontal-bold" onclickcapture={swapCategory} disabled={target === category.idx}/>
            </Wrapper>
            <Select bind:value={target} label="Category" alwaysFloat={true}>
                {#each slots as slot, i (i)}
                    <Option value={i}>{i + 1}. {slot.name}</Option>
                {/each}
            </Select>
        </div>
    {/if}
    <Content id="dialog--slots" class="pb-2">
        <div style="position: relative; height: {$virtualizer.getTotalSize()}px; width: 100%;">
            {#each $virtualizer.getVirtualItems() as line (line.index)}
                <div class="py-3" data-index={line.index} use:observeResize style="position: absolute; top: {line.start}px; width: 100%;">
                    <div class="row g-3 pb-3">
                        {#each lines[line.index] as item (item)}
                            <div class="col-xl-4 col-12">
                                <div class="point-slot">
                                    <div class="toolbar grey lighten-3 justify-space-around">
                                        <Wrapper text="Move Left">
                                            <IconButton class="mdi mdi-chevron-left" onclickcapture={() => swapWith(item, -1)} />
                                        </Wrapper>
                                        <Wrapper text="Delete {noun}">
                                            <IconButton class="mdi mdi-delete-forever" onclickcapture={() => remove(item)} />
                                        </Wrapper>
                                        {@render tools?.(item)}
                                        {#if onclone}
                                            <Wrapper text="Clone {noun}">
                                                <IconButton class="mdi mdi-content-copy" onclickcapture={() => clone(item)} />
                                            </Wrapper>
                                        {/if}
                                        <Wrapper text="Move Right">
                                            <IconButton class="mdi mdi-chevron-right" onclickcapture={() => swapWith(item, 1)} />
                                        </Wrapper>
                                    </div>
                                    {@render card(item)}
                                </div>
                            </div>
                        {/each}
                        {#if line.index === lines.length - 1}
                            <div class="col-xl-4 col-12">
                                <button type="button" class="create-box col-12" style="min-height: {boxHeight}px; font-size: 40px;" onclickcapture={oncreate ?? create} aria-label="{verb} New {noun}">
                                    <i class="mdi mdi-plus-thick"></i>
                                </button>
                            </div>
                        {/if}
                    </div>
                </div>
            {/each}
        </div>
    </Content>
    <Actions>
        <div class="container-fluid">
            <div class="row p-0">
                <div class="col-sm-6 col-12">
                    <Button action="" onclickcapture={oncreate ?? create}>
                        <Label class="dialog-actions--btn">{verb} New {noun}</Label>
                    </Button>
                </div>
                <div class="col-sm-6 col-12">
                    <Button action="close">
                        <Label class="dialog-actions--btn">Close</Label>
                    </Button>
                </div>
            </div>
        </div>
    </Actions>
</Dialog>

<script lang="ts" module>
    import type { Category } from '$core/store/types';

    // What every such dialog gets from AppCategories.
    export type SlotDialogProps = { open: boolean; onclose: () => void; category?: Category; showAll: boolean; slots: { name: string; stored: boolean }[] };
</script>
<script lang="ts" generics="T extends { id: string; category?: number }">
    import Button, { Label } from '@smui/button';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import IconButton from '@smui/icon-button';
    import Select, { Option } from '$core/custom/select/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { generateId } from '$core/store/text/labels';
    import { copyOf } from '$lib/store/editor/objects';
    import { categoryMap } from '$lib/store/editor/state.svelte';
    import { createVirtualizer } from '@tanstack/svelte-virtual';
    import { tick, untrack, type Snippet } from 'svelte';

    let { open, onclose, category = { idx: -1, name: '', type: '' }, showAll, slots = [], verb = 'Create',
        title, noun, idType, items, map, cardHeight, boxHeight, escapeKeyAction = 'close', make, oncreate, onclone, onremove, card, tools }: Omit<SlotDialogProps, 'slots'> & Partial<SlotDialogProps> & {
        title: string;
        noun: string;
        /** Prefix of generated ids. */
        idType: string;
        items: T[];
        map: { set(id: string, item: T): unknown; delete(id: string): unknown };
        /** Smallest height of a line of cards, before it is measured. */
        cardHeight: number;
        boxHeight: number;
        escapeKeyAction?: string;
        make?: (id: string, category: number) => T;
        /** Instead of `make`, when a new item needs more than an id (a file); then call show(id). */
        oncreate?: () => void;
        verb?: string;
        /** Called with the copy; without it the list has no clone button. */
        onclone?: (copy: T) => void;
        onremove?: (item: T) => void;
        card: Snippet<[T]>;
        tools?: Snippet<[T]>;
    } = $props();

    let current = $state(untrack(() => category.idx));
    let target = $state(untrack(() => category.idx));
    let shown = $derived(showAll ? items : items.filter((item) => item.category === current));
    let lines = $derived.by(() => {
        const result: T[][] = [];
        for (let i = 0; i < shown.length || i === 0; i += 3) result.push(shown.slice(i, i + 3));
        return result;
    });

    const scroller = () => document.getElementById('dialog--slots') as HTMLDivElement;
    const virtualizer = createVirtualizer<HTMLDivElement, Element>({
        count: 0,
        getScrollElement: scroller,
        estimateSize: () => cardHeight,
        overscan: 1,
        measureElement: (el) => Math.max(el.getBoundingClientRect().height, cardHeight)
    });
    $effect(() => {
        const count = lines.length;
        untrack(() => $virtualizer.setOptions({ count, getScrollElement: scroller }));
    });

    function observeResize(el: HTMLDivElement) {
        const observer = new ResizeObserver(() => $virtualizer.measureElement(el));
        observer.observe(el);
        return { destroy: () => observer.disconnect() };
    }
    export async function show(id: string) {
        await tick();
        $virtualizer.scrollToIndex(Math.floor(shown.findIndex((item) => item.id === id) / 3), { behavior: 'smooth' });
    }

    function create() {
        const id = generateId(0, 4, idType);
        items.push(make!(id, showAll ? -1 : current));
        map.set(id, items[items.length - 1]);
        show(id);
    }
    function clone(source: T) {
        const at = items.indexOf(source) + 1;
        items.splice(at, 0, { ...copyOf(source), id: generateId(0, 4, idType) });
        map.set(items[at].id, items[at]);
        onclone!(items[at]);
        show(items[at].id);
    }
    function remove(item: T) {
        onremove?.(item);
        items.splice(items.indexOf(item), 1);
        map.delete(item.id);
    }
    function swapWith(item: T, step: 1 | -1) {
        const other = shown[shown.indexOf(item) + step];
        if (!other) return;
        const a = items.indexOf(item), b = items.indexOf(other);
        [items[a], items[b]] = [items[b], items[a]];
    }

    // The open category takes the slot `target`; the one that was there takes this slot.
    function swapCategory() {
        const { type } = category;
        const from = current;
        const other = categoryMap.get(`${type}_${target}`);
        const mine = items.filter((item) => item.category === from);
        const theirs = items.filter((item) => item.category === target);
        for (const item of mine) item.category = target;
        for (const item of theirs) item.category = from;
        category.idx = target;
        categoryMap.set(`${type}_${target}`, category);
        if (other) {
            other.idx = from;
            categoryMap.set(`${type}_${from}`, other);
        } else {
            categoryMap.delete(`${type}_${from}`);
            Object.assign(slots[target], { name: category.name, stored: true });
            Object.assign(slots[from], { name: '', stored: false });
        }
        current = target;
    }
</script>
