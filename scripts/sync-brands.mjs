#!/usr/bin/env node
// Overnight sync check for the Brands section. Says what changed since the last check, read only.
//   node scripts/sync-brands.mjs [--save]
// Watches data/brands.json, HANDOFF.md and RESEARCH.md (in the project folder or site/).
// "done" is true once RESEARCH.md exists. Prints one JSON line. --save records this state in .sync-brands.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stateFile = path.join(root, '.sync-brands.json');
const files = {
  brands: path.join(root, 'data/brands.json'),
  handoff: path.join(root, '../HANDOFF.md'),
  research_root: path.join(root, '../RESEARCH.md'),
  research_site: path.join(root, 'RESEARCH.md'),
};
const now = {};
for (const [k, f] of Object.entries(files)) {
  try { const buf = fs.readFileSync(f); now[k] = { hash: crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12), mtime: fs.statSync(f).mtime.toISOString(), size: buf.length }; }
  catch (e) { now[k] = null; }
}
let prev = {};
try { prev = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch (e) { /* first run */ }
const changed = Object.keys(now).filter((k) => (now[k]?.hash ?? null) !== (prev[k]?.hash ?? null));
let meta = null, count = null;
try { const d = JSON.parse(fs.readFileSync(files.brands, 'utf8')); meta = d.meta || null; count = (Array.isArray(d) ? d : d.concepts || []).length; } catch (e) { meta = { error: 'brands.json unreadable: ' + e.message }; }
const done = !!(now.research_root || now.research_site);
const pacific = new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles', hour12: false });
console.log(JSON.stringify({ time: pacific, changed, done, concepts: count, meta }));
if (process.argv.includes('--save')) fs.writeFileSync(stateFile, JSON.stringify(now, null, 1));
