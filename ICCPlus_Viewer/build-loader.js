// The viewer as it is built, without an export: the loading screen a new game has.
import fs from 'node:fs';
import path from 'node:path';
import { FIRST_LOADER, loaderById, loaderClass, loaderCss, loaderHtml, loaderVars } from '../core/loader/styles.ts';

const loader = loaderById(FIRST_LOADER);
for (const dir of ['dist', 'dist/local']) {
    const index = path.join(import.meta.dirname, dir, 'index.html'), css = path.join(import.meta.dirname, dir, 'css/loading.css');
    const html = fs.readFileSync(index, 'utf8');
    const made = html.replace(/<div id="indicator"[^>]*><div>[^<]*<\/div><\/div>/, () => `<div id="indicator" class="${loaderClass(loader, 'ind2')}">${loaderHtml(loader, 'Loading')}</div>`);
    if (made === html) throw new Error(`No #indicator in ${index}`);
    fs.writeFileSync(index, made);
    fs.writeFileSync(css, loaderCss(fs.readFileSync(css, 'utf8'), `${loaderVars(loader)} --bgImg:none;`, loader));
}
