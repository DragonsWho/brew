// Plays in a worker, with an engine of its own: the open game has no part in it.
import { lighten } from './project';
import type { Followed, Pick } from './types';
import type { Order } from './worker';

const hire = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
const unfit = (event: ErrorEvent) => new Error(event.message || 'This browser cannot run the players.');

/** One order for one worker, one answer. */
async function ask(order: Order, maxMs: number): Promise<any> {
    const worker = hire();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await new Promise((resolve, reject) => {
            timer = setTimeout(() => reject(new Error('The game did not come to an end.')), maxMs);
            worker.onerror = (event) => reject(unfit(event));
            worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data);
            worker.postMessage(order);
        });
    } finally {
        clearTimeout(timer);
        worker.terminate();
    }
}
/** Builds somebody has thought up, taken card by card on the real engine: what could be had of each, and what not. */
export const follow = async (project: any, picks: Pick[][], maxMs = 60_000): Promise<Followed[]> => (await ask({ project: lighten(project), picks }, maxMs)).followed;
/** Builds of players by their code: what each of them has in this game, and what its rules would refuse. */
export const reload = async (project: any, codes: string[], maxMs = 60_000): Promise<Followed[]> => (await ask({ project: lighten(project), codes }, maxMs)).followed;
