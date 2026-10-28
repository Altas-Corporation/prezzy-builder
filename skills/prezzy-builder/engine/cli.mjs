#!/usr/bin/env node
// prezzy: build, check, or scaffold a deck; film, import-pptx and holds hand off to their own modules.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `usage:
  prezzy build <deckDir> [--pdf]   build dist/deck.html (and dist/deck.pdf)
  prezzy check <deckDir>           validate the config without building
  prezzy new <deckDir>             start a deck from the example theme
  prezzy shots <deckDir>           review images: every page, and every page's arrival
  prezzy film ...                  render a film (see the film docs)
  prezzy import-pptx ...           import a PowerPoint file
  prezzy holds ...                 suggest hold points for a video`;

const DELEGATE = { film: './film/render.mjs', 'import-pptx': './pptx/import.mjs', holds: './video/holds.mjs', shots: './build/shots.mjs' };
const EXAMPLE = fileURLToPath(new URL('../example/', import.meta.url));

async function main([cmd, ...args]) {
  if (DELEGATE[cmd]) {
    let mod;
    try { mod = await import(DELEGATE[cmd]); }
    catch (e) { if (e.code === 'ERR_MODULE_NOT_FOUND') fail(`${cmd}: not installed in this copy of prezzy`); throw e; }
    return mod.cli(args);
  }
  const dir = args.find((a) => !a.startsWith('--'));
  if (!['build', 'check', 'new'].includes(cmd) || !dir) { console.log(HELP); process.exit(cmd ? 1 : 0); }
  if (cmd === 'new') return scaffold(dir);
  if (!fs.existsSync(path.join(dir, 'deck.yaml'))) fail(`${dir}: no deck.yaml here; is this a deck folder?`);
  const { build, check, BuildError } = await import('./build/index.mjs');
  try {
    if (cmd === 'check') { const r = check(dir); console.log(`OK: ${r.pages.length} pages, no problems found (text fit is checked by build)`); return; }
    const r = await build(dir, { pdf: args.includes('--pdf') });
    console.log(`Built ${path.relative(process.cwd(), r.html)}: ${r.pages} pages, ${(r.bytes / 1e6).toFixed(1)} MB`);
    if (r.pdf) console.log(`Built ${path.relative(process.cwd(), r.pdf)}`);
  } catch (e) {
    if (e instanceof BuildError) { e.lines.forEach((l) => console.error(l)); process.exit(1); }
    throw e;
  }
}

function scaffold(dir) {
  if (fs.existsSync(path.join(dir, 'deck.yaml'))) fail(`${dir}: already has a deck.yaml; pick an empty folder`);
  fs.mkdirSync(path.join(dir, 'pages'), { recursive: true });
  fs.copyFileSync(path.join(EXAMPLE, 'theme.yaml'), path.join(dir, 'theme.yaml'));
  fs.cpSync(path.join(EXAMPLE, 'assets', 'fonts'), path.join(dir, 'assets', 'fonts'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'deck.yaml'), `title: Untitled deck
goal: One sentence on what this deck must win
audience: Who is in the room, how long, live or sent
narrative: >
  One paragraph that carries the argument from start to end.
storyline: []   # add pages here in order: - { page: 01-cover, takeaway: ... }
settings:
  transitions: auto
  pageNumbers: true
`);
  console.log(`Created ${dir}: deck.yaml, theme.yaml, assets/fonts, pages/`);
}

function fail(msg) { console.error(msg); process.exit(1); }

main(process.argv.slice(2)).catch((e) => fail(e.message.split('\n')[0]));
