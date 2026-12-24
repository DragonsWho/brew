// @vitest-environment happy-dom
// Guards the de-duplicated defaults: output must stay byte-identical (JSON key order included)
// and every call must return fresh objects. Hashes were taken from the pre-refactor code.
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { styleTemplates } from '$lib/creator/Features/style-templates';
import { app, defaultApp } from '$core/store/state/app.svelte';

const sha = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const dump = process.env.DEFAULTS_DUMP;

const EXPECTED: Record<string, string> = {
  templates: 'ba64b9d8acebf915ff03001558d289b1ac8bbd133d55bac9b4f0d1f7891f130d',
  template0: 'bb817d3bbb3f524478090b93e40b37e04ae694d93a5ff5c4ea14f3ce3f4dc6cb',
  template1: 'd3b5d2179409985d5c710a52daef701effc9515e2f9bff6e890229d97ed33248',
  template2: 'a3769d7623bc7d1282bb438d2e196931d442a984dec9a1aa0cce929b5eb9c56d',
  template3: '629af9080cbf8944ca662c50b2ef917224c079e7bf7eb26d5cf9222eeb599d72',
  template4: '3f32c53eded5da34997036fec82b35eef4cad022d412841bf2f8a106beff4d67',
  template5: 'dbdf272c570791384924ceb8c15dd4b4710c7f2b9d156f0165fba34aae2f54f7',
  template6: 'dc202feec0570e1141d48ad36283ddf55541701ded6631624e4df47ad815d3a0',
  template7: 'f0a3cb146a6fcef83620f50dd45ec24287edc65dc81259e944f8c0c5bc945600',
  app: 'b3c34156219787711f9090580ba4156bd818d75cfd041061f1a51741e23448c3',
  defaultApp: 'b3c34156219787711f9090580ba4156bd818d75cfd041061f1a51741e23448c3',
};

describe('defaults snapshot', () => {
  it('style templates are byte-identical and fresh per call', () => {
    const a = styleTemplates();
    const b = styleTemplates();
    if (dump) writeFileSync(`${dump}/templates.json`, JSON.stringify(a, null, 1));
    const got: Record<string, string> = { templates: sha(a) };
    a.forEach((t, i) => (got[`template${i}`] = sha(t)));
    for (const k of Object.keys(got)) expect(got[k], k).toBe(EXPECTED[k]);
    const before = JSON.stringify(b);
    for (const t of a) for (const k of Object.keys(t)) (t as any)[k] = 'X';
    expect(JSON.stringify(b)).toBe(before);
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) expect(b[i]).not.toBe(b[j]);
  });

  it('app and defaultApp are byte-identical and independent', () => {
    const s = { app: sha(app), defaultApp: sha(defaultApp) };
    if (dump) writeFileSync(`${dump}/app.json`, JSON.stringify({ app, defaultApp }, null, 1));
    expect(s.app).toBe(EXPECTED.app);
    expect(s.defaultApp).toBe(EXPECTED.defaultApp);
    expect(defaultApp).not.toBe(app);
    expect(defaultApp.rows).not.toBe(app.rows);
    expect(defaultApp.styling).not.toBe(app.styling);
  });
});
