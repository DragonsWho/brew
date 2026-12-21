// @vitest-environment happy-dom
// The store reads window at import time (plan 2.4 removes that); until then these tests need a DOM.
import { describe, expect, it } from 'vitest';
import { migrateReq, writeLegacyReqs } from '$core/store/format/migrate';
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
  it('missing old fields mean "at least 1", as in the old viewers', () => {
    const r: any = { type: 'selFromWhole', selNum: 2 };
    const e: any = { type: 'selFromWhole', reqPoints: 0 };
    migrateReq(r); migrateReq(e);
    expect([r.reqPoints, r.operator]).toEqual([2, '2']);
    expect([e.reqPoints, e.operator]).toEqual([1, '2']);
  });
  it('2.11 and newer is left alone', () => {
    const r: any = { type: 'selFromRows', selNum: 1, selFromOperators: '1', reqPoints: 5, operator: '4', cmpType: NUMBER };
    migrateReq(r, '2.11.0');
    expect([r.reqPoints, r.operator]).toEqual([5, '4']);
  });
  // The condition of a 2.10.17 viewer (Viewer app.vey7vU3c.js, case "selFromRows").
  const old = (r: any, t: number) => {
    const o = r.selNum ?? 1;
    switch (r.selFromOperators ?? '1') {
      case '1': return !(o > t || (o === 0 && t > 0));
      case '2': return t === o;
      case '3': return !(o < t || (o === 0 && t > 0));
      case '4': return t !== o;
    }
    return false;
  };
  const now = (r: any, t: number) => ({ '1': t > r.reqPoints, '2': t >= r.reqPoints, '3': t === r.reqPoints, '4': t <= r.reqPoints, '5': t < r.reqPoints, '6': t !== r.reqPoints } as any)[r.operator];
  const counts = [0, 1, 2, 3, 4, 5];
  it('every old condition means the same after migration', () => {
    for (const op of ['1', '2', '3', '4', undefined]) for (const n of [0, 1, 3]) {
      const r: any = { required: true, type: 'selFromRows', selNum: n, selFromOperators: op };
      const m = structuredClone(r);
      migrateReq(m);
      expect(counts.map((t) => now(m, t)), `op ${op} n ${n}`).toEqual(counts.map((t) => old(r, t)));
    }
  });
  it('every new number condition written back means the same in an old viewer', () => {
    for (const op of ['1', '2', '3', '4', '5', '6']) for (const n of [-1, 0, 1, 3]) {
      const r: any = { required: true, type: 'selFromGroups', cmpType: NUMBER, reqPoints: n, operator: op, more: [], selNum: 1, selFromOperators: '1' };
      writeLegacyReqs({ rows: [{ requireds: [{ type: 'or', required: true, orRequireds: [r] }] }] });
      expect(counts.map((t) => old(r, t)), `op ${op} n ${n}`).toEqual(counts.map((t) => now(r, t)));
    }
  });
  it('comparisons an old viewer cannot do keep their old fields', () => {
    const r: any = { required: true, type: 'selFromRows', cmpType: POINT, reqPoints: 9, operator: '2', selNum: 1, selFromOperators: '1' };
    writeLegacyReqs(r);
    expect([r.selNum, r.selFromOperators]).toEqual([1, '1']);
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
