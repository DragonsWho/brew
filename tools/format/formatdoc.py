#!/usr/bin/env python3
"""formatdoc - generate docs/format.md, a human-readable reference of the ICC Plus project.json format.

Run from the repo root (stdlib only; reads the local corpus, no network):
    python3 -I tools/format/formatdoc.py [--games DIR] [--out docs/format.md] [--max-mb 200]

Sources:
  - fields, types, owners: core/store/types.ts (`export type X = {...}`, depth-1 members);
  - zod load schema + keysToRemove: core/store/format/schema.ts;
  - defaults: `defaultApp` (core/store/state/app.svelte.ts) and styling-defaults.ts, via tools/uimap/usage.py;
  - first release: .difftest/fieldver/result.json of the main worktree (tools/fieldver/fieldver.py);
  - games using a field: tools/uimap/usage.py over the local corpus (non-default value, deduped games);
    types without a corpus owner fall back to the fieldver count (marked `~`);
  - editor labels: tools/uimap/uimap.py `extract` over ICCPlus/src/lib/creator.
Migration notes and requirement semantics are written here by hand from core/store/format/load.ts,
core/store/styling/styling.ts and core/store/engine/requirements.ts - re-check them when those change.
Output carries field names and counts only, no game data.
"""
import argparse, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools/uimap'))
import uimap, usage  # noqa: E402

# Sections: title, TS types merged into it, corpus owner (uimap.instances) and path prefix.
SECTIONS = [
    ('App (project root)', ['App', 'DefaultSettings'], 'app', ''),
    ('ViewerConfig (`app.viewerConfig`)', ['ViewerConfig'], 'app', 'viewerConfig.'),
    ('Category (`app.categories[]`)', ['Category'], None, ''),
    ('Row (`app.rows[]`, `app.backpack[]`)', ['Row'], 'row', ''),
    ('Choice (`row.objects[]`)', ['Choice', 'ChoiceFunc'], 'choice', ''),
    ('Addon (`choice.addons[]`)', ['BaseAddon', 'NonSelectableAddon', 'SelectableAddon'], 'addon', ''),
    ('Score (`choice.scores[]`, `addon.scores[]`)', ['Score'], 'score', ''),
    ('Discount (`score.discounts[]`)', ['Discount'], None, ''),
    ('Requireds (`*.requireds[]`)', ['Requireds'], 'required', ''),
    ('MoreReq (`requireds[].more[]`)', ['MoreReq'], None, ''),
    ('PointType (`app.pointTypes[]`)', ['PointType'], 'point', ''),
    ('Group (`app.groups[]`)', ['Group'], 'group', ''),
    ('Variable (`app.variables[]`)', ['Variable'], 'variable', ''),
    ('Word (`app.words[]`)', ['Word'], 'word', ''),
    ('GlobalRequirement (`app.globalRequirements[]`)', ['GlobalRequirement'], None, ''),
    ('RowDesignGroup (`app.rowDesignGroups[]`)', ['RowDesignGroup'], None, ''),
    ('ObjectDesignGroup (`app.objectDesignGroups[]`)', ['ObjectDesignGroup'], None, ''),
    ('SoundEffect (`app.soundEffects[]`)', ['SoundEffect'], 'sfx', ''),
]
STYLING = ['filterStyling', 'textStyling', 'objectImageStyling', 'rowImageStyling', 'addonImageStyling',
           'backgroundStyling', 'objectStyling', 'rowStyling', 'addonStyling', 'multiChoiceStyling',
           'pointBarStyling', 'backpackStyling']
UI_OWNERS = {'App': ['app'], 'DefaultSettings': ['app'], 'ViewerConfig': ['app'], 'Row': ['row', 'data'],
             'Choice': ['choice', 'data'], 'ChoiceFunc': ['choice', 'addon'], 'BaseAddon': ['addon'],
             'NonSelectableAddon': ['addon'], 'SelectableAddon': ['addon'], 'Score': ['score'],
             'Requireds': ['required', 'req'], 'PointType': ['point', 'currentPoint'], 'Group': ['group'],
             'Variable': ['variable'], 'Word': ['word'], 'SoundEffect': ['sfx'],
             'RowDesignGroup': ['data'], 'ObjectDesignGroup': ['data']}
