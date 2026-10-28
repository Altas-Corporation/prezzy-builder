// The whole film as one continuous drawing: chat, settings, page cards, file, and the opened deck.
// Everything is laid out in one "world"; a module-owned camera moves through it, captions stay fixed on screen.
// Pure in t: every value below is a function of api.filmTime and the scene start times recorded in setup.

const S = {}; // scene id -> start time in film seconds, recorded once per scene in setup
const FAMILY = 'Inter'; // shortcut: api has no measure helper, so fonts are rebuilt from the role; read the theme family if the font changes

export function setup(api) { S[api.scene] = api.filmTime; }

// ---- layout, world pixels ----
const CHAT = { x: 410, y: 66, w: 1100, h: 748 };
const PAD = 30, BH = 76; // bubble padding and height
const REQUEST = 'Five pages on this year’s sales for the leadership team';
const QA = [
  ['Who is in the room?', 'The CEO and seven leaders'],
  ['What should they decide?', 'Which regions get more budget'],
  ['How long do you have?', 'Ten minutes'],
];
const Y = { ask: 102, q: [218, 422, 626], a: [310, 514, 718] };
const CARD = { x: 1720, y: 236, w: 700, h: 404 };
const LINES = [['Title:', 'Sales up 38% since January'], ['Chart:', 'Sales by month'], ['Arrives:', 'Fades in']];
const CAPTIONS = {
  ask: 'You describe the meeting in one sentence',
  questions: 'It asks three questions before writing anything',
  settings: 'Each page becomes a few lines anyone can read',
  build: 'One build turns the pages into a single file',
  open: 'You present it one click at a time',
};
const MINI = { w: 320, h: 180, gap: 28 };
const FILE = { cx: 1560, cy: 446, w: 480, h: 270 };
const ZOOM = 3; // FILE at ZOOM is 1440 x 810 on screen
// slides inside the file, drawn on a 1440 x 810 page; only slides 1 and 2 are ever seen full size
const SLIDES = [
  { title: 'Sales up 38% since January', label: 'Sales by month, thousands of dollars', bars: [310, 325, 318, 340, 352, 349, 365, 372, 380, 395, 401, 428], names: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ') },
  { title: 'West and South drove 65% of growth', label: 'Share of this year’s sales growth', rows: [['West and South', 0.65], ['North and East', 0.35]] },
  { title: 'The West grew fastest', label: 'Growth by region', bars: [4, 6, 5, 11], names: ['North', 'South', 'East', 'West'] },
  { title: 'Prices held steady', label: 'Average price by quarter', bars: [52, 53, 52, 53], names: ['Q1', 'Q2', 'Q3', 'Q4'] },
  { title: 'Fund two regions next year', label: 'Budget ask, thousands of dollars', bars: [120, 180], names: ['West', 'South'] },
];

export function draw(ctx, _t, api) {
  const T = api.filmTime, C = api.colors, seg = api.seg;
  const at = (id, a, b) => seg(T, S[id] + a, S[id] + b); // eased 0..1 inside a scene's own clock
  const lin = (id, a, b) => seg(T, S[id] + a, S[id] + b, api.ease.linear);
  const font = (r) => { const R = api.roles[r]; return `${R.weight} ${R.size}px '${FAMILY}'`; };
  const measure = (s, r) => { ctx.font = font(r); return ctx.measureText(s).width; };
  const text = (s, r, x, y, a, color, align) => { if (a <= 0) return; ctx.globalAlpha = a; api.text(ctx, s, r, x, y, { color, align }); };
  const box = (x, y, w, h, r, fill, stroke, lw, a) => {
    if (a <= 0) return;
    ctx.globalAlpha = a; ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  };
  const caret = (x, y, a) => box(x + 3, y + 4, 3, 38, 1.5, C.accent, null, 0, a);
  const typed = (s, p) => s.slice(0, Math.round(p * s.length));
  const arrive = (p) => 12 * (1 - p); // the same small rise for everything that appears

  // ---- camera: pan right in scene 3, move into the file in scene 5 ----
  // close on the request, out to the whole chat, across to the settings, then into the file
  // (at full zoom the file sits 95 px above the frame's middle, leaving the caption its row)
  const pan = at('settings', 0, 1.8), zoom = at('open', 0.3, 2.5);
  let [cx, cy, s] = [1024, 230, 1.5];
  for (const [p, to] of [[at('questions', 0, 1.6), [960, 460, 1]], [pan, [1560, 460, 1]], [zoom, [FILE.cx, FILE.cy + 95 / ZOOM, ZOOM]]])
    [cx, cy, s] = [cx + (to[0] - cx) * p, cy + (to[1] - cy) * p, s * Math.pow(to[2] / s, p)];
  ctx.save();
  ctx.setTransform(s, 0, 0, s, api.width / 2 - cx * s, api.height / 2 - cy * s);

  // ---- chat ----
  const chatA = (1 - 0.65 * pan) * (1 - at('build', 0, 0.3));
  if (chatA > 0) {
    const right = CHAT.x + CHAT.w - 36, left = CHAT.x + 36;
    // the request types into its bubble
    // typed into a light box, then sent: the box turns into a dark message bubble
    const p = lin('ask', 0.5, 3.3), shown = typed(REQUEST, p), sent = at('ask', 3.7, 4.05);
    const rw = measure(REQUEST, 'body') + PAD * 2 + 6, rx = right - rw;
    box(rx, Y.ask, rw, BH, 22, C.panel, C.line, 2, chatA * (1 - sent));
    text(shown, 'body', rx + PAD, Y.ask + 15, chatA * (1 - sent), C.ink);
    box(rx, Y.ask, rw, BH, 22, C.ink, null, 0, chatA * sent);
    text(shown, 'body', rx + PAD, Y.ask + 15, chatA * sent, C.bg);
    if (T < S.ask + 3.6) caret(rx + PAD + measure(shown, 'body'), Y.ask + 15, chatA);
    // three questions, each with its answer
    QA.forEach(([q, ans], i) => {
      const qa = at('questions', 0.3 + i * 2.2, 0.8 + i * 2.2), aa = at('questions', 1.2 + i * 2.2, 1.7 + i * 2.2);
      const qw = measure(q, 'body') + PAD * 2, aw = measure(ans, 'body') + PAD * 2;
      box(left, Y.q[i] + arrive(qa), qw, BH, 22, C.panel, null, 0, qa * chatA);
      text(q, 'body', left + PAD, Y.q[i] + 15 + arrive(qa), qa * chatA, C.ink);
      box(right - aw, Y.a[i] + arrive(aa), aw, BH, 22, C.ink, null, 0, aa * chatA);
      text(ans, 'body', right - aw + PAD, Y.a[i] + 15 + arrive(aa), aa * chatA, C.bg);
    });
  }

  // ---- the settings card, which becomes page card 1 ----
  const cardIn = at('settings', 1.0, 1.8), morph = at('build', 0, 0.8);
  const row = (i) => ({ x: FILE.cx - (5 * MINI.w + 4 * MINI.gap) / 2 + i * (MINI.w + MINI.gap), y: FILE.cy - MINI.h / 2 });
  const together = at('build', 1.9, 3.1), fold = at('build', 3.1, 4.3);
  // card i: row position -> stacked behind card 1 -> grown into the file
  const cardBox = (i) => {
    const r = row(i), st = { x: FILE.cx - MINI.w / 2 + i * 12, y: FILE.cy - MINI.h / 2 + i * 12 };
    const x = r.x + (st.x - r.x) * together, y = r.y + (st.y - r.y) * together;
    const w = MINI.w + (FILE.w - MINI.w) * fold, h = MINI.h + (FILE.h - MINI.h) * fold;
    const fx = FILE.cx - FILE.w / 2, fy = FILE.cy - FILE.h / 2;
    return { x: x + (fx - x) * fold, y: y + (fy - y) * fold, w, h };
  };
  if (T < S.build + 1.0 && cardIn > 0) {
    const c1 = cardBox(0), m = morph;
    const b = { x: CARD.x + (c1.x - CARD.x) * m, y: CARD.y + (c1.y - CARD.y) * m, w: CARD.w + (c1.w - CARD.w) * m, h: CARD.h + (c1.h - CARD.h) * m };
    const a = cardIn * (1 - at('build', 0.6, 1.0));
    box(b.x, b.y + arrive(cardIn), b.w, b.h, 24 - 18 * m, C.bg, C.line, 2, a);
    // page 1 itself shows through as its settings card shrinks into a page card
    const pa = a * at('build', 0.25, 0.55);
    if (pa > 0) slide(ctx, api, 0, b.x + 2, b.y + 2, b.w - 4, 0, pa);
    const ta = cardIn * (1 - at('build', 0, 0.3));
    if (ta > 0) {
      const x = CARD.x + 52, y = CARD.y + 44 + arrive(cardIn);
      text('Page 1', 'eyebrow', x, y, ta);
      box(x, y + 58, CARD.w - 104, 2, 0, C.line, null, 0, ta);
      LINES.forEach(([k, v], i) => {
        const p = lin('settings', 2.1 + i * 1.5, 3.0 + i * 1.5), full = `${k} ${v}`, shown = typed(full, p), ly = y + 104 + i * 92;
        if (p <= 0) return;
        text(shown.slice(0, k.length), 'body', x, ly, ta, C.muted);
        if (shown.length > k.length) text(shown.slice(k.length), 'body', x + measure(k, 'body'), ly, ta, C.ink);
        if (p < 1 || (i === 2 && T < S.settings + 6.2)) caret(x + measure(shown, 'body'), ly, ta);
      });
    }
  }

  // ---- five page cards slide together and fold into one file ----
  const cardsA = at('build', 0.5, 1.0);
  if (cardsA > 0 && T >= S.build) {
    for (let i = 4; i >= 0; i--) {
      const b = cardBox(i), behind = i > 0 ? 1 - fold : 1;
      const a = cardsA * behind;
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      slide(ctx, api, i, b.x, b.y, b.w, i === 0 ? 1 : 0, a);
      const frame = i === 0 ? mix(C.line, C.accent, fold) : C.line;
      box(b.x, b.y, b.w, b.h, 6, null, frame, 2 + fold, a * (1 - zoom));
    }
    // the file: its corner folds down and its name appears under it
    const fa = at('build', 3.9, 4.5) * (1 - at('open', 0, 0.5));
    if (fa > 0) {
      const fx = FILE.cx + FILE.w / 2, fy = FILE.cy - FILE.h / 2, k = 40;
      ctx.globalAlpha = fa;
      ctx.fillStyle = C.bg; ctx.beginPath(); ctx.moveTo(fx - k - 2, fy - 3); ctx.lineTo(fx + 3, fy - 3); ctx.lineTo(fx + 3, fy + k + 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = C.accent; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(fx - k, fy); ctx.lineTo(fx - k, fy + k); ctx.lineTo(fx, fy + k); ctx.closePath(); ctx.stroke();
      text('sales-review.html', 'heading', FILE.cx, FILE.cy + FILE.h / 2 + 32 + arrive(fa), fa, C.accent, 'center');
    }
    // inside the file: a quiet screen edge, then one click to slide 2
    const screenA = zoom;
    if (screenA > 0) box(FILE.cx - FILE.w / 2, FILE.cy - FILE.h / 2, FILE.w, FILE.h, 6 / s, null, C.line, 2 / s, screenA);
    const next = at('open', 5.0, 5.7);
    if (next > 0) { ctx.globalAlpha = next; slide(ctx, api, 1, FILE.cx - FILE.w / 2, FILE.cy - FILE.h / 2, FILE.w, 1, next); }
  }
  ctx.restore();

  // ---- caption, fixed on screen; one fades out before the next fades in ----
  const ids = Object.keys(CAPTIONS);
  ids.forEach((id, i) => {
    const end = ids[i + 1] ? S[ids[i + 1]] : Infinity;
    const a = (i === 0 ? 1 : seg(T, S[id] + 0.1, S[id] + 0.6)) * (1 - seg(T, end - 0.4, end));
    text(CAPTIONS[id], 'heading', api.width / 2, api.height - 150, a, C.ink, 'center');
  });
}

// one page of the finished deck, drawn on a 1440 x 810 page scaled to width w
function slide(ctx, api, i, x, y, w, pageNum, a) {
  const C = api.colors, d = SLIDES[i], k = w / 1440;
  ctx.save();
  ctx.translate(x, y); ctx.scale(k, k);
  ctx.globalAlpha = a;
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, 1440, 810);
  ctx.fillStyle = C.accent; ctx.fillRect(80, 76, 6, 22);
  api.text(ctx, 'This year’s sales', 'eyebrow', 106, 72);
  api.text(ctx, d.title, 'title', 80, 112);
  api.text(ctx, d.label, 'label', 80, 230);
  if (d.bars) {
    const n = d.bars.length, max = Math.max(...d.bars), top = 300, base = 680, gap = n > 6 ? 24 : 64;
    const bw = (1280 - gap * (n - 1)) / n;
    d.bars.forEach((v, j) => {
      const h = (base - top) * v / max, bx = 80 + j * (bw + gap), hi = j === n - 1;
      ctx.fillStyle = hi ? C.accent : C.line; ctx.fillRect(bx, base - h, bw, h);
      api.text(ctx, d.names[j], 'label', bx + bw / 2, base + 10, { align: 'center' });
      if (hi) api.text(ctx, String(v), 'label', bx + bw / 2, base - h - 40, { align: 'center', color: C.accent });
    });
  } else {
    d.rows.forEach(([name, v], j) => {
      const ry = 330 + j * 170, bw = 860 * v;
      api.text(ctx, name, 'body', 80, ry + 22);
      ctx.fillStyle = j === 0 ? C.accent : C.line; ctx.fillRect(440, ry, bw, 90);
      api.text(ctx, `${Math.round(v * 100)}%`, 'heading', 440 + bw + 24, ry + 23, { color: j === 0 ? C.accent : C.muted });
    });
  }
  api.text(ctx, 'Sample data for illustration', 'footnote', 80, 752);
  if (pageNum) api.text(ctx, `${i + 1} / 5`, 'footnote', 1360, 752, { align: 'right' });
  ctx.restore();
}

// blend two hex colors, p from 0 to 1
function mix(h1, h2, p) {
  const c = (h, o) => parseInt(h.slice(o, o + 2), 16);
  const v = [1, 3, 5].map((o) => Math.round(c(h1, o) + (c(h2, o) - c(h1, o)) * p));
  return `rgb(${v.join(',')})`;
}
