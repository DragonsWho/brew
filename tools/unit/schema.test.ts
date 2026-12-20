import { describe, expect, it } from 'vitest';
import { removeNulls, getDataURL, isDataURL, AppSchema } from '$core/store/format/schema';

describe('format/schema', () => {
  it('removeNulls drops nulls and empty objects, recursively; keeps falsy scalars', () => {
    expect(removeNulls({ a: null, b: 0, c: false, d: '', e: { f: null }, g: [null, {}, 1, { h: null }] }))
      .toEqual({ b: 0, c: false, d: '', g: [1] });
    expect(removeNulls({ a: null })).toBeNull();
    expect(removeNulls([])).toEqual([]);
    expect(removeNulls('x')).toBe('x');
  });
  it('data URL helpers', () => {
    expect(isDataURL('data:image/png;base64,AAAA')).toBe(true);
    expect(isDataURL('https://example.com/a.png')).toBe(false);
    expect(getDataURL('data:image/png;base64,QUJD')).toBe('QUJD');
    expect(getDataURL('plain')).toBe('plain');
  });
  it('AppSchema keeps unknown fields (format first: nothing a project carries is dropped)', () => {
    const p = { rows: [{ id: 'r1', objects: [{ id: 'c1', myOwnField: 1 }], customRowKey: 'x' }], pointTypes: [], authorAddon: { a: 1 } };
    const r = AppSchema.safeParse(p);
    expect(r.success).toBe(true);
    if (r.success) {
      const out = r.data as any;
      expect(out.authorAddon).toEqual({ a: 1 });
      expect(out.rows[0].customRowKey).toBe('x');
      expect(out.rows[0].objects[0].myOwnField).toBe(1);
    }
  });
});