SCHEMA_TO_TYPE = {'RequiredSchema': ['Requireds'], 'AddonSchema': ['BaseAddon', 'SelectableAddon', 'ChoiceFunc'],
                  'ScoreSchema': ['Score'], 'ChoiceSchema': ['Choice', 'ChoiceFunc'], 'RowSchema': ['Row'],
                  'PointTypeSchema': ['PointType'], 'RowDesignGroupSchema': ['RowDesignGroup'],
                  'ObjectDesignGroupSchema': ['ObjectDesignGroup'], 'globalRequirementSchema': ['GlobalRequirement'],
                  'AppSchema': ['App', 'DefaultSettings']}
SCHEMA_TO_TYPE.update({s + 'Schema': [s] for s in STYLING})

# Hand-written meanings for fields whose label is missing or unclear (from code reading).
MEANING = {
    'App.version': 'creator version that last saved the file (plain save only, see Overview)',
    'App.rows': 'main rows, in display order', 'App.backpack': 'rows shown only in the backpack view',
    'App.pointTypes': 'point currencies', 'App.groups': 'named sets of choice/row ids',
    'App.words': 'text substitution words', 'App.variables': 'boolean variables',
    'App.globalRequirements': 'named requirement sets referenced by `gid` requirements',
    'App.activated': 'ids of choices selected at load (the saved build)',
    'App.styling': 'global styling (all styling keys)', 'App.soundEffects': 'sound effects',
    'App.rowDesignGroups': 'shared row styles', 'App.objectDesignGroups': 'shared choice styles',
    'App.mdObjects': 'ids of multi-select choices (runtime index, rebuilt on load)',
    'App.googleFonts': 'Google font families to load', 'App.customFonts': 'font stylesheet URLs to load',
    'App.categories': 'editor-only categories for points/groups/words/variables',
    'App.viewerConfig': 'viewer page settings (title, loading screen)',
    'App.tmpRow': 'editor clipboard', 'App.tmpChoice': 'editor clipboard', 'App.tmpRequired': 'editor clipboard',
    'App.tmpScore': 'editor clipboard', 'App.tmpAddon': 'editor clipboard', 'App.tmpGroup': 'editor clipboard',
    'App.tmpDesignGroup': 'editor clipboard', 'App.customCSS': 'extra CSS injected into the page',
    'Row.id': 'unique row id', 'Row.objects': 'choices of the row', 'Row.index': 'position (rewritten on load)',
    'Row.requireds': 'requirements to show the row', 'Row.isBackpack': 'row lives in `app.backpack` (set on load)',
    'Row.currentChoices': 'runtime: number of selected choices', 'Row.allowedChoices': 'max selectable choices (0 = unlimited)',
    'Row.styling': 'private styling (used when isPrivateStyling)',
    'Choice.id': 'unique choice id, referenced by requirements', 'Choice.index': 'position (rewritten on load)',
    'Choice.isActive': 'selected', 'Choice.multipleUseVariable': 'times selected (multi-select)',
    'Choice.addons': 'addons', 'Choice.scores': 'point costs/gains', 'Choice.requireds': 'requirements to select',
    'Choice.groups': 'ids of groups the choice belongs to', 'Choice.styling': 'private styling',
    'Score.id': 'point type id', 'Score.value': 'amount (cost if positive, unless the point type is inverted)',
    'Score.requireds': 'requirements for this score to apply', 'Score.idx': 'unique score id',
    'Requireds.type': 'requirement kind, see Requirements', 'Requireds.required': 'true = must hold, false = must not hold',
    'Requireds.reqId': 'target id (choice, point, global requirement, word) or expression for `custom`',
    'Requireds.reqId1': 'compared point id (cmpType POINT)', 'Requireds.reqPoints': 'compared number (cmpType NUMBER)',
    'Requireds.operator': "comparison '1'..'6', see Requirements", 'Requireds.cmpType': 'what the source is compared with',
    'Requireds.orRequireds': '`or` branches (full requirements)', 'Requireds.orRequired': 'legacy `or` list / `word` values',
    'Requireds.orNum': 'how many `or` branches must hold', 'Requireds.requireds': 'nested requirements',
    'Requireds.more': 'arithmetic terms added to the compared value', 'Requireds.selGroups': 'groups counted (selFromGroups)',
    'Requireds.selRows': 'rows counted (selFromRows)', 'Requireds.selTargets': 'groups/rows counted on the target side',
    'Requireds.showRequired': 'show requirement text on the card',
    'PointType.id': 'unique point id', 'PointType.startingSum': 'current value (start value in the file)',
    'PointType.initValue': 'start value (filled from startingSum when missing)',
    'PointType.activatedId': 'point bar shows only while this choice is selected',
    'Group.elements': 'choice ids', 'Group.rowElements': 'row ids', 'Variable.isTrue': 'current value',
    'Word.replaceText': 'replacement text for the word', 'GlobalRequirement.requireds': 'the requirement set',
}
HELP = {}


