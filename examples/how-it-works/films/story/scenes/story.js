// The whole story as one scene graph drawn from film time T, so every object can persist and morph
// across clicks. All five scenes point at this file; the engine fades each module in and out at scene
// edges, so draw() paints the full frame at full opacity and the newer scene simply covers the older one.
// Pure in t: no clock, no scheduling, no randomness. Layout is measured once in setup().

// shortcut: the module API has no scene index, so the scene is found from its duration. Upgrade when api gains `index`.
const DUR = [3.8, 5.4, 4.4, 5.2, 6.6]; // must match film.yaml, in order
const START = DUR.map((_, i) => DUR.slice(0, i).reduce((a, b) => a + b, 0));
const [S1, S2, S3, S4, S5] = START;

const REQ = "Five pages on this year's sales for the leadership team";
const QA = [
  ["Who is in the room?", "The CEO and six directors"],
  ["What should they decide?", "Next year's sales targets"],
  ["How long do you have?", "Ten minutes"],
];
const SETTINGS = [["Title:", "Sales are up"], ["Chart:", "Sales by month"], ["Arrives:", "Fades in"]];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SALES = [52, 55, 54, 58, 61, 60, 64, 68, 71, 74, 79, 85]; // illustrative, no figures on screen

// geometry (px). Chat is laid out in its own space (x 360..1560), then placed on screen by a transform.
const CL = 480, CR = 1440, BH = 64, PX = 28;
const CARD = { w: 500, h: 320 };                       // the settings card, full size
const ROW = { w: 300, h: 192, gap: 30, y: 504 };       // five page cards, 0.6 of the settings card
const DOC = { x: 850, y: 440, w: 220, h: 280, fold: 56 };
const SLIDE = { x: 240, y: 56, w: 1440, h: 810 };      // 16:9, three quarters of the stage

let L = null, A = null;
const lerp = (a, b, p) => a + (b - a) * p;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, p) => { const x = hex(a), y = hex(b); return "rgb(" + x.map((v, i) => Math.round(lerp(v, y[i], p))).join(",") + ")"; };
const fontOf = (r) => { const R = A.roles[r]; return R.weight + " " + R.size + "px Inter"; };

export function setup(api) {
  A = api;
  if (L) return; // the same module instance serves all five scenes
  const m = new OffscreenCanvas(8, 8).getContext("2d");
  const w = (s, r = "body") => { m.font = fontOf(r); return m.measureText(s).width; };
  // chat bubbles, top to bottom: request, then question and answer pairs
  const bubbles = [{ you: true, text: REQ, y: 40 }];
  let y = 176;
  QA.forEach(([q, a]) => { bubbles.push({ you: false, text: q, y }); bubbles.push({ you: true, text: a, y: y + BH + 10 }); y += 2 * BH + 10 + 22; });
  for (const b of bubbles) { b.w = w(b.text) + 2 * PX; b.x = b.you ? CR - b.w : CL; }
  const chatH = y - 22;
  L = { bubbles, chatH, w, rowX: (i) => (1920 - (5 * ROW.w + 4 * ROW.gap)) / 2 + i * (ROW.w + ROW.gap) };
}

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, role, x, y, color, align) { A.text(ctx, s, role, x, y, { color: color && A.colors[color], align }); }
const appear = (T, t0) => A.seg(T, t0, t0 + 0.5);

// where the chat sits on screen: close on the request, pulled back for the questions, then aside, then gone
function chatPlacement(T) {
  const r = L.bubbles[0], s1 = 1.35, s2 = 0.84, s3 = 0.66;
  const k = [
    { s: s1, x: 960 - (r.x + r.w / 2) * s1, y: 580 - (r.y + BH / 2) * s1 },
    { s: s2, x: 960 - 960 * s2, y: 600 - (L.chatH / 2) * s2 },
    { s: s3, x: 333 - CL * s3, y: 600 - (L.chatH / 2) * s3 },
  ];
  const p12 = A.seg(T, S2, S2 + 1.2), p23 = A.seg(T, S3, S3 + 1.2);
  const a = k[0], b = k[1], c = k[2];
  const s = lerp(lerp(a.s, b.s, p12), c.s, p23), x = lerp(lerp(a.x, b.x, p12), c.x, p23), y = lerp(lerp(a.y, b.y, p12), c.y, p23);
  const alpha = lerp(1, 0.7, p23) * (1 - A.seg(T, S4, S4 + 0.8));
  return { s, x: x - 40 * A.seg(T, S4, S4 + 0.8), y, alpha };
}

