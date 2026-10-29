// One continuous drawing for the whole film: Northwall's four gyms, the two tests, the three pages the agent
// read (rebuilt in the theme), the table it filled, and the 120 towns plotted by people and distance.
// Every frame is a pure function of film time.

const FONT = (w, px) => `${w} ${px}px Inter`;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, p) => a + (b - a) * p;
const fmt = (n) => Math.round(n).toLocaleString('en-US');

let S = null; // layout computed once, shared by every scene

// ---------- shared layout ----------

const WIN = { x: 120, y: 250, w: 1680, h: 740, bar: 52 }; // the big browser window
const THUMB = { y: 236, w: 512, h: 300, bar: 34, xs: [120, 704, 1288] };
const TABLE = { rowH: 54, cols: { town: 140, people: 640, gym: 720, miles: 1780 }, bottom: 984 };
const PLOT = { x0: 300, x1: 1720, y0: 300, y1: 880 };
const DOM_ALL = { x: [0, 65000], y: [0, 50] };
const DOM_PASS = { x: [38000, 64000], y: [24, 44] };
const PEOPLE_MIN = 40000, MILES_MIN = 25;

// the pages, in their own pixels (1440 x 900), with the value the agent took from each
const PAGES = {
  search: { title: 'climbing gym near Alder Falls - Search', mark: [1030, 221, 56, 26], value: '31 mi', col: 'miles',
    start: { cx: 720, cy: 295, s: 1680 / 1440 }, zoom: { cx: 646, cy: 300, s: 1680 / 1000 } },
  gym: { title: 'Basecamp Bouldering | Linden Cross', mark: [82, 689, 236, 82], value: 'Basecamp Bouldering, 418 Millrace Road, Linden Cross', col: 'gym',
    start: { cx: 720, cy: 450, s: 688 / 900 }, zoom: { cx: 270, cy: 726, s: 3.7 } },
  town: { title: 'Alder Falls - Town Facts', mark: [738, 239, 64, 31], value: '61,200', col: 'people',
    start: { cx: 720, cy: 295, s: 1680 / 1440 }, zoom: { cx: 428, cy: 262, s: 1680 / 816 } },
};
const THUMB_ORDER = ['search', 'gym', 'town'];

export function setup(api) {
  if (S) return;
  const rows = api.data['towns.csv'].map((r) => ({ town: r.town, people: +r.population, gym: r.nearest_gym, miles: +r.nearest_gym_miles }));
  const first = rows.find((r) => r.town === 'Alder Falls');
  const table = [first, ...rows.filter((r) => r !== first)];
  table.forEach((r) => { r.passPeople = r.people >= PEOPLE_MIN; r.passBoth = r.passPeople && r.miles > MILES_MIN; });
  const ours = [...new Set(rows.map((r) => r.gym).filter((g) => g.startsWith('Northwall ')))].map((g) => g.slice(10)).sort();
  const ranked = table.filter((r) => r.passBoth).sort((a, b) => b.people - a.people);
  console.assert(table.length === 120 && ranked.length === 9 && ranked[0] === first && ours.length === 4, 'towns.csv no longer matches the story');

  // fill curve: rows per second grow exponentially, then taper to a stop; integrated once, then looked up
  const T = 5.6, k = Math.log(40) / T, dt = 1 / 240, cum = [0];
  for (let t = 0; t < T; t += dt) cum.push(cum.at(-1) + Math.exp(k * t) * (1 - api.ease.sine(clamp((t - (T - 1.2)) / 1.2))) * dt);
  const total = cum.at(-1);
  S = { table, ours, ranked, fill: { T, dt, cum: cum.map((c) => 1 + 119 * c / total) } };
}

const rowsFilled = (t) => { // t: seconds since filling began
  const { T, dt, cum } = S.fill;
  if (t <= 0) return 1;
  if (t >= T) return 120;
  const i = t / dt, j = Math.floor(i);
  return lerp(cum[j], cum[Math.min(j + 1, cum.length - 1)], i - j);
};

// ---------- drawing helpers ----------