def parse_types(path):
    """type name -> {'fields': [(name, opt, type)], 'bases': [..], 'open': bool}"""
    types, cur, depth, nested, buf = {}, None, 0, None, ''
    for line in open(path, encoding='utf-8'):
        s = line.rstrip()
        m = re.match(r'export type (\w+)\s*=\s*\{(.*)$', s)
        if m and cur is None:
            cur = types.setdefault(m.group(1), {'fields': [], 'bases': [], 'open': False})
            depth = 1
            if m.group(2).strip().startswith('[key'):
                cur['open'] = True
            if '}' in m.group(2):  # one-line type
                cur = None
            continue
        if cur is None:
            continue
        opens, closes = s.count('{'), s.count('}')
        if depth == 1:
            if re.match(r'\s*\[key', s):
                cur['open'] = True
            elif re.match(r'\s*\}', s):
                cur['bases'] = re.findall(r'&\s*(\w+)', s)
                cur = None
                continue
            else:
                mm = re.match(r'\s+(\w+)(\?)?\s*:\s*(.*?)[,;]?\s*$', s)
                if mm:
                    t = mm.group(3)
                    if opens > closes:
                        nested, buf = (mm.group(1), bool(mm.group(2))), t
                    else:
                        cur['fields'].append((mm.group(1), bool(mm.group(2)), t))
        else:
            buf += ' ' + s.strip()
        depth += opens - closes
        if nested and depth == 1:
            t = re.sub(r'\s+', ' ', buf).rstrip(',;')
            cur['fields'].append((nested[0], nested[1], t))
            nested = None
    return types


def parse_schema(path):
    src = open(path, encoding='utf-8').read()
    out = {}
    for m in re.finditer(r'(?:export )?const (\w+)\s*=\s*z\.looseObject\(\{(.*?)\n\}\)', src, re.S):
        out[m.group(1)] = dict(re.findall(r'^\s+(\w+):\s*(z\.[^\n]*?),?\s*$', m.group(2), re.M))
    m = re.search(r'export const StylingSchema.*?z\.looseObject\(\{(.*?)\}\)', src, re.S)
    out['StylingSchema'] = {'spread': re.findall(r'\.\.\.(\w+)\.shape', m.group(1))} if m else {}
    keys = re.search(r'export const keysToRemove = \[(.*?)\]', src).group(1)
    return out, re.findall(r"'(\w+)'", keys)


def fieldver_rows():
    try:
        common = os.popen(f'git -C "{ROOT}" rev-parse --path-format=absolute --git-common-dir').read().strip()
        main = os.path.dirname(common) if common else ROOT
    except Exception:
        main = ROOT
    p = os.path.join(main, '.difftest/fieldver/result.json')
    by = {}
    if os.path.exists(p):
        for r in json.load(open(p, encoding='utf-8'))['rows']:
            by.setdefault(r['field'], []).append(r)
    return by, p


