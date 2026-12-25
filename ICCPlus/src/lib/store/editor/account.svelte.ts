// Drafts in the author's account on cyoa.cafe, beside those of the browser (drafts.svelte.ts): every kept draft goes there too, with
// lighter pictures. The server (site repo, cyoa_projects.go) takes a save only if it was made from its newest state, so two devices
// never write over each other.
import { t } from './words.svelte';
import { app } from '$core/store/state/app.svelte';
import { readProject } from '$core/store/format/read';
import { initializeApp } from '$core/store/format/load';
import { isStudio } from '$lib/creator/lab/studio';
import { compatSource } from '$lib/compat/session.svelte';
import { draftHooks, drafts, forgetDraft, forgetLeaving, fullName, gameId, keepDraft, lookOnly, newVisit, readDraft, readDrafts, type Draft, openDraft } from './drafts.svelte';
import { lighten } from './lighten';
import { allCommon, mergeCommon, readCommon, shelf, shelfHooks } from './shelf.svelte';
import { toldThisHour } from './versions';
import { pack, unpack, unzip, zip, type Packed } from './pack';

const SITE = 'https://cyoa.cafe';
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
/** Another server only for an editor on this computer: a link must not be able to send the key elsewhere. */
export const site = isLocal ? new URLSearchParams(location.search).get('site') ?? '' : SITE;
/** The server gives keys only to the editor on its own subdomains. */
export const hasAccounts = isLocal ? !!site : location.hostname.endsWith('.cyoa.cafe');

export type AccountDraft = Draft & { rev: number; older: { rev: number; time: number; /** What changed since the one before it. */ what?: string; /** Saved by hand. */ mine?: boolean }[] };
export const account = $state<{ name: string; isOn: boolean; list: AccountDraft[]; time: number; step: string; error: string; /** The account has a newer state of the open game. */ isBehind: boolean; /** The site has not said yet who is signed in. */ isLooking: boolean }>(
    { isLooking: false, name: '', isOn: false, list: [], time: 0, step: '', error: '', isBehind: false });

/** The key; of each game here the state of the account it was made from, and the time of the draft that is in it. */
type Bases = Record<string, { rev: number; time: number }>;
type Kept = { site: string; key: string; name: string; /** Unknown with a key from before Brew followed the site. */ user?: string; bases: Bases };
const KEY = 'cafeiccAccount', OFF = 'brew-account-off', KNOWN = 'brew-accounts';
/** What the accounts that were connected here have, by user. */
const known = (): Record<string, Bases> => { try { return JSON.parse(localStorage.getItem(KNOWN) ?? '{}'); } catch { return {}; } };
/** Another person's in this browser: it does not go to this account by itself. */
const isOthers = (id: string) => !kept?.bases[id] && Object.entries(known()).some(([user, bases]) => user !== kept?.user && id in bases);
const isOff = () => { try { return !!localStorage.getItem(OFF); } catch { return false; } };
let kept: Kept | undefined;
function load() {
    try {
        const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
        if (raw?.site === site && raw.key) kept = raw;
    } catch { /* no storage: connected until the page is closed */ }
    account.isOn = !!kept;
    account.name = kept?.name ?? '';
}
function store() {
    try {
        if (kept) localStorage.setItem(KEY, JSON.stringify(kept));
        else localStorage.removeItem(KEY);
    } catch { /* as above */ }
}
const setBase = (id: string, rev: number, time: number) => { if (kept) { kept.bases[id] = { rev, time }; store(); } };
/** The account has a state of the game that this browser has not seen. */
export const isNewer = (draft: AccountDraft) => draft.rev !== kept?.bases[draft.id]?.rev;

class Refused extends Error {
    constructor(public code: string, public more: any = {}) { super(code); }
}
const MB = (n: number) => `${Math.round(n / 1048576)} MB`;
function explain(error: unknown) {
    if (!(error instanceof Refused)) return t('cyoa.cafe did not answer. The draft is safe in this browser.');
    const { code, more } = error;
    if (code === 'too_big') return more.limit ? t('This game takes {}, the account holds {} a game. It stays in this browser.', MB(more.bytes), MB(more.limit)) : t('This game is too large for the account. It stays in this browser.');
    if (code === 'too_many') return t('Your account holds {} games. Delete one there; this one stays in this browser.', more.limit);
    if (code === 'heavy') return t('{} too heavy for the account (up to 4 MB each, GIF and sound included). The draft stays in this browser.', more.count === 1 ? t('A picture or sound is') : t('{} pictures or sounds are', more.count));
    if (code === 'daily_limit') return t('Too much was sent today. The account gets this draft tomorrow, the browser has it now.');
    if (code === 'sign_in') return t('The connection has ended. Connect again.');
    if (code === 'gone') return t('This draft is no longer in the account.');
    return t('The account could not take this draft. It is safe in this browser.');
}

