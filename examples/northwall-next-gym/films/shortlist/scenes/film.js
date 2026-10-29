// The whole film as one continuous drawing: the question, the two tests, the three pages the agent read for
// Alder Falls, the 120-row table, then the towns as dots, filtered by each test in turn. Pure in api.filmTime.

// Scene starts in seconds, mirroring film.yaml; setup() throws if the two drift apart.
const T = { ask: 0, tests: 5.5, search: 12, gym: 18.5, town: 24.5, fill: 30.5, test1: 38, test2: 45.5, answer: 53.5 };

// towns.csv, verbatim: the agent's output, one row per town
const CSV = `town,population,nearest_gym,nearest_gym_miles
Dray Cross,15700,Basecamp Bouldering,13.4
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
const ROWS = CSV.trim().split("\n").slice(1).map((l) => { const [town, pop, gym, mi] = l.split(","); return { town, pop: +pop, gym, mi }; });
const TOWNS = [ROWS.find((r) => r.town === "Alder Falls"), ...ROWS.filter((r) => r.town !== "Alder Falls")]; // Alder Falls is row 1, built on screen
const BIG = (r) => r.pop >= 40000; // test 1
const PICK = (r) => BIG(r) && +r.mi > 25; // test 1 and test 2
const TOP = TOWNS.filter(PICK).sort((a, b) => b.pop - a.pop);
const CUT = TOWNS.find((r) => BIG(r) && !PICK(r)); // the one large town test 2 removes
const OURS = [...new Set(TOWNS.map((r) => r.gym).filter((g) => g.startsWith("Northwall ")))].map((g) => g.slice(10)).sort();
const num = (v) => v.toLocaleString("en-US");

// every figure the film states on screen, checked against the data before frame 0
export function setup(api) {
  if (Math.abs(T[api.scene] - api.filmTime) > 1e-6) throw new Error(`film.js T.${api.scene} does not match film.yaml`);
  const want = [[TOWNS.length, 120], [OURS.length, 4], [TOWNS.filter(BIG).length, 10], [TOP.length, 9],
    [CUT?.town, "Bittern Ford"], [CUT?.pop, 57600], [Math.round(+CUT?.mi), 8],
    ...[["Alder Falls", 61200, 31], ["Kestrel Bay", 54900, 36], ["Marrow Hill", 47300, 28]].flatMap(([n, p, m], i) =>
      [[TOP[i].town, n], [TOP[i].pop, p], [Math.round(+TOP[i].mi), m]])];
  const bad = want.filter(([got, exp]) => got !== exp);
  if (bad.length) throw new Error("towns.csv no longer matches the film's claims: " + JSON.stringify(bad));
}

// Colors of the rebuilt web pages: neutral grays so the theme's one blue stays reserved for what the agent found
const P = { text: "#1F2328", sub: "#59636E", faint: "#6B737C", rule: "#E3E5E8", box: "#C9CED4", chrome: "#F1F3F6", dot: "#C9CED6",
  gymBg: "#F3F4F6", heroA: "#2B3A4A", heroB: "#1A2633", peakA: "#4A5A6C", peakB: "#6B7B8E", card: "#7A8290", heroSub: "#D9E0E3",
  townRule: "#C9D0D8", townHead: "#F1F3F6" };

let C; // theme colors, set in draw
const font = (s, w = 400) => `${w} ${s}px Inter`;
function txt(c, s, x, y, size, w, color, align = "left") {
  c.font = font(size, w); c.fillStyle = color; c.textAlign = align; c.textBaseline = "alphabetic";
  c.fillText(s, x, y);
  return c.measureText(s).width;
}
function rrect(c, x, y, w, h, r, fill, stroke, lw = 1) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function hline(c, x0, x1, y, color, lw = 1) { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
const lerp = (a, b, p) => a + (b - a) * p;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// The blue mark: a tinted box around the value, then the value repainted in blue. Returns where the value sits.
function mark(c, lines, x, y, size, w, align, hi, s, lead = 1.6) {
  c.font = font(size, w);
  const wid = Math.max(...lines.map((l) => c.measureText(l).width));
  const left = align === "right" ? x - wid : x, pad = 8;
  if (hi > 0) {
    c.save(); c.globalAlpha *= hi;
    rrect(c, left - pad, y - size - pad + 2, wid + 2 * pad, size * lead * (lines.length - 1) + size + 2 * pad + 2, 6, C.accent + "1F", C.accent, 3 / s);
    lines.forEach((l, i) => txt(c, l, x, y + i * size * lead, size, w, C.accent, align));
    c.restore();
  }
  return { left, y, size, w, text: lines[0] };
}

// ---------- the three pages, rebuilt at their own 1440 px width ----------
function searchPage(c, hi, s) {
  c.fillStyle = "#FFFFFF"; c.fillRect(0, 0, 1440, 900);
  hline(c, 0, 1440, 86.5, P.rule);
  rrect(c, 40.5, 20.5, 640, 46, 8, null, P.box);
  c.strokeStyle = P.faint; c.lineWidth = 2.2; c.beginPath(); c.arc(67, 42, 6.5, 0, 7); c.moveTo(72, 47); c.lineTo(76.5, 51.5); c.stroke();
  txt(c, "climbing gym near Alder Falls", 89, 49, 16, 400, P.text);
  txt(c, "All", 196, 112, 14, 600, P.text); c.fillStyle = P.text; c.fillRect(196, 126, 20, 2);
  [["Maps", 245], ["Images", 309], ["News", 389]].forEach(([l, x]) => txt(c, l, x, 112, 14, 400, P.sub));
  hline(c, 0, 1440, 129.5, P.rule);
  txt(c, "About 18,400 results", 196, 158, 13, 400, P.faint);
  rrect(c, 196.5, 177.5, 899, 159, 10, null, P.rule);
  txt(c, "Places near Alder Falls", 215, 206, 15, 600, P.text);
  [["Basecamp Bouldering", "Climbing gym · Linden Cross", "31 mi"], ["Ridgeline Climbing Center", "Climbing gym · Hollis Ford", "38 mi"], ["Granite Loft", "Bouldering gym · Pellham Junction", "44 mi"]]
    .forEach(([n, m, mi], i) => {
      const y = 240 + 35 * i;
      if (i) hline(c, 215, 1077, y - 22.5, "#EEF0F2");
      const w = txt(c, n, 215, y, 15, 600, C.ink);
      txt(c, m, 225 + w, y, 14, 400, P.sub);
      txt(c, mi, 1077, y, 14, 600, P.text, "right");
    });
  [["basecampbouldering.example", "Basecamp Bouldering | Linden Cross climbing gym", "Bouldering for all levels in Linden Cross. Day passes, memberships and intro classes."],
   ["ridgelineclimbing.example › hollis-ford", "Ridgeline Climbing Center - Hollis Ford", "Top rope, lead and bouldering under one roof. Open seven days a week."],
   ["wrencountyguide.example › things-to-do › alder-falls", "Things to do in Alder Falls: indoor sports and fitness", "Alder Falls has gyms and pools, but the nearest climbing wall is in Linden Cross."],
   ["granitelofts.example", "Granite Loft | Bouldering in Pellham Junction", "A small bouldering gym with fresh problems every week and a kids' wall."],
   ["climbersforum.example › threads › alder-falls-gym", "Any climbing gym coming to Alder Falls?", "We drive 31 miles to Linden Cross every weekend. Anyone heard of plans closer to town?"]]
    .forEach(([u, h, p], i) => {
      const y = 371 + 83 * i;
      txt(c, u, 196, y, 13, 400, P.sub);
      txt(c, h, 196, y + 23, 19, 400, C.ink);
      txt(c, p, 196, y + 45, 14, 400, "#4A525A");
    });
  return mark(c, ["31 mi"], 1077, 240, 14, 600, "right", hi, s);
}

function gymPage(c, hi, s) {
  c.fillStyle = P.gymBg; c.fillRect(0, 0, 1440, 900);
  const lw = txt(c, "BASECAMP ", 64, 42, 22, 600, P.text);
  txt(c, "BOULDERING", 64 + lw, 42, 22, 600, P.peakB);
  [["Visit", 1009], ["Prices", 1077], ["Classes", 1157], ["Kids", 1250], ["Contact", 1317]].forEach(([l, x]) => txt(c, l, x, 40, 15, 400, P.text));
  const g = c.createLinearGradient(0, 69, 600, 900); g.addColorStop(0, P.heroA); g.addColorStop(1, P.heroB);
  c.save(); c.beginPath(); c.rect(0, 69, 1440, 520); c.clip();
  c.fillStyle = g; c.fillRect(0, 69, 1440, 520);
  const peaks = (x, y, w, h, pts, fill) => { c.beginPath(); pts.forEach(([px, py], i) => c[i ? "lineTo" : "moveTo"](x + px * w, y + py * h)); c.closePath(); c.fillStyle = fill; c.fill(); };
  peaks(740, 209, 760, 420, [[0, 1], [0.28, 0.3], [0.42, 0.55], [0.63, 0.08], [1, 0.7], [1, 1]], P.peakA);
  peaks(800, 329, 520, 300, [[0, 1], [0.35, 0.25], [0.55, 0.6], [0.78, 0.2], [1, 1]], P.peakB);
  c.restore();
  txt(c, "Climb more. Worry less.", 64, 255, 64, 600, "#FFFFFF");
  txt(c, "Linden Cross's bouldering gym, open to every level.", 64, 303, 20, 400, P.heroSub);
  rrect(c, 64, 338, 202, 47, 6, "#FFFFFF");
  txt(c, "Book a day pass", 165, 367, 16, 600, P.text, "center");
  [64, 512, 960].forEach((x) => rrect(c, x, 637, 416, 175, 10, "#FFFFFF"));
  c.letterSpacing = "1px";
  [["FIND US", 92], ["HOURS", 540], ["PRICES", 988]].forEach(([l, x]) => txt(c, l, x, 675, 13, 600, P.card));
  c.letterSpacing = "0px";
  txt(c, "Basecamp Bouldering", 92, 708, 16, 600, P.text);
  txt(c, "418 Millrace Road", 92, 733, 16, 400, P.text);
  txt(c, "Linden Cross, WC 40217", 92, 759, 16, 400, P.text);
  [["Mon - Fri", "6 am - 10 pm"], ["Saturday", "8 am - 8 pm"], ["Sunday", "9 am - 6 pm"]].forEach(([d, h], i) => {
    txt(c, d, 541, 709 + 27 * i, 16, 400, P.text); txt(c, h, 899, 709 + 27 * i, 16, 600, P.text, "right");
  });
  [["$22", "day pass", 724], ["$79", "per month", 772]].forEach(([p, l, y]) => { txt(c, p, 988, y, 30, 600, P.text); txt(c, l, 1061, y - 2, 15, 400, P.card); });
  // the address block is the mark; the gym's name is what travels to the table
  const m = mark(c, ["Basecamp Bouldering", "418 Millrace Road", "Linden Cross, WC 40217"], 92, 708, 16, 400, "left", 0, s);
  if (hi > 0) {
    c.save(); c.globalAlpha *= hi;
    rrect(c, 80, 688, 232, 82, 6, C.accent + "1F", C.accent, 3 / s);
    txt(c, "Basecamp Bouldering", 92, 708, 16, 600, C.accent);
    txt(c, "418 Millrace Road", 92, 733, 16, 400, C.accent);
    txt(c, "Linden Cross, WC 40217", 92, 759, 16, 400, C.accent);
    c.restore();
  }
  return m;
}

function townPage(c, hi, s) {
  c.fillStyle = "#FFFFFF"; c.fillRect(0, 0, 1440, 900);
  c.fillStyle = C.ink; c.fillRect(0, 0, 1440, 46);
  txt(c, "Town Facts", 48, 28, 15, 600, "#FFFFFF");
  c.fillStyle = P.townHead; c.fillRect(0, 46, 1440, 44); hline(c, 0, 1440, 89.5, "#D6DBE1");
  txt(c, "Home › Wren County › Alder Falls", 48, 72, 13, 400, "#555555");
  txt(c, "Alder Falls", 48, 150, 34, 600, P.text);
  txt(c, "Town in Wren County", 48, 176, 15, 400, "#555555");
  txt(c, "Quick facts", 48, 221, 16, 600, P.text);
  [["Population", "61,200"], ["Median age", "36.4 years"], ["Households", "23,850"], ["Persons per household", "2.57"],
   ["County", "Wren County"], ["Land area", "24.8 sq mi"], ["Population per square mile", "2,468"]].forEach(([k, v], i) => {
    const y = 235 + 39 * i;
    c.fillStyle = P.townHead; c.fillRect(48, y, 418, 39);
    c.strokeStyle = P.townRule; c.lineWidth = 1; c.strokeRect(48.5, y + 0.5, 418, 39); c.strokeRect(466.5, y + 0.5, 341, 39);
    txt(c, k, 63, y + 25, 15, 600, P.text); txt(c, v, 793, y + 25, 15, 400, P.text, "right");
  });
  txt(c, "Figures are latest estimates. Population rounded to the nearest hundred.", 48, 534, 12, 400, "#666666");
  return mark(c, ["61,200"], 793, 260, 15, 400, "right", hi, s);
}

// ---------- the browser window that frames the request and the three pages ----------
const WIN = { x: 120, y: 150, w: 1680, h: 720, bar: 58 };
const VIEW = { x: WIN.x, y: WIN.y + WIN.bar, w: WIN.w, h: WIN.h - WIN.bar };
const S0 = VIEW.w / 1440;
const PAGES = [
  { start: T.search, url: "search.example/?q=climbing+gym+near+Alder+Falls", draw: searchPage, center: [646, 326], scale: 1.79, zoom: [1.2, 2.6], fly: [3.6, 4.7], cell: "mi" },
  { start: T.gym, url: "basecampbouldering.example", draw: gymPage, center: [300, 724], scale: 2.6, zoom: [1.5, 2.7], fly: [3.3, 4.3], cell: "gym" },
  { start: T.town, url: "townfacts.example/wren-county/alder-falls", draw: townPage, center: [428, 355], scale: 2.15, zoom: [0.8, 2.2], fly: [3.0, 4.1], cell: "pop" },
];
// zoomed view of a page: screen = VIEW.origin + (page - view) * scale
function viewAt(pg, p) {
  const s = S0 * Math.pow(pg.scale / S0, p);
  const hw = VIEW.w / 2 / pg.scale, hh = VIEW.h / 2 / pg.scale;
  const tx = Math.min(Math.max(pg.center[0], hw), 1440 - hw), ty = Math.min(Math.max(pg.center[1], hh), 900 - hh);
  const cx = lerp(720, tx, p), cy = lerp(VIEW.h / 2 / S0, ty, p);
  return { s, vx: cx - VIEW.w / 2 / s, vy: cy - VIEW.h / 2 / s };
}

function windowFrame(c) {
  rrect(c, WIN.x, WIN.y, WIN.w, WIN.h, 14, "#FFFFFF");
  c.save(); c.beginPath(); c.roundRect(WIN.x, WIN.y, WIN.w, WIN.bar, [14, 14, 0, 0]); c.fillStyle = P.chrome; c.fill(); c.restore();
  [150, 174, 198].forEach((x) => { c.beginPath(); c.arc(x, WIN.y + 29, 7, 0, 7); c.fillStyle = P.dot; c.fill(); });
  rrect(c, 236, WIN.y + 11, 1000, 36, 18, "#FFFFFF");
}
function windowUrl(c, url, a) { c.save(); c.globalAlpha *= a; txt(c, url, 258, WIN.y + 36, 20, 400, P.sub); c.restore(); }

// ---------- the table: header, row 1 (Alder Falls), and the rows the agent filled ----------
const COL = { town: 150, pop: 780, gym: 900, mi: 1770 };
const ROW_H = 58, ROW1_H = 64, VISIBLE = 13;
const cellText = (r, k) => (k === "pop" ? num(r.pop) : k === "mi" ? Math.round(+r.mi) + " mi" : k === "gym" ? r.gym : r.town);
function cellLeft(c, r, k, size) { c.font = font(size, 600); return k === "pop" || k === "mi" ? COL[k] - c.measureText(cellText(r, k)).width : COL[k]; }
function header(c, y) {
  txt(c, "Town", COL.town, y, 24, 400, C.muted); txt(c, "People", COL.pop, y, 24, 400, C.muted, "right");
  txt(c, "Nearest climbing gym", COL.gym, y, 24, 400, C.muted); txt(c, "Miles away", COL.mi, y, 24, 400, C.muted, "right");
}
function row(c, r, top, color, w, keys = ["town", "pop", "gym", "mi"]) {
  const y = top + 40;
  for (const k of keys) txt(c, cellText(r, k), COL[k], y, 32, w, color, k === "pop" || k === "mi" ? "right" : "left");
}

// ---------- the dots: miles to the nearest gym across, population up ----------
const PLOT = { x0: 280, x1: 1100, y0: 900, y1: 220, mMax: 50, pMax: 70000 };
const px = (mi) => PLOT.x0 + (mi / PLOT.mMax) * (PLOT.x1 - PLOT.x0);
const py = (pop) => PLOT.y0 - (pop / PLOT.pMax) * (PLOT.y0 - PLOT.y1);
const PANEL = 1240;

const CAPTIONS = [
  [T.ask, "Where should Northwall open its fifth gym?"],
  [T.tests, "A town must pass two tests"],
  [T.search, "A search found the nearest climbing gym, 31 miles away"],
  [T.gym, "The gym's own site confirmed its address"],
  [T.town, "The town's statistics page gave 61,200 people"],
  [T.fill, "The agent repeated this for every town"],
  [T.test1 + 1.6, "10 towns have 40,000 or more people"],
  [T.test2 + 2.4, "9 towns pass both tests"],
  [T.answer + 0.6, "Alder Falls is the first town to visit"],
];

function dashed(c, x0, y0, x1, y1, p) {
  c.setLineDash([10, 8]); c.strokeStyle = C.accent; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(lerp(x0, x1, p), lerp(y0, y1, p)); c.stroke(); c.setLineDash([]);
}
const fade = (c, a, fn) => { if (a <= 0) return; c.save(); c.globalAlpha *= a; fn(); c.restore(); };

export function draw(c, _t, api) {
  const t = api.filmTime, seg = api.seg;
  C = api.colors;

  // captions: one place, one role; the old one fades out before the new one fades in
  CAPTIONS.forEach(([s, str], i) => {
    const next = CAPTIONS[i + 1]?.[0] ?? 1e9;
    fade(c, (s === 0 ? 1 : seg(t, s + 0.3, s + 0.7)) * (1 - seg(t, next, next + 0.3)), () => api.text(c, str, "caption", 120, 46));
  });

  // ---- the question: four gyms and an empty fifth ----
  fade(c, 1 - seg(t, T.tests, T.tests + 0.5), () => {
    txt(c, "Northwall runs four climbing gyms", 120, 160, 32, 400, C.muted);
    [...OURS, "?"].forEach((name, i) => {
      const w = 320, x = 120 + i * (w + 20), y = 360, h = 520, cx = x + w / 2, fifth = name === "?";
      c.save();
      if (fifth) c.setLineDash([12, 9]);
      rrect(c, x, y, w, h, 12, fifth ? C.accent + "0F" : null, fifth ? C.accent : C.line, 2);
      c.restore();
      txt(c, fifth ? "Fifth gym" : "Northwall", cx, y + 236, 28, 400, fifth ? C.accent : C.muted, "center");
      txt(c, name, cx, y + 300, 42, 600, fifth ? C.accent : C.ink, "center");
    });
  });

  // ---- the two tests ----
  const TESTS = [["Test 1", "40,000+", "people in the town"], ["Test 2", "25+", "miles to the nearest climbing gym"]];
  fade(c, 1 - seg(t, T.search, T.search + 0.5), () => TESTS.forEach(([k, n, l], i) => fade(c, seg(t, T.tests + 0.4 + 1.2 * i, T.tests + 1.0 + 1.2 * i), () => {
    const x = 120 + i * 864;
    rrect(c, x, 360, 816, 520, 12, null, C.line, 2);
    c.letterSpacing = "2px"; txt(c, k.toUpperCase(), x + 64, 480, 28, 600, C.accent); c.letterSpacing = "0px";
    txt(c, n, x + 64, 680, 160, 600, C.accent);
    txt(c, l, x + 64, 768, 36, 400, C.ink);
  })));

  // ---- the window and the three pages ----
  const winA = seg(t, T.search + 0.5, T.search + 1.1) * (1 - seg(t, T.fill, T.fill + 0.5));
  if (winA > 0) {
    c.save(); c.globalAlpha *= winA;
    windowFrame(c);
    PAGES.forEach((pg, i) => {
      const u = t - pg.start, end = PAGES[i + 1]?.start ?? T.fill;
      const a = (i ? seg(u, 0, 0.6) : 1) * (i < 2 ? 1 - seg(t, end, end + 0.6) : 1);
      if (a <= 0 || u < 0) return;
      windowUrl(c, pg.url, a);
      const { s, vx, vy } = viewAt(pg, seg(u, ...pg.zoom));
      c.save(); c.globalAlpha *= a;
      c.beginPath(); c.roundRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h, [0, 0, 14, 14]); c.clip();
      c.translate(VIEW.x, VIEW.y); c.scale(s, s); c.translate(-vx, -vy);
      pg.draw(c, seg(u, pg.zoom[1], pg.zoom[1] + 0.5), s);
      c.restore();
    });
    rrect(c, WIN.x + 0.5, WIN.y + 0.5, WIN.w - 1, WIN.h - 1, 14, null, C.line, 2);
    c.restore();
  }

  // ---- table: row 1 sits under the window, then rises to the top and the other 119 rows fill below ----
  const tableA = seg(t, T.search + 0.5, T.search + 1.1) * (1 - seg(t, T.test1, T.test1 + 0.6));
  const rise = seg(t, T.fill + 0.5, T.fill + 1.5); // starts once the window has gone
  const headY = lerp(912, 172, rise), row1Top = lerp(930, 190, rise);
  const alder = TOWNS[0];
  fade(c, tableA, () => {
    header(c, headY);
    rrect(c, 120, row1Top, 1680, ROW1_H, 8, C.accent + "14");
    const landed = { town: true };
    PAGES.forEach((pg) => { landed[pg.cell] = t >= pg.start + pg.fly[1]; });
    row(c, alder, row1Top + 3, C.accent, 600, Object.keys(landed).filter((k) => landed[k]));
  });

  // values in flight from the zoomed page to row 1
  PAGES.forEach((pg) => {
    const u = t - pg.start, f = seg(u, pg.fly[0], pg.fly[1]);
    if (u < pg.fly[0] || u >= pg.fly[1]) return;
    const { s, vx, vy } = viewAt(pg, 1);
    c.save(); c.translate(VIEW.x, VIEW.y); c.scale(s, s); c.translate(-vx, -vy);
    c.globalAlpha = 0; const m = pg.draw(c, 0, s); c.restore(); // measure only: paints nothing
    const sx = VIEW.x + (m.left - vx) * s, sy = VIEW.y + (m.y - vy) * s, ss = m.size * s;
    const dx = cellLeft(c, alder, pg.cell, 32), dy = 930 + 43;
    const x = lerp(sx, dx, f), y = lerp(sy, dy, f), size = lerp(ss, 32, f);
    c.font = font(size, 600); const w = c.measureText(m.text).width;
    rrect(c, x - 10, y - size - 8, w + 20, size * 1.25 + 14, 8, "#FFFFFF", C.accent, 3);
    txt(c, m.text, x, y, size, 600, C.accent);
  });

  // the other 119 rows: slowly at first, then faster, then 120 holds
  const fillP = seg(t, T.fill + 1.5, T.fill + 5.5, api.ease.linear);
  const k = 1 + 119 * Math.pow(fillP, 2.6);
  const scroll = Math.max(0, k - 1 - VISIBLE) * ROW_H;
  const rowsTop = 262;
  const rowTop = (i) => rowsTop + (i - 1) * ROW_H - scroll;
  if (tableA > 0 && t >= T.fill) {
    c.save(); c.globalAlpha *= tableA;
    c.beginPath(); c.rect(0, rowsTop, 1920, 1080 - rowsTop); c.clip();
    fade(c, seg(rise, 0.7, 1), () => { for (let j = 0; j <= VISIBLE; j++) hline(c, 120, 1800, rowsTop + (j + 1) * ROW_H - 0.5, C.line); });
    for (let i = 1; i < 120; i++) {
      // fade in as written; fade out as it scrolls up under row 1
      const a = clamp01(k - i) * clamp01((rowTop(i) - rowsTop + ROW_H * 0.7) / (ROW_H * 0.7));
      const top = rowTop(i);
      if (a <= 0 || top > 1080 || top < rowsTop - ROW_H) continue;
      c.save(); c.globalAlpha *= a;
      row(c, TOWNS[i], top + 12 * (1 - a), C.ink, 400);
      hline(c, 120, 1800, top + ROW_H - 0.5, C.line);
      c.restore();
    }
    c.restore();
    fade(c, seg(t, T.fill + 1.1, T.fill + 1.6), () => txt(c, `${Math.floor(k + 0.5)} ${k < 1.5 ? "town" : "towns"} checked`, 1800, 90, 36, 600, C.muted, "right"));
  }
  if (t < T.test1) return;

  // ---- the scatter ----
  const axes = seg(t, T.test1 + 0.3, T.test1 + 1.1);
  const line1 = seg(t, T.test1 + 1.6, T.test1 + 2.4), drop1 = seg(t, T.test1 + 2.4, T.test1 + 3.4);
  const line2 = seg(t, T.test2 + 0.3, T.test2 + 1.1), drop2 = seg(t, T.test2 + 1.4, T.test2 + 2.2);
  const blue = seg(t, T.test2 + 2.6, T.test2 + 3.6), ans = seg(t, T.answer + 0.6, T.answer + 1.4);
  fade(c, axes, () => {
    hline(c, PLOT.x0, PLOT.x1, PLOT.y0 + 0.5, C.line, 2);
    for (let m = 0; m <= 50; m += 10) txt(c, String(m), px(m), PLOT.y0 + 38, 24, 400, C.muted, "center");
    txt(c, "Miles to the nearest climbing gym", (PLOT.x0 + PLOT.x1) / 2, PLOT.y0 + 82, 24, 400, C.muted, "center");
    for (let p = 0; p <= 60000; p += 20000) {
      txt(c, num(p), PLOT.x0 - 20, py(p) + 8, 24, 400, C.muted, "right");
      if (p) hline(c, PLOT.x0, PLOT.x1, py(p) + 0.5, C.line + "99");
    }
    txt(c, "People", PLOT.x0 - 20, PLOT.y1 - 26, 24, 400, C.muted, "right");
  });
  // test 1: a line at 40,000 people, and the smaller towns fade
  fade(c, line1, () => { dashed(c, PLOT.x0, py(40000), PLOT.x1, py(40000), line1); txt(c, "Test 1: 40,000 people", PLOT.x0 + 12, py(40000) - 14, 24, 600, C.accent); });
  // test 2: a line at 25 miles
  fade(c, line2, () => { dashed(c, px(25), PLOT.y0, px(25), PLOT.y1, line2); txt(c, "Test 2: 25 miles", px(25), PLOT.y1 - 22, 24, 600, C.accent, "center"); });

  TOWNS.forEach((r, i) => {
    const d = seg(t, T.test1 + 0.3 + i * 0.005, T.test1 + 1.1 + i * 0.005);
    const a = d * (BIG(r) ? (r === CUT ? 1 - 0.8 * drop2 : 1) : 1 - 0.8 * drop1);
    fade(c, a, () => {
      c.fillStyle = PICK(r) ? mix(C.muted, C.accent, blue) : C.muted;
      c.beginPath(); c.arc(px(+r.mi), py(r.pop), 12, 0, 7); c.fill();
    });
  });
  // the large town test 2 removes: struck out, with the reason
  fade(c, drop2, () => {
    const x = px(+CUT.mi), y = py(CUT.pop), o = 15;
    c.strokeStyle = C.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(x - o, y - o); c.lineTo(x + o, y + o); c.moveTo(x + o, y - o); c.lineTo(x - o, y + o); c.stroke();
    const w = txt(c, CUT.town, x + 30, y - 2, 24, 600, C.muted);
    hline(c, x + 30, x + 30 + w, y - 10, C.muted, 2);
    txt(c, `Gym ${Math.round(+CUT.mi)} miles away`, x + 30, y + 30, 24, 400, C.muted);
  });

  // ---- right panel: the running count, then the ranked table ----
  fade(c, axes * (1 - seg(t, T.answer, T.answer + 0.6)), () => {
    [[120, "towns checked", C.muted, 1], [TOWNS.filter(BIG).length, "with 40,000 or more people", C.ink, seg(t, T.test1 + 2.6, T.test1 + 3.4)],
     [TOP.length, "that pass both tests", C.accent, seg(t, T.test2 + 2.8, T.test2 + 3.6)]].forEach(([n, l, col, a], j) => fade(c, a, () => {
      const y = 400 + j * 190;
      txt(c, String(n), PANEL, y, 96, 600, col);
      txt(c, l, PANEL, y + 52, 32, 400, C.muted);
    }));
  });
  fade(c, ans, () => {
    // Alder Falls ringed, the next two named
    const [a, b, m] = TOP;
    c.strokeStyle = C.accent; c.lineWidth = 3; c.beginPath(); c.arc(px(+a.mi), py(a.pop), 22, 0, 7); c.stroke();
    txt(c, a.town, px(+a.mi) + 34, py(a.pop) + 10, 28, 600, C.accent);
    txt(c, b.town, px(+b.mi) + 24, py(b.pop) + 9, 24, 600, C.ink);
    txt(c, m.town, px(+m.mi) + 14, py(m.pop) - 22, 24, 600, C.ink); // above right: left of the dot it would cross the 25-mile line
    txt(c, "Towns that pass both tests, largest first", PANEL, 415, 24, 400, C.muted);
    txt(c, "Town", PANEL + 44, 495, 24, 400, C.muted);
    txt(c, "People", 1620, 495, 24, 400, C.muted, "right");
    txt(c, "Nearest gym", 1800, 495, 24, 400, C.muted, "right");
    hline(c, PANEL, 1800, 517, C.line, 2);
    TOP.slice(0, 3).forEach((r, j) => {
      const y = 585 + j * 84, col = j ? C.ink : C.accent;
      if (!j) rrect(c, PANEL - 12, y - 46, 1800 - PANEL + 24, 70, 8, C.accent + "14");
      txt(c, String(j + 1), PANEL, y, 32, 400, C.muted);
      txt(c, r.town, PANEL + 44, y, 32, 600, col);
      txt(c, num(r.pop), 1620, y, 32, j ? 400 : 600, col, "right");
      txt(c, `${Math.round(+r.mi)} miles`, 1800, y, 32, j ? 400 : 600, col, "right");
      if (j < 2) hline(c, PANEL, 1800, y + 34, C.line);
    });
  });
}

function mix(a, b, p) {
  const h = (s, i) => parseInt(s.slice(1 + 2 * i, 3 + 2 * i), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(lerp(h(a, i), h(b, i), clamp01(p))).toString(16).padStart(2, "0")).join("");
}
