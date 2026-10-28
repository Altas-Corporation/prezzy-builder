// PPTX importer smoke test on the synthetic fixture (regenerate it with test/fixtures/make-fixture.py)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import YAML from 'yaml';
import { execFileSync } from 'node:child_process';
import { importPptx } from '../pptx/import.mjs';

const fixture = new URL('./fixtures/synthetic.pptx', import.meta.url).pathname;

test('imports the synthetic deck', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prezzy-pptx-'));
  const r = await importPptx(fixture, dir, { pin: false });
  const read = (f) => YAML.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const deck = read('deck.yaml');
  assert.equal(r.slides, 8);
  assert.deepEqual(r.hidden, [5]);
  assert.equal(deck.title, 'Sample planning review');
  assert.equal(deck.storyline[4].hidden, true);
  assert.equal(read('theme.yaml').stage.height, 1080);
  const page = (n) => Object.fromEntries(read(`pages/${deck.storyline[n - 1].page}.yaml`).elements.map((e) => [e.id, e]));

  const g = page(3); // 90-degree child of a 2x-wide group: the group's x scale lands on the child's height
  assert.deepEqual([g['s03-5'].w, g['s03-5'].h, g['s03-5'].rotate], [432, 86.4, 90]);
  assert.equal(g['s03-9'].rotate, 20); // nested group rotation reaches the child

  const s = page(2);
  assert.match(s['s02-8'].d, /^M/); // rotated arrow baked into a stage-px path
  assert.equal(s['s02-13'].shape, 'line');
  assert.ok(s['s02-13-tail'], 'arrowhead');
  assert.match(s['s02-12'].fill, /^linear-gradient\(90deg/);
  const runs = s['s02-14'].paragraphs[0].runs;
  assert.deepEqual(runs.map((x) => [x.weight, x.italic]), [[400, false], [700, false], [400, true], [400, false]]);
  assert.deepEqual([s['s02-15'].shape, s['s02-15'].dash], ['line', [6, 2]]); // sysDash at 3 px: 3:1 times the width
  assert.deepEqual(s['s02-16'].stroke.dash, [12, 9]); // dash on an outline: 4:3 times the width

  const b = page(4);
  assert.deepEqual(b['s04-4'].crop, [0.25, 0.1, 0, 0.15]);
  assert.ok(fs.existsSync(path.join(dir, b['s04-4'].src)));
  const paras = b['s04-3'].paragraphs;
  assert.deepEqual(paras.map((p) => p.bullet), ['•', '–', '–', '•', '•']);
  assert.ok(paras[1].indent > paras[0].indent && paras[0].firstLine < 0);
  for (const e of Object.values(b)) assert.equal(e.override, 'imported');

  const t = Object.values(page(7)).filter((e) => e.paragraphs); // empty paragraphs, numbering, hard breaks, runs
  const nums = t.find((e) => e.paragraphs[0].runs[0].text === 'Item A').paragraphs;
  assert.deepEqual(nums.map((p) => p.bullet ?? null), ['1)', null, '2)', null, '3)', null, null, null, null]);
  assert.deepEqual([nums[1].runs[0].text, nums[1].runs[0].size], ['', 40]); // an empty paragraph keeps its endParaRPr size
  assert.deepEqual(nums[7].runs.map((x) => x.text), ['\n', 'Item E between line breaks', '\n']);
  const small = t.find((e) => e.paragraphs.at(-1).runs[0].text === 'Small bullet in its own font').paragraphs.at(-1);
  assert.deepEqual([small.bulletFont, small.bulletSize, small.runs[0].size], ['Arial', 32, 40]); // buFont, buSzPct 80% of the first run
  const refit = t.find((e) => e.paragraphs[0].runs[0].text === 'Short refit title');
  assert.equal(refit.paragraphs[0].runs[0].size, 48); // fontScale 90% is off PowerPoint's steps; the text fits at 100%
  const rich = t.find((e) => e.paragraphs[0].runs[0].text === 'Underlined').paragraphs;
  assert.deepEqual(rich[0].runs.map((x) => [x.underline ?? false, x.baseline ?? null]),
    [[true, null], [false, null], [false, 'super'], [false, null], [false, 'sub'], [false, null]]);
  assert.deepEqual([rich[1].spaceBefore, rich[2].lineHeight, rich[4].lineHeight], [24, 2.4, 1]);

  const g8 = page(8), cell = (rc) => Object.values(g8).find((e) => e.id.endsWith(`-${rc}`));
  assert.equal(cell('r1c2').w, r1(cell('r1c1').w * 2.6)); // gridSpan 2: columns of 3.6 + 1.6 in against 2.0 in
  assert.equal(cell('r1c3'), undefined); // hMerge cell is covered
  assert.equal(cell('r2c1').h, r1(cell('r2c2').h + cell('r3c2').h)); // rowSpan 2
  assert.ok(cell('r2c2').h > 72, 'the long cell grows its row past the stored 0.5 in');
  assert.equal(cell('r2c2-text').valign, 'middle');
  assert.ok(cell('r2c2-l').from && cell('r2c2-l').color);
  const glyph = cell('r2c3-text').paragraphs[0].bulletImage;
  assert.ok(glyph && fs.existsSync(path.join(dir, glyph.src)), 'picture bullet on a lone space');
  assert.ok(Object.values(g8).some((e) => e.shape === 'path' && /C/.test(e.d)), 'pie preset drawn as a path');
  const chart = Object.values(g8).find((e) => e.shape === 'image');
  assert.ok(chart ? fs.existsSync(path.join(dir, chart.src)) : r.skipped.some((x) => /chart/.test(x)), 'chart as a picture, or skipped without LibreOffice');
});
const r1 = (v) => Math.round(v * 10) / 10;

test('embeds installed theme fonts', async (t) => {
  let installed = '';
  try { installed = execFileSync('fc-list', [':', 'family']).toString(); } catch { /* no fontconfig */ }
  if (!/DejaVu Sans/.test(installed)) return t.skip('DejaVu Sans is not installed here');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prezzy-pptx-'));
  const r = await importPptx(fixture, dir, { pin: false });
  const files = YAML.parse(fs.readFileSync(path.join(dir, 'theme.yaml'), 'utf8')).fonts.heading.files;
  assert.deepEqual(r.embedded, ['DejaVu Sans']);
  assert.ok(files['400'] && fs.existsSync(path.join(dir, files['400'])));
});

test('pins every text box from a PDF render', async (t) => {
  const has = (b) => { try { execFileSync('which', [b], { stdio: 'ignore' }); return true; } catch { return false; } };
  if (!has('soffice') || !has('pdftotext')) return t.skip('needs LibreOffice and poppler');
  const r = await importPptx(fixture, fs.mkdtempSync(path.join(os.tmpdir(), 'prezzy-pptx-')));
  const [, n, of] = r.pin.match(/(\d+) of (\d+)/);
  assert.equal(n, of, r.pin); // a digit beside a numbered line on the same baseline keeps its own word
});
