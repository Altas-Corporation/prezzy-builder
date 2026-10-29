// Film engine: film.yaml -> one self-contained HTML page whose render(t) draws frame t on a canvas,
// then Playwright frame capture -> MP4 (or a contact sheet, or a preview page with a scrub bar).
//
// The one rule: render(t) is a pure function of t in seconds. All layout (dot grids, bar rects, line points)
// is computed here in Node with d3 before frame 0. Nothing inside render may read the clock, schedule work,
// or use CSS/d3 transitions. Motion comes only from seg() and hold().
//
// Escape hatch: a scene with `module: scenes/x.js` exports `draw(ctx, t, api)` (t is scene-local seconds)
// and optionally `setup(api)`, called once after fonts and images load. `api` is:
//   width, height            film frame size in px
//   duration                 the scene's duration in seconds
//   scene, sceneIndex        the scene's id and its 0-based index in the film
//   filmTime                 seconds from film start for the frame being drawn (m.start + t)
//   scenes                   every scene's { id, start, end } in film seconds
//   data                     files named in the film's `data:` list, by file name: a CSV as rows of strings, JSON parsed, else text
//   seg(t, a, b, ease?)      0 before a, 1 after b, eased in between (default ease: sine in-out)
//   hold(t, a, b, c, d)      rises over a..b, holds, falls over c..d
//   ease                     { sine, cubic, linear } easing functions on 0..1
//   rng()                    seeded random in [0, 1) (mulberry32 of the film seed and the scene index)
//   colors                   theme color name -> hex
//   roles                    theme text roles
//   text(ctx, str, role, x, y, { align, color })   draws one line in a theme role, top-left anchored at x, y
// draw() runs under the scene camera and is faded with the scene, like items, except at an edge shared with a
// neighboring scene on the same module file: there the drawing continues with no fade. Keep it pure in t too.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync, rmSync, mkdtempSync, copyFileSync } from "node:fs";
import { join, dirname, resolve, basename, extname, relative } from "node:path";
import { tmpdir, cpus } from "node:os";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import YAML from "yaml";
import * as d3 from "d3";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const FADE = 0.5; // seconds for every item fade in or out
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf" };
const dataUrl = (file) => `data:${MIME[extname(file).toLowerCase()] || "application/octet-stream"};base64,${readFileSync(file).toString("base64")}`;

// ---------- timeline and layout, computed once in Node ----------

