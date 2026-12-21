import { describe, expect, it } from 'vitest';
import { references, viewerFiles, withoutHostScripts } from '$lib/compat/viewer-files';

const BASE = 'https://g.test/a/game/';
const site: Record<string, string> = {
  'index.html': '<link href="./css/loading.css?v=1" rel=stylesheet><script src="js/core.js"></script><script src="https://cdn.test/x.js"></script><a href="../other/">x</a>',
  'js/core.js': `add('./js/app.abc123.js'); add("css/app.css"); x = "project.json"; y = "images/{0}.png"; z = 'js/gone.js'`,
  'js/app.abc123.js': 'const a = "icon.png"',
  'css/loading.css': 'a{b:url(../img/bg.png)}', 'css/app.css': '@font-face{src:url("../fonts/m.woff2?x=1")}',
  'img/bg.png': 'png', 'fonts/m.woff2': 'font',
};
const get = async (url: string) => { const t = site[url.slice(BASE.length)]; return t === undefined ? null : new Blob([t]); };

describe('files of a game\'s own viewer', () => {
  it('follows page, loader and styles inside the game folder only', async () => {
    expect([...(await viewerFiles(BASE, get)).keys()].sort()).toEqual(Object.keys(site).sort());
  });
  it('a missing script of the page is an error', async () => {
    await expect(viewerFiles(BASE, async (u) => (u.endsWith('core.js') ? null : get(u)))).rejects.toThrow('js/core.js');
  });
  it('drops scripts the host injects, keeps the others', () => {
    const own = '<script src="js/a.js"></script><script>go()</script>';
    expect(withoutHostScripts(`${own}<script>(function(){a.src='/cdn-cgi/challenge-platform/x.js'})()</script><script src="/cdn-cgi/b.js"></script>`)).toBe(own);
  });
  it('leaves project.json and other sites out', () => {
    expect(references('index.html', '<script src="//cdn.test/a.js"></script><link href="project.json">', BASE)).toEqual([]);
  });
});
