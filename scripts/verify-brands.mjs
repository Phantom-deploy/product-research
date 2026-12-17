#!/usr/bin/env node
// Checks the site's Brands maths against data/brands.json (read only): research total, judge average and net margin.
// node scripts/verify-brands.mjs [--name hobbies]   Exit code 1 if anything differs by more than 0.05.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const window = {};
const nameAt = process.argv.indexOf('--name');
const NAME = nameAt > -1 ? process.argv[nameAt + 1] : 'brands';
new Function('window', fs.readFileSync(path.join(root, NAME === 'brands' ? 'js/brands-config.js' : `js/${NAME}-config.js`), 'utf8'))(window);
const B = window.BRANDS_CONFIG;
const srcArg = process.argv.slice(2).find((a, i, arr) => !a.startsWith('--') && arr[i - 1] !== '--name');
const data = JSON.parse(fs.readFileSync(srcArg || path.join(root, `data/${NAME}.json`), 'utf8'));
const list = Array.isArray(data) ? data : data.concepts;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
let bad = 0;
const r2 = (v) => Math.round(v * 100) / 100;
list.forEach((c) => {
  if (!c || typeof c !== 'object') return;
  let n = 0, d = 0;
  B.criteria.forEach((k) => { const v = c.scores && c.scores[k.key]; if (isNum(v) && v >= 0 && v <= 10) { n += v * k.weight; d += k.weight; } });
  const total = d ? r2(n / d) : null;
  const js = Object.values(c.judges || {}).map((j) => (j && typeof j === 'object' ? j.score : j)).filter((v) => isNum(v) && v >= 0 && v <= 10);
  const avg = js.length ? r2(js.reduce((s, v) => s + v, 0) / js.length) : null;
  const diffs = [];
  if (isNum(c.total) && isNum(total) && Math.abs(c.total - total) > 0.051) diffs.push(`total ${c.total} vs site ${total}`);
  if (isNum(c.judge_avg) && isNum(avg) && Math.abs(c.judge_avg - avg) > 0.051) diffs.push(`judge_avg ${c.judge_avg} vs site ${avg}`);
  const m = c.margin || {};
  if (isNum(m.avg_retail) && isNum(m.net_per_order) && isNum(m.net_margin_pct)) {
    const pct = (m.net_per_order / m.avg_retail) * 100, given = Math.abs(m.net_margin_pct) <= 1.5 ? m.net_margin_pct * 100 : m.net_margin_pct;
    if (Math.abs(pct - given) > 1) diffs.push(`net margin ${given.toFixed(1)}% vs net/retail ${pct.toFixed(1)}%`);
  }
  if (diffs.length) { bad++; console.log(`${c.id || c.slug}: ${diffs.join('; ')}`); }
});
const meta = data.meta || {};
if (isNum(meta.pass_bar) && meta.pass_bar !== B.passBar) { bad++; console.log(`pass bar: data ${meta.pass_bar}, config ${B.passBar}`); }
if (meta.weights) B.criteria.forEach((k) => { if (isNum(meta.weights[k.key]) && meta.weights[k.key] !== k.weight) { bad++; console.log(`weight ${k.key}: data ${meta.weights[k.key]}, config ${k.weight}`); } });
console.log(`${list.length} concepts checked, ${bad} difference(s).`);
process.exit(bad ? 1 : 0);
