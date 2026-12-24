import { mount } from 'svelte'
import 'ress'
import './app.css'
import App from './App.svelte'
import 'core-js/features/string/replace-all'
import ResizeObserver from 'resize-observer-polyfill';
import { startWords } from '$lib/store/editor/words.svelte';
import { installEditorHooks } from '$lib/store/editor/install';
import { forgetOldBrewKeys } from '$lib/store/editor/old-brew';

installEditorHooks();
forgetOldBrewKeys();

if (typeof window.ResizeObserver === 'undefined') {
  window.ResizeObserver = ResizeObserver;
}

const beforeunloadHandler = (e: BeforeUnloadEvent) => {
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
