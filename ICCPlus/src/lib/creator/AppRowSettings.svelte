{#if inline}
    <div class="settings-grid">{@render fields()}</div>
{:else}
<Dialog
    bind:open
    escapeKeyAction={currentDialog === 'none' ? 'close' : ''}
    surface$style="width: 600px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
    style={dialogStyle}
>
    <Title tabindex={0} autofocus>
        Row Settings
    </Title>
    <Content>
        {@render fields()}
    </Content>
    <Actions>
        <Button action="close">
            <Label class="dialog-actions--btn">Close</Label>
        </Button>
    </Actions>
</Dialog>
{/if}
{#snippet fields()}
        <div class="container-fluid">
            <div class="row">
                <div class="col-12 gy-2 pb-4">
                    <div class="col-12">Sort The Choices In The Row</div>
                    <Select bind:value={sortType} label="Sort By..." variant="filled">
                        {#each sorts as sort (sort.text)}
                            <Option value={sort.value}>{sort.text}</Option>
                        {/each}
                    </Select>
                    <div class="col-12 pt-2">
                        <Button onclickcapture={sortObjects} variant="raised">
                            <Label>Sort</Label>
                        </Button>
                    </div>
                </div>
                <div class="col-12 gy-2">
                    <div class="col-12">Copy Choices Into Another Row</div>
                    <Autocomplete
                        options={[...getRows(), ...getBackpackRows()]}
                        getOptionLabel={getRowLabel}
                        bind:value={newRow}
                        label="Copy this row's choices into..."
                        toggle={true}
                        showMenuWithNoInput={true}
                        textfield$variant="filled"
                        class="w-100"
                    />
                    <div class="row gx-4 pt-2 pb-4">
                        <div class="col-sm-6 col-12">
                            <Button onclickcapture={copyObjects} variant="raised">
                                <Label>Copy</Label>
                            </Button>
                        </div>
                        <div class="col-sm-6 col-12">
                            <Button onclickcapture={mergeRow} variant="raised">
                                <Label>Copy and Delete</Label>
                            </Button>
                        </div>
                    </div>
                </div>
                {#if app.styling.objectImgObjectFillIsOn}
                    <div class="col-12 gy-2">
                        <Textfield bind:value={() => row.objectImgObjectFillHeight ?? 0, (e) => row.objectImgObjectFillHeight = e} label="Height of Image Container" type="number" input$min={0} suffix="px" onchange={() => {
                            if (typeof row.objectImgObjectFillHeight !== 'undefined' && row.objectImgObjectFillHeight < 0) {
                                row.objectImgObjectFillHeight = 0;
                            }
                        }} class="w-100"/>
                    </div>
                {/if}
                <div class="col-12 gy-2 pb-5">
                    <div class="col-12">Group Membership</div>
                    <div class="col-12">- This is for displaying in the Result Row. </div>
                    <div class="col-12">- For group-related functions, use Manage Groups feature.</div>
                    <Autocomplete
                        options={getGroups()}
                        bind:value={row.resultGroupId}
                        label={inline ? 'Group for all choices in Result Row' : 'All choices In Row Are Members Of This Group In Result Row'}
                        toggle={true}
                        showMenuWithNoInput={true}
                        textfield$variant="filled"
                        class="w-100"
                    />
                </div>
                <div class="col-12 gy-2">
                    <FormField class="ml-4 mb-2">
                        <Switch bind:checked={() => row.isPrivateStyling ?? false, (e) => {
                            if (e) {
                                row.isPrivateStyling = true;
                                row.styling = {};
                            } else {
                                delete row.isPrivateStyling;
                                delete row.privateFilterIsOn;
                                delete row.privateTextIsOn;
                                delete row.privateObjectImageIsOn;
                                delete row.privateObjectIsOn;
                                delete row.privateRowImageIsOn;
                                delete row.privateRowIsOn;
                                delete row.privateAddonImageIsOn;
                                delete row.privateAddonIsOn;
                                delete row.privateBackgroundIsOn;
                                delete row.privateMultiChoiceIsOn;
                                delete row.styling;
                            }
                        }} color="secondary" class="switch-scale" />
                        {#snippet label()}
                            Use private styling?
                        {/snippet}
                    </FormField>
                    {#if row.isPrivateStyling}
                        <PrivateDesignMenu bind:files={valueTypeFiles} onexport={exportDesign} menu={designMenuComponent} />
                    {/if}
                </div>
            </div>
        </div>
{/snippet}
{#if currentDialog === 'appRowDesign'}
    <AppRowDesign open={currentDialog === 'appRowDesign'} onclose={() => (currentDialog = 'none')} data={row} />
{:else if currentDialog === 'appRowImage'}
    <AppRowImage open={currentDialog === 'appRowImage'} onclose={() => (currentDialog = 'none')} data={row} />
{:else if currentDialog === 'appChoiceDesign'}
    <AppChoiceDesign open={currentDialog === 'appChoiceDesign'} onclose={() => (currentDialog = 'none')} data={row} />
{:else if currentDialog === 'appChoiceImage'}
    <AppChoiceImage open={currentDialog === 'appChoiceImage'} onclose={() => (currentDialog = 'none')} data={row} />
{:else if currentDialog === 'appAddonDesign'}
    <AppAddonDesign open={currentDialog === 'appAddonDesign'} onclose={() => (currentDialog = 'none')} data={row} />
{:else if currentDialog === 'appAddonImage'}
    <AppAddonImage open={currentDialog === 'appAddonImage'} onclose={() => (currentDialog = 'none')} data={row} />
{:else if currentDialog === 'appFilter'}
    <AppFilter open={currentDialog === 'appFilter'} onclose={() => (currentDialog = 'none')} data={row} />
{:else if currentDialog === 'appBackground'}
    <AppBackground open={currentDialog === 'appBackground'} onclose={() => (currentDialog = 'none')} data={row} />
{:else if currentDialog === 'appText'}
    <AppText open={currentDialog === 'appText'} onclose={() => (currentDialog = 'none')} data={row} />
{:else if currentDialog === 'appMultiChoice'}
    <AppMultiChoice open={currentDialog === 'appMultiChoice'} onclose={() => (currentDialog = 'none')} data={row} />
{/if}

<script lang="ts">
    import AppAddonDesign from './Design/AppAddonDesign.svelte';
    import AppAddonImage from './Design/AppAddonImage.svelte';
    import AppBackground from './Design/AppBackground.svelte';
    import AppChoiceDesign from './Design/AppChoiceDesign.svelte';
    import AppChoiceImage from './Design/AppChoiceImage.svelte';
    import AppFilter from './Design/AppFilter.svelte';
    import AppMultiChoice from './Design/AppMultiChoice.svelte';
    import AppRowDesign from './Design/AppRowDesign.svelte';
    import AppRowImage from './Design/AppRowImage.svelte';
    import AppText from './Design/AppText.svelte';
    import Autocomplete from '$core/custom/autocomplete/index';
    import Button, { Label } from '@smui/button';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import FormField from '@smui/form-field';
    import Select, { Option } from '$core/custom/select/index';
    import Switch from '@smui/switch';
    import Textfield from '$core/custom/textfield/index';
    import { app, choiceMap, objectWidths, rowMap } from '$core/store/state/app.svelte';
    import { backpackStyling, pointBarStyling, filterStyling, textStyling, objectImageStyling, rowImageStyling, addonImageStyling, backgroundStyling, objectStyling, rowStyling, addonStyling, multiChoiceStyling } from '$core/store/state/styling-defaults';
    import { generateId } from '$core/store/text/labels';
    import { getGroups, getRows, getBackpackRows } from '$lib/store/editor/id-lists.svelte';
    import { getRowLabel } from '$lib/store/editor/labels';
    import PrivateDesignMenu from './PrivateDesignMenu.svelte';
    import { privateDesignMenu, importDesignFile, exportDesignFile, stripStylingKeys } from './design-io';
    import { resetClonedChoiceState, addCloneToGroups, resetClonedAddon } from './clone-choice';
    import type { Row } from '$core/store/types';
    
    let { open, onclose, row, inline = false }: { inline?: boolean; open: boolean; onclose: () => void; row: Row } = $props();
    const sorts = [{
        text: 'Object Width - Biggest to smallest.',
        value: '1'
    }, {
        text: 'Object Width - Smallest to Biggest.',
        value: '2'
    }, {
        text: 'Text Length - Longest to Shortest.',
        value: '3'
    }, {
        text: 'Text Length - Shortest to Longest.',
        value: '4'
    }];
    const designMenuComponent = privateDesignMenu((d) => { currentDialog = d });
    let currentDialog = $state<'none' | 'appRowDesign' | 'appRowImage' | 'appChoiceDesign' | 'appChoiceImage' | 'appAddonDesign' | 'appAddonImage' | 'appFilter' | 'appBackground' | 'appText' | 'appMultiChoice'>('none');
    let sortType = $state('1');
    let newRow = $state('');
    let valueTypeFiles: FileList | null = $state(null);
    let dialogStyle = $derived.by(() => {
        const styles: string[] = [];

        styles.push('transition:opacity 0.1s;');
        if (currentDialog !== 'none') {
            styles.push('opacity: 0;');
        }
        
        return styles.join(' ');
    });

    $effect(() => {
        importDesignFile(valueTypeFiles, (styling) => {
            removeInvalidStyles(styling);
            row.styling = styling;
            checkPrivateDesign(styling);
        });
    });

    function removeInvalidStyles(data: any) {
        stripStylingKeys(data, [pointBarStyling, backpackStyling], ['bgColorIsOn', 'backgroundColor', 'isBackgroundRepeat', 'isBackgroundFitIn', 'backgroundImage']);
    }

    function checkPrivateDesign(data: any) {
        row.privateFilterIsOn = Object.keys(filterStyling).some(key => key in data);
        row.privateTextIsOn = Object.keys(textStyling).some(key => key in data);
        row.privateObjectImageIsOn = Object.keys(objectImageStyling).some(key => key in data);
        row.privateRowImageIsOn = Object.keys(rowImageStyling).some(key => key in data);
        row.privateAddonImageIsOn = Object.keys(addonImageStyling).some(key => key in data);
        row.privateBackgroundIsOn = Object.keys(backgroundStyling).some(key => key in data);
        row.privateObjectIsOn = Object.keys(objectStyling).some(key => key in data);
        row.privateRowIsOn = Object.keys(rowStyling).some(key => key in data);
        row.privateAddonIsOn = Object.keys(addonStyling).some(key => key in data);
        row.privateMultiChoiceIsOn = Object.keys(multiChoiceStyling).some(key => key in data);
    }

    function exportDesign() {
        exportDesignFile(row.styling);
    }

    function sortObjects() {
        const widthIndexMap = new Map(objectWidths.map((item, index) => [item.value, index]));
        const fallbackIndex = objectWidths.length;

        if (sortType === '1') {
            row.objects.sort((a, b) => {
                const aIndex = widthIndexMap.get(a.objectWidth) ?? fallbackIndex;
                const bIndex = widthIndexMap.get(b.objectWidth) ?? fallbackIndex;
                
                return bIndex - aIndex;
            });
        } else if (sortType === '2') {
            row.objects.sort((a, b) => {
                const aIndex = widthIndexMap.get(a.objectWidth) ?? fallbackIndex;
                const bIndex = widthIndexMap.get(b.objectWidth) ?? fallbackIndex;
                
                return aIndex - bIndex;
            });
        } else if (sortType === '3') {
            row.objects.sort((a, b) => {
                const aLength = a.text.length;
                const bLength = b.text.length;

                return aLength > bLength ? -1 : aLength < bLength ? 1 : 0;
            });
        } else if (sortType === '4') {
            row.objects.sort((a, b) => {
                const aLength = a.text.length;
                const bLength = b.text.length;

                return aLength < bLength ? -1 : aLength > bLength ? 1 : 0;
            });
        }

        for (let i = 0; i < row.objects.length; i++) {
            row.objects[i].index = i;
        }
    }

    function mergeRow() {
        if (newRow !== '') {
            const nRow = rowMap.get(newRow);

            if (typeof nRow !== 'undefined') {
                const length = nRow.objects.length;

                nRow.objects.push(...row.objects);
                row.objects.splice(0);

                for (let i = length; i < nRow.objects.length; i++) {
                    const oChoice = nRow.objects[i];

                    oChoice.index = i;
                    choiceMap.set(oChoice.id, {choice: oChoice, row: nRow});
                }
            }
        }
    }

    function copyObjects() {
        if (newRow !== '') {
            const nRow = rowMap.get(newRow);

            if (typeof nRow !== 'undefined') {
                for (let i = 0; i < row.objects.length; i++) {
                    const clone = JSON.parse(JSON.stringify(row.objects[i]));

                    clone.id = generateId(0, app.objectIdLength, 'choice');
                    clone.index = nRow.objects.length;
                    resetClonedChoiceState(clone);

                    nRow.objects.push(clone);
                    choiceMap.set(clone.id, {choice: clone, row: nRow});

                    addCloneToGroups(clone);
                }
            }
        }
    }
</script>
<style>
    .settings-grid { padding:0 24px 16px; text-align:left; font:14px/1.4 system-ui; }
    .settings-grid > div > .row { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr)); gap:12px; }
    .settings-grid > div > .row > div { min-width:0; padding:12px !important; background:#80838b14; border-radius:7px; }
    .settings-grid > div > .row > div:last-child { grid-column:1/-1; }
</style>
