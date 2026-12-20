#!/usr/bin/env python3
"""Map of creator UI controls -> project.json fields, with corpus usage.

Usage: python3 tools/uimap/uimap.py [--corpus .difftest/corpus.json] [--out docs/map-ui-fields.md]
Scans ICCPlus/src/lib/creator/**/*.svelte for bound controls (Textfield, Checkbox, Select, ...),
reads the field each one edits and its visible label, then counts in how many corpus projects
(ICC+ 2.x, local only) that field holds a non-default value. "Default" = the most common value
of the field across the corpus (missing / false / '' / 0 also count as unset).
Output has no game data: only field names and counts. Stdlib only.
"""
import argparse, json, os, re
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def main_root():
    """Main worktree root: .difftest/ is shared there by all worktrees."""
    import subprocess
    try:
        common = subprocess.check_output(['git', 'rev-parse', '--path-format=absolute', '--git-common-dir'],
                                         cwd=ROOT, text=True).strip()
        return os.path.dirname(common)
    except Exception:
        return ROOT
CTRL = ('Textfield|Checkbox|Select|Switch|Slider|Tiptap|ColorPicker|CustomChipInput|Autocomplete|'
        'CustomAutocomplete|Radio|SegmentedButton|PictureInput')
OWNERS = ('app|choice|row|addon|score|point|currentPoint|data|styling|required|req|group|word|'
          'variable|sfx')
UNSET = (None, False, '', 0, '0')


def tag_end(s, i):
    """Index of the '>' closing a Svelte tag opened before i (skips {...} and quotes)."""
    depth, quote, j = 0, None, i
    while j < len(s):
        c = s[j]
        if quote:
            if c == quote:
                quote = None
        elif c in '"\'`':
            quote = c
        elif c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
        elif c == '>' and depth == 0 and s[j - 1] != '=':
            return j
        j += 1
    return j


def extract(creator_dir):
    rows = []
    for dp, _, fs in os.walk(creator_dir):
        for f in sorted(fs):
            if not f.endswith('.svelte'):
                continue
            p = os.path.join(dp, f)
            s = open(p, encoding='utf-8').read()
            rel = os.path.relpath(p, creator_dir)
            # accordion headers -> section of the controls below them
            heads = [(s.count('\n', 0, m.start()) + 1, re.sub(r'\s+', ' ', m.group(1)).strip(' -'))
                     for m in re.finditer(r'<Header[^>]*>\s*([^<{]+?)\s*(?:\{|<)', s)]
            for m in re.finditer(r'<(' + CTRL + r')\b', s):
                e = tag_end(s, m.end())
                tag = s[m.start():e + 1]
                b = re.search(r'bind:(?:value|checked|group|selected|chips|hex|rgb)=\{(.*)', tag, re.S)
                dprop = re.search(r'data=\{(\w+)\}\s+dataProp="(\w+)"', tag)
                if dprop:
                    field = dprop.group(1) + '.' + dprop.group(2)
                elif b:
                    fm = re.search(r'\b(' + OWNERS + r')\??\.((?:\w+\??\.)*\w+)', b.group(1))
                    field = (fm.group(1) + '.' + fm.group(2).replace('?', '')) if fm else \
                        '~' + re.sub(r'^\(\)\s*=>\s*', '', b.group(1).split('}')[0].split(',')[0]).strip()[:30]
                else:
                    continue
                lab = re.search(r'\blabel="([^"]+)"', tag)
                label = lab.group(1) if lab else None
                if not label:
                    sn = re.search(r'\{#snippet label\(\)\}\s*(.+?)\s*\{/snippet\}', s[e:e + 800], re.S)
                    if sn:
                        label = re.sub(r'\s+', ' ', sn.group(1))[:70]
                line = s.count('\n', 0, m.start()) + 1
                sec = ''
                for hl, ht in heads:
                    if hl <= line:
                        sec = ht
                rows.append(dict(file=rel, line=line, ctrl=m.group(1), field=field,
                                 label=label or '', section=sec))
    return rows


def walk_reqs(lst):
    for r in lst or []:
        if isinstance(r, dict):
            yield r
            yield from walk_reqs(r.get('requireds'))
            yield from walk_reqs(r.get('orRequired'))


