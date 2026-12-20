import { type SaveSlot } from '../types';
import { app } from '../state/app.svelte';
import { snackbarVariables } from '../state/ui.svelte';
import { delay } from '../util/async';
import { getSelectedObjectId } from '../text/labels';

export const buildAutoSaveSlot = $state<SaveSlot>({
   stored: false,
   name: 'Auto Save',
   time: '',
   app: ''
});
export const buildSaveSlots = $state<SaveSlot[]>(Array.from({ length: 99 }, (_, i) => ({
    stored: false,
    name: `Slot ${i + 1}`,
    time: '',
    app: ''
})));
export const oldSaveSlots = $state<SaveSlot[]>(Array.from({ length: 99 }, (_, i) => ({
    stored: false,
    name: `Slot ${i + 1}`,
    time: '',
    app: ''
})));
export const saveSlots = $state<SaveSlot[]>(Array.from({ length: 99 }, (_, i) => ({
    stored: false,
    name: `Slot ${i + 1}`,
    time: '',
    app: ''
})));
let dbInstance: IDBDatabase | null = null;
let dbInstanceOld: IDBDatabase | null = null;
function createCyoaPlusDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('cyoaPlusDB');

        request.onupgradeneeded = (e) => {
            const db = (e.target as IDBOpenDBRequest).result;

            if (!db.objectStoreNames.contains('cyoaStore')) {
                db.createObjectStore('cyoaStore');
            }

            if (!db.objectStoreNames.contains('buildStore')) {
                db.createObjectStore('buildStore');
            }
        }

        request.onsuccess = (e) => {
            const db = (e.target as IDBOpenDBRequest).result;
            resolve(db);
        }

        request.onerror = reject;
    });
}
function getOldDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (dbInstanceOld) {
            return resolve(dbInstanceOld);
        }
        return reject();
    });
}
export function getDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (dbInstance) {
            return resolve(dbInstance);
        }
    
        const request = indexedDB.open('cyoaDB');
        let isFirst = false;
        let oldCyoaData: any[] = [];
        let oldBuildData: any[] = [];
        let newBuildData: any[] = [];

        request.onupgradeneeded = (e) => {
            const db = (e.target as IDBOpenDBRequest).result;
            
            if (!db.objectStoreNames.contains('buildStore')) {
                db.createObjectStore('buildStore', { keyPath: 'title' });
            }
            isFirst = true;
        }
    
        request.onsuccess = (e) => {
            const db = (e.target as IDBOpenDBRequest).result;
            if (db.version === 1) {
                if (isFirst) {
                    createCyoaPlusDB()
                        .then((newDB) => {
                            dbInstance = newDB;
                            resolve(dbInstance);
                        })
                        .catch(reject)
                        .finally(() => {
                            db.close();
                        });
                } else {
                    if (db.objectStoreNames.contains('buildStore')) {
                        const tx = db.transaction(['buildStore'], 'readonly');
                        const store = tx.objectStore('buildStore');
                        const req = store.getAll();

                        req.onsuccess = () => {
                            const result = req.result;
                            
                            for (let i = 0; i < result.length; i++) {
                                const item = req.result[i];

                                oldSaveSlots[i].stored = true;
                                oldSaveSlots[i].name = item.title;
                                oldSaveSlots[i].time = 'Unknown';
                            }

                            createCyoaPlusDB()
                                .then((newDB) => {
                                    dbInstance = newDB;
                                    resolve(dbInstance);
                                })
                                .catch(reject)
                                .finally(() => {
                                    dbInstanceOld = db;
                                });
                        }

                        req.onerror = (e) => {
                            console.error(e);
                            createCyoaPlusDB()
                                .then((newDB) => {
                                    dbInstance = newDB;
                                    resolve(dbInstance);
                                })
                                .catch(reject)
                                .finally(() => {
                                    db.close();
                                });
                        }
                    } else {
                        createCyoaPlusDB()
                            .then((newDB) => {
                                dbInstance = newDB;
                                resolve(dbInstance);
                            })
                            .catch(reject)
                            .finally(() => {
                                db.close();
                            });
                    }
                }
            } else {
                const readPromises = [
                    new Promise<void>((res, rej) => {
                        if (db.objectStoreNames.contains('cyoaStore')) {
                            const cyoaTx = db.transaction('cyoaStore', 'readonly');
                            const cyoaStore = cyoaTx.objectStore('cyoaStore');
                            const req = cyoaStore.openCursor();
                            req.onsuccess = (e) => {
                                const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;

                                if (cursor) {
                                    oldCyoaData.push({key: cursor.key, value: cursor.value});
                                    cursor.continue();
                                } else {
                                    res();
                                }
                            }
                            req.onerror = rej;
                        } else {
                            res();
                        }
                    }),
                    new Promise<void>((res, rej) => {
                        if (db.objectStoreNames.contains('buildStore')) {
                            const buildTx = db.transaction('buildStore', 'readonly');
                            const buildStore = buildTx.objectStore('buildStore');
                            const req = buildStore.openCursor();
                            req.onsuccess = (e) => {
                                const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;

                                if (cursor) {
                                    oldBuildData.push({key: cursor.key, value: cursor.value});
                                    cursor.continue();
                                } else {
                                    res();
                                }
                            }
                            req.onerror = rej;
                        } else {
                            res();
                        }
                    }),
                ];

                Promise.all(readPromises)
                .then(() => {
                    db.close();
                    return new Promise<void>((res, rej) => {
                        const delReq = indexedDB.deleteDatabase('cyoaDB');

                        delReq.onsuccess = () => {
                            const newReq = indexedDB.open('cyoaDB', 1);

                            newReq.onupgradeneeded = (e) => {
                                const newDB = (e.target as IDBOpenDBRequest).result;
                                newDB.createObjectStore('buildStore', { keyPath: 'title' });
                                const newTx = (e.target as IDBOpenDBRequest).transaction;

                                if (newTx) {
                                    const store = newTx.objectStore('buildStore');

                                    let num = 0;
                                    for (let i = 0; i < oldBuildData.length; i++) {
                                        const item = oldBuildData[i];

                                        if (typeof item.value.title !== 'undefined') {
                                            store.put(item.value);
                                            oldSaveSlots[num].stored = true;
                                            oldSaveSlots[num].name = item.title;
                                            oldSaveSlots[num].time = 'Unknown';
                                            num += 1;
                                        } else {
                                            newBuildData.push(item);
                                        }
                                    }
                                }
                            }

                            newReq.onsuccess = (e) => {
                                const newDB = (e.target as IDBOpenDBRequest).result;
                                dbInstanceOld = newDB;
                                res();
                            }

                            newReq.onerror = (e) => {
                                console.error(e);
                                rej(e);
                            }
                        }

                        delReq.onerror = (e) => {
                            console.error(e);
                            rej(e);
                        }
                    });
                })
                .catch((e) => {
                    console.error(e);
                    db.close();
                })
                .finally(() => {
                    const newReq = indexedDB.open('cyoaPlusDB');
                    
                    newReq.onupgradeneeded = (e) => {
                        const newDB = (e.target as IDBOpenDBRequest).result;

                        if (!newDB.objectStoreNames.contains('cyoaStore') && oldCyoaData.length > 0) {
                            newDB.createObjectStore('cyoaStore');
                        }

                        if (!newDB.objectStoreNames.contains('buildStore')) {
                            newDB.createObjectStore('buildStore');
                        }

                        const newTx = (e.target as IDBOpenDBRequest).transaction;

                        if (newTx) {
                            if (oldCyoaData.length > 0) {
                                const store = newTx.objectStore('cyoaStore');

                                for (let i = 0; i < oldCyoaData.length; i++) {
                                    const item = oldCyoaData[i];

                                    store.put(item.value, item.key);
                                }
                            }

                            if (newBuildData.length > 0) {
                                const store = newTx.objectStore('buildStore');

                                for (let i = 0; i < newBuildData.length; i++) {
                                    const item = newBuildData[i];

                                    store.put(item.value, item.key);
                                }
                            }
                        }
                    }

                    newReq.onsuccess = (e) => {
                        const newDB = (e.target as IDBOpenDBRequest).result;

                        dbInstance = newDB;
                        resolve(dbInstance);
                    }

                    newReq.onerror = (e) => {
                        reject(e);
                    }
                })
            }
        }
    
        request.onerror = (e) => {
            reject(e);
        }
    });
}
export let buildAbortController: AbortController | null = null;
export async function buildAutoSave() {
    const abort = new AbortController();
    buildAbortController = abort;
    const key = `${location.pathname.replace(/\/index\.html$/, '/')}autoSave`;

    while (app.buildAutoSaveIsOn) {
        try {
            await delay(app.buildAutoSaveInterval * 1000 * 60, abort.signal);
        } catch (error) {
            break;
        }
        if (!app.buildAutoSaveIsOn) break;

        const db = await getDB();
        const tx = db.transaction('buildStore', 'readwrite');
        const store = tx.objectStore('buildStore');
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
        const saveSlot: SaveSlot = {
            stored: true,
            name: 'Auto Save',
            time: currentTimeString,
            app: getSelectedObjectId()
        }
        try {
            await new Promise<void>((resolve, reject) => {
                const request = store.put(saveSlot, key);
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
            buildAutoSaveSlot.stored = true;
            buildAutoSaveSlot.time = currentTimeString;
            snackbarVariables.labelText = 'Auto-save completed successfully.';
            snackbarVariables.isOpen = true;
        } catch (error) {
            console.error(error);
        }
    }
}
export async function saveToSlot(slotData: SaveSlot, key: string, index: number, storeKey: string, isBuild?: boolean) {
    const db = await getDB();
    const tx = db.transaction(storeKey, 'readwrite');
    const store = tx.objectStore(storeKey);
    try {
        await new Promise<void>((resolve, reject) => {
            const request = store.put(slotData, key);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
        if (isBuild) {
            buildSaveSlots[index].stored = true;
            buildSaveSlots[index].time = slotData.time;
            buildSaveSlots[index].name = slotData.name;
        } else {
            saveSlots[index].stored = true;
            saveSlots[index].time = slotData.time;
            saveSlots[index].name = slotData.name;
        }
    } catch (error) {
        console.error(error);
    }
}
export async function deleteSlot(key: string, index: number, storeKey: string, isBuild?: boolean) {
    const db = await getDB();
    const tx = db.transaction(storeKey, 'readwrite');
    const store = tx.objectStore(storeKey);
    try {
        await new Promise<void>((resolve, reject) => {
            const request = store.delete(key);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
        if (isBuild) {
            buildSaveSlots[index].stored = false;
            buildSaveSlots[index].name = `Slot ${index + 1}`;
            buildSaveSlots[index].time = '';
        } else {
            saveSlots[index].stored = false;
            saveSlots[index].name = `Slot ${index + 1}`;
            saveSlots[index].time = '';
        }
    } catch (error) {
        console.error(error);
    }
}
export async function loadFromSlot(key: string, storeKey: string, isLegacy: boolean = false): Promise<any | null> {
    const db = isLegacy ? await getOldDB() : await getDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeKey, 'readonly');
        const store = tx.objectStore(storeKey);
        const request = store.get(key);
        request.onsuccess = () => resolve(typeof request.result !== 'undefined' ? request.result : null);
        request.onerror = reject;
    });
}
export async function initBuildSaves(): Promise<void> {
    const db = await getDB();

    const tx = db.transaction('buildStore', 'readonly');
    const store = tx.objectStore('buildStore');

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
                        buildAutoSaveSlot.stored = true;
                        buildAutoSaveSlot.time = value.time;
                    } else {
                        const match = suffix.match(/^slot-(\d+)$/);
                        const index = Number(match?.[1]);
                        buildSaveSlots[index].stored = true;
                        buildSaveSlots[index].name = typeof value.name !== 'undefined' ? value.name : `Slot ${index + 1}`;
                        buildSaveSlots[index].time = value.time;
                    }
                }
            }

            cursor.continue();
        }
        reqest.onerror = reject;
    });
}
