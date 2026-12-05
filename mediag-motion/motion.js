/* medIAG · motor de movimiento
   - fragmentación tipográfica (letras que llegan desde fuera y se recomponen; salen explotando)
   - decodificación de etiquetas mono, conteo de cifras, trazados que se dibujan, paquetes que recorren diagramas
   - fondo generativo: hebras punteadas colgando de una banda (portada) que reaccionan al cursor y a las transiciones
   - glitch de bandas horizontales en cada cambio de lámina; repulsión del cursor sobre los títulos */
(() => {
const W = 1456, H = 819;
const SL = window.MEDIAG;
const $ = s => document.querySelector(s);
const stage = $('#stage'), host = $('#slides');
const params = new URLSearchParams(location.search);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let motion = !(reduce || params.has('still'));
let cur = -1, scale = 1, busy = false, currentEl = null;
const rnd = (a, b) => a + Math.random() * (b - a);
const timers = new Set();
const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

/* ---------------------------------------------------------------- escala */
function fit() {
  scale = Math.min(innerWidth / W, innerHeight / H);
  stage.style.left = (innerWidth - W * scale) / 2 + 'px';
  stage.style.top = (innerHeight - H * scale) / 2 + 'px';
  stage.style.transform = `scale(${scale})`;
  bg.resize(); gl.resize(); cacheRepel();
}

/* ---------------------------------------------------------------- partir texto */
function split(el, mode) {
  if (el.dataset.split) return;
  el.dataset.split = mode;
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(tok => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { f.append(document.createTextNode(tok)); return; }
        const w = document.createElement('span');
        if (mode === 'words') { w.className = 'wd'; w.textContent = tok; }
        else { w.className = 'w'; for (const ch of tok) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; w.append(s); } }
        f.append(w);
      });
      c.replaceWith(f);
    } else if (c.nodeType === 1 && !c.hasAttribute('data-count') && c.tagName !== 'BR') walk(c);
  });
  walk(el);
}

/* ---------------------------------------------------------------- posición relativa al escenario */
const pos = el => { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: (r.left - s.left) / scale, y: (r.top - s.top) / scale, w: r.width / scale, h: r.height / scale }; };
const autoDelay = (el, base = 0) => { if (el.dataset.d) return +el.dataset.d; const p = pos(el); return base + Math.max(0, p.y) * .55 + Math.max(0, p.x) * .2; };

/* ---------------------------------------------------------------- variantes de fragmentación */
const MODES = [
  () => ({ dx: rnd(-160, 160), dy: rnd(-110, 110), r: rnd(-120, 120), sx: rnd(.2, 2.6), sy: rnd(.2, 2.6) }),            // estallido
  () => ({ dx: rnd(-14, 14), dy: rnd(40, 120) * (Math.random() < .5 ? -1 : 1), r: 0, sx: rnd(.15, .5), sy: rnd(3, 6) }),     // estiramiento vertical
  () => ({ dx: rnd(-420, -120), dy: rnd(-8, 8), r: rnd(-8, 8), sx: rnd(2, 5), sy: rnd(.1, .4) }),                          // barrido horizontal
  () => ({ dx: rnd(-40, 40), dy: rnd(-260, -120), r: rnd(-200, 200), sx: 1, sy: 1 })                                        // lluvia
];

function shatter(el, base, mode, spread = 1) {
  split(el, 'chars');
  const chs = el.querySelectorAll('.ch');
  const gen = MODES[mode % MODES.length];
  chs.forEach((c, i) => {
    const v = gen();
    c.style.cssText += `--dx:${v.dx * spread}px;--dy:${v.dy * spread}px;--r:${v.r}deg;--sx:${v.sx};--sy:${v.sy};--d:${base + i * 14 + rnd(0, 220)}ms;--t:${rnd(.8, 1.35)}s;--b:${rnd(2, 10)}px;` +
      `--ox:${rnd(-260, 260)}px;--oy:${rnd(-200, 200)}px;--or:${rnd(-180, 180)}deg;--o:${rnd(0, 140)}ms`;
    c.classList.remove('a'); void c.offsetWidth; c.classList.add('a');
  });
}

