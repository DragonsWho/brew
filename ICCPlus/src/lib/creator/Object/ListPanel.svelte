<!-- A list of a choice or an addon that folds: "Scores: 2", each entry with a Delete button under it. Not there while it is empty. -->
{#if items && items.length > 0}
    <Panel class="bordered-panel{open ? ' on-top' : ''}" bind:open variant="unelevated" conditionalRender={true}>
        <Header class="p-0">
            {title}: {items.length}
        </Header>
        <AcdContent style="overflow:visible">
            {#if open}
            <div class="row{spaced ? ' gy-4' : ''}">
                {@render top?.()}
                {#each items as item, i (typeof item === 'object' ? item : i)}
                    <div class={typeof entryClass === 'string' ? entryClass : entryClass(item)}>
                        {@render entry(item, i)}
                        <Button onclickcapture={() => remove(i)} class="w-100 mt-1" variant="raised" disabled={isLocked?.(item)}>
                            <Label>Delete</Label>
                        </Button>
                    </div>
                {/each}
            </div>
            {/if}
        </AcdContent>
    </Panel>
{/if}

<script lang="ts" generics="T">
    import type { Snippet } from 'svelte';
    import Button, { Label } from '@smui/button';
    import { Panel, Header, Content as AcdContent } from '$lib/custom/accordion';

    let { title, items, entry, remove, isLocked, top, spaced = false, entryClass = 'col-12 p-0' }: {
        title: string;
        items: T[] | undefined;
        entry: Snippet<[T, number]>;
        remove: (index: number) => void;
        /** No deleting while the choice is selected: its points would never come back. */
        isLocked?: (item: T) => boolean;
        /** Above the entries. */
        top?: Snippet;
        spaced?: boolean;
        entryClass?: string | ((item: T) => string);
    } = $props();

    let open = $state(false);
</script>
