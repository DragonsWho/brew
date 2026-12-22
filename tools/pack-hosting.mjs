// The built editor as one archive for the hosting of cyoa.cafe: node tools/pack-hosting.mjs [<dist>] [<out.zip>]
// The hosting drops .zip files from an upload without a word; the viewers the editor packs games with get another name.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';

const root = path.join(import.meta.dirname, '..');
const [dist = path.join(root, 'ICCPlus/dist'), out = path.join(root, 'editor-hosting.zip')] = process.argv.slice(2);
const zip = new JSZip();
let count = 0;
for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
    const file = path.join(entry.parentPath, entry.name), name = path.relative(dist, file).split(path.sep).join('/');
    if (!entry.isFile() || name.startsWith('desktop/')) continue;
    zip.file(name.replace(/\.zip$/, '.zip.txt'), await readFile(file));
    count++;
}
if (!zip.file('index.html')) throw new Error(`No built editor in ${dist}`);
await writeFile(out, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log(`${out}: ${count} files`);
