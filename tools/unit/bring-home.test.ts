// @vitest-environment happy-dom
// Linked pictures are copied into the game; what cannot be had stays as it was.
import { expect, it } from 'vitest';
import { awayPictures, bringHome } from '$lib/store/editor/bring-home';

const PNG = new Blob([new Uint8Array([0x89, 80, 78, 71])], { type: 'image/png' });
const fetcher = (async (url: string) => {
    if (/gone/.test(url)) throw new TypeError('Failed to fetch');
    return { ok: true, blob: async () => (/page/.test(url) ? new Blob(['<html>'], { type: 'text/html' }) : PNG) };
}) as unknown as typeof fetch;

it('copies all of a game', async () => {
    const link = 'https://a.example/1.png', project = { styling: { backgroundImage: link, backgroundColor: '#fff' }, rows: [{ id: 'r', image: 'data:image/png;base64,AA', titleText: `<img src="${link}?a=1&amp;b=2"> words`,
        objects: [{ id: 'c', image: link, imageLink: link, text: '', addons: [{ image: 'https://gone.example/2.png' }] }] }] } as any;
    expect(awayPictures(project)).toHaveLength(4);
    const { done, failed } = await bringHome(project, undefined, fetcher);
    expect([done, failed.map(({ link }) => link)]).toEqual([3, ['https://gone.example/2.png']]);
    expect(project.styling.backgroundImage).toMatch(/^data:image\/png/);
    expect(project.rows[0].titleText).toMatch(/^<img src="data:image\/png[^"]*"> words$/);
    expect(project.rows[0].objects[0]).not.toHaveProperty('imageLink');
    expect(awayPictures(project)).toHaveLength(1);
});
