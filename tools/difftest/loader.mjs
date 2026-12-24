// The loading screen from the panel to the page of the game: node tools/difftest/loader.mjs [<editor dist>] [<folder for screenshots>] [<search of the editor>]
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
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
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
    assert.match(first.class, /loader-dots/);
    assert.match(first.text, /^\s*\d+ KB\s*$/);
    assert(Math.abs(Number(first.part) - .6) < .02, first.part);
    assert.equal((await config()).loadingStyle, undefined);

    const open = () => press('Loading screen and tab'), panel = page.getByRole('complementary', { name: 'Loading screen and tab' });
    const names = ['Cafe', 'Line', 'Blocks', 'Stripes', 'Wheel', 'Title', 'Your own', 'The mark', 'Cards'], made = [];
    await open();
    for (const name of names) {
        await press(name, panel);
        const { loadingStyle: id, loadingCircleColor } = await config();
        if (shots && ['Cafe', 'Wheel', 'Your own'].includes(name)) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(shots, `panel-${id}.png`) }); }
        await press('Done', panel);
        made.push([id, loadingCircleColor, await pack()]);
        await open();
    }
    await Promise.all(made.map(async ([id, color, game]) => {
        const seen = await look(id, game), css = await game.zip.file('css/loading.css').async('string');
        assert(css.includes(`--circle:${color}`), id);
        assert.deepEqual(seen.middle, [500, 325], id);
        assert.match(seen.text, id === 'dots' ? /^\s*\d+ KB/ : id === 'own' || id === 'wheel' ? /^\s*\d+ %/ : ['line', 'blocks', 'stripes', 'title'].includes(id) ? /The lighthouse\s+\d+ %/ : /Loading\s+\d+ %/, id);
    }));

    // A color of the author's own stays when the style changes; the game's colors; a title of one's own.
    await press('The mark', panel);
    await page.evaluate(() => { Object.assign(window.debugApp.viewerConfig, { loadingCircleColor: '#ff00aa', loadingColors: 'own' }); });
    await press('Cards', panel);
    assert.deepEqual([(await config()).loadingStyle, (await config()).loadingCircleColor], ['cards', '#ff00aa']);
    await press('Colors of the style', panel);
    assert.notEqual((await config()).loadingCircleColor, '#ff00aa');
    await press('Colors of the game', panel);
    assert.equal((await config()).loadingBgColor.toLowerCase(), await page.evaluate(() => window.debugApp.styling.backgroundColor.slice(0, 7).toLowerCase()));
    // Code of the author's: the drawing with its styles comes through, nothing that runs or calls another site.
    await press('Your own', panel);
    await panel.getByLabel('SVG', { exact: true }).fill('<svg viewBox="0 0 9 9" onload="hacked=1"><script>hacked=1</script><path class="my-line" pathLength="1" style="--i:1" d="M0 0H9"/><animate attributeName="href" values="javascript:1"/><use href="https://a.example/c.svg#d"/></svg><style>.my-line { stroke:var(--circle); }</style><img src="x" onerror="hacked=1">');
    await panel.locator('summary', { hasText: 'CSS' }).click();
    await panel.getByLabel('CSS', { exact: true }).fill('.my-line { opacity:calc(.5 + var(--part) / 2); }');
    await page.waitForTimeout(600);
    await press('Done', panel);
    const code = await pack(), index = await code.zip.file('index.html').async('string');
    for (const part of [/class="my-line"/, /pathLength="1"/, /--i:\s*1/, /<style>\s*\.my-line/]) assert.match(index, part);
    for (const part of [/hacked/, /a\.example/, /javascript:/]) assert.doesNotMatch(index, part);
    assert.match(await code.zip.file('css/loading.css').async('string'), /\.my-line \{ opacity/);
    await look('code', code);
    await open();
    // A drawing of ours as code looks as it did.
    await press('Cards', panel);
    await panel.locator('summary', { hasText: 'CSS' }).click();
    await press('Change this drawing as code', panel);
    await press('Done', panel);
    await look('cards-as-code', await pack());
    await open();
    await panel.getByRole('button', { name: 'Begin again' }).click();
    await page.evaluate(() => { delete window.debugApp.viewerConfig.loadingCss; });
    // The cat in the wheel.
    await press('Wheel', panel);
    await press('Colors of the style', panel);
    await panel.getByLabel('Made of').selectOption({ label: 'Cat' });
    assert.equal((await config()).loadingCircleColor, '#ffb768');
    // In the colors of the game it follows them, also when they change later.
    await press('Colors of the game', panel);
    await page.evaluate(() => Object.assign(window.debugApp.styling, { backgroundColor: '#dcebf7', scoreTextColor: '#3f7fd0', objectTitleColor: '#17324f', rowTitleColor: '#17324f' }));
    await press('Done', panel);
    const cat = await pack(), catCss = await cat.zip.file('css/loading.css').async('string');
    assert.match(catCss, /--bg:#dcebf7/);
    assert.match(catCss, /--circle:#ffb768/); // but not its fur
    await look('cat', cat);
    await open();
    await panel.getByLabel('Made of').selectOption({ label: 'Petals' });
    assert.equal((await config()).loadingBgColor, '#dcebf7');
    assert.notEqual((await config()).loadingCircleColor, '#ffb768'); // the wheel itself follows the game
    await press('Colors of the style', panel);
    assert.equal((await config()).loadingCircleColor, '#222226');
    // A picture behind it, and one in place of the drawing: both are files of the game.
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: 400, height: 260 } }), logo = await page.screenshot({ clip: { x: 340, y: 40, width: 220, height: 50 } });
    await press('Picture', panel);
    await panel.locator('label.file', { hasText: 'Choose a picture' }).locator('input').setInputFiles({ name: 'back.png', mimeType: 'image/png', buffer: png });
    await press('Your own', panel);
    await panel.locator('label.file', { hasText: 'Picture or SVG' }).locator('input').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: logo });
    await panel.getByLabel('It fills up while the game loads').check();
    if (shots) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(shots, 'panel-pictures.png') }); }
    await press('Done', panel);
    const pictures = await pack();
    assert.deepEqual(Object.keys(pictures.zip.files).filter((file) => /images\/Loading/.test(file)).sort(), ['images/Loading.webp', 'images/LoadingArt.webp']);
    await look('pictures', pictures);
    await open();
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
    // In the settings it is a tab.
    await page.keyboard.press('Escape');
    await press('Menu');
    await page.locator('.project-menu footer button').filter({ hasText: /^Settings$/ }).click();
    await page.getByRole('tab', { name: 'Loading screen' }).click();
    await page.getByRole('button', { name: 'Light', exact: true }).last().click();
    if (shots) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(shots, 'settings-tab.png') }); await page.getByLabel('Background', { exact: true }).first().scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(shots, 'settings-tab-2.png') }); }
    assert.equal((await config()).loadingBack, 'glow');
    assert.deepEqual(errors, []);
    console.log(`loader: PASS ${names.length + 2} games`);
} finally { await browser.close(); server.close(); }
