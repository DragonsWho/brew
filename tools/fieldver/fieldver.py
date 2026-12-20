"""fieldver - date every project.json field by the first upstream ICC Plus release that knows it.

Run (stdlib only, re-runnable, downloads are cached):
    python3 -I tools/fieldver/fieldver.py [--repo-root .] [--corpus DIR] [--jobs 8]

Steps:
  1. Field universe: property names from ICCPlus/src/lib/store/types.ts (owner = the
     enclosing `type X = {`), zod keys from ICCPlus/src/lib/store/format/schema.ts, and
     keys of real project.json files found under --corpus (skips */optimized/*).
  2. Upstream tags of github.com/wahaha303/ICCPlus (GitHub API, v2.* only). Each tarball is
     fetched with curl into CACHE/tags/<tag>/; only the app JS bundles + index.html
     (top level and Viewer/, never Old/ or vendor chunks) are kept. Nothing downloaded is
     executed - files are only read as text.
  3. A field is "present" in a tag when the bundle contains it as an object key
     (`name:` / "name":) or a property access (`.name`). First tag with presence =
     first release. Generic short names are reported as "generic - not dated".
  4. Corpus cross-check: earliest top-level `version` among projects using the field with
     a non-empty value, and how many projects use it.
Writes docs/format-versions.md and CACHE/result.json.
"""
import argparse, json, os, re, subprocess, sys, tarfile, io
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor

def _main_root():
    """Main worktree root (git common dir): .difftest/ is shared there by all worktrees."""
    import subprocess
    here = os.path.dirname(os.path.abspath(__file__))
    try:
        common = subprocess.check_output(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
                                         cwd=here, text=True).strip()
        return os.path.dirname(common)
    except Exception:
        return os.path.dirname(os.path.dirname(here))


# Downloaded upstream tags + parsed key sets (local only, never in git).
CACHE = os.environ.get("FIELDVER_CACHE") or os.path.join(
    os.environ.get("DIFFTEST_WORK") or os.path.join(_main_root(), ".difftest"), "fieldver")
UA = "Mozilla/5.0 (X11; Linux x86_64) fieldver"
GENERIC = {"id", "text", "title", "index", "name", "type", "value", "image", "width", "height",
           "color", "start", "end", "data", "key", "isActive", "rows", "objects", "version",
           "scores", "styling", "words", "required", "requireds", "operator", "url", "size",
           "position", "length", "count", "number", "group", "groups", "parent", "label"}


def vkey(s):
    nums = re.findall(r"\d+", str(s))
    return tuple(int(n) for n in nums[:4]) if nums else None


def list_tags():
    path = os.path.join(CACHE, "tags.json")
    if os.path.exists(path):
        return json.load(open(path))
    tags = []
    for p in range(1, 6):
        out = subprocess.run(["curl", "-s", "-A", UA,
                              f"https://api.github.com/repos/wahaha303/ICCPlus/tags?per_page=100&page={p}"],
                             capture_output=True, text=True).stdout
        page = json.loads(out or "[]")
        if not page:
            break
        tags += [t["name"] for t in page]
    json.dump(tags, open(path, "w"))
    return tags


def keep(member):
    parts = member.split("/")[1:]
    if not parts or "Old" in parts or "LocalViewer" in parts:
        return False
    name = parts[-1]
    if len(parts) > 3:
        return False
    if name == "index.html" and len(parts) <= 2:
        return True
    return name.endswith(".js") and ("app" in name or name.startswith("chunk-") and "vendors" not in name
                                     or name == "core.js")


def fetch(tag):
    d = os.path.join(CACHE, "tags", tag)
    done = os.path.join(d, ".done")
    if os.path.exists(done):
        return tag
    os.makedirs(d, exist_ok=True)
    raw = subprocess.run(["curl", "-sL", "--max-time", "300", "-A", UA,
                          f"https://codeload.github.com/wahaha303/ICCPlus/tar.gz/refs/tags/{tag}"],
                         capture_output=True).stdout
    try:
        with tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz") as tf:
            n = 0
            for m in tf.getmembers():
                if m.isfile() and keep(m.name):
                    data = tf.extractfile(m).read()
                    safe = "__".join(m.name.split("/")[1:]).replace("..", "_")
                    open(os.path.join(d, safe), "wb").write(data)
                    n += 1
        open(done, "w").write(str(n))
    except Exception as e:  # noqa
        print("fetch failed", tag, e, file=sys.stderr)
    return tag


