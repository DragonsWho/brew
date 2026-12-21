// The walk through the editor shared by creator.mjs (what every part shows) and options.mjs (what every checkbox does).
import * as C from './creator-page.mjs';

export const TOOLBAR = '.mdc-drawer, .mdc-top-app-bar';
// Toolbar entry by its icon: a list item in the side drawer (default) or a button in the top bar.
export const tb = (icon) => `.mdc-drawer .mdc-deprecated-list-item:has(.${icon}), .mdc-top-app-bar button:has(.${icon})`;

// The walk. Each entry: [step name, async (page, ctl) => snapshot root or undefined to skip].
// ctl gives click helpers bound to the page. A step that cannot find its button records 'absent'.
export function walk() {
  const steps = [];
  const add = (name, fn) => steps.push([name, fn]);
  const open = (icon) => async (c) => (await c.click(tb(icon), 0)) && null;
  // Opens a toolbar dialog, then its n-th content button (text filter optional).
  const sub = (icon, i, text, btn = '.mdc-dialog__content button') => async (c) => {
    if (!(await c.click(tb(icon), 0))) return undefined;
    await c.settled();
    return (await c.click(btn, i, 'dialog', text)) ? null : undefined;
  };
  add('Row List', open('mdi-format-list-bulleted'));
  add('Features', open('mdi-tools'));
  for (let i = 0; i < 12; i++) add(`Features > #${i}`, sub('mdi-tools', i));
  add('Design', open('mdi-pencil'));
  for (let i = 0; i < 12; i++) add(`Design > #${i}`, sub('mdi-pencil', i, '^manage'));
  add('Save/Load', open('mdi-content-save'));
  add('Save/Load > Project Stats', sub('mdi-content-save', 0, '^project stats'));
  add('Save/Load > Viewer config', sub('mdi-content-save', 0, null, '.mdc-dialog__content button:has(.mdi-cog)'));
  add('Search Choice', open('mdi-magnify'));
  for (const tab of ['General', 'Advanced', 'Display', 'Fonts']) add(`Global Settings > ${tab}`, sub('mdi-cog', 0, `^${tab}$`, 'button'));
  add('Global Settings > Custom CSS', async (c) => {
    if (!(await c.click(tb('mdi-cog'), 0))) return undefined;
    for (const tab of ['General', 'Advanced', 'Display', 'Fonts']) {
      await c.click('button', 0, 'dialog', `^${tab}$`); await c.settled();
      if (await c.click('button', 0, 'dialog', 'custom css')) return null;
    }
    return undefined;
  });
  add('ID/Title List', open('mdi-clipboard-list'));
  // Row editor of the first row with choices (row toolbar wrench): EditRow + EditObject of its choices.
  const R = '.toolbar:not(.toolbar--row)';
  add('Row edit', async (c) => {
    const r = richestRow(c.project);
    if (r < 0) return undefined;
    return (await c.page.evaluate(C.clickRowWrench, r)) ? '#app' : undefined;
  });
  for (const [name, icon] of [['List of Choices', 'mdi-format-list-bulleted'], ['Row Requirement', 'mdi-key-plus'], ['Row Settings', 'mdi-cog'], ['Create Multiple Choices', 'mdi-file-multiple']]) {
    add(`Row edit > ${name}`, async (c) => (await c.click(`${R} button:has(.${icon})`, 0, '#app')) ? null : undefined);
  }
  add('Row edit > Button Settings', async (c) => (await c.click('#app button', 0, null, '^button settings$')) ? null : undefined);
  // Choice / addon cards: each accordion panel is its own step (they open one at a time).
  // The header is found again after the previous step (nested Functions sub-panels need Functions open).
  const panel = (re, ensure) => async (c) => {
    const ok = await c.page.evaluate(C.clickHeader, [re, ensure]);
    if (!ok) return undefined;
    await c.settled();
    return '[data-uitest-root]';
  };
  for (const name of ['Scores', 'Addons', 'Requirements', 'Groups', 'Design Groups', 'Functions']) add(`Choice > ${name}`, panel(`^${name}:`));
  for (const name of ['This Choice', 'Other Choices', 'Effects', 'Miscellaneous']) add(`Choice > Functions > ${name}`, panel(`^-? ?${name}`, '^Functions:'));
  // An addon card inside the Addons panel has the same Functions block ("This Addon").
  // Addon card inside the Addons panel: its own Functions block, "This Addon" sub-panel.
  add('Addon > Functions > This Addon', async (c) => {
    // Functions exist only on selectable addons: try the Addons panel of each choice card in turn.
    const n = await c.count('#app .smui-accordion__header');
    for (let k = 0; k < Math.min(n, 30); k++) {
      if (!(await c.click('#app .smui-accordion__header', k, null, '^Addons:'))) return undefined;
      await c.settled();
      if ((await c.page.evaluate(C.openAddonFunctions, k)) === 'functions') {
        await c.settled();
        c.addonK = k;
        return (await c.page.evaluate(C.openAddonSub, [k, 'This Addon'])) ? '[data-uitest-root]' : undefined;
      }
    }
    return undefined;
  });
  // The other addon sub-panels: Addons and Functions stay open from the step above (closeAll only closes dialogs).
  for (const name of ['Other Choices', 'Effects', 'Miscellaneous']) {
    add(`Addon > Functions > ${name}`, async (c) => {
      if (c.addonK === undefined) return undefined;
      const ok = await c.page.evaluate(C.openAddonSub, [c.addonK, name]);
      if (!ok) return undefined;
      await c.settled();
      return '[data-uitest-root]';
    });
  }
  add('Choice > Settings', async (c) => (await c.click(`${R} button:has(.mdi-cog)`, 1, '#app')) ? null : undefined);
  add('Choice > Requirement', async (c) => (await c.click(`${R} button:has(.mdi-key-plus)`, 1, '#app')) ? null : undefined);
  return steps;
}