export function loadFilm(filmDir, { width, height, theme, deckDir }) {
  const film = YAML.parse(readFileSync(join(filmDir, "film.yaml"), "utf8"));
  const fail = (msg) => { throw new Error(`${join(filmDir, "film.yaml")}: ${msg}`); };
  if (!Array.isArray(film.scenes) || !film.scenes.length) fail("needs at least one scene");
  const colors = theme.colors || {};
  const col = (name, fallback) => { const c = name ?? fallback; if (c && !colors[c] && !/^#/.test(c)) fail(`unknown color "${c}"`); return colors[c] || c; };
  const roleOf = (r) => { if (!theme.text?.[r]) fail(`unknown text role "${r}"`); return r; };

  let t = 0;
  const scenes = film.scenes.map((s, i) => {
    if (!(s.duration > 0)) fail(`scene ${s.id || i} needs a duration`);
    const sc = { id: s.id || `scene${i + 1}`, start: t, end: t + s.duration, hold: s.hold !== false, raw: s };
    t = sc.end;
    return sc;
  });
  const duration = t;
  const holds = scenes.slice(0, -1).filter((s) => s.hold).map((s) => +s.end.toFixed(4));

  const items = [];
  scenes.forEach((sc, si) => {
    const next = scenes[si + 1];
    for (const it of sc.raw.items || []) {
      if (!it.type) fail(`item ${it.id} needs a type`);
      // an unquoted comma in flow YAML silently splits text into a stray key: catch it here
      for (const k of Object.keys(it)) if (!ITEM_KEYS.has(k)) fail(`item ${it.id ?? it.type}: unknown field "${k}"${it.text != null ? ' (quote text that contains a comma)' : ''}`);
      const t0 = sc.start + (it.in ?? 0);
      // visible until `out`; else until this scene ends; kept items and the last scene's items never end
      const tOut = it.out != null ? sc.start + it.out : it.keep || !next ? 1e9 : sc.end;
      const o = { id: it.id, type: it.type, t0, tOut, dur: it.dur ?? FADE, fixed: !!it.fixed };
      items.push(Object.assign(o, layoutItem(it, { col, roleOf, fail, filmDir, width, height })));
    }
  });

  const camera = scenes.flatMap((sc) => (sc.raw.camera || []).map((m) => ({ t0: sc.start + m.at, t1: sc.start + m.at + (m.dur ?? 1.5), to: m.to })));
  // data files are read here, at build time, because a module runs in a page that cannot read files
  const data = Object.fromEntries([].concat(film.data ?? []).map((rel) => {
    const p = join(filmDir, rel);
    if (!existsSync(p)) fail(`data file ${rel} not found`);
    const txt = readFileSync(p, "utf8"), ext = extname(p).toLowerCase();
    return [basename(p), ext === ".csv" ? d3.csvParse(txt) : ext === ".json" ? JSON.parse(txt) : txt];
  }));
  const modules = scenes.filter((sc) => sc.raw.module).map((sc) => {
    const file = join(filmDir, sc.raw.module);
    if (!existsSync(file)) fail(`module ${sc.raw.module} not found`);
    const i = scenes.indexOf(sc), same = (o) => o?.raw.module && join(filmDir, o.raw.module) === file;
    // consecutive scenes on one module file are one continuous drawing: no fade between them
    return { index: i, id: sc.id, start: sc.start, end: sc.end, duration: sc.end - sc.start, src: readFileSync(file, "utf8"), last: sc === scenes.at(-1), joinPrev: same(scenes[i - 1]), joinNext: same(scenes[i + 1]) };
  });

  return {
    width, height, duration, holds, fps: film.fps ?? 60, seed: film.seed ?? 1,
    bg: col(film.background, "bg"),
    scenes: scenes.map(({ id, start, end }) => ({ id, start, end })),
    items, camera, modules, data, colors, roles: theme.text,
    fonts: fontFaces(theme, deckDir),
  };
}

const ITEM_KEYS = new Set('id type in out dur keep fixed text role at align color width from to format area fill radius opacity stroke src fit n total start r values labels highlight highlightColor max min geo projection only fit d strokeWidth'.split(' '));

function layoutItem(it, { col, roleOf, fail, filmDir, width, height }) {
  const need = (k) => { if (it[k] == null) fail(`${it.type} item ${it.id} needs \`${k}\``); return it[k]; };
  switch (it.type) {
    case "text":
      return { text: String(need("text")), role: roleOf(it.role || "body"), at: need("at"), align: it.align || "left", color: it.color && col(it.color), width: it.width };
    case "counter":
      return { from: it.from ?? 0, to: need("to"), format: it.format || ",", role: roleOf(it.role || "number"), at: need("at"), align: it.align || "left", color: it.color && col(it.color) };
    case "path":
      if (!it.fill && !it.stroke) fail(`path item ${it.id} needs \`fill\` or \`stroke\``);
      return { d: need("d"), fill: it.fill && col(it.fill), stroke: it.stroke && col(it.stroke), strokeWidth: it.strokeWidth ?? 2, opacity: it.opacity ?? 1 };
    case "rect": {
      const [x, y, w, h] = need("area");
      // a stroke with no fill draws a border only
      return { x, y, w, h, fill: it.stroke && !it.fill ? null : col(it.fill, "line"), stroke: it.stroke && col(it.stroke), strokeWidth: it.strokeWidth ?? 2, radius: it.radius || 0, opacity: it.opacity ?? 1 };
    }
    case "line":
      return { from: need("from"), to: need("to"), color: col(it.color, "ink"), stroke: it.stroke || 2 };
    case "image": {
      const file = join(filmDir, need("src"));
      if (!existsSync(file)) fail(`image ${it.src} not found`);
      return { src: dataUrl(file), area: need("area"), fit: it.fit || "cover" };
    }
    case "dots": {
      // a square grid sized for `total` dots; this item fills slots start..start+n-1, so a second dots item can recolor a run
      const [x, y, w, h] = need("area");
      const n = need("n"), total = it.total ?? n, start = it.start ?? 0;
      let best = { cell: 0 };
      for (let cols = 1; cols <= total; cols++) {
        const rows = Math.ceil(total / cols), cell = Math.min(w / cols, h / rows);
        if (cell > best.cell) best = { cell, cols, rows };
      }
      const { cell, cols, rows } = best;
      const ox = x + (w - cols * cell) / 2, oy = y + (h - rows * cell) / 2;
      const pts = d3.range(start, start + n).map((i) => [ox + (i % cols + 0.5) * cell, oy + (Math.floor(i / cols) + 0.5) * cell]);
      return { pts, r: it.r ?? cell * 0.36, color: col(it.color, "muted") };
    }
    case "bar": {
      const [x, y, w, h] = need("area");
      const values = need("values"), labels = it.labels || [];
      const band = d3.scaleBand().domain(d3.range(values.length)).range([x, x + w]).padding(0.25);
      const labelH = labels.length ? 40 : 0, valueH = it.format ? 40 : 0;
      const ys = d3.scaleLinear().domain([0, it.max ?? d3.max(values)]).range([y + h - labelH, y + valueH]);
      const hi = new Set((it.highlight || []).map((k) => (typeof k === "number" ? k : labels.indexOf(k))));
      return {
        base: ys(0), labelY: y + h - labelH + 10, format: it.format, role: "label",
        bars: values.map((v, i) => ({ x: band(i), w: band.bandwidth(), top: ys(v), v, label: labels[i] != null ? String(labels[i]) : null, color: hi.has(i) ? col(it.highlightColor, "accent") : col(it.color, "muted") })),
      };
    }
    case "line-chart": {
      const [x, y, w, h] = need("area");
      const values = need("values"), labels = it.labels || [];
      const labelH = labels.length ? 40 : 0;
      const xs = d3.scalePoint().domain(d3.range(values.length)).range([x, x + w]).padding(0.05);
      const ys = d3.scaleLinear().domain([it.min ?? 0, it.max ?? d3.max(values)]).range([y + h - labelH, y]);
      return { pts: values.map((v, i) => [xs(i), ys(v)]), labels: labels.map(String), labelY: y + h - labelH + 10, color: col(it.color, "accent"), stroke: it.stroke || 4, base: ys(it.min ?? 0) };
    }
    case "map": {
      // all projection and path math happens here; the page only fills and strokes the baked SVG path strings
      const [x, y, w, h] = need("area"), geo = need("geo");
      const fc = loadGeo(geo, filmDir, (m) => fail(`map ${it.id}: ${m}`));
      const names = (f) => [f.properties?.name, f.id].filter((v) => v != null).map(String);
      const keys = new Set([...(it.only || []), ...Object.keys(it.highlight || {})].map(String));
      for (const k of keys) if (!fc.features.some((f) => names(f).includes(k))) fail(`map ${it.id}: no region named "${k}" in ${geo}`);
      const only = it.only && new Set(it.only.map(String));
      const feats = fc.features.filter((f) => !only || names(f).some((n) => only.has(n)));
      const pname = it.projection || (String(it.fit ?? geo).startsWith("us-") ? "albersUsa" : "equalEarth");
      const make = d3["geo" + pname[0].toUpperCase() + pname.slice(1)];
      if (typeof make !== "function") fail(`map ${it.id}: unknown projection "${pname}"`);
      // `fit` sets the projection from another geo's extent, so maps that share `area` and `fit` line up exactly
      const proj = make().fitExtent([[x, y], [x + w, y + h]], it.fit ? loadGeo(it.fit, filmDir, (m) => fail(`map ${it.id}: fit: ${m}`)) : { type: "FeatureCollection", features: feats });
      const path = d3.geoPath(proj).digits(1);
      const hi = Object.entries(it.highlight || {}).map(([k, c]) => [String(k), col(c)]);
      const fill = col(it.fill, "line");
      return {
        stroke: col(it.stroke, "bg"), strokeWidth: it.strokeWidth ?? 0.75, r: it.r ?? 6,
        // lines draw as strokes in their fill color; points draw as dots of radius `r`
        regions: feats.map((f) => {
          const g = f.geometry?.type, color = hi.find(([k]) => names(f).includes(k))?.[1] ?? fill;
          if (/Point/.test(g)) return { pts: (g === "Point" ? [f.geometry.coordinates] : f.geometry.coordinates).map(proj).filter(Boolean), fill: color };
          return { d: path(f), fill: color, line: /LineString/.test(g) };
        }).filter((r) => r.d || r.pts?.length),
      };
    }
    default:
      return fail(`unknown item type "${it.type}"`);
  }
}

function loadGeo(geo, filmDir, fail) {
  const builtIn = { "us-states": ["us-atlas/states-10m.json", "states"], "us-counties": ["us-atlas/counties-10m.json", "counties"], world: ["world-atlas/countries-50m.json", "countries"] }[geo];
  const file = builtIn ? require.resolve(builtIn[0]) : join(filmDir, geo);
  if (!existsSync(file)) fail(`geo file ${geo} not found`);
  const data = JSON.parse(readFileSync(file, "utf8"));
  const fc = data.type === "Topology" ? feature(data, data.objects[builtIn?.[1] ?? Object.keys(data.objects)[0]]) : data;
  // d3 wants clockwise outer rings; RFC 7946 files wind the other way and would fill the whole globe
  if (!builtIn) for (const f of fc.features) if (/Polygon/.test(f.geometry?.type) && d3.geoArea(f) > 2 * Math.PI) (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).forEach((p) => p.forEach((r) => r.reverse()));
  return fc;
}

function fontFaces(theme, deckDir) {
  const out = [];
  for (const [key, f] of Object.entries(theme.fonts || {})) {
    for (const [weight, rel] of Object.entries(f.files || {})) {
      let file = deckDir && rel ? resolve(deckDir, rel) : null;
      if (!file || !existsSync(file)) {
        // fall back to the bundled @fontsource copy of the same family, when there is one
        try { file = require.resolve(`@fontsource/${f.family.toLowerCase().replace(/ /g, "-")}/files/${f.family.toLowerCase().replace(/ /g, "-")}-latin-${weight}-normal.woff2`); }
        catch { throw new Error(`font file ${rel} for ${f.family} ${weight} not found`); }
      }
      out.push({ key, family: f.family, weight: String(parseInt(weight)), style: /i$/.test(weight) ? "italic" : "normal", src: dataUrl(file) });
    }
  }
  return out;
}

// ---------- the page: runtime drawing code, inlined as a string ----------

const RUNTIME = String.raw`
const F = window.FILM, W = F.width, H = F.height, FADE = ${FADE};
const cv = document.getElementById("stage"), ctx = cv.getContext("2d");
cv.width = W; cv.height = H;
const clamp = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const ease = { linear: (p) => p, sine: (p) => -(Math.cos(Math.PI * p) - 1) / 2, cubic: (p) => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2 };
const seg = (t, a, b, e = ease.sine) => b <= a ? (t >= a ? 1 : 0) : e(clamp((t - a) / (b - a)));
const hold = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fam = Object.fromEntries(F.fonts.map((f) => [f.key, f.family]));
const role = (r) => F.roles[r];
const fontOf = (R) => R.weight + " " + R.size + "px '" + (fam[R.font] || R.font) + "'";
const colorOf = (c) => F.colors[c] || c;
function textLine(str, r, x, y, o = {}, c = ctx) {
  const R = role(r);
  c.font = fontOf(R); c.fillStyle = colorOf(o.color || R.color); c.textAlign = o.align || "left"; c.textBaseline = "alphabetic";
  // top-anchored: put the baseline where a CSS line box of this role would
  const lh = R.size * (R.lineHeight || 1.2);
  c.fillText(R.upper ? str.toUpperCase() : str, x, y + (lh - R.size) / 2 + R.size * 0.8);
  return lh;
}
function wrap(str, r, width) {
  if (!width) return [str];
  const R = role(r); ctx.font = fontOf(R);
  const lines = []; let cur = "";
  for (const w of str.split(/\s+/)) { const next = cur ? cur + " " + w : w; if (cur && ctx.measureText(next).width > width) { lines.push(cur); cur = w; } else cur = next; }
  return lines.concat(cur);
}
// item fade-in; items at t0 = 0 are on screen at frame 0, so a film page never lands empty
const fadeIn = (it, t) => seg(t, it.t0, it.t0 + (it.t0 > 0 ? FADE : 0));
// item opacity: fade in from t0, fade out from tOut
const alphaOf = (it, t) => fadeIn(it, t) * (1 - seg(t, it.tOut, it.tOut + FADE));
function cameraAt(t) {
  let c = [W / 2, H / 2, 1];
  for (const m of F.camera) {
    if (t < m.t0) break; // a move with dur 0 at 0 sets the opening frame
    const p = seg(t, m.t0, m.t1);
    const [x1, y1, s1] = m.to;
    // scale moves geometrically so the zoom speed feels even; center moves with the same ease
    c = [c[0] + (x1 - c[0]) * p, c[1] + (y1 - c[1]) * p, c[2] * Math.pow(s1 / c[2], p)];
  }
  return c;
}
const DRAW = {
  text(it, t, a) {
    const lift = it.fixed || it.role === "title" ? 0 : 12 * (1 - fadeIn(it, t)); // titles and captions never rise
    let y = it.at[1] + lift;
    for (const line of it.lines) y += textLine(line, it.role, it.at[0], y, { align: it.align, color: it.color });
  },
  counter(it, t) {
    const v = it.from + (it.to - it.from) * seg(t, it.t0, it.t0 + it.dur, ease.cubic);
    textLine(it.fmt(v), it.role, it.at[0], it.at[1], { align: it.align, color: it.color });
  },
  rect(it) {
    ctx.globalAlpha *= it.opacity;
    ctx.beginPath(); ctx.roundRect(it.x, it.y, it.w, it.h, it.radius);
    if (it.fill) { ctx.fillStyle = it.fill; ctx.fill(); }
    if (it.stroke) { ctx.strokeStyle = it.stroke; ctx.lineWidth = it.strokeWidth; ctx.stroke(); }
  },
  path(it) {
    const p = new Path2D(it.d);
    ctx.globalAlpha *= it.opacity;
    if (it.fill) { ctx.fillStyle = it.fill; ctx.fill(p); }
    if (it.stroke) { ctx.strokeStyle = it.stroke; ctx.lineWidth = it.strokeWidth; ctx.lineJoin = "round"; ctx.stroke(p); }
  },
  line(it, t) {
    const p = seg(t, it.t0, it.t0 + it.dur);
    ctx.strokeStyle = it.color; ctx.lineWidth = it.stroke; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(...it.from); ctx.lineTo(it.from[0] + (it.to[0] - it.from[0]) * p, it.from[1] + (it.to[1] - it.from[1]) * p); ctx.stroke();
  },
  image(it) { const [x, y, w, h] = it.area; ctx.drawImage(it.img, ...it.srcRect, x + it.dst[0], y + it.dst[1], it.dst[2], it.dst[3]); },
  dots(it, t, a) {
    ctx.fillStyle = it.color;
    const n = it.pts.length, step = it.dur / n;
    for (let i = 0; i < n; i++) {
      const p = seg(t, it.t0 + i * step, it.t0 + i * step + 0.3, ease.linear);
      if (p <= 0) break;
      ctx.globalAlpha = a * p;
      ctx.beginPath(); ctx.arc(it.pts[i][0], it.pts[i][1], it.r, 0, Math.PI * 2); ctx.fill();
    }
  },
  bar(it, t, a) {
    const n = it.bars.length;
    it.bars.forEach((b, i) => {
      if (b.v == null) return; // an empty slot keeps the axis even, so two items can share one axis
      const s = it.t0 + it.dur * 0.4 * i / n, p = seg(t, s, s + it.dur * 0.6, ease.cubic);
      ctx.globalAlpha = a; ctx.fillStyle = b.color;
      if (p > 0) ctx.fillRect(b.x, it.base - (it.base - b.top) * p, b.w, (it.base - b.top) * p);
      if (b.label) textLine(b.label, it.role, b.x + b.w / 2, it.labelY, { align: "center" });
      if (it.fmt) { ctx.globalAlpha = a * seg(t, s + it.dur * 0.5, s + it.dur * 0.6 + FADE); textLine(it.fmt(b.v), it.role, b.x + b.w / 2, b.top - 36, { align: "center" }); }
    });
  },
  map(it, t, a) {
    ctx.globalAlpha = a * seg(t, it.t0, it.t0 + it.dur);
    const k = ctx.getTransform().a; // camera scale: borders, lines, and dots keep their size on screen as the camera zooms
    ctx.lineWidth = it.strokeWidth / k; ctx.lineJoin = ctx.lineCap = "round";
    for (const r of it.regions) {
      if (r.pts) for (const [x, y] of r.pts) { ctx.beginPath(); ctx.arc(x, y, it.r / k, 0, Math.PI * 2); ctx.fillStyle = r.fill; ctx.fill(); ctx.strokeStyle = it.stroke; ctx.stroke(); }
      else if (r.line) { ctx.strokeStyle = r.fill; ctx.stroke(r.p); }
      else { ctx.fillStyle = r.fill; ctx.fill(r.p); ctx.strokeStyle = it.stroke; ctx.stroke(r.p); }
    }
  },
  "line-chart"(it, t) {
    const pts = it.pts, k = seg(t, it.t0, it.t0 + it.dur, ease.linear) * (pts.length - 1);
    const i = Math.min(Math.floor(k), pts.length - 2), f = k - i;
    const head = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
    ctx.strokeStyle = it.color; ctx.lineWidth = it.stroke; ctx.lineJoin = ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(...pts[0]); for (let j = 1; j <= i; j++) ctx.lineTo(...pts[j]); ctx.lineTo(...head); ctx.stroke();
    ctx.fillStyle = it.color; ctx.beginPath(); ctx.arc(head[0], head[1], it.stroke * 1.6, 0, Math.PI * 2); ctx.fill();
    it.labels.forEach((l, j) => textLine(l, "label", pts[j][0], it.labelY, { align: "center" }));
  },
};
const scenes = [];
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.fillStyle = F.bg; ctx.fillRect(0, 0, W, H);
  const [cx, cy, s] = cameraAt(t);
  ctx.setTransform(s, 0, 0, s, W / 2 - cx * s, H / 2 - cy * s);
  for (const m of F.modules) {
    // like items: full opacity at frame 0; a joined edge hands over in one frame instead of fading
    const a = (m.joinPrev || m.start === 0 ? +(t >= m.start) : seg(t, m.start, m.start + FADE)) * (m.last ? 1 : m.joinNext ? +(t < m.end) : 1 - seg(t, m.end, m.end + FADE));
    if (a <= 0 || !m.draw) continue;
    const lt = Math.min(t - m.start, m.duration);
    m.api.filmTime = m.start + lt;
    ctx.save(); ctx.globalAlpha = a; m.draw(ctx, lt, m.api); ctx.restore();
  }
  for (const it of F.items) {
    const a = alphaOf(it, t);
    if (a <= 0) continue;
    ctx.save(); ctx.globalAlpha = a;
    if (it.fixed) ctx.setTransform(1, 0, 0, 1, 0, 0); // fixed items, such as captions, ignore the camera
    DRAW[it.type](it, t, a); ctx.restore();
  }
}
// one-time setup: fonts, images, wrapping, number formats, modules. Never runs inside render.
async function setup() {
  for (const f of F.fonts) { const ff = new FontFace(f.family, "url(" + f.src + ")", { weight: f.weight, style: f.style }); await ff.load(); document.fonts.add(ff); }
  for (const it of F.items) {
    if (it.type === "map") for (const r of it.regions) if (r.d) r.p = new Path2D(r.d);
    if (it.type === "text") it.lines = it.text.split("\n").flatMap((l) => wrap(l, it.role, it.width));
    if (it.type === "counter" || (it.type === "bar" && it.format)) {
      const f = d3.format(it.format), whole = Number.isInteger(it.to ?? 0) && Number.isInteger(it.from ?? 0) && !/[.%]/.test(it.format);
      it.fmt = (v) => f(whole ? Math.round(v) : v);
    }
    if (it.type === "image") {
      it.img = new Image(); it.img.src = it.src; await it.img.decode();
      const [, , w, h] = it.area, iw = it.img.naturalWidth, ih = it.img.naturalHeight;
      const s = (it.fit === "contain" ? Math.min : Math.max)(w / iw, h / ih);
      if (it.fit === "contain") { it.srcRect = [0, 0, iw, ih]; it.dst = [(w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s]; }
      else { const sw = w / s, sh = h / s; it.srcRect = [(iw - sw) / 2, (ih - sh) / 2, sw, sh]; it.dst = [0, 0, w, h]; }
    }
  }
  for (const m of F.modules) {
    const mod = await import("data:text/javascript;base64," + btoa(unescape(encodeURIComponent(m.src))));
    const text = (c, str, r, x, y, o = {}) => textLine(str, r, x, y, o, c); // c may be an offscreen canvas the module draws on
    m.api = { width: W, height: H, duration: m.duration, scene: m.id, sceneIndex: m.index, filmTime: m.start, scenes: F.scenes, data: F.data, seg, hold, ease, rng: mulberry32(F.seed * 1000 + m.index), colors: F.colors, roles: F.roles, text };
    if (mod.setup) await mod.setup(m.api);
    m.draw = mod.draw;
  }
}
window.render = render;
// contact sheet: tiles of the given times, each labeled with its time, returned as a PNG data URL
window.sheet = (times, cols) => {
  const tw = Math.min(W, 840), th = Math.round(H * tw / W), gap = 16, lab = 30, rows = Math.ceil(times.length / cols);
  const sc = document.createElement("canvas"); sc.width = cols * tw + (cols + 1) * gap; sc.height = rows * (th + lab) + (rows + 1) * gap;
  const g = sc.getContext("2d"); g.fillStyle = "#888"; g.fillRect(0, 0, sc.width, sc.height);
  times.forEach((t, i) => {
    render(t);
    const x = gap + (i % cols) * (tw + gap), y = gap + Math.floor(i / cols) * (th + lab + gap);
    g.drawImage(cv, x, y + lab, tw, th);
    g.fillStyle = "#fff"; g.font = "600 20px sans-serif"; g.textBaseline = "top"; g.fillText("t = " + t + " s", x, y + 4);
  });
  return sc.toDataURL("image/png");
};
window.frame = (t) => { render(t); return cv.toDataURL("image/png"); };
setup().then(() => { window.__ready = true; window.dispatchEvent(new Event("film-ready")); }, (e) => { window.__error = String(e && e.stack || e); });
`;

// preview driver: rAF lives here, outside render
const PREVIEW = String.raw`
const F = window.FILM, bar = document.getElementById("bar"), scrub = document.getElementById("scrub"), play = document.getElementById("play"), clock = document.getElementById("clock");
scrub.max = F.duration;
F.scenes.forEach((s, i) => { const b = document.createElement("button"); b.textContent = (i + 1) + " " + s.id; b.onclick = () => { stop(); show(s.start); }; bar.appendChild(b); });
let t = 0, playing = false, last = 0;
const show = (v) => { t = Math.max(0, Math.min(F.duration, v)); scrub.value = t; clock.textContent = t.toFixed(2) + " / " + F.duration.toFixed(2) + " s"; window.render(t); };
const stop = () => { playing = false; play.textContent = "Play"; };
// plays like the deck: stops on each hold; Play again continues to the next one
function tick(now) {
  if (!playing) return;
  const prev = t; t += (now - last) / 1000; last = now;
  const h = F.holds.find((x) => x > prev && x <= t);
  if (h != null || t >= F.duration) { show(h ?? F.duration); return stop(); }
  show(t); requestAnimationFrame(tick);
}
play.onclick = () => { if (playing) return stop(); if (t >= F.duration) t = 0; playing = true; play.textContent = "Pause"; last = performance.now(); requestAnimationFrame(tick); };
scrub.oninput = () => { stop(); show(+scrub.value); };
window.addEventListener("film-ready", () => show(0));
`;

export function filmHtml(spec, { preview = false } = {}) {
  const d3format = readFileSync(join(dirname(require.resolve("d3-format")), "../dist/d3-format.min.js"), "utf8");
  const json = JSON.stringify(spec).replace(/</g, "\\u003c");
  const controls = preview ? `<div id="bar"><button id="play">Play</button><input id="scrub" type="range" min="0" step="0.01" value="0"><span id="clock"></span></div>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><title>film</title>
<style>html,body{margin:0;background:${preview ? "#222" : spec.bg}}#stage{display:block;${preview ? "width:100%;max-width:" + spec.width + "px;margin:0 auto" : ""}}
#bar{display:flex;gap:8px;align-items:center;padding:10px;font:14px sans-serif;color:#ddd}#scrub{flex:1}button{font:inherit}</style></head>
<body><canvas id="stage"></canvas>${controls}
<script>${d3format}</script>
<script>window.FILM=${json};</script>
<script>${RUNTIME}</script>
${preview ? `<script>{${PREVIEW}}</script>` : ""}
</body></html>`;
}

// ---------- capture ----------

async function withPages(html, n, fn) {
  const { chromium } = await import("playwright");
  const dir = mkdtempSync(join(tmpdir(), "prezzy-film-"));
  const browser = await chromium.launch();
  try {
    const file = join(dir, "film.html");
    writeFileSync(file, html);
    const pages = await Promise.all(Array.from({ length: n }, async () => {
      const page = await (await browser.newContext()).newPage();
      await page.goto(pathToFileURL(file).href);
      await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 120000 });
      const err = await page.evaluate(() => window.__error);
      if (err) throw new Error("film page failed: " + err);
      return page;
    }));
    return await fn(pages, dir);
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
const png = (url) => Buffer.from(url.slice(url.indexOf(",") + 1), "base64");

export async function sheet(spec, times, cols = 3) {
  return withPages(filmHtml(spec), 1, async ([page]) => png(await page.evaluate(([t, c]) => window.sheet(t, c), [times, cols])));
}

export async function frame(spec, t) {
  return withPages(filmHtml(spec), 1, async ([page]) => png(await page.evaluate((t) => window.frame(t), t)));
}

async function encode(spec, mp4, poster) {
  const N = Math.round(spec.duration * spec.fps), shards = Math.max(1, Math.min(6, cpus().length - 1));
  await withPages(filmHtml(spec), shards, async (pages, dir) => {
    await Promise.all(pages.map(async (page, w) => {
      for (let f = w; f < N; f += shards) writeFileSync(join(dir, String(f).padStart(5, "0") + ".png"), png(await page.evaluate((t) => window.frame(t), f / spec.fps)));
    }));
    // poster shows content: the frame at the first hold, else the last frame
    const pf = Math.min(N - 1, spec.holds.length ? Math.round(spec.holds[0] * spec.fps) : N - 1);
    copyFileSync(join(dir, String(pf).padStart(5, "0") + ".png"), poster);
    const g = String(spec.fps);
    // keyframe every second so seeking to a hold is exact; bt709 tags so browsers show the bg color the page uses
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", g, "-i", join(dir, "%05d.png"), "-frames:v", String(N),
      "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
      "-g", g, "-keyint_min", g, "-sc_threshold", "0", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
      "-movflags", "+faststart", mp4]);
  });
}

