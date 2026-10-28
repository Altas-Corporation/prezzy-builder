// The whole film as one drawing of film time T (api.filmTime), so pages, rows and dots persist across scenes.
// Pure in T: no clock, no scheduling, no randomness. Data and layout are built once in setup().

// scene starts, must match film.yaml durations (3.4, 6.2, 4.8, 4.8, 3.6, 5.0, 6.0, 5.2)
const [S1, S2, S3, S4, S5, S6, S7, S8] = [0, 3.4, 9.6, 14.4, 19.2, 22.8, 27.8, 33.8];

// towns.csv from the agent, verbatim (town, population, nearest gym, miles)
const CSV = `Dray Cross,15700,Basecamp Bouldering,13.4
Kittle Point,8300,Ridgeline Climbing Center,9.8
Tallow Falls,4200,Granite Loft,6.8
Heron Point,8600,Ridgeline Climbing Center,11.8
Pikemere,11500,Northwall Sedgemere,11.1
Tern Hill,23600,Ridgeline Climbing Center,16.0
Plover Ridge,44100,Saltmarsh Climbing,41
Bramble Falls,10100,Ridgeline Climbing Center,7.3
Kittle Landing,3000,Granite Loft,19.4
Furzewick,9300,Northwall Brackenwick,23.4
Lark Falls,3800,Northwall Tarnbridge,13.5
Siskin Point,3900,Northwall Brackenwick,31.9
Marrow Hill,47300,Granite Loft,28
Dray Ridge,16100,Granite Loft,11.3
Gorse Bay,5800,Northwall Brackenwick,18.4
Shale Ford,16500,Basecamp Bouldering,36.8
Tallow Point,13300,Ridgeline Climbing Center,16.9
Sable Hill,5800,Cragside Bouldering,7.4
Kittlemere,5300,Northwall Quill Point,28.5
Thriftwick,9300,Ridgeline Climbing Center,11.5
Dray Green,23800,Northwall Quill Point,22.8
Linden Cross,32100,Basecamp Bouldering,2.1
Bramble Landing,16300,Northwall Brackenwick,6.0
Wyre Point,6900,Granite Loft,6.4
Rowan Cross,12000,Saltmarsh Climbing,26.5
Kestrel Bay,54900,Saltmarsh Climbing,36
Yarrow Falls,6700,Northwall Brackenwick,6.7
Shale Hill,14700,Northwall Brackenwick,26.1
Sorrel Springs,29700,Cragside Bouldering,1.0
Tansy Junction,15000,Summit Box Climbing,22.4
Yarrowmere,10500,Summit Box Climbing,12.2
Juniper Falls,5900,Cragside Bouldering,42.5
Shalebridge,4200,Granite Loft,14.7
Tallow Bay,3200,Northwall Brackenwick,14.9
Bittern Point,6100,Northwall Sedgemere,6.5
Shale Hollow,11000,Basecamp Bouldering,10.1
Pike Hollow,20500,Summit Box Climbing,29.5
Shale Green,13500,Basecamp Bouldering,20.5
Furze Hollow,2400,Granite Loft,47.6
Siskin Falls,6200,Granite Loft,4.4
Merlin Landing,34500,Northwall Brackenwick,16.6
Sable Ridge,2900,Summit Box Climbing,19.7
Juniper Bay,24400,Granite Loft,22.4
Dray Hill,5900,Granite Loft,11.8
Crake Ford,26900,Basecamp Bouldering,15.6
Tarnbridge,18300,Northwall Tarnbridge,2.9
Ternmere,9100,Northwall Sedgemere,43.2
Hob Point,18400,Basecamp Bouldering,35.1
Vetch Hollow,19200,Basecamp Bouldering,12.4
Gorse Cross,7200,Northwall Tarnbridge,10.4
Peat Hill,3700,Northwall Tarnbridge,40.7
Bramble Hill,8800,Saltmarsh Climbing,10.7
Linnet Hollow,4800,Northwall Quill Point,19.3
Heron Landing,7700,Northwall Sedgemere,34.9
Wyre Ridge,9000,Northwall Quill Point,22.4
Rowan Hollow,2700,Cragside Bouldering,13.0
Lark Ridge,14300,Ridgeline Climbing Center,7.5
Dray Springs,4500,Northwall Brackenwick,9.2
Thrift Hill,16300,Granite Loft,22.6
Mossmere,14200,Cragside Bouldering,33.7
Thrift Point,11100,Saltmarsh Climbing,7.3
Wyremere,20500,Saltmarsh Climbing,9.9
Sedgemere,25500,Northwall Sedgemere,0.5
Tern Landing,21200,Cragside Bouldering,4.1
Fallowbridge,6400,Summit Box Climbing,10.5
Brackenwick,19000,Northwall Brackenwick,0.6
Rowan Green,1200,Northwall Tarnbridge,9.8
Furze Hill,4600,Summit Box Climbing,36.1
Rush Junction,16400,Northwall Brackenwick,6.0
Crakemere,6900,Summit Box Climbing,4.6
Teasel Cross,42500,Basecamp Bouldering,39
Bramble Ridge,2400,Granite Loft,13.3
Larkbridge,8800,Saltmarsh Climbing,21.2
Fennel Point,15900,Granite Loft,23.4
Rush Bay,2500,Granite Loft,39.7
Heron Green,4000,Summit Box Climbing,20.4
Larch Hollow,36500,Summit Box Climbing,2.1
Lark Green,17400,Basecamp Bouldering,42.2
Pellham Junction,26700,Granite Loft,2.4
Osier Landing,6900,Northwall Sedgemere,6.3
Dunlin Bay,41700,Saltmarsh Climbing,29
Brack Hollow,11400,Cragside Bouldering,42.2
Bittern Springs,2900,Basecamp Bouldering,23.6
Tallow Cross,7500,Cragside Bouldering,34.7
Rookmere,40400,Summit Box Climbing,34
Vetch Falls,1900,Northwall Quill Point,21.1
Pike Junction,19000,Northwall Sedgemere,39.9
Crake Springs,26300,Ridgeline Climbing Center,45.4
Bittern Ford,57600,Summit Box Climbing,8.4
Alder Falls,61200,Basecamp Bouldering,31
Brack Ridge,23000,Granite Loft,19.8
Fennel Hollow,9400,Northwall Sedgemere,16.7
Tern Ridge,18700,Cragside Bouldering,15.5
Linnet Junction,9200,Granite Loft,39.3
Lark Bay,9700,Saltmarsh Climbing,4.3
Merlin Hill,5900,Granite Loft,8.8
Furze Falls,4200,Ridgeline Climbing Center,10.2
Tallow Ridge,3400,Northwall Tarnbridge,16.3
Fallow Hollow,15500,Basecamp Bouldering,46.3
Hollis Ford,27100,Ridgeline Climbing Center,2.0
Kittlebridge,11100,Saltmarsh Climbing,13.1
Cinder Ford,43200,Cragside Bouldering,27
Corrie Hill,4600,Saltmarsh Climbing,27.5
Thrift Falls,6200,Ridgeline Climbing Center,20.3
Rowan Landing,19300,Ridgeline Climbing Center,13.9
Tallowbridge,10700,Summit Box Climbing,9.0
Quill Point,31700,Northwall Quill Point,0.7
Tansy Landing,6600,Cragside Bouldering,4.3
Tansybridge,13700,Cragside Bouldering,30.4
Siskin Ford,2200,Northwall Tarnbridge,18.5
Crake Point,23400,Northwall Brackenwick,23.6
Linnet Ridge,12700,Cragside Bouldering,9.9
Osier Point,14200,Northwall Brackenwick,41.2
Corrie Ford,11500,Ridgeline Climbing Center,41.2
Emberwick,6300,Basecamp Bouldering,18.2
Thistle Green,45800,Ridgeline Climbing Center,33
Rowanbridge,3600,Ridgeline Climbing Center,4.9
Peat Junction,14300,Granite Loft,13.0
Gannet Landing,25400,Saltmarsh Climbing,0.9
Fallow Bay,11100,Granite Loft,17.1`;