function words(el, base) {
  split(el, 'words');
  el.querySelectorAll('.wd').forEach((w, i) => {
    w.style.setProperty('--d', base + i * 38 + 'ms');
    w.classList.add('a');
    if (w.closest('.hlw')) later(() => w.style.color = '#fff', base + 1300 + i * 25);
  });
}

/* decodificación de etiquetas */
const GLYPHS = '▚▞░▒▓/\\|—·×+01ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function scramble(el, delay) {
  if (!motion || el.children.length) return;
  const final = el.textContent; if (!final.trim() || final.length > 90) return;
  const dur = 380 + final.length * 14; let t0 = null;
  el.textContent = final.replace(/\S/g, ' ');
  const tick = t => {
    if (!el.isConnected) return;
    if (t0 === null) t0 = t;
    const p = (t - t0) / dur;
    if (p >= 1) { el.textContent = final; return; }
    let s = '';
    for (let i = 0; i < final.length; i++) { const ch = final[i]; s += ch === ' ' ? ' ' : (i / final.length < p ? ch : (Math.random() < .5 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : ' ')); }
    el.textContent = s; requestAnimationFrame(tick);
  };
  later(() => requestAnimationFrame(tick), delay);
}

/* conteo */
function count(el, delay) {
  const final = el.textContent; const m = final.match(/^(\d+)(?:,(\d+))?$/); if (!m || !motion) return;
  const dec = m[2] ? m[2].length : 0, target = parseFloat(final.replace(',', '.'));
  const dur = 1200; let t0 = null;
  el.textContent = dec ? (0).toFixed(dec).replace('.', ',') : '0';
  const tick = t => {
    if (!el.isConnected) return;
    if (t0 === null) t0 = t;
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
    el.textContent = p >= 1 ? final : (target * e).toFixed(dec).replace('.', ',');
    if (p < 1) requestAnimationFrame(tick);
  };
  later(() => requestAnimationFrame(tick), delay);
}

/* tipeo del bloque de código */
function typer(el, delay) {
  if (!motion) return;
  const final = el.textContent; el.textContent = '';
  let i = 0;
  const step = () => { if (!el.isConnected) return; i += 3; el.textContent = final.slice(0, i) + (i < final.length ? '▌' : ''); if (i < final.length) setTimeout(step, 16); };
  later(step, delay);
}

/* bandas de corte para la portada */
function slices(el) {
  if (el.querySelector('.band')) return;
  const txt = el.querySelector('.orig').textContent;
  for (let i = 0; i < 9; i++) {
    const b = document.createElement('span');
    b.className = 'band'; b.textContent = txt; b.setAttribute('aria-hidden', 'true');
    b.style.clipPath = `inset(${i * 11.1}% 0 ${100 - (i + 1) * 11.1}% 0)`;
    el.append(b);
  }
}
function sliceGlitch(el, n = 5) {
  if (!motion || !el.isConnected) return;
  let k = 0;
  const frame = () => {
    el.querySelectorAll('.band').forEach(b => b.style.setProperty('--sx', (Math.random() < .55 ? rnd(-60, 60) : 0) + 'px'));
    el.classList.add('glitching');
    if (++k < n) later(frame, 55 + rnd(0, 50)); else later(() => el.classList.remove('glitching'), 70);
  };
  frame();
}

/* ---------------------------------------------------------------- entrada de una lámina */
function enter(el, idx) {
  const mode = idx % MODES.length;
  // títulos y cifras grandes: fragmentación
  el.querySelectorAll('.title').forEach(t => shatter(t, 120, mode));
  el.querySelectorAll('.cover-title').forEach(t => { split(t.querySelector('.orig'), 'chars'); slices(t); shatter(t.querySelector('.orig'), 350, 0, 2.2); later(() => sliceGlitch(t, 7), 1900); });
  el.querySelectorAll('[data-fx="shatter"]').forEach(t => shatter(t, autoDelay(t, 300), mode + 1, t.classList.contains('big') ? 1.6 : .8));
  el.querySelectorAll('[data-fx="words"]').forEach(t => words(t, 350));
  // bloques
  el.querySelectorAll('.rise,.slx,.fade,.draw,.pop,.grow,.scan').forEach(b => {
    if (!b.style.getPropertyValue('--d')) b.style.setProperty('--d', autoDelay(b, 150) + 'ms');
    b.classList.add('a');
    // la punta de flecha aparece cuando el trazo llega
    const mk = b.getAttribute && b.getAttribute('marker-end');
    if (mk && motion) {
      b.removeAttribute('marker-end');
      const dur = b.classList.contains('draw') ? (parseFloat(getComputedStyle(b).getPropertyValue('--t')) || 1.1) * 1000 : 500;
      later(() => b.setAttribute('marker-end', mk), parseFloat(b.style.getPropertyValue('--d')) + dur * .9);
    }
  });
  el.querySelectorAll('.tag,.lbl,.src').forEach(l => scramble(l, autoDelay(l, 200)));
  el.querySelectorAll('[data-count]').forEach(c => count(c, autoDelay(c.closest('.abs') || c, 400) + 200));
  el.querySelectorAll('.typer').forEach(c => typer(c, 900));
  if (!motion) { el.querySelectorAll('svg').forEach(s => s.pauseAnimations && s.pauseAnimations()); }
  later(cacheRepel, 1800);
}

