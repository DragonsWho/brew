import { describe, it, expect } from 'vitest';
import { absolutizePaths, restorePaths } from '$lib/compat/paths';

const base = 'https://g.cyoa.cafe/game/';

describe('compat: paths', () => {
    it('makes relative media paths absolute and restores them exactly', () => {
        const orig = {
            backgroundImage: 'bg/main', // no extension, image-like key
            rows: [{ image: './img/a.png', title: 'images/x.webp is a path', choices: [{ image: 'images/x.webp', text: 'hi' }] }],
            audio: ['music/a.mp3'],
            keep: ['data:image/png;base64,AAA', 'https://x.com/a.png', '/abs.png', '#a.png', 'blob:x', ''],
        };
        const app = JSON.parse(JSON.stringify(orig));
        const map = absolutizePaths(app, base);
        expect(app.backgroundImage).toBe(base + 'bg/main');
        expect(app.rows[0].image).toBe(base + 'img/a.png');
        expect(app.rows[0].choices[0].image).toBe(base + 'images/x.webp');
        expect(app.rows[0].title).toBe(orig.rows[0].title);
        expect(app.audio[0]).toBe(base + 'music/a.mp3');
        expect(app.keep).toEqual(orig.keep);
        expect(restorePaths(JSON.parse(JSON.stringify(app)), map)).toEqual(orig);
    });
    it('is a no-op without a map', () => {
        const o = { image: base + 'a.png' };
        expect(restorePaths(o, null)).toEqual({ image: base + 'a.png' });
        expect(restorePaths(o, new Map())).toBe(o);
    });
});
