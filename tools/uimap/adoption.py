#!/usr/bin/env python3
"""Feature adoption over versions: for each creator UI field, the share of games that could use it
(game version >= the first upstream release that knows the field) and actually do.

Usage: python3 tools/uimap/adoption.py [--games "/data/uploader3/CYOA Harvester/games"]
       [--fieldver /data/uploader3/icc-fork/.difftest/fieldver/result.json] [--out docs/feature-adoption.md]
Inputs: usage.py (corpus, dedup, defaults, "used" rule) and fieldver result.json (first release per field
from the built bundles). Nothing is downloaded. Output holds only field names, labels, versions, counts.
"""
import argparse, json, os, sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import uimap  # noqa: E402
import usage  # noqa: E402

CORE, COMMON, NICHE = 0.50, 0.10, 0.01   # adoption thresholds
MIN_ELIGIBLE = 20                        # fewer eligible games -> "too new to judge"
HIT = 0.10                               # a field "hits" when adoption >= this
EARLY_MINORS = 2                         # "early" = R's minor and the next one
CLASSES = ('core', 'common', 'niche', 'single-game', 'never used', 'too new to judge')


def users(f, games, sty, appd, tpls):
    """Per-game copy of usage.count(): list of games that use field f (same rule)."""
    key = lambda v: json.dumps(v, sort_keys=True, default=str)[:300]
    own, *rest = f.split('.')
    leaf = rest[-1]
    decl = sty if own == 'styling' else appd if own == 'app' else None
    src, dflt = 'unset', None
    if decl is not None:
        if leaf in decl:
            src, dflt = 'declared', usage.norm(decl[leaf])
        else:
            src = 'modal'
            mc = Counter(key(uimap.get(o, rest)) for g in games for o in g['inst'].get(own, [])).most_common(1)
            dflt = mc[0][0] if mc else None
    tvals = {usage.norm(t[leaf]) for t in tpls if leaf in t} if own == 'styling' else set()
    out = []
    for g in games:
        for o in g['inst'].get(own, []):
            v = uimap.get(o, rest)
            if v in uimap.UNSET or v == [] or v == {}:
                continue
            if src == 'declared' and usage.norm(v) == dflt or src == 'modal' and key(v) == dflt:
                continue
            if usage.norm(v) in tvals:
                continue
            out.append(g)
            break
    return out


def first_release(rows):
    by = defaultdict(list)
    for r in rows:
        if r.get('first'):
            by[r['field']].append(usage.vtuple(r['first']))
    return {k: min(v) for k, v in by.items()}


def vs(vt):
    return '.'.join(map(str, vt)) if vt else '?'


