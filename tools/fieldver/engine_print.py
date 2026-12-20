"""engine_print - fingerprint the ICC+ viewer shipped with each game against upstream release bundles.

Run (stdlib only, read-only on games, re-runnable):
    python3 -I tools/fieldver/engine_print.py [--corpus DIR] [--out JSON] [--doc MD]

Defaults: corpus = <main root>/../CYOA Harvester/games, upstream bundles = the fieldver cache
(.difftest/fieldver/tags/<tag>/, see fieldver.py), out = .difftest/engine-print.json (local,
contains game paths), doc = docs/engine-versions.md (public: counts, tags, tokens only).

Method:
  * For every project.json (skipping */optimized/*), find the main viewer bundle in its folder
    tree: the largest non-legacy `app*.js` (vite `app.<hash>.js`, vue-cli `app.<hash>.js`, or
    plain `app.js`). Optimized copies are compared too and noted when they differ.
  * Normalise: hashed asset names (`name.<8 chars>.js|css`) -> `name.H.js`, all whitespace
    removed. SHA-1 of the result is matched against every app bundle of every cached tag.
  * No exact match: token set (identifiers / string words, len >= 3) vs every tag bundle,
    Jaccard similarity; best tag = highest. "added" = tokens of the game bundle present in NO
    upstream bundle of any tag (what the author or a third party put in).
  * Status: exact | modified (best >= 0.80) | unknown (best < 0.80, not an upstream build)
    | no_viewer (no app bundle next to project.json).
Nothing downloaded or found in games is executed - files are only read as text.
"""
import argparse, collections, hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))


def main_root():
    import subprocess
    try:
        c = subprocess.check_output(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
                                    cwd=HERE, text=True).strip()
        return os.path.dirname(c)
    except Exception:
        return REPO


HASHNAME = re.compile(r"([\w-]+)\.[A-Za-z0-9_-]{8}\.(js|css)")
TOK = re.compile(r"[A-Za-z_$][\w$]{2,}")
APPJS = re.compile(r"^app(\.[A-Za-z0-9_-]{8})?\.js$")


REL = re.compile(r"(?<=[\"'`(\s])\./(?=[\w./-]+\.(?:json|js|css)\b)")
VER = re.compile(r"=\"(2\.\d+\.\d+)\",\w+=\{selFilterBlurIsOn")
# pipeline asset rewriter (bug) turns short string literals into fetched files: "GET" -> "./js/GET.html",
# "_" -> "./_.html" (also inside "default_backpack_row"), "project.json" -> "js/project.json"
UNDER = re.compile(r"\./(?:js/)?([\w$]{1,12})\.(?:html|svg)|(?<![\w/.])js/(?=project\.json)")
PIECE = re.compile(r"[A-Za-z_$][\w$]*|\d+|\S")


def norm(text):
    # pipeline rewriter turns "project.json" into "./project.json": undo before hashing
    # and (bug) bare "_" -> "./_.html" / "./js/_.html", also inside strings like "default_backpack_row"
    text = UNDER.sub(lambda m: m.group(1) or "", REL.sub("", text))
    return re.sub(r"\s+", " ", HASHNAME.sub(r"\1.H.\2", text))


def diff(a, b):
    """Token diff of normalised texts a (game) vs b (tag): changed token count, added tokens."""
    import difflib
    i = 0
    m = min(len(a), len(b))
    while i < m and a[i] == b[i]:
        i += 1
    j = 0
    while j < m - i and a[-1 - j] == b[-1 - j]:
        j += 1
    ga, tb = PIECE.findall(a[i:len(a) - j]), PIECE.findall(b[i:len(b) - j])
    if len(ga) + len(tb) > 60000:
        return None, sorted(set(t for t in ga if TOK.fullmatch(t)) - set(tb)), ""
    sm = difflib.SequenceMatcher(None, ga, tb, autojunk=False)
    changed, add, rem, sample = 0, set(), set(), []
    for op, a1, a2, b1, b2 in sm.get_opcodes():
        if op == "equal":
            continue
        changed += max(a2 - a1, b2 - b1)
        add |= {t for t in ga[a1:a2] if TOK.fullmatch(t)}
        rem |= {t for t in tb[b1:b2] if TOK.fullmatch(t)}
        if len(sample) < 3:
            sample.append("".join(ga[a1:a2])[:160] + " <= " + "".join(tb[b1:b2])[:80])
    return changed, sorted(add - rem), sample


def read(p):
    with open(p, encoding="utf-8", errors="replace") as f:
        return f.read()