/* ---------------------------------------------------------------- navegación */
function build(i) {
  const s = SL[i];
  const el = document.createElement('section');
  el.className = 'slide'; el.dataset.id = s.id;
  el.setAttribute('aria-label', `${i + 1}. ${s.name}`);
  el.innerHTML = s.html;
  return el;
}

function go(i, dir = 1) {
  i = Math.max(0, Math.min(SL.length - 1, i));
  if (i === cur) return;
  const old = currentEl;
  timers.forEach(clearTimeout); timers.clear();
  cur = i;
  const el = build(i);
  currentEl = el;
  bg.setMode(SL[i].bg);
  if (old && motion) {
    old.classList.add('leave');
    old.querySelectorAll('.ch').forEach(c => { if (!c.style.getPropertyValue('--ox')) c.style.cssText += `--ox:${rnd(-260, 260)}px;--oy:${rnd(-200, 200)}px;--or:${rnd(-180, 180)}deg;--o:${rnd(0, 140)}ms`; });
    gl.burst(dir); bg.kick();
    setTimeout(() => old.remove(), 600);
    setTimeout(() => { if (currentEl === el) { host.append(el); enter(el, i); } }, 330);
  } else {
    if (old) old.remove();
    host.append(el); enter(el, i);
  }
  ui();
  history.replaceState(null, '', '#' + (i + 1) + (params.has('still') ? '' : ''));
}
const next = () => go(cur + 1, 1), prev = () => go(cur - 1, -1);
function replay() { const i = cur; cur = -1; currentEl && currentEl.remove(); currentEl = null; go(i); }

function ui() {
  $('#counter').textContent = String(cur + 1).padStart(2, '0') + ' / ' + SL.length;
  $('#block').textContent = SL[cur].block;
  $('#progress i').style.width = ((cur + 1) / SL.length * 100) + '%';
  $('#btnPrev').disabled = cur === 0; $('#btnNext').disabled = cur === SL.length - 1;
  document.querySelectorAll('#indexList li').forEach((li, k) => li.classList.toggle('cur', k === cur));
}

/* ---------------------------------------------------------------- repulsión del cursor */
let repel = [];
function cacheRepel() {
  if (!currentEl) return;
  repel = [...currentEl.querySelectorAll('.title .ch, .cover-title .ch, .big .ch')].map(c => { const p = pos(c); return { c, x: p.x + p.w / 2, y: p.y + p.h / 2 }; });
}
let mouse = { x: -999, y: -999 }, mQueued = false;
function onMove(e) {
  const s = stage.getBoundingClientRect();
  mouse.x = (e.clientX - s.left) / scale; mouse.y = (e.clientY - s.top) / scale;
  bg.mouse(mouse.x, mouse.y);
  if (!motion || mQueued) return; mQueued = true;
  requestAnimationFrame(() => {
    mQueued = false;
    for (const r of repel) {
      const dx = r.x - mouse.x, dy = r.y - mouse.y, d = Math.hypot(dx, dy), R = 120;
      if (d < R) { const f = (1 - d / R) ** 2 * 46; r.c.style.translate = `${dx / d * f}px ${dy / d * f}px`; r.on = true; }
      else if (r.on) { r.c.style.translate = ''; r.on = false; }
    }
  });
}

