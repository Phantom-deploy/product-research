/* One brand concept (brand.html?id=<id>): scorecard and judges, money, starter products, competitors,
   demand, launch plan, risks, blank templates to download, sources. Every block with no data is left out. */
(function () {
  'use strict';
  const { $, esc, isNum, ICON, UNV, EST, bindTheme, bindLock, prettyUrl, productUrl } = window.PR;
  const BR = window.BR;
  const { B, CRIT, has, get, numText, statusTag, tagFor, scoreText, NONE, scoreBars, moneyBar, judgeDots, ranges } = BR;

  const isUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u);
  const link = (u, text) => (isUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(text || prettyUrl(u))}</a>` : esc(text || u || ''));
  const money = (v) => numText('money', v);
  // Plain text from a string, number, list or small object (objects join their text fields, e.g. a sub-niche entry).
  const text = (v) => (typeof v === 'string' ? v : isNum(v) ? String(v) : Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : '')).filter(Boolean).join(', ') : v && typeof v === 'object' ? Object.values(v).map((x) => (typeof x === 'string' ? x : Array.isArray(x) ? x.filter((y) => typeof y === 'string').join(', ') : '')).filter(Boolean).join(' · ') : '');
  // Escaped text with any web address turned into a short link (the research often cites sources inline, in brackets).
  const rich = (s) => esc(s).replace(/\[?(https?:\/\/[^\s\]<>"]+?)\]?(?=[\s,;)]|\.(?:\s|$)|$)/g, (m, u) => `<a class="inline-src" href="${u}" target="_blank" rel="noopener noreferrer">${prettyUrl(u.replace(/&amp;/g, '&')).replace(/^([^/]+).*/, '$1')}</a>`);
  const list = (a) => (has(a) ? `<ul class="b-list">${a.map((s) => `<li>${rich(text(s))}</li>`).join('')}</ul>` : '');
  const para = (label, v) => (has(text(v)) ? `<div class="text-block"><h4>${esc(label)}</h4><p>${rich(text(v))}</p></div>` : '');
  const sec = (id, title, body, sub) => (body ? `<section class="b-sec rise" id="${id}" aria-labelledby="${id}-h"><h2 class="sec-h" id="${id}-h">${esc(title)}</h2>${sub ? `<p class="sec-sub">${sub}</p>` : ''}${body}</section>` : '');
  const DL = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg>';
  const WS = { fragmented: 'Fragmented sellers', 'special-thing': 'One special thing', none: 'No clear gap' };
  const texts = (c, section) => B.texts.filter((t) => t.section === section).map((t) => {
    const v = get(c, t.path);
    return t.type === 'list' ? (has(v) ? `<div class="text-block"><h4>${esc(t.label)}</h4>${list(Array.isArray(v) ? v : [v])}</div>` : '') : para(t.label, v);
  }).join('');

  let ALL = [], PRODUCTS = [];
  // Phones get chart layouts with a narrower label column instead of sideways scrolling.
  const NARROW = window.matchMedia('(max-width: 600px)').matches;
  const BAR_OPTS = NARROW ? { labelWidth: 140, barWidth: 170, cut: 17 } : {};
  // The money split: the research's own fees, ads and returns where given, otherwise the site's shared rule.
  function moneyParts(m) {
    const r = m.avg_retail, given = (k) => isNum(m[k]);
    const parts = [
      { label: 'Landed cost', value: m.avg_landed },
      { label: 'Payment fees', value: given('fees') ? m.fees : r * 0.03, site: !given('fees') },
      { label: 'Ads', value: given('ad_cost') ? m.ad_cost : Math.max(8, r * 0.35), site: !given('ad_cost') },
      { label: 'Returns', value: given('returns_cost') ? m.returns_cost : r * 0.08, site: !given('returns_cost') },
    ].concat(given('packaging') ? [{ label: 'Packaging', value: m.packaging }] : []);
    return { parts, net: r - parts.reduce((s, p) => s + Math.max(0, p.value), 0) };
  }
  const hasSplit = (m) => m && isNum(m.avg_retail) && m.avg_retail > 0 && isNum(m.avg_landed);

  function hero(c) {
    const names = (c.brand && c.brand.names) || [];
    const m = c.margin || {};
    const tags = [statusTag(c), c.whitespace_type ? `<span class="tag">${esc(WS[c.whitespace_type] || c.whitespace_type)}</span>` : '',
      c.all_in_one_exists ? `<span class="tag">One-stop shop exists: ${esc(c.all_in_one_exists)}</span>` : '',
      c.trend_direction ? `<span class="tag">Trend: ${esc(c.trend_direction)}</span>` : '',
      typeof c.stage === 'string' && c.stage ? `<span class="tag">Stage: ${esc(c.stage)}</span>` : ''].join('');
    const verdict = texts(c, 'verdict');
    const fig = (label, v, extra = '') => `<div class="b-fig"><dt>${label}</dt><dd>${v}${extra}</dd></div>`;
    const marginEst = m.status === 'verified' ? '' : ' ' + EST;
    return `<header class="b-hero rise">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="${BR.LIST}#/">${esc(BR.B.sectionLabel || 'Brands')}</a><span aria-hidden="true">/</span><span>${esc(c.group)}</span>${ALL.filter((x) => x._niche === c._niche).length > 1 ? `<span aria-hidden="true">/</span><a href="${BR.LIST}#/niche/${esc(c._niche)}">${esc(c.niche)}</a>` : ''}</nav>
      <h1 class="b-title" id="b-name">${esc(c.niche)}</h1>
      <p class="b-lead"><span class="sr-only">${esc(BR.COPY.long.charAt(0).toUpperCase() + BR.COPY.long.slice(1))}: </span>${esc(c.concept)}</p>
      <div class="b-tags">${tags}</div>
      ${verdict ? `<div class="b-verdict">${verdict}</div>` : ''}
      ${names.length ? `<p class="b-names">Name ideas: ${names.map((n) => `<b>${esc(n)}</b>`).join(', ')} <span class="unv" title="Not checked for trademarks or free domains">not checked</span></p>` : ''}
      ${isNum(c._total) || isNum(c._judgeAvg) || c.competitors.length || c.starter_products.length || c.demand.length || (c.margin && isNum(c.margin.avg_retail)) ? '' : `<p class="b-nodata">No research for this ${esc(BR.COPY.one)} yet. Only its name and group are in the data.</p>`}
      <dl class="b-figs">
        ${isNum(c._judgeAvg) ? fig('Judge average', `<span class="b-big">${scoreText(c._judgeAvg)}</span>`, '<span class="of">/10</span>') : ''}
        ${!isNum(c._total) ? '' : fig('Research score', `<span class="b-big">${scoreText(c._total)}</span>`, isNum(c._total) ? `<span class="of">/10</span>${c._coverage < 0.999 ? `<span class="partial">from ${CRIT.filter((k) => isNum(c.scores[k.key])).length} of ${CRIT.length} criteria</span>` : ''}` : '')}
        ${isNum(m.net_margin_pct) ? fig(hasSplit(m) && Math.abs((moneyParts(m).net / m.avg_retail) * 100 - m.net_margin_pct) > 1 ? 'Net margin (research figure)' : 'Net margin', `<span class="b-big${m.net_margin_pct < 0 ? ' loss' : ''}">${numText('pct', m.net_margin_pct)}</span>`, marginEst) : ''}
        ${isNum(m.net_per_order) ? fig(hasSplit(m) && Math.abs(moneyParts(m).net - m.net_per_order) > 0.5 ? 'Net per order (research figure)' : 'Net per order', `<span class="b-big${m.net_per_order < 0 ? ' loss' : ''}">${money(m.net_per_order)}</span>`, marginEst) : ''}
        ${isNum(c._total) || isNum(c._judgeAvg) ? `<div class="b-fig"><dt>Rank</dt><dd><span class="b-big">#${c._rank}</span><span class="of"> of ${ALL.length}</span></dd></div>` : ''}
      </dl>
    </header>`;
  }

  function scorecard(c) {
    const judgeList = Object.entries(c.judges);
    const marksFor = (k) => judgeList.filter(([, j]) => j.scores && isNum(j.scores[k])).map(([jk, j]) => ({ key: jk, label: (B.judges.find((x) => x.key === jk) || {}).label || jk, value: j.scores[k] }));
    const first = (k) => (c.research_scores && isNum(c.research_scores[k]) && c.research_scores[k] !== c.scores[k] ? [{ key: 'first', label: 'First-pass score, before the skeptic and the margin recompute', value: c.research_scores[k] }] : []);
    const rows = CRIT.map((k) => ({ label: `${k.short || k.label} · ${k.weight}%`, value: c.scores[k.key], marks: marksFor(k.key).concat(first(k.key)) }));
    const anyFirst = CRIT.some((k) => first(k.key).length);
    const anyMarks = rows.some((r) => r.marks.some((mk) => mk.key !== 'first'));
    const den = CRIT.filter((k) => isNum(c.scores[k.key])).reduce((s, k) => s + k.weight, 0);
    const reasons = c.score_reasons && typeof c.score_reasons === 'object' ? c.score_reasons : {};
    const table = `<table><thead><tr><th>Criterion</th><th class="num">Weight</th><th class="num">Score</th><th class="num">Points</th><th>Why</th></tr></thead><tbody>${CRIT.map((k) => {
      const v = c.scores[k.key];
      return `<tr><th scope="row">${esc(k.label)}</th><td class="num">${k.weight}%</td><td class="num">${isNum(v) ? v.toFixed(1) : v === 'unverified' ? UNV : NONE}</td><td class="num">${isNum(v) && den ? ((v * k.weight) / den).toFixed(2) : NONE}</td><td>${esc(text(reasons[k.key]))}</td></tr>`;
    }).join('')}<tr class="tot"><th scope="row">Research score</th><td class="num">${den}%</td><td class="num">${scoreText(c._total)}</td><td class="num">${isNum(c._total) ? c._total.toFixed(2) : NONE}</td><td>${den && den < BR.CRIT_TOTAL ? `Only ${den}% of the weight had a score; the rest is left out, never counted as zero.` : ''}</td></tr></tbody></table>`;

    const jRows = B.judges.map((j) => ({ label: j.label, value: c.judges[j.key] ? c.judges[j.key].score : null }))
      .concat(judgeList.filter(([k]) => !B.judges.some((j) => j.key === k)).map(([k, j]) => ({ label: k.replace(/_/g, ' '), value: j.score })));
    const jHas = jRows.some((r) => isNum(r.value));
    const sk = c.skeptic && typeof c.skeptic === 'object' ? c.skeptic : null;
    const skeptic = !!(sk && (sk.verdict || has(sk.kill_points) || sk.revision));
    const reasonsJ = judgeList.filter(([, j]) => j.reason || j.verdict).map(([k, j]) => `<div class="text-block"><h4>${esc((B.judges.find((x) => x.key === k) || {}).label || k)}${j.verdict ? ` <span class="tag">${esc(text(j.verdict))}</span>` : ''}</h4>${j.reason ? `<p>${rich(text(j.reason))}</p>` : ''}</div>`).join('');
    const judgeBlock = jHas ? `<div class="viz wide"><h3>Blind judge panel</h3>
      <p class="viz-subtitle">Each judge scored the ${esc(BR.COPY.one)} without seeing the research score or the other judges. The dashed line is the pass bar (${B.passBar}).${isNum(c._judgeSpread) ? ` They disagree by <b>${c._judgeSpread.toFixed(1)}</b> points${c._judgeSpread >= 2 ? ', which is a lot' : ''}.` : ''}</p>
      ${judgeDots(jRows, c._judgeAvg, BAR_OPTS)}<ul class="legend legend-row shade-key"><li><span class="sw jd-up"></span>at or above the pass bar</li><li><span class="sw t-lo"></span>below it</li><li><span class="sw sw-avg"></span>average</li></ul>${reasonsJ ? `<div class="texts j-reasons">${reasonsJ}</div>` : ''}</div>`
      : '';

    const skBlock = skeptic ? `<div class="viz wide"><h3>Combined skeptic verdict</h3>
      <p class="viz-subtitle">Fresh reviewers who had not seen the research tried to knock the idea down with evidence.${sk.verdict ? ` Verdict: <b>${esc(text(sk.verdict))}</b>.` : ''}</p>
      ${has(sk.kill_points) ? `<h4 class="viz-sub">Strongest objections</h4>${list([].concat(sk.kill_points))}` : ''}
      ${sk.revision ? `<h4 class="viz-sub">What changed because of it</h4><p>${rich(text(sk.revision))}</p>` : ''}
      ${c.original_concept && c.original_concept !== c.concept ? `<h4 class="viz-sub">The original pitch</h4><p class="muted">${esc(text(c.original_concept))}</p>` : ''}
      ${has(sk.sources) ? `<h4 class="viz-sub">Its sources</h4><ul class="linklist">${[].concat(sk.sources).filter(isUrl).map((u) => `<li>${link(u)}</li>`).join('')}</ul>` : ''}</div>` : '';

    const anyScore = CRIT.some((k) => isNum(c.scores[k.key]));
    const skepticRan = !!(c.skeptic && typeof c.skeptic === 'object');
    if (!anyScore && !judgeBlock && !skBlock) return '';
    return `<div class="viz-grid">
      ${anyScore ? `<div class="viz wide"><h3>Seven criteria, 0 to 10</h3>
        <p class="viz-subtitle">The research score is the weighted average of the criteria that have a score. ${esc(BR.COPY.scoreNote)}${anyFirst ? ` Rings show the first-pass score where ${skepticRan ? 'the skeptic review or the margin recompute' : 'the margin recompute'} changed it.` : ''}</p>
        ${scoreBars(rows, Object.assign({ title: 'Criteria scores out of 10' }, BAR_OPTS))}
        <ul class="legend legend-row shade-key"><li><span class="sw t-hi"></span>7 or more</li><li><span class="sw t-mid"></span>4 to 6.9</li><li><span class="sw t-lo"></span>under 4</li><li><span class="sw t-na"></span>no score</li>${anyFirst ? '<li><span class="sw sw-ring"></span>first-pass score</li>' : ''}${anyMarks ? '<li><span class="sw sw-judge"></span>a judge’s score</li>' : ''}</ul>
        <details class="viz-table"><summary>Weights, points and the reason for each score</summary>${table}</details>
      </div>` : ''}
      ${judgeBlock}${skBlock}
    </div>`;
  }

  // ---------- sourcing deep dive (only where the research did one) ----------
  function deepDive(c) {
    const d = c.deep_dive && typeof c.deep_dive === 'object' ? c.deep_dive : null;
    if (!d) return '';
    const pct = (v) => (isNum(v) ? numText('pct', Math.abs(v) <= 1 && v !== 0 ? v * 100 : v) : NONE);
    const rows = arr(d.bundle_margin).filter((b) => b && typeof b === 'object').map((b) => `<tr><th scope="row">${isNum(BR.num(b.retail)) ? money(BR.num(b.retail)) : NONE}</th><td class="num${BR.num(b.net_per_order) < 0 ? ' loss' : ''}">${isNum(BR.num(b.net_per_order)) ? money(BR.num(b.net_per_order)) : NONE}${tagFor(b.status)}</td><td class="num">${pct(BR.num(b.net_margin_pct))}${tagFor(b.status)}</td></tr>`).join('');
    const table = rows ? `<div class="viz"><h3>Bundle price points</h3><p class="viz-subtitle">Net per order at each bundle price, with the same margin rule as every concept.</p><div class="table-wrap b-table"><table><thead><tr><th>Bundle price</th><th class="num">Net per order</th><th class="num">Net margin</th></tr></thead><tbody>${rows}</tbody></table></div>${d.assumptions ? `<p class="viz-note">${rich(text(d.assumptions))}</p>` : ''}</div>` : '';
    const prices = arr(d.competitor_prices).length ? `<div class="text-block"><h4>Competitor prices</h4>${list(arr(d.competitor_prices))}</div>` : '';
    const report = typeof d.report === 'string' && d.report ? (isUrl(d.report) ? `<p class="muted">Full report: ${link(d.report)}</p>` : `<p class="muted">Full report: <code>${esc(d.report)}</code> in the project folder (not published on the site).</p>`) : '';
    const body = [para('What it found', d.summary), para('Advice', d.advice)].join('');
    return [body ? `<div class="texts">${body}</div>` : '', table, !rows && d.assumptions ? para('Assumptions', d.assumptions) : '', prices ? `<div class="texts">${prices}</div>` : '', report].join('');
  }
  const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);

  // ---------- money ----------
  function moneyBlock(c) {
    const m = c.margin;
    if (!hasSplit(m)) {
      return m && (isNum(m.net_per_order) || isNum(m.net_margin_pct) || m.assumptions) ? `<div class="viz"><h3>Margin</h3><dl class="kv">${isNum(m.net_per_order) ? `<dt>Net per order</dt><dd>${money(m.net_per_order)}${tagFor(m.status)}</dd>` : ''}${isNum(m.net_margin_pct) ? `<dt>Net margin</dt><dd>${numText('pct', m.net_margin_pct)}${tagFor(m.status)}</dd>` : ''}</dl>${m.assumptions ? `<p class="viz-note">Research notes: ${esc(text(m.assumptions))}</p>` : ''}</div>` : '';
    }
    const r = m.avg_retail;
    const { parts } = moneyParts(m);
    const { svg, net } = moneyBar(parts, r);
    const siteParts = parts.filter((p) => p.site).map((p) => p.label.toLowerCase());
    const differs = isNum(m.net_per_order) && Math.abs(m.net_per_order - net) > 0.5;
    const legend = parts.map((p, i) => `<li><span class="sw mb-${i}"></span>${esc(p.label)}<span class="lg-val">${money(p.value)}${p.site ? ' ' + EST : ''}</span></li>`).join('')
      + `<li><span class="sw ${net >= 0 ? 'mb-net' : 'mb-loss'}"></span>${net >= 0 ? 'Net profit' : 'Loss'}<span class="lg-val${net < 0 ? ' loss' : ''}">${money(isNum(m.net_per_order) && Math.abs(m.net_per_order - net) <= 0.5 ? m.net_per_order : net)}</span></li>`;
    return `<div class="viz wide"><h3>Where an average order’s money goes ${EST}</h3>
      <p class="viz-subtitle">Average retail ${money(r)}, average landed cost ${money(m.avg_landed)}${m.status === 'verified' ? '' : ' (both estimated)'}.${siteParts.length ? ` The site worked out ${siteParts.join(', ')} with the same rules for every ${esc(BR.COPY.one)} (below).` : ''}${differs ? ` The research data gives ${money(m.net_per_order)} net per order.` : ''}${isNum(m.research_net_per_order) && Math.abs(m.research_net_per_order - net) > 0.5 ? ` The research agent’s first estimate was ${money(m.research_net_per_order)}${isNum(m.research_net_margin_pct) ? ` (${numText('pct', Math.abs(m.research_net_margin_pct) <= 1 ? m.research_net_margin_pct * 100 : m.research_net_margin_pct)})` : ''}, before the shared margin rule was applied.` : ''}${m.basis ? ` Averages from ${esc(text(m.basis))}.` : ''}</p>
      ${svg}<ul class="legend legend-row">${legend}</ul>
      ${m.assumptions ? `<p class="viz-note">Research notes: ${esc(text(m.assumptions))}</p>` : ''}
      <details class="viz-table"><summary>The site’s margin rules</summary>${list(B.assumptions)}</details></div>`;
  }

  // ---------- starter products ----------
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  function matchesFor(s) {
    const out = new Map();
    [].concat(s.product_ids || []).forEach((id) => { const p = PRODUCTS.find((x) => x.id === String(id)); out.set(String(id), p ? { p, how: 'linked' } : { id: String(id), how: 'missing' }); });
    [].concat(s.product_links || []).forEach((l) => { const id = String(l && typeof l === 'object' ? l.id : l); const p = PRODUCTS.find((x) => x.id === id); if (!out.has(id)) out.set(id, p ? { p, how: 'linked' } : { id, how: 'missing' }); });
    if (!out.size && s.name) { const n = norm(s.name); const p = PRODUCTS.find((x) => norm(x[window.PR.C.nameField]) === n); if (p) out.set(p.id, { p, how: 'same name' }); }
    return [...out.values()];
  }
  function starters(c) {
    const sp = c.starter_products;
    if (!sp.length) return related(c);
    const anyMatch = sp.some((s) => matchesFor(s).length);
    const rows = sp.map((s) => {
      const ms = matchesFor(s).map((x) => x.p
        ? `<a href="${esc(productUrl(x.p.id))}" target="_blank" rel="noopener">#${esc(x.p.id)} ${esc(x.p[window.PR.C.nameField] || '')}<span class="sr-only"> (opens in a new tab)</span></a>${x.how === 'same name' ? ' <span class="muted">(same name)</span>' : ''}`
        : `<span class="muted">#${esc(x.id)} is not in the product list</span>`).join('<br>');
      const margin = isNum(s.retail) && isNum(s.landed_cost) && s.retail > 0 ? `${Math.round(((s.retail - s.landed_cost) / s.retail) * 100)}%${BR.statusOf(s.status) === 'verified' ? '' : ' ' + EST}` : NONE;
      return `<tr><th scope="row">${esc(text(s.name) || 'Unnamed')}</th>
        <td class="num">${isNum(s.retail) ? money(s.retail) + tagFor(s.status) : NONE}</td>
        <td class="num">${isNum(s.landed_cost) ? money(s.landed_cost) + tagFor(s.status) : NONE}</td>
        <td class="num">${margin}</td>
        <td>${isUrl(s.supplier_url) ? link(s.supplier_url, 'Supplier listing') : /^unverified/i.test(String(s.supplier_url || '')) ? UNV : NONE}</td>
        ${anyMatch ? `<td>${ms || '<span class="muted">none</span>'}</td>` : ''}</tr>`;
    }).join('');
    const table = startersTable(rows, anyMatch);
    const chartRows = sp.filter((s) => isNum(s.retail) && isNum(s.landed_cost)).map((s) => ({ label: text(s.name) || 'Unnamed', lo: s.landed_cost, hi: s.retail, directed: true }));
    const chart = chartRows.length ? `<div class="viz"><h3>Landed cost to retail price${sp.some((s) => BR.statusOf(s.status) !== 'verified') ? ' ' + EST : ''}</h3><p class="viz-subtitle">Left dot: what one unit costs delivered. Right dot: the retail price. The line between is the gross margin before fees and ads.</p>${ranges(chartRows, null, '', BAR_OPTS)}</div>` : '';
    const landedNote = (s) => s.landed_cost_note || s.landed_note, statusExtra = (s) => s.status_note || BR.statusNote(s.status);
    const priceNotes = sp.filter((s) => landedNote(s) || s.retail_note || statusExtra(s)).map((s) => `<li><b>${esc(text(s.name) || 'Unnamed')}</b>${s.retail_note ? ` <span class="muted">· retail:</span> ${rich(text(s.retail_note))}` : ''}${landedNote(s) ? ` <span class="muted">· landed:</span> ${rich(text(landedNote(s)))}` : ''}${statusExtra(s) ? ` <span class="muted">· note:</span> ${rich(text(statusExtra(s)))}` : ''}</li>`).join('');
    const notes = priceNotes ? `<details class="viz-table"><summary>Where these prices come from</summary><ul class="b-list">${priceNotes}</ul></details>` : '';
    return `${table}${notes}${chart}${related(c)}`;
  }
  function related(c) {
    const rel = c.related_products.map((r) => { const p = PRODUCTS.find((x) => x.id === String(r.id)); return p ? `<li><a href="${esc(productUrl(p.id))}" target="_blank" rel="noopener">#${esc(p.id)} ${esc(p[window.PR.C.nameField] || text(r.name))}<span class="sr-only"> (opens in a new tab)</span></a>${r.why ? ` <span class="muted">· ${esc(text(r.why))}</span>` : ''}</li>` : `<li><span class="muted">#${esc(String(r.id))} ${esc(text(r.name))} (not in the product list)</span></li>`; }).join('');
    return rel ? `<div class="text-block rel"><h4>Related products already in the list</h4><p class="muted">Not the same items, but they would fit this brand.</p><ul class="b-list">${rel}</ul></div>` : '';
  }
  function startersTable(rows, anyMatch) {
    return `<div class="table-wrap b-table"><table><thead><tr><th>Starter product</th><th class="num">Retail</th><th class="num">Landed</th><th class="num">Gross margin</th><th>Supplier</th>${anyMatch ? '<th>In the product list</th>' : ''}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  // ---------- competitors ----------
  function competitors(c) {
    const cs = c.competitors;
    const priced = cs.filter((x) => isNum(x.price_low) || isNum(x.price_high));
    const chart = priced.length >= 2 ? `<div class="viz"><h3>Competitor price ranges</h3><p class="viz-subtitle">Lowest to highest price seen in each store${c.margin && isNum(c.margin.avg_retail) ? `, against this ${esc(BR.COPY.one)}’s average retail price (dashed)` : ''}.${priced.some((x) => x.status !== 'verified') ? ' ' + EST : ''}</p>${ranges(priced.map((x) => ({ label: text(x.name) || prettyUrl(x.url), lo: x.price_low, hi: x.price_high })), c.margin && c.margin.avg_retail, 'our retail', BAR_OPTS)}</div>` : '';
    const hasPrice = cs.some((x) => has(text(x.price_range)));
    const table = cs.length ? `<div class="table-wrap b-table"><table><thead><tr><th>Competitor</th><th>What they sell</th>${hasPrice ? '<th>Price</th>' : ''}<th>Notes</th></tr></thead><tbody>${cs.map((x) => `<tr><th scope="row">${link(x.url, text(x.name) || x.url)}${x.status && BR.statusOf(x.status) !== 'verified' ? tagFor(x.status) : ''}</th><td>${esc(text(x.what_they_sell))}</td>${hasPrice ? `<td>${esc(text(x.price_range)) || NONE}</td>` : ''}<td>${esc(text(x.notes))}</td></tr>`).join('')}</tbody></table></div>` : '';
    const body = texts(c, 'competitors');
    return [body ? `<div class="texts">${body}</div>` : '', table, chart].join('');
  }

  // ---------- demand ----------
  function demand(c) {
    const d = c.demand.filter((x) => x && typeof x === 'object' ? has(x.claim) : has(x));
    const counts = { verified: 0, estimated: 0, unverified: 0 };
    d.forEach((x) => { counts[typeof x === 'object' ? BR.statusOf(x.status) : 'estimated']++; });
    const evidence = d.length ? `<p class="evi">${Object.entries(counts).filter(([, n]) => n).map(([k, n]) => `<span class="evi-${k}">${n} ${k}</span>`).join('<span aria-hidden="true"> · </span>')}</p>` : '';
    const rows = d.map((x) => typeof x === 'object' ? `<li>${esc(text(x.claim))}${tagFor(x.status)}${isUrl(x.source) ? ` <span class="muted">·</span> ${link(x.source, 'source')}` : x.source ? ` <span class="muted">(${esc(text(x.source))})</span>` : ''}</li>` : `<li>${esc(text(x))} ${EST}</li>`).join('');
    const rd = c.range_depth || {};
    const body = [d.length ? `<div class="text-block"><h4>Demand evidence</h4>${evidence}<ul class="b-list">${rows}</ul></div>` : '',
      texts(c, 'demand'),
      has(rd.examples) || isNum(rd.count_estimate) || rd.count_text ? `<div class="text-block"><h4>Range depth${isNum(rd.count_estimate) ? `: about ${rd.count_estimate} products could join later` : ''} ${EST}</h4>${rd.count_text ? `<p>${rich(rd.count_text)}</p>` : ''}${list(rd.examples)}</div>` : ''].join('');
    return body ? `<div class="texts">${body}</div>` : '';
  }

  // ---------- plan and risks ----------
  function plan(c) {
    const steps = c.launch_plan.map((s) => typeof s === 'object' ? `<li><b>${esc(text(s.step || s.title || s.phase))}</b>${s.when || s.weeks ? ` <span class="muted">${esc(text(s.when || s.weeks))}</span>` : ''}${s.detail ? `<p>${esc(text(s.detail))}</p>` : ''}${has(s.steps) ? list([].concat(s.steps)) : ''}</li>` : `<li>${esc(text(s))}</li>`).join('');
    const p90 = c.plan90.map((ph) => typeof ph === 'object' ? `<li><b>${esc(text(ph.phase || ph.step))}</b>${ph.weeks ? ` <span class="muted">${esc(text(ph.weeks))}</span>` : ''}${has(ph.steps) ? list([].concat(ph.steps)) : ''}</li>` : `<li>${esc(text(ph))}</li>`).join('');
    const pos = texts(c, 'positioning');
    return [pos ? `<div class="texts">${pos}</div>` : '', steps ? `<div class="text-block"><h4>Launch steps</h4><ol class="steps">${steps}</ol></div>` : '', p90 ? `<div class="text-block"><h4>90-day plan</h4><ol class="steps">${p90}</ol></div>` : ''].join('');
  }
  function risks(c) {
    if (!c.risks.length) return '';
    return `<ul class="risks">${c.risks.map((r) => typeof r === 'object'
      ? `<li><div class="risk-top"><b>${esc(text(r.risk || r.title))}</b>${r.level ? `<span class="tag lvl-${esc(String(r.level).toLowerCase())}">${esc(text(r.level))}</span>` : ''}</div>${r.mitigation ? `<p>${esc(text(r.mitigation))}</p>` : ''}</li>`
      : `<li><div class="risk-top"><b>${esc(text(r))}</b></div></li>`).join('')}</ul>`;
  }

  // ---------- templates (blank, downloadable) ----------
  function tplTable(t) {
    if (t.checks) return { head: ['Done', 'Item'], rows: t.checks.map((x) => ['', x]) };
    if (t.columns) return { head: [''].concat(t.columns), rows: t.rows.map((r) => [r].concat(t.columns.map(() => ''))) };
    return { head: ['Item', 'Answer'], rows: t.rows.map((r) => [r, '']) };
  }
  function templates() {
    return `<div class="tpl-grid">${B.templates.map((t) => {
      let body;
      if (t.checks) body = `<ul class="tpl-checks">${t.checks.map((x) => `<li><span class="box" aria-hidden="true"></span>${esc(x)}</li>`).join('')}</ul>`;
      else if (t.columns) body = `<div class="tpl-scroll"><table class="tpl-table"><thead><tr><th><span class="sr-only">Row</span></th>${t.columns.map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr><th scope="row">${esc(r)}</th>${t.columns.map(() => '<td></td>').join('')}</tr>`).join('')}</tbody></table></div>`;
      else body = `<table class="tpl-table"><tbody>${t.rows.map((r) => `<tr><th scope="row">${esc(r)}</th><td></td></tr>`).join('')}</tbody></table>`;
      return `<article class="viz tpl${t.wide ? ' tpl-wide' : ''}" data-tpl="${esc(t.key)}"><div class="tpl-head"><h3>${esc(t.title)}</h3>
        <div class="tpl-actions"><button class="btn btn-ghost btn-sm" type="button" data-download="${esc(t.key)}">${DL}<span>Download .csv</span></button><button class="btn btn-ghost btn-sm" type="button" data-print="${esc(t.key)}"><span>Print</span></button></div></div>
        <p class="viz-subtitle">${esc(t.intro)}</p>${body}</article>`;
    }).join('')}</div>`;
  }
  function download(key, c) {
    const t = B.templates.find((x) => x.key === key);
    if (!t) return;
    const { head, rows } = tplTable(t);
    const cell = (v) => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
    const csv = '﻿' + [[`${t.title}: ${c.niche}`], [], head].concat(rows).map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `${t.key.replace(/_/g, '-')}-${c.id}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- sources and leftovers ----------
  function sources(c) {
    const sup = c.suppliers.length ? `<div class="text-block"><h4>Suppliers</h4><ul class="b-list">${c.suppliers.map((x) => typeof x === 'object' ? `<li>${link(x.url, text(x.name) || x.url)}${x.notes ? `: ${esc(text(x.notes))}` : ''}</li>` : `<li>${link(text(x))}</li>`).join('')}</ul></div>` : '';
    const urls = [...new Set(c.sources.map(text).filter(isUrl))];
    const other = c.sources.map(text).filter((s) => s && !isUrl(s));
    const body = [sup, urls.length ? `<div class="text-block"><h4>Sources (${urls.length})</h4><ul class="linklist cols">${urls.map((u) => `<li>${link(u)}</li>`).join('')}</ul></div>` : '',
      other.length ? `<div class="text-block"><h4>Other sources named</h4>${list(other)}</div>` : '', texts(c, 'evidence')].join('');
    return body ? `<div class="texts">${body}</div>` : '';
  }
  function extra(c) {
    const keys = Object.keys(c).filter((k) => !k.startsWith('_') && !B.shownKeys.includes(k) && !B.texts.some((t) => t.path.split('.')[0] === k) && has(c[k]));
    if (!keys.length) return '';
    const show = (v) => isUrl(v) ? link(v) : typeof v === 'string' ? esc(v) : `<code class="raw">${esc(JSON.stringify(v, null, 1).slice(0, 1200))}</code>`;
    return `<dl class="kv kv-wide">${keys.map((k) => `<dt>${esc(k.replace(/_/g, ' '))}</dt><dd>${show(c[k])}</dd>`).join('')}</dl>`;
  }
  function issues(c) {
    return c._issues.length ? `<details class="viz-table data-notes"><summary>How the site handled ${c._issues.length === 1 ? 'one value' : c._issues.length + ' values'} in this ${esc(BR.COPY.one)}’s data</summary>${list(c._issues)}<p class="viz-note">The research data is never changed by the site; these are only display decisions.</p></details>` : '';
  }

  // ---------- page ----------
  function render(c) {
    document.title = `${c.niche} · ${BR.B.sectionLabel || 'Brands'}`;
    const blocks = [
      sec('scorecard', 'Scorecard', scorecard(c)),
      sec('skeptics', 'Skeptic review', (() => { const t = texts(c, 'skeptics'); return t ? `<div class="texts">${t}</div>` : ''; })(), 'Fresh reviewers tried to knock the idea down with evidence.'),
      sec('deep', 'Sourcing deep dive', deepDive(c), `A closer look done after the main research, for this ${esc(BR.COPY.one)} only.`),
      sec('money', 'Money', moneyBlock(c)),
      sec('starters', 'Starter products', starters(c), c.starter_products.some((s) => matchesFor(s).length) ? 'What to launch with. Where the same product is in the product list, it links to its page.' : 'What to launch with. None of these is in the product list as the same item.'),
      sec('competitors', 'Competitors', competitors(c)),
      sec('demand', 'Demand and community', demand(c)),
      sec('plan', c.launch_plan.length || c.plan90.length ? 'Launch plan' : 'Positioning', plan(c)),
      sec('risks', 'Risks', risks(c)),
      sec('templates', 'Templates', templates(), 'Blank on purpose. Download one as a spreadsheet file or print it, then fill it in.'),
      sec('sources', 'Sources and evidence', sources(c)),
      sec('extra', 'Other research data', extra(c), 'Fields the site does not have a place for yet.'),
    ].filter(Boolean);
    const nav = blocks.map((b) => { const m = b.match(/id="([^"]+)" aria-labelledby="[^"]+"><h2 class="sec-h" id="[^"]+">([^<]+)</); return m ? `<a href="#${m[1]}">${m[2]}</a>` : ''; }).join('');
    $('#page').innerHTML = hero(c) + `<nav class="b-jump" aria-label="On this page">${nav}</nav>` + blocks.join('') + issues(c);
  }
  function message(title, body) {
    document.body.classList.remove('locked');
    $('#page').innerHTML = `<div class="b-welcome rise"><h1>${esc(title)}</h1><p>${body}</p><a class="btn" href="${BR.LIST}">${ICON.back}<span>${esc(BR.B.backLabel || 'All brands')}</span></a></div>`;
  }

  bindTheme(); bindLock();
  $('#print').addEventListener('click', () => window.print());
  BR.load().then((r) => {
    if (r.error) { message('Could not open the data', r.error); return; }
    PRODUCTS = r.products || [];
    if (r.missing || !r.concepts.length) { message(BR.COPY.emptyTitle, BR.COPY.emptyBody); return; }
    ALL = r.concepts;
    const id = new URLSearchParams(location.search).get('id');
    const c = ALL.find((x) => x.id === id);
    if (!c) { message('Not found', `No ${esc(BR.COPY.long)} has the id “${esc(id || '')}”. It may have been renamed in a newer research run.`); return; }
    if (r.fixture) document.body.insertAdjacentHTML('afterbegin', '<p class="fixture-note fixed">Test data from <code>samples/' + BR.FILE + '-fixture.js</code>. Not real research.</p>');
    render(c);
    document.addEventListener('click', (e) => {
      const d = e.target.closest('[data-download]');
      if (d) { download(d.dataset.download, c); return; }
      const p = e.target.closest('[data-print]');
      if (p) {
        document.querySelectorAll('.tpl').forEach((el) => el.classList.toggle('print-me', el.dataset.tpl === p.dataset.print));
        document.body.classList.add('print-one');
        window.print();
      }
    });
    const opened = [];
    window.addEventListener('beforeprint', () => { document.querySelectorAll('.b-page details:not([open])').forEach((d) => { d.open = true; opened.push(d); }); });
    window.addEventListener('afterprint', () => { document.body.classList.remove('print-one'); opened.splice(0).forEach((d) => { d.open = false; }); });
  }).catch((e) => message('Something went wrong', esc(e.message || e)));
})();
