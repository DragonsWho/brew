<Dialog
    bind:open
    escapeKeyAction={dlgVariables.currentDialog === 'none' ? 'close' : ''}
    surface$style="width: 1920px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={onclose}
>
    <Content id="backpackDialog">
        <Card class="no-shadow">
            <CardContent>
                <div bind:clientWidth={width} class="container-fluid p-0">
                    <div class="row gx-0">
                        <div class="col-12 py-3">
                            <div class="col-xl-3 col-sm-6 col-12">
                                <Button onclickcapture={() => createNewRow(-1, app.backpack)} variant="raised">
                                    <Label>Add New Backpack Row</Label>
                                </Button>
                            </div>
                        </div>
                    </div>
                    <div bind:this={mainDiv} class="row gx-0">
                        {#if !app.useToolbarBtn}
                            <div class="p-2 col-12">
                                <button type="button" class="create-box col-12" style="min-height: 100px; font-size: 40px;" onclickcapture={() => createNewRow(0, app.backpack)} aria-label="Create New Row">
                                    <i class="mdi mdi-plus-thick"></i>
                                </button>
                            </div>
                        {/if}
                        {#each app.backpack as row, i}
                            <div class={row.width ? 'col-6': 'col-12'}>
                                <div class="p-2 col-12">
                                    <Card>
                                        <CardContent class="toolbar toolbar--row justify-space-between px-3 py-2">
                                                <div class="toolbar__title">{(row.debugTitle ?? '') + row.title}</div>
                                                <div class="d-row">
                                                    <Wrapper text={row.isEditModeOn ? 'Preview' : 'Edit Row'}>
                                                        <IconButton class={row.isEditModeOn ? 'mdi mdi-arrow-left' : 'mdi mdi-wrench'} onclickcapture={() => row.isEditModeOn = !row.isEditModeOn} />
                                                    </Wrapper>
                                                    {#if app.useToolbarBtn}
                                                        <Wrapper text="Insert Row Above">
                                                            <IconButton class="mdi mdi-folder-arrow-up" onclickcapture={() => createNewRow(i, app.backpack)} />
                                                        </Wrapper>
                                                    {/if}
                                                    <Wrapper text="Delete Row">
                                                        <IconButton class="mdi mdi-delete-forever" onclickcapture={() => deleteRow(row, i, app.backpack)} />
                                                    </Wrapper>
                                                    <Wrapper text="Clone Row">
                                                        <IconButton class="mdi mdi-content-copy" onclickcapture={() => cloneRow(row, i, app.backpack)} />
                                                    </Wrapper>
                                                    <Wrapper text="Move Row Up">
                                                        <IconButton class="mdi mdi-chevron-up" onclickcapture={() => moveRowUp(i, app.backpack)} />
                                                    </Wrapper>
                                                    <Wrapper text="Move Row Down">
                                                        <IconButton class="mdi mdi-chevron-down" onclickcapture={() => moveRowDown(i, app.backpack)} />
                                                    </Wrapper>
                                                </div>
                                        </CardContent>
                                    </Card>
                                </div>
                                <AppRow row={row} bCreatorMode={true} windowWidth={width} isBackpack={true} mainDiv={mainDiv} />
                                {#if !app.useToolbarBtn}
                                    <div class="p-2 col-12">
                                        <button type="button" class="create-box col-12" style="min-height: 100px; font-size: 40px;" onclickcapture={() => createNewRow(i + 1, app.backpack)} aria-label="Create New Row">
                                            <i class="mdi mdi-plus-thick"></i>
                                        </button>
                                    </div>
                                {/if}
                            </div>
                        {/each}
                    </div>
                </div>
            </CardContent>
        </Card>
    </Content>
    <Actions>
        <Button action="close">
            <Label class="dialog-actions--btn">Close</Label>
        </Button>
    </Actions>
</Dialog>
<script lang="ts">
    import Button, { Label } from '@smui/button';
    import Card, { Content as CardContent } from '@smui/card';
    import Dialog, { Content, Actions } from '@smui/dialog';
    import IconButton from '@smui/icon-button';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app } from '$core/store/state/app.svelte';
    import { dlgVariables } from '$core/store/state/ui.svelte';
    import { cloneRow, createNewRow, deleteRow, moveRowDown, moveRowUp } from '$lib/store/editor/rows';
    import AppRow from '../AppRow.svelte';
    
    let { open, onclose }: { open: boolean; onclose: () => void } = $props();
    let width = $state(0);
    let mainDiv = $state<HTMLDivElement>();
</script>