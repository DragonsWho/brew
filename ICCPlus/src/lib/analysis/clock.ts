// Time for the players: a delay of the game (fade, "select after a delay") passes at once, the earliest first.
type Timer = { due: number; run: () => void };
const timers = new Map<number, Timer>();
let now = 0, last = 0;

/** Every promise that can go on has gone on. */
const port = new MessageChannel(), waiting: (() => void)[] = [];
port.port1.onmessage = () => waiting.shift()?.();
const settled = () => new Promise<void>((resolve) => { waiting.push(resolve); port.port2.postMessage(0); });

/** Puts it in the place of the real one; returns how to put that back. */
export function installClock() {
    const g = globalThis as any, real = { setTimeout: g.setTimeout, clearTimeout: g.clearTimeout, setInterval: g.setInterval, clearInterval: g.clearInterval };
    g.setTimeout = (f: (...args: any[]) => void, ms = 0, ...args: any[]) => { timers.set(++last, { due: now + ms, run: () => f(...args) }); return last; };
    g.clearTimeout = (id: number) => { timers.delete(id); };
    g.setInterval = () => ++last; // music only
    g.clearInterval = () => {};
    return () => { Object.assign(g, real); timers.clear(); port.port1.close(); };
}
export function clearTimers() { timers.clear(); }

/** Waits for a click to end. `ask` answers the questions of the game. False: it does not end. */
export async function finish(task: Promise<unknown>, ask: () => void): Promise<boolean> {
    let isOpen = true, error: unknown;
    task.then(() => { isOpen = false; }, (e) => { isOpen = false; error = e ?? new Error('broken'); });
    for (let i = 0; i < 12 && isOpen; i++) await null;
    let isLate = false; // something else than the click itself has been waiting
    for (let i = 0; i < 1000; i++) {
        if (isOpen || isLate) { await settled(); ask(); }
        if (!isOpen && !isLate && !timers.size) break;
        let id = 0;
        for (const [key, timer] of timers) if (!id || timer.due < timers.get(id)!.due) id = key;
        if (!id) {
            if (isOpen) { await settled(); if (isOpen && !timers.size) return false; }
            isLate = false;
            continue;
        }
        const { due, run } = timers.get(id)!;
        timers.delete(id);
        isLate = due > now;
        now = Math.max(now, due);
        run();
    }
    if (error) throw error;
    return !isOpen;
}