def legacy_text(tag):
    """App bundles of the original ICC kept upstream under Old/ (latest tag only)."""
    d = os.path.join(CACHE, "tags", "_old_" + tag)
    if not os.path.exists(os.path.join(d, ".done")):
        os.makedirs(d, exist_ok=True)
        raw = subprocess.run(["curl", "-sL", "--max-time", "300", "-A", UA,
                              f"https://codeload.github.com/wahaha303/ICCPlus/tar.gz/refs/tags/{tag}"],
                             capture_output=True).stdout
        with tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz") as tf:
            for m in tf.getmembers():
                b = m.name.split("/")
                if m.isfile() and "Old" in b and b[-1].startswith("app") and b[-1].endswith(".js"):
                    open(os.path.join(d, "__".join(b[1:])), "wb").write(tf.extractfile(m).read())
        open(os.path.join(d, ".done"), "w").write("1")
    return bundle_text("_old_" + tag)


def bundle_text(tag):
    d = os.path.join(CACHE, "tags", tag)
    buf = []
    for f in sorted(os.listdir(d)):
        if f.endswith((".js", ".html")):
            buf.append(open(os.path.join(d, f), encoding="utf-8", errors="replace").read())
    return "\n".join(buf)


def source_fields(root):
    fields = {}  # name -> set(owner)
    t = open(os.path.join(root, "ICCPlus/src/lib/store/types.ts"), encoding="utf-8").read()
    owner = None
    for line in t.splitlines():
        m = re.match(r"\s*export\s+(?:type|interface)\s+(\w+)", line)
        if m:
            owner = m.group(1)
            continue
        m = re.match(r"\s+(\w+)\??\s*:", line)
        if m and owner:
            fields.setdefault(m.group(1), set()).add(owner)
    s = open(os.path.join(root, "ICCPlus/src/lib/store/format/schema.ts"), encoding="utf-8").read()
    for m in re.finditer(r"(?<![\w.$])(\w+)\s*:\s*z\.", s):
        fields.setdefault(m.group(1), set()).add("schema")
    return fields


OWNER_BY_KEY = {"rows": "Row", "objects": "Choice", "addons": "Addon", "scores": "Score",
                "requireds": "Requireds", "pointTypes": "PointType", "styling": "styling",
                "groups": "Group", "words": "Word", "backpack": "Row(backpack)",
                "variables": "Variable", "achievements": "Achievement"}


def walk(o, owner, out, top=False):
    if isinstance(o, dict):
        for k, v in o.items():
            if top and k in ("version",):
                pass
            if v not in (None, "", [], {}, False, 0):
                out.add((k, owner))
            sub = OWNER_BY_KEY.get(k, owner + "." + k if len(owner) < 40 else owner)
            if isinstance(v, (dict, list)) and not re.fullmatch(r"\d+", k):
                walk(v, sub, out)
    elif isinstance(o, list):
        for x in o:
            walk(x, owner, out)


def scan_project(path):
    try:
        if os.path.getsize(path) > 400 * 1024 * 1024:
            return None
        j = json.load(open(path, encoding="utf-8", errors="replace"))
    except Exception:
        return None
    if not isinstance(j, dict):
        return None
    out = set()
    walk(j, "App", out, top=True)
    return str(j.get("version", "")), sorted(out)