const QUESTION = "Find towns in our region that could support a new gym.";
const FONT = "Inter";
const PAGE = { w: 1440, h: 900 };
const FULL = { f: [720, 450], p: [960, 470], s: 0.9 };
// per page: zoom target, thumb slot, the highlighted value's box and anchor (page px)
const PAGES = [
  { zoom: { f: [646, 252], p: [960, 470], s: 1.9 }, tx: 394, box: [1022, 220, 64, 28], val: { s: "31 mi", x: 1077, y: 234, size: 15, align: "right" } },
  { zoom: { f: [560, 511], p: [960, 450], s: 1.3 }, tx: 960, box: [80, 686, 232, 82], val: { s: "Basecamp Bouldering", x: 92, y: 702, size: 16, align: "left" } },
  { zoom: { f: [428, 262], p: [960, 470], s: 2.0 }, tx: 1526, box: [466, 236, 342, 37], val: { s: "61,200", x: 793, y: 254, size: 15, align: "right" } },
];
// when each page enters, zooms in, lights its value, and pulls back to its thumb
const TL = [
  { in: S2 + 0.5, z0: S2 + 2.0, z1: S2 + 3.5, h: S2 + 3.5, b0: S2 + 4.8, b1: S2 + 6.2 },
  { in: S3, z0: S3 + 0.7, z1: S3 + 2.1, h: S3 + 2.1, b0: S3 + 3.3, b1: S3 + 4.8 },
  { in: S4, z0: S4 + 0.7, z1: S4 + 2.1, h: S4 + 2.1, b0: S4 + 3.3, b1: S4 + 4.8 },
];
const THUMB = { y: 267, s: 0.38 };
// table: four columns across the frame width, body text
const COL = [{ x: 144, a: "left" }, { x: 860, a: "right" }, { x: 980, a: "left" }, { x: 1776, a: "right" }];
const HEAD = ["Town", "Population", "Nearest climbing gym", "Distance"];
const ROW_H = 60, VIS = 11, HEAD_H = 50;
// dots: one per town, 20 x 6 across the frame width
const GRID = { cols: 20, x0: 150, x1: 1770, y0: 150, dy: 90, r: 30 };

