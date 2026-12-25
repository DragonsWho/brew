import { forgetPlay } from '../engine/play-state';
import { appHooks } from '../state/app-hooks';
import { defaultApp, activatedMap, pointTypeMap, rowMap, choiceMap, groupMap, globalReqMap, wordMap, variableMap, rowDesignMap, objectDesignMap, mdObjects, scoreSet, sfxMap, app } from '../state/app.svelte';
import { appVersion } from '../constants';
import { restoreSettings } from '../persist/reader-settings';
import { musicPlayer, bgmVariables, bgmPlayer, stopTimer } from '../media/bgm.svelte';
import { buildSlots } from '../persist/saves.svelte';
import { rt } from '../state/runtime';
import { applyCustomCSS } from '../styling/styling';
import { audioBuffers, loadSfx } from '../media/sfx';
import { cleanActivated, takeAtStart } from '../engine/activation';
import { loadActivated } from '../engine/load-build';
import { rememberRest } from '../engine/exact-build';
import { normaliseProject } from './normalise';
import { withSameIds } from '../text/labels';
import { buildMaps } from './index-maps';

// Editor: several projects per session, so drop the previous one's media and selections first.
async function resetEditorSession(tempApp: any) {
    if (appHooks.profile === 'editor') {
        musicPlayer.set(null);
        audioBuffers.clear();
        rt.audioContext = null;
        rt.initPromise = null;
        await cleanActivated(false);
        if (typeof tempApp.useTextEditor === 'undefined') tempApp.useTextEditor = false;
    }
}

// Empty every lookup map before the new project is indexed.
function clearMaps() {
    activatedMap.clear();
    pointTypeMap.clear();
    rowMap.clear();
    choiceMap.clear();
    groupMap.clear();
    globalReqMap.clear();
    wordMap.clear();
    variableMap.clear();
    rowDesignMap.clear();
    objectDesignMap.clear();
    mdObjects.splice(0);
    scoreSet.clear();
}

// Editor: clear the previous project's sfx, music state and font links.
function resetEditorState() {
    if (appHooks.profile === 'editor') {
        appHooks.onProjectReset?.();
        sfxMap.clear();

        stopTimer('bgmTitleInterval');
        stopTimer('bgmPlayInterval');
        stopTimer('bgmFadeInterval');
        stopTimer('bgmFadeTimer');

        bgmVariables.isBgmInit = 0;
        bgmVariables.bgmIsPlaying = false;
        bgmVariables.bgmTitle = 'No Audio Title';
        bgmVariables.curBgmTime = 0;
        bgmVariables.curBgmLength = 0;
        bgmVariables.isSeeking = false;
        bgmVariables.lastFadeTime = 0;
        bgmVariables.isFadingOut = false;
        bgmVariables.bgmObjectId = '';

        bgmPlayer.update(p => {
            p?.destroy();
            return null;
        });

        if (typeof app.googleFonts !== 'undefined') {
            for (let i = 0; i < app.googleFonts.length; i++) {
                const fontId = app.googleFonts[i].replace(/ /g, '+');
                const link = document.getElementById(fontId);

                if (link) {
                    link.remove();
                }
            }
        }

        if (typeof app.customFonts !== 'undefined') {
            for (let i = 0; i < app.customFonts.length; i++) {
                const url = app.customFonts[i];
                const link = document.getElementById(url);

                if (link) {
                    link.remove();
                }
            }
        }
    }
}

// app = defaults, then every key of the (normalised) file on top.
function applyToApp(tempApp: any) {
    const defaultKeys = Object.keys(defaultApp);
    for (let i = 0; i < defaultKeys.length; i++) {
        const key = defaultKeys[i];

        app[key] = defaultApp[key];
    }
    // What only the previous project had (its custom CSS, for one).
    for (const key of Object.keys(app)) if (!(key in defaultApp) && !(key in tempApp)) delete app[key];

    const tempKeys = Object.keys(tempApp);
    for (let i = 0; i < tempKeys.length; i++) {
        const key = tempKeys[i];

        app[key] = tempApp[key];
    }

    appHooks.onFontsReset?.();
}

// Font <link>s of the project (Google Fonts and custom font URLs), once per id.
function loadFonts() {
    for (let i = 0; i < app.googleFonts.length; i++) {
        const fontId = app.googleFonts[i].replace(/ /g, '+');

        if (!document.getElementById(fontId)) {
            const url = `https://fonts.googleapis.com/css2?family=${fontId}&display=swap`;
            const link = document.createElement('link');

            link.id = fontId;
            link.rel = 'stylesheet';
            link.href = url;
            link.crossOrigin = 'anonymous';
            document.head.appendChild(link);
        }

        appHooks.onGoogleFont?.(app.googleFonts[i]);
    }

    for (let i = 0; i < app.customFonts.length; i++) {
        const url = app.customFonts[i];

        if (!document.getElementById(url)) {
            const link = document.createElement('link');

            link.id = url;
            link.rel = 'stylesheet';
            link.href = url;
            link.crossOrigin = 'anonymous';
            document.head.appendChild(link);
        }
    }
}

// Last step: hooks (categories, custom CSS, autosaves, shortcut), volume default, sound effects, saved selection.
async function finishLoad() {
    if (typeof app.categories !== 'undefined') {
        appHooks.onCategories?.(app.categories);
    }

    if (typeof app.customCSS !== 'undefined') {
        applyCustomCSS(app.customCSS);
    }

    if (app.autoSaveIsOn) {
        appHooks.restartAutoSave?.();
    }

    if (app.buildAutoSaveIsOn) void buildSlots.restartAutoSave();

    if (typeof app.isMute !== 'boolean') {
        app.curVolume = 100;
        app.isMute = false;
    }

    if (typeof app.soundEffects !== 'undefined') {
        await Promise.all(app.soundEffects.map((sfx) => loadSfx(sfx.id, sfx.audio)));
        for (const sfx of app.soundEffects) sfxMap.set(sfx.id, sfx);
    }

    if (appHooks.shortcut) {
        window.removeEventListener('keydown', appHooks.shortcut);
        if (app.enableShortcut) {
            window.addEventListener('keydown', appHooks.shortcut);
        }
    }

    if (app.activated.length > 0) {
        await loadActivated(app.activated.join(','));
    }
    await takeAtStart();
}

// Loads a parsed project.json into app. Steps run in this order; each is a function above or in
// normalise.ts / index-maps.ts. Profile differences go through appHooks (editor / viewer).
export async function initializeApp(tempApp: any) {
    await resetEditorSession(tempApp);
    normaliseProject(tempApp);

    clearMaps();
    forgetPlay();
    resetEditorState();

    applyToApp(tempApp);

    if (appHooks.profile === 'viewer') restoreSettings();

    loadFonts();

    withSameIds(() => buildMaps(tempApp));

    // The project now has the current shape. Browser slots and autosave store app as it is, so without the
    // new stamp the next load would migrate it again and undo the author's edits (known-issues #5).
    app.version = appVersion;

    if (appHooks.profile === 'viewer') rememberRest();
    await finishLoad();
    appHooks.onProjectLoaded?.();
}
