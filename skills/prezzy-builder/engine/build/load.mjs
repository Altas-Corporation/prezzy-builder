// Reads a deck folder, validates it against the contract, and resolves every page to absolute boxes.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { chartSvg, CHART_TYPES } from './chart.mjs';

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };
export const dataUri = (f) => `data:${MIME[path.extname(f).toLowerCase()] || 'application/octet-stream'};base64,${fs.readFileSync(f).toString('base64')}`;

const HEADER = ['eyebrow', 'title'];
const FOOT = ['footnote'];
export const LAYOUTS = {
  cover: ['eyebrow', 'title', 'subtitle', 'rule'],
  section: ['eyebrow', 'title'],
  'title-body': [...HEADER, 'body', ...FOOT],
  'two-column': [...HEADER, 'left', 'right', ...FOOT],
  'chart-takeaway': [...HEADER, 'chart', 'takeaway', ...FOOT],
  'big-number': [...HEADER, 'numbers', ...FOOT],
  framework: [...HEADER, 'boxes', ...FOOT],
  image: [...HEADER, 'image', ...FOOT],
  'title-film': [...HEADER, 'film', ...FOOT],
  film: ['film'],
  free: [],
};
const NO_HEADER = new Set(['cover', 'section', 'film', 'free']);
const PAGE_KEYS = new Set(['layout', 'transition', 'elements', 'notes']);
const SHAPES = new Set(['rect', 'line', 'ellipse', 'text', 'image', 'path']);
const VIDEO_EXT = /\.(mp4|mov|m4v|webm)$/i;
const EL_KEYS = 'id film shape text paragraphs src override area x y w h rotate flip opacity fill stroke radius from to color dash role size font weight align valign lines inset fit crop d'.split(' ');

function readYaml(file, rel, errors) {
  if (!fs.existsSync(file)) { errors.push(`${rel}: file not found`); return null; }
  try { return YAML.parse(fs.readFileSync(file, 'utf8')) || {}; }
  catch (e) { errors.push(`${rel}: not valid YAML (${e.message.split('\n')[0]})`); return null; }
}

export function loadDeck(deckDir, { forCheck = false } = {}) {
  const errors = [];
  const deck = readYaml(path.join(deckDir, 'deck.yaml'), 'deck.yaml', errors);
  const theme = readYaml(path.join(deckDir, 'theme.yaml'), 'theme.yaml', errors);
  if (!deck || !theme) return { errors };
  checkTheme(theme, deckDir, errors);
  if (errors.length) return { errors };

  const settings = { transitions: 'auto', pageNumbers: true, ...(deck.settings || {}) };
  if (!['auto', 'none'].includes(settings.transitions)) errors.push(`deck.yaml: settings.transitions: '${settings.transitions}' is not auto or none`);
  if (!Array.isArray(deck.storyline) || !deck.storyline.length) { errors.push('deck.yaml: storyline: needs at least one page'); return { errors }; }

  const G = grid(theme);
  const pages = [];
  const visible = deck.storyline.filter((s, i) => {
    if (!s || !s.page) { errors.push(`deck.yaml: storyline[${i + 1}]: needs a page name`); return false; }
    return !s.hidden;
  });
  visible.forEach((s, i) => {
    const rel = `pages/${s.page}.yaml`;
    const cfg = readYaml(path.join(deckDir, rel), rel, errors);
    if (!cfg) return;
    const ctx = { deckDir, rel, theme, G, errors, forCheck, n: i + 1, settings };
    pages.push({ rel, name: s.page, n: i + 1, layout: cfg.layout, els: resolvePage(cfg, ctx), tr: transitionOf(cfg, ctx) });
  });
  // transitions that name elements must find them
  pages.forEach((p, i) => {
    const prev = pages[i - 1], ids = (pg) => new Set(pg ? pg.els.map((e) => e.id) : []);
    if (p.tr.carry) {
      const [a, b] = p.tr.carry;
      if (!prev) errors.push(`${p.rel}: transition: carry needs a page before this one`);
      else if (!ids(prev).has(a)) errors.push(`${p.rel}: transition: carry: '${a}' is not on ${prev.rel} (ids there: ${[...ids(prev)].join(', ')})`);
      if (!ids(p).has(b)) errors.push(`${p.rel}: transition: carry: '${b}' is not on this page (ids: ${[...ids(p)].join(', ')})`);
    }
    if (typeof p.tr.at === 'string' && !ids(p).has(p.tr.at) && !ids(prev).has(p.tr.at)) errors.push(`${p.rel}: transition: zoom at '${p.tr.at}' is not an element id on this page or the one before`);
  });
  return { deck, theme, settings, pages, errors };
}