let A = null, D = null;
const lerp = (a, b, p) => a + (b - a) * p;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, p) => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(lerp(v, y[i], p)).toString(16).padStart(2, "0")).join(""); };

export function setup(api) {
  A = api;
  if (D) return; // one module instance serves every scene
  const rows = CSV.split("\n").map((l) => { const [town, pop, gym, mi] = l.split(","); return { town, pop: +pop, gym, mi: +mi }; });
  // Alder Falls is the town the film follows, so it is the first row; the rest keep the agent's order
  const ai = rows.findIndex((r) => r.town === "Alder Falls");
  rows.unshift(rows.splice(ai, 1)[0]);
  rows.forEach((r, i) => {
    r.ok = r.pop >= 40000 && r.mi > 25;
    r.cells = [r.town, r.pop.toLocaleString("en-US"), r.gym, Math.round(r.mi) + " mi"];
    r.gx = GRID.x0 + (i % GRID.cols) * (GRID.x1 - GRID.x0) / (GRID.cols - 1);
    r.gy = GRID.y0 + Math.floor(i / GRID.cols) * GRID.dy;
  });
  const ok = rows.filter((r) => r.ok);
  if (rows.length !== 120 || ok.length !== 9) throw new Error("towns data: expected 120 rows and 9 qualifying");
  ok.forEach((r, j) => (r.lit = j));
  D = { rows, ok, rank: [...ok].sort((a, b) => b.pop - a.pop).slice(0, 3) };
}

