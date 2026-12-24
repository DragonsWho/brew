// The editor under a finger, for studio.mjs: node tools/difftest/studio-phone.mjs http://localhost:8192/ runs it alone.
// An emulated phone has no keyboard, no browser bars and does not zoom: those are looked at on a real one.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { CHROME, CHROME_ARGS } from './lib.mjs';

export async function onPhone(browser, base) {
    const context = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const names = () => page.evaluate(() => window.debugApp.rows.map((row) => row.title));
    const button = (name) => page.getByRole('button', { name, exact: true });
    /** A sheet at the bottom, as wide as the screen; everything in it can be reached. */
    const isSheet = async (sheet) => {
        await sheet.waitFor();
        await sheet.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))));
        const box = await sheet.boundingBox();
        assert.deepEqual([box.x, box.width, Math.round(box.y + box.height)], [0, 390, 760]);
        assert.ok(box.y > 200, 'the page stays in sight');
        assert.ok(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth), 'nothing sticks out');
    };
    await page.goto(base + '?demo');
    const card = page.locator('[data-card]').first(), tools = page.locator('.card-tools').first();

    // One button on the page; the tools come in a sheet and go with it.
    const insert = page.getByRole('complementary', { name: 'Insert tools' });
    await button('Tools').waitFor();
    assert.equal(await insert.isVisible(), false);
    await button('Tools').tap();
    await isSheet(insert);
    await button('Close the tools').tap({ position: { x: 100, y: 100 } });
    assert.equal(await insert.isVisible(), false);

    // A card is put where a label is tapped, not beside it.
    const cards = () => page.evaluate(() => window.debugApp.rows[0].objects.length), had = await cards();
    await button('Tools').tap();
    await button('Insert choice').tap();
    await page.locator('.slot .ghost').first().waitFor();
    const ghost = page.locator('.slot .ghost').first();
    await ghost.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))));
    const label = await ghost.boundingBox();
    // Inside the place the label stands for, but on no label.
    const beside = await page.locator('.slot').first().evaluate((slot) => {
        const box = slot.getBoundingClientRect();
        for (let y = box.top + 3; y < box.bottom; y += 6) for (let x = box.left + 3; x < box.right; x += 6)
            if (y > 60 && !document.elementFromPoint(x, y)?.closest('.ghost, .hint')) return { x, y };
    });
    await page.touchscreen.tap(beside.x, beside.y);
    await page.waitForTimeout(150);
    assert.equal(await cards(), had);
    await page.touchscreen.tap(label.x + label.width / 2, label.y + label.height / 2);
    await page.waitForFunction((n) => window.debugApp.rows[0].objects.length === n, had + 1);
    await page.keyboard.press('Escape');
    page.on('dialog', (dialog) => dialog.accept());
    await page.reload();

    // A long press opens the settings; there are no tools on a card before that.
    const hold = (el) => el.evaluate((it) => {
        const { left, top } = it.getBoundingClientRect();
        it.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: left + 12, clientY: top + 12 }));
    });
    assert.equal(await tools.evaluate((el) => getComputedStyle(el).opacity), '0');
    await hold(card);
    const panel = page.getByRole('dialog', { name: 'Card settings' });
    await isSheet(panel);
    const prices = () => card.locator('.price p').count(), before = await prices();
    await panel.getByRole('button', { name: '+ Price' }).tap();
    const price = page.getByRole('dialog', { name: 'Price' });
    await isSheet(price);
    assert.equal(await price.locator('input').evaluate((el) => el === document.activeElement), false, 'no keyboard unasked');
    assert.equal(await prices(), before + 1);
    await price.getByRole('button', { name: 'Delete price' }).tap();
    assert.equal(await prices(), before);
    await panel.getByRole('button', { name: 'Close' }).tap();

    // One tap takes the card, two write; how the words look is asked for.
    const title = card.locator('[aria-label="Choice title"]'), isTaken = () => page.evaluate(() => window.debugApp.rows[0].objects[0].isActive);
    await title.tap();
    await page.waitForFunction(() => window.debugApp.rows[0].objects[0].isActive);
    assert.equal(await page.locator('[contenteditable=true]').count(), 0);
    await title.tap();
    await page.waitForFunction(() => !window.debugApp.rows[0].objects[0].isActive);
    await page.waitForTimeout(600); // not a double tap with the next
    await title.dblclick();
    await page.locator('[data-card] [contenteditable=true]').waitFor();
    const words = page.getByRole('toolbar', { name: 'Words' });
    assert.equal(await words.count(), 0);
    await button('How the words look').tap();
    await words.getByRole('button', { name: 'Bold' }).tap();
    // Any color: the own picker, the words show it at once and stay open for writing.
    await words.getByRole('button', { name: 'Color', exact: true }).tap();
    await words.getByRole('button', { name: 'Any color' }).tap();
    await words.getByRole('slider', { name: 'Words: color' }).tap({ position: { x: 40, y: 130 } });
    await words.getByText('Hard to read').waitFor();
    assert.match(await page.evaluate(() => window.debugApp.rows[0].objects[0].title), /color:/);
    assert.equal(await page.locator('[contenteditable=true]').count(), 1);
    await words.getByRole('button', { name: 'Style', exact: true }).tap();
    await words.getByRole('button', { name: '+ New style' }).tap();
    await words.getByLabel('Behind', { exact: true }).tap();
    await words.getByRole('slider', { name: 'Behind: color' }).waitFor();
    await words.getByRole('button', { name: 'Cancel' }).tap();
    await words.getByRole('button', { name: 'Close' }).tap();
    assert.match(await page.evaluate(() => window.debugApp.rows[0].objects[0].title), /<b[ >]|bold/);
    await page.keyboard.press('Escape');
    assert.equal(await isTaken(), false);

    // An empty title of an older game shows its place while the settings are open, and one tap there writes.
    await page.evaluate(() => { window.debugApp.editorReadableIds = false; window.debugApp.rows[0].objects[0].title = ''; });
    const faint = title.and(page.locator('.ghost'));
    assert.equal(await faint.count(), 0);
    await hold(card);
    await isSheet(panel);
    await faint.tap();
    await page.locator('[data-card] [contenteditable=true]').waitFor();
    await page.keyboard.type('Named');
    await page.waitForTimeout(400); // the wait for a second tap is over
    await page.keyboard.press('Escape');
    assert.deepEqual(await page.evaluate(() => { const { title, isActive } = window.debugApp.rows[0].objects[0]; return [title.replace(/<[^>]*>/g, ''), !!isActive]; }), ['Named', false]);
    assert.equal(await panel.count(), 0);

    // Both kinds of points are whole on the bar.
    const bar = await page.locator('.pointbar-center--creator').evaluate((el) => [el.scrollWidth, el.clientWidth]);
    assert.ok(bar[0] <= bar[1], `the points are cut: ${bar}`);

    // A game of one's own, another one over it, and after a reload the last is one tap away.
    const home = async () => { await page.getByRole('button', { name: 'Menu', exact: true }).tap(); await page.getByRole('button', { name: 'CYOA Brew' }).tap(); };
    const begin = async (name) => {
        await page.getByRole('button', { name: /New project/ }).tap();
        await button('Dark').tap();
        await button('Graphite').tap();
        await page.waitForFunction(() => window.debugApp.rows.length === 1);
        await page.locator('[aria-label="Heading title"]').dblclick();
        await page.keyboard.type(name);
        await page.keyboard.press('Escape');
    };
    await home();
    await begin('First');
    await home();
    await begin('Second');
    assert.deepEqual(await names(), ['Second']);
    assert.equal(await page.evaluate(() => window.debugApp.rows[0].rowJustify), 'center');
    await page.keyboard.press('Control+s');
    const kept = () => page.evaluate(() => new Promise((done) => { const open = indexedDB.open('cafeiccDrafts'); open.onsuccess = () => { const all = open.result.transaction('about').objectStore('about').getAll(); all.onsuccess = () => { open.result.close(); done(all.result.map(({ name }) => name).sort()); }; }; }));
    for (let i = 0; i < 40 && (await kept()).length < 2; i++) await page.waitForTimeout(100);
    assert.deepEqual(await kept(), ['First', 'Second']);
    await page.goto(base);
    await page.getByRole('button', { name: /Continue editing.*Second/ }).tap();
    await page.waitForFunction(() => window.debugApp.rows[0]?.title === 'Second');
    assert.deepEqual(errors, []);
    await context.close();
}

if (process.argv[1] === import.meta.filename) {
    const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
    try { await onPhone(browser, process.argv[2]); console.log('phone: passed'); } finally { await browser.close(); }
}
