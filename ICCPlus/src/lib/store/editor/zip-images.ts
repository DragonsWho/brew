// The images of a project as files of a zip: written out on export, put back on loading.
import type JSZip from 'jszip';
import { getDataURL, isDataURL } from '$core/store/format/schema';
import type { App, Row } from '$core/store/types';

/** Where a game with its own engine gets new images: its folder already has files named like ours. */
export const NEW_IMAGES = 'images/new_';

const MIME: Record<string, string> = { jpg: 'image/jpeg', svg: 'image/svg+xml', ico: 'image/x-icon' };
const EXT: Record<string, string> = { 'svg+xml': 'svg', 'vnd.microsoft.icon': 'ico', 'x-icon': 'ico' };

const extOf = (dataURL: string) => {
    const type = dataURL.match(/^data:[^/;,]+\/([^;,]+)/)?.[1] ?? 'png';
    return EXT[type] ?? type;
};

// Style field -> the end of its file name.
const ADDON = { addonBackgroundImage: 'ABg', addonBorderImage: 'AB' };
const CHOICE = { objectBackgroundImage: 'OBg', objectBorderImage: 'OB', ...ADDON };
const ROW = { rowBackgroundImage: 'RBg', rowBorderImage: 'RB', ...CHOICE };
const PAGE = { backgroundImage: 'Bg', ...ROW };

/** Moves the images packed into `project` (changed in place) to files under `folder`; equal images share a file.
 *  The images of the point bar, the backpack and the points stay inside: upstream's editor would lose them on loading. */
export function imagesToZip(zip: JSZip, project: App, { folder = 'images/', onlyViewer = false } = {}) {
    const paths = new Map<string, string>();
    const move = (obj: any, key: string, name: string) => {
        const image = obj?.[key];
        if (!image || !isDataURL(image)) return;
        let path = paths.get(image);
        if (!path) {
            path = `${folder}${name}.${extOf(image)}`;
            paths.set(image, path);
            zip.file(path, getDataURL(image), { base64: true });
        }
        obj[key] = path;
    };
    const moveStyle = (styling: any, keys: Record<string, string>, prefix = '') => {
        for (const key in keys) move(styling, key, prefix + keys[key]);
    };
    const moveRows = (rows: Row[] | undefined, prefix: string) => rows?.forEach((row, i) => {
        const r = `${prefix}${i + 1}`;
        moveStyle(row.styling, ROW, `${r}_`);
        move(row, 'image', r);
        row.scene?.layers.forEach((layer, k) => move(layer, 'image', `${r}L${k + 1}`));
        row.objects?.forEach((choice, j) => {
            const c = `${r}C${j + 1}`;
            moveStyle(choice.styling, CHOICE, `${c}_`);
            move(choice, 'image', c);
            if (choice.changeBgImage) move(choice, 'bgImage', `${c}_Change`);
            choice.addons?.forEach((addon, k) => {
                move(addon, 'image', `${c}A${k + 1}`);
                if (addon.changeBgImage) move(addon, 'bgImage', `${c}A${k + 1}_Change`);
            });
        });
    });

    if (!onlyViewer) {
        moveStyle(project.styling, PAGE);
        project.scene?.layers.forEach((layer, k) => move(layer, 'image', `L${k + 1}`));
        moveRows(project.rows, 'R');
        moveRows(project.backpack, 'BR');
        project.rowDesignGroups?.forEach((group, i) => moveStyle(group.styling, ROW, `RD${i + 1}_`));
        project.objectDesignGroups?.forEach((group, i) => moveStyle(group.styling, CHOICE, `OD${i + 1}_`));
    }
    move(project.viewerConfig, 'loadingBgImage', 'Loading'); // an old engine's file has no viewerConfig
    move(project.viewerConfig, 'favicon', 'favi');
}

/** The project of a zip as raw JSON, its image files packed back into it; null if there is none.
 *  A game that keeps its own engine also keeps its own paths, they lead to the game's folder. Only the author's new images are packed. */
export async function projectFromZip(zip: JSZip): Promise<any | null> {
    const jsons = Object.values(zip.files).filter((file) => !file.dir && file.name.endsWith('.json'));
    const isMain = (name: string) => /(^|\/)project\.json$/.test(name);
    const main = jsons.filter((file) => isMain(file.name)).sort((a, b) => a.name.length - b.name.length)[0] ?? jsons.at(-1);
    if (!main) return null;

    const project = JSON.parse(await main.async('string'));
    const folder = main.name.slice(0, main.name.lastIndexOf('/') + 1);
    const isPacked = (path: string) => !project.cafeicc || path.startsWith(NEW_IMAGES);
    const images = new Map<string, Promise<string>>();
    const pack = async (obj: any, key: string) => {
        const file = zip.file(folder + obj[key].replace(/^\.\//, ''));
        if (!file) return;
        if (!images.has(file.name)) images.set(file.name, file.async('base64').then((data) => {
            const ext = file.name.split('.').pop()!.toLowerCase();
            return `data:${MIME[ext] ?? `image/${ext}`};base64,${data}`;
        }));
        obj[key] = await images.get(file.name);
    };
    const jobs: Promise<void>[] = [];
    const walk = (node: any) => {
        for (const key in node) {
            const value = node[key];
            if (typeof value === 'string') {
                if (value && !isDataURL(value) && isPacked(value) && /(image|favicon)$/i.test(key)) jobs.push(pack(node, key));
            } else if (value && typeof value === 'object') walk(value);
        }
    };
    walk(project);
    await Promise.all(jobs);
    return project;
}