function checkTheme(t, deckDir, errors) {
  for (const k of ['stage', 'fonts', 'colors', 'text', 'grid']) if (!t[k]) errors.push(`theme.yaml: ${k}: missing`);
  if (errors.length) return;
  const fams = new Set(Object.values(t.fonts).map((f) => f.family));
  if (fams.size > 2) errors.push(`theme.yaml: fonts: ${fams.size} families, at most 2 allowed`);
  for (const [k, f] of Object.entries(t.fonts)) for (const [w, file] of Object.entries(f.files || {}))
    if (!fs.existsSync(path.join(deckDir, file))) errors.push(`theme.yaml: fonts.${k}.files.${w}: ${file} not found`);
  for (const [name, r] of Object.entries(t.text)) {
    if (!t.fonts[r.font]) errors.push(`theme.yaml: text.${name}: font '${r.font}' is not in fonts (${Object.keys(t.fonts).join(', ')})`);
    if (!t.colors[r.color]) errors.push(`theme.yaml: text.${name}: color '${r.color}' is not in colors`);
  }
}

// grid areas are [col, row, cols, rows], 1-based
function grid(theme) {
  const { columns, rows, margin, gutter } = theme.grid, { width, height } = theme.stage;
  const cw = (width - 2 * margin.x - (columns - 1) * gutter) / columns;
  const ch = (height - 2 * margin.y - (rows - 1) * gutter) / rows;
  const G = (c, r, cs = 1, rs = 1) => ({ x: margin.x + (c - 1) * (cw + gutter), y: margin.y + (r - 1) * (ch + gutter), w: cs * cw + (cs - 1) * gutter, h: rs * ch + (rs - 1) * gutter });
  Object.assign(G, { cw, ch, gutter, margin, columns, rows });
  return G;
}

function transitionOf(cfg, { rel, errors, settings }) {
  const t = cfg.transition ?? 'cut';
  if (settings.transitions === 'none') return { type: 'cut' };
  if (t === 'cut' || t === 'fade') return { type: t };
  if (t && typeof t === 'object' && t.zoom) {
    if (!['in', 'out'].includes(t.zoom)) errors.push(`${rel}: transition: zoom must be in or out`);
    const at = t.at ?? [960, 540];
    if (!(typeof at === 'string' || (Array.isArray(at) && at.length === 2))) errors.push(`${rel}: transition: zoom at must be an element id or [x, y]`);
    return { type: 'zoom', dir: t.zoom, at };
  }
  if (t && typeof t === 'object' && t.carry) {
    if (!Array.isArray(t.carry) || t.carry.length !== 2) { errors.push(`${rel}: transition: carry needs [old id, new id]`); return { type: 'cut' }; }
    return { type: 'carry', carry: t.carry.map(String) };
  }
  errors.push(`${rel}: transition: '${JSON.stringify(t)}' is not cut, fade, zoom or carry`);
  return { type: 'cut' };
}

