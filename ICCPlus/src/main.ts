import { mount } from 'svelte'
import 'ress'
import './app.css'
import App from './App.svelte'
import 'core-js/features/string/replace-all'
import ResizeObserver from 'resize-observer-polyfill';
import { startWords } from '$lib/store/editor/words.svelte';
import { installEditorHooks } from '$lib/store/editor/install';
import { forgetOldBrewKeys } from '$lib/store/editor/old-brew';
import { saveOnLeaving } from '$lib/store/editor/drafts.svelte';
import { isStudio } from '$lib/creator/lab/studio';

installEditorHooks();
forgetOldBrewKeys();

if (typeof window.ResizeObserver === 'undefined') {
  window.ResizeObserver = ResizeObserver;
}

const beforeunloadHandler = (e: BeforeUnloadEvent) => {
    if (isStudio && saveOnLeaving()) return;
    e.preventDefault();
    e.returnValue = '';
};

if (window.addEventListener) {
  window.addEventListener('beforeunload', beforeunloadHandler);
} else {
  window.onbeforeunload = beforeunloadHandler;
}

void startWords().finally(() => mount(App, {
  target: document.getElementById('app')!,
}))
