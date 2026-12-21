import { describe, it, expect } from 'vitest';
import { parseLink, gameBase, cardQuery, viewerScripts, appFromCore, engineOf, detect } from '$lib/compat/detect';

describe('compat: links', () => {
    it('card links go to the API, by slug or id', () => {
        expect(parseLink('https://cyoa.cafe/game/fluffy-tail')).toEqual({ kind: 'card', key: 'fluffy-tail' });
        expect(parseLink('https://www.cyoa.cafe/game/ogrz7iavze5boli?x=1#c')).toEqual({ kind: 'card', key: 'ogrz7iavze5boli' });
        expect(decodeURIComponent(cardQuery('a"b'))).toContain('(slug="ab"||id="ab")');
    });
    it('any other address is the game folder', () => {
        expect(parseLink('https://infaera.cyoa.cafe/projectharahel0-5/')).toEqual({ kind: 'game', base: 'https://infaera.cyoa.cafe/projectharahel0-5/' });
        expect(gameBase(new URL('https://x.neocities.org/game/index.html?a=1'))).toBe('https://x.neocities.org/game/');
        expect(gameBase(new URL('https://x.neocities.org/game'))).toBe('https://x.neocities.org/game/');
        expect(gameBase(new URL('https://x.neocities.org/game/project.json'))).toBe('https://x.neocities.org/game/');
    });
    it('rejects non-web input', () => {
        expect(parseLink('not a url')).toBeNull();
        expect(parseLink('file:///tmp/game/')).toBeNull();
    });
});

describe('compat: engine', () => {
    const v2html = '<script src=./js/chunk-vendors.1.js></script><script type=module src="./js/app.CMYZYeZY.js"></script><script nomodule src=./js/app-legacy.Do6gDn-x.js></script>';
    it('finds the main viewer bundle, not vendors or legacy', () => {
        expect(viewerScripts(v2html)).toEqual(['./js/app.CMYZYeZY.js']);
        expect(viewerScripts('<script src=./js/app.c533aa25.js>')).toEqual(['./js/app.c533aa25.js']);
    });
    it('follows the 2.9+ core.js loader to the app bundle', () => {
        expect(viewerScripts('<script src="./js/core.js"></script><script>x</script>')).toEqual(['./js/core.js']);
        expect(appFromCore("add('script', { type: 'module', src: basePath + './js/app.CUl7Y1v_.js', crossorigin: '' });")).toBe('js/app.CUl7Y1v_.js');
        expect(appFromCore("var n = basePath + './js/app-legacy.Do6gDn-x.js'")).toBeNull();
    });
    it('reads the version every v2 build embeds', () => {
        expect(engineOf('js/app.x.js', 'a=1,ht="2.9.16",ft={selFilterBlurIsOn:!1}')).toMatchObject({ line: '2', version: '2.9.16' });
        expect(engineOf('js/app.c533aa25.js', 'Gt="2.0.0-beta-0.9",Et={selFilterBlurIsOn:!1}')).toMatchObject({ line: '2', version: '2.0.0-beta-0.9' });
        expect(engineOf('js/app.x.js', 'bt=-1,$w="2.10.8",I$={selFilterBlurIsOn:!1}')).toMatchObject({ line: '2', version: '2.10.8' });
    });
    it('vue-cli bundle name = 1.x; anything else unknown', () => {
        expect(engineOf('https://g/js/app.c533aa25.js', 'var x')).toMatchObject({ line: '1' });
        expect(engineOf('https://g/js/app.js', 'var x')).toMatchObject({ line: 'unknown' });
    });
    it('detect() reads html, bundle and project stamp; missing files are not errors', async () => {
        const files: Record<string, string> = {
            'https://g.cyoa.cafe/a/': v2html,
            'https://g.cyoa.cafe/a/js/app.CMYZYeZY.js': 'ct="2.6.8",ut={selFilterBlurIsOn:0}',
            'https://g.cyoa.cafe/a/project.json': JSON.stringify({ rows: [], version: '2.6.7' }),
        };
        const f = async (u: string) => ({ ok: u in files, text: async () => files[u] });
        expect(await detect('https://g.cyoa.cafe/a/', f)).toEqual({
            base: 'https://g.cyoa.cafe/a/',
            engine: { line: '2', version: '2.6.8', bundle: 'https://g.cyoa.cafe/a/js/app.CMYZYeZY.js' },
            stamp: '2.6.7',
            projectUrl: 'https://g.cyoa.cafe/a/project.json',
        });
        expect(await detect('https://none/', async () => ({ ok: false, text: async () => '' })))
            .toEqual({ base: 'https://none/', engine: null, stamp: '', projectUrl: null });
    });
});
