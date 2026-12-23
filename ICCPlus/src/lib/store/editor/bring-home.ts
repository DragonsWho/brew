// The linked pictures of an opened game are copied into it: a game with pictures on other sites loses them sooner or later. The browser of the
// author fetches them. Some sites let no other page read theirs: such a one is copied there by hand and pasted on the card (PictureTools.svelte).

const isAway = (value: unknown): value is string => typeof value === 'string' && /^(https?:)?\/\//i.test(value.trim());
const toURL = (blob: Blob) => new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result as string);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
});

/** The picture behind a link; undefined: it is gone, is no picture, or its site lets no other page read it. */
async function fetchPicture(link: string, fetcher: typeof fetch): Promise<string | undefined> {
    try {
        const answer = await fetcher(link.replace(/^\/\//, 'https://'), { credentials: 'omit', referrerPolicy: 'no-referrer' }), blob = answer.ok ? await answer.blob() : undefined;
        if (blob?.type.startsWith('image/')) return await toURL(blob);
    } catch { /* told by the caller */ }
}

type Place = { link: string; put: (src: string) => void; id?: string };
/** Every picture of a project that is on another site. */
export function awayPictures(project: any): Place[] {
    const found: Place[] = [];
    const field = (node: any, key: string, id?: string) => {
        if (isAway(node?.[key])) found.push({ link: node[key].trim(), id, put: (src) => { node[key] = src; if (key === 'image') delete node.imageLink; } });
    };
    const styling = (node: any, id?: string) => { for (const key of Object.keys(node ?? {})) if (/Image$/.test(key)) field(node, key, id); };
    const text = (node: any, key: string, id?: string) => {
        if (typeof node?.[key] !== 'string' || !/<img/i.test(node[key])) return;
        for (const [, , link] of node[key].matchAll(/<img\b[^>]*?\bsrc\s*=\s*(["'])((?:https?:)?\/\/.*?)\1/gi)) found.push({ link: link.replace(/&amp;/g, '&'), id, put: (src) => { node[key] = node[key].split(link).join(src); } });
    };
    styling(project.styling);
    for (const group of [...project.rowDesignGroups ?? [], ...project.objectDesignGroups ?? []]) styling(group.styling);
    for (const point of project.pointTypes ?? []) for (const key of ['image', 'negativeImage']) field(point, key);
    for (const row of [...project.rows ?? [], ...project.backpack ?? []]) {
        field(row, 'image', row.id);
        styling(row.styling, row.id);
        text(row, 'titleText', row.id);
        for (const choice of row.objects ?? []) {
            for (const key of ['image', 'bgImage']) field(choice, key, choice.id);
            styling(choice.styling, choice.id);
            text(choice, 'text', choice.id);
            for (const addon of choice.addons ?? []) { field(addon, 'image', choice.id); text(addon, 'text', choice.id); }
        }
    }
    return found;
}

/** Fetches them all, each link once, a few at a time. What could not be had stays as it was. */
export async function bringHome(project: any, onprogress?: (done: number, all: number) => void, fetcher: typeof fetch = fetch): Promise<{ done: number; failed: Place[] }> {
    const places = awayPictures(project), links = [...new Set(places.map(({ link }) => link))], failed: Place[] = [];
    let next = 0, done = 0;
    await Promise.all(Array.from({ length: 4 }, async () => {
        while (next < links.length) {
            const link = links[next++], mine = places.filter((place) => place.link === link);
            const src = await fetchPicture(link, fetcher);
            if (src) for (const place of mine) place.put(src);
            else failed.push(...mine);
            onprogress?.(++done, links.length);
        }
    }));
    return { done: places.length - failed.length, failed };
}
