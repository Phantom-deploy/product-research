#!/usr/bin/env node
// Checks that the site's score and top list match the research's own numbers.
//   node scripts/verify.mjs [../research/scored.json]
// Uses the weights, reject rule and top-list rule in js/config.js on the raw research data,
// and compares with the research's total_available and top25. Read only.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2] || path.join(root, '../research/scored.json');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/config.js'), 'utf8'), sandbox);
const C = sandbox.window.CONFIG;
const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const R = Array.isArray(raw) ? raw : raw.products || [];
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const W = C.fields.filter((f) => f.weight);
const colOf = (f, r) => f.columns.find((c) => r[c] !== undefined);

const P = R.map((r) => {
  const p = { id: String(r.id) };
  for (const f of W) { const v = num(r[colOf(f, r)]); p[f.key] = v !== null && v >= 0 && v <= 10 ? v : null; }
  p.landed_cost = num(r.landed_cost); p.retail_median = num(r.retail_median); p.c_margin = num(r.margin); p.c_velocity = num(r.velocity); p.net_profit = num(r.net_profit);
  let n = 0, d = 0;
  for (const f of W) if (p[f.key] !== null) { n += f.weight * p[f.key]; d += f.weight; }
  p.exact = d ? n / d : null;
  p.score = d ? Math.round(p.exact * 100) / 100 : null; // rounded to 2 places for ranking, like the site and the research
  p.research = num(r.total_available);
  return p;
});
// The research rounds to 2 places (Python rounds halves differently), so allow half a cent of rounding.
const mism = P.filter((p) => p.research !== null && p.exact !== null && Math.abs(p.exact - p.research) > 0.0051);
// Ties keep file order (the research writes products in its rank order), as Array.sort is stable.
const top = P.filter((p) => !C.rejectIf(p) && C.topEligible(p) && p.score !== null).sort((a, b) => b.score - a.score).slice(0, C.topN).map((p) => p.id);
const rt = R.filter((r) => r.top25 === 'yes').map((r) => String(r.id));
const onlySite = top.filter((x) => !rt.includes(x)), onlyResearch = rt.filter((x) => !top.includes(x));
const weightSum = W.reduce((a, f) => a + f.weight, 0);
console.log(JSON.stringify({ products: R.length, criteria: W.length, weightSum, scoreMismatches: mism.length,
  examples: mism.slice(0, 3).map((p) => [p.id, +p.exact.toFixed(4), p.research]),
  top25Match: onlySite.length === 0 && onlyResearch.length === 0, onlySite, onlyResearch }));
process.exit(mism.length || onlySite.length || onlyResearch.length ? 2 : 0);
