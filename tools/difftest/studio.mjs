// Studio walk-through: node tools/difftest/studio.mjs [http://localhost:8192/ | <editor dist>]
// Without a URL it serves the built editor (default ICCPlus/dist) itself. Last line is in the suites' format.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import JSZip from 'jszip';
import { chromium } from 'playwright-core';
import { CHROME, CHROME_ARGS, MIME, ROOT } from './lib.mjs';
import { onPhone } from './studio-phone.mjs';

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
// The tools of a card or a row slide out under the mouse. A click on one that still slides misses, and playwright then scrolls the page
// from under the mouse, which closes them for good.
async function useTool(tools, name) {
    await tools.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await tools.hover();
    await tools.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))));
    await tools.getByRole('button', { name }).click();
}
// The other half of the walk, at the same time in windows of its own: a new game from a look, the demo, a row copied between tabs.
async function startOfGame(base) {
    const context = await browser.newContext(), errors = [];
    const open = async (search) => {
        const page = await context.newPage();
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(base + search);
        return page;
    };
    const page = await open('');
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
    assert.deepEqual(await texts(), [['The lighthouse', 'A storm is coming.', ['', '', '', '', '', '', 'Climb up']]]);

    // The demo is a cheat sheet: every card does what it says. It fits on one large screen.
    const demo = await open('?demo');
    const card = (title) => demo.locator('[data-place-row]:not([data-place-row="6"]) [data-card]').filter({ has: demo.locator('h3', { hasText: new RegExp(`^\\s*${title}\\s*$`) }) }).first();
    const take = (title) => card(title).click({ position: { x: 8, y: 8 } });
    await card('Costs').waitFor();
    const height = await demo.evaluate(() => document.documentElement.scrollHeight);
    assert.ok(height < 1150, `the cheat sheet is ${height} px long`);
    // A row of an older game without a title: its tools stand above those of its cards, not among them.
    const bars = await demo.evaluate(async () => {
        const app = window.debugApp, row = app.rows[1], was = [app.editorReadableIds, row.title, row.titleText];
        [app.editorReadableIds, row.title, row.titleText] = [false, '', ''];
        await new Promise((done) => setTimeout(done, 300));
        const section = document.querySelector('[data-place-row="1"]'), end = section.querySelector('.row-tools').getBoundingClientRect().bottom;
        const tops = [...section.querySelectorAll('.card-tools')].map((el) => el.getBoundingClientRect().top);
        [app.editorReadableIds, row.title, row.titleText] = was;
        return { end, top: Math.min(...tops) };
    });
    assert.ok(bars.end <= bars.top, `tools of a row over those of a card: ${JSON.stringify(bars)}`);
    const taken = () => demo.evaluate(() => window.debugApp.rows.flatMap((row) => row.objects.filter((x) => x.isActive).map((x) => x.id)));
    const sums = () => demo.evaluate(() => window.debugApp.pointTypes.map((x) => x.startingSum));
    const does = async (titles, ids, points) => {
        for (const title of titles) await take(title);
        assert.deepEqual([await taken(), await sums()], [ids, points], titles.join(', '));
        for (const title of titles.toReversed()) if ((await taken()).length) await take(title);
    };
    await does(['Costs'], ['costs'], [5, 0]);
    await does(['Needs one'], [], [10, 0]);
    await does(['Friend price'], ['friend-price'], [4, 0]);
    await does(['Gives', 'Friend price'], ['gives', 'friend-price'], [12, 0]);
    await does(['Gives', 'Not with', 'Enough coins'], ['gives', 'enough-coins'], [14, 0]);
    await does(['Mage', 'Needs one', 'Any of'], ['mage', 'needs-one'], [10, 0]);
    await does(['Warrior', 'Any of'], ['warrior', 'any-of'], [10, 0]);
    await does(['Gives', 'Two prices', 'Two of three'], ['gives', 'two-prices', 'two-of-three'], [11, 1]);
    await does(['Sale', 'Costs'], ['costs', 'sale'], [6, 0]);
    await does(['Only text'], [], [10, 0]);
    await does(['Takes another'], ['costs', 'takes-another'], [5, 0]);
    await demo.evaluate(() => window.debugApp.rows.length);
    if ((await taken()).length) await take('Costs');
    await does(['Costs', 'Lets go'], ['lets-go'], [10, 0]);
    await does(['Warrior', 'Mage'], ['mage'], [10, 0]);
    await take('One more');
    await take('Warrior');
    await take('Mage');
    assert.deepEqual(await taken(), ['warrior', 'mage', 'one-more']);
    await demo.getByText('This one appears for a mage').first().waitFor();
    for (const title of ['Mage', 'Warrior', 'One more']) await take(title);
    await take('Dice');
    const [rolled] = await sums();
    assert.ok(rolled >= 11 && rolled <= 16, `the dice gave ${rolled - 10}`);
    await take('Dice');
    const waits = demo.getByText('it is not there until');
    assert.equal(await waits.count(), 0);
    await take('Opens a row');
    await waits.waitFor();
    await take('Asks a word');
    await demo.locator('.mdc-dialog--open textarea').fill('Ada');
    await demo.locator('.mdc-dialog--open').getByText('OK', { exact: true }).click();
    await demo.getByText('Hello, Ada!').first().waitFor();
    assert.equal(await demo.locator('[data-place-row="6"] .choice').count(), 2);

    // Marks: a group clicked onto two cards, off one of them; "Several times" dragged onto a third.
    const pocket = demo.locator('[data-place-row="0"] [data-card]');
    const spot = async (i) => { const box = await pocket.nth(i).boundingBox(); return [box.x + 20, box.y + 90]; };
    await pocket.nth(0).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await demo.getByRole('button', { name: 'Mark cards' }).click();
    await demo.getByLabel('New group').fill('Bargains');
    await demo.keyboard.press('Enter');
    for (const i of [0, 1, 0]) await demo.mouse.click(...await spot(i));
    await demo.keyboard.press('Escape');
    await demo.getByRole('button', { name: 'Mark cards' }).click();
    const chip = await demo.getByRole('button', { name: /Several times/ }).boundingBox();
    await demo.mouse.move(chip.x + 20, chip.y + 10);
    await demo.mouse.down();
    await demo.mouse.move(...await spot(2), { steps: 5 });
    await demo.mouse.up();
    assert.deepEqual(await demo.evaluate(() => [window.debugApp.groups.map((x) => [x.name, x.elements]), window.debugApp.rows[0].objects.map((x) => !!x.isSelectableMultiple)]),
        [[['Bargains', ['gives']]], [false, false, true, true, false, false]]);

    // A new card dropped between two cards of the game as the player sees it; its title is written at once.
    const classes = () => demo.evaluate(() => window.debugApp.rows[1].objects.map((x) => x.title));
    await card('Warrior').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const [from, warrior] = [await demo.getByRole('button', { name: 'Insert choice' }).boundingBox(), await card('Warrior').boundingBox()];
    await demo.mouse.move(from.x + 15, from.y + 15);
    await demo.mouse.down();
    await demo.mouse.move(warrior.x + warrior.width - 20, warrior.y - 50, { steps: 6 }); // on the heading: the whole row takes it
    await demo.locator('[data-card][data-nudge="left"]').waitFor();
    await demo.mouse.up();
    await demo.locator('[data-card] h3 [contenteditable=true]').waitFor();
    await demo.keyboard.type('Bard');
    await demo.keyboard.press('Escape');
    assert.deepEqual(await classes(), ['Warrior', 'Bard', 'Mage', 'Rogue']);
    assert.ok(await demo.evaluate(() => window.debugApp.rows.every((row) => !row.isEditModeOn)));
    await demo.getByRole('button', { name: 'Insert choice' }).click();
    await demo.getByRole('button', { name: 'After choice 4 in row 2' }).click();
    await demo.locator('[data-card] h3 [contenteditable=true]').waitFor();
    await demo.keyboard.press('Escape');
    assert.deepEqual(await classes(), ['Warrior', 'Bard', 'Mage', 'Rogue', '']);

    // Living text: typed and by mouse. What the player does not see now stands faintly.
    const words = (title) => card(title).locator('p > .in-place-text').first(), item = (id) => demo.evaluate((id) => window.debugApp.rows.flatMap((row) => row.objects).find((x) => x.id === id), id);
    await words('Costs').dblclick();
    await demo.keyboard.press('Control+a');
    await demo.keyboard.type('{if Mage: **Magic** | Dust}, {hint mana: the breath}, !!run!!');
    await demo.keyboard.press('Escape');
    assert.equal((await item('costs')).text, '<span data-if="if-1"><b>Magic</b></span><span data-not="if-1">Dust</span>, <span data-tip="the breath">mana</span>, <span class="t-shout">run</span>');
    assert.deepEqual(await words('Costs').locator('.is-away').allTextContents(), ['Magic']);
    await take('Mage');
    assert.deepEqual(await words('Costs').locator('.is-away').allTextContents(), ['Dust']);
    await take('Mage');
    await words('Costs').locator('[data-tip]').hover();
    await demo.getByRole('tooltip').getByText('the breath').waitFor();
    await words('Gives').dblclick();
    await demo.keyboard.press('Control+a');
    await demo.getByRole('button', { name: 'Show if…' }).click();
    await take('Rogue');
    await demo.getByRole('dialog', { name: 'Requirements' }).getByRole('button', { name: 'Done' }).click();
    assert.equal((await item('gives')).textRules[0].requireds[0].reqId, 'rogue');
    // The other case, from the same window; names are offered after the brace; Tab goes on to the next text.
    await words('Gives').dblclick();
    await demo.keyboard.press('Control+a');
    await demo.getByRole('button', { name: 'Change', exact: true }).click();
    await demo.getByRole('button', { name: '+ Otherwise' }).click();
    await demo.keyboard.type('Nothing {if Mag');
    await demo.getByRole('button', { name: 'Mage', exact: true }).click();
    await demo.keyboard.type('at all}');
    await demo.keyboard.press('Tab');
    assert.match(await demo.evaluate(() => document.activeElement.getAttribute('aria-label')), /title/);
    await demo.keyboard.press('Escape');
    assert.match((await item('gives')).text, /<span data-not="if-1">Nothing <span data-if="if-2">at all<\/span><\/span>$/);
    // Test and balance: one click clears and brings back, a play is kept, goes back to a section and on.
    const pill = demo.locator('.play-pill'), test = demo.locator('.test'), pointsNow = () => demo.evaluate(() => window.debugApp.pointTypes.map((x) => x.startingSum).join());
    const click = (id) => demo.locator(`[data-card=${id}]`).click({ position: { x: 20, y: 60 } });
    if (await pill.count()) await pill.getByRole('button', { name: 'Clear what is taken' }).click();
    const empty = await pointsNow();
    await click('gives');
    await click('mage');
    await pill.getByRole('button', { name: '2 taken' }).waitFor(); // a click waits whether it becomes a double one
    const full = await pointsNow();
    await pill.getByRole('button', { name: 'Clear what is taken' }).click();
    assert.equal(await pointsNow(), empty);
    await pill.getByRole('button', { name: 'Bring back' }).click();
    await pill.getByRole('button', { name: '2 taken' }).click();
    assert.equal(await pointsNow(), full);
    await test.getByRole('button', { name: '+ Save this build' }).click();
    assert.equal(await test.getByLabel('Name of the test build').inputValue(), 'Gives, Mage');
    await test.locator('li button', { hasText: 'Prices' }).click();
    await test.getByText('1 taken').waitFor();
    await test.getByRole('button', { name: 'Go on to the end' }).click();
    await test.getByText('2 taken').waitFor();
    await test.getByRole('button', { name: 'Clear', exact: true }).click();
    await test.getByRole('button', { name: 'Load' }).click();
    await test.getByText('2 taken').waitFor();
    // The game as a player meets it, and back to what was taken.
    await test.getByRole('button', { name: 'Clear', exact: true }).click();
    await test.getByRole('button', { name: 'Delete Gives, Mage' }).click();
    // The rules by the author's own AI: its answer is a list of changes, made in one step and taken back in one.
    const aiPanel = demo.getByRole('complementary', { name: 'Test and balance' }), mageTitle = () => demo.evaluate(() => window.debugApp.rows.flatMap((x) => x.objects).find((x) => x.id === 'mage').title);
    await aiPanel.getByRole('tab', { name: 'Ask your AI' }).click();
    await test.getByRole('button', { name: 'Holes' }).click();
    await test.getByLabel('Its answer').fill('Sure! {"notes":"One name is dull.","changes":[{"card":"mage","title":"Archmage","why":"louder"},{"card":"nobody","title":"x"}]}');
    await test.getByText('There is no card of this name').waitFor();
    const titleBefore = await mageTitle();
    await test.getByRole('button', { name: 'Make 1 change' }).click();
    assert.equal(await mageTitle(), 'Archmage');
    await demo.keyboard.press('Control+z');
    await demo.waitForFunction((name) => window.debugApp.rows.flatMap((x) => x.objects).find((x) => x.id === 'mage').title === name, titleBefore);
    // What is broken in the rules, told at once after a change.
    await aiPanel.getByRole('tab', { name: 'Check' }).click();
    await test.getByText('No broken rules').waitFor();
    // Builds of real players from cyoa.cafe, by the link of the game.
    const five = await demo.evaluate(() => window.debugApp.rows.flatMap((x) => x.objects).filter((x) => !x.isNotSelectable && !x.scores.length && !x.requireds.length && !x.textfieldIsOn).slice(0, 6).map((x) => x.id).join());
    await demo.route('https://cyoa.cafe/api/**', (route) => route.fulfill({ json: route.request().url().includes('/comments/')
        ? { totalItems: 12, totalPages: 1, items: Array.from({ length: 12 }, () => ({ content: `\`\`\`cyoa-build\n{"cyoaBuild":1,"code":"${five}"}\n\`\`\`` })) } : { items: [{ id: 'g', title: 'Demo' }] } }));
    // Players thought up by an AI: their cards are taken by the rules, what they could not have is told; the build is shown on the page.
    await aiPanel.getByRole('tab', { name: 'Builds' }).click();
    await test.getByLabel('The game on cyoa.cafe').fill('https://cyoa.cafe/game/demo');
    await test.getByRole('button', { name: 'Take builds' }).click();
    await test.getByText('12 builds, without names').waitFor({ timeout: 20000 });
    await test.getByText('Taken most').click();
    await test.getByText('12 of 12').first().waitFor();
    await test.getByLabel('Its builds').fill('```json\n{"builds":[{"name":"The mage","who":"Wants magic.","cards":["mage","gives","dragon"],"said":"Fine."}]}\n```');
    await test.getByText('1 could not have all they wanted').waitFor({ timeout: 20000 });
    await test.locator('summary', { hasText: 'The mage' }).click();
    await test.getByText('No card of this game: dragon').waitFor();
    await test.getByRole('button', { name: 'Show this build' }).click();
    await test.getByText('2 taken').waitFor();
    await pill.waitFor({ state: 'detached' }); // the pill is away while the panel is open
    await test.getByRole('button', { name: 'Clear', exact: true }).click();
    await test.getByText('Nothing is taken').waitFor();
    await demo.getByRole('complementary', { name: 'Test and balance' }).getByRole('button', { name: 'Done' }).click();
    // Another price while some card is taken: chosen by a click, then the amount.
    const costs = demo.locator('[data-card=costs]'), amounts = async () => (await item('costs')).scores.map((one) => [one.value, one.requireds.map((req) => (req.required ? '' : 'not ') + req.reqId).join()]);
    const plainPrice = await amounts();
    await costs.locator('.price p').first().dblclick();
    await demo.getByRole('button', { name: '+ Another price when…' }).click();
    await demo.locator('[data-card=gives]').click({ position: { x: 20, y: 60 } });
    await demo.getByRole('dialog', { name: 'Requirements' }).getByRole('button', { name: 'Done' }).click();
    await demo.getByRole('dialog', { name: 'Price' }).waitFor();
    await demo.keyboard.type('3');
    assert.deepEqual(await amounts(), [[5, 'not gives'], [3, 'gives']]);
    await demo.keyboard.press('Enter');
    await demo.keyboard.press('Control+z');
    assert.equal((await amounts()).at(-1)[0], 5);
    await demo.keyboard.press('Control+z');
    assert.deepEqual(await amounts(), plainPrice);
    for (const _ of [1, 2]) await demo.keyboard.press('Control+Shift+z');
    assert.deepEqual(await amounts(), [[5, 'not gives'], [3, 'gives']]);
    await costs.locator('.price p').first().dblclick();
    await demo.getByRole('button', { name: 'Delete this case' }).click();
    await demo.keyboard.press('Escape');
    assert.deepEqual(await amounts(), plainPrice);
    // What a card does when it is taken: cards clicked on the page, the panel comes back.
    const doing = demo.locator('.side-panel'), act = (name) => doing.getByRole('button', { name, exact: true }).click();
    await demo.locator('[data-card=two-prices]').hover();
    await demo.locator('[data-card-tools=two-prices]').getByRole('button', { name: 'Edit card' }).click();
    await act('+ Something happens');
    await act('Take other cards');
    await demo.locator('[data-card=gives]').click({ position: { x: 20, y: 60 } });
    await demo.getByRole('dialog', { name: 'Choose cards' }).getByRole('button', { name: 'Done' }).click();
    await act('+ Something happens');
    await act('Allow more in a row');
    await doing.getByLabel('+ Row').selectOption({ label: 'Only one' });
    const does2 = await item('two-prices');
    assert.deepEqual([does2.activateThisChoice, does2.idOfAllowChoice.length, does2.numbAddToAllowChoice], ['gives', 1, 1]);
    for (const _ of [1, 2]) await doing.getByRole('button', { name: 'Remove this' }).first().click();
    assert.equal((await item('two-prices')).activateOtherChoice, undefined);
    await demo.keyboard.press('Escape');
    // Memory in a phrase; a group of which one card can be taken, wherever its cards stand.
    await demo.locator('[data-card=costs]').hover();
    await demo.locator('[data-card-tools=costs]').getByRole('button', { name: 'Edit card' }).click();
    await act('+ Something happens');
    await act('Remember it');
    await demo.keyboard.type('met the witch');
    await demo.keyboard.press('Enter');
    assert.equal(await demo.evaluate(() => window.debugApp.pointTypes.filter((x) => x.editorMemory).map((x) => x.name).join()), 'met the witch');
    await doing.getByRole('button', { name: 'Remove this' }).click();
    await demo.keyboard.press('Escape');
    await demo.getByRole('button', { name: 'Mark cards' }).click();
    await demo.getByLabel('New group').fill('Pair');
    await demo.keyboard.press('Enter');
    for (const id of ['gives', 'mage']) {
        const it = demo.locator(`[data-card=${id}]`);
        await it.scrollIntoViewIfNeeded();
        const { x, y } = await it.boundingBox();
        await demo.mouse.move(x + 20, y + 40);
        await demo.mouse.click(x + 20, y + 40);
    }
    await demo.keyboard.press('Escape');
    await demo.getByRole('button', { name: 'Mark cards' }).click();
    await demo.getByRole('button', { name: 'Only one of Pair' }).click();
    const bans = () => demo.evaluate(() => window.debugApp.rows.flatMap((x) => x.objects).flatMap((x) => x.requireds.filter((req) => req.editorGroup).map((req) => x.id + '-' + req.orRequireds.map((one) => one.reqId))));
    assert.deepEqual(await bans(), ['gives-mage', 'mage-gives']);
    // The bans that write themselves are one step with the switch, back and forth.
    await demo.keyboard.press('Control+z');
    assert.deepEqual(await bans(), []);
    await demo.keyboard.press('Control+Shift+z');
    assert.deepEqual(await bans(), ['gives-mage', 'mage-gives']);
    if (process.env.SHOT) await demo.screenshot({ path: process.env.SHOT });
    await demo.getByRole('button', { name: 'Only one of Pair' }).click();
    assert.deepEqual(await bans(), []);
    await demo.getByRole('button', { name: 'Mark cards' }).click();
    // A text is a step of undo like all else; copied words keep their conditions; the cursor gets out behind a condition.
    const its1 = (await item('gives')).text;
    await words('Gives').dblclick();
    await demo.keyboard.press('Control+a');
    await demo.keyboard.press('Control+c');
    await demo.keyboard.press('End');
    await demo.keyboard.press('ArrowRight');
    await demo.keyboard.type(' End');
    await demo.keyboard.press('Escape');
    assert.equal((await item('gives')).text, its1 + ' End');
    await demo.keyboard.press('Control+z');
    assert.equal((await item('gives')).text, its1);
    await words('Two prices').dblclick();
    await demo.keyboard.press('Control+a');
    await demo.keyboard.press('Control+v');
    await demo.keyboard.press('Escape');
    const copied = await demo.evaluate(() => window.debugApp.rows[0].objects.find((x) => x.title === 'Two prices'));
    assert.equal(copied.text.replace(/if-\d/g, ''), its1.replace(/if-\d/g, ''));
    assert.equal(copied.textRules.length, 2);
    // A deleted card comes back with its id.
    await card('Gives').hover();
    const before = await demo.evaluate(() => window.debugApp.rows[0].objects.map((x) => x.id));
    await demo.locator('[data-card-tools=gives]').hover();
    await demo.locator('[data-card-tools=gives]').getByRole('button', { name: 'Delete card' }).click();
    assert.equal(await card('Gives').count(), 0);
    await demo.keyboard.press('Control+z');
    assert.deepEqual(await demo.evaluate(() => window.debugApp.rows[0].objects.map((x) => x.id)), before);
    // A dialogue in one card: written as text, played at once, takes a card and gives it back.
    await card('Mage').hover();
    await demo.locator('[data-card-tools=mage]').getByRole('button', { name: 'Edit card' }).click();
    await demo.getByRole('button', { name: '+ Dialogue in this card' }).click();
    const sheet = demo.getByRole('dialog', { name: 'Dialogue' });
    await demo.keyboard.type('Yes?\n> Teach me\nWhat for?\n> To help {take Costs}\nTake it.');
    await sheet.getByRole('button', { name: '+ Answer', exact: true }).click();
    await demo.keyboard.type('{if Rogue} Never mind');
    await sheet.getByRole('button', { name: 'Done' }).click();
    assert.equal((await item('mage')).talk, 'Yes?\n> Teach me\n  What for?\n  > To help {take do-1}\n    Take it.\n  > {if if-1} Never mind');
    const answers = () => card('Mage').locator('.talk-answers button').allTextContents();
    await card('Mage').getByRole('button', { name: 'Teach me' }).click();
    assert.deepEqual(await answers(), ['To help']);
    await card('Mage').getByRole('button', { name: 'To help' }).click();
    assert.ok((await taken()).includes('costs'));
    await card('Mage').getByRole('button', { name: 'Start over' }).click();
    assert.deepEqual([(await taken()).includes('costs'), await answers()], [false, ['Teach me']]);

    // The panels on the page: a card is moved by its grip, copied, deleted; a row has a note, folds into its bar and back.
    const names = (row) => demo.evaluate((at) => window.debugApp.rows[at].objects.map((x) => x.title), row);
    assert.equal(await demo.locator('.studio-row-head').count(), 0, 'no bars: every row is open and shown');
    const lets = demo.locator('[data-place-row="4"]');
    await card('Lets go').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await card('Lets go').hover();
    const grip = await lets.locator('.move-choice').nth(1).boundingBox(), sale = await card('Sale').boundingBox();
    await demo.mouse.move(grip.x + 9, grip.y + 12);
    await demo.mouse.down();
    await demo.mouse.move(sale.x + sale.width - 15, sale.y + 30, { steps: 6 });
    await demo.mouse.up();
    assert.deepEqual(await names(4), ['Takes another', 'One more', 'Sale', 'Lets go', 'Asks a word', 'Own colors']);
    await demo.waitForFunction(() => !document.getAnimations().some((a) => a.id.startsWith('studio-')));
    const panel = lets.locator('.card-tools').nth(3);
    await useTool(panel, 'Copy card');
    assert.equal((await names(4))[4], 'Lets go');
    await demo.waitForFunction(() => !document.getAnimations().some((a) => a.id.startsWith('studio-')));
    await useTool(panel, 'Delete card');
    if (await demo.locator('.mdc-dialog--open').count()) await demo.locator('.mdc-dialog--open').getByRole('button').last().click();
    await demo.waitForFunction(() => window.debugApp.rows[4].objects.length === 6);
    await lets.hover();
    await useTool(lets.locator('.row-tools'), 'Note');
    await demo.keyboard.type('later');
    await demo.keyboard.press('Enter');
    assert.equal(await demo.evaluate(() => window.debugApp.rows[4].editorNote), 'later');
    await useTool(lets.locator('.row-tools'), 'Collapse row');
    assert.equal(await lets.locator('.fold .cards i').count(), 6);
    await lets.locator('.fold').click();
    await lets.locator('.fold').waitFor({ state: 'detached' });
    // A row that waits for its requirement opens for the author; the player still does not have it.
    const waiting = demo.locator('[data-place-row="3"]');
    if ((await taken()).includes('opens-a-row')) await take('Opens a row');
    await waiting.locator('.fold').click();
    await waiting.getByText('it is not there until').waitFor();
    await waiting.hover();
    await useTool(waiting.locator('.row-tools'), 'Collapse row');
    await waiting.locator('.fold.waits').waitFor();
    // A closed card says why; its requirements are one click away, and one chip on another makes a group.
    await take('Enough coins');
    const closed = demo.getByRole('status').filter({ hasText: 'Closed now' });
    await closed.getByText('now 10').waitFor();
    await closed.getByRole('button', { name: 'Change' }).click();
    for (const title of ['Costs', 'Mage']) await card(title).click();
    const needs = demo.getByRole('dialog', { name: 'Requirements' });
    await needs.getByText('Mage', { exact: true }).dragTo(needs.getByText('Costs', { exact: true }));
    await needs.getByLabel('How many of these').selectOption('All of');
    await needs.getByRole('button', { name: 'only if…' }).last().focus();
    await needs.getByRole('button', { name: 'only if…' }).first().click();
    await card('Gives').click();
    await needs.getByRole('button', { name: 'Done' }).click();
    assert.deepEqual(await demo.evaluate(() => window.debugApp.rows[2].objects[4].requireds.map((r) => [r.type, r.orNum, r.orRequireds.map((x) => x.reqId), r.requireds.map((x) => x.reqId), r.showRequired])),
        [['points', 1, [], [], true], ['or', 2, ['costs', 'mage'], ['gives'], true]]);
    await card('Enough coins').getByText('Required: Costs and Mage').waitFor();
    // A card in the small picture of a row leads to it.
    await useTool(lets.locator('.row-tools'), 'Collapse row');
    await lets.locator('.fold [title^="Sale"]').click();
    await lets.locator('.fold').waitFor({ state: 'detached' });
    // The small windows with the everyday settings, and all settings at the side; the card stays a card.
    const rowOf = (at) => demo.evaluate((i) => { const { objectWidth, allowedChoices, isInfoRow } = window.debugApp.rows[i]; return [objectWidth, allowedChoices, isInfoRow]; }, at);
    const only = demo.locator('[data-place-row="1"]'), settings = demo.getByRole('dialog', { name: 'Row settings' });
    await only.hover();
    await useTool(only.locator('.row-tools'), 'Edit row');
    await settings.getByRole('group', { name: 'Cards side by side' }).getByRole('button', { name: '4' }).click();
    await settings.getByRole('group', { name: 'The player takes' }).getByRole('button', { name: '2' }).click();
    assert.deepEqual(await rowOf(1), ['col-md-3', 2, false]);
    await settings.getByLabel('Kind of row').selectOption('info');
    await settings.getByLabel('Kind of row').selectOption('cards');
    await settings.getByRole('button', { name: '3' }).first().click();
    await settings.getByRole('group', { name: 'The player takes' }).getByRole('button', { name: '1' }).click();
    assert.deepEqual(await rowOf(1), ['col-md-4', 1, false]);
    await demo.keyboard.press('Escape');
    await settings.waitFor({ state: 'detached' });
    const cardOf = () => demo.evaluate(() => { const x = window.debugApp.rows[1].objects.find((y) => y.title === 'Rogue'); return [!!x.isSelectableMultiple, !!x.isNotSelectable, x.numMultipleTimesPluss, x.scores.map((y) => y.value)]; });
    await card('Rogue').hover();
    const rogue = demo.locator('.card-tools[data-card-tools=rogue]');
    await rogue.hover();
    await rogue.getByRole('button', { name: 'Edit card' }).click();
    const its = demo.getByRole('dialog', { name: 'Card settings' });
    await its.getByRole('button', { name: 'Several times' }).click();
    await its.getByLabel('At most').fill('3');
    await its.getByRole('button', { name: '+ Price' }).click();
    await demo.getByLabel('Amount').fill('2');
    await demo.keyboard.press('Enter');
    assert.deepEqual(await cardOf(), [true, false, 3, [2]]);
    await its.getByRole('button', { name: 'Never' }).click();
    assert.deepEqual((await cardOf()).slice(0, 2), [false, true]);
    await its.getByRole('button', { name: 'Once' }).click();
    assert.deepEqual((await cardOf()).slice(0, 2), [false, false]);
    await its.getByRole('button', { name: 'All settings' }).click();
    const drawer = demo.getByRole('complementary', { name: 'All settings of the card' });
    await drawer.getByText('Functions:').waitFor();
    await card('Rogue').waitFor();
    assert.ok(await demo.evaluate(() => window.debugApp.rows.every((row) => row.objects.every((x) => !x.isEditModeOn))));
    await drawer.getByRole('button', { name: 'Done' }).click();
    await drawer.waitFor({ state: 'detached' });
    // A card let loose: dragged without being taken, made smaller, sent back; the CSS of the game is what it was.
    const css = () => demo.evaluate(() => window.debugApp.customCSS ?? ''), cssBefore = await css();
    const loose = () => demo.evaluate(() => ({ ...window.debugApp.rows[1].objects.find((x) => x.title === 'Rogue').editorFree }));
    const openRogue = async () => { await card('Rogue').hover(); await rogue.hover(); await rogue.getByRole('button', { name: 'Edit card' }).click(); };
    const pull = async (x, y, dx, dy) => { await demo.mouse.move(x, y); await demo.mouse.down(); await demo.mouse.move(x + dx, y + dy, { steps: 5 }); await demo.mouse.up(); };
    await openRogue();
    await its.getByRole('button', { name: 'Place it anywhere' }).click();
    await its.getByRole('button', { name: 'Back into the row' }).waitFor();
    await its.getByRole('button', { name: 'Close' }).click();
    const [was, start] = [await loose(), await card('Rogue').boundingBox()];
    await pull(start.x + 60, start.y + 8, 80, 50);
    const [now, end] = [await loose(), await card('Rogue').boundingBox()];
    assert.ok(now.x > was.x + 2 && now.y > was.y + 1, 'the card has moved');
    assert.ok(Math.abs(end.x - start.x - 80) < 12 && Math.abs(end.y - start.y - 50) < 12, 'it is where it was dropped');
    assert.equal(await card('Rogue').evaluate((el) => el.classList.contains('choice-selected')), false, 'a drag takes nothing');
    const knob = await demo.getByRole('button', { name: 'Size', exact: true }).boundingBox();
    await pull(knob.x + 7, knob.y + 7, -40, 0);
    assert.ok((await loose()).w < now.w - 1, 'smaller');
    await demo.keyboard.press('Control+z');
    assert.equal((await loose()).w, now.w);
    await demo.keyboard.press('Control+z');
    assert.deepEqual([(await loose()).x, (await loose()).y], [was.x, was.y]);
    await openRogue();
    await its.getByRole('button', { name: 'Back into the row' }).click();
    await its.getByRole('button', { name: 'Close' }).click();
    assert.equal(await css(), cssBefore);
    // A text is written where the hint of an empty one stands, also on a card that has its title.
    await card('Mage').getByLabel('Choice text').click();
    await demo.keyboard.type('Knows things');
    await demo.keyboard.press('Escape');
    assert.equal(await demo.evaluate(() => window.debugApp.rows[1].objects.find((x) => x.title === 'Mage').text), 'Knows things');

    // The scroll bar: a click near its end shows the last rows.
    const map = await demo.getByRole('scrollbar', { name: 'Rows' }).boundingBox();
    await demo.mouse.click(map.x + map.width - 4, map.y + map.height * .95);
    assert.ok(await demo.evaluate(() => scrollY > (document.documentElement.scrollHeight - innerHeight) * .8));
    await demo.mouse.move(300, 300);

    // Its companions go into the other game: points and the cards they need are known there or left out.
    await demo.locator('[data-place-row="2"]').hover();
    await useTool(demo.locator('[data-place-row="2"] .row-tools'), 'Copy row');
    await page.getByRole('button', { name: 'Clipboard' }).click();
    await page.getByRole('button', { name: 'Insert copied row' }).click();
    await page.locator('.slot').last().click();
    await page.waitForFunction(() => window.debugApp.rows.length === 2);
    assert.deepEqual(await page.evaluate(() => {
        const row = window.debugApp.rows.find((x) => x.title === 'Requirements');
        const coins = window.debugApp.pointTypes[0].id;
        return [row.objects.map((x) => x.requireds.map((req) => req.reqId === coins ? 'coins' : req.reqId)), window.debugApp.pointTypes.map((x) => [x.name, x.startingSum])];
    }), [[[], [], [], [], ['coins'], []], [['Coins', 10]]]);
    // A blank game: cards with borders from the start, in the tone of the editor. A picture of the row: beside the text, wider
    // than the text, another file while the frame is open; Cancel takes back everything.
    const blank = await open('');
    await blank.getByRole('button', { name: /New project/ }).click();
    await blank.getByRole('button', { name: 'Blank', exact: true }).click();
    await blank.locator('[aria-label="Heading title"][contenteditable=true]').waitFor();
    await blank.keyboard.press('Escape');
    const look = () => blank.evaluate(() => { const { objectBorderIsOn, objectBorderRadiusTopLeft, backgroundColor } = window.debugApp.styling; return [objectBorderIsOn, objectBorderRadiusTopLeft > 0, parseInt(backgroundColor.slice(1, 3), 16) > 128]; });
    const wasLight = (await look())[2];
    assert.deepEqual((await look()).slice(0, 2), [true, true]);
    await blank.getByRole('button', { name: 'Menu', exact: true }).hover();
    await blank.getByRole('button', { name: 'Switch theme' }).click();
    await blank.waitForFunction((was) => (parseInt(window.debugApp.styling.backgroundColor.slice(1, 3), 16) > 128) !== was, wasLight);
    await blank.mouse.move(400, 400);
    // Features: short lists beside the game. A word follows its new name into the texts, a group takes the cards that are clicked, a shared requirement has the panel of the key.
    const go = async (text) => {
        await blank.getByRole('button', { name: 'Menu', exact: true }).hover();
        await blank.getByRole('navigation').getByText(text, { exact: true }).click();
        await blank.mouse.move(400, 400);
    };
    const side = blank.locator('.drawer'), list = (name) => side.locator('.menu button', { hasText: new RegExp('^' + name) }).click(), back = () => side.getByRole('button', { name: 'Back' }).click();
    await go('Features');
    await list('Words');
    await side.getByRole('button', { name: '+ Word' }).click();
    await blank.evaluate(() => { window.debugApp.rows[0].titleText = 'Hello, [word]!'; });
    await side.getByLabel('Write in a text').fill('[name]');
    await side.getByLabel('The player reads').fill('stranger');
    await blank.getByText('Hello, stranger!').waitFor();
    assert.equal(await blank.evaluate(() => window.debugApp.rows[0].titleText), 'Hello, [name]!');
    await back();
    await list('Groups');
    await side.getByRole('button', { name: '+ Group' }).click();
    await side.getByRole('button', { name: 'Pick cards' }).click();
    for (const i of [1, 2]) {
        const { x, y } = await blank.locator('[data-card]').nth(i).boundingBox();
        await blank.mouse.click(x + 9, y + 9);
    }
    await blank.waitForFunction(() => window.debugApp.groups[0]?.elements.length === 2);
    await blank.keyboard.press('Escape');
    await go('Features');
    await list('Shared requirements');
    await side.getByRole('button', { name: '+ Requirement' }).click();
    await side.getByLabel('Name', { exact: true }).fill('Ready');
    await side.getByRole('button', { name: 'Set', exact: true }).click();
    await blank.locator('[data-card]').first().click();
    await blank.getByRole('dialog', { name: 'Requirements' }).getByRole('button', { name: 'Done' }).click();
    assert.deepEqual(await blank.evaluate(() => window.debugApp.globalRequirements.map((x) => [x.name, x.requireds.map((r) => r.type)])), [['Ready', ['id']]]);
    await blank.keyboard.press('Escape');
    await blank.keyboard.press('Escape');
    await side.waitFor({ state: 'detached' });
    // Design is the brush, with the space around the cards; the old dialogs are one list.
    await go('Design');
    const brush = blank.getByRole('complementary', { name: 'Paint' });
    await brush.getByRole('button', { name: 'Every detail' }).click();
    await brush.getByRole('button', { name: /^Counter/ }).click();
    await blank.locator('.mdc-dialog--open').getByRole('button', { name: 'Close' }).click();
    await blank.locator('.mdc-dialog').waitFor({ state: 'detached' });
    await brush.getByRole('button', { name: 'Back to the palette' }).click();
    const corner = await blank.locator('[data-card]').first().boundingBox();
    await blank.mouse.click(corner.x + corner.width / 2, corner.y + corner.height - 5);
    await brush.getByRole('slider', { name: 'Between' }).fill('9');
    assert.equal(await blank.evaluate(() => window.debugApp.styling.objectMargin), 9);
    await brush.getByRole('button', { name: 'Done' }).click();
    await blank.evaluate(() => { window.debugApp.rows[0].titleText = ''; });
    const dropped = (selector, color) => blank.evaluate(async ([selector, color]) => {
        const canvas = Object.assign(document.createElement('canvas'), { width: 300, height: 200 }), pen = canvas.getContext('2d');
        pen.fillStyle = color;
        pen.fillRect(0, 0, 300, 200);
        const file = new File([await new Promise((done) => canvas.toBlob(done))], 'a.png', { type: 'image/png' }), data = new DataTransfer();
        data.items.add(file);
        for (const type of ['dragover', 'drop']) document.querySelector(selector).dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
    }, [selector, color]);
    const heading = () => blank.evaluate(() => { const row = window.debugApp.rows[0], s = row.styling ?? {}; return { image: row.image, template: row.template, box: s.rowImageBoxWidth, width: s.rowImageWidth, margin: s.rowMargin }; });
    const untouched = await heading();
    const fit = blank.getByRole('dialog', { name: 'Fit the picture' });
    await dropped('.row-header', '#a00');
    await fit.getByRole('button', { name: 'Picture on the left' }).click();
    await fit.getByLabel('Width of the picture').fill('30');
    const left = await heading();
    assert.deepEqual([left.template, left.box], [3, 30]);
    await fit.getByRole('button', { name: 'Picture above' }).click();
    await fit.getByLabel('Width of the picture').fill('100');
    await fit.getByLabel('Width of the text').fill('40');
    const wide = await blank.evaluate(() => ['.row-header img', '.row-bg', '.row-header p > .in-place-text'].map((x) => document.querySelector(x).getBoundingClientRect().width));
    assert.ok(wide[0] > wide[1] * .97 && wide[2] < wide[1] * .43, `picture, page, text: ${wide}`);
    await dropped('.scrim', '#0a0');
    await blank.waitForFunction((was) => window.debugApp.rows[0].image !== was, left.image);
    await fit.getByRole('button', { name: 'Cancel' }).click();
    assert.deepEqual(await heading(), untouched);
    await dropped('.row-header', '#00a');
    await fit.getByRole('button', { name: 'Done' }).click();
    await fit.waitFor({ state: 'detached' });
    assert.ok((await heading()).image.startsWith('data:image/'));
    assert.deepEqual(errors, []);
    await context.close();
}

