// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, defaultApp } from '$core/store/state/app.svelte';

// Characterisation of a suspected upstream bug (docs/known-issues.md): migrateReq is gated on
// tempApp.appVersion, a key project files do not have (the stamp is `version`), so the <2.11
// requirement migration runs on every load and rewrites selFrom* requirements.
describe('initializeApp: selFromRows requirement of a current-version project', () => {
  it('records what a reload does to operator / reqPoints edited in 2.11', async () => {
    const project = {
      ...JSON.parse(JSON.stringify(defaultApp)),
      version: '2.11.4',
      rows: [{
        id: 'r1', title: 'Row', requireds: [], objects: [{
          id: 'c1', title: 'Choice', addons: [], scores: [], groups: [], requireds: [{
            required: true, type: 'selFromRows', reqId: 'r1', reqPoints: 3, operator: '4',
            selNum: 1, selFromOperators: '1', cmpType: 'number', more: [], requireds: [], orRequired: [], orRequireds: [],
          }],
        }],
      }],
    };
    await initializeApp(structuredClone(project));
    const req: any = (app as any).rows?.[0]?.objects?.[0]?.requireds?.[0];
    expect(req).toBeTruthy();
    // Today (upstream 2.11.4, known-issues #5): the edit is lost – reqPoints back to selNum, operator mapped from selFromOperators.
    expect({ reqPoints: req.reqPoints, operator: req.operator }).toEqual({ reqPoints: 1, operator: '2' });
  });
});
