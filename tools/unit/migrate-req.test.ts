// @vitest-environment happy-dom
// The store reads window at import time (plan 2.4 removes that); until then these tests need a DOM.
import { describe, expect, it } from 'vitest';
import { migrateReq } from '$core/store/format/migrate';
import { POINT, NUMBER } from '$core/store/constants';

// Characterisation of the requirement migration that initializeApp runs on projects from older
// versions (plan 2.2 will split initializeApp; these pin what the migration does today).
describe('format/load migrateReq (old -> current requirement shape)', () => {
  it('selFromRows: selNum -> reqPoints, selFromOperators -> operator (1->2, 2->3, 3->4, 4->6), cmpType number', () => {
    const r: any = { type: 'selFromRows', selNum: 3, selFromOperators: '4' };
    migrateReq(r);
    expect(r.reqPoints).toBe(3);
    expect(r.operator).toBe('6');
    expect(r.cmpType).toBe(NUMBER);
  });
  it('selFromWhole without operator gets operator 1', () => {
    const r: any = { type: 'selFromWhole', selNum: 2 };
    migrateReq(r);
    expect(r.operator).toBe('1');
  });
  it('pointCompare gets cmpType point, points gets number; existing cmpType kept', () => {
    const a: any = { type: 'pointCompare' };
    const b: any = { type: 'points' };
    const c: any = { type: 'points', cmpType: POINT };
    migrateReq(a); migrateReq(b); migrateReq(c);
    expect([a.cmpType, b.cmpType, c.cmpType]).toEqual([POINT, NUMBER, POINT]);
  });
  it('"more" entries: id -> point, points -> number', () => {
    const r: any = { type: 'points', more: [{ type: 'id' }, { type: 'points' }] };
    migrateReq(r);
    expect(r.more.map((m: any) => m.cmpType)).toEqual([POINT, NUMBER]);
  });
});
