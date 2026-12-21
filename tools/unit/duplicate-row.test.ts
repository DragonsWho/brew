// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { app, choiceMap, groupMap, rowMap } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { duplicateRow } from '$core/store/editing/rows';

const req = (reqId: string, more = {}) => ({ required: true, type: 'id', reqId, requireds: [], orRequired: [], orRequireds: [], ...more });
const choice = (id: string, more = {}) => ({ id, title: id, text: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [], ...more });
const a = app as any;
const dup = (more = {}) => duplicateRow({ duplicateRowId: 'r1', duplicateRowPlace: 'r1', ...more } as any);

beforeEach(async () => {
  await initializeApp({
    version: '2.11.4', rows: [
      { id: 'r1', title: 'r1', requireds: [], objects: [
        choice('a', { isActive: true, groups: ['g'], requireds: [req('b/ON#2'), req('', { type: 'or', orRequired: [{ req: 'b' }] }), req('b', { requireds: [req('b')] })],
          activateOtherChoice: true, activateThisChoice: 'b/ON#3,c', duplicateRow: true, duplicateRowId: 'r1', duplicateRowPlace: 'r1',
          scores: [{ id: 'p', value: '1', requireds: [req('b')] }],
          addons: [{ id: 'x', title: 'x', text: '', requireds: [req('b')] }] }),
        choice('b'),
      ] },
      { id: 'r2', title: 'r2', requireds: [], objects: [choice('c')] },
    ],
    backpack: [{ id: 'bp', title: 'bp', isBackpack: true, requireds: [], objects: [choice('d')] }],
    groups: [{ id: 'g', name: 'g', elements: ['a'] }], pointTypes: [{ id: 'p', name: 'p', startingSum: 0 }],
  } as any);
});

describe('duplicateRow', () => {
  it('puts a fresh copy after the place row and indexes it', () => {
    dup();
    dup();
    expect(a.rows.map((r: any) => [r.id, r.index])).toEqual([['r1', 0], ['r1/D#2', 1], ['r1/D#1', 2], ['r2', 3]]);
    const copy = a.rows[2];
    expect(rowMap.get('r1/D#1')).toBe(copy);
    expect(choiceMap.get('a/D#1')).toEqual({ choice: copy.objects[0], row: copy });
    expect(copy.objects[0].isActive).toBe(false);
    expect(copy.objects[0].addons[0].parentId).toBe('a/D#1');
    expect(groupMap.get('g')!.elements).toEqual(['a', 'a/D#1', 'a/D#2']);
    expect(copy.objects[0].scores[0].idx).not.toBe(a.rows[0].objects[0].scores[0].idx);
  });

  it('points requirements and functions at the copies, nested requirements stay (known-issues #19)', () => {
    dup();
    const c = a.rows[1].objects[0];
    expect(c.requireds[0].reqId).toBe('b/D#1/ON#2');
    expect(c.requireds[1].orRequired[0].req).toBe('b/D#1');
    expect([c.requireds[2].reqId, c.requireds[2].requireds[0].reqId]).toEqual(['b/D#1', 'b']);
    expect([c.scores[0].requireds[0].reqId, c.addons[0].requireds[0].reqId]).toEqual(['b/D#1', 'b/D#1']);
    expect(c.activateThisChoice).toBe('b/D#1/ON#3,c/D#1,');
    expect([c.duplicateRowId, c.duplicateRowPlace]).toEqual(['r1/D#1', 'r1/D#1']);
  });

  it('keeps the original targets when the author asked for it', () => {
    dup({ dRowAddSufReq: true, dRowAddSufFunc: true });
    const c = a.rows[1].objects[0];
    expect([c.requireds[0].reqId, c.activateThisChoice]).toEqual(['b/ON#2', 'b/ON#3,c']);
  });

  it('copies into the backpack', () => {
    dup({ duplicateRowPlace: 'bp' });
    expect(a.backpack.map((r: any) => [r.id, r.index])).toEqual([['bp', 0], ['r1/D#1', 1]]);
    expect(choiceMap.get('b/D#1')!.row).toBe(a.backpack[1]);
  });
});