def vkey(s):
    n = re.findall(r"\d+", str(s))
    return tuple(int(x) for x in n[:4]) if n else ()


def load_tags(tagdir):
    tags = {}
    for t in sorted(os.listdir(tagdir)):
        d = os.path.join(tagdir, t)
        if not os.path.isdir(d):
            continue
        for f in os.listdir(d):
            if f.endswith(".js") and "legacy" not in f and "core" not in f:
                txt = read(os.path.join(d, f))
                kind = "viewer" if "Viewer__" in f else "creator"
                if f.startswith("Old__"):
                    kind = "old-" + kind
                n = norm(txt)
                tags.setdefault(t, []).append({"file": f, "kind": kind, "sha": hashlib.sha1(n.encode()).hexdigest(),
                                               "size": len(n), "tok": set(TOK.findall(txt))})
    return tags


def find_app(root, skip_opt=True):
    best = None
    for dp, dn, fn in os.walk(root):
        rel = os.path.relpath(dp, root)
        if rel.count(os.sep) > 3:
            dn[:] = []
        dn[:] = [x for x in dn if not (skip_opt and x == "optimized") and x not in ("images", "node_modules")]
        for f in fn:
            if APPJS.match(f):
                p = os.path.join(dp, f)
                s = os.path.getsize(p)
                if s > 50000 and (best is None or s > best[1]):
                    best = (p, s)
    return best[0] if best else None


def fingerprint(path, tags, allsha, vocab, byname, tagdir):
    txt = read(path)
    n = norm(txt)
    sha = hashlib.sha1(n.encode()).hexdigest()
    vm = VER.search(txt)
    base = {"embedded_version": vm.group(1) if vm else "",
            "pipeline_underscore_rewrite": bool(UNDER.search(txt)),
            "pipeline_relpath_rewrite": bool(REL.search(txt))}
    if sha in allsha:
        t, b = allsha[sha][0]
        return dict(base, status="exact", tag=t, kind=b["kind"], sim=1.0, added=[],
                    all_exact=sorted({x[0] for x in allsha[sha]}, key=vkey))
    name = os.path.basename(path)
    if re.fullmatch(r"app\.[0-9a-f]{8}\.js", name) and not any(b["kind"] == "viewer" and t.startswith("v")
                                                              for t, b in byname.get(name, [])[:0]):
        # vue-cli era (original ICC / pre-v2 ICC+): the v2 cache has no such builds
        return dict(base, status="legacy_vuecli", tag="", kind="", sim=0, added=[])
    if HASHNAME.fullmatch(name) and name in byname:
        # same content-hashed file name as an upstream build = that build, edited after the fact
        t, b = sorted(byname[name], key=lambda x: vkey(x[0]))[0]
        ch, add, sample = diff(n, norm(read(os.path.join(tagdir, t, b["file"]))))
        st = "modified" if ch is None or ch > 12 or add else "exact_rewritten"
        return dict(base, status=st, tag=t, kind=b["kind"], sim=1.0, by="filename",
                    changed_tokens=ch, added=add, added_new=sorted(set(add) - vocab), sample=sample)
    tok = set(TOK.findall(txt))
    best = (-1, None, None)
    for t, bs in tags.items():
        for b in bs:
            inter = len(tok & b["tok"])
            j = inter / (len(tok | b["tok"]) or 1)
            if j > best[0]:
                best = (j, t, b)
    j, t, b = best
    r = dict(base, status="modified" if j >= 0.80 else "unknown", tag=t, kind=b["kind"], sim=round(j, 4),
             by="similarity", size_delta=len(n) - b["size"], added_new=sorted(tok - vocab))
    if j >= 0.80:
        ch, add, sample = diff(n, norm(read(os.path.join(tagdir, t, b["file"]))))
        r.update(changed_tokens=ch, added=add, sample=sample)
        if ch is not None and ch <= 12 and not add:
            r["status"] = "exact_rewritten"
    else:
        r["added"] = r["added_new"][:200]
        if "ICCPlusPlayable" in txt:
            r["status"] = "third_party_player"
    return r


