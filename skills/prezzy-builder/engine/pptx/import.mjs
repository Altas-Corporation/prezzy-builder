// PPTX -> prezzy deck config: theme.yaml, deck.yaml, pages/NN-<slug>.yaml (layout: free), assets/, media/.
// Geometry is absolute stage px; every element carries override: imported. See references/config.md.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import YAML from 'yaml';

// ---------- zip + xml ----------
function unzip(file) {
  const b = fs.readFileSync(file);
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error(`${file} is not a .pptx (no zip directory)`);
  const out = new Map();
  for (let i = 0, p = b.readUInt32LE(e + 16); i < b.readUInt16LE(e + 10); i++) {
    const method = b.readUInt16LE(p + 10), size = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28);
    const name = b.toString('utf8', p + 46, p + 46 + nl), lo = b.readUInt32LE(p + 42);
    const data = b.subarray(lo + 30 + b.readUInt16LE(lo + 26) + b.readUInt16LE(lo + 28)).subarray(0, size);
    out.set(name, method === 8 ? zlib.inflateRawSync(data) : data);
    p += 46 + nl + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}

const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const unent = (s) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, c) =>
  c[0] === '#' ? String.fromCodePoint(c[1] === 'x' || c[1] === 'X' ? parseInt(c.slice(2), 16) : +c.slice(1)) : ENT[c] ?? m);

// shortcut: namespace prefixes are dropped (OOXML writers use a:/p:/r: consistently); use a real XML parser if a deck rebinds them
function parseXml(s) {
  const root = { n: '#root', a: {}, k: [], t: '' }, st = [root];
  const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<[?!][^>]*>|<(\/?)([\w:.-]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const m of s.matchAll(re)) {
    const top = st[st.length - 1];
    if (m[1] !== undefined) top.t += m[1];
    else if (m[6] !== undefined) top.t += unent(m[6]);
    else if (m[3] && m[2] === '/') st.pop();
    else if (m[3]) {
      const el = { n: m[3].replace(/^.*:/, ''), a: {}, k: [], t: '' };
      for (const [, k, v] of m[4].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) el.a[k] = unent(v ?? '');
      top.k.push(el);
      if (!m[5]) st.push(el);
    }
  }
  return root.k[0];
}
const kid = (el, n) => el?.k.find((c) => c.n === n);
const kids = (el, n) => el?.k.filter((c) => c.n === n) ?? [];
const at = (el, p) => p.split('/').reduce((e, n) => kid(e, n), el); // path of local names
function* walk(el) { for (const c of el?.k ?? []) { yield c; yield* walk(c); } }
const desc = (el, n) => { for (const c of walk(el)) if (c.n === n) return c; };

// ---------- color ----------
const PRESET = { black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00',
  gray: '808080', grey: '808080', darkGray: 'A9A9A9', lightGray: 'D3D3D3', orange: 'FFA500', navy: '000080' };
