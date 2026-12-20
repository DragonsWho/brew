#!/usr/bin/env python3
"""Feature usage ranking: how many real games use each creator UI field.

Usage: python3 tools/uimap/usage.py [--games "/data/uploader3/CYOA Harvester/games"]
                                    [--out docs/feature-usage.md] [--max-mb 200]
Controls come from uimap.extract() (label -> project field). Corpus = every project.json under
--games (recursive); a copy under /optimized/ is skipped when the non-optimized file exists.
Dedup: identical bytes (sha1), then same set of row ids + choice ids -> keep the newest
"version" (ties: newest mtime). For each field: games with a non-default value (default = modal
value over the corpus, as in uimap.py), total instances, min/max version, split by era.
Output holds only field names, labels and counts. Stdlib only.
"""
import argparse, hashlib, json, os, re, sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import uimap  # noqa: E402

ERAS = ('<2.0', '2.0-2.5', '2.6-2.9', '2.10+')


def vtuple(v):
    nums = re.findall(r'\d+', str(v or ''))
    return tuple(int(x) for x in nums[:3]) if nums else ()


def era(vt):
    if not vt or vt[0] < 2:
        return ERAS[0]
    if vt[0] > 2 or (len(vt) > 1 and vt[1] >= 10):
        return ERAS[3]
    return ERAS[2] if len(vt) > 1 and vt[1] >= 6 else ERAS[1]


def load_corpus(root, max_mb):
    paths = []
    for dp, _, fs in os.walk(root):
        if 'project.json' in fs:
            paths.append(os.path.join(dp, 'project.json'))
    allset = set(paths)
    stats = Counter(found=len(paths))
    games, seen_hash = [], set()
    for p in sorted(paths):
        if '/optimized/' in p and p.replace('/optimized/', '/') in allset:
            stats['optimized_copy'] += 1
            continue
        try:
            if os.path.getsize(p) > max_mb * 2**20:
                stats['too_big'] += 1
                continue
            raw = open(p, 'rb').read()
        except OSError:
            stats['unreadable'] += 1
            continue
        h = hashlib.sha1(raw).hexdigest()
        if h in seen_hash:
            stats['same_hash'] += 1
            continue
        seen_hash.add(h)
        try:
            pj = json.loads(raw)
        except Exception:
            stats['malformed'] += 1
            continue
        if not isinstance(pj, dict) or not isinstance(pj.get('rows'), list):
            stats['not_icc'] += 1
            continue
        ids = frozenset(['r:' + str(r.get('id')) for r in pj['rows'] if isinstance(r, dict)] +
                        ['c:' + str(o.get('id')) for r in pj['rows'] if isinstance(r, dict)
                         for o in (r.get('objects') or []) if isinstance(o, dict)])
        vt = vtuple(pj.get('version'))
        games.append(dict(ids=ids, vt=vt, ver=str(pj.get('version') or ''), mtime=os.path.getmtime(p),
                          inst=uimap.instances(pj)))
        del raw, pj
    best = {}
    for g in games:
        k = g['ids'] if g['ids'] else id(g)
        if k in best:
            stats['near_dup'] += 1
            if (g['vt'], g['mtime']) <= (best[k]['vt'], best[k]['mtime']):
                continue
        best[k] = g
    return list(best.values()), stats


LIT = re.compile(r"^\s*(\w+):\s*(true|false|-?\d+(?:\.\d+)?|'(?:[^'\\]|\\.)*'|\"[^\"]*\"|\[\]|\{\})\s*,?\s*$")


def parse_literals(text):
    out = {}
    for line in text.splitlines():
        m = LIT.match(line)
        if m:
            k, v = m.groups()
            if v in ('true', 'false'):
                v = v == 'true'
            elif v[0] in '\'"':
                v = v[1:-1].replace("\\'", "'")
            elif v == '[]':
                v = []
            elif v == '{}':
                v = {}
            else:
                v = float(v) if '.' in v else int(v)
            out.setdefault(k, v)
    return out


def block(text, start_re):
    m = re.search(start_re, text)
    if not m:
        return ''
    e = re.search(r'^\}', text[m.end():], re.M)
    return text[m.end():m.end() + (e.start() if e else len(text))]


