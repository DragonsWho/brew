// The players work here, with an engine of their own: the modules of a worker are another copy than those of the editor.
// The engine names the page in a few places (scrolling, fonts, music). None of them does anything here.
const nothing: any = new Proxy(function () {}, { get: (_, key) => key === Symbol.toPrimitive ? () => '' : key === 'then' || typeof key === 'symbol' ? undefined : nothing, apply: () => nothing, set: () => true, deleteProperty: () => true });
const g = self as any;
g.window = g;
g.document ??= new Proxy({}, { get: (_, key) => key === 'getElementById' || key === 'querySelector' ? () => null : key === 'nodeType' ? 9 : nothing });
g.CSS ??= { supports: () => false };
g.innerWidth ??= 1280;
g.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };

import type { Pick } from './types';

export type Order = { project: any; plays: { run: number; style: any }[]; seed: number; /** One play that goes on from here. */ from?: string; /** Builds to take card by card instead. */ picks?: Pick[][] };

self.onmessage = async ({ data }: MessageEvent<Order>) => {
    try {
        // Only now: the modules look for a page when they are read.
        const [{ installClock }, { openGame }] = await Promise.all([import('./clock'), import('./player')]);
        console.warn = console.error = () => {};
        installClock();
        const game = await openGame(data.project);
        if (data.from !== undefined) return postMessage({ code: await game.playOn(data.from, data.plays[0].style, data.seed) });
        if (data.picks) {
            const followed = [];
            for (const picks of data.picks) followed.push(await game.follow(picks));
            return postMessage({ followed });
        }
        let told = 0, given = performance.now();
        for (const [i, { run, style }] of data.plays.entries()) {
            await game.play(run, style, data.seed);
            const now = performance.now();
            const isLast = i === data.plays.length - 1;
            if (now - told < 100 && !isLast) continue;
            told = now;
            // The tally goes along now and then: when time is over the page takes what it has.
            const isFull = isLast || now - given > 1000;
            if (isFull) given = now;
            postMessage({ done: i + 1, tally: isFull ? game.tally : undefined });
        }
    } catch (error: any) {
        postMessage({ error: String(error?.stack ?? error) });
    }
};
