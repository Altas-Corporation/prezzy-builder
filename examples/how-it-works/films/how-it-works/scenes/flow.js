// One continuous drawing for the whole film: chat -> settings -> five cards -> one file -> open slide.
// Every position is a pure function of filmTime T. Header captions sit outside the camera.

const REQUEST = "Five pages on this year's sales for the leadership team";
const MSGS = [ // [who, text, appears at T]
  ["you", REQUEST, 3.9],
  ["ai", "Who is in the room?", 5.5],
  ["you", "The CEO and five division heads", 6.7],
  ["ai", "What should they decide?", 8.1],
  ["you", "Which two regions get more budget next year", 9.3],
  ["ai", "How long do you have?", 10.7],
  ["you", "Ten minutes, presented live", 11.9],
];
const SETTINGS = [
  ["Title", "West and South drove 65% of this year's growth"],
  ["Chart", "Sales growth by region, $M"],
  ["Highlight", "West, South"],
  ["Source", "Finance system, full year"],
];
const CAPTIONS = [ // [starts at T, text]
  [0, "You describe the presentation in one sentence"],
  [5.2, "It asks three questions before it writes anything"],
  [14, "Each page is written as four plain settings"],
  [21, "The five pages fold into one file"],
  [27.2, "Each click moves the file forward one page"],
];
// sample sales review: regional growth, $M (sums to 40.0; West + South = 26.0 = 65%)
const REGIONS = [["West", 14.2], ["South", 11.8], ["East", 7.9], ["Central", 6.1]];
// quarterly growth by region, $M: each row sums to its total in REGIONS
const Q_REGION = [["West", [3.0, 3.4, 3.7, 4.1], true], ["South", [2.8, 2.9, 3.0, 3.1], true], ["East", [2.6, 1.8, 1.6, 1.9], false], ["Central", [2.3, 1.3, 1.2, 1.3], false]];

const CHAT = { x: 340, y: 316, w: 1240, h: 650 };
const PANEL = { x: 760, y: 360, w: 1080, h: 560 };
const CARD = { w: 316.8, h: 178.2, y: 530, gap: 24 };
const FILE = { x: 760, y: 360, w: 400, h: 310 };
const TOP = { x: 785, y: 455, w: 330, h: 185.625 }; // card 1 inside the file
const ZOOM = [TOP.x + TOP.w / 2, TOP.y + TOP.h / 2, 1920 / TOP.w];

let A, C, R;
const font = (r) => `${R[r].weight} ${R[r].size}px Inter`;
const lh = (r) => R[r].size * R[r].lineHeight;
const lerp = (a, b, p) => a + (b - a) * p;
const lerpRect = (a, b, p) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), w: lerp(a.w, b.w, p), h: lerp(a.h, b.h, p) });
const cardAt = (i) => ({ x: (1920 - (5 * CARD.w + 4 * CARD.gap)) / 2 + i * (CARD.w + CARD.gap), y: CARD.y, w: CARD.w, h: CARD.h });
const stackAt = (i) => ({ x: TOP.x + i * 8, y: TOP.y - i * 8, w: TOP.w, h: TOP.h });

function text(ctx, s, r, x, y, o = {}) { A.text(ctx, s, r, x, y, o); }
function wrap(ctx, s, r, width) {
  ctx.font = font(r);
  const out = []; let cur = "";
  for (const w of s.split(" ")) { const n = cur ? cur + " " + w : w; if (cur && ctx.measureText(n).width > width) { out.push(cur); cur = w; } else cur = n; }
  return out.concat(cur);
}
function balanced(ctx, s, r, width) {
  const n = wrap(ctx, s, r, width).length;
  let w = width;
  while (w > 200 && wrap(ctx, s, r, w - 20).length === n) w -= 20;
  return wrap(ctx, s, r, w);
}
function rrect(ctx, b, rad, fill, stroke, sw = 2) {
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, rad);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
}

