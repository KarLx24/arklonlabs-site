/* ===== customer life: shuttles that fly in for real, customers that walk off the pad, rigged portraits at the counter ===== */

/* ---------- shuttle art (white hull, livery stripe, glass canopy, matches the claw / capsule art) ---------- */
const LIVERY = ['#ff8a3d', '#3fc8d8', '#9a6bff', '#ffc23d', '#ff5a6a', '#4ad08a'];
let shipN = 0;
function shipSVG() {
  const id = 'sh' + (++shipN), c = pick(LIVERY);
  const d = document.createElement('div'); d.className = 'ship';
  d.innerHTML = `<i class="jet l"></i><i class="jet r"></i>
  <svg viewBox="0 0 200 110">
    <defs>
      <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#e3e9f1"/><stop offset="1" stop-color="#9aa6b8"/></linearGradient>
      <linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d8798"/><stop offset="1" stop-color="#3b4352"/></linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bff0ff"/><stop offset=".35" stop-color="#3fa9ff"/><stop offset="1" stop-color="#0b2a55"/></linearGradient>
      <radialGradient id="${id}e" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#9fe7ff"/><stop offset="1" stop-color="#3fa9ff" stop-opacity="0"/></radialGradient>
    </defs>
    <g class="legs" stroke="#2a303a" stroke-width="3" stroke-linecap="round" fill="#5b6576"><path d="M52 70 L42 92"/><path d="M150 70 L160 92"/><rect x="34" y="90" width="18" height="5" rx="2"/><rect x="152" y="90" width="18" height="5" rx="2"/></g>
    <path d="M20 56 Q22 40 44 34 L74 26 Q100 20 128 24 L162 32 Q186 40 190 56 Q188 70 166 74 L40 76 Q22 74 20 56Z" fill="url(#${id}h)" stroke="#2a303a" stroke-width="2.5"/>
    <path d="M28 58 L184 56" stroke="${c}" stroke-width="5"/><path d="M28 63 L182 61" stroke="${c}" stroke-width="1.5" opacity=".7"/>
    <path d="M44 34 L74 26 L78 44 L46 48Z M128 24 L162 32 L156 46 L126 44Z" fill="url(#${id}d)" opacity=".35"/>
    <path d="M96 24 Q140 22 160 40 L118 42 Q104 34 96 24Z" fill="url(#${id}g)" stroke="#2a303a" stroke-width="2"/>
    <path d="M104 27 Q132 26 146 36" stroke="#fff" stroke-width="2" fill="none" opacity=".85"/>
    <g stroke="#2a303a" stroke-width="1" opacity=".45" fill="none"><path d="M60 30 L62 74 M90 24 L92 76 M140 28 L138 74"/><path d="M30 48 L180 46"/></g>
    <rect class="hatch" x="66" y="44" width="26" height="28" rx="3" fill="#cfd7e3" stroke="#2a303a" stroke-width="2"/>
    <rect x="68" y="46" width="22" height="24" rx="2" fill="#ffd27a" class="hatchlight" opacity="0"/>
    <path d="M10 50 Q4 56 10 62 L22 62 L22 50Z" fill="url(#${id}d)" stroke="#2a303a" stroke-width="2"/>
    <ellipse cx="9" cy="56" rx="5" ry="7" fill="url(#${id}e)" class="eglow"/>
    <rect x="150" y="62" width="30" height="10" rx="4" fill="url(#${id}d)" stroke="#2a303a" stroke-width="1.5"/>
    <circle cx="186" cy="52" r="2.5" class="nav r"/><circle cx="24" cy="44" r="2.5" class="nav g"/><circle cx="110" cy="21" r="2" class="nav w"/>
  </svg><i class="ramp"></i>`;
  winclip.appendChild(d); return d;
}

/* ---------- a particle canvas inside the window: engine exhaust, hover wash and landing dust ---------- */
const wcv = document.createElement('canvas'); wcv.id = 'wincv'; winclip.appendChild(wcv); const wctx = wcv.getContext('2d');
let wps = [], wRaf = 0, wShips = new Set();
function wSize() { const r = winclip.getBoundingClientRect(); wcv.width = Math.max(1, r.width * DPR); wcv.height = Math.max(1, r.height * DPR); }
function wKick() { if (!wRaf) wRaf = requestAnimationFrame(wLoop); }
function wLoop() {
  wRaf = 0; const W = winclip.getBoundingClientRect();
  if (wcv.width !== Math.round(W.width * DPR)) wSize();
  wctx.setTransform(DPR, 0, 0, DPR, 0, 0); wctx.clearRect(0, 0, W.width, W.height);
  for (const sh of wShips) { if (!sh.isConnected) { wShips.delete(sh); continue; } emitShip(sh, W); }
  wps = wps.filter(p => p.life > 0);
  for (const p of wps) {
    p.x += p.vx; p.y += p.vy; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.life--;
    const t = p.life / p.max, s = p.s1 + (p.s0 - p.s1) * t;
    wctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
    wctx.globalAlpha = Math.max(0, p.a * (p.add ? t : Math.min(1, t * 1.6)));
    const g = wctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s); g.addColorStop(0, p.c0); g.addColorStop(1, p.c1);
    wctx.fillStyle = g; wctx.beginPath(); wctx.arc(p.x, p.y, s, 0, 7); wctx.fill();
  }
  wctx.globalAlpha = 1; wctx.globalCompositeOperation = 'source-over';
  if (wps.length || wShips.size) wKick();
}
function wPart(o) { wps.push(Object.assign({ vx: 0, vy: 0, drag: .96, g: 0, life: 30, max: 30, s0: 3, s1: 8, a: .8, add: false, c0: '#fff', c1: '#fff0' }, o)); wKick(); }
/* rear engine flame while flying, belly jets while hovering */
function emitShip(sh, W) {
  const st = sh._st || {}; const r = sh.getBoundingClientRect(); if (!r.width) return;
  const sx = r.left - W.left, sy = r.top - W.top, k = r.width / 100;
  if (st.rear) for (let i = 0; i < 3; i++) {
    const a = Math.PI + (st.rot || 0) * Math.PI / 180 + R(-.15, .15), sp = R(1.5, 3.5) * k;
    wPart({ x: sx + r.width * .03, y: sy + r.height * .5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: R(10, 18), max: 18, s0: 4 * k, s1: 1 * k, add: true, c0: pick(['#ffffff', '#bff0ff', '#ffd27a']), c1: '#3fa9ff00', drag: .9 });
    if (Math.random() < .5) wPart({ x: sx + r.width * .03, y: sy + r.height * .5, vx: -R(.5, 1.5) * k, vy: R(-.3, .3), life: R(30, 50), max: 50, s0: 2 * k, s1: 9 * k, a: .25, c0: '#c9d3e3', c1: '#c9d3e300', drag: .97 });
  }
  if (st.belly) {
    for (const fx of [.2, .78]) wPart({ x: sx + r.width * fx, y: sy + r.height * .72, vx: R(-.3, .3), vy: R(2, 4) * k, life: R(8, 14), max: 14, s0: 3.5 * k, s1: 1 * k, add: true, c0: pick(['#ffffff', '#bff0ff']), c1: '#3fa9ff00', drag: .9 });
    const pad = st.padY; if (pad && pad - (sy + r.height) < r.height * 1.4) for (let i = 0; i < 2; i++) { const d = Math.random() < .5 ? -1 : 1; wPart({ x: sx + r.width * .5 + R(-10, 10) * k, y: pad - 2, vx: d * R(1.5, 4) * k, vy: R(-.6, 0), life: R(25, 45), max: 45, s0: 2 * k, s1: 10 * k, a: .35, c0: '#d7e1ef', c1: '#d7e1ef00', drag: .95 }); }
  }
}
function dustRing(x, y, k) { for (let i = 0; i < 26; i++) { const d = i % 2 ? 1 : -1; wPart({ x: x + R(-8, 8) * k, y, vx: d * R(2, 6) * k, vy: R(-1.2, 0), life: R(30, 60), max: 60, s0: 3 * k, s1: 14 * k, a: .45, c0: '#e3eaf3', c1: '#e3eaf300', drag: .93 }); } }