// ---------- helpers ----------
function txt(ctx, s, x, y, size, weight, color, align = "left") {
  ctx.font = weight + " " + size + "px " + FONT; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
const C = () => A.colors;

// a placement is a page point f shown at screen point p with scale s; scale moves geometrically
function between(a, b, p) {
  return { f: [lerp(a.f[0], b.f[0], p), lerp(a.f[1], b.f[1], p)], p: [lerp(a.p[0], b.p[0], p), lerp(a.p[1], b.p[1], p)], s: a.s * Math.pow(b.s / a.s, p) };
}
function place(k, T) {
  const tl = TL[k], pg = PAGES[k];
  const thumb = { f: [720, 450], p: [pg.tx, THUMB.y], s: THUMB.s };
  let pl = between(FULL, pg.zoom, A.seg(T, tl.z0, tl.z1));
  pl = between(pl, thumb, A.seg(T, tl.b0, tl.b1));
  return { s: pl.s, x: pl.p[0] - pl.f[0] * pl.s, y: pl.p[1] - pl.f[1] * pl.s };
}
const toScreen = (pl, x, y) => [pl.x + x * pl.s, pl.y + y * pl.s];

// ---------- the three pages, drawn in page pixels (1440 x 900), simplified from the agent's screenshots ----------
function searchPage(ctx, T, hl) {
  const c = C(), ink = c.ink, mut = c.muted, ln = c.line;
  ctx.fillStyle = c.bg; ctx.fillRect(0, 0, PAGE.w, PAGE.h);
  // query bar: drawn by the question box until it lands here
  if (T >= S2 + 1.2) {
    rr(ctx, 40, 20, 640, 46, 8); ctx.strokeStyle = mix(ln, mut, 0.3); ctx.lineWidth = 1.2; ctx.stroke();
    searchIcon(ctx, 68, 43, mut);
    txt(ctx, "climbing gym near Alder Falls", 89, 43, 16, 400, ink);
  }
  ctx.fillStyle = ln; ctx.fillRect(0, 86, PAGE.w, 1); ctx.fillRect(0, 129, PAGE.w, 1);
  [["All", 196], ["Maps", 244], ["Images", 309], ["News", 388]].forEach(([s, x], i) => txt(ctx, s, x, 107, 14, i ? 400 : 600, i ? mut : ink));
  ctx.fillStyle = ink; ctx.fillRect(196, 126, 20, 2);
  // contents arrive with the sheet, so no frame shows an empty page
  const a0 = S2 + 0.45;
  const show = (i) => A.seg(T, a0 + i * 0.05, a0 + i * 0.05 + 0.4);
  ctx.globalAlpha = show(0);
  txt(ctx, "About 18,400 results", 196, 153, 13, 400, mut);
  rr(ctx, 196, 177, 900, 160, 10); ctx.strokeStyle = ln; ctx.lineWidth = 1.2; ctx.stroke();
  txt(ctx, "Places near Alder Falls", 215, 200, 15, 600, ink);
  [["Basecamp Bouldering", "Climbing gym · Linden Cross", "31 mi"], ["Ridgeline Climbing Center", "Climbing gym · Hollis Ford", "38 mi"], ["Granite Loft", "Bouldering gym · Pellham Junction", "44 mi"]].forEach(([n, m, d], i) => {
    const y = 234 + i * 35;
    ctx.globalAlpha = show(1 + i);
    if (i) { ctx.fillStyle = ln; ctx.fillRect(215, y - 17, 862, 1); }
    ctx.font = "600 15px " + FONT; const w = ctx.measureText(n).width;
    txt(ctx, n, 215, y, 15, 600, ink);
    txt(ctx, m, 215 + w + 10, y, 14, 400, mut);
    if (i) txt(ctx, d, 1077, y, 14, 600, ink, "right");
  });
  ctx.globalAlpha = show(1);
  value(ctx, PAGES[0], hl, T);
  [["basecampbouldering.example", "Basecamp Bouldering | Linden Cross climbing gym", "Bouldering for all levels in Linden Cross. Day passes, memberships and intro classes."],
   ["ridgelineclimbing.example › hollis-ford", "Ridgeline Climbing Center - Hollis Ford", "Top rope, lead and bouldering under one roof. Open seven days a week."],
   ["wrencountyguide.example › things-to-do › alder-falls", "Things to do in Alder Falls: indoor sports and fitness", "Alder Falls has gyms and pools, but the nearest climbing wall is in Linden Cross."],
   ["granitelofts.example", "Granite Loft | Bouldering in Pellham Junction", "A small bouldering gym with fresh problems every week and a kids' wall."],
   ["climbersforum.example › threads › alder-falls-gym", "Any climbing gym coming to Alder Falls?", "We drive 31 miles to Linden Cross every weekend. Anyone heard of plans closer to town?"]].forEach(([u, h, p], i) => {
    const y = 366 + i * 83;
    ctx.globalAlpha = show(4 + i);
    txt(ctx, u, 196, y, 13, 400, mut);
    txt(ctx, h, 196, y + 21, 19, 400, ink);
    txt(ctx, p, 196, y + 44, 14, 400, mut);
  });
  ctx.globalAlpha = 1;
}
function searchIcon(ctx, x, y, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + 7.5, y + 7.5); ctx.stroke();
}

function gymPage(ctx, T, hl) {
  const c = C(), ink = c.ink, mut = c.muted, tint = c.card;
  ctx.fillStyle = tint; ctx.fillRect(0, 0, PAGE.w, PAGE.h);
  txt(ctx, "BASECAMP", 64, 34, 22, 600, ink);
  ctx.font = "600 22px " + FONT; txt(ctx, "BOULDERING", 64 + ctx.measureText("BASECAMP ").width, 34, 22, 600, mix(ink, c.bg, 0.45));
  [["Visit", 1009], ["Prices", 1077], ["Classes", 1158], ["Kids", 1250], ["Contact", 1317]].forEach(([s, x]) => txt(ctx, s, x, 34, 15, 400, ink));
  // hero band with two ridgelines
  ctx.fillStyle = ink; ctx.fillRect(0, 69, PAGE.w, 520);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 69, PAGE.w, 520); ctx.clip();
  ctx.fillStyle = mix(ink, c.bg, 0.16); ctx.beginPath(); ctx.moveTo(768, 589); ctx.lineTo(953, 335); ctx.lineTo(1059, 439); ctx.lineTo(1219, 242); ctx.lineTo(1440, 446); ctx.lineTo(1440, 589); ctx.fill();
  ctx.fillStyle = mix(ink, c.bg, 0.3); ctx.beginPath(); ctx.moveTo(832, 589); ctx.lineTo(982, 404); ctx.lineTo(1086, 508); ctx.lineTo(1205, 389); ctx.lineTo(1300, 589); ctx.fill();
  ctx.restore();
  txt(ctx, "Climb more. Worry less.", 64, 232, 64, 600, c.bg);
  txt(ctx, "Linden Cross's bouldering gym, open to every level.", 64, 296, 20, 400, mix(c.bg, ink, 0.18));
  rr(ctx, 64, 338, 202, 46, 6); ctx.fillStyle = c.bg; ctx.fill();
  txt(ctx, "Book a day pass", 165, 361, 16, 600, ink, "center");
  // three info cards
  [64, 512, 960].forEach((x) => { rr(ctx, x, 637, 416, 174, 10); ctx.fillStyle = c.bg; ctx.fill(); });
  ctx.letterSpacing = "1.5px";
  [["FIND US", 92], ["HOURS", 540], ["PRICES", 988]].forEach(([s, x]) => txt(ctx, s, x, 670, 13, 600, mut));
  ctx.letterSpacing = "0px";
  [["Mon - Fri", "6 am - 10 pm"], ["Saturday", "8 am - 8 pm"], ["Sunday", "9 am - 6 pm"]].forEach(([d, h], i) => {
    txt(ctx, d, 541, 703 + i * 27.5, 16, 400, ink); txt(ctx, h, 899, 703 + i * 27.5, 16, 600, ink, "right");
  });
  [["$22", "day pass", 713], ["$79", "per month", 761]].forEach(([p, s, y]) => { txt(ctx, p, 988, y, 30, 600, ink); txt(ctx, s, 1061, y + 4, 15, 400, mut); });
  // the address card's text is the value this page gives the row
  const h = A.seg(T, hl, hl + 0.5), col = mix(ink, c.accent, h);
  highlightBox(ctx, PAGES[1].box, h);
  txt(ctx, "Basecamp Bouldering", 92, 702, 16, 600, col);
  txt(ctx, "418 Millrace Road", 92, 728, 16, 400, col);
  txt(ctx, "Linden Cross, WC 40217", 92, 753, 16, 400, col);
}

