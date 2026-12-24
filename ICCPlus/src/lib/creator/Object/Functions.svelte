<!-- The "Functions" of a choice or of a selectable addon: four panels, one set of forms for both. -->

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
</script>
