// Deck runtime: fit the stage, step pages and video holds, run transitions on one clock with one sine ease.
(() => {
  const stage = document.getElementById('stage');
  const pages = [...document.querySelectorAll('.page')];
  const W = stage.offsetWidth, H = stage.offsetHeight;
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  const MS = { fade: 1100, zoom: 1100, carry: 1300 };
  const ZOOM = 1.06;
  const FRAME = new Set(['bar', 'eyebrow', 'title', 'footnote', 'pagenum', 'logo']); // the page frame holds still in a zoom; only content moves
  let cur = 0, running = null, want = 0; // want: the page the last click asked for; the bar shows it at once

  const fit = () => {
    const s = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(${(innerWidth - W * s) / 2}px,${(innerHeight - H * s) / 2}px) scale(${s})`;
  };
  addEventListener('resize', fit); fit();

  const els = (p) => [...p.children].filter((e) => e.classList.contains('el'));
  document.querySelectorAll('.el').forEach((e) => (e.dataset.base = e.style.transform || ''));
  const box = (e) => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight, r: +e.dataset.rot || 0 });
  const reset = (e) => { e.style.opacity = ''; e.style.visibility = ''; e.style.transform = e.dataset.base; };

  // ---- video holds ----
  const media = {};
  const videoOf = (p) => p.querySelector('video');
  document.querySelectorAll('video[data-media]').forEach((v) => {
    const id = v.dataset.media;
    if (!media[id]) {
      const b = atob(document.getElementById(id).textContent), a = new Uint8Array(b.length);
      for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      media[id] = URL.createObjectURL(new Blob([a], { type: 'video/mp4' }));
    }
    v.src = media[id];
    v.stops = [0, ...JSON.parse(v.dataset.holds || '[]'), Infinity];
    // a coded film's background is the theme bg, but decoders shade it slightly differently per machine;
    // match the stage to the decoded pixel so the film's edge never shows
    if (v.classList.contains('coded')) v.addEventListener('loadeddata', () => {
      const c = document.createElement('canvas'); c.width = c.height = 1;
      const g = c.getContext('2d'); g.drawImage(v, 2, 2, 1, 1, 0, 0, 1, 1); // shortcut: assumes the top-left corner is background
      const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
      v.closest('.page').dataset.bg = `rgb(${r},${gr},${b})`;
      if (v.closest('.page') === pages[cur]) stage.style.background = v.closest('.page').dataset.bg;
    }, { once: true });
    v.pos = 0;
  });
  const seek = (v, i) => { v.pause(); v.playing = false; v.pos = i; v.currentTime = i === v.stops.length - 1 ? v.duration || 0 : v.stops[i]; sync(); };
  const playTo = (v, i) => {
    v.playing = true; v.target = i; sync();
    const tick = () => {
      if (!v.playing || v.target !== i) return;
      if (v.ended || v.currentTime >= v.stops[i] - 0.02) { v.pause(); v.playing = false; v.pos = i; sync(); return; }
      requestAnimationFrame(tick);
    };
    v.play().catch(() => {}); requestAnimationFrame(tick);
  };
  // a film paused or scrubbed between holds sits in scene pos + 1; the next click finishes that scene
  const mid = (v) => v.currentTime > v.stops[v.pos] + 0.05;
  const scrub = (v, t, play) => {
    v.pause(); v.playing = false;
    v.currentTime = t = Math.min(Math.max(t, 0), v.duration);
    v.pos = t >= v.duration - 0.05 ? v.stops.length - 1 : v.stops.findLastIndex((s) => s <= t + 0.05);
    if (play && v.pos < v.stops.length - 1) playTo(v, v.pos + 1); else sync();
  };
  // returns true when the click was spent on the video
  const videoNext = (v) => {
    if (!v) return false;
    if (v.playing) { seek(v, v.target); return true; }
    if (v.pos < v.stops.length - 1) { playTo(v, v.pos + 1); return true; }
    return false;
  };
  const videoBack = (v) => {
    if (!v) return false;
    if (v.playing || mid(v)) { seek(v, v.pos); return true; }
    if (v.pos > 0) { seek(v, v.pos - 1); return true; }
    return false;
  };

  // ---- pages ----
  // a film page never waits on its opening frame: arriving plays the first scene; stepping back lands on the last frame
  function show(i, atEnd) {
    pages.forEach((p, j) => { p.classList.toggle('on', j === i); p.style.zIndex = ''; els(p).forEach(reset); });
    const v = videoOf(pages[i]);
    if (v) { if (atEnd) seek(v, v.stops.length - 1); else { seek(v, 0); playTo(v, 1); } }
    pages.forEach((p, j) => { const o = videoOf(p); if (o && j !== i) o.pause(); });
    cur = i; want = i;
    stage.style.background = pages[i].dataset.bg || '';
    sync();
    if (location.hash !== `#${i + 1}`) history.replaceState(null, '', `#${i + 1}`);
  }

  function go(i, animate, atEnd) {
    if (i < 0 || i >= pages.length || i === cur) return;
    if (running) running.finish();
    const tr = JSON.parse(pages[i].dataset.tr || '{}');
    want = i; sync();
    if (!animate || !tr.type || tr.type === 'cut') return show(i, atEnd);
    transition(pages[cur], pages[i], tr, () => show(i, atEnd));
  }

  function transition(from, to, tr, done) {
    const A = new Map(els(from).map((e) => [e.dataset.id, e]));
    const B = els(to);
    const v = videoOf(to); if (v) seek(v, 0);
    to.classList.add('on'); to.style.zIndex = 1;
    const still = new Set(), carry = tr.type === 'carry' ? [A.get(tr.carry[0]), B.find((e) => e.dataset.id === tr.carry[1])] : [];
    for (const b of B) { const a = A.get(b.dataset.id); if (a && a.dataset.sig === b.dataset.sig) { still.add(a); still.add(b); a.style.visibility = 'hidden'; } }
    const outs = [...A.values()].filter((e) => !still.has(e) && e !== carry[0]);
    const ins = B.filter((e) => !still.has(e) && e !== carry[1]);
    const swapped = new Set(ins.map((e) => e.dataset.id).filter((id) => id && outs.some((o) => o.dataset.id === id)));
    let P = null;
    if (tr.type === 'zoom') {
      const t = typeof tr.at === 'string' ? (A.get(tr.at) || B.find((e) => e.dataset.id === tr.at)) : null;
      P = t ? { x: t.offsetLeft + t.offsetWidth / 2, y: t.offsetTop + t.offsetHeight / 2 } : { x: tr.at[0], y: tr.at[1] };
    }
    const scaleAbout = (e, s) => {
      const b = box(e), dx = (b.x + b.w / 2 - P.x) * (s - 1), dy = (b.y + b.h / 2 - P.y) * (s - 1);
      e.style.transform = `translate(${dx}px,${dy}px) scale(${s}) ${e.dataset.base}`;
    };
    const morph = carry[0] && carry[1] ? carryMorph(carry[0], carry[1]) : null;
    const step = (k) => {
      // same clock, staggered fades: the old page is gone by .55 and the new one starts at .35, so text never double-exposes
      // an element replaced in place (same id, new content) hands over at .5 with no overlap at all
      const kOut = Math.min(1, k / 0.55), kIn = Math.max(0, (k - 0.35) / 0.65);
      const hOut = Math.min(1, k / 0.5), hIn = Math.max(0, (k - 0.5) / 0.5);
      outs.forEach((e) => (e.style.opacity = 1 - (swapped.has(e.dataset.id) ? hOut : kOut)));
      ins.forEach((e) => (e.style.opacity = swapped.has(e.dataset.id) ? hIn : kIn));
      if (P) {
        const zin = tr.dir !== 'out';
        outs.forEach((e) => FRAME.has(e.dataset.id) || scaleAbout(e, zin ? 1 + (ZOOM - 1) * k : 1 + (1 / ZOOM - 1) * k));
        ins.forEach((e) => FRAME.has(e.dataset.id) || scaleAbout(e, zin ? 1 / ZOOM + (1 - 1 / ZOOM) * k : ZOOM + (1 - ZOOM) * k));
      }
      if (morph) morph(k);
    };
    const ms = MS[tr.type] || 1100, t0 = performance.now();
    let raf;
    const finish = () => { cancelAnimationFrame(raf); running = null; if (morph) morph.end(); from.style.zIndex = ''; done(); };
    const frame = (now) => { const x = Math.min(1, (now - t0) / ms); step(ease(x)); if (x < 1) raf = requestAnimationFrame(frame); else finish(); };
    step(0);
    running = { finish };
    raf = requestAnimationFrame(frame);
  }

  // the old element travels into the new one's box: position, size, rotation and color on the same k
  function carryMorph(a, b) {
    const A = box(a), B = box(b);
    // a long element turning into one with the other orientation gets there by rotating, not squashing
    const solid = a.classList.contains('shape') && b.classList.contains('shape');
    if (solid && (A.w >= A.h) !== (B.w >= B.h)) Object.assign(B, { x: B.x + (B.w - B.h) / 2, y: B.y + (B.h - B.w) / 2, w: B.h, h: B.w, r: B.r - 90 });
    const fly = a.cloneNode(true), ghost = b.cloneNode(true);
    const ca = getComputedStyle(a).backgroundColor.match(/[\d.]+/g).map(Number), cb = getComputedStyle(b).backgroundColor.match(/[\d.]+/g).map(Number);
    const flip = (a.dataset.base.match(/scale[XY]\(-1\)/) || [''])[0];
    a.style.visibility = 'hidden'; b.style.visibility = 'hidden';
    fly.style.zIndex = ghost.style.zIndex = 2;
    stage.append(fly); if (!solid) stage.append(ghost);
    const L = (p, q, k) => p + (q - p) * k;
    const at = (k) => ({ x: L(A.x, B.x, k), y: L(A.y, B.y, k), w: L(A.w, B.w, k), h: L(A.h, B.h, k), r: L(A.r, B.r, k) });
    const f = (k) => {
      const c = at(k);
      if (solid) {
        Object.assign(fly.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px`, transform: `rotate(${c.r}deg) ${flip}`, background: `rgba(${ca.slice(0, 3).map((v, i) => Math.round(L(v, cb[i], k))).join(',')},${L(ca[3] ?? 1, cb[3] ?? 1, k)})` });
      } else {
        // text and images cannot morph their contents: both copies ride the same path and cross-fade
        const put = (e, o) => { const sx = c.w / o.w, sy = c.h / o.h; e.style.transform = `translate(${c.x + c.w / 2 - o.x - o.w / 2}px,${c.y + c.h / 2 - o.y - o.h / 2}px) scale(${sx},${sy}) rotate(${c.r - o.r}deg) ${e.dataset.base}`; };
        put(fly, A); put(ghost, box(b)); fly.style.opacity = 1 - k; ghost.style.opacity = k;
      }
    };
    f.end = () => { fly.remove(); ghost.remove(); a.style.visibility = ''; b.style.visibility = ''; };
    return f;
  }

  // ---- control bar: shows on mouse movement, fades after 1.5 s still, never in full screen ----
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.innerHTML = '<button data-a="back" aria-label="Previous">\u2190</button><div class="track"></div><span class="n"></span><button data-a="full">Full screen</button><button data-a="next" aria-label="Next">\u2192</button>';
  document.body.append(hud);
  const count = hud.querySelector('.n');
  // one box per page; a film page's box holds one segment per scene, so its extra clicks are visible
  const scenesOf = (p) => { const v = videoOf(p); return v ? v.stops.length - 1 : 0; };
  hud.querySelector('.track').innerHTML = pages.map((p, i) => `<button data-page="${i}" aria-label="Page ${i + 1}">${
    Array.from({ length: scenesOf(p) }, (_, j) => `<i data-scene="${j + 1}"></i>`).join('')}</button>`).join('');
  const boxes = [...hud.querySelectorAll('[data-page]')];
  // fixed sizes so the arrows never move: the track reserves room for the longest film's scenes, the label for its longest text
  const most = Math.max(1, ...pages.map(scenesOf));
  hud.querySelector('.track').style.width = `${pages.length * 12 + (pages.length - 1) * 6 + (most - 1) * 15}px`;
  count.textContent = `${pages.length} / ${pages.length}` + (most > 1 ? ` \u00b7 scene ${most} of ${most}` : '');
  count.style.width = `${count.scrollWidth + 2}px`;
  function sync() {
    if (!boxes) return;
    const v = videoOf(pages[want]), n = scenesOf(pages[want]), at = v ? (v.playing ? v.target : v.pos + mid(v)) : 0;
    boxes.forEach((b, i) => {
      b.toggleAttribute('aria-current', i === want);
      b.classList.toggle('done', i < want);
      b.querySelectorAll('i').forEach((s, j) => { s.classList.toggle('on', i < want); s.classList.toggle('now', i === want && j < Math.max(at, 1)); });
    });
    count.textContent = `${want + 1} / ${pages.length}` + (n > 1 ? ` \u00b7 ${at ? `scene ${at} of ${n}` : `${n} scenes`}` : '');
  }
  // ---- film controls: a row above the bar on film pages; play runs to the next hold, like a click ----
  const ICON = { play: '<path d="M4 2.5v11l9-5.5z"/>', pause: '<path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/>' };
  const vc = document.createElement('div');
  vc.id = 'vc'; vc.hidden = true;
  vc.innerHTML = '<button aria-label="Play"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"></svg></button><span class="t"></span>'
    + '<div class="seek" role="slider" tabindex="0" aria-label="Film position" aria-valuemin="0"><div class="rail"></div><b></b><i></i></div><span class="t"></span>';
  document.body.append(vc);
  vc.style.bottom = `${18 + hud.offsetHeight + 8}px`;
  vc.style.width = `${Math.max(480, hud.getBoundingClientRect().width)}px`;
  const [playBtn, seekEl] = [vc.querySelector('button'), vc.querySelector('.seek')];
  const [elapsed, total] = vc.querySelectorAll('.t'), rail = vc.querySelector('.rail'), fill = vc.querySelector('b'), knob = vc.querySelector('i');
  const film = () => { const v = videoOf(pages[want]); return v && v.duration ? v : null; };
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let shown = {};
  const paint = () => {
    const v = film();
    vc.hidden = !v;
    if (v) {
      const t = v.currentTime, d = v.duration, k = `${t / d * 100}%`;
      fill.style.width = k; knob.style.left = k;
      if (shown.v !== v) { // holds cut small gaps in the rail, so the scene stops are visible
        shown = { v };
        rail.style.maskImage = v.stops.slice(1, -1).map((s) => `linear-gradient(90deg,#000 calc(${s / d * 100}% - 1.5px),transparent 0 calc(${s / d * 100}% + 1.5px),#000 0)`).join(',') || 'none';
        rail.style.maskComposite = 'intersect';
        total.textContent = fmt(d); seekEl.setAttribute('aria-valuemax', Math.round(d));
      }
      if (shown.s !== fmt(t)) {
        shown.s = elapsed.textContent = fmt(t);
        seekEl.setAttribute('aria-valuenow', Math.round(t));
        seekEl.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
      }
      if (shown.p !== v.playing) {
        shown.p = v.playing;
        playBtn.setAttribute('aria-label', v.playing ? 'Pause' : 'Play');
        playBtn.firstChild.innerHTML = ICON[v.playing ? 'pause' : 'play'];
      }
    }
    requestAnimationFrame(paint);
  };
  paint();
  vc.addEventListener('click', (e) => e.stopPropagation()); // never also advance the page
  playBtn.addEventListener('click', () => {
    const v = film(); if (!v) return;
    if (v.playing) return scrub(v, v.currentTime);
    if (v.pos === v.stops.length - 1) seek(v, 0); // at the end, play starts over
    playTo(v, v.pos + 1);
  });
  const toT = (e, v) => { const r = seekEl.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * v.duration; };
  let resume = false;
  seekEl.addEventListener('pointerdown', (e) => {
    const v = film(); if (!v) return;
    resume = v.playing; seekEl.setPointerCapture(e.pointerId); scrub(v, toT(e, v));
  });
  seekEl.addEventListener('pointermove', (e) => { const v = film(); if (v && seekEl.hasPointerCapture(e.pointerId)) scrub(v, toT(e, v)); });
  seekEl.addEventListener('pointerup', () => {
    const v = film(); if (v && resume) scrub(v, v.currentTime, true);
    seekEl.blur(); // a pointer seek leaves the arrow keys with the deck, so a presenter's clicker keeps stepping
  });
  vc.addEventListener('keydown', (e) => {
    const v = film();
    if (e.target === seekEl && v) {
      const to = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, Home: -Infinity, End: Infinity }[e.key];
      if (to === undefined) return;
      scrub(v, v.currentTime + to, v.playing && Math.abs(to) !== Infinity);
    } else if (!(e.key === ' ' || e.key === 'Enter')) return; // the focused play button takes space and enter
    e.stopPropagation(); if (e.target === seekEl) e.preventDefault();
  });

  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const toggleFull = () => (isFull() ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  let idle;
  addEventListener('mousemove', () => {
    document.body.classList.remove('idle');
    if (!isFull()) { hud.classList.add('show'); vc.classList.add('show'); }
    clearTimeout(idle);
    idle = setTimeout(() => { if (!hud.matches(':hover') && !vc.matches(':hover')) { hud.classList.remove('show'); vc.classList.remove('show'); document.body.classList.add('idle'); } }, 1500);
  });
  document.addEventListener('fullscreenchange', () => { if (isFull()) { hud.classList.remove('show'); vc.classList.remove('show'); } });
  hud.addEventListener('click', (e) => {
    e.stopPropagation();
    const a = e.target.closest('button')?.dataset.a;
    const seg = e.target.closest('[data-scene]'), box = e.target.closest('[data-page]');
    if (box) {
      const i = +box.dataset.page;
      if (running) running.finish();
      if (i !== cur) show(i);
      if (seg) seek(videoOf(pages[i]), +seg.dataset.scene);
      return;
    }
    if (a === 'back') back(); else if (a === 'next') next(); else if (a === 'full') toggleFull();
  });

  // ---- input ----
  const next = () => { if (running) return running.finish(); if (!videoNext(videoOf(pages[cur]))) go(cur + 1, true); };
  const back = () => { if (running) running.finish(); if (!videoBack(videoOf(pages[cur]))) go(cur - 1, false, true); };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) next();
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) back();
    else if (k === 'Home') go(0, false);
    else if (k === 'End') go(pages.length - 1, false);
    else if (k === 'f') toggleFull();
    else return;
    e.preventDefault();
  });
  addEventListener('click', next);
  addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (n >= 1 && n <= pages.length && n - 1 !== cur) { if (running) running.finish(); show(n - 1); } });
  const n0 = parseInt(location.hash.slice(1), 10);
  show(n0 >= 1 && n0 <= pages.length ? n0 - 1 : 0);
  window.deck = { next, back, go: (i) => go(i, false), get page() { return cur; }, get busy() { return !!running; } };
})();
