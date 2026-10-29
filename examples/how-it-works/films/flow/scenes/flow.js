// One continuous drawing for all five scenes: request, questions, settings, fold, open.
// Every position is a pure function of api.filmTime. One ease (sine) for every move.

const REQUEST = "Five pages on this year's sales for the leadership team";
const QA = [
  ["Who will be in the room?", "The CEO and six leaders"],
  ["What should they decide?", "Where to add sales staff next year"],
  ["How long do you have?", "Ten minutes, presented live"],
];
const SETTINGS = [
  ["Layout", "Bar chart"],
  ["Title", "West and South drove 65% of sales growth"],
  ["Chart", "Sales growth by region, $ millions"],
  ["Highlight", "West and South"],
  ["Source", "Finance, January to September"],
];
const PAGES = ["Growth by region", "Where to add staff", "Cost of new staff", "Risks to the plan", "Next steps"];
const CAPTIONS = {
  request: "You describe the presentation in plain words",
  questions: "It asks three questions before it writes",
  settings: "Each page becomes a few plain settings",
  fold: "Five pages become one file",
  open: "It opens full screen, one click per page",
};

const lerp = (a, b, p) => a + (b - a) * p;
const lerpRect = (a, b, p) => a.map((v, i) => lerp(v, b[i], p));
// shortcut: the theme's only family is Inter; api exposes roles but not family names, so it is named here
const fontOf = (api, role) => { const R = api.roles[role]; return `${R.weight} ${R.size}px Inter`; };
const lh = (api, role) => api.roles[role].size * api.roles[role].lineHeight;

function wrap(ctx, api, str, role, maxW) {
  ctx.font = fontOf(api, role);
  const lines = []; let cur = "";
  for (const w of str.split(" ")) {
    const next = cur ? cur + " " + w : w;
    if (cur && ctx.measureText(next).width > maxW) { lines.push(cur); cur = w; } else cur = next;
  }
  return lines.concat(cur);
}
const width = (ctx, api, str, role) => { ctx.font = fontOf(api, role); return ctx.measureText(str).width; };

function rrect(ctx, [x, y, w, h], r, fill, stroke, lw = 2) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function withAlpha(ctx, a, fn) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; fn(); ctx.restore(); }

// ---- layout constants (world coordinates; the camera maps world (cx, cy) to screen (960, 630)) ----
const COMPOSER = [340, 480, 1240, 300];
const PANEL = [340, 220, 1240, 820];
const CHAT_ASIDE = { x: 120, y: 425, k: 0.5 };
const SET_PANEL = [800, 290, 1000, 680];
const CARD = { y: 520, w: 300, h: 169, x0: 150, step: 330 };
const FILE = [820, 420, 280, 360];
const SLIDE = [249, 230, 1422, 800];

