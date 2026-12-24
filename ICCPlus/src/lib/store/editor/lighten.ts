// Lighter copies of the pictures that are packed into a project: no larger than the game ever shows them, as AVIF. For what is given
// to players and, later, for the server; the author's own project keeps its pictures unless asked otherwise.
import { widthToNum } from '$core/store/layout/width';

export type Progress = (done: number, all: number) => void;
export type Lightened = { count: number; before: number; after: number };
type Job = { node: any; key: string; src: string; width: number };

const PAGE = 1920; // no page is laid out wider for its pictures
const LEAST = 640; // a card takes the whole width of a phone
/** Half as many pixels again as its place on a wide page: sharp on dense screens too. */
export const widthFor = (share: number) => Math.min(PAGE, Math.max(LEAST, Math.ceil(PAGE * share * 1.5)));

const bytes = (src: string) => Math.round((src.length - src.indexOf(',') - 1) * .75);
/** Moving pictures, drawings and what is AVIF already stay as they are. */
export function canLighten(src: string) {
    if (src.length < 4000) return false;
    const type = /^data:image\/([\w.+-]+)[;,]/.exec(src.slice(0, 40))?.[1];
    if (!type || !['png', 'jpeg', 'jpg', 'webp', 'bmp'].includes(type)) return false;
    if (type !== 'png' && type !== 'webp') return true;
    const from = src.indexOf(',') + 1;
    try { return !/ANIM|acTL/.test(atob(src.slice(from, from + 3200))); } catch { return false; }
}

/** Every packed picture of a project with the width it is shown at. */
export function pictures(project: any): Job[] {
    const jobs: Job[] = [];
    const take = (node: any, key: string, width: number) => { if (typeof node?.[key] === 'string' && canLighten(node[key])) jobs.push({ node, key, src: node[key], width }); };
    // A picture of the scenes is as large as the largest place it has; pixel art stays as it is drawn.
    const wide = new Map<string, number>();
    const layers = (scene: any, share: number) => {
        for (const layer of scene?.layers ?? []) for (const { picture } of layer.pictures ?? []) wide.set(picture, Math.max(wide.get(picture) ?? 0, scene.isPixel ? Infinity : layer.isCover ? PAGE * share : widthFor(share * (layer.w ?? 100) / 100)));
    };
    const backdrops = (styling: any, card: number) => {
        // A pattern is laid at its own size.
        const isPattern = Object.keys(styling ?? {}).some((key) => /^is\w*BackgroundRepeat$/.test(key) && styling[key]);
        for (const key of ['backgroundImage', 'rowBackgroundImage']) take(styling, key, isPattern ? Infinity : PAGE);
        for (const key of ['objectBackgroundImage', 'addonBackgroundImage']) take(styling, key, isPattern ? Infinity : card);
    };
    backdrops(project.styling, PAGE);
    layers(project.scene, 1);
    for (const group of [...project.rowDesignGroups ?? [], ...project.objectDesignGroups ?? []]) backdrops(group.styling, PAGE);
    for (const row of [...project.rows ?? [], ...project.backpack ?? []]) {
        take(row, 'image', PAGE);
        layers(row.scene, 1);
        const own = (choice: any) => widthFor(widthToNum((row.overrideWidth ? '' : choice.objectWidth) || row.objectWidth));
        backdrops(row.styling, widthFor(widthToNum(row.objectWidth)));
        for (const choice of row.objects ?? []) {
            take(choice, 'image', own(choice));
            layers(choice.scene, Math.min(1, own(choice) / PAGE));
            take(choice, 'bgImage', PAGE);
            backdrops(choice.styling, own(choice));
            for (const addon of choice.addons ?? []) take(addon, 'image', own(choice));
        }
    }
    for (const one of project.pictures ?? []) if (wide.get(one.id) !== Infinity) take(one, 'image', wide.get(one.id) ?? PAGE);
    return jobs;
}

const made = new Map<number, Map<string, string>>(); // by width, by picture; '' = it would not be lighter
const toURL = (blob: Blob) => new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result as string);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
});

/** Changes `project` in place. A picture that cannot be made lighter stays. */
export async function lighten(project: any, onprogress?: Progress): Promise<Lightened> {
    const jobs = pictures(project), waiting = new Map<string, Job>();
    const knownFor = (width: number) => made.get(width) ?? made.set(width, new Map()).get(width)!;
    for (const job of jobs) if (!knownFor(job.width).has(job.src)) waiting.set(`${job.width} ${job.src}`, job);
    const queue = [...waiting.values()], all = queue.length;
    let done = 0;
    if (all) onprogress?.(0, all);
    const run = async () => {
        const worker = new Worker(new URL('./lighten.worker.ts', import.meta.url), { type: 'module' });
        try {
            for (let job; (job = queue.shift()); ) {
                const { src, width } = job;
                const blob = await new Promise<Blob | undefined>((answer, fail) => {
                    worker.onmessage = ({ data }) => { if (data.error) console.warn('A picture stays as it is:', data.error); answer(data.blob); };
                    worker.onerror = (e) => fail(new Error(e.message || 'The picture worker did not start'));
                    worker.postMessage({ id: 0, src, width });
                });
                const light = blob && blob.size < bytes(src) * .9 ? await toURL(blob) : '';
                knownFor(width).set(src, light);
                onprogress?.(++done, all);
            }
        } finally {
            worker.terminate();
        }
    };
    await Promise.all(Array.from({ length: Math.min(all, 4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) }, run));

    let count = 0, before = 0, after = 0;
    for (const job of jobs) {
        const light = knownFor(job.width).get(job.src);
        if (!light) continue;
        job.node[job.key] = light;
        count++;
        before += bytes(job.src);
        after += bytes(light);
    }
    return { count, before, after };
}
/** How much of the project is pictures. */
export function pictureBytes(project: any) {
    const seen = new Set(pictures(project).map(({ src }) => src));
    return [...seen].reduce((sum, src) => sum + bytes(src), 0);
}
