#!/usr/bin/env python3
"""Writes ICCPlus/src/lib/compat/field-versions.json from fieldver.py's result.json:
{field: first release} for dated, non-generic fields first shipped after v2.0.x.
Usage: python3 -I tools/fieldver/field_versions_json.py [path/to/result.json]"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, ".difftest/fieldver/result.json")
rows = json.load(open(src))["rows"]
out = {}
for r in rows:
    first = r.get("first")
    if not first or "generic" in r["note"] or first.startswith("v2.0."):
        continue
    out[r["field"]] = first.lstrip("v")
dst = os.path.join(ROOT, "ICCPlus/src/lib/compat/field-versions.json")
with open(dst, "w") as f:
    json.dump(dict(sorted(out.items())), f, indent=0)
    f.write("\n")
print(f"{len(out)} fields -> {dst}")
