<Dialog
    bind:open
    escapeKeyAction={currentDialog === 'none' ? 'close' : ''}
    surface$style="width: 1200px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
>
    <Title class="text-left dialog-title" tabindex={0} autofocus>
        Features
    </Title>
    <Content>
        {#if lab('features-grouped')}
            {#if lab('studio')}
                <input class="lab-fn-filter" type="search" aria-label="Search features" placeholder="Find a feature, e.g. points, style or sound" bind:value={query} />
            {/if}
            {#each visibleGroups as g (g.title)}
                <h6 class="lab-feature-group">{g.title}</h6>
                <div class="row p-2 pt-0">
                    {#each g.items as it (it.name)}
                        {@const f = featureMenuComponent.find((x) => x.name === it.name)}
                        {#if f}
                            <div class="col-sm-6 col-12 d-flex align-items-center gap-3 py-1">
                                <Button onclickcapture={f.action} variant="raised" style="min-width: 200px">
                                    <Label>{it.label}</Label>
                                </Button>
                                <span class="lab-feature-hint">{it.hint}</span>
                            </div>
                        {/if}
                    {/each}
                </div>
            {:else}
                <p>No features found. Try a different name or description.</p>
            {/each}
        {:else}
        <div class="row p-2">
            {#each featureMenuComponent as _undefined, i}
                <div class="col-sm-6 col-12 d-column justify-space-between py-2">
                    <p class="mb-3">{featureMenuComponent[i].text}</p>
                    <Button onclickcapture={featureMenuComponent[i].action} variant="raised" >
                        <Label>{featureMenuComponent[i].name}</Label>
                    </Button>
                </div>
            {/each}
        </div>
        {/if}
    </Content>
    <Actions>
        <Button action="close">
            <Label class="dialog-actions--btn">Close</Label>
        </Button>
    </Actions>
</Dialog>
{#if currentDialog === 'appPoints'}
    <AppCategories open={currentDialog === 'appPoints'} onclose={() => (currentDialog = 'none')} type='point' />
{:else if currentDialog === 'appVariables'}
    <AppCategories open={currentDialog === 'appVariables'} onclose={() => (currentDialog = 'none')} type='variable' />
{:else if currentDialog === 'appGroups'}
    <AppCategories open={currentDialog === 'appGroups'} onclose={() => (currentDialog = 'none')} type='group' />
{:else if currentDialog === 'appBackpack'}
    <AppBackpack open={currentDialog === 'appBackpack'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appTemplates'}
    <AppTemplates open={currentDialog === 'appTemplates'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appDefaults'}
    <AppDefaults open={currentDialog === 'appDefaults'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appSymbols'}
    <AppSymbols open={currentDialog === 'appSymbols'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appWords'}
    <AppCategories open={currentDialog === 'appWords'} onclose={() => (currentDialog = 'none')} type='word' />
{:else if currentDialog === 'appIdSearch'}
    <AppIdSearch open={currentDialog === 'appIdSearch'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appDesignGroups'}
    <AppCategories open={currentDialog === 'appDesignGroups'} onclose={() => (currentDialog = 'none')} type='designGroup' />
{:else if currentDialog === 'appGlobalRequirements'}
    <AppCategories open={currentDialog === 'appGlobalRequirements'} onclose={() => (currentDialog = 'none')} type='globalReq' />
{:else if currentDialog === 'appSoundEffects'}
    <AppSoundEffects open={currentDialog === 'appSoundEffects'} onclose={() => (currentDialog = 'none')} />
{/if}

<script lang="ts">
    import AppCategories from './Features/AppCategories.svelte';
    import AppBackpack from './Features/AppBackpack.svelte';
    import AppTemplates from './Features/AppTemplates.svelte';
    import AppDefaults from './Features/AppDefaults.svelte';
    import AppSymbols from './Features/AppSymbols.svelte';
    import AppSoundEffects from './Features/AppSoundEffects.svelte';
    import AppIdSearch from './Features/AppIdSearch.svelte';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import Button, { Label } from '@smui/button';
    import { lab } from './lab/flags.svelte';

    // Lab 'features-grouped': same entries, grouped by purpose and ordered by how many games use them
    // (2.x corpus: points 93%, groups 63%, words 24%, variables 10%, design groups 7%, global reqs 4%).
    const featureGroups = [
        { title: 'Points and logic', items: [
            { name: 'Manage Points', label: 'Points', hint: 'Currencies the player spends or earns (most CYOAs have one).' },
            { name: 'Manage Groups', label: 'Groups', hint: 'Named sets of choices/rows, used by requirements and result rows.' },
            { name: 'Words', label: 'Words', hint: 'Text that changes with choices or player input.' },
            { name: 'Manage Variables', label: 'Variables', hint: 'On/off switches set by button rows, usable in requirements.' },
            { name: 'Manage Global Requirements', label: 'Shared requirements', hint: 'One requirement reused by many choices.' },
        ] },
        { title: 'Look', items: [
            { name: 'Style Template', label: 'Style templates', hint: 'Start from a ready-made look.' },
            { name: 'Manage Design Groups', label: 'Design groups', hint: 'Give a set of rows/choices their own look.' },
        ] },
        { title: 'For the player', items: [
            { name: 'Manage Backpack and Choice Import', label: 'Backpack and import', hint: 'Summary of picked choices; import a build code.' },
            { name: 'Manage Sound Effects', label: 'Sound effects', hint: 'Short sounds on select/deselect (keep files under 100 KB).' },
        ] },
        { title: 'Project tools', items: [
            { name: 'Manage Defaults', label: 'Defaults for new items', hint: 'Text and layout new rows/choices start with.' },
            { name: 'ID / Name List', label: 'ID list', hint: 'All choice ids with their titles.' },
            { name: 'Symbols and Image Compression', label: 'Symbols, image compression', hint: 'Special characters; shrink all images.' },
        ] },
    ];

    let query = $state('');
    const visibleGroups = $derived.by(() => {
        const term = query.trim().toLowerCase();
        if (!lab('studio') || !term) return featureGroups;
        return featureGroups.map(group => ({
            ...group,
            items: group.items.filter(item =>
                [group.title, item.name, item.label, item.hint].join(' ').toLowerCase().includes(term))
        })).filter(group => group.items.length);
    });

    let { open, onclose }: { open: boolean; onclose: () => void } = $props();
    const featureMenuComponent = [{
        action: () => { currentDialog = 'appPoints' },
        name: 'Manage Points',
        text: 'Point systems can be created and used to handle the player\'s ability to buy things and to keep a record of selected choices in a group or row.'
    }, {
        action: () => { currentDialog = 'appVariables' },
        name: 'Manage Variables',
        text: 'Variables can currently only be used by adding them to buttons, which in turn can activate and deactivate them, and the variable-id can be used in requirements.'
    }, {
        action: () => { currentDialog = 'appGroups' },
        name: 'Manage Groups',
        text: 'Rows and objects can be added into groups, and rows that show the selected choices can then use a group to decide which choices to show.'
    }, {
        action: () => { currentDialog = 'appBackpack' },
        name: 'Manage Backpack and Choice Import',
        text: 'The backpack is where rows can show which choices have been selected can be placed, and the import is where selected choices can be imported.'
    }, {
        action: () => { currentDialog = 'appDefaults' },
        name: 'Manage Defaults',
        text: 'In defaults, you can write in default text that you want the choices and rows to be filled with when created.'
    }, {
        action: () => { currentDialog = 'appTemplates' },
        name: 'Style Template',
        text: 'In styles, you can find the premade design-templates, that either can be used as-is or to create a new design from.'
    }, {
        action: () => { currentDialog = 'appWords' },
        name: 'Words',
        text: 'Words can be changed when a choice is presssed, or in textfields by the player, and be placed around in the text.'
    }, {
        action: () => { currentDialog = 'appSymbols' },
        name: 'Symbols and Image Compression',
        text: 'Symbols will show off some of the alt-codes that can be used in your project where you can place text. This is also where you can compress all the images in your project.'
    }, {
        action: () => { currentDialog = 'appIdSearch' },
        name: 'ID / Name List',
        text: 'Will show you a list of ID\'s and the names of the choices they belong to.'
    }, {
        action: () => { currentDialog = 'appDesignGroups' },
        name: 'Manage Design Groups',
        text: 'In Design Groups, you can manage Private Styling in a granular way.'
    }, {
        action: () => { currentDialog = 'appGlobalRequirements' },
        name: 'Manage Global Requirements',
        text: 'In Global Requirements, You can define requirements that are common to multiple choices.'
    }, {
        action: () => { currentDialog = 'appSoundEffects' },
        name: 'Manage Sound Effects',
        text: 'You can set short sound effects. Keep each file under 100 KB to avoid performance issues.'
    }];
    let currentDialog = $state<'none' | 'appPoints' | 'appVariables' | 'appGroups' | 'appBackpack' | 'appTemplates' | 'appDefaults' | 'appSymbols' | 'appWords' | 'appIdSearch' | 'appDesignGroups' | 'appGlobalRequirements' | 'appSoundEffects'>('none');

</script>
<style>
    .lab-feature-group { margin: 12px 8px 4px; font-weight: 600; opacity: .8; }
    .lab-feature-hint { opacity: .75; font-size: 14px; }
</style>
