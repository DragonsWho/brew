// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { safeLoader } from '$core/loader/art';
import { fieldsOf, hasOwnTitle, loaderOf, STOCK_RING, writeLoader } from '$core/loader/config';
import { loadedPart, loadedText, loadingScreen } from '$core/loader/progress';
import { FIRST_LOADER, loaderCss, LOADERS, OWN } from '$core/loader/styles';
import type { ViewerConfig } from '$core/store/types';

const config = (more: Partial<ViewerConfig> = {}) => ({ title: 'CYOA Plus 2', favicon: '', useSeparateImages: false, useLocalViewer: false, ...STOCK_RING, ...more }) as ViewerConfig;
const CSS = ':root {\n\t--bg: #232428;\n}\nbody { margin: 0; }';
const element = () => { const it = document.createElement('div'); it.id = 'indicator'; return it; };

describe('the loading screen of a game', () => {
    it('is ours where nobody has chosen one', () => {
        expect(loaderOf(config(), 'Game').loader?.id).toBe(FIRST_LOADER);
        expect(loaderOf(config(), 'Game')).toMatchObject({ type: 'ind1', text: '', back: 'plain' });
    });
    it('stays the ring of its author, written as before', () => {
        const it = loaderOf(config({ loadingCircleColor: '#ff0000', loadingType: 'ind3', loadingBgImage: 'images/Loading.png' }), 'Game'), to = element();
        expect(it.loader).toBeUndefined();
        const css = writeLoader(to, CSS, it);
        expect(to.outerHTML).toBe('<div id="indicator" class="ind3"><div>Loading</div></div>');
        expect(css).toContain('--circle:#ff0000');
        expect(css).toContain('--bgImg:url("../images/Loading.png")');
        expect(css).not.toContain('.loader');
    });
    it('is ours, too, where the style is one we do not know', () => expect(loaderOf(config({ loadingStyle: 'gone' }), 'Game').loader?.id).toBe(FIRST_LOADER));
    it('is a wheel by its settings, whatever a project says', () => {
        const wheel = (loadingWheel: any) => loaderOf(config({ loadingStyle: 'wheel', loadingWheel }), 'Game').loader!;
        expect(wheel({ count: 7, shape: 'dots' }).art.match(/<svg/g)).toHaveLength(8);
        expect(wheel({ count: 1e9 }).art.match(/<svg/g)).toHaveLength(25);
        expect(wheel({ speed: '1s} body{display:none' }).css).toBe(wheel(undefined).css);
        expect(wheel({ isFilling: true }).css).not.toContain('animation');
        expect(wheel({ shape: 'cat' }).art).toContain('class="head"');
    });
    it('has the drawing and the colors that were chosen', () => {
        for (const loader of LOADERS) {
            const it = loaderOf(config({ ...fieldsOf(loader), loadingCircleColor: '#123456' }), 'My game'), to = element(), css = writeLoader(to, CSS, it);
            expect(to.classList.contains(`loader-${loader.id}`)).toBe(true);
            expect(to.classList[0]).toBe(loader.type);
            expect(to.querySelector('.loader-text')!.textContent).toBe({ none: '', title: 'My game', own: 'Loading' }[loader.words]);
            expect(css).toContain('--circle:#123456');
            expect(css).toContain(loader.css);
        }
    });
    it('says the name of the game as plain text, and stands where it was put', () => {
        const to = element();
        writeLoader(to, CSS, safeLoader(config({ ...fieldsOf(LOADERS[0]), loadingWords: 'title', loadingPlace: 'low' }), 'Sword & <b>Sorcery'));
        expect(to.querySelector('.loader-text')!.textContent).toBe('Sword & <b>Sorcery');
        expect(to.className).toContain('loader-named loader-low');
    });
    it('has a background: a pattern, or a picture from its file, dimmed', () => {
        const css = (more: Partial<ViewerConfig>) => writeLoader(element(), CSS, loaderOf(config({ ...fieldsOf(LOADERS[0]), ...more }), 'Game'));
        expect(css({ loadingBack: 'lines' })).toContain('repeating-linear-gradient');
        const picture = css({ loadingBack: 'picture', loadingBgImage: 'images/Loading.webp', loadingBgDim: 100, loadingBgBlur: 4 });
        expect(picture).toContain('linear-gradient(#151515ff, #151515ff), url("../images/Loading.webp")');
        expect(picture).toContain('blur(4px)');
        expect(css({ loadingBack: 'picture', loadingBgImage: 'https://a.b/c.png' })).toContain('url("https://a.b/c.png")');
    });
    // What of it is let through is looked at in a browser (tools/difftest/loader.mjs): DOMPurify does not work in happy-dom.
    it('can be a drawing of the author, with CSS after all other', () => {
        const own = (more: Partial<ViewerConfig>) => { const to = element(), css = writeLoader(to, CSS, loaderOf(config({ ...fieldsOf(OWN), ...more }), 'Game')); return { html: to.innerHTML, css }; };
        const { html, css } = own({ loadingArt: '<p class="my">x</p>', loadingCss: '.my { opacity:.5; }' });
        expect(html).toContain('<p class="my">x</p>');
        expect(css.trimEnd().endsWith('.my { opacity:.5; }')).toBe(true);
        expect(own({ loadingArtImage: 'images/LoadingArt.png', loadingArtFills: true }).html.match(/<img/g)).toHaveLength(2);
    });
    it('wears the colors of the game until the author chooses others', () => {
        const game = { bg: '#010101', track: '#020202', circle: '#030303', color: '#040404', shadow: '#050505' }, of = (more: Partial<ViewerConfig>, fit: any = () => game) => loaderOf(config(more), 'Game', fit);
        expect(of({}).colors).toBe(game);
        expect(of({}, () => undefined).colors).toBe(LOADERS[0].colors); // a game without colors
        expect(of(fieldsOf(LOADERS[1])).colors).toBe(game);
        expect(of({ ...fieldsOf(LOADERS[1]), loadingColors: 'style' }).colors).toBe(LOADERS[1].colors);
        expect(of({ ...fieldsOf(LOADERS[1]), loadingCircleColor: '#123456' })).toMatchObject({ of: 'own', colors: { circle: '#123456' } });
        expect(of({ loadingCircleColor: '#123456' })).toMatchObject({ loader: undefined, colors: { circle: '#123456' } }); // a ring of ICC
    });
    it('does not pile up when a page is written twice', () => {
        const [a, b] = LOADERS, twice = loaderCss(loaderCss(CSS, '--bg:#000;', a), '--bg:#111;', b);
        expect(twice).toBe(loaderCss(CSS, '--bg:#111;', b));
    });
    it('knows a title of the author from one that was there', () => expect(['', 'CYOA Plus 2', 'CYOA Brew', undefined, 'Mine'].map(hasOwnTitle)).toEqual([false, false, false, false, true]));
});