/** Drafts keep themselves, earlier states stay as versions, and players get lighter pictures than the author has. */
async function drafts(base) {
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage(), errors = [];
    page.setDefaultTimeout(30000);
    page.on('pageerror', (error) => errors.push(error.message));
    const drawer = page.locator('.drawer'), title = () => page.evaluate(() => window.debugApp.rows[0].title);
    const window_ = async () => {
        await page.getByRole('button', { name: 'Menu', exact: true }).hover();
        await page.getByRole('navigation').getByText('Save / Load', { exact: true }).click();
        await page.mouse.move(300, 500);
    };
    const visit = async () => {
        await page.goto(base);
        await page.getByRole('button', { name: /Open project/ }).click();
    };
    await page.goto(base);
    await page.getByRole('button', { name: /New project/ }).click();
    await page.getByRole('button', { name: 'Blank', exact: true }).click();
    await page.locator('[aria-label="Heading title"][contenteditable=true]').waitFor();
    await page.keyboard.type('First');
    await page.keyboard.press('Escape');
    await page.evaluate(() => { window.debugApp.rows[0].title = 'First'; });
    await page.keyboard.press('Control+s');
    await page.getByText('Kept in this browser.').waitFor();

    await visit();
    await drawer.getByRole('listitem').getByRole('button', { name: 'Open', exact: true }).click();
    await drawer.waitFor({ state: 'detached' });
    assert.equal(await title(), 'First');
    await page.evaluate(() => { window.debugApp.rows[0].title = 'Second'; });
    await window_();
    await drawer.getByRole('button', { name: 'Keep now' }).click();
    await drawer.getByText('Versions of this game').click();
    await drawer.getByText('Before this visit').waitFor();
    assert.match(await drawer.locator('.versions li', { hasText: 'Before this visit' }).textContent(), /Saved by you/);
    assert.deepEqual(await drawer.locator('li b').first().textContent(), 'Second');

    // A large picture on a card, and a card that needs itself.
    await page.evaluate(() => {
        const canvas = Object.assign(document.createElement('canvas'), { width: 2400, height: 1200 }), pen = canvas.getContext('2d');
        for (let i = 0; i < 3000; i++) { pen.fillStyle = `hsl(${i * 37 % 360} 60% 50%)`; pen.fillRect(i * 97 % 2400, i * 61 % 1200, 90, 60); }
        const [card] = window.debugApp.rows[0].objects;
        card.image = canvas.toDataURL('image/png');
        card.requireds.push({ type: 'id', required: true, reqId: card.id, requireds: [], orRequireds: [], orRequired: [], orNum: 1 });
    });
    const was = await page.evaluate(() => window.debugApp.rows[0].objects[0].image);
    await drawer.getByRole('button', { name: 'Done' }).click();
    await window_();
    await drawer.getByText('It needs itself').waitFor();
    const page_ = page.waitForEvent('download');
    await drawer.getByRole('button', { name: /web page/ }).click();
    const zip = await JSZip.loadAsync(await readFile(await (await page_).path()));
    const given = JSON.parse(await zip.file('project.json').async('string')).rows[0].objects[0].image;
    assert.ok(given.startsWith('data:image/avif'), given.slice(0, 40));
    const size = await page.evaluate(async (src) => { const image = new Image(); image.src = src; await image.decode(); return [image.naturalWidth, image.naturalHeight]; }, given);
    assert.deepEqual(size, [640, 320]);
    assert.equal(await page.evaluate(() => window.debugApp.rows[0].objects[0].image), was);

    // What the visit before has left opens as a game of its own; the one it is from stays as it is.
    await drawer.getByText('Versions of this game').click();
    await drawer.locator('.versions li', { hasText: 'Before this visit' }).getByRole('button', { name: 'Open' }).click();
    await drawer.waitFor({ state: 'detached' });
    assert.equal(await title(), 'First');
    await window_();
    await drawer.getByRole('button', { name: 'Keep now' }).click();
    await page.waitForFunction(() => document.querySelectorAll('.drawer ul:not(.versions ul) li').length === 2);
    assert.deepEqual(await drawer.locator('ul:not(.versions ul) li b').allTextContents(), ['First', 'Second']);
    await visit();
    const remove = drawer.getByRole('button', { name: /^Delete/ }).first(); // with its versions
    for (const left of [1, 0]) {
        await remove.click();
        await remove.click();
        await page.waitForFunction((n) => document.querySelectorAll('.drawer li').length === n, left);
    }
    assert.deepEqual(await page.evaluate(() => new Promise((done) => { indexedDB.open('cafeiccVersions').onsuccess = (e) => { const all = e.target.result.transaction('parts').objectStore('parts').count(); all.onsuccess = () => done(all.result); }; })), 0);
    await drawer.getByText('Nothing yet.').waitFor();
    assert.deepEqual(errors, []);
    await context.close();
}

