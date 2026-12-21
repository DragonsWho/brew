// Code that runs inside the viewer page. Kept free of closures: Playwright serialises these functions.

// Seeded Math.random so random choices / random scores are identical in both builds.
export function seedRandom(seed) {
  let a = seed >>> 0;
  Math.random = function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Observable state of the viewer. Only DOM, never internals: it must survive any refactor.
export function snapshot() {
  const STATE = new Set(['selected', 'unselected', 'enabled', 'disabled', 'selectable']);
  const visible = (el) => el.getClientRects().length > 0;
  const idOf = (el, prefix) => {
    for (const c of el.classList) {
      if (c.startsWith(prefix)) {
        const rest = c.slice(prefix.length);
        if (rest && !STATE.has(rest)) return rest;
      }
    }
    return '?';
  };
  const choices = [];
  // .choice since 2.7; older viewers (2.6.x) only have the state classes choice-enabled / choice-disabled
  for (const el of document.querySelectorAll('.choice, .choice-enabled, .choice-disabled')) {
    if (!visible(el)) continue;
    const cl = el.classList;
    choices.push(idOf(el, 'choice-') + (cl.contains('choice-selected') ? '+' : '-') + (cl.contains('choice-enabled') ? 'E' : 'D'));
  }
  const addons = [];
  for (const el of document.querySelectorAll('.addon.addon-selectable')) {
    if (!visible(el)) continue;
    const cl = el.classList;
    addons.push(idOf(el, 'addon-') + (cl.contains('addon-selected') ? '+' : '-') + (cl.contains('addon-enabled') ? 'E' : 'D'));
  }
  const bar = document.querySelector('.pointBar');
  const dialogs = [...document.querySelectorAll('.mdc-dialog--open')].map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(0, 300));
  const app = document.getElementById('app');
  // Snackbars vanish on a timer, so whether they are caught is noise: drop their lines.
  const toast = new Set();
  for (const el of document.querySelectorAll('.mdc-snackbar')) for (const l of el.innerText.split('\n')) if (l.trim()) toast.add(l.trim());
  const text = app ? app.innerText.replace(/[ \t]+/g, ' ').split('\n').map((s) => s.trim()).filter((s) => s && !toast.has(s)) : [];
  return {
    choices,
    addons,
    pointBar: bar ? bar.innerText.replace(/\s+/g, ' ').trim() : null,
    dialogs,
    text,
  };
}

// Things a player can click, in DOM order. Returns count; with index, clicks that one.
export function clickables(index) {
  const visible = (el) => el.getClientRects().length > 0;
  const list = [];
  const open = document.querySelector('.mdc-dialog--open');
  if (!open) {
    for (const el of document.querySelectorAll('.choice-enabled')) if (visible(el) && (el.classList.contains('choice') || !el.closest('.choice'))) list.push(el);
    for (const el of document.querySelectorAll('.addon.addon-selectable.addon-enabled')) if (visible(el)) list.push(el);
    for (const el of document.querySelectorAll('button.counter-icons:not([disabled])')) if (visible(el)) list.push(el);
    for (const el of document.querySelectorAll('button.row-button:not([disabled])')) if (visible(el)) list.push(el);
  }
  if (typeof index === 'number' && list[index]) list[index].click();
  return list.length;
}

// Same elements and order as clickables(), with the choice / addon id each belongs to (guided play).
// inert: a multi-select card, where only its counter buttons do something.
export function clickableList() {
  const STATE = new Set(['selected', 'unselected', 'enabled', 'disabled', 'selectable']);
  const visible = (el) => el.getClientRects().length > 0;
  const idOf = (el) => {
    const own = el.closest('.addon.addon-selectable') || el.closest('.choice');
    if (!own) return '';
    for (const c of own.classList) {
      const m = c.match(/^(?:choice|addon)-(.+)$/);
      if (m && !STATE.has(m[1])) return m[1];
    }
    return '';
  };
  const list = [];
  const push = (el, inert) => list.push({ id: idOf(el), inert: !!inert });
  if (document.querySelector('.mdc-dialog--open')) return list;
  for (const el of document.querySelectorAll('.choice-enabled')) if (visible(el) && (el.classList.contains('choice') || !el.closest('.choice'))) push(el, el.querySelector('button.counter-icons'));
  for (const el of document.querySelectorAll('.addon.addon-selectable.addon-enabled')) if (visible(el)) push(el);
  for (const el of document.querySelectorAll('button.counter-icons:not([disabled])')) if (visible(el)) push(el);
  for (const el of document.querySelectorAll('button.row-button:not([disabled])')) if (visible(el)) push(el);
  return list;
}

// Closes an open dialog deterministically: last action button, else Escape. Returns what it did.
export function closeDialog() {
  const d = document.querySelector('.mdc-dialog--open');
  if (!d) return 'none';
  const buttons = [...d.querySelectorAll('.mdc-dialog__actions button, button')].filter((b) => !b.disabled);
  if (buttons.length) {
    buttons[buttons.length - 1].click();
    return 'button:' + buttons[buttons.length - 1].innerText.trim().slice(0, 40);
  }
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return 'escape';
}

export function loaded() {
  const lm = document.getElementById('lm');
  const done = lm && lm.style.height === '0px';
  return !!done && document.querySelectorAll('.choice, .row-header').length > 0;
}

// Any viewer version (roundtrip.mjs on a game's own viewer): choices rendered.
export function loadedAny() {
  return document.querySelectorAll('.choice, .choice-enabled, .choice-disabled, .row-header').length > 0;
}

// The editor has no loading box; its viewer mode is ready once rows or choices render.
export function loadedEditor() {
  return document.querySelectorAll('.choice, .row-header').length > 0;
}
