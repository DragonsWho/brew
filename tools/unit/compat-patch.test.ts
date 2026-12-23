import { describe, expect, it } from 'vitest';
import { patchProject as patch, same } from '$lib/compat/patch';

// raw: an old file; base: the same after loading (new defaults, id lists, migrated requirement).
const raw = () => ({
  version: '2.7.6', customKey: { kept: 1 },
  pointTypes: [{ id: 'p1', name: 'Gold', startingSum: '10' }],
  rows: [
    { id: 'r1', title: 'One', groups: [{ id: 'g1' }], objects: [
      { id: 'a', title: 'A', isActive: 0, requireds: [{ type: 'selFromRows', required: true, selNum: 2, reqPoints: 0 }], scores: [{ idx: 's1', value: 5 }] },
      { id: 'b', title: 'B', requireds: [{ type: 'id', reqId: 'a' }, { type: 'id', reqId: 'c' }] },
      { id: 'c', title: 'C' },
    ] },
    { id: 'r2', title: 'Two', objects: [] },
  ],
});
const loaded = () => {
  const p: any = structuredClone(raw());
  p.viewerConfig = { title: 'x' };
  p.pointTypes[0].startingSum = 10;
  p.rows[0].groups = ['g1'];
  for (const r of p.rows) for (const c of r.objects) { c.addonJustify = 'start'; c.isActive = false; c.requireds ??= []; }
  Object.assign(p.rows[0].objects[0].requireds[0], { reqPoints: 2, operator: '2', cmpType: 0 });
  return p;
};
const edit = (fn: (p: any) => void) => { const cur = loaded(); fn(cur); return patch(raw(), loaded(), cur); };
const want = (fn: (p: any) => void) => { const r: any = raw(); fn(r); return r; };

