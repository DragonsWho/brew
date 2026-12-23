// Our editor opens a project.json through the UI and saves it ("Save to Disk"); returns the saved text.
// Shared by roundtrip.mjs and savediff.mjs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as P from './page.mjs';
import * as C from './creator-page.mjs';
import { BASE, openPage } from './lib.mjs';

const TOOLBAR = '.mdc-drawer, .mdc-top-app-bar';
const tb = (icon) => `.mdc-drawer .mdc-deprecated-list-item:has(.${icon}), .mdc-top-app-bar button:has(.${icon})`;

async function closeAll(page) {
  for (let i = 0; i < 6 && (await page.evaluate(C.openDialogs)); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
}

// Our editor: load the project through the UI and catch "Save to Disk".
export async function saveThroughEditor(browser, editorDir, bytes) {
  const { ctx, page } = await openPage(browser, editorDir, bytes, 1, P.seedRandom);
  try {
    await page.goto(BASE + 'index.html?classic', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.getByRole('button', { name: /open cyoa creator/i }).click({ timeout: 30000 });
    await page.waitForSelector(TOOLBAR, { timeout: 15000 });
    if (!(await page.evaluate(C.clickNth, [tb('mdi-content-save'), 0]))) throw new Error('no save/load');
    // Playwright refuses buffers over 50 MB: big projects go through a temp file
    const big = bytes.length > 45e6 && path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rt-')), 'project.json');
    if (big) fs.writeFileSync(big, bytes);
    await page.locator('.mdc-dialog--open input[type=file][accept*=".json"]').first()
      .setInputFiles(big || { name: 'project.json', mimeType: 'application/json', buffer: bytes });
    if (big) fs.rmSync(path.dirname(big), { recursive: true, force: true });
    await page.waitForFunction(() => document.querySelectorAll('.toolbar--row').length > 0, null, { timeout: 60000, polling: 200 });
    await closeAll(page);
    if (!(await page.evaluate(C.clickNth, [tb('mdi-content-save'), 0]))) throw new Error('no save/load');
    await page.waitForTimeout(400);
    const dl = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
    await page.getByRole('button', { name: /save to disk/i }).click({ timeout: 20000 });
    const d = await dl;
    if (!d) throw new Error('no download');
    return fs.readFileSync(await d.path(), 'utf8');
  } finally {
    await ctx.close();
  }
}