def main():
    root = main_root()
    ap = argparse.ArgumentParser()
    ap.add_argument("--corpus", default=os.path.join(os.path.dirname(root), "CYOA Harvester", "games"))
    ap.add_argument("--tags", default=os.path.join(root, ".difftest", "fieldver", "tags"))
    ap.add_argument("--out", default=os.path.join(root, ".difftest", "engine-print.json"))
    ap.add_argument("--doc", default=os.path.join(REPO, "docs", "engine-versions.md"))
    a = ap.parse_args()

    tags = load_tags(a.tags)
    allsha = collections.defaultdict(list)
    vocab = set()
    byname = collections.defaultdict(list)
    for t, bs in tags.items():
        for b in bs:
            allsha[b["sha"]].append((t, b))
            vocab |= b["tok"]
            byname[b["file"].split("__")[-1]].append((t, b))

    rows = []
    for dp, dn, fn in os.walk(a.corpus):
        dn[:] = sorted(x for x in dn if x != "optimized")
        if "project.json" not in fn:
            continue
        pj = os.path.join(dp, "project.json")
        stamp, title, fields = "", "", []
        try:
            if os.path.getsize(pj) < 400 * 1024 * 1024:
                j = json.load(open(pj, encoding="utf-8", errors="replace"))
                if isinstance(j, dict):
                    stamp = str(j.get("version", ""))
                    title = str((j.get("rows") or [{}])[0].get("title", ""))[:80] if isinstance(j.get("rows"), list) and j["rows"] and isinstance(j["rows"][0], dict) else ""
                    fields = [k for k in ("viewerConfig", "smallerScreenPx", "minimizeTemplate") if k in j] + \
                             (["loading*"] if any(k.startswith("loading") for k in j) else [])
        except Exception:
            pass
        r = {"project": pj, "stamp": stamp, "title": title, "newfields": fields}
        app = find_app(dp)
        if app:
            r["viewer"] = app
            r.update(fingerprint(app, tags, allsha, vocab, byname, a.tags))
            src = read(app)
            r["viewer_has"] = [k for k in ("viewerConfig", "smallerScreenPx", "minimizeTemplate", "loadingText")
                               if k in src]
            opt = find_app(os.path.join(dp, "optimized"), skip_opt=False) if os.path.isdir(os.path.join(dp, "optimized")) else None
            if opt:
                r["optimized_differs"] = norm(read(opt)) != norm(src)
        else:
            r["status"] = "no_viewer"
        sk, dk = vkey(stamp), vkey(r.get("tag", ""))
        r["stamp_match"] = bool(sk and dk and sk[:3] == dk[:3]) if r.get("tag") else None
        rows.append(r)

    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    json.dump(rows, open(a.out, "w"), indent=1)
    write_doc(a.doc, rows, tags)
    c = collections.Counter(r["status"] for r in rows)
    print(dict(c), "->", a.out)


def minor(v):
    k = vkey(v)
    return ".".join(map(str, k[:2])) if len(k) >= 2 else "?"


