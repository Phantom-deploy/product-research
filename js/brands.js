/* Brands list page (brands.html): Brands, then niche, then brand concept.
   #/        every concept, grouped by group and niche, with the overview chart
   #/niche/<id>  one niche and its concepts
   A filter for every metric and criterion, search, sort and chips. Concepts open in their own page. */
(function () {
  'use strict';
  const { $, esc, isNum, ICON, EST, bindTheme, bindLock, store } = window.PR;
  const { B, FILE, DETAIL, COPY, CRIT, METRICS, load, numText, metricHtml, statusTag, miniBars, overviewScatter, scoreText } = window.BR;

  const CATS = B.categories;
  const cap = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);
  const NARROW = window.matchMedia('(max-width: 600px)').matches;
  const SORTS = [
    { key: 'rank', label: 'Verdict, then judges', dir: 1, value: (c) => c._rank },
    { key: 'niche', label: cap(window.BR.COPY.niche) + ' name', dir: 1, value: (c) => c.niche.toLowerCase() },
    ...METRICS.map((m) => ({ key: m.key, label: m.label, dir: -1, value: m.value })),
  ];
  const STORE = FILE + '-view';
  const state = { q: '', sort: 'rank', dir: 1, filters: {} };
  try { const saved = JSON.parse(store.get(STORE)); if (saved && typeof saved === 'object') Object.assign(state, { sort: saved.sort || 'rank', dir: saved.dir === -1 ? -1 : 1 }); } catch (e) { /* ignore */ }
  let ALL = [];
  let route = { niche: null };
  const DOMAIN = {};
  const save = () => store.set(STORE, JSON.stringify({ sort: state.sort, dir: state.dir }));
  const metric = (key) => METRICS.find((m) => m.key === key);
  const cat = (key) => CATS.find((g) => g.key === key);
  const pl = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

  // ---------- filter domains: sliders move evenly by value on a round step ----------
  function valueGrid(m, min, max) {
    let step;
    if (m.format === 'score') step = 0.1;
    else {
      const raw = (max - min) / 100 || 1;
      const pow = Math.pow(10, Math.floor(Math.log10(raw)));
      step = [1, 2, 5, 10].map((k) => k * pow).find((s) => s >= raw);
      if (m.format === 'int' || m.format === 'pct') step = Math.max(1, Math.round(step));
    }
    const dec = Math.max(0, -Math.floor(Math.log10(step)) + 1);
    const grid = [min];
    for (let v = Math.floor(min / step + 1) * step; v < max - step / 2; v += step) grid.push(Number(v.toFixed(dec)));
    grid.push(max);
    return grid;
  }
  function buildDomains() {
    METRICS.forEach((m) => {
      const vals = ALL.map((c) => safe(() => m.value(c))).filter(isNum);
      if (new Set(vals).size < 2) return;
      DOMAIN[m.key] = valueGrid(m, Math.min(...vals), Math.max(...vals));
    });
    CATS.forEach((g) => {
      const vals = [...new Set(ALL.map((c) => safe(() => g.value(c))).filter((v) => typeof v === 'string' && v))].sort((a, b) => a.localeCompare(b));
      if (vals.length > 1) DOMAIN[g.key] = vals;
    });
  }
  function safe(fn) { try { return fn(); } catch (e) { return null; } }

  function renderFilters() {
    const field = (m) => {
      const d = DOMAIN[m.key];
      if (!d) return '';
      const n = d.length - 1;
      return `<div class="field" data-key="${m.key}">
        <div class="field-top"><span class="field-label">${esc(m.label)}${m.estimated ? ' ' + EST : ''}</span><span class="field-val" data-val="${m.key}"></span></div>
        <div class="range"><div class="track"></div><div class="fill" data-fill="${m.key}"></div>
          <input type="range" min="0" max="${n}" step="1" value="0" data-lo="${m.key}" aria-label="${esc(m.label)}, minimum">
          <input type="range" min="0" max="${n}" step="1" value="${n}" data-hi="${m.key}" aria-label="${esc(m.label)}, maximum"></div></div>`;
    };
    const select = (g) => DOMAIN[g.key] ? `<div class="field" data-key="${g.key}"><div class="field-top"><label class="field-label" for="f-${g.key}">${esc(g.label)}</label></div>
        <select id="f-${g.key}" data-select="${g.key}"><option value="">Any</option>${DOMAIN[g.key].map((v) => `<option>${esc(v)}</option>`).join('')}</select></div>` : '';
    const groups = [
      { key: 'cats', title: 'Verdict and type', html: CATS.map(select).join('') },
      { key: 'metrics', title: 'Scores and money', html: METRICS.filter((m) => m.group !== 'criteria').map(field).join('') },
      { key: 'criteria', title: 'The 7 criteria', html: METRICS.filter((m) => m.group === 'criteria').map(field).join('') },
    ].filter((g) => g.html);
    $('#filter-groups').innerHTML = groups.length
      ? groups.map((g, i) => `<details class="fgroup" data-group="${g.key}"${i === 0 ? ' open' : ''}><summary>${esc(g.title)}<span class="gcount" data-gcount="${g.key}"></span>${ICON.down}</summary><div class="fgroup-body">${g.html}</div></details>`).join('')
      : '<p class="pick-intro">Filters appear once there are at least two concepts that differ.</p>';
    syncFilterUI();
  }
  function syncFilterUI() {
    METRICS.forEach((m) => {
      const d = DOMAIN[m.key], fieldEl = document.querySelector(`.field[data-key="${m.key}"]`);
      if (!d || !fieldEl) return;
      const f = state.filters[m.key];
      const loI = f ? f.loI : 0, hiI = f ? f.hiI : d.length - 1, n = d.length - 1;
      const lo = fieldEl.querySelector('[data-lo]'), hi = fieldEl.querySelector('[data-hi]');
      lo.value = loI; hi.value = hiI;
      lo.setAttribute('aria-valuetext', numText(m.format, d[loI])); hi.setAttribute('aria-valuetext', numText(m.format, d[hiI]));
      const fill = fieldEl.querySelector('[data-fill]');
      fill.style.left = (loI / n) * 100 + '%';
      fill.style.right = (100 - (hiI / n) * 100) + '%';
      fieldEl.querySelector('[data-val]').textContent = `${numText(m.format, d[loI])} to ${numText(m.format, d[hiI])}`;
      fieldEl.classList.toggle('active', !!f);
      const missing = f ? ALL.filter((c) => !isNum(safe(() => m.value(c)))).length : 0;
      let note = fieldEl.querySelector('.field-note');
      if (f && missing) {
        if (!note) { note = document.createElement('label'); note.className = 'field-note'; note.innerHTML = `<input type="checkbox" data-keep="${m.key}"> <span></span>`; fieldEl.appendChild(note); }
        note.querySelector('input').checked = !!f.keepMissing;
        note.querySelector('span').textContent = `Include ${pl(missing, COPY.one)} with no data for this`;
      } else if (note) note.remove();
    });
    CATS.forEach((g) => { const s = document.querySelector(`[data-select="${g.key}"]`); if (s) { s.value = (state.filters[g.key] || {}).value || ''; s.closest('.field').classList.toggle('active', !!state.filters[g.key]); } });
    const inGroup = { cats: 0, metrics: 0, criteria: 0 };
    Object.keys(state.filters).forEach((k) => { if (cat(k)) inGroup.cats++; else if (metric(k) && metric(k).group === 'criteria') inGroup.criteria++; else inGroup.metrics++; });
    Object.entries(inGroup).forEach(([k, n]) => { const el = document.querySelector(`[data-gcount="${k}"]`); if (el) el.textContent = n ? `${n} on` : ''; });
    const n = Object.keys(state.filters).length;
    $('#filter-count').hidden = !n; $('#filter-count').textContent = n;
  }

  // ---------- list ----------
  function matches(c) {
    if (route.niche && c._niche !== route.niche) return false;
    if (state.q && !state.q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => c._hay.includes(t))) return false;
    for (const [key, f] of Object.entries(state.filters)) {
      const m = metric(key);
      if (m) { const v = safe(() => m.value(c)); if (!isNum(v)) { if (!f.keepMissing) return false; continue; } if (v < f.lo - 1e-9 || v > f.hi + 1e-9) return false; continue; }
      const g = cat(key);
      if (g && safe(() => g.value(c)) !== f.value) return false;
    }
    return true;
  }
  function sorter() {
    const s = SORTS.find((x) => x.key === state.sort) || SORTS[0];
    const dir = state.dir * s.dir;
    return (a, b) => {
      const va = safe(() => s.value(a)), vb = safe(() => s.value(b));
      const na = va === null || va === undefined || va === 'unverified', nb = vb === null || vb === undefined || vb === 'unverified';
      if (na !== nb) return na ? 1 : -1; // no data always last
      if (!na && va !== vb) return (va < vb ? -1 : 1) * dir;
      return a._rank - b._rank;
    };
  }

  function card(c, i) {
    const names = ((c.brand && c.brand.names) || []).slice(0, 3);
    const nm = metric('net_margin_pct');
    return `<a class="bcard${firstPaint ? ' rise' : ''}" style="--i:${Math.min(i, 12)}" href="${DETAIL}?id=${encodeURIComponent(c.id)}">
      <div class="bcard-top"><span class="bcard-niche">#${c._rank} · ${esc(c.niche)}</span>${statusTag(c)}</div>
      <h3 class="bcard-title">${esc(c.concept)}</h3>
      ${names.length ? `<p class="bcard-names">${names.map(esc).join(' · ')}</p>` : ''}
      <div class="bcard-figs">
        <div><span class="fig-num">${scoreText(c._judgeAvg)}</span><span class="fig-cap">Judges</span></div>
        <div><span class="fig-num">${scoreText(c._total)}</span><span class="fig-cap">Research${c._coverage > 0 && c._coverage < 0.999 ? ` · ${CRIT.filter((k) => isNum(c.scores[k.key])).length} of ${CRIT.length}` : ''}</span></div>
        <div><span class="fig-num sm">${metricHtml(nm, c)}</span><span class="fig-cap">Net margin</span></div>
        <div class="bcard-bars">${miniBars(c)}<span class="fig-cap">7 criteria</span></div>
      </div>
      ${sortLine(c)}
      ${c.what_none_do ? `<p class="bcard-gap"><b>Gap</b> ${esc(c.what_none_do)}</p>` : ''}
    </a>`;
  }

  // When sorted by a figure the card does not already show, show it, so the order makes sense.
  const ON_CARD = ['rank', 'niche', 'judge_avg', 'total', 'net_margin_pct'];
  function sortLine(c) {
    if (ON_CARD.includes(state.sort)) return '';
    const m = metric(state.sort);
    return m ? `<p class="bcard-sortval">${esc(m.label)}: <b>${metricHtml(m, c)}</b></p>` : '';
  }
  let visible = [];
  let firstPaint = true;
  const rise = () => (firstPaint ? ' rise' : '');
  function render() {
    save();
    visible = ALL.filter(matches).sort(sorter());
    const ids = new Set(visible.map((c) => c.id));
    renderHead();
    $('#overview').innerHTML = route.niche ? '' : renderOverview(ids);
    // Groups and niches follow the order of their first concept under the current sort.
    const groups = new Map();
    visible.forEach((c) => {
      if (!groups.has(c.group)) groups.set(c.group, new Map());
      const g = groups.get(c.group);
      if (!g.has(c._niche)) g.set(c._niche, []);
      g.get(c._niche).push(c);
    });
    let i = 0;
    const res = $('#results');
    if (!visible.length) {
      res.innerHTML = `<div class="empty b-empty${rise()}"><h2>No ${esc(COPY.many)} match</h2><p>Widen a range, remove a filter or clear the search.</p><button class="btn" type="button" data-action="clear">Clear all filters</button></div>`;
    } else if (route.niche || state.sort !== 'rank') {
      const s = SORTS.find((x) => x.key === state.sort) || SORTS[0];
      res.innerHTML = `${route.niche ? '' : `<p class="sort-note">Sorted by ${esc(s.label.toLowerCase())} across every group. Choose “Verdict, then judges” to see them grouped.</p>`}<div class="bcards">${visible.map((c) => card(c, i++)).join('')}</div>`;
    } else {
      res.innerHTML = [...groups].map(([group, niches]) => `<section class="bgroup" aria-label="${esc(group)}">
        <h2 class="bgroup-title">${esc(group)} <span class="gcount">${pl([...niches.values()].flat().length, COPY.one)}</span></h2>
        ${(() => { const all = [...niches.values()]; const singles = all.filter((cs) => cs.length === 1).flat(); const multi = all.filter((cs) => cs.length > 1);
          let out = '', buf = [];
          const flush = () => { if (buf.length) out += `<div class="bcards">${buf.map((c) => card(c, i++)).join('')}</div>`; buf = []; };
          all.forEach((cs) => { if (cs.length === 1) { buf.push(cs[0]); return; } flush(); out += `<div class="bniche"><h3 class="bniche-title"><a href="#/niche/${esc(cs[0]._niche)}">${esc(cs[0].niche)}</a> <span class="gcount">${cs.length} ${esc(COPY.many)}</span></h3><div class="bcards">${cs.map((c) => card(c, i++)).join('')}</div></div>`; });
          flush(); void singles; void multi; return out; })()}
      </section>`).join('');
    }
    renderChips();
    announce(`${visible.length} of ${pl(route.niche ? ALL.filter((c) => c._niche === route.niche).length : ALL.length, COPY.one)} shown`);
    $('#show-results').textContent = `Show ${pl(visible.length, COPY.one)}`;
    syncFilterUI();
    firstPaint = false;
  }
  let liveTimer;
  function announce(t) { clearTimeout(liveTimer); liveTimer = setTimeout(() => { $('#live').textContent = t; }, 400); }

  function renderHead() {
    const niches = new Set(ALL.map((c) => c._niche)).size;
    if (route.niche) {
      const cs = ALL.filter((c) => c._niche === route.niche);
      const first = cs[0];
      $('#crumbs').innerHTML = `<a href="#/">${esc(B.sectionLabel || 'Brands')}</a><span aria-hidden="true">/</span><span>${esc(first ? first.group : '')}</span>`;
      $('#crumbs').hidden = false;
      $('#page-title').textContent = first ? first.niche : 'Niche not found';
      const best = Math.max(...cs.map((c) => c._judgeAvg ?? -1));
      $('#page-sub').textContent = first ? `${pl(cs.length, COPY.long)} in this ${COPY.niche}.${best >= 0 ? ` Best judge average: ${scoreText(best)}.` : ''}` : `No ${COPY.niche} has this link. Go back to the list.`;
      document.title = (first ? first.niche : 'Not found') + ' · ' + (B.sectionLabel || 'Brands');
    } else {
      $('#crumbs').hidden = true;
      $('#page-title').textContent = B.sectionLabel || 'Brands';
      $('#page-sub').textContent = `${pl(ALL.length, COPY.long)} in ${pl(niches, COPY.niche, COPY.niches)}. ${COPY.lead}`;
      document.title = (B.sectionLabel || 'Brands') + ' · Product research';
    }
  }

  function renderOverview(ids) {
    const count = (s) => ALL.filter((c) => c.status === s).length;
    const stats = [[cap(COPY.many), ALL.length], ['Passed', count('pass')], ['Closest', count('closest')], ['Not judged yet', count('unjudged')], ['Dropped', count('dropped')], ['Cut at shortlist', count('cut')]]
      .filter(([k, v], i) => i === 0 || v)
      .map(([k, v]) => `<div class="bstat"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    const svg = overviewScatter(ALL, ids.size === ALL.length ? null : ids, NARROW ? { W: 380, H: 300 } : {});
    const niches = [...new Map(ALL.slice().sort((a, b) => a.niche.localeCompare(b.niche)).map((c) => [c._niche, c])).values()];
    const nav = niches.length > 1 ? `<details class="niche-jump"><summary>Jump to a ${esc(COPY.niche)} <span class="gcount">${niches.length}</span>${ICON.down}</summary><nav class="niche-nav" aria-label="${esc(cap(COPY.niches))}">${niches.map((c) => `<a href="${ALL.filter((x) => x._niche === c._niche).length > 1 ? '#/niche/' + esc(c._niche) : DETAIL + '?id=' + encodeURIComponent(c.id)}">${esc(c.niche)}</a>`).join('')}</nav></details>` : '';
    const plotted = ALL.filter((c) => isNum(c._total) && isNum(c._judgeAvg));
    const legend = Object.keys(B.statusLabels).filter((s) => plotted.some((c) => c.status === s)).map((s) => `<li><span class="sw bt-${s}"></span>${esc(B.statusLabels[s])}</li>`).join('');
    return `${skippedNote()}<dl class="bstats${rise()}">${stats}</dl><p class="bar-key">Each card’s small bars are the 7 criteria, highest weight first: <span class="k k-hi"></span>7 or more, <span class="k k-mid"></span>4 to 6.9, <span class="k k-lo"></span>under 4.</p>${nav}
      ${svg ? `<div class="viz ov-viz${rise()}"><h3>Research score and judge verdict</h3>
        <p class="viz-subtitle">One dot per judged ${esc(COPY.one)}: ${plotted.length} of ${ALL.length} are shown${plotted.length < ALL.length ? '; the rest have no judge scores (cut at the shortlist or not judged yet)' : ''}. Right: higher on the 7 weighted criteria. Up: the blind judges liked it more. Above the dashed line passes. ${ids.size === ALL.length ? '' : 'Concepts hidden by your filters are faded. '}Click a dot to open it.</p>
        ${svg}<ul class="legend legend-row">${legend}</ul></div>` : ''}`;
  }

  let SKIPPED = [];
  const skippedNote = () => (SKIPPED.length ? `<p class="data-warn">${pl(SKIPPED.length, 'row')} in the data could not be read as a ${COPY.one} and ${SKIPPED.length === 1 ? 'is' : 'are'} not shown (row ${SKIPPED.join(', ')}). The data was not changed.</p>` : '');
  function renderChips() {
    const chips = Object.entries(state.filters).map(([key, f]) => {
      const m = metric(key), g = cat(key);
      const label = m ? (m.short || m.label) : g.label;
      const val = m ? `${numText(m.format, f.lo)} to ${numText(m.format, f.hi)}` : f.value;
      return `<span class="chip">${esc(label)}: <b>${esc(val)}</b><button type="button" data-remove="${key}" aria-label="Remove ${esc(label)} filter">${ICON.x}</button></span>`;
    });
    if (state.q) chips.unshift(`<span class="chip">Search: <b>${esc(state.q)}</b><button type="button" data-remove="__q" aria-label="Clear search">${ICON.x}</button></span>`);
    $('#chips').innerHTML = chips.length ? chips.join('') + '<button class="link-btn" type="button" data-action="clear">Clear all</button>' : '';
  }

  // ---------- drawer ----------
  let lastFocus = null;
  function openDrawer() {
    lastFocus = document.activeElement;
    $('#filters').hidden = false; $('#scrim').hidden = false;
    $('.app').inert = true; document.body.style.overflow = 'hidden';
    $('#open-filters').setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => { const f = $('#filters').querySelector('button, input, select'); if (f) f.focus({ preventScroll: true }); });
  }
  function closeDrawer() {
    if ($('#filters').hidden) return;
    $('#filters').hidden = true; $('#scrim').hidden = true;
    $('.app').inert = false; document.body.style.overflow = '';
    $('#open-filters').setAttribute('aria-expanded', 'false');
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  function clearAll() { state.filters = {}; state.q = ''; $('#search').value = ''; render(); }

  function syncSort() {
    $('#sort').value = state.sort;
    const s = SORTS.find((x) => x.key === state.sort) || SORTS[0];
    const high = state.dir * s.dir < 0;
    $('#sort-dir').dataset.dir = high ? 'desc' : 'asc';
    $('#sort-dir').setAttribute('aria-label', 'Sort direction: ' + (s.key === 'rank' || s.key === 'niche' ? (state.dir > 0 ? 'first to last' : 'last to first') : high ? 'high to low' : 'low to high'));
  }

  let renderTimer = 0;
  const scheduleRender = () => { if (!renderTimer) renderTimer = setTimeout(() => { renderTimer = 0; render(); }, 16); };

  function bind() {
    let t;
    $('#search').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); render(); }, 120); });
    $('#sort').innerHTML = SORTS.filter((s) => s.key === 'rank' || s.key === 'niche' || DOMAIN[s.key]).map((s) => `<option value="${s.key}">${esc(s.label)}</option>`).join('');
    if (!$('#sort').querySelector(`option[value="${state.sort}"]`)) { state.sort = 'rank'; state.dir = 1; }
    $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; state.dir = 1; syncSort(); render(); });
    $('#sort-dir').addEventListener('click', () => { state.dir *= -1; syncSort(); render(); });
    $('#open-filters').addEventListener('click', openDrawer);
    $('#scrim').addEventListener('click', closeDrawer);
    $('#clear-filters').addEventListener('click', clearAll);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
    $('#filter-groups').addEventListener('input', (e) => {
      const el = e.target;
      if (el.dataset.keep) { if (state.filters[el.dataset.keep]) state.filters[el.dataset.keep].keepMissing = el.checked; }
      else if (el.dataset.select) { if (el.value) state.filters[el.dataset.select] = { value: el.value }; else delete state.filters[el.dataset.select]; }
      else if (el.dataset.lo || el.dataset.hi) {
        const key = el.dataset.lo || el.dataset.hi, d = DOMAIN[key], fieldEl = el.closest('.field');
        let lo = +fieldEl.querySelector('[data-lo]').value, hi = +fieldEl.querySelector('[data-hi]').value;
        if (lo > hi) { if (el.dataset.lo) lo = hi; else hi = lo; }
        if (lo <= 0 && hi >= d.length - 1) delete state.filters[key];
        else state.filters[key] = { loI: lo, hiI: hi, lo: d[lo], hi: d[hi], keepMissing: !!(state.filters[key] && state.filters[key].keepMissing) };
      } else return;
      renderChips(); syncFilterUI(); scheduleRender();
    });
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-remove],[data-action],[data-close]');
      if (!el) return;
      if (el.dataset.remove) { if (el.dataset.remove === '__q') { state.q = ''; $('#search').value = ''; } else delete state.filters[el.dataset.remove]; render(); }
      else if (el.dataset.action === 'clear') clearAll();
      else if (el.hasAttribute('data-close')) closeDrawer();
    });
    window.addEventListener('hashchange', () => { readRoute(); render(); window.scrollTo(0, 0); });
  }
  function readRoute() {
    const m = location.hash.match(/^#\/niche\/([a-z0-9-]+)/);
    route = { niche: m ? m[1] : null };
    document.querySelectorAll('.view-link[data-bview]').forEach((a) => {
      const on = a.dataset.bview === 'all' && !route.niche;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  // ---------- empty and error states ----------
  function emptyState() {
    document.body.classList.remove('locked');
    $('#page-sub').textContent = '';
    $('.toolbar').hidden = true;
    $('#results').innerHTML = `<div class="b-welcome rise">
      <svg class="b-welcome-art" viewBox="0 0 120 96" aria-hidden="true"><rect x="10" y="22" width="100" height="64" rx="12"/><path d="M10 40h100M34 22V12h52v10"/><circle cx="60" cy="62" r="11"/><path d="M60 56v6l4 3"/></svg>
      <h2>${esc(COPY.emptyTitle)}</h2>
      <p>${esc(COPY.emptyBody)}</p>
      <p class="b-welcome-note">Nothing here is made up while you wait: this page stays empty until real data arrives.</p>
      <a class="btn" href="index.html">${ICON.back}<span>Back to products</span></a>
    </div>`;
  }
  function fail(msg) {
    document.body.classList.remove('locked');
    $('.toolbar').hidden = true;
    $('#results').innerHTML = `<div class="empty"><h2>Could not open the data</h2><p>${msg}</p></div>`;
  }

  // ---------- start ----------
  bindTheme(); bindLock();
  load().then((r) => {
    if (r.error) { fail(r.error); return; }
    $('#count-products').textContent = r.products.length;
    if (r.missing && r.malformed) { fail('The brand data file is there but has no list of concepts the site can read. The site changes nothing in it; ask the research chat to check the file.'); return; }
    if (r.missing) { emptyState(); return; }
    SKIPPED = r.skipped || [];
    ALL = r.concepts;
    if (!ALL.length) { emptyState(); return; }
    $('#count-brands').textContent = ALL.length;
    const meta = r.meta || {};
    const rows = [[cap(COPY.many), ALL.length], ['Run', meta.run || meta.label], ['Updated', meta.updated && String(meta.updated).slice(0, 16).replace('T', ' ')], ['Status', meta.status]].filter(([, v]) => v);
    $('#source').innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    if (r.fixture) { $('#fixture-note').innerHTML = `Test data from <code>samples/${esc(FILE)}-fixture.js</code>. Not real research.`; $('#fixture-note').hidden = false; }
    buildDomains(); readRoute(); renderFilters(); bind(); syncSort(); render();
  }).catch((e) => fail('Something went wrong while loading: ' + esc(e.message || e)));
})();