def load_defaults(root):
    st = os.path.join(root, 'ICCPlus/src/lib/store/state')
    sty = parse_literals(open(os.path.join(st, 'styling-defaults.ts'), encoding='utf-8').read())
    app = parse_literals(block(open(os.path.join(st, 'app.svelte.ts'), encoding='utf-8').read(),
                               r'export const defaultApp\b[^=]*=\s*\{'))
    t = open(os.path.join(root, 'ICCPlus/src/lib/creator/Features/AppTemplates.svelte'), encoding='utf-8').read()
    m = re.search(r'styleTemplates\s*=\s*\[\{(.*?)\}\];', t, re.S)
    tpls = [parse_literals(c) for c in re.split(r'\}\s*,\s*\{', m.group(1))] if m else []
    return sty, app, tpls


def norm(v):
    if isinstance(v, bool) or v is None:
        return v
    if isinstance(v, (int, float)):
        return float(v)
    if isinstance(v, str):
        try:
            return float(v)
        except ValueError:
            return v.strip().upper()
    return json.dumps(v, sort_keys=True, default=str)[:300]


def table_of(f):
    own, *rest = f.split('.')
    return 'B' if own == 'styling' or (own == 'data' and rest[0].startswith('private')) else 'A'


def count(fields, games, sty, appd, tpls):
    key = lambda v: json.dumps(v, sort_keys=True, default=str)[:300]
    res = {}
    for f in fields:
        own, *rest = f.split('.')
        leaf = rest[-1]
        decl = sty if own == 'styling' else appd if own == 'app' else None
        src, dflt, tvals = 'unset', None, set()
        if decl is not None:
            if leaf in decl:
                src, dflt = 'declared', norm(decl[leaf])
            else:
                src = 'modal'
                mc = Counter(key(uimap.get(o, rest)) for g in games for o in g['inst'].get(own, [])).most_common(1)
                dflt = mc[0][0] if mc else None
        if own == 'styling':
            tvals = {norm(t[leaf]) for t in tpls if leaf in t}
        ng, ni, vts, eras, ntpl = 0, 0, [], Counter(), 0
        for g in games:
            n = tp = 0
            for o in g['inst'].get(own, []):
                v = uimap.get(o, rest)
                if v in uimap.UNSET or v == [] or v == {}:
                    continue
                if src == 'declared' and norm(v) == dflt or src == 'modal' and key(v) == dflt:
                    continue
                if norm(v) in tvals:
                    tp += 1
                    continue
                n += 1
            if tp and not n:
                ntpl += 1
            if n:
                ng += 1; ni += n; eras[era(g['vt'])] += 1
                if g['vt']:
                    vts.append((g['vt'], g['ver']))
        res[f] = dict(games=ng, inst=ni, vmin=min(vts)[1] if vts else '', vmax=max(vts)[1] if vts else '',
                      eras=eras, src=src, tpl=ntpl, g2=ng - eras[ERAS[0]])
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--games', default='/data/uploader3/CYOA Harvester/games')
    ap.add_argument('--out', default=os.path.join(uimap.ROOT, 'docs/feature-usage.md'))
    ap.add_argument('--max-mb', type=float, default=200)
    a = ap.parse_args()
    rows = uimap.extract(os.path.join(uimap.ROOT, 'ICCPlus/src/lib/creator'))
    where = defaultdict(list)
    for r in rows:
        if r['field'].startswith('~'):
            continue
        w = ' › '.join(x for x in (os.path.splitext(os.path.basename(r['file']))[0], r['section'],
                                   r['label']) if x)
        if w not in where[r['field']]:
            where[r['field']].append(w)
    games, st = load_corpus(a.games, a.max_mb)
    eracount = Counter(era(g['vt']) for g in games)
    sty, appd, tpls = load_defaults(uimap.ROOT)
    res = count(sorted(where), games, sty, appd, tpls)
    N = len(games)
    N2 = N - eracount[ERAS[0]]
    order = sorted(res, key=lambda f: (-res[f]['g2'], -res[f]['games'], -res[f]['inst'], f))
    fb = [f for f in order if res[f]['src'] == 'modal']
    esc = lambda s: s.replace('|', '\\|')
    L = ['# Feature usage across the catalog (generated)', '',
         'Generated by `tools/uimap/usage.py` – do not edit by hand.', '',
         '## Corpus', '',
         f"- project.json files found: {st['found']}; skipped optimized copies: {st['optimized_copy']}; "
         f"too big (>{a.max_mb:g} MB): {st['too_big']}; malformed JSON: {st['malformed']}; "
         f"not an ICC project: {st['not_icc']}; unreadable: {st['unreadable']}.",
         f"- Dedup: identical files (sha1) removed: {st['same_hash']}; near-duplicates removed: "
         f"{st['near_dup']} (same set of row ids + choice ids = same game, the newest `version` is kept, "
         'ties broken by file mtime).',
         f'- **Games after dedup: {N}.** By era: ' + ', '.join(f'{e}: {eracount[e]}' for e in ERAS) +
         ' (`<2.0` includes files without `version`).', '',
         '## Method', '',
         '- Fields = controls bound in `ICCPlus/src/lib/creator/**/*.svelte` (`uimap.extract`), one row per field.',
         f'- Defaults are the real ones from the source: `defaultApp` (app.svelte.ts) and the styling objects in',
         f'  styling-defaults.ts ({len(sty)} styling keys, {len(appd)} app keys parsed). Fields of Choice / Row / Addon /',
         '  score / requirement / ... have no declared default: missing / false / empty / 0 = unset.',
         f'  Fields not found in the declared defaults fall back to the modal value over the corpus ({len(fb)} fields,',
         '  marked `*` in the tables).',
         f'- Style templates (Features › Style Template, {len(tpls)} templates parsed) overwrite styling: a styling',
         '  value equal to the same key of any template is not counted as used; column `tpl` = games where the',
         '  field only holds template values.',
         '- A game uses a field when at least one owner object holds a value that is not unset, not the default',
         '  and (styling) not a template value. `instances` = such owner objects summed over all games.',
         f'- Ranked by `2.x` = games with version >= 2.0 (of {N2}); `pre-2.0` (of {eracount[ERAS[0]]}, includes files',
         '  without `version`) is its own column, those projects mostly lack these fields.',
         '  `versions` = min–max `version` of the games using it; era split: ' + ' / '.join(ERAS) + '.', '',
         '## Caveats', '',
         '- New fields look unused because they are new, not unwanted – see plan 4.1 (field → version it',
         '  appeared in) before judging anything added in 2.10+.',
         '- Old (<2.0) projects use other field names for some options; a field missing there is not a choice.',
         '- Controls wired only by `onchange` or by code are not listed (same limits as `docs/map-ui.md`).',
         '  Near-dup grouping misses games whose ids were regenerated.',
         '- Identity fields (ids, titles, text) are "always used" by construction. Row/choice fields',
         '  that are always written with a value and have no declared default (template, objectWidth,',
         '  button fields) also top table A by construction; their real default is the creator setting',
         '  `app.default*` (Features › Defaults) – not modelled yet. Read table A from about rank 13.', '']
    hdr = '| rank | field | where (dialog › section › label) | 2.x | % 2.x | pre-2.0 | instances | versions | era split |'
    for tab, title in (('A', 'A. Behaviour fields'), ('B', 'B. Styling fields')):
        fl = [f for f in order if table_of(f) == tab]
        L += [f'## {title} ({len(fl)})', '', hdr + (' tpl |' if tab == 'B' else ''),
              '|---' * (10 if tab == 'B' else 9) + '|']
        for i, f in enumerate(fl, 1):
            r = res[f]
            pct = f"{100 * r['g2'] / N2:.1f}" if N2 else '0'
            ver = f"{r['vmin']}–{r['vmax']}" if r['vmin'] else ''
            mark = '*' if r['src'] == 'modal' else ''
            L.append(f"| {i} | `{f}`{mark} | {esc('<br>'.join(where[f]))} | {r['g2']} | {pct} | "
                     f"{r['eras'][ERAS[0]]} | {r['inst']} | {esc(ver)} | "
                     f"{' / '.join(str(r['eras'][e]) for e in ERAS)} |" + (f" {r['tpl']} |" if tab == 'B' else ''))
        L.append('')
    A = [f for f in order if table_of(f) == 'A']
    one = [f for f in A if res[f]['games'] == 1]
    zero = [f for f in A if res[f]['games'] == 0]
    L += [f'## Table A: used by exactly 1 game ({len(one)})', '',
          'Hypothesis worth checking: made for one author\'s game. Version = that game\'s `version`.', '']
    L += [f"- `{f}` – {res[f]['vmax'] or 'no version'}, {res[f]['inst']} instances – {esc(where[f][0])}" for f in one]
    L += ['', f'## Table A: used by 0 games ({len(zero)})', '']
    L += [f"- `{f}` – {esc(where[f][0])}" for f in zero]
    open(a.out, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print(f"{st['found']} files -> {N} games; {len(res)} fields; 1-game {len(one)}, 0-game {len(zero)} -> {a.out}")
    print(dict(st), 'templates', len(tpls), 'sty', len(sty), 'app', len(appd))
    print('fallback:', ' '.join(fb))
    for f in A[:20]:
        print(f, res[f]['g2'], res[f]['eras'][ERAS[0]])


if __name__ == '__main__':
    main()