def write_doc(path, rows, tags):
    c = collections.Counter(r["status"] for r in rows)
    L = ["# ICC+ engine versions shipped with games", "",
         "Generated by `tools/fieldver/engine_print.py` - do not edit by hand.", "",
         "## Method", "",
         "For every game `project.json` in the pipeline corpus the largest non-legacy `app*.js` next to it",
         "is normalised (hashed asset names -> `name.H.js`, whitespace collapsed, known pipeline path",
         "rewrites undone - see the last section) and hashed. A hash equal to",
         "any app bundle (viewer or creator) of the 138 cached upstream v2 tags (built repo",
         "`wahaha303/ICCPlus`, see `fieldver.py`) = **exact**. Otherwise the tag with the highest Jaccard",
         "similarity of identifier/string tokens is taken; >= 0.80 = **modified**, lower = **unknown**",
         "(not an ICC+ v2 build). A bundle with the same content-hashed file name as an upstream build is",
         "diffed token-wise against it (**exact_rewritten** = only a few path tokens differ). `legacy_vuecli`",
         "= vue-cli era bundle (`app.<hex8>.js`, pre-v2, not in the cache). Counts are per `project.json`",
         "(a game with a second copy of `project.json` in `js/` counts twice).",
         "\"Added\" tokens = present in the game bundle and in no upstream bundle.", "",
         "Regenerate: `python3 -I tools/fieldver/engine_print.py` (needs the fieldver cache; per-game",
         "detail goes to `.difftest/engine-print.json`, local only).", "",
         "## Totals", "", "| status | games |", "|---|---|"]
    for s in ("exact", "exact_rewritten", "modified", "legacy_vuecli", "third_party_player", "unknown", "no_viewer"):
        L.append(f"| {s} | {c.get(s, 0)} |")
    L += ["", "## Detected tag vs stamped version (games with a viewer)", "",
          "Minor line of the detected tag vs minor line of `project.json` `version`.", "",
          "| detected (status) | stamped | games | same patch |", "|---|---|---|---|"]
    m = collections.Counter()
    same = collections.Counter()
    for r in rows:
        if r["status"] in ("exact", "exact_rewritten", "modified"):
            key = (f"{minor(r['tag'])} ({r['status']})", minor(r["stamp"]) if r["stamp"] else "-")
            m[key] += 1
            same[key] += bool(r.get("stamp_match"))
    for k, v in sorted(m.items(), key=lambda kv: (vkey(kv[0][0]), kv[0])):
        L.append(f"| {k[0]} | {k[1]} | {v} | {same[k]} |")
    L += ["", "## Exact matches by tag", "", "| tag | kind | games |", "|---|---|---|"]
    ex = collections.Counter((r["tag"], r["kind"]) for r in rows if r["status"] == "exact")
    for (t, k), v in sorted(ex.items(), key=lambda kv: vkey(kv[0][0])):
        L.append(f"| {t} | {k} | {v} |")
    L += ["", "## Added vocabulary in modified / unknown viewers", "",
          "Tokens absent from every upstream bundle, by number of games whose viewer has them",
          "(top 60, tokens seen in >= 2 games).", "", "| token | games |", "|---|---|"]
    tc = collections.Counter()
    for r in rows:
        if r["status"] == "modified":
            tc.update(set(r["added"]) | set(r.get("added_new", [])))
    for t, v in tc.most_common(60):
        if v >= 2:
            L.append(f"| `{t}` | {v} |")
    L += ["", "## The 2.8.x mystery", ""]
    s28 = [r for r in rows if minor(r["stamp"]) == "2.8" and r["newfields"]]
    s28v = [r for r in s28 if r["status"] != "no_viewer"]
    det = collections.Counter(f"{minor(r['tag'])} {r['status']}" for r in s28v)
    has = sum(1 for r in s28v if "viewerConfig" in r.get("viewer_has", []))
    L += [f"Games stamped 2.8.x that use a post-2.8 field: {len(s28)}; with a viewer bundle on disk: {len(s28v)};",
          f"of those, viewer bundle containing `viewerConfig`: {has}.", "",
          "Detected line of their viewers: " + (", ".join(f"{k}: {v}" for k, v in sorted(det.items())) or "-") + ".", "",
          "Reading (as of the last run; re-check if the numbers above change):", "",
          "- The \"~60 games\" figure was the number of games using these fields at all; the corpus has",
          "  only a handful stamped 2.8.x that use them.",
          "- Hypothesis (a), upstream tags not matching what was live, is not supported: every v2 viewer",
          "  found on disk matches an upstream tag byte-for-byte once pipeline rewrites are undone, and its",
          "  embedded version string equals the tag.",
          "- Hypothesis (b), author-modified upstream viewers: none found among v2 bundles. Non-upstream",
          "  viewers exist but are whole other builds (a third-party `ICCPlusPlayable` player, one",
          "  self-built bundle), not patched upstream files.",
          "- Stale stamp: in the 2.9.x creator the zip export and the \"download finished project\"",
          "  export serialise `app` without setting `version` (only the plain save does), so a project",
          "  created in 2.8.x and later exported that way from 2.9.x keeps its 2.8.x stamp. A 2.8.x-stamped",
          "  game whose shipped viewer is an exact 2.9.x build fits this.",
          "- Hypothesis (c), pipeline rewriting: real, but it changes string literals in the viewer",
          "  (see below), not `project.json` stamps.", ""]
    rw = sum(1 for r in rows if r.get("pipeline_underscore_rewrite"))
    rp = sum(1 for r in rows if r.get("pipeline_relpath_rewrite"))
    L += ["## Pipeline rewrites seen in viewer bundles", "",
          f"- `\"project.json\"` -> `\"./project.json\"` (harmless): {rp} games.",
          f"- short string literals turned into fetched asset paths (`\"GET\"` -> `\"./js/GET.html\"`, `\"_\"` ->",
          f"  `\"./_.html\"` even inside ids such as `default_backpack_row`, `project.json` -> `js/project.json`):",
          f"  {rw} games. This breaks the XHR loader and id strings; a downloader bug, not author work.", ""]
    first = {}
    for k in ("viewerConfig", "smallerScreenPx", "minimizeTemplate"):
        for t in sorted(tags, key=vkey):
            if t.startswith("_"):
                continue
            if any(k in b["tok"] for b in tags[t]):
                first[k] = t
                break
    L.append("First tag whose bundle has the token: " + ", ".join(f"`{k}` {v}" for k, v in first.items()) + ".")
    L.append("")
    with open(path, "w") as f:
        f.write("\n".join(L))


if __name__ == "__main__":
    main()