/** Ctrl+Z for everything, by hand: what was done with the mouse and the keyboard comes back in the same steps, and again. */
async function undoing(base) {
    const context = await browser.newContext({ viewport: { width: 1400, height: 900 } }), page = await context.newPage(), errors = [];
    page.setDefaultTimeout(30000);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base);
    await page.getByRole('button', { name: /New project/ }).click();
    await page.getByRole('button', { name: 'Blank', exact: true }).click();
    await page.locator('[aria-label="Heading title"][contenteditable=true]').waitFor();
    const calm = () => page.waitForTimeout(450); // a step is over when nothing has changed for a moment
    // What the author has made; which cards are taken is play. A field that went and came back stands at another place.
    await page.evaluate(() => {
        const PLAY = ['isActive', 'currentChoices', 'startingSum', 'isEditModeOn', 'multipleUseVariable', 'numMultipleTimesMinus'];
        window.stateOf = () => { const { rows, pointTypes, styling } = window.debugApp; return JSON.stringify([rows, pointTypes, styling], (key, value) => PLAY.includes(key) ? undefined : value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : 1)) : value); };
    });
    const state = () => page.evaluate(() => window.stateOf());
    const states = [], keep = async () => { await calm(); states.push(await state()); };
    const card = (at) => page.locator('[data-card]').nth(at);
    const write = async (at, text) => { await card(at).hover(); await card(at).locator('[aria-label="Choice title"]').click(); await page.locator('[data-card] [contenteditable=true]').waitFor(); await page.keyboard.type(text); await page.keyboard.press('Escape'); };
    await page.keyboard.type('Classes');
    // Inside the field the browser's own undo, letter by letter or word by word. A click in it does not end the writing.
    await page.locator('[aria-label="Heading title"]').click();
    await page.keyboard.press('Control+z');
    assert.notEqual(await page.locator('[aria-label="Heading title"]').textContent(), 'Classes');
    await page.keyboard.press('Control+Shift+z');
    assert.equal(await page.locator('[aria-label="Heading title"]').textContent(), 'Classes');
    await page.keyboard.press('Escape');
    await keep();
    for (const [at, name] of ['Mage', 'Rogue', 'Knight'].entries()) { await write(at, name); await keep(); }
    await useTool(page.locator('[data-card-tools]').nth(1), /Delete/);
    await keep();
    assert.equal(await page.evaluate(() => window.debugApp.rows[0].objects.length), 5);
    // A take is no step, and it is still taken after an undo.
    await card(0).click({ position: { x: 6, y: 6 } });
    await calm();
    assert.equal(await state(), states.at(-1));
    assert.ok(await page.evaluate(() => window.debugApp.rows[0].objects[0].isActive));
    const walk = async (keys, from, to) => {
        for (let at = from; at !== to;) { await page.keyboard.press(keys); at += Math.sign(to - from); await page.waitForFunction((want) => window.stateOf() === want, states[at]); }
    };
    await page.keyboard.press('Control+z');
    await page.getByText('Undone: “Rogue” deleted').waitFor();
    await page.keyboard.press('Control+y');
    await page.getByText('Redone: “Rogue” deleted').waitFor();
    await walk('Control+z', states.length - 1, 0);
    assert.ok(await page.evaluate(() => window.debugApp.rows[0].objects[0].isActive));
    await walk('Control+Shift+z', 0, states.length - 1);
    // The menu has them too, for those without a keyboard.
    await page.getByRole('button', { name: 'Menu', exact: true }).hover();
    await page.getByRole('navigation').getByRole('button', { name: 'Undo', exact: true }).click();
    await calm();
    assert.equal(await state(), states.at(-2));
    assert.deepEqual(errors, []);
    await context.close();
}