/* micro-glitch en reposo sobre los títulos */
function idleGlitch() {
  if (motion && currentEl && !busy) {
    const chs = currentEl.querySelectorAll('.title .ch, .big .ch');
    if (chs.length) {
      const pick = [...Array(1 + (Math.random() * 3 | 0))].map(() => chs[(Math.random() * chs.length) | 0]);
      pick.forEach(c => c.classList.add('gl')); setTimeout(() => pick.forEach(c => c.classList.remove('gl')), 90 + rnd(0, 120));
    }
    const cov = currentEl.querySelector('.cover-title');
    if (cov && Math.random() < .5) sliceGlitch(cov, 4);
  }
  setTimeout(idleGlitch, rnd(2600, 5200));
}

/* ---------------------------------------------------------------- fondo: hebras */
const bg = (() => {
  const cv = $('#strands'), cx = cv.getContext('2d');
  let dpr = 1, strands = [], t = 0, alpha = 0, target = 0, grow = 0, amp = 1, mx = -999, my = -999, last = 0;
  const bandY = 182;
  function make() {
    strands = [];
    for (let i = 0; i < 190; i++) {
      const u = Math.pow(Math.random(), .8);
      const ax = 400 + u * 1080 + rnd(-10, 10), ay = bandY + rnd(-5, 6);
      const upX = ax + rnd(-130, 110), upY = rnd(-20, 150);
      const downX = ax + rnd(-110, 260) * (Math.random() < .3 ? .4 : 1), downY = ay + rnd(170, 650);
      strands.push({
        ax, ay, up: [ax + rnd(-40, 40), ay - rnd(20, 60), upX + rnd(-40, 40), upY + rnd(10, 60), upX, upY],
        dn: [ax + rnd(-90, 90), ay + rnd(60, 260), downX + rnd(-160, 160), downY - rnd(60, 280), downX, downY],
        ph: rnd(0, 6.28), f: rnd(.25, .7), endR: rnd(2.6, 4.6), upEnd: Math.random() < .8, dnEnd: Math.random() < .55, dl: rnd(0, .5)
      });
    }
  }
  function resize() {
    dpr = Math.min(2, (window.devicePixelRatio || 1) * scale);
    cv.width = W * dpr; cv.height = H * dpr;
  }
  const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  function draw(now) {
    const dt = Math.min(50, now - last || 16); last = now;
    t += dt / 1000;
    alpha += (target - alpha) * .05; amp += (1 - amp) * .04;
    if (target > .5) grow = Math.min(1, grow + dt / 2600); else grow = Math.max(.999 * grow, 0);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    if (alpha > .003) {
      cx.globalAlpha = alpha;
      const lines = new Path2D(), dots = new Path2D(), ends = new Path2D();
      for (const s of strands) {
        const g = Math.max(0, Math.min(1, (grow - s.dl) / (1 - s.dl)));
        if (g <= 0) continue;
        const sway = Math.sin(t * s.f + s.ph) * 14 * amp, sway2 = Math.cos(t * s.f * .8 + s.ph) * 22 * amp;
        for (const [br, endOn] of [[s.up, s.upEnd], [s.dn, s.dnEnd]]) {
          let p = [s.ax, s.ay, br[0] + sway * .4, br[1], br[2] + sway, br[3], br[4] + sway2, br[5] + sway * .3];
          // el cursor empuja las hebras
          const ddx = p[6] - mx, ddy = p[7] - my, dd = Math.hypot(ddx, ddy);
          if (dd < 160) { const k = (1 - dd / 160) * 70; p[6] += ddx / dd * k; p[7] += ddy / dd * k; p[4] += ddx / dd * k * .5; p[5] += ddy / dd * k * .5; }
          const n = 44, lim = Math.ceil(n * g);
          let px = p[0], py = p[1];
          for (let k = 1; k <= lim; k++) {
            const tt = k / n, x = bez(p[0], p[2], p[4], p[6], tt), y = bez(p[1], p[3], p[5], p[7], tt);
            lines.moveTo(px, py); lines.lineTo(x, y);
            if (k % 2 === 0) dots.rect(x - .6, y - .6, 1.2, 1.2);
            px = x; py = y;
          }
          if (endOn && g >= 1) { ends.moveTo(px + s.endR, py); ends.arc(px, py, s.endR, 0, 6.283); }
        }
        if (g > .1) { ends.moveTo(s.ax + 2.8, s.ay); ends.arc(s.ax, s.ay, 2.8, 0, 6.283); }
      }
      cx.strokeStyle = 'rgba(220,220,215,.17)'; cx.lineWidth = .8; cx.stroke(lines);
      cx.fillStyle = 'rgba(230,230,225,.55)'; cx.fill(dots);
      cx.fillStyle = 'rgba(205,205,200,.88)'; cx.fill(ends);
      cx.globalAlpha = 1;
    }
    requestAnimationFrame(draw);
  }
  make(); requestAnimationFrame(draw);
  return {
    resize,
    setMode(m) { target = m === 'full' ? 1 : m === 'ghost' ? .1 : 0; if (m === 'full') grow = motion ? 0 : 1; },
    kick() { amp = 7; },
    mouse(x, y) { mx = x; my = y; }
  };
})();