function hashFilm(filmDir, opts, spec) {
  const h = createHash("sha256");
  h.update(JSON.stringify(spec.data)); // data files can sit outside the film folder
  h.update(readFileSync(fileURLToPath(import.meta.url)));
  h.update(JSON.stringify([opts.width, opts.height, opts.theme]));
  const walk = (d) => readdirSync(d).sort().forEach((f) => {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p); else { h.update(relative(filmDir, p)); h.update(readFileSync(p)); }
  });
  walk(filmDir);
  return h.digest("hex").slice(0, 16);
}

export async function renderFilm(filmDir, { width, height, theme, deckDir }) {
  filmDir = resolve(filmDir);
  const opts = { width, height, theme, deckDir };
  const spec = loadFilm(filmDir, opts);
  const cache = join(deckDir || filmDir, ".cache", "films");
  mkdirSync(cache, { recursive: true });
  const key = `${basename(filmDir)}-${width}x${height}-${hashFilm(filmDir, opts, spec)}`;
  const mp4 = join(cache, key + ".mp4"), poster = join(cache, key + ".png");
  if (!existsSync(mp4) || !existsSync(poster)) await encode(spec, mp4, poster);
  return { mp4, holds: spec.holds, poster, duration: spec.duration };
}

// ---------- CLI: prezzy film <filmDir> [--width 1680 --height 546] [--preview | --sheet 1.2,4,8 [--cols 3] | --render] ----------