def corpus(corpus_dir, jobs):
    cpath = os.path.join(CACHE, "corpus.json")
    if os.path.exists(cpath):
        return json.load(open(cpath))
    paths = []
    for dp, dn, fn in os.walk(corpus_dir):
        dn[:] = [x for x in dn if x != "optimized"]
        if "project.json" in fn:
            paths.append(os.path.join(dp, "project.json"))
    res = []
    with ProcessPoolExecutor(jobs) as ex:
        for r in ex.map(scan_project, paths, chunksize=4):
            if r:
                res.append(r)
    json.dump(res, open(cpath, "w"))
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo-root", default=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    ap.add_argument("--corpus", default="/data/uploader3/CYOA Harvester/games")
    ap.add_argument("--jobs", type=int, default=8)
    a = ap.parse_args()

    tags = [t for t in list_tags() if re.match(r"v2\.", t)]
    tags.sort(key=lambda t: (vkey(t), t))
    with ThreadPoolExecutor(a.jobs) as ex:
        list(ex.map(fetch, tags))
    tags = [t for t in tags if os.path.exists(os.path.join(CACHE, "tags", t, ".done"))
            and int(open(os.path.join(CACHE, "tags", t, ".done")).read() or 0) > 0]

    src = source_fields(a.repo_root)
    corp = corpus(a.corpus, a.jobs)
    use = {}  # field -> [count, minver, owners]
    for ver, pairs in corp:
        seen = set()
        for k, owner in pairs:
            u = use.setdefault(k, [0, None, set()])
            u[2].add(owner)
            if k not in seen:
                seen.add(k)
                u[0] += 1
                vk = vkey(ver)
                if vk and (u[1] is None or vk < vkey(u[1])):
                    u[1] = ver
    names = set(src) | {k for k in use if re.fullmatch(r"[A-Za-z_$][\w$]*", k)}

    KEY = re.compile(r"(?<![\w$])[\"']?([A-Za-z_$][\w$]*)[\"']?\s*:|\.([A-Za-z_$][\w$]*)")
    first = {}
    for t in tags:  # one tokenising pass per tag
        ids = {a or b for a, b in KEY.findall(bundle_text(t))}
        for f in names:
            if f not in first and f in ids:
                first[f] = t
    old_ids = {a or b for a, b in KEY.findall(legacy_text(tags[-1]))}
    hidden = 0
    rows = []
    for f in sorted(names):
        if f not in src and f not in first and f not in old_ids:
            hidden += 1  # corpus-only key unknown to any bundle: may be game data, keep out of the doc
            continue
        owners = sorted(src.get(f, set()))
        if f in use:
            owners += sorted(o for o in use[f][2] if o not in owners)[:3]
        cnt, minv = (use[f][0], use[f][1]) if f in use else (0, None)
        ft = first.get(f)
        note = []
        if f in GENERIC or len(f) <= 3:
            note.append("generic - not dated")
        if not ft and f in old_ids:
            note.append("legacy: only in original ICC code (Old/), not in ICC Plus bundles")
        elif not ft:
            note.append("not found in any bundle")
        if ft and minv and vkey(minv) < vkey(ft) and f not in GENERIC:
            note.append("CORPUS EARLIER than bundle")
        if f not in src:
            note.append("not in 2.11.4 types/schema")
        rows.append(dict(field=f, owner=", ".join(owners) or "?", first=ft, corpus=minv,
                         games=cnt, note="; ".join(note)))
    json.dump(dict(tags=tags, rows=rows), open(os.path.join(CACHE, "result.json"), "w"), indent=1)

    def sk(r):
        g = "generic" in r["note"]
        return (g, r["first"] is None, vkey(r["first"]) if r["first"] else (), r["field"].lower())
    rows.sort(key=sk)
    dated = sum(1 for r in rows if r["first"] and "generic" not in r["note"])
    gen = sum(1 for r in rows if "generic" in r["note"])
    nf = sum(1 for r in rows if not r["first"] and "generic" not in r["note"])
    inc = sum(1 for r in rows if "CORPUS EARLIER" in r["note"])
    L = ["# project.json field versions", "",
         "Generated by `tools/fieldver/fieldver.py` - do not edit by hand. Regenerate with",
         "`python3 -I tools/fieldver/fieldver.py` (downloads of upstream tags are cached).", "",
         "**Method.** Fields = property names in `ICCPlus/src/lib/store/types.ts` and zod keys in",
         "`format/schema.ts` (2.11.4 source) plus keys seen in local real-world project.json files.",
         f"For each of {len(tags)} upstream tags ({tags[0]} .. {tags[-1]}) of the built repo",
         "wahaha303/ICCPlus, the app bundles (creator + Viewer, excluding `Old/` and vendor chunks)",
         "are searched for the name as an object key or property access. First release = first tag",
         "with a hit. Earliest corpus version = lowest top-level `version` among local projects",
         "that use the field with a non-empty value.", "",
         "**Caveats.** Minified bundles keep keys, but a name can also hit unrelated code (DOM/CSS",
         "props, library code inside app chunks), so dates are an upper bound on false negatives",
         "and a lower bound under false positives; short/generic names are not dated. Pre-2.0 tags",
         "are not scanned, so `v2.0` effectively means 'v2.0 or earlier'. Project `version` is the",
         "version stamped by the creator that last saved the file, not when a field was written.",
         "Owner is the TS type (from types.ts) and/or the JSON path seen in the corpus.", "",
         "**Open question.** ~60 games stamped 2.8.4–2.8.x use `viewerConfig`, `smallerScreenPx`,",
         "`loading*`, `minimizeTemplate`, which no 2.8.x bundle of the built repo contains (checked by",
         "hand for v2.8.4). `saveToDisk` overwrites `version` on every save, so a stale stamp is not",
         "the obvious cause. Candidates: another save path that keeps `version`, or built-repo tags",
         "that do not match what was live on neocities at the time. Until resolved, prefer the",
         "bundle column.", "",
         f"Summary: {len(rows)} fields, {dated} dated, {gen} generic, {nf} not found in any bundle, "
         f"{inc} where the corpus is earlier than the bundle. {hidden} corpus-only keys unknown to every",
         "bundle and to the source are omitted (likely game data used as map keys).", "",
         "| field | owner object | first release (bundle) | earliest corpus version | games using it | note |",
         "|---|---|---|---|---|---|"]
    for r in rows:
        L.append(f"| `{r['field']}` | {r['owner']} | {r['first'] or '-'} | {r['corpus'] or '-'} | {r['games']} | {r['note']} |")
    out = os.path.join(a.repo_root, "docs", "format-versions.md")
    open(out, "w", encoding="utf-8").write("\n".join(L) + "\n")
    print("hidden", hidden)
    print(f"tags={len(tags)} fields={len(rows)} dated={dated} generic={gen} notfound={nf} inconsistent={inc}")


if __name__ == "__main__":
    main()