async function ask(path: string, { json, body, method = json || body ? 'POST' : 'GET' }: { json?: unknown; body?: FormData; method?: string } = {}): Promise<Response> {
    if (!kept) throw new Refused('sign_in');
    const { key } = kept, res = await fetch(`${site}/api/custom/cyoa-projects${path}`, {
        method, body: json ? JSON.stringify(json) : body, headers: { authorization: `Bearer ${key}`, ...json ? { 'content-type': 'application/json' } : {} },
    });
    if (res.ok) return res;
    const more = await res.json().catch(() => ({}));
    if (res.status === 401) {
        if (kept?.key === key) forget();
        throw new Refused('sign_in');
    }
    throw new Refused(more.code ?? '', more);
}
function forget() {
    if (kept?.user) try { localStorage.setItem(KNOWN, JSON.stringify({ ...known(), [kept.user]: kept.bases })); } catch { /* as above */ }
    kept = undefined;
    store();
    Object.assign(account, { isOn: false, list: [], isBehind: false });
}
/** By the author: Brew does not follow the site again until they connect. */
export function disconnect() {
    try { localStorage.setItem(OFF, '1'); } catch { /* as above */ }
    leave();
}
function leave() {
    forget();
    waiting.clear();
    last.clear();
    Object.assign(account, { name: '', error: '', step: '', time: 0 });
}

type Answer = { key: string; name: string; user?: string };
function take({ key, name, user }: Answer) {
    const isSame = !!kept && (kept.user ? kept.user === user : kept.name === name);
    if (kept && !isSame) leave();
    kept = { site, key, name, user, bases: isSame ? kept!.bases : user ? known()[user] ?? {} : {} };
    store();
    Object.assign(account, { isOn: true, name, error: '' });
}
/** Whoever is signed in on cyoa.cafe is connected, without a window or a question; who signs out there or changes the account, here too.
 *  The site knows them by the cookie the forum uses (site repo, cpSilentKey). No clear answer changes nothing. */
async function follow() {
    if (isOff()) return;
    account.isLooking = !kept;
    try {
        const res = await fetch(`${site}/oauth2/editor-key`, { method: 'POST', credentials: 'include', signal: AbortSignal.timeout(10000) });
        const answer = await res.json() as Answer & { code?: string };
        if (isOff()) return;
        const isBusy = isSending || isShelving || isOpening; // half a game must not go to another account
        if (res.ok && answer.key && answer.user) { if (!isBusy || !kept || kept.user === answer.user) take(answer); }
        else if (res.status === 401 && answer.code === 'signed_out' && kept?.user && !isBusy) leave();
    } catch { /* no connection, or a site without this route */ } finally {
        account.isLooking = false;
    }
}

/** For those who are not signed in: a window of cyoa.cafe where they do that; its answer is a key for the drafts alone. */
export function connect() {
    try { localStorage.removeItem(OFF); } catch { /* as above */ }
    const state = crypto.randomUUID(), url = `${site}/connect-editor?${new URLSearchParams({ origin: location.origin, state })}`;
    account.error = '';
    if (!window.open(url, 'connect-editor', 'width=560,height=680')) {
        account.error = t('The browser did not open the window of cyoa.cafe. Allow it and try again.');
        return;
    }
    const answer = ({ origin, data }: MessageEvent) => {
        if (origin !== site || data?.type !== 'cyoa-projects-key' || data.state !== state) return;
        removeEventListener('message', answer);
        take(data);
        void refresh().then(sendAll);
    };
    addEventListener('message', answer);
}

