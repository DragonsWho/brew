// Which pictures of a project are made lighter for the players, and for what width. The encoder itself runs in the walk-through.
import { expect, it } from 'vitest';
import { canLighten, pictureBytes, pictures, widthFor } from '$lib/store/editor/lighten';

const packed = (type: string, start = '', size = 6000) => `data:image/${type};base64,${Buffer.concat([Buffer.from(start), Buffer.alloc(size, 7)]).toString('base64')}`;

it('moving pictures, drawings, small and light ones stay', () => {
    for (const type of ['png', 'jpeg', 'webp', 'bmp']) expect(canLighten(packed(type)), type).toBe(true);
    for (const type of ['gif', 'svg+xml', 'avif']) expect(canLighten(packed(type)), type).toBe(false);
    expect(canLighten(packed('webp', 'RIFF....WEBPVP8X..........ANIM'))).toBe(false);
    expect(canLighten(packed('png', '\x89PNG....IHDR.............acTL'))).toBe(false);
    expect([canLighten('https://example.com/a.png'), canLighten('images/a.png'), canLighten(''), canLighten(packed('png', '', 60))]).toEqual([false, false, false, false]);
});
it('a card asks for its share of the page, a pattern for all of itself', () => {
    expect([widthFor(1), widthFor(1 / 3), widthFor(1 / 12)]).toEqual([1920, 960, 640]);
    const [a, b, c, d] = ['jpeg', 'png', 'webp', 'bmp'].map((type) => packed(type));
    const project = {
        styling: { backgroundImage: a, isBackgroundRepeat: true, objectBorderImage: b, objectBorderImageRepeat: 'stretch' },
        rows: [{ image: d, objectWidth: 'col-md-4', styling: { rowBackgroundImage: b, objectBorderImageRepeat: 'stretch' }, objects: [{ image: c, objectWidth: '', addons: [{ image: c }] }, { image: c, objectWidth: 'col-12' }, { image: 'https://example.com/a.png' }] }],
    };
    expect(pictures(project).map(({ key, width }) => [key, width])).toEqual([
        ['backgroundImage', Infinity], ['image', 1920], ['rowBackgroundImage', 1920], ['image', 960], ['image', 960], ['image', 1920]]);
    expect(pictureBytes(project)).toBe(24000);
});
