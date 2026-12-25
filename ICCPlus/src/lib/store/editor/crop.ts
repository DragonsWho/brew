// A picture moved, enlarged and turned inside a frame, and the cut made of it. The cut replaces the picture, so the game looks the
// same in every viewer; the whole picture stays in memory until the editor is closed.
import { t } from './words.svelte';

export type Size = { width: number; height: number };
/** The point of the picture in the middle of the frame (0 … 1), how much larger than needed to fill it, degrees. */
export type View = { x: number; y: number; zoom: number; angle: number };
export type Shape = { picture: Size; ratio: number };
export const WHOLE: View = { x: .5, y: .5, zoom: 1, angle: 0 };

const turned = (angle: number) => { const a = angle * Math.PI / 180; return [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))]; };
/** The frame in pixels of the picture. */
export function frameIn({ picture: { width, height }, ratio }: Shape, { zoom, angle }: View): Size {
    const [cos, sin] = turned(angle);
    const w = Math.min(width / (cos + sin / ratio), height / (sin + cos / ratio)) / zoom;
    return { width: w, height: w / ratio };
}
/** The nearest view that leaves no empty corner in the frame. */
export function clampView(shape: Shape, view: View): View {
    const zoom = Math.min(8, Math.max(1, view.zoom));
    const { width: w, height: h } = frameIn(shape, { ...view, zoom });
    const [cos, sin] = turned(view.angle);
    const { width, height } = shape.picture;
    const hold = (at: number, half: number) => half >= .5 ? .5 : Math.min(1 - half, Math.max(half, at));
    return { zoom, angle: view.angle, x: hold(view.x, (w * cos + h * sin) / 2 / width), y: hold(view.y, (w * sin + h * cos) / 2 / height) };
}
/** Moved by pixels of the frame on the screen. */
export function moveView(shape: Shape, view: View, dx: number, dy: number, frameWidth: number): View {
    const scale = frameIn(shape, view).width / frameWidth, a = -view.angle * Math.PI / 180;
    return clampView(shape, { ...view, x: view.x - (dx * Math.cos(a) - dy * Math.sin(a)) * scale / shape.picture.width, y: view.y - (dx * Math.sin(a) + dy * Math.cos(a)) * scale / shape.picture.height });
}

export function cut(image: HTMLImageElement, shape: Shape, view: View, { largest = 1600, quality = .9 } = {}): string {
    const { width, height } = frameIn(shape, view);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(Math.min(width, largest)));
    canvas.height = Math.max(1, Math.round(canvas.width * height / width));
    const ctx = canvas.getContext('2d')!;
    const scale = canvas.width / width;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale, scale);
    ctx.rotate(view.angle * Math.PI / 180);
    ctx.drawImage(image, -view.x * shape.picture.width, -view.y * shape.picture.height);
    const made = canvas.toDataURL('image/webp', quality);
    return made.startsWith('data:image/webp') ? made : canvas.toDataURL('image/png'); // Safari makes no WebP
}

/** Loaded for cutting; an error if it moves, or if its site does not give it away. */
export async function openPicture(src: string): Promise<HTMLImageElement> {
    const blob = await fetch(src).then((res) => res.ok ? res.blob() : Promise.reject()).catch(() => { throw new Error(t('This picture is on another site that does not allow changing it. Save it and add the file.')); });
    if (blob.type === 'image/gif') throw new Error(t('A moving picture would stop moving when it is cut. Change its width instead.'));
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.src = url;
    try { await image.decode(); } catch { throw new Error(t('This file is not a picture.')); } finally { URL.revokeObjectURL(url); }
    if (!image.naturalWidth) throw new Error(t('This picture has no size of its own.'));
    return image;
}

/** What a cut was made of: the whole picture and the view, by the cut. */
const wholes = new Map<string, { src: string; view: View }>();
export const wholeOf = (image: string) => wholes.get(image);
export const keepWhole = (image: string, src: string, view: View) => wholes.set(image, { src, view });