// Row to open in the editor: the one whose choices show the most kinds of panels.
function richestRow(project) {
  const rows = project?.rows || [];
  let best = -1, bestScore = -1;
  rows.forEach((r, i) => {
    const objs = r.objects || [];
    if (!objs.length) return;
    const has = (k) => objs.some((o) => Array.isArray(o[k]) && o[k].length);
    const selAddon = objs.some((o) => (o.addons || []).some((a) => a.isSelectable)) ? 1 : 0;
    const score = ['scores', 'addons', 'requireds', 'groups', 'objectDesignGroups'].filter(has).length + selAddon;
    if (score > bestScore) { best = i; bestScore = score; }
  });
  return best;
}

export async function closeAll(page) {
  for (let i = 0; i < 6 && (await page.evaluate(C.openDialogs)); i++) {
    await page.keyboard.press('Escape');
    await page.evaluate(C.quiet);
    if (await page.evaluate(C.openDialogs)) { await page.evaluate(C.closeTopDialog); await page.evaluate(C.quiet); }
  }
}

/** Opens the editor on the page and loads the project into it. */
export async function openInEditor(page, url, projectBytes, timeout) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.getByRole('button', { name: /open cyoa creator/i }).click({ timeout: 30000 });
  await page.waitForSelector(TOOLBAR, { timeout: 15000 });
  if (!(await page.evaluate(C.clickNth, [tb('mdi-content-save'), 0]))) throw new Error('no save/load');
  await page.locator('.mdc-dialog--open input[type=file][accept*=".json"]').first().setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: projectBytes });
  await page.waitForFunction(() => document.querySelectorAll('.toolbar--row').length > 0, null, { timeout, polling: 200 });
  await closeAll(page);
}

/** What a step of the walk gets: click helpers bound to the page. */
export const control = (page) => ({
  click: (sel, n, scope, text) => page.evaluate(C.clickNth, [sel, n, scope, text]),
  count: (sel, scope) => page.evaluate(C.countVisible, [sel, scope]),
  settled: () => page.evaluate(C.quiet),
  page,
  project: null,
});