// ---------- the sample deck's pages, drawn at full 1920 x 1080 ----------
function header(ctx, eyebrow, title, n) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, 1920, 1080);
  ctx.fillStyle = C.accent; ctx.fillRect(120, 99, 6, 22);
  text(ctx, eyebrow, "eyebrow", 150, 96);
  let y = 149;
  for (const l of balanced(ctx, title, "title", 1416)) { text(ctx, l, "title", 120, y); y += lh("title"); }
  text(ctx, "Source: finance system, full year", "footnote", 120, 1010); // footnote row: kept clear of everything the camera frames
}
function bars(ctx, data, box, hi, max) {
  const n = data.length, bw = box.w / n * 0.6, base = box.y + box.h - 40;
  data.forEach(([k, v], i) => {
    const x = box.x + (i + 0.2) * box.w / n, h = (box.h - 100) * v / max;
    ctx.fillStyle = hi.includes(k) ? C.accent : C.line; ctx.fillRect(x, base - h, bw, h);
    text(ctx, "$" + v.toFixed(1) + "M", "label", x + bw / 2, base - h - 40, { align: "center", color: hi.includes(k) ? C.accent : C.muted });
    text(ctx, k, "label", x + bw / 2, base + 8, { align: "center", color: C.ink });
  });
  ctx.fillStyle = C.ink; ctx.fillRect(box.x, base, box.w, 2);
}
function takeaway(ctx, s, y = 560) { // centered on the chart beside it
  for (const l of balanced(ctx, s, "body", 544)) { text(ctx, l, "body", 1256, y); y += lh("body"); }
}
const SLIDES = [
  (ctx) => {
    header(ctx, "Sales review", "West and South drove 65% of this year's growth", 1);
    text(ctx, "Sales growth by region, $M", "label", 120, 324);
    bars(ctx, REGIONS, { x: 120, y: 380, w: 1040, h: 490 }, ["West", "South"], 14.2);
    takeaway(ctx, "Together they added $26.0M of the $40.0M total");
  },
  (ctx) => {
    header(ctx, "Sales review", "Only West and South grew every quarter", 2);
    text(ctx, "Sales growth by region and quarter, $M", "label", 120, 324);
    const box = { x: 200, y: 420, w: 760, h: 400 }, ys = (v) => box.y + box.h - box.h * v / 4.5;
    const xs = (i) => box.x + i * box.w / 3;
    // light gridlines with their values, so each line reads against a scale
    [1, 2, 3, 4].forEach((v) => { ctx.fillStyle = C.line; ctx.fillRect(box.x, ys(v), box.w, 1); text(ctx, "$" + v, "label", box.x - 24, ys(v) - 15, { align: "right" }); });
    // muted lines first so the two that matter draw on top
    for (const [name, vals, on] of [...Q_REGION].sort((a, b) => a[2] - b[2])) {
      ctx.strokeStyle = on ? C.accent : C.line; ctx.lineWidth = on ? 6 : 5; ctx.lineJoin = ctx.lineCap = "round";
      ctx.beginPath(); vals.forEach((v, i) => (i ? ctx.lineTo(xs(i), ys(v)) : ctx.moveTo(xs(i), ys(v)))); ctx.stroke();
      text(ctx, `${name}  $${vals[3].toFixed(1)}M`, "label", xs(3) + 24, ys(vals[3]) - 15, { color: on ? C.accent : C.muted });
    }
    ctx.fillStyle = C.ink; ctx.fillRect(box.x, ys(0), box.w, 2);
    ["Q1", "Q2", "Q3", "Q4"].forEach((q, i) => text(ctx, q, "label", xs(i), ys(0) + 12, { align: "center", color: C.ink }));
    takeaway(ctx, "East and Central both fell after the first quarter");
  },
  (ctx) => {
    header(ctx, "Sales review", "East and Central added $14.0M, 35% of this year's growth", 3);
    text(ctx, "Sales growth by region, $M", "label", 120, 324);
    bars(ctx, REGIONS, { x: 120, y: 380, w: 1040, h: 490 }, ["East", "Central"], 14.2);
    takeaway(ctx, "Both regions grew less each quarter after the first");
  },
  (ctx) => {
    header(ctx, "Sales review", "Next year's budget can fund growth in two of the four regions", 4);
    REGIONS.forEach(([k, v], i) => {
      const x = 120 + i * 426, on = i < 2;
      ctx.fillStyle = on ? C.accent : C.ink; ctx.fillRect(x, 340, 396, 2);
      text(ctx, k, "heading", x, 370, { color: on ? C.accent : C.ink });
      text(ctx, "$" + v.toFixed(1) + "M this year", "body", x, 430, { color: on ? C.ink : C.muted });
    });
  },
  (ctx) => {
    header(ctx, "Sales review", "Decision: fund West and South next year", 5);
    ["West added $14.2M of growth this year", "South added $11.8M of growth this year", "Approve both regional budgets today"].forEach((s, i) => text(ctx, s, "body", 120, 360 + i * 70));
  },
];
function thumb(ctx, i, b, a = 1) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.translate(b.x, b.y); ctx.scale(b.w / 1920, b.h / 1080);
  SLIDES[i](ctx);
  ctx.restore();
}

// ---------- camera ----------
const MOVES = [[15, 19.5, [1000, 620, 1.04]], [21, 22.4, [960, 540, 1]], [29.0, 31.2, ZOOM]];
function cam(T) {
  let c = [960, 540, 1];
  for (const [a, b, to] of MOVES) {
    if (T <= a) break;
    const p = A.seg(T, a, b);
    c = [c[0] + (to[0] - c[0]) * p, c[1] + (to[1] - c[1]) * p, c[2] * Math.pow(to[2] / c[2], p)];
  }
  return c;
}

