// @vitest-environment happy-dom
// The keys of the editor: by their place, the author's own, each for one thing.
import { beforeEach, expect, it } from 'vitest';
import { areChanged, canBe, comboOf, isKey, isUsual, keys, setKey, showKey, startKeys, type Deed } from '$lib/creator/lab/keys.svelte';

const press = (code: string, ...held: ('ctrlKey' | 'shiftKey' | 'altKey' | 'metaKey')[]) => new KeyboardEvent('keydown', { code, key: code, ...Object.fromEntries(held.map((one) => [one, true])) });
beforeEach(startKeys);

it('has those everybody knows', () => {
    const is = (id: Deed, e: KeyboardEvent) => expect(isKey(e, id), id).toBe(true);
    is('undo', press('KeyZ', 'ctrlKey'));
    is('redo', press('KeyY', 'ctrlKey'));
    is('redo', press('KeyZ', 'ctrlKey', 'shiftKey'));
    is('find', press('KeyK', 'ctrlKey'));
    is('find', press('KeyQ', 'ctrlKey'));
    is('save', press('KeyS', 'metaKey'));
    expect(isKey(press('KeyZ', 'ctrlKey', 'shiftKey'), 'undo')).toBe(false);
    expect(comboOf(press('ControlLeft', 'ctrlKey'))).toBeUndefined();
});

it('takes others: one key does one thing', () => {
    setKey('find', 'Ctrl+KeyC');
    expect(keys.of.find).toEqual(['Ctrl+KeyC']);
    expect(keys.of.copy).toEqual([]);
    expect([isUsual('copy'), isUsual('cut'), areChanged()]).toEqual([false, true, true]);
    expect(JSON.parse(localStorage.getItem('brew-keys')!).find).toEqual(['Ctrl+KeyC']);
    startKeys();
    expect([areChanged(), localStorage.getItem('brew-keys')]).toEqual([false, null]);
});

it('no key that writes', () => {
    expect(['KeyA', 'Shift+KeyA', 'Ctrl+KeyA', 'Alt+Digit1', 'F2', 'Shift+F2'].map(canBe)).toEqual([false, false, true, true, true, true]);
    expect(showKey('Ctrl+Shift+KeyZ')).toBe('Ctrl+Shift+Z');
});
