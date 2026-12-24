// @vitest-environment happy-dom
import { readMotion } from '$core/store/layout/motion';
import { expect, it } from 'vitest';
import { freeCss, isForm, type Free } from '../../ICCPlus/src/lib/store/editor/free';
import type { Choice, Row } from '../../core/store/types';

const free: Free = { x: 10, y: -5, w: 20, text: 1.2 };
const row = (extra: Partial<Free> = {}, choice: object = {}) => ({ id: 'r1', objects: [{ id: 'a', requireds: [], editorFree: { ...free, ...extra }, ...choice }, { id: 'b', requireds: [] }] }) as unknown as Row;

it('writes nothing for a game without loose cards', () => {
    expect(freeCss([{ id: 'r', objects: [{ id: 'a' } as Choice] } as Row])).toBe('');
});
it('places only the loose card, inside its own row', () => {
    const css = freeCss([row()]);
    expect(css).toContain('left: 10cqw; top: -5cqw; width: 20cqw');
    expect(css).toContain('.row-bg-r1 ');
    expect(css).not.toContain('.choice-b');
    expect(css).toMatch(/max-width: 700px\) \{\n[^}]*position: relative/); // a list again on phones
});
it('a picture lets clicks through and is not on phones; with a requirement it comes and goes', () => {
    expect(freeCss([row({ isBare: true }, { isNotSelectable: true })])).toMatch(/--through, none\)[\s\S]*display: none/);
    expect(freeCss([row({ isBare: true })])).not.toContain('--through');
    expect(freeCss([row({ isBare: true }, { requireds: [{}] })])).toContain('.choice-disabled) { opacity: var(--waits, 0)');
});
it('takes only polygons as forms and only motion as motion', () => {
    expect([isForm('circle'), isForm('0 0, 100 0, 50 100'), isForm('0 0, 1 1'), isForm('0 0) } body { x: (')]).toEqual([true, true, false, false]);
    expect(freeCss([row({ form: '0 0, 100 0, 50% 100%' })])).toContain('polygon(0% 0%, 100% 0%, 50% 100%)');
    expect(readMotion('@keyframes x { from { translate: 0 0; position: fixed } 50%, 60% { scale: 1.1; background: url(//x) } to { color: red } }')).toBe('from { translate: 0 0 }\n50%, 60% { scale: 1.1 }');
    expect(readMotion('</style><script>')).toBeUndefined();
    expect(freeCss([row({ move: 'own', motion: '50% { scale: 2 }', seconds: 3 })])).toMatch(/@keyframes brew-own-a \{[\s\S]*brew-own-a 3s/);
});
