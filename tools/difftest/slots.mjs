#!/usr/bin/env node
// Save slots in the browser's database, also after older engines used it: node tools/difftest/slots.mjs [<viewer dist> [<editor dist>]]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { BASE, CHROME, CHROME_ARGS, ROOT, openPage } from './lib.mjs';
import * as C from './creator-page.mjs';

const viewer = path.resolve(process.argv[2] ?? path.join(ROOT, 'ICCPlus_Viewer/dist'));
const editor = path.resolve(process.argv[3] ?? path.join(ROOT, 'ICCPlus/dist'));
const choice = (id) => ({ id, title: `Choice ${id}`, text: '', objectWidth: '', template: 1, requireds: [], scores: [], addons: [], groups: [] });
const project = { version: '2.9.0', rows: [{ id: 'r1', title: 'Row', titleText: '', requireds: [], allowedChoices: 0, currentChoices: 0, objects: [choice('aaa'), choice('bbb')] }], backpack: [], pointTypes: [], groups: [], words: [], variables: [] };
const slot = (app, name = 'Kept') => ({ stored: true, name, time: '01/02/2024', app });

/** Runs in the page: makes the databases an older engine or another page left behind. [name, version, { store: [options, [value, key][]] }] */
const seed = async (dbs) => {
  for (const [name, version, stores] of dbs) await new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version);
    request.onupgradeneeded = () => {
      for (const [store, [options, items]] of Object.entries(stores)) {
        const made = request.result.createObjectStore(store, options);
        for (const [value, key] of items) made.put(value, key);
      }
    };
    request.onsuccess = () => { request.result.close(); resolve(); };
    request.onerror = () => reject(request.error);
  });
};
const dialog = '.mdc-dialog--open';
const names = (page) => page.locator(`${dialog} .row.gx-0`).evaluateAll((rows) => rows.map((row) => row.querySelector('.mdi-play, .mdi-alpha-a-box-outline') ? row.querySelector('.col-12 > div').textContent : ''));
const ok = (page) => page.getByRole('button', { name: /^ok$/i }).last().click();
const chosen = (page) => page.evaluate(() => window.debugApp.rows[0].objects.filter((c) => c.isActive).map((c) => c.id));

// The viewer: core/player/Builds.svelte.
const kept = (page, name) => page.getByRole('dialog').getByRole('listitem').filter({ hasText: name });
const builds = (page) => page.locator('[role=dialog] li b').allTextContents();
async function bringIn(page, code) {
  await page.getByLabel('Code of a build').fill(code);
  await page.locator('form:has(textarea) button').click();
  await page.getByText('The build is loaded.').waitFor();
}

async function openSlots(page, app) {
  if (app === 'viewer') return void await page.getByRole('button', { name: 'Builds' }).click();
  await page.waitForTimeout(400);
  await page.evaluate(C.clickNth, ['.mdc-drawer .mdc-deprecated-list-item:has(.mdi-content-save), .mdc-top-app-bar button:has(.mdi-content-save)', 0]);
  await page.locator(`${dialog} .mdi-menu-right`).waitFor();
  await page.evaluate(C.quiet); // an opening dialog takes the focus: what is typed before that is lost
}
async function start(page, app) {
  await page.goto(BASE + 'index.html?classic', { waitUntil: 'domcontentloaded' });
  if (app === 'editor') await page.getByRole('button', { name: /open cyoa creator/i }).click();
  await openSlots(page, app);
}

