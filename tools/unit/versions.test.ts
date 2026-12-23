// Which earlier states of a game stay (versions.ts).
// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { thin } from '$lib/store/editor/versions';

const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
it('all of the last hour, then one an hour, a day, a week', () => {
    const now = 1800000000000;
    let kept: { time: number; isVisit?: boolean }[] = [];
    // Half a year of four hours a day, a save every other minute.
    for (let day = 200; day >= 0; day--) for (let minute = 240; minute >= 0; minute -= 2) {
        const time = now - day * DAY - minute * MIN;
        kept = thin([{ time, ...(day === 30 && minute === 0 && { isVisit: true }) }, ...kept], time);
    }
    const ages = kept.map(({ time }) => now - time), count = (from: number, to: number) => ages.filter((age) => age >= from && age < to).length;
    expect(count(0, HOUR)).toBe(30);
    expect(count(HOUR, DAY)).toBeGreaterThanOrEqual(3);
    expect(count(HOUR, DAY)).toBeLessThanOrEqual(5);
    expect(count(DAY, 14 * DAY)).toBeGreaterThanOrEqual(12);
    expect(count(DAY, 14 * DAY)).toBeLessThanOrEqual(15);
    expect(count(14 * DAY, 400 * DAY)).toBeGreaterThanOrEqual(23);
    expect(kept.length).toBeLessThan(80);
    expect(kept.some(({ isVisit }) => isVisit)).toBe(true);
    expect(kept.every(({ time }, i) => !i || time < kept[i - 1].time)).toBe(true);
});

it('saves by hand stay beside those of the clock; pressing it all the time is one save in ten minutes', () => {
    const now = 1800000000000, start = now - 60 * DAY;
    let kept: { time: number; isMine?: boolean }[] = [];
    const save = (time: number, isMine = false) => { kept = thin([{ time, isMine }, ...kept], time); };
    for (const minute of [0, 20, 40]) save(start + minute * MIN, true);
    for (let time = start + HOUR; time < now; time += 10 * MIN) save(time);
    expect(kept.filter(({ isMine }) => isMine)).toHaveLength(3);
    for (let minute = 0; minute < 10; minute++) save(now + minute * MIN, true);
    save(now + 3 * HOUR);
    expect(kept.filter(({ isMine }) => isMine).map(({ time }) => time)).toEqual([now + 9 * MIN, ...[40, 20, 0].map((minute) => start + minute * MIN)]);
    for (let i = 0; i < 200; i++) save(now + DAY + i * 20 * MIN, true);
    expect(kept.length).toBeLessThan(80);
});