export function draw(ctx, t, api) {
  const T = api.filmTime, C = api.colors, seg = api.seg;
  const S = Object.fromEntries(api.scenes.map((s) => [s.id, s.start]));

  // ---- camera ----
  const zIn = seg(T, S.questions + 0.2, S.questions + 1.4);      // composer opens into the chat: 1.2 -> 1.0
  const zFile = seg(T, S.open, S.open + 1.5);             // into the file: 1.0 -> 1.8
  const cam = { s: lerp(1.2, 1, zIn) * lerp(1, 1.8, zFile), cx: 960, cy: lerp(630, 600, zFile) };
  const toScreen = ([x, y, w, h]) => [960 + (x - cam.cx) * cam.s, 630 + (y - cam.cy) * cam.s, w * cam.s, h * cam.s];

  ctx.save();
  ctx.translate(960, 630); ctx.scale(cam.s, cam.s); ctx.translate(-cam.cx, -cam.cy);

  // ---- chat: composer, then the conversation ----
  const aside = seg(T, S.settings, S.settings + 1.2);
  const chatAlpha = lerp(1, 0.55, aside) * (1 - seg(T, S.fold, S.fold + 0.8));
  withAlpha(ctx, chatAlpha, () => {
    ctx.save();
    const k = lerp(1, CHAT_ASIDE.k, aside);
    ctx.translate(lerp(PANEL[0], CHAT_ASIDE.x, aside), lerp(PANEL[1], CHAT_ASIDE.y, aside));
    ctx.scale(k, k); ctx.translate(-PANEL[0], -PANEL[1]);
    drawChat(ctx, api, T, S, zIn);
    ctx.restore();
  });

  // ---- one page's settings write themselves ----
  const toCard = seg(T, S.fold, S.fold + 1.2);
  const setIn = seg(T, S.settings + 0.4, S.settings + 1.4);
  const fold = seg(T, S.fold + 4.3, S.fold + 5.3);
  const together = seg(T, S.fold + 3.2, S.fold + 4.3);
  const cardRect = (i) => {
    const row = [CARD.x0 + i * CARD.step, CARD.y, CARD.w, CARD.h];
    const stack = [810 + (4 - i) * 10, CARD.y - (4 - i) * 10, CARD.w, CARD.h];
    const r = lerpRect(row, stack, together);
    // fold: shrink into the file's center
    const fx = FILE[0] + FILE[2] / 2, fy = FILE[1] + FILE[3] / 2, sc = lerp(1, 0.5, fold);
    return [lerp(r[0] + r[2] / 2, fx, fold) - r[2] * sc / 2, lerp(r[1] + r[3] / 2, fy, fold) - r[3] * sc / 2, r[2] * sc, r[3] * sc];
  };
  if (T < S.fold + 0.01) {
    withAlpha(ctx, setIn, () => {
      const [x, y, w, h] = SET_PANEL;
      ctx.save(); ctx.translate(lerp(60, 0, setIn), 0);
      drawSettings(ctx, api, T, S, [x, y, w, h], 1);
      ctx.restore();
    });
  } else {
    // the settings panel becomes page card 1
    const r = lerpRect(SET_PANEL, cardRect(0), toCard);
    const cardsAlpha = 1 - fold;
    // cards 2 to 5 arrive from the right
    for (let i = 4; i >= 1; i--) {
      const a = seg(T, S.fold + 1.0 + i * 0.1, S.fold + 1.8 + i * 0.1);
      const cr = cardRect(i);
      withAlpha(ctx, a * cardsAlpha, () => drawCard(ctx, api, [cr[0] + lerp(60, 0, a), cr[1], cr[2], cr[3]], i));
    }
    withAlpha(ctx, cardsAlpha, () => {
      rrect(ctx, r, 10, C.bg, C.line);
      withAlpha(ctx, 1 - seg(T, S.fold, S.fold + 0.5), () => drawSettings(ctx, api, T, S, r, 1, true));
      withAlpha(ctx, seg(T, S.fold + 0.6, S.fold + 1.2), () => drawCard(ctx, api, r, 0));
    });
    // page names under the row of cards, gone before they slide together
    const labA = seg(T, S.fold + 1.6, S.fold + 2.2) * (1 - seg(T, S.fold + 2.8, S.fold + 3.2));
    withAlpha(ctx, labA, () => PAGES.forEach((p, i) => {
      const cr = cardRect(i);
      api.text(ctx, `${i + 1}  ${p}`, "label", cr[0], cr[1] + cr[3] + 16, {});
    }));
    // the file
    const fileA = seg(T, S.fold + 4.5, S.fold + 5.5) * (1 - seg(T, S.open + 0.6, S.open + 0.9));
    withAlpha(ctx, fileA, () => drawFile(ctx, api, FILE));
    withAlpha(ctx, seg(T, S.fold + 4.9, S.fold + 5.7) * (1 - seg(T, S.open, S.open + 0.5)), () => {
      api.text(ctx, "Sales review", "heading", FILE[0] + FILE[2] / 2, FILE[1] + FILE[3] + 24, { align: "center" });
      api.text(ctx, "5 pages, one file", "label", FILE[0] + FILE[2] / 2, FILE[1] + FILE[3] + 76, { align: "center" });
    });
  }
  ctx.restore();

  // ---- the file opens to a full-screen slide (screen coordinates) ----
  const open = seg(T, S.open + 0.9, S.open + 2.0);
  if (open > 0) {
    const r = lerpRect(toScreen(FILE), SLIDE, open);
    withAlpha(ctx, seg(T, S.open + 0.9, S.open + 1.3), () => rrect(ctx, r, 8, C.bg, C.line));
    const a1 = seg(T, S.open + 1.8, S.open + 2.3) * (1 - seg(T, S.open + 6.5, S.open + 7.0));
    const a2 = seg(T, S.open + 7.0, S.open + 7.5);
    withAlpha(ctx, a1, () => drawSlide1(ctx, api, T, S));
    withAlpha(ctx, a2, () => drawSlide2(ctx, api));
  }

  // ---- caption: still while the camera moves; one fades out before the next fades in ----
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  api.scenes.forEach((s, i) => {
    const last = i === api.scenes.length - 1;
    const a = (i === 0 ? +(T >= 0) : seg(T, s.start, s.start + 0.4)) * (last ? 1 : 1 - seg(T, s.end - 0.4, s.end));
    withAlpha(ctx, a, () => api.text(ctx, CAPTIONS[s.id], "title", 120, 104, {}));
  });
  ctx.restore();
}

