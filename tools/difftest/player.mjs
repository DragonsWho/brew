#!/usr/bin/env node
// The player's side of a game: the bar, the builds in this browser, and a game in a frame of cyoa.cafe with the real helper of the site.
//   node player.mjs [--shim <cheat_shim.js>] [--shots <dir>]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ROOT, CHROME, CHROME_ARGS, MIME, args } from './lib.mjs';
import { zooGame } from './zoo-game.mjs';

const o = args(process.argv.slice(2)), dist = path.join(ROOT, 'ICCPlus_Viewer/dist'), { game } = zooGame();
Object.assign(game, { importedChoicesIsOpen: true, enableSearch: true });
Object.assign(game.styling, { backgroundColor: '#17131f', barBackgroundColor: '#241a33', barTextColor: '#f0e6ff', barIconColor: '#d9b8ff', barPointPos: '#8fe3b0', barTextFont: 'Georgia', barTextSize: 17 });
for (const point of game.pointTypes.slice(0, 2)) point.beforeText = 'Magic:'; // real games have points of the same name
game.pointTypes = game.pointTypes.map((point, i) => i < 4 ? point : { ...point, isNotShownPointBar: true });
game.rows = game.rows.filter(({ objects }) => !objects.some(({ id }) => id.startsWith('clear-'))); // one of them is taken by itself after a reset
const shim = o.shim ?? path.join(ROOT, '../site-frontend-backend/cheat_shim.js');
const listen = (handler) => new Promise((ok) => { const server = http.createServer(handler); server.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${server.address().port}`)); });
const games = await listen((request, response) => {
    const at = new URL(request.url, 'http://x').pathname, name = at === '/' ? '/index.html' : at;
    const give = (type, body) => response.writeHead(200, { 'content-type': type }).end(body);
    if (name === '/project.json') return give('application/json', JSON.stringify(game));
    if (name === '/shim.js') return give('text/javascript', fs.readFileSync(shim));
    const file = path.join(dist, name);
    if (!fs.existsSync(file)) return response.writeHead(404).end();
    const body = fs.readFileSync(file);
    give(MIME[path.extname(file)] ?? 'application/octet-stream', name === '/index.html' && request.url.includes('__save') ? String(body).replace('</body>', '<script src="/shim.js"></script></body>') : body);
});
// The page around the game, as useCheatBridge.ts does it.
const site = await listen((_, response) => response.writeHead(200, { 'content-type': 'text/html' }).end(`<body style="margin:0"><iframe style="border:0;width:100vw;height:100vh" src="${games}/?__save=1"></iframe><script>
    const saved = [], got = []; let isPublic = false;
    const send = (message) => document.querySelector('iframe').contentWindow.postMessage({ source: 'cyoacafe-cheat-host', ...message }, '${games}');
    onmessage = ({ data }) => {
        got.push(data);
        if (data.kind === 'ready') { send({ kind: 'hello', fullBuilds: true }); send({ kind: 'gate', gameId: 'g', unlocked: false }); send({ kind: 'mode', mode: 'save' }); }
        if (data.kind === 'listBuilds') send({ kind: 'builds', builds: saved });
        if (data.kind === 'postBuild') {
            if (!data.newBuild) saved.shift();
            saved.unshift({ code: data.build.code, count: data.build.summary.count, points: data.build.summary.points, time: Date.now(), isPublic: isPublic = data.isPublic ?? isPublic });
            send({ kind: 'buildResult', ok: true, isPublic });
            send({ kind: 'gate', gameId: 'g', unlocked: true });
        }
    };
</script>`));

const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
const shot = (page, name) => o.shots && page.screenshot({ path: path.join(o.shots, `player-${name}.png`) });
const errors = [];
async function open(url, viewport = { width: 1100, height: 700 }) {
    const context = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] }), page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url);
    const frame = url === site ? page.frameLocator('iframe') : page, inside = () => url === site ? page.frames()[1] : page;
    await frame.locator('.pointbar-icons').first().waitFor({ state: 'attached' });
    return { page, frame, taken: () => inside().evaluate(() => window.debugApp.rows.flatMap(({ objects }) => objects).filter(({ isActive }) => isActive).map(({ id }) => id)), inside };
}
const free = game.rows.flatMap(({ objects }) => objects).filter((card) => !card.requireds?.length && !card.isNotSelectable && !card.isSelectableMultiple && /^price-/.test(card.id)).slice(0, 2).map(({ id }) => id);
const take = async ({ inside, taken }, id) => {
    await inside().locator('.choice').filter({ has: inside().getByText(titles.get(id), { exact: true }) }).first().click();
    await inside().waitForFunction((id) => window.debugApp.rows.flatMap(({ objects }) => objects).find((card) => card.id === id).isActive, id);
    return taken();
};
for (const [i, title] of ['Long sword', 'Round shield'].entries()) game.rows.flatMap(({ objects }) => objects).find(({ id }) => id === free[i]).title = title;
const titles = new Map(game.rows.flatMap(({ objects }) => objects).map(({ id, title }) => [id, title]));
const all = {
    async 'in this browser'() {
        const it = await open(games), { page, taken } = it;
        await shot(page, 'bar');
        for (const id of free) await take(it, id);
        const both = await taken();
        assert.ok(free.every((id) => both.includes(id)), `${both}`);
        await page.getByRole('button', { name: 'Builds' }).click();
        const window_ = page.getByRole('dialog', { name: 'Builds' });
        await window_.getByLabel('Name of the build').fill('Mine');
        await window_.getByRole('button', { name: 'Save in this browser' }).click();
        await window_.getByText('“Mine” is saved in this browser.').waitFor();
        await window_.getByRole('button', { name: 'Copy the code' }).click();
        await window_.getByText('The code is copied.').waitFor();
        const code = await page.evaluate(() => navigator.clipboard.readText());
        await window_.getByRole('button', { name: 'Copy as text' }).click();
        await shot(page, 'builds');
        await page.keyboard.press('Escape');
        await window_.waitFor({ state: 'detached' });
        // Start over asks once more.
        await page.getByRole('button', { name: 'Open Import Window' }).click();
        await shot(page, 'menu');
        await page.getByRole('menuitem', { name: 'Start over' }).click();
        assert.deepEqual(await taken(), both);
        await page.getByRole('menuitem', { name: 'Press again' }).click();
        await page.waitForFunction(() => !window.debugApp.rows.some(({ objects }) => objects.some(({ isActive }) => isActive)));
        // After a reload it is there; loading it can be undone.
        await page.reload();
        await page.getByRole('button', { name: 'Builds' }).click();
        await window_.getByRole('listitem').filter({ hasText: 'Mine' }).getByRole('button', { name: 'Load' }).click();
        await window_.getByText('“Mine” is loaded.').waitFor();
        assert.deepEqual((await taken()).sort(), both.toSorted());
        await window_.getByRole('button', { name: 'Undo' }).click();
        await window_.getByText('what you had before').waitFor();
        assert.deepEqual(await taken(), []);
        // By code, plain and packed.
        const packed = await page.evaluate(async (code) => btoa(String.fromCharCode(...new Uint8Array(await new Response(new Blob([code]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()))), code);
        for (const text of [code, packed]) {
            await window_.getByLabel('Code of a build').fill(text);
            await window_.locator('form', { has: page.locator('textarea') }).getByRole('button', { name: 'Load' }).click();
            await window_.getByText('The build is loaded.').waitFor();
            assert.deepEqual((await taken()).sort(), both.toSorted());
            await window_.getByRole('button', { name: 'Undo' }).click();
            await window_.getByText('what you had before').waitFor();
        }
        // Cards that are only a picture count, too.
        await page.evaluate((id) => { const card = window.debugApp.rows.flatMap(({ objects }) => objects).find((one) => one.id === id); card.title = ''; }, free[0]);
        await window_.getByLabel('Code of a build').fill(free[0]);
        await window_.locator('form', { has: page.locator('textarea') }).getByRole('button', { name: 'Load' }).click();
        await window_.getByText('1 card', { exact: true }).waitFor();
        assert.ok(await window_.getByRole('button', { name: 'Save in this browser' }).isEnabled());
        await page.evaluate(([id, title]) => { window.debugApp.rows.flatMap(({ objects }) => objects).find((one) => one.id === id).title = title; }, [free[0], titles.get(free[0])]);
        await window_.getByRole('button', { name: 'Delete “Mine”' }).click();
        await window_.getByRole('button', { name: 'Delete it' }).click();
        await window_.getByText('Mine', { exact: true }).waitFor({ state: 'detached' });
        await page.keyboard.press('Escape');
        for (const [name, button] of [['Settings', 'menuitem'], ['Find a card', 'menuitem']]) {
            await page.getByRole('button', { name: 'Open Import Window' }).click();
            const item = page.getByRole(button, { name });
            if (!await item.count()) { await page.keyboard.press('Escape'); continue; }
            await item.click();
            await page.getByRole('dialog', { name }).waitFor();
            await page.waitForTimeout(o.shots ? 300 : 0);
            if (name === 'Find a card') {
                await page.getByLabel('Words on the card').fill('zzz');
                await page.getByText('No such card').waitFor();
                await page.getByLabel('Words on the card').fill('sword');
                await page.locator('.found .choice').first().waitFor();
            }
            await shot(page, name.split(' ')[0].toLowerCase());
            await page.keyboard.press('Escape');
            await page.getByRole('dialog', { name }).waitFor({ state: 'detached' });
        }
    },
    async 'on a phone'() {
        const it = await open(games, { width: 390, height: 780 }), { page } = it;
        await take(it, free[0]);
        await shot(page, 'phone-bar');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is wider than the phone');
        const covered = await page.evaluate(() => { const bar = document.querySelector('.pointBar'); return [parseFloat(getComputedStyle(document.querySelector('.ab-0')).paddingBottom), bar.offsetHeight]; });
        assert.equal(covered[0], covered[1], 'the page leaves room for the bar');
        await page.getByRole('button', { name: 'Builds' }).click();
        await page.waitForTimeout(300);
        await shot(page, 'phone-builds');
    },
    async 'the next visit'() {
        const it = await open(games), { page, taken } = it, asked = [], strip = page.getByText('You stopped here with');
        page.on('dialog', (dialog) => { asked.push(dialog.type()); void dialog.accept(); });
        await page.waitForTimeout(1200);
        await page.reload();
        await page.waitForTimeout(1200);
        assert.deepEqual([asked, await strip.count()], [[], 0], 'nothing was done, nothing is asked');
        for (const id of free) await take(it, id);
        const both = await taken();
        await page.waitForTimeout(1500);
        await page.reload();
        await strip.waitFor();
        assert.deepEqual([asked, await taken()], [['beforeunload'], []]);
        await shot(page, 'next-visit');
        await page.getByRole('button', { name: 'Continue' }).click();
        await page.waitForFunction((n) => window.debugApp.rows.flatMap(({ objects }) => objects).filter(({ isActive }) => isActive).length === n, both.length);
        assert.deepEqual((await taken()).sort(), both.toSorted());
        assert.equal(await strip.count(), 0);
        // Kept and not changed since: no question. Begun anew: the visit before is still to be had.
        await page.waitForTimeout(1500);
        await page.reload();
        await strip.waitFor();
        assert.equal(asked.length, 1);
        await take(it, free[0]);
        await strip.waitFor({ state: 'detached' });
        await page.waitForTimeout(1500);
        await page.reload();
        await strip.waitFor();
        await page.getByRole('button', { name: 'Builds' }).click();
        const window_ = page.getByRole('dialog', { name: 'Builds' });
        await window_.getByRole('listitem').filter({ hasText: 'And the time before' }).getByRole('button', { name: 'Load' }).click();
        await window_.getByText('is loaded.').waitFor();
        assert.deepEqual((await taken()).sort(), both.toSorted());
    },
    async 'on cyoa.cafe'() {
        const it = await open(site), { page, frame, taken, inside } = it;
        await page.waitForFunction(() => got.some(({ kind, active }) => kind === 'barTakeover' && active));
        for (const id of free) await take(it, id);
        const both = await taken();
        await page.waitForTimeout(400);
        await shot(page, 'cafe-bar');
        // The buttons of the game stand on the bar of the site.
        await frame.locator('.bar .btn.icon[title="Builds"]').click();
        const window_ = frame.getByRole('dialog', { name: 'Builds' });
        await window_.getByRole('button', { name: 'Save on cyoa.cafe' }).click();
        await window_.getByText('Only you see it.').waitFor();
        await window_.getByRole('heading', { name: 'On cyoa.cafe' }).waitFor();
        await window_.getByRole('button', { name: 'Update my build on cyoa.cafe' }).waitFor();
        await page.waitForTimeout(300);
        await shot(page, 'cafe-builds');
        const [build] = await page.evaluate(() => saved);
        assert.equal(build.count, both.length);
        assert.ok(!build.isPublic);
        // The same as the site's own helper would have sent.
        await page.keyboard.press('Escape');
        const post = await page.evaluate(() => got.find(({ kind }) => kind === 'postBuild').build);
        await window_.waitFor({ state: 'detached' });
        await page.evaluate(() => { got.length = 0; });
        await frame.locator('.fab').click();
        await frame.getByRole('button', { name: 'Update my build', exact: true }).click();
        await page.waitForFunction(() => got.some(({ kind }) => kind === 'postBuild'));
        const theirs = await page.evaluate(() => got.find(({ kind }) => kind === 'postBuild').build);
        assert.deepEqual(post.summary.choices.map(({ id, title, r }) => [id, title, r]), theirs.summary.choices.map(({ id, title, r }) => [id, title, r]));
        const [mine, their] = [post, theirs].map(({ code }) => code.split(',').sort());
        assert.deepEqual([post.summary.rows, mine], [theirs.summary.rows, their]);
        assert.ok(mine.some((entry) => entry.startsWith('BREW-STATE/')), 'the exact state goes along');
        // Loaded by the page, into a game without choices.
        await page.reload();
        await page.waitForFunction(() => got.some(({ kind, active }) => kind === 'barTakeover' && active));
        assert.deepEqual(await taken(), []);
        await page.evaluate((code) => send({ kind: 'loadBuild', code }), build.code);
        await inside().waitForFunction((n) => window.debugApp.rows.flatMap(({ objects }) => objects).filter(({ isActive }) => isActive).length === n, both.length);
        assert.deepEqual((await taken()).sort(), both.toSorted());
        assert.equal(await frame.locator('.forPage').count(), 0);
    },
};
let failed = 0;
await Promise.all(Object.entries(all).map(async ([name, run]) => {
    try { await run(); console.log(`ok   ${name}`); } catch (error) { failed++; console.log(`FAIL ${name}: ${error.stack.split('\n').slice(0, 14).join('\n')}`); }
}));
if (errors.length) { failed++; console.log(`errors: ${[...new Set(errors)].join('\n')}`); }
console.log(`player: ${failed ? 'FAIL' : 'PASS'}`);
await browser.close();
process.exit(failed ? 1 : 0);
