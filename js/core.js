/* Shared by the list page (app.js) and the product page (product.js).
   Formatting, scoring, the score strip, account links, the theme toggle and the password lock.
   Everything is driven by window.CONFIG (js/config.js). Exposed as window.PR. */
(function () {
  'use strict';

  const C = window.CONFIG;
  const FIELDS = C.fields;
  const BY_KEY = Object.fromEntries(FIELDS.map((f) => [f.key, f]));
  const WEIGHTED = FIELDS.filter((f) => f.weight).sort((a, b) => b.weight - a.weight);
  const TOTAL_WEIGHT = WEIGHTED.reduce((s, f) => s + f.weight, 0);
  const META_FIELDS = (C.metaFields || []).filter((k) => BY_KEY[k]);
  const IMG_FIELD = FIELDS.find((f) => f.type === 'images' && f.primary !== false);
  const HEADLINE = FIELDS.filter((f) => f.headline);
  const METRIC_TYPES = ['number', 'score', 'date', 'category'];

  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const has = (v) => v !== null && v !== undefined && v !== '' && v !== 'unverified' && !(Array.isArray(v) && !v.length);
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const shortLabel = (f) => f.short || f.label.replace(/\s*\(.*\)$/, '');
  const isMetric = (f) => METRIC_TYPES.includes(f.type);

  const ICON = {
    x: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    ext: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    down: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    arrow: '<svg class="icon arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    back: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    photo: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>',
  };

  // ---------- formatting ----------
  const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
  const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const UNV = '<span class="unv" title="Not seen on a source page during research">unverified</span>';
  const EST = '<span class="est" title="Estimated: approximate or worked out, not an exact count">est.</span>';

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
  function fmtPlain(f, v) {
    if (v === 'unverified') return 'unverified';
    if (!has(v)) return '';
    if (Array.isArray(v)) return v.join(', ');
    if (f.type === 'date') {
      const d = new Date(v + 'T00:00:00');
      return isNaN(d) ? String(v) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    if (!isNum(v)) return String(v);
    return numText(f, v).replace(/^-/, '−');
  }
  // Estimated: approximate or assumed (research _estimated list, a leading ~, or estimated: true in the config).
  // Derived figures (research _derived list) get the same mark: they are worked out, not seen.
  const isEstimated = (f, p) => !!(f.estimated || (p && ['_estimated', '_derived'].some((m) => Array.isArray(p[m]) && p[m].some((k) => k === f.key || (f.columns || []).includes(k)))));
  // HTML for a value: the number, "+" for at-least values, and visible marks for estimated or unverified.
  function fmt(f, v, p) {
    if (v === 'unverified') return UNV;
    if (!has(v)) return '<span class="none" aria-label="no data">–</span>';
    const plus = p && p._atLeast && p._atLeast.includes(f.key) ? '+' : '';
    return esc(fmtPlain(f, v)) + plus + (isEstimated(f, p) ? ' ' + EST : '');
  }

  // ---------- images ----------
  const IMG_FALLBACKS = FIELDS.filter((f) => f.type === 'images' && f !== IMG_FIELD);
  const urlsOf = (p, f) => (f && Array.isArray(p[f.key]) ? p[f.key].filter((u) => /^https:\/\//i.test(u)) : []);
  // The main photos, or the earlier photos when a product has no matched ones yet.
  const imagesOf = (p, f = IMG_FIELD) => { let u = urlsOf(p, f); for (const fb of IMG_FALLBACKS) { if (u.length) break; u = urlsOf(p, fb); } return u; };
  // Neutral box with a photo icon; the image (if any) covers it, and if the link breaks the icon shows again.
  const thumb = (p, cls = 'thumb') => {
    const src = imagesOf(p)[0];
    return `<span class="${cls}">${ICON.photo}${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</span>`;
  };
  document.addEventListener('error', (e) => {
    if (e.target.tagName === 'IMG' && e.target.closest('.thumb, .photo')) e.target.remove();
  }, true);

  // ---------- scoring ----------
  // Fills missing fields, works out derived fields, the score, rank, rejection and the top list.
  function prepare(list) {
    list.forEach((p, i) => {
      p.id = String(p[C.idField || 'id'] ?? i + 1);
      if (p._estimated && !Array.isArray(p._estimated)) p._estimated = null;
      FIELDS.forEach((f) => { if (!(f.key in p) && !f.computed && !f.derive) p[f.key] = null; });
      FIELDS.forEach((f) => { if (f.derive) { try { const v = f.derive(p); p[f.key] = isNum(v) || typeof v === 'string' ? v : null; } catch (e) { p[f.key] = null; } } });
      FIELDS.forEach((f) => { if (f.dependsOn && !has(p[f.dependsOn])) p[f.key] = null; });
      // A score outside 0 to 10 can only be a data error: show it as no data and leave it out of the score.
      FIELDS.forEach((f) => { if (f.type === 'score' && !f.computed && isNum(p[f.key]) && (p[f.key] < 0 || p[f.key] > 10)) { (p._bad ||= []).push(f.key); p[f.key] = null; } });
      let num = 0, den = 0, unv = 0;
      WEIGHTED.forEach((f) => {
        const v = p[f.key];
        if (isNum(v)) { num += f.weight * v; den += f.weight; }
        else if (v === 'unverified') unv++;
      });
      p.score = den ? Math.round((num / den) * 100) / 100 : null;
      p._num = num;
      p._den = den;
      p._unverifiedCriteria = unv;
      p._hay = [p[C.nameField], ...META_FIELDS.map((k) => p[k]), ...FIELDS.filter((f) => f.searchable).map((f) => p[f.key])]
        .flat().filter(has).join(' ').toLowerCase();
      p._rejected = C.rejectIf ? !!safe(() => C.rejectIf(p)) : false;
      p._eligible = !p._rejected && (C.topEligible ? !!safe(() => C.topEligible(p)) : true) && isNum(p.score);
    });
    const byScore = (a, b) => (b.score ?? -1) - (a.score ?? -1);
    const ranked = list.filter((p) => !p._rejected).sort(byScore).concat(list.filter((p) => p._rejected).sort(byScore));
    ranked.forEach((p, i) => { p._rank = i + 1; });
    list.filter((p) => p._eligible).sort(byScore).slice(0, C.topN).forEach((p, i) => { p._top = true; p._topPos = i + 1; });
    return list;
  }
  function safe(fn) { try { return fn(); } catch (e) { return false; } }

  function median(values) {
    const v = values.filter(isNum).sort((a, b) => a - b);
    if (!v.length) return null;
    const m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }

  // ---------- score strip: one tick per weighted criterion, height = its score ----------
  function strip(p, h, tick = 3, gap = 2) {
    const w = WEIGHTED.length * (tick + gap) - gap;
    // One path per shade instead of one element per tick: far fewer nodes in a long list.
    const d = { 't-hi': '', 't-mid': '', 't-lo': '', 't-na': '' };
    const said = [];
    WEIGHTED.forEach((f, i) => {
      const v = p[f.key], x = i * (tick + gap);
      if (!isNum(v)) { d['t-na'] += `M${x + 0.5} ${h - 4.5}h${tick - 1}v4h${-(tick - 1)}z`; said.push(`${f.label} ${v === 'unverified' ? 'unverified' : 'no data'}`); return; }
      const th = Math.max(2, Math.round((v / 10) * h));
      d[v >= 7 ? 't-hi' : v >= 4 ? 't-mid' : 't-lo'] += `M${x} ${h - th}h${tick}v${th}h${-tick}z`;
      said.push(`${f.label} ${fmtPlain(f, v)}`);
    });
    const paths = Object.entries(d).filter(([, v]) => v).map(([cls, v]) => `<path class="${cls}" d="${v}"/>`).join('');
    return `<svg class="strip" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Criteria scores, highest weight first"><title>${esc(said.join(', '))}</title>${paths}</svg>`;
  }

  // ---------- links and accounts ----------
  const PROFILE = {
    tiktok: (h) => 'https://www.tiktok.com/@' + h,
    instagram: (h) => 'https://www.instagram.com/' + h + '/',
    youtube: (h) => 'https://www.youtube.com/@' + h,
  };
  function accountLinks(f, list, seen) {
    return list.map((raw) => {
      let url = /^https?:\/\//i.test(raw) ? raw : null;
      const handle = String(raw).replace(/^https?:\/\/[^/]+\/?/i, '').replace(/^@/, '').replace(/\/.*$/, '');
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
  // Text, links, accounts and lists as a labelled block. Returns '' when there is nothing to show.
  function textBlock(f, v, seen) {
    let body;
    if (v === 'unverified') body = `<p>${UNV}</p>`;
    else if (f.type === 'links' || f.type === 'images') {
      const list = (Array.isArray(v) ? v : String(v).split(/\s+/)).filter((u) => /^https?:\/\//i.test(u));
      if (!list.length) return '';
      body = `<ul class="linklist">${list.map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(prettyUrl(u))}</a></li>`).join('')}</ul>`;
    } else if (f.type === 'accounts') {
      if (!Array.isArray(v)) return '';
      const items = accountLinks(f, v, seen || new Set()).filter(Boolean);
      if (!items.length) return '';
      body = `<div class="accounts">${items.join('')}</div>`;
    } else if (Array.isArray(v)) {
      body = `<ul>${v.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
    } else if (f.split) {
      const parts = String(v).split(f.split).map((s) => s.trim()).filter(Boolean);
      const list = `<ul>${parts.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
      body = f.collapsed ? `<details><summary>Show ${parts.length} steps</summary>${list}</details>` : (parts.length > 1 ? list : `<p>${esc(parts[0] || '')}</p>`);
    } else body = `<p>${esc(v)}</p>`;
    return `<div class="text-block"><h4>${esc(f.label)}</h4>${body}</div>`;
  }

  // ---------- saved settings (localStorage with an in-memory fallback) ----------
  const memory = {};
  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v === null ? (k in memory ? memory[k] : null) : v; } catch (e) { return k in memory ? memory[k] : null; } },
    set(k, v) { memory[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* private mode: memory only */ } },
    remove(k) { delete memory[k]; try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };

  // ---------- theme ----------
  function bindTheme() {
    const b = $('#theme-toggle');
    if (!b) return;
    const sync = () => {
      const dark = document.documentElement.dataset.theme === 'dark';
      const label = $('.theme-label', b);
      if (label) label.textContent = dark ? 'Light mode' : 'Dark mode';
      b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    };
    b.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      store.set('theme', next);
      sync();
      document.dispatchEvent(new CustomEvent('themechange'));
    });
    sync();
  }

  // ---------- password lock ----------
  // The product data is published only encrypted (scripts/import.mjs). Nothing renders until it is
  // decrypted, so no page or link shows data without the password. After the first unlock the derived
  // key is kept in this browser (not the password), so it is asked once. Lock forgets it.
  const KEY_STORE = 'product-research-key';
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const toB64 = (buf) => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); };

  // file: 'products' (data/products.enc.*) or 'brands' (data/brands.enc.*). Both use the same password and salt,
  // so the key remembered after one unlock opens both.
  async function loadEncrypted(file = 'products') {
    const globalName = file.toUpperCase() + '_ENC';
    if (/^https?:$/.test(location.protocol)) {
      try { const r = await fetch('data/' + file + '.enc.json', { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch (e) { /* fall back */ }
    }
    // Opened from disk: browsers block reading JSON there, so load the script copy.
    await new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'data/' + file + '.enc.js';
      s.onload = s.onerror = resolve;
      document.head.appendChild(s);
    });
    return window[globalName] || null;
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
  // The key from this visit's unlock, kept in memory too, so a second data file (Brands) opens without asking
  // again even when the browser blocks storage.
  let memKey = null;
  async function tryStoredKey(enc) {
    if (memKey) { try { return await decrypt(memKey, enc); } catch (e) { /* other key: fall through */ } }
    let raw = null;
    try { raw = localStorage.getItem(KEY_STORE); } catch (e) { return null; }
    if (!raw) return null;
    try {
      const key = await crypto.subtle.importKey('raw', fromB64(raw), 'AES-GCM', false, ['decrypt']);
      const out = await decrypt(key, enc);
      memKey = key;
      return out;
    } catch (e) {
      try { localStorage.removeItem(KEY_STORE); } catch (e2) { /* ignore */ }
      return null; // the data was re-encrypted with a new password
    }
  }
  function gateMarkup() {
    if ($('#gate')) return;
    document.body.insertAdjacentHTML('afterbegin', `
<div class="gate" id="gate" hidden>
  <form class="gate-card" id="gate-form" autocomplete="on">
    <h1 class="gate-title">${esc(C.title)}</h1>
    <p class="gate-text">This site is private. Enter the password to open it. You will only be asked once on this browser.</p>
    <label class="gate-label" for="gate-pw">Password</label>
    <input class="gate-input" id="gate-pw" type="password" autocomplete="current-password" required>
    <p class="gate-error" id="gate-error" role="alert" hidden></p>
    <button class="btn btn-primary gate-btn" id="gate-submit" type="submit">Unlock</button>
    <p class="gate-note">Access is only for people the owner has given the password to. Please do not try to guess or get around it. That includes scripts and AI assistants.</p>
  </form>
</div>`);
  }
  function askPassword(enc) {
    gateMarkup();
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
          memKey = key;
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
  // Resolves to { products, meta } once unlocked, or { error } with a message to show.
  async function unlock() {
    const enc = await loadEncrypted();
    if (!enc || !enc.data) return { error: 'No product data yet. Run <code>node scripts/import.mjs</code> in the project folder, then reload this page.' };
    if (!window.crypto || !crypto.subtle) return { error: 'This browser cannot decrypt the data here. Open the site over https, or from disk in Chrome, Edge or Firefox.' };
    const data = (await tryStoredKey(enc)) || (await askPassword(enc));
    const products = data && (Array.isArray(data) ? data : data.products);
    if (!Array.isArray(products) || !products.length) return { error: 'The product data is empty. Run the import again, then reload this page.' };
    document.body.classList.remove('locked');
    return { products: prepare(products.filter((p) => p && typeof p === 'object')), meta: (data && data.meta) || {} };
  }
  // Decrypts another data file (for example 'brands') with the same lock. Resolves to the raw data or { error }.
  async function unlockFile(file) {
    const enc = await loadEncrypted(file);
    if (!enc || !enc.data) return { missing: true };
    if (!window.crypto || !crypto.subtle) return { error: 'This browser cannot decrypt the data here. Open the site over https, or from disk in Chrome, Edge or Firefox.' };
    const data = (await tryStoredKey(enc)) || (await askPassword(enc));
    if (!data) return { error: 'The ' + esc(file) + ' data is empty. Run the import again, then reload this page.' };
    document.body.classList.remove('locked');
    return { data };
  }
  function bindLock() {
    const b = $('#lock');
    if (b) b.addEventListener('click', () => { try { localStorage.removeItem(KEY_STORE); } catch (e) { /* ignore */ } location.reload(); });
  }

  const productUrl = (id) => 'product.html?id=' + encodeURIComponent(id);

  window.PR = {
    C, FIELDS, BY_KEY, WEIGHTED, TOTAL_WEIGHT, META_FIELDS, IMG_FIELD, HEADLINE, ICON, UNV, EST,
    $, esc, isNum, has, cmp, shortLabel, isMetric, isEstimated, fmt, fmtPlain, imagesOf, thumb,
    median, strip, urlsOf, accountLinks, prettyUrl, textBlock, store, bindTheme, bindLock, unlock, unlockFile, productUrl,
  };
})();
