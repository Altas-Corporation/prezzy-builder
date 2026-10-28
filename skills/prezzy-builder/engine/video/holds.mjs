// Video tools: click-exact re-encode, hold suggestion, contact sheets.
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename, resolve } from 'node:path';

const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
const probe = (src) => {
  const s = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=r_frame_rate,width,height:format=duration', '-of', 'json', src]).toString());
  const [n, d] = s.streams[0].r_frame_rate.split('/').map(Number);
  return { fps: n / (d || 1), duration: +s.format.duration, ...s.streams[0] };
};
const hashFile = (f) => new Promise((ok, no) => {
  const h = createHash('sha256');
  createReadStream(f).on('data', (c) => h.update(c)).on('end', () => ok(h.digest('hex').slice(0, 16))).on('error', no);
});

export async function prepareVideo(src, deckDir) {
  const cache = join(deckDir, '.cache');
  mkdirSync(cache, { recursive: true });
  const out = join(cache, `${basename(src).replace(/\.[^.]+$/, '')}-${await hashFile(src)}.mp4`);
  if (existsSync(out)) return out;
  const { fps } = probe(src);
  const g = String(Math.round(fps));
  const tmp = out + '.part.mp4';
  ff(['-i', src, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow',
    '-g', g, '-keyint_min', g, '-sc_threshold', '0', '-movflags', '+faststart', tmp]);
  renameSync(tmp, out);
  const r = await new Promise((ok) => {
    let e = ''; const p = spawn('ffmpeg', ['-hide_banner', '-i', out, '-i', src, '-lavfi', '[0:v][1:v]ssim', '-f', 'null', '-']);
    p.stderr.on('data', (c) => (e += c)); p.on('close', () => ok(e));
  });
  const all = +(r.match(/SSIM Y:.*All:([\d.]+)/)?.[1] ?? NaN);
  if (!(all >= 0.99)) console.warn(`prezzy: re-encode SSIM ${all} is below 0.99 for ${src}`);
  else console.log(`prezzy: re-encoded ${basename(src)} (SSIM ${all})`);
  return out;
}

// Mean absolute gray difference between consecutive frames sampled at `rate` Hz on a 64x36 thumbnail.
async function frameDiffs(src, rate) {
  const W = 64, H = 36, N = W * H;
  const p = spawn('ffmpeg', ['-v', 'error', '-i', src, '-vf', `fps=${rate},scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-']);
  const diffs = []; let prev = null, buf = Buffer.alloc(0);
  for await (const c of p.stdout) {
    buf = Buffer.concat([buf, c]);
    while (buf.length >= N) {
      const f = buf.subarray(0, N); buf = buf.subarray(N);
      if (prev) { let s = 0; for (let i = 0; i < N; i++) s += Math.abs(f[i] - prev[i]); diffs.push(s / N); }
      prev = Buffer.from(f);
    }
  }
  return diffs; // diffs[i] = change between sample i and i+1
}

// Contact sheet: grab frames at `times`, label them, tile them with a headless browser (ffmpeg here has no drawtext).
async function sheet(src, times, out, cols = 4) {
  const dir = mkdtempSync(join(tmpdir(), 'prezzy-sheet-'));
  try {
    const { width, height } = probe(src);
    const tw = 320, th = Math.round((tw * height) / width);
    const cells = times.map((t, i) => {
      const f = join(dir, `${i}.jpg`);
      ff(['-ss', String(t), '-i', src, '-frames:v', '1', '-vf', `scale=${tw}:${th}`, '-q:v', '3', f]);
      return `<figure><img src="file://${f}"><figcaption>${t.toFixed(2)}s</figcaption></figure>`;
    });
    const html = join(dir, 'sheet.html');
    writeFileSync(html, `<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:6px;padding:6px;width:max-content">
<style>figure{margin:0}img{display:block}figcaption{font:bold 14px sans-serif;color:#fff;background:#000;padding:2px 6px}</style>${cells.join('')}`);
    const { chromium } = await import('playwright');
    const b = await chromium.launch({ executablePath: process.env.PREZZY_CHROME });
    const pg = await b.newPage({ viewport: { width: cols * (tw + 6) + 6, height: 200 } });
    await pg.goto('file://' + html);
    await pg.screenshot({ path: out, fullPage: true });
    await b.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
  return out;
}

export async function suggestHolds(src, { minGap = 3, minStill = 0.5, rate = 10, still = 0.5, outDir = '.' } = {}) {
  const { fps, duration } = probe(src);
  const d = await frameDiffs(src, rate);
  const snap = (t) => Math.round(t * fps) / fps;
  const raw = [];
  // A still run is >= minStill seconds of diffs below `still`; its last settled sample is the hold.
  for (let i = 0, j; i < d.length; i = j + 1) {
    for (j = i; j < d.length && d[j] < still; j++);
    const settledEnd = j / rate; // sample j is the first changed frame; j-1.. is still
    if (j > i && (j - i) / rate >= minStill) raw.push(snap(Math.min(settledEnd, duration - 1 / fps)));
  }
  // The film's last frame is a natural final hold even if it never changes afterwards.
  const holds = [];
  for (const t of raw) if (t > 0.3 && (!holds.length || t - holds.at(-1) >= minGap)) holds.push(+t.toFixed(2));
  const s = holds.length ? await sheet(src, holds, resolve(outDir, `${basename(src).replace(/\.[^.]+$/, '')}-holds.png`)) : null;
  return { holds, sheet: s };
}

export async function storyboard(src, { every = 2, outDir = '.' } = {}) {
  const { duration } = probe(src);
  const times = []; for (let t = 0; t < duration; t += every) times.push(t);
  return sheet(src, times, resolve(outDir, `${basename(src).replace(/\.[^.]+$/, '')}-storyboard.png`), 6);
}

export async function cli(args) {
  const a = args.filter((x) => !x.startsWith('--'));
  const flag = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; };
  const src = a[0];
  if (!src || !existsSync(src)) { console.error('usage: prezzy holds <video> [--storyboard <sec>] [--min-gap <sec>]'); process.exitCode = 1; return; }
  const { holds, sheet: s } = await suggestHolds(src, { minGap: +(flag('--min-gap') ?? 3) });
  console.log(`holds: [${holds.join(', ')}]`);
  console.log(`review sheet: ${s}`);
  if (flag('--storyboard')) console.log(`storyboard: ${await storyboard(src, { every: +flag('--storyboard') })}`);
}
