<!-- The save slots of a page, nine at a time, with "sure?" before loading and deleting. -->
<div class="container-fluid pb-2 mb-2" style="border: 1px solid">
    {#if list}
        {#each { length: PER_PAGE }, i}
            <div class="row gx-0" style="border-bottom: 1px solid">{@render list(first + i)}</div>
        {/each}
    {:else}
        {#if slots.auto.stored}
            <div class="row gx-0" style="border-bottom: 1px solid">
                <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
                    <IconButton onclickcapture={() => askLoad(() => load('auto'))}><i class="mdi mdi-alpha-a-box-outline"></i></IconButton>
                </div>
                {@render about(slots.auto, 'col-sm-11 col-10')}
            </div>
        {/if}
        {#each slots.slots.slice(first, first + PER_PAGE) as slot, i (first + i)}
            {@const index = first + i}
            <div class="row gx-0" style="border-bottom: 1px solid">
                {#if slot.stored}
                    <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
                        <IconButton onclickcapture={() => askLoad(() => load(index))}><i class="mdi mdi-play"></i></IconButton>
                    </div>
                    {@render about(slot, 'col-sm-10 col-8')}
                    <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
                        <IconButton onclickcapture={() => ask(`Are you sure you want to delete this ${what}?<br>This action cannot be undone.`, () => slots.remove(index))}><i class="mdi mdi-trash-can"></i></IconButton>
                    </div>
                {:else}
                    <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
                        <IconButton onclickcapture={() => slots.save(index)}><i class="mdi mdi-content-save"></i></IconButton>
                    </div>
                    <div class="col-sm-11 col-10">
                        <div class="col-12">
                            <Textfield bind:value={slot.name} onclickcapture={() => slot.name = ''} onblur={() => {if (slot.name === '') slot.name = `Slot ${index + 1}`}} input$onkeydown={(e) => {if(e.key === 'Enter') slots.save(index)}} class="textbox-mini" variant="standard" />
                        </div>
                    </div>
                {/if}
            </div>
        {/each}
    {/if}
</div>
<div class="row gy-2">
    <div class="col pb-2 d-row align-items-center">{@render footer()}</div>
    <div class="col pb-2">
        <div class="d-row align-items-center justify-end">
            <IconButton onclickcapture={() => page = page > 1 ? page - 1 : PAGES}><i class="mdi mdi-menu-left"></i></IconButton>
            <span class="list-text px-2">Page {page}</span>
            <IconButton onclickcapture={() => page = page < PAGES ? page + 1 : 1}><i class="mdi mdi-menu-right"></i></IconButton>
        </div>
    </div>
</div>

{#snippet about(slot: SaveSlot, width: string)}
    <div class={width}>
        <div class="col-12 pt-1">
            <div>{slot.name}</div>
            <div>{slot.time}</div>
        </div>
    </div>
{/snippet}

<script lang="ts">
    import IconButton from '@smui/icon-button';
    import Textfield from '../custom/textfield/index';
    import { SLOTS, type Slots } from '../store/persist/saves.svelte';
    import type { SaveSlot } from '../store/types';
    import type { Snippet } from 'svelte';

    const PER_PAGE = 9;
    const PAGES = SLOTS / PER_PAGE;

    let { slots, what, load, ask, page = $bindable(), footer, list }: {
        slots: Slots;
        what: 'build' | 'project';
        load: (slot: number | 'auto') => void;
        /** AskDialog's. */
        ask: (text: string, action: () => void) => void;
        page: number;
        footer: Snippet;
        /** Rows to show in place of the slots. */
        list?: Snippet<[number]>;
    } = $props();

    const first = $derived((page - 1) * PER_PAGE);

    export const askLoad = (action: () => void) => ask(`Are you sure you want to load this ${what}?<br>Any unsaved changes will be lost.`, action);
</script>
