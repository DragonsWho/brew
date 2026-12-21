// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, defaultApp } from '$core/store/state/app.svelte';
import { appVersion } from '$core/store/constants';
import { exportCopy } from '$lib/compat/paths';

// known-issues #5: upstream migrated selFrom* requirements on EVERY load and undid the author's edits.
const project = (version: string | undefined, req: object) => ({
  ...JSON.parse(JSON.stringify(defaultApp)),
  version,
  rows: [{ id: 'r1', title: 'Row', requireds: [], objects: [{ id: 'c1', title: 'Choice', addons: [], scores: [], groups: [], requireds: [{
    required: true, type: 'selFromRows', reqId: '', selRows: ['r1'], more: [], requireds: [], orRequired: [], orRequireds: [], ...req,
  }] }] }],
});
const req = () => (app as any).rows[0].objects[0].requireds[0];
const value = () => [req().reqPoints, req().operator];

describe('initializeApp: "selected in row" requirement', () => {
  it('keeps an edited requirement of a 2.11 project', async () => {
    await initializeApp(project('2.11.4', { reqPoints: 3, operator: '4', selNum: 1, selFromOperators: '1', cmpType: 1 }));
    expect(value()).toEqual([3, '4']);
  });
  for (const version of ['2.9.29', undefined]) {
    it(`migrates an old project once, edits survive a browser slot and a file (version ${version})`, async () => {
      await initializeApp(project(version, { selNum: 2, selFromOperators: '1' }));
      expect(value()).toEqual([2, '2']);
      expect((app as any).version).toBe(appVersion);
      Object.assign(req(), { reqPoints: 5, operator: '4' });
      const saved = exportCopy(app);
      await initializeApp(structuredClone(saved));
      expect(value()).toEqual([5, '4']);
      expect([req().selNum, req().selFromOperators]).toEqual([5, '3']); // for viewers before 2.11
    });
  }
});
