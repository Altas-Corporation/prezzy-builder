// build(deckDir) -> dist/deck.html (and dist/deck.pdf with { pdf: true })
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { loadDeck, dataUri } from './load.mjs';
import { pinText } from './text.mjs';
import { deckHtml } from './html.mjs';

export class BuildError extends Error { constructor(lines) { super(lines.join('\n')); this.lines = lines; } }

export function check(deckDir) {
  const r = loadDeck(path.resolve(deckDir), { forCheck: true });
  if (r.errors.length) throw new BuildError(r.errors);
  return r;
}

export async function build(deckDir, { pdf = false } = {}) {
  deckDir = path.resolve(deckDir);
  const r = check(deckDir), errors = [];
  const fontFaces = Object.values(r.theme.fonts).flatMap((f) => Object.entries(f.files || {}).map(([w, file]) =>
    `@font-face{font-family:"${f.family}";font-weight:${parseInt(w)};font-style:${/i$/.test(w) ? 'italic' : 'normal'};font-display:block;src:url(${dataUri(path.join(deckDir, file))})}`)).join('\n');

  const media = [];
  for (const p of r.pages) for (const e of p.els) if (e.kind === 'video') {
    try { await resolveFilm(e, r.theme, deckDir, media); } catch (err) { errors.push(`${e.where}: ${err.message.split('\n')[0]}`); }
  }
  const texts = r.pages.flatMap((p) => p.els.filter((e) => e.kind === 'text'));
  await pinText(texts, fontFaces, errors);
  // eyebrows on cover and section pages sit 24 px above the title's first line
  for (const p of r.pages) for (const e of p.els) if (e.above) { const t = p.els.find((x) => x.id === e.above); if (t) e.y = Math.round(t.textTop - 24 - e.h); }
  // framework bodies start 24 px under the tallest heading, so they align across columns
  for (const p of r.pages) for (const e of p.els) if (e.after) {
    const bottoms = p.els.filter((x) => e.after.includes(x.id) && x.lines?.length).map((x) => x.y + x.lines.at(-1).y + x.lines.at(-1).h);
    if (!bottoms.length) continue;
    const y = Math.round(Math.max(...bottoms) + 24), need = e.lines.at(-1) ? e.lines.at(-1).y + e.lines.at(-1).h : 0;
    e.h += e.y - y; e.y = y;
    if (need > e.h + 0.5) errors.push(`${e.where}: needs ${Math.ceil(need)} px of height, has ${Math.floor(e.h)} px; shorten the text`);
  }
  // framework boxes with short text move down to sit centered in the body rows, so no empty band is left below
  for (const p of r.pages) {
    const g = p.els.filter((e) => e.boxes);
    if (!g.length) continue;
    const end = Math.max(...g.map((e) => e.lines?.length ? e.y + e.lines.at(-1).y + e.lines.at(-1).h : e.y + e.h));
    const shift = Math.round((g[0].boxes - end) / 2);
    if (shift > 0) for (const e of g) { e.y += shift; if (e.after) e.h -= shift; }
  }
  if (errors.length) throw new BuildError(errors);

  const out = path.join(deckDir, 'dist', 'deck.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, deckHtml({ ...r, fontFaces, media }));
  const result = { html: out, pages: r.pages.length, bytes: fs.statSync(out).size };
  if (pdf) result.pdf = await printPdf(out, r.theme.stage);
  return result;
}

const sha = (...parts) => { const h = crypto.createHash('sha256'); parts.forEach((p) => h.update(p)); return h.digest('hex').slice(0, 16); };
const filesOf = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile()).sort();

async function resolveFilm(e, theme, deckDir, media) {
  const cache = path.join(deckDir, '.cache');
  fs.mkdirSync(cache, { recursive: true });
  const w = Math.round(e.w), h = Math.round(e.h);
  let mp4, holds = e.film.holds, poster;
  if (/\.(mp4|mov|m4v|webm)$/i.test(e.film.src)) {
    const { prepareVideo } = await importOr('../video/holds.mjs', 'video preparation');
    mp4 = await prepareVideo(e.abs, deckDir);
    poster = path.join(cache, `poster-${sha(fs.readFileSync(mp4))}.jpg`);
    if (!fs.existsSync(poster)) try { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-frames:v', '1', '-q:v', '3', poster]); } catch { poster = null; }
  } else {
    const key = sha(JSON.stringify(theme), `${w}x${h}`, ...filesOf(e.abs).flatMap((f) => [f, fs.readFileSync(path.join(e.abs, f))]));
    const memo = path.join(cache, `film-${key}.json`);
    let res = fs.existsSync(memo) && JSON.parse(fs.readFileSync(memo, 'utf8'));
    if (!res || !fs.existsSync(res.mp4)) {
      const { renderFilm } = await importOr('../film/render.mjs', 'the film renderer');
      res = await renderFilm(e.abs, { width: w, height: h, theme, deckDir });
      fs.writeFileSync(memo, JSON.stringify(res));
    }
    ({ mp4, poster } = res);
    holds = holds ?? res.holds;
  }
  const bytes = fs.readFileSync(mp4), id = `media-${sha(bytes)}`;
  if (!media.some((m) => m.id === id)) media.push({ id, b64: bytes.toString('base64') });
  Object.assign(e, { media: id, holds: [...(holds || [])].sort((a, b) => a - b), poster: poster && fs.existsSync(poster) ? dataUri(poster) : null });
}

async function importOr(rel, what) {
  try { return await import(new URL(rel, import.meta.url)); }
  catch (err) { if (err.code === 'ERR_MODULE_NOT_FOUND') throw new Error(`${what} is not installed (${rel.replace('../', 'engine/')} missing)`); throw err; }
}

async function printPdf(htmlFile, stage) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: stage.width, height: stage.height } });
    await page.goto(pathToFileURL(htmlFile).href);
    await page.evaluate(() => document.fonts.ready);
    const out = htmlFile.replace(/\.html$/, '.pdf');
    await page.pdf({ path: out, width: `${stage.width}px`, height: `${stage.height}px`, printBackground: true });
    return out;
  } finally { await browser.close(); }
}