/** Two devices and one account: a draft goes there with lighter pictures and opens on the other one, a newer state is never written
 *  over, and what a closed page did not send is sent by the next one. The server here is a stand-in; the real one has its own tests. */
async function accounts(base) {
    const site = 'http://account.test', games = new Map(), pics = new Map(), errors = [], docs = new Map();
    let isDown = false;
    const answer = async (route) => {
        const request = route.request(), path = new URL(request.url()).pathname.replace('/api/custom/cyoa-projects', ''), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
        const json = (body, status = 200) => route.fulfill({ status, headers, json: body });
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        if (isDown) return route.abort();
        const form = () => new Response(request.postDataBuffer(), { headers: { 'content-type': request.headers()['content-type'] } }).formData();
        if (path === '/publish-from-editor') return route.fulfill({ contentType: 'text/html', body: `<button>Publish</button><script>
            const query = new URLSearchParams(location.search), state = query.get('state'), tell = (data) => opener.postMessage({ ...data, state }, query.get('origin'));
            onmessage = async ({ data }) => {
                if (data.type !== 'cyoa-publish-game') return;
                const head = new Uint8Array(await data.file.arrayBuffer()).slice(0, 2);
                document.title = [data.title, data.hosted, String.fromCharCode(...head)].join('|');
                document.querySelector('button').onclick = () => tell({ type: 'cyoa-published', id: 'hosted1', url: 'https://ann.cyoa.cafe/first/' });
            };
            tell({ type: 'cyoa-publish-ready' });
        </script>` });
        const game = path.split('/game/')[1];
        if (path === '') return json({ name: 'Ann', history: true, projects: [...games].map(([id, { doc, ...rest }]) => ({ game: id, ...rest })) });
        if (path === '/pics/missing') return json({ missing: request.postDataJSON().hashes.filter((hash) => !pics.has(hash)) });
        if (path === '/pics/put') {
            for (const file of (await form()).getAll('pic')) pics.set(file.name, Buffer.from(await file.arrayBuffer()));
            return json({ refused: {} });
        }
        if (path === '/pics/get') return route.fulfill({ headers, body: Buffer.concat(request.postDataJSON().hashes.slice(0, 1).flatMap((hash) => {
            const size = Buffer.alloc(4);
            size.writeUInt32BE(pics.get(hash).length);
            return [Buffer.from(hash), size, pics.get(hash)];
        })) });
        if (request.method() === 'GET') return route.fulfill({ headers, body: docs.get(`${game} ${new URL(request.url()).searchParams.get('rev')}`) });
        const data = await form(), meta = JSON.parse(data.get('meta')), rev = games.get(game)?.rev ?? 0;
        if (meta.base !== rev) return json({ code: 'newer', rev }, 409);
        const { what: whatWas, mine: mineWas, time: timeWas, older = [] } = games.get(game) ?? {}, doc = Buffer.from(await data.get('project').arrayBuffer());
        docs.set(`${game} ${rev + 1}`, doc);
        games.set(game, { doc, what: meta.what, mine: meta.mine, rev: rev + 1, time: Date.now(), bytes: 1000, rows: meta.rows, cards: meta.cards, colors: meta.colors, name: meta.name, older: rev ? [...older, { rev, time: timeWas - 864e5, mine: mineWas, what: whatWas }] : [] });
        return json({ rev: rev + 1, time: Date.now(), bytes: 1000 });
    };
    const device = async () => {
        const context = await browser.newContext();
        await context.route(site + '/**', answer);
        await context.addInitScript((site) => { if (!localStorage.cafeiccAccount) localStorage.cafeiccAccount = JSON.stringify({ site, key: 'k', name: 'Ann', bases: {} }); }, site);
        const page = await context.newPage(), drawer = page.locator('.drawer');
        page.setDefaultTimeout(30000);
        page.on('pageerror', (error) => errors.push(error.message));
        const go = () => page.goto(`${base}?site=${encodeURIComponent(site)}`);
        await go();
        return {
            page, drawer, go, title: () => page.evaluate(() => window.debugApp.rows[0].title),
            start: (name) => page.getByRole('button', { name }).click(),
            open: () => drawer.locator('li').first().getByRole('button', { name: 'Open', exact: true }).click().then(() => drawer.waitFor({ state: 'detached' })),
            keep: async (title) => {
                await page.evaluate((title) => { window.debugApp.rows[0].title = title; }, title);
                if (!await drawer.count()) {
                    await page.getByRole('button', { name: 'Menu', exact: true }).hover();
                    await page.getByRole('navigation').getByText('Save / Load', { exact: true }).click();
                    await page.mouse.move(300, 500);
                }
                await drawer.getByRole('button', { name: 'Keep now' }).click();
            },
        };
    };
    const inAccount = async (names) => { for (let i = 0; i < 100 && `${[...games.values()].map(({ name }) => name)}` !== `${names}`; i++) await new Promise((done) => setTimeout(done, 100)); assert.deepEqual([...games.values()].map(({ name }) => name), names); };

    const [a, b] = await Promise.all([device(), device()]);
    await a.start(/New project/);
    await a.start('Blank');
    await a.page.locator('[aria-label="Heading title"][contenteditable=true]').waitFor();
    await a.page.keyboard.press('Escape');
    await a.page.evaluate(() => {
        const canvas = Object.assign(document.createElement('canvas'), { width: 1200, height: 800 }), pen = canvas.getContext('2d'), { objects } = window.debugApp.rows[0];
        for (const i of [0, 1]) {
            for (let n = 0; n < 1500; n++) { pen.fillStyle = `hsl(${n * (37 + i * 16) % 360} 60% 50%)`; pen.fillRect(n * 97 % 1200, n * 61 % 800, 70, 50); }
            objects[i].image = canvas.toDataURL('image/png');
        }
        objects[2].image = objects[0].image;
    });
    await a.keep('First');
    await inAccount(['First']);
    assert.equal(pics.size, 2);

    // Publishing: a window of the site gets the packed game; the next time it hears which game it was.
    for (const [name, hosted] of [['Publish on cyoa.cafe', ''], ['Publish the changes', 'hosted1']]) {
        const opened = a.page.waitForEvent('popup');
        await a.drawer.getByRole('button', { name, exact: true }).click();
        const site = await opened;
        await site.waitForFunction((title) => document.title === title, `First|${hosted}|PK`);
        await (hosted ? site.close() : site.getByRole('button').click());
        await a.drawer.getByRole('button', { name: 'Publish the changes', exact: true }).waitFor();
        await a.drawer.getByRole('link', { name: 'ann.cyoa.cafe/first' }).waitFor();
        if (!site.isClosed()) await site.close();
    }

    await b.go();
    await b.start(/Open project/);
    await b.open();
    assert.equal(await b.title(), 'First');
    const images = await b.page.evaluate(() => window.debugApp.rows[0].objects.slice(0, 3).map(({ image }) => image));
    assert.ok(images[0].startsWith('data:image/avif;base64,') && images[1] !== images[0] && images[2] === images[0]);
    assert.equal([...games.values()][0].rev, 1);
    await b.keep('Second');
    await inAccount(['Second']);

    await a.keep('Third');
    await a.drawer.getByText('newer state of this game').waitFor();
    await inAccount(['Second']);
    await a.drawer.getByRole('button', { name: 'Keep mine as a copy' }).click();
    await inAccount(['Second', 'Third']);
    assert.equal(await a.title(), 'Third');

    isDown = true;
    await b.keep('Fourth');
    await b.drawer.getByText('cyoa.cafe did not answer').waitFor();
    isDown = false;
    await b.go();
    await inAccount(['Fourth', 'Third']);
    // An earlier state that only the account has, by what was done then; it opens as a game of its own.
    await b.start(/Open project/);
    await b.open();
    await b.keep('Fifth');
    await inAccount(['Fifth', 'Third']);
    await b.drawer.getByText('Versions of this game').click();
    assert.match(await b.drawer.locator('.versions').textContent(), /Saved by you/);
    await b.drawer.locator('.versions li', { hasText: 'text of row “Second”' }).last().getByRole('button', { name: 'Open' }).click();
    await b.drawer.waitFor({ state: 'detached' });
    assert.equal(await b.title(), 'Second');
    await b.keep('Sixth');
    await inAccount(['Fifth', 'Third', 'Sixth']);
    assert.deepEqual(errors, []);
    await Promise.all([a.page.context().close(), b.page.context().close()]);
}

