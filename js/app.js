/* Product research site. Everything below is driven by window.CONFIG (js/config.js). */
(function () {
  'use strict';

  const C = window.CONFIG;
  const FIELDS = C.fields;
  const BY_KEY = Object.fromEntries(FIELDS.map((f) => [f.key, f]));
  const WEIGHTED = FIELDS.filter((f) => f.weight).sort((a, b) => b.weight - a.weight);
  const TOTAL_WEIGHT = WEIGHTED.reduce((s, f) => s + f.weight, 0);
  const TABLE = FIELDS.filter((f) => f.table);
  const SORTABLE = FIELDS.filter((f) => ['number', 'score', 'date'].includes(f.type));
  const META_FIELDS = (C.metaFields || []).filter((k) => BY_KEY[k]); // shown under the product name
  const IMG_FIELD = FIELDS.find((f) => f.type === 'images');
  const HEADLINE = FIELDS.filter((f) => f.headline);
  const imagesOf = (p) => (IMG_FIELD && Array.isArray(p[IMG_FIELD.key]) ? p[IMG_FIELD.key].filter((u) => /^https:\/\//i.test(u)) : []);
  const PHOTO_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>';
  // Neutral box with a photo icon; the image (if any) covers it, and if the link breaks the icon shows again.
  const thumb = (p, cls = 'thumb') => {
    const src = imagesOf(p)[0];
    return `<span class="${cls}">${PHOTO_ICON}${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</span>`;
  };

  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const has = (v) => v !== null && v !== undefined && v !== '' && v !== 'unverified' && !(Array.isArray(v) && !v.length);
  const filterKind = (f) => f.filter || ({ number: 'range', score: 'range', date: 'range', category: 'select' })[f.type] || 'none';
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  const ICON = {
    x: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    ext: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    down: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    arrow: '<svg class="icon arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    prev: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    next: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
  };

  // ---------- formatting ----------
  const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
  const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const UNV = '<span class="unv" title="Not seen on a source page during research">unverified</span>';

  function fmtPlain(f, v) {
    if (v === 'unverified') return 'unverified';
    if (!has(v)) return '';
    if (f.type === 'date') {
      const d = new Date(v + 'T00:00:00');
      return isNaN(d) ? String(v) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    if (!isNum(v)) return String(v);
    return numText(f, v).replace(/^-/, '−');
  }
  function numText(f, v) {
    switch (f.format) {
      case 'int': return intFmt.format(v);
      case 'compact': return compact.format(v);
      case 'money': return (v < 0 ? '−$' : '$') + Math.abs(v).toFixed(2);
      case 'pct': return (v * (f.scale || 1)).toFixed(1) + '%';
      case 'ratio': return v.toFixed(2) + '×';
      case 'decimal': return v.toFixed(1);
      default: return f.type === 'score' ? v.toFixed(1) : String(Math.round(v * 100) / 100);
    }
  }
  function fmt(f, v, p) {
    if (v === 'unverified') return UNV;
    if (!has(v)) return '<span class="none" aria-label="no data">–</span>';
    const plus = p && p._atLeast && p._atLeast.includes(f.key) ? '+' : '';
    return esc(fmtPlain(f, v)) + plus;
  }

  // ---------- data ----------
  let PRODUCTS = [];
  let META = {};
  const DOMAIN = {}; // key -> sorted distinct values (range) or options (select)

  // Evenly spaced slider positions from min to max, about 200 steps, on a round step size
  // (1, 2 or 5 times a power of ten). Scores step by 0.1; counts never step below 1.
  function valueGrid(f, min, max) {
    let step;
    if (f.type === 'score') step = 0.1;
    else {
      const raw = (max - min) / 200;
      const pow = Math.pow(10, Math.floor(Math.log10(raw)));
      step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw);
      if (['int', 'compact'].includes(f.format)) step = Math.max(1, Math.round(step));
    }
    const dec = Math.max(0, -Math.floor(Math.log10(step)) + 1);
    const round = (v) => Number(v.toFixed(dec));
    const grid = [min];
    for (let v = Math.floor(min / step + 1) * step; v < max - step / 2; v += step) grid.push(round(v));
    grid.push(max);
    return grid;
  }

  function prepare(list) {
    list.forEach((p) => {
      FIELDS.forEach((f) => { if (!(f.key in p) && !f.computed && !f.derive) p[f.key] = null; });
      // Derived fields first, so they can carry a weight or be a dependsOn target.
      FIELDS.forEach((f) => { if (f.derive) { try { p[f.key] = f.derive(p); } catch (e) { p[f.key] = null; } } });
      FIELDS.forEach((f) => { if (f.dependsOn && !has(p[f.dependsOn])) p[f.key] = null; });
      let num = 0, den = 0, unv = 0;
      WEIGHTED.forEach((f) => {
        const v = p[f.key];
        if (isNum(v)) { num += f.weight * v; den += f.weight; }
        else if (v === 'unverified') unv++;
      });
      p.score = den ? Math.round((num / den) * 100) / 100 : null;
      p._den = den;
      p._unverifiedCriteria = unv;
      p._rejected = C.rejectIf ? !!C.rejectIf(p) : false;
      p._eligible = !p._rejected && (C.topEligible ? !!C.topEligible(p) : true) && isNum(p.score);
    });
    const byScore = (a, b) => (b.score ?? -1) - (a.score ?? -1);
    const ranked = list.filter((p) => !p._rejected).sort(byScore).concat(list.filter((p) => p._rejected).sort(byScore));
    ranked.forEach((p, i) => { p._rank = i + 1; });
    list.filter((p) => p._eligible).sort(byScore).slice(0, C.topN).forEach((p, i) => { p._top = true; p._topPos = i + 1; });

    FIELDS.forEach((f) => {
      const kind = filterKind(f);
      if (kind === 'range') {
        const vals = [...new Set(list.map((p) => p[f.key]).filter((v) => f.type === 'date' ? has(v) : isNum(v)))].sort(cmp);
        if (vals.length < 2) return;
        // Dates step through the dates in the data; numbers move evenly by value.
        DOMAIN[f.key] = f.type === 'date' ? vals : valueGrid(f, vals[0], vals[vals.length - 1]);
      } else if (kind === 'select') {
        const opts = [...new Set(list.map((p) => p[f.key]).filter(has).map(String))].sort((a, b) => a.localeCompare(b));
        if (opts.length > 1) DOMAIN[f.key] = opts;
      }
    });
    return list;
  }

  // ---------- state ----------
  const state = { view: 'all', q: '', sortKey: 'score', sortDir: -1, filters: {}, open: null };
  let visible = [];

  function viewFromHash() {
    const m = location.hash.match(/^#\/(all|top)(?:\/(.+))?$/);
    state.view = m ? m[1] : 'all';
    let id = null;
    if (m && m[2]) { try { id = decodeURIComponent(m[2]); } catch (e) { id = null; } }
    state.open = id;
  }
  const hashFor = (id) => '#/' + state.view + (id != null ? '/' + encodeURIComponent(id) : '');

  function passes(p) {
    if (state.view === 'top' && !p._top) return false;
    if (state.q) {
      const hay = [p[C.nameField], ...META_FIELDS.map((k) => p[k]), ...FIELDS.filter((f) => f.searchable).map((f) => p[f.key])]
        .filter(has).join(' ').toLowerCase();
      if (!state.q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => hay.includes(t))) return false;
    }
    for (const [key, flt] of Object.entries(state.filters)) {
      const v = p[key];
      if (flt.kind === 'select') { if (String(v) !== flt.value) return false; }
      else {
        if (!has(v)) { if (flt.keepMissing) continue; return false; }
        if (cmp(v, flt.lo) < 0 || cmp(v, flt.hi) > 0) return false;
      }
    }
    return true;
  }

  function sorted(list) {
    const key = state.sortKey, dir = state.sortDir;
    return list.slice().sort((a, b) => {
      if (key === 'rank') return dir * (a._rank - b._rank);
      if (key === C.nameField) return dir * String(a[key]).localeCompare(String(b[key]));
      const av = a[key], bv = b[key];
      const ah = has(av) && (isNum(av) || typeof av === 'string'), bh = has(bv) && (isNum(bv) || typeof bv === 'string');
      if (ah && !bh) return -1;           // missing values always sink to the bottom
      if (!ah && bh) return 1;
      if (!ah && !bh) return a._rank - b._rank;
      return dir * cmp(av, bv) || a._rank - b._rank;
    });
  }

  // ---------- score strip ----------
  function strip(p, h, tick = 3, gap = 2) {
    const w = WEIGHTED.length * (tick + gap) - gap;
    const ticks = WEIGHTED.map((f, i) => {
      const v = p[f.key], x = i * (tick + gap);
      if (!isNum(v)) return `<rect class="t-na" x="${x + 0.5}" y="${h - 4.5}" width="${tick - 1}" height="4" rx="0.5"><title>${esc(f.label)}: ${v === 'unverified' ? 'unverified' : 'no data'}</title></rect>`;
      const th = Math.max(2, Math.round((v / 10) * h));
      const cls = v >= 7 ? 't-hi' : v >= 4 ? 't-mid' : 't-lo';
      return `<rect class="${cls}" x="${x}" y="${h - th}" width="${tick}" height="${th}" rx="1"><title>${esc(f.label)}: ${fmtPlain(f, v)}</title></rect>`;
    }).join('');
    return `<svg class="strip" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Criteria scores, highest weight first">${ticks}</svg>`;
  }

  // ---------- rendering: list ----------
  function renderList() {
    visible = sorted(PRODUCTS.filter(passes));
    const total = state.view === 'top' ? PRODUCTS.filter((p) => p._top).length : PRODUCTS.length;
    const res = $('#results');

    if (!visible.length) {
      announce('No products match');
      res.innerHTML = `<div class="empty"><h2>No products match</h2><p>Try a wider range or remove a filter.</p>
        <button class="btn" type="button" data-action="clear">Clear filters and search</button></div>`;
      return;
    }

    const th = (key, label, cls = '') => {
      const active = state.sortKey === key;
      const aria = active ? ` aria-sort="${state.sortDir < 0 ? 'descending' : 'ascending'}"` : '';
      return `<th role="columnheader" class="${cls}"${aria}><button class="th-btn" type="button" data-sort="${key}">${esc(label)}${ICON.arrow}</button></th>`;
    };
    const head = th('rank', '#', 'rank') + th(C.nameField, 'Product', 'prod') +
      TABLE.map((f, i) => th(f.key, f.label === 'Score' ? 'Score' : shortLabel(f), (f.type === 'score' && f.computed ? 'score' : 'num') + (i > 4 ? ' col-opt' : ''))).join('');

    const rows = visible.map((p) => {
      const tags = (state.view === 'all' && p._top ? `<span class="top-mark">Top ${C.topN}</span>` : '') +
        (p._rejected ? '<span class="rej-mark">Rejected</span>' : '');
      const cells = TABLE.map((f, i) => {
        if (f.computed && f.key === 'score') {
          return `<td role="cell" class="score"><div class="score-cell">${strip(p, 20)}<span class="score-num">${fmt(f, p.score, p)}</span></div></td>`;
        }
        return `<td role="cell" class="cell num${f.card ? ' on-card' : ''}${f.card && !has(p[f.key]) && p[f.key] !== 'unverified' ? ' is-empty' : ''}${i > 4 ? ' col-opt' : ''}" data-label="${esc(shortLabel(f))}">${fmt(f, p[f.key], p)}</td>`;
      }).join('');
      return `<tr role="row" data-id="${esc(p.id)}"${state.open === p.id ? ' class="is-open"' : ''}>
        <td role="cell" class="rank">${state.view === 'top' ? p._topPos : p._rank}</td>
        <td role="cell" class="prod"><div class="prod-cell">${IMG_FIELD ? thumb(p) : ''}<div><a class="prod-name" href="${esc(hashFor(p.id))}">${esc(p[C.nameField])}</a><span class="prod-meta">${esc(META_FIELDS.map((k) => p[k]).filter(has).join(' · '))}${tags}</span></div></div></td>
        ${cells}</tr>`;
    }).join('');

    announce(`Showing ${visible.length} of ${total} products`);
    res.innerHTML = `<p class="summary">Showing ${visible.length} of ${total} products</p>
      <div class="table-wrap"><table role="table"><thead role="rowgroup"><tr role="row">${head}</tr></thead><tbody role="rowgroup">${rows}</tbody></table></div>`;
  }

  function shortLabel(f) { return f.short || f.label.replace(/\s*\(.*\)$/, ''); }

  let liveTimer;
  function announce(text) {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => { const el = $('#live'); if (el.textContent !== text) el.textContent = text; }, 400);
  }

  function renderChrome() {
    const top = PRODUCTS.filter((p) => p._top).length;
    $('#count-all').textContent = PRODUCTS.length;
    $('#count-top').textContent = top;
    $('#top-label').textContent = 'Top ' + C.topN;
    document.querySelectorAll('.view-link').forEach((a) => {
      if (a.dataset.view === state.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const title = state.view === 'top' ? `Top ${C.topN}` : 'All products';
    $('#page-title').textContent = title;
    $('#page-sub').textContent = state.view === 'top'
      ? `The ${top} highest scores that pass the rules, out of ${PRODUCTS.length} products`
      : `${PRODUCTS.length} products, ranked by score`;
    document.title = `${title} · ${C.title}`;
  }

  // ---------- filters ----------
  function renderFilters() {
    const groups = C.groups.map((g) => {
      const fields = FIELDS.filter((f) => f.group === g.key && DOMAIN[f.key]);
      if (!fields.length) return '';
      return `<details class="fgroup" data-group="${g.key}"${g.key === 'overview' ? ' open' : ''}>
        <summary>${esc(g.label)}<span class="gcount" data-gcount="${g.key}"></span>${ICON.down}</summary>
        <div class="fgroup-body">${fields.map(filterField).join('')}</div></details>`;
    }).join('');
    $('#filter-groups').innerHTML = groups;
    syncFilterUI();
  }

  function filterField(f) {
    const id = 'f-' + f.key;
    if (filterKind(f) === 'select') {
      return `<div class="field" data-key="${f.key}"><div class="field-top"><label class="field-label" for="${id}">${esc(f.label)}</label></div>
        <select id="${id}" data-filter="${f.key}"><option value="">Any</option>${DOMAIN[f.key].map((o) => `<option>${esc(o)}</option>`).join('')}</select></div>`;
    }
    const n = DOMAIN[f.key].length - 1;
    return `<div class="field" data-key="${f.key}">
      <div class="field-top"><span class="field-label" id="${id}-l">${esc(f.label)}</span><span class="field-val" data-val="${f.key}"></span></div>
      <div class="range"><div class="track"></div><div class="fill" data-fill="${f.key}"></div>
        <input type="range" min="0" max="${n}" step="1" value="0" data-lo="${f.key}" aria-label="${esc(f.label)}, minimum">
        <input type="range" min="0" max="${n}" step="1" value="${n}" data-hi="${f.key}" aria-label="${esc(f.label)}, maximum">
      </div></div>`;
  }

  function rangeLabel(f, lo, hi) { return `${fmtPlain(f, lo)} to ${fmtPlain(f, hi)}`; }

  function syncFilterUI() {
    FIELDS.forEach((f) => {
      const d = DOMAIN[f.key];
      if (!d) return;
      const flt = state.filters[f.key];
      const field = document.querySelector(`.field[data-key="${f.key}"]`);
      if (!field) return;
      field.classList.toggle('active', !!flt);
      if (filterKind(f) === 'select') { field.querySelector('select').value = flt ? flt.value : ''; return; }
      const loI = flt ? d.indexOf(flt.lo) : 0, hiI = flt ? d.indexOf(flt.hi) : d.length - 1;
      const lo = field.querySelector('[data-lo]'), hi = field.querySelector('[data-hi]');
      lo.value = loI; hi.value = hiI;
      lo.setAttribute('aria-valuetext', fmtPlain(f, d[loI])); hi.setAttribute('aria-valuetext', fmtPlain(f, d[hiI]));
      const n = d.length - 1;
      const fill = field.querySelector('[data-fill]');
      fill.style.left = (loI / n) * 100 + '%';
      fill.style.right = (100 - (hiI / n) * 100) + '%';
      const missing = flt ? PRODUCTS.filter((p) => !has(p[f.key])).length : 0;
      field.querySelector('[data-val]').textContent = rangeLabel(f, d[loI], d[hiI]);
      let note = field.querySelector('.field-note');
      if (flt && missing) {
        if (!note) {
          note = document.createElement('label'); note.className = 'field-note';
          note.innerHTML = `<input type="checkbox" data-keep="${f.key}"> <span></span>`;
          field.appendChild(note);
        }
        note.querySelector('input').checked = !!flt.keepMissing;
        note.querySelector('span').textContent = `Include ${missing} product${missing === 1 ? '' : 's'} with no data for this`;
      } else if (note) note.remove();
    });
    C.groups.forEach((g) => {
      const el = document.querySelector(`[data-gcount="${g.key}"]`);
      if (!el) return;
      const n = Object.keys(state.filters).filter((k) => BY_KEY[k].group === g.key).length;
      el.textContent = n ? `${n} on` : '';
    });
    const count = Object.keys(state.filters).length;
    const badge = $('#filter-count');
    badge.hidden = !count;
    badge.textContent = count;
  }

  function renderChips() {
    const chips = Object.entries(state.filters).map(([key, flt]) => {
      const f = BY_KEY[key];
      const val = flt.kind === 'select' ? flt.value : rangeLabel(f, flt.lo, flt.hi);
      return `<span class="chip">${esc(shortLabel(f))}: <b>${esc(val)}</b><button type="button" data-remove="${key}" aria-label="Remove ${esc(f.label)} filter">${ICON.x}</button></span>`;
    });
    if (state.q) chips.unshift(`<span class="chip">Search: <b>${esc(state.q)}</b><button type="button" data-remove="__q" aria-label="Clear search">${ICON.x}</button></span>`);
    $('#chips').innerHTML = chips.length ? chips.join('') + '<button class="link-btn" type="button" data-action="clear">Clear all</button>' : '';
    const shown = PRODUCTS.filter(passes).length;
    $('#show-results').textContent = `Show ${shown} product${shown === 1 ? '' : 's'}`;
  }

  // ---------- detail ----------
  function renderDetail() {
    const sheet = $('#detail');
    const p = state.open != null ? PRODUCTS.find((x) => x.id === state.open) : null;
    document.querySelectorAll('tbody tr').forEach((tr) => tr.classList.toggle('is-open', p && tr.dataset.id === p.id));
    if (!p) { closeLayer('detail'); return; }

    const idx = visible.findIndex((x) => x.id === p.id);
    const prev = idx > 0 ? visible[idx - 1] : null, next = idx >= 0 && idx < visible.length - 1 ? visible[idx + 1] : null;

    const links = (C.links || []).map((l) => {
      let url = null; try { url = l.url(p); } catch (e) { /* ignore */ }
      return url ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}${ICON.ext}</a>` : '';
    }).join('');

    const flags = [];
    if (p._rejected) flags.push(C.rejectedNote || 'Rejected by the scoring rules.');
    else if (!p._eligible) flags.push(C.topIneligibleNote || 'Not eligible for the top list.');
    const coverage = p._den / TOTAL_WEIGHT;
    const scoreCap = `Score uses ${Math.round(coverage * 100)}% of the criteria weight` +
      (p._unverifiedCriteria ? `; ${p._unverifiedCriteria} unverified criteri${p._unverifiedCriteria === 1 ? 'on is' : 'a are'} left out` : '');

    // The first group (overview) sits in the header as a compact row; the rest are sections.
    const [headGroup, ...restGroups] = C.groups;
    const headStats = FIELDS.filter((f) => f.group === headGroup.key && !f.computed && !f.headline && !META_FIELDS.includes(f.key) && (has(p[f.key]) || p[f.key] === 'unverified'));
    const headline = HEADLINE.filter((f) => has(p[f.key]) || p[f.key] === 'unverified').map((f) =>
      `<div class="d-headline"><div class="d-headline-num">${fmt(f, p[f.key], p)}</div><div class="d-score-of">${esc(f.suffix || f.label)}</div></div>`).join('');
    const photos = imagesOf(p);
    const gallery = photos.length ? `<div class="gallery">${photos.map((u, i) =>
      `<a class="photo" href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="Open photo ${i + 1} of ${esc(p[C.nameField])}">${PHOTO_ICON}<img src="${esc(u)}" alt="${esc(p[C.nameField])}, photo ${i + 1}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>`).join('')}</div>` : '';
    const headRow = headStats.length ? `<dl class="stats d-head-stats">${headStats.map((f) => `<div class="stat"><dt>${esc(f.label)}</dt><dd>${fmt(f, p[f.key], p)}</dd></div>`).join('')}</dl>` : '';
    const sections = restGroups.map((g) => g.key === 'criteria' ? breakdown(p) : section(p, g)).join('');

    sheet.innerHTML = `
      <div class="sheet-head">
        <span class="crumb">${idx >= 0 ? `${idx + 1} of ${visible.length}` : ''}</span>
        <button class="btn btn-ghost icon-btn" type="button" data-go="${prev ? esc(prev.id) : ''}" ${prev ? '' : 'disabled'} aria-label="Previous product">${ICON.prev}</button>
        <button class="btn btn-ghost icon-btn" type="button" data-go="${next ? esc(next.id) : ''}" ${next ? '' : 'disabled'} aria-label="Next product">${ICON.next}</button>
        <button class="btn btn-ghost icon-btn" type="button" data-close="detail" aria-label="Close">${ICON.x}</button>
      </div>
      <div class="sheet-body">
        ${gallery}
        <div class="d-hero">
          <div>
            <h2 class="d-title" id="detail-title">${esc(p[C.nameField])}</h2>
            <p class="d-meta">${esc([`Rank ${p._rank} of ${PRODUCTS.length}`, ...META_FIELDS.map((k) => p[k])].filter(has).join(' · '))}${p._top ? ` · <span class="tag tag-top">Top ${C.topN}</span>` : ''}</p>
          </div>
          <div class="d-figures">${headline}<div class="d-score"><div class="d-score-num">${fmt(BY_KEY.score, p.score, p)}</div><div class="d-score-of">score out of 10</div></div></div>
          <div class="d-strip">${strip(p, 40, 8, 4)}<span class="d-strip-cap">${esc(scoreCap)}.<br>Each bar is one criterion, highest weight first.</span></div>
          ${headRow}
          ${flags.map((t) => `<p class="d-flag">${esc(t)}</p>`).join('')}
        </div>
        ${links ? `<div class="d-links">${links}</div>` : ''}
        ${sections}
      </div>`;
    openLayer('detail');
    sheet.setAttribute('aria-labelledby', 'detail-title');
    $('.sheet-body', sheet).scrollTop = 0;
  }

  function section(p, g) {
    const fields = FIELDS.filter((f) => f.group === g.key && !f.computed && f.type !== 'images' && !META_FIELDS.includes(f.key));
    if (g.requires && !has(p[g.requires])) {
      // Show the note only if this section would otherwise have had something to say.
      return g.missingNote ? `<section class="d-sec"><h3>${esc(g.label)}</h3><p class="d-note">${esc(g.missingNote)}</p></section>` : '';
    }
    const statF = fields.filter((f) => ['number', 'score', 'date', 'category'].includes(f.type) && (has(p[f.key]) || p[f.key] === 'unverified'));
    const textF = fields.filter((f) => ['text', 'links', 'accounts'].includes(f.type) && (has(p[f.key]) || p[f.key] === 'unverified') && f.key !== C.idField && f.key !== C.nameField);
    if (!statF.length && !textF.length) return '';
    const stats = statF.length ? `<dl class="stats">${statF.map((f) => `<div class="stat"><dt>${esc(f.label)}</dt><dd>${fmt(f, p[f.key], p)}</dd></div>`).join('')}</dl>` : '';
    const seen = new Set();
    const blocks = textF.map((f) => textBlock(f, p[f.key], seen)).filter(Boolean);
    const texts = blocks.length ? `<div class="texts">${blocks.join('')}</div>` : '';
    if (!stats && !texts) return '';
    return `<section class="d-sec"><h3>${esc(g.label)}</h3>${stats}${texts}</section>`;
  }

  function textBlock(f, v, seen) {
    let body;
    if (v === 'unverified') body = `<p>${UNV}</p>`;
    else if (f.type === 'links') {
      body = `<ul class="linklist">${v.map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(prettyUrl(u))}</a></li>`).join('')}</ul>`;
    } else if (f.type === 'accounts') {
      if (!Array.isArray(v)) return '';
      const items = accountLinks(f, v, seen || new Set()).filter(Boolean);
      if (!items.length) return '';
      body = `<div class="accounts">${items.join('')}</div>`;
    } else if (f.split) {
      const parts = String(v).split(f.split).map((s) => s.trim()).filter(Boolean);
      const list = `<ul>${parts.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
      body = f.collapsed ? `<details><summary>Show ${parts.length} steps</summary>${list}</details>` : (parts.length > 1 ? list : `<p>${esc(parts[0] || '')}</p>`);
    } else body = `<p>${esc(v)}</p>`;
    return `<div class="text-block"><h4>${esc(f.label)}</h4>${body}</div>`;
  }

  const PROFILE = {
    tiktok: (h) => 'https://www.tiktok.com/@' + h,
    instagram: (h) => 'https://www.instagram.com/' + h + '/',
    youtube: (h) => 'https://www.youtube.com/@' + h,
  };
  function accountLinks(f, list, seen) {
    return list.map((raw) => {
      let url = /^https?:\/\//i.test(raw) ? raw : null;
      let handle = raw.replace(/^https?:\/\/[^/]+\/?/i, '').replace(/^@/, '').replace(/\/.*$/, '');
      if (!handle) return '';
      if (seen.has(handle.toLowerCase())) return '';
      seen.add(handle.toLowerCase());
      url = url || (PROFILE[f.platform] ? PROFILE[f.platform](handle) : null);
      return url ? `<a class="acct" href="${esc(url)}" target="_blank" rel="noopener noreferrer">@${esc(handle)}</a>` : `<span class="acct">@${esc(handle)}</span>`;
    });
  }
  function prettyUrl(u) {
    try {
      const x = new URL(u);
      const m = x.pathname.match(/@[^/]+/);
      if (x.hostname.includes('tiktok.com') && m) return m[0] + ' · video';
      return x.hostname.replace(/^www\./, '') + (x.pathname.length > 1 ? x.pathname.replace(/\/$/, '') : '');
    } catch (e) { return u; }
  }

  function breakdown(p) {
    if (!WEIGHTED.length) return '';
    const den = p._den || 1;
    const rows = WEIGHTED.map((f) => {
      const v = p[f.key];
      const ok = isNum(v);
      const cls = !ok ? '' : v >= 7 ? '' : v >= 4 ? 'mid' : 'lo';
      return `<div class="bd-row"><span>${esc(f.label)}</span><span class="w">${f.weight}%</span>
        <span class="bar${ok ? '' : ' na'}">${ok ? `<i class="${cls}" style="width:${Math.max(2, v * 10)}%"></i>` : ''}</span>
        <span class="v">${ok ? esc(fmtPlain(f, v)) : v === 'unverified' ? UNV : '<span class="none">no data</span>'}</span>
        <span class="c">${ok ? '+' + ((f.weight * v) / den).toFixed(2) : ''}</span></div>`;
    }).join('');
    return `<section class="d-sec"><h3>Score breakdown</h3>
      <div class="bd"><div class="bd-head"><span>Criterion</span><span class="r">Weight</span><span></span><span class="r">Score</span><span class="r c">Adds</span></div>${rows}</div>
      <p class="bd-foot">Each criterion is scored 0 to 10. The total is the weighted average of the criteria that have data, so unverified ones are left out rather than counted as zero. "Adds" is each criterion's share of the total.</p></section>`;
  }

  // ---------- layers (drawer, sheet) ----------
  let lastFocus = null;
  let returnId = null; // product whose row gets focus back when the detail closes
  function openLayer(id) {
    const el = document.getElementById(id);
    if (el.hidden) {
      lastFocus = document.activeElement;
      if (id === 'detail') returnId = state.open;
      el.hidden = false;
      if (id === 'filters') $('#open-filters').setAttribute('aria-expanded', 'true');
      requestAnimationFrame(() => (id === 'detail' ? el : el.querySelector('button, input, select')).focus({ preventScroll: true }));
    }
    $('#scrim').hidden = false;
    $('.app').inert = true;
    document.body.style.overflow = 'hidden';
  }
  function closeLayer(id) {
    const el = document.getElementById(id);
    let wasOpen = false;
    if (!el.hidden) {
      el.hidden = true;
      if (id === 'filters') $('#open-filters').setAttribute('aria-expanded', 'false');
      wasOpen = true;
    }
    if ($('#filters').hidden && $('#detail').hidden) { $('#scrim').hidden = true; $('.app').inert = false; document.body.style.overflow = ''; }
    if (!wasOpen) return;
    // The table may have been rebuilt while the layer was open, so find the row again.
    const row = id === 'detail' && returnId != null ? document.querySelector(`tbody tr[data-id="${CSS.escape(returnId)}"] .prod-name`) : null;
    const target = row || (lastFocus && document.contains(lastFocus) ? lastFocus : null);
    if (target) target.focus({ preventScroll: !row });
    if (id === 'detail') returnId = null;
  }
  function closeDetail() { history.replaceState(null, '', hashFor(null)); state.open = null; renderDetail(); }

  // ---------- updates ----------
  let listFrame = 0;
  function scheduleList() {
    if (listFrame) return;
    listFrame = setTimeout(() => { listFrame = 0; renderList(); }, 16); // at most about once per frame while dragging
  }

  function update() { renderChrome(); renderList(); renderChips(); syncFilterUI(); }

  function setRange(key, loI, hiI) {
    const d = DOMAIN[key];
    const n = d.length - 1;
    if (loI <= 0 && hiI >= n) delete state.filters[key];
    else state.filters[key] = { kind: 'range', lo: d[loI], hi: d[hiI], keepMissing: !!(state.filters[key] && state.filters[key].keepMissing) };
  }

  function clearAll() { state.filters = {}; state.q = ''; $('#search').value = ''; update(); }

  // ---------- events ----------
  function bind() {
    document.addEventListener('error', (e) => {
      if (e.target.tagName === 'IMG' && e.target.closest('.thumb, .photo')) e.target.remove();
    }, true);

    window.addEventListener('hashchange', () => { viewFromHash(); update(); renderDetail(); });

    let t;
    $('#search').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); update(); }, 120); });

    $('#sort').addEventListener('change', (e) => { state.sortKey = e.target.value; state.sortDir = e.target.value === C.nameField || e.target.value === 'rank' ? 1 : -1; update(); syncSort(); });
    $('#sort-dir').addEventListener('click', () => { state.sortDir *= -1; update(); syncSort(); });

    $('#open-filters').addEventListener('click', () => openLayer('filters'));
    $('#clear-filters').addEventListener('click', clearAll);
    $('#scrim').addEventListener('click', () => { closeLayer('filters'); if (!$('#detail').hidden) closeDetail(); });

    $('#filter-groups').addEventListener('input', (e) => {
      const el = e.target;
      if (el.dataset.keep) {
        if (state.filters[el.dataset.keep]) state.filters[el.dataset.keep].keepMissing = el.checked;
      } else if (el.dataset.filter) {
        if (el.value) state.filters[el.dataset.filter] = { kind: 'select', value: el.value };
        else delete state.filters[el.dataset.filter];
      } else if (el.dataset.lo || el.dataset.hi) {
        const key = el.dataset.lo || el.dataset.hi;
        const field = el.closest('.field');
        let lo = +field.querySelector('[data-lo]').value, hi = +field.querySelector('[data-hi]').value;
        if (lo > hi) { if (el.dataset.lo) lo = hi; else hi = lo; }
        setRange(key, lo, hi);
      } else return;
      renderChips(); syncFilterUI(); scheduleList();
    });

    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-sort],[data-remove],[data-action],[data-close],[data-go],tbody tr');
      if (!el) return;
      if (el.dataset.sort) {
        const key = el.dataset.sort;
        if (state.sortKey === key) state.sortDir *= -1;
        else { state.sortKey = key; state.sortDir = key === C.nameField || key === 'rank' ? 1 : -1; }
        update(); syncSort();
      } else if (el.dataset.remove) {
        if (el.dataset.remove === '__q') { state.q = ''; $('#search').value = ''; } else delete state.filters[el.dataset.remove];
        update();
      } else if (el.dataset.action === 'clear') clearAll();
      else if (el.dataset.close === 'filters') closeLayer('filters');
      else if (el.dataset.close === 'detail') closeDetail();
      else if ('go' in el.dataset && el.dataset.go) location.hash = hashFor(el.dataset.go);
      else if (el.matches('tbody tr')) location.hash = hashFor(el.dataset.id);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('#filters').hidden) closeLayer('filters');
        else if (!$('#detail').hidden) closeDetail();
      } else if (!$('#detail').hidden && !e.target.matches('input, select, textarea') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const b = $(`#detail [aria-label="${e.key === 'ArrowRight' ? 'Next' : 'Previous'} product"]`);
        if (b && !b.disabled) b.click();
      }
    });

    $('#theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
      syncTheme();
    });
  }

  function syncTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    const b = $('#theme-toggle');
    $('.theme-label', b).textContent = dark ? 'Light mode' : 'Dark mode';
    b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function syncSort() {
    $('#sort').value = state.sortKey;
    const b = $('#sort-dir');
    b.dataset.dir = state.sortDir < 0 ? 'desc' : 'asc';
    b.setAttribute('aria-label', 'Sort direction: ' + (state.sortDir < 0 ? 'high to low' : 'low to high'));
  }

  function renderSortOptions() {
    const opts = [['rank', 'Rank'], [C.nameField, 'Name']].concat(SORTABLE.filter((f) => DOMAIN[f.key] || f.computed).map((f) => [f.key, f.label]));
    $('#sort').innerHTML = opts.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('');
  }

  function renderSource() {
    const rows = [['Products', PRODUCTS.length], ['Source', META.source], ['Imported', META.imported]].filter(([, v]) => has(v));
    $('#source').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    $('#brand-name').textContent = C.title;
  }

  function fail(msg) {
    document.body.classList.remove('locked');
    $('#results').innerHTML = `<div class="empty"><h2>No product data</h2><p>${msg}</p></div>`;
  }

  // ---------- start ----------
  // The product data is published only in encrypted form (scripts/import.mjs).
  // Nothing renders until it is decrypted, so no URL or route shows data without the password.
  // After the first unlock the derived key is kept in this browser, so the password is asked once.
  const KEY_STORE = 'product-research-key';
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));

  async function loadEncrypted() {
    if (/^https?:$/.test(location.protocol)) {
      try { const r = await fetch('data/products.enc.json', { cache: 'no-store' }); if (r.ok) return await r.json(); } catch (e) { /* fall back */ }
    }
    // Opened from disk: browsers block reading JSON there, so load the script copy.
    await new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'data/products.enc.js';
      s.onload = s.onerror = resolve;
      document.head.appendChild(s);
    });
    return window.PRODUCTS_ENC || null;
  }

  async function decrypt(key, enc) {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(enc.iv) }, key, fromB64(enc.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  async function keyFromPassword(password, enc) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: fromB64(enc.salt), iterations: enc.iter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  }

  async function tryStoredKey(enc) {
    let raw = null;
    try { raw = localStorage.getItem(KEY_STORE); } catch (e) { return null; }
    if (!raw) return null;
    try {
      const key = await crypto.subtle.importKey('raw', fromB64(raw), 'AES-GCM', false, ['decrypt']);
      return await decrypt(key, enc);
    } catch (e) {
      try { localStorage.removeItem(KEY_STORE); } catch (e2) { /* ignore */ }
      return null; // data was re-encrypted with a new password
    }
  }

  function askPassword(enc) {
    return new Promise((resolve) => {
      const gate = $('#gate'), form = $('#gate-form'), input = $('#gate-pw'), err = $('#gate-error'), btn = $('#gate-submit');
      gate.hidden = false;
      input.focus();
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!input.value) return;
        err.hidden = true;
        btn.disabled = true; btn.textContent = 'Unlocking';
        try {
          const key = await keyFromPassword(input.value, enc);
          const data = await decrypt(key, enc);
          try { localStorage.setItem(KEY_STORE, toB64(await crypto.subtle.exportKey('raw', key))); } catch (e2) { /* private mode: asked again next time */ }
          input.value = '';
          gate.hidden = true;
          resolve(data);
        } catch (e2) {
          err.textContent = 'That password did not work. Check it and try again.';
          err.hidden = false;
          input.select();
        } finally {
          btn.disabled = false; btn.textContent = 'Unlock';
        }
      });
    });
  }

  async function load() {
    const enc = await loadEncrypted();
    if (!enc || !enc.data) return null;
    if (!window.crypto || !crypto.subtle) {
      fail('This browser cannot decrypt the data here. Open the site over https (or from disk in Chrome, Edge or Firefox).');
      return 'failed';
    }
    return (await tryStoredKey(enc)) || askPassword(enc);
  }

  $('#lock').addEventListener('click', () => {
    try { localStorage.removeItem(KEY_STORE); } catch (e) { /* ignore */ }
    location.reload();
  });

  syncTheme();
  load().then((data) => {
    if (data === 'failed') return;
    document.body.classList.remove('locked');
    const list = data && (Array.isArray(data) ? data : data.products);
    if (!list || !list.length) {
      fail('Run <code>node scripts/import.mjs your-file.csv</code> in the project folder, then reload this page.');
      return;
    }
    META = (data && data.meta) || {};
    list.forEach((p, i) => { p.id = String(p[C.idField || 'id'] ?? i + 1); });
    PRODUCTS = prepare(list);
    viewFromHash();
    renderSource(); renderSortOptions(); renderFilters(); syncSort(); bind();
    update(); renderDetail();
  });
})();
