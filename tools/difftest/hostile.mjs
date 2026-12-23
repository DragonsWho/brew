#!/usr/bin/env node
// A project whose every text tries to run a script must not manage to: node tools/difftest/hostile.mjs [<viewer dist> [<editor dist>]]
import path from 'node:path';
import { chromium } from 'playwright-core';
import * as C from './creator-page.mjs';
import * as P from './page.mjs';
import { BASE, CHROME, CHROME_ARGS, ROOT, openPage } from './lib.mjs';

const bad = (where) => `<b>${where}</b><img src=x onerror="(window.ran ??= []).push('${where}')">`;
const score = (id) => ({ idx: `s${id}`, id: 'p', value: 1, type: '', requireds: [], beforeText: bad('score before'), afterText: bad('score after'), showScore: true });
const req = (more) => ({ required: true, requireds: [], orRequired: [], orRequireds: [], reqId: 'aaa', type: 'id', showRequired: true, beforeText: bad('requirement before'), afterText: bad('requirement after'), ...more });
const choice = (id, more) => ({ id, title: bad(`choice ${id}`), text: bad('choice text'), debugTitle: bad('choice debug title'), template: 1, objectWidth: '', scores: [score(id)], requireds: [], groups: ['g'],
  addons: [{ id: `x${id}`, title: bad('addon'), text: bad('addon text'), template: 1, requireds: [req()], isSelectable: true, scores: [score(`x${id}`)], groups: [] }], ...more });
const row = (id, objects, more) => ({ id, title: bad('row'), titleText: bad('row text'), debugTitle: bad('row debug title'), requireds: [], allowedChoices: 0, currentChoices: 0, objects, groups: ['g'], ...more });
const project = {
  version: '2.9.0', groups: [{ id: 'g', name: bad('group'), elements: ['aaa', 'bbb'], rowElements: ['r1'] }], words: [], variables: [],
  pointTypes: [{ id: 'p', name: bad('point'), startingSum: 5, initValue: 5, activatedId: '', beforeText: bad('point before'), afterText: bad('point after'), iconIsOn: true, image: 'x" onerror="(window.ran ??= []).push(\'point icon\')', plussOrMinusAdded: true, plussOrMinusInclude: true }],
  rows: [
    row('r1', [choice('aaa', { textfieldIsOn: true, customTextfieldIsOn: true, idOfTheTextfieldWord: 'w', wordChangeSelect: bad('word'), wordPromptText: bad('word prompt') }), choice('bbb', { requireds: [req()] })]),
    row('r2', [choice('ccc')], { buttonType: true, isButtonRow: true, buttonText: bad('button'), buttonId: 'aaa' }),
  ],
  backpack: [row('b1', [choice('ddd')], { isBackpack: true })],
};
const dirs = { viewer: path.resolve(process.argv[2] ?? path.join(ROOT, 'ICCPlus_Viewer/dist')), editor: path.resolve(process.argv[3] ?? path.join(ROOT, 'ICCPlus/dist')) };
const TOOL = '.mdc-drawer .mdc-deprecated-list-item, .mdc-top-app-bar button';

const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
let failed = 0;
for (const [app, dir] of Object.entries(dirs)) {
  const { ctx, page } = await openPage(browser, dir, Buffer.from(JSON.stringify(project)), 1, () => {});
  const clickAll = async (selector, visit) => {
    const n = await page.locator(selector).count();
    for (let i = 0; i < n; i++) {
      await page.evaluate(C.clickNth, [selector, i]);
      await page.waitForTimeout(250);
      await visit?.();
      for (let k = 0; k < 4 && await page.evaluate(C.openDialogs); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
    }
  };
  const panels = () => page.evaluate(() => { for (const x of document.querySelectorAll('.mdc-dialog--open .smui-accordion__header, .mdc-dialog--open .list__title')) x.click(); });
  await page.goto(BASE + 'index.html?classic');
  if (app === 'editor') {
    await page.getByRole('button', { name: /open cyoa creator/i }).click();
    await page.evaluate(C.clickNth, ['.mdc-drawer .mdc-deprecated-list-item:has(.mdi-content-save), .mdc-top-app-bar button:has(.mdi-content-save)', 0]);
    await page.locator('.mdc-dialog--open input[type=file]').setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)) });
    await page.waitForFunction(() => window.debugApp.rows.length === 2);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    for (let i = 0; i < 2; i++) await page.evaluate(C.clickRowWrench, i);
    await page.waitForTimeout(500);
    for (const name of ['Scores', 'Requirements', 'Groups', 'Addons']) await page.evaluate(C.clickHeader, [`^${name}:`]);
  } else {
    await page.locator('.choice').first().waitFor();
    for (let i = 0; i < 4; i++) { await page.evaluate(P.clickables, i); await page.waitForTimeout(250); await page.evaluate(P.closeDialog); }
    await page.locator('button.pointbar-icons').first().click();
  }
  await clickAll(TOOL, panels);
  await page.waitForTimeout(500);
  const seen = await page.evaluate(() => window.debugApp.rows.length), ran = [...new Set(await page.evaluate(() => window.ran ?? []))];
  if (ran.length || seen !== 2) failed++;
  console.log(ran.length || seen !== 2 ? `FAIL ${app}: rows ${seen}, ran from ${ran.join(', ')}` : `ok   ${app}`);
  await ctx.close();
}
await browser.close();
console.log(`same ${2 - failed}, DIFF ${failed}`);
process.exitCode = failed ? 1 : 0;