export async function refresh() {
    if (!kept) return;
    try {
        const { projects, name, history } = await (await ask('')).json();
        hasHistory = !!history;
        const there = projects.find(({ game }: any) => game === SHELF);
        void syncShelf(there?.rev ?? 0);
        account.list = projects.filter((one: any) => one !== there).map(({ game, ...rest }: any) => ({ id: game, ...rest, colors: rest.colors ?? [] }));
        account.name = name;
        checkOpen();
        void finishDeleted();
    } catch (error) {
        account.error = explain(error);
    }
}
let isFinishing = false;
/** What was deleted here and can no longer be brought back. A state another device has sent since then stays. */
async function finishDeleted() {
    if (isFinishing) return;
    isFinishing = true;
    try {
        for (const { draft: { id }, rev, isGone } of [...drafts.leaving]) {
            if (!isGone) continue;
            const there = inAccount(id);
            if (there && (there.rev === rev || !isNewer(there)) && !await removeFromAccount(id)) return;
            forgetLeaving(id);
        }
    } finally { isFinishing = false; }
}
/** For the list: a game that is going to be deleted is not sent any more. Its state in the account, if it is there. */
export function holdBack(id: string): number | undefined {
    waiting.delete(id);
    return inAccount(id)?.rev;
}
const inAccount = (id: string) => account.list.find((draft) => draft.id === id);
function checkOpen() {
    const draft = inAccount(gameId());
    account.isBehind = !!draft && isNewer(draft);
}
/** What the account does not have yet: all drafts at first, later those of a page that was closed too early. */
export async function sendAll() {
    for (const draft of drafts.list) {
        const there = inAccount(draft.id);
        if (!canGo(draft.id) || isOthers(draft.id) || waiting.has(draft.id) || kept?.bases[draft.id]?.time === draft.time || there && isNewer(there)) continue;
        const project = await readDraft(draft.id);
        if (project) send(draft, project);
    }
}

/** A game with its own engine is known by its address and stays in the browser. */
const canGo = (id: string) => /^[A-Za-z0-9-]{8,64}$/.test(id);
type Turn = { draft: Draft; project: Blob; /** What has changed, for the list of versions. */ what?: string; isMine: boolean };
const waiting = new Map<string, Turn>();
const last = new Map<string, { time: number; doc: string; isMine?: boolean }>();
const MINUTE = 60000;
/** The server keeps versions of hours, days and weeks (docs/history.md); those of minutes are in the browser. Then it need not hear of every minute. */
let hasHistory = false;
const gap = () => hasHistory ? 3 * MINUTE : MINUTE;
let isSending = false, isOpening = false, timer = 0;
/** The newest state of each game waits for its turn: a few minutes after the one before it, at once if asked. */
function send(draft: Draft, project: Blob, isAsked = false, what = '') {
    if (!kept || !canGo(draft.id) || !isAsked && isOthers(draft.id)) return;
    waiting.set(draft.id, { draft, project, what, isMine: isAsked || !!waiting.get(draft.id)?.isMine });
    if (isAsked && last.has(draft.id)) last.get(draft.id)!.time = 0;
    void pump();
}
async function pump() {
    clearTimeout(timer);
    if (isSending || !kept) return;
    const due = (id: string) => (last.get(id)?.time ?? 0) + gap() - Date.now();
    const next = [...waiting.values()].sort((a, b) => due(a.draft.id) - due(b.draft.id))[0];
    if (!next) return;
    const wait = due(next.draft.id);
    if (wait > 0) return void (timer = window.setTimeout(pump, wait));
    waiting.delete(next.draft.id);
    isSending = true;
    try {
        await put(next);
        account.error = '';
    } catch (error) {
        if (error instanceof Refused && error.code === 'newer') await refresh();
        else if (error instanceof Refused && error.code === 'slow_down') {
            if (!waiting.has(next.draft.id)) waiting.set(next.draft.id, next);
            last.set(next.draft.id, { time: Date.now() - gap() + 6000, doc: last.get(next.draft.id)?.doc ?? '', isMine: last.get(next.draft.id)?.isMine });
            return;
        }
        else {
            console.warn('account:', error);
            account.error = explain(error);
        }
        last.set(next.draft.id, { time: Date.now(), doc: last.get(next.draft.id)?.doc ?? '', isMine: last.get(next.draft.id)?.isMine });
    } finally {
        isSending = false;
        account.step = '';
        setTimeout(pump);
    }
}

async function put({ draft, project: blob, what, isMine }: Turn) {
    const { id } = draft;
    account.step = t('Saving…');
    const project = JSON.parse(await blob.text());
    // Heavy ones that could not be made lighter are refused by the server, with a word about it.
    await lighten(project, (n, all) => account.step = t('Pictures: {} of {}', n, all)).catch((error) => console.warn(error));
    const packed = await pack(project);
    const before = last.get(id);
    if (packed.doc === before?.doc && !(isMine && hasHistory && !before.isMine)) return setBase(id, kept?.bases[id]?.rev ?? 0, draft.time);
    account.step = t('Saving…');
    await sendFiles(packed);
    const form = new FormData();
    form.set('meta', JSON.stringify({ base: kept?.bases[id]?.rev ?? 0, name: fullName(draft), rows: draft.rows, cards: draft.cards, colors: draft.colors, pics: [...packed.files.keys()], ...hasHistory && { what, mine: isMine } }));
    form.set('project', await zip(packed.doc), 'project.gz');
    const { rev, time } = await (await ask(`/game/${id}`, { body: form })).json();
    setBase(id, rev, draft.time);
    last.set(id, { time: Date.now(), doc: packed.doc, isMine });
    if (id === gameId()) account.time = time;
    await refresh();
}

