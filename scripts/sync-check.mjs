#!/usr/bin/env node
// Overnight sync check. Compares the research chat's files with the last check and says what changed.
//   node scripts/sync-check.mjs [--save]
// Watches data/products.json, ../research/scored.json and CHANGES.md (site/, project root or research/).
// Prints a JSON line: { time, changed: [...], complete, newest }. With --save it records this state.
// It only reads those files; it never writes them.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stateFile = path.join(root, '.sync-state.json');
const files = {
  products: path.join(root, 'data/products.json'),
  scored: path.join(root, '../research/scored.json'),
  changes_site: path.join(root, 'CHANGES.md'),
  changes_root: path.join(root, '../CHANGES.md'),
  changes_research: path.join(root, '../research/CHANGES.md'),
};
const now = {};
for (const [k, f] of Object.entries(files)) {
  try {
    const buf = fs.readFileSync(f);
    now[k] = { hash: crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12), mtime: fs.statSync(f).mtime.toISOString() };
  } catch (e) { now[k] = null; }
}
let prev = {};
try { prev = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch (e) { /* first run */ }
const changed = Object.keys(now).filter((k) => JSON.stringify(now[k]?.hash ?? null) !== JSON.stringify(prev[k]?.hash ?? null));
let complete = false, changesText = '';
for (const k of ['changes_site', 'changes_root', 'changes_research']) {
  if (!now[k]) continue;
  changesText = fs.readFileSync(files[k], 'utf8');
  // "research complete", "research is complete", "RESEARCH COMPLETE" and similar
  if (/research\s+(is\s+)?(now\s+)?(complete|completed|done|finished)/i.test(changesText)) complete = true;
}
const dataFiles = ['products', 'scored'].filter((k) => now[k]).sort((a, b) => now[b].mtime.localeCompare(now[a].mtime));
const pacific = new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles', hour12: false });
console.log(JSON.stringify({ time: pacific, changed, complete, newest: dataFiles[0] || null, files: now }));
if (process.argv.includes('--save')) fs.writeFileSync(stateFile, JSON.stringify(now, null, 1));
