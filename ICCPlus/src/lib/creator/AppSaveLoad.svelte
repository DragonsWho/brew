<Dialog
    bind:open
    surface$style="width: 700px; max-width: calc(100vw - 32px);"
    onSMUIDialogClosed={beforeClosed}
    id="dialog"
>
        <Title class="text-left dialog-title" tabindex={0} autofocus>
            Save/Load Project
        </Title>
        <Content class="pt-3">
            {#if compatSource.value || lab('open-from-cafe')}<OpenFromCafe />{/if}
            {#if lab('saveload-sections')}
                <h6 class="lab-sl-title">Save slots in this browser <span class="lab-sl-hint">– quick saves, only on this computer</span></h6>
            {/if}
            <SlotList slots={projectSlots} what="project" {load} ask={(text, action) => asker.ask(text, action)} bind:page>
                {#snippet footer()}
                    <Button onclickcapture={() => currentDialog = 'appProjectStats'} >
                        <Label>Project Stats</Label>
                    </Button>
                {/snippet}
            </SlotList>
            {#if lab('saveload-sections')}
                <h6 class="lab-sl-title">Project file <span class="lab-sl-hint">– keep it, share it, open it again here or in any ICC+</span></h6>
                <div class="row gy-2 pb-2">
                    <div class="col-sm-6 col-12">
                        <Button onclickcapture={saveToDisk} variant="raised"><i class="mdi mdi-download mdc-button__icon"></i><Label>Save to Disk</Label></Button>
                    </div>
                    <div class="col-sm-6 col-12">
                        <input type="file" accept=".json, .zip" bind:this={fileInput} bind:files={valueTypeFiles} onchange={() => loadFromDisk(valueTypeFiles)} style="display: none;">
                        <Button onclickcapture={() => fileInput.click()} variant="raised"><i class="mdi mdi-upload mdc-button__icon"></i><Label>Load from Disk</Label></Button>
                    </div>
                    <div class="col-12">
                        <Button onclickcapture={() => exportZip()} variant="raised"><i class="mdi mdi-folder-arrow-down mdc-button__icon"></i><Label>Save with separate images (.zip)</Label></Button>
                        <div class="lab-sl-hint pt-1">project.json + an images folder: a lighter file than images packed inside.</div>
                    </div>
                </div>
                <h6 class="lab-sl-title">Publish <span class="lab-sl-hint">– a ready-to-play page with the viewer</span></h6>
                <div class="row gy-2 pt-1">
                    <div class="col-sm-6 col-12">
                        <Button onclickcapture={() => currentDialog = 'appViewerConfig'} variant="raised"><i class="mdi mdi-cog mdc-button__icon"></i><Label>Page settings</Label></Button>
                        <div class="lab-sl-hint pt-1">Tab title, icon, loading screen.</div>
                    </div>
                    <div class="col-sm-6 col-12">
                        <Button onclickcapture={() => exportWithViewer()} variant="raised"><i class="mdi mdi-web mdc-button__icon"></i><Label>Export Playable Web Package</Label></Button>
                        <div class="lab-sl-hint pt-1">A .zip to upload to cyoa.cafe or any static host.</div>
                    </div>
                </div>
            {:else}
            <div class="row gy-2 pb-2">
                <div class="col-sm-6 col-12">
                    <Button onclickcapture={saveToDisk} variant="raised" >
                        <i class="mdi mdi-download mdc-button__icon"></i>
                        <Label>Save to Disk</Label>
                    </Button>
                </div>
                <div class="col-sm-6 col-12">
                    <input type="file" accept=".json, .zip" bind:this={fileInput} bind:files={valueTypeFiles} onchange={() => loadFromDisk(valueTypeFiles)} style="display: none;">
                    <Button onclickcapture={() => fileInput.click()} variant="raised">
                        <i class="mdi mdi-upload mdc-button__icon"></i>
                        <Label>Load from Disk</Label>
                    </Button>
                </div>
                <div class="col-12">
                    <Button onclickcapture={() => exportZip()} variant="raised" >
                        <i class="mdi mdi-folder-arrow-down mdc-button__icon"></i>
                        <Label>Export Project with Separate Images</Label>
                    </Button>
                </div>
            </div>
            <div class="row gy-2 pt-2">
                <div class="px-4">
                    Includes Viewer
                </div>
                <div class="col-sm-10 col-12">
                    <Button onclickcapture={() => exportWithViewer()} variant="raised" >
                        <i class="mdi mdi-web mdc-button__icon"></i>
                        <Label>Export Playable Web Package</Label>
                    </Button>
                </div>
                <div class="col-sm-2 col-12">
                    <Button onclickcapture={() => currentDialog = 'appViewerConfig'} variant="raised" >
                        <i class="mdi mdi-cog"></i>
                    </Button>
                </div>
            </div>
            {/if}
        </Content>
        <Actions>
            <Button action="close">
                <Label class="dialog-actions--btn">Close</Label>
            </Button>
        </Actions>
</Dialog>
<AskDialog bind:this={asker} />
{#if currentDialog === 'appProjectStats'}
    <AppProjectStats open={currentDialog === 'appProjectStats'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appViewerConfig'}
    <AppViewerConfig open={currentDialog === 'appViewerConfig'} onclose={() => (currentDialog = 'none')} />
{/if}

<script lang="ts">
    import { compatSource, resumeCompat } from '$lib/compat/session.svelte';
    import { exportWithViewer, exportZip, saveToDisk } from '../store/editor/download';
    import { lab } from './lab/flags.svelte';
    import AppProjectStats from './AppProjectStats.svelte';
    import Button, { Label } from '@smui/button';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import AskDialog from '$core/shared/AskDialog.svelte';
    import SlotList from '$core/shared/SlotList.svelte';
    import { projectSlots } from '../store/editor/project-slots';
	import { lastPages } from '$core/store/state/app.svelte';
	import { snackbarVariables } from '$core/store/state/ui.svelte';
	import { removeNulls, AppSchema } from '$core/store/format/schema';
	import OpenFromCafe from './lab/OpenFromCafe.svelte';
	import { initializeApp } from '$core/store/format/load';
    import { loadFromDisk } from '$lib/store/editor/import-export';
    import AppViewerConfig from './AppViewerConfig.svelte';

    let { open, onclose }: { open: boolean; onclose: () => void } = $props();

    let currentDialog = $state<'none' | 'appProjectStats' | 'appViewerConfig'>('none');
    let asker: AskDialog;
    let page = $state(lastPages.pSave);

    let valueTypeFiles: FileList | null = $state(null);
    let fileInput: HTMLInputElement;

    function beforeClosed() {
        lastPages.pSave = page;
        onclose();
    }

    async function load(slot: number | 'auto') {
        try {
            const saved = await projectSlots.load(slot);
            if (saved.compat) await resumeCompat(saved.app, saved.compat);
            else await initializeApp(AppSchema.parse(removeNulls(saved.app)));
            snackbarVariables.labelText = 'Data loaded successfully.';
        } catch (error) {
            snackbarVariables.labelText = 'Failed to load data.';
            console.error(error);
        }
        snackbarVariables.isOpen = true;
    }
</script>
<style>
    .lab-sl-title { margin: 14px 0 6px; font-weight: 600; }
    .lab-sl-hint { font-weight: 400; opacity: .7; font-size: 13px; }
</style>
