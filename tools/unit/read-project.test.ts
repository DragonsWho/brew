// @vitest-environment happy-dom
// Broken places in a project file are mended, files of other programs refused.
import { describe, expect, it } from 'vitest';
import { NotAProject, readProject } from '$core/store/format/read';

const card = (fields: object) => ({ rows: [{ id: 'r', title: 'Pets', objects: [{ id: 'c', title: '<b>Dog</b>', ...fields }] }] });

describe('format/read', () => {
  it('a price that is a word becomes 0 and is told; the file itself is left alone', () => {
    const raw = card({ scores: [{ id: 'p', value: 'Robotic' }, { id: 'p', value: '-3' }] }), before = JSON.stringify(raw);
    const { project, mended } = readProject(raw);
    expect(project.rows[0].objects[0].scores.map((s: any) => s.value)).toEqual([0, -3]);
    expect(mended).toEqual(['"Dog": value "Robotic" is not a number, now 0']);
    expect(JSON.stringify(raw)).toBe(before);
  });
  it('entries that are no requirements go, the others keep their order', () => {
    const { project, mended } = readProject(card({ requireds: [[{ reqId: 'x' }], { reqId: 'a' }, [{ reqId: 'y' }], { reqId: 'b' }] }));
    expect(project.rows[0].objects[0].requireds.map((r: any) => r.reqId)).toEqual(['a', 'b']);
    expect(mended).toHaveLength(2);
  });
  it('a number with a unit keeps its number, a size that is a word goes', () => {
    const { project } = readProject({ ...card({}), styling: { rowMargin: '12px', objectMargin: 'wide' } });
    expect(project.styling).toEqual({ rowMargin: 12 });
  });
  it('a file of another program is refused', () => {
    for (const raw of [null, [], {}, { rows: [{ uid: 1, perks: [] }] }, { objects: [] }]) expect(() => readProject(raw)).toThrow(NotAProject);
    expect(readProject({ rows: [] }).mended).toEqual([]);
  });
  it('a sound project is not changed', () => {
    const raw = card({ scores: [{ id: 'p', value: 5 }], own: { a: 1 } });
    expect(readProject(raw)).toEqual({ project: raw, mended: [] });
  });
});