function drawChat(ctx, T) {
  const P = chatPlacement(T);
  if (P.alpha <= 0) return;
  const C = A.colors;
  ctx.save();
  ctx.translate(P.x, P.y); ctx.scale(P.s, P.s);
  const base = P.alpha;
  // labels
  ctx.globalAlpha = base * appear(T, 0.2); text(ctx, "You", "label", CR, 0, null, "right");
  ctx.globalAlpha = base * appear(T, S2 + 0.9); text(ctx, "Assistant", "label", CL, 136, null, "left");
  L.bubbles.forEach((b, i) => {
    const t0 = i === 0 ? 0.2 : S2 + 0.9 + Math.floor((i - 1) / 2) * 1.4 + ((i - 1) % 2) * 0.7;
    const p = appear(T, t0);
    if (p <= 0) return;
    ctx.globalAlpha = base * p;
    const y = b.y + 12 * (1 - p);
    if (i === 0) {
      // the request: an input box while typing, then a sent message
      const sent = A.seg(T, S2, S2 + 0.8);
      rr(ctx, b.x, y, b.w, BH, 20); ctx.fillStyle = mix(C.card, C.line, sent); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = C.accent; ctx.globalAlpha = base * p * (1 - sent); ctx.stroke();
      ctx.globalAlpha = base * p;
      const n = Math.round(A.seg(T, 0.7, 2.9, A.ease.linear) * REQ.length), s = REQ.slice(0, n);
      text(ctx, s, "body", b.x + PX, y + (BH - 44.8) / 2, "ink");
      const caret = A.seg(T, 0.5, 0.7) * (1 - A.seg(T, 3.0, 3.4));
      if (caret > 0) { ctx.globalAlpha = base * caret; ctx.fillStyle = C.accent; ctx.font = fontOf("body"); ctx.fillRect(b.x + PX + ctx.measureText(s).width + 3, y + 13, 3, 38); }
    } else if (b.you) {
      rr(ctx, b.x, y, b.w, BH, 20); ctx.fillStyle = C.line; ctx.fill();
      text(ctx, b.text, "body", b.x + PX, y + (BH - 44.8) / 2, "ink");
    } else {
      // questions: accent edge while they are the news, plain once the story moves on
      const calm = A.seg(T, S3, S3 + 0.8);
      rr(ctx, b.x, y, b.w, BH, 20); ctx.fillStyle = C.card; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = mix(C.accent, C.line, calm); ctx.stroke();
      text(ctx, b.text, "body", b.x + PX, y + (BH - 44.8) / 2, "ink");
    }
  });
  ctx.restore();
}

// one page's settings card, drawn in its own 500 x 320 space. `real` writes the page 2 lines; others show placeholders
function cardFace(ctx, T, i, alpha) {
  const C = A.colors;
  ctx.globalAlpha = alpha;
  text(ctx, "Page " + (i + 1) + " settings", "label", 36, 28, "muted");
  if (i !== 1) {
    ctx.fillStyle = C.line;
    [[150, 230], [130, 260], [160, 190]].forEach(([k, v], j) => { rr(ctx, 36, 102 + j * 64, k * 0.55, 22, 11); ctx.fill(); rr(ctx, 36 + k * 0.55 + 14, 102 + j * 64, v * 0.9, 22, 11); ctx.fill(); });
    return;
  }
  SETTINGS.forEach(([k, v], j) => {
    const t0 = S3 + 1.3 + j * 0.9, p = appear(T, t0);
    if (p <= 0) return;
    ctx.globalAlpha = alpha * p;
    text(ctx, k, "body", 36, 90 + j * 64, "muted");
    const n = Math.round(A.seg(T, t0 + 0.15, t0 + 0.75, A.ease.linear) * v.length);
    text(ctx, v.slice(0, n), "body", 36 + L.w(k) + 12, 90 + j * 64, "ink");
  });
}