const s2l = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const l2s = (c) => { c = Math.min(1, Math.max(0, c)); return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; };
const hex2rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const rgb2hex = (c) => c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
function rgb2hsl([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hsl2rgb([h, s, l]) {
  if (!s) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}
function applyMods(rgb, alpha, el) {
  for (const m of el.k) {
    const v = +(m.a.val ?? 0) / 100000, n = m.n;
    if (n === 'alpha') alpha = v; else if (n === 'alphaMod') alpha *= v; else if (n === 'alphaOff') alpha += v;
    else if (/^(lum|sat|hue)(Mod|Off)?$/.test(n)) {
      const hsl = rgb2hsl(rgb), i = { h: 0, s: 1, l: 2 }[n[0]], deg = (v * 100000) / 60000 / 360;
      if (n.startsWith('hue')) hsl[0] = (n === 'hue' ? deg : n === 'hueOff' ? hsl[0] + deg : hsl[0] * v) % 1;
      else hsl[i] = Math.min(1, Math.max(0, n.endsWith('Mod') ? hsl[i] * v : n.endsWith('Off') ? hsl[i] + v : v));
      rgb = hsl2rgb(hsl);
    } else if (n === 'tint') rgb = rgb.map((c) => l2s(1 - (1 - s2l(c)) * v)); // linear RGB toward white
    else if (n === 'shade') rgb = rgb.map((c) => l2s(s2l(c) * v));
    else if (n === 'inv') rgb = rgb.map((c) => 1 - c);
    else if (n === 'comp') { const h = rgb2hsl(rgb); h[0] = (h[0] + 0.5) % 1; rgb = hsl2rgb(h); }
    else if (n === 'gray') rgb = Array(3).fill(0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2]);
  }
  return [rgb, Math.min(1, Math.max(0, alpha))];
}
const CLR = ['srgbClr', 'schemeClr', 'scrgbClr', 'sysClr', 'prstClr', 'hslClr'];
// -> { hex: 'RRGGBB', alpha } or null
function color(el, ctx, ph) {
  if (!el) return null;
  if (!CLR.includes(el.n)) return color(el.k.find((c) => CLR.includes(c.n)), ctx, ph);
  let base;
  if (el.n === 'schemeClr' && el.a.val === 'phClr') {
    if (!ph) return null;
    const [rgb, a] = applyMods(hex2rgb(ph.hex), ph.alpha, el);
    return { hex: rgb2hex(rgb), alpha: a };
  }
  if (el.n === 'srgbClr') base = el.a.val;
  else if (el.n === 'schemeClr') base = ctx.scheme[ctx.clrmap[el.a.val] ?? el.a.val];
  else if (el.n === 'scrgbClr') base = rgb2hex(['r', 'g', 'b'].map((k) => l2s(+el.a[k] / 100000)));
  else if (el.n === 'sysClr') base = el.a.lastClr ?? (el.a.val === 'windowText' ? '000000' : 'FFFFFF');
  else if (el.n === 'prstClr') base = PRESET[el.a.val] ?? '000000';
  else base = rgb2hex(hsl2rgb([+el.a.hue / 60000 / 360, +el.a.sat / 100000, +el.a.lum / 100000]));
  if (!base) return null;
  const [rgb, a] = applyMods(hex2rgb(base), 1, el);
  return { hex: rgb2hex(rgb), alpha: a };
}

// ---------- package ----------
class Pkg {
  constructor(file) { this.zip = unzip(file); this.cache = new Map(); }
  has(p) { return this.zip.has(p); }
  xml(p) {
    if (!this.cache.has(p)) this.cache.set(p, this.zip.has(p) ? parseXml(this.zip.get(p).toString('utf8')) : null);
    return this.cache.get(p);
  }
  rels(p) {
    const r = this.xml(path.posix.join(path.posix.dirname(p), '_rels', path.posix.basename(p) + '.rels')), out = {};
    for (const x of r?.k ?? []) {
      const ext = x.a.TargetMode === 'External';
      out[x.a.Id] = { type: x.a.Type.replace(/.*\//, ''), ext,
        target: ext ? x.a.Target : path.posix.normalize(x.a.Target.startsWith('/') ? x.a.Target.slice(1) : path.posix.join(path.posix.dirname(p), x.a.Target)) };
    }
    return out;
  }
}
const relOf = (rels, type) => Object.values(rels).find((r) => r.type === type)?.target;

// ---------- transforms (EMU) ----------
const mul = (m, o) => ({ a: m.a * o.a + m.c * o.b, b: m.b * o.a + m.d * o.b, c: m.a * o.c + m.c * o.d, d: m.b * o.c + m.d * o.d,
  tx: m.a * o.tx + m.c * o.ty + m.tx, ty: m.b * o.tx + m.d * o.ty + m.ty });
const ap = (m, x, y) => [m.a * x + m.c * y + m.tx, m.b * x + m.d * y + m.ty];
const ID = { a: 1, b: 0, c: 0, d: 1, tx: 0, ty: 0 };
function rotFlip(cx, cy, deg, fh, fv) { // flip, then rotate, about (cx, cy)
  const r = (deg * Math.PI) / 180, cs = Math.cos(r), sn = Math.sin(r), sx = fh ? -1 : 1, sy = fv ? -1 : 1;
  const a = cs * sx, b = sn * sx, c = -sn * sy, d = cs * sy;
  return { a, b, c, d, tx: cx - (a * cx + c * cy), ty: cy - (b * cx + d * cy) };
}
function readXfrm(x) {
  if (!x) return null;
  const o = kid(x, 'off')?.a ?? {}, e = kid(x, 'ext')?.a ?? {}, co = kid(x, 'chOff')?.a, ce = kid(x, 'chExt')?.a;
  const t = (v) => v === '1' || v === 'true';
  return { x: +(o.x ?? 0), y: +(o.y ?? 0), cx: +(e.cx ?? 0), cy: +(e.cy ?? 0), rot: +(x.a.rot ?? 0) / 60000,
    fh: t(x.a.flipH), fv: t(x.a.flipV), chx: +(co?.x ?? 0), chy: +(co?.y ?? 0), chcx: ce ? +ce.cx : null, chcy: ce ? +ce.cy : null };
}
function absRect(x, gs) {
  const [cx, cy] = ap(gs.m, x.x + x.cx / 2, x.y + x.cy / 2);
  let sx = Math.hypot(gs.m.a, gs.m.b), sy = Math.hypot(gs.m.c, gs.m.d);
  // a shape turned ~90/270 inside a non-uniformly scaled group takes the group's x scale along its height
  if (Math.round(x.rot / 90) % 2 && Math.abs(x.rot - 90 * Math.round(x.rot / 90)) < 1) [sx, sy] = [sy, sx];
  const w = x.cx * sx, h = x.cy * sy;
  const rot = ((((gs.fh !== gs.fv) ? -x.rot : x.rot) + gs.rot) % 360 + 360) % 360;
  return { x: cx - w / 2, y: cy - h / 2, w, h, rot, fh: x.fh !== gs.fh, fv: x.fv !== gs.fv };
}
function groupState(x, gs) {
  const sx = x.chcx ? x.cx / x.chcx : 1, sy = x.chcy ? x.cy / x.chcy : 1; // no child extent: child space is group space
  const scale = { a: sx, b: 0, c: 0, d: sy, tx: x.x - x.chx * sx, ty: x.y - x.chy * sy };
  const g = mul(rotFlip(x.x + x.cx / 2, x.y + x.cy / 2, x.rot, x.fh, x.fv), scale);
  return { m: mul(gs.m, g), rot: (gs.rot + (gs.fh !== gs.fv ? -x.rot : x.rot) + 360) % 360, fh: gs.fh !== x.fh, fv: gs.fv !== x.fv };
}

// ---------- preset geometry -> path commands in local px ----------
const P = (pts) => [['M', ...pts[0]], ...pts.slice(1).map((p) => ['L', ...p]), ['Z']];
const K4 = 0.5522847498;
const ellipsePath = (w, h) => {
  const rx = w / 2, ry = h / 2, kx = rx * K4, ky = ry * K4;
  return [['M', w, ry], ['C', w, ry + ky, rx + kx, h, rx, h], ['C', rx - kx, h, 0, ry + ky, 0, ry],
    ['C', 0, ry - ky, rx - kx, 0, rx, 0], ['C', rx + kx, 0, w, ry - ky, w, ry], ['Z']];
};
const PRESETS = {
  triangle: (w, h, a) => P([[w * a(50000), 0], [w, h], [0, h]]),
  rtTriangle: (w, h) => P([[0, 0], [w, h], [0, h]]),
  diamond: (w, h) => P([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]),
  flowChartDecision: (w, h) => P([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]),
  parallelogram: (w, h, a, ss) => { const x = ss * a(25000); return P([[0, h], [x, 0], [w, 0], [w - x, h]]); },
  trapezoid: (w, h, a, ss) => { const x = ss * a(25000); return P([[0, h], [x, 0], [w - x, 0], [w, h]]); },
  octagon: (w, h, a, ss) => { const x = ss * a(29289); return P([[0, x], [x, 0], [w - x, 0], [w, x], [w, h - x], [w - x, h], [x, h], [0, h - x]]); },
  hexagon: (w, h, a, ss) => { const x = ss * a(25000), dy = (h / 2) * 1.1547 * Math.sin(Math.PI / 3);
    return P([[0, h / 2], [x, h / 2 - dy], [w - x, h / 2 - dy], [w, h / 2], [w - x, h / 2 + dy], [x, h / 2 + dy]]); },
  pentagon: (w, h) => { const rx = (w / 2) * 1.05146, ry = (h / 2) * 1.10557, cy = (h / 2) * 1.10557, c = w / 2;
    const pt = (deg) => [c + rx * Math.cos((deg * Math.PI) / 180), cy + ry * Math.sin((deg * Math.PI) / 180)];
    return P([-90, -18, 54, 126, 198].map(pt)); },
  homePlate: (w, h, a, ss) => { const x = w - ss * a(50000); return P([[0, 0], [x, 0], [w, h / 2], [x, h], [0, h]]); },
  chevron: (w, h, a, ss) => { const x = ss * a(50000); return P([[0, 0], [w - x, 0], [w, h / 2], [w - x, h], [0, h], [x, h / 2]]); },
  rightArrow: (w, h, a, ss) => { const dy = (h * a(50000, 'adj1')) / 2, x = w - ss * a(50000, 'adj2');
    return P([[0, h / 2 - dy], [x, h / 2 - dy], [x, 0], [w, h / 2], [x, h], [x, h / 2 + dy], [0, h / 2 + dy]]); },
  leftArrow: (w, h, a, ss) => PRESETS.rightArrow(w, h, a, ss).map(([c, ...p]) => [c, ...p.map((v, i) => (i % 2 ? v : w - v))]),
  upArrow: (w, h, a, ss) => { const dx = (w * a(50000, 'adj1')) / 2, y = ss * a(50000, 'adj2');
    return P([[0, y], [w / 2, 0], [w, y], [w / 2 + dx, y], [w / 2 + dx, h], [w / 2 - dx, h], [w / 2 - dx, y]]); },
  downArrow: (w, h, a, ss) => PRESETS.upArrow(w, h, a, ss).map(([c, ...p]) => [c, ...p.map((v, i) => (i % 2 ? h - v : v))]),
  leftRightArrow: (w, h, a, ss) => { const dy = (h * a(50000, 'adj1')) / 2, x = ss * a(50000, 'adj2'), y1 = h / 2 - dy, y2 = h / 2 + dy;
    return P([[0, h / 2], [x, 0], [x, y1], [w - x, y1], [w - x, 0], [w, h / 2], [w - x, h], [w - x, y2], [x, y2], [x, h]]); },
  plus: (w, h, a, ss) => { const x = ss * a(25000);
    return P([[0, x], [x, x], [x, 0], [w - x, 0], [w - x, x], [w, x], [w, h - x], [w - x, h - x], [w - x, h], [x, h], [x, h - x], [0, h - x]]); },
  star5: (w, h, a) => { const rx = (w / 2) * 1.05146, ry = (h / 2) * 1.10557, cy = (h / 2) * 1.10557, r = a(19098) * 2;
    return P(Array.from({ length: 10 }, (_, i) => { const t = ((-90 + 36 * i) * Math.PI) / 180, k = i % 2 ? r : 1;
      return [w / 2 + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)]; })); },
  pie: (w, h, a) => { const st = (a(0, 'adj1') * 5 * Math.PI) / 540, en = (a(16200000, 'adj2') * 5 * Math.PI) / 540; // 60000ths of a degree
    const sw = en - st > 0 ? en - st : en - st + 2 * Math.PI; // shortcut: parametric angles, exact for circles (status glyphs)
    return [['M', w / 2, h / 2], ['L', w / 2 + (w / 2) * Math.cos(st), h / 2 + (h / 2) * Math.sin(st)], ...arcBeziers(w / 2, h / 2, w / 2, h / 2, st, sw), ['Z']]; },
  bentConnector2: (w, h) => [['M', 0, 0], ['L', w, 0], ['L', w, h]],
  bentConnector3: (w, h, a) => [['M', 0, 0], ['L', w * a(50000, 'adj1'), 0], ['L', w * a(50000, 'adj1'), h], ['L', w, h]],
};
const ALIAS = { flowChartProcess: 'rect', flowChartAlternateProcess: 'roundRect', flowChartConnector: 'ellipse', textBox: 'rect',
  straightConnector1: 'line', curvedConnector3: 'bentConnector3' };

function arcBeziers(cx, cy, rx, ry, st, sw) { // DrawingML arcTo as cubic segments of <= 90 degrees
  const n = Math.max(1, Math.ceil(Math.abs(sw) / (Math.PI / 2) - 1e-9)), d = sw / n, k = (4 / 3) * Math.tan(d / 4), out = [];
  for (let i = 0; i < n; i++) {
    const a0 = st + i * d, a1 = a0 + d;
    out.push(['C', cx + rx * (Math.cos(a0) - k * Math.sin(a0)), cy + ry * (Math.sin(a0) + k * Math.cos(a0)),
      cx + rx * (Math.cos(a1) + k * Math.sin(a1)), cy + ry * (Math.sin(a1) - k * Math.cos(a1)), cx + rx * Math.cos(a1), cy + ry * Math.sin(a1)]);
  }
  return out;
}
function custPath(cg, w, h) {
  const cmds = [];
  for (const p of kids(kid(cg, 'pathLst'), 'path')) {
    const sx = p.a.w && +p.a.w ? w / +p.a.w : 1, sy = p.a.h && +p.a.h ? h / +p.a.h : 1;
    let cur = [0, 0];
    for (const c of p.k) {
      const pts = kids(c, 'pt').map((q) => [+q.a.x * sx, +q.a.y * sy]);
      if (c.n === 'moveTo' || c.n === 'lnTo') { cmds.push([c.n === 'moveTo' ? 'M' : 'L', ...pts[0]]); cur = pts[0]; }
      else if (c.n === 'cubicBezTo') { cmds.push(['C', ...pts.flat()]); cur = pts[2]; }
      else if (c.n === 'quadBezTo') { cmds.push(['Q', ...pts.flat()]); cur = pts[1]; }
      else if (c.n === 'close') cmds.push(['Z']);
      else if (c.n === 'arcTo') {
        const rx = +c.a.wR * sx, ry = +c.a.hR * sy, st = ((+c.a.stAng / 60000) * Math.PI) / 180, sw = ((+c.a.swAng / 60000) * Math.PI) / 180;
        const segs = arcBeziers(cur[0] - rx * Math.cos(st), cur[1] - ry * Math.sin(st), rx, ry, st, sw);
        cmds.push(...segs); cur = segs.at(-1).slice(-2);
      }
    }
  }
  return cmds;
}

// ---------- small helpers ----------
const r1 = (v) => Math.round(v * 10) / 10;
const DASH = { dash: [4, 3], dot: [1, 3], sysDash: [3, 1], sysDot: [1, 1], lgDash: [8, 3], dashDot: [4, 3, 1, 3], lgDashDot: [8, 3, 1, 3],
  lgDashDotDot: [8, 3, 1, 3, 1, 3], sysDashDot: [3, 1, 1, 1], sysDashDotDot: [3, 1, 1, 1, 1, 1] };
const WINGDINGS = { '§': '▪', 'Ø': '➢', 'ü': '✓', 'q': '❑', 'v': '❖', 'n': '■', 'l': '●', 'Ü': '➤', 'à': '→', 'o': '□' };
const FIT_STEPS = [1, 0.925, 0.85, 0.775, 0.7, 0.625, 0.55, 0.475, 0.4, 0.325, 0.25]; // PowerPoint's normAutofit fontScale steps
const PT = new WeakMap(); // run -> its unscaled size in pt, for refitting
const keepPt = (run, pt) => (PT.set(run, pt), run);
const FILLS = ['noFill', 'solidFill', 'gradFill', 'blipFill', 'pattFill', 'grpFill'];
const findFill = (el) => el?.k.find((c) => FILLS.includes(c.n));
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(0, 5).join('-').slice(0, 40) || 'slide';
function autonum(scheme = 'arabicPeriod', n) {
  const roman = (v) => [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]
    .reduce((s, [k, r]) => { while (v >= k) { s += r; v -= k; } return s; }, '');
  const m = scheme.match(/^(arabic|alphaLc|alphaUc|romanLc|romanUc)(.*)$/) ?? [, 'arabic', 'Period'];
  let v = m[1] === 'arabic' ? String(n) : m[1].startsWith('alpha') ? String.fromCharCode(96 + ((n - 1) % 26) + 1) : roman(n);
  if (m[1].endsWith('Uc')) v = v.toUpperCase();
  return m[2] === 'ParenR' ? `${v})` : m[2] === 'ParenBoth' ? `(${v})` : m[2] === 'Plain' ? v : `${v}.`;
}

// ---------- the importer ----------
class Importer {
  constructor(pptx, deckDir) {
    this.pkg = new Pkg(pptx);
    this.dir = deckDir;
    this.pres = this.pkg.xml('ppt/presentation.xml');
    if (!this.pres) throw new Error(`${pptx}: no ppt/presentation.xml`);
    const sz = kid(this.pres, 'sldSz').a;
    this.sw = +sz.cx; this.sh = +sz.cy;
    this.W = 1920; this.H = Math.round((1920 * this.sh) / this.sw);
    this.k = this.W / this.sw;                 // px per EMU
    this.pt = this.W / (this.sw / 12700);      // px per pt (2 at 13.333 in wide)
    this.defText = kid(this.pres, 'defaultTextStyle');
    this.skipped = []; this.tables = []; this.refits = []; this.crops = []; this.dropped = 0; this.effects = 0; this.fonts = new Map(); this.media = new Map(); this.convert = [];
  }
  px(v) { return r1(v * this.k); }

  theme(masterPart) {
    const t = this.pkg.xml(relOf(this.pkg.rels(masterPart), 'theme'));
    const scheme = {};
    for (const c of desc(t, 'clrScheme')?.k ?? []) scheme[c.n] = c.k[0]?.a.val && c.k[0].n === 'srgbClr' ? c.k[0].a.val : c.k[0]?.a.lastClr;
    const fs_ = desc(t, 'fontScheme'), fmt = desc(t, 'fmtScheme');
    return { scheme, major: at(fs_, 'majorFont/latin')?.a.typeface, minor: at(fs_, 'minorFont/latin')?.a.typeface,
      fill: kid(fmt, 'fillStyleLst')?.k ?? [], ln: kid(fmt, 'lnStyleLst')?.k ?? [], bg: kid(fmt, 'bgFillStyleLst')?.k ?? [], eff: kid(fmt, 'effectStyleLst')?.k ?? [] };
  }
  font(tf) { return tf?.startsWith('+mj') ? this.th.major : tf?.startsWith('+mn') ? this.th.minor : tf; }

  // ---- fills / lines
  fill(f, rels, ph, grp) {
    if (!f) return null;
    if (f.n === 'noFill') return { type: 'none' };
    if (f.n === 'solidFill') return { type: 'solid', c: color(f, this.ctx, ph) };
    if (f.n === 'grpFill') return grp ?? { type: 'none' };
    if (f.n === 'pattFill') return { type: 'solid', c: color(kid(f, 'fgClr'), this.ctx, ph) };
    if (f.n === 'blipFill') return { type: 'image', blip: f, rels };
    if (f.n === 'gradFill') {
      const stops = kids(kid(f, 'gsLst'), 'gs').map((g) => ({ pos: +g.a.pos / 1000, c: color(g, this.ctx, ph) })).sort((a, b) => a.pos - b.pos);
      const lin = kid(f, 'lin');
      return { type: 'gradient', stops, radial: !lin && !!kid(f, 'path'), angle: lin ? +(lin.a.ang ?? 0) / 60000 : 0 };
    }
    return null;
  }
  css(fl) { // fill -> YAML value
    if (!fl || fl.type === 'none' || fl.type === 'image') return 'transparent';
    if (fl.type === 'solid') return this.name(fl.c);
    const st = fl.stops.map((s) => `${this.hex(s.c)} ${r1(s.pos)}%`).join(', ');
    return fl.radial ? `radial-gradient(circle, ${st})` : `linear-gradient(${r1((fl.angle + 90) % 360)}deg, ${st})`;
  }
  hex(c) { return !c ? '#000000' : '#' + c.hex + (c.alpha < 1 ? Math.round(c.alpha * 255).toString(16).padStart(2, '0').toUpperCase() : ''); }
  name(c) { const h = this.hex(c); return this.names.get(h) ?? h; }

  resolveFill(el, spPr, style, chain, rels, gs) {
    let f = findFill(spPr);
    if (f) return this.fill(f, rels, null, gs.fill);
    if (el.n === 'pic') return null;
    for (const [o, ph] of chain) if ((f = findFill(kid(ph, 'spPr')))) return this.fill(f, this.parts[o].rels);
    const fr = kid(style, 'fillRef');
    if (fr) {
      const idx = +(fr.a.idx ?? 0), lst = idx >= 1001 ? this.th.bg : this.th.fill, s = lst[idx >= 1001 ? idx - 1001 : idx - 1];
      return idx && s ? this.fill(s, rels, color(fr, this.ctx)) : null;
    }
    for (const [o, ph] of chain) if (kid(ph, 'style')) return this.resolveFill(ph, null, kid(ph, 'style'), [], this.parts[o].rels, gs);
    return null;
  }
  resolveLine(spPr, style, chain) {
    let w = null, fill = null, dash = null, head = null, tail = null;
    const lr = kid(style, 'lnRef');
    const layers = [];
    if (lr && +lr.a.idx > 0 && this.th.ln[+lr.a.idx - 1]) layers.push([this.th.ln[+lr.a.idx - 1], color(lr, this.ctx)]);
    for (const [, ph] of [...chain].reverse()) if (at(ph, 'spPr/ln')) layers.push([at(ph, 'spPr/ln')]);
    if (kid(spPr, 'ln')) layers.push([kid(spPr, 'ln')]);
    for (const [l, phc] of layers) {
      if (l.a.w) w = +l.a.w;
      const f = findFill(l);
      if (f) fill = this.fill(f, null, phc);
      if (kid(l, 'prstDash')) dash = kid(l, 'prstDash').a.val;
      if (kid(l, 'headEnd')) head = kid(l, 'headEnd').a;
      if (kid(l, 'tailEnd')) tail = kid(l, 'tailEnd').a;
    }
    if (!fill || fill.type === 'none' || !layers.length) return null;
    const width = Math.max(0.5, r1((w ?? 9525) * this.k));
    return { color: fill.type === 'solid' ? this.name(fill.c) : this.hex(fill.stops?.[0]?.c), width, head, tail,
      dash: DASH[dash] ? DASH[dash].map((v) => r1(v * width)) : undefined };
  }

  // ---- placeholders
  phOf(sp) { const ph = at(sp, `${sp.k[0]?.n}/nvPr/ph`); return ph && { type: ph.a.type ?? 'obj', idx: ph.a.idx }; }
  phIndex(root) {
    const out = [];
    for (const sp of walk(root)) if (['sp', 'pic', 'graphicFrame'].includes(sp.n)) { const p = this.phOf(sp); if (p) out.push([p, sp]); }
    return out;
  }
  matchPh(index, ph, master) {
    if (!master) return (ph.idx != null && index.find(([p]) => p.idx === ph.idx)?.[1]) || index.find(([p]) => p.type === ph.type)?.[1];
    const t = { ctrTitle: 'title', title: 'title', dt: 'dt', ftr: 'ftr', sldNum: 'sldNum', hdr: 'hdr' }[ph.type] ?? 'body';
    return index.find(([p]) => p.type === t)?.[1];
  }
  chain(sp, origin) {
    const ph = this.phOf(sp);
    if (!ph || origin === 'master') return [];
    const out = [];
    let mtype = ph;
    if (origin === 'slide') {
      const lay = this.matchPh(this.layoutPh, ph);
      if (lay) { out.push(['layout', lay]); mtype = this.phOf(lay); }
    }
    const mas = this.matchPh(this.masterPh, mtype, true);
    if (mas) out.push(['master', mas]);
    return out;
  }

  // ---- slides
  slide(part, num) {
    const sl = this.pkg.xml(part), rels = this.pkg.rels(part);
    const layout = relOf(rels, 'slideLayout'), master = relOf(this.pkg.rels(layout), 'slideMaster');
    this.parts = { slide: { root: sl, rels }, layout: { root: this.pkg.xml(layout), rels: this.pkg.rels(layout) },
      master: { root: this.pkg.xml(master), rels: this.pkg.rels(master) } };
    this.th = this.theme(master);
    let cm = { ...kid(this.parts.master.root, 'clrMap').a };
    for (const o of ['layout', 'slide']) { const ov = at(this.parts[o].root, 'clrMapOvr/overrideClrMapping'); if (ov) cm = { ...ov.a }; }
    this.ctx = { scheme: this.th.scheme, clrmap: cm };
    this.layoutPh = this.phIndex(at(this.parts.layout.root, 'cSld/spTree'));
    this.masterPh = this.phIndex(at(this.parts.master.root, 'cSld/spTree'));
    this.txStyles = kid(this.parts.master.root, 'txStyles');
    this.num = num; this.tag = `s${String(num).padStart(2, '0')}`;
    this.els = []; this.title = null; this.firstText = null; this.autoNum = 0;
    const show = (r) => r.a.showMasterSp !== '0' && r.a.showMasterSp !== 'false';
    this.background();
    const gs = { m: ID, rot: 0, fh: false, fv: false, fill: null };
    if (show(sl)) {
      if (show(this.parts.layout.root)) this.tree(at(this.parts.master.root, 'cSld/spTree'), 'master', gs, true);
      this.tree(at(this.parts.layout.root, 'cSld/spTree'), 'layout', gs, true);
    }
    this.tree(at(sl, 'cSld/spTree'), 'slide', gs, false);
    return { hidden: sl.a.show === '0' || sl.a.show === 'false', elements: this.els, title: this.title ?? this.firstText ?? `Slide ${num}` };
  }
  background() {
    for (const o of ['slide', 'layout', 'master']) {
      const bg = at(this.parts[o].root, 'cSld/bg');
      if (!bg) continue;
      let fl;
      if (kid(bg, 'bgPr')) fl = this.fill(findFill(kid(bg, 'bgPr')), this.parts[o].rels);
      else if (kid(bg, 'bgRef')) {
        const br = kid(bg, 'bgRef'), idx = +br.a.idx;
        fl = this.fill((idx >= 1001 ? this.th.bg : this.th.fill)[idx >= 1001 ? idx - 1001 : idx - 1], this.parts[o].rels, color(br, this.ctx));
      }
      const box = { x: 0, y: 0, w: this.W, h: this.H };
      if (fl?.type === 'image') this.image(`${this.tag}-bg`, fl.blip, fl.rels, box);
      else if (fl) this.els.push({ id: `${this.tag}-bg`, shape: 'rect', ...box, fill: this.css(fl), override: 'imported' });
      return;
    }
    this.els.push({ id: `${this.tag}-bg`, shape: 'rect', x: 0, y: 0, w: this.W, h: this.H, fill: '#FFFFFF', override: 'imported' });
  }
  tree(tree, origin, gs, skipPh) {
    for (const el of tree?.k ?? []) {
      if (el.n === 'AlternateContent') {
        const ch = kid(el, 'Choice');
        const fb = kid(el, 'Fallback');
        // charts and SmartArt we can't draw: take the fallback picture when there is one
        const use = ch && ch.a.Requires !== 'v' && !(kid(ch, 'graphicFrame') && desc(fb, 'pic')) ? ch : fb;
        if (use) this.tree(use, origin, gs, skipPh);
        continue;
      }
      if (!['sp', 'pic', 'grpSp', 'cxnSp', 'graphicFrame'].includes(el.n)) continue;
      if (skipPh && this.phOf(el)) continue;
      this.shape(el, origin, gs);
    }
  }
  shape(el, origin, gs) {
    const nv = el.k[0]?.k.find((c) => c.n === 'cNvPr')?.a ?? {};
    const id = `${this.tag}-${origin === 'slide' ? '' : origin[0]}${nv.id}`;
    const where = `slide ${this.num} '${nv.name}'`;
    if (nv.hidden === '1' || nv.hidden === 'true') { this.dropped++; return; }
    const rels = this.parts[origin].rels, chain = this.chain(el, origin);
    let x = readXfrm(el.n === 'graphicFrame' ? kid(el, 'xfrm') : el.n === 'grpSp' ? at(el, 'grpSpPr/xfrm') : at(el, 'spPr/xfrm'));
    if (!x || (!x.cx && !x.cy && el.n !== 'cxnSp')) for (const [, ph] of chain) { const px_ = readXfrm(at(ph, 'spPr/xfrm')); if (px_) { x = px_; break; } }
    if (!x) { if (el.n !== 'grpSp') return; x = readXfrm({ k: [], a: {} }); }
    const r = absRect(x, gs);
    // off-canvas: less than half of the shape on the slide
    const ix = Math.max(0, Math.min(r.x + r.w, this.sw) - Math.max(r.x, 0)), iy = Math.max(0, Math.min(r.y + r.h, this.sh) - Math.max(r.y, 0));
    const onCanvas = r.w > 0 && r.h > 0 ? (ix * iy) / (r.w * r.h) : (r.x + r.w / 2 >= 0 && r.x + r.w / 2 <= this.sw && r.y + r.h / 2 >= 0 && r.y + r.h / 2 <= this.sh) ? 1 : 0;
    if (onCanvas < 0.5) { this.dropped++; return; }
    if (el.n === 'grpSp') {
      const gf = findFill(kid(el, 'grpSpPr'));
      this.tree(el, origin, { ...groupState(x, gs), fill: gf ? this.fill(gf, rels, null, gs.fill) : gs.fill }, false);
      return;
    }
    const box = { x: this.px(r.x), y: this.px(r.y), w: this.px(r.w), h: this.px(r.h) };
    const turn = { ...(r.rot ? { rotate: r1(r.rot) } : {}), ...(r.fh || r.fv ? { flip: r.fh && r.fv ? 'hv' : r.fh ? 'h' : 'v' } : {}) };
    if (el.n === 'graphicFrame') return this.frame(el, id, where, rels, { ...box, ...turn }, origin);
    const spPr = kid(el, 'spPr'), style = kid(el, 'style');
    const er = +(kid(style, 'effectRef')?.a.idx ?? 0);
    if (desc(spPr, 'effectLst')?.k.length || (!kid(spPr, 'effectLst') && er && desc(this.th.eff[er - 1], 'effectLst')?.k.length)) this.effects++;
    if (el.n === 'pic') {
      const nvPr = at(el, 'nvPicPr/nvPr'), vf = kid(nvPr, 'videoFile') ?? desc(nvPr, 'media');
      const vrel = vf && rels[vf.a['r:link'] ?? vf.a['r:embed']];
      if (vrel && !vrel.ext && this.pkg.has(vrel.target)) {
        this.els.push({ id, film: { src: this.copy(vrel.target, 'media'), holds: [] }, ...box, ...turn, override: 'imported' });
        return;
      }
      if (vf) this.skipped.push(`${where}: linked video, showing its poster frame`);
      this.image(id, kid(el, 'blipFill'), rels, { ...box, ...turn });
      const ol = this.resolveLine(kid(el, 'spPr'), kid(el, 'style'), chain);
      if (ol) this.els.push({ id: `${id}-outline`, shape: 'rect', ...box, ...turn, fill: 'transparent', stroke: { color: ol.color, width: ol.width, ...(ol.dash ? { dash: ol.dash } : {}) }, override: 'imported' });
      return;
    }
    // geometry
    let pg = kid(spPr, 'prstGeom'), cg = kid(spPr, 'custGeom');
    if (!pg && !cg) for (const [, ph] of chain) { pg = at(ph, 'spPr/prstGeom'); cg = at(ph, 'spPr/custGeom'); if (pg || cg) break; }
    let prst = cg ? 'cust' : pg?.a.prst ?? 'rect';
    prst = ALIAS[prst] ?? prst;
    const fl = this.resolveFill(el, spPr, style, chain, rels, gs), line = this.resolveLine(spPr, style, chain);
    if (fl?.type === 'image') this.image(id, fl.blip, fl.rels, { ...box, ...turn });
    else if (prst === 'line' || el.n === 'cxnSp' && !PRESETS[prst]) { if (line) this.line(id, r, line); }
    else if ((fl && fl.type !== 'none') || line) this.geom(id, prst, pg, cg, r, box, turn, fl, line, where);
    const tx = kid(el, 'txBody');
    if (tx && el.n === 'sp') this.text(tx, chain, style, this.els.at(-1)?.id === id ? `${id}-text` : id, box, r, origin, el);
  }
  geom(id, prst, pg, cg, r, box, turn, fl, line, where) {
    const stroke = line && { color: line.color, width: line.width, ...(line.dash ? { dash: line.dash } : {}) };
    const fill = this.css(fl), w = r.w * this.k, h = r.h * this.k;
    const av = Object.fromEntries(kids(kid(pg, 'avLst'), 'gd').map((g) => [g.a.name, +(g.a.fmla.match(/-?\d+/)?.[0] ?? 0)]));
    if (prst === 'rect' || prst === 'roundRect' || prst === 'ellipse') {
      const radius = prst === 'roundRect' ? r1((Math.min(av.adj ?? 16667, 50000) / 100000) * Math.min(w, h)) : undefined;
      this.els.push({ id, shape: prst === 'ellipse' ? 'ellipse' : 'rect', ...box, ...turn, fill, ...(stroke ? { stroke } : {}),
        ...(radius ? { radius } : {}), override: 'imported' });
      return;
    }
    let cmds;
    if (prst === 'cust') {
      cmds = custPath(cg, w, h);
      const corner = ([c, x, y]) => c === 'Z' || (c !== 'C' && c !== 'Q' && [0, w].some((v) => Math.abs(x - v) < 0.5) && [0, h].some((v) => Math.abs(y - v) < 0.5));
      const corners = new Set(cmds.filter(([c]) => c !== 'Z').map(([, x, y]) => `${Math.round(x)},${Math.round(y)}`));
      if (cmds.length && cmds.every(corner) && corners.size === 4) return this.geom(id, 'rect', pg, cg, r, box, turn, fl, line, where); // a drawn rectangle keeps CSS fills
    }
    else if (PRESETS[prst]) cmds = PRESETS[prst](w, h, (def, name = 'adj') => (av[name] ?? av.adj ?? def) / 100000, Math.min(w, h));
    else { this.skipped.push(`${where}: preset '${prst}' drawn as its bounding rect`); return this.geom(id, 'rect', pg, cg, r, box, turn, fl, line, where); }
    // bake flip + rotation + position into stage px
    const m = mul(rotFlip(box.x + w / 2, box.y + h / 2, r.rot, r.fh, r.fv), { ...ID, tx: box.x, ty: box.y });
    const d = cmds.map(([c, ...p]) => c + p.reduce((s, v, i) => (i % 2 ? s : s.concat(ap(m, v, p[i + 1]).map(r1))), []).join(' ')).join(' ');
    const solid = fl?.type === 'gradient' ? this.hex(fl.stops[0]?.c) : fill; // SVG paths can't take a CSS gradient
    this.els.push({ id, shape: 'path', d, fill: solid, ...(stroke ? { stroke } : {}), override: 'imported' });
  }
  line(id, r, line) {
    let [x0, y0, x1, y1] = [r.x, r.y, r.x + r.w, r.y + r.h];
    if (r.fh) [x0, x1] = [x1, x0];
    if (r.fv) [y0, y1] = [y1, y0];
    const m = rotFlip(r.x + r.w / 2, r.y + r.h / 2, r.rot, false, false);
    const a = ap(m, x0, y0).map((v) => this.px(v)), b = ap(m, x1, y1).map((v) => this.px(v));
    this.els.push({ id, shape: 'line', from: a, to: b, color: line.color, stroke: line.width, ...(line.dash ? { dash: line.dash } : {}), override: 'imported' });
    // arrowheads as filled triangles; head sits at the start point, tail at the end
    for (const [end, tip, back] of [[line.head, a, b], [line.tail, b, a]]) {
      if (!end || !end.type || end.type === 'none') continue;
      const len = Math.hypot(tip[0] - back[0], tip[1] - back[1]) || 1, ux = (tip[0] - back[0]) / len, uy = (tip[1] - back[1]) / len;
      const sz = { sm: 2, med: 3, lg: 5 }, L = line.width * sz[end.len ?? 'med'], W = (line.width * sz[end.w ?? 'med']) / 2;
      // triangle/stealth/arrow tip on the end point (arrow is open in PowerPoint, drawn filled here); oval and diamond center on it
      const c = end.type === 'oval' || end.type === 'diamond', bx = tip[0] - ux * (c ? L / 2 : L), by = tip[1] - uy * (c ? L / 2 : L);
      const pt = (f, g) => `${r1(bx + ux * f * L / 2 - uy * g * W)} ${r1(by + uy * f * L / 2 + ux * g * W)}`;
      const d = end.type === 'oval' ? `M${pt(1, 0)} A${r1(L / 2)} ${r1(W)} ${r1(Math.atan2(uy, ux) * 180 / Math.PI)} 1 1 ${pt(-1, 0)} A${r1(L / 2)} ${r1(W)} ${r1(Math.atan2(uy, ux) * 180 / Math.PI)} 1 1 ${pt(1, 0)} Z`
        : c ? `M${pt(1, 0)} L${pt(0, 1)} L${pt(-1, 0)} L${pt(0, -1)} Z`
        : `M${r1(tip[0])} ${r1(tip[1])} L${pt(0, 1)} L${pt(0, -1)} Z`;
      this.els.push({ id: `${id}-${end === line.head ? 'head' : 'tail'}`, shape: 'path', d, fill: line.color, override: 'imported' });
    }
  }
  image(id, blip, rels, box) {
    const b = kid(blip, 'blip'), svg = desc(b, 'svgBlip');
    const rel = rels[svg?.a['r:embed'] ?? b?.a['r:embed']];
    if (!rel || rel.ext || !this.pkg.has(rel.target)) { this.skipped.push(`slide ${this.num}: linked or missing image ${id}`); return; }
    const sr = kid(blip, 'srcRect')?.a ?? {}, crop = ['l', 't', 'r', 'b'].map((k) => +(sr[k] ?? 0) / 100000);
    this.els.push({ id, shape: 'image', src: this.copy(rel.target, 'assets'), fit: 'cover', ...box,
      ...(crop.some(Boolean) ? { crop: crop.map((v) => Math.round(v * 10000) / 10000) } : {}), override: 'imported' });
  }
  frame(el, id, where, rels, box, origin) {
    const gd = at(el, 'graphic/graphicData'), uri = gd?.a.uri ?? '';
    const pic = desc(gd, 'pic'); // OLE objects and some charts carry a fallback picture
    if (pic && kid(pic, 'blipFill')) return this.image(id, kid(pic, 'blipFill'), rels, box);
    if (kid(gd, 'tbl')) return this.table(kid(gd, 'tbl'), id, box, origin);
    const kind = /chart/.test(uri) ? 'chart' : /diagram/.test(uri) ? 'SmartArt' : uri.replace(/.*\//, '');
    if (kind !== 'chart' && kind !== 'SmartArt') return this.skipped.push(`${where}: ${kind} skipped (no fallback image in the file)`);
    // cropped from the LibreOffice render after all slides are read; dropped again if that render fails
    const img = { id, shape: 'image', src: `assets/${id}.png`, fit: 'cover', ...box, override: 'imported' };
    this.els.push(img);
    this.crops.push({ img, els: this.els, num: this.num, where: `${where}: ${kind}` });
  }
  // a:tbl -> cell fills, then borders, then cell text, as plain rect/line/text elements; rows grow to fit in growTables
  table(tbl, id, box, origin) {
    const cols = kids(kid(tbl, 'tblGrid'), 'gridCol').map((c) => +c.a.w * this.k), trs = kids(tbl, 'tr');
    const t = { x: box.x, y: box.y, h: box.h, cols, stored: trs.map((tr) => +tr.a.h * this.k), cells: [] };
    trs.forEach((tr, ri) => kids(tr, 'tc').forEach((tc, ci) => {
      if (['1', 'true'].includes(tc.a.hMerge) || ['1', 'true'].includes(tc.a.vMerge)) return;
      t.cells.push({ tc, ri, ci, rs: +(tc.a.rowSpan ?? 1), cs: +(tc.a.gridSpan ?? 1), els: [], lines: [] });
    }));
    t.rows = [...t.stored];
    const cid = (c) => `${id}-r${c.ri + 1}c${c.ci + 1}`, rels = this.parts[origin].rels;
    for (const c of t.cells) {
      const fl = this.fill(findFill(kid(c.tc, 'tcPr')), rels);
      if (fl && fl.type !== 'none' && fl.type !== 'image') { const e = { id: cid(c), shape: 'rect', fill: this.css(fl), override: 'imported' }; this.els.push(e); c.els.push(e); }
    }
    for (const c of t.cells) for (const side of ['lnL', 'lnR', 'lnT', 'lnB']) {
      const l = kid(kid(c.tc, 'tcPr'), side), ln = l && this.resolveLine({ k: [{ ...l, n: 'ln' }] }, null, []);
      if (!ln) continue;
      const e = { id: `${cid(c)}-${side.slice(2).toLowerCase()}`, shape: 'line', color: ln.color, stroke: ln.width, ...(ln.dash ? { dash: ln.dash } : {}), override: 'imported' };
      this.els.push(e); c.lines.push([side, e]);
    }
    for (const c of t.cells) {
      const tx = kid(c.tc, 'txBody'), pr = kid(c.tc, 'tcPr')?.a ?? {};
      if (!tx) continue;
      const bodyPr = { n: 'bodyPr', k: [], a: { lIns: pr.marL ?? 91440, rIns: pr.marR ?? 91440, tIns: pr.marT ?? 45720, bIns: pr.marB ?? 45720, anchor: pr.anchor ?? 't' } };
      const n = this.els.length;
      this.text({ ...tx, k: [bodyPr, ...tx.k.filter((x) => x.n !== 'bodyPr')] }, [], null, `${cid(c)}-text`, box, { rot: 0, fv: false }, origin, { k: [] });
      if (this.els.length > n) c.els.push(this.els.at(-1));
    }
    this.placeTable(t);
    this.tables.push(t);
  }
  placeTable(t) {
    const xs = [t.x], ys = [t.y];
    t.cols.forEach((w) => xs.push(xs.at(-1) + w)); t.rows.forEach((h) => ys.push(ys.at(-1) + h));
    for (const c of t.cells) {
      const x0 = xs[c.ci], x1 = xs[Math.min(c.ci + c.cs, t.cols.length)], y0 = ys[c.ri], y1 = ys[Math.min(c.ri + c.rs, t.rows.length)];
      for (const e of c.els) Object.assign(e, { x: r1(x0), y: r1(y0), w: r1(x1 - x0), h: r1(y1 - y0) });
      const pts = { lnL: [x0, y0, x0, y1], lnR: [x1, y0, x1, y1], lnT: [x0, y0, x1, y0], lnB: [x0, y1, x1, y1] };
      for (const [side, e] of c.lines) { const [a, b, cc, d] = pts[side].map(r1); Object.assign(e, { from: [a, b], to: [cc, d] }); }
    }
  }
  // shrink-on-overflow text: take the largest PowerPoint step whose text fits the box, measured the way the build will
  async refitText() {
    if (!this.refits.length) return;
    const { pinText } = await import('../build/text.mjs');
    const at = (x, k) => r1((Math.floor(PT.get(x) * k * 2 + 1e-9) / 2) * this.pt); // whole and half points, as PowerPoint rounds
    const tries = this.refits.flatMap((e) => FIT_STEPS.map((k) => ({ e, k, el: { id: e.id, where: e.id, w: e.w, h: 1e6, inset: e.inset, valign: 'top', pptx: true,
      paras: e.paragraphs.map((p) => ({ ...p, runs: p.runs.map((x) => ({ ...x, ls: 0, size: at(x, k) })) })) } })));
    await pinText(tries.map((t) => t.el), '', []);
    for (const e of this.refits) {
      const fit = tries.find((t) => t.e === e && t.el.lines.at(-1).y + t.el.lines.at(-1).h - e.inset[1] <= e.h - e.inset[1] - e.inset[3] + 0.5);
      // shortcut: spacing set in points or as a share of the size keeps its stored value; rescale it if a refit page drifts
      if (fit) for (const p of e.paragraphs) {
        const was = p.runs[0].size;
        p.runs.forEach((x) => { x.size = at(x, fit.k); });
        if (p.bulletSize) p.bulletSize = r1((p.bulletSize * p.runs[0].size) / was);
      }
    }
  }
  // PowerPoint grows a row to fit its text and stores only the minimum height; the frame keeps the grown total.
  // Measure each cell's text the way the build will, then share the frame's real total among the rows that grow.
  async growTables() {
    const items = this.tables.flatMap((t) => t.cells.filter((c) => c.rs === 1).map((c) => [t, c, c.els.find((e) => e.paragraphs)]).filter(([, , e]) => e));
    if (!items.length) return;
    const { pinText } = await import('../build/text.mjs');
    const els = items.map(([, , e]) => ({ id: e.id, where: e.id, w: e.w, h: 1e6, inset: e.inset, valign: 'top', pptx: true,
      paras: e.paragraphs.map((p) => ({ ...p, runs: p.runs.map((r) => ({ ...r, ls: 0 })) })) }));
    await pinText(els, '', []);
    items.forEach(([t, c], i) => { const l = els[i].lines.at(-1); if (l) t.rows[c.ri] = Math.max(t.rows[c.ri], l.y + l.h + els[i].inset[3]); });
    for (const t of this.tables) {
      const sum = (a) => a.reduce((s, v) => s + v, 0), grow = sum(t.rows) - sum(t.stored), room = t.h - sum(t.stored);
      if (grow > 0 && room > 0) t.rows = t.rows.map((h, i) => t.stored[i] + ((h - t.stored[i]) * room) / grow);
      this.placeTable(t);
    }
  }
  copy(target, sub) {
    if (!this.media.has(target)) {
      let name = path.posix.basename(target);
      const out = path.join(this.dir, sub, name);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, this.pkg.zip.get(target));
      if (/\.(emf|wmf|tiff?)$/i.test(name)) { this.convert.push(out); name = name.replace(/\.\w+$/, '.svg'); } // browsers can't show these
      this.media.set(target, `${sub}/${name}`);
    }
    return this.media.get(target);
  }

  // ---- text
  levelChain(tx, chain, ph, fontRef, lvl) {
    const key = `lvl${lvl + 1}pPr`, out = [at(tx, `lstStyle/${key}`)];
    for (const [, p] of chain) out.push(at(p, `txBody/lstStyle/${key}`));
    if (fontRef) out.push(fontRef);
    if (ph) out.push(at(this.txStyles, `${['title', 'ctrTitle'].includes(ph.type) ? 'titleStyle' : ['dt', 'ftr', 'sldNum', 'hdr'].includes(ph.type) ? 'otherStyle' : 'bodyStyle'}/${key}`));
    out.push(kid(this.defText, key));
    return out.filter(Boolean);
  }
  text(tx, chain, style, id, box, r, origin, sp) {
    const ph = this.phOf(sp);
    const bp = {};
    let fit = null;
    for (const b of [...[...chain].reverse().map(([, p]) => at(p, 'txBody/bodyPr')), kid(tx, 'bodyPr')]) {
      if (!b) continue;
      Object.assign(bp, b.a);
      fit = b.k.find((c) => ['noAutofit', 'spAutoFit', 'normAutofit'].includes(c.n)) ?? fit;
    }
    const scale = fit?.n === 'normAutofit' ? +(fit.a.fontScale ?? 100000) / 100000 : 1;
    const lnRed = fit?.n === 'normAutofit' ? +(fit.a.lnSpcReduction ?? 0) / 100000 : 0;
    if (bp.vert && bp.vert !== 'horz') this.skipped.push(`slide ${this.num}: vertical text in ${id} imported horizontal`);
    const fr = kid(style, 'fontRef');
    const fontRef = fr && { n: 'fontRef', a: {}, k: [{ n: 'defRPr', a: {}, k: [{ n: 'latin', a: { typeface: fr.a.idx === 'major' ? '+mj-lt' : '+mn-lt' }, k: [] },
      ...(color(fr, this.ctx) ? [{ n: 'solidFill', a: {}, k: [fr.k.find((c) => CLR.includes(c.n))] }] : [])] }] };
    const paragraphs = [];
    let carry = 0, count = 0, lastNum = null;
    for (const p of kids(tx, 'p')) {
      const pPr = kid(p, 'pPr'), lvl = +(pPr?.a.lvl ?? 0);
      const pc = [pPr, ...this.levelChain(tx, chain, ph, fontRef, lvl)].filter(Boolean);
      const pa = (k) => pc.find((e) => e.a[k] != null)?.a[k];
      const pk = (n) => pc.map((e) => kid(e, n)).find(Boolean);
      const bu = pc.map((e) => e.k.find((c) => ['buNone', 'buChar', 'buAutoNum', 'buBlip'].includes(c.n))).find(Boolean);
      const runs = [];
      const run = (rPr, text) => {
        const rc = [rPr, ...pc.map((e) => kid(e, 'defRPr'))].filter(Boolean);
        const ra = (k) => rc.find((e) => e.a[k] != null)?.a[k];
        const fill = rc.map((e) => e.k.find((c) => ['solidFill', 'gradFill', 'noFill'].includes(c.n))).find(Boolean);
        const sz = (Math.floor((+(ra('sz') ?? 1800) / 100) * scale * 2 + 1e-9) / 2) * this.pt; // PowerPoint rounds scaled sizes down to 0.5 pt
        const font = this.font(rc.map((e) => kid(e, 'latin')?.a.typeface).find(Boolean)) ?? this.th.minor;
        const c = fill?.n === 'gradFill' ? this.fill(fill).stops[0]?.c : color(fill, this.ctx) ?? { hex: '000000', alpha: 1 };
        if (ra('cap') === 'all') text = text.toUpperCase();
        if (text.trim()) this.fonts.set(font, (this.fonts.get(font) ?? 0) + text.length);
        const u = ra('u'), base = +(ra('baseline') ?? 0);
        return keepPt({ text, size: r1(sz), font, weight: ['1', 'true'].includes(ra('b')) ? 700 : 400, italic: ['1', 'true'].includes(ra('i')), color: this.name(c),
          ...(u && u !== 'none' ? { underline: true } : {}), ...(base ? { baseline: base > 0 ? 'super' : 'sub' } : {}) }, +(ra('sz') ?? 1800) / 100);
      };
      for (const c of p.k) {
        if (c.n === 'r' || c.n === 'fld') runs.push(run(kid(c, 'rPr'), c.n === 'fld' && c.a.type === 'slidenum' ? String(this.num) : (kid(c, 't')?.t ?? '').replace(/_x000B_/g, '\n')));
        else if (c.n === 'br') runs.push(run(kid(c, 'rPr'), '\n'));
      }
      if (!runs.length) runs.push(run(kid(p, 'endParaRPr'), ''));
      const size = Math.max(...runs.map((x) => x.size));
      const sp = (n) => { const e = pk(n); return !e ? 0 : kid(e, 'spcPts') ? (+kid(e, 'spcPts').a.val / 100) * this.pt : (+kid(e, 'spcPct').a.val / 100000) * size * 1.2; };
      const ls = pk('lnSpc');
      const lineHeight = ls && kid(ls, 'spcPts') ? ((+kid(ls, 'spcPts').a.val / 100) * this.pt) / size : ((ls ? +kid(ls, 'spcPct').a.val / 100000 : 1) - lnRed) * 1.2;
      const para = { align: { ctr: 'center', r: 'right', just: 'justify', dist: 'justify' }[pa('algn')] ?? 'left' };
      const hasText = runs.some((x) => x.text.length); // PowerPoint bullets any non-empty paragraph, even a lone space
      if (bu && bu.n !== 'buNone' && hasText) {
        // PowerPoint draws the bullet in buFont at buSzPct of the first run's size (or buSzPts), on the text's baseline
        const bf = pc.map((e) => e.k.find((c) => c.n === 'buFont' || c.n === 'buFontTx')).find(Boolean);
        const bs = pc.map((e) => e.k.find((c) => ['buSzPct', 'buSzPts', 'buSzTx'].includes(c.n))).find(Boolean);
        const f = bf?.n === 'buFont' ? this.font(bf.a.typeface) ?? '' : '', sym = /wingdings|symbol/i.test(f);
        if (bu.n !== 'buBlip') {
          if (f && !sym) para.bulletFont = f;
          if (bs?.n === 'buSzPct') para.bulletSize = r1((runs[0].size * +bs.a.val) / 100000);
          else if (bs?.n === 'buSzPts') para.bulletSize = r1((+bs.a.val / 100) * scale * this.pt);
        }
        if (bu.n === 'buChar') { para.bullet = sym ? WINGDINGS[bu.a.char] ?? '•' : bu.a.char; lastNum = null; }
        else if (bu.n === 'buAutoNum') {
          count = lastNum === `${bu.a.type}/${lvl}` ? count + 1 : +(bu.a.startAt ?? 1);
          lastNum = `${bu.a.type}/${lvl}`;
          para.bullet = autonum(bu.a.type, count);
        } else if (bu.n === 'buBlip') {
          const rel = this.parts[origin].rels[kid(bu, 'blip')?.a['r:embed']]; // shortcut: the blip's rels are taken from the shape's own part
          // PowerPoint draws a picture bullet at about 2/3 of buSzPct x text size (measured against a PowerPoint PDF export)
          if (rel && !rel.ext && this.pkg.has(rel.target)) para.bulletImage = { src: this.copy(rel.target, 'assets'), size: r1((size * 2 * +(pk('buSzPct')?.a.val ?? 100000)) / 300000) };
        }
      }
      const marL = +(pa('marL') ?? 0), ind = +(pa('indent') ?? 0);
      Object.assign(para, { indent: this.px(marL), ...(ind ? { firstLine: this.px(ind) } : {}), spaceBefore: r1(sp('spcBef') + carry),
        lineHeight: Math.round(lineHeight * 1000) / 1000, runs });
      carry = sp('spcAft'); // folded into the next paragraph's spaceBefore
      // shortcut: anchorCtr centres the text block; treated as centered lines, exact only for single-line paragraphs
      if (['1', 'true'].includes(bp.anchorCtr) && para.align === 'left') para.align = 'center';
      paragraphs.push(para);
    }
    const plain = paragraphs.map((p) => p.runs.map((x) => x.text).join('')).join(' ').replace(/\s+/g, ' ').trim();
    if (!plain && !paragraphs.some((p) => p.bulletImage)) return;
    if (origin === 'slide' && ph && ['title', 'ctrTitle'].includes(ph.type)) this.title ??= plain;
    if (origin === 'slide') this.firstText ??= plain;
    let rotate = r.rot;
    if (r.fv) rotate = (rotate + 180) % 360; // PowerPoint turns text upside down on a vertical flip, never mirrors it
    const ins = [['lIns', 91440], ['tIns', 45720], ['rIns', 91440], ['bIns', 45720]].map(([k, d]) => this.px(+(bp[k] ?? d)));
    this.els.push({ id, ...box, ...(rotate ? { rotate: r1(rotate) } : {}), inset: ins,
      valign: { ctr: 'middle', b: 'bottom' }[bp.anchor] ?? 'top',
      paragraphs, override: 'imported', _role: ph?.type });
    // PowerPoint refits shrink-on-overflow text on open, in its own steps; a scale off those steps came from another tool
    if (fit?.n === 'normAutofit' && !FIT_STEPS.includes(scale)) this.refits.push(this.els.at(-1));
  }

  run() {
    const ids = kids(kid(this.pres, 'sldIdLst'), 'sldId');
    const presRels = this.pkg.rels('ppt/presentation.xml');
    const first = presRels[ids[0]?.a['r:id']]?.target;
    const th = this.theme(relOf(this.pkg.rels(relOf(this.pkg.rels(first), 'slideLayout')), 'slideMaster'));
    // color names: theme slots with readable names; pages use the name when a hex matches exactly
    const SLOT = [['bg', 'lt1'], ['ink', 'dk1'], ['bg2', 'lt2'], ['ink2', 'dk2'], ['accent', 'accent1'], ['accent2', 'accent2'], ['accent3', 'accent3'],
      ['accent4', 'accent4'], ['accent5', 'accent5'], ['accent6', 'accent6'], ['link', 'hlink'], ['linkVisited', 'folHlink']];
    this.colors = {};
    for (const [n, s] of SLOT) if (th.scheme[s]) this.colors[n] = '#' + th.scheme[s].toUpperCase();
    this.colors.muted = this.colors.ink2 ?? '#6B7280'; this.colors.line = this.colors.bg2 ?? '#E2E0DA';
    this.names = new Map();
    for (const [n, h] of Object.entries(this.colors)) if (!this.names.has(h)) this.names.set(h, n);
    this.th = th;
    const slides = ids.map((s, i) => ({ num: i + 1, ...this.slide(presRels[s.a['r:id']].target, i + 1) }));
    for (const f of this.convert) {
      try {
        execFileSync('soffice', ['--headless', '--convert-to', 'svg', '--outdir', path.dirname(f), f], { stdio: 'ignore' }); fs.rmSync(f);
        // LibreOffice centres the picture on an A4 page: crop the SVG to the picture's own bounding box
        const svg = f.replace(/\.\w+$/, '.svg'), src = fs.readFileSync(svg, 'utf8'), bb = src.match(/class="BoundingBox"[^>]*x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"/);
        if (bb) fs.writeFileSync(svg, src.replace(/<svg([^>]*?) width="[^"]*" height="[^"]*" viewBox="[^"]*"/, `<svg$1 width="${bb[3] / 100}mm" height="${bb[4] / 100}mm" viewBox="${bb.slice(1).join(' ')}"`));
      } catch { this.skipped.push(`${path.basename(f)}: needs LibreOffice to convert to SVG; left as is`); }
    }
    return { slides, th };
  }
}

// ---------- one PDF render (PowerPoint's own export when given, else LibreOffice): line pinning, and pictures of charts and SmartArt ----------
const has = (bin) => { try { execFileSync('which', [bin], { stdio: 'ignore' }); return true; } catch { return false; } };
const sq = (s) => s.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[\s\u00ad\u200b]/g, '').toLowerCase();
function loRender(imp, slides, pin) {
  const crops = imp.crops;
  imp.pictures = [];
  const ok = !imp.ref && (pin || crops.length) && has('soffice');
  const tmp = ok && fs.mkdtempSync(path.join(os.tmpdir(), 'prezzy-pin-'));
  let pdf = imp.ref ?? null;
  try {
    if (ok) {
      execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', tmp, imp.pptx], { stdio: 'ignore', timeout: 300000 });
      pdf = path.join(tmp, path.basename(imp.pptx).replace(/\.\w+$/, '.pdf'));
    }
  } catch { pdf = null; }
  const pages = slides.filter((s) => !s.hidden).map((s) => s.num); // LibreOffice leaves hidden slides out of the PDF
  for (const c of crops) {
    const page = pages.indexOf(c.num) + 1, { img } = c, out = path.join(imp.dir, img.src);
    try {
      if (!pdf || !page || !has('pdftoppm')) throw new Error();
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const k = 2; // 2x the stage, so the picture stays sharp
      execFileSync('pdftoppm', ['-png', '-singlefile', '-f', page, '-l', page, '-scale-to-x', imp.W * k, '-scale-to-y', imp.H * k,
        '-x', Math.round(img.x * k), '-y', Math.round(img.y * k), '-W', Math.round(img.w * k), '-H', Math.round(img.h * k), pdf, out.slice(0, -4)].map(String));
      imp.pictures.push(c.where);
    } catch {
      c.els.splice(c.els.indexOf(img), 1);
      imp.skipped.push(`${c.where} skipped (no fallback image in the file; a picture of it needs LibreOffice and poppler)`);
    }
  }
  try {
    if (!pin) return 'off';
    if (!pdf || !has('pdftotext')) return 'skipped: needs LibreOffice (soffice) and poppler (pdftotext)';
    return pinLines(pdf, slides, imp.W);
  } finally { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }
}
function pinLines(pdf, slides, W) {
  try {
    const html = execFileSync('pdftotext', ['-bbox-layout', pdf, '-'], { maxBuffer: 1 << 28 }).toString();
    const pages = html.split('<page ').slice(1).map((pg) => {
      const s = W / +pg.match(/width="([\d.]+)"/)[1];
      return [...pg.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)]
        .map((m) => ({ x0: m[1] * s, y0: m[2] * s, x1: m[3] * s, y1: m[4] * s, t: unent(m[5]), used: false }));
    });
    const shown = slides.filter((s) => !s.hidden); // LibreOffice leaves hidden slides out of the PDF
    if (pages.length !== shown.length) return `skipped: PDF has ${pages.length} pages for ${shown.length} visible slides`;
    let pinned = 0, total = 0;
    shown.forEach((s, i) => {
      for (const el of s.elements) {
        if (!el.paragraphs || el.rotate || !sq(el.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join(''))) continue; // nothing to pin
        total++;
        const lines = matchLines(el, pages[i]);
        if (lines) { el.lines = lines; pinned++; }
      }
    });
    return `${pinned} of ${total} text boxes pinned`;
  } catch (e) { return `skipped: ${e.message.split('\n')[0]}`; }
}
function matchLines(el, words) {
  const paras = el.paragraphs.map((p) => p.runs.map((r) => r.text).join(''));
  const target = sq(paras.join(''));
  for (const tol of [4, 20, 60]) {
    const inBox = words.filter((w) => !w.used && (w.x0 + w.x1) / 2 >= el.x - tol && (w.x0 + w.x1) / 2 <= el.x + el.w + tol
      && (w.y0 + w.y1) / 2 >= el.y - tol && (w.y0 + w.y1) / 2 <= el.y + el.h + tol);
    inBox.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
    const rows = []; // words on one baseline make one line
    for (const w of inBox) {
      const row = rows.find((r) => Math.abs((r.y0 + r.y1) / 2 - (w.y0 + w.y1) / 2) < Math.max(w.y1 - w.y0, r.y1 - r.y0) / 2); // a raised superscript stays on its line
      row ? row.ws.push(w) : rows.push({ y0: w.y0, y1: w.y1, ws: [w] });
    }
    let rem = target;
    const picked = [];
    for (const row of rows.sort((a, b) => a.y0 - b.y0)) {
      row.ws.sort((a, b) => a.x0 - b.x0);
      const lt = sq(row.ws.map((w) => w.t).join(''));
      const skip = [0, 1, 2, 3].find((k) => lt.length > k && rem.startsWith(lt.slice(k))); // bullets and numbers lead some lines
      if (skip === undefined) continue;
      rem = rem.slice(lt.length - skip); picked.push([row, lt.length - skip, skip]);
      if (!rem) break;
    }
    if (rem || !picked.length) continue;
    // claim only the words this text matched: a skipped lead-in can be another box's text on the same baseline
    picked.forEach(([row, , skip]) => { let n = 0; row.ws.forEach((w) => { n += sq(w.t).length; if (n > skip) w.used = true; }); });
    // split each paragraph's own text across the claimed lines by counting non-space characters
    let q = 0, need = picked[0][1];
    return paras.map((t) => {
      const out = [];
      let buf = '', atBreak = true; // a hard break ends a line; one at a line start is an empty line, which has no words in the PDF
      for (const ch of t) {
        if (ch === '\n') {
          if (buf.trim()) { out.push(buf.trim()); need = picked[++q]?.[1] ?? Infinity; } else if (atBreak) out.push('');
          buf = ''; atBreak = true; continue;
        }
        buf += ch;
        if (/[\s\u00ad\u200b]/.test(ch)) continue;
        atBreak = false;
        need -= sq(ch).length;
        if (need <= 0) { out.push(buf.trim()); buf = ''; need = picked[++q]?.[1] ?? Infinity; }
      }
      if (buf.trim()) out.push(buf.trim());
      else if (atBreak && t.endsWith('\n')) out.push('');
      return out;
    });
  }
  return null;
}

// ---------- output ----------
const fcFonts = () => { try { return new Set(execFileSync('fc-list', [':', 'family']).toString().toLowerCase().split(/[\n,]/).map((f) => f.trim())); } catch { return null; } };
// an installed family's regular, bold and italic files: fontconfig first, then the macOS and Windows font folders
function fontFiles(family) {
  const want = family.toLowerCase(), out = {};
  for (const [w, q] of [['400', 'regular:roman'], ['700', 'bold:roman'], ['400i', 'regular:italic'], ['700i', 'bold:italic']]) {
    try {
      const [fam, slant, file] = execFileSync('fc-match', ['-f', '%{family}|%{slant}|%{file}', `${family}:${q}`]).toString().split('|');
      if (fam.toLowerCase().split(',').includes(want) && (+slant > 0) === w.endsWith('i') && /\.(ttf|otf)$/i.test(file)) out[w] = file;
    } catch { break; }
  }
  const key = want.replace(/[^a-z0-9]/g, '');
  const dirs = [path.join(os.homedir(), 'Library', 'Fonts'), '/Library/Fonts', process.env.WINDIR && path.join(process.env.WINDIR, 'Fonts'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Windows', 'Fonts')].filter(Boolean);
  // shortcut: .ttc collections are skipped (browsers can't load them); split one with a font tool if a deck needs it
  if (!out[400]) for (const d of dirs) for (const f of fs.existsSync(d) ? fs.readdirSync(d) : []) {
    const m = f.toLowerCase().match(/^(.*)\.(ttf|otf)$/), name = m?.[1].replace(/[^a-z0-9]/g, '');
    if (!name?.startsWith(key)) continue;
    const style = name.slice(key.length); // Arial: arial.ttf, arialbd.ttf; Avenir: AvenirNextLTPro-Regular.ttf, -Bold.ttf
    const w = { '': '400', regular: '400', roman: '400', book: '400', bold: '700', bd: '700', italic: '400i', i: '400i', bolditalic: '700i', bi: '700i' }[style];
    if (w) out[w] ??= path.join(d, f);
  }
  const order = ['400', '700', '400i', '700i']; // a face that repeats an earlier file is a substitute, not the real face
  order.forEach((w, i) => { if (order.slice(0, i).some((k) => out[w] && out[k] === out[w])) delete out[w]; });
  return out[400] ? out : null;
}
function mode(values) {
  const c = new Map();
  for (const [v, n] of values) c.set(v, (c.get(v) ?? 0) + n);
  return [...c].sort((a, b) => b[1] - a[1])[0]?.[0];
}
function dump(file, obj) {
  const doc = new YAML.Document(obj);
  YAML.visit(doc, { Seq(_, n) { if (n.items.every((i) => YAML.isScalar(i) || (YAML.isSeq(i) && i.items.every(YAML.isScalar)))) n.flow = true; },
    Pair(_, p) { if (p.key?.value === 'runs' || p.key?.value === 'stroke' || p.key?.value === 'film') YAML.visit(p.value, { Map(_, m) { m.flow = true; } }); } });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, doc.toString({ lineWidth: 0 }));
}

export async function importPptx(pptxPath, deckDir, { pin = true, pdf } = {}) {
  const imp = new Importer(pptxPath, deckDir);
  imp.pptx = path.resolve(pptxPath);
  if (pdf && !fs.existsSync(pdf)) throw new Error(`${pdf}: no such PDF`);
  imp.ref = pdf && path.resolve(pdf);
  fs.mkdirSync(path.join(deckDir, 'pages'), { recursive: true });
  const { slides, th } = imp.run();
  await imp.refitText();
  await imp.growTables();
  const pinNote = loRender(imp, slides, pin);
  // text roles from the most common sizes, weighted by characters
  const runsOf = (pred) => slides.flatMap((s) => s.elements.filter((e) => e.paragraphs && pred(e._role)))
    .flatMap((e) => e.paragraphs.flatMap((p) => p.runs)).filter((r) => r.text.trim()).map((r) => [r.size, r.text.length]);
  const titleSize = mode(runsOf((t) => t === 'title' || t === 'ctrTitle')) ?? 64;
  const all = runsOf(() => true), body = mode(runsOf((t) => t !== 'title' && t !== 'ctrTitle')) ?? 32;
  const sizes = [...new Set(all.map(([s]) => s))].sort((a, b) => a - b);
  const below = mode(all.filter(([s]) => s < body)) ?? Math.round(body * 0.75), mid = mode(all.filter(([s]) => s > body && s < titleSize)) ?? Math.round((body + titleSize) / 2);
  const fonts = { heading: { family: th.major ?? th.minor }, ...(th.minor !== th.major ? { body: { family: th.minor } } : {}) };
  const bf = fonts.body ? 'body' : 'heading';
  const embedded = [], notFound = [];
  for (const f of Object.values(fonts)) {
    const found = f.family && fontFiles(f.family);
    if (!found) { notFound.push(f.family); continue; }
    f.files = {};
    for (const [w, file] of Object.entries(found)) {
      fs.mkdirSync(path.join(deckDir, 'assets', 'fonts'), { recursive: true });
      fs.copyFileSync(file, path.join(deckDir, 'assets', 'fonts', path.basename(file)));
      f.files[w] = `assets/fonts/${path.basename(file)}`;
    }
    embedded.push(f.family);
  }
  const role = (font, size, weight, lineHeight, color, extra = {}) => ({ font, size, weight, lineHeight, color, ...extra });
  dump(path.join(deckDir, 'theme.yaml'), {
    stage: { width: imp.W, height: imp.H },
    // font files can't be extracted from a PPTX: files are copied from this machine's installed fonts when found
    fonts,
    colors: imp.colors,
    text: {
      title: role('heading', titleSize, 600, 1.2, 'ink', { maxLines: 2 }),
      eyebrow: role(bf, below, 600, 1.2, 'accent', { maxLines: 1, upper: true }),
      heading: role('heading', mid, 600, 1.2, 'ink', { maxLines: 2 }),
      body: role(bf, body, 400, 1.2, 'ink'),
      label: role(bf, below, 400, 1.2, 'muted'),
      number: role('heading', sizes.at(-1) ?? 120, 600, 1, 'accent', { maxLines: 1 }),
      footnote: role(bf, sizes[0] ?? 18, 400, 1.2, 'muted'),
    },
    grid: { columns: 12, rows: 8, margin: { x: 120, y: 96 }, gutter: 24 },
  });
  const pad = String(slides.length).length < 2 ? 2 : String(slides.length).length;
  const storyline = [];
  for (const s of slides) {
    const page = `${String(s.num).padStart(pad, '0')}-${slugify(s.title)}`;
    s.elements.forEach((e) => delete e._role);
    dump(path.join(deckDir, 'pages', `${page}.yaml`), { layout: 'free', elements: s.elements });
    storyline.push({ page, takeaway: s.title, ...(s.hidden ? { hidden: true } : {}) });
  }
  dump(path.join(deckDir, 'deck.yaml'), { title: slides[0]?.title ?? path.basename(pptxPath, '.pptx'), storyline,
    settings: { transitions: 'none', pageNumbers: true } });
  const installed = fcFonts();
  const families = [...imp.fonts.keys()];
  return {
    slides: slides.length, hidden: slides.filter((s) => s.hidden).map((s) => s.num), fonts: families, embedded, notFound, ref: !!imp.ref,
    missingFonts: installed ? families.filter((f) => !installed.has(f.toLowerCase())) : null,
    pin: pinNote, pictures: imp.pictures, skipped: imp.skipped, dropped: imp.dropped, effects: imp.effects,
  };
}

export async function cli(args) {
  const pin = !args.includes('--no-pin'), i = args.indexOf('--pdf');
  const pdf = i >= 0 ? args[i + 1] : undefined;
  const [file, dir] = args.filter((a, j) => !a.startsWith('--') && (i < 0 || j !== i + 1));
  if (!file || !dir || (i >= 0 && !pdf)) { console.error('usage: prezzy import-pptx <file.pptx> <deckDir> [--pdf <PowerPoint export.pdf>] [--no-pin]'); process.exitCode = 1; return; }
  const r = await importPptx(file, dir, { pin, pdf });
  const out = [`Imported ${r.slides} slides into ${dir}`];
  if (r.hidden.length) out.push(`Hidden slides (kept, marked hidden: true): ${r.hidden.join(', ')}`);
  out.push(`Fonts used: ${r.fonts.join(', ') || 'none'}`);
  if (r.embedded.length) out.push(`Embedded from this machine's installed fonts (confirm the font license allows embedding): ${r.embedded.join(', ')}`);
  for (const f of r.fonts.filter((x) => !r.embedded.includes(x))) out.push(r.notFound.includes(f) || r.missingFonts?.includes(f)
    ? `Font ${f} is not installed here and not embedded; the deck will show a fallback font until you add its files`
    : `Font ${f} is not embedded (the theme holds two families); machines without it show a fallback font`);
  if (r.missingFonts?.length) out.push(`Not installed here (LibreOffice substitutes them, so pinned line breaks may drift): ${r.missingFonts.join(', ')}`);
  out.push(`Line pinning: ${r.pin}`);
  if (r.dropped) out.push(`Dropped ${r.dropped} hidden or off-canvas shapes`);
  if (r.effects) out.push(`Shadows, glows and other effects not imported on ${r.effects} shapes`);
  for (const s of r.pictures) out.push(`Came in as a picture (cropped from the ${r.ref ? 'PowerPoint PDF' : 'LibreOffice render'}): ${s}`);
  for (const s of r.skipped) out.push(`Skipped: ${s}`);
  console.log(out.join('\n'));
}

if (import.meta.url === `file://${process.argv[1]}`) cli(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exitCode = 1; });
