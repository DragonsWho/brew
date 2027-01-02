// @vitest-environment happy-dom
// A paragraph begins further in only where its lines begin at one edge.
import { expect, it } from 'vitest';
import { textCss } from '$core/shared/item-style';
import type { Styling } from '$core/store/types';

const indent = (values: Partial<Styling>, of: 'objectText' | 'scoreText' = 'objectText') => textCss(values as Styling, of, 'red').indent;

it('indents texts that stand at the left or fill the line', () => {
    expect(indent({ objectTextIndent: 1.5, objectTextAlign: 'left' })).toContain('text-indent: 1.5em; text-indent: 1.5em each-line;');
    expect(indent({ objectTextIndent: 1.5, objectTextAlign: 'justify' })).toContain('1.5em');
    for (const objectTextAlign of ['center', 'right', undefined]) expect(indent({ objectTextIndent: 1.5, objectTextAlign })).toBe('');
});
it('writes nothing for a game without it', () => {
    for (const objectTextIndent of [undefined, 0, -1, 'x; color: red' as never]) expect(indent({ objectTextIndent, objectTextAlign: 'left' })).toBe('');
    expect(indent({ scoreTextAlign: 'left' }, 'scoreText')).toBe('');
});
