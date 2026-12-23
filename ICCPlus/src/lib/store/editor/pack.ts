// A project without its pictures and sounds, and those beside it, each once under the hash of its bytes: what goes to the account
// (account.svelte.ts). In the project "pic:<hash>:<type>" stands in their place.

export type Packed = { doc: string; files: Map<string, Blob> };
const LEAST = 4000; // a shorter one stays where it is
const MARK = /^pic:([0-9a-f]{32}):([\w.+/-]+)$/;

export async function hashOf(data: Uint8Array<ArrayBuffer>) {
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    return [...sum.subarray(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function bytesOf(url: string) {
    const text = atob(url.slice(url.indexOf(',') + 1)), out = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
    return out;
}
/** Every text of a project, with a way to change it. */
function texts(node: any, take: (text: string, put: (text: string) => void) => void) {
    if (!node || typeof node !== 'object') return;
    for (const key of Object.keys(node)) {
        if (typeof node[key] === 'string') take(node[key], (text) => node[key] = text);
        else texts(node[key], take);
    }
}

const isFile = (text: string) => text.length >= LEAST && /^data:(image|audio)\/[\w.+-]+;base64,/.test(text.slice(0, 60));
/** The pictures and sounds in a project, as they stand there. */
export function filesIn(project: any) {
    const urls = new Set<string>();
    texts(project, (text) => { if (isFile(text)) urls.add(text); });
    return urls;
}
/** Takes the files out of `project`: it is changed. Those in `known` (a file as it stands in the project → its hash) are not read again. */
export async function takeOut(project: any, known?: Map<string, string>) {
    const places = new Map<string, ((text: string) => void)[]>(), files = new Map<string, Blob>(), hashes = new Map<string, string>();
    texts(project, (text, put) => { if (isFile(text)) places.set(text, [...places.get(text) ?? [], put]); });
    for (const [url, puts] of places) {
        const type = url.slice(5, url.indexOf(';'));
        let hash = known?.get(url);
        if (!hash) {
            let data;
            try { data = bytesOf(url); } catch { continue; } // not base64 after all
            hash = await hashOf(data);
            files.set(hash, new Blob([data], { type }));
        }
        hashes.set(url, hash);
        for (const put of puts) put(`pic:${hash}:${type}`);
    }
    return { files, hashes };
}
/** Changes `project`. */
export async function pack(project: any): Promise<Packed> {
    const { files } = await takeOut(project);
    return { doc: JSON.stringify(project), files };
}

/** Puts the files back; a missing one leaves an empty picture. `load` gets all hashes at once. */
export async function unpack(doc: string, load: (hashes: string[]) => Promise<Map<string, Uint8Array<ArrayBuffer>>>) {
    const project = JSON.parse(doc), places: [string, string, (text: string) => void][] = [];
    texts(project, (text, put) => {
        const mark = text.length < 200 && MARK.exec(text);
        if (mark) places.push([mark[1], mark[2], put]);
    });
    const files = places.length ? await load([...new Set(places.map(([hash]) => hash))]) : new Map(), urls = new Map<string, string>();
    for (const [hash, type, put] of places) {
        const data = files.get(hash), id = `${hash}:${type}`;
        if (!urls.has(id)) urls.set(id, data ? `data:${type};base64,${toBase64(data)}` : '');
        put(urls.get(id)!);
    }
    return { project, lost: [...new Set(places.map(([hash]) => hash))].filter((hash) => !files.has(hash)).length };
}
function toBase64(data: Uint8Array) {
    let text = '';
    for (let i = 0; i < data.length; i += 0x8000) text += String.fromCharCode(...data.subarray(i, i + 0x8000));
    return btoa(text);
}

const through = async (blob: Blob, stream: GenericTransformStream) => new Response(blob.stream().pipeThrough(stream)).blob();
export const zip = (text: string) => through(new Blob([text]), new CompressionStream('gzip'));
export const unzip = async (blob: Blob) => (await through(blob, new DecompressionStream('gzip'))).text();
