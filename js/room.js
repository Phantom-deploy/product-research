/* Room Business page (room.html): Overview, Competitors, Products, Bundles, Plan for the After Dark room store.
   Driven by window.ROOM_CONFIG (js/room-config.js) and data/room.json (published only encrypted).
   Nothing renders before the password gate; blocks with no data are hidden. */
(function () {
  'use strict';
  const { $, esc, isNum, ICON, EST, UNV, bindTheme, bindLock, unlock, unlockFile, store, prettyUrl } = window.PR;
  const RC = window.ROOM_CONFIG;
  const NONE = '<span class="none" aria-label="no data">–</span>';
  const has = (v) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length);
  const str = (v) => (typeof v === 'string' ? v : isNum(v) ? String(v) : '');
  const isUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u);
  const num = (v) => { if (isNum(v)) return v; if (typeof v === 'string') { const m = v.replace(/[$,\s]/g, '').match(/^(-?\d+(?:\.\d+)?)$/); if (m) return parseFloat(m[1]); } return null; };
  const money = (v) => (isNum(v) ? (v < 0 ? '−$' : '$') + Math.abs(v).toFixed(2) : NONE);
  const pct = (v) => (isNum(v) ? (v < 0 ? '−' : '') + Math.abs(v).toFixed(0) + '%' : NONE);
  const statusOf = (s) => { const t = String(s || '').trim().toLowerCase(); return t.startsWith('unverified') ? 'unverified' : t.startsWith('verified') ? 'verified' : 'estimated'; };
  const tagFor = (s) => (statusOf(s) === 'verified' ? '' : statusOf(s) === 'unverified' ? ' ' + UNV : ' ' + EST);
  const list = (a) => (has(a) ? `<ul class="b-list">${a.filter((x) => typeof x === 'string').map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  const link = (u, t) => (isUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t || prettyUrl(u))}</a>` : esc(t || ''));
  const sec = (title, body, sub) => (body ? `<section class="b-sec rm-sec"><h2 class="sr-only" id="rm-h" tabindex="-1">${esc(title)}</h2>${sub ? `<p class="sec-sub">${sub}</p>` : ''}${body}</section>` : '');

  let D = null, PRODUCTS = [], FEES = RC.fees, RETURNS = RC.returns;
  const issues = [];
  const netOf = (retail, landed) => (isNum(retail) && isNum(landed) ? retail - landed - retail * FEES - retail * RETURNS : null);

  // ---------- data cleaning (display only; data/room.json is never changed) ----------
  function prepare(d) {
    const m = d.meta || {};
    if (isNum(m.fees)) FEES = m.fees;
    if (isNum(m.returns)) RETURNS = m.returns;
    const seen = new Set();
    PRODUCTS = (Array.isArray(d.products) ? d.products : []).filter((p, i) => {
      if (!p || typeof p !== 'object' || !p.name) { issues.push(`product row ${i + 1} has no name and is not shown`); return false; }
      return true;
    }).map((p, i) => {
      const o = Object.assign({}, p);
      o._i = i;
      o.id = typeof o.id === 'string' && o.id ? o.id : 'p' + (i + 1);
      if (seen.has(o.id)) { issues.push(`"${o.name}": id "${o.id}" is used twice, shown as "${o.id}-${i + 1}"`); o.id += '-' + (i + 1); }
      seen.add(o.id);
      o.cost = num(o.cost); o.retail = num(o.retail);
      if (!RC.categories.includes(o.category)) { if (o.category) issues.push(`"${o.name}": category "${o.category}" is not Rugs, Lighting or Accessories; shown under Other`); o.category = 'Other'; }
      o.flags = (Array.isArray(o.flags) ? o.flags : o.flags ? [o.flags] : []).map(str).filter(Boolean);
      o._net = netOf(o.retail, o.cost);
      o._margin = isNum(o._net) && o.retail > 0 ? (o._net / o.retail) * 100 : null;
      const proofParts = [o.sold, o.rating].map(str).filter(Boolean);
      const real = proofParts.filter((x) => !/^(not shown|unverified|n\/a)$/i.test(x));
      o._proof = real.length ? real.join(' · ') : proofParts.some((x) => /^not shown$/i.test(x)) ? 'not shown' : proofParts.length ? 'unverified' : '';
      o._hay = [o.name, o.category, o.supplier, o.content, o.notes, ...o.flags].filter(Boolean).join(' ').toLowerCase();
      return o;
    });
    return d;
  }

  // ---------- overview ----------
  function marginChart() {
    const o = D.overview || {};
    const narrow = window.matchMedia('(max-width: 600px)').matches;
    const rugs = (o.rug_margins || []).map((r) => { const net = netOf(num(r.retail), num(r.landed)); return { full: str(r.name), short: str(r.name).replace(/\s*\(.*\)\s*$/, ''), value: isNum(net) && num(r.retail) > 0 ? (net / num(r.retail)) * 100 : null, kind: 'rug' }; }).filter((r) => isNum(r.value));
    const bundleRows = (D.bundles || []).flatMap((b) => bundleVariants(b).map((v) => ({ full: `${str(b.name)} $${v.price}, ${v.label}`, short: `${str(b.name).replace(/^After Dark /, '').replace(/^Night Setup /, '')} $${v.price} · ${v.label.replace(/\s*\(.*\)\s*$/, '').replace(/, kit priced at \$\d+$/, '').replace(/ rug$/i, '')}`, value: v.margin, kind: 'bundle' }))).filter((r) => isNum(r.value));
    const rows = rugs.concat(bundleRows);
    if (rows.length < 2) return '';
    const lw = narrow ? 150 : 260, bw = narrow ? 150 : 320, rh = narrow ? 30 : 26, W = lw + bw + 48, H = rows.length * rh + 22;
    const cut = narrow ? 22 : 40;
    const max = Math.max(70, ...rows.map((r) => r.value));
    const x = (v) => lw + (Math.max(0, v) / max) * bw;
    let s = '';
    for (let t = 0; t <= max; t += narrow ? 20 : 10) s += `<line class="sc-grid" x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 22}"/><text class="sc-tick" x="${x(t)}" y="${H - 6}" text-anchor="middle">${t}%</text>`;
    rows.forEach((r, i) => {
      const y = i * rh, name = r.short.length > cut ? r.short.slice(0, cut - 1) + '…' : r.short;
      s += `<g><title>${esc(r.full)}: ${r.value.toFixed(0)}% margin</title><text class="sb-label" x="${lw - 10}" y="${y + 17}" text-anchor="end">${esc(name)}</text><rect class="${r.kind === 'rug' ? 'rm-bar-rug' : 'rm-bar-bundle'}" x="${lw}" y="${y + 7}" width="${Math.max(3, x(r.value) - lw)}" height="14" rx="4"/><text class="sb-val" x="${x(r.value) + 6}" y="${y + 18}">${r.value.toFixed(0)}%</text></g>`;
      if (i === rugs.length - 1 && bundleRows.length) s += `<line class="rm-split" x1="0" x2="${W}" y1="${y + rh + 0.5}" y2="${y + rh + 0.5}"/>`;
    });
    const beats = rugs.length && bundleRows.length && Math.min(...rugs.map((r) => r.value)) > Math.max(...bundleRows.map((r) => r.value));
    return `<div class="viz wide"><h3>Margin: rugs sold alone against bundles ${EST}</h3>
      <p class="viz-subtitle">Net margin after ${Math.round(FEES * 100)}% fees and ${Math.round(RETURNS * 100)}% returns, with no ad cost. Rugs on their own are above the line, bundles below it.${beats ? ' Every rug on its own keeps more of the price than any bundle.' : ''}</p>
      <svg class="score-bars rm-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Net margin of rugs sold alone and of each bundle"><title>Net margin of rugs sold alone and of each bundle</title>${s}</svg>
      <ul class="legend legend-row"><li><span class="sw rm-sw-rug"></span>Rug sold on its own</li><li><span class="sw rm-sw-bundle"></span>Bundle (by rug choice)</li></ul>
      <details class="viz-table"><summary>Show the figures</summary><ul class="b-list">${rows.map((r) => `<li>${esc(r.full)}: ${r.value.toFixed(0)}%</li>`).join('')}</ul></details></div>`;
  }
  function overview() {
    const o = D.overview || {};
    const head = (o.direction || o.audience || o.positioning) ? `<div class="rm-intro">
      ${o.name ? `<p class="rm-name">${esc(o.name)}${o.format ? ` <span class="tag">${esc(o.format)} for bundles</span>` : ''}</p>` : ''}
      <dl class="kv kv-wide">${o.direction ? `<dt>Direction</dt><dd>${esc(o.direction)}</dd>` : ''}${o.audience ? `<dt>Audience</dt><dd>${esc(o.audience)}</dd>` : ''}${o.positioning ? `<dt>Positioning</dt><dd>${esc(o.positioning)}</dd>` : ''}</dl></div>` : '';
    const finding = o.finding ? `<div class="rm-finding"><h3>The key finding</h3><p>${esc(o.finding)}</p>${o.takeaway ? `<p class="muted">${esc(o.takeaway)}</p>` : ''}</div>` : '';
    const own = o.own_rugs ? `<div class="text-block"><h4>Your own printed rugs</h4><p>${esc(o.own_rugs)}</p></div>` : '';
    const content = has(o.content) ? `<div class="text-block"><h4>Content that fits (organic, no ads)</h4>${list(o.content)}</div>` : '';
    return [head, finding, marginChart(), (own || content) ? `<div class="texts">${own}${content}</div>` : ''].join('');
  }

  // ---------- competitors ----------
  function competitors() {
    const c = D.competitors || {};
    const roomed = has(c.roomed) ? `<div class="rm-grid">${c.roomed.map((b) => `<div class="viz"><h3>${esc(str(b.title))}</h3>${list(b.points)}</div>`).join('')}</div>` : '';
    const stores = has(c.stores) ? `<div class="table-wrap b-table"><table><thead><tr><th>Store</th><th>Sells</th><th>Prices</th><th>Social</th><th>Strengths</th><th>Weaknesses</th></tr></thead><tbody>${c.stores.map((s) => `<tr><th scope="row">${link(s.url, s.name)}</th>${['sells', 'price', 'social', 'strengths', 'weaknesses'].map((k) => `<td>${has(str(s[k])) ? esc(str(s[k])) : NONE}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    const pos = has(c.positioning) ? `<div class="rm-grid">${c.positioning.map((p) => `<div class="viz${p.chosen ? ' rm-chosen' : ''}"><h3>${esc(str(p.name))}${p.chosen ? ` <span class="tag">${esc(p.chosen)}</span>` : ''}</h3><dl class="kv"><dt>Audience</dt><dd>${esc(str(p.audience))}</dd><dt>Why it can win</dt><dd>${esc(str(p.why))}</dd></dl></div>`).join('')}</div>` : '';
    return [
      c.key_finding ? `<p class="rm-lead">${esc(c.key_finding)}</p>` : '',
      roomed ? `<h3 class="rm-h3">roomed.store in depth</h3>${roomed}` : '',
      stores ? `<h3 class="rm-h3">Similar stores</h3>${stores}` : '',
      has(c.gaps) ? `<h3 class="rm-h3">Gaps nobody fills</h3>${list(c.gaps)}` : '',
      has(c.saturated) ? `<h3 class="rm-h3">Over-saturated: avoid leading with these</h3>${list(c.saturated)}` : '',
      pos ? `<h3 class="rm-h3">Positioning ideas</h3>${pos}` : '',
    ].join('');
  }

  // ---------- products ----------
  const KEY = 'room-products';
  const state = Object.assign({ cat: 'all', starter: false, q: '', sort: 'margin' }, (() => { try { return JSON.parse(store.get(KEY)) || {}; } catch (e) { return {}; } })());
  function cell(col, p) {
    const v = p[col.key];
    let html;
    if (col.format === 'money') html = money(v);
    else if (col.format === 'pct') html = pct(v);
    else html = has(v) ? (v === 'unverified' ? UNV : esc(str(v))) : NONE;
    if (isNum(v) && col.status && (!col.statusOnlyIfSet || p[col.status])) html += tagFor(p[col.status]);
    else if (isNum(v) && col.estimated) html += statusOf(p.cost_status) === 'unverified' ? ' ' + UNV : ' ' + EST;
    else if (col.key === '_proof' && has(v) && v !== 'unverified' && v !== 'not shown' && p.proof_status) html += ` <span class="muted">(${esc(str(p.proof_status))})</span>`;
    if (col.key === '_net' && !isNum(v) && !isNum(p.retail)) html = '<span class="muted">no retail set</span>';
    if (col.key === '_net' && !isNum(v) && isNum(p.retail) && !isNum(p.cost)) html = '<span class="muted">cost unknown</span>';
    const note = col.note && p[col.note] ? `<span class="rm-note">${esc(str(p[col.note]))}</span>` : '';
    return `<td class="${col.format === 'text' ? 'txt' : 'num'}" data-label="${esc(col.label)}"><span class="rm-val">${html}</span>${note}</td>`;
  }
  function products() {
    if (!PRODUCTS.length) return '';
    const cats = RC.categories.filter((c) => PRODUCTS.some((p) => p.category === c)).concat(PRODUCTS.some((p) => !RC.categories.includes(p.category)) ? ['Other'] : []);
    const count = (c) => PRODUCTS.filter((p) => c === 'all' || p.category === c).length;
    if (state.cat !== 'all' && !cats.includes(state.cat)) state.cat = 'all';
    return `<div class="rm-toolbar" role="search">
        <div class="rm-seg" role="group" aria-label="Category">${['all'].concat(cats).map((c) => `<button type="button" class="rm-seg-btn" data-cat="${esc(c)}" aria-pressed="${state.cat === c}">${c === 'all' ? 'All' : esc(c)} <span class="count">${count(c)}</span></button>`).join('')}</div>
        <label class="search rm-search"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="sr-only">Search products</span><input id="rm-q" type="search" placeholder="Search" autocomplete="off" value="${esc(state.q)}"></label>
        <label class="sort"><span class="sort-label">Sort</span><select id="rm-sort">${RC.sorts.map((s) => `<option value="${s.key}"${s.key === state.sort ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>
        <label class="rm-check"><input type="checkbox" id="rm-starter"${state.starter ? ' checked' : ''}> Starter range only</label>
      </div>
      <p class="sec-sub rm-rule">Net per sale = retail − landed cost − ${Math.round(FEES * 100)}% fees − ${Math.round(RETURNS * 100)}% returns, with no ad cost (organic growth). Many AliExpress prices were new-shopper deals, so costs are estimates: get real quotes before pricing.</p>
      <p class="sr-only" id="rm-live" aria-live="polite"></p>
      <div id="rm-list"></div>`;
  }
  function renderList() {
    const el = $('#rm-list');
    if (!el) return;
    const s = RC.sorts.find((x) => x.key === state.sort) || RC.sorts[0];
    const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = PRODUCTS.filter((p) => (state.cat === 'all' || p.category === state.cat) && (!state.starter || p.starter) && terms.every((t) => p._hay.includes(t)))
      .sort((a, b) => { const va = s.value(a), vb = s.value(b); const na = va === null || va === undefined, nb = vb === null || vb === undefined; if (na !== nb) return na ? 1 : -1; if (!na && va !== vb) return (va < vb ? -1 : 1) * s.dir; return a._i - b._i; });
    $('#rm-live').textContent = `${rows.length} of ${PRODUCTS.length} products shown`;
    if (!rows.length) { el.innerHTML = '<div class="empty b-empty"><h2>No products match</h2><p>Choose another category, clear the search or untick "Starter range only".</p></div>'; return; }
    el.innerHTML = `<div class="table-wrap b-table rm-table"><table><thead><tr><th>Product</th>${RC.columns.map((c) => `<th class="${c.format === 'text' ? 'txt' : 'num'}">${esc(c.label)}</th>`).join('')}<th>Flags</th></tr></thead><tbody>${rows.map((p) => `<tr>
      <th scope="row"><span class="rm-pname">${esc(p.name)}</span>${p.starter ? ' <span class="tag rm-starter">starter</span>' : ''}<span class="rm-meta">${esc(p.category)}${p.supplier ? ' · ' : ''}${isUrl(p.link) ? link(p.link, p.supplier || 'listing') : esc(str(p.supplier))}</span>${p.content ? `<span class="rm-angle">${esc(str(p.content))}</span>` : ''}${p.cost_note || p.retail_note ? `<span class="rm-note">${p.cost_note ? `Cost: ${esc(str(p.cost_note))}.` : ''}${p.retail_note ? ` Retail: ${esc(str(p.retail_note))}.` : ''}</span>` : ''}${p.notes ? `<span class="rm-note">${esc(str(p.notes))}</span>` : ''}</th>
      ${RC.columns.map((c) => cell(c, p)).join('')}
      <td class="txt" data-label="Flags"><span class="rm-val">${p.flags.length ? p.flags.map((f) => `<span class="tag rm-flag">${esc(f)}</span>`).join(' ') : NONE}</span></td></tr>`).join('')}</tbody></table></div>`;
  }

  // ---------- bundles ----------
  // A bundle's variants: one per rug choice. Net is worked out here from the item costs, the shipping buffer
  // and the rug, with the same fees and returns as the products. Older data with a stored net is still shown.
  function bundleVariants(k) {
    const base = (k.items || []).reduce((t, it) => t + (num(it.cost) || 0), 0) + (num(k.buffer) || 0);
    if (Array.isArray(k.rugs) && k.rugs.length) return k.rugs.map((r) => { const price = num(r.price) || num(k.price); const landed = base + (num(r.cost) || 0); const net = netOf(price, landed); return { label: str(r.label), rugCost: num(r.cost), price, landed, net, margin: isNum(net) && price > 0 ? (net / price) * 100 : null }; });
    return (k.variants || []).map((v) => { const price = num(v.price) || num(k.price); const net = num(v.net); return { label: str(v.label), price, net, margin: isNum(net) && price > 0 ? (net / price) * 100 : null }; });
  }
  function bundles() {
    const b = D.bundles;
    if (!has(b)) return '';
    const cards = b.map((k) => {
      const vs = bundleVariants(k).map((v) => `<li><span class="rm-var">${esc(v.label)}${v.price !== num(k.price) ? ` <span class="muted">(at $${v.price})</span>` : ''}</span><span class="rm-var-fig">${money(v.net)} ${EST}<span class="muted"> · ${pct(v.margin)}</span></span>${isNum(v.landed) ? `<span class="rm-var-calc">$${v.price} − $${v.landed.toFixed(2)} landed − ${Math.round(FEES * 100)}% fees − ${Math.round(RETURNS * 100)}% returns</span>` : ''}<span class="rm-meter" aria-hidden="true"><i style="width:${isNum(v.margin) ? Math.max(1, Math.min(100, v.margin)) : 0}%"></i></span></li>`).join('');
      const items = has(k.items) ? `<ul class="b-list rm-items">${k.items.map((it) => `<li>${esc(str(it.name))}${isNum(num(it.cost)) ? ` <span class="muted">$${num(it.cost).toFixed(2)}</span>` : ''}</li>`).join('')}${isNum(num(k.buffer)) ? `<li>Shipping and import buffer <span class="muted">$${num(k.buffer).toFixed(2)}</span></li>` : ''}<li>Plus one rug (below)</li></ul>` : list(k.contents);
      return `<div class="viz rm-bundle"><h3>${esc(str(k.name))} <span class="rm-price">${isNum(num(k.price)) ? '$' + num(k.price) : ''}</span></h3>
        ${items ? `<h4 class="viz-sub">In the kit (estimated cost)</h4>${items}` : ''}
        ${vs ? `<h4 class="viz-sub">Net per kit, by rug (margin bar out of 100%)</h4><ul class="rm-vars">${vs}</ul>` : ''}</div>`;
    }).join('');
    return `${D.bundle_note ? `<p class="sec-sub">${esc(D.bundle_note)}</p>` : ''}<div class="rm-grid">${cards}</div>${D.overview && D.overview.takeaway ? `<div class="rm-finding"><h3>What to do with bundles</h3><p>${esc(D.overview.takeaway)}</p></div>` : ''}`;
  }

  // ---------- plan (ticks saved in this browser) ----------
  const PLAN_KEY = 'room-plan';
  function plan() {
    if (!has(D.plan)) return '';
    let ticks = {};
    try { ticks = JSON.parse(store.get(PLAN_KEY)) || {}; } catch (e) { ticks = {}; }
    return `<div class="rm-grid">${D.plan.map((g, gi) => `<div class="viz"><h3>${esc(str(g.title))}</h3><ul class="tpl-checks rm-plan">${(g.items || []).filter((x) => typeof x === 'string').map((it, ii) => { const id = `p${gi}-${ii}`; return `<li><label><input type="checkbox" data-plan="${id}"${ticks[id] ? ' checked' : ''}> <span>${esc(it)}</span></label></li>`; }).join('')}</ul></div>`).join('')}</div><p class="viz-note">Ticks are saved in this browser only.</p>`;
  }

  // ---------- page ----------
  const BUILD = { overview, competitors, products, bundles, plan };
  const SUB = { products: 'Filter by category. Costs come from supplier listings or repeat-buyer estimates in the research; where each figure came from is noted under the product.' };
  let tab = 'overview';
  function readTab() { const m = location.hash.match(/^#\/([a-z]+)/); const k = m && RC.tabs.some((t) => t.key === m[1]) ? m[1] : RC.tabs[0].key; tab = k; }
  function render() {
    const avail = RC.tabs.filter((t) => BUILD[t.key] && BUILD[t.key]());
    if (!avail.some((t) => t.key === tab) && avail.length) tab = avail[0].key;
    $('#rm-tabs').innerHTML = avail.map((t) => `<a class="rm-tab" href="#/${t.key}"${t.key === tab ? ' aria-current="page"' : ''}>${esc(t.label)}</a>`).join('');
    const t = avail.find((x) => x.key === tab);
    $('#rm-body').innerHTML = t ? sec(t.label, BUILD[t.key](), SUB[t.key]) : '';
    if (tab === 'products') renderList();
    document.title = `${t ? t.label + ' · ' : ''}${RC.title} · Product research`;
    $('#rm-issues').innerHTML = issues.length ? `<details class="viz-table data-notes"><summary>How the site handled ${issues.length === 1 ? 'one value' : issues.length + ' values'} in the data</summary>${list(issues)}</details>` : '';
  }
  function bind() {
    window.addEventListener('hashchange', () => { readTab(); render(); window.scrollTo(0, 0); const h = $('#rm-h'); if (h) h.focus({ preventScroll: true }); });
    const save = () => store.set(KEY, JSON.stringify(state));
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (b) { state.cat = b.dataset.cat; save(); document.querySelectorAll('[data-cat]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.cat === state.cat))); renderList(); }
    });
    let t;
    document.addEventListener('input', (e) => {
      if (e.target.id === 'rm-q') { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); save(); renderList(); }, 120); }
    });
    document.addEventListener('change', (e) => {
      if (e.target.id === 'rm-sort') { state.sort = e.target.value; save(); renderList(); }
      else if (e.target.id === 'rm-starter') { state.starter = e.target.checked; save(); renderList(); }
      else if (e.target.dataset && e.target.dataset.plan) {
        let ticks = {};
        try { ticks = JSON.parse(store.get(PLAN_KEY)) || {}; } catch (err) { ticks = {}; }
        if (e.target.checked) ticks[e.target.dataset.plan] = 1; else delete ticks[e.target.dataset.plan];
        store.set(PLAN_KEY, JSON.stringify(ticks));
      }
    });
  }
  function message(title, body) {
    document.body.classList.remove('locked');
    $('#rm-tabs').innerHTML = '';
    $('#rm-body').innerHTML = `<div class="b-welcome rise"><h2>${esc(title)}</h2><p>${body}</p></div>`;
  }

  bindTheme(); bindLock();
  (async () => {
    const p = await unlock(); // the password gate always runs first
    if (p.error) { message('Could not open the data', p.error); return; }
    $('#count-products').textContent = p.products.length;
    const fixture = new URLSearchParams(location.search).has('fixture') && (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname));
    let data;
    if (fixture) {
      await new Promise((res) => { const s = document.createElement('script'); s.src = 'samples/room-fixture.js'; s.onload = s.onerror = res; document.head.appendChild(s); });
      data = window.ROOM_FIXTURE;
      if (data) $('#fixture-note').hidden = false;
    } else {
      const r = await unlockFile('room');
      if (r.error) { message('Could not open the data', r.error); return; }
      data = r.missing ? null : r.data;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) { message('No room business research yet', 'When the research has been turned into data and imported, the After Dark plan appears here: overview, competitors, products, bundles and next steps.'); return; }
    D = prepare(data);
    const m = D.meta || {};
    $('#source').innerHTML = [['Products', PRODUCTS.length], ['Run', m.run], ['Status', m.status]].filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(String(v))}</dd>`).join('');
    if (D.overview && D.overview.name) $('#page-sub').textContent = `${D.overview.name}: the plan for a night-setup room store, built organically${D.overview.format ? `, with ${D.overview.format} as the bundle format` : ''}.`;
    readTab(); bind(); render();
  })().catch((e) => message('Something went wrong', esc(e.message || e)));
})();
