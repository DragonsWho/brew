#!/usr/bin/env node
// Do the games people keep in their browsers live through a release? Real games and a new one are opened, changed and kept in the old
// editor; then the same address serves the new one, and every draft, version, numbered slot and setting has to be there, the same.
//
//   node tools/difftest/upgrade.mjs <dist of what is live> [<new dist>]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { CHROME, CHROME_ARGS, MIME, ROOT, loadCorpus } from './lib.mjs';
import { saveWindow } from './brew-page.mjs';

const [old, fresh = path.join(ROOT, 'ICCPlus/dist')] = process.argv.slice(2).map((dir) => path.resolve(dir));
let dist = old;
const server = http.createServer(async (req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
  const body = await readFile(path.join(dist, name)).catch(() => undefined);
  res.writeHead(body ? 200 : 404, { 'content-type': MIME[path.extname(name)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS }), context = await browser.newContext(), errors = [];
context.setDefaultTimeout(20000);
const start = async () => {
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(base);
  await page.getByRole('button', { name: /New project/ }).waitFor();
  return page;
};
const project = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.debugApp)));
function leaves(a, b, at = '', out = []) {
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object') for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) leaves(a[key], b[key], `${at}.${key}`, out);
  else out.push(`${at}: ${String(JSON.stringify(a)).slice(0, 60)} -> ${String(JSON.stringify(b)).slice(0, 60)}`);
  return out;
}
const keep = async (page) => {
  await page.waitForTimeout(300);
  await page.keyboard.press('Control+s');
  await page.getByText('Kept in this browser.').first().waitFor();
};

const { games } = loadCorpus({}), kept = [], TITLE = 'Written before the release';
const real = games.filter(({ path }) => fs.statSync(path).size < 6e6).filter((_, i) => i % 4 === 0).slice(0, 5);
for (const game of real) {
  const page = await start(), was = JSON.parse(fs.readFileSync(game.path, 'utf8')).rows.length;
  await page.getByRole('button', { name: /Open project/ }).click();
  await page.locator('input[type=file]').first().setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: fs.readFileSync(game.path) });
  await page.waitForFunction((n) => window.debugApp?.rows.length === n && window.debugApp.rows.length > 0, was);
  await keep(page); // the state before
  await page.evaluate((title) => { window.debugApp.rows[0].debugTitle = title; }, TITLE);
  await keep(page);
  kept.push({ name: game.id, id: await page.evaluate(() => window.debugApp.editorGameId), project: await project(page) });
  await page.close();
}
{ // one of their own, closed without a word
  const page = await start();
  await page.getByRole('button', { name: /New project/ }).click();
  await page.getByRole('button', { name: 'Grimoire', exact: true }).click();
  await page.locator('[aria-label="Heading title"][contenteditable=true]').waitFor();
  await page.keyboard.type('The old lighthouse');
  await page.keyboard.press('Escape');
  await keep(page);
  kept.push({ name: 'a new one', id: await page.evaluate(() => window.debugApp.editorGameId), project: await project(page) });
  await page.close();
}
const stores = () => context.pages()[0].evaluate(async () => Object.fromEntries(await Promise.all((await indexedDB.databases()).map(async ({ name, version }) => [name, [version, await new Promise((done) => {
  const open = indexedDB.open(name);
  open.onsuccess = async () => {
    const db = open.result, counts = {};
    await Promise.all([...db.objectStoreNames].map((store) => new Promise((ok) => { const count = db.transaction(store).objectStore(store).count(); count.onsuccess = () => { counts[store] = count.result; ok(); }; })));
    db.close();
    done(counts);
  };
})]]))));
let page = await start();
const before = await stores();
await page.close();

dist = fresh; // the release
page = await start();
await page.waitForTimeout(500);
const after = await stores(), problems = [];
for (const [name, [, counts]] of Object.entries(before)) for (const [store, n] of Object.entries(counts)) if ((after[name]?.[1][store] ?? 0) < n) problems.push(`${name}/${store}: ${n} -> ${after[name]?.[1][store] ?? 0}`);
await page.close();
for (const { name, id, project: was } of kept) {
  page = await start();
  const save = await saveWindow(page), at = kept.length - 1 - kept.findIndex((one) => one.id === id); // the last one kept is the first of the list
  await save.locator('li').nth(at).getByRole('button', { name: 'Open', exact: true }).click();
  await page.waitForFunction((id) => window.debugApp?.editorGameId === id, id).catch(() => problems.push(`${name}: another game is open`));
  await page.locator('.studio-main').first().waitFor();
  const diffs = leaves(was, await project(page)).filter((one) => !/: undefined -> /.test(one)); // a game that is opened gets its missing defaults
  if (diffs.length) problems.push(`${name}: ${diffs.length} fields, ${diffs.slice(0, 4).join(' | ')}`);
  console.log(`${diffs.length ? 'X' : '.'} ${name}: ${was.rows.length} rows`);
  await page.close();
}
console.log('stores', JSON.stringify(before), '->', JSON.stringify(after));
await browser.close();
server.close();
if (errors.length) problems.push(...new Set(errors));
console.log(problems.length ? `upgrade: FAIL\n${problems.join('\n')}` : `upgrade: PASS ${kept.length} games`);
process.exitCode = problems.length ? 1 : 0;