def instances(p):
    """Owner name -> list of dicts in the project that a control with that owner edits."""
    out = defaultdict(list)
    out['app'].append(p)
    add = lambda k, xs: out[k].extend(x for x in xs or [] if isinstance(x, dict))
    if isinstance(p.get('styling'), dict):
        out['styling'].append(p['styling'])
    for k in ('rowDesignGroups', 'objectDesignGroups'):
        for g in p.get(k) or []:
            out['data'].append(g)
            if isinstance(g.get('styling'), dict):
                out['styling'].append(g['styling'])
    add('point', p.get('pointTypes')); add('currentPoint', p.get('pointTypes'))
    add('sfx', p.get('soundEffects')); add('group', p.get('groups'))
    add('word', p.get('words')); add('variable', p.get('variables'))
    for g in p.get('globalRequirements') or []:
        out['required'].extend(walk_reqs(g.get('requireds')))
    for r in list(p.get('rows') or []) + list(p.get('backpack') or []):
        out['row'].append(r); out['data'].append(r)
        if isinstance(r.get('styling'), dict):
            out['styling'].append(r['styling'])
        out['required'].extend(walk_reqs(r.get('requireds')))
        for o in r.get('objects') or []:
            out['choice'].append(o); out['data'].append(o)
            if isinstance(o.get('styling'), dict):
                out['styling'].append(o['styling'])
            out['required'].extend(walk_reqs(o.get('requireds')))
            for s in o.get('scores') or []:
                out['score'].append(s); out['required'].extend(walk_reqs(s.get('requireds')))
            for a in o.get('addons') or []:
                out['addon'].append(a); out['required'].extend(walk_reqs(a.get('requireds')))
                for s in a.get('scores') or []:
                    out['score'].append(s)
    out['req'] = out['required']
    return out


def get(o, path):
    for k in path:
        if not isinstance(o, dict):
            return None
        o = o.get(k)
    return o


def usage(fields, corpus_file):
    corpus = json.load(open(corpus_file))
    paths = sorted({c['path'] for c in corpus if '/optimized/' not in c['path']})
    projs = []
    for pth in paths:
        try:
            projs.append(instances(json.load(open(pth, encoding='utf-8'))))
        except Exception:
            pass
    key = lambda v: json.dumps(v, sort_keys=True)[:300]
    res = {}
    for f in fields:
        own, *rest = f.split('.')
        modal = Counter(key(get(o, rest)) for pr in projs for o in pr.get(own, [])).most_common(1)
        modal = modal[0][0] if modal else None
        n = 0
        for pr in projs:
            for o in pr.get(own, []):
                v = get(o, rest)
                if v in UNSET or v == [] or v == {} or key(v) == modal:
                    continue
                n += 1
                break
        res[f] = n
    return len(projs), res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--corpus', default=os.path.join(os.environ.get('DIFFTEST_WORK') or os.path.join(main_root(), '.difftest'), 'corpus.json'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'docs/map-ui-fields.md'))
    a = ap.parse_args()
    rows = extract(os.path.join(ROOT, 'ICCPlus/src/lib/creator'))
    fields = sorted({r['field'] for r in rows if not r['field'].startswith('~')})
    nproj, used = usage(fields, a.corpus) if os.path.exists(a.corpus) else (0, {})
    L = ['# Creator UI fields (generated)', '',
         f'Generated by `tools/uimap/uimap.py` – do not edit by hand. {len(rows)} bound controls.',
         f'**Used** = corpus projects (of {nproj}, ICC+ 2.x) where the field has a non-default value;',
         '`0` marks options nobody in the corpus touched (candidates to hide in a simple mode).',
         'Owner: `choice` = Choice, `addon` = Addon, `row` = Row, `app` = project root,',
         '`styling` = app.styling or a private styling (row / choice / design group),',
         '`data` = the row / choice / design group a design dialog is opened for,',
         '`~name` = local component state, not a project field. Paths relative to `ICCPlus/src/lib/creator/`.', '']
    byfile = defaultdict(list)
    for r in rows:
        byfile[r['file']].append(r)
    for f in sorted(byfile, key=lambda f: (-len(byfile[f]), f)):
        L += [f'## {f} ({len(byfile[f])})', '', '| line | section | control | label | field | used |',
              '|---|---|---|---|---|---|']
        for r in byfile[f]:
            u = '' if r['field'].startswith('~') else str(used.get(r['field'], ''))
            lab = r['label'].replace('|', '\\|')
            L.append(f"| {r['line']} | {r['section']} | {r['ctrl']} | {lab} | `{r['field']}` | {u} |")
        L.append('')
    open(a.out, 'w', encoding='utf-8').write('\n'.join(L))
    zero = sum(1 for f in fields if used.get(f) == 0)
    print(f'{len(rows)} controls, {len(fields)} fields, {nproj} projects, unused fields: {zero} -> {a.out}')


if __name__ == '__main__':
    main()
