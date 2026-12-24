// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { fieldsOf, hasOwnTitle, loaderOf, STOCK_RING, writeLoader } from '$core/loader/config';
import { loadedPart, loadedText, loadingScreen } from '$core/loader/progress';
import { FIRST_LOADER, loaderCss, LOADERS, RING } from '$core/loader/styles';
import type { ViewerConfig } from '$core/store/types';

const config = (more: Partial<ViewerConfig> = {}) => ({ title: 'CYOA Plus 2', favicon: '', useSeparateImages: false, useLocalViewer: false, ...STOCK_RING, ...more }) as ViewerConfig;
const CSS = ':root {\n\t--bg: #232428;\n}\nbody { margin: 0; }';
const element = () => { const it = document.createElement('div'); it.id = 'indicator'; return it; };

describe('the loading screen of a game', () => {
    it('is ours where nobody has chosen one', () => {
        expect(loaderOf(config(), 'Game').loader?.id).toBe(FIRST_LOADER);
        expect(loaderOf(config(), 'Game').type).toBe('ind2');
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
    it('can be the stock ring if that is chosen', () => expect(loaderOf(config({ loadingStyle: RING }), 'Game').loader).toBeUndefined());
    it('has the drawing and the colors that were chosen', () => {
        for (const loader of LOADERS) {
            const it = loaderOf(config({ ...fieldsOf(loader), loadingCircleColor: '#123456' }), 'My game'), to = element(), css = writeLoader(to, CSS, it);
            expect(to.classList.contains(`loader-${loader.id}`)).toBe(true);
            expect(to.classList[0]).toBe('ind1');
            expect(to.querySelector('.loader-text')!.textContent).toBe(loader.art ? 'Loading' : 'My game');
            expect(css).toContain('--circle:#123456');
            expect(css).toContain(loader.css);
        }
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
        expect(loadedText('ind2', 5e6, 1e7)).toBe('50.0 %');
        expect(loadedText('ind3', 5e6, 1e7)).toBe('5.0/10.0 MB');
        expect(loadedText('ind2', 5e6, 0)).toBe('5.0 MB');
        expect(loadedPart(5e6, 0)).toBeLessThan(1);
    });
    it('moves the drawing and leaves it in place; a ring is written anew', () => {
        const ours = element();
        writeLoader(ours, CSS, loaderOf(config(), 'Game'));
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
