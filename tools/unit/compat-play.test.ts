import { describe, expect, it } from 'vitest';
import { playPage } from '$lib/compat/play';

describe('page of an own-engine preview', () => {
  const project = { rows: [{ text: '</script><script>alert(1)</script>' }] };
  it('goes first into <head> and cannot be broken by texts of the project', () => {
    const out = playPage('<!DOCTYPE html><html><head lang="x"><script src="js/a.js"></script></head></html>', 'https://g.test/a"b&c/', project);
    expect(out.indexOf('<base href="https://g.test/a&quot;b&amp;c/">')).toBeGreaterThan(0);
    expect(out.indexOf('<base')).toBeLessThan(out.indexOf('js/a.js'));
    const json = out.match(/id="cafeicc-project">(.*?)<\/script>/)![1];
    expect(JSON.parse(json)).toEqual(project);
  });
  it('a page without <head>', () => {
    expect(playPage('<!doctype html><p>x', 'https://g.test/', {})).toMatch(/^<!doctype html><base .*<p>x$/s);
  });
});
