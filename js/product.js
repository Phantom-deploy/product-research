/* Product page: product.html?id=<id>. Shows one product in full: photos, scores, links, charts,
   every field in the config grouped by theme, and any research column the config does not know yet.
   Blocks with no data are left out. Everything is generated from js/config.js. */
(function () {
  'use strict';

  const { C, FIELDS, BY_KEY, WEIGHTED, TOTAL_WEIGHT, META_FIELDS, IMG_FIELD, HEADLINE, ICON, UNV,
    $, esc, isNum, has, shortLabel, isEstimated, fmt, fmtPlain, imagesOf, median, strip, textBlock,
    bindTheme, bindLock, unlock } = window.PR;
  const { donut, hbars, bullets, scatter } = window.PRCharts;
  const CH = C.charts || {};
  const shown = (p, f) => has(p[f.key]) || p[f.key] === 'unverified';
  const plain = (f, v) => fmtPlain(f, v) || '–';

  function fail(msg) {
    document.body.classList.remove('locked');
    $('#page').innerHTML = `<div class="empty"><h2>${msg}</h2><p><a href="index.html">Back to all products</a></p></div>`;
  }

  // ---------- header ----------
  function header(p, all) {
    const photos = imagesOf(p);
    const gallery = photos.length ? `<div class="gallery">${photos.map((u, i) =>
      `<a class="photo" href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="Open photo ${i + 1} of ${esc(p[C.nameField])}">${ICON.photo}<img src="${esc(u)}" alt="${esc(p[C.nameField])}, photo ${i + 1}" loading="${i ? 'lazy' : 'eager'}" decoding="async" referrerpolicy="no-referrer"></a>`).join('')}</div>` : '';

    const meta = [`Rank ${p._rank} of ${all.length}`, ...META_FIELDS.map((k) => fmtPlain(BY_KEY[k], p[k]))].filter(Boolean).join(' · ');
    const figures = [
      `<div class="fig fig-main"><div class="fig-num">${fmt(BY_KEY.score, p.score, p)}</div><div class="fig-cap">Score out of 10</div></div>`,
      BY_KEY.c_wow && shown(p, BY_KEY.c_wow) ? `<div class="fig"><div class="fig-num">${fmt(BY_KEY.c_wow, p.c_wow, p)}</div><div class="fig-cap">Wow score out of 10</div></div>` : '',
      ...HEADLINE.filter((f) => shown(p, f)).map((f) => `<div class="fig"><div class="fig-num">${fmt(f, p[f.key], p)}</div><div class="fig-cap">${esc(f.suffix || f.label)}</div></div>`),
    ].join('');

    // "Other niches": opens the list filtered to that niche.
    const nicheField = BY_KEY.other_niches;
    const others = nicheField && Array.isArray(p.other_niches) ? p.other_niches : (nicheField && has(p.other_niches) ? String(p.other_niches).split(/\s*[,;|]\s*/) : []);
    // Related niches the same product could be sold into (the research lists them for saturated winners).
    const otherSel = others.length ? `<details class="other-niches"><summary>Other niches (${others.length})${ICON.down}</summary>
      <ul>${others.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></details>` : '';

    const flags = [];
    if (p._rejected) flags.push(C.rejectedNote || 'Rejected by the scoring rules.');
    else if (!p._eligible) flags.push(C.topIneligibleNote || 'Not eligible for the top list.');
    if (p._bad && p._bad.length) flags.push(`Some scores in the data were outside 0 to 10 and are shown as no data: ${p._bad.map((k) => BY_KEY[k].label).join(', ')}.`);
    const cover = `Score uses ${Math.round((p._den / TOTAL_WEIGHT) * 100)}% of the criteria weight` +
      (p._unverifiedCriteria ? `; ${p._unverifiedCriteria} unverified criteri${p._unverifiedCriteria === 1 ? 'on is' : 'a are'} left out` : '') + '.';

    return `${gallery}
      <div class="p-hero">
        <div class="p-title">
          <h1 id="p-name">${esc(p[C.nameField])}</h1>
          <p class="p-meta">${esc(meta)}${p._top ? ` · <span class="tag tag-top">Top ${C.topN}, #${p._topPos}</span>` : ''}</p>
          ${otherSel}
        </div>
        <div class="p-figures">${figures}</div>
        <div class="d-strip">${strip(p, 40, 8, 4)}<span class="d-strip-cap">${esc(cover)}<br>Each bar is one criterion, highest weight first.</span></div>
        ${flags.map((t) => `<p class="d-flag">${esc(t)}</p>`).join('')}
      </div>`;
  }

  // ---------- links ----------
  function links(p) {
    const out = (C.links || []).flatMap((l) => {
      let url = null;
      try { url = l.url(p); } catch (e) { url = null; }
      const urls = (Array.isArray(url) ? url : [url]).filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u));
      let tag = '';
      try { tag = l.tag ? l.tag(p) : ''; } catch (e) { tag = ''; }
      return urls.map((u, i) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}${urls.length > 1 ? ' ' + (i + 1) : ''}${tag ? ` <span class="tag">${esc(tag)}</span>` : ''}${ICON.ext}</a>`);
    });
    return out.length ? `<div class="d-links" aria-label="Links">${out.join('')}</div>` : '';
  }

  // ---------- charts ----------
  function scoreDonut(p) {
    if (!isNum(p.score) || !CH.scoreGroups) return '';
    const den = p._den || 1;
    const segs = CH.scoreGroups.map((g) => {
      const v = g.keys.reduce((s, k) => s + (BY_KEY[k] && isNum(p[k]) ? (BY_KEY[k].weight * p[k]) / den : 0), 0);
      const est = g.keys.some((k) => BY_KEY[k] && isEstimated(BY_KEY[k], p));
      return { label: g.label, value: v, valueText: v.toFixed(2) + ' pts', estimated: est };
    });
    const rest = Math.max(0, 10 - segs.reduce((s, x) => s + x.value, 0));
    segs.push({ label: 'Not earned', value: rest, valueText: rest.toFixed(2) + ' pts', neutral: true });
    const html = donut({ segments: segs, center: { value: p.score.toFixed(1), label: 'of 10' }, title: `Score breakdown: ${p.score.toFixed(1)} of 10 by theme` });
    return html && card('Score breakdown', 'How the score splits across five themes, in points out of 10. Each theme adds up its criteria’s weighted share.', html);
  }

  function costDonut(p) {
    const c = CH.cost;
    if (!c) return '';
    const price = p[c.price];
    const parts = c.parts.map((k) => ({ f: BY_KEY[k], v: p[k] }));
    if (!isNum(price) || parts.some((x) => !isNum(x.v))) return '';
    const items = parts.map((x) => ({ label: x.f.label, value: x.v, valueText: plain(x.f, x.v), estimated: isEstimated(x.f, p) }));
    const priceText = plain(BY_KEY[c.price], price);
    if (items.some((i) => i.value < 0)) {
      // A loss cannot be drawn as a slice: show the amounts as bars instead.
      return card('Cost and margin', `After the assumed ad cost and returns, costs are higher than the ${priceText} sale price, so each sale loses money.`,
        hbars({ items: [{ label: BY_KEY[c.price].label, value: price, valueText: priceText }, ...items], title: 'Cost and margin' }));
    }
    const html = donut({ segments: items, center: { value: priceText, label: 'price' }, title: `Cost and margin split of a ${priceText} sale` });
    return html && card('Cost and margin', `Where the ${priceText} sale price goes on one sale, including the assumed ad cost and returns. Hatched parts are estimates.`, html);
  }

  function competitors(p, all) {
    const priceItems = (CH.competitorPrices || []).map((k) => BY_KEY[k]).filter((f) => f && isNum(p[f.key]))
      .map((f, i) => ({ label: f.label, value: p[f.key], valueText: plain(f, p[f.key]), estimated: isEstimated(f, p), highlight: i === 0 }));
    const countRows = (CH.competitorCounts || []).map((k) => BY_KEY[k]).filter((f) => f && isNum(p[f.key])).map((f) => medianRow(p, all, f)).filter(Boolean);
    const body = (priceItems.length >= 2 ? `<h4 class="viz-sub">Prices</h4>${hbars({ items: priceItems, title: 'Price compared with big retailers and cost' })}` : '') +
      (countRows.length ? `<h4 class="viz-sub">Competition, against the median product</h4>${bullets(countRows)}` : '');
    const others = has(p.big_retailers) ? `<p class="viz-note">Big retailers seen: ${esc(String(p.big_retailers).replace(/\//g, ', '))}.</p>` : '';
    return body ? card('Competitors', 'Our median price against big retailers, and how crowded the market is.', body + others) : '';
  }

  function effortMargin(p, all) {
    const em = CH.effortMargin;
    if (!em) return '';
    const fx = BY_KEY[em.x], fy = BY_KEY[em.y];
    if (!fx || !fy || !isNum(p[fx.key]) || !isNum(p[fy.key])) return '';
    const withBoth = all.filter((q) => isNum(q[fx.key]) && isNum(q[fy.key])).length;
    if (withBoth < 3) return card('Effort and margin', `${esc(fx.label)} has data for only ${withBoth} product${withBoth === 1 ? '' : 's'} so far, too few to compare. This product: ${esc(plain(fx, p[fx.key]))}, ${esc(plain(fy, p[fy.key]))} ${esc(fy.label.toLowerCase())}.`, '', 'wide');
    const html = scatter({
      points: all.map((q) => ({ x: q[fx.key], y: q[fy.key], id: q.id, label: q[C.nameField] })),
      highlight: p.id, xLabel: fx.label + (fx.type === 'score' ? ' score (10 = most reach per post)' : ''), yLabel: fy.label, betterX: 'higher',
      fmtX: (v) => fx.type === 'score' ? v.toFixed(1) : plain(fx, v), fmtY: (v) => plain(fy, v),
      medX: median(all.map((q) => q[fx.key])), medY: median(all.map((q) => q[fy.key])),
      title: `${fy.label} against ${fx.label} for all products, this one highlighted`, xEstimated: !!fx.estimated,
    });
    return html && card('Effort and margin', `${esc(fy.label)} against ${esc(fx.label.toLowerCase())}: how many views the hero TikTok account gets per post. Further right means more reach for less posting effort; higher means more profit per sale.`, html, 'wide');
  }

  function card(title, sub, body, cls = '') {
    return `<section class="viz ${cls}"><h3>${esc(title)}</h3><p class="viz-subtitle">${sub}</p>${body}</section>`;
  }

  // ---------- compared with the median ----------
  function medianRow(p, all, f) {
    const v = p[f.key];
    if (!isNum(v)) return null;
    const vals = all.map((q) => q[f.key]).filter(isNum);
    if (vals.length < 3) return null;
    const med = median(vals);
    const min = Math.min(...vals), max = Math.max(...vals);
    return { label: f.label, value: v, median: med, min, max, n: vals.length,
      log: f.format === 'compact' && min >= 0 && max > 100 * Math.max(1, med),
      valueText: plain(f, v), medianText: plain(f, med), estimated: isEstimated(f, p) };
  }
  function medianSection(p, all) {
    const groups = C.groups.map((g) => {
      const rows = FIELDS.filter((f) => f.group === g.key && ['number', 'score'].includes(f.type)).map((f) => medianRow(p, all, f)).filter(Boolean);
      if (!rows.length) return '';
      return `<div class="med-group"><h4>${esc(g.label)}</h4>${bullets(rows)}</div>`;
    }).join('');
    if (!groups) return '';
    return `<section class="d-sec" id="vs-median"><h2>Compared with the median product</h2>
      <p class="viz-subtitle">The bar is this product and the line is the median of the products that have a figure for it. The track runs from the lowest to the highest value; counts that span several orders of magnitude use a log scale.</p>
      <div class="med-grid">${groups}</div></section>`;
  }

  // ---------- every field, grouped by theme ----------
  function breakdownTable(p) {
    const den = p._den || 1;
    const rows = WEIGHTED.map((f) => {
      const v = p[f.key], ok = isNum(v);
      const cls = !ok ? '' : v >= 7 ? '' : v >= 4 ? 'mid' : 'lo';
      return `<div class="bd-row"><span>${esc(f.label)}</span><span class="w">${f.weight}%</span>
        <span class="bar${ok ? '' : ' na'}">${ok ? `<i class="${cls}" style="width:${Math.max(2, v * 10)}%"></i>` : ''}</span>
        <span class="v">${ok ? esc(fmtPlain(f, v)) : v === 'unverified' ? UNV : '<span class="none">no data</span>'}</span>
        <span class="c">${ok ? '+' + ((f.weight * v) / den).toFixed(2) : ''}</span></div>`;
    }).join('');
    return `<div class="bd"><div class="bd-head"><span>Criterion</span><span class="r">Weight</span><span></span><span class="r">Score</span><span class="r c">Adds</span></div>${rows}</div>
      <p class="bd-foot">Each criterion is scored 0 to 10. The total is the weighted average of the criteria that have data, so unverified ones are left out rather than counted as zero.</p>`;
  }

  let EMPTY = new Set(); // fields that are unverified or missing for every product
  function section(p, g) {
    const all = FIELDS.filter((f) => f.group === g.key && !f.computed && !META_FIELDS.includes(f.key));
    const notYet = all.filter((f) => EMPTY.has(f.key) && p[f.key] === 'unverified');
    const fields = all.filter((f) => !EMPTY.has(f.key));
    // When the group's key figure is missing, say so, and still show whatever else the group has.
    const keptAsText = Array.isArray(p._asText) && p._asText.includes(g.requires);
    const note = g.requires && !has(p[g.requires]) && !keptAsText && g.missingNote ? `<p class="d-note">${esc(g.missingNote)}</p>` : '';
    // In the score section the criteria are already in the breakdown table, so they are not repeated as stats.
    const asText = (f) => Array.isArray(p._asText) && p._asText.includes(f.key);
    const statF = fields.filter((f) => ['number', 'score', 'date', 'category'].includes(f.type) && (shown(p, f) || asText(f)) && !(g.key === 'criteria' && f.weight));
    const textF = fields.filter((f) => ['text', 'links', 'accounts', 'images'].includes(f.type) && shown(p, f) && f.key !== C.idField && f.key !== C.nameField && f !== IMG_FIELD);
    const seen = new Set();
    const blocks = textF.map((f) => textBlock(f, p[f.key], seen)).filter(Boolean);
    const vnote = (f) => p._notes && p._notes[f.key] ? `<span class="vnote">${esc(p._notes[f.key])}</span>` : '';
    const stats = statF.length ? `<dl class="stats">${statF.map((f) => `<div class="stat"><dt>${esc(f.label)}</dt><dd>${asText(f) ? `<span class="as-text" title="Not a single figure, so it is shown as written and not used in sorting, filters or charts">${esc(p._notes[f.key])}</span>` : fmt(f, p[f.key], p) + vnote(f)}</dd></div>`).join('')}</dl>` : '';
    const extra = g.key === 'criteria' && WEIGHTED.length ? breakdownTable(p) : '';
    const assumptions = g.key === 'price' && (C.assumptions || []).length && (stats || blocks.length)
      ? `<div class="text-block"><h4>Margin assumptions</h4><ul>${C.assumptions.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : '';
    const pending = notYet.length ? `<p class="d-note">Not collected yet for any product (unverified): ${esc(notYet.map((f) => f.label).join(', '))}.</p>` : '';
    if (!stats && !blocks.length && !extra) return note || pending ? `<section class="d-sec" id="g-${g.key}"><h2>${esc(g.label)}</h2>${note}${pending}</section>` : '';
    return `<section class="d-sec" id="g-${g.key}"><h2>${esc(g.label)}</h2>${note}${extra}${stats}${blocks.length || assumptions ? `<div class="texts">${blocks.join('')}${assumptions}</div>` : ''}${pending}</section>`;
  }

  // Columns in the data that the config does not describe yet, shown as they are.
  function extraSection(p) {
    const extra = p._extra && typeof p._extra === 'object' ? Object.entries(p._extra) : [];
    const ungrouped = FIELDS.filter((f) => !f.computed && !C.groups.some((g) => g.key === f.group) && f.key !== C.idField && f.key !== C.nameField && f !== IMG_FIELD && shown(p, f));
    if (!extra.length && !ungrouped.length) return '';
    const label = (k) => k.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
    const val = (v) => {
      if (Array.isArray(v)) return v.every((x) => /^https?:\/\//i.test(x)) ? `<ul class="linklist">${v.map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(window.PR.prettyUrl(u))}</a></li>`).join('')}</ul>` : esc(v.join(', '));
      const s = String(v);
      if (/^https?:\/\/\S+$/i.test(s)) return `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${esc(window.PR.prettyUrl(s))}</a>`;
      return s === 'unverified' ? UNV : esc(s);
    };
    const rows = [...ungrouped.map((f) => [f.label, fmt(f, p[f.key], p)]), ...extra.map(([k, v]) => [label(k), val(v)])];
    return `<section class="d-sec" id="g-extra"><h2>Other research data</h2>
      <p class="viz-subtitle">Columns in the research data that the site does not have a label for yet, shown as they are.</p>
      <dl class="kv">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
  }

  // ---------- page ----------
  function render(p, all) {
    EMPTY = new Set(FIELDS.filter((f) => !f.computed && !all.some((q) => has(q[f.key]))).map((f) => f.key));
    document.title = `${p[C.nameField]} · ${C.title}`;
    const charts = [scoreDonut(p), costDonut(p), competitors(p, all), effortMargin(p, all)].filter(Boolean).join('');
    $('#page').innerHTML = `
      ${header(p, all)}
      ${links(p)}
      ${charts ? `<div class="viz-grid">${charts}</div>` : ''}
      ${medianSection(p, all)}
      ${C.groups.filter((g) => g.key !== 'overview').map((g) => section(p, g)).join('')}
      ${section(p, C.groups[0]).replace('<h2>Overview</h2>', '<h2>Other figures</h2>')}
      ${extraSection(p)}`;
  }

  bindTheme();
  bindLock();
  const id = new URLSearchParams(location.search).get('id');
  unlock().then(({ products, error }) => {
    if (error) { fail(error); return; }
    const p = id != null ? products.find((x) => x.id === String(id)) : null;
    if (!p) { fail(id ? 'No product with that ID' : 'No product chosen'); return; }
    render(p, products);
  }).catch((e) => fail('Something went wrong while loading the data: ' + esc(e.message || e)));
})();