/* ---------- flight: a smooth path through key points (x%, y% of the window, scale, roll) ---------- */
function cr(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
function fly(sh, pts, dur, ease = t => t) {
  return new Promise(res => {
    const t0 = performance.now(), n = pts.length - 1;
    const step = now => {
      const u = Math.min(1, (now - t0) / dur), e = ease(u) * n, i = Math.min(n - 1, Math.floor(e)), t = e - i;
      const P = j => pts[Math.max(0, Math.min(n, j))], v = k => cr(P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k], t);
      const x = v(0), y = v(1), s = v(2), r = v(3);
      sh.style.left = x + '%'; sh.style.top = y + '%'; sh.style.transform = `translate(-50%,-100%) scale(${s}) rotate(${r}deg)`; sh._st.rot = r;
      if (u < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}
const easeIO = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, easeO = t => 1 - Math.pow(1 - t, 3);
const PAD = [64, 89];
async function shuttleLand() {
  const sh = shipSVG(); job.ship = sh; sh._st = { rear: true, padY: 0 }; wShips.add(sh); wKick();
  const W = winclip.getBoundingClientRect(); sh._st.padY = W.height * PAD[1] / 100;
  engine(2.4, false);
  // swoop in from deep space: small and far, bank into a turn, overshoot the pad, swing back
  await fly(sh, [[-20, 6, .18, 6], [8, 22, .35, 14], [46, 44, .62, 16], [84, 62, .85, -6], [74, 72, 1, -12], [64, 76, 1, -3]], 2100, easeO);
  sh._st.rear = false; sh._st.belly = true; sh.classList.add('burn');
  // hover and wobble over the pad, landing gear comes down
  sh.classList.add('legsdown');
  await fly(sh, [[64, 76, 1, -3], [65, 77.5, 1, 2], [63.5, 78.5, 1, -2], [64.5, 80, 1, 1], [64, 81, 1, 0]], 900, easeIO);
  await fly(sh, [[64, 81, 1, 0], [64, 86, 1, 0], [PAD[0], PAD[1], 1, 0]], 550, t => t * t);
  sh._st.belly = false; sh.classList.remove('burn'); sfx.thud(); puff();
  const k = W.width / 230; dustRing(W.width * PAD[0] / 100, sh._st.padY - 2, k);
  sh.animate([{ transform: 'translate(-50%,-100%) scale(1,1)' }, { transform: 'translate(-50%,-100%) scale(1.04,.9)' }, { transform: 'translate(-50%,-100%) scale(.99,1.03)' }, { transform: 'translate(-50%,-100%) scale(1,1)' }], { duration: 380, easing: 'ease-out' });
  winclip.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-2px,2px)' }, { transform: 'translate(2px,-1px)' }, { transform: 'translate(0,0)' }], { duration: 220 });
  await wait(350); sh.classList.add('open'); sfx.creak(); await wait(450);
  await padWalk(sh);
}
async function shuttleOff(sh) {
  if (!sh) return; sh._st = sh._st || {}; wShips.add(sh); sh._st.belly = true; sh.classList.add('burn'); engine(1.8, true);
  await fly(sh, [[PAD[0], PAD[1], 1, 0], [64, 84, 1, 0], [64.5, 80, 1, 2], [64, 78, 1, -4]], 700, easeIO);
  sh.classList.remove('legsdown'); sh._st.belly = false; sh._st.rear = true;
  await fly(sh, [[64, 78, 1, -4], [80, 66, .9, -10], [108, 40, .6, -16], [150, 8, .3, -20]], 1300, t => t * t);
  wShips.delete(sh); sh.remove();
}

/* ---------- full-body walker on the pad: legs and arms swing, body bobs, head bounces ---------- */
function rigWalk(svg, t, amp = 1) {
  const s = Math.sin(t), c = Math.cos(t), q = (sel, a, x, y) => { const g = svg.querySelector(sel); if (g) g.setAttribute('transform', `rotate(${a} ${x} ${y})`); };
  q('.leg.front', 28 * s * amp, 30, 61); q('.leg.back', -28 * s * amp, 30, 61);
  q('.arm.front', -26 * s * amp, 31, 42); q('.arm.back', 26 * s * amp, 31, 42);
  const bob = -Math.abs(c) * 2.2 * amp;
  svg.querySelector('.all').setAttribute('transform', `translate(0 ${bob})`);
  svg.querySelectorAll('.head').forEach(h => h.setAttribute('transform', `rotate(${3 * Math.sin(t * 2) * amp} 30 36) translate(0 ${-Math.abs(s) * 1 * amp})`));
}
/* ---------- the real character walks off the shuttle to the airlock door (walk-cycle sprite sheets) ---------- */
const WALK = window.WALK_META || {};
function airlock() {
  let d = document.getElementById('airlock'); if (d) return d;
  const ns = 'http://www.w3.org/2000/svg';
  d = document.createElementNS(ns, 'svg'); d.id = 'airlock'; d.setAttribute('viewBox', '0 0 60 90');
  d.innerHTML = `<defs><linearGradient id="alg" x1="0" x2="1"><stop offset="0" stop-color="#2a3b55"/><stop offset=".5" stop-color="#3d567a"/><stop offset="1" stop-color="#22324a"/></linearGradient>
    <linearGradient id="alp" x1="0" x2="1"><stop offset="0" stop-color="#8fa6c2"/><stop offset="1" stop-color="#5d7393"/></linearGradient>
    <radialGradient id="alin"><stop offset="0" stop-color="#ffe7b0"/><stop offset="1" stop-color="#ff9d3a"/></radialGradient>
    <clipPath id="alc"><rect x="12" y="20" width="36" height="66" rx="5"/></clipPath></defs>
    <path d="M2 90V22Q2 6 30 4Q58 6 58 22V90Z" fill="url(#alg)" stroke="#6f9ccc" stroke-width="1.4"/>
    <rect x="12" y="20" width="36" height="66" rx="5" fill="url(#alin)"/>
    <g clip-path="url(#alc)"><rect class="dl" x="12" y="20" width="18" height="66" fill="url(#alp)" stroke="#33465f" stroke-width=".8"/><rect class="dr" x="30" y="20" width="18" height="66" fill="url(#alp)" stroke="#33465f" stroke-width=".8"/>
    <rect class="dl" x="25" y="46" width="3" height="14" rx="1.5" fill="#ffb547"/><rect class="dr" x="32" y="46" width="3" height="14" rx="1.5" fill="#ffb547"/></g>
    <rect x="22" y="9" width="16" height="6" rx="3" fill="#0d1726"/><circle class="al-led" cx="30" cy="12" r="2.2" fill="#ff5d5d"/>
    <path d="M5 88h50" stroke="#ffb547" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  winclip.appendChild(d); return d;
}
function airlockOpen(on) {
  const d = airlock(); d.classList.toggle('open', on); d.querySelector('.al-led').setAttribute('fill', on ? '#5dff9d' : '#ff5d5d');
  sfx.door && sfx.door();
}
function walkerEl(cid) {
  const m = document.createElement('div'); m.className = 'mini';
  const meta = WALK[cid];
  if (meta) {
    m.classList.add('real');
    m.innerHTML = `<div class="spr" style="background-image:url(art/walk_${cid}.webp);background-size:${meta.n * 100}% 100%;aspect-ratio:${meta.w}/${meta.h}"></div><div class="shadow"></div>`;
    m._frame = i => { m.firstChild.style.backgroundPosition = `${(i % meta.n) / (meta.n - 1) * 100}% 0`; };
    m._frame(0);
  } else { m.innerHTML = chibiSVG(cid); }
  return m;
}
async function padWalk(sh) {
  const door = airlock();
  const m = walkerEl(job.cid); winclip.appendChild(m);
  const svg = m.querySelector('svg'), meta = WALK[job.cid], W = winclip.getBoundingClientRect(), S = sh.getBoundingClientRect();
  const hx = (S.left - W.left + S.width * .3) / W.width * 100, hy = (S.top - W.top + S.height * .8) / W.height * 100;
  const DX = 18, DY = 90.5;
  // walk left (toward the airlock): mirror the right-facing sprite
  m.style.setProperty('--fx', meta ? -1 : 1);
  const path = [[hx, PAD[1] + 1, 1], [hx - 9, PAD[1] + 1.5, 1], [DX + 9, DY, 1], [DX, DY, .96]];
  const durs = [650, 2000, 700];
  let seg = 0, segStart = performance.now(), phase = 0, fi = 0, lastF = 0, opened = false;
  steps(true);
  await new Promise(res => {
    const tick = now => {
      let u = (now - segStart) / durs[seg];
      if (u >= 1) { seg++; segStart = now; u = 0; if (seg >= durs.length) { res(); return; } }
      if (seg === 1 && u > .6 && !opened) { opened = true; airlockOpen(true); }
      const a = path[seg], b = path[seg + 1], e = seg === 0 ? easeIO(u) : u;
      const x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e, sc = a[2] + (b[2] - a[2]) * e;
      m.style.left = x + '%'; m.style.top = y + '%'; m.style.transform = `translate(-50%,-100%) scale(${sc})`;
      m.style.opacity = seg === 0 ? Math.min(1, u * 2.5) : seg === 2 ? 1 - Math.max(0, (u - .45) / .55) : 1;
      if (meta) { if (now - lastF > 1000 / (meta.fps || 14)) { lastF = now; m._frame(++fi); } }
      else { phase += .3; rigWalk(svg, phase, 1); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  steps(false); m.remove(); sh.classList.remove('open');
  await wait(250); airlockOpen(false);
}

/* ---------- walking in at the counter: body bounces with each step, head lags and bobs on its own ---------- */
let idleT = 0, walkRaf = 0;
function walkRig(on) {
  cancelAnimationFrame(walkRaf); const w = $('#cust .walker'), h = $('#cust .headw');
  if (!on) { w.style.transform = ''; h.style.transform = ''; return; }
  const t0 = performance.now();
  const tick = now => { const t = (now - t0) / 1000 * Math.PI * 3.2, s = Math.sin(t);
    w.style.transform = `translateY(${-Math.abs(Math.cos(t)) * 2.6}%) rotate(${s * 2.2}deg) scale(${1 - Math.abs(s) * .012},${1 + Math.abs(s) * .012})`;
    h.style.transform = `rotate(${-Math.sin(t - .6) * 4.5}deg) translateY(${Math.abs(Math.sin(t - .4)) * 1.2}%)`;
    walkRaf = requestAnimationFrame(tick); };
  walkRaf = requestAnimationFrame(tick);
}
async function walkIn() {
  const c = $('#cust'); c.getAnimations().forEach(a => a.cancel());
  sfx.chime(); await wait(200); sfx.door();
  walkRig(true); steps(true);
  const a = c.animate([
    { transform: 'translate(60%,5%) scale(.74)', opacity: 0 },
    { opacity: 1, offset: .12 },
    { transform: 'translate(-15%,1.5%) scale(.92)', offset: .7 },
    { transform: 'translate(-50%,0) scale(1)', opacity: 1 }], { duration: 2000, easing: 'cubic-bezier(.35,.55,.35,1)', fill: 'forwards' });
  await a.finished; steps(false); walkRig(false);
  const w = $('#cust .walker');
  w.animate([{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(1.2%) scale(1.03,.96)' }, { transform: 'translateY(-1.4%) scale(.99,1.015)' }, { transform: 'translateY(0) scale(1,1)' }], { duration: 460, easing: 'ease-out' });
  headMove([{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg) translateY(1%)' }, { transform: 'rotate(2deg)' }, { transform: 'rotate(0)' }], { duration: 700, easing: 'ease-out' });
  idleLife(true);
}
/* while they wait: look around, tilt the head, lean in to watch, shift weight */
function idleLife(on) {
  clearTimeout(idleT); if (!on) { walkRig(false); return; }
  const acts = [
    () => headMove([{ transform: 'rotate(0) translateX(0)' }, { transform: 'rotate(-6deg) translateX(-2%)', offset: .25 }, { transform: 'rotate(-6deg) translateX(-2%)', offset: .7 }, { transform: 'rotate(0)' }], { duration: 1900, easing: 'ease-in-out' }),
    () => headMove([{ transform: 'rotate(0)' }, { transform: 'rotate(7deg) translateX(1.5%)', offset: .25 }, { transform: 'rotate(7deg) translateX(1.5%)', offset: .7 }, { transform: 'rotate(0)' }], { duration: 1700, easing: 'ease-in-out' }),
    () => { $('#cust .walker').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04) translateY(2%)', offset: .35 }, { transform: 'scale(1.04) translateY(2%)', offset: .75 }, { transform: 'scale(1)' }], { duration: 2000, easing: 'ease-in-out' }); headMove([{ transform: 'rotate(0)' }, { transform: 'rotate(3deg) translateY(1.5%)', offset: .4 }, { transform: 'rotate(3deg) translateY(1.5%)', offset: .75 }, { transform: 'rotate(0)' }], { duration: 2000, easing: 'ease-in-out' }); },
    () => $('#cust .walker').animate([{ transform: 'translateX(0) rotate(0)' }, { transform: 'translateX(-1.5%) rotate(-1.5deg)', offset: .4 }, { transform: 'translateX(1%) rotate(1deg)', offset: .75 }, { transform: 'translateX(0) rotate(0)' }], { duration: 2200, easing: 'ease-in-out' }),
  ];
  const go = () => { if (!job || !$('#shopView').classList.contains('on')) return; pick(acts)(); idleT = setTimeout(go, R(2200, 4000)); };
  idleT = setTimeout(go, R(1200, 2000));
}
function setMood(m) {
  if (!job) return; setCust(face(job.cid, m)); const w = $('#cust .walker');
  if (m === 'happy') { w.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-4%) scale(.98,1.03)' }, { transform: 'translateY(0) scale(1.02,.97)' }, { transform: 'translateY(-2%)' }, { transform: 'translateY(0)' }], { duration: 650, easing: 'ease-out' }); headMove([{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], { duration: 650 }); }
  else if (m === 'shocked') { w.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(0,-2%) scale(.96)', offset: .2 }, { transform: 'translate(-1.5%,-1%) scale(.96)', offset: .4 }, { transform: 'translate(1.5%,-1%) scale(.96)', offset: .6 }, { transform: 'translate(0,0) scale(1)' }], { duration: 520, easing: 'ease-out' }); headMove([{ transform: 'translateY(0)' }, { transform: 'translateY(-3%) rotate(-3deg)', offset: .25 }, { transform: 'translateY(0)' }], { duration: 520 }); }
}

/* =====================================================================
   REPAIR BENCH: twist the screws out, then fix what's actually broken:
   swap burnt chips, reconnect snapped wires, weld cracked traces, then power test.
   ===================================================================== */
const WIRE_COL = ['#ff5a6a', '#3fa9ff', '#ffd23d', '#4ad08a'];
async function runFix() {
  mode = 'fix'; setTools(false); unsay();
  const kinds = ['chip', 'wire', 'trace'].sort(() => Math.random() - .5);
  const n = Math.max(1, (job.type === 'pad' ? 2 : 3) - (hasRole('Tinkerer') ? 1 : 0));
  if (!job.faults) job.faults = kinds.slice(0, n);
  const faults = job.faults, zones = n === 1 ? [50] : n === 2 ? [30, 70] : [18, 50, 82];
  const ov = document.createElement('div'); ov.className = 'fixov bench';
  ov.innerHTML = `<div class="board2"><svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none"></svg><div class="tray"><span>PARTS</span></div><div class="leds">${'<i></i>'.repeat(5)}</div></div>
    <div class="cover">${[0, 1, 2, 3].map(i => `<b class="screw s${i}"><u></u></b>`).join('')}<em>${ITEMS[job.type].name.toUpperCase()}<br>SERVICE PANEL</em></div>`;
  ibox.appendChild(ov); requestAnimationFrame(() => ov.classList.add('in'));
  const board = ov.querySelector('.board2'), svg = ov.querySelector('.wires');
  // decorative traces so the board looks real
  for (let i = 0; i < 7; i++) { const y = R(12, 88), x = R(4, 40); svg.insertAdjacentHTML('beforeend', `<path d="M${x} ${y} H${x + R(15, 30)} V${y + R(-12, 12)} H${x + R(35, 60)}" class="deco"/>`); }
  await twistScrews(ov);
  ov.querySelector('.cover').classList.add('off'); sfx.whoosh(); await wait(350);
  hint(`${job.scanned ? 'Scan said' : 'Faults found'}: ${faults.map(f => f === 'chip' ? 'burnt chip' : f === 'wire' ? 'snapped wire' : 'cracked trace').join(', ')}`);
  await wait(900);
  for (let i = 0; i < faults.length; i++) {
    const zx = zones[i];
    if (faults[i] === 'chip') await fixChip(board, zx);
    else if (faults[i] === 'wire') await fixWire(board, svg, zx);
    else await fixTrace(board, svg, zx);
    sfx.ok();
  }
  hint(''); await wait(250);
  await powerTest(ov);
  ov.querySelectorAll('.screw').forEach(s => { s.classList.remove('out'); s.style.transform = ''; });
  ov.querySelector('.cover').classList.remove('off'); sfx.screw(); await wait(550);
  ov.classList.remove('in'); await wait(300); ov.remove();
  itemEl.classList.remove('dead'); itemEl.classList.add('fixed'); if (job.type === 'pad') $('#lock').classList.add('on');
  taskDone('fix');
}
/* press a screw and drag around it in a circle to unscrew it */
function twistScrews(ov) {
  return new Promise(res => {
    hint('Press a screw and circle around it to unscrew it'); let left = 4;
    ov.querySelectorAll('.screw').forEach(s => {
      let turn = 0, last = null, on = false;
      const ctr = () => { const r = s.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      s.addEventListener('pointerdown', e => { e.stopPropagation(); if (s.classList.contains('out')) return; on = true; last = null; try { s.setPointerCapture(e.pointerId); } catch (_) { } reachHand(e.clientX, e.clientY); s.classList.add('grab'); });
      s.addEventListener('pointermove', e => {
        if (!on) return; const [cx, cy] = ctr(), a = Math.atan2(e.clientY - cy, e.clientX - cx);
        if (Math.hypot(e.clientX - cx, e.clientY - cy) < 6) return;
        if (last !== null) { let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; turn += Math.abs(d); }
        last = a; reachHand(e.clientX, e.clientY);
        const p = Math.min(1, turn / (Math.PI * 3));
        s.style.transform = `rotate(${-turn * 57}deg) scale(${1 + p * .25})`; s.style.setProperty('--lift', p);
        if (Math.random() < .25) tone(R(1800, 2600), .02, 'square', .015);
        if (p >= 1) { on = false; s.classList.remove('grab'); s.classList.add('out'); sfx.screw(); restHands(); if (--left === 0) setTimeout(res, 300); }
      });
      const up = () => { on = false; s.classList.remove('grab'); restHands(); };
      s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    });
  });
}
function dragOn(el, onMove, onUp) {
  el.addEventListener('pointerdown', e => {
    e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (_) { }
    const mv = ev => { reachHand(ev.clientX, ev.clientY); onMove(ev); };
    const up = ev => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); restHands(); onUp(ev); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); mv(e);
  });
}
const pctIn = (board, e) => { const r = board.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; };
function place(el, x, y) { el.style.left = x + '%'; el.style.top = y + '%'; }
/* burnt chip: pull it out and throw it away, then drag a new one from the tray into the socket */
function fixChip(board, zx) {
  return new Promise(res => {
    const sock = document.createElement('div'); sock.className = 'socket'; place(sock, zx, 38); board.appendChild(sock);
    const old = document.createElement('div'); old.className = 'ic burnt'; old.innerHTML = '<i></i>'; place(old, zx, 38); board.appendChild(old);
    const smoke = setInterval(() => { if (!old.isConnected) return clearInterval(smoke); const r = old.getBoundingClientRect(), A = app.getBoundingClientRect(); vfxSmoke(r.left - A.left + r.width / 2, r.top - A.top); }, 260);
    hint('Drag the burnt chip off the board');
    dragOn(old, e => { const [x, y] = pctIn(board, e); place(old, x, y); old.classList.add('lift'); }, e => {
      const [x, y] = pctIn(board, e);
      if (Math.hypot(x - zx, y - 38) < 22 && x > 0 && x < 100 && y > 0 && y < 100) { place(old, zx, 38); old.classList.remove('lift'); hint('Pull it further away'); return; }
      clearInterval(smoke); old.classList.add('toss'); sfx.whoosh(); setTimeout(() => old.remove(), 400);
      const nu = document.createElement('div'); nu.className = 'ic fresh'; nu.innerHTML = '<i></i>'; place(nu, zx, 86); board.appendChild(nu); sfx.pop();
      sock.classList.add('want'); hint('Drag the new chip into the empty socket');
      dragOn(nu, ev => { const [a, b] = pctIn(board, ev); place(nu, a, b); nu.classList.add('lift'); }, ev => {
        const [a, b] = pctIn(board, ev); nu.classList.remove('lift');
        if (Math.hypot(a - zx, b - 38) < 16) { place(nu, zx, 38); nu.classList.add('seated'); sock.classList.remove('want'); sfx.clunk(); const r = nu.getBoundingClientRect(), A = app.getBoundingClientRect(); spawn(r.left - A.left + r.width / 2, r.top - A.top + r.height / 2, 14, 'spark'); nu.style.pointerEvents = 'none'; setTimeout(res, 250); }
        else { place(nu, zx, 86); tone(300, .08, 'square', .03); }
      });
    });
  });
}
/* snapped wire: drag the loose end to the port with the same color */
function fixWire(board, svg, zx) {
  return new Promise(res => {
    const col = pick(WIRE_COL), others = WIRE_COL.filter(c => c !== col).sort(() => Math.random() - .5).slice(0, 2);
    const ax = zx - 9, ay = 24, ports = [col, ...others].sort(() => Math.random() - .5).map((c, i) => ({ c, x: zx - 10 + i * 10, y: 66 }));
    svg.insertAdjacentHTML('beforeend', `<path d="M${ax} 4 V${ay}" stroke="${col}" class="wire"/>`);
    const live = document.createElementNS('http://www.w3.org/2000/svg', 'path'); live.setAttribute('class', 'wire'); live.setAttribute('stroke', col); svg.appendChild(live);
    const end = document.createElement('div'); end.className = 'wend'; end.style.background = col; place(end, ax, ay); board.appendChild(end);
    const pe = ports.map(p => { const d = document.createElement('div'); d.className = 'port'; d.style.borderColor = p.c; d.style.boxShadow = `0 0 10px ${p.c}`; place(d, p.x, p.y); board.appendChild(d); return d; });
    hint('Drag the loose wire to the port with the same color');
    const draw = (x, y) => live.setAttribute('d', `M${ax} ${ay} C${ax} ${(ay + y) / 2 + 10} ${x} ${(ay + y) / 2 - 10} ${x} ${y}`);
    dragOn(end, e => { const [x, y] = pctIn(board, e); place(end, x, y); draw(x, y); if (Math.random() < .2) noiseBurst(.03, 6000, .02); }, e => {
      const [x, y] = pctIn(board, e), hit = ports.findIndex(p => Math.hypot(x - p.x, y - p.y) < 8);
      if (hit >= 0 && ports[hit].c === col) { const p = ports[hit]; place(end, p.x, p.y); draw(p.x, p.y); end.classList.add('in'); pe[hit].classList.add('lit'); sfx.snap(); const r = pe[hit].getBoundingClientRect(), A = app.getBoundingClientRect(); spawn(r.left - A.left + r.width / 2, r.top - A.top + r.height / 2, 12, 'spark'); end.style.pointerEvents = 'none'; setTimeout(res, 250); }
      else { if (hit >= 0) { sfx.bad(); hint('Wrong color! Match the wire to its port.'); const r = pe[hit].getBoundingClientRect(), A = app.getBoundingClientRect(); spawn(r.left - A.left + r.width / 2, r.top - A.top + r.height / 2, 6, 'spark'); } place(end, ax, ay); live.setAttribute('d', ''); }
    });
  });
}
/* cracked trace: hold the welder on the glowing line and follow it to the end */
function fixTrace(board, svg, zx) {
  return new Promise(res => {
    const pts = [[zx - 11, 24], [zx - 4, 34], [zx + 5, 30], [zx + 3, 48], [zx + 11, 60]], path = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    svg.insertAdjacentHTML('beforeend', `<path d="${path}" class="trace"/><path d="${path}" class="trace-done" pathLength="100" stroke-dasharray="0 100"/>`);
    const done = svg.lastElementChild;
    const cracks = pts.slice(1, 4).map(p => { const c = document.createElement('i'); c.className = 'crack'; place(c, p[0], p[1]); board.appendChild(c); return c; });
    // sample the path finely; the player must pass near each sample in order
    const samp = []; for (let i = 0; i < pts.length - 1; i++) for (let t = 0; t < 1; t += .1) samp.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]); samp.push(pts.at(-1));
    let k = 0; const T = hasRoom('armory') ? 1.35 : 1;
    const start = document.createElement('b'); start.className = 'tstart'; place(start, pts[0][0], pts[0][1]); board.appendChild(start);
    hint('Hold the welder on the start, then trace the line');
    let on = false;
    const mv = e => {
      if (!on) return; const [x, y] = pctIn(board, e), r = board.getBoundingClientRect(), A = app.getBoundingClientRect();
      vfxAim(e.clientX - A.left, e.clientY - A.top, e.clientX - A.left, e.clientY - A.top); reachHand(e.clientX, e.clientY);
      let moved = false;
      while (k < samp.length && Math.hypot((x - samp[k][0]) * r.width / 100, (y - samp[k][1]) * r.height / 100) < 26 * T) { k++; moved = true; }
      if (moved) { done.setAttribute('stroke-dasharray', `${k / samp.length * 100} 100`); cracks.forEach((c, i) => { if (k / samp.length > (i + 1) / 4) c.classList.add('sealed'); }); if (Math.random() < .5) noiseBurst(.03, R(5000, 8000), .05); }
      if (k >= samp.length) { on = false; loopOff(); vfxStop(); board.removeEventListener('pointermove', mv); start.remove(); sfx.pop(); const [cx, cy] = [e.clientX - A.left, e.clientY - A.top]; vfxBurst(cx, cy, 'steam', 4); restHands(); setTimeout(res, 250); }
    };
    board.addEventListener('pointerdown', e => {
      if (k >= samp.length) return; const [x, y] = pctIn(board, e), r = board.getBoundingClientRect(), s = samp[k];
      if (Math.hypot((x - s[0]) * r.width / 100, (y - s[1]) * r.height / 100) > 34) { hint(k ? 'Pick up where the weld stopped' : 'Start at the glowing dot'); return; }
      on = true; try { board.setPointerCapture(e.pointerId); } catch (_) { } loopOn(4200, .06, 'bandpass'); vfxStart('weld'); mv(e);
    });
    board.addEventListener('pointermove', mv);
    const up = () => { if (on) { on = false; loopOff(); vfxStop(); restHands(); } };
    board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
  });
}
/* power test: flip the switch, LEDs boot one by one */
function powerTest(ov) {
  return new Promise(res => {
    const sw = document.createElement('button'); sw.className = 'pswitch'; sw.innerHTML = '<i></i><span>POWER</span>'; ov.querySelector('.board2').appendChild(sw);
    hint('Flip the power switch to test it');
    sw.addEventListener('pointerdown', async e => {
      e.stopPropagation(); if (sw.classList.contains('on')) return; sw.classList.add('on'); sfx.click(); reachHand(e.clientX, e.clientY);
      const leds = ov.querySelectorAll('.leds i');
      for (let i = 0; i < leds.length; i++) { await wait(140); leds[i].classList.add('on'); tone(500 + i * 120, .08, 'square', .04); }
      ov.querySelector('.board2').classList.add('boot'); sfx.ok(); restHands(); hint('✓ All systems green'); await wait(700); res();
    });
  });
}

/* ===== v3 (2026-12-16): every customer flies their own ship (art/ship_cN.webp). The hatch slides open, stairs unfold,
   the customer walks down the steps and along the walkway to the shop's airlock, growing as they come closer.
   The walker's speed follows its feet (WALK_META spd), so the feet stay planted instead of sliding. ===== */
const SHIPS = {
  c1: { ar: .379, hx: 44, hb: 82, hw: 7, hh: 26, ey: .5, fx: ['#ffffff', '#bff0ff', '#9fd8ff'] },
  c2: { ar: .429, hx: 44.4, hb: 72, hw: 9, hh: 29, ey: .4, fx: ['#ffffff', '#ffd27a', '#ff9d3a'] },
  c3: { ar: .362, hx: 47.5, hb: 80, hw: 6, hh: 27, ey: .5, fx: ['#ffffff', '#d4ffc0', '#7ae070'] },
  c4: { ar: .456, hx: 45.6, hb: 86, hw: 8.6, hh: 29, ey: .42, fx: ['#ffffff', '#ffe0a0', '#ffb547'] },
  c5: { ar: .39, hx: 49, hb: 79, hw: 7.3, hh: 24, ey: .48, fx: ['#ffffff', '#ffc0e8', '#ff5ab4'] },
  c6: { ar: .423, hx: 42.7, hb: 66, hw: 8.6, hh: 27, ey: .5, fx: ['#ffffff', '#c0fff6', '#3fe0d0'] },
};
const PAD2 = [58, 62], AIR = [17, 99];
function shipSVG(cid) {
  cid = cid || (job && job.cid) || 'c1'; const m = SHIPS[cid] || SHIPS.c1;
  const d = document.createElement('div'); d.className = 'ship art'; d._m = m;
  const run = Math.max(6, (100 - m.hb) * m.ar * 1.25), n = 5;   // stairs width (% of ship width)
  let st = '';
  for (let i = 0; i < n; i++) { const x = 100 - (i + 1) * 100 / n, y = (i + 1) * 100 / n; st += `<rect x="${x}" y="${y - 7}" width="${100 / n + 1}" height="7" rx="1"/>`; }
  d.innerHTML = `<img class="hull" src="art/ship_${cid}.webp" alt="">
    <div class="hwin" style="left:${m.hx - m.hw / 2}%;top:${m.hb - m.hh}%;width:${m.hw}%;height:${m.hh}%"><i class="hin"></i><i class="hdoor" style="background-image:url(art/ship_${cid}.webp);background-size:${10000 / m.hw}% ${10000 / m.hh}%;background-position:${(m.hx - m.hw / 2) / (100 - m.hw) * 100}% ${(m.hb - m.hh) / (100 - m.hh) * 100}%"></i></div>
    <svg class="stairs" viewBox="0 0 100 100" preserveAspectRatio="none" style="left:${m.hx - m.hw / 2 - run}%;top:${m.hb}%;width:${run}%;height:${100 - m.hb}%">
      <path d="M100 0 L0 100" stroke="#3a4250" stroke-width="5" vector-effect="non-scaling-stroke"/>
      <g fill="#c9d1dc" stroke="#2a303a" stroke-width="1" vector-effect="non-scaling-stroke">${st}</g>
      <path d="M100 -40 L4 60" stroke="#e3e9f1" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/><path d="M100 -40 L100 0 M52 8 L52 48 M8 56 L8 96" stroke="#e3e9f1" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <i class="jet l"></i><i class="jet r"></i>`;
  winclip.appendChild(d); return d;
}
function emitShip(sh, W) {
  const st = sh._st || {}, m = sh._m || SHIPS.c1; const r = sh.getBoundingClientRect(); if (!r.width) return;
  const sx = r.left - W.left, sy = r.top - W.top, k = r.width / 100;
  if (st.rear) for (let i = 0; i < 3; i++) {
    const a = Math.PI + (st.rot || 0) * Math.PI / 180 + R(-.15, .15), sp = R(1.5, 3.5) * k;
    wPart({ x: sx + r.width * .02, y: sy + r.height * m.ey, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: R(10, 18), max: 18, s0: 3.5 * k, s1: 1 * k, add: true, c0: pick(m.fx), c1: '#3fa9ff00', drag: .9 });
    if (Math.random() < .5) wPart({ x: sx + r.width * .02, y: sy + r.height * m.ey, vx: -R(.5, 1.5) * k, vy: R(-.3, .3), life: R(30, 50), max: 50, s0: 2 * k, s1: 8 * k, a: .25, c0: '#c9d3e3', c1: '#c9d3e300', drag: .97 });
  }
  if (st.belly) {
    for (const fx of [.25, .72]) wPart({ x: sx + r.width * fx, y: sy + r.height * .92, vx: R(-.3, .3), vy: R(2, 4) * k, life: R(8, 14), max: 14, s0: 3 * k, s1: 1 * k, add: true, c0: pick(m.fx), c1: '#3fa9ff00', drag: .9 });
    const pad = st.padY; if (pad && pad - (sy + r.height) < r.height * 1.4) for (let i = 0; i < 2; i++) { const d = Math.random() < .5 ? -1 : 1; wPart({ x: sx + r.width * .5 + R(-10, 10) * k, y: pad - 2, vx: d * R(1.5, 4) * k, vy: R(-.6, 0), life: R(25, 45), max: 45, s0: 2 * k, s1: 9 * k, a: .35, c0: '#d7e1ef', c1: '#d7e1ef00', drag: .95 }); }
  }
}
function walkway() {
  if (document.getElementById('walkway')) return;
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.id = 'walkway'; s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('preserveAspectRatio', 'none');
  // a bridge from the front of the pad down to the shop airlock (window % coordinates)
  const y0 = PAD2[1] + 3;
  let lights = ''; for (let i = 1; i < 7; i++) { const t = i / 7, yy = y0 + (100 - y0) * t, xl = 50 - (50 - 4) * t, xr = 62 - (62 - 34) * t; lights += `<circle class="wl" style="animation-delay:${-i * .18}s" cx="${xl + 1}" cy="${yy}" r="${.5 + t * 1.2}"/><circle class="wl" style="animation-delay:${-i * .18}s" cx="${xr - 1}" cy="${yy}" r="${.5 + t * 1.2}"/>`; }
  s.innerHTML = `<defs><linearGradient id="wwg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22324a"/><stop offset="1" stop-color="#3a4f6e"/></linearGradient></defs>
    <path d="M50 ${y0} L62 ${y0} L34 100 L4 100Z" fill="url(#wwg)" stroke="#6f9ccc" stroke-width=".6" vector-effect="non-scaling-stroke"/>
    <path d="M56 ${y0} L19 100" stroke="#ffb547" stroke-width="1.2" stroke-dasharray="5 4" vector-effect="non-scaling-stroke" opacity=".7"/>${lights}`;
  winclip.insertBefore(s, winclip.firstChild);
}
async function shuttleLand() {
  walkway(); airlock();
  const sh = shipSVG(job && job.cid); job.ship = sh; sh._st = { rear: true, padY: 0 }; wShips.add(sh); wKick();
  const W = winclip.getBoundingClientRect(); sh._st.padY = W.height * PAD2[1] / 100;
  const [px, py] = PAD2; engine(2.4, false);
  await fly(sh, [[-30, 4, .2, 6], [0, 16, .35, 12], [40, 32, .6, 14], [80, py - 16, .85, -6], [68, py - 10, 1, -10], [px, py - 8, 1, -3]], 2100, easeO);
  sh._st.rear = false; sh._st.belly = true; sh.classList.add('burn');
  await fly(sh, [[px, py - 8, 1, -3], [px + 1, py - 6.5, 1, 2], [px - 1, py - 5, 1, -2], [px + .5, py - 3.5, 1, 1], [px, py - 3, 1, 0]], 900, easeIO);
  await fly(sh, [[px, py - 3, 1, 0], [px, py - 1, 1, 0], [px, py, 1, 0]], 500, t => t * t);
  sh._st.belly = false; sh.classList.remove('burn'); sfx.thud(); puff();
  dustRing(W.width * px / 100, sh._st.padY - 2, W.width / 230);
  sh.animate([{ transform: 'translate(-50%,-100%) scale(1,1)' }, { transform: 'translate(-50%,-100%) scale(1.03,.93)' }, { transform: 'translate(-50%,-100%) scale(.99,1.02)' }, { transform: 'translate(-50%,-100%) scale(1,1)' }], { duration: 380, easing: 'ease-out' });
  winclip.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-2px,2px)' }, { transform: 'translate(2px,-1px)' }, { transform: 'translate(0,0)' }], { duration: 220 });
  await wait(350); sh.classList.add('open'); sfx.creak(); await wait(700); sh.classList.add('stairs-out'); await wait(500);
  await padWalk(sh);
}
async function shuttleOff(sh) {
  if (!sh) return; sh._st = sh._st || {}; sh.classList.remove('stairs-out'); await wait(350); sh.classList.remove('open');
  wShips.add(sh); sh._st.belly = true; sh.classList.add('burn'); engine(1.8, true);
  const [px, py] = PAD2;
  await fly(sh, [[px, py, 1, 0], [px, py - 4, 1, 0], [px + .5, py - 8, 1, 2], [px, py - 10, 1, -4]], 700, easeIO);
  sh._st.belly = false; sh._st.rear = true;
  await fly(sh, [[px, py - 10, 1, -4], [78, py - 22, .9, -10], [108, 30, .6, -16], [150, 4, .3, -20]], 1300, t => t * t);
  wShips.delete(sh); sh.remove();
}
async function padWalk(sh) {
  const door = airlock(), meta = WALK[job.cid], m = sh._m || SHIPS.c1;
  const mw = walkerEl(job.cid); mw.classList.add('v3'); winclip.appendChild(mw);
  const W = winclip.getBoundingClientRect(), S = sh.getBoundingClientRect(), svg = mw.querySelector('svg');
  const P = (fx, fy) => [(S.left - W.left + S.width * fx / 100) / W.width * 100, (S.top - W.top + S.height * fy / 100) / W.height * 100];
  const run = Math.max(6, (100 - m.hb) * m.ar * 1.25), gy = PAD2[1];
  const hDoor = S.height * m.hh / 100 * 1.08, hNear = W.height * .3;                       // walker height in the doorway, and at the shop
  const pts = [P(m.hx, m.hb), P(m.hx - m.hw / 2, m.hb), P(m.hx - m.hw / 2 - run, 100), [PAD2[0] - 8, gy + 3.5], [AIR[0] + 9, AIR[1] - 1.5], [AIR[0], AIR[1] - 1]];
  const hAt = y => y <= gy + 3.5 ? hDoor : hDoor + (hNear - hDoor) * Math.min(1, (y - gy - 3.5) / (AIR[1] - 1.5 - gy - 3.5));
  const px = p => [p[0] * W.width / 100, p[1] * W.height / 100];
  const segs = []; for (let i = 0; i < pts.length - 1; i++) { const a = px(pts[i]), b = px(pts[i + 1]); segs.push({ a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]), p0: pts[i], p1: pts[i + 1] }); }
  mw.style.setProperty('--fx', meta ? -1 : 1);
  const spd = (meta && meta.spd || .42) * 1.5, fps = (meta ? meta.fps : 24) * 1.5;   // sprites play 1.5x, travel matches the feet
  let si = 0, d = 0, last = performance.now(), fAcc = 0, fi = 0, opened = false, phase = 0;
  steps(true);
  const place = (x, y, h, op) => { mw.style.left = x + '%'; mw.style.top = y + '%'; mw.style.height = h + 'px'; mw.style.opacity = op; };
  // step into the doorway
  place(pts[0][0], pts[0][1], hDoor, 0);
  await new Promise(res => { const t0 = performance.now(); const f = now => { const u = Math.min(1, (now - t0) / 350); mw.style.opacity = u; if (u < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
  await new Promise(res => {
    const tick = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const sg = segs[si], u = sg.len ? d / sg.len : 1;
      const x = sg.p0[0] + (sg.p1[0] - sg.p0[0]) * u, y = sg.p0[1] + (sg.p1[1] - sg.p0[1]) * u, h = hAt(y);
      const onStairs = si === 1, bob = onStairs ? -Math.abs(Math.sin(u * Math.PI * 5)) * h * .04 : 0;
      place(x, y + bob / W.height * 100, h, si === segs.length - 1 ? 1 - u : 1);
      if (si === 3 && u > .55 && !opened) { opened = true; airlockOpen(true); }
      d += spd * h * dt * (onStairs ? .8 : 1);
      if (d >= sg.len) { d -= sg.len; si++; if (si >= segs.length) { res(); return; } }
      if (meta) { fAcc += dt * fps; while (fAcc >= 1) { fAcc--; mw._frame(++fi); } } else { phase += .3; rigWalk(svg, phase, 1); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(t => { last = t; tick(t); });
  });
  steps(false); mw.remove();
  await wait(200); airlockOpen(false);
}

/* ===== v4 (2026-12-17): the view outside the counter window is painted art (art/winview.webp) with a landing pad and a
   walkway that runs straight to the counter. A ramp drops from the ship's hatch toward you, the customer walks down it and
   along the walkway toward the window (front-facing walk cycle, art/walkf_cN.webp), then steps up to the counter and waits. ===== */
const PADV = [59, 80.5];            // pad centre on the painted view (% of the window)
const LANE = [[53.5, 83.5], [52.8, 97]];   // walkway: where it leaves the pad, and where it meets the counter
function winView() {
  if (document.getElementById('winview')) return;
  const im = document.createElement('img'); im.id = 'winview'; im.src = 'art/winview.webp'; im.alt = '';
  winclip.insertBefore(im, winclip.firstChild);
  ['pad', 'walkway', 'airlock'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); });
}
function shipSVG(cid) {
  cid = cid || (job && job.cid) || 'c1'; const m = SHIPS[cid] || SHIPS.c1;
  const d = document.createElement('div'); d.className = 'ship art v4'; d._m = m;
  const L = m.hx - m.hw / 2, rw = m.hw * 1.9, rl = m.hx - rw / 2;
  let slats = ''; for (let i = 1; i < 7; i++) { const t = i / 7; slats += `<path d="M${50 - 26 - 24 * t} ${t * 100} L${50 + 26 + 24 * t} ${t * 100}"/>`; }
  d.innerHTML = `<img class="hull" src="art/ship_${cid}.webp" alt="">
    <div class="hwin" style="left:${L}%;top:${m.hb - m.hh}%;width:${m.hw}%;height:${m.hh}%"><i class="hin"></i><i class="hdoor" style="background-image:url(art/ship_${cid}.webp);background-size:${10000 / m.hw}% ${10000 / m.hh}%;background-position:${L / (100 - m.hw) * 100}% ${(m.hb - m.hh) / (100 - m.hh) * 100}%"></i></div>
    <svg class="ramp4" viewBox="0 0 100 100" preserveAspectRatio="none" style="left:${rl}%;top:${m.hb}%;width:${rw}%;height:${118 - m.hb}%">
      <defs><linearGradient id="rg${cid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6878"/><stop offset="1" stop-color="#c9d1dc"/></linearGradient></defs>
      <path d="M24 0 L76 0 L100 100 L0 100Z" fill="url(#rg${cid})" stroke="#1d2433" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
      <g stroke="#3a4250" stroke-width="1" opacity=".7" vector-effect="non-scaling-stroke">${slats}</g>
      <path d="M2 100 L25 0 M98 100 L75 0" stroke="#ffb547" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <i class="jet l"></i><i class="jet r"></i>`;
  winclip.appendChild(d); return d;
}
function frontWalker(cid) {
  const meta = (window.WALKF_META || {})[cid];
  if (!meta) { const m = walkerEl(cid); m._front = false; return m; }
  const m = document.createElement('div'); m.className = 'mini real v4f';
  m.innerHTML = `<div class="shadow"></div><div class="spr" style="background-image:url(art/walkf_${cid}.webp);background-size:${meta.n * 100}% 100%;aspect-ratio:${meta.w}/${meta.h}"></div>`;
  m._frame = i => { m.lastChild.style.backgroundPosition = `${(i % meta.n) / (meta.n - 1) * 100}% 0`; }; m._frame(0); m._front = true; m._meta = meta;
  return m;
}
async function shuttleLand() {
  winView();
  const sh = shipSVG(job && job.cid); job.ship = sh; sh._st = { rear: true, padY: 0 }; wShips.add(sh); wKick();
  const W = winclip.getBoundingClientRect(); sh._st.padY = W.height * PADV[1] / 100;
  const [px, py] = PADV; engine(2.4, false);
  await fly(sh, [[-30, 20, .25, 8], [5, 34, .4, 12], [40, 52, .65, 12], [85, py - 14, .9, -6], [70, py - 9, 1, -10], [px, py - 7, 1, -3]], 1500, easeO);
  sh._st.rear = false; sh._st.belly = true; sh.classList.add('burn');
  await fly(sh, [[px, py - 7, 1, -3], [px + 1, py - 5.5, 1, 2], [px - 1, py - 4.5, 1, -2], [px + .5, py - 3, 1, 1], [px, py - 2.5, 1, 0]], 600, easeIO);
  await fly(sh, [[px, py - 2.5, 1, 0], [px, py - 1, 1, 0], [px, py, 1, 0]], 380, t => t * t);
  sh._st.belly = false; sh.classList.remove('burn'); sfx.thud(); puff();
  dustRing(W.width * px / 100, sh._st.padY - 2, W.width / 230);
  sh.animate([{ transform: 'translate(-50%,-100%) scale(1,1)' }, { transform: 'translate(-50%,-100%) scale(1.03,.93)' }, { transform: 'translate(-50%,-100%) scale(.99,1.02)' }, { transform: 'translate(-50%,-100%) scale(1,1)' }], { duration: 380, easing: 'ease-out' });
  winclip.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-2px,2px)' }, { transform: 'translate(2px,-1px)' }, { transform: 'translate(0,0)' }], { duration: 220 });
  await wait(200); sh.classList.add('open'); sfx.creak(); await wait(380); sh.classList.add('ramp-out'); await wait(320);
  await padWalk(sh);
}
async function shuttleOff(sh) {
  if (!sh) return; sh._st = sh._st || {}; sh.classList.remove('ramp-out'); await wait(400); sh.classList.remove('open');
  wShips.add(sh); sh._st.belly = true; sh.classList.add('burn'); engine(1.8, true);
  const [px, py] = PADV;
  await fly(sh, [[px, py, 1, 0], [px, py - 3, 1, 0], [px + .5, py - 6, 1, 2], [px, py - 8, 1, -4]], 700, easeIO);
  sh._st.belly = false; sh._st.rear = true;
  await fly(sh, [[px, py - 8, 1, -4], [80, py - 20, .9, -10], [110, 40, .6, -16], [150, 15, .3, -20]], 1300, t => t * t);
  wShips.delete(sh); sh.remove();
}
/* walk down the ramp and up the walkway; size follows the perspective of the painted walkway */
async function padWalk(sh) {
  const m = sh._m || SHIPS.c1, mw = frontWalker(job.cid); winclip.appendChild(mw);
  const W = winclip.getBoundingClientRect(), S = sh.getBoundingClientRect();
  const P = (fx, fy) => [(S.left - W.left + S.width * fx / 100) / W.width * 100, (S.top - W.top + S.height * fy / 100) / W.height * 100];
  const top = P(m.hx, m.hb), foot = P(m.hx, 118);
  const hDoor = S.height * m.hh / 100 * 1.05;
  const yA = LANE[0][1], yB = LANE[1][1];
  // perspective: the walkway is ~4x wider at the counter than at the pad, so the walker grows the same way
  const h1 = hDoor * 1.25, hEnd = W.height * .5;
  const hAt = y => y <= yA ? hDoor * (1 + (y - top[1]) / (yA - top[1] + .001) * .25) : h1 * Math.pow(hEnd / h1, Math.pow((y - yA) / (yB - yA), 1.6));
  const pts = [top, foot, LANE[0], LANE[1]];
  const meta = mw._meta, fps = (meta ? meta.fps : 24) * 1.45;   // faster stride to match the quicker walk
  const place = (x, y, h, op) => { mw.style.left = x + '%'; mw.style.top = y + '%'; mw.style.height = h + 'px'; mw.style.opacity = op; };
  place(top[0], top[1], hDoor, 0); steps(true);
  let seg = 0, u = 0, last = performance.now(), fAcc = 0, fi = 0, born = last;
  await new Promise(res => {
    const tick = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const a = pts[seg], b = pts[seg + 1];
      const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, h = hAt(y);
      const step = Math.abs(Math.sin(fi / (meta ? meta.n : 16) * Math.PI * 2));
      const bob = seg === 0 ? -step * h * .03 : 0;            // a little hop on each ramp step
      place(x, y + bob / W.height * 100, h, Math.min(1, (now - born) / 300));
      // screen speed: the further down the walkway, the faster it moves on screen (perspective)
      const segLen = Math.hypot((b[0] - a[0]) * W.width, (b[1] - a[1]) * W.height) / 100;
      const speed = (seg === 0 ? .5 : .66) * h;                 // px per second in body heights
      u += speed * dt / Math.max(1, segLen);
      if (u >= 1) { u = 0; seg++; if (seg >= pts.length - 1) { res(); return; } }
      fAcc += dt * fps; while (fAcc >= 1) { fAcc--; fi++; mw._frame && mw._frame(fi); }
      if (!mw._front) rigWalk(mw.querySelector('svg'), fi * .3, 1);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(t => { last = t; born = t; tick(t); });
  });
  // hand over to the big portrait at the counter: the small walker fades as the portrait steps up into the window
  job._handoff = mw;
}
async function walkIn() {
  const c = $('#cust'); c.getAnimations().forEach(a => a.cancel());
  const mw = job && job._handoff; if (job) job._handoff = null;
  sfx.chime();
  walkRig(true); if (!mw) steps(true);
  const a = c.animate([
    { transform: 'translate(-50%,22%) scale(.55)', opacity: 0 },
    { opacity: 1, offset: .35 },
    { transform: 'translate(-50%,3%) scale(.94)', offset: .8 },
    { transform: 'translate(-50%,0) scale(1)', opacity: 1 }], { duration: 800, easing: 'cubic-bezier(.3,.6,.35,1)', fill: 'forwards' });
  if (mw) mw.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(() => mw.remove());
  await a.finished; steps(false); walkRig(false);
  const w = $('#cust .walker');
  w.animate([{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(1.2%) scale(1.03,.96)' }, { transform: 'translateY(-1.4%) scale(.99,1.015)' }, { transform: 'translateY(0) scale(1,1)' }], { duration: 460, easing: 'ease-out' });
  headMove([{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg) translateY(1%)' }, { transform: 'rotate(2deg)' }, { transform: 'rotate(0)' }], { duration: 700, easing: 'ease-out' });
  sfx.blip && sfx.blip();
  idleLife(true);
}
if (document.getElementById('winclip')) winView();
/* leaving: they step back from the counter window and head back down the walkway to their ship */
async function walkOut() {
  idleLife(false);
  const c = $('#cust'); c.getAnimations().forEach(a => a.cancel());
  walkRig(true); steps(true);
  const a = c.animate([
    { transform: 'translate(-50%,0) scale(1)', opacity: 1 },
    { transform: 'translate(-50%,6%) scale(.86)', opacity: 1, offset: .4 },
    { transform: 'translate(-50%,24%) scale(.5)', opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.45,0,.7,.6)', fill: 'forwards' });
  await a.finished; steps(false); walkRig(false);
}

/* =====================================================================
   v5: clearer repair tools. Each tool shows whether it's needed, done, or not needed for this item,
   and Diagnostics is worth doing: the scan lists the faults up front and earns a +15% "thorough" tip.
   ===================================================================== */
function setTools(on) {
  const bar = $('#tools'); if (bar.classList.contains('cleanbar')) return;
  if (bar.classList.contains('cxbar')) { $$('#tools .tool').forEach(b => { b.classList.toggle('off', !on); b.classList.remove('need'); }); return; }
  $$('#tools .tool').forEach(b => {
    const t = b.dataset.t, has = !!(job && job.tasks), need = has && t !== 'diag' && job.tasks.includes(t);
    const done = has && (t === 'diag' ? !!job.scanned : need && !!job.done[t]), skip = has && t !== 'diag' && !need;
    b.classList.toggle('off', !on || done || skip); b.classList.toggle('need', !!(on && need && !done));
    b.classList.toggle('done', done); b.classList.toggle('skip', skip); b.classList.toggle('opt', !!(on && t === 'diag' && has && !done));
    let tag = b.querySelector('.ttag'); if (!tag) { tag = document.createElement('span'); tag.className = 'ttag'; b.appendChild(tag); }
    tag.textContent = !has ? '' : done ? '✓ DONE' : skip ? 'NOT NEEDED' : t === 'diag' ? '+15% TIP' : 'NEEDED';
  });
}
const FAULT_NAME = { chip: 'burnt chip', wire: 'snapped wire', trace: 'cracked trace' };
const _afterScan5 = afterScan;
afterScan = async function () {
  const r = await _afterScan5(); if (r === 'gone' || !job) return r;
  if (job.tasks.includes('fix') && !job.done.fix && !job.faults) {
    const n = Math.max(1, (job.type === 'pad' ? 2 : 3) - (hasRole('Tinkerer') ? 1 : 0));
    job.faults = ['chip', 'wire', 'trace'].sort(() => Math.random() - .5).slice(0, n);
  }
  const bits = [];
  if (job.faults && !job.done.fix) bits.push('Faults: ' + job.faults.map(f => FAULT_NAME[f]).join(', '));
  if (job.tasks.includes('clean') && !job.done.clean) bits.push(job.toxic ? '⚠ toxic grime' : 'grime: safe');
  if (bits.length) { await wait(900); hint(bits.join(' · ')); }
  return r;
};