def first_release(fv, name, tnames):
    rows = fv.get(name) or []
    for r in rows:
        owners = [o.strip().split('.')[0] for o in r['owner'].split(',')]
        if any(t in owners for t in tnames):
            return r
    return rows[0] if rows else None


def ts_default(v):
    s = json.dumps(v)
    return s if len(s) <= 24 else s[:21] + '...'


def esc(s):
    return str(s).replace('|', '\\|').replace('\n', ' ')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--games', default='/data/uploader3/CYOA Harvester/games')
    ap.add_argument('--out', default=os.path.join(ROOT, 'docs/format.md'))
    ap.add_argument('--max-mb', type=float, default=200)
    a = ap.parse_args()

    types = parse_types(os.path.join(ROOT, 'core/store/types.ts'))
    schema, removed = parse_schema(os.path.join(ROOT, 'core/store/format/schema.ts'))
    sty, appd, tpls = usage.load_defaults(ROOT)
    st = os.path.join(ROOT, 'core/store/state')
    vtxt = usage.block(open(os.path.join(st, 'app.svelte.ts'), encoding='utf-8').read(), r'viewerConfig:\s*\{')
    vdef = usage.parse_literals(vtxt.split('}')[0]) if vtxt else {}
    fv, fvpath = fieldver_rows()

    ui = {}
    for r in uimap.extract(os.path.join(ROOT, 'ICCPlus/src/lib/creator')):
        if r['field'].startswith('~'):
            continue
        w = ' › '.join(x for x in (os.path.splitext(r['file'])[0], r['section'], r['label']) if x)
        lst = ui.setdefault(r['field'], [])
        if w not in lst:
            lst.append(w)

    # Corpus usage for every field that has a corpus owner.
    want = {}
    for title, tn, owner, pre in SECTIONS:
        if owner:
            for t in tn:
                for f in types[t]['fields']:
                    want[f'{owner}.{pre}{f[0]}'] = 1
    for t in STYLING:
        for f in types[t]['fields']:
            want['styling.' + f[0]] = 1
    games, cst = usage.load_corpus(a.games, a.max_mb)
    cnt = usage.count(sorted(want), games, sty, appd, tpls)
    N = len(games)

    stats = dict(fields=0, unknown=[], incons=[])

    def table(tnames, owner, pre, defaults, style=False):
        L = ['| field | type | default | first release | used by (games) | edited in (dialog › label) | meaning |',
             '|---|---|---|---|---|---|---|']
        seen = set()
        for t in tnames:
            for name, opt, typ in types[t]['fields']:
                if name in seen:
                    continue
                seen.add(name)
                stats['fields'] += 1
                dflt = ts_default(defaults[name]) if defaults is not None and name in defaults else '–'
                r = first_release(fv, name, tnames)
                fr = (r['first'] or '?') if r else '?'
                if r and r['note']:
                    fr += ' (' + r['note'].split(';')[0] + ')'
                key = f'{owner}.{pre}{name}' if owner else None
                if key and key in cnt:
                    used = str(cnt[key]['games'])
                else:
                    used = ('~' + str(r['games'])) if r and r['games'] is not None else '?'
                uis = []
                cands = [f'styling.{name}'] if style else \
                    [f'{o}.{pre}{name}' for o in UI_OWNERS.get(t, [])]
                for c in cands:
                    for w in ui.get(c, []):
                        if w not in uis:
                            uis.append(w)
                label = next((w.split(' › ')[-1] for w in uis if '{' not in w.split(' › ')[-1]), '')
                mean = MEANING.get(f'{t}.{name}') or (('UI: ' + label) if label else '')
                if name in removed:
                    mean = (mean + '; ' if mean else '') + 'runtime-only, stripped on load (keysToRemove)'
                if not mean:
                    mean = '?'
                    stats['unknown'].append(f'{t}.{name}')
                where = '<br>'.join(uis[:2]) + (f' (+{len(uis) - 2})' if len(uis) > 2 else '')
                L.append(f"| `{name}`{'' if opt else ' *'} | `{esc(typ)}` | {esc(dflt)} | {esc(fr)} | {used} | "
                         f"{esc(where) or '–'} | {esc(mean)} |")
        return L

    # TS vs zod consistency.
    alltypes = lambda ts: {f[0]: f[2] for t in ts for b in [t] + types[t]['bases'] if b in types
                           for f in types[b]['fields']}
    for sname, keys in schema.items():
        if sname == 'StylingSchema' or sname not in SCHEMA_TO_TYPE:
            continue
        tf = alltypes(SCHEMA_TO_TYPE[sname])
        for k, z in keys.items():
            if k not in tf:
                stats['incons'].append(f'`{sname}.{k}` (`{z}`) has no field in `{"/".join(SCHEMA_TO_TYPE[sname])}`')
            elif 'number' in z and 'number' not in tf[k]:
                stats['incons'].append(f'`{sname}.{k}` coerces to number, TS type is `{tf[k]}`')
            elif 'boolean' in z and 'boolean' not in tf[k]:
                stats['incons'].append(f'`{sname}.{k}` is boolean, TS type is `{tf[k]}`')
            elif z.startswith('z.string') and 'string' not in tf[k]:
                stats['incons'].append(f'`{sname}.{k}` is string, TS type is `{tf[k]}`')
    for k in removed:
        if k in alltypes(['App']):
            stats['incons'].append(f'keysToRemove `{k}` is also a declared App field (stripped on every load)')

    L = ['# project.json format reference (generated)', '',
         '> Generated by `tools/format/formatdoc.py` – do not edit by hand. Regenerate with',
         '> `python3 -I tools/format/formatdoc.py` (needs the local corpus and `.difftest/fieldver/result.json`).', '',
         'Describes the ICC Plus 2.x `project.json` as read by this fork (`core/`). Field names and counts only.', '',
         '## 1. Overview', '',
         '```',
         'App (root)',
         '├─ rows[]: Row ─ objects[]: Choice ─┬─ addons[]: Addon ─ scores[], requireds[]',
         '│                                   ├─ scores[]: Score ─ requireds[], discounts[]',
         '│                                   └─ requireds[]: Requireds (recursive: requireds[], orRequireds[], more[])',
         '├─ backpack[]: Row (same shape, shown in the backpack)',
         '├─ pointTypes[], groups[], words[], variables[], globalRequirements[], categories[]',
         '├─ rowDesignGroups[], objectDesignGroups[] (shared styles), soundEffects[]',
         '├─ styling: Styling (flat object, all styling keys), viewerConfig: ViewerConfig',
         '└─ activated[] (saved selection), editor settings, default* creator settings',
         '```', '',
         '- Loading: the viewer fetches `project.json` (or a project embedded in the page), then',
         '  `initializeApp` (core/store/format/load.ts) migrates old fields in place, resets `app` to `defaultApp`',
         '  and copies every top-level key of the file over it. Missing keys therefore take the `defaultApp` value;',
         '  unknown keys are kept. Viewer reader settings from localStorage override a few App keys afterwards.',
         '- The editor additionally validates imports with the zod `AppSchema` (core/store/format/schema.ts):',
         '  numeric fields are coerced from strings, nothing is rejected for extra keys (section 5).',
         '- `version`: stamped with the creator version only by the plain save. In 2.9.x the zip export and the',
         '  "download finished project" export serialise `app` without restamping, so such a file keeps the',
         '  version it was created with (see docs/engine-versions.md). Treat `version` as a lower bound.',
         '- Table columns: `*` after a field = required in types.ts (no `?`). `default` = value in `defaultApp` /',
         '  styling-defaults.ts (– = none declared; arrays and objects start empty). `first release` = first',
         '  upstream tag whose bundle knows the name (tools/fieldver; generic names are not dated).',
         f'  `used by` = games of the local corpus ({N} after dedup) holding a non-default value',
         '  (tools/uimap/usage.py); `~n` = fieldver count of projects with a non-empty value (owner not tracked).',
         '  `edited in` = creator controls bound to the field (tools/uimap/uimap.py). `meaning`: hand-written or',
         '  `UI:` + the control label; `?` = not established.', '']

    sec = 2
    L += ['## 2. Objects', '']
    for i, (title, tn, owner, pre) in enumerate(SECTIONS, 1):
        d = appd if tn[0] == 'App' else vdef if tn[0] == 'ViewerConfig' else None
        extra = ' Open type: other keys allowed.' if any(types[t]['open'] for t in tn) else ''
        L += [f'### 2.{i} {title}', '', f"TS types: {', '.join('`' + t + '`' for t in tn)}.{extra}", '']
        if 'Choice' in tn:
            L += ['`ChoiceFunc` fields are shared with selectable addons.', '']
        L += table(tn, owner, pre, d) + ['']
    L += [f'### 2.{len(SECTIONS) + 1} Styling', '',
          '`Styling` is one flat object (`app.styling`, or a private `styling` on a row / choice / design group,',
          'active per block via the `private*IsOn` flags). It is the union of the groups below; defaults come',
          'from styling-defaults.ts.', '']
    for t in STYLING:
        L += [f'#### {t}', ''] + table([t], 'styling', '', sty, style=True) + ['']

    L += ['## 3. Requirements', '',
          'A `Requireds` entry holds when its check is true and `required` is true, or the check is false and',
          '`required` is false. A list of requirements holds when every entry holds (core/store/engine/requirements.ts).', '',
          '| type | checks (required = true) | required = false |', '|---|---|---|',
          '| `id` | choice `reqId` is selected | choice is not selected |',
          '| `points` | point `reqId` value compared with the target (see below) | – (always false) |',
          '| `pointCompare` | same as `points`; migrated to cmpType POINT (compare with point `reqId1`) | – |',
          '| `choice` | times choice `reqId` is selected (multi) or 0/1 compared with the target | – |',
          '| `selFromGroups` | number of selected elements of `selGroups` compared with the target | – |',
          '| `selFromRows` | sum of `currentChoices` of `selRows` compared with the target | – |',
          '| `selFromWhole` | selected choices over all rows compared with the target | – |',
          '| `or` | at least `orNum` (default 1) of `orRequireds` hold | fewer than len − orNum + 1 hold |',
          '| `gid` | global requirement `reqId` holds | it does not hold |',
          '| `word` | word `reqId` text equals one of `orRequired[].req` | equals none |',
          '| `custom` | expression in `reqId` is truthy; `{point:id}`, `{choice:id}`, `{row:id}`, `{word:id}`, `{variable:id}`, `{req:id}` are substituted | – |',
          '', 'Comparison target by `cmpType`: NUMBER = `reqPoints`; POINT = value of point `reqId1`; GROUP = selected',
          'elements of `selTargets` groups; ROW = `currentChoices` of `selTargets` rows. `more[]` then adds terms',
          "(`operator` '1' + , '2' − , '3' × , '4' ÷ , '5' mod; `priority` orders them) to the target.", '',
          "Comparison `operator`: '1' >, '2' >=, '3' ==, '4' <=, '5' <, '6' !=.", '']

    L += ['## 4. Migration notes (initializeApp)', '',
          'Applied on every load, in place. Only a few steps are gated by version:', '',
          '- **No `version` or `2.0.0-beta`** (pre-2.0 / first beta): styling border radii (`*BorderRadius*`) are',
          '  multiplied by 10; for point types without `isNotShownObjects` / `isNotShownPointBar` and with an',
          '  `activatedId`, both are set true.',
          '- **Older than 2.11.0** (`migrateReq`): for `selFromGroups` / `selFromRows` / `selFromWhole`, `selNum` →',
          "  `reqPoints` and `selFromOperators` → `operator` ('1'→'2', '2'→'3', '3'→'4', '4'→'6'; missing → '1');",
          '  missing `cmpType` → POINT for `pointCompare`, NUMBER otherwise; `more[]` terms get cmpType POINT (`id`)',
          '  or NUMBER (`points`). Recurses into `requireds` and `orRequireds`.',
          '- **Older than 2.10.0**: a score with `isNotRecalculatable` also gets `isNotRecalculateSelf = true`.',
          '- **Caveat**: both gates read `tempApp.appVersion`, a key no project file carries (the stamp is',
          '  `version`), so `compareVersion` falls back to 1.18.9 and these two steps run on every load.',
          '', 'Unconditional conversions:', '',
          '- Top-level keys in `keysToRemove` (runtime state saved by old editors) are deleted: ' +
          ', '.join(f'`{k}`' for k in removed) + '.',
          '- Legacy `or` requirements: `orRequired[{req}]` without `orRequireds` → `orRequireds[]` of `id` requirements.',
          '- Rows / choices / design groups / groups: object-valued id lists (`groups`, `rowDesignGroups`,',
          '  `objectDesignGroups`, `elements`, `backpackElements`, `rowElements`) are reduced to id strings;',
          '  missing element lists become `[]`, missing `activatedId` becomes `\'\'`.',
          '- Row: string `width` → false; boolean `defaultWidth` deleted. `index` rewritten; backpack rows get `isBackpack`.',
          '- Choice: `pointTypeToMultiply` / `startingSumAtMultiply` / `pointTypeToDivide` / `startingSumAtDivide`',
          '  scalar → array; `fadeTransitionTime` → `fadeInTransitionTime` + `fadeOutTransitionTime`; string',
          '  `idOfAllowChoice` → array; `defaultAspectWidth/Height`, string `width`, boolean `defaultWidth` deleted;',
          '  `initMultipleTimesMinus` filled from `numMultipleTimesMinus` (0 when `forcedActivated`); `sfxId` →',
          '  `sfxIdOnSelect` / `sfxIdOnDeselect` (choices and addons); empty `addonJustify` ← `app.defaultAddonJustify`.',
          '- PointType: missing `initValue` ← `startingSum`; colour objects `{hexa}` → hex string; missing / duplicate ids regenerated.',
          '- Styling: colour objects `{hexa,...}` → hex string for the colour keys; main styling gets multi-choice',
          '  counter defaults. Rows / choices / points with empty or duplicate ids get new ids.',
          '- Word: missing `replaceText` → `\'\'`. Editor only: missing `useTextEditor` → false.', '']

    lo = [n for n in schema if n != 'StylingSchema']
    L += ['## 5. Own extensions (plan 4.3, placeholder)', '',
          f'- Every zod schema in schema.ts is a `z.looseObject` ({len(lo)} schemas: ' + ', '.join(f'`{n}`' for n in lo) +
          '; `StylingSchema` spreads the styling ones into another looseObject). zod 4 `looseObject` passes',
          '  unknown keys through, so the editor import keeps them.',
          '- `initializeApp` copies every top-level key of the file into `app` and mutates nested objects in',
          '  place, so unknown keys survive load and the next save, at every level. Exceptions: names in',
          '  `keysToRemove` (top level) and the fields the migrations above rename or delete.',
          '- Rules to adopt for fork-only fields: use a distinct prefix so no upstream name collides; never reuse a',
          '  name from section 4; old viewers ignore unknown keys, so an extension must degrade to "off".', '']

    L += ['## Appendix: types.ts vs schema.ts', '']
    L += [f'- {x}' for x in stats['incons']] or ['- none found']
    L += ['', f"Fields documented: {stats['fields']}; meaning `?`: {len(stats['unknown'])}. "
          f"Corpus: {cst['found']} project.json files, {N} games after dedup. fieldver: `{os.path.relpath(fvpath, ROOT)}`.", '']
    open(a.out, 'w', encoding='utf-8').write('\n'.join(L))
    print(f"{stats['fields']} fields, {len(stats['unknown'])} '?', {len(stats['incons'])} inconsistencies -> {a.out}")
    print('?:', ' '.join(stats['unknown']))
    print('\n'.join(stats['incons']))


if __name__ == '__main__':
    main()