// the page cards from the settings scene to the folded file
function drawCards(ctx, T) {
  if (T < S3 + 0.8) return;
  const C = A.colors;
  const pIn = appear(T, S3 + 0.8);                         // settings card arrives
  const pRow = A.seg(T, S4 + 0.3, S4 + 1.4);               // it shrinks into the row
  const pTog = A.seg(T, S4 + 1.8, S4 + 2.9);               // the row slides together
  const pFold = A.seg(T, S4 + 2.9, S4 + 4.0);              // the stack folds into a file
  const pFace = 1 - A.seg(T, S4 + 2.9, S4 + 3.3);          // card contents clear before the fold
  const pFill = A.seg(T, S4 + 3.2, S4 + 4.0);
  const pOpen = A.seg(T, S5, S5 + 1.1);                    // the file opens into the slide
  const order = [4, 3, 2, 0, 1];                           // page 2 on top: it is the one just written
  for (const i of order) {
    let x, y, w, h, a;
    const rx = L.rowX(i), sx = 960 - ROW.w / 2 + (i - 2) * 14, sy = ROW.y + (i - 2) * 10;
    if (i === 1) {
      x = lerp(1087, rx, pRow); y = lerp(440 + 12 * (1 - pIn), ROW.y, pRow); w = lerp(CARD.w, ROW.w, pRow); a = pIn;
    } else {
      const p = appear(T, S4 + 0.8 + Math.abs(i - 1) * 0.08);
      x = rx; y = ROW.y + 12 * (1 - p); w = ROW.w; a = p;
    }
    if (a <= 0) continue;
    x = lerp(x, sx, pTog); y = lerp(y, sy, pTog);
    h = w * CARD.h / CARD.w;
    // fold: every card becomes the same file shape
    x = lerp(x, DOC.x, pFold); y = lerp(y, DOC.y, pFold); w = lerp(w, DOC.w, pFold); h = lerp(h, DOC.h, pFold);
    let fold = DOC.fold * A.seg(T, S4 + 3.4, S4 + 4.0), fill = mix(C.card, C.accent, pFill), rad = lerp(14, 10, pFold);
    if (pOpen > 0) {
      x = lerp(x, SLIDE.x, pOpen); y = lerp(y, SLIDE.y, pOpen); w = lerp(w, SLIDE.w, pOpen); h = lerp(h, SLIDE.h, pOpen);
      fold *= 1 - A.seg(T, S5, S5 + 0.8); fill = mix(C.accent, C.bg, A.seg(T, S5, S5 + 0.7)); rad = 10;
    }
    ctx.globalAlpha = a;
    docShape(ctx, x, y, w, h, rad, fold); ctx.fillStyle = fill;
    if (pOpen > 0 && i === 1) { ctx.save(); ctx.shadowColor = "rgba(22,24,29," + (0.08 * pOpen) + ")"; ctx.shadowBlur = 48; ctx.shadowOffsetY = 12; ctx.fill(); ctx.restore(); } else ctx.fill();
    const edge = i === 1 ? C.accent : C.line;
    ctx.lineWidth = 2.5; ctx.strokeStyle = pOpen > 0 ? C.line : edge; ctx.globalAlpha = a * (pOpen > 0 ? pOpen : 1 - pFill); ctx.stroke();
    if (fold > 0.5) {
      ctx.globalAlpha = a; ctx.fillStyle = mix(C.accent, C.card, 0.55);
      ctx.beginPath(); ctx.moveTo(x + w - fold, y); ctx.lineTo(x + w - fold, y + fold); ctx.lineTo(x + w, y + fold); ctx.closePath(); ctx.fill();
    }
    if (pFace > 0) {
      ctx.save(); ctx.translate(x, y); ctx.scale(w / CARD.w, w / CARD.w);
      cardFace(ctx, T, i, a * pFace);
      ctx.restore();
    }
  }
  // the file's name
  const pName = appear(T, S4 + 4.0) * (1 - A.seg(T, S5, S5 + 0.5));
  if (pName > 0) { ctx.globalAlpha = pName; text(ctx, "sales-review.html", "heading", 960, DOC.y + DOC.h + 30 + 40 * A.seg(T, S5, S5 + 0.5), "ink", "center"); }
}