function townPage(ctx, T, hl) {
  const c = C(), ink = c.ink, mut = c.muted, ln = c.line;
  ctx.fillStyle = c.bg; ctx.fillRect(0, 0, PAGE.w, PAGE.h);
  ctx.fillStyle = ink; ctx.fillRect(0, 0, PAGE.w, 46);
  txt(ctx, "Town Facts", 48, 22, 15, 600, c.bg);
  ctx.fillStyle = c.card; ctx.fillRect(0, 46, PAGE.w, 44); ctx.fillStyle = ln; ctx.fillRect(0, 89, PAGE.w, 1);
  txt(ctx, "Home › Wren County › Alder Falls", 48, 67, 13, 400, mut);
  txt(ctx, "Alder Falls", 48, 138, 34, 600, ink);
  txt(ctx, "Town in Wren County", 48, 170, 15, 400, mut);
  txt(ctx, "Quick facts", 48, 215, 16, 600, ink);
  const facts = [["Population", "61,200"], ["Median age", "36.4 years"], ["Households", "23,850"], ["Persons per household", "2.57"], ["County", "Wren County"], ["Land area", "24.8 sq mi"], ["Population per square mile", "2,468"]];
  ctx.fillStyle = c.card; ctx.fillRect(48, 235, 417, 39 * 7);
  ctx.fillStyle = ln;
  for (let i = 0; i <= 7; i++) ctx.fillRect(48, 235 + i * 39, 760, 1);
  [48, 465, 808].forEach((x) => ctx.fillRect(x, 235, 1, 39 * 7));
  facts.forEach(([k, v], i) => {
    txt(ctx, k, 63, 254 + i * 39, 15, 600, ink);
    if (i) txt(ctx, v, 793, 254 + i * 39, 15, 400, ink, "right");
  });
  value(ctx, PAGES[2], hl, T);
  txt(ctx, "Figures are latest estimates. Population rounded to the nearest hundred.", 48, 529, 12, 400, mut);
}

// the page's value, turning blue inside a blue outline once the camera arrives
function value(ctx, pg, hl, T) {
  const c = C(), h = A.seg(T, hl, hl + 0.5), v = pg.val;
  highlightBox(ctx, pg.box, h);
  txt(ctx, v.s, v.x, v.y, v.size, 600, mix(c.ink, c.accent, h), v.align);
}
function highlightBox(ctx, [x, y, w, h], p) {
  if (p <= 0) return;
  const c = C(), a = ctx.globalAlpha;
  rr(ctx, x - 6, y - 4, w + 12, h + 8, 6);
  ctx.globalAlpha = a * p * 0.16; ctx.fillStyle = c.accent; ctx.fill();
  ctx.globalAlpha = a * p; ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.globalAlpha = a;
}

const DRAW_PAGE = [searchPage, gymPage, townPage];

