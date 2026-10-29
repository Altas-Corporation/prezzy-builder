// Charts as static SVG, drawn once at build time: direct labels, no axes or gridlines, one value in accent.
import * as d3 from 'd3';

export const CHART_TYPES = ['bar', 'line', 'dots', 'stack'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r1 = (v) => Math.round(v * 10) / 10;

export function chartSvg(spec, csv, box, theme) {
  const rows = d3.csvParse(csv);
  const ys = [].concat(spec.y);
  for (const k of [spec.x, ...ys, ...Object.keys(spec.table || {})]) if (!rows.columns.includes(k)) throw new Error(`column '${k}' is not in ${spec.data} (columns: ${rows.columns.join(', ')})`);
  for (const r of rows) for (const k of ys) { r[k] = +r[k]; if (!Number.isFinite(r[k])) throw new Error(`${spec.data}: '${k}' has a value that is not a number`); }
  if (!rows.length) throw new Error(`${spec.data} has no rows`);
  const C = theme.colors, L = theme.text.label, fam = theme.fonts[L.font].family;
  const fmt = d3.format(spec.format || ',');
  const hl = spec.highlight == null ? null : String(spec.highlight);
  // a chart title names what is measured and its unit, top left, above the plot
  const head = spec.title ? Math.round(L.size * 2.4) : 0;
  const W = box.w, H = box.h - head;
  const text = (x, y, s, { anchor = 'middle', fill = C[L.color], weight = L.weight, base = 'auto' } = {}) =>
    `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" dominant-baseline="${base}" fill="${fill}" font-weight="${weight}">${esc(s)}</text>`;
  // tone: loss marks a shortfall: the highlight in the loss color, the rest in its tint
  const loss = spec.tone === 'loss' && C.loss, hiC = loss ? C.loss : C.accent;
  const rest = loss ? C.lossTint ?? C.muted : C.muted, restOp = loss ? 1 : 0.35, bold = 600;
  const out = [];

  if (spec.type === 'bar' || spec.type === 'stack') {
    const right = spec.type === 'stack' ? 200 : 0;
    // table: supporting rows under the bars, one value per bar, with the row's name in a left column
    const table = Object.entries(spec.table || {}), rowH = L.size * 2.2;
    const left = table.length ? Math.round(d3.max(table, ([, name]) => name.length) * L.size * 0.55) + 32 : 0; // shortcut: estimates label width from character count; measure with the font if labels clip
    const x = d3.scaleBand(rows.map((r) => r[spec.x]), [left, W - right]).paddingInner(0.32).paddingOuter(0);
    const top = L.size * 2, bottom = L.size * 2 + table.length * rowH;
    const tot = (r) => d3.sum(ys, (k) => r[k]);
    const y = d3.scaleLinear([0, d3.max(rows, tot)], [H - bottom, top]);
    const series = d3.stack().keys(ys)(rows);
    series.forEach((s, si) => {
      const isHl = spec.type === 'bar' ? null : hl === s.key;
      s.forEach((d, i) => {
        const r = rows[i], on = spec.type === 'bar' ? hl === String(r[spec.x]) : isHl;
        const op = on ? 1 : spec.type === 'stack' ? [0.55, 0.35, 0.2, 0.12][si % 4] : restOp;
        out.push(`<rect x="${r1(x(r[spec.x]))}" y="${r1(y(d[1]))}" width="${r1(x.bandwidth())}" height="${r1(y(d[0]) - y(d[1]))}" fill="${on ? hiC : rest}"${op < 1 ? ` fill-opacity="${op}"` : ''}/>`);
      });
      if (spec.type === 'stack') {
        const last = s[s.length - 1];
        out.push(text(W - right + 16, (y(last[0]) + y(last[1])) / 2, s.key, { anchor: 'start', base: 'central', fill: isHl ? hiC : C[L.color], weight: isHl ? bold : L.weight }));
      }
    });
    rows.forEach((r) => {
      const on = hl === String(r[spec.x]), cx = x(r[spec.x]) + x.bandwidth() / 2;
      out.push(text(cx, y(tot(r)) - 12, fmt(tot(r)), { fill: on ? hiC : C[L.color], weight: on ? bold : L.weight }));
      out.push(text(cx, H - bottom + L.size * 1.4, r[spec.x], { fill: on ? C.ink : C[L.color], weight: on ? bold : L.weight }));
    });
    out.push(`<line x1="${left}" x2="${W - right}" y1="${r1(H - bottom)}" y2="${r1(H - bottom)}" stroke="${C.ink}" stroke-width="2"/>`);
    // table values in the highlighted column take the accent; a loss tone marks the bar, not every fact beside it
    table.forEach(([col, name], j) => {
      const y0 = H - bottom + L.size * 2.4 + j * rowH;
      out.push(`<line x1="0" x2="${W - right}" y1="${r1(y0)}" y2="${r1(y0)}" stroke="${C.line}" stroke-width="1"/>`);
      out.push(text(0, y0 + rowH / 2, name, { anchor: 'start', base: 'central', fill: C.ink }));
      rows.forEach((r) => { const on = hl === String(r[spec.x]); out.push(text(x(r[spec.x]) + x.bandwidth() / 2, y0 + rowH / 2, r[col], { base: 'central', fill: on && !loss ? hiC : C.ink, weight: on ? bold : L.weight })); });
    });
  } else if (spec.type === 'line') {
    const right = 120, top = L.size * 2, bottom = L.size * 2, left = L.size * 3;
    const x = d3.scalePoint(rows.map((r) => r[spec.x]), [left, W - right]);
    const k = ys[0], y = d3.scaleLinear([0, Math.max(d3.max(rows, (r) => r[k]), spec.ref?.value ?? 0)], [H - bottom, top]).nice(4);
    const line = d3.line((r) => x(r[spec.x]), (r) => y(r[k]));
    // light gridlines with their values, so every point reads against a scale
    y.ticks(4).filter((t) => !spec.ref || !t || Math.abs(y(t) - y(spec.ref.value)) > L.size * 1.5).forEach((t) => { // a gridline that would crowd the reference line gives way
      if (t) out.push(`<line x1="${left}" x2="${W - right}" y1="${r1(y(t))}" y2="${r1(y(t))}" stroke="${C.line}" stroke-width="1"/>`);
      out.push(text(left - 16, y(t), fmt(t), { anchor: 'end', base: 'central' }));
    });
    out.push(`<line x1="${left}" x2="${W - right}" y1="${r1(H - bottom)}" y2="${r1(H - bottom)}" stroke="${C.ink}" stroke-width="2"/>`);
    if (spec.band) {
      // a shaded stretch of the x axis, such as hours sold out; red when the theme has loss colors
      const x0 = x(spec.band.from), x1 = x(spec.band.to ?? rows[rows.length - 1][spec.x]);
      out.push(`<rect x="${r1(x0)}" y="${r1(top)}" width="${r1(x1 - x0)}" height="${r1(H - bottom - top)}" fill="${C.lossTint ?? C.line}"/>`);
      if (spec.band.label) out.push(text((x0 + x1) / 2, top + L.size * 1.6, spec.band.label, { fill: C.loss ?? C.ink, weight: bold }));
    }
    if (spec.ref) {
      out.push(`<line x1="${left}" x2="${W - right}" y1="${r1(y(spec.ref.value))}" y2="${r1(y(spec.ref.value))}" stroke="${C.muted}" stroke-width="2" stroke-dasharray="10 8"/>`);
      if (spec.ref.label) out.push(text(W - right, y(spec.ref.value) - 14, spec.ref.label, { anchor: 'end', fill: C.muted }));
    }
    out.push(`<path d="${line(rows).replace(/(\d+\.\d{2})\d+/g, '$1')}" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`);
    const every = Math.ceil(rows.length / 12);
    // a regular tick label that would crowd the highlighted one gives way to it
    const hx = rows.some((r) => hl === String(r[spec.x])) ? x(hl) : null, crowd = (r) => hx != null && hl !== String(r[spec.x]) && Math.abs(x(r[spec.x]) - hx) < L.size * 3;
    rows.forEach((r, i) => {
      const on = hl === String(r[spec.x]), end = i === rows.length - 1, last = end && hx == null; // the end is labeled only when nothing is highlighted: one chart, one point
      if ((i % every === 0 || last) && crowd(r)) {} else if (i % every === 0 || on || last) out.push(text(x(r[spec.x]), H - bottom + L.size * 1.8, r[spec.x], { fill: on ? C.ink : C[L.color], weight: on ? bold : L.weight }));
      if (on || last) {
        out.push(`<circle cx="${r1(x(r[spec.x]))}" cy="${r1(y(r[k]))}" r="9" fill="${on ? hiC : C.ink}"/>`);
        // a highlight label above its point would crowd the reference line, so it sits below; the end label sits right, clear of it
        if (on && !end && spec.ref && Math.abs(y(r[k]) - y(spec.ref.value)) < L.size * 1.5) out.push(text(x(r[spec.x]), y(r[k]) + 22, fmt(r[k]), { base: 'hanging', fill: hiC, weight: bold }));
        else out.push(text(x(r[spec.x]) + (end ? 20 : 0), y(r[k]) - (end ? 0 : 22), fmt(r[k]), { anchor: end ? 'start' : 'middle', base: end ? 'central' : 'auto', fill: on ? hiC : C.ink, weight: bold }));
      }
    });
  } else {
    // dots: one row per category, a dot at its value on a thin guide
    const left = 220, right = 140, k = ys[0];
    const y = d3.scaleBand(rows.map((r) => r[spec.x]), [0, H]).padding(0.2);
    const x = d3.scaleLinear([0, d3.max(rows, (r) => r[k])], [left, W - right]);
    rows.forEach((r) => {
      const on = hl === String(r[spec.x]), cy = y(r[spec.x]) + y.bandwidth() / 2;
      out.push(text(0, cy, r[spec.x], { anchor: 'start', base: 'central', fill: on ? C.ink : C[L.color], weight: on ? bold : L.weight }));
      out.push(`<line x1="${left}" x2="${r1(x(r[k]))}" y1="${r1(cy)}" y2="${r1(cy)}" stroke="${C.line}" stroke-width="2"/>`);
      out.push(`<circle cx="${r1(x(r[k]))}" cy="${r1(cy)}" r="10" fill="${on ? hiC : rest}"${on || loss ? '' : ` fill-opacity="0.6"`}/>`);
      out.push(text(x(r[k]) + 22, cy, fmt(r[k]), { anchor: 'start', base: 'central', fill: on ? hiC : C[L.color], weight: on ? bold : L.weight }));
    });
  }
  const title = spec.title ? text(0, L.size * 1.2, spec.title, { anchor: 'start', fill: C.ink, weight: bold }) : '';
  return `<svg width="${W}" height="${box.h}" viewBox="0 0 ${W} ${box.h}" font-family="${esc(fam)}" font-size="${L.size}" overflow="visible">${title}<g transform="translate(0,${head})">${out.join('')}</g></svg>`;
}
