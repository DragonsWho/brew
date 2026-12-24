// @vitest-environment happy-dom
// Drawings and motions for a scene as an AI sends them.
import { expect, it } from 'vitest';
import { nameOfSteps, readMotion } from '$core/store/layout/motion';
import { codeOf, isDrawing, readDrawing } from '$lib/store/editor/scene-draw';

it('finds the drawing in an answer and leaves its motion', () => {
    const image = readDrawing('Here it is, “ёлка”:\n```svg\n<svg viewBox="0 0 60 90"><style>@keyframes a { 50% { opacity:.5 } } g { animation:a 3s infinite }</style><g><path d="M0 0h9v9z"/></g></svg>\n```\nEnjoy!')!;
    expect(isDrawing(image)).toBe(true);
    const code = codeOf(image);
    expect(code).toContain('@keyframes a');
    expect(code).toMatch(/width="60"/);
    expect(code).toMatch(/xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    expect(readDrawing(code)).toBe(image);
});
it('takes no code that runs or loads', () => {
    const code = codeOf(readDrawing('<svg xmlns="http://www.w3.org/2000/svg" onload="x()"><script>x()</script><image href="https://a.b/c.png"/><use href="#a"/></svg>')!);
    expect(code).not.toMatch(/script|onload|https:/);
    expect(code).toContain('#a');
    expect(readDrawing('no drawing here')).toBeUndefined();
});
it('keeps of a motion only what moves', () => {
    const steps = readMotion('@keyframes x { 0%, 100% { transform:none; background:url(x) } 50% { transform:rotate(3deg) } }')!;
    expect(steps).toBe('0%, 100% { transform:none }\n50% { transform:rotate(3deg) }');
    expect(nameOfSteps(steps)).toMatch(/^own-\w+$/);
    expect(readMotion('hello')).toBeUndefined();
});
