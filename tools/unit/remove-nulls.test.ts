// Characterisation of removeNulls (core/store/format/schema.ts), used when saving a project.
import { describe, expect, it } from 'vitest';
import { removeNulls } from '$core/store/format/schema';

describe('removeNulls', () => {
    it('drops null keys and objects that end up empty, recursively', () => {
        expect(removeNulls({ a: 1, b: null, c: { d: null }, e: { f: { g: null } } })).toEqual({ a: 1 });
    });
    it('keeps falsy non-null values and empty arrays', () => {
        expect(removeNulls({ z: 0, s: '', f: false, arr: [] })).toEqual({ z: 0, s: '', f: false, arr: [] });
    });
    it('arrays: null items, empty objects AND empty arrays are removed (but empty arrays under a key stay)', () => {
        expect(removeNulls([1, null, {}, { a: null }, { b: 2 }, []])).toEqual([1, { b: 2 }]);
    });
    it('an object with nothing left becomes null (also at top level)', () => {
        expect(removeNulls({})).toBeNull();
        expect(removeNulls({ a: null })).toBeNull();
    });
    it('undefined values are kept as keys (JSON.stringify drops them later)', () => {
        expect(Object.keys(removeNulls({ a: undefined, b: 1 }))).toEqual(['a', 'b']);
    });
});