const BATCH = 8 << 20;
async function sendFiles({ files }: Packed) {
    if (!files.size) return;
    const { missing } = await (await ask('/pics/missing', { json: { hashes: [...files.keys()] } })).json() as { missing: string[] };
    const batches: string[][] = [];
    let size = Infinity;
    for (const hash of missing) {
        const n = files.get(hash)!.size;
        if (size + n > BATCH || batches.at(-1)!.length >= 100) { batches.push([]); size = 0; }
        batches.at(-1)!.push(hash);
        size += n;
    }
    let count = 0;
    for (const batch of batches) {
        const form = new FormData();
        for (const hash of batch) form.append('pic', files.get(hash)!, hash);
        const { refused } = await (await ask('/pics/put', { body: form })).json();
        count += Object.keys(refused).length;
        if (Object.values(refused).includes('failed')) throw new Refused('');
    }
    if (count) throw new Refused('heavy', { count });
}

async function loadFiles(hashes: string[]) {
    const files = new Map<string, Uint8Array<ArrayBuffer>>();
    for (let left = hashes; left.length; ) {
        const data = new Uint8Array(await (await ask('/pics/get', { json: { hashes: left } })).arrayBuffer()), view = new DataView(data.buffer);
        let seen = 0;
        for (let at = 0; at < data.length; seen++) {
            const n = view.getUint32(at + 32);
            if (n) files.set(left[seen], data.slice(at + 36, at + 36 + n));
            at += 36 + n;
        }
        if (!seen) throw new Refused('');
        left = left.slice(seen);
        account.step = t('Pictures: {} of {}', hashes.length - left.length, hashes.length);
    }
    return files;
}

/** What the account has of a game, without opening it. */
export async function readFromAccount(id: string) {
    try { return (await unpack(await unzip(await (await ask(`/game/${id}?rev=${inAccount(id)?.rev ?? 0}`)).blob()), loadFiles)).project; }
    catch (error) { throw error instanceof Refused || error instanceof TypeError ? new Error(explain(error)) : error; }
    finally { account.step = ''; }
}
/** Opens a game from the account; what this browser had of it stays among its versions. `isCopy`: an earlier state, as a game of its own. */
export async function openFromAccount(id: string, rev = inAccount(id)?.rev ?? 0, isCopy = false): Promise<true> {
    account.step = t('Opening…');
    isOpening = true; // what comes from the account does not go back to it
    try {
        const doc = await unzip(await (await ask(`/game/${id}?rev=${rev}`)).blob());
        const { project, lost } = await unpack(doc, loadFiles);
        await initializeApp(readProject(project).project);
        if (isCopy) app.editorGameOf ??= id;
        app.editorGameId = isCopy ? crypto.randomUUID() : id;
        account.isBehind = false;
        account.error = lost ? t('{} pictures of this draft are missing in the account.', lost) : '';
        if (isCopy) { lookOnly(id); return true; }
        waiting.delete(id);
        newVisit();
        await keepDraft();
        setBase(id, rev, drafts.saved);
        return true;
    } catch (error) {
        if (error instanceof Refused || error instanceof TypeError) throw new Error(explain(error));
        throw error;
    } finally {
        isOpening = false;
        account.step = '';
    }
}
/** The games of this browser and of the account, the last touched first. */
export const allGames = (): Draft[] => [...drafts.list, ...account.list.filter(({ id }) => !drafts.list.some((draft) => draft.id === id))]
    .filter(({ id }) => !drafts.leaving.some(({ draft }) => draft.id === id))
    .map((draft) => { const there = inAccount(draft.id); return there && isNewer(there) && there.time > draft.time ? { ...there, thumb: draft.thumb, of: draft.of } : draft; }).sort((a, b) => b.time - a.time);