function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a, b, p) { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], p))).join(',')})`; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function t1(ctx, s, x, y, px, w, color, align = 'left', track = 0) {
  ctx.font = FONT(w, px); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = track ? `${track}px` : '0px';
  ctx.fillText(s, x, y);
  ctx.letterSpacing = '0px';
}
function widthOf(ctx, s, px, w) { ctx.font = FONT(w, px); return ctx.measureText(s).width; }
function withAlpha(ctx, a, fn) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; fn(); ctx.restore(); }

// ---------- the three pages, rebuilt in the theme's colors ----------

function drawSearch(ctx, C, m) {
  const ink = C.ink, muted = C.muted, line = C.line;
  ctx.fillStyle = C.bg; ctx.fillRect(-3000, -3000, 7440, 6900);
  rr(ctx, 40, 20, 640, 46, 8); ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = muted; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(67, 42, 6.5, 0, Math.PI * 2); ctx.moveTo(72, 47); ctx.lineTo(77, 52); ctx.stroke();
  t1(ctx, 'climbing gym near Alder Falls', 89, 49, 16, 400, ink);
  ctx.fillStyle = line; ctx.fillRect(-3000, 86, 7440, 1); ctx.fillRect(-3000, 129, 7440, 1);
  t1(ctx, 'All', 196, 112, 14, 600, ink); ctx.fillStyle = ink; ctx.fillRect(196, 126, 20, 2);
  [['Maps', 244], ['Images', 309], ['News', 388]].forEach(([s, x]) => t1(ctx, s, x, 112, 14, 400, muted));
  t1(ctx, 'About 18,400 results', 196, 158, 13, 400, muted);
  rr(ctx, 196, 177, 900, 160, 10); ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.stroke();
  t1(ctx, 'Places near Alder Falls', 215, 206, 15, 600, ink);
  [['Basecamp Bouldering', 'Climbing gym · Linden Cross', '31 mi'], ['Ridgeline Climbing Center', 'Climbing gym · Hollis Ford', '38 mi'], ['Granite Loft', 'Bouldering gym · Pellham Junction', '44 mi']]
    .forEach(([name, meta, mi], i) => {
      const y = 240 + i * 35;
      if (i) { ctx.fillStyle = line; ctx.fillRect(215, y - 22, 862, 1); }
      t1(ctx, name, 215, y, 15, 600, ink);
      t1(ctx, meta, 215 + widthOf(ctx, name, 15, 600) + 10, y, 14, 400, muted);
      t1(ctx, mi, 1077, y, 14, 600, i === 0 ? mix(ink, C.accent, m) : ink, 'right');
    });
  [['basecampbouldering.example', 'Basecamp Bouldering | Linden Cross climbing gym', 'Bouldering for all levels in Linden Cross. Day passes, memberships and intro classes.'],
    ['ridgelineclimbing.example › hollis-ford', 'Ridgeline Climbing Center - Hollis Ford', 'Top rope, lead and bouldering under one roof. Open seven days a week.'],
    ['wrencountyguide.example › things-to-do › alder-falls', 'Things to do in Alder Falls: indoor sports and fitness', 'Alder Falls has gyms and pools, but the nearest climbing wall is in Linden Cross.'],
    ['granitelofts.example', 'Granite Loft | Bouldering in Pellham Junction', "A small bouldering gym with fresh problems every week and a kids' wall."],
    ['climbersforum.example › threads › alder-falls-gym', 'Any climbing gym coming to Alder Falls?', 'We drive 31 miles to Linden Cross every weekend. Anyone heard of plans closer to town?']]
    .forEach(([url, head, body], i) => {
      const y = 371 + i * 83;
      t1(ctx, url, 196, y, 13, 400, muted);
      t1(ctx, head, 196, y + 23, 19, 400, ink);
      t1(ctx, body, 196, y + 45, 14, 400, muted);
    });
  markBox(ctx, C, PAGES.search.mark, m);
}

function drawGym(ctx, C, m) {
  const ink = C.ink, muted = C.muted, tint = '#F3F5F8';
  ctx.fillStyle = C.bg; ctx.fillRect(-3000, -3000, 7440, 6900);
  t1(ctx, 'BASECAMP BOULDERING', 64, 42, 22, 600, ink, 'left', 0.5);
  [['Visit', 1009], ['Prices', 1077], ['Classes', 1158], ['Kids', 1250], ['Contact', 1317]].forEach(([s, x]) => t1(ctx, s, x, 40, 15, 400, ink));
  // hero: navy, with the page's two mountain shapes in lighter navy
  ctx.save(); ctx.beginPath(); ctx.rect(-3000, 69, 7440, 520); ctx.clip();
  ctx.fillStyle = ink; ctx.fillRect(-3000, 69, 7440, 520);
  const poly = (x, y, w, h, pts, fill) => { ctx.beginPath(); pts.forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](x + px * w, y + py * h)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
  poly(740, 209, 760, 420, [[0, 1], [0.28, 0.3], [0.42, 0.55], [0.63, 0.08], [1, 0.7], [1, 1]], '#22395C');
  poly(800, 329, 520, 300, [[0, 1], [0.35, 0.25], [0.55, 0.6], [0.78, 0.2], [1, 1]], '#35507A');
  ctx.restore();
  t1(ctx, 'Climb more. Worry less.', 64, 252, 64, 600, '#FFFFFF');
  t1(ctx, "Linden Cross's bouldering gym, open to every level.", 64, 303, 20, 400, '#D5DCE6');
  rr(ctx, 64, 338, 202, 47, 6); ctx.fillStyle = '#FFFFFF'; ctx.fill();
  t1(ctx, 'Book a day pass', 165, 367, 15, 600, ink, 'center');
  [64, 512, 960].forEach((x) => { rr(ctx, x, 637, 416, 175, 10); ctx.fillStyle = tint; ctx.fill(); });
  [['FIND US', 92], ['HOURS', 540], ['PRICES', 988]].forEach(([s, x]) => t1(ctx, s, x, 675, 13, 600, muted, 'left', 1));
  const addr = mix(ink, C.accent, m);
  t1(ctx, 'Basecamp Bouldering', 92, 708, 16, 600, addr);
  t1(ctx, '418 Millrace Road', 92, 734, 16, 400, addr);
  t1(ctx, 'Linden Cross, WC 40217', 92, 759, 16, 400, addr);
  [['Mon - Fri', '6 am - 10 pm'], ['Saturday', '8 am - 8 pm'], ['Sunday', '9 am - 6 pm']].forEach(([d, h], i) => {
    t1(ctx, d, 541, 709 + i * 27.5, 16, 400, ink); t1(ctx, h, 899, 709 + i * 27.5, 16, 600, ink, 'right');
  });
  t1(ctx, '$22', 988, 724, 30, 600, ink); t1(ctx, 'day pass', 1061, 724, 15, 400, muted);
  t1(ctx, '$79', 988, 772, 30, 600, ink); t1(ctx, 'per month', 1061, 772, 15, 400, muted);
  markBox(ctx, C, PAGES.gym.mark, m);
}

function drawTown(ctx, C, m) {
  const ink = C.ink, muted = C.muted, line = C.line, tint = '#F1F3F6';
  ctx.fillStyle = C.bg; ctx.fillRect(-3000, -3000, 7440, 6900);
  ctx.fillStyle = ink; ctx.fillRect(-3000, 0, 7440, 46);
  t1(ctx, 'Town Facts', 48, 28, 15, 600, '#FFFFFF');
  ctx.fillStyle = tint; ctx.fillRect(-3000, 46, 7440, 44); ctx.fillStyle = line; ctx.fillRect(-3000, 89, 7440, 1);
  t1(ctx, 'Home › Wren County › Alder Falls', 48, 72, 13, 400, muted);
  t1(ctx, 'Alder Falls', 48, 150, 34, 600, ink);
  t1(ctx, 'Town in Wren County', 48, 176, 15, 400, muted);
  t1(ctx, 'Quick facts', 48, 221, 16, 600, ink);
  [['Population', '61,200'], ['Median age', '36.4 years'], ['Households', '23,850'], ['Persons per household', '2.57'], ['County', 'Wren County'], ['Land area', '24.8 sq mi'], ['Population per square mile', '2,468']]
    .forEach(([k, v], i) => {
      const y = 235 + i * 39;
      ctx.fillStyle = tint; ctx.fillRect(48, y, 417, 39);
      ctx.strokeStyle = '#C9D0D8'; ctx.lineWidth = 1; ctx.strokeRect(48.5, y + 0.5, 417, 39); ctx.strokeRect(465.5, y + 0.5, 342, 39);
      t1(ctx, k, 63, y + 25, 15, 600, ink);
      t1(ctx, v, 793, y + 25, 15, 400, i === 0 ? mix(ink, C.accent, m) : ink, 'right');
    });
  t1(ctx, 'Figures are latest estimates. Population rounded to the nearest hundred.', 48, 534, 12, 400, muted);
  markBox(ctx, C, PAGES.town.mark, m);
}

function markBox(ctx, C, [x, y, w, h], m) {
  if (m <= 0) return;
  withAlpha(ctx, m, () => { rr(ctx, x, y, w, h, 6); ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5; ctx.stroke(); });
}
const DRAWERS = { search: drawSearch, gym: drawGym, town: drawTown };

// a browser window: a bar with the page title, and the page seen through it at view { cx, cy, s }
function drawWindow(ctx, api, win, page, view, m, frameA, pageA, small) {
  const C = api.colors, { x, y, w, h, bar } = win;
  withAlpha(ctx, frameA, () => {
    rr(ctx, x, y, w, h, small ? 8 : 12); ctx.fillStyle = C.bg; ctx.fill();
    ctx.save(); rr(ctx, x, y, w, h, small ? 8 : 12); ctx.clip();
    ctx.fillStyle = '#F3F5F8'; ctx.fillRect(x, y, w, bar);
    ctx.fillStyle = C.line; ctx.fillRect(x, y + bar - 1, w, 1);
    withAlpha(ctx, pageA, () => {
      if (small) t1(ctx, PAGES[page].title, x + 16, y + 23, 15, 400, C.muted);
      else api.text(ctx, PAGES[page].title, 'footnote', x + 24, y + (bar - 23.4) / 2, { color: 'muted' });
      ctx.save(); ctx.beginPath(); ctx.rect(x, y + bar, w, h - bar); ctx.clip();
      const vx = x + w / 2, vy = y + bar + (h - bar) / 2;
      ctx.translate(vx - view.cx * view.s, vy - view.cy * view.s); ctx.scale(view.s, view.s);
      DRAWERS[page](ctx, C, m);
      ctx.restore();
      if (!small) edgeFade(ctx, x, y + bar, w, h - bar, 36, C.bg);
    });
    ctx.restore();
    rr(ctx, x, y, w, h, small ? 8 : 12); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
  });
}

function edgeFade(ctx, x, y, w, h, d, bg) {
  const [r, g, b] = hex(bg), solid = `rgba(${r},${g},${b},1)`, clear = `rgba(${r},${g},${b},0)`;
  const band = (x0, y0, x1, y1, rx, ry, rw, rh) => { const gr = ctx.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, solid); gr.addColorStop(1, clear); ctx.fillStyle = gr; ctx.fillRect(rx, ry, rw, rh); };
  band(0, y + h, 0, y + h - d, x, y + h - d, w, d);
  band(x, 0, x + d, 0, x, y, d, h);
  band(x + w, 0, x + w - d, 0, x + w - d, y, d, h);
}

const viewAt = (a, b, p) => ({ cx: lerp(a.cx, b.cx, p), cy: lerp(a.cy, b.cy, p), s: a.s * Math.pow(b.s / a.s, p) });

// thumbnail view: half size, centered as near the marked value as the page allows
function thumbView(page) {
  const s = THUMB.w / 1440, [mx, my, mw, mh] = PAGES[page].mark, vw = THUMB.w / s / 2, vh = (THUMB.h - THUMB.bar) / s / 2;
  return { cx: Math.min(Math.max(mx + mw / 2, vw), 1440 - vw), cy: Math.min(Math.max(my + mh / 2, vh), 900 - vh), s };
}
function thumbWin(i) { return { x: THUMB.xs[i], y: THUMB.y, w: THUMB.w, h: THUMB.h, bar: THUMB.bar }; }
// where a page's marked value sits on screen inside thumbnail i
function thumbPoint(i, page) {
  const v = thumbView(page), win = thumbWin(i), [mx, my, mw, mh] = PAGES[page].mark;
  const vx = win.x + win.w / 2, vy = win.y + win.bar + (win.h - win.bar) / 2;
  return [vx + (mx + mw / 2 - v.cx) * v.s, vy + (my + mh / 2 - v.cy) * v.s];
}

// ---------- the table ----------

function cellText(r, i, col) {
  if (col === 'town') return r.town;
  if (col === 'people') return fmt(r.people);
  if (col === 'gym') return i === 0 ? PAGES.gym.value : r.gym;
  return `${r.miles} mi`;
}
const ALIGN = { town: 'left', people: 'right', gym: 'left', miles: 'right' };
const HEAD = { town: 'Town', people: 'People', gym: 'Nearest climbing gym', miles: 'Distance' };

function drawHeader(ctx, api, top, a) {
  withAlpha(ctx, a, () => {
    for (const c of Object.keys(HEAD)) api.text(ctx, HEAD[c], 'label', TABLE.cols[c], top, { align: ALIGN[c], color: 'muted' });
    ctx.fillStyle = api.colors.ink; ctx.fillRect(120, top + 40, 1680, 2);
  });
}
function drawRow(ctx, api, r, i, y, a, colors) {
  withAlpha(ctx, a, () => {
    for (const c of Object.keys(HEAD)) {
      if (colors[c] === null) continue;
      api.text(ctx, cellText(r, i, c), 'label', TABLE.cols[c], y + (TABLE.rowH - 31.2) / 2, { align: ALIGN[c], color: colors[c] || 'ink' });
    }
    ctx.fillStyle = api.colors.line; ctx.fillRect(120, y + TABLE.rowH - 1, 1680, 1);
  });
}

// ---------- the plot ----------

function scale(dom) {
  return {
    x: (v) => PLOT.x0 + (v - dom.x[0]) / (dom.x[1] - dom.x[0]) * (PLOT.x1 - PLOT.x0),
    y: (v) => PLOT.y1 - (v - dom.y[0]) / (dom.y[1] - dom.y[0]) * (PLOT.y1 - PLOT.y0),
  };
}
const domAt = (p) => ({ x: [lerp(DOM_ALL.x[0], DOM_PASS.x[0], p), lerp(DOM_ALL.x[1], DOM_PASS.x[1], p)], y: [lerp(DOM_ALL.y[0], DOM_PASS.y[0], p), lerp(DOM_ALL.y[1], DOM_PASS.y[1], p)] });
const TICKS = [
  { x: [0, 20000, 40000, 60000], y: [0, 10, 20, 30, 40, 50] },
  { x: [40000, 45000, 50000, 55000, 60000], y: [25, 30, 35, 40] },
];

function drawAxes(ctx, api, dom, a, zoomP) {
  const C = api.colors, sc = scale(dom);
  withAlpha(ctx, a, () => {
    api.text(ctx, 'Miles to the nearest climbing gym', 'label', 120, 236, { color: 'muted' });
    api.text(ctx, 'People in the town', 'label', (PLOT.x0 + PLOT.x1) / 2, 944, { align: 'center', color: 'muted' });
    TICKS.forEach((set, k) => {
      const ka = k === 0 ? 1 - clamp(zoomP * 2.5) : clamp(zoomP * 2.5 - 1.5);
      withAlpha(ctx, ka, () => {
        for (const v of set.y) {
          const y = sc.y(v); if (y < PLOT.y0 - 2 || y > PLOT.y1 + 2) continue;
          ctx.fillStyle = C.line; ctx.fillRect(PLOT.x0, y - 0.5, PLOT.x1 - PLOT.x0, 1);
          api.text(ctx, String(v), 'label', PLOT.x0 - 20, y - 15.6, { align: 'right', color: 'muted' });
        }
        for (const v of set.x) {
          const x = sc.x(v); if (x < PLOT.x0 - 2 || x > PLOT.x1 + 2) continue;
          api.text(ctx, fmt(v), 'label', x, PLOT.y1 + 16, { align: 'center', color: 'muted' });
        }
      });
    });
    ctx.fillStyle = C.ink; ctx.fillRect(PLOT.x0, PLOT.y1, PLOT.x1 - PLOT.x0, 2);
  });
}

function dashed(ctx, color, x0, y0, x1, y1, p) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.setLineDash([12, 9]);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(lerp(x0, x1, p), lerp(y0, y1, p)); ctx.stroke(); ctx.restore();
}
// the two tests as lines at their cut-offs, each with its label
function drawTests(ctx, api, dom, pPeople, pMiles, a) {
  const sc = scale(dom), C = api.colors;
  withAlpha(ctx, a, () => {
    if (pPeople > 0) {
      const x = sc.x(PEOPLE_MIN);
      dashed(ctx, C.ink, x, PLOT.y0, x, PLOT.y1, pPeople);
      withAlpha(ctx, clamp(pPeople * 2 - 1), () => api.text(ctx, '40,000 people', 'label', x + 14, PLOT.y0 + 6, { color: 'ink' }));
    }
    if (pMiles > 0) {
      const y = sc.y(MILES_MIN);
      dashed(ctx, C.ink, PLOT.x0, y, PLOT.x1, y, pMiles);
      withAlpha(ctx, clamp(pMiles * 2 - 1), () => api.text(ctx, '25 miles', 'label', PLOT.x1, y - 38, { align: 'right', color: 'ink' }));
    }
  });
}

// dot color by test progress: navy, faint once it fails, blue once it passes both
function dotColor(C, r, pPeople, pMiles, pBlue) {
  if (!r.passPeople) return mix(C.ink, C.line, pPeople);
  if (!r.passBoth) return mix(C.ink, C.line, pMiles);
  return mix(C.ink, C.accent, pBlue);
}
function drawDots(ctx, api, dom, st, a) {
  const C = api.colors, sc = scale(dom);
  // faint first, so the towns still in play draw on top
  const order = S.table.map((r, i) => i).sort((i, j) => (S.table[i].passBoth - S.table[j].passBoth) || (S.table[i].passPeople - S.table[j].passPeople));
  withAlpha(ctx, a, () => {
    for (const i of order) {
      const r = S.table[i], x = sc.x(r.people), y = sc.y(r.miles);
      // towns pushed out of the plot by the zoom fade at its edge instead of being cut
      const out = Math.max(PLOT.x0 - x, x - PLOT.x1, PLOT.y0 - y, y - PLOT.y1, 0);
      const da = clamp(1 - out / 24);
      if (da <= 0) continue;
      ctx.globalAlpha = a * da;
      ctx.fillStyle = dotColor(C, r, st.pPeople, st.pMiles, st.pBlue);
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    }
  });
}

// ---------- scenes ----------

const SCENES = {
  gyms(ctx, t, api) {
    const C = api.colors, d = api.duration, out = 1 - api.seg(t, d - 0.5, d);
    const w = 296, gap = 50, y = 540, h = 190;
    withAlpha(ctx, out, () => {
      api.text(ctx, 'Our four gyms', 'label', 120, y - 52, { color: 'muted' });
      S.ours.forEach((name, i) => {
        const x = 120 + i * (w + gap);
        rr(ctx, x, y, w, h, 12); ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.stroke();
        api.text(ctx, name, 'heading', x + w / 2, y + (h - 43.2) / 2, { align: 'center' });
      });
      withAlpha(ctx, api.seg(t, 1.0, 1.6), () => {
        const x = 120 + 4 * (w + gap);
        api.text(ctx, 'Our fifth gym', 'label', x, y - 52, { color: 'accent' });
        ctx.save(); ctx.setLineDash([12, 9]); rr(ctx, x, y, w, h, 12); ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
        api.text(ctx, 'Where?', 'heading', x + w / 2, y + (h - 43.2) / 2, { align: 'center', color: 'accent' });
      });
    });
  },

  tests(ctx, t, api) {
    const C = api.colors, d = api.duration, out = 1 - api.seg(t, d - 0.5, d);
    const cards = [['Test 1', '40,000', 'people or more'], ['Test 2', '25 miles', 'with no climbing gym']];
    withAlpha(ctx, out, () => cards.forEach(([lab, num, rest], i) => {
      const x = 120 + i * 880, y = 420, w = 800, h = 340;
      withAlpha(ctx, api.seg(t, i * 0.9, i * 0.9 + 0.5), () => {
        rr(ctx, x, y, w, h, 12); ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.stroke();
        api.text(ctx, lab, 'label', x + 56, y + 48, { color: 'muted' });
        api.text(ctx, num, 'number', x + 56, y + 100, { color: 'ink' });
        api.text(ctx, rest, 'heading', x + 56, y + 244);
      });
    }));
  },

  search(ctx, t, api) { pageScene(ctx, t, api, 'search', { frameIn: true }); },
  'gym-page'(ctx, t, api) { pageScene(ctx, t, api, 'gym', {}); },
  'town-page'(ctx, t, api) { pageScene(ctx, t, api, 'town', { frameOut: true }); },

  'first-row'(ctx, t, api) {
    const a = api.seg(t, 0, 0.5);
    THUMB_ORDER.forEach((p, i) => drawWindow(ctx, api, thumbWin(i), p, thumbView(p), 1, a, 1, true));
    const top = 620;
    drawHeader(ctx, api, top, a * api.seg(t, 3.8, 4.3)); // after the values land, so none flies through it
    const rowY = top + 50, r = S.table[0];
    const colors = { town: 'ink', people: null, gym: null, miles: null };
    THUMB_ORDER.forEach((p, i) => {
      const t0 = 0.9 + i * 1.0, q = api.seg(t, t0, t0 + 0.9), col = PAGES[p].col;
      if (q >= 1) { colors[col] = 'accent'; return; }
      if (q <= 0) return;
      // the value leaves its page at the page's size and lands in its cell at table size
      const [sx, sy] = thumbPoint(i, p), px = lerp(6, 24, q);
      const w = widthOf(ctx, PAGES[p].value, 24, 400), ax = ALIGN[col] === 'right' ? TABLE.cols[col] - w : TABLE.cols[col];
      const tx = ax + w / 2, ty = rowY + TABLE.rowH / 2;
      const x = lerp(sx, tx, q), y = lerp(sy, ty, q);
      // the value travels as a lifted card, so it never sits on top of page or table text
      const cw = widthOf(ctx, PAGES[p].value, px, 400), pad = px * 0.5;
      rr(ctx, x - cw / 2 - pad, y - px * 0.8, cw + pad * 2, px * 1.6, px * 0.3);
      ctx.fillStyle = api.colors.bg; ctx.fill(); ctx.strokeStyle = api.colors.accent; ctx.lineWidth = lerp(1, 2, q); ctx.stroke();
      t1(ctx, PAGES[p].value, x, y + px * 0.36, px, 400, api.colors.accent, 'center');
    });
    drawRow(ctx, api, r, 0, rowY, api.seg(t, 0.3, 0.8), colors);
  },

  fill(ctx, t, api) {
    const thumbsA = 1 - api.seg(t, 0, 0.5);
    THUMB_ORDER.forEach((p, i) => drawWindow(ctx, api, thumbWin(i), p, thumbView(p), 1, thumbsA, 1, true));
    const top = lerp(620, 300, api.seg(t, 0.4, 1.4));
    drawHeader(ctx, api, top, 1);
    const n = rowsFilled(t - 1.5);
    withAlpha(ctx, api.seg(t, 1.0, 1.5), () => api.text(ctx, `${Math.floor(n + 1e-6)} of 120 towns`, 'heading', 1780, 220, { align: 'right' }));
    const body = top + 50, cap = Math.floor((TABLE.bottom - body) / TABLE.rowH), shift = Math.max(0, n - cap);
    const blue = 1 - api.seg(t, 0.6, 1.2);
    ctx.save(); ctx.beginPath(); ctx.rect(100, body, 1720, TABLE.bottom - body); ctx.clip();
    for (let i = Math.max(0, Math.floor(shift) - 1); i < Math.min(120, Math.ceil(n) + 1); i++) {
      const y = body + (i - shift) * TABLE.rowH, ra = i === 0 ? 1 : clamp((n - i) * 1.5);
      if (ra <= 0) continue;
      const c = i === 0 ? mix(api.colors.ink, api.colors.accent, blue) : 'ink';
      drawRow(ctx, api, S.table[i], i, y, ra, { town: 'ink', people: c, gym: c, miles: c });
    }
    ctx.restore();
    edgeFadeTB(ctx, body, TABLE.bottom, 40, api.colors.bg, clamp(shift));
  },

  dots(ctx, t, api) {
    const C = api.colors, tableA = 1 - api.seg(t, 0, 0.5), body = 350, cap = Math.floor((TABLE.bottom - body) / TABLE.rowH), shift = 120 - cap;
    withAlpha(ctx, tableA, () => {
      drawHeader(ctx, api, 300, 1);
      api.text(ctx, '120 of 120 towns', 'heading', 1780, 220, { align: 'right' });
      for (let i = shift; i < 120; i++) drawRow(ctx, api, S.table[i], i, body + (i - shift) * TABLE.rowH, 1, { town: 'ink', people: 'ink', gym: 'ink', miles: 'ink' });
    });
    drawAxes(ctx, api, DOM_ALL, api.seg(t, 2.6, 3.2), 0); // after the dots land, so none crosses a label
    const sc = scale(DOM_ALL);
    ctx.fillStyle = C.ink;
    S.table.forEach((r, i) => {
      // rows scrolled off the table leave from the visible row slots, faded, instead of piling at one point
      const seen = i >= shift, y0 = body + (((i - shift) % cap + cap) % cap + 0.5) * TABLE.rowH;
      const t0 = 0.8 + (i / 120) * 0.7, q = api.seg(t, t0, t0 + 1.6);
      const a = seen ? api.seg(t, 0.4, 0.8) : clamp(q * 3);
      if (a <= 0) return;
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(lerp(132, sc.x(r.people), q), lerp(y0, sc.y(r.miles), q), 8, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  },

  'people-test'(ctx, t, api) {
    drawAxes(ctx, api, DOM_ALL, 1, 0);
    drawTests(ctx, api, DOM_ALL, api.seg(t, 0.3, 1.1), 0, 1);
    drawDots(ctx, api, DOM_ALL, { pPeople: api.seg(t, 1.2, 2.2), pMiles: 0, pBlue: 0 }, 1);
  },

  'distance-test'(ctx, t, api) {
    drawAxes(ctx, api, DOM_ALL, 1, 0);
    drawTests(ctx, api, DOM_ALL, 1, api.seg(t, 0.3, 1.1), 1);
    drawDots(ctx, api, DOM_ALL, { pPeople: 1, pMiles: api.seg(t, 1.2, 2.2), pBlue: api.seg(t, 2.2, 3.0) }, 1);
    const bf = S.table.find((r) => r.passPeople && !r.passBoth), sc = scale(DOM_ALL);
    withAlpha(ctx, api.seg(t, 0.3, 0.8), () => api.text(ctx, bf.town, 'label', sc.x(bf.people) + 18, sc.y(bf.miles) - 15.6, { color: 'muted' }));
  },

  nine(ctx, t, api) {
    const z = api.seg(t, 0.3, 1.9), dom = domAt(z), sc = scale(dom);
    const bf = S.table.find((r) => r.passPeople && !r.passBoth), sAll = scale(DOM_ALL);
    withAlpha(ctx, 1 - api.seg(t, 0, 0.4), () => api.text(ctx, bf.town, 'label', sAll.x(bf.people) + 18, sAll.y(bf.miles) - 15.6, { color: 'muted' }));
    drawAxes(ctx, api, dom, 1, z);
    ctx.save(); ctx.beginPath(); ctx.rect(PLOT.x0 - 12, PLOT.y0 - 60, PLOT.x1 - PLOT.x0 + 24, PLOT.y1 - PLOT.y0 + 60); ctx.clip();
    drawTests(ctx, api, dom, 1, 1, 1);
    ctx.restore();
    drawDots(ctx, api, dom, { pPeople: 1, pMiles: 1, pBlue: 1 }, 1);
    withAlpha(ctx, api.seg(t, 1.9, 2.5), () => S.ranked.forEach((r) => api.text(ctx, r.town, 'label', sc.x(r.people) + 18, sc.y(r.miles) - 15.6, { color: 'ink' })));
  },

  answer(ctx, t, api) {
    const C = api.colors, fade = 1 - api.seg(t, 0, 0.7), dom = DOM_PASS, sc = scale(dom);
    withAlpha(ctx, fade, () => {
      drawAxes(ctx, api, dom, 1, 1);
      ctx.save(); ctx.beginPath(); ctx.rect(PLOT.x0 - 12, PLOT.y0 - 60, PLOT.x1 - PLOT.x0 + 24, PLOT.y1 - PLOT.y0 + 60); ctx.clip();
      drawTests(ctx, api, dom, 1, 1, 1);
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(PLOT.x0 - 30, PLOT.y0 - 30, PLOT.x1 - PLOT.x0 + 60, PLOT.y1 - PLOT.y0 + 60); ctx.clip();
      S.table.forEach((r) => {
        if (S.ranked.indexOf(r) >= 0 && S.ranked.indexOf(r) < 3) return;
        const x = sc.x(r.people), y = sc.y(r.miles);
        ctx.fillStyle = dotColor(C, r, 1, 1, 1); ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
      S.ranked.forEach((r) => api.text(ctx, r.town, 'label', sc.x(r.people) + 18, sc.y(r.miles) - 15.6, { color: 'ink' }));
    });
    // the list: Alder Falls large, the next two below it
    const L = { head: 340, row1: 406, sep: 558, rows: [586, 653], note: 740, dotX: 150, people: 1180, miles: 1800, name: 200 };
    const q = api.seg(t, 0.6, 2.0), ta = api.seg(t, 1.7, 2.4);
    S.ranked.slice(0, 3).forEach((r, i) => {
      const cy = i === 0 ? L.row1 + 60 : L.rows[i - 1] + 21.6;
      const x = lerp(sc.x(r.people), L.dotX, q), y = lerp(sc.y(r.miles), cy, q);
      ctx.fillStyle = i === 0 ? C.accent : mix(C.accent, C.ink, q);
      ctx.beginPath(); ctx.arc(x, y, lerp(8, i === 0 ? 14 : 9, q), 0, Math.PI * 2); ctx.fill();
    });
    withAlpha(ctx, ta, () => {
      api.text(ctx, 'Town', 'label', L.name, L.head, { color: 'muted' });
      api.text(ctx, 'People', 'label', L.people, L.head, { align: 'right', color: 'muted' });
      api.text(ctx, 'Distance to the nearest climbing gym', 'label', L.miles, L.head, { align: 'right', color: 'muted' });
      ctx.fillStyle = C.ink; ctx.fillRect(120, L.head + 42, 1680, 2);
      const [a, ...next] = S.ranked;
      api.text(ctx, a.town, 'title', L.name, L.row1 + (120 - 73.6) / 2);
      api.text(ctx, fmt(a.people), 'number', L.people, L.row1, { align: 'right' });
      api.text(ctx, `${a.miles} miles`, 'number', L.miles, L.row1, { align: 'right' });
      ctx.fillStyle = C.line; ctx.fillRect(120, L.sep, 1680, 1);
      next.slice(0, 2).forEach((r, i) => {
        const y = L.rows[i];
        api.text(ctx, r.town, 'heading', L.name, y);
        api.text(ctx, fmt(r.people), 'heading', L.people, y, { align: 'right' });
        api.text(ctx, `${r.miles} miles`, 'heading', L.miles, y, { align: 'right' });
      });
      api.text(ctx, 'Ranked by people, among the 9 towns that pass both tests', 'label', L.name, L.note, { color: 'muted' });
    });
  },
};

function edgeFadeTB(ctx, top, bottom, d, bg, topA) {
  const [r, g, b] = hex(bg), solid = `rgba(${r},${g},${b},${topA})`, clear = `rgba(${r},${g},${b},0)`;
  let gr = ctx.createLinearGradient(0, top, 0, top + d); gr.addColorStop(0, solid); gr.addColorStop(1, clear);
  ctx.fillStyle = gr; ctx.fillRect(100, top, 1720, d);
  gr = ctx.createLinearGradient(0, bottom, 0, bottom - d); gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(1, clear);
  ctx.fillStyle = gr; ctx.fillRect(100, bottom - d, 1720, d);
}

// a page scene: the page arrives whole, the view eases in on the value, and the value turns blue
function pageScene(ctx, t, api, page, { frameIn, frameOut }) {
  const d = api.duration, P = PAGES[page];
  const pageA = api.seg(t, 0, 0.5) * (1 - api.seg(t, d - 0.5, d));
  const frameA = (frameIn ? api.seg(t, 0, 0.5) : 1) * (frameOut ? 1 - api.seg(t, d - 0.5, d) : 1);
  const view = viewAt(P.start, P.zoom, api.seg(t, 0.7, 2.1));
  drawWindow(ctx, api, WIN, page, view, api.seg(t, 2.1, 2.6), frameA, pageA, false);
}

export function draw(ctx, t, api) {
  setup(api);
  SCENES[api.scene](ctx, t, api);
}
