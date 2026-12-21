import { type SoundEffect, type Choice, type SelectableAddon } from '../types';
import { app, sfxMap } from '../state/app.svelte';
import { rt } from '../state/runtime';
import { checkRequirements } from '../engine/requirements';

export const audioBuffers = new Map<string, AudioBuffer>();
function base64ToArrayBuffer(str: string) {
    const binary = atob(str.split(',')[1]);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return bytes.buffer;
}
function getCtx() {
    if (!rt.audioContext) rt.audioContext = new AudioContext();
    return rt.audioContext;
}
export async function initSfx() {
    if (rt.initPromise) return rt.initPromise;

    const ctx = getCtx();

    rt.initPromise = (async () => {
        if (ctx.state !== 'running') {
            await ctx.resume();
        }
    })();

    return rt.initPromise;
}
export async function loadSfx(id: string, base64: string) {
    // A broken sound stays silent; it must not stop the project from loading.
    try {
        audioBuffers.set(id, await getCtx().decodeAudioData(base64ToArrayBuffer(base64)));
    } catch (error) {
        console.warn(`Sound effect ${id} could not be read:`, error);
    }
}
export async function playSfx(sfx: SoundEffect) {
    await initSfx();

    const buffer = audioBuffers.get(sfx.id);
    if (!buffer) return;

    const ctx = getCtx();
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();

    source.buffer = buffer;
    source.detune.value = sfx.pitch;
    gain.gain.value = sfx.volume;

    source.connect(gain);
    gain.connect(ctx.destination);

    source.start();
}
export function playSfxOnSelect(localChoice: Choice | SelectableAddon) {
    if (typeof app.soundEffects === 'undefined' || app.soundEffects.length === 0) return;
    if (localChoice.useSfx && localChoice.sfxIdOnSelect && localChoice.sfxOnSelect) {
        const sfx = sfxMap.get(localChoice.sfxIdOnSelect);

        if (typeof sfx !== 'undefined' && checkRequirements(sfx.requireds)) {
            playSfx(sfx);
            return;
        }
    }
    for (let i = 0; i < app.soundEffects.length; i++) {
        const sfx = app.soundEffects[i];

        if (sfx.isDefault && sfx.onSelected && checkRequirements(sfx.requireds)) {
            if (sfx.groups.length > 0) {
                if (localChoice.groups && localChoice.groups.length > 0) {
                    for (let j = 0; j < localChoice.groups.length; j++) {
                        const group = localChoice.groups[j];
                        if (sfx.groups.indexOf(group) !== -1) {
                            playSfx(sfx);
                            return;
                        }
                    }
                }
            } else {
                playSfx(sfx);
                return;
            }
        }
    }
}
export function playSfxOnDeselect(localChoice: Choice | SelectableAddon) {
    if (typeof app.soundEffects === 'undefined' || app.soundEffects.length === 0) return;
    if (localChoice.useSfx && localChoice.sfxIdOnDeselect && localChoice.sfxOnDeselect) {
        const sfx = sfxMap.get(localChoice.sfxIdOnDeselect);

        if (typeof sfx !== 'undefined' && checkRequirements(sfx.requireds)) {
            playSfx(sfx);
            return;
        }
    }
    for (let i = 0; i < app.soundEffects.length; i++) {
        const sfx = app.soundEffects[i];

        if (sfx.isDefault && sfx.onDeselected && checkRequirements(sfx.requireds)) {
            if (sfx.groups.length > 0) {
                if (localChoice.groups && localChoice.groups.length > 0) {
                    for (let j = 0; j < localChoice.groups.length; j++) {
                        const group = localChoice.groups[j];
                        if (sfx.groups.indexOf(group) !== -1) {
                            playSfx(sfx);
                            return;
                        }
                    }
                }
            } else {
                playSfx(sfx);
                return;
            }
        }
    }
}
