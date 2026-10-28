// PPTX importer smoke test on the synthetic fixture (regenerate it with test/fixtures/make-fixture.py)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import YAML from 'yaml';
import { importPptx } from '../pptx/import.mjs';

const fixture = new URL('./fixtures/synthetic.pptx', import.meta.url).pathname;

test('imports the synthetic deck', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prezzy-pptx-'));
  const r = await importPptx(fixture, dir, { pin: false });
  const read = (f) => YAML.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const deck = read('deck.yaml');
  assert.equal(r.slides, 6);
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

  const b = page(4);
  assert.deepEqual(b['s04-4'].crop, [0.25, 0.1, 0, 0.15]);
  assert.ok(fs.existsSync(path.join(dir, b['s04-4'].src)));
  const paras = b['s04-3'].paragraphs;
  assert.deepEqual(paras.map((p) => p.bullet), ['•', '–', '–', '•', '•']);
  assert.ok(paras[1].indent > paras[0].indent && paras[0].firstLine < 0);
  for (const e of Object.values(b)) assert.equal(e.override, 'imported');
});