// ---------- chat ----------
function chat(ctx, T) {
  const B = CHAT;
  rrect(ctx, B, 20, C.bg, C.line);
  text(ctx, "New presentation", "label", B.x + 32, B.y + 18);
  ctx.fillStyle = C.line; ctx.fillRect(B.x, B.y + 64, B.w, 2);
  // input row
  const inp = { x: B.x + 24, y: B.y + B.h - 96, w: B.w - 48, h: 72 };
  rrect(ctx, inp, 36, null, C.line);
  const typed = T < 3.8 ? REQUEST.slice(0, Math.floor(REQUEST.length * A.seg(T, 0.6, 3.4, A.ease.linear))) : "";
  if (T < 0.6) text(ctx, "Describe the presentation you need", "body", inp.x + 32, inp.y + 13.6, { color: C.muted });
  else if (typed) {
    text(ctx, typed, "body", inp.x + 32, inp.y + 13.6, { color: C.ink });
    ctx.font = font("body");
    ctx.fillStyle = C.accent; ctx.fillRect(inp.x + 36 + ctx.measureText(typed).width, inp.y + 18, 2, 36);
  }
  ctx.beginPath(); ctx.arc(inp.x + inp.w - 36, inp.y + 36, 22, 0, Math.PI * 2);
  ctx.fillStyle = typed ? C.accent : C.line; ctx.fill();
  ctx.strokeStyle = C.bg; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(inp.x + inp.w - 30, inp.y + 47); ctx.lineTo(inp.x + inp.w - 30, inp.y + 25); ctx.moveTo(inp.x + inp.w - 39, inp.y + 34); ctx.lineTo(inp.x + inp.w - 30, inp.y + 25); ctx.lineTo(inp.x + inp.w - 21, inp.y + 34); ctx.stroke();
  // messages
  const top = B.y + 90, areaH = inp.y - 20 - top, step = 84, bh = 68;
  let scroll = 0, prev = 0;
  MSGS.forEach((m, i) => { const s = Math.max(0, i * step + bh - areaH); scroll += (s - prev) * A.seg(T, m[2], m[2] + 0.7); prev = s; });
  ctx.save(); ctx.beginPath(); ctx.rect(B.x, B.y + 66, B.w, inp.y - B.y - 70); ctx.clip();
  ctx.font = font("body");
  MSGS.forEach(([who, s, t0], i) => {
    const p = A.seg(T, t0, t0 + 0.5);
    if (p <= 0) return;
    const w = ctx.measureText(s).width + 48, you = who === "you";
    const b = { x: you ? B.x + B.w - 32 - w : B.x + 32, y: top + i * step - scroll + 10 * (1 - p), w, h: bh };
    // a bubble fades as it nears either edge of the message area, so none is ever shown cut in half
    const edge = Math.min(1, Math.max(0, (b.y - (B.y + 66)) / 24), Math.max(0, 1 + (inp.y - 20 - (b.y + bh)) / 24));
    ctx.save(); ctx.globalAlpha *= p * edge;
    rrect(ctx, b, 20, you ? C.ink : C.line);
    text(ctx, s, "body", b.x + 24, b.y + 11.6, { color: you ? C.bg : C.ink });
    ctx.restore();
  });
  ctx.restore();
}

// ---------- settings panel ----------
function panel(ctx, T, a) {
  const B = PANEL;
  ctx.save(); ctx.globalAlpha *= a;
  text(ctx, "Page 1 of 5", "heading", B.x + 48, B.y + 40);
  ctx.fillStyle = C.line; ctx.fillRect(B.x + 48, B.y + 112, B.w - 96, 2);
  SETTINGS.forEach(([k, v], i) => {
    const t0 = 15.9 + i * 1.2, p = A.seg(T, t0, t0 + 1.0, A.ease.linear);
    if (T < t0) return;
    const y = B.y + 160 + i * 92, s = v.slice(0, Math.ceil(v.length * p));
    text(ctx, k, "label", B.x + 48, y);
    text(ctx, s, "body", B.x + 250, y - 4, { color: C.ink });
    if (p < 1 || (i === 3 && T < 20.7)) { ctx.font = font("body"); ctx.fillStyle = C.accent; ctx.fillRect(B.x + 254 + ctx.measureText(s).width, y, 2, 36); }
  });
  ctx.restore();
}

export function setup(api) {
  A = api; C = api.colors; R = api.roles;
}

