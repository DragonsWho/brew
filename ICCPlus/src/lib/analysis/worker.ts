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

export type Order = { project: any; /** Builds to take card by card. */ picks?: Pick[][]; /** Or builds of players, to load as the game does. */ codes?: string[] };

self.onmessage = async ({ data }: MessageEvent<Order>) => {
    try {
        // Only now: the modules look for a page when they are read.
        const [{ installClock }, { openGame }] = await Promise.all([import('./clock'), import('./player')]);
        console.warn = console.error = () => {};
        installClock();
        const game = await openGame(data.project);
        const followed = [];
        for (const picks of data.picks ?? []) followed.push(await game.follow(picks));
        for (const code of data.codes ?? []) followed.push(await game.reload(code));
        postMessage({ followed });
    } catch (error: any) {
        postMessage({ error: String(error?.stack ?? error) });
    }
};