function drawChat(ctx, api, T, S, open) {
  const C = api.colors, seg = api.seg;
  const [px, py, pw] = PANEL;
  const box = lerpRect(COMPOSER, PANEL, open);
  rrect(ctx, box, 16, C.bg, C.line);

  // the request types itself into the composer
  const n = Math.round(seg(T, 0.5, 3.3, api.ease.linear) * REQUEST.length);
  const typed = REQUEST.slice(0, n);
  const ui = 1 - seg(T, S.questions - 0.3, S.questions + 0.2);
  withAlpha(ctx, ui, () => {
    api.text(ctx, "New presentation", "label", COMPOSER[0] + 40, COMPOSER[1] + 32, {});
    rrect(ctx, [COMPOSER[0] + COMPOSER[2] - 40 - 150, COMPOSER[1] + COMPOSER[3] - 40 - 64, 150, 64], 10, C.accent);
    api.text(ctx, "Send", "body", COMPOSER[0] + COMPOSER[2] - 40 - 75, COMPOSER[1] + COMPOSER[3] - 40 - 54, { align: "center", color: C.bg });
  });

  // layout of the conversation
  const maxW = 900, pad = [28, 16];
  const bubble = (str, right, y) => {
    const lines = wrap(ctx, api, str, "body", maxW);
    const w = Math.max(...lines.map((l) => width(ctx, api, l, "body"))) + pad[0] * 2;
    const h = lines.length * lh(api, "body") + pad[1] * 2;
    return { lines, x: right ? px + pw - 40 - w : px + 40, y, w, h, right };
  };
  const msgs = []; let y = py + 40;
  const req = bubble(REQUEST, true, y); msgs.push(req); y += req.h + 32;
  QA.forEach(([q, a]) => { const bq = bubble(q, false, y); y += bq.h + 12; const ba = bubble(a, true, y); y += ba.h + 32; msgs.push(bq, ba); });

  // the request: typed text in the composer, then moves into its bubble
  const tx = lerp(COMPOSER[0] + 40, req.x + pad[0], open), ty = lerp(COMPOSER[1] + 88, req.y + pad[1], open);
  // the bubble travels with the text and fills in as it goes
  // the bubble fills and the text turns white quickly, so the moving text never sits at low contrast
  const fill = seg(T, S.questions + 0.2, S.questions + 0.45);
  withAlpha(ctx, fill, () => rrect(ctx, [tx - pad[0], ty - pad[1], req.w, req.h], 14, C.ink));
  withAlpha(ctx, 1 - fill, () => {
    api.text(ctx, typed, "body", tx, ty, {});
    const cw = width(ctx, api, typed, "body");
    if (T < S.questions) { ctx.fillStyle = C.accent; ctx.fillRect(tx + cw + 4, ty + 4, 3, 38); }
  });
  withAlpha(ctx, fill, () => api.text(ctx, REQUEST, "body", tx, ty, { color: C.bg }));

  // three questions, each with its answer
  const at = [1.6, 2.8, 4.2, 5.4, 6.8, 8.0];
  msgs.slice(1).forEach((m, i) => {
    const a = seg(T, S.questions + at[i], S.questions + at[i] + 0.5);
    withAlpha(ctx, a, () => {
      const dy = 16 * (1 - a);
      if (m.right) rrect(ctx, [m.x, m.y + dy, m.w, m.h], 14, C.ink);
      else rrect(ctx, [m.x, m.y + dy, m.w, m.h], 14, C.bg, C.accent, 2);
      m.lines.forEach((l, j) => api.text(ctx, l, "body", m.x + pad[0], m.y + dy + pad[1] + j * lh(api, "body"), { color: m.right ? C.bg : C.ink }));
    });
  });
}

function drawSettings(ctx, api, T, S, [x, y, w, h], scale, frozen) {
  const C = api.colors, seg = api.seg;
  ctx.save();
  // when it shrinks into a card, scale its contents with the box
  const k = w / SET_PANEL[2];
  ctx.translate(x, y); ctx.scale(k, k);
  if (!frozen) rrect(ctx, [0, 0, SET_PANEL[2], SET_PANEL[3]], 16, C.bg, C.line);
  api.text(ctx, "Page 1 settings", "heading", 48, 48, {});
  ctx.fillStyle = C.line; ctx.fillRect(48, 124, SET_PANEL[2] - 96, 2);
  SETTINGS.forEach(([key, val], i) => {
    const t0 = S.settings + 1.6 + i * 1.1, ly = 170 + i * 100;
    const a = seg(T, t0, t0 + 0.3);
    if (a <= 0) return;
    const n = Math.round(seg(T, t0, t0 + 0.8, api.ease.linear) * val.length);
    withAlpha(ctx, a, () => {
      api.text(ctx, key, "label", 48, ly + 7, {});
      api.text(ctx, val.slice(0, n), "body", 260, ly, {});
      if (n < val.length) { ctx.fillStyle = C.accent; ctx.fillRect(260 + width(ctx, api, val.slice(0, n), "body") + 4, ly + 4, 3, 38); }
    });
  });
  ctx.restore();
}

