/* Shared by brands.html (brands.js) and brand.html (brand.js): loading, cleaning, scoring, formatting and
   inline-SVG charts for the Brands section. Driven by window.BRANDS_CONFIG (js/brands-config.js).
   Uses window.PR from core.js. Exposed as window.BR.

   The research chat owns data/brands.json; the site never changes it. Anything malformed is handled here
   (and listed in c._issues, shown on the concept page) instead of being fixed in the data. */
(function () {
  'use strict';
  const B = window.BRANDS_CONFIG;
  // Which data file and pages this section uses (the Hobby Building Brand pages reuse this code with their own config).
  const FILE = B.dataFile || 'brands', LIST = B.listPage || 'brands.html', DETAIL = B.detailPage || 'brand.html';
  // Words the pages use, so one engine can serve Brands and the Hobby Building Brand pages.
  const COPY = Object.assign({
    one: 'concept', many: 'concepts', long: 'brand concept', niche: 'niche', niches: 'niches',
    lead: 'Each is scored on 7 weighted criteria and by a panel of blind judges.',
    emptyTitle: 'No brand research yet',
    emptyBody: 'The research chat is still working through niches. When it has written its findings and they have been imported, every brand concept appears here, grouped by niche, with judge scores, margins, competitors, a launch plan and blank templates to fill in.',
    scoreNote: 'Risk is scored so 10 means low risk.',
  }, B.copy || {});
  const { esc, isNum, EST, UNV, unlock, unlockFile } = window.PR;
  const CRIT = B.criteria;
  const CRIT_TOTAL = CRIT.reduce((s, c) => s + c.weight, 0);
  const has = (v) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
  const get = (o, path) => String(path).split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);

  // Every number filter: the configured metrics, then one per criterion.
  const METRICS = B.metrics.concat(CRIT.map((k) => ({ key: 'c_' + k.key, label: k.label, short: k.short, format: 'score', group: 'criteria', value: (c) => c.scores[k.key] })));
  const round2 = (v) => Math.round(v * 100) / 100;
  // Scores show one decimal, rounded half up (5.35 shows as 5.4, not 5.3 from floating point).
  const r1 = (v) => (Math.round(v * 10 + 1e-9) / 10).toFixed(1);
  const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
  const nicheId = (c) => slug(c.slug || c.niche);

  // ---------- cleaning ----------
  // A number from a number or a numeric string ("7", "$24.50", "22%"). Anything else: null.
  function num(v) {
    if (isNum(v)) return v;
    if (typeof v === 'string') { const m = v.replace(/[$,\s]/g, '').match(/^[~≈]?(-?\d+(?:\.\d+)?)%?$/); if (m) return parseFloat(m[1]); }
    return null;
  }
  function scoreOf(v, where, issues) {
    if (v === undefined || v === null || v === '') return null;
    if (typeof v === 'string' && /^unverified/i.test(v.trim())) return 'unverified';
    const n = num(v);
    if (n === null) { issues.push(`${where}: "${String(v).slice(0, 40)}" is not a score, shown as no data`); return null; }
    if (typeof v !== 'number') issues.push(`${where}: given as text ("${v}"), read as ${n}`);
    if (n < 0 || n > 10) { issues.push(`${where}: ${n} is outside 0 to 10, shown as no data and left out of the score`); return null; }
    return n;
  }
  const arr = (v) => (Array.isArray(v) ? v : has(v) ? [v] : []);

  function clean(raw, i, seen, reserved) {
    const issues = [];
    const c = Object.assign({}, raw);
    for (const k of ['niche', 'group', 'concept']) if (!has(c[k]) || typeof c[k] !== 'string') { if (has(c[k])) c[k] = String(c[k]); else { c[k] = k === 'group' ? 'Other' : k === 'niche' ? 'Unnamed niche' : '(no concept line)'; issues.push(`missing ${k}`); } }
    let id = typeof c.id === 'string' && /^[a-z0-9-]+$/.test(c.id) ? c.id : null;
    if (!id) { id = slug(c.id || c.slug || c.niche + '-' + (i + 1)); if (c.id !== undefined) issues.push(`id "${c.id}" is not lowercase-with-dashes, used "${id}"`); }
    if (seen.has(id)) { let n = 2; while (seen.has(id + '-' + n) || reserved.has(id + '-' + n)) n++; issues.push(`id "${id}" is used twice, this one is "${id}-${n}"`); id = id + '-' + n; }
    seen.add(id);
    c.id = id;
    c._niche = nicheId(c);

    const scores = {};
    const rawScores = c.scores && typeof c.scores === 'object' ? c.scores : {};
    CRIT.forEach((k) => { scores[k.key] = scoreOf(rawScores[k.key], `${k.label} score`, issues); });
    c.scores = scores;
    // The research agent's own scores before the margin recompute and the skeptic (optional, shown for comparison).
    if (c.research_scores && typeof c.research_scores === 'object') { const rs = {}; CRIT.forEach((k) => { rs[k.key] = scoreOf(c.research_scores[k.key], `first-pass ${k.label} score`, issues); }); c.research_scores = rs; }
    else c.research_scores = null;

    const judges = {};
    const rawJ = c.judges && typeof c.judges === 'object' ? c.judges : {};
    Object.keys(rawJ).forEach((jk) => {
      const j = rawJ[jk];
      const o = j && typeof j === 'object' ? Object.assign({}, j) : { score: j };
      const label = (B.judges.find((x) => x.key === jk) || {}).label || jk;
      o.score = scoreOf(o.score, `${label}'s score`, issues);
      o.reason = o.reason || o.note || o.notes || '';
      if (o.scores && typeof o.scores === 'object') { const s = {}; CRIT.forEach((k) => { s[k.key] = scoreOf(o.scores[k.key], `${label}'s ${k.label}`, issues); }); o.scores = s; }
      judges[jk] = o;
    });
    c.judges = judges;

    // Margin: the research gives percent (22) but a fraction (0.22) also happens. When retail and net are both
    // there, the site works the percent out from them so every concept is on the same footing.
    const m = c.margin && typeof c.margin === 'object' ? Object.assign({}, c.margin) : null;
    if (m) {
      ['avg_retail', 'avg_landed', 'net_per_order', 'net_margin_pct', 'fees', 'ad_cost', 'returns_cost', 'packaging'].forEach((k) => { if (has(m[k])) { const n = num(m[k]); if (n === null) issues.push(`margin ${k}: "${m[k]}" is not a number, left out`); m[k] = n; } });
      if (isNum(m.avg_retail) && m.avg_retail > 0 && isNum(m.net_per_order)) {
        const pct = (m.net_per_order / m.avg_retail) * 100;
        if (isNum(m.net_margin_pct) && Math.abs(m.net_margin_pct - pct) > 2 && Math.abs(m.net_margin_pct * 100 - pct) > 2) issues.push(`net margin given as ${m.net_margin_pct}, but net ÷ retail is ${pct.toFixed(1)}%; the site shows ${pct.toFixed(1)}%`);
        m.net_margin_pct = round2(pct);
      } else if (isNum(m.net_margin_pct) && Math.abs(m.net_margin_pct) <= 1 && m.net_margin_pct !== 0) {
        issues.push(`net margin ${m.net_margin_pct} read as a fraction (${(m.net_margin_pct * 100).toFixed(1)}%)`);
        m.net_margin_pct = round2(m.net_margin_pct * 100);
      }
    }
    c.margin = m;

    // Lists that should be lists. A single string becomes a one-item list.
    ['competitors', 'demand', 'starter_products', 'suppliers', 'sources', 'blocked_sites', 'risks', 'launch_plan', 'plan90'].forEach((k) => {
      if (has(c[k]) && !Array.isArray(c[k])) { issues.push(`${k} is not a list, shown as one item`); c[k] = [c[k]]; }
      c[k] = arr(c[k]).filter(has);
    });
    c.competitors = c.competitors.map((x) => (typeof x === 'object' ? Object.assign({}, x, { price_low: num(x.price_low), price_high: num(x.price_high) }) : { name: String(x) }));
    c.starter_products = c.starter_products.map((x) => (typeof x === 'object' ? Object.assign({}, x, { landed_cost: num(x.landed_cost), retail: num(x.retail) }) : { name: String(x) }));
    if (c.range_depth && typeof c.range_depth === 'object') {
      const raw = c.range_depth.count_estimate, n = num(raw);
      if (raw !== undefined && raw !== null && raw !== '' && n === null) issues.push(`range depth given as text ("${String(raw).slice(0, 60)}"); shown as written and left out of the range-depth filter`);
      c.range_depth = Object.assign({}, c.range_depth, { count_estimate: n, count_text: n === null && typeof raw === 'string' ? raw : null, examples: arr(c.range_depth.examples) });
    }
    if (c.brand && typeof c.brand === 'object') c.brand = Object.assign({}, c.brand, { names: arr(c.brand.names).map(String) });
    else c.brand = null;
    c.related_products = arr(c.related_products).filter((x) => x && typeof x === 'object' && x.id !== undefined);
    c._issues = issues;
    return c;
  }

  function prepare(rawList) {
    const seen = new Set();
    // Real ids keep their place: a duplicate's suffix never takes an id another concept already uses.
    const reserved = new Set((Array.isArray(rawList) ? rawList : []).map((r) => r && typeof r.id === 'string' && /^[a-z0-9-]+$/.test(r.id) ? r.id : null).filter(Boolean));
    const skipped = [];
    const list = [];
    (Array.isArray(rawList) ? rawList : []).forEach((r, i) => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) { skipped.push(i + 1); return; }
      list.push(clean(r, i, seen, reserved));
    });
    list.forEach((c, i) => {
      let n = 0, d = 0;
      CRIT.forEach((k) => { const v = c.scores[k.key]; if (isNum(v)) { n += v * k.weight; d += k.weight; } });
      c._total = d ? round2(n / d) : null;
      c._coverage = d / CRIT_TOTAL;
      const js = Object.values(c.judges).map((j) => j.score).filter(isNum);
      c._judgeCount = js.length;
      c._judgeAvg = js.length ? round2(js.reduce((s, v) => s + v, 0) / js.length) : null;
      c._judgeSpread = js.length > 1 ? round2(Math.max(...js) - Math.min(...js)) : null;
      // Until judging is done the research's stage is the truth (cut at the shortlist, or waiting for judges).
      const own = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
      const fromStage = typeof c.stage === 'string' ? own(B.stageStatus, c.stage.toLowerCase()) : null;
      if (fromStage) c.status = fromStage;
      if (typeof c.status !== 'string' || !own(B.statusLabels, c.status)) {
        if (c.status) c._issues.push(`verdict "${c.status}" is not one the site knows, worked out from the judges instead`);
        c.status = isNum(c._judgeAvg) ? (c._judgeAvg >= B.passBar ? 'pass' : 'dropped') : 'unjudged';
      }
      c._statusLabel = B.statusLabels[c.status];
      // The research also writes its own total and judge average: if the site's maths disagrees, say so.
      const rt = num(c.total), rj = num(c.judge_avg);
      if (isNum(rt) && isNum(c._total) && Math.abs(rt - c._total) > 0.051) c._issues.push(`the research total is ${rt}, the site works out ${c._total.toFixed(2)} from the scores; the site's figure is shown`);
      if (isNum(rj) && isNum(c._judgeAvg) && Math.abs(rj - c._judgeAvg) > 0.051) c._issues.push(`the research judge average is ${rj}, the site works out ${c._judgeAvg.toFixed(2)}; the site's figure is shown`);
      c._hay = [c.niche, c.group, c.concept, c.what_none_do, ...((c.brand && c.brand.names) || [])].filter((x) => typeof x === 'string').join(' ').toLowerCase();
      c._i = i;
    });
    // Rank: passed, closest, not judged yet, dropped; inside each by judge average, then research score.
    const order = { pass: 0, closest: 1, unjudged: 2, researching: 3, dropped: 4, cut: 5 };
    // Ties on the judge average keep the research's own order; unjudged concepts go by research score.
    list.slice().sort((a, b) => (order[a.status] ?? 4) - (order[b.status] ?? 4) || (b._judgeAvg ?? -1) - (a._judgeAvg ?? -1) || (isNum(a._judgeAvg) ? 0 : (b._total ?? -1) - (a._total ?? -1)) || a._i - b._i)
      .forEach((c, i) => { c._rank = i + 1; });
    list._skipped = skipped;
    return list;
  }

  // Unlocks with the password gate first (the product data, which every page needs for starter-product links),
  // then the brand data with the same key. The gate is never skipped, even when there is no brand data yet.
  // Test data: ?fixture on localhost or from disk loads samples/brands-fixture.js instead of the real data.
  async function load() {
    const p = await unlock();
    if (p.error) return { error: p.error };
    const fixture = new URLSearchParams(location.search).has('fixture') && (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname));
    let data;
    if (fixture) {
      await new Promise((res) => { const s = document.createElement('script'); s.src = 'samples/' + FILE + '-fixture.js'; s.onload = s.onerror = res; document.head.appendChild(s); });
      data = window[FILE.toUpperCase() + '_FIXTURE'];
      if (!data) return { products: p.products, missing: true };
    } else {
      const r = await unlockFile(FILE);
      if (r.missing) return { products: p.products, missing: true };
      if (r.error) return { error: r.error };
      data = r.data;
    }
    const rawList = Array.isArray(data) ? data : data && data.concepts;
    if (!Array.isArray(rawList)) return { products: p.products, missing: true, malformed: true };
    const concepts = prepare(rawList);
    return { products: p.products, concepts, meta: (data && !Array.isArray(data) && data.meta) || {}, fixture, skipped: concepts._skipped };
  }

  // ---------- formatting ----------
  function numText(format, v) {
    if (!isNum(v)) return '';
    switch (format) {
      case 'pct': return (v < 0 ? '−' : '') + Math.abs(v).toFixed(0) + '%';
      case 'money': return (v < 0 ? '−$' : '$') + Math.abs(v).toFixed(2);
      case 'int': return String(Math.round(v));
      case 'score': return r1(v);
      default: return String(v);
    }
  }
  const NONE = '<span class="none" aria-label="no data">–</span>';
  function metricHtml(m, c) {
    const v = m.value(c);
    if (v === 'unverified') return UNV;
    if (!isNum(v)) return NONE;
    return esc(numText(m.format, v)) + (m.estimated ? ' ' + EST : '');
  }
  const statusTag = (c) => `<span class="tag bt bt-${esc(c.status)}">${esc(c._statusLabel)}</span>`;
  // Mark for a figure's status: nothing for verified, "est." for estimated (and anything unlabelled), "unverified".
  // The research sometimes adds a reason after the status word, e.g. "unverified (affiliate site claim)".
  const statusOf = (status) => { const t = String(status || '').trim().toLowerCase(); return t.startsWith('unverified') ? 'unverified' : t.startsWith('verified') ? 'verified' : 'estimated'; };
  const statusNote = (status) => { const m = String(status || '').match(/^\s*(?:un)?(?:verified|estimated)\s*[:(\-\u2013]\s*(.+?)\)?\s*$/i); return m ? m[1] : ''; };
  const tagFor = (status) => { const st = statusOf(status); return st === 'verified' ? '' : st === 'unverified' ? ' ' + UNV : ' ' + EST; };
  const shade = (v) => (v >= 7 ? 't-hi' : v >= 4 ? 't-mid' : 't-lo');
  const scoreText = (v) => (isNum(v) ? r1(v) : v === 'unverified' ? 'unverified' : '–');

  // ---------- charts (inline SVG, no library) ----------
  // Seven small bars, one per criterion, highest weight first. For cards.
  function miniBars(c, h = 26) {
    const bw = 9, gap = 4, w = CRIT.length * (bw + gap) - gap;
    const bars = CRIT.map((k, i) => {
      const v = c.scores[k.key], x = i * (bw + gap);
      if (!isNum(v)) return `<rect class="t-na" x="${x + 0.5}" y="${h - 3.5}" width="${bw - 1}" height="3" rx="1"/>`;
      const bh = Math.max(2, Math.round((v / 10) * h));
      return `<rect class="${shade(v)}" x="${x}" y="${h - bh}" width="${bw}" height="${bh}" rx="2"/>`;
    }).join('');
    const said = CRIT.map((k) => `${k.short || k.label} ${scoreText(c.scores[k.key])}`).join(', ');
    return `<svg class="mini-bars" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Criteria scores: ${esc(said)}"><title>${esc(said)}</title>${bars}</svg>`;
  }

  // Horizontal 0-10 bars with value labels. rows: [{label, value, marks:[{key,label,value}]}]
  function scoreBars(rows, opts = {}) {
    const lw = opts.labelWidth || 178, bw = opts.barWidth || 300, rh = 30, w = lw + bw + 64, h = rows.length * rh + 20;
    const x = (v) => lw + (v / 10) * bw;
    const ticks = [0, 2, 4, 6, 8, 10].map((t) => `<line class="sc-grid" x1="${x(t)}" x2="${x(t)}" y1="0" y2="${h - 20}"/><text class="sc-tick" x="${x(t)}" y="${h - 5}" text-anchor="middle">${t}</text>`).join('');
    const bar = isNum(opts.bar) ? `<line class="pass-line" x1="${x(opts.bar)}" x2="${x(opts.bar)}" y1="0" y2="${h - 20}"/>` : '';
    const body = rows.map((r, i) => {
      const y = i * rh, v = r.value;
      const b = isNum(v)
        ? `<rect class="${r.cls || shade(v)}" x="${lw}" y="${y + 8}" width="${Math.max(3, (v / 10) * bw)}" height="14" rx="4"/><text class="sb-val" x="${x(10) + 10}" y="${y + 19}">${r1(v)}</text>`
        : `<rect class="t-na" x="${lw + 0.5}" y="${y + 8.5}" width="${bw - 1}" height="13" rx="4"/><text class="sb-val sb-na" x="${x(10) + 10}" y="${y + 19}">${v === 'unverified' ? 'unverified' : 'no data'}</text>`;
      const marks = (r.marks || []).filter((mk) => isNum(mk.value)).map((mk) => `<circle class="jm jm-${esc(mk.key)}" cx="${x(mk.value)}" cy="${y + 15}" r="3.5"><title>${esc(mk.label)}: ${mk.value}</title></circle>`).join('');
      return `<text class="sb-label${r.strong ? ' strong' : ''}" x="${lw - 12}" y="${y + 19}" text-anchor="end">${esc(r.label)}</text>${b}${marks}`;
    }).join('');
    const title = opts.title || 'Scores out of 10';
    return `<svg class="score-bars" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${ticks}${bar}${body}</svg>`;
  }

  // Where an average order's money goes, as one bar from $0 to the retail price, in a fixed hue order.
  // parts: [{label, value, est}], net: number. A loss (parts above retail) runs past the retail line, in red.
  function moneyBar(parts, retail) {
    const W = 560, H = 54, total = parts.reduce((s, p) => s + Math.max(0, p.value), 0);
    const net = retail - total;
    const max = Math.max(retail, total);
    const sx = (v) => (v / max) * W;
    let x = 0;
    const segs = parts.concat(net > 0 ? [{ label: 'Net profit', value: net, net: true }] : []).map((p, i) => {
      const w = sx(Math.max(0, p.value));
      const r = `<rect class="${p.net ? 'mb-net' : 'mb-' + i}" x="${x.toFixed(1)}" y="0" width="${Math.max(0, w - 2).toFixed(1)}" height="26" rx="3"><title>${esc(p.label)}: ${numText('money', p.value)}</title></rect>`;
      x += w;
      return r;
    }).join('');
    const rx = sx(retail);
    const line = `<line class="mb-retail" x1="${rx}" x2="${rx}" y1="-4" y2="32"/><text class="sc-tick" x="${Math.min(rx, W - 2)}" y="${H - 6}" text-anchor="${rx > W - 60 ? 'end' : 'middle'}">retail ${numText('money', retail)}</text><text class="sc-tick" x="0" y="${H - 6}">$0</text>`;
    const loss = net < 0 ? `<rect class="mb-loss" x="${rx}" y="0" width="${Math.max(0, sx(total) - rx)}" height="26" rx="3" fill-opacity="0.18"><title>Loss: ${numText('money', net)}</title></rect>` : '';
    return { svg: `<svg class="money-bar" viewBox="0 -4 ${W} ${H + 4}" role="img" aria-label="Split of an average order's price"><title>Split of an average order's price</title>${segs}${loss}${line}</svg>`, net };
  }

  // Judges on one 0-10 line each, with the pass bar. rows: [{label, value}]
  function judgeDots(rows, avg, opts = {}) {
    const lw = opts.labelWidth || 150, bw = opts.barWidth || 320, rh = 30, W = lw + bw + 60, H = rows.length * rh + (isNum(avg) ? rh : 0) + 20;
    const x = (v) => lw + (v / 10) * bw;
    let s = [0, 2, 4, 6, 8, 10].map((t) => `<line class="sc-grid" x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 20}"/><text class="sc-tick" x="${x(t)}" y="${H - 5}" text-anchor="middle">${t}</text>`).join('');
    s += `<line class="pass-line" x1="${x(B.passBar)}" x2="${x(B.passBar)}" y1="0" y2="${H - 20}"><title>Pass bar ${B.passBar}</title></line>`;
    rows.forEach((r, i) => {
      const y = i * rh + 15;
      s += `<text class="sb-label" x="${lw - 12}" y="${y + 4}" text-anchor="end">${esc(r.label)}</text><line class="jd-track" x1="${x(0)}" x2="${x(10)}" y1="${y}" y2="${y}"/>`;
      s += isNum(r.value) ? `<circle class="jd-dot ${r.value >= B.passBar ? 'up' : 'down'}" cx="${x(r.value)}" cy="${y}" r="6"><title>${esc(r.label)}: ${r.value}</title></circle><text class="sb-val" x="${x(10) + 10}" y="${y + 4}">${r1(r.value)}</text>`
        : `<text class="sb-val sb-na" x="${x(10) + 10}" y="${y + 4}">${r.value === 'unverified' ? 'unverified' : 'no score'}</text>`;
    });
    if (isNum(avg)) {
      const y = rows.length * rh + 15;
      s += `<text class="sb-label strong" x="${lw - 12}" y="${y + 4}" text-anchor="end">Average</text><line class="jd-track" x1="${x(0)}" x2="${x(10)}" y1="${y}" y2="${y}"/><rect class="jd-avg" x="${x(avg) - 7}" y="${y - 7}" width="14" height="14" rx="3" transform="rotate(45 ${x(avg)} ${y})"><title>Average ${avg}</title></rect><text class="sb-val strong" x="${x(10) + 10}" y="${y + 4}">${r1(avg)}</text>`;
    }
    return `<svg class="judge-dots" viewBox="0 0 ${W} ${H}" role="img" aria-label="Judge scores out of 10 against the pass bar of ${B.passBar}"><title>Judge scores out of 10, pass bar ${B.passBar}</title>${s}</svg>`;
  }

  // Price ranges: one line per row from low to high, with an optional reference price. rows: [{label, lo, hi}]
  function ranges(rows, ref, refLabel, opts = {}) {
    const vals = rows.flatMap((r) => [r.lo, r.hi]).concat(isNum(ref) ? [ref] : []).filter(isNum);
    if (!vals.length || Math.max(...vals) <= 0) return '';
    const max = Math.max(...vals) * 1.08, lw = opts.labelWidth || 170, bw = opts.barWidth || 320, rh = 28, W = lw + bw + 90, H = rows.length * rh + 24;
    const x = (v) => lw + (v / max) * bw;
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((s) => max / s <= 6) || 1000;
    let s = '';
    for (let t = 0; t <= max; t += step) s += `<line class="sc-grid" x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 24}"/><text class="sc-tick" x="${x(t)}" y="${H - 8}" text-anchor="middle">$${t}</text>`;
    rows.forEach((r, i) => {
      const y = i * rh + 14, lo = isNum(r.lo) ? r.lo : r.hi, hi = isNum(r.hi) ? r.hi : r.lo;
      const name = String(r.label);
      s += `<g><title>${esc(name)}: ${numText('money', lo)} to ${numText('money', hi)}</title><text class="sb-label" x="${lw - 12}" y="${y + 4}" text-anchor="end">${esc(name.length > (opts.cut || 24) ? name.slice(0, (opts.cut || 24) - 1) + '…' : name)}</text>`;
      const loss = r.directed && hi < lo;
      s += `<line class="rg-line${loss ? ' rg-loss' : ''}" x1="${x(lo)}" x2="${x(hi)}" y1="${y}" y2="${y}"/><circle class="rg-dot" cx="${x(lo)}" cy="${y}" r="4"/><circle class="rg-dot${loss ? ' rg-loss' : ''}" cx="${x(hi)}" cy="${y}" r="4"/>`;
      s += `<text class="sb-val${loss ? ' loss' : ''}" x="${lw + bw + 10}" y="${y + 4}">${lo === hi ? numText('money', lo) : loss ? numText('money', lo) + ' → ' + numText('money', hi) + ' (loss)' : numText('money', lo) + '–' + numText('money', hi).replace('$', '')}</text></g>`;
    });
    if (isNum(ref)) s += `<line class="pass-line" x1="${x(ref)}" x2="${x(ref)}" y1="0" y2="${H - 24}"/><text class="sc-melabel" x="${x(ref) + 4}" y="10">${esc(refLabel || '')} ${numText('money', ref)}</text>`;
    return `<svg class="ranges" viewBox="0 0 ${W} ${H}" role="img" aria-label="Price ranges"><title>Price ranges</title>${s}</svg>`;
  }

  // Overview: research score (across) against judge average (up), one dot per concept.
  function overviewScatter(list, onlyIds, opts = {}) {
    const pts = list.filter((c) => isNum(c._total) && isNum(c._judgeAvg));
    if (pts.length < 2) return '';
    const W = opts.W || 620, H = opts.H || 320, L = 46, R = 18, T = 14, Bm = 44;
    const x = (v) => L + (v / 10) * (W - L - R);
    const y = (v) => T + (1 - v / 10) * (H - T - Bm);
    let grid = '';
    for (let t = 0; t <= 10; t += 2) grid += `<line class="sc-grid" x1="${x(t)}" x2="${x(t)}" y1="${T}" y2="${H - Bm}"/><text class="sc-tick" x="${x(t)}" y="${H - Bm + 16}" text-anchor="middle">${t}</text><line class="sc-grid" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="sc-tick" x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`;
    const bar = `<line class="pass-line" x1="${L}" x2="${W - R}" y1="${y(B.passBar)}" y2="${y(B.passBar)}"/><text class="sc-melabel" x="${W - R}" y="${y(B.passBar) - 6}" text-anchor="end">pass bar ${B.passBar}</text>`;
    // Faded dots first, so the matching ones sit on top.
    const seenAt = new Map();
    const nudge = (c) => { const k = c._total.toFixed(2) + '|' + c._judgeAvg.toFixed(2); const n = seenAt.get(k) || 0; seenAt.set(k, n + 1); return n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 7 : 0; };
    const dots = pts.slice().sort((a, b) => (onlyIds ? +onlyIds.has(a.id) - +onlyIds.has(b.id) : 0)).map((c) => {
      const dim = onlyIds && !onlyIds.has(c.id) ? ' dim' : '';
      return `<a href="${DETAIL}?id=${encodeURIComponent(c.id)}" aria-label="${esc(c.niche)}: research ${r1(c._total)}, judges ${r1(c._judgeAvg)}"><circle class="ov-dot bt-${esc(c.status)}${dim}" cx="${(x(c._total) + nudge(c)).toFixed(1)}" cy="${y(c._judgeAvg).toFixed(1)}" r="6"><title>${esc(c.niche)}: research ${r1(c._total)}, judges ${r1(c._judgeAvg)}</title></circle></a>`;
    }).join('');
    return `<svg class="scatter ov" viewBox="0 0 ${W} ${H}" role="img" aria-label="Research score against judge average for each concept"><title>Research score (across) against judge average (up)</title>${grid}${bar}${dots}
      <text class="sc-axlabel" x="${(W + L) / 2}" y="${H - 6}" text-anchor="middle">Research score</text>
      <text class="sc-axlabel" transform="translate(13 ${(H - Bm) / 2}) rotate(-90)" text-anchor="middle">Judge average</text></svg>`;
  }

  window.BR = { r1, statusOf, statusNote, B, FILE, LIST, DETAIL, COPY, CRIT, CRIT_TOTAL, METRICS, has, get, slug, nicheId, num, prepare, load, numText, metricHtml, statusTag, tagFor, shade, scoreText, NONE, miniBars, scoreBars, moneyBar, judgeDots, ranges, overviewScatter };
})();