def classify(n_el, n_use):
    if n_el < MIN_ELIGIBLE:
        return 'too new to judge'
    if n_use == 0:
        return 'never used'
    if n_use == 1:
        return 'single-game'
    a = n_use / n_el
    return 'core' if a >= CORE else 'common' if a >= COMMON else 'niche'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--games', default='/data/uploader3/CYOA Harvester/games')
    ap.add_argument('--fieldver', default='/data/uploader3/icc-fork/.difftest/fieldver/result.json')
    ap.add_argument('--out', default=os.path.join(uimap.ROOT, 'docs/feature-adoption.md'))
    ap.add_argument('--max-mb', type=float, default=200)
    a = ap.parse_args()
    fr = first_release(json.load(open(a.fieldver))['rows'])
    where = defaultdict(list)
    for r in uimap.extract(os.path.join(uimap.ROOT, 'ICCPlus/src/lib/creator')):
        if r['field'].startswith('~'):
            continue
        w = ' › '.join(x for x in (os.path.splitext(os.path.basename(r['file']))[0], r['section'], r['label']) if x)
        if w not in where[r['field']]:
            where[r['field']].append(w)
    games, _ = usage.load_corpus(a.games, a.max_mb)
    g2 = [g for g in games if g['vt'] and g['vt'][0] >= 2]
    sty, appd, tpls = usage.load_defaults(uimap.ROOT)
    res, undated, early_pairs, early_games = {}, [], 0, set()
    for f in sorted(where):
        segs = [fr[x] for x in f.split('.')[1:] if x in fr]
        R = max(segs) if segs else None          # newest dated path segment (container beats generic leaf)
        if not R:
            undated.append(f)
            continue
        u = [g for g in users(f, g2, sty, appd, tpls)]
        el = [g for g in g2 if g['vt'] >= R]
        pre = [g for g in u if g['vt'] < R]          # stamped older than the field: counted anyway
        early_pairs += len(pre)
        early_games.update(id(g) for g in pre)
        uid = {id(g) for g in u} | {id(g) for g in el}
        n_el = len(uid)                               # eligible = version >= R, plus early users
        lim = (R[0], (R[1] if len(R) > 1 else 0) + EARLY_MINORS)
        ear = [g for g in g2 if id(g) in uid and g['vt'][:2] < lim]
        lat = [g for g in g2 if id(g) in uid and g['vt'][:2] >= lim]
        su = {id(g) for g in u}
        ue, ul = sum(id(g) in su for g in ear), sum(id(g) in su for g in lat)
        res[f] = dict(R=R, el=n_el, use=len(u), pre=len(pre), ear=(ue, len(ear)), lat=(ul, len(lat)),
                      cls=classify(n_el, len(u)), ver=u[0]['ver'] if len(u) == 1 else '',
                      tab=usage.table_of(f))
    pct = lambda n, d: f'{100 * n / d:.0f}%' if d else '-'
    esc = lambda s: s.replace('|', '\\|')
    A = {f: r for f, r in res.items() if r['tab'] == 'A'}
    B = {f: r for f, r in res.items() if r['tab'] == 'B'}
    L = ['# Feature adoption over versions (generated)', '',
         'Generated by `tools/uimap/adoption.py` – do not edit by hand. Regenerate:',
         '`python3 tools/uimap/adoption.py` (needs the game corpus and fieldver `result.json`; downloads nothing).', '',
         '## Method', '',
         f'- Corpus and the "game uses a field" rule come from `usage.py` (same dedup, defaults, templates); only',
         f'  2.x games count ({len(g2)} of {len(games)}).',
         '- R = first upstream release whose bundle knows the field (`tools/fieldver`, earliest over owners with',
         '  the same name; for a nested path the newest of its dated segments, so `viewerConfig.title` dates by',
         '  `viewerConfig`). Eligible games = 2.x games with `version` >= R, plus any game that uses the field',
         '  while stamped older (see caveats). Adoption = users / eligible.',
         f'- Early vs late: early = games in R\'s minor and the next {EARLY_MINORS - 1} (e.g. R=2.8 -> 2.8, 2.9), late = newer.',
         f'- Classes: core >= {CORE:.0%}, common {COMMON:.0%}–{CORE:.0%}, niche < {COMMON:.0%} (>= 2 games), single-game =',
         f'  exactly 1 user, never used = 0 users, too new to judge = < {MIN_ELIGIBLE} eligible games (checked first).',
         f'- Hit = adoption >= {HIT:.0%}.', '',
         '## Caveats', '',
         f'- Stamp anomaly: {early_pairs} (field, game) pairs over {len(early_games)} games use a field while the',
         '  game `version` is older than R (the ~60 games stamped 2.8.x, see "Open question" in',
         '  `docs/format-versions.md`). They are counted as eligible users, not hidden.',
         '  Most of those games only carry the default values (written by the save code), which the usage rule',
         '  does not count, so few pairs remain.',
         *([f'- {len(undated)} UI fields have no bundle date (not in result.json by leaf name) and are left out: ' +
         ', '.join(f'`{f}`' for f in undated) + '.'] if undated else []),
         '- The corpus is what our catalog hosts, not all ICC games; 2.10+ is thin, so late adoption of recent',
         '  fields rests on few games. Fields always written by construction (ids, row/choice layout) look "core".',
         '- Leaf-name matching can merge two different fields with the same name on different owners.', '']
    # hit rate per release
    rel = defaultdict(lambda: [0, 0, 0, 0])
    for r in A.values():
        k = vs(r['R'][:2])
        rel[k][0] += 1
        if r['cls'] == 'too new to judge':
            rel[k][3] += 1
        elif r['use'] / r['el'] >= HIT:
            rel[k][1] += 1
        elif r['use'] == 0:
            rel[k][2] += 1
    L += ['## Per-release hit rate (table A, grouped by minor)', '',
          '| release | fields introduced | hit (>= 10%) | hit rate | never used | too new |', '|---|---|---|---|---|---|']
    tot = [0, 0, 0, 0]
    for k in sorted(rel, key=usage.vtuple):
        n, h, z, t = rel[k]
        tot = [x + y for x, y in zip(tot, rel[k])]
        L.append(f'| {k} | {n} | {h} | {pct(h, n - t)} | {z} | {t} |')
    L += [f'| all | {tot[0]} | {tot[1]} | {pct(tot[1], tot[0] - tot[3])} | {tot[2]} | {tot[3]} |', '',
          'Hit rate excludes "too new" fields from the denominator.', '']
    sizes = Counter(r['cls'] for r in A.values())
    L += ['## Class sizes (table A)', '', ', '.join(f'{c}: {sizes[c]}' for c in CLASSES) + '.', '']
    hdr = '| field | where (dialog › section › label) | R | eligible | users | adoption | early | late | stamped < R |'
    for c in CLASSES:
        fl = sorted((f for f in A if A[f]['cls'] == c), key=lambda f: (-A[f]['use'] / max(A[f]['el'], 1), f))
        L += [f'## A: {c} ({len(fl)})', '', hdr, '|---' * 9 + '|']
        for f in fl:
            r = A[f]
            L.append(f"| `{f}` | {esc('<br>'.join(where[f]))} | {vs(r['R'])} | {r['el']} | {r['use']} | "
                     f"{pct(r['use'], r['el'])} | {r['ear'][0]}/{r['ear'][1]} | {r['lat'][0]}/{r['lat'][1]} | {r['pre']} |")
        L.append('')
    one = sorted((f for f in A if A[f]['cls'] == 'single-game'), key=lambda f: (A[f]['R'], f))
    zero = sorted((f for f in A if A[f]['cls'] == 'never used'), key=lambda f: (A[f]['R'], f))
    L += ['## A: single-game list (R, version of the one game)', '']
    L += [f"- `{f}` – R {vs(A[f]['R'])}, game {A[f]['ver'] or '?'} – {esc(where[f][0])}" for f in one]
    L += ['', '## A: never used list (R)', '']
    L += [f"- `{f}` – R {vs(A[f]['R'])}, {A[f]['el']} eligible – {esc(where[f][0])}" for f in zero]
    bs = Counter(r['cls'] for r in B.values())
    L += ['', f'## B. Styling fields ({len(B)}): class sizes', '', ', '.join(f'{c}: {bs[c]}' for c in CLASSES) + '.', '',
          '| field | R | eligible | users | adoption | class |', '|---|---|---|---|---|---|']
    for f in sorted(B, key=lambda f: (-B[f]['use'] / max(B[f]['el'], 1), f)):
        r = B[f]
        L.append(f"| `{f}` | {vs(r['R'])} | {r['el']} | {r['use']} | {pct(r['use'], r['el'])} | {r['cls']} |")
    open(a.out, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print('A', dict(sizes), 'B', dict(bs), 'undated', len(undated), 'early pairs', early_pairs, len(early_games))
    for k in sorted(rel, key=usage.vtuple):
        print(k, rel[k])


if __name__ == '__main__':
    main()
