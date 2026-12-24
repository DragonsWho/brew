// A visit to a game: what the player has is kept in this browser by itself, and the next visit can go on from there. So leaving loses
// nothing; the browser still asks on other sites than cyoa.cafe, where nobody has an account (ICC Plus asks always).
import { activatedMap, app } from '../store/state/app.svelte';
import { exactCode, loadBuild } from '../store/engine/exact-build';
import { talks } from '../store/engine/talk';
import { buildSlots } from '../store/persist/saves.svelte';
import { cardsOfBuild } from './build';
import { cafe } from './cafe.svelte';

export type Visit = { code: string; count: number; time: number };
/** `last`: where the player stopped; `older`: the visit before that one, if the last one began anew. */
export const visits = $state<{ last?: Visit; older?: Visit; /** Go on? Until the player does anything. */ isOffered: boolean }>({ isOffered: false });

/** What is taken and what it has come to: equal only if nothing was done in between, or it was undone. */
const sign = () => JSON.stringify([[...activatedMap], app.pointTypes.map(({ startingSum }) => startingSum), [...talks], app.words.map(({ replaceText }) => replaceText)]);
let safe = '', begun = '', isBegun = false, isMoved = false, isGoingOn = false, timer = 0, isKeeping = false;
/** What is taken now is saved somewhere, or came from there. */
export const markSafe = () => { safe = sign(); };
export const mustAsk = () => isBegun && !cafe.isHere && activatedMap.size > 0 && sign() !== safe;

async function keep() {
    clearTimeout(timer);
    if (isKeeping || !isBegun || !isMoved && sign() === begun) return;
    isKeeping = true;
    const now = sign();
    try {
        const visit = { count: cardsOfBuild(), time: Date.now(), code: await exactCode() };
        if (!isMoved) {
            isMoved = true;
            visits.isOffered = false;
            if (visits.last && !isGoingOn) await buildSlots.putAs('visit-older', $state.snapshot(visits.last));
        }
        await buildSlots.putAs('visit', visit);
    } catch (error) {
        console.warn('visit:', error); // no storage here
    } finally {
        isKeeping = false;
        if (sign() !== now) later();
    }
}
function later() {
    clearTimeout(timer);
    timer = window.setTimeout(keep, 700);
}
/** Goes on from an earlier visit. */
export async function goOn(visit: Visit) {
    visits.isOffered = false;
    isGoingOn = true;
    await loadBuild(visit.code);
    markSafe();
}

/** The game has been loaded, nobody has played yet. */
export async function beginVisit() {
    safe = begun = sign();
    isBegun = true;
    const read = async (name: string) => { const visit = await buildSlots.getAs(name); return visit?.code ? visit as Visit : undefined; };
    try {
        [visits.last, visits.older] = await Promise.all([read('visit'), read('visit-older')]);
        visits.isOffered = !!visits.last && sign() === begun;
    } catch { /* no storage here */ }
    $effect.root(() => {
        $effect(() => {
            if (sign() !== begun || isMoved) later();
        });
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) void keep(); });
}