// one page as a sheet: white paper, thin border, soft shadow, then its content clipped inside
function drawSheet(ctx, T, k, alpha, lift) {
  const pl = place(k, T), w = PAGE.w * pl.s, h = PAGE.h * pl.s, y = pl.y + lift;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = "rgba(15,30,51,0.10)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 10;
  ctx.fillStyle = C().bg; ctx.fillRect(pl.x, y, w, h);
  ctx.shadowColor = "transparent";
  ctx.beginPath(); ctx.rect(pl.x, y, w, h); ctx.clip();
  ctx.translate(pl.x, y); ctx.scale(pl.s, pl.s);
  DRAW_PAGE[k](ctx, T, TL[k].h);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = C().line; ctx.lineWidth = 1.5; ctx.strokeRect(pl.x, y, w, h); ctx.restore();
}

// ---------- scene 1 to 2: the question, which becomes the search bar ----------
const QBOX = { x: 260, y: 424, w: 1400, h: 104 };
function drawQuestion(ctx, T) {
  const c = C(), m = A.seg(T, S2, S2 + 1.2);
  if (T >= S2 + 1.2) return;
  // the search bar's spot on the full-size search page
  const fp = { s: FULL.s, x: FULL.p[0] - FULL.f[0] * FULL.s, y: FULL.p[1] - FULL.f[1] * FULL.s };
  const [bx, by] = toScreen(fp, 40, 20);
  const x = lerp(QBOX.x, bx, m), y = lerp(QBOX.y, by, m), w = lerp(QBOX.w, 640 * fp.s, m), h = lerp(QBOX.h, 46 * fp.s, m);
  rr(ctx, x, y, w, h, lerp(18, 8 * fp.s, m)); ctx.fillStyle = c.bg; ctx.fill();
  ctx.strokeStyle = mix(c.accent, mix(c.line, c.muted, 0.3), m); ctx.lineWidth = lerp(2.5, 1.1, m); ctx.stroke();
  // the question types out, then gives way to the search words
  const n = Math.round(A.seg(T, 0.4, 2.4, A.ease.linear) * QUESTION.length), s = QUESTION.slice(0, n);
  ctx.globalAlpha = 1 - A.seg(T, S2, S2 + 0.4);
  txt(ctx, s, x + 40, y + h / 2, 36, 400, c.ink);
  ctx.font = "400 36px " + FONT;
  const caret = 1 - A.seg(T, 2.6, 3.0);
  if (caret > 0) { ctx.globalAlpha = caret; ctx.fillStyle = c.accent; ctx.fillRect(x + 40 + ctx.measureText(s).width + 4, y + h / 2 - 22, 3, 44); }
  const k = h / 46; // screen px per page px of the bar right now
  ctx.globalAlpha = A.seg(T, S2 + 0.6, S2 + 1.1);
  searchIcon(ctx, x + 28 * k, y + h / 2, c.muted);
  txt(ctx, "climbing gym near Alder Falls", x + 49 * k, y + h / 2, 16 * k, 400, c.ink);
  ctx.globalAlpha = 1;
}

// ---------- scenes 2 to 5: the pages ----------
function drawPages(ctx, T) {
  const gone = A.seg(T, S6, S6 + 0.7);
  if (gone >= 1) return;
  for (let k = 0; k < 3; k++) {
    if (T < TL[k].in) continue;
    const enter = A.seg(T, TL[k].in, TL[k].in + 0.6);
    drawSheet(ctx, T, k, enter * (1 - gone), 24 * (1 - enter) - 24 * gone);
  }
}

// ---------- scenes 5 to 7: the table ----------
// rows present, continuous: one at a time to start, then faster until all 120 are in
function rowCount(T) {
  const u = T - (S6 + 0.6);
  if (u <= 0) return 0;
  return Math.min(119, u / 0.5 + 119 * Math.pow(Math.min(1, u / 3.8), 4));
}
const tableTop = (T) => lerp(500, 140, A.seg(T, S6 + 0.1, S6 + 0.9));