// ---- colors and text ----
function color(name, ctx, where, raw) {
  if (name == null) return undefined;
  if (ctx.theme.colors[name]) return ctx.theme.colors[name];
  if (raw && /^(#|rgb|hsl|linear-gradient|radial-gradient|transparent)/.test(String(name))) return String(name);
  ctx.errors.push(`${where}: color '${name}' is not in the theme (${Object.keys(ctx.theme.colors).join(', ')})`);
  return undefined;
}
const fontOf = (ctx, key) => (ctx.theme.fonts[key] ? ctx.theme.fonts[key].family : key);
const boldOf = (ctx, key) => Math.max(...Object.keys(ctx.theme.fonts[key]?.files || { 600: 1 }).map((w) => parseInt(w))); // 700i is 700 italic

// role text -> paragraphs of runs; **bold** is the only markup
function roleText(text, roleName, ctx, where, opts = {}) {
  const role = ctx.theme.text[roleName];
  if (!role) { ctx.errors.push(`${where}: role '${roleName}' is not in the theme (${Object.keys(ctx.theme.text).join(', ')})`); return null; }
  const items = Array.isArray(text) ? text : [text];
  const paras = items.map((item) => {
    let s = String(item ?? '');
    if (role.upper) s = s.toUpperCase();
    const runs = s.split(/\*\*/).map((part, i) => ({
      text: part, size: role.size, font: fontOf(ctx, role.font), weight: i % 2 ? boldOf(ctx, role.font) : role.weight,
      italic: false, color: ctx.theme.colors[role.color], ls: role.upper ? 0.06 : 0,
    })).filter((r) => r.text);
    return { align: opts.align || 'left', lineHeight: role.lineHeight, runs, balance: !Array.isArray(text) && roleName !== 'body', bullet: Array.isArray(text) ? '•' : undefined, indent: 0, spaceBefore: Array.isArray(text) ? role.size * 0.5 : 0 };
  });
  if (paras[0]) paras[0].spaceBefore = 0;
  return { paras, maxLines: role.maxLines, role: roleName };
}

const textEl = (id, box, text, role, ctx, where, opts = {}) => {
  const t = roleText(text, role, ctx, where, opts);
  return t && { kind: 'text', id, ...box, ...t, valign: opts.valign || 'top', inset: [0, 0, 0, 0], where };
};

// ---- pages ----
function resolvePage(cfg, ctx) {
  const { rel, errors, G } = ctx;
  const layout = cfg.layout;
  if (!LAYOUTS[layout]) { errors.push(`${rel}: layout: '${layout}' is not a layout (${Object.keys(LAYOUTS).join(', ')})`); return []; }
  for (const k of Object.keys(cfg)) if (!PAGE_KEYS.has(k) && !LAYOUTS[layout].includes(k))
    errors.push(`${rel}: ${k}: not a slot of the ${layout} layout (slots: ${LAYOUTS[layout].join(', ') || 'none, use elements'})`);
  const els = [], add = (e) => e && els.push(e);
  const W = (s) => `${rel}: ${s}`;
  const slot = (name, box, role, opts) => cfg[name] != null && add(slotEl(name, cfg[name], box, role, ctx, W(name), opts));

  if (!NO_HEADER.has(layout)) {
    // header: fixed ids, fixed geometry, identical on every page that has one
    const ey = ctx.theme.text.eyebrow, lh = ey.size * ey.lineHeight, barH = Math.round(ey.size * 0.9);
    if (cfg.eyebrow != null) {
      add({ kind: 'rect', id: 'bar', x: G.margin.x, y: G.margin.y + Math.round((lh - barH) / 2), w: 6, h: barH, fill: ctx.theme.colors.accent, where: W('eyebrow') });
      add(textEl('eyebrow', { x: G.margin.x + 30, y: G.margin.y, w: G(1, 1, 10).w - 30, h: Math.ceil(lh) }, cfg.eyebrow, 'eyebrow', ctx, W('eyebrow')));
    }
    const top = G.margin.y + Math.ceil(lh) + 24, bottom = G(1, 2).y + G.ch;
    slot('title', { x: G.margin.x, y: top, w: G(1, 1, 10).w, h: bottom - top }, 'title');
    if (cfg.footnote != null) slot('footnote', G(1, 8, 10, 1), 'footnote', { valign: 'bottom' });
    if (ctx.settings.pageNumbers !== false) {
      const role = ctx.theme.footer?.pageNumber?.role || 'footnote';
      add(textEl('pagenum', G(12, 8, 1, 1), String(ctx.n), role, ctx, W('page number'), { align: 'right', valign: 'bottom' }));
    }
    if (ctx.theme.footer?.logo) {
      const f = path.join(ctx.deckDir, ctx.theme.footer.logo);
      if (!fs.existsSync(f)) errors.push(`theme.yaml: footer.logo: ${ctx.theme.footer.logo} not found`);
      else add({ kind: 'image', id: 'logo', ...G(11, 8, 1, 1), src: dataUri(f), fit: 'contain', pos: 'right bottom', where: 'theme.yaml: footer.logo' });
    }
  }

  switch (layout) {
    case 'cover': {
      // title sits on the row-4 grid line; the rule starts row 5 and the subtitle follows it
      const r5 = G(1, 5);
      slot('title', G(1, 3, 10, 2), 'title', { valign: 'bottom' });
      if (cfg.rule !== false) add({ kind: 'rect', id: 'rule', x: r5.x, y: r5.y + 12, w: 96, h: 6, fill: ctx.theme.colors.accent, where: W('rule') });
      slot('subtitle', { ...G(1, 5, 8, 1), y: r5.y + 48, h: G.ch - 48 + G.gutter }, 'body');
      eyebrowAbove(cfg, els, ctx, W);
      break;
    }
    case 'section': slot('title', G(1, 4, 10, 2), 'title'); eyebrowAbove(cfg, els, ctx, W); break;
    case 'title-body': slot('body', G(1, 3, 12, 5), 'body'); break;
    case 'two-column': {
      // two charts a gutter apart read as one chart, so a chart keeps half a column clear of the middle
      const pad = Math.round(G.cw / 2), isChart = (v) => v && typeof v === 'object' && !Array.isArray(v) && v.type, l = G(1, 3, 6, 5), r = G(7, 3, 6, 5);
      slot('left', isChart(cfg.left) ? { ...l, w: l.w - pad } : l, 'body');
      slot('right', isChart(cfg.right) ? { ...r, x: r.x + pad, w: r.w - pad } : r, 'body');
      break;
    }
    case 'chart-takeaway': {
      // the takeaway sits half a column clear of the chart and centered on it, so it reads as the chart's conclusion
      const t = G(9, 3, 4, 5), pad = Math.round(G.cw / 2);
      slot('chart', G(1, 3, 8, 5), 'body');
      slot('takeaway', { ...t, x: t.x + pad, w: t.w - pad }, 'body', { valign: 'middle' });
      break;
    }
    case 'image': slot('image', G(1, 3, 12, 5), 'body'); break;
    case 'title-film': slot('film', G(1, 3, 12, 5), 'body'); break;
    case 'film': slot('film', { x: 0, y: 0, w: ctx.theme.stage.width, h: ctx.theme.stage.height }, 'body'); break;
    case 'big-number': {
      const list = cfg.numbers;
      if (!Array.isArray(list) || list.length < 2 || list.length > 4) { errors.push(W('numbers: needs 2 to 4 items of { number, label }')); break; }
      const span = G.columns / list.length, nr = ctx.theme.text.number, lr = ctx.theme.text.label;
      // the number and a two-line label sit centered in the body rows, so the block never leaves an empty band below it
      const body = G(1, 3, 1, 5), block = Math.ceil(nr.size * nr.lineHeight) + 24 + Math.ceil(lr.size * lr.lineHeight) * 2, top = Math.round(body.y + (body.h - block) / 2);
      list.forEach((it, i) => {
        keysOf(it, ['number', 'label'], W(`numbers[${i + 1}]`), errors);
        const col = G(1 + i * span, 3, span, 4), w = Math.floor(span) * G.cw + (Math.floor(span) - 1) * G.gutter;
        const nh = Math.ceil(nr.size * nr.lineHeight);
        add(textEl(`number-${i + 1}`, { x: col.x, y: top, w, h: nh }, it.number, 'number', ctx, W(`numbers[${i + 1}].number`)));
        add(textEl(`label-${i + 1}`, { x: col.x, y: top + nh + 24, w, h: col.y + col.h - top - nh - 24 }, it.label, 'label', ctx, W(`numbers[${i + 1}].label`)));
      });
      break;
    }
    case 'framework': {
      const list = cfg.boxes;
      if (!Array.isArray(list) || list.length < 2 || list.length > 4) { errors.push(W('boxes: needs 2 to 4 items of { heading, body }')); break; }
      const span = G.columns / list.length, hr = ctx.theme.text.heading;
      list.forEach((b, i) => {
        keysOf(b, ['heading', 'body', 'id'], W(`boxes[${i + 1}]`), errors);
        const id = b.id || `box-${i + 1}`, a = G(1 + i * span, 3, span, 5);
        const hh = Math.ceil(hr.size * hr.lineHeight) * 2; // body room assumes one heading line; build moves bodies under the tallest heading
        // the build centers short boxes in the body rows once their text is measured, unless the page adds its own elements around them
        const box = cfg.elements?.length ? {} : { boxes: a.y + a.h };
        add({ kind: 'rect', id: `${id}-rule`, x: a.x, y: a.y, w: a.w, h: 2, fill: ctx.theme.colors.ink, where: W(`boxes[${i + 1}]`), ...box });
        add({ ...textEl(`${id}-heading`, { x: a.x, y: a.y + 30, w: a.w, h: hh }, b.heading, 'heading', ctx, W(`boxes[${i + 1}].heading`)), ...box });
        if (b.body != null) add({ ...textEl(`${id}-body`, { x: a.x, y: a.y + 30 + hh / 2 + 24, w: a.w, h: a.h - 54 - hh / 2 }, b.body, 'body', ctx, W(`boxes[${i + 1}].body`)), after: list.map((x, j) => `${x.id || `box-${j + 1}`}-heading`), ...box });
      });
      break;
    }
  }
  (cfg.elements || []).forEach((e, i) => add(userEl(e, i, ctx)));
  const seen = new Set();
  for (const e of els) { if (seen.has(e.id)) errors.push(`${rel}: id '${e.id}' is used twice on this page`); seen.add(e.id); }
  return els;
}

// a stray key here is usually an unquoted comma in a YAML { } list
function keysOf(o, allowed, where, errors) {
  for (const k of Object.keys(o || {})) if (!allowed.includes(k)) errors.push(`${where}: unknown field '${k}'. If it is part of some text, put that text in quotes: it contains a comma`);
}

// cover and section: the eyebrow rides 24 px above the title's first line (placed after measuring)
function eyebrowAbove(cfg, els, ctx, W) {
  if (cfg.eyebrow == null) return;
  const t = els.find((e) => e.id === 'title'), ey = ctx.theme.text.eyebrow;
  if (!t) return;
  const h = Math.ceil(ey.size * ey.lineHeight);
  els.push({ ...textEl('eyebrow', { x: t.x, y: t.y - 24 - h, w: t.w, h }, cfg.eyebrow, 'eyebrow', ctx, W('eyebrow')), above: 'title' });
}

function slotEl(name, v, box, role, ctx, where, opts) {
  if (typeof v === 'string' || typeof v === 'number' || (Array.isArray(v) && v.every((x) => typeof x === 'string' || typeof x === 'number')))
    return textEl(name, box, v, role, ctx, where, opts);
  if (v && typeof v === 'object' && !Array.isArray(v)) keysOf(v, v.src ? ['src', 'fit', 'crop', 'holds'] : ['type', 'data', 'x', 'y', 'highlight', 'tone', 'format', 'title', 'ref', 'band', 'table'], where, ctx.errors);
  if (v && typeof v === 'object' && CHART_TYPES.includes(v.type)) return chartEl(name, v, box, ctx, where);
  if (v && typeof v === 'object' && v.src && (name === 'film' || name === 'page' || VIDEO_EXT.test(v.src) || fs.existsSync(path.join(ctx.deckDir, v.src, 'film.yaml'))))
    return filmEl(name, v, box, ctx, where);
  if (v && typeof v === 'object' && v.src) return imageEl(name, v, box, ctx, where);
  if (v && typeof v === 'object' && v.type) { ctx.errors.push(`${where}: chart type '${v.type}' is not ${CHART_TYPES.join(', ')}`); return null; }
  ctx.errors.push(`${where}: expected text, a list of bullets, a chart, an image or a film`);
  return null;
}

function chartEl(id, v, box, ctx, where) {
  for (const k of ['data', 'x', 'y']) if (v[k] == null) { ctx.errors.push(`${where}: chart needs ${k}`); return null; }
  const file = path.join(ctx.deckDir, v.data);
  if (!fs.existsSync(file)) { ctx.errors.push(`${where}: data file ${v.data} not found`); return null; }
  try { return { kind: 'svg', id, ...box, svg: chartSvg(v, fs.readFileSync(file, 'utf8'), box, ctx.theme), where }; }
  catch (e) { ctx.errors.push(`${where}: ${e.message}`); return null; }
}

function imageEl(id, v, box, ctx, where) {
  const f = path.join(ctx.deckDir, v.src);
  if (!fs.existsSync(f)) { ctx.errors.push(`${where}: image ${v.src} not found`); return null; }
  return { kind: 'image', id, ...box, src: dataUri(f), fit: v.fit || 'cover', crop: v.crop, where };
}

function filmEl(id, v, box, ctx, where) {
  const abs = path.join(ctx.deckDir, v.src);
  if (VIDEO_EXT.test(v.src)) { if (!fs.existsSync(abs)) ctx.errors.push(`${where}: video ${v.src} not found`); }
  else if (!fs.existsSync(path.join(abs, 'film.yaml'))) ctx.errors.push(`${where}: film ${v.src} is missing (no ${v.src}/film.yaml). Build the film first or hide this page`);
  if (v.holds != null && !(Array.isArray(v.holds) && v.holds.every((h) => typeof h === 'number'))) ctx.errors.push(`${where}: holds must be a list of seconds`);
  return { kind: 'video', id, ...box, film: v, abs, coded: !VIDEO_EXT.test(v.src), where };
}

// ---- free elements ----
function userEl(e, i, ctx) {
  const where = `${ctx.rel}: elements[${i + 1}]${e.id ? ` (${e.id})` : ''}`;
  const id = String(e.id ?? `e${i + 1}`);
  keysOf(e, EL_KEYS, where, ctx.errors);
  const kind = e.film ? 'film' : e.shape || (e.text != null || e.paragraphs ? 'text' : e.src ? 'image' : null);
  if (!SHAPES.has(kind) && kind !== 'film') { ctx.errors.push(`${where}: shape '${e.shape}' is not ${[...SHAPES].join(', ')}`); return null; }
  const raw = e.override != null;
  let box;
  if (e.area) {
    if (!Array.isArray(e.area) || e.area.length !== 4) { ctx.errors.push(`${where}: area must be [col, row, cols, rows]`); return null; }
    const [c, r, cs, rs] = e.area;
    if (c < 1 || r < 1 || c + cs - 1 > ctx.G.columns || r + rs - 1 > ctx.G.rows) ctx.errors.push(`${where}: area [${e.area}] runs off the ${ctx.G.columns} x ${ctx.G.rows} grid`);
    box = ctx.G(c, r, cs, rs);
  } else if (kind === 'line' || kind === 'path' || ['x', 'y', 'w', 'h'].every((k) => typeof e[k] === 'number')) {
    if (!raw) { ctx.errors.push(`${where}: placed in pixels; use area: [col, row, cols, rows] or add override: <reason>`); return null; }
    box = { x: e.x, y: e.y, w: e.w, h: e.h };
  } else { ctx.errors.push(`${where}: needs area: [col, row, cols, rows] (or x, y, w, h with an override)`); return null; }
  const base = { id, where, rotate: e.rotate || 0, flip: e.flip, opacity: e.opacity };
  const strokeOf = (s) => (s == null ? undefined : typeof s === 'object' ? { color: color(s.color, ctx, where, raw), width: s.width ?? 2, dash: s.dash } : { color: color(s, ctx, where, raw), width: 2 });

  switch (kind) {
    case 'film': return e.film.src ? { ...filmEl(id, e.film, box, ctx, where), ...base } : (ctx.errors.push(`${where}: film needs src`), null);
    case 'text': {
      if (e.paragraphs) {
        if (!raw) ctx.errors.push(`${where}: paragraphs need override: imported`);
        // imported text renders its fonts as given: exempt from the role and two-family checks
        const bulletImg = (b) => { const f = b && path.join(ctx.deckDir, String(b.src));
          if (b && !fs.existsSync(f)) ctx.errors.push(`${where}: bullet image ${b.src} not found`);
          return b && fs.existsSync(f) ? { size: b.size, src: dataUri(f) } : undefined; };
        const paras = e.paragraphs.map((p) => ({
          align: p.align || 'left', bullet: p.bullet, bulletFont: p.bulletFont, bulletSize: p.bulletSize, bulletImage: bulletImg(p.bulletImage), indent: p.indent || 0, firstLine: p.firstLine, spaceBefore: p.spaceBefore || 0, lineHeight: p.lineHeight || 1.2,
          runs: (p.runs || []).map((r) => ({ text: String(r.text ?? ''), size: r.size || 32, font: fontOf(ctx, r.font || Object.keys(ctx.theme.fonts)[0]), weight: r.weight || 400, italic: !!r.italic, color: color(r.color || 'ink', ctx, where, true), ls: 0, underline: !!r.underline, baseline: r.baseline })),
        }));
        return { kind: 'text', ...base, ...box, paras, pptx: true, pinned: e.lines, valign: e.valign || 'top', inset: e.inset || [0, 0, 0, 0] };
      }
      const roleName = e.role || 'body', role = ctx.theme.text[roleName];
      if (role && !raw) for (const k of ['size', 'font', 'weight']) if (e[k] != null && e[k] !== role[k])
        ctx.errors.push(`${where}: ${k} ${e[k]} is off the ${roleName} role (${role[k]}); use the role or add override: <reason>`);
      const t = textEl(id, box, e.text, roleName, ctx, where, { align: e.align, valign: e.valign });
      if (t && e.color) t.paras.forEach((p) => p.runs.forEach((r) => (r.color = color(e.color, ctx, where, raw))));
      return t && { ...t, ...base };
    }
    case 'rect': case 'ellipse':
      return { kind, ...base, ...box, fill: color(e.fill, ctx, where, raw), stroke: strokeOf(e.stroke), radius: e.radius };
    case 'line': {
      if (!Array.isArray(e.from) || !Array.isArray(e.to)) { ctx.errors.push(`${where}: line needs from: [x, y] and to: [x, y]`); return null; }
      const [x1, y1] = e.from, [x2, y2] = e.to, len = Math.hypot(x2 - x1, y2 - y1), sw = e.stroke ?? 2;
      const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      const c = color(e.color || 'ink', ctx, where, raw), dash = e.dash && (Array.isArray(e.dash) ? e.dash : /\d/.test(e.dash) ? String(e.dash).split(/[\s,]+/).map(Number) : [sw * 3, sw * 2]);
      // a dashed line is the same thin rect, painted with its dash pattern along its length
      let at = 0;
      const fill = dash ? `repeating-linear-gradient(90deg, ${dash.map((v, i) => `${i % 2 ? 'transparent' : c} ${at}px ${(at += v)}px`).join(', ')})` : c;
      return { kind: 'rect', ...base, x: (x1 + x2) / 2 - len / 2, y: (y1 + y2) / 2 - sw / 2, w: len, h: sw, rotate: ang + (e.rotate || 0), fill };
    }
    case 'image': {
      const f = path.join(ctx.deckDir, String(e.src));
      if (!fs.existsSync(f)) { ctx.errors.push(`${where}: image ${e.src} not found`); return null; }
      return { kind: 'image', ...base, ...box, src: dataUri(f), fit: e.fit || 'cover', crop: e.crop };
    }
    case 'path': {
      if (!e.d) { ctx.errors.push(`${where}: path needs d`); return null; }
      const W = ctx.theme.stage.width, H = ctx.theme.stage.height;
      return { kind: 'path', ...base, x: 0, y: 0, w: W, h: H, d: e.d, fill: color(e.fill, ctx, where, raw), stroke: strokeOf(e.stroke) };
    }
  }
}