// a rectangle whose top-right corner is cut off by `fold`
function docShape(ctx, x, y, w, h, r, fold) {
  if (fold <= 0.5) return rr(ctx, x, y, w, h, r);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - fold, y); ctx.lineTo(x + w, y + fold);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// the presented pages, drawn in stage pixels (1920 x 1080) and scaled into the slide
function drawPage(ctx, T, n, alpha) {
  const C = A.colors;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, 1920, 1080);
  ctx.fillStyle = C.accent; ctx.fillRect(120, 99, 6, 22);
  text(ctx, "Sales review", "eyebrow", 150, 96);
  text(ctx, String(n), "footnote", 1800, 961, null, "right");
  if (n === 2) {
    text(ctx, "Sales are up", "title", 120, 149);
    const x0 = 120, x1 = 1800, base = 820, top = 330, bw = (x1 - x0) / 12;
    SALES.forEach((v, i) => {
      const p = A.seg(T, S5 + 1.2 + i * 0.06, S5 + 2.0 + i * 0.06), hgt = (base - top) * v / 85 * p;
      ctx.globalAlpha = alpha; ctx.fillStyle = i === 11 ? C.accent : C.line;
      ctx.fillRect(x0 + i * bw + bw * 0.18, base - hgt, bw * 0.64, hgt);
      text(ctx, MONTHS[i], "label", x0 + i * bw + bw / 2, base + 14, i === 11 ? "ink" : "muted", "center");
    });
  } else {
    text(ctx, "Most of the growth came from new customers", "title", 120, 149);
    [["New customers", 1080, "accent"], ["Existing customers", 360, "line"]].forEach(([k, v, c], i) => {
      const y = 420 + i * 240, p = A.seg(T, S5 + 4.6 + i * 0.1, S5 + 5.6 + i * 0.1);
      ctx.globalAlpha = alpha;
      text(ctx, k, "heading", 120, y + 38, "ink");
      ctx.fillStyle = C[c]; ctx.fillRect(560, y, v * p, 120);
    });
  }
}

function drawSlide(ctx, T) {
  const pContent = A.seg(T, S5 + 0.5, S5 + 1.1), pNext = A.seg(T, S5 + 3.8, S5 + 4.6);
  if (pContent <= 0) return;
  // the page grows with the opening file, so the camera seems to move into it
  const p = A.seg(T, S5, S5 + 1.1), x = lerp(DOC.x, SLIDE.x, p), y = lerp(DOC.y, SLIDE.y, p), w = lerp(DOC.w, SLIDE.w, p), h = lerp(DOC.h, SLIDE.h, p);
  const k = w / 1920;
  ctx.save();
  rr(ctx, x, y, w, h, 10); ctx.clip();
  ctx.translate(x, y + (h - 1080 * k) / 2); ctx.scale(k, k);
  // one click: page 2 moves off to the left as page 3 comes in from the right
  if (pNext < 1) { ctx.save(); ctx.translate(-1920 * pNext, 0); drawPage(ctx, T, 2, pContent); ctx.restore(); }
  if (pNext > 0) { ctx.save(); ctx.translate(1920 * (1 - pNext), 0); drawPage(ctx, T, 3, 1); ctx.restore(); }
  ctx.restore();
}

export function draw(ctx, t, api) {
  const i = DUR.findIndex((d) => Math.abs(d - api.duration) < 1e-6);
  const T = START[i] + t;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; // the newer scene paints over the fading older one, so there is no dip at scene edges
  ctx.fillStyle = A.colors.bg; ctx.fillRect(0, 0, A.width, A.height);
  drawChat(ctx, T);
  drawCards(ctx, T);
  drawSlide(ctx, T);
  ctx.restore();
}