/** The newer of the two states; that of the account if this browser has none (any more). */
export const openGame = (id: string) => { const there = inAccount(id); return there && (isNewer(there) || !drafts.list.some((draft) => draft.id === id)) ? openFromAccount(id) : openDraft(id); };
/** The open game goes on as a game of its own; the account keeps the newer state of the other one. */
export async function keepAsCopy() {
    const old = gameId();
    app.editorGameId = crypto.randomUUID();
    app.editorGameOf ??= old;
    account.isBehind = false;
    newVisit();
    await keepDraft();
    if (!drafts.failed) await forgetDraft(old);
}
export async function removeFromAccount(id: string) {
    waiting.delete(id);
    let isDone = false;
    try {
        await ask(`/game/${id}`, { method: 'DELETE' });
        if (kept) { delete kept.bases[id]; store(); }
        isDone = true;
    } catch (error) {
        account.error = explain(error);
    }
    await refresh();
    return isDone;
}

// ---- the shelf for all games (shelf.svelte.ts): kept there as one more game, never shown among them ----
const SHELF = 'brew-shelf';
let isShelving = false, changes = 0, shelfTimer = 0;
/** Both sides get what the other one has; the later change of each thing counts. `rev`: that of the account. A base without a time: there is something new here. */
async function syncShelf(rev: number) {
    if (!kept || isShelving || !isStudio) return;
    isShelving = true;
    let isAgain = false;
    try {
        await readCommon();
        let isNew = allCommon().length > 0 && !kept.bases[SHELF]?.time;
        if (rev && rev !== kept.bases[SHELF]?.rev) {
            const { project } = await unpack(await unzip(await (await ask(`/game/${SHELF}?rev=${rev}`)).blob()), loadFiles);
            await mergeCommon(project.things ?? []);
            const times = new Map((project.things ?? []).map((one: any) => [one.id, one.time]));
            isNew = allCommon().some((one) => times.get(one.id) !== one.time);
            setBase(SHELF, rev, isNew ? 0 : Date.now());
        }
        if (!isNew) return;
        const seen = changes, things = JSON.parse(JSON.stringify(allCommon())) as ReturnType<typeof allCommon>, living = things.filter(({ gone }) => !gone);
        // As the game it is not: so that its pictures are made lighter in the same way.
        await lighten({
            rows: living.flatMap(({ kind, data }) => kind === 'row' ? [data] : kind === 'card' ? [{ objectWidth: 'col-md-4', objects: [data] }] : []),
            pictures: living.flatMap((one) => one.with?.pictures ?? []),
        }).catch((error) => console.warn(error));
        const packed = await pack({ things });
        await sendFiles(packed);
        const form = new FormData();
        form.set('meta', JSON.stringify({ base: rev, name: 'Shelf', rows: 0, cards: living.length, colors: [], pics: [...packed.files.keys()] }));
        form.set('project', await zip(packed.doc), 'project.gz');
        const saved = await (await ask(`/game/${SHELF}`, { body: form })).json();
        setBase(SHELF, saved.rev, seen === changes ? Date.now() : 0);
        isAgain = seen !== changes;
    } catch (error) {
        if (error instanceof Refused && ['newer', 'slow_down'].includes(error.code)) isAgain = true;
        else if (error instanceof Refused) shelf.error = t('The account did not take the shelf. It is safe in this browser.');
        else console.warn('shelf:', error);
    } finally {
        isShelving = false;
        account.step = '';
        if (isAgain) soon(7000);
    }
}
function soon(wait: number) {
    clearTimeout(shelfTimer);
    shelfTimer = window.setTimeout(refresh, wait);
}

/** Returns how to stop. */
export function watchAccount() {
    if (!hasAccounts) return;
    load();
    void Promise.all([readDrafts(), follow()]).then(refresh).then(sendAll).catch(console.error);
    draftHooks.onGone = () => void refresh();
    draftHooks.onKept = (draft, project, isAsked) => {
        const what = toldThisHour(draft.id, draft.time);
        if (!isOpening && !account.isBehind && !compatSource.value) send(draft, project, isAsked || document.hidden, what);
    };
    shelfHooks.onChanged = () => {
        if (!kept) return;
        changes++;
        setBase(SHELF, kept.bases[SHELF]?.rev ?? 0, 0);
        soon(3000);
    };
    const back = () => {
        if (!document.hidden) return void follow().then(refresh).then(sendAll).catch(console.error);
        // The other device may be next.
        for (const id of waiting.keys()) if (last.has(id)) last.get(id)!.time = 0;
        void pump();
    };
    document.addEventListener('visibilitychange', back);
    return () => {
        draftHooks.onKept = draftHooks.onGone = shelfHooks.onChanged = undefined;
        clearTimeout(shelfTimer);
        document.removeEventListener('visibilitychange', back);
    };
}
