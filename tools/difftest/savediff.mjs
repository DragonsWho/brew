#!/usr/bin/env node
// Compatibility probe without clicks (docs/compat.md, plan 4.4d): which fields does our editor change when it
// opens and saves a project? Every changed field is a place where the game's OWN (older) viewer could read the
// saved file differently from the original.
//
//   node savediff.mjs --editor <editor dist> [--tier quick|all] [--only <substr>] [--jobs 3] [--corpus old]
//
// Per game: original project.json vs the one our editor saves ("Save to Disk"), every differing leaf path.
// Paths are grouped by pattern (array indexes -> []) across games. Report: .difftest/savediff/<time>/report.json
// and a readable summary.md (field pattern, games, example old -> new).

import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { saveThroughEditor } from './editor-save.mjs';
import { ROOT, WORK, CHROME, CHROME_ARGS, args, loadCorpus } from './lib.mjs';

// All differing leaves (missing on one side counts), capped per game.
function diffs(a, b, p, out, cap) {
  if (out.length >= cap || JSON.stringify(a) === JSON.stringify(b)) return;
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) diffs(a[i], b[i], `${p}[${i}]`, out, cap);
  } else if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffs(a[k], b[k], `${p}.${k}`, out, cap);
  } else {
    out.push({ path: p || '.', old: JSON.stringify(a)?.slice(0, 80) ?? 'missing', new: JSON.stringify(b)?.slice(0, 80) ?? 'missing' });
  }
}

async function main() {
  const o = args(process.argv.slice(2));
  const editorDir = path.resolve(o.editor || path.join(ROOT, 'ICCPlus/dist'));
  const { games } = loadCorpus(o);
  const runDir = path.join(WORK, 'savediff', new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(runDir, { recursive: true });
  console.log(`savediff: ${games.length} games, editor ${editorDir}`);
  const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
  const results = [];
  let next = 0;
  async function worker() {
    while (next < games.length) {
      const g = games[next++];
      const r = { id: g.id, version: g.version };
      try {
        const orig = fs.readFileSync(g.path);
        if (orig.length > 45e6) throw new Error('over 45 MB, skipped');
        const saved = JSON.parse(await saveThroughEditor(browser, editorDir, orig));
        const out = [];
        diffs(JSON.parse(orig), saved, '', out, 400);
        r.diffs = out;
      } catch (e) { r.error = String(e).slice(0, 200); }
      results.push(r);
      console.log(`[${results.length}/${games.length}] ${(r.error ? 'error' : String(r.diffs.length)).padStart(5)} ${g.version} ${g.id}`);
    }
  }
  await Promise.all(Array.from({ length: Number(o.jobs || 3) }, worker));
  await browser.close();
  // group by pattern
  const pat = new Map();
  for (const r of results) for (const d of r.diffs || []) {
    const k = d.path.replace(/\[\d+\]/g, '[]');
    if (!pat.has(k)) pat.set(k, { pattern: k, games: new Set(), leaves: 0, example: `${d.old} -> ${d.new}`, versions: new Set() });
    const e = pat.get(k); e.games.add(r.id); e.leaves++; e.versions.add(r.version);
  }
  const rows = [...pat.values()].map((e) => ({ ...e, games: e.games.size, versions: [...e.versions].sort().join(' ') }))
    .sort((a, b) => b.games - a.games || b.leaves - a.leaves);
  fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify({ editorDir, results, patterns: rows }, null, 1));
  const md = ['# Fields our editor changes on open + save', '', `${results.length} games, ${results.filter((r) => r.diffs && r.diffs.length === 0).length} unchanged, ${results.filter((r) => r.error).length} errors.`, '',
    '| field pattern | games | leaves | versions | example (old -> new) |', '|---|---|---|---|---|',
    ...rows.map((e) => `| \`${e.pattern}\` | ${e.games} | ${e.leaves} | ${e.versions} | ${e.example.replace(/\|/g, '/')} |`)];
  fs.writeFileSync(path.join(runDir, 'summary.md'), md.join('\n') + '\n');
  console.log(`\n${rows.length} changed field patterns; summary: ${path.relative(ROOT, runDir)}/summary.md`);
}

await main();