function drawTable(ctx, T) {
  if (T < S5 || T >= S7 + 1.0) return;
  const c = C(), top = tableTop(T);
  const intro = A.seg(T, S5, S5 + 0.5);
  const squeeze = A.seg(T, S7, S7 + 1.0);          // rows compress until all 120 fit
  const words = 1 - A.seg(T, S7, S7 + 0.4);         // the text clears first
  const n = rowCount(T);
  const rowH = lerp(ROW_H, 720 / 120, squeeze);
  const y0 = lerp(top + HEAD_H, 150, squeeze);
  const scroll = lerp(Math.max(0, n - (VIS - 1)) * ROW_H, 0, squeeze);
  const clipB = lerp(Math.min(top + HEAD_H + VIS * ROW_H, 870), 870, squeeze);
  // header
  ctx.save();
  ctx.globalAlpha = intro * words;
  HEAD.forEach((h, i) => txt(ctx, h, COL[i].x, top + 22, 24, 400, c.muted, COL[i].a));
  ctx.fillStyle = c.ink; ctx.fillRect(120, top + HEAD_H - 1, 1680, 2);
  ctx.restore();
  // rows
  ctx.save();
  ctx.beginPath(); ctx.rect(0, y0 - 2, A.width, clipB - y0 + 2); ctx.clip();
  const first = Math.max(0, Math.floor(scroll / rowH) - 1);
  for (let k = first; k < 120; k++) {
    const y = y0 + k * rowH - scroll;
    if (y > clipB) break;
    const a = k === 0 ? intro : Math.max(0, Math.min(1, n - k + 1));
    if (a <= 0) { // rows still to come: empty ruled lines, so the table reads as waiting to be filled
      ctx.globalAlpha = intro * words; ctx.fillStyle = c.line; ctx.fillRect(120, y + rowH - 1, 1680, 1);
      continue;
    }
    const r = D.rows[k];
    // the bar each row becomes once its text clears
    ctx.globalAlpha = a * A.seg(T, S7 + 0.2, S7 + 0.6);
    ctx.fillStyle = dotGrey(); rr(ctx, 120, y + rowH * 0.2, 1680, Math.max(2, rowH * 0.6), Math.max(1, rowH * 0.3)); ctx.fill();
    if (words > 0) {
      ctx.globalAlpha = a * words;
      ctx.fillStyle = c.line; ctx.fillRect(120, y + rowH - 1, 1680, 1);
      r.cells.forEach((s, i) => {
        if (k === 0 && T < S6) { // the first row's cells arrive one by one in scene 5
          const land = i === 0 ? S5 + 0.4 : FLY[i - 1].t1;
          if (T < land) return;
        }
        const blue = k === 0 ? 1 - A.seg(T, S6 + 0.4, S6 + 1.0) : 0;
        txt(ctx, s, COL[i].x, y + rowH / 2, 32, 400, mix(c.ink, c.accent, blue), COL[i].a);
      });
    }
  }
  ctx.restore();
  // the counter
  const cnt = A.seg(T, S6 + 0.4, S6 + 0.9) * words;
  if (cnt > 0) {
    ctx.save(); ctx.globalAlpha = cnt;
    const num = String(1 + Math.floor(n)), rest = " of 120 towns";
    ctx.font = "600 36px " + FONT; const wr = ctx.measureText(rest).width;
    txt(ctx, rest, 1800, top - 50, 36, 600, c.ink, "right");
    txt(ctx, num, 1800 - wr, top - 50, 36, 600, c.accent, "right");
    ctx.restore();
  }
}
const dotGrey = () => C().dot;

// scene 5: each page's value flies from its thumb into the first row
const FLY = [
  { page: 2, cell: 1, t0: S5 + 0.6, t1: S5 + 1.7 },
  { page: 1, cell: 2, t0: S5 + 0.9, t1: S5 + 2.0 },
  { page: 0, cell: 3, t0: S5 + 1.2, t1: S5 + 2.3 },
];
function drawFlights(ctx, T) {
  if (T < S5 || T > S5 + 2.4) return;
  const c = C(), top = tableTop(T);
  for (const f of FLY) {
    const p = A.seg(T, f.t0, f.t1);
    if (p <= 0 || T >= f.t1) continue;
    const pg = PAGES[f.page], pl = place(f.page, T), [sx, sy] = toScreen(pl, pg.val.x, pg.val.y);
    const ex = COL[f.cell].x, ey = top + HEAD_H + ROW_H / 2;
    const size = pg.val.size * pl.s * Math.pow(32 / (pg.val.size * pl.s), p);
    // anchor follows the cell's alignment; the gym name is left aligned on both ends
    txt(ctx, f.cell === 3 ? "31 mi" : pg.val.s, lerp(sx, ex, p), lerp(sy, ey, p), size, 400, c.accent, COL[f.cell].a);
  }
}

