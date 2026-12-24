#!/usr/bin/env node
// Builds of real games: random clicks, the code is saved, the game is opened anew, the code is loaded. Everything play has made must be as it was.
//   node exact.mjs [--clicks 60] [--jobs 5] [--only <part of an id>] [--from 0] [--most 24]      games of .difftest/corpus.json, the smaller ones first
// It tells, too, how many of them the code alone would have brought back wrong.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ROOT, CHROME, CHROME_ARGS, MIME, args } from './lib.mjs';

const o = args(process.argv.slice(2)), dist = path.join(ROOT, 'ICCPlus_Viewer/dist'), clicks = Number(o.clicks ?? 60);
const list = [path.join(ROOT, '.difftest/corpus.json'), path.join(ROOT, '../../../.difftest/corpus.json')].find((file) => fs.existsSync(file));
const games = JSON.parse(fs.readFileSync(list, 'utf8')).filter(({ id, path }) => (!o.only || id.includes(o.only)) && fs.existsSync(path)).sort((a, b) => a.size - b.size).slice(Number(o.from ?? 0), Number(o.from ?? 0) + Number(o.most ?? 24));
const server = http.createServer((request, response) => {
    const [, n, ...rest] = new URL(request.url, 'http://x').pathname.split('/'), name = rest.join('/') || 'index.html';
    const file = name === 'project.json' ? games[n]?.path : path.join(dist, name);
    if (!file || !fs.existsSync(file)) return response.writeHead(404).end();
    response.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });

/** What the player has, in the page. */
const state = () => {
    const app = window.debugApp, of = (x) => [x.id, x.isActive, x.multipleUseVariable, x.forcedActivated, x.activatedFrom, x.wordChangeSelect, x.scores?.map((s) => [s.value, s.isActive, s.isActiveMul, s.discountIsOn && s.discountScore, s.appliedDiscount])];
    return JSON.parse(JSON.stringify({
        points: app.pointTypes.map((x) => [x.id, x.startingSum]), words: app.words.map((x) => x.replaceText), variables: app.variables.map((x) => x.isTrue), styling: app.styling,
        rows: app.rows.map((r) => [r.id, r.currentChoices, r.allowedChoices, r.objects.map((c) => [of(c), c.addons.filter((a) => a.isSelectable).map(of)])]),
    }, (_, value) => value === false || value === null || value === '' ? undefined : value));
};
async function run(game, n) {
    const context = await browser.newContext({ viewport: { width: 1300, height: 900 } }), page = await context.newPage(), errors = [];
    page.on('dialog', (dialog) => void dialog.accept());
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route((url) => url.host !== new URL(base).host && url.protocol.startsWith('http'), (route) => route.abort());
    const open = async () => {
        await page.goto(`${base}/${n}/`, { waitUntil: 'commit' });
        await page.waitForFunction(() => window.brewBuildCode && document.querySelector('#lm')?.style.opacity === '1' || document.querySelector('.pointBar') && window.debugApp.rows.length, null, { timeout: 30000 });
        await page.waitForTimeout(700);
    };
    try {
        await open();
        await page.evaluate(async (clicks) => {
            let seed = 7;
            const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
            for (let i = 0; i < clicks; i++) {
                const all = [...document.querySelectorAll('.choice, .choice button')].filter((x) => !x.closest('.mdc-dialog, .sheet') && x.getClientRects().length);
                all[Math.floor(random() * all.length)]?.click();
                await wait(12);
                for (const x of document.querySelectorAll('.mdc-dialog--open .mdc-dialog__actions button')) x.click();
            }
            await wait(900);
        }, clicks);
        const was = await page.evaluate(state), code = await page.evaluate(() => window.brewBuildCode()), taken = code.split(',').length - 1;
        const load = async (text) => {
            await open();
            await page.evaluate(async (text) => {
                document.querySelector('[aria-label="Open Import Window"]').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
                await new Promise((ok) => setTimeout(ok, 50));
                const field = document.querySelector('.forPage textarea');
                field.value = text;
                field.dispatchEvent(new Event('input', { bubbles: true }));
                document.querySelector('.forPage button').click();
                await new Promise((ok) => setTimeout(ok, 900));
            }, text);
            return page.evaluate(state);
        };
        if (!taken) return { id: game.id, what: 'nothing taken' };
        const exact = await load(code), plain = await load(code.split(',').filter((x) => !x.startsWith('BREW-STATE')).join(','));
        const differs = (a) => Object.keys(was).filter((key) => JSON.stringify(a[key]) !== JSON.stringify(was[key]));
        const first = (a, b, at = '') => { if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) { const found = first(a[key], b[key], `${at}.${key}`); if (found) return found; } return `${at}: ${JSON.stringify(a)?.slice(0, 60)} → ${JSON.stringify(b)?.slice(0, 60)}`; };
        return { id: game.id, taken, size: code.length, exact: differs(exact), plain: differs(plain), points: JSON.stringify(plain.points) !== JSON.stringify(was.points), at: first(was, exact), errors: [...new Set(errors)] };
    } catch (error) { return { id: game.id, what: `could not be played: ${error.message.split('\n')[0].slice(0, 120)}` }; } finally { await context.close(); }
}
const queue = games.map((game, n) => [game, n]), done = [];
await Promise.all(Array.from({ length: Number(o.jobs ?? 5) }, async () => { for (let next; next = queue.shift(); ) done.push(await run(...next)); }));
for (const one of done.filter(({ exact, what }) => what || exact.length)) console.log(one.what ? `--   ${one.id}: ${one.what}` : `DIFF ${one.id} (${one.taken} taken): ${one.at}`);
const played = done.filter(({ exact }) => exact), bad = played.filter(({ exact }) => exact.length), sizes = played.map(({ size }) => size).sort((a, b) => a - b);
console.log(`exact: ${played.length - bad.length} of ${played.length} as they were; by the plain code ${played.filter(({ plain }) => plain.length).length} differ, ${played.filter(({ points }) => points).length} of them in points; code ${sizes[sizes.length >> 1]} letters, at most ${sizes.at(-1)}; errors ${played.filter(({ errors }) => errors.length).length}`);
await browser.close();
server.close();
process.exit(bad.length ? 1 : 0);
