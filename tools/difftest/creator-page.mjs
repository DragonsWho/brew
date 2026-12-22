// Code that runs inside the editor page (creator UI test). No closures: Playwright serialises these.

// Observable state of a UI part: title, every visible control (label, kind, state), visible text.
// root: CSS selector, or null = the top open dialog, or the whole #app when no dialog is open.
export function uiSnap(root) {
  const visible = (el) => el.getClientRects().length > 0;
  let el = null;
  if (root) el = document.querySelector(root);
  else {
    const open = [...document.querySelectorAll('.mdc-dialog--open')];
    el = open.length ? open[open.length - 1] : document.getElementById('app');
  }
  if (!el) return { missing: root };
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const iconOf = (x) => {
    const i = x.matches('.mdi') ? x : x.querySelector('.mdi');
    return i ? [...i.classList].find((c) => c.startsWith('mdi-')) || '' : '';
  };
  const labelOf = (c) => {
    const tf = c.closest('.mdc-text-field');
    if (tf) { const l = tf.querySelector('.mdc-floating-label'); if (l) return norm(l.innerText); }
    const sel = c.closest('.mdc-select');
    if (sel) { const l = sel.querySelector('.mdc-floating-label'); if (l) return norm(l.innerText); }
    const ff = c.closest('.mdc-form-field');
    if (ff) { const l = ff.querySelector('label'); if (l) return norm(l.innerText); }
    return norm(c.getAttribute('aria-label') || '');
  };
  const controls = [];
  for (const c of el.querySelectorAll('input, textarea, button, [role=combobox], [role=switch], [role=slider], .ProseMirror')) {
    if (!visible(c) && !(c.type === 'checkbox' && c.closest('.mdc-checkbox') && visible(c.closest('.mdc-checkbox')))) continue;
    if (c.type === 'file' || c.type === 'hidden') continue;
    let kind = c.tagName.toLowerCase(), state = '';
    if (c.matches('.ProseMirror')) { kind = 'rich'; state = norm(c.innerText).slice(0, 120); }
    else if (c.type === 'checkbox' || c.type === 'radio') { kind = c.type; state = c.checked ? 'on' : 'off'; }
    else if (kind === 'input' || kind === 'textarea') { kind = c.type === 'number' ? 'number' : kind; state = String(c.value).slice(0, 120); }
    else if (c.getAttribute('role') === 'combobox') { kind = 'select'; state = norm((c.closest('.mdc-select') || c).querySelector('.mdc-select__selected-text')?.innerText); }
    else if (c.getAttribute('role') === 'switch') { kind = 'switch'; state = c.getAttribute('aria-checked'); }
    else if (c.getAttribute('role') === 'slider') { kind = 'slider'; state = c.getAttribute('aria-valuenow'); }
    else if (kind === 'button') { state = norm(c.innerText).slice(0, 80) || iconOf(c); }
    const label = kind === 'button' || kind === 'rich' ? '' : labelOf(c); // the baseline has no names on text editors
    controls.push(`${kind}|${label}|${state}${c.disabled ? '|disabled' : ''}`);
  }
  const title = norm(el.querySelector('.mdc-dialog__title')?.innerText);
  const toast = new Set();
  // Snackbars and hover tooltips appear on timers / mouse position: drop their lines.
  for (const s of document.querySelectorAll('.mdc-snackbar, .mdc-tooltip, [role=tooltip]')) for (const l of s.innerText.split('\n')) if (l.trim()) toast.add(l.trim());
  const text = el.innerText.replace(/[ \t]+/g, ' ').split('\n').map((s) => s.trim()).filter((s) => s && !toast.has(s)).slice(0, 600);
  const dialogs = document.querySelectorAll('.mdc-dialog--open').length;
  return { title, dialogs, controls, text };
}

// Resolves when the page has come to rest after an action: no dialog opening or closing and no change of the page for
// 100 ms. Replaces fixed pauses, which were too long on a quiet machine and too short on a busy one.
export function quiet() {
  return new Promise((resolve) => {
    let end = performance.now() + 8000;
    const giveUp = performance.now() + 180000;
    let last = performance.now();
    const seen = new MutationObserver(() => { last = performance.now(); });
    seen.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    const look = () => {
      const now = performance.now();
      const moving = document.querySelector('.mdc-dialog--opening, .mdc-dialog--closing, .mdc-menu-surface--animating-open, .mdc-menu-surface--animating-closed');
      // The forms of a big row are made while the page is idle: on a busy machine that takes as long as it takes.
      const coming = now < giveUp && document.documentElement.hasAttribute('data-forms-coming');
      if (coming) end = now + 8000;
      if (coming || now < end && (moving || now - last < 100)) return setTimeout(() => requestAnimationFrame(look), 20);
      seen.disconnect();
      resolve();
    };
    requestAnimationFrame(() => requestAnimationFrame(look));
  });
}

export function openDialogs() {
  return document.querySelectorAll('.mdc-dialog--open').length;
}