const suites = {
  'viewer: save, load, delete': ['viewer', [], async (page) => {
    await bringIn(page, 'aaa');
    await page.getByLabel('Name of the build').fill('Mine');
    await page.keyboard.press('Enter');
    await kept(page, 'Mine').waitFor();
    await start(page, 'viewer');
    await kept(page, 'Mine').getByRole('button', { name: 'Load' }).click();
    await page.getByText('“Mine” is loaded.').waitFor();
    assert.deepEqual(await chosen(page), ['aaa']);
    await page.getByRole('button', { name: 'Delete “Mine”' }).click();
    await page.getByRole('button', { name: 'Delete it' }).click();
    await kept(page, 'Mine').waitFor({ state: 'detached' });
    await start(page, 'viewer');
    await page.waitForTimeout(300);
    assert.deepEqual(await builds(page), []);
  }],
  'viewer: slots of a page in a folder': ['viewer', [['cyoaPlusDB', 1, { cyoaStore: [undefined, []], buildStore: [undefined, [
    [slot('aaa', 'Not mine'), '/game/slot-0'], [slot('aaa', 'Not mine'), '/game/autoSave'], [slot('bbb', 'Fifth'), '/slot-4'], [slot('aaa', 'Auto Save'), '/autoSave'],
  ]] }]], async (page) => {
    await kept(page, 'Fifth').waitFor();
    assert.deepEqual(await builds(page), ['Auto Save', 'Fifth']);
    await kept(page, 'Fifth').getByRole('button', { name: 'Load' }).click();
    await page.waitForFunction(() => window.debugApp.rows[0].objects[1].isActive);
    assert.deepEqual(await chosen(page), ['bbb']);
  }],
  'viewer: builds of ICC': ['viewer', [['cyoaDB', 1, { buildStore: [{ keyPath: 'title' }, Array.from({ length: 120 }, (_, i) => [{ title: `Old ${String(i).padStart(3, '0')}`, value: ['aaa', 'bbb'] }])] }]], async (page) => {
    await kept(page, 'Old 000').getByRole('button', { name: 'Load' }).click();
    await page.waitForFunction(() => window.debugApp.rows[0].objects.every((c) => c.isActive));
  }],
  'viewer: slots of the first ICC Plus 2': ['viewer', [['cyoaDB', 3, {
    cyoaStore: [undefined, [[slot(project, 'Project'), '/slot-0']]],
    buildStore: [undefined, [[slot('bbb', 'Second'), '/slot-1'], [{ title: 'Oldest', value: 'aaa' }, 'Oldest']]],
  }]], async (page) => {
    await kept(page, 'Second').waitFor();
    await kept(page, 'Oldest').waitFor({ timeout: 5000 });
    await page.waitForFunction(async () => (await indexedDB.databases()).find((db) => db.name === 'cyoaDB')?.version === 1);
  }],
  'viewer: save while another tab holds the old database': ['viewer', [], async (page) => {
    const other = await page.context().newPage();
    await other.goto(BASE + 'project.json');
    await other.evaluate(() => new Promise((resolve, reject) => {
      indexedDB.deleteDatabase('cyoaDB');
      const request = indexedDB.open('cyoaDB', 3);
      request.onupgradeneeded = () => { request.result.createObjectStore('cyoaStore'); request.result.createObjectStore('buildStore'); };
      request.onsuccess = () => { window.held = request.result; resolve(); };
      request.onerror = () => reject(request.error);
    }));
    await start(page, 'viewer');
    await bringIn(page, 'aaa');
    await page.getByRole('button', { name: 'Save in this browser' }).click();
    await kept(page, 'Build 1').waitFor({ timeout: 5000 });
  }],
  'editor: save, load': ['editor', [['cyoaPlusDB', 1, { buildStore: [undefined, []] }]], async (page) => { // the viewer had made the database without a place for projects
    await page.locator(`${dialog} button:has(.mdi-content-save)`).first().click();
    await page.locator(`${dialog} .mdi-play`).waitFor({ timeout: 5000 });
    await start(page, 'editor');
    await page.locator(`${dialog} button:has(.mdi-play)`).click();
    await ok(page);
    await page.getByText('Data loaded successfully.').waitFor();
  }],
  'editor: auto save of ICC Plus 1': ['editor', [['ICCPlus', 1, { autoSave: [undefined, [[project, '1']]] }]], async (page) => {
    await start(page, 'editor');
    await page.locator(`${dialog} button:has(.mdi-alpha-a-box-outline)`).click();
    await ok(page);
    await page.getByText('Data loaded successfully.').waitFor({ timeout: 5000 });
    assert.equal(await page.evaluate(() => window.debugApp.rows[0].objects.length), 2);
  }],
};

const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
let failed = 0;
for (const [name, [app, dbs, check]] of Object.entries(suites)) {
  const dir = app === 'viewer' ? viewer : editor;
  if (!fs.existsSync(path.join(dir, 'index.html'))) continue;
  const { ctx, page, errors } = await openPage(browser, dir, Buffer.from(JSON.stringify(project)), 1, () => {});
  page.setDefaultTimeout(10000);
  try {
    await page.goto(BASE + 'project.json');
    await page.evaluate(seed, dbs);
    await start(page, app);
    await check(page);
    assert.deepEqual(errors, []);
    console.log(`ok   ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL ${name}: ${String(error.message).split('\n').slice(0, 6).join(' ')} ${errors[0] ?? ''}`);
  } finally { await ctx.close(); }
}
await browser.close();
console.log(`same ${Object.keys(suites).length - failed}, DIFF ${failed}`);
process.exitCode = failed ? 1 : 0;
