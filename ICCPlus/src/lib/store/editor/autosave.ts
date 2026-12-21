import { app } from '$core/store/state/app.svelte';
import { getSelectedObjectId } from '$core/store/text/labels';
import { delay } from '$core/store/util/async';
import { getDB, saveSlots } from '$core/store/persist/saves.svelte';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import { type SaveSlot } from '$core/store/types';
import { autoSaveSlot } from './state.svelte';
import { compatSlot, projectForSlot } from '../../compat/session.svelte';

export let cyoaAbortController: AbortController | null = null;
export async function autoSave() {
    const abort = new AbortController();
    cyoaAbortController = abort;
    const key = `${location.pathname.replace(/\/index\.html$/, '/')}autoSave`;

    while (app.autoSaveIsOn) {
        try {
            await delay(app.autoSaveInterval * 1000 * 60, abort.signal);
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') {
                break;
            }
            throw error;
        }
        if (!app.autoSaveIsOn) break;

        const db = await getDB();
        const tx = db.transaction('cyoaStore', 'readwrite');
        const store = tx.objectStore('cyoaStore');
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
        app.activated = getSelectedObjectId().split(',');
        const saveSlot: SaveSlot = {
            stored: true,
            name: 'Auto Save',
            time: currentTimeString,
            app: projectForSlot(),
            compat: compatSlot()
        }
        try {
            await new Promise<void>((resolve, reject) => {
                const request = store.put(saveSlot, key);
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
            autoSaveSlot.stored = true;
            autoSaveSlot.time = currentTimeString;
            snackbarVariables.labelText = 'Auto-save completed successfully.';
            snackbarVariables.isOpen = true;
        } catch (error) {
            console.error(error);
        }
    }
}
async function getOldAutoSave() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('ICCPlus', 1);

        request.onupgradeneeded = (e) => {
            const db = (e.target as IDBOpenDBRequest).result;
            db.close();
            indexedDB.deleteDatabase('ICCPlus');
            resolve(null);
        }

        request.onsuccess = (e) => {
            const db = (e.target as IDBOpenDBRequest).result;

            if (!db.objectStoreNames.contains('autoSave')) {
                db.close();
                indexedDB.deleteDatabase('ICCPlus');
                resolve(null);
            }

            const tx = db.transaction(['autoSave'], 'readonly');
            const store = tx.objectStore('autoSave');
            const getReq = store.get('1');

            getReq.onsuccess = () => {
                const result = typeof getReq.result !== 'undefined' ? getReq.result : null;
                db.close();

                const deleteRequiest = indexedDB.deleteDatabase('ICCPlus');
                deleteRequiest.onsuccess = () => {
                    resolve(result);
                }
                deleteRequiest.onerror = () => {
                    resolve(result);
                }
            }

            getReq.onerror = (e) => {
                db.close();
                indexedDB.deleteDatabase('ICCPlus');
                reject(e);
            }
        }

        request.onerror = (e) => {
            reject(e);
        }
    });
}
async function setOldSave() {
    const db = await getDB();
    const tx = db.transaction('cyoaStore', 'readwrite');
    const store = tx.objectStore('cyoaStore');
    const key = `${location.pathname.replace(/\/index\.html$/, '/')}autoSave`;
    try {
        await new Promise<void>((resolve, reject) => {
            const request = store.put(autoSaveSlot, key);
            request.onsuccess = () => {
                autoSaveSlot.app = '';
                resolve();
            }
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error(error);
    }
}
export async function initStoreSaves(): Promise<void> {
    const oldSave = await getOldAutoSave();

    if (oldSave) {
        autoSaveSlot.stored = true;
        autoSaveSlot.time = 'Unknown';
        autoSaveSlot.app = JSON.stringify(oldSave);
        await setOldSave();
    }

    const db = await getDB();

    const tx = db.transaction('cyoaStore', 'readonly');
    const store = tx.objectStore('cyoaStore');

    const regex = location.pathname.replace(/\/index\.html$/, '/');

    await new Promise<void>((resolve, reject) => {
        const reqest = store.openCursor();
        
        reqest.onsuccess = (e) => {
            const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;
            if (!cursor) {
                resolve();
                return;
            }

            const key = cursor.key;
            const value = cursor.value;

            if (typeof key === 'string') {
                if (key.startsWith(regex)) {
                    const suffix = key.slice(regex.length);

                    if (suffix === 'autoSave') {
                        autoSaveSlot.stored = true;
                        autoSaveSlot.time = value.time;
                    } else {
                        const match = suffix.match(/^slot-(\d+)$/);
                        const index = Number(match?.[1]);
                        saveSlots[index].stored = true;
                        saveSlots[index].name = typeof value.name !== 'undefined' ? value.name : `Slot ${index + 1}`;
                        saveSlots[index].time = value.time;
                    }
                }
            }

            cursor.continue();
        }
        reqest.onerror = reject;
    });
}
