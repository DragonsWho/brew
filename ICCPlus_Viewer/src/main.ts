import { mount } from 'svelte'
import 'ress'
import './app.css'
import App from './App.svelte'
import 'core-js/features/string/replace-all'
import ResizeObserver from 'resize-observer-polyfill';
import { currentComponent } from '$core/store/state/app.svelte';
import { appHooks } from '$core/store/state/app-hooks';
import { exactCode } from '$core/store/engine/exact-build';
import { cafe } from '$core/player/cafe.svelte';
import { beginVisit, markSafe, mustAsk } from '$core/player/visit.svelte';

currentComponent.value = 'appCyoaViewer';
appHooks.profile = 'viewer';
appHooks.onProjectLoaded = () => void beginVisit();
cafe.onSaved = markSafe;
// For the helper of cyoa.cafe (cheat_shim.js), which has a button of its own.
(window as unknown as { brewBuildCode: typeof exactCode }).brewBuildCode = exactCode;

if (typeof window.ResizeObserver === 'undefined') {
  window.ResizeObserver = ResizeObserver;
}

const beforeunloadHandler = (e: BeforeUnloadEvent) => {
    if (!mustAsk()) return;
    e.preventDefault();
    e.returnValue = '';
};

if (window.addEventListener) {
  window.addEventListener('beforeunload', beforeunloadHandler);
} else {
  window.onbeforeunload = beforeunloadHandler;
}

const svelteApp = mount(App, {
  target: document.getElementById('app')!,
})

export default svelteApp
