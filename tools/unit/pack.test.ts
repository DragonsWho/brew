// A project on its way to the account and back: pictures and sounds travel beside it, each once.
import { expect, it } from 'vitest';
import { hashOf, pack, unpack, unzip, zip } from '$lib/store/editor/pack';

const url = (type: string, fill: number, size = 5000) => `data:${type};base64,${Buffer.alloc(size, fill).toString('base64')}`;
const project = () => ({
    rows: [{ image: url('image/avif', 1), objects: [{ image: url('image/avif', 1), text: 'pic:one', title: 'data:image/png;base64, is how it starts' }, { image: url('image/gif', 2) }, { image: 'https://example.com/a.png' }] }],
    soundEffects: [{ data: url('audio/mpeg', 3) }], small: url('image/png', 4, 50), customFonts: [url('text/css', 5)], none: null,
});

it('comes back as it was', async () => {
    const { doc, files } = await pack(project());
    expect([doc.length < 9000, files.size]).toEqual([true, 3]);
    expect(await unzip(await zip(doc))).toBe(doc);
    const asked: string[][] = [];
    const back = await unpack(doc, async (hashes) => {
        asked.push(hashes);
        return new Map(await Promise.all(hashes.map(async (hash) => [hash, new Uint8Array(await files.get(hash)!.arrayBuffer())] as const)));
    });
    expect(back).toEqual({ project: project(), lost: 0 });
    expect(asked).toEqual([[...files.keys()]]);
    for (const [hash, blob] of files) expect(await hashOf(new Uint8Array(await blob.arrayBuffer()))).toBe(hash);
});
it('a missing file is an empty picture and is told', async () => {
    const { doc } = await pack(project()), { project: back, lost } = await unpack(doc, async () => new Map());
    expect([back.rows[0].image, back.rows[0].objects[2].image, lost]).toEqual(['', 'https://example.com/a.png', 3]);
});