try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const click = text => page.getByText(text, { exact: true }).first().click();
    await page.goto(url.href + '?classic');
    await page.getByText(/Open Cyoa Creator/i).first().waitFor();
    assert.equal(await page.locator('.studio-home').count(), 0);

    url.search = 'lab=studio&without=new-page,demo-game,page-tools,features-panel,save-window'; // these start in startOfGame
    const start = startOfGame(url.origin + url.pathname), keeping = drafts(url.origin + url.pathname), sharing = accounts(url.origin + url.pathname), taking = undoing(url.origin + url.pathname), phoning = onPhone(browser, url.origin + url.pathname);
    start.catch(() => {}); // told at the end
    keeping.catch(() => {});
    sharing.catch(() => {});
    taking.catch(() => {});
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
        const paintColor = async (name, hex) => {
            await brush.getByRole('button', { name, exact: true }).click();
            await brush.getByLabel(`${name}: code`).fill(hex);
            await brush.getByLabel(`${name}: code`).press('Enter');
        };
        await brush.getByRole('button', { name: 'Opposite' }).click();
        await brush.getByRole('button', { name: 'Rich' }).click();
        await brush.getByText('Everything can be read').waitFor();
        await brush.getByLabel('Border', { exact: true }).fill('4');
        assert.deepEqual([await styling('objectBorderIsOn'), await styling('objectBorderWidth')], [true, 4]);
        // The field of colors: only hues of the palette; a point on it is taken.
        await brush.getByRole('button', { name: 'Page', exact: true }).click();
        const box = await brush.getByRole('slider', { name: 'Page: color' }).boundingBox();
        await page.mouse.click(box.x + box.width * .2, box.y + box.height * .4);
        const picked = await styling('backgroundColor');
        // Closed and opened again: the points and what was set by hand are as they were.
        const dots = () => brush.locator('.wheel i').evaluateAll((all) => all.map((el) => el.getAttribute('style')));
        const left = await dots();
        await brush.getByRole('button', { name: 'Done' }).click();
        await page.getByRole('button', { name: 'Paint', exact: true }).click();
        assert.deepEqual(await dots(), left);
        await brush.getByRole('button', { name: 'Vivid' }).click();
        assert.equal(await styling('backgroundColor'), picked, 'a color set by hand stays');
        await brush.getByRole('button', { name: 'Page: let it follow' }).click();
        assert.notEqual(await styling('backgroundColor'), picked);
        await paintColor('Cards', '#2e7d32');
        await paintColor('Text', '#388e3c');
        await brush.getByText('Text on a card almost cannot be read').waitFor();
        while (await brush.getByRole('button', { name: 'Fix' }).count()) await brush.getByRole('button', { name: 'Fix' }).first().click();
        assert.equal(await styling('objectBgColor'), '#2e7d32');
        await brush.getByRole('button', { name: /^Frames and effects/ }).click();
        await brush.getByRole('button', { name: '+ Build your own' }).click();
        await brush.getByRole('button', { name: '+ Sticker' }).click();
        await brush.getByRole('button', { name: 'moon', exact: true }).click();
        const frameNow = () => card(0).evaluate((el) => { return getComputedStyle(el.parentElement, '::after').backgroundImage; }), round = await frameNow();
        await brush.getByRole('button', { name: 'step', exact: true }).click();
        assert.notEqual(await frameNow(), round, 'the frame follows the shape');
        assert.deepEqual(await page.evaluate(() => window.debugApp.editorSkin.pieces.map((x) => x.art ?? x.kind)), ['line', 'moon']);
        assert.equal(await brush.getByRole('button', { name: 'Stitched' }).locator('.sample').evaluate((el) => getComputedStyle(el.parentElement, '::before').content), 'none', 'the frames of the game do not leak into the samples');
        // A second version with a line of its own: the cards of a row take turns. One color changed everywhere. A strip between the rows.
        const isLike = async () => (await frameNow()) === await card(1).evaluate((el) => getComputedStyle(el.parentElement, '::after').backgroundImage);
        assert.ok(await isLike());
        await brush.getByRole('button', { name: 'One more version' }).click();
        await brush.getByRole('button', { name: '+ Line' }).click();
        assert.ok(!await isLike(), 'cards take turns');
        await brush.getByRole('button', { name: 'Color line', exact: true }).click();
        await brush.getByRole('button', { name: 'glow', exact: true }).click();
        assert.deepEqual(await page.evaluate(() => { const { pieces, variants } = window.debugApp.editorSkin; return [pieces[0].color, variants[0][0].color]; }), ['glow', 'glow']);
        // A piece pointed at in the list is lit up on the page and nothing is saved; a click on a line of a card opens it in the list.
        const kept = () => page.evaluate(() => window.debugApp.customCSS), wasKept = await kept(), wasFrame = await frameNow();
        await brush.locator('li .head').nth(1).hover();
        await page.waitForTimeout(100);
        assert.notEqual(await frameNow(), wasFrame);
        assert.equal(await kept(), wasKept);
        await brush.getByRole('button', { name: 'Version 1' }).or(brush.locator('.tabs button').first()).first().click();
        const framed = await card(1).boundingBox();
        await page.mouse.click(framed.x + framed.width / 2, framed.y + framed.height - 2);
        assert.equal(await brush.locator('.tabs [aria-pressed=true]').textContent(), '2', 'the version of that card');
        assert.equal(await brush.locator('li.open').count(), 1);
        await brush.getByText('Around the cards').click();
        await brush.getByRole('checkbox', { name: 'Between the rows' }).check();
        assert.match(await page.locator('.row-bg').first().evaluate((el) => getComputedStyle(el, '::after').backgroundImage), /svg/);
        await brush.getByRole('button', { name: 'None', exact: true }).first().click();
        await brush.getByRole('button', { name: 'Back to the palette' }).click();
        await brush.getByRole('button', { name: 'Ask your AI' }).click();
        await brush.getByLabel('Paste its answer here').fill('nothing');
        await brush.getByRole('alert').waitFor();
        await brush.getByLabel('Paste its answer here').fill('Here:\n{"palette":{"card":"#101418","text":"#e8e8e8","title":"#ffffff"},"corners":3}');
        await brush.getByRole('status').waitFor();
        assert.deepEqual([await styling('objectBgColor'), await styling('objectBorderRadiusTopLeft')], ['#101418', 3]);
        while (await design() !== plain && await brush.getByRole('button', { name: 'Undo' }).isEnabled()) await brush.getByRole('button', { name: 'Undo' }).click();
        assert.equal(await design(), plain);
        await brush.getByRole('button', { name: 'Back to the palette' }).click();
        await brush.getByRole('button', { name: 'Ready looks' }).click();
        await brush.getByRole('button', { name: 'Grimoire', exact: true }).click();
        const fill = (i) => card(i).evaluate((el) => getComputedStyle(el).backgroundColor);
        assert.deepEqual([await fill(0), await fill(1)], ['rgb(42, 31, 24)', 'rgb(42, 31, 24)']);
        await card(0).click({ position: { x: 8, y: 8 } });
        await brush.getByRole('button', { name: 'This card' }).click();
        await paintColor('Fill', '#102030');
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
    await lastCard.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.getByRole('button', { name: 'Before choice 5 in row 1' }).waitFor();
    await page.keyboard.press('Escape');
    await row.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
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
    await row.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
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
    await row.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    assert.equal(await page.getByRole('button', { name: /Move to empty row/ }).count(), 0);
    await page.keyboard.press('Escape');
    await handles.first().click();
    await row.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.getByRole('button', { name: /Move to empty row/ }).click();
    const transferred = await saveRows();
    assert.deepEqual(transferred[0].objects[0], reordered[1].objects[0]);
    assert.deepEqual(transferred[1].objects.map(o => o.index), [0, 1, 2, 3]);
    assert.equal(transferred[1].objects[0].id, placed[1].objects[0].id);
    await row.locator('.move-choice').first().click();
    await original.locator('[data-place-choice="0"]').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.getByRole('button', { name: 'After choice 1 in row 2' }).click();
    await row.locator('[data-place-choice]').waitFor({ state:'detached' });
    await row.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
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
    await newCard.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.getByRole('button', { name: 'Tools', exact: true }).click(); // on a narrow screen they are in a sheet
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
    await page.getByRole('button', { name: 'Tools', exact: true }).click(); // on a narrow screen they are in a sheet
    // By hand: dragTo looks for the target before it moves, and the sheet closes only with the first movement.
    await page.waitForFunction(() => !document.querySelector('aside.is-open')?.getAnimations().length);
    const from = await tool('Insert row').boundingBox(), to = await secondHeader.boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2, from.y - 20, { steps: 4 });
    await page.locator('aside.is-open').waitFor({ state: 'detached' });
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.locator('#studio-row-3').waitFor();
    const withMiddle = await saveRows();
    assert.equal(withMiddle[0].id, placed[0].id);
    assert.equal(withMiddle[1].objects.length, 0);
    assert.equal(withMiddle[2].id, placed[1].id);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.setViewportSize({ width: 1440, height: 900 });
    await row.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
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
    await menu.hover();
    await click('UI lab');
    await page.mouse.move(700, 300);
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
    await keeping;
    await sharing;
    await taking;
    await phoning;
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