/* ---------------------------------------------------------------- glitch de transición */
const gl = (() => {
  const cv = $('#glitch'), cx = cv.getContext('2d'); let dpr = 1;
  return {
    resize() { dpr = Math.min(2, (window.devicePixelRatio || 1) * scale); cv.width = W * dpr; cv.height = H * dpr; },
    burst(dir) {
      let f = 0;
      const frame = () => {
        cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
        if (f < 9) {
          const n = 5 + (Math.random() * 9 | 0);
          for (let i = 0; i < n; i++) {
            const y = Math.random() * H, h = Math.random() < .8 ? rnd(.6, 3) : rnd(8, 40), x = dir > 0 ? rnd(-200, W * .6) : rnd(W * .2, W);
            cx.fillStyle = `rgba(239,239,235,${rnd(.15, .9)})`; cx.fillRect(x, y, rnd(80, W * .7), h);
          }
          f++; requestAnimationFrame(frame);
        }
      };
      frame();
    }
  };
})();

/* ---------------------------------------------------------------- controles */
const list = $('#indexList');
SL.forEach((s, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = s.name; b.onclick = () => { $('#index').close(); go(i, i > cur ? 1 : -1); }; li.append(b); list.append(li); });
function setMotion(v) {
  motion = v; document.body.classList.toggle('still', !v);
  $('#btnMotion').textContent = 'MOTION: ' + (v ? 'SÍ' : 'NO'); $('#btnMotion').setAttribute('aria-pressed', v);
  replay();
}
$('#btnNext').onclick = next; $('#btnPrev').onclick = prev; $('#btnReplay').onclick = replay;
$('#btnMotion').onclick = () => setMotion(!motion);
$('#btnIndex').onclick = () => $('#index').showModal(); $('#closeIndex').onclick = () => $('#index').close();
const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
$('#btnFull').onclick = full;
addEventListener('keydown', e => {
  if ($('#index').open && e.key !== 'Escape') return;
  const k = e.key;
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'Home') go(0, -1); else if (k === 'End') go(SL.length - 1);
  else if (k === 'f' || k === 'F') full();
  else if (k === 'i' || k === 'I') $('#index').showModal();
  else if (k === 'm' || k === 'M') setMotion(!motion);
  else if (k === 'r' || k === 'R') replay();
  else if (k === 'h' || k === 'H') document.body.classList.toggle('noui');
});
let uiT;
addEventListener('mousemove', e => { onMove(e); document.body.classList.add('ui'); clearTimeout(uiT); uiT = setTimeout(() => document.body.classList.remove('ui'), 2200); });
stage.addEventListener('click', e => { if (e.target.closest('button')) return; (e.clientX - innerWidth / 2) > 0 ? next() : prev(); });
let tx = null;
addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
addEventListener('touchend', e => { if (tx === null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) d < 0 ? next() : prev(); tx = null; });
addEventListener('resize', fit);

if (!motion) document.body.classList.add('still');
$('#btnMotion').textContent = 'MOTION: ' + (motion ? 'SÍ' : 'NO');
fit();
const start = Math.max(1, Math.min(SL.length, parseInt(location.hash.slice(1)) || 1)) - 1;
document.fonts.ready.then(() => { go(start); setTimeout(idleGlitch, 4000); });
})();
