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
                        <Button onclickcapture={exportZip} variant="raised"><i class="mdi mdi-folder-arrow-down mdc-button__icon"></i><Label>Save with separate images (.zip)</Label></Button>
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
                        <Button onclickcapture={exportWithViewer} variant="raised"><i class="mdi mdi-web mdc-button__icon"></i><Label>Export Playable Web Package</Label></Button>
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
                    <Button onclickcapture={exportZip} variant="raised" >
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
                    <Button onclickcapture={exportWithViewer} variant="raised" >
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
    import { compatSource, engineName, projectToSave, resumeCompat } from '$lib/compat/session.svelte';
    import { ownViewerPackage } from '$lib/compat/open-link';
    import { saveFile } from '$core/store/util/save-file';
    import { imagesToZip, NEW_IMAGES } from '../store/editor/zip-images';
    import { saveToDisk } from '../store/editor/download';
    import { lab } from './lab/flags.svelte';
    import AppProjectStats from './AppProjectStats.svelte';
    import beautify from 'js-beautify';
    import Button, { Label } from '@smui/button';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import AskDialog from '$core/shared/AskDialog.svelte';
    import SlotList from '$core/shared/SlotList.svelte';
    import { projectSlots } from '../store/editor/project-slots';
    import DOMPurify from 'dompurify';
    import type { App } from '$core/store/types';
	import { app, lastPages } from '$core/store/state/app.svelte';
	import { appVersion } from '$core/store/constants';
	import { snackbarVariables } from '$core/store/state/ui.svelte';
	import { removeNulls, AppSchema } from '$core/store/format/schema';
	import { getTimestamp, getSelectedObjectId } from '$core/store/text/labels';
	import OpenFromCafe from './lab/OpenFromCafe.svelte';
	import { initializeApp } from '$core/store/format/load';
    import { nameIds } from '$lib/store/editor/readable-ids';
    import { nameGroups } from '$lib/store/editor/requirements';
    import { tidyFonts } from '$lib/store/editor/fonts';
    import { loadFromDisk } from '$lib/store/editor/import-export';
    import AppViewerConfig from './AppViewerConfig.svelte';
    import JSZip from 'jszip';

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

    async function exportZip() {
        try {
            const zip = new JSZip();
            nameIds();
            nameGroups();
            if (!compatSource.value) await tidyFonts();
            app.activated = getSelectedObjectId().split(',');
            const isOwn = !!compatSource.value;
            const project: App = isOwn ? projectToSave() : removeNulls(projectToSave());
            imagesToZip(zip, project, isOwn ? { folder: NEW_IMAGES } : {});
            zip.file('project.json', JSON.stringify(project));
            saveFile(await zip.generateAsync({ type: 'blob' }), `${app.viewerConfig.title}_${getTimestamp()}.zip`);
            snackbarVariables.labelText = `The latest viewer version is ${appVersion}.`;
            snackbarVariables.isOpen = true;
        } catch (error) {
            snackbarVariables.labelText = 'Failed to export project.';
            snackbarVariables.isOpen = true;
            console.error(error);
        }
    }

    // A game that keeps its own engine is packed with its own viewer files and media.
    async function exportWithOwnViewer() {
        const src = compatSource.value;
        if (!src) return;
        snackbarVariables.labelText = `Collecting the game's own files…`;
        snackbarVariables.isOpen = true;
        const zip = new JSZip();
        const project = projectToSave();
        const { files, missing } = await ownViewerPackage(src, project);
        for (const [name, blob] of files) zip.file(name, blob);
        imagesToZip(zip, project, { folder: NEW_IMAGES });
        zip.file('project.json', JSON.stringify(project));
        saveFile(await zip.generateAsync({ type: 'blob' }), `${src.title || 'game'}_${getTimestamp()}.zip`);
        if (missing.length) console.warn('Media missing from the package:', missing);
        snackbarVariables.labelText = missing.length
            ? `Packed with ${engineName(src)}. ${missing.length} images or sounds could not be fetched (list in the console).`
            : `Packed with ${engineName(src)}.`;
        snackbarVariables.isOpen = true;
    }

    async function exportWithViewer() {
        try {
            if (compatSource.value) return await exportWithOwnViewer();
            const viewer = app.viewerConfig.useLocalViewer ? './local_viewer.zip' : './web_viewer.zip';
            const res = await fetch(viewer, { cache: 'no-store' });

            if (!res) throw new Error('Failed to load viewer.');
            
            const buffer = await res.arrayBuffer();
            const zip = await JSZip.loadAsync(buffer);
            const index = zip.file('index.html');
            const loading = zip.file('css/loading.css');

            if (!index) throw new Error('Failed to load index.html.');
            if (!loading) throw new Error('Failed to load loading.css.');

            const html = await index.async('string');
            const css = await loading.async('string');
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            const indEl = doc.getElementById('indicator');
            const sizeEl = doc.getElementById('projectSize');

            nameIds();
            nameGroups();
            await tidyFonts();
            app.activated = getSelectedObjectId().split(',');
            const tempApp: App = removeNulls(projectToSave());
            const title = tempApp.viewerConfig.title;
            
            imagesToZip(zip, tempApp, { onlyViewer: !tempApp.viewerConfig.useSeparateImages });
            if (tempApp.viewerConfig.favicon) {
                const favi = doc.createElement('link');
                favi.rel = 'icon';
                favi.href = tempApp.viewerConfig.favicon;
                doc.head.appendChild(favi);
            }
            for (let i = 0; i < tempApp.googleFonts.length; i++) {
                const fontId = tempApp.googleFonts[i].replace(/ /g, '+');

                if (!doc.getElementById(fontId)) {
                    const url = `https://fonts.googleapis.com/css2?family=${fontId}&display=swap`;
                    const link = document.createElement('link');

                    link.id = fontId;
                    link.rel = 'stylesheet';
                    link.href = url;
                    link.crossOrigin = 'anonymous';
                    doc.head.appendChild(link);
                }
            }

            for (let i = 0; i < tempApp.customFonts.length; i++) {
                const url = tempApp.customFonts[i];

                if (!doc.getElementById(url)) {
                    const link = document.createElement('link');
                
                    link.id = url;
                    link.rel = 'stylesheet';
                    link.href = url;
                    link.crossOrigin = 'anonymous';
                    doc.head.appendChild(link);
                }
            }
            
            const saveData = JSON.stringify(tempApp);
            const blob = new Blob([saveData], { type: 'application/json' });
            
            doc.title = title;
            if (sizeEl) {
                sizeEl.textContent = `${blob.size}`;
            }
            if (indEl) {
                indEl.className = tempApp.viewerConfig.loadingType;
                indEl.innerHTML = `<div>${DOMPurify.sanitize(tempApp.viewerConfig.loadingText)}</div>`;
            }
            
            const modHtml = beautify.html(`<!doctype html>\n${doc.documentElement.outerHTML}`);
            const bgImg = tempApp.viewerConfig.loadingBgImage === '' ? 'none' : `url("../${tempApp.viewerConfig.loadingBgImage}")`;
            const root = `:root {
                --bg: ${tempApp.viewerConfig.loadingBgColor};
                --bgImg: ${bgImg};
                --track: ${tempApp.viewerConfig.loadingTrackColor};
                --shadow: ${tempApp.viewerConfig.loadingTextShadow};
                --color: ${tempApp.viewerConfig.loadingTextColor};
                --circle: ${tempApp.viewerConfig.loadingCircleColor};
                --font: ${tempApp.viewerConfig.loadingTextFont};
            }`;
            const newCss = css.replace(/:root\s*\{[\s\S]*?\}/, root);

            zip.file('index.html', modHtml);
            zip.file('css/loading.css', newCss);
            if (tempApp.viewerConfig.useLocalViewer) {
                const jsFile = zip.file('js/app.js');

                if (!jsFile) throw new Error('Failed to load app.js.');

                const oldJs = await jsFile.async('string');
                const newJs = oldJs.replace(/(\n\/\*![\s\S]*?Delete and replace[\s\S]*?\*\/\n)(\{[\s\S]*?\})(\n\/\*! End \*\/)/, (_, p1, p2, p3) => `${p1}${saveData}${p3}`);
                zip.file('js/app.js', newJs);
            } else {
                zip.file('project.json', blob);
            }
            saveFile(await zip.generateAsync({ type: 'blob' }), `${title}_${getTimestamp()}.zip`);
        } catch (error) {
            snackbarVariables.labelText = 'Failed to export project.';
            snackbarVariables.isOpen = true;
            console.error(error);
        }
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