// Clicks the n-th visible element matching sel inside root (default: top open dialog or document).
// Returns false if there is no such element.
// text: optional regex source, keeps only elements whose text matches (case-insensitive).
export function clickNth([sel, n, scope, text]) {
  const visible = (el) => el.getClientRects().length > 0;
  let root = document;
  if (scope === 'dialog') {
    const open = [...document.querySelectorAll('.mdc-dialog--open')];
    if (!open.length) return false;
    root = open[open.length - 1];
  } else if (scope) root = document.querySelector(scope) || document;
  const re = text ? new RegExp(text, 'i') : null;
  const list = [...root.querySelectorAll(sel)].filter((el) => visible(el) && (!re || re.test(el.innerText.trim())));
  const el = list[n];
  if (!el) return false;
  el.scrollIntoView({ block: 'center' });
  el.click();
  return true;
}

export function countVisible([sel, scope]) {
  const visible = (el) => el.getClientRects().length > 0;
  let root = document;
  if (scope === 'dialog') {
    const open = [...document.querySelectorAll('.mdc-dialog--open')];
    if (!open.length) return 0;
    root = open[open.length - 1];
  }
  return [...root.querySelectorAll(sel)].filter(visible).length;
}

// Closes the top dialog by a button that only closes (Close / Cancel / Back / No), never "apply" ones.
export function closeTopDialog() {
  const open = [...document.querySelectorAll('.mdc-dialog--open')];
  if (!open.length) return 'none';
  const d = open[open.length - 1];
  const btns = [...d.querySelectorAll('.mdc-dialog__actions button')];
  const b = btns.find((x) => /^(close|cancel|back|no)$/i.test(x.innerText.trim())) || btns.find((x) => x.getAttribute('data-mdc-dialog-action') === 'close');
  if (b) { b.click(); return b.innerText.trim() || 'close'; }
  return 'nobutton';
}


// Clicks the first visible accordion header whose title matches text (regex source) and marks its
// card as the snapshot root ([data-uitest-root]). With ensure: first opens the header matching
// ensure if the wanted one is not visible yet (nested panels). Returns false if not found.
export function clickHeader([text, ensure]) {
  const visible = (el) => el.getClientRects().length > 0;
  const find = (t) => [...document.querySelectorAll('#app .smui-accordion__header')].find((h) => visible(h) && new RegExp(t, 'i').test(h.innerText.replace(/\s+/g, ' ').trim()));
  let h = find(text);
  if (!h && ensure) { const p = find(ensure); if (p) { p.click(); h = find(text); } }
  if (!h) return false;
  for (const m of document.querySelectorAll('[data-uitest-root]')) m.removeAttribute('data-uitest-root');
  (h.closest('.mdc-card') || h.parentElement).setAttribute('data-uitest-root', '');
  h.scrollIntoView({ block: 'center' });
  h.click();
  return true;
}

// Clicks the edit wrench of the i-th row (DOM order = app.rows order, hidden rows included).
export function clickRowWrench(i) {
  const t = document.querySelectorAll('.toolbar--row')[i];
  const b = t && t.querySelector('button.mdi-wrench');
  if (!b) return false;
  b.scrollIntoView({ block: 'center' });
  b.click();
  return true;
}

// Inside the first open Addons panel: opens the addon's Functions, then "This Addon".
// Marks the Addons panel as the snapshot root. Returns a short status string.
export function openAddonFunctions(k) {
  const visible = (el) => el.getClientRects().length > 0;
  const title = (h) => h.innerText.replace(/\s+/g, ' ').trim();
  const heads = (root) => [...root.querySelectorAll('.smui-accordion__header')].filter(visible);
  const addons = heads(document.querySelector('#app')).filter((h) => /^Addons:/i.test(title(h)))[k || 0];
  if (!addons) return 'no addons';
  const panel = addons.closest('.smui-accordion__panel');
  if (!panel) return 'no panel';
  const fn = heads(panel).find((h) => h !== addons && /^Functions:/i.test(title(h)));
  if (!fn) return 'no functions';
  fn.click();
  return 'functions';
}

// Opens a Functions sub-panel ("This Addon", "Other Choices", "Effects", "Miscellaneous") of the
// addon card inside the k-th visible Addons panel; that panel becomes the snapshot root.
export function openAddonSub([k, name]) {
  const visible = (el) => el.getClientRects().length > 0;
  const title = (h) => h.innerText.replace(/\s+/g, ' ').trim();
  const addons = [...document.querySelectorAll('#app .smui-accordion__header')].filter(visible).filter((h) => /^Addons:/i.test(title(h)))[k || 0];
  const panel = addons && addons.closest('.smui-accordion__panel');
  if (!panel) return false;
  const h = [...panel.querySelectorAll('.smui-accordion__header')].filter(visible).find((x) => new RegExp(`^-? ?${name}`, 'i').test(title(x)));
  if (!h) return false;
  for (const m of document.querySelectorAll('[data-uitest-root]')) m.removeAttribute('data-uitest-root');
  panel.setAttribute('data-uitest-root', '');
  h.click();
  return true;
}