describe('progress', () => {
    it('says it as ICC did', () => {
        expect(loadedText('ind1', 3.14e6, 1e7)).toBe('3.1 MB');
        expect(loadedText('ind1', 42e3, 0)).toBe('42 KB');
        expect(loadedText('ind2', 5e6, 1e7)).toBe('50.0 %');
        expect(loadedText('ind3', 5e6, 1e7)).toBe('5.0/10.0 MB');
        expect(loadedText('ind2', 5e6, 0)).toBe('5.0 MB');
        expect(loadedPart(5e6, 0)).toBeLessThan(1);
    });
    it('moves the drawing and leaves it in place; a ring is written anew', () => {
        const ours = element();
        writeLoader(ours, CSS, loaderOf(config({ ...fieldsOf(LOADERS[0]), loadingType: 'ind2' }), 'Game'));
        const art = ours.querySelector('.loader-art');
        loadingScreen(ours, 1e7).show(5e6);
        expect(ours.style.getPropertyValue('--part')).toBe('0.5000');
        expect(ours.querySelector('.loader-count')!.textContent).toBe('50 %');
        expect(ours.querySelector('.loader-art')).toBe(art);
        const ring = element();
        ring.className = 'ind1';
        ring.innerHTML = '<div>Loading</div>';
        const screen = loadingScreen(ring, 0);
        screen.show(1e6);
        screen.show(2e6);
        expect(ring.innerHTML).toBe('<div>Loading</div><div>2.0 MB</div>');
    });
});