// a small page: the chart page gets a mini chart; the others get title and text lines
function drawCard(ctx, api, [x, y, w, h], i) {
  const C = api.colors, k = w / CARD.w;
  rrect(ctx, [x, y, w, h], 10 * k, C.bg, i === 0 ? C.accent : C.line, 2);
  ctx.fillStyle = C.ink; ctx.fillRect(x + 20 * k, y + 22 * k, 150 * k, 10 * k);
  if (i === 0) {
    const vals = api.data["sales-growth.csv"].map((r) => +r.growth), max = Math.max(...vals);
    vals.forEach((v, j) => {
      const bh = 80 * k * v / max;
      ctx.fillStyle = j < 2 ? C.accent : C.line;
      ctx.fillRect(x + (20 + j * 50) * k, y + (138 * k) - bh, 34 * k, bh);
    });
  } else {
    ctx.fillStyle = C.line;
    [52, 76, 100].forEach((ly, j) => ctx.fillRect(x + 20 * k, y + ly * k, (j === 2 ? 140 : 220) * k, 8 * k));
  }
}

function drawFile(ctx, api, [x, y, w, h]) {
  const C = api.colors, f = 50;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w - f, y); ctx.lineTo(x + w, y + f); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
  ctx.fillStyle = C.bg; ctx.fill(); ctx.strokeStyle = C.accent; ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w - f, y); ctx.lineTo(x + w - f, y + f); ctx.lineTo(x + w, y + f); ctx.stroke();
}

function drawSlide1(ctx, api, T, S) {
  const C = api.colors, [x0, y0, W] = SLIDE;
  const rows = api.data["sales-growth.csv"], max = Math.max(...rows.map((r) => +r.growth));
  api.text(ctx, "West and South drove 65% of sales growth", "heading", x0 + 64, y0 + 56, {});
  api.text(ctx, "Sales growth by region, $ millions", "label", x0 + 64, y0 + 132, {});
  const grow = api.seg(T, S.open + 2.3, S.open + 3.5);
  const bw = 180, left = x0 + 64, span = W - 128, step = (span - bw) / (rows.length - 1), base = y0 + 630, maxH = 360;
  rows.forEach((r, j) => {
    const bx = left + j * step, bh = maxH * (+r.growth / max) * grow, hi = j < 2;
    ctx.fillStyle = hi ? C.accent : C.line; ctx.fillRect(bx, base - bh, bw, bh);
    withAlpha(ctx, api.seg(T, S.open + 3.3, S.open + 3.8), () =>
      api.text(ctx, (+r.growth).toFixed(1), "body", bx + bw / 2, base - bh - 54, { align: "center", color: hi ? C.accent : C.ink }));
    api.text(ctx, r.region, "label", bx + bw / 2, base + 14, { align: "center" });
  });
  api.text(ctx, "Source: Finance, January to September", "footnote", x0 + 64, y0 + 736, {});
  api.text(ctx, "1 / 5", "footnote", x0 + W - 64, y0 + 736, { align: "right" });
}

function drawSlide2(ctx, api) {
  const C = api.colors, [x0, y0, W] = SLIDE;
  api.text(ctx, "Add 12 sales staff in the West and South next year", "heading", x0 + 64, y0 + 56, {});
  api.text(ctx, "12", "number", x0 + 64, y0 + 300, {});
  api.text(ctx, "new sales staff next year", "label", x0 + 64, y0 + 440, {});
  ctx.fillStyle = C.line; ctx.fillRect(x0 + 560, y0 + 260, 2, 380);
  const lines = ["7 in the West, hired by March", "5 in the South, hired by April", "The two regions grew $9.1 million this year"];
  lines.forEach((l, i) => api.text(ctx, l, "body", x0 + 620, y0 + 290 + i * 110, {}));
  api.text(ctx, "Source: sales hiring plan; growth from Finance, January to September", "footnote", x0 + 64, y0 + 736, {});
  api.text(ctx, "2 / 5", "footnote", x0 + W - 64, y0 + 736, { align: "right" });
}
