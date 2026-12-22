// Small copies of the pictures of the cards for folded rows: a page of folded rows shows hundreds at once, and the
// pictures themselves are often thousands of pixels wide. Made only for what is on the screen.
import type { Attachment } from 'svelte/attachments';

const WIDTH = 96;
const made = new WeakMap<object, { src: string; url: string }>(); // by card: gone with it
const waiting = new Map<Element, () => Promise<void>>();
let working = 0;

/** What came on the screen last is made first. */
async function work() {
    if (working >= 4) return;
    working++;
    for (let next; (next = [...waiting].at(-1)); ) {
        waiting.delete(next[0]);
        await next[1]();
    }
    working--;
}

async function shrink(src: string) {
    const image = new Image();
    image.src = src;
    try {
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(WIDTH, image.naturalWidth);
        canvas.height = Math.max(1, Math.round(canvas.width * Math.min(4, image.naturalHeight / image.naturalWidth)));
        const context = canvas.getContext('2d')!;
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.width * image.naturalHeight / image.naturalWidth);
        const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', .8));
        return blob ? URL.createObjectURL(blob) : src;
    } catch (error) {
        // A picture of another site may be shown but not read.
        return error instanceof DOMException && error.name === 'SecurityError' ? src : undefined;
    }
}

const seen = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) if (isIntersecting) {
        seen!.unobserve(target);
        const make = asked.get(target);
        if (make) waiting.set(target, make);
    }
    for (let i = 0; i < 4; i++) void work();
}, { rootMargin: '300px' });
const asked = new WeakMap<Element, () => Promise<void>>();

/** The picture `src` of `card` as the background of the node; `data-broken` if it cannot be loaded. */
export const thumb = (card: object, src: string): Attachment<HTMLElement> => (node) => {
    const show = (url: string) => { node.style.backgroundImage = `url("${url.replace(/["\\\n]/g, encodeURIComponent)}")`; };
    const old = made.get(card);
    if (old?.src === src) return show(old.url);
    asked.set(node, async () => {
        const url = await shrink(src);
        if (!url) return void (node.dataset.broken = '');
        if (old && old.url !== old.src) URL.revokeObjectURL(old.url);
        made.set(card, { src, url });
        show(url);
    });
    seen?.observe(node);
    return () => { seen?.unobserve(node); waiting.delete(node); };
};
