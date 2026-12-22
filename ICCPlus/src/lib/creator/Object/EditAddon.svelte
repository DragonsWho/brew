<div bind:clientWidth={width}>
    <div class="d-row justify-space-between overflow-auto title--text">
        <Wrapper text="Move Up">
            <IconButton onclickcapture={moveAddonUp}><i class="mdi mdi-chevron-up"></i></IconButton>
        </Wrapper>
        <div class="d-flex">
            {#if addon.isSelectable}
                <Wrapper text="L: Create Score<br>R: Context Menu">
                    <IconButton onclickcapture={() => addScore(addon as SelectableAddon)} oncontextmenu={(e) => scoreContext(e, addon)}><i class="mdi mdi-numeric-9-plus-box"></i></IconButton>
                </Wrapper>
            {/if}
            <Wrapper text="L: Create Requirement<br>R: Context Menu">
                <IconButton onclickcapture={() => {dlgVariables.data = addon; dlgVariables.currentDialog = 'appRequirement'; dlgVariables.isWord = false;}} oncontextmenu={(e) => requiredContext(e, addon)}><i class="mdi mdi-key-plus"></i></IconButton>
            </Wrapper>
            {#if addon.isSelectable}
                <Wrapper text="L: Add to Group<br>R: Context Menu">
                    <IconButton onclickcapture={() => joinGroup(addon as SelectableAddon, 'groups')} oncontextmenu={(e) => groupContext(e, addon)}><i class="mdi mdi-group"></i></IconButton>
                </Wrapper>
            {/if}
            <Wrapper text="Copy Addon">
                <IconButton disabled={addon.isActive} onclickcapture={() => copyAddon(addon)}><i class="mdi mdi-clipboard-outline"></i></IconButton>
            </Wrapper>
        </div>
        <Wrapper text="Move Down">
            <IconButton onclickcapture={moveAddonDown}><i class="mdi mdi-chevron-down"></i></IconButton>
        </Wrapper>
    </div>
    <div class="py-3 px-5 col-12">
        <ImageButton image={!app.hideImages && addon.image} pick={() => pickImage(addon, 'image')} size="max-height: 175px;" />
    </div>
    <div class="row gx-3">
        <Toggle of={addon} key="showAddon" class="col-12" clear>Always show this addon</Toggle>
        <Toggle of={addon} key="hideAddon" class="col-12" clear>Hide unless this choice is selected</Toggle>
        {#if choice.showScoreInAddon || choice.showReqInAddon}
            <Toggle of={addon} key="skipIndex" class="col-12" clear>Skip displaying choice score / requirement</Toggle>
        {/if}
        <Wrapper text="Selectable Addons are always shown below other Addons.">
            <FormField class="col-12">
                <Checkbox disabled={addon.isActive} bind:checked={() => addon.isSelectable ?? false, (e) => addon.isSelectable = e} onchange={toggleSelectable} />
                {#snippet label()}
                    This addon is selectable
                {/snippet}
            </FormField>
        </Wrapper>
        <div class="col-12">
            <div class="row g-1">
                {#if addon.isSelectable}
                    <div class="col-12">
                        <Textfield bind:value={addon.id} onfocus={() => addonId = addon.id} onchange={() => { commitChoiceId(addon as SelectableAddon, row, addonId); addonId = addon.id; }} label="Addon Id" variant="filled" disabled={addon.isActive} />
                    </div>
                {/if}
                <div class={col6}>
                    <Select bind:value={addon.template} label="Template" variant="filled" alwaysFloat={true}>
                        {#each templates as template (template.text)}
                            <Option value={template.value}>{template.text}</Option>
                        {/each}
                    </Select>
                </div>
                <div class={col6}>
                    <Select bind:value={addon.addonWidth} label="Addons per row" variant="filled">
                        {#each addonWidths as addonWidth (addonWidth.text)}
                            <Option value={addonWidth.value}>{addonWidth.text}</Option>
                        {/each}
                    </Select>
                </div>
            </div>
            <div class="py-2 col-12">
                {#if app.useTextEditor}
                    <Tiptap data={addon} dataProp="title" label="Addon Title" />
                {:else}
                    <Textfield bind:value={addon.title} label="Addon Title" variant="filled" />
                {/if}
            </div>
            <div class="pb-3 col-12">
                {#if app.useTextEditor}
                    <Tiptap data={addon} dataProp="text" textarea={true} label="Addon Text" />
                {:else}
                    <Textfield textarea bind:value={addon.text} label="Addon Text" variant="filled" input$rows={5} />
                {/if}
            </div>
        </div>
    </div>
    <Accordion>
        {#if addon.isSelectable}
            <ListPanel title="Scores" items={addon.scores} spaced remove={(i) => removeScore(addon, i)} isLocked={() => addon.isActive}>
                {#snippet entry(score, i)}<EditScore {score} data={addon} num={i} />{/snippet}
            </ListPanel>
        {/if}
            <ListPanel title="Requirements" items={addon.requireds} remove={(i) => addon.requireds.splice(i, 1)} isLocked={() => addon.isActive}
                entryClass={(req) => `${req.requireds?.length > 0 || req.type === 'or' ? 'col-12' : reqCol} p-2`}>
                {#snippet entry(required, i)}<EditRequired {required} data={addon} index={i} />{/snippet}
            </ListPanel>
        {#if addon.isSelectable}
            <ListPanel title="Groups" items={addon.groups} remove={(i) => leaveGroup(addon, 'groups', i)} isLocked={() => addon.isActive} entryClass="col-12 p-0 pb-2">
                {#snippet entry(_, index)}<EditGroup choice={addon} {index} />{/snippet}
            </ListPanel>
        {/if}
        {#if addon.isSelectable}
            <Panel class="bordered-panel" variant="unelevated">
                <Header class="p-0">
                    Functions:
                </Header>
                <AcdContent class="p-0">
                    <Functions choice={addon} isAddon {col6} {isBackpack} {templates} />
                </AcdContent>
            </Panel>
        {/if}
    </Accordion>
</div>

<script lang="ts">
    import ImageButton from '../ImageButton.svelte';
    import { pickImage } from '$lib/store/editor/ui-misc';
    import Toggle from '$core/shared/Toggle.svelte';
    import Functions from './Functions.svelte';
    import Accordion, { Panel, Header, Content as AcdContent} from '$lib/custom/accordion';
    import Checkbox from '@smui/checkbox';
    import FormField from '@smui/form-field';
    import IconButton from '@smui/icon-button';
    import EditRequired from './EditRequired.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import Textfield from '$core/custom/textfield/Textfield.svelte';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, choiceMap } from '$core/store/state/app.svelte';
    import { addonWidths, choiceTemplates as templates } from '../options';
    import { dlgVariables } from '$core/store/state/ui.svelte';
    import { generateId } from '$core/store/text/labels';
    import { selectableAddonItems } from '$core/store/state/styling-defaults';
    import { addScore, commitChoiceId, forget, joinGroup, leaveGroup, removeScore } from '$lib/store/editor/objects';
    import { copyAddon, scoreContext, requiredContext, groupContext } from '$lib/store/editor/clipboard';
    import type { Choice, Row, Addon, SelectableAddon } from '$core/store/types';
    import Tiptap from '$lib/store/Tiptap.svelte';
    import EditScore from './EditScore.svelte';
    import EditGroup from './EditGroup.svelte';
    import ListPanel from './ListPanel.svelte';

    let { row, choice, addon, index, isBackpack = false }: { row: Row; choice: Choice; addon: Addon | SelectableAddon; index?: number; isBackpack?: boolean; } = $props();

    let addonId = '';
    let width = $state(0);
    const col6 = $derived(width > 278 ? 'col-6' : 'col-12');
    const reqCol = $derived(width > 600 ? 'col-6' : 'col-12');

    function moveAddonUp() {
        if (typeof choice !== 'undefined' && typeof index !== 'undefined' && index > 0) {
            choice.addons.splice(index - 1, 2, choice.addons[index], choice.addons[index - 1]);
        }
    }

    function moveAddonDown() {
        if (typeof choice !== 'undefined' && typeof index !== 'undefined' && index < choice.addons.length - 1) {
            choice.addons.splice(index, 2, choice.addons[index + 1], choice.addons[index]);
        }
    }

    function toggleSelectable() {
        if (addon.isSelectable) {
            const idx = choice.addons.indexOf(addon);
            addon.id = generateId(0, app.objectIdLength, 'addon');
            addon.scores = [];
            
            choiceMap.set(addon.id, {choice: choice.addons[idx] as SelectableAddon, row: row});
        } else {
            forget(addon as Addon as SelectableAddon);
            for (let i = 0; i < selectableAddonItems.length; i++) {
                const item = selectableAddonItems[i];
                delete addon[item];
            }

            addon.id = '';
            if (!choice.addons.some((a) => a.isSelectable)) delete choice.deselectWhenNoAddon;
        }
    }
</script>
