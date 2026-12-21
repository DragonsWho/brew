<!-- The "Functions" of a choice or of a selectable addon: four panels, one set of forms for both. -->
{#if lab('functions-filter') || lab('functions-common-first')}
    <div class="lab-fn-bar" bind:this={bar}>
        {#if lab('functions-filter')}
            <input class="lab-fn-filter" placeholder="Find an option (e.g. deselect, hide, random)" bind:value={query} oninput={() => { if (query) open = open.map(() => true); }} />
        {/if}
        {#if lab('functions-common-first')}
            <button type="button" class="lab-fn-more" onclick={() => (showAll = !showAll)}>
                {showAll ? 'Show common options only' : `Showing common options – show all${hidden ? ` (${hidden} more)` : ''}`}
            </button>
        {/if}
    </div>
{/if}
<Accordion class="p-0">
    {#each [isAddon ? 'This Addon' : 'This Choice', 'Other Choices', 'Effects', 'Miscellaneous'] as name, i (i)}
        <Panel class="bordered-panel{i > 0 && open[i] ? ' on-top' : ''}" bind:open={open[i]} variant="unelevated" conditionalRender={true}>
            <Header class="p-0">
                - {name}
                {#snippet icon()}
                    <IconButton toggle pressed={open[i]} size="mini">
                        <Icon class="mdi mdi-chevron-up" on></Icon>
                        <Icon class="mdi mdi-chevron-down"></Icon>
                    </IconButton>
                {/snippet}
            </Header>
            <Content style="overflow:visible">
                {#if open[i]}
                    {#if i === 0}
                        <FnThis choice={target} {isAddon} {toggleAutoActive} {hasAddons} />
                    {:else if i === 1}
                        <FnOther choice={target} {isAddon} {col6} {isBackpack} {templates} />
                    {:else if i === 2}
                        <FnEffects choice={target} {isAddon} {isBackpack} />
                    {:else}
                        <FnMisc choice={target} />
                    {/if}
                {/if}
            </Content>
        </Panel>
    {/each}
</Accordion>

<script lang="ts">
    import Accordion, { Panel, Header, Content } from '$lib/custom/accordion';
    import IconButton, { Icon } from '@smui/icon-button';
    import FnEffects from './FnEffects.svelte';
    import FnMisc from './FnMisc.svelte';
    import FnOther from './FnOther.svelte';
    import FnThis from './FnThis.svelte';
    import { lab } from '../lab/flags.svelte';
    import { COMMON_ADDON_OPTIONS, COMMON_CHOICE_OPTIONS } from '../lab/common-options';
    import { watchFnVisibility } from '../lab/fn-visibility';
    import type { Choice, SelectableAddon } from '$core/store/types';

    let { choice, isAddon = false, col6, isBackpack = false, templates, toggleAutoActive, hasAddons = false }: {
        choice: Choice | SelectableAddon;
        isAddon?: boolean;
        col6: string;
        isBackpack?: boolean;
        templates: { text: string; value: number }[];
        /** Only a choice can be selected by itself. */
        toggleAutoActive?: () => void;
        hasAddons?: boolean;
    } = $props();

    // Both have the same functions; the forms show the few that only one of them has by `isAddon`.
    const target = $derived(choice as Choice);
    let open = $state([false, false, false, false]);

    // Lab 'functions-filter' / 'functions-common-first': show or hide the controls (display only).
    let bar = $state<HTMLElement>();
    let query = $state('');
    let showAll = $state(false);
    let hidden = $state(0);
    $effect(() => {
        const root = bar?.parentElement;
        if (!root) return;
        return watchFnVisibility(root, { query, commonOnly: lab('functions-common-first') && !showAll, common: isAddon ? COMMON_ADDON_OPTIONS : COMMON_CHOICE_OPTIONS, onHidden: (n) => (hidden = n) });
    });
</script>
