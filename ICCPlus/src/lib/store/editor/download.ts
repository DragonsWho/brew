import { t } from './words.svelte';
import { app } from '$core/store/state/app.svelte';
import { appVersion } from '$core/store/constants';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import { getTimestamp, getSelectedObjectId } from '$core/store/text/labels';
import { nameIds } from './readable-ids';
import { nameGroups } from './requirements';
import { tidyFonts } from './fonts';
import { saveFile } from '$core/store/util/save-file';
import { removeNulls } from '$core/store/format/schema';
import type { App } from '$core/store/types';
import { ownViewerPackage } from '$lib/compat/open-link';
import { compatSource, engineName, projectToSave } from '$lib/compat/session.svelte';
import beautify from 'js-beautify';
import DOMPurify from 'dompurify';
import JSZip from 'jszip';
import { lighten, type Lightened, type Progress } from './lighten';
import { imagesToZip, NEW_IMAGES } from './zip-images';

/** Before the project leaves the editor: ids from the titles, the sentences on the cards, only the fonts it uses. */
async function tidy() {
    nameIds();
    nameGroups();
    if (!compatSource.value) await tidyFonts();
}

/** The shelf of the author stays at home. */
function forPlayers() {
    const project = projectToSave();
    delete project.editorShelf;
    return project;
}

export async function saveToDisk() {
    try {
        await tidy();
        app.activated = getSelectedObjectId().split(',');
        saveFile(JSON.stringify(projectToSave()), `project_${getTimestamp()}.json`);
        const src = compatSource.value;
        snackbarVariables.labelText = src ? t('Saved for its own engine: {}.', engineName(src)) : t('The latest viewer version is {}.', appVersion);
        snackbarVariables.isOpen = true;
    } catch (e) {
        console.error('Failed to save the file: ', e);
        snackbarVariables.labelText = t('Failed to save the file. Please check the Console tab (F12) for details.');
        snackbarVariables.isOpen = true;
    }
}

/** `isLight`: with lighter copies of the pictures (lighten.ts); the project itself keeps its own. */
type Pictures = { isLight?: boolean; onprogress?: Progress };
export async function exportZip() {
    try {
        const zip = new JSZip();
        await tidy();
        app.activated = getSelectedObjectId().split(',');
        const isOwn = !!compatSource.value;
        const project: App = isOwn ? forPlayers() : removeNulls(forPlayers());
        imagesToZip(zip, project, isOwn ? { folder: NEW_IMAGES } : {});
        zip.file('project.json', JSON.stringify(project));
        saveFile(await zip.generateAsync({ type: 'blob' }), `${app.viewerConfig.title}_${getTimestamp()}.zip`);
        snackbarVariables.labelText = t('The latest viewer version is {}.', appVersion);
        snackbarVariables.isOpen = true;
    } catch (error) {
        snackbarVariables.labelText = t('Failed to export project.');
        snackbarVariables.isOpen = true;
        console.error(error);
    }
}

// A game that keeps its own engine is packed with its own viewer files and media.
async function packWithOwnViewer(src: NonNullable<typeof compatSource.value>): Promise<Packed> {
    snackbarVariables.labelText = t('Collecting the game\'s own files…');
    snackbarVariables.isOpen = true;
    const zip = new JSZip();
    const project = forPlayers();
    const { files, missing } = await ownViewerPackage(src, project);
    for (const [name, blob] of files) zip.file(name, blob);
    imagesToZip(zip, project, { folder: NEW_IMAGES });
    zip.file('project.json', JSON.stringify(project));
    if (missing.length) console.warn('Media missing from the package:', missing);
    return {
        file: await zip.generateAsync({ type: 'blob' }),
        title: src.title || 'game',
        note: missing.length
            ? `Packed with ${engineName(src)}. ${missing.length} images or sounds could not be fetched (list in the console).`
            : `Packed with ${engineName(src)}.`,
    };
}

type Packed = { file: Blob; title: string; note: string };
/** The game as a web page with its viewer: a .zip any host takes. */
export async function packWithViewer({ isLight = false, onprogress }: Pictures = {}): Promise<Packed> {
    if (compatSource.value) return packWithOwnViewer(compatSource.value);
    const viewer = app.viewerConfig.useLocalViewer ? './local_viewer.zip' : './web_viewer.zip';
    // The hosting of cyoa.cafe takes no .zip inside a game: there the file has another name (tools/pack-hosting.mjs).
    let res = await fetch(viewer, { cache: 'no-store' });
    if (!res.ok) res = await fetch(`${viewer}.txt`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to load viewer.');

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

    await tidy();
    app.activated = getSelectedObjectId().split(',');
    const tempApp: App = removeNulls(forPlayers());
    const title = tempApp.viewerConfig.title;
    let light: Lightened | undefined;
    // Without its worker the game still leaves, with the pictures as they are.
    if (isLight) light = await lighten(tempApp, onprogress).catch((error) => void console.warn(error));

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
    const mega = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
    return {
        file: await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 3 } }), title,
        note: light?.count ? `Pictures for the players: ${mega(light.before)} → ${mega(light.after)}.` : '',
    };
}

export async function exportWithViewer(pictures?: Pictures) {
    try {
        const { file, title, note } = await packWithViewer(pictures);
        saveFile(file, `${title}_${getTimestamp()}.zip`);
        if (!note) return;
        snackbarVariables.labelText = note;
        snackbarVariables.isOpen = true;
    } catch (error) {
        snackbarVariables.labelText = t('Failed to export project.');
        snackbarVariables.isOpen = true;
        console.error(error);
    }
}
