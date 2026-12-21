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
            <div class="container-fluid pb-2 mb-2" style="border: 1px solid">
                {#if autoSaveSlot.stored}
                    <div class="row gx-0" style="border-bottom: 1px solid">
                            <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
                                <IconButton onclickcapture={() => {confirmDialog.action = () => loadAutoSave(); confirmDialog.context = "Are you sure you want to load this project?<br>Any unsaved changes will be lost."; currentDialog = "dlgCommon";}}><i class="mdi mdi-alpha-a-box-outline"></i></IconButton>
                            </div>
                            <div class="col-sm-11 col-10">
                                <div class="col-12 pt-1">
                                    <div>{autoSaveSlot.name}</div>
                                    <div>{autoSaveSlot.time}</div>
                                </div>
                            </div>
                    </div>
                {/if}
                {#each slots as slot, i}
                    {#if slot.stored}
                        <div class="row gx-0" style="border-bottom: 1px solid">
                            <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
                                <IconButton onclickcapture={() => {confirmDialog.action = () => loadApp(pageNum + i); confirmDialog.context = "Are you sure you want to load this project?<br>Any unsaved changes will be lost."; currentDialog = "dlgCommon";}}><i class="mdi mdi-play"></i></IconButton>
                            </div>
                            <div class="col-sm-10 col-8">
                                <div class="col-12 pt-1">
                                    <div>{slot.name}</div>
                                    <div>{slot.time}</div>
                                </div>
                            </div>
                            <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
                                <IconButton onclickcapture={() => {confirmDialog.action = () => removeSave(pageNum + i); confirmDialog.context = "Are you sure you want to delete this project?<br>This action cannot be undone."; currentDialog = "dlgCommon";}}><i class="mdi mdi-trash-can"></i></IconButton>
                            </div>
                        </div>
                    {:else}
                        <div class="row gx-0" style="border-bottom: 1px solid">
                            <div class="col-sm-1 col-2 d-flex align-items-center justify-center">
                                <IconButton onclickcapture={() => saveApp(pageNum + i)}><i class="mdi mdi-content-save"></i></IconButton>
                            </div>
                            <div class="col-sm-11 col-10">
                                <div class="col-12">
                                    <Textfield bind:value={slot.name} onclickcapture={() => slot.name = ''} onblur={() => {if (slot.name === '') slot.name = `Slot ${pageNum + i + 1}`}} input$onkeydown={(e) => {if(e.key === 'Enter') saveApp(pageNum + i)}} class="textbox-mini" variant="standard" />
                                </div>
                            </div>
                        </div>
                    {/if}
                {/each}
            </div>
            <div class="row gy-2">
                <div class="col pb-2 d-row align-items-center">
                    <Button onclickcapture={() => currentDialog = 'appProjectStats'} >
                        <Label>Project Stats</Label>
                    </Button>
                </div>
                <div class="col pb-2">
                    <div class="d-row align-items-center justify-end">
                        <IconButton onclickcapture={() => currentPage > 1 ? currentPage -= 1 : currentPage = 11}><i class="mdi mdi-menu-left"></i></IconButton>
                        <span class="list-text px-2">Page {currentPage}</span>
                        <IconButton onclickcapture={() => currentPage < 11 ? currentPage += 1 : currentPage = 1}><i class="mdi mdi-menu-right"></i></IconButton>
                    </div>
                </div>
            </div>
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
{#if currentDialog === 'dlgCommon'}
    <DlgCommon open={currentDialog === 'dlgCommon'} onclose={() => (currentDialog = 'none')} title={confirmDialog.title} context={confirmDialog.context} closeHandler={(e) => {
        if (e.detail.action === 'accept') {
            confirmDialog.action();
        }
    }}/>
{:else if currentDialog === 'appProjectStats'}
    <AppProjectStats open={currentDialog === 'appProjectStats'} onclose={() => (currentDialog = 'none')} />
{:else if currentDialog === 'appViewerConfig'}
    <AppViewerConfig open={currentDialog === 'appViewerConfig'} onclose={() => (currentDialog = 'none')} />
{/if}

<script lang="ts">
    import { exportCopy } from '$lib/compat/paths';
    import { compatSlot, compatSource, engineName, projectForSlot, projectToSave, resumeCompat } from '$lib/compat/session.svelte';
    import { ownViewerPackage } from '$lib/compat/open-link';
    import { saveToDisk } from '../store/editor/download';
    import { lab } from './lab/flags.svelte';
    import AppProjectStats from './AppProjectStats.svelte';
    import beautify from 'js-beautify';
    import Button, { Label } from '@smui/button';
    import Dialog, { Title, Content, Actions } from '@smui/dialog';
    import DlgCommon from '$core/viewer/DlgCommon.svelte';
    import DOMPurify from 'dompurify';
    import IconButton from '@smui/icon-button'
    import Textfield from '$core/custom/textfield/index';
    import JsZip from 'jszip';
    import type { App, Row } from '$core/store/types';
	import { app, lastPages } from '$core/store/state/app.svelte';
	import { appVersion } from '$core/store/constants';
	import { saveSlots, saveToSlot, deleteSlot, loadFromSlot } from '$core/store/persist/saves.svelte';
	import { snackbarVariables } from '$core/store/state/ui.svelte';
	import { isDataURL, getDataURL, removeNulls, AppSchema } from '$core/store/format/schema';
	import { getTimestamp, getSelectedObjectId } from '$core/store/text/labels';
	import OpenFromCafe from './lab/OpenFromCafe.svelte';
	import { initializeApp } from '$core/store/format/load';
    import { autoSaveSlot } from '$lib/store/editor/state.svelte';
    import { loadFromDisk } from '$lib/store/editor/import-export';
    import AppViewerConfig from './AppViewerConfig.svelte';
    import JSZip from 'jszip';
    import { onMount } from 'svelte';

    let { open, onclose }: { open: boolean; onclose: () => void } = $props();

    const confirmDialog = {
        action: () => {},
        title: 'Warning',
        context: ''
    };
    const slotsPerPage = 9;
    const totalSlots = 99;

    let currentDialog = $state<'none' | 'dlgCommon' | 'appProjectStats' | 'appViewerConfig'>('none');
    let currentPage = $state(1);
    let pageStart = $derived((currentPage - 1) * slotsPerPage);
    let pageEnd = $derived((Math.min(pageStart + slotsPerPage - 1, totalSlots)));
    let slots = $derived(Array.from({ length: pageEnd - pageStart + 1}, (_, i) => saveSlots[pageStart + i]));
    let pageNum = $derived((currentPage - 1) * 9);
    
    let valueTypeFiles: FileList | null = $state(null);
    let fileInput: HTMLInputElement;

    onMount(() => {
        currentPage = lastPages.pSave;
    });

    function beforeClosed() {
        lastPages.pSave = currentPage;
        onclose();
    }

    function addImage(str: string, base64: string, imgMap: Map<string, string>, zip: JsZip) {
        const img = imgMap.get(base64);
        // A compatibility project already has files named like this in the game's folder.
        if (compatSource.value) str = str.replace('images/', 'images/new_');

        if (typeof img !== 'undefined') {
            return img;
        } else {
            imgMap.set(base64, str);
            zip.file(str, getDataURL(base64), { base64: true });
            return str;
        }
    }

    function viewerImgSeparation(zip: JsZip, tempApp: App, imgMap: Map<string, string> = new Map()) {
        if (!tempApp.viewerConfig) return; // an old engine's file
        if (tempApp.viewerConfig.loadingBgImage && isDataURL(tempApp.viewerConfig.loadingBgImage)) {
            const mime = getMime(tempApp.viewerConfig.loadingBgImage);
            const ext = getExt(mime);
            const path = `images/Loading.${ext}`;

            tempApp.viewerConfig.loadingBgImage = addImage(path, tempApp.viewerConfig.loadingBgImage, imgMap, zip);
        }

        if (tempApp.viewerConfig.favicon && isDataURL(tempApp.viewerConfig.favicon)) {
            const mime = getMime(tempApp.viewerConfig.favicon);
            const ext = getExt(mime);
            const path = `images/favi.${ext}`;

            tempApp.viewerConfig.favicon = addImage(path, tempApp.viewerConfig.favicon, imgMap, zip);
        }
    }

    function imageSeparation(zip: JsZip, tempApp: App) {
        const imgMap: Map<string, string> = new Map();
        const stylingKeys = [
            ['backgroundImage', 'Bg'],
            ['rowBackgroundImage', 'RBg'],
            ['objectBackgroundImage', 'OBg'],
            ['addonBackgroundImage', 'ABg'],
            ['rowBorderImage', 'RB'],
            ['objectBorderImage', 'OB'],
            ['addonBorderImage', 'AB']
        ];
        const rowKeys = (p: string) => [
            ['rowBackgroundImage', `${p}_RBg`],
            ['objectBackgroundImage', `${p}_OBg`],
            ['addonBackgroundImage', `${p}_ABg`],
            ['rowBorderImage', `${p}_RB`],
            ['objectBorderImage', `${p}_OB`],
            ['addonBorderImage', `${p}_AB`]
        ];
        const choiceKeys = (p: string) => [
            ['objectBackgroundImage', `${p}_OBg`],
            ['objectBorderImage', `${p}_OB`],
            ['addonBackgroundImage', `${p}_ABg`],
            ['addonBorderImage', `${p}_AB`]
        ];
        // Stores a data URL as images/<name>.<ext> in the zip and returns its path.
        const toZip = (dataURL: string, name: string) => addImage(`images/${name}.${getExt(getMime(dataURL))}`, dataURL, imgMap, zip);
        const separateStyling = (styling: any, keys: string[][]) => {
            for (let j = 0; j < keys.length; j++) {
                const key = keys[j][0];
                const dataURL = styling[key];
                if (dataURL && isDataURL(dataURL)) styling[key] = toZip(dataURL, keys[j][1]);
            }
        };
        // p = name prefix of rows ('R' or 'BR'); _Change images always use 'R' (original behaviour).
        const separateRows = (rows: Row[], p: string) => {
            for (let i = 0; i < rows.length; i++) {
                const row = rows[i];
                if (typeof row.styling !== 'undefined') separateStyling(row.styling, rowKeys(`${p}${i + 1}`));
                if (row.image && isDataURL(row.image)) row.image = toZip(row.image, `${p}${i + 1}`);
                if (typeof row.objects === 'undefined') continue;
                for (let j = 0; j < row.objects.length; j++) {
                    const choice = row.objects[j];
                    const c = `${p}${i + 1}C${j + 1}`;
                    if (typeof choice.styling !== 'undefined') separateStyling(choice.styling, choiceKeys(c));
                    if (choice.image && isDataURL(choice.image)) choice.image = toZip(choice.image, c);
                    if (choice.changeBgImage && choice.bgImage && isDataURL(choice.bgImage)) choice.bgImage = toZip(choice.bgImage, `R${i + 1}C${j + 1}_Change`);
                    if (typeof choice.addons === 'undefined') continue;
                    for (let k = 0; k < choice.addons.length; k++) {
                        const addon = choice.addons[k];
                        if (addon.image && isDataURL(addon.image)) addon.image = toZip(addon.image, `${c}A${k + 1}`);
                        if (addon.changeBgImage && addon.bgImage && isDataURL(addon.bgImage)) addon.bgImage = toZip(addon.bgImage, `R${i + 1}C${j + 1}A${k + 1}_Change`);
                    }
                }
            }
        };

        if (!compatSource.value) tempApp.version = appVersion;

        separateStyling(tempApp.styling, stylingKeys);
        separateRows(tempApp.rows, 'R');
        if (typeof tempApp.backpack !== 'undefined') separateRows(tempApp.backpack, 'BR');
        if (typeof tempApp.rowDesignGroups !== 'undefined') {
            for (let i = 0; i < tempApp.rowDesignGroups.length; i++) {
                const dGroup = tempApp.rowDesignGroups[i];
                if (typeof dGroup.styling !== 'undefined') separateStyling(dGroup.styling, rowKeys(`RD${i + 1}`));
            }
        }
        if (typeof tempApp.objectDesignGroups !== 'undefined') {
            for (let i = 0; i < tempApp.objectDesignGroups.length; i++) {
                const dGroup = tempApp.objectDesignGroups[i];
                if (typeof dGroup.styling !== 'undefined') separateStyling(dGroup.styling, choiceKeys(`OD${i + 1}`));
            }
        }

        viewerImgSeparation(zip, tempApp, imgMap);

        return tempApp;
    }

    function exportZip() {
        try {
            const zip = new JsZip();
            app.activated = getSelectedObjectId().split(',');
            const tempApp: App = compatSource.value ? projectToSave() : removeNulls(exportCopy(app));

            imageSeparation(zip, tempApp);

            const saveData = JSON.stringify(tempApp);
            const blob = new Blob([saveData], { type: 'application/json' });

            zip.file('project.json', blob);
            zip.generateAsync({ type: 'blob' }).then(function (blob) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                const filename = `${app.viewerConfig.title}_${getTimestamp()}.zip`;
                
                a.href = url;
                a.download = filename;
                a.click();

                setTimeout(() => URL.revokeObjectURL(url), 1000);
                snackbarVariables.labelText = `The latest viewer version is ${appVersion}.`;
                snackbarVariables.isOpen = true;
            });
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
        const zip = new JsZip();
        const project = projectToSave();
        const { files, missing } = await ownViewerPackage(src, project);
        for (const [name, blob] of files) zip.file(name, blob);
        imageSeparation(zip, project);
        zip.file('project.json', JSON.stringify(project));
        const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${src.title || 'game'}_${getTimestamp()}.zip`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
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

            app.activated = getSelectedObjectId().split(',');
            const tempApp: App = removeNulls(exportCopy(app));
            const title = tempApp.viewerConfig.title;
            
            if (tempApp.viewerConfig.useSeparateImages) {
                imageSeparation(zip, tempApp);
            } else {
                viewerImgSeparation(zip, tempApp);
            }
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
            zip.generateAsync({ type: 'blob' }).then(function (blob) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                const filename = `${title}_${getTimestamp()}.zip`;
                
                a.href = url;
                a.download = filename;
                a.click();

                setTimeout(() => URL.revokeObjectURL(url), 1000);
            });
        } catch (error) {
            snackbarVariables.labelText = 'Failed to export project.';
            snackbarVariables.isOpen = true;
            console.error(error);
        }
    }

    function getMime(str: string) {
        const match = str.match(/^data:(image\/[^;]+);/);

        return match ? match[1] : str;
    }

    function getExt(str: string) {
        const ext = str.split('/')[1];
        const mt: Record<string, string> = {
            'svg+xml': 'svg',
            'vnd.microsoft.icon': 'ico',
            'x-icon': 'ico'
        };
        return mt[ext] ? mt[ext] : ext;
    }

    async function loadApp(index: number) {
        await loadFromKey(`${location.pathname.replace(/\/index\.html$/, '/')}slot-${index}`);
    }

    async function loadAutoSave() {
        await loadFromKey(`${location.pathname.replace(/\/index\.html$/, '/')}autoSave`);
    }

    async function loadFromKey(key: string) {
        const data = await loadFromSlot(key, 'cyoaStore');
        if (data.compat) {
            await resumeCompat(data.app, data.compat);
            snackbarVariables.labelText = 'Data loaded successfully.';
            snackbarVariables.isOpen = true;
            return;
        }
        const cleanedData = removeNulls(data.app);
        const parsed = AppSchema.safeParse(cleanedData);

        if (parsed.success) {
            initializeApp(parsed.data);
            snackbarVariables.labelText = 'Data loaded successfully.';
            snackbarVariables.isOpen = true;
        } else {
            snackbarVariables.labelText = 'Failed to load data.';
            snackbarVariables.isOpen = true;
            console.error(parsed.error);
        }
    }

    function saveApp(index: number) {
        app.activated = getSelectedObjectId().split(',');
        const tempApp = projectForSlot();
        tempApp.version = appVersion;

        const key = `${location.pathname.replace(/\/index\.html$/, '/')}slot-${index}`;
        const userLocale = navigator.language;
        const now = new Date();
        const formatter = new Intl.DateTimeFormat(userLocale, {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        const currentTimeString = formatter.format(now);
        const slotData = {
            stored: true,
            name: saveSlots[index].name || `Slot-${index + 1}`,
            time: currentTimeString,
            app: tempApp,
            compat: compatSlot()
        }

        saveToSlot(slotData, key, index, 'cyoaStore');
    }

    function removeSave(index: number) {
        const key = `${location.pathname.replace(/\/index\.html$/, '/')}slot-${index}`;

        deleteSlot(key, index, 'cyoaStore');
    }

</script>
<style>
    .lab-sl-title { margin: 14px 0 6px; font-weight: 600; }
    .lab-sl-hint { font-weight: 400; opacity: .7; font-size: 13px; }
</style>
