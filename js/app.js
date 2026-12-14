/* List page: views, filters, sort, search, chips and the card metrics setting.
   Shared helpers come from js/core.js (window.PR); every field comes from js/config.js. */
(function () {
  'use strict';

  const { C, FIELDS, BY_KEY, META_FIELDS, IMG_FIELD, ICON, $, esc, isNum, has, cmp, shortLabel, isMetric,
    fmt, fmtPlain, thumb, strip, store, bindTheme, bindLock, unlock, productUrl } = window.PR;
  const SORTABLE = FIELDS.filter((f) => ['number', 'score', 'date'].includes(f.type));
  const filterKind = (f) => f.filter || ({ number: 'range', score: 'range', date: 'range', category: 'select' })[f.type] || 'none';

  // ---------- card metrics: exactly 4, picked by the user, saved in this browser ----------
  const CARD_COUNT = 4;
  const CARD_STORE = 'product-research-card-metrics';
  // Every metric in the config is offered, so a field added later shows up here on its own.
  const CARD_CHOICES = FIELDS.filter((f) => isMetric(f) && !f.computed);
  const CARD_DEFAULT = (C.cardDefaults || FIELDS.filter((f) => f.card).map((f) => f.key))
    .filter((k) => CARD_CHOICES.some((f) => f.key === k)).slice(0, CARD_COUNT);
  function loadCardKeys() {
    try {
      const keys = JSON.parse(store.get(CARD_STORE) || 'null');
      if (Array.isArray(keys) && keys.length === CARD_COUNT && keys.every((k) => CARD_CHOICES.some((f) => f.key === k))) return keys;
    } catch (e) { /* bad saved value: use the defaults */ }
    return CARD_DEFAULT.slice();
  }
  let cardKeys = loadCardKeys();
  const cardFields = () => cardKeys.map((k) => BY_KEY[k]);

  // ---------- data ----------
  let PRODUCTS = [];
  let META = {};
  const DOMAIN = {}; // key -> slider positions (range) or options (select)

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

  function buildDomains(list) {
    FIELDS.forEach((f) => {
      const kind = filterKind(f);
      if (kind === 'range') {
        const vals = [...new Set(list.map((p) => p[f.key]).filter((v) => f.type === 'date' ? typeof v === 'string' && has(v) : isNum(v)))].sort(cmp);
        if (vals.length < 2) return;
        // Dates step through the dates in the data; numbers move evenly by value.
        DOMAIN[f.key] = f.type === 'date' ? vals : valueGrid(f, vals[0], vals[vals.length - 1]);
      } else if (kind === 'select') {
        const opts = [...new Set(list.flatMap((p) => Array.isArray(p[f.key]) ? p[f.key] : [p[f.key]]).filter(has).map(String))].sort((a, b) => a.localeCompare(b));
        if (opts.length > 1) DOMAIN[f.key] = opts;
      }
    });
  }

  // ---------- state ----------
  const state = { view: 'all', q: '', sortKey: 'score', sortDir: -1, filters: {} };
  let visible = [];

  // #/all, #/top, and #/all?niche=Pets (used by "Other niches" on the product page)
  function viewFromHash() {
    const m = location.hash.match(/^#\/(all|top)(?:\/[^?]*)?(?:\?(.*))?$/);
    state.view = m ? m[1] : 'all';
    if (m && m[2]) {
      const q = new URLSearchParams(m[2]);
      for (const [k, v] of q) if (BY_KEY[k] && filterKind(BY_KEY[k]) === 'select' && v) state.filters[k] = { kind: 'select', value: v };
      history.replaceState(null, '', '#/' + state.view); // applied once; the chips show it and can clear it
    }
  }

  function passes(p) {
    if (state.view === 'top' && !p._top) return false;
    if (state.q && !state.q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => p._hay.includes(t))) return false;
    for (const [key, flt] of Object.entries(state.filters)) {
      const v = p[key];
      if (flt.kind === 'select') { if (!(Array.isArray(v) ? v.map(String).includes(flt.value) : String(v) === flt.value)) return false; }
      else {
        if (!has(v) || (BY_KEY[key].type !== 'date' && !isNum(v))) { if (flt.keepMissing) continue; return false; }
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
      if (ah && !bh) return -1; // missing values always sink to the bottom
      if (!ah && bh) return 1;
      if (!ah && !bh) return a._rank - b._rank;
      return dir * cmp(av, bv) || a._rank - b._rank;
    });
  }

  // ---------- rendering: list ----------
  // The filtered list is worked out once per change of view, search or filters, then reused.
  let memoKey = '', memo = [];
  function filtered() {
    const key = JSON.stringify([state.view, state.q, state.filters]);
    if (key !== memoKey) { memoKey = key; memo = PRODUCTS.filter(passes); }
    return memo;
  }

  function renderList() {
    visible = sorted(filtered());
    const total = state.view === 'top' ? PRODUCTS.filter((p) => p._top).length : PRODUCTS.length;
    const res = $('#results');

    if (!visible.length) {
      announce('No products match');
      res.innerHTML = `<div class="empty"><h2>No products match</h2><p>Try a wider range or remove a filter.</p>
        <button class="btn" type="button" data-action="clear">Clear filters and search</button></div>`;
      return;
    }

    const cols = cardFields();
    const th = (key, label, cls = '') => {
      const active = state.sortKey === key;
      const aria = active ? ` aria-sort="${state.sortDir < 0 ? 'descending' : 'ascending'}"` : '';
      const sortable = key === 'rank' || key === C.nameField || SORTABLE.some((f) => f.key === key);
      const inner = sortable ? `<button class="th-btn" type="button" data-sort="${key}">${esc(label)}${ICON.arrow}</button>` : esc(label);
      return `<th role="columnheader" class="${cls}"${aria}>${inner}</th>`;
    };
    const head = th('rank', '#', 'rank') + th(C.nameField, 'Product', 'prod') + th('score', 'Score', 'score') +
      cols.map((f) => th(f.key, shortLabel(f), f.type === 'category' ? 'txt' : 'num')).join('');

    const rows = visible.map((p) => {
      const tags = (state.view === 'all' && p._top ? `<span class="top-mark">Top ${C.topN}</span>` : '') +
        (p._rejected ? '<span class="rej-mark">Rejected</span>' : '');
      const cells = cols.map((f) => {
        const v = p[f.key];
        const empty = !has(v) && v !== 'unverified';
        return `<td role="cell" class="cell on-card ${f.type === 'category' ? 'txt' : 'num'}${empty ? ' is-empty' : ''}" data-label="${esc(shortLabel(f))}">${fmt(f, v, p)}</td>`;
      }).join('');
      const url = productUrl(p.id);
      return `<tr role="row" data-id="${esc(p.id)}">
        <td role="cell" class="rank">${state.view === 'top' ? p._topPos : p._rank}</td>
        <td role="cell" class="prod"><div class="prod-cell">${IMG_FIELD ? thumb(p) : ''}<div><a class="prod-name" href="${esc(url)}" target="_blank" rel="noopener">${esc(p[C.nameField])}<span class="sr-only"> (opens in a new tab)</span></a><span class="prod-meta">${esc(META_FIELDS.map((k) => p[k]).filter(has).join(' · '))}${tags}</span></div></div></td>
        <td role="cell" class="score"><div class="score-cell">${strip(p, 20)}<span class="score-num">${fmt(BY_KEY.score, p.score, p)}${partial(p)}</span></div></td>
        ${cells}</tr>`;
    }).join('');

    announce(`Showing ${visible.length} of ${total} products`);
    res.innerHTML = `<p class="summary">Showing ${visible.length} of ${total} products</p>
      <div class="table-wrap"><table role="table"><thead role="rowgroup"><tr role="row">${head}</tr></thead><tbody role="rowgroup">${rows}</tbody></table></div>`;
  }

  // A score worked out from under 90% of the criteria weight gets a quiet mark with the share.
  function partial(p) {
    const share = p._den / window.PR.TOTAL_WEIGHT;
    return share < 0.9 ? `<span class="cov" title="Only ${Math.round(share * 100)}% of the criteria weight has data; the rest is unverified">${Math.round(share * 100)}% data</span>` : '';
  }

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
      <div class="field-top"><span class="field-label">${esc(f.label)}</span><span class="field-val" data-val="${f.key}"></span></div>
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
      const loI = flt ? Math.max(0, d.indexOf(flt.lo)) : 0, hiI = flt ? Math.max(0, d.indexOf(flt.hi)) : d.length - 1;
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
    const shown = filtered().length;
    $('#show-results').textContent = `Show ${shown} product${shown === 1 ? '' : 's'}`;
  }

  // ---------- card metrics drawer ----------
  const hasAnyData = (f) => PRODUCTS.some((p) => has(p[f.key]));
  const pickLabel = (f) => `<label class="pick"><input type="checkbox" value="${f.key}" data-card="${f.key}"${hasAnyData(f) ? '' : ' disabled data-nodata'}><span>${esc(f.label)}${hasAnyData(f) ? '' : ' <span class="none">(no data yet)</span>'}</span></label>`;
  function renderCardPicker() {
    const groups = C.groups.map((g) => {
      const fields = CARD_CHOICES.filter((f) => f.group === g.key);
      if (!fields.length) return '';
      return `<fieldset class="pick-group"><legend>${esc(g.label)}</legend>${fields.map(pickLabel).join('')}</fieldset>`;
    }).join('');
    const loose = CARD_CHOICES.filter((f) => !C.groups.some((g) => g.key === f.group));
    $('#card-groups').innerHTML = groups + (loose.length ? `<fieldset class="pick-group"><legend>Other</legend>${loose.map(pickLabel).join('')}</fieldset>` : '');
    syncCardPicker(cardKeys);
  }
  let draftKeys = null;
  function syncCardPicker(keys) {
    draftKeys = keys.slice();
    document.querySelectorAll('[data-card]').forEach((cb) => { cb.checked = draftKeys.includes(cb.value); });
    const n = draftKeys.length;
    $('#card-status').textContent = n === CARD_COUNT
      ? `${CARD_COUNT} of ${CARD_COUNT} picked. Picking another replaces the oldest.`
      : `${n} of ${CARD_COUNT} picked: pick ${CARD_COUNT - n} more. Closing now keeps the last 4.`;
    $('#card-done').disabled = n !== CARD_COUNT;
    $('#card-summary').textContent = cardFields().map(shortLabel).join(', ');
  }
  function applyCards(keys) {
    cardKeys = keys.slice();
    store.set(CARD_STORE, JSON.stringify(cardKeys));
    renderList();
    syncCardPicker(cardKeys);
  }

  // ---------- layers (filters and card metrics drawers) ----------
  let lastFocus = null;
  const LAYERS = ['filters', 'cards'];
  function openLayer(id) {
    const el = document.getElementById(id);
    if (el.hidden) {
      lastFocus = document.activeElement;
      el.hidden = false;
      const opener = document.querySelector(`[aria-controls="${id}"]`);
      if (opener) opener.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(() => { const f = el.querySelector('button, input:not(:disabled), select'); if (f) f.focus({ preventScroll: true }); });
    }
    $('#scrim').hidden = false;
    $('.app').inert = true;
    document.body.style.overflow = 'hidden';
  }
  function closeLayer(id) {
    const el = document.getElementById(id);
    if (el.hidden) return;
    el.hidden = true;
    const opener = document.querySelector(`[aria-controls="${id}"]`);
    if (opener) opener.setAttribute('aria-expanded', 'false');
    if (id === 'cards') syncCardPicker(cardKeys); // an unfinished pick of fewer than 4 is dropped
    if (LAYERS.every((l) => document.getElementById(l).hidden)) { $('#scrim').hidden = true; $('.app').inert = false; document.body.style.overflow = ''; }
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  // ---------- updates ----------
  let listTimer = 0;
  function scheduleList() {
    if (listTimer) return;
    listTimer = setTimeout(() => { listTimer = 0; renderList(); }, 16); // at most about once per frame while dragging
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
    window.addEventListener('hashchange', () => { viewFromHash(); update(); });

    let t;
    $('#search').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); update(); }, 120); });

    $('#sort').addEventListener('change', (e) => { state.sortKey = e.target.value; state.sortDir = e.target.value === C.nameField || e.target.value === 'rank' ? 1 : -1; update(); syncSort(); });
    $('#sort-dir').addEventListener('click', () => { state.sortDir *= -1; update(); syncSort(); });

    $('#open-filters').addEventListener('click', () => openLayer('filters'));
    $('#open-cards').addEventListener('click', () => openLayer('cards'));
    $('#clear-filters').addEventListener('click', clearAll);
    $('#scrim').addEventListener('click', () => LAYERS.forEach(closeLayer));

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

    $('#card-groups').addEventListener('change', (e) => {
      const cb = e.target.closest('[data-card]');
      if (!cb) return;
      const keys = draftKeys.filter((k) => k !== cb.value);
      if (cb.checked) { keys.push(cb.value); while (keys.length > CARD_COUNT) keys.shift(); } // a fifth pick replaces the oldest
      syncCardPicker(keys);
      if (keys.length === CARD_COUNT) applyCards(keys); // the cards update as soon as there are exactly 4
    });
    $('#card-reset').addEventListener('click', () => applyCards(CARD_DEFAULT));

    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-sort],[data-remove],[data-action],[data-close],tbody tr');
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
      else if (el.dataset.close) closeLayer(el.dataset.close);
      else if (el.matches('tbody tr') && !e.target.closest('a')) {
        // The whole row opens the product page in a new tab, like the link in it.
        const w = window.open(productUrl(el.dataset.id), '_blank', 'noopener');
        if (w) w.opener = null;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') LAYERS.forEach(closeLayer);
    });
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
  bindTheme();
  bindLock();
  unlock().then(({ products, meta, error }) => {
    if (error) { fail(error); return; }
    META = meta;
    PRODUCTS = products;
    buildDomains(PRODUCTS);
    viewFromHash();
    renderSource(); renderSortOptions(); renderFilters(); renderCardPicker(); syncSort(); bind();
    update();
  }).catch((e) => { fail('Something went wrong while loading the data: ' + esc(e.message || e)); });
})();
