// Studio (?lab=studio) walk-through: node tools/difftest/studio.mjs [http://localhost:8192/ | <editor dist>]
// Without a URL it serves the built editor (default ICCPlus/dist) itself. Last line is in the suites' format.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { CHROME, CHROME_ARGS, MIME, ROOT } from './lib.mjs';

let server;
async function serve(dir) {
    server = http.createServer(async (req, res) => {
        const file = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
        try {
            const body = await readFile(file);
            res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' }).end(body);
        } catch { res.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    return `http://127.0.0.1:${server.address().port}/`;
}
const target = process.argv[2] || path.join(ROOT, 'ICCPlus/dist');
const url = new URL(/^https?:/.test(target) ? target : await serve(path.resolve(target)));
assert(['localhost', '127.0.0.1'].includes(url.hostname));
const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
// The other half of the walk, at the same time in windows of its own: a new game from a look, the demo, a row copied between tabs.
async function startOfGame(base) {
    const context = await browser.newContext(), errors = [];
    const open = async (search) => {
        const page = await context.newPage();
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(base + search);
        return page;
    };
    const page = await open('?lab=studio');
    await page.getByRole('button', { name: /New project/ }).click();
    await page.getByRole('button', { name: 'Graphite', exact: true }).click();
    await page.locator('[aria-label="Heading title"][contenteditable=true]').waitFor();
    await page.keyboard.type('The lighthouse');
    await page.keyboard.press('Enter');
    await page.locator('[aria-label="Heading text"][contenteditable=true]').waitFor();
    await page.keyboard.type('A storm is coming.');
    await page.keyboard.press('Escape');
    await page.locator('[data-place-row]').hover();
    await page.getByRole('button', { name: 'New card' }).click();
    await page.locator('[data-card] [contenteditable=true]').waitFor();
    await page.keyboard.type('Climb up');
    await page.keyboard.press('Escape');
    const texts = () => page.evaluate(() => window.debugApp.rows.map((row) => [row.title, row.titleText, row.objects.map((x) => x.title)]));
    assert.deepEqual(await texts(), [['The lighthouse', 'A storm is coming.', ['', '', '', 'Climb up']]]);

    // The demo can be played to the end.
    const demo = await open('?lab=studio&demo');
    const card = (title) => demo.locator('[data-card]').filter({ has: demo.locator('h3', { hasText: new RegExp(`^\\s*${title}\\s*$`) }) }).first();
    const take = async (title) => {
        await card(title).click({ position: { x: 8, y: 8 } });
        await demo.waitForTimeout(300); // a click on a picture waits for a second one
    };
    await card('The owl').waitFor();
    const taken = () => demo.evaluate(() => window.debugApp.rows.flatMap((row) => row.objects.filter((x) => x.isActive).map((x) => x.id)));
    const sums = () => demo.evaluate(() => window.debugApp.pointTypes.map((x) => x.startingSum));
    await take('The owl'); // not yet: it lives in the forest
    assert.deepEqual([await taken(), await sums()], [[], [10, 0]]);
    await take('The forest');
    await take('The owl');
    await take('Nobody'); // not with the owl
    assert.deepEqual([await taken(), await sums()], [['the-forest', 'the-owl'], [10, 1]]);
    assert.equal(await card('The garden').count(), 0);
    await take('A silver key');
    await take('Open the gate');
    await card('The garden').waitFor();
    await take('Say your name');
    await demo.locator('.mdc-dialog--open textarea').fill('Ada');
    await demo.locator('.mdc-dialog--open').getByText('OK', { exact: true }).click();
    await demo.getByText('“Good night, Ada,” says the moon.').first().waitFor();
    assert.equal(await demo.locator('[data-place-row="8"] .choice').count(), 5);

    // Marks: a group clicked onto two cards, off one of them; "Several times" dragged onto a third.
    const pocket = demo.locator('[data-place-row="2"] [data-card]');
    const spot = async (i) => { const box = await pocket.nth(i).boundingBox(); return [box.x + 60, box.y + 70]; };
    await pocket.nth(0).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await demo.getByRole('button', { name: 'Mark cards' }).click();
    await demo.getByLabel('New group').fill('Burdens');
    await demo.keyboard.press('Enter');
    for (const i of [0, 3, 0]) await demo.mouse.click(...await spot(i));
    await demo.keyboard.press('Escape');
    await demo.getByRole('button', { name: 'Mark cards' }).click();
    const chip = await demo.getByRole('button', { name: /Several times/ }).boundingBox();
    await demo.mouse.move(chip.x + 20, chip.y + 10);
    await demo.mouse.down();
    await demo.mouse.move(...await spot(2), { steps: 5 });
    await demo.mouse.up();
    assert.deepEqual(await demo.evaluate(() => [window.debugApp.groups.map((x) => [x.name, x.elements]), window.debugApp.rows[2].objects.map((x) => !!x.isSelectableMultiple)]),
        [[['Burdens', ['a-letter-you-never-sent']]], [false, false, true, false]]);

    // The scroll bar: a click near its end shows the last rows.
    const map = await demo.getByRole('scrollbar', { name: 'Rows' }).boundingBox();
    await demo.mouse.click(map.x + map.width - 4, map.y + map.height * .95);
    assert.ok(await demo.evaluate(() => scrollY > document.documentElement.scrollHeight * .6));
    await demo.mouse.move(300, 300);

    // Its companions go into the other game: points and the cards they need are known there or left out.
    await demo.locator('[data-place-row="4"]').getByRole('button', { name: /content-copy|Clone/ }).or(demo.locator('[data-place-row="4"] .mdi-content-copy')).first().click();
    await page.getByRole('button', { name: 'Clipboard' }).click();
    await page.getByRole('button', { name: 'Insert copied row' }).click();
    await page.locator('.slot').last().click();
    await page.waitForFunction(() => window.debugApp.rows.length === 2);
    assert.deepEqual(await page.evaluate(() => {
        const row = window.debugApp.rows.find((x) => x.title.startsWith('Who walks'));
        return [row.objects.map((x) => x.requireds.map((req) => req.reqId)), window.debugApp.pointTypes.map((x) => [x.name, x.startingSum])];
    }), [[[], [], [], ['the-owl', 'the-ferryman', 'the-miller-s-cat']], [['Courage', 0]]]);
    assert.deepEqual(errors, []);
    await context.close();
}

try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const click = text => page.getByText(text, { exact: true }).first().click();
    await page.goto(url.href);
    await page.getByText(/Open Cyoa Creator/i).first().waitFor();
    assert.equal(await page.locator('.studio-home').count(), 0);

    url.search = 'lab=studio&without=new-page,demo-game'; // these start in startOfGame
    const start = startOfGame(url.origin + url.pathname);
    start.catch(() => {}); // told at the end
    await page.goto(url.href);
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await page.getByRole('button', { name: 'Dark theme' }).click();
    await page.getByRole('button', { name: 'Light theme' }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: 'Light theme' }).waitFor();
    await page.getByRole('button', { name: /Try the demo/ }).click();

    {
        // Writing on the card and prices from the palette, the row stays closed.
        const card = n => page.locator('[data-card]').nth(n);
        const objects = () => page.evaluate(() => window.debugApp.rows[0].objects.map(o => [o.title, o.text, o.scores.map(s => [s.beforeText, s.value, s.afterText]), !!o.isActive]));
        const [[title0, text0], [title1, text1]] = await objects();
        const active = async () => (await objects()).map(o => o[3]);
        const title = card(0).getByLabel('Choice title');
        await title.click();
        await page.waitForFunction(() => window.debugApp.rows[0].objects[0].isActive);
        await title.click();
        await page.waitForFunction(() => !window.debugApp.rows[0].objects[0].isActive);
        // A click far below the cards opens nothing.
        await page.mouse.click(300, 700);
        assert.equal(await page.locator('[contenteditable=true]').count(), 0);
        await title.dblclick();
        await page.keyboard.press('End');
        await page.keyboard.type(' & more');
        await page.keyboard.press('Enter');
        await page.keyboard.press('Control+End');
        await page.keyboard.press('Enter');
        await page.keyboard.type('1 < 2');
        // The click that ends writing does not select the card under it.
        const other = await card(1).boundingBox();
        await page.mouse.click(other.x + other.width / 2, other.y + 20);
        await page.waitForTimeout(400);
        assert.equal(await page.locator('[contenteditable=true]').count(), 0);
        assert.deepEqual(await active(), [false, false]);
        assert.deepEqual((await objects())[0], [`${title0} & more`, `${text0}\n1 &lt; 2`, [], false]);
        const drag = async (from, to) => {
            const a = await from.boundingBox(), b = await to.boundingBox();
            await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
            await page.mouse.down();
            await page.mouse.move(a.x - 30, a.y - 20, { steps: 4 });
            await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
            await page.mouse.up();
        };
        await drag(page.getByRole('button', { name: 'Insert price' }), card(1));
        await page.getByLabel('Amount').waitFor();
        await page.keyboard.type('12');
        await page.getByRole('button', { name: 'More', exact: true }).click();
        assert.deepEqual((await objects())[1], [title1, text1, [['Cost:', 13, 'Points']], false]);
        const amount = page.getByLabel('Amount');
        const price = async () => (await objects())[1][2][0];
        for (const [typed, expected] of [['+4', ['Gain:', -4, 'Points']], ['7', ['Gain:', -7, 'Points']], ['-13', ['Cost:', 13, 'Points']]]) {
            await amount.fill('');
            await amount.pressSequentially(typed);
            assert.deepEqual(await price(), expected);
        }
        await page.getByRole('button', { name: 'Takes', exact: true }).click();
        assert.deepEqual(await price(), ['Gain:', -13, 'Points']);
        // A click beside it only closes it; one click on the price selects the card, a double click opens it again.
        const beside = await card(0).boundingBox();
        await page.mouse.click(beside.x + 6, beside.y + 6);
        await page.waitForTimeout(400);
        assert.equal(await page.getByLabel('Amount').count(), 0);
        assert.deepEqual(await active(), [false, false]);
        const shown = card(1).locator('.price p');
        await shown.click();
        await page.waitForFunction(() => window.debugApp.rows[0].objects[1].isActive);
        // The price of a selected card changes with it still selected.
        const sum = () => page.evaluate(() => window.debugApp.pointTypes[0].startingSum);
        const before = await sum();
        await shown.dblclick();
        await amount.fill('');
        await amount.pressSequentially('20');
        assert.equal(await sum(), before + 7);
        await amount.fill('');
        await amount.pressSequentially('13');
        await page.keyboard.press('Enter');
        assert.deepEqual([await sum(), await active()], [before, [false, true]]);
        await page.waitForTimeout(300);
        await shown.click();
        await page.waitForFunction(() => !window.debugApp.rows[0].objects[1].isActive);
        await shown.dblclick();
        await page.getByLabel('Amount').waitFor();
        await page.waitForTimeout(400);
        assert.deepEqual(await active(), [false, false]);
        await page.getByRole('button', { name: 'Delete price' }).click();
        assert.deepEqual((await objects())[1][2], []);

        // Requirements: the key of a card, then clicks on the page. The clicks select nothing.
        const rules = () => page.evaluate(() => window.debugApp.rows[0].objects.map(o => o.requireds.map(r => [r.type, r.required, window.debugApp.rows[0].objects.findIndex(x => x.id === r.reqId)])));
        const editor = page.getByRole('dialog', { name: 'Requirements' });
        const key = i => page.locator('[data-place-row="0"] .rule-key.on-card').nth(i);
        await card(1).hover();
        await key(1).click();
        await card(0).click();
        assert.deepEqual([await rules(), await active()], [[[], [['id', true, 0]]], [false, false]]);
        await editor.getByRole('button', { name: /^Not with/ }).click();
        await card(0).locator('.in-place').first().dblclick();
        assert.deepEqual(await rules(), [[], [['id', true, 0]]].map(() => []), 'a double click takes it in and out');
        await card(0).click();
        assert.deepEqual([await rules(), await active()], [[[['id', false, 1]], [['id', false, 0]]], [false, false]]);
        await page.keyboard.press('Escape');
        await card(0).click({ position: { x: 5, y: 5 } });
        await page.waitForFunction(() => window.debugApp.rows[0].objects[0].isActive);
        await card(1).click({ position: { x: 5, y: 5 } });
        await page.waitForTimeout(200);
        assert.deepEqual(await active(), [true, false], 'the ban holds');
        await card(0).click({ position: { x: 5, y: 5 } });
        await page.waitForFunction(() => !window.debugApp.rows[0].objects[0].isActive);
        await key(0).click();
        await editor.getByRole('button', { name: /^Remove/ }).click();
        assert.deepEqual(await rules(), [[], []]);
        // As text: a name is completed, a card puts in its own, a mistake changes nothing.
        await editor.getByRole('button', { name: 'As text' }).click();
        const text = editor.getByRole('textbox');
        await text.pressSequentially('not ' + (await card(0).locator('.in-place').first().innerText()).trim().slice(0, 4));
        await page.keyboard.press('Tab');
        await editor.getByRole('alert').waitFor(); // a choice cannot need itself
        assert.deepEqual((await rules()).flat(), []);
        await text.fill('');
        await card(1).click();
        await page.waitForFunction(() => window.debugApp.rows[0].objects[0].requireds.length === 1);
        assert.deepEqual([await rules(), await active()], [[[['id', true, 1]], []], [false, false]]);
        await text.fill('');
        assert.deepEqual((await rules()).flat(), []);
        await editor.getByRole('button', { name: 'Done' }).click();

        // Paint mode: the palette of the game, a warning and its fix, the answer of an AI, a ready look, one card painted differently, three steps back. The clicks select nothing.
        const design = () => page.evaluate(() => JSON.stringify([window.debugApp.styling, window.debugApp.rows]));
        const plain = await design();
        await page.getByRole('button', { name: 'Paint', exact: true }).click();
        const brush = page.getByRole('complementary', { name: 'Paint' });
        assert.equal(await brush.getByRole('button', { name: 'Grimoire', exact: true }).count(), 0, 'ready looks wait behind their button');
        const styling = (field) => page.evaluate((name) => window.debugApp.styling[name], field);
        await brush.getByRole('button', { name: 'Opposite' }).click();
        await brush.getByText('Everything can be read').waitFor();
        await brush.getByLabel('Cards', { exact: true }).fill('#2e7d32');
        await brush.getByLabel('Text', { exact: true }).fill('#388e3c');
        await brush.getByText('Text on a card almost cannot be read').waitFor();
        while (await brush.getByRole('button', { name: 'Fix' }).count()) await brush.getByRole('button', { name: 'Fix' }).first().click();
        assert.equal(await styling('objectBgColor'), '#2e7d32');
        await brush.getByRole('button', { name: 'Ask your AI' }).click();
        await brush.getByLabel('Paste its answer here').fill('nothing');
        await brush.getByRole('alert').waitFor();
        await brush.getByLabel('Paste its answer here').fill('Here:\n{"palette":{"card":"#101418","text":"#e8e8e8","title":"#ffffff"},"corners":3}');
        await brush.getByRole('status').waitFor();
        assert.deepEqual([await styling('objectBgColor'), await styling('objectBorderRadiusTopLeft')], ['#101418', 3]);
        while (await brush.getByRole('button', { name: 'Undo' }).isEnabled()) await brush.getByRole('button', { name: 'Undo' }).click();
        assert.equal(await design(), plain);
        await brush.getByRole('button', { name: 'Back to the palette' }).click();
        await brush.getByRole('button', { name: 'Ready looks' }).click();
        await brush.getByRole('button', { name: 'Grimoire', exact: true }).click();
        const fill = (i) => card(i).evaluate((el) => getComputedStyle(el).backgroundColor);
        assert.deepEqual([await fill(0), await fill(1)], ['rgb(42, 31, 24)', 'rgb(42, 31, 24)']);
        await card(0).click({ position: { x: 8, y: 8 } });
        await brush.getByRole('button', { name: 'This card' }).click();
        await brush.getByLabel('Fill: code').fill('#102030');
        await brush.getByLabel('Fill: code').press('Enter');
        assert.deepEqual([await fill(0), await fill(1), await active()], ['rgb(16, 32, 48)', 'rgb(42, 31, 24)', [false, false]]);
        await page.locator('[data-card] h3').first().locator('.in-place-text').click();
        await brush.locator('header b', { hasText: 'Card title' }).waitFor(); // on the letters: the title, not the card
        await brush.getByRole('button', { name: 'Undo' }).click();
        await page.keyboard.press('Control+z');
        assert.equal(await design(), plain);
        await brush.getByRole('button', { name: 'Done' }).click();

        // A picture dropped on a card, cut to a square in its frame, taken back.
        await page.evaluate(async () => {
            const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 40 });
            canvas.getContext('2d').fillRect(0, 0, 30, 40);
            const data = new DataTransfer();
            data.items.add(new File([await new Promise((done) => canvas.toBlob(done))], 'a.png', { type: 'image/png' }));
            for (const type of ['dragover', 'drop']) document.querySelector('[data-card]').dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
        });
        const frame = page.getByRole('dialog', { name: 'Fit the picture' });
        await frame.getByRole('button', { name: '1:1' }).click();
        await frame.getByRole('button', { name: 'Done' }).click();
        const picture = page.locator('[data-card] img');
        await page.waitForFunction(() => document.querySelector('[data-card] img')?.naturalWidth === 40);
        assert.equal(await picture.evaluate((el) => el.naturalHeight), 40);
        await page.waitForTimeout(500); // the page scrolls to the picture
        await picture.hover();
        const side = await page.getByRole('button', { name: 'Width of the picture, right' }).boundingBox();
        await page.mouse.move(side.x + 7, side.y + 20);
        await page.mouse.down();
        await page.mouse.move(side.x - 93, side.y + 20, { steps: 4 });
        await page.mouse.up();
        assert.ok(await page.evaluate(() => window.debugApp.rows[0].styling.objectImageWidth < 90));
        await page.keyboard.press('Control+z');
        await page.keyboard.press('Control+z');
        assert.equal(await design(), plain);
        assert.deepEqual(await active(), [false, false]);

        // The points on the bar: new ones, their settings, a price dragged from there, the pocket, delete.
        const points = () => page.evaluate(() => window.debugApp.pointTypes.map(p => [p.name, p.initValue, p.startingSum, p.beforeText, !!p.belowZeroNotAllowed, !!p.isNotShownPointBar, !!p.editorHidden]));
        const settings = page.getByRole('dialog', { name: 'Points' });
        await page.getByRole('button', { name: 'New points' }).click();
        await page.keyboard.type('Gold');
        await settings.getByLabel('Starts with').fill('50');
        await settings.getByLabel('Can go below zero').uncheck();
        await settings.getByLabel('Player sees it on the bar').uncheck();
        assert.deepEqual((await points())[1], ['Gold', 50, 50, 'Gold:', true, true, false]);
        await page.keyboard.press('Escape');
        const gold = page.locator('.bar-point', { hasText: 'Gold' });
        await drag(gold, card(0));
        await amount.pressSequentially('8');
        await page.keyboard.press('Enter');
        assert.deepEqual((await objects())[0][2], [['Cost:', 8, 'Gold']]);
        await gold.dblclick();
        await settings.getByLabel('Name').fill('Coins');
        assert.deepEqual((await objects())[0][2], [['Cost:', 8, 'Coins']]);
        assert.equal((await points())[1][3], 'Coins:');
        await settings.getByLabel('Text before').fill('Price:');
        await settings.getByLabel('Text after').fill('');
        await settings.getByLabel('Text after').fill('coins (each)');
        assert.deepEqual((await objects())[0][2], [['Price:', 8, 'coins (each)']]);
        await settings.getByLabel('Player sees it on cards').uncheck();
        const onCard = card(0).locator('.unseen:not(.hidden-prices *) p'), inPocket = card(0).locator('.hidden-prices p');
        const where = async () => [await onCard.count(), await inPocket.count()];
        assert.deepEqual(await where(), [1, 0]);
        await settings.getByLabel('I see it on the bar').uncheck();
        await page.keyboard.press('Escape');
        // One price of one card: dragged into the pocket and back. It is the card's edge, level with the price.
        const into = async (from, to) => {
            const a = await from.boundingBox();
            await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
            await page.mouse.down();
            await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 12, { steps: 3 });
            const b = await to.boundingBox();
            await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
            await page.mouse.up();
        };
        const count = card(0).locator('.hidden-prices .count');
        const price0 = await onCard.boundingBox();
        await into(onCard, count);
        assert.deepEqual(await where(), [0, 1]);
        await card(0).hover();
        assert.ok(Math.abs((await count.boundingBox()).y - price0.y) < 12, 'the pocket is level with the prices');
        await count.hover();
        await into(inPocket, card(0).locator('.in-place').first());
        assert.deepEqual(await where(), [1, 0]);
        assert.equal(await page.evaluate(() => 'editorHidden' in window.debugApp.rows[0].objects[0].scores[0]), false);
        // All of a point type at once.
        await page.getByLabel('Rarely used points').hover();
        await page.locator('.bar-point', { hasText: 'Coins' }).dblclick();
        await settings.getByLabel('I see it on cards').uncheck();
        await page.keyboard.press('Escape');
        assert.deepEqual(await where(), [0, 1]);
        await card(0).hover();
        await count.hover();
        await page.locator('.hidden-prices p', { hasText: 'Price: 8 coins (each)' }).dblclick();
        await amount.pressSequentially('9');
        await page.keyboard.press('Enter');
        assert.deepEqual((await objects())[0][2], [['Price:', 9, 'coins (each)']]);
        const coins = page.locator('.bar-point', { hasText: 'Coins' });
        await coins.waitFor({ state: 'hidden' });
        await page.getByLabel('Rarely used points').hover();
        await coins.dblclick();
        await settings.getByRole('button', { name: 'Delete' }).click();
        assert.equal((await points()).length, 2);
        await settings.getByRole('button', { name: 'Delete with 1 price?' }).click();
        assert.deepEqual((await points()).map(p => p[0]), ['Points']);
        assert.deepEqual((await objects())[0][2], []);
        await page.locator('.bar-point').dblclick();
        await settings.getByRole('button', { name: 'All settings' }).click();
        await page.locator('.mdc-dialog--open').getByText('Add a + or - in front of the scores.').waitFor();
        await page.keyboard.press('Escape');
        await page.locator('.mdc-dialog--open').waitFor({ state: 'detached' }).catch(() => {});
    }
    // The rest of this walk starts from the untouched demo.
    await page.reload();
    await page.getByRole('button', { name: /Try the demo/ }).click();
    const row = page.locator('#studio-row-0');
    await page.evaluate(() => document.fonts.ready);
    await row.waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const before = await row.boundingBox();
    assert.equal(before.x, 0);
    assert.equal(before.width, page.viewportSize().width);
    await page.mouse.move(0, 70);
    await page.getByRole('button', { name: 'Features' }).waitFor();
    assert.deepEqual(await row.boundingBox(), before);
    await page.mouse.move(800, 420);
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    await menu.hover();
    await click('Features');
    await page.getByRole('searchbox').fill('sound');
    await page.getByText('Sound effects', { exact: true }).waitFor();
    assert.equal(await page.getByText('Variables', { exact: true }).count(), 0);
    await page.keyboard.press('Escape');
    await menu.hover();
    await click('Preview game');
    await page.locator('.studio-return').waitFor();
    assert.equal(await page.locator('.toolbar--row').count(), 0);
    await page.keyboard.press('Escape');
    await click('Edit row');
    await menu.hover();
    await click('Focus mode');
    await page.locator('.studio-focus').waitFor();
    assert.equal(await page.locator('.studio-insert').first().isVisible(), false);
    await page.keyboard.press('Escape');
    const advanced = page.locator('.studio-advanced');
    await advanced.nth(2).waitFor();
    for (const index of [0, 1]) {
        await advanced.nth(index).click();
        assert.equal(await advanced.nth(index).getAttribute('aria-expanded'), 'true');
        await advanced.nth(index).click();
    }
    await click('Preview');
    await click('The forest');
    await page.waitForFunction(() => window.debugApp.rows[0].objects[0].isActive);
    const download = page.waitForEvent('download');
    await menu.hover();
    await click('Download JSON');
    const project = JSON.parse(await readFile(await (await download).path(), 'utf8'));
    assert.equal(project.styling.backgroundColor, '#999999FF');
    assert.equal(project.styling.barBackgroundColor, '#9DA3AEFF');
    assert.equal(project.rows[0].allowedChoices, 1);
    assert.deepEqual(project.rows[0].objects.map(o => o.isActive), [true, false]);
    await click('Edit row');
    await page.getByRole('button', { name: 'New choice', exact: true }).click();
    await advanced.nth(3).waitFor();
    await page.setViewportSize({ width: 2400, height: 1050 });
    assert.equal((await page.locator('.studio-row-form').boundingBox()).width, 1280);
    assert.equal((await page.locator('.studio-row-head').boundingBox()).width, 1280);
    assert.equal(await page.locator('[aria-label="Create New Choice"]').count(), 0);
    await page.locator('.insert-choice').first().click();
    await advanced.nth(4).waitFor();
    const saved = page.waitForEvent('download');
    await menu.hover();
    await click('Download JSON');
    const objects = JSON.parse(await readFile(await (await saved).path(), 'utf8')).rows[0].objects;
    assert.deepEqual(objects.map(o => o.index), [0, 1, 2, 3]);
    assert.equal(objects[0].id, project.rows[0].objects[0].id);
    assert.equal(objects[2].id, project.rows[0].objects[1].id);
    assert.equal(new Set(objects.map(o => o.id)).size, 4);

    await page.getByLabel('Add requirement', { exact: true }).click();
    await page.getByRole('button', { name: 'As text' }).click();
    await page.getByRole('button', { name: 'Classic form' }).click();
    await click('Add True/False Requirement');
    await click('Add Comparison Requirement');
    await click('Close');
    const summaries = page.locator('.condition-list .summary');
    await summaries.nth(1).waitFor();
    assert.equal(await page.locator('.condition-editor').count(), 1);
    assert.ok((await page.locator('.condition-editor').boundingBox()).height < 120);
    await page.getByLabel('Copy requirement', { exact: true }).click();
    await summaries.first().click();
    assert.equal(await summaries.first().getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('.condition-editor').count(), 1);
    const toggle = page.getByRole('button', { name: 'Requirements (2)', exact: true });
    await toggle.click();
    assert.equal(await summaries.count(), 0);
    await toggle.click();
    assert.equal(await summaries.count(), 2);
    assert.equal(await page.locator('.condition-editor').count(), 0);
    assert.equal(await page.locator('.studio-insert').count(), 0);
    const tools = page.getByRole('complementary', { name: 'Insert tools' });
    const tool = name => tools.getByRole('button', { name, exact: true });
    await click('Row settings');
    await page.locator('.settings-grid').waitFor();
    assert.equal(await page.locator('.mdc-dialog--open').count(), 0);
    await click('Row settings');
    const first = page.locator('[data-place-choice="0"]').first();
    const rect = await first.boundingBox();
    const x = rect.x + rect.width * .8;
    const y = rect.y + 35;
    await tool('Insert choice').click();
    const middle = page.getByRole('button', { name: 'After choice 1 in row 1' });
    await middle.waitFor();
    assert.ok((await middle.boundingBox()).width > rect.width * .9);
    assert.equal(await page.locator('.marker').count(), 0);
    await page.mouse.move(x, y);
    await page.locator('[data-nudge="right"]').waitFor();
    assert.deepEqual(await first.boundingBox(), rect);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[data-place-choice]').count(), 4);
    await tool('Insert choice').click();
    await page.mouse.click(x, y);
    const lastCard = page.locator('[data-place-choice="4"]');
    await lastCard.waitFor();
    await tool('Insert choice').click();
    await lastCard.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await page.getByRole('button', { name: 'Before choice 5 in row 1' }).waitFor();
    await page.keyboard.press('Escape');
    await row.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await tool('Clipboard').click();
    await tool('Apply copied requirements').dragTo(first, { targetPosition: { x: 90, y: 25 } });
    await page.locator('.aim').waitFor({ state: 'detached' });
    await tool('Clipboard').click();
    await tool('Apply copied requirements').click();
    await page.mouse.click(300, 32);
    await page.getByRole('button', { name: 'Requirements (3)', exact: true }).waitFor();
    await tool('Insert row').click();
    const beforeRow = page.getByRole('button', { name: 'Before row 1', exact: true });
    assert.ok((await beforeRow.boundingBox()).height > 150);
    await page.getByRole('button', { name: 'After row 1', exact: true }).waitFor();
    await page.mouse.click(300, 32);
    await page.locator('#studio-row-1').waitFor();
    const settle = () => page.evaluate(() => Promise.all(document.getAnimations()
        .filter(a => a.id.startsWith('studio-')).map(a => a.finished.catch(() => {}))));
    await settle();
    const checkTools = page.waitForEvent('download');
    await menu.hover();
    await click('Download JSON');
    const placed = JSON.parse(await readFile(await (await checkTools).path(), 'utf8')).rows;
    assert.equal(placed.length, 2);
    assert.equal(placed[1].objects.length, 5);
    assert.equal(placed[1].requireds.length, 3);
    assert.equal(placed[1].objects[2].id, objects[1].id);
    assert.equal(placed[1].objects[0].requireds.length, 1);
    assert.deepEqual(placed[1].objects[0].requireds[0], placed[1].requireds[1]);
    const original = page.locator('#studio-row-1');
    const handles = original.locator('.move-choice');
    assert.equal(await original.locator('.choice-arrow:visible').count(), 0);
    await handles.first().evaluate(el => el.scrollIntoView({block:'center', behavior:'instant'}));
    await handles.first().hover();
    await page.mouse.down();
    await page.mouse.move(650, 450, {steps:4});
    await page.locator('.veil.dragging').waitFor();
    const scroll = () => page.evaluate(() => scrollY);
    // Wait for Chromium to paint the drag overlay before sending a wheel event.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const initial = await scroll();
    await page.mouse.wheel(0, 300);
    await page.waitForFunction(y => scrollY > y + 150, initial);
    const wheel = await scroll();
    await page.mouse.move(650, page.viewportSize().height - 10);
    await page.waitForFunction(y => scrollY > y + 120, wheel);
    const down = await scroll();
    await page.mouse.move(650, 12);
    await page.waitForFunction(y => scrollY < y - 120, down);
    await page.mouse.move(650, 450);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await page.locator('.veil').waitFor({state:'detached'});
    await row.evaluate(el => el.scrollIntoView({block:'start'}));
    const saveRows = async () => {
        const download = page.waitForEvent('download');
        await menu.hover();
        await click('Download JSON');
        return JSON.parse(await readFile(await (await download).path(), 'utf8')).rows;
    };
    await handles.first().click();
    await page.getByRole('button', { name: 'Current position in row 2' }).waitFor();
    await page.keyboard.press('Escape');
    await handles.first().dragTo(original.locator('[data-place-choice="1"]'), { targetPosition: { x: 50, y: 40 } });
    const reordered = await saveRows();
    assert.deepEqual(reordered[1].objects.map(o => o.index), [0, 1, 2, 3, 4]);
    assert.deepEqual(reordered[1].objects[1], { ...placed[1].objects[0], index: 1 });
    assert.equal(reordered[1].objects[0].id, placed[1].objects[1].id);
    // An active card can move within its row without changing selection counters.
    await handles.nth(1).click();
    await row.evaluate(el => el.scrollIntoView({ block: 'start' }));
    assert.equal(await page.getByRole('button', { name: /Move to empty row/ }).count(), 0);
    await page.keyboard.press('Escape');
    await handles.first().click();
    await row.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await page.getByRole('button', { name: /Move to empty row/ }).click();
    const transferred = await saveRows();
    assert.deepEqual(transferred[0].objects[0], reordered[1].objects[0]);
    assert.deepEqual(transferred[1].objects.map(o => o.index), [0, 1, 2, 3]);
    assert.equal(transferred[1].objects[0].id, placed[1].objects[0].id);
    await row.locator('.move-choice').first().click();
    await original.locator('[data-place-choice="0"]').evaluate(el => el.scrollIntoView({block:'start'}));
    await page.getByRole('button', { name: 'After choice 1 in row 2' }).click();
    await row.locator('[data-place-choice]').waitFor({ state:'detached' });
    await row.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await tool('Insert choice').click();
    const empty = page.getByRole('button', { name: 'Add first choice in row 1' });
    await empty.waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => document.querySelector('.slot.empty')?.getBoundingClientRect().height > 200);
    await page.mouse.click(300, 32);
    const newCard = row.locator('[data-place-choice="0"]');
    await newCard.waitFor();
    // A drag that starts within milliseconds of the insertion misses its slot: let the card land first.
    await page.waitForFunction(() => !document.getAnimations().some(a => a.id.startsWith('studio-')));
    await tool('Insert choice').dragTo(newCard, { targetPosition: { x: 100, y: 30 } });
    await row.locator('[data-place-choice="1"]').waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await newCard.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await tool('Insert choice').click();
    const topSlot = page.getByRole('button', { name: 'Before choice 1 in row 1' });
    await topSlot.hover();
    assert.ok((await topSlot.boundingBox()).width > 300);
    assert.equal(await newCard.evaluate(el => getComputedStyle(el.firstElementChild).translate), 'none');
    await page.keyboard.press('Escape');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await menu.hover();
    await click('Add row');
    await page.locator('#studio-row-2').waitFor();
    // The page may still be gliding to the new row, which would undo this scroll: repeat until it holds.
    const secondHeader = original.locator('.studio-row-head');
    for (let held = 0; held < 3;) {
        await secondHeader.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForTimeout(150);
        held = await secondHeader.evaluate(el => { const r = el.getBoundingClientRect(); return Math.abs((r.top + r.bottom - innerHeight) / 2) < 4; }) ? held + 1 : 0;
    }
    await tool('Insert row').dragTo(secondHeader);
    await page.locator('#studio-row-3').waitFor();
    const withMiddle = await saveRows();
    assert.equal(withMiddle[0].id, placed[0].id);
    assert.equal(withMiddle[1].objects.length, 0);
    assert.equal(withMiddle[2].id, placed[1].id);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.setViewportSize({ width: 1440, height: 900 });
    await row.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await row.getByRole('button', {name: 'Collapse row'}).click();
    await original.getByRole('button', {name: 'Collapse row'}).click();
    await row.locator('.move-row').click();
    await page.getByRole('button', { name: 'After row 2', exact:true }).click();
    const movedRows = await saveRows();
    assert.deepEqual(movedRows.map(r => r.id), [withMiddle[1].id, withMiddle[0].id, withMiddle[2].id, withMiddle[3].id]);
    assert.deepEqual(movedRows.map(r => r.index), [0,1,2,3]);
    assert.equal(await original.locator('.row-bg').isVisible(), false);
    await original.locator('.move-row').dragTo(row.locator('.studio-row-head'));
    const restoredRows = await saveRows();
    assert.deepEqual(restoredRows.map(r => r.id), withMiddle.map(r => r.id));
    assert.deepEqual(restoredRows[0].objects, withMiddle[0].objects);
    await settle();
    await page.evaluate(() => window.scrollTo({top:40, behavior:'instant'}));
    await tool('Insert row').click();
    await page.getByRole('button', { name: 'After row 2', exact: true }).click();
    await page.locator('#studio-row-4').waitFor();
    await settle();
    assert.equal(await scroll(), 40, 'Inserting at a visible gap should preserve scroll position');
    await page.locator('.lab-panel__toggle').click();
    await click('Original');
    await page.locator('.studio-main').waitFor({ state: 'detached' });
    await click('Studio');
    await page.locator('#studio-row-1').waitFor();
    await page.reload();
    await page.getByRole('button', { name: /Open project/ }).click();
    await page.locator('.mdc-dialog--open').first().waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /New project/ }).click();
    const title = page.locator('.inline-title [contenteditable=true]');
    await title.waitFor();
    await title.fill('A story');
    await page.getByLabel('Template', { exact: true }).selectOption({ label: 'Image Left' });
    await page.getByLabel('Choices per row', { exact: true }).selectOption({ label: '3 per row' });
    const limit = page.getByLabel('Allowed Choices', { exact: true });
    await limit.fill('2');
    await limit.press('Tab');
    assert.equal(await page.locator('.row-layout').getByText('No limit').count(), 0);
    const fold = await page.getByRole('button', { name: 'Collapse row' }).boundingBox();
    assert.ok(fold.x > page.viewportSize().width * 0.75);
    await page.getByLabel('Row note').fill('Revise later');
    const format = page.locator('.inline-title .format-toggle');
    const bold = page.locator('.inline-title [aria-label=bold]');
    assert.equal(await bold.isVisible(), false);
    await title.press('Control+a');
    await format.click();
    await bold.click();
    await title.locator('strong, b').first().waitFor();
    await format.click();
    await page.getByRole('button', { name: 'Collapse row' }).click();
    await page.locator('.row-folded').waitFor();
    assert.equal(await page.locator('.row-bg').isVisible(), false);
    await page.getByRole('button', { name: 'Expand row' }).click();
    assert.equal(await page.locator('.row-bg').isVisible(), true);
    await menu.hover();
    await click('Preview game');
    await page.getByText('A story', { exact: true }).waitFor();
    assert.equal(await page.getByText('Revise later').count(), 0);
    await page.keyboard.press('Escape');
    assert.equal(await page.getByLabel('Row note').inputValue(), 'Revise later');
    assert.equal(await page.locator('.studio-advanced').count(), 1);
    const canvas = page.locator('.ab-0');
    const background = () => canvas.evaluate(el => getComputedStyle(el).backgroundColor);
    assert.equal(await background(), 'rgb(153, 153, 153)');
    await menu.hover();
    await click('Switch theme');
    assert.equal(await background(), 'rgb(153, 153, 153)');
    const editedSave = page.waitForEvent('download');
    await menu.hover();
    await click('Download JSON');
    const edited = JSON.parse(await readFile(await (await editedSave).path(), 'utf8'));
    assert.equal(edited.rows[0].template, 3);
    assert.equal(edited.rows[0].objectWidth, 'col-md-4');
    assert.equal(edited.rows[0].allowedChoices, 2);
    assert.equal(edited.rows[0].editorNote, 'Revise later');
    assert.match(edited.rows[0].title, /<(strong|b)>A story/);
    await page.reload();
    await page.getByRole('button', { name: /Open project/ }).click();
    await page.locator('input[type=file][accept*=".json"]').first().setInputFiles({
        name: 'story.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(edited)),
    });
    await page.getByText('Data loaded successfully.', { exact: true }).first().waitFor();
    await click('Close');
    await page.getByLabel('Row note').waitFor();
    assert.equal(await page.getByLabel('Row note').inputValue(), 'Revise later');
    await start;
    assert.deepEqual(errors, []);
    console.log('same 1, DIFF 0; Studio walk-through passed');
} catch (error) {
    console.error(error);
    console.log('same 0, DIFF 1; Studio walk-through failed');
    process.exitCode = 1;
} finally {
    await browser.close();
    server?.close();
}