function findTheme(dir) {
  for (let d = resolve(dir); ; d = dirname(d)) {
    if (existsSync(join(d, "theme.yaml"))) return d;
    if (dirname(d) === d) throw new Error(`no theme.yaml above ${dir}`);
  }
}

export async function cli(args) {
  if (args[0] === "film") args = args.slice(1);
  const filmDir = args.find((a, i) => !a.startsWith("--") && !(args[i - 1] || "").startsWith("--"));
  if (!filmDir) { console.log("usage: prezzy film <filmDir> [--width 1680 --height 546] [--preview | --sheet 1.2,4,8 [--cols 3] | --render]"); return 1; }
  const opt = (k) => { const i = args.indexOf("--" + k); return i < 0 ? undefined : args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : true; };
  const deckDir = findTheme(filmDir);
  const theme = YAML.parse(readFileSync(join(deckDir, "theme.yaml"), "utf8"));
  const o = { width: +(opt("width") || 1680), height: +(opt("height") || 546), theme, deckDir };
  const out = join(deckDir, ".cache", "films");
  mkdirSync(out, { recursive: true });
  const name = basename(resolve(filmDir));
  if (opt("render")) {
    const t0 = Date.now(), r = await renderFilm(filmDir, o);
    console.log(JSON.stringify({ ...r, seconds: +((Date.now() - t0) / 1000).toFixed(1) }, null, 2));
  } else if (opt("sheet")) {
    const spec = loadFilm(resolve(filmDir), o);
    // no times given: the middle and the end of every scene
    const times = opt("sheet") === true ? spec.scenes.flatMap((s) => [+((s.start + s.end) / 2).toFixed(2), +(s.end - 0.001).toFixed(3)]) : String(opt("sheet")).split(",").map(Number);
    const file = join(out, `${name}-sheet.png`);
    writeFileSync(file, await sheet(spec, times, +(opt("cols") || (o.width > 1200 ? 2 : 3))));
    console.log(file);
  } else {
    const file = join(out, `${name}-preview.html`);
    writeFileSync(file, filmHtml(loadFilm(resolve(filmDir), o), { preview: true }));
    console.log(pathToFileURL(file).href);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await cli(process.argv.slice(2));
