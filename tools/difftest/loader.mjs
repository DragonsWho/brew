// The loading screen from the panel to the page of the game: node tools/difftest/loader.mjs [<editor dist>] [<folder for screenshots>] [?lab=next]
// Every style is chosen, packed and opened with a project that comes slowly.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import JSZip from 'jszip';
import { chromium } from 'playwright-core';
import { CHROME, CHROME_ARGS, MIME, ROOT } from './lib.mjs';

const dist = path.resolve(process.argv[2] || path.join(ROOT, 'ICCPlus/dist')), shots = process.argv[3], search = process.argv[4] ?? '';
const games = new Map(); // name → files of the packed game
const server = http.createServer(async (req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'), [, , game, ...rest] = name.split('/');
    const type = { 'content-type': MIME[path.extname(name)] || 'application/octet-stream' };
    try {
        if (!name.startsWith('/game/')) return void res.writeHead(200, type).end(await readFile(path.join(dist, name)));
        const file = games.get(game).file(rest.join('/'));
        if (!file) return void res.writeHead(404).end();
        const body = await file.async('nodebuffer');
        res.writeHead(200, type);
        if (rest[0] !== 'project.json') return void res.end(body);
        const half = Math.floor(body.length * .6);
        res.write(body.subarray(0, half));
        setTimeout(() => res.end(body.subarray(half)), 2500);
    } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
const errors = [];
try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base + search);
    await page.getByRole('button', { name: /New project/ }).click();
    await page.getByRole('button', { name: 'Graphite', exact: true }).click();
    await page.locator('[aria-label="Heading title"][contenteditable=true]').waitFor();
    await page.keyboard.type('The lighthouse');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    const config = () => page.evaluate(() => ({ ...window.debugApp.viewerConfig }));
    const press = (name, from = page) => from.getByRole('button', { name, exact: true }).click();
    await press('Menu');
    await page.locator('.project-menu .item, nav button, aside button').filter({ hasText: /^(Save \/ Load|Save and open.*)$/ }).first().click();
    const pack = async () => {
        const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Make the web page/ }).click()]);
        const zip = await JSZip.loadAsync(await readFile(await download.path()));
        return { zip, name: download.suggestedFilename() };
    };
    const look = async (id, { zip }) => {
        games.set(id, zip);
        const game = await browser.newPage({ viewport: { width: 1000, height: 650 } });
        game.on('pageerror', (error) => errors.push(`${id}: ${error.message}`));
        await game.goto(`${base}game/${id}/`, { waitUntil: 'commit' });
        await game.waitForFunction(() => /\d/.test(document.querySelector('.loader-count, #indicator:not(.loader)')?.textContent ?? ''));
        await game.waitForTimeout(700);
        const seen = await game.evaluate(() => { const it = document.getElementById('indicator'), box = it.getBoundingClientRect(); return { title: document.title, class: it.className, part: it.style.getPropertyValue('--part'), text: it.innerText, middle: [box.x + box.width / 2, box.y + box.height / 2].map(Math.round) }; });
        if (shots) await game.screenshot({ path: path.join(shots, `game-${id}.png`) });
        await game.waitForFunction(() => !document.getElementById('indicator'), undefined, { timeout: 15000 });
        await game.getByText('The lighthouse').first().waitFor();
        await game.close();
        return seen;
    };

    // Nobody has chosen anything: the first style, the first heading on the tab, and nothing of it in the project.
    const plain = await pack(), first = await look('untouched', plain);
    assert.equal(first.title, 'The lighthouse');
    assert.match(plain.name, /^The lighthouse_/);
    assert.match(first.class, /loader-mark/);
    assert.match(first.text, /\d+ %/);
    assert(Math.abs(Number(first.part) - .6) < .02, first.part);
    assert.equal((await config()).loadingStyle, undefined);

    const open = () => press('Loading screen and tab'), panel = page.getByRole('complementary', { name: 'Loading screen and tab' });
    const names = ['The mark', 'Potion', 'Cauldron', 'Cards', 'Paths', 'Magic circle', 'Book', 'Die', 'Constellation', 'Title', 'Ring'], made = [];
    await open();
    for (const name of names) {
        await press(name, panel);
        const { loadingStyle: id, loadingCircleColor } = await config();
        if (shots && ['Potion', 'Ring'].includes(name)) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(shots, `panel-${id}.png`) }); }
        await press('Done', panel);
        made.push([id, loadingCircleColor, await pack()]);
        await open();
    }
    await Promise.all(made.map(async ([id, color, game]) => {
        const seen = await look(id, game), css = await game.zip.file('css/loading.css').async('string');
        assert(css.includes(`--circle:${color}`), id);
        assert.deepEqual(seen.middle, [500, 325], id);
        assert.match(seen.text, id === 'ring' ? /LOADING\s+60\.\d %/ : id === 'title' ? /The lighthouse\s+\d+ %/ : /Loading\s+\d+ %/, id);
    }));

    // A color of the author's own stays when the style changes; the game's colors; a title of one's own.
    await press('Potion', panel);
    await page.evaluate(() => { window.debugApp.viewerConfig.loadingCircleColor = '#ff00aa'; });
    await press('Book', panel);
    assert.deepEqual([(await config()).loadingStyle, (await config()).loadingCircleColor], ['book', '#ff00aa']);
    await press('Colors of the style', panel);
    assert.notEqual((await config()).loadingCircleColor, '#ff00aa');
    await press('Colors of the game', panel);
    assert.equal((await config()).loadingBgColor.toLowerCase(), await page.evaluate(() => window.debugApp.styling.backgroundColor.slice(0, 7).toLowerCase()));
    await panel.getByLabel('Title', { exact: true }).first().fill('Keeper of the light');
    if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, 'panel-tab.png') }); }
    await press('On the whole page', panel);
    await page.getByRole('button', { name: 'Close', exact: true }).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Close', exact: true }).waitFor({ state: 'detached' });
    assert(await panel.isVisible());
    await page.keyboard.press('Escape'); // one press, one panel
    await panel.waitFor({ state: 'detached' });
    assert(await page.getByRole('button', { name: /Make the web page/ }).isVisible());
    const last = await look('own', await pack());
    assert.equal(last.title, 'Keeper of the light');
    assert.deepEqual(errors, []);
    console.log(`loader: PASS ${names.length + 2} games`);
} finally { await browser.close(); server.close(); }
