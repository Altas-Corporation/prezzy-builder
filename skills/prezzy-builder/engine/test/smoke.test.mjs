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
const hasFilm = fs.existsSync(path.join(EXAMPLE, 'films/fleet/film.yaml')) && fs.existsSync(fileURLToPath(new URL('../film/render.mjs', import.meta.url)));

test('example deck builds, clicks through cleanly, and rebuilds identically', { timeout: 600_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prezzy-smoke-'));
  fs.cpSync(EXAMPLE, dir, { recursive: true, filter: (f) => !f.includes(`${path.sep}dist`) });
  if (!hasFilm) {
    const deckFile = path.join(dir, 'deck.yaml');
    fs.writeFileSync(deckFile, fs.readFileSync(deckFile, 'utf8').replace(/(- page: 05-fleet\n\s+takeaway: [^\n]+)/, '$1\n    hidden: true'));
  }
  const sha = () => crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, 'dist/deck.html'))).digest('hex');

  const r = await build(dir);
  assert.equal(r.pages, hasFilm ? 6 : 5);
  const first = sha();

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(r.html).href);
    assert.equal(await page.locator('.page').count(), r.pages);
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
