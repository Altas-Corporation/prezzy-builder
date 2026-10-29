// Smoke test: the example builds, steps through every click without console errors, and rebuilds byte-identical.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { build } from '../build/index.mjs';

const EXAMPLE = fileURLToPath(new URL('../../../../examples/fernhill-bikes/', import.meta.url));
const hasFilm = fs.existsSync(path.join(EXAMPLE, 'films/idle-move/film.yaml')) && fs.existsSync(fileURLToPath(new URL('../film/render.mjs', import.meta.url)));

test('example deck builds, clicks through cleanly, and rebuilds identically', { timeout: 600_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prezzy-smoke-'));
  fs.cpSync(EXAMPLE, dir, { recursive: true, filter: (f) => !f.includes(`${path.sep}dist`) });
  if (!hasFilm) {
    const deckFile = path.join(dir, 'deck.yaml');
    fs.writeFileSync(deckFile, fs.readFileSync(deckFile, 'utf8').replace(/(- page: 04-idle-move\n\s+takeaway: [^\n]+)/, '$1\n    hidden: true'));
  }
  const sha = () => crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, 'dist/deck.html'))).digest('hex');

  const r = await build(dir);
  assert.equal(r.pages, hasFilm ? 8 : 7);
  const first = sha();

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(r.html).href);
    assert.equal(await page.locator('.page').count(), r.pages);
    if (hasFilm) {
      // arriving on a film page plays its first scene instead of waiting on the opening frame
      await page.evaluate(() => window.deck.go(3));
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => document.querySelector('.page.on video').paused), false, 'a film page should start playing on arrival');
      // film controls show on a film page, and a click on their track seeks the film without leaving the page
      await page.mouse.move(400, 300); await page.mouse.move(410, 300);
      await page.waitForTimeout(400);
      assert.ok(await page.isVisible('#vc .seek'), 'film controls should show on a film page');
      const s = await page.locator('#vc .seek').boundingBox();
      await page.mouse.click(s.x + s.width * 0.75, s.y + s.height / 2);
      const { t, d } = await page.evaluate(() => { const v = document.querySelector('.page.on video'); return { t: v.currentTime, d: v.duration }; });
      assert.ok(Math.abs(t / d - 0.75) < 0.05, `seeking to 75% should move the film there, got ${t} of ${d}`);
      assert.equal(await page.evaluate(() => window.deck.page), 3, 'a click on the controls must not advance the page');
      await page.evaluate(() => window.deck.go(0));
      await page.waitForTimeout(100);
      assert.equal(await page.isVisible('#vc'), false, 'film controls should hide on a page without a film');
    }
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(1500); // longer than any transition
    }
    assert.equal(await page.evaluate(() => window.deck.page), r.pages - 1, 'every click should land on the last page');
    await page.keyboard.press('Home');
    assert.equal(await page.evaluate(() => window.deck.page), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }

  await build(dir);
  assert.equal(sha(), first, 'a second build must be byte-identical');
  fs.rmSync(dir, { recursive: true, force: true });
});
