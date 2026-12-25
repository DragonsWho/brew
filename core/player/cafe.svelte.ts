// A game opened on cyoa.cafe stands in a frame there; the page around it keeps the player's builds in their account. The same messages as
// cheat_shim.js of the site sends (site repo: src/components/Cheat/useCheatBridge.ts), which greets the page and gets its "hello" first.
import { buildForCafe } from './build';

export type CafeBuild = { code: string; count: number; points: { name: string; value: number }[]; time: number; isPublic: boolean };
export const cafe = $state<{ isHere: boolean; /** The player has a build of this game there. */ hasBuild: boolean; isSaving: boolean; note: string; isError: boolean; /** Undefined: the page does not tell. */ builds?: CafeBuild[]; onSaved?: () => void }>(
    { isHere: false, hasBuild: false, isSaving: false, note: '', isError: false });

const isCafe = (origin: string) => /^https:\/\/(www\.)?cyoa\.cafe$/.test(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
let host = '', timer = 0, isApart = false;
const send = (kind: string, more = {}) => parent.postMessage({ source: 'cyoacafe-cheat', kind, ...more }, host);
function done(note: string, isError = false) {
    clearTimeout(timer);
    Object.assign(cafe, { isSaving: false, note, isError });
}

if (window.parent !== window) addEventListener('message', ({ data, origin, source }) => {
    if (source !== parent || data?.source !== 'cyoacafe-cheat-host' || !isCafe(origin)) return;
    host = origin;
    cafe.isHere = true;
    if (data.kind === 'hello') isApart = !!data.fullBuilds;
    if (data.kind === 'gate') cafe.hasBuild = !!data.unlocked;
    else if (data.kind === 'builds' && Array.isArray(data.builds)) cafe.builds = data.builds;
    else if (data.kind === 'buildResult') {
        if (!data.ok) return done(data.error || 'Could not save the build.', true);
        cafe.onSaved?.();
        done(data.note || (data.isPublic === false ? 'Saved on cyoa.cafe. Only you see it.' : 'Saved on cyoa.cafe and posted in the comments.'));
        askForBuilds();
    }
});

/** The height of the bar that cheat_shim.js draws over the game in place of ours. */
export function barOfCafe() {
    const bar = document.getElementById('cyoa-cheat-host')?.shadowRoot?.querySelector<HTMLElement>('.bar');
    return bar?.offsetHeight ?? 0;
}
export const askForBuilds = () => { if (cafe.isHere) send('listBuilds'); };
/** `isPublic`: also a comment; undefined: as it was. Not `isNew`: in place of the last one. */
export function saveToCafe(isPublic?: boolean, isNew = false) {
    if (cafe.isSaving) return;
    Object.assign(cafe, { isSaving: true, note: '', isError: false });
    timer = window.setTimeout(() => done('cyoa.cafe did not answer. The build is not saved there.', true), 40000);
    const mayBePublic = isPublic ?? cafe.builds?.[0]?.isPublic ?? true;
    void buildForCafe(mayBePublic, isApart).then((build) => send('postBuild', { build, newBuild: isNew, ...isPublic !== undefined && { isPublic } })).catch((error) => { console.error(error); done('Could not save the build.', true); });
}
