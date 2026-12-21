import { describe, it, expect } from 'vitest';
import { newerFields, compareVersions, parseVersion } from '$lib/compat/newer-fields';

const table = { audio: '2.9.0', borderImage: '2.8.0', addonWidth: '2.7.0', bgmWaitTimer: '2.9.16' };

describe('compat: newer fields', () => {
    it('compares versions, betas count as their release', () => {
        expect(parseVersion('2.0.0-beta-0.9')).toEqual([2, 0, 0]);
        expect(compareVersions('2.9.16', '2.9.2')).toBeGreaterThan(0);
        expect(compareVersions('v2.0.0-beta-0.9', '2.0.0')).toBe(0);
        expect(compareVersions('2.10.0', '2.9.16')).toBeGreaterThan(0);
    });
    it('counts only used values, only newer than the engine, sorted', () => {
        const p = {
            audio: 'x.mp3', addonWidth: 3,
            rows: [{ objects: [{ borderImage: 'a.png', audio: '' }, { borderImage: 'b.png', bgmWaitTimer: 0 }] }],
            styling: { bgmWaitTimer: 5, audio: [], borderImage: {} },
        };
        expect(newerFields(p, '2.7.6', table)).toEqual([
            { field: 'borderImage', since: '2.8.0', count: 2 },
            { field: 'audio', since: '2.9.0', count: 1 },
            { field: 'bgmWaitTimer', since: '2.9.16', count: 1 },
        ]);
        expect(newerFields(p, '2.11.4', table)).toEqual([]);
        expect(newerFields({ x: false, y: null }, '2.0.0', table)).toEqual([]);
    });
});

import { newerBaseline, authorNewerFields } from '$lib/compat/newer-fields';
describe('authorNewerFields: defaults added by loading are not the author\'s use', () => {
    const table = { enableSearch: '2.8.0', category: '2.7.0', loadingBgColor: '2.9.0' };
    const raw = { rows: [], category: [{ id: 'c' }] };
    const loaded = { rows: [], category: [{ id: 'c' }], enableSearch: true, loadingBgColor: '#000' };
    const base = { ...newerBaseline({}, loaded, '2.6.0', table), raw: newerBaseline(raw, {}, '2.6.0', table).raw };
    it('right after opening: only what the game file itself uses', () => {
        expect(authorNewerFields(loaded, base, '2.6.0', table).map((f) => f.field)).toEqual(['category']);
    });
    it('a default the author changed counts', () => {
        expect(authorNewerFields({ ...loaded, loadingBgColor: '#fff' }, base, '2.6.0', table).map((f) => f.field)).toEqual(['category', 'loadingBgColor']);
    });
    it('a newer field the loader did not add counts', () => {
        const t2 = { ...table, smallerScreenPx: '2.9.0' };
        expect(authorNewerFields({ ...loaded, smallerScreenPx: 500 }, base, '2.6.0', t2).map((f) => f.field)).toContain('smallerScreenPx');
    });
});
