// Turns resolved pages into one self-contained HTML file.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fontCss } from './text.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const px = (v) => `${Math.round(v * 100) / 100}px`;
const sw = (s) => Math.max(1, Math.round(s.width)); // Chrome floors a 1.5 px border to 1 px; PowerPoint's 0.75 pt reads as 2
const dashes = (s) => (Array.isArray(s.dash) ? s.dash.join(' ') : /\d/.test(s.dash) ? s.dash : `${s.width * 3} ${s.width * 2}`);
const runtime = fs.readFileSync(new URL('../runtime/runtime.js', import.meta.url), 'utf8');

export function deckHtml({ deck, theme, pages, fontFaces, media }) {
  const { width: W, height: H } = theme.stage, bg = theme.colors.bg;
  const body = pages.map((p) => `<section class="page" data-n="${p.n}" data-tr="${esc(JSON.stringify(p.tr))}">\n${p.els.map(elHtml).join('\n')}\n</section>`).join('\n');
  const blobs = media.map((m) => `<script type="application/octet-stream" id="${m.id}">${m.b64}</script>`).join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(deck.title || 'Deck')}</title>
<style>
${fontFaces}
@page{size:${W}px ${H}px;margin:0}
html,body{margin:0;height:100%;background:${bg};overflow:hidden}
#stage{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;background:${bg};overflow:hidden;cursor:default}
.page{position:absolute;inset:0;display:none}
.page.on{display:block}
.el{position:absolute;box-sizing:border-box;text-rendering:geometricPrecision}
.ln{position:absolute;left:0;right:0;white-space:pre}
.bu{position:absolute;top:0}
.el img,.el video,.el svg{display:block}
.el video{pointer-events:none}
.el .poster{display:none}
#hud button,#vc button{height:30px;min-width:30px;padding:0 12px;border:0;border-radius:4px;background:rgba(255,255,255,.1);color:inherit;font:inherit;white-space:nowrap;cursor:pointer}
#hud button:hover,#vc button:hover{background:rgba(255,255,255,.2)}
#hud .n{padding:0 4px;text-align:center;white-space:nowrap;font-variant-numeric:tabular-nums}
#hud .track{position:relative;top:-3px;display:flex;align-items:center;gap:6px;padding:0 4px}
#hud .track button{position:relative;display:flex;align-items:center;flex:none;height:12px;min-width:12px;padding:0;border-radius:2px;background:rgba(255,255,255,.22)}
#hud .track button:has(i){background:none}
#hud .track button.done:not(:has(i)){background:rgba(255,255,255,.7)}
#hud .track button[aria-current]:not(:has(i)),#hud .track i.now{background:#fff}
#hud .track button[aria-current]::after{content:"";position:absolute;left:0;right:0;bottom:-6px;height:2px;border-radius:1px;background:#fff}
#hud .track i{flex:none;width:0;height:12px;margin-left:0;border-radius:2px;background:rgba(255,255,255,.22);transition:width .3s ease,margin-left .3s ease}
#hud .track i:first-child,#hud .track button[aria-current] i{width:12px}
#hud .track button[aria-current] i+i{margin-left:3px}
#hud .track i.on{background:rgba(255,255,255,.7)}
#hud .track button:not([aria-current]):hover i:first-child,#hud .track button:not(:has(i)):hover,#hud .track button[aria-current] i:hover{background:#fff}
#hud,#vc{position:fixed;left:50%;bottom:18px;transform:translate(-50%,12px);box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:6px;background:rgba(20,22,28,.86);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#EEF0F3;font:500 14px/1 system-ui,sans-serif;opacity:0;transition:opacity .3s,transform .3s;pointer-events:none;z-index:10}
#vc{max-width:calc(100vw - 24px);user-select:none;-webkit-user-select:none}
#vc[hidden]{display:none}
#hud.show,#vc.show{opacity:1;transform:translate(-50%,0);pointer-events:auto}
#vc button{display:grid;place-items:center;padding:0}
#vc .t{flex:none;width:4ch;white-space:nowrap;font-variant-numeric:tabular-nums}
#vc .t:first-of-type{text-align:right}
#vc .seek{position:relative;flex:1;min-width:0;height:30px;margin:0 6px;cursor:pointer;touch-action:none;border-radius:4px}
#vc .seek>*{position:absolute;left:0;top:13px;height:4px;border-radius:2px}
#vc .rail{right:0;background:rgba(255,255,255,.22)}
#vc .seek b{background:#fff}
#vc .seek i{top:9px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#fff;transition:transform .15s}
#vc .seek:hover i,#vc .seek:active i{transform:scale(1.25)}
#hud button:focus-visible,#vc button:focus-visible,#vc .seek:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media (prefers-reduced-motion:reduce){#hud,#vc,#vc .seek i,#hud .track i{transition:none}}
body.idle,body.idle *{cursor:none}
@media print{
html,body{height:auto;overflow:visible}
#stage{position:static;transform:none!important;height:auto;overflow:visible}
.page{display:block!important;position:relative;width:${W}px;height:${H}px;overflow:hidden;break-after:page}
.page .el{opacity:1!important;visibility:visible!important}
video,#hud,#vc{display:none!important}
.el .poster{display:block}
}
</style></head>
<body><div id="stage">
${body}
</div>
${blobs}
<script>
${runtime.replace(/<\/script/gi, '<\\/script')}
</script>
</body></html>
`;
}

function elHtml(e) {
  const tf = [e.rotate ? `rotate(${Math.round(e.rotate * 100) / 100}deg)` : '', e.flip === 'h' ? 'scaleX(-1)' : e.flip === 'v' ? 'scaleY(-1)' : ''].filter(Boolean).join(' ');
  const st = [`left:${px(e.x)}`, `top:${px(e.y)}`, `width:${px(e.w)}`, `height:${px(e.h)}`, tf && `transform:${tf}`, e.opacity != null && `opacity:${e.opacity}`];
  let inner = '', cls = `el k-${e.kind}`;
  switch (e.kind) {
    case 'text':
      inner = e.lines.map((l) => {
        const run = (s) => `<span style="font:${fontCss(s)};color:${s.color}${s.ls ? `;letter-spacing:${s.ls}em` : ''}${s.underline ? ';text-decoration:underline' : ''}${s.baseline ? `;position:relative;top:${px(s.size * (s.baseline === 'super' ? -0.3 : 0.15))}` : ''}">${esc(s.text)}</span>`;
        // PowerPoint adds line spacing above the text, not around it: the glyphs sit on a single-spaced (1.2) line at the bottom
        const nat = (e.pptx && Math.max(0, ...l.segs.map((s) => s.size || 0)) * 1.2) || l.h, top = l.y + l.h - nat;
        const first = l.segs[0] || {}, bi = l.bulletImage;
        // centered or right-aligned lines carry the bullet inline, so it moves with the text
        const inline = (l.bullet || bi) && (l.align === 'center' || l.align === 'right');
        const pos = inline ? `display:inline-block;position:static;${bi ? '' : `width:${px(l.left - l.indent)};`}text-align:left` : `left:${px(e.inset[0] + l.indent)}`;
        // a bullet in its own font or size nests inside the text's font, so it sits on the text's baseline
        const bu = l.bulletFont || l.bulletSize ? `<span style="${l.bulletFont ? `font-family:'${esc(l.bulletFont)}',sans-serif;` : ''}${l.bulletSize ? `font-size:${px(l.bulletSize)}` : ''}">${esc(l.bullet)}</span>` : esc(l.bullet);
        const bullet = bi ? `<span class="bu" style="${pos};height:${px(nat)}"><img alt="" src="${bi.src}" style="height:${px(bi.size)};vertical-align:middle;display:inline"></span>`
          : l.bullet ? `<span class="bu" style="${pos};font:${fontCss(first)};line-height:${px(nat)};color:${first.color}">${bu}</span>` : '';
        return `<div class="ln" style="top:${px(top)};height:${px(nat)};line-height:${px(nat)};padding-left:${px(e.inset[0] + (inline ? l.indent : l.left))};padding-right:${px(e.inset[2])};text-align:${l.align}">${bullet}${l.segs.map(run).join('')}</div>`;
      }).join('');
      break;
    case 'rect': case 'ellipse': {
      const s = e.stroke;
      if (e.fill) st.push(`background:${e.fill}`);
      // stroke centered on the edge, as PowerPoint and SVG draw it; a dash pattern needs SVG
      if (s && !s.dash) st.push(`outline:${sw(s)}px solid ${s.color}`, `outline-offset:${px(-sw(s) / 2)}`);
      if (s?.dash) inner = `<svg width="${e.w}" height="${e.h}" style="position:absolute;inset:0;overflow:visible"><${e.kind === 'ellipse' ? `ellipse cx="${e.w / 2}" cy="${e.h / 2}" rx="${e.w / 2}" ry="${e.h / 2}"` : `rect width="${e.w}" height="${e.h}" rx="${e.radius || 0}" shape-rendering="crispEdges"`} fill="none" stroke="${s.color}" stroke-width="${sw(s)}" stroke-dasharray="${dashes(s)}"/></svg>`;
      if (e.kind === 'ellipse') st.push('border-radius:50%'); else if (e.radius) st.push(`border-radius:${px(e.radius)}`);
      if (e.fill && /^#|^rgb/.test(e.fill) && !s) cls += ' shape';
      break;
    }
    case 'image': {
      st.push('overflow:hidden');
      if (e.crop) {
        const [l, t, r, b] = e.crop, iw = e.w / (1 - l - r), ih = e.h / (1 - t - b);
        inner = `<img alt="" src="${e.src}" style="position:absolute;left:${px(-l * iw)};top:${px(-t * ih)};width:${px(iw)};height:${px(ih)}">`;
      } else inner = `<img alt="" src="${e.src}" style="width:100%;height:100%;object-fit:${e.fit};object-position:${e.pos || 'center'}">`;
      break;
    }
    case 'path': {
      const s = e.stroke;
      inner = `<svg width="${e.w}" height="${e.h}" viewBox="0 0 ${e.w} ${e.h}"><path d="${esc(e.d)}" fill="${e.fill || 'none'}"${s ? ` stroke="${s.color}" stroke-width="${s.width}"${s.dash ? ` stroke-dasharray="${dashes(s)}"` : ''}` : ''}/></svg>`;
      break;
    }
    case 'svg': inner = e.svg; break;
    case 'video':
      inner = `<video${e.coded ? ' class="coded"' : ''} muted playsinline preload="auto" data-media="${e.media}" data-holds="${esc(JSON.stringify(e.holds))}" width="${e.w}" height="${e.h}"></video>${e.poster ? `<img class="poster" alt="" src="${e.poster}" width="${e.w}" height="${e.h}">` : ''}`;
      break;
  }
  const open = `<div class="${cls}" data-id="${esc(e.id)}" data-rot="${Math.round((e.rotate || 0) * 100) / 100}" style="${st.filter(Boolean).join(';')}">${inner}</div>`;
  // same id + same markup on two pages = a shared element that must stay still
  return open.replace('<div ', `<div data-sig="${crypto.createHash('sha1').update(open).digest('hex').slice(0, 10)}" `);
}
