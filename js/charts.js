/* Small inline-SVG chart kit for the product page. No library.
   Colours come from CSS variables (--c1 to --c5, validated for colour-blind separation in both themes).
   Every chart has a legend or direct labels and a "Show as table" view, so nothing relies on colour alone.
   Estimated values are hatched and labelled "est.". Exposed as window.PRCharts. */
(function () {
  'use strict';
  const { esc, isNum } = window.PR;
  const SERIES = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)'];
  let uid = 0;

  // Diagonal hatching for estimated values, in the bar's own colour (currentColor) over the surface.
  const hatch = (id) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--surface)"/><rect width="3" height="6" fill="currentColor"/></pattern>`;
  const tableView = (head, rows) => `<details class="viz-table"><summary>Show as table</summary><table><thead><tr>${head.map((h, i) => `<th${i ? ' class="num"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;

  // ---------- donut: one whole split into up to 6 parts ----------
  // segments: [{ label, value, valueText, estimated, neutral }]; center: { value, label }
  function donut({ segments, center, title }) {
    const parts = segments.filter((s) => isNum(s.value) && s.value > 0);
    const total = parts.reduce((a, s) => a + s.value, 0);
    if (!total) return '';
    const size = 200, r = 84, w = 24, cx = size / 2, cy = size / 2;
    const gap = parts.length > 1 ? 0.035 : 0; // a 2px surface gap between slices, in radians at this radius
    let a0 = -Math.PI / 2, ci = 0;
    const id = 'h' + (++uid);
    const arcs = parts.map((s) => {
      const sweep = (s.value / total) * Math.PI * 2;
      const a1 = a0 + sweep;
      const st = a0 + gap / 2, en = a1 - gap / 2;
      a0 = a1;
      const color = s.neutral ? 'var(--raised-strong)' : SERIES[ci++ % SERIES.length];
      s._color = color;
      if (en <= st) return '';
      const large = en - st > Math.PI ? 1 : 0;
      const p = (ang, rad) => `${(cx + rad * Math.cos(ang)).toFixed(2)} ${(cy + rad * Math.sin(ang)).toFixed(2)}`;
      const ro = r + w / 2, ri = r - w / 2;
      const d = sweep >= Math.PI * 2 - 0.001
        ? `M ${p(-Math.PI / 2, ro)} A ${ro} ${ro} 0 1 1 ${p(Math.PI * 1.5 - 0.0001, ro)} L ${p(Math.PI * 1.5 - 0.0001, ri)} A ${ri} ${ri} 0 1 0 ${p(-Math.PI / 2, ri)} Z`
        : `M ${p(st, ro)} A ${ro} ${ro} 0 ${large} 1 ${p(en, ro)} L ${p(en, ri)} A ${ri} ${ri} 0 ${large} 0 ${p(st, ri)} Z`;
      const fill = s.estimated ? `url(#${id}-${ci})` : color;
      const pat = s.estimated ? `<defs><pattern id="${id}-${ci}" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><rect width="6" height="6" fill="${color}" opacity="0.35"/><rect width="3" height="6" fill="${color}"/></pattern></defs>` : '';
      return `${pat}<path d="${d}" fill="${fill}"><title>${esc(s.label)}: ${esc(s.valueText)}${s.estimated ? ' (estimated)' : ''}</title></path>`;
    }).join('');
    const svg = `<svg class="donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(title)}">${arcs}
      <text x="${cx}" y="${cy - 2}" class="donut-num" text-anchor="middle">${esc(center.value)}</text>
      <text x="${cx}" y="${cy + 18}" class="donut-cap" text-anchor="middle">${esc(center.label)}</text></svg>`;
    const legend = `<ul class="legend">${segments.filter((s) => isNum(s.value)).map((s) => `<li>
      <span class="sw${s.estimated ? ' sw-est' : ''}" style="--sw:${s._color || 'var(--raised-strong)'}"></span>
      <span class="lg-label">${esc(s.label)}${s.estimated ? ' <span class="est">est.</span>' : ''}</span>
      <span class="lg-val">${esc(s.valueText)}</span><span class="lg-share">${total ? Math.round((Math.max(0, s.value) / total) * 100) + '%' : ''}</span></li>`).join('')}</ul>`;
    return `<div class="donut-wrap">${svg}${legend}</div>`;
  }

  // ---------- horizontal bars: compare a few amounts on one baseline ----------
  // items: [{ label, value, valueText, estimated, highlight }]
  function hbars({ items, title }) {
    const list = items.filter((i) => isNum(i.value));
    if (list.length < 2) return '';
    // One axis: bars start at zero; a negative amount (a loss) grows to the left of the zero line.
    const lo = Math.min(0, ...list.map((i) => i.value)), hi = Math.max(0, ...list.map((i) => i.value));
    const span = hi - lo || 1;
    const zx = ((0 - lo) / span) * 100;
    const rows = list.map((i) => {
      const id = 'h' + (++uid);
      const x = ((Math.min(0, i.value) - lo) / span) * 100;
      const w = Math.max(1, (Math.abs(i.value) / span) * 100);
      const cls = i.value < 0 ? 'hb-neg' : i.highlight ? 'hb-hi' : 'hb-base';
      return `<div class="hb-row"><span class="hb-label">${esc(i.label)}${i.estimated ? ' <span class="est">est.</span>' : ''}</span>
        <svg class="hb-bar ${cls}" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
          ${i.estimated ? `<defs>${hatch(id)}</defs>` : ''}
          <rect x="${x.toFixed(2)}" y="1" width="${w.toFixed(2)}" height="10" rx="2"${i.estimated ? ` style="fill:url(#${id})"` : ''}/>
          ${lo < 0 ? `<rect x="${(zx - 0.3).toFixed(2)}" y="0" width="0.6" height="12" class="hb-zero"/>` : ''}</svg>
        <span class="hb-val${i.value < 0 ? ' neg' : ''}">${esc(i.valueText)}${i.value < 0 ? ' <span class="loss">loss</span>' : ''}</span></div>`;
    }).join('');
    return `<div class="hbars" role="group" aria-label="${esc(title)}">${rows}</div>` +
      tableView(['Item', 'Value'], list.map((i) => [esc(i.label) + (i.estimated ? ' (est.)' : ''), esc(i.valueText)]));
  }

  // ---------- bullet rows: this product against the median of all products ----------
  // rows: [{ label, value, median, min, max, valueText, medianText, estimated, unverified }]
  function bullets(rows) {
    const list = rows.filter((r) => isNum(r.value) && isNum(r.median));
    if (!list.length) return '';
    const out = list.map((r) => {
      const id = 'h' + (++uid);
      // Counts that run from tens to millions use a log scale, so one outlier does not flatten every other bar.
      const log = r.log && r.min >= 0;
      const t = (v) => (log ? Math.log10(1 + Math.max(0, v)) : v);
      const lo = Math.min(0, t(r.min)), hi = Math.max(t(r.max), t(r.value), 0);
      const span = hi - lo || 1;
      const x = (v) => ((t(v) - lo) / span) * 100;
      const zero = x(0), vx = x(r.value), mx = x(r.median);
      const bx = Math.min(zero, vx), bw = Math.max(0.8, Math.abs(vx - zero));
      const diff = r.value === r.median ? 'at the median' : r.value > r.median ? 'above the median' : 'below the median';
      return `<div class="bl-row"><span class="bl-label">${esc(r.label)}</span>
        <svg class="bl-bar" viewBox="0 0 100 16" preserveAspectRatio="none" role="img" aria-label="${esc(r.label)}: ${esc(r.valueText)}, ${diff} (${esc(r.medianText)})">
          ${r.estimated ? `<defs>${hatch(id)}</defs>` : ''}
          <rect x="0" y="6" width="100" height="4" rx="2" class="bl-track"/>
          <rect x="${bx.toFixed(2)}" y="4" width="${bw.toFixed(2)}" height="8" rx="2" class="bl-val"${r.estimated ? ` style="fill:url(#${id})"` : ''}/>
          <rect x="${(mx - 0.4).toFixed(2)}" y="1" width="0.8" height="14" class="bl-med"/></svg>
        <span class="bl-num">${esc(r.valueText)}${r.estimated ? ' <span class="est">est.</span>' : ''}</span>
        <span class="bl-medtxt">median ${esc(r.medianText)}${log ? ' · log scale' : ''}</span></div>`;
    }).join('');
    return `<div class="bullets">${out}</div>`;
  }

  // ---------- scatter: every product as a dot, this one highlighted ----------
  // points: [{ x, y, id, label }]; highlight: id
  function scatter({ points, highlight, xLabel, yLabel, fmtX, fmtY, title, medX, medY, xEstimated, betterX = 'lower' }) {
    const pts = points.filter((p) => isNum(p.x) && isNum(p.y));
    const me = pts.find((p) => p.id === highlight);
    if (pts.length < 3 || !me) return '';
    const W = 880, H = 340, L = 72, R = 24, T = 16, B = 48;
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    // Round axis ends and steps (1, 2 or 5 times a power of ten), about 5 ticks per axis.
    const nice = (lo, hi) => {
      const raw = (hi - lo) / 5 || 1;
      const pow = Math.pow(10, Math.floor(Math.log10(raw)));
      const step = [1, 2, 5, 10].map((m) => m * pow).find((x) => x >= raw);
      return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step, step];
    };
    const [x0, x1, xs0] = nice(Math.min(...xs), Math.max(...xs));
    const [y0, y1, ys0] = nice(Math.min(...ys, 0), Math.max(...ys));
    const sx = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
    const sy = (v) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
    const ticks = (lo, hi, step) => { const out = []; for (let v = lo; v <= hi + step / 2; v += step) out.push(Math.round(v / step) * step); return out; };
    const grid = ticks(y0, y1, ys0).map((v) => `<line x1="${L}" x2="${W - R}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}" class="sc-grid"/><text x="${L - 8}" y="${(sy(v) + 4).toFixed(1)}" text-anchor="end" class="sc-tick">${esc(fmtY(v))}</text>`).join('') +
      ticks(x0, x1, xs0).map((v) => `<text x="${sx(v).toFixed(1)}" y="${H - B + 18}" text-anchor="middle" class="sc-tick">${esc(fmtX(v))}</text>`).join('');
    const med = (isNum(medX) ? `<line x1="${sx(medX).toFixed(1)}" x2="${sx(medX).toFixed(1)}" y1="${T}" y2="${H - B}" class="sc-med"/>` : '') +
      (isNum(medY) ? `<line x1="${L}" x2="${W - R}" y1="${sy(medY).toFixed(1)}" y2="${sy(medY).toFixed(1)}" class="sc-med"/>` : '');
    const dots = pts.filter((p) => p !== me).map((p) => `<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="4" class="sc-dot"><title>${esc(p.label)}: ${esc(fmtX(p.x))}, ${esc(fmtY(p.y))}</title></circle>`).join('');
    const mx = sx(me.x), my = sy(me.y);
    const labelRight = mx < W * 0.7;
    const meDot = `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="6" class="sc-me"><title>This product: ${esc(fmtX(me.x))}, ${esc(fmtY(me.y))}</title></circle>
      <text x="${(mx + (labelRight ? 10 : -10)).toFixed(1)}" y="${(my - 8).toFixed(1)}" text-anchor="${labelRight ? 'start' : 'end'}" class="sc-melabel">This product</text>`;
    const svg = `<svg class="scatter" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">
      ${grid}${med}<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" class="sc-axis"/>
      ${dots}${meDot}
      <text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" class="sc-axlabel">${esc(xLabel)}${xEstimated ? ' (est.)' : ''}</text>
      <text transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" class="sc-axlabel">${esc(yLabel)}</text></svg>`;
    const better = pts.filter((p) => p.y > me.y && (betterX === 'higher' ? p.x > me.x : p.x < me.x)).length;
    return `<div class="sc-wrap">${svg}<p class="viz-note">Grey dots are the other products; dashed lines are the medians. ${better} product${better === 1 ? ' does' : 's do'} better on both.</p></div>` +
      tableView(['', xLabel, yLabel], [['This product', esc(fmtX(me.x)), esc(fmtY(me.y))], ['Median of all products', isNum(medX) ? esc(fmtX(medX)) : '–', isNum(medY) ? esc(fmtY(medY)) : '–']]);
  }

  window.PRCharts = { donut, hbars, bullets, scatter, tableView };
})();
