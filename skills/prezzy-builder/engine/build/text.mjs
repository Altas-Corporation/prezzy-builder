// Measures every text block in headless Chromium with the deck's own fonts, then pins the line breaks
// so the browser never wraps at show time. Fails on overflow and on maxLines.
import { chromium } from 'playwright';

// superscript and subscript draw at 65% of the run's size, as PowerPoint does
export const fontCss = (r) => `${r.italic ? 'italic ' : ''}${r.weight} ${r.baseline ? Math.round(r.size * 65) / 100 : r.size}px \'${r.font}\', sans-serif`;

export async function pinText(els, fontFaces, errors) {
  if (!els.length) return;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    // geometricPrecision: embedded fonts measure with unrounded advances, as installed ones do (italics ran ~2% wide otherwise)
    await page.setContent(`<!doctype html><style>${fontFaces}body{text-rendering:geometricPrecision}</style><body></body>`);
    const blocks = els.map((e) => ({
      paras: e.paras.map((p) => ({ ...p, width: e.w - e.inset[0] - e.inset[2] - textLeft(p), textIndent: offsets(p).first - textLeft(p) })),
      pinned: !!e.pinned, hard: !!e.pptx,
    }));
    const res = await page.evaluate(measure, { blocks, fontOf: fontCss.toString() });
    els.forEach((e, i) => layout(e, e.pinned ? pinnedLines(e) : res[i], errors));
  } finally { await browser.close(); }
}

// x offsets inside the block: wrapped lines at `left`, the first line at `first`, the bullet at `bullet`
const offsets = (p) => {
  const ind = p.indent || 0;
  if (p.firstLine != null) return p.bullet ? { left: ind, first: ind, bullet: ind + p.firstLine } : { left: ind, first: ind + p.firstLine, bullet: 0 };
  const b = p.bullet ? Math.round((p.runs[0]?.size || 32) * 1.1) : 0;
  return { left: ind + b, first: ind + b, bullet: ind };
};
const textLeft = (p) => offsets(p).left;

// runs in the page: returns, per block, per paragraph, a list of lines of { text, run } segments
async function measure({ blocks, fontOf }) {
  const font = new Function(`return ${fontOf}`)();
  const loads = new Set();
  blocks.forEach((b) => b.paras.forEach((p) => p.runs.forEach((r) => loads.add(font(r)))));
  await Promise.all([...loads].map((f) => document.fonts.load(f)));
  return blocks.map((b) => b.pinned ? null : b.paras.map((p) => {
    if (!b.hard) return chunk(p, p.runs.map((r, ri) => [r.text, ri]), p.textIndent);
    // imported text: a hard break (PowerPoint's <a:br>) ends a line; an empty piece is an empty line
    const pieces = [[]];
    p.runs.forEach((r, ri) => r.text.split('\n').forEach((t, k) => { if (k) pieces.push([]); if (t) pieces.at(-1).push([t, ri]); }));
    const out = { lines: [], wide: null };
    pieces.forEach((pc, i) => {
      const m = pc.length ? chunk(p, pc, i ? 0 : p.textIndent) : { lines: [[]] };
      out.lines.push(...m.lines); out.wide ??= m.wide;
    });
    return out;
  }));
  function chunk(p, texts, indent) {
    const box = document.createElement('div');
    box.style.cssText = `position:absolute;left:0;top:0;width:${p.width}px;text-indent:${indent}px;text-wrap:${p.balance ? 'balance' : 'wrap'};line-height:${p.lineHeight};white-space:normal;overflow-wrap:normal`;
    const spans = [];
    texts.forEach(([text, ri]) => { const r = p.runs[ri]; text.split(/(\s+)/).filter(Boolean).forEach((tok) => {
      const s = document.createElement('span');
      s.textContent = tok;
      s.style.cssText = `font:${font(r)};letter-spacing:${r.ls || 0}em`;
      box.append(s); spans.push({ s, tok, ri });
    }); });
    document.body.append(box);
    const lines = []; let top = null, wide = null;
    for (const { s, tok, ri } of spans) {
      const rect = s.getClientRects()[0];
      if (!rect) continue;
      if (/\S/.test(tok) && rect.right > p.width + 0.5) wide = tok;
      if (top === null || rect.top > top + 1) { if (/^\s+$/.test(tok)) continue; lines.push([]); top = rect.top; }
      const line = lines[lines.length - 1], last = line[line.length - 1];
      if (last && last.run === ri) last.text += tok; else line.push({ text: tok, run: ri });
    }
    box.remove();
    lines.forEach((l) => { const z = l[l.length - 1]; z.text = z.text.replace(/\s+$/, ''); });
    return { lines, wide };
  }
}

// imported text: lines[pi][li] are PowerPoint's own breaks; map each back onto the paragraph's runs
function pinnedLines(e) {
  return e.paras.map((p, pi) => {
    const full = p.runs.map((r) => r.text).join(''), ends = [];
    p.runs.reduce((a, r) => (ends.push(a + r.text.length), a + r.text.length), 0);
    let at = 0;
    const lines = (e.pinned[pi] || [full]).map((ls) => {
      const s = String(ls), start = full.indexOf(s, at);
      if (start < 0) return [{ text: s, run: 0 }];
      at = start + s.length;
      const segs = [];
      for (let c = start; c < at;) {
        const ri = ends.findIndex((x) => x > c), end = Math.min(ends[ri], at);
        segs.push({ text: full.slice(c, end), run: ri }); c = end;
      }
      return segs;
    });
    return { lines };
  });
}

function layout(e, res, errors) {
  const out = []; let y = 0;
  res.forEach(({ lines, wide }, pi) => {
    const p = e.paras[pi];
    if (wide && !e.pinned) errors.push(`${e.where}: the word '${wide}' is wider than its slot (${Math.round(e.w)} px)`);
    if (pi > 0) y += p.spaceBefore || 0;
    (lines.length ? lines : [[]]).forEach((segs, li) => { // an empty paragraph still takes one line at its size
      const size = Math.max(0, ...segs.map((s) => p.runs[s.run]?.size || 0)) || p.runs[0]?.size || 0;
      const h = size * p.lineHeight;
      const o = offsets(p);
      out.push({ y, h, align: p.align, left: li === 0 ? o.first : o.left, bullet: li === 0 ? p.bullet : null, bulletFont: p.bulletFont, bulletSize: p.bulletSize, bulletImage: li === 0 ? p.bulletImage : null, indent: o.bullet, segs: segs.map((s) => ({ ...p.runs[s.run], text: s.text })) });
      y += h;
    });
  });
  const room = e.h - e.inset[1] - e.inset[3];
  const name = e.where.split(': ').slice(1).join(': ') || e.id;
  if (e.maxLines && out.length > e.maxLines) errors.push(`${e.where}: ${out.length} lines, ${e.role} allows ${e.maxLines}`);
  else if (!e.pinned && y > room + 0.5) errors.push(`${e.where}: needs ${Math.ceil(y)} px of height, ${name} has ${Math.floor(room)} px; shorten the text`);
  const off = e.valign === 'bottom' ? room - y : e.valign === 'middle' ? (room - y) / 2 : 0;
  out.forEach((l) => (l.y += e.inset[1] + off));
  e.lines = out;
  e.textTop = e.y + (out[0]?.y ?? 0);
}
