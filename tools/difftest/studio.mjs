// Run against the local editor with node tools/difftest/studio.mjs http://localhost:8192/
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { CHROME, CHROME_ARGS } from './lib.mjs';

const url = new URL(process.argv[2]);
assert(['localhost', '127.0.0.1'].includes(url.hostname));
const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const click = text => page.getByText(text, { exact: true }).first().click();
    await page.goto(url.href);
    await page.getByText(/Open Cyoa Creator/i).first().waitFor();
    assert.equal(await page.locator('.studio-home').count(), 0);

    url.search = 'lab=studio';
    await page.goto(url.href);
    await page.getByText(/Open Cyoa Creator/i).first().click();
    await click('Features');
    await page.getByRole('searchbox').fill('sound');
    await page.getByText('Sound effects', { exact: true }).waitFor();
    assert.equal(await page.getByText('Variables', { exact: true }).count(), 0);
    await page.keyboard.press('Escape');
    await click('Try a sample row');
    const advanced = page.locator('.studio-advanced');
    await advanced.nth(2).waitFor();
    for (const index of [0, 1]) {
        await advanced.nth(index).click();
        assert.equal(await advanced.nth(index).getAttribute('aria-expanded'), 'true');
        await advanced.nth(index).click();
    }
    await click('Preview');
    await click('The forest');
    const download = page.waitForEvent('download');
    await click('Download JSON');
    const project = JSON.parse(await readFile(await (await download).path(), 'utf8'));
    assert.equal(project.rows[0].allowedChoices, 1);
    assert.deepEqual(project.rows[0].objects.map(o => o.isActive), [true, false]);
    await click('Edit row');
    await click('New choice');
    await advanced.nth(3).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await click('Menu');
    await click('Add row');
    await page.locator('#studio-row-1').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.locator('.lab-panel__toggle').click();
    await click('Original');
    await page.locator('.studio-main').waitFor({ state: 'detached' });
    await click('Studio');
    await page.locator('#studio-row-1').waitFor();
    assert.deepEqual(errors, []);
    console.log('Studio smoke passed');
} finally {
    await browser.close();
}