export function draw(ctx, t, api) {
  A = api; C = api.colors; R = api.roles;
  const T = api.filmTime;
  ctx.save();
  const [cx, cy, s] = cam(T);
  ctx.translate(960 - cx * s, 540 - cy * s); ctx.scale(s, s);

  // chat: centered, then aside (beat 3), then gone (beat 4)
  if (T < 22) {
    const p = A.seg(T, 14, 15.4), q = 1 - A.seg(T, 21, 21.7);
    const sc = lerp(1, 0.5, p), dx = lerp(0, -560, p);
    ctx.save(); ctx.globalAlpha *= lerp(1, 0.45, p) * q;
    ctx.translate(960 + dx, 620); ctx.scale(sc, sc); ctx.translate(-960, -620);
    chat(ctx, T);
    ctx.restore();
  }
  // panel: appears, writes, then shrinks into card 1
  if (T >= 15.0) {
    const inP = A.seg(T, 15.0, 15.8), m = A.seg(T, 21.3, 22.5);
    const b = lerpRect({ ...PANEL, x: PANEL.x + 40 * (1 - inP) }, cardAt(0), m);
    const pos = A.seg(T, 24.2, 25.6), cb = lerpRect(b, stackAt(0), pos);
    ctx.save(); ctx.globalAlpha *= inP;
    // cards 2..5 slide in from the right, behind card 1, then fold onto the stack
    for (let i = 4; i >= 1; i--) {
      const t0 = 22.2 + (i - 1) * 0.2, p = A.seg(T, t0, t0 + 1.0);
      if (p <= 0) continue;
      const row = cardAt(i), r = lerpRect({ ...row, x: row.x + 240 }, row, p), f = lerpRect(r, stackAt(i), A.seg(T, 24.2, 25.6));
      const fade = p * (1 - A.seg(T, 29.0, 29.8));
      rrect(ctx, f, 6, C.bg, null);
      thumb(ctx, i, f, fade);
      ctx.save(); ctx.globalAlpha *= fade; rrect(ctx, f, 6, null, C.line, 2); ctx.restore();
    }
    // the file outline gathers the stack
    const fa = A.seg(T, 24.8, 25.8) * (1 - A.seg(T, 29.0, 29.8));
    if (fa > 0) {
      ctx.save(); ctx.globalAlpha *= fa;
      const F = FILE, d = 40;
      ctx.beginPath(); ctx.moveTo(F.x, F.y); ctx.lineTo(F.x + F.w - d, F.y); ctx.lineTo(F.x + F.w, F.y + d); ctx.lineTo(F.x + F.w, F.y + F.h); ctx.lineTo(F.x, F.y + F.h); ctx.closePath();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(F.x + F.w - d, F.y); ctx.lineTo(F.x + F.w - d, F.y + d); ctx.lineTo(F.x + F.w, F.y + d); ctx.stroke();
      text(ctx, "Sales review", "heading", F.x + F.w / 2, F.y + F.h + 28, { align: "center" });
      text(ctx, "Five pages in one file", "label", F.x + F.w / 2, F.y + F.h + 80, { align: "center" });
      ctx.restore();
    }
    // card 1 on top: panel frame -> card -> stack top -> full screen
    const cardA = A.seg(T, 22.0, 22.6);
    rrect(ctx, cb, lerp(16, 6, m), C.bg, null);
    panel(ctx, T, 1 - A.seg(T, 21, 21.35));
    if (cardA > 0) {
      const adv = A.seg(T, 34.8, 35.3);
      thumb(ctx, 0, cb, cardA * (1 - adv));
      if (adv > 0) thumb(ctx, 1, cb, adv);
    }
    ctx.save(); ctx.globalAlpha *= 1 - A.seg(T, 29.2, 30.2);
    rrect(ctx, cb, lerp(16, 6, m), null, C.line, 2);
    ctx.restore();
    ctx.restore();
  }
  ctx.restore();

  // header captions, fixed in frame; they leave as the slide fills the screen
  const ha = 1 - A.seg(T, 29.6, 30.3);
  if (ha <= 0) return;
  ctx.save(); ctx.globalAlpha *= ha;
  ctx.fillStyle = C.accent; ctx.fillRect(120, 99, 6, 22);
  CAPTIONS.forEach(([t0, s], i) => {
    const next = CAPTIONS[i + 1]?.[0] ?? 1e9;
    const a = (i ? A.seg(T, t0 + 0.35, t0 + 0.75) : 1) * (1 - A.seg(T, next, next + 0.35));
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a;
    text(ctx, `Step ${i + 1} of 5`, "eyebrow", 150, 96);
    text(ctx, s, "title", 120, 149);
    ctx.restore();
  });
  text(ctx, "Sample request and figures, for illustration", "footnote", 120, 1010); // footnote row: kept clear of everything the camera frames
  ctx.restore();
}