// ---------- scenes 7 and 8: rows become dots; 9 turn blue; the top three stay ----------
const LIT0 = S7 + 2.3, LIT_STEP = 0.11;
const FINAL = { name: 200, pop: 1180, mi: 1800, heroY: 360, rowY: [622, 702] };
function drawDots(ctx, T) {
  if (T < S7 + 1.0) return;
  const c = C(), grey = dotGrey();
  const rest = A.seg(T, S8, S8 + 0.6), move = A.seg(T, S8 + 0.1, S8 + 1.3);
  const yEnd = 150 + 720 / 120 * 0;
  D.rows.forEach((r, i) => {
    // two phases: every bar contracts to a dash at its grid column, then the dashes drop into rows as dots
    const q1 = A.seg(T, S7 + 1.0, S7 + 1.7), q2 = A.seg(T, S7 + 1.6, S7 + 2.4);
    const by = yEnd + i * 720 / 120 + 720 / 120 * 0.2, bh = 720 / 120 * 0.6;
    let cx = lerp(960, r.gx, q1), cy = lerp(by + bh / 2, r.gy, q2), w = lerp(1680, 2 * GRID.r, q1), h = lerp(bh, 2 * GRID.r, q2);
    const lit = r.ok ? A.seg(T, LIT0 + r.lit * LIT_STEP, LIT0 + r.lit * LIT_STEP + 0.4) : 0;
    let col = mix(grey, c.accent, lit), a = 1;
    const rank = D.rank.indexOf(r);
    if (rank < 0) a = 1 - rest;
    else {
      const ty = rank === 0 ? FINAL.heroY : FINAL.rowY[rank - 1] + 21, tr = rank === 0 ? 22 : 13;
      cx = lerp(cx, 150, move); cy = lerp(cy, ty, move); w = lerp(w, 2 * tr, move); h = lerp(h, 2 * tr, move);
      if (rank) col = mix(col, c.ink, move);
    }
    if (a <= 0) return;
    ctx.globalAlpha = a; ctx.fillStyle = col;
    rr(ctx, cx - w / 2, cy - h / 2, w, h, Math.min(w, h) / 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  // the counter stops at 9
  const show = A.seg(T, LIT0 - 0.3, LIT0 + 0.2) * (1 - rest);
  if (show > 0) {
    const n = D.ok.filter((r) => T >= LIT0 + r.lit * LIT_STEP + 0.2).length;
    // the 9 and its label, centered as a pair, baselines matched
    const R = A.roles, num = String(n), lab = "towns qualify";
    ctx.font = R.number.weight + " " + R.number.size + "px " + FONT; const wn = ctx.measureText("9").width;
    ctx.font = R.title.weight + " " + R.title.size + "px " + FONT; const wl = ctx.measureText(lab).width;
    const x = 960 - (wn + 32 + wl) / 2, y = 660;
    ctx.globalAlpha = show;
    A.text(ctx, num, "number", x, y);
    A.text(ctx, lab, "title", x + wn + 32, y + 40);
    ctx.globalAlpha = 1;
  }
}

function drawAnswer(ctx, T) {
  if (T < S8 + 0.7) return;
  const c = C(), [a, b, d] = D.rank;
  const at = (i) => A.seg(T, S8 + 0.7 + i * 0.15, S8 + 1.3 + i * 0.15);
  const R = A.roles;
  ctx.globalAlpha = at(0);
  A.text(ctx, a.town, "title", FINAL.name, FINAL.heroY - R.title.size * R.title.lineHeight / 2);
  A.text(ctx, a.pop.toLocaleString("en-US"), "number", FINAL.pop, FINAL.heroY - 60, { align: "right" });
  A.text(ctx, String(Math.round(a.mi)), "number", FINAL.mi, FINAL.heroY - 60, { align: "right" });
  ctx.globalAlpha = at(1);
  A.text(ctx, "people", "body", FINAL.pop, FINAL.heroY + 70, { align: "right", color: c.muted });
  A.text(ctx, "miles to the nearest gym", "body", FINAL.mi, FINAL.heroY + 70, { align: "right", color: c.muted });
  ctx.globalAlpha = at(2);
  ctx.fillStyle = c.line; ctx.fillRect(120, 548, 1680, 2);
  [b, d].forEach((r, i) => {
    ctx.globalAlpha = at(3 + i);
    const y = FINAL.rowY[i];
    A.text(ctx, r.town, "heading", FINAL.name, y);
    A.text(ctx, r.pop.toLocaleString("en-US"), "heading", FINAL.pop, y, { align: "right" });
    A.text(ctx, String(Math.round(r.mi)), "heading", FINAL.mi, y, { align: "right" });
  });
  ctx.globalAlpha = 1;
}

export function draw(ctx, t, api) {
  A = api;
  const T = api.filmTime;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = A.colors.bg; ctx.fillRect(0, 0, A.width, A.height);
  drawPages(ctx, T);
  // keep the caption line clear: zoomed pages fade out above it
  const g = ctx.createLinearGradient(0, 850, 0, 900);
  g.addColorStop(0, A.colors.bg + "00"); g.addColorStop(1, A.colors.bg);
  ctx.fillStyle = g; ctx.fillRect(0, 850, A.width, A.height - 850);
  drawQuestion(ctx, T);
  drawTable(ctx, T);
  drawFlights(ctx, T);
  drawDots(ctx, T);
  drawAnswer(ctx, T);
  ctx.restore();
}