describe('compatibility save', () => {
  it('no edits: the original file, whatever loading and playing changed', () => {
    expect(edit(() => {})).toEqual(raw());
    expect(edit((p) => { p.rows[0].objects[0].isActive = true; p.rows[0].currentChoices = 1; p.activated = ['a']; p.version = '2.11.4'; })).toEqual(raw());
  });
  it('a changed field changes only itself', () => {
    expect(edit((p) => { p.rows[0].objects[1].title = 'New'; })).toEqual(want((p) => { p.rows[0].objects[1].title = 'New'; }));
    expect(edit((p) => { p.rows[0].objects[0].scores[0].value = 7; })).toEqual(want((p) => { p.rows[0].objects[0].scores[0].value = 7; }));
    expect(edit((p) => { delete p.rows[0].objects[2].title; })).toEqual(want((p) => { delete p.rows[0].objects[2].title; }));
  });
  it('an edited requirement gets the edited fields', () => {
    const r = edit((p) => { Object.assign(p.rows[0].objects[0].requireds[0], { reqPoints: 3, selNum: 3, operator: '2' }); });
    expect(r.rows[0].objects[0].requireds[0]).toEqual({ type: 'selFromRows', required: true, selNum: 3, reqPoints: 3 });
  });
  it('move, delete, insert: the other elements stay original', () => {
    expect(edit((p) => { const o = p.rows[0].objects; o.push(o.shift()); }).rows[0].objects).toEqual(want((p) => { const o = p.rows[0].objects; o.push(o.shift()); }).rows[0].objects);
    expect(edit((p) => { p.rows[0].objects.splice(1, 1); })).toEqual(want((p) => { p.rows[0].objects.splice(1, 1); }));
    const x = { id: 'n', title: 'N', addonJustify: 'start' };
    expect(edit((p) => { p.rows[0].objects.splice(1, 0, x); })).toEqual(want((p) => { p.rows[0].objects.splice(1, 0, x); }));
    expect(edit((p) => { p.rows.reverse(); })).toEqual(want((p) => { p.rows.reverse(); }));
  });
  it('a choice moved to another row keeps its original data', () => {
    const r = edit((p) => { p.rows[1].objects.push(...p.rows[0].objects.splice(0, 1)); });
    expect(r.rows[0].objects).toEqual(raw().rows[0].objects.slice(1));
    expect(r.rows[1].objects[0]).toEqual(raw().rows[0].objects[0]);
  });
  it('requirements without ids: removing one keeps the other', () => {
    expect(edit((p) => { p.rows[0].objects[1].requireds.shift(); })).toEqual(want((p) => { p.rows[0].objects[1].requireds.shift(); }));
  });
  it('points spent in play are not an edit, a new start value is', () => {
    const start = (p: any) => { p.pointTypes[0].initValue = 10; };
    const b = loaded(), c = loaded(); start(b); start(c);
    c.pointTypes[0].startingSum = 3;
    expect(patch(raw(), b, c)).toEqual(raw());
    c.pointTypes[0].initValue = 20;
    expect(patch(raw(), b, c).pointTypes[0]).toMatchObject({ startingSum: 20, initValue: 20 });
  });
  it('an id the loader renamed is kept in step with new references', () => {
    const r: any = raw(); r.rows[0].objects[2].id = 'b';
    const load = () => { const p = structuredClone(r); p.rows[0].objects[2].id = 'zz'; return p; };
    const c = load(); c.rows[0].title = 'T';
    expect(patch(r, load(), c).rows[0].objects[2].id).toBe('b');
    c.rows[0].objects[0].requireds.push({ type: 'id', reqId: 'zz' });
    expect(patch(r, load(), c).rows[0].objects[2].id).toBe('zz');
  });
  it('old {id} lists keep their shape', () => {
    expect(edit((p) => { p.rows[0].groups.push('g2'); }).rows[0].groups).toEqual([{ id: 'g1' }, { id: 'g2' }]);
  });
  it('names play and the author share: the author\'s are kept, play\'s left out', () => {
    const more = { discountShow: false, discountBeforeText: 'Now', numMultipleTimesMinus: 0, initMultipleTimesMinus: 0, numMultipleTimesPluss: 3, showAllAddons: true };
    const r: any = raw(); Object.assign(r.rows[0].objects[0], more);
    const load = () => { const p = loaded(); Object.assign(p.rows[0].objects[0], more); return p; };
    const save = (fn: (c: any, p: any) => void) => { const c = load(); fn(c.rows[0].objects[0], c); return patch(r, load(), c); };
    expect(save((c) => { Object.assign(c, { discountShow: true, discountBeforeText: 'Sale', showAllAddons: false }); }).rows[0].objects[0]).toEqual({ ...r.rows[0].objects[0], discountShow: true, discountBeforeText: 'Sale', showAllAddons: false });
    expect(save((c) => { delete c.discountShow; }).rows[0].objects[0]).not.toHaveProperty('discountShow');
    expect(save((c) => { c.numMultipleTimesMinus = c.initMultipleTimesMinus = 2; }).rows[0].objects[0]).toMatchObject({ numMultipleTimesMinus: 2, initMultipleTimesMinus: 2 });
    // A play-through: a discount on a price, uses added by another card, a card that shows all addons.
    expect(save((c, p) => {
      Object.assign(c, { numMultipleTimesMinus: 1, numMultipleTimesPluss: 2, forcedActivated: true, isActive: true, startingSumAtSet: [{ value: 1, calcVal: 2 }] });
      Object.assign(c.scores[0], { discountIsOn: true, discountShow: true, discountBeforeText: 'Sale', discountedFrom: ['b'], tmpDisScore: 2, discountNum: 1, isChangeDiscount: true });
      Object.assign(p, { showAllAddons: 1, btnBackpackIsOn: 1 });
    })).toEqual(r);
  });
  it('a rolled price is not an edit, new limits are', () => {
    const dice = { isRandom: true, minValue: 1, maxValue: 6, value: 1 };
    const r: any = raw(); Object.assign(r.rows[0].objects[0].scores[0], dice);
    const load = () => { const p = loaded(); Object.assign(p.rows[0].objects[0].scores[0], dice); return p; };
    const c = load(); Object.assign(c.rows[0].objects[0].scores[0], { value: 5, setValue: true });
    expect(patch(r, load(), c)).toEqual(r);
    c.rows[0].objects[0].scores[0].maxValue = 20;
    expect(patch(r, load(), c).rows[0].objects[0].scores[0]).toEqual({ idx: 's1', ...dice, maxValue: 20 });
  });
  it('same() ignores play state', () => {
    expect(same({ id: 1, isActive: true }, { id: 1 })).toBe(true);
    expect(same({ id: 1, x: undefined }, { id: 1 })).toBe(true);
    expect(same([1, 2], [2, 1])).toBe(false);
  });
});
