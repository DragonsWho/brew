// The first picture of a game, small enough for a list of games.
import type { App } from '$core/store/types';

/** The cover, else the first one of the rows and cards as they stand on the page. */
export const firstPicture = (project: Pick<App, 'rows' | 'editorCover'>): string => {
    if (project.editorCover) return project.editorCover;
    for (const row of project.rows ?? []) {
        const src = row.image || row.objects.find(({ image }) => image)?.image;
        if (src) return src;
    }
    return '';
};
const [WIDTH, HEIGHT] = [144, 112];
/** Cut to the place it has. '' if it cannot be shown. */
export async function small(src: string): Promise<string> {
    const image = new Image();
    if (/^https?:/.test(src)) image.crossOrigin = 'anonymous';
    image.src = src;
    try {
        await image.decode();
        const { naturalWidth: w, naturalHeight: h } = image, share = Math.max(WIDTH / w, HEIGHT / h);
        const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT }), pen = canvas.getContext('2d')!;
        pen.imageSmoothingQuality = 'high';
        // Of a tall one the upper part: there the faces are.
        pen.drawImage(image, (WIDTH - w * share) / 2, (HEIGHT - h * share) / 4, w * share, h * share);
        return canvas.toDataURL('image/webp', .8);
    } catch { return /^https?:/.test(src) && src.length < 500 ? src : ''; } // of another site: shown from there
}
