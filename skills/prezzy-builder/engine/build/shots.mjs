// prezzy shots: review images of a built deck. One PNG per settled page, a sheet of all pages, and a strip of
// each page's arrival (4 frames through its transition) so motion can be judged without watching it.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const FRAMES = [0.15, 0.4, 0.65, 0.9]; // fractions of a 1300 ms move

export async function shots(deckDir) {
  const html = path.join(deckDir, 'dist', 'deck.html');
  if (!fs.existsSync(html)) throw new Error(`${html} not found; run prezzy build first`);
  const out = path.join(deckDir, 'dist', 'shots');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.goto(pathToFileURL(html).href);
    await page.waitForTimeout(500);
    const n = await page.evaluate(() => document.querySelectorAll('.page').length);
    const pages = [], strips = [];
    for (let i = 1; i <= n; i++) {
      await page.goto(`${pathToFileURL(html).href}#${i}`);
      await page.waitForTimeout(400);
      // a film page shows its first hold, not its blank opening frame
      await page.evaluate(() => new Promise((ok) => {
        const v = document.querySelector('.page.on video');
        if (!v) return ok();
        v.pause(); v.playing = false; // the page autoplays its first scene; hold it still for the picture
        v.addEventListener('seeked', () => ok(), { once: true });
        v.currentTime = Number.isFinite(v.stops?.[1]) ? v.stops[1] : v.duration || 0;
        setTimeout(ok, 2000);
      }));
      const file = path.join(out, `${String(i).padStart(2, '0')}.png`);
      await page.screenshot({ path: file });
      pages.push(file);
      if (i === 1) continue;
      // arrive at page i from page i-1 with a forward click, capturing the move
      await page.goto(`${pathToFileURL(html).href}#${i - 1}`);
      await page.waitForTimeout(400);
      // a film page takes one click per scene before the page changes
      for (let tries = 0; tries < 60; tries++) {
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(20);
        if (await page.evaluate((k) => document.querySelectorAll('.page')[k].classList.contains('on'), i - 1)) break; // the move has started
        await page.waitForTimeout(300);
      }
      const t0 = Date.now() - 20, row = [];
      for (const f of FRAMES) {
        await page.waitForTimeout(Math.max(0, f * 1300 - (Date.now() - t0)));
        row.push(await page.screenshot({ type: 'jpeg', quality: 70 }));
      }
      strips.push({ i, row });
      await page.waitForTimeout(1200);
    }
    await sheet(page, pages.map((f) => [fs.readFileSync(f)]), 2, path.join(out, 'pages.png'), (k) => `${k + 1}`);
    await sheet(page, strips.map((s) => s.row), FRAMES.length, path.join(out, 'transitions.png'), (k) => `arriving at ${strips[k].i}`);
    return { out, count: n };
  } finally { await browser.close(); }
}

// tile images into one PNG: one labeled row per group when cols matches the group size, else a plain grid
async function sheet(page, groups, cols, file, label) {
  const cells = groups.flatMap((g, k) => g.map((buf, j) => ({ src: `data:image/png;base64,${buf.toString('base64')}`, cap: j === 0 ? label(k) : '' })));
  if (!cells.length) return;
  await page.setViewportSize({ width: cols * 490 + 10, height: 400 });
  await page.setContent(`<body style="margin:0;background:#222;font:14px sans-serif;color:#ddd;display:grid;grid-template-columns:repeat(${cols},480px);gap:10px;padding:10px">${cells.map((c) => `<figure style="margin:0"><img src="${c.src}" style="width:480px;display:block"><figcaption style="height:18px">${c.cap}</figcaption></figure>`).join('')}</body>`);
  await page.screenshot({ path: file, fullPage: true });
}

export async function cli(args) {
  const dir = args.find((a) => !a.startsWith('--'));
  if (!dir) { console.log('usage: prezzy shots <deckDir>'); process.exit(1); }
  const r = await shots(dir);
  console.log(`Wrote ${r.count} page images, pages.png and transitions.png to ${path.relative(process.cwd(), r.out)}`);
}
