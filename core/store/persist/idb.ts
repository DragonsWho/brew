// IndexedDB as promises.

export const done = <T>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
});

export type Stores = Record<string, IDBObjectStoreParameters | undefined>;

/** Opens a database that has all the `stores`: adds the missing ones, whatever version it is now. */
export async function openDB(name: string, stores: Stores): Promise<IDBDatabase> {
    const open = (version?: number) => {
        const request = indexedDB.open(name, version);
        request.onupgradeneeded = () => {
            const db = request.result;
            for (const store in stores) if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, stores[store]);
        };
        return done(request);
    };
    const db = await open();
    if (Object.keys(stores).every((store) => db.objectStoreNames.contains(store))) return db;
    db.close();
    return open(db.version + 1);
}

/** Resolves too if another tab still holds the database: it goes when that tab closes. */
export const deleteDB = (name: string) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = request.onblocked = () => resolve();
    request.onerror = () => reject(request.error);
});

/** Everything of a store; nothing if the database has no such store. */
export async function entries(db: IDBDatabase, store: string): Promise<{ key: IDBValidKey; value: any }[]> {
    if (!db.objectStoreNames.contains(store)) return [];
    const from = db.transaction(store).objectStore(store);
    const [keys, values] = await Promise.all([done(from.getAllKeys()), done(from.getAll())]);
    return keys.map((key, i) => ({ key, value: values[i] }));
}

/** Runs the writes of `change` in one transaction and waits until they are on the disk. */
export const write = (db: IDBDatabase, store: string, change: (to: IDBObjectStore) => void) => new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
    change(tx.objectStore(store));
});
