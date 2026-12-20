import { describe, expect, it } from 'vitest';
import { objectWidthToNum, widthToNum, fixedWidth } from '$core/store/layout/width';

// Choices-per-row classes: the editor's "Choices Per Row" values and their numeric meaning.
const CLASSES = ['col-12', 'col-sm-6', 'col-md-4', 'col-md-3', 'w-20', 'col-lg-2', 'w-14', 'w-12', 'w-11', 'w-10', 'w-9', 'col-xl-1'];

describe('layout/width', () => {
  it('objectWidthToNum: class -> choices per row', () => {
    expect(CLASSES.map(objectWidthToNum)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(objectWidthToNum('col-sm-5')).toBe(2);
    expect(objectWidthToNum('unknown')).toBe(1);
  });
  it('widthToNum is the share of a row and inverts objectWidthToNum for the per-row classes', () => {
    for (const c of CLASSES) expect(widthToNum(c) * objectWidthToNum(c)).toBeCloseTo(1, 12);
    expect(widthToNum('col-sm-7')).toBeCloseTo(7 / 12, 12);
    expect(widthToNum('nope')).toBe(1);
  });
  it('fixedWidth maps responsive classes to fixed ones and keeps others', () => {
    expect(fixedWidth('col-md-3')).toBe('col-3');
    expect(fixedWidth('col-sm-11')).toBe('col-11');
    expect(fixedWidth('w-20')).toBe('w-20');
    expect(fixedWidth('col-12')).toBe('col-12');
  });
});
