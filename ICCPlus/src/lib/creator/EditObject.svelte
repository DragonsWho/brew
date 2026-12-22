
<div data-place-choice={lab('floating-tools') ? index : undefined} class={objectWidthClass()}>
    <div bind:clientWidth={width} class="container-fluid gx-0 position-relative">
        {#if !isReady}
            <div use:mountLater={() => isReady = true} style="height: 651px;"></div>
        {:else}
        {#if row.isEditModeOn || choice.isEditModeOn}
            <div class="choice-active-button">
                <IconButton disabled={row.infoRow || (choice.isActive ? choice.selectOnce || choice.forcedActivated : choice.isNotSelectable)} onclickcapture={toggleActive} size="button">
                    <Icon class="mdi {choice.isActive ? 'mdi-checkbox-outline' : 'mdi-checkbox-blank-outline'}" />
                </IconButton>
            </div>
        {/if}
        {#if app.useChoiceEditBtn && !row.isEditModeOn && choice.isEditModeOn}
            <div class="choice-edit-button__edit-mode">
                <IconButton onclickcapture={() => delete choice.isEditModeOn} size="button"><i class="mdi mdi-wrench"></i></IconButton>
            </div>
        {/if}
        <Card class="mx-1 my-2">
            <CardContent class="p-0">
                <div class="toolbar justify-space-around">
                    {#if lab('floating-tools') && row.isEditModeOn && !isSearch && !isBackpack}
                        <MoveHandle kind="choice" number={index + 1} />
                    {/if}
                    {#each choiceToolbarButtons as choiceButton, i (choiceButton.text)}
                        <Wrapper text={choiceButton.text} innerClass={i === 0 || i === 4 ? 'choice-arrow' : ''}>
                            <IconButton disabled={choice.isActive && (i === 1 || i === 3)} onclickcapture={choiceButton.action} oncontextmenu={choiceButton.contextAction}><i class={choiceButton.icon}></i></IconButton>
                        </Wrapper>
                    {/each}
                    {#if lab('insert-choice') && row.isEditModeOn && !isSearch && !isBackpack}
                        <button type="button" class="insert-choice" title="Insert choice after this card"
                            aria-label="Insert choice after this card" onclick={() => {
                                addChoice(row, index + 1);
                                if (lab('floating-tools')) showPlacement(app.rows.indexOf(row), index + 1);
                            }}>
                            <i class="mdi mdi-plus" aria-hidden="true"></i>
                        </button>
                    {/if}
                </div>
                {#if row.isWeightedRandom}
                    <div class="col-12">
                        <Textfield bind:value={() => choice.randomWeight ?? 100, (e) => choice.randomWeight = e} label="Random Weight" variant="filled" type="number" />
                    </div>
                {/if}
                <div class="py-3 px-5 col-12">
                    <ImageButton image={!app.hideImages && choice.image} pick={() => pickImage(choice, 'image')} size="max-height: 175px;" />
                </div>                    
                <div class="row g-1 px-2 py-2">
                    <div class="col-12">
                        {#if app.useTextEditor}
                            {#if lab('quiet-tools')}<div class="studio-label">Choice Title</div>{/if}
                            <Tiptap data={choice} dataProp="title" label="Choice Title" />
                        {:else}
                            <Textfield bind:value={choice.title} label="Choice Title" variant="filled" />
                        {/if}
                    </div>
                </div>
                <div class="row gx-1 px-2 pb-3">
                    <div class="col-12">
                        {#if app.useTextEditor}
                            {#if lab('quiet-tools')}<div class="studio-label">Choice Text</div>{/if}
                            <Tiptap data={choice} dataProp="text" textarea={true} label="Choice Text" />
                        {:else}
                            <Textfield textarea bind:value={choice.text} label="Choice Text" variant="filled" input$rows={5} />
                        {/if}
                    </div>
                </div>
                {#if lab('simple-fields')}
                <button type="button" class="studio-advanced" aria-expanded={advanced} onclick={() => advanced = !advanced}>
                    <i class="mdi {advanced ? 'mdi-chevron-up' : 'mdi-chevron-down'}"></i>
                    Advanced · choice ID & layout
                </button>
            {/if}
                {#if !simple}
                <div class="row g-1 px-2 pb-2">
                    <div class={app.hideChoiceDT ? 'col-12' : col6}>
                        <Textfield bind:value={choice.id} onfocus={() => choiceId = choice.id} onchange={() => { commitChoiceId(choice, row, choiceId); choiceId = choice.id; }} label="Choice Id" variant="filled" disabled={choice.isActive} />
                    </div>
                    {#if !app.hideChoiceDT}
                        <div class={col6}>
                            <Textfield bind:value={() => choice.debugTitle ?? '', (e) => choice.debugTitle = e} label="Debug Title" variant="filled" />
                        </div>
                    {/if}
                </div>
                <div class="row g-1 px-2 pb-2">
                    <div class={col6}>
                        <Select bind:value={choice.template} label="Template" variant="filled" alwaysFloat={true}>
                            {#each templates as template (template.text)}
                                <Option value={template.value}>{template.text}</Option>
                            {/each}
                        </Select>
                    </div>
                    <div class={col6}>
                        <Select bind:value={choice.objectWidth} label="Choices Per Row" variant="filled" alwaysFloat={true}>
                            {#each objectWidths as objectWidth (objectWidth.text)}
                                <Option value={objectWidth.value}>{objectWidth.text}</Option>
                            {/each}
                        </Select>
                    </div>
                </div>
                {/if}
                <div class="toolbar justify-space-around">
                    {#each choiceBottomToolbarButtons as choiceButton}
                        {#if lab('choice-toolbar-labels')}
                            <div class="lab-icon-cap">
                                <Wrapper text={choiceButton.text}>
                                    <IconButton disabled={choice.isActive && choiceButton.icon !== 'mdi mdi-comment-plus'} onclickcapture={choiceButton.action} oncontextmenu={choiceButton.contextAction}><i class={choiceButton.icon}></i></IconButton>
                                </Wrapper>
                                <span>{labChoiceLabels[choiceButton.icon]}</span>
                            </div>
                        {:else}
                        <Wrapper text={choiceButton.text}>
                            <IconButton disabled={choice.isActive && choiceButton.icon !== 'mdi mdi-comment-plus'} onclickcapture={choiceButton.action} oncontextmenu={choiceButton.contextAction}><i class={choiceButton.icon}></i></IconButton>
                        </Wrapper>
                        {/if}
                    {/each}
                    {#if app.useDesignGroupBtn}
                        <Wrapper text="L: Add to Design Group<br>R: Context Menu">
                            <IconButton disabled={choice.isActive} onclickcapture={() => joinGroup(choice, 'objectDesignGroups')} oncontextmenu={(e: MouseEvent) => dGroupContext(e, choice)}><i class="mdi mdi-pencil"></i></IconButton>
                        </Wrapper>
                    {/if}
                </div>
                <Accordion>
                <ListPanel title="Scores" items={choice.scores} spaced remove={(i) => removeScore(choice, i)} isLocked={() => choice.isActive}>
                    {#snippet entry(score, i)}<EditScore {score} data={choice} num={i} />{/snippet}
                </ListPanel>
                <ListPanel title="Addons" items={choice.addons} spaced remove={(i) => removeAddon(choice, i)} isLocked={(addon) => !!addon.isActive}>
                    {#snippet top()}
                        <Wrapper text="Applies only when the choice image template is left or right." innerClass="mt-3 p-0">
                            <Toggle of={choice} key="useSeperateAddon" class="col-12 p-0" clear>Use Seperate Layout</Toggle>
                        </Wrapper>
                        <div class="col-12 p-0 mt-0">
                            <Select bind:value={choice.addonJustify} label="Addon Justify" variant="filled">
                                {#each justifies as justify (justify)}
                                    <Option value={justify}>{justify}</Option>
                                {/each}
                            </Select>
                        </div>
                    {/snippet}
                    {#snippet entry(addon, index)}<EditAddon {row} {choice} {addon} {index} {isBackpack} />{/snippet}
                </ListPanel>
                <ListPanel title="Requirements" items={choice.requireds} remove={(i) => choice.requireds.splice(i, 1)} isLocked={() => choice.isActive}
                    entryClass={(req) => `${req.requireds?.length > 0 || req.type === 'or' ? 'col-12' : reqCol} p-2`}>
                    {#snippet entry(required, i)}<EditRequired {required} data={choice} index={i} />{/snippet}
                </ListPanel>
                <ListPanel title="Groups" items={choice.groups} remove={(i) => leaveGroup(choice, 'groups', i)} isLocked={() => choice.isActive} entryClass="col-12 p-0 pb-2">
                    {#snippet entry(_, index)}<EditGroup choice={choice} {index} />{/snippet}
                </ListPanel>
                {#if app.useDesignGroupBtn}
                    <ListPanel title="Design Groups" items={choice.objectDesignGroups} remove={(i) => leaveGroup(choice, 'objectDesignGroups', i)} entryClass="col-12 p-0 pb-2">
                        {#snippet entry(_, index)}<EditGroup {choice} {index} kind="objectDesignGroups" />{/snippet}
                    </ListPanel>
                {/if}
                <Panel class="bordered-panel" variant="unelevated">
                    <Header class="p-0">
                        Functions:
                    </Header>
                    <AcdContent class="p-0">
                        <Functions {choice} {col6} {isBackpack} {templates} {toggleAutoActive} {hasAddons} />
                    </AcdContent>
                </Panel>
                </Accordion>
            </CardContent>
        </Card>
        {/if}
    </div>
</div>

<script lang="ts">
    import ImageButton from './ImageButton.svelte';
    import { pickImage } from '$lib/store/editor/ui-misc';
    import Toggle from '$core/shared/Toggle.svelte';
    import { showPlacement } from './lab/placement-motion';
    let advanced = $state(false);
    const simple = $derived(lab('simple-fields') && !advanced);
    import { lab } from './lab/flags.svelte';
    import Functions from './Object/Functions.svelte';
    import Accordion, { Panel, Header, Content as AcdContent} from '$lib/custom/accordion';
    import Card, { Content as CardContent } from '@smui/card';
    import IconButton, { Icon } from '@smui/icon-button';
    import EditAddon from './Object/EditAddon.svelte';
    import EditGroup from './Object/EditGroup.svelte';
    import EditRequired from './Object/EditRequired.svelte';
    import { mayMount, mountLater } from './mount-later';
    import ListPanel from './Object/ListPanel.svelte';
    import EditScore from './Object/EditScore.svelte';
    import Select, { Option } from '$core/custom/select/index';
    import Textfield from '$core/custom/textfield/index';
    import Tiptap from '$lib/store/Tiptap.svelte';
    import { Wrapper } from '$core/custom/tooltip/index';
	import type { Choice, ChoiceOptions, Row } from '$core/store/types';
	import { app, choiceMap, objectWidths, tmpActivatedMap, winWidth } from '$core/store/state/app.svelte';
	import { choiceTemplates as templates } from './options';
	import { shownAddons } from '$core/shared/shown-addons';
	import { responsiveColClass } from '$core/store/layout/columns';
	import { dlgVariables } from '$core/store/state/ui.svelte';
	import { selectObject, deselectObject, selectedOneMore, selectedOneLess } from '$core/store/engine/select';
    import MoveHandle from './lab/MoveHandle.svelte';
    import { addChoice } from '../store/editor/rows';
    import { addScore, commitChoiceId, insertChoice, joinGroup, leaveGroup, removeAddon, removeChoice, removeScore } from '$lib/store/editor/objects';
    import { choiceContext, scoreContext, addonContext, requiredContext, groupContext, dGroupContext } from '$lib/store/editor/clipboard';
    
    const { row, choice, index, bCreatorMode, isBackpack, mainDiv, isSearch = false }: { row: Row, choice: Choice, index: number, bCreatorMode: boolean, isBackpack?: boolean, mainDiv?: HTMLDivElement, isSearch?: boolean } = $props();
    const choiceToolbarButtons = [{
        action: () => { moveChoiceLeft() },
        text: 'Move Left',
        icon: 'mdi mdi-chevron-left'
    }, {
        action: () => { deleteObject() },
        text: 'Delete Choice',
        icon: 'mdi mdi-delete-forever'
    }, {
        action: () => { dlgVariables.currentDialog = 'appObjectSettings'; dlgVariables.row = row; dlgVariables.choice = choice; },
        text: 'Choice Settings',
        icon: 'mdi mdi-cog'
    }, {
        action: () => {
            cloneObject();
            if (lab('floating-tools') && !isSearch && !isBackpack) showPlacement(app.rows.indexOf(row), index + 1);
        },
        contextAction: (e: MouseEvent) => { choiceContext(e, row, choice) },
        text: 'L: Clone Choice<br>R: Context Menu',
        icon: 'mdi mdi-content-copy'
    }, {
        action: () => { moveChoiceRight() },
        text: 'Move Right',
        icon: 'mdi mdi-chevron-right'
    }];
    // Lab 'choice-toolbar-labels': a word under each icon of the choice toolbar.
    const labChoiceLabels: Record<string, string> = {
        'mdi mdi-numeric-9-plus-box': 'Points',
        'mdi mdi-comment-plus': 'Addon',
        'mdi mdi-key-plus': 'Requirement',
        'mdi mdi-group': 'Group',
    };
    const choiceBottomToolbarButtons = [{
        action: () => { addScore(choice) },
        contextAction: (e: MouseEvent) => { scoreContext(e, choice) },
        text: 'L: Create Score<br>R: Context Menu',
        icon: 'mdi mdi-numeric-9-plus-box'
    }, {
        action: () => { createNewAddon() },
        contextAction: (e: MouseEvent) => { addonContext(e, row, choice) },
        text: 'L: Create Addon<br>R: Context Menu',
        icon: 'mdi mdi-comment-plus'
    }, {
        action: () => { dlgVariables.currentDialog = 'appRequirement'; dlgVariables.data = choice; dlgVariables.isWord = false; },
        contextAction: (e: MouseEvent) => { requiredContext(e, choice) },
        text: 'L: Create Requirement<br>R: Context Menu',
        icon: 'mdi mdi-key-plus'
    }, {
        action: () => { joinGroup(choice, 'groups') },
        contextAction: (e: MouseEvent) => { groupContext(e, choice) },
        text: 'L: Add to Group<br>R: Context Menu',
        icon: 'mdi mdi-group'
    }];
    const justifies = ['start', 'center', 'end', 'space-around', 'space-between', 'fill'];

    // svelte-ignore state_referenced_locally
    const options: ChoiceOptions = {linkedObjects: [], mainDiv: mainDiv, bCreatorMode: bCreatorMode, isBackpack: isBackpack, isOverDlg: false, isOverImg: false};
    const hasAddons = $derived(!!shownAddons(row, choice, true));

    let isReady = $state(mayMount());
    let width = $state(0);
    let choiceId = '';

    const col6 = $derived(width > 278 ? 'col-6' : 'col-12');
    const reqCol = $derived(width > 600 ? 'col-6' : 'col-12');

    $effect(() => {
        if (mainDiv) options.mainDiv = mainDiv;
        if (isBackpack) options.isBackpack = isBackpack;
    });

    function createNewAddon() {
        if (typeof choice.addons === 'undefined') choice.addons = [];
        if (!choice.addonJustify) choice.addonJustify = app.defaultAddonJustify;
        if (!choice.useSeperateAddon) choice.useSeperateAddon = app.defaultUseSeperateAddon;
        choice.addons.push({
            id: '',
            title: app.defaultAddonTitle,
            text: app.defaultAddonText,
            template: app.defaultAddonTemplate,
            addonWidth: app.defaultAddonWidth,
            image: '',
            requireds: [],
            parentId: choice.id,
            ...(app.defaultUseShowAddon && { showAddon: true }),
            ...(app.defaultUseHideAddon && { hideAddon: true })
        });
    }

    const cloneObject = () => insertChoice(row, choice, index + 1);

    function deleteObject() {
        // A result row shows choices of other rows.
        const remove = () => removeChoice(choiceMap.get(choice.id)?.row ?? row, choice.index);
        if (!app.checkDeleteObject) {
            remove();
            return;
        }
        dlgVariables.currentDialog = 'dlgCommon';
        dlgVariables.row = row;
        dlgVariables.context = 'Are you sure you want to delete this choice?<br>Be sure to deselect this choice before delete.';
        dlgVariables.title = '';
        dlgVariables.cFunc = (e: CustomEvent) => {
            if (e.detail.action === 'accept') remove();
        };
    }

    function moveChoiceLeft() {
        if (index > 0) {
            [row.objects[index - 1], row.objects[index]] = [row.objects[index], row.objects[index - 1]];
            row.objects[index - 1].index -= 1;
            row.objects[index].index += 1;
        }
    }

    function moveChoiceRight() {
        if (index < row.objects.length - 1) {
            [row.objects[index], row.objects[index + 1]] = [row.objects[index + 1], row.objects[index]];
            row.objects[index].index -= 1;
            row.objects[index + 1].index += 1;
        }
    }

    function objectWidthClass() {
        if (isSearch) return 'col-sm-6 col-12';
        const objectWidth = row.overrideWidth ? row.objectWidth : (choice.objectWidth || row.objectWidth);
        return responsiveColClass(objectWidth, row.preserveWidth, $winWidth);
    }

    function toggleAutoActive() {
        if (choice.isAutoActive) {
            delete choice.isNotSelectable;
            delete choice.selectOnce;
            delete choice.isImageUpload;
            delete choice.notDeselectedByClean;
            delete choice.activateAfterReset;
            delete choice.isSelectDelayed;
            delete choice.selectDelayTime;
            if (!choice.isActive) {
                selectObject(choice, row, options);
                if (choice.isActive) choice.forcedActivated = true;
            }
            if (!choice.isActive) tmpActivatedMap.set(choice.id, {multiple: 0});
        } else {
            const newOptions = {...options};

            newOptions.isOverDlg = true;
            newOptions.linkedObjects = [];
            delete choice.isAutoActive;
            delete choice.forcedActivated;
            tmpActivatedMap.delete(choice.id);
            if (choice.isActive) deselectObject(choice, row, newOptions);
        }
    }

    async function toggleActive() {
        if (row.infoRow) return;
        if (choice.isActive) {
            if (choice.isSelectableMultiple && choice.isMultipleUseVariable) {
                const mul = choice.multipleUseVariable;

                for (let i = 0; i < Math.abs(mul); i++) {
                    if (mul > 0) {
                        await selectedOneLess(choice, row, options);
                    } else if (mul < 0) {
                        await selectedOneMore(choice, row, options);
                    }
                }
            } else if (!choice.selectOnce && !choice.forcedActivated) {
                deselectObject(choice, row, options);
            }
        } else if (!choice.isNotSelectable) {
            if (choice.isSelectableMultiple && choice.isMultipleUseVariable) {
                selectedOneMore(choice, row, options);
            } else {
                selectObject(choice, row, options);
            }
        }
    }
</script>
