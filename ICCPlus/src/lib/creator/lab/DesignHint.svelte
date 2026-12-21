<!-- Lab 'design-hints': one plain line on top of each design dialog (classic ICC had one per dialog),
     plus what the title checkbox means when the dialog edits one row/choice/design group. -->
{#if lab('design-hints')}
    <div class="lab-design-hint-line">
        {HINTS[kind] ?? ''}
        {#if data}
            <br /><b>Own look:</b> tick the box in the title to give {target} its own settings here; unticked, it uses the
            project-wide Design.
        {/if}
    </div>
{/if}

<script lang="ts">
    import { lab } from './flags.svelte';

    let { kind, data }: { kind: string; data?: any } = $props();

    const HINTS: Record<string, string> = {
        rowDesign: 'Rows as boxes: spacing inside and around, borders, rounded corners, shadow.',
        rowImage: 'Images at the top of rows: size, spacing, borders.',
        choiceDesign: 'Choice cards: spacing inside and around, borders, rounded corners, shadow.',
        choiceImage: 'Images on choice cards: size, spacing, borders.',
        addonDesign: 'Addons (the small blocks inside a choice): spacing, borders, shadow.',
        addonImage: 'Images inside addons: size, spacing, borders.',
        filter: 'How choices look when selected, and when their requirements are not met yet.',
        background: 'Colours and images behind the page, rows and choices.',
        text: 'Fonts, sizes and colours of titles and texts.',
        multiChoice: 'The +/- counter of choices that can be taken several times.',
        pointbar: 'The bar with the points at the bottom of the page.',
        backpack: 'The backpack: the summary of everything the player picked.',
    };
    // Row has 'objects', a choice has 'scores'; design groups have 'elements'.
    const target = $derived(data?.elements ? 'every row or choice in this design group' : data?.objects ? 'this row (and its choices)' : 'this choice');
</script>

<style>
    .lab-design-hint-line { margin: 8px 16px 4px; padding: 6px 10px; border-left: 3px solid #6b2fb3; background: rgba(107, 47, 179, .07); font-size: 13px; line-height: 1.4; }
</style>
