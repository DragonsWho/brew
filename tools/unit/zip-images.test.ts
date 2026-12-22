import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { NEW_IMAGES, imagesToZip, projectFromZip } from '$lib/store/editor/zip-images';

const image = (n: number, type = 'image/png') => `data:${type};base64,${Buffer.from(`image ${n}`).toString('base64')}`;
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

function project(): any {
  let n = 0;
  const next = (type?: string) => image(++n, type);
  const row = () => ({
    image: next(), styling: { rowBackgroundImage: next(), addonBorderImage: next() },
    objects: [{
      image: next('image/jpeg'), changeBgImage: true, bgImage: next(), styling: { objectBorderImage: next('image/svg+xml') },
      addons: [{ image: next('image/webp'), changeBgImage: true, bgImage: next() }],
    }],
  });
  return {
    styling: { backgroundImage: next(), barBackgroundImage: next(), backpackBgImage: next() },
    pointTypes: [{ image: next(), negativeImage: next() }],
    rows: [row(), row()], backpack: [row()],
    rowDesignGroups: [{ styling: { rowBorderImage: next() } }], objectDesignGroups: [{ styling: { objectBackgroundImage: next() } }],
    viewerConfig: { loadingBgImage: next(), favicon: next('image/x-icon') },
  };
}
const reopen = async (zip: JSZip) => projectFromZip(await JSZip.loadAsync(await zip.generateAsync({ type: 'uint8array' })));

describe('a project with separate images', () => {
  it('comes back from the zip with every image', async () => {
    const source = project();
    const zip = new JSZip();
    const out = copy(source);
    imagesToZip(zip, out);
    expect(out.rows[1].objects[0].image).toBe('images/R2C1.jpeg');
    expect(out.rows[0].styling.rowBackgroundImage).toBe('images/R1_RBg.png');
    // The page and the backpack once shared these names, and one image replaced the other.
    expect(out.backpack[0].objects[0].bgImage).toBe('images/BR1C1_Change.png');
    expect(out.viewerConfig.favicon).toBe('images/favi.ico');
    zip.file('project.json', JSON.stringify(out));
    expect(await reopen(zip)).toEqual(source);
  });

  it('keeps one file for equal images', () => {
    const zip = new JSZip();
    const out: any = { styling: {}, rows: [{ image: image(1), objects: [] }, { image: image(1), objects: [] }] };
    imagesToZip(zip, out);
    expect(out.rows.map((row: any) => row.image)).toEqual(['images/R1.png', 'images/R1.png']);
  });

  it('moves only the images of the loading page when asked', () => {
    const out = project();
    imagesToZip(new JSZip(), out, { onlyViewer: true });
    expect(out.rows).toEqual(project().rows);
    expect(out.viewerConfig.loadingBgImage).toBe('images/Loading.png');
  });
});

describe('a zip made elsewhere', () => {
  it('gives the images of the bar, the backpack and the points too', async () => {
    const zip = new JSZip();
    zip.file('game/project.json', JSON.stringify({
      styling: { barBackgroundImage: 'images/bar.png', backpackBgImage: './images/pack.jpg' },
      pointTypes: [{ image: 'images/gold.png', negativeImage: 'images/none.png' }], rows: [{ image: 'https://a.b/c.png', title: 'images/bar.png' }],
    }));
    zip.file('game/manifest.json', '{}');
    zip.file('game/images/bar.png', 'bar').file('game/images/pack.jpg', 'pack').file('game/images/gold.png', 'gold');
    const out = await reopen(zip);
    const packed = (text: string, type: string) => `data:${type};base64,${Buffer.from(text).toString('base64')}`;
    expect(out).toEqual({
      styling: { barBackgroundImage: packed('bar', 'image/png'), backpackBgImage: packed('pack', 'image/jpeg') },
      pointTypes: [{ image: packed('gold', 'image/png'), negativeImage: 'images/none.png' }], rows: [{ image: 'https://a.b/c.png', title: 'images/bar.png' }],
    });
  });

  it('leaves a game with its own engine its own paths', async () => {
    const zip = new JSZip();
    const out: any = { cafeicc: { base: 'https://a.b/' }, styling: {}, rows: [{ image: 'images/R1.png', objects: [{ image: image(5) }] }] };
    imagesToZip(zip, out, { folder: NEW_IMAGES });
    expect(out.rows[0].objects[0].image).toBe('images/new_R1C1.png');
    zip.file('images/R1.png', 'the old one').file('project.json', JSON.stringify(out));
    const back = await reopen(zip);
    expect(back.rows[0].image).toBe('images/R1.png');
    expect(back.rows[0].objects[0].image).toBe(image(5));
  });

  it('is nothing without a project', async () => expect(await reopen(new JSZip().file('a.png', 'x'))).toBeNull());
});
