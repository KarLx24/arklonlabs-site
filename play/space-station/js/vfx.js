/* ===== tool VFX: glowing additive particles (flamethrower, hose, heater) =====
   Technique borrowed from GPU particle + bloom demos: pre-rendered soft glow sprites,
   drawn with additive blending so overlapping particles brighten into a hot core. */
const vfx = $('#vfx'), vctx = vfx.getContext('2d');
const SPR = {};
function makeSprite(name, inner, outer, hard = .25) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner); gr.addColorStop(hard, inner); gr.addColorStop(.55, outer); gr.addColorStop(1, outer.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); SPR[name] = c;
}
makeSprite('core', 'rgba(255,252,230,1)', 'rgba(255,220,120,.6)', .2);
makeSprite('yellow', 'rgba(255,224,110,1)', 'rgba(255,160,40,.55)');
makeSprite('orange', 'rgba(255,140,40,.95)', 'rgba(230,70,20,.45)');
makeSprite('red', 'rgba(210,60,25,.8)', 'rgba(120,20,10,.3)');
makeSprite('smoke', 'rgba(70,64,62,.55)', 'rgba(40,38,38,.25)', .1);
makeSprite('steam', 'rgba(235,245,240,.5)', 'rgba(200,225,215,.2)', .1);
makeSprite('ember', 'rgba(255,240,180,1)', 'rgba(255,150,40,.6)', .35);
makeSprite('water', 'rgba(240,252,255,1)', 'rgba(110,200,255,.55)', .3);
makeSprite('mist', 'rgba(190,235,255,.45)', 'rgba(120,190,240,.15)', .1);
makeSprite('jet', 'rgba(225,250,255,1)', 'rgba(70,170,255,.5)', .3);
makeSprite('heat', 'rgba(255,170,150,.45)', 'rgba(255,80,90,.14)', .1);

let vp = [], vfxOn = null, vfxRaf = 0, vfxT = 0, crackle = 0;
function vfxSize() { const r = app.getBoundingClientRect(); vfx.width = r.width * DPR; vfx.height = r.height * DPR; }
function vfxStart(tool) { vfxOn = { tool, x0: 0, y0: 0, x1: 0, y1: 0, ready: false }; if (!vfxRaf) vfxRaf = requestAnimationFrame(vfxLoop); if (tool === 'flame') { clearInterval(crackle); crackle = setInterval(() => noiseBurst(.03, R(2500, 6500), R(.03, .07)), 70); } }
function vfxAim(x0, y0, x1, y1) { if (!vfxOn) return; Object.assign(vfxOn, { x0, y0, x1, y1, ready: true }); }
function vfxKick() { if (!vfxRaf) vfxRaf = requestAnimationFrame(vfxLoop); }
function vfxJet(x, y, ang, n = 3) { for (let i = 0; i < n; i++) { const a = ang + R(-.22, .22), sp = R(3, 7); vp.push({ k: 'jet', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: R(9, 16), max: 16, s0: R(5, 8), s1: 1.5, add: true, drag: .9, rise: 0 }); } vfxKick(); }
function vfxSmoke(x, y) { vp.push({ k: 'smoke', x, y, vx: R(-.6, .6), vy: R(-.4, .4), life: R(25, 40), max: 40, s0: 6, s1: 22, add: false, drag: .97, rise: -.03 }); vfxKick(); }
function vfxExplode(x, y, big = 1) {
  for (let i = 0; i < 48 * big; i++) { const a = R(0, 7), sp = R(1.5, 9) * big; vp.push({ k: 'flame', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: R(18, 36), max: 36, s0: R(8, 14), s1: R(30, 56) * big, add: true, drag: .9, rise: -.07, wob: R(0, 6), b: 1.6 }); }
  for (let i = 0; i < Math.round(12 * big); i++) { const a = R(0, 7), sp = R(.5, 3) * big; vp.push({ k: 'smoke', x: x + R(-8, 8), y: y + R(-8, 8), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: R(40, 70), max: 70, s0: 14 * big, s1: 54 * big, add: false, drag: .96, rise: -.03 }); }
  for (let i = 0; i < 28; i++) { const a = R(0, 7), sp = R(4, 12); vp.push({ k: 'ember', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: R(30, 60), max: 60, s0: 4, s1: 1, add: true, drag: .95, rise: .1 }); }
  if (big > .5) vp.push({ k: 'shock', x, y, vx: 0, vy: 0, life: 24, max: 24, s0: 10, s1: 150 * big, add: true, drag: 1, rise: 0 });
  vfxKick();
}
function vfxStop() { vfxOn = null; clearInterval(crackle); }
function vfxBurst(x, y, kind, n) {
  for (let i = 0; i < n; i++) {
    const a = R(0, 7), s = R(1, 5);
    if (kind === 'steam') vp.push({ k: 'steam', x, y, vx: Math.cos(a) * s * .4, vy: -R(.6, 2), life: R(30, 55), max: 55, s0: 10, s1: 46, add: false, drag: .97, rise: -.02 });
    else if (kind === 'splash') vp.push({ k: 'water', x, y, vx: Math.cos(a) * s, vy: -R(2, 6), life: R(18, 30), max: 30, s0: 5, s1: 3, add: true, drag: .98, rise: .32 });
    else vp.push({ k: 'ember', x, y, vx: Math.cos(a) * s, vy: -R(1, 5), life: R(25, 50), max: 50, s0: 4, s1: 1.5, add: true, drag: .97, rise: .12 });
  }
}
const GLK = { flame: 0, burn: 0, wet: 1, heat: 2, hot: 2 };
let glLast = -999;
function spine(o, ch, n, r0, r1, a, bulge, jit) {
  const mx = (o.x0 + o.x1) / 2, my = (o.y0 + o.y1) / 2 - bulge;
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, x = u * u * o.x0 + 2 * u * t * mx + t * t * o.x1, y = u * u * o.y0 + 2 * u * t * my + t * t * o.y1; GLFX.dab(ch, x + R(-jit, jit) * t, y + R(-jit, jit) * t, r0 + (r1 - r0) * t, a); }
  glLast = vfxT;
}
function emit() {
  const o = vfxOn; if (!o || !o.ready) return;
  const dx = o.x1 - o.x0, dy = o.y1 - o.y0, d = Math.max(30, Math.hypot(dx, dy)), ang = Math.atan2(dy, dx);
  if (GLFX) {
    if (o.tool === 'flame') { spine(o, 0, 12, 5, 22, .1, d * .04, 10); for (let i = 0; i < 2; i++) vp.push({ k: 'burn', x: o.x1 + R(-22, 22), y: o.y1 + R(-14, 14), vx: R(-.3, .3), vy: -R(.2, .6), life: R(40, 75), max: 75, s0: R(10, 16), s1: R(18, 26), drag: .98, rise: -.01, wob: R(0, 6) }); }
    else if (o.tool === 'hose') { spine(o, 1, 22, 5, 8, .13, d * .12, 2); for (let i = 0; i < 2; i++) vp.push({ k: 'wet', x: o.x1 + R(-18, 18), y: o.y1 + R(-10, 10), vx: R(-.4, .4), vy: R(.4, 1.3), life: R(60, 110), max: 110, s0: R(7, 11), s1: R(5, 8), drag: .995, rise: .01 }); }
    else if (o.tool === 'heat') { spine(o, 2, 12, 10, 42, .07, d * .03, 14); vp.push({ k: 'hot', x: o.x1 + R(-26, 26), y: o.y1 + R(-16, 16), vx: R(-.3, .3), vy: -R(.4, .9), life: R(40, 65), max: 65, s0: R(20, 28), s1: R(32, 44), drag: .985, rise: -.005, wob: R(0, 6) }); }
  }
  if (o.tool === 'flame') {
    const sp = Math.min(26, d / 12);
    for (let i = 0; i < 11; i++) {
      const a = ang + R(-.17, .17), s = sp * R(.7, 1.12), j = R(0, 1);
      vp.push({ k: 'flame', x: o.x0 + Math.cos(ang) * s * j, y: o.y0 + Math.sin(ang) * s * j, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: R(18, 30), max: 30, s0: R(3, 6), s1: R(22, 40), add: true, drag: .93, rise: -.2, wob: R(0, 6) });
    }
    if (Math.random() < .7) vp.push({ k: 'ember', x: o.x0, y: o.y0, vx: Math.cos(ang + R(-.35, .35)) * sp * R(.6, 1.1), vy: Math.sin(ang + R(-.35, .35)) * sp * R(.6, 1.1), life: R(30, 60), max: 60, s0: 3.2, s1: 1, add: true, drag: .955, rise: .06 });
  } else if (o.tool === 'weld') {
    for (let i = 0; i < 4; i++) { const a = R(-Math.PI, 0) + R(-.3, .3), sp = R(3, 10); vp.push({ k: 'ember', x: o.x1, y: o.y1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: R(14, 30), max: 30, s0: R(2, 3.5), s1: .8, add: true, drag: .97, rise: .35 }); }
    if (Math.random() < .6) vp.push({ k: 'core', x: o.x1 + R(-3, 3), y: o.y1 + R(-3, 3), vx: 0, vy: 0, life: 3, max: 3, s0: R(10, 20), s1: 6, add: true, drag: 1, rise: 0 });
  } else if (o.tool === 'hose') {
    const sp = Math.min(20, d / 11);
    for (let i = 0; i < 14; i++) {
      const a = ang + R(-.04, .04), s = sp * R(.9, 1.1), j = R(0, 1);
      vp.push({ k: 'water', x: o.x0 + Math.cos(ang) * s * j, y: o.y0 + Math.sin(ang) * s * j, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.2, life: d / sp + R(-1, 2), max: 30, s0: R(3, 5), s1: R(5, 8), add: true, drag: 1, rise: .12, hit: true });
    }
    if (Math.random() < .5) vp.push({ k: 'mist', x: o.x1 + R(-20, 20), y: o.y1 + R(-14, 10), vx: R(-1, 1), vy: -R(.3, 1.2), life: R(20, 40), max: 40, s0: 14, s1: 40, add: true, drag: .97, rise: 0 });
  } else {
    const sp = Math.min(14, d / 16);
    for (let i = 0; i < 5; i++) {
      const a = ang + R(-.22, .22), s = sp * R(.75, 1.15);
      vp.push({ k: 'heat', x: o.x0, y: o.y0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: R(24, 36), max: 36, s0: 6, s1: R(28, 46), add: true, drag: .95, rise: -.04, wob: R(0, 6) });
    }
    if (!GLFX && vfxT % 9 === 0) vp.push({ k: 'ring', x: o.x0, y: o.y0, vx: Math.cos(ang) * sp * .9, vy: Math.sin(ang) * sp * .9, life: 26, max: 26, s0: 6, s1: 34, add: true, drag: .95, rise: 0, ang });
  }
}
function flameSprite(t) { return t < .07 ? 'core' : t < .28 ? 'yellow' : t < .58 ? 'orange' : 'red'; }
function vfxLoop() {
  vfxT++; if (GLFX) GLFX.decay(); emit();
  const c = vctx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, vfx.width, vfx.height);
  const o = vfxOn;
  if (o && o.ready && !(GLFX && o.tool === 'hose')) { // light: impact glow + muzzle flash
    const fl = o.tool === 'weld' ? .4 + Math.random() * .9 : .75 + Math.random() * .35, col = o.tool === 'flame' ? '255,150,50' : o.tool === 'hose' ? '140,210,255' : o.tool === 'weld' ? '190,225,255' : '255,120,150';
    c.globalCompositeOperation = 'lighter';
    let g = c.createRadialGradient(o.x1, o.y1, 0, o.x1, o.y1, 120 * fl); g.addColorStop(0, `rgba(${col},.35)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(o.x1 - 130, o.y1 - 130, 260, 260);
    g = c.createRadialGradient(o.x0, o.y0, 0, o.x0, o.y0, 46 * fl); g.addColorStop(0, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(o.x0 - 50, o.y0 - 50, 100, 100);
  }
  const keep = [];
  for (const p of vp) {
    p.life--; if (p.life <= 0) { if (p.k === 'flame' && Math.random() < (GLFX ? .08 : .45)) keep.push({ k: 'smoke', x: p.x, y: p.y, vx: p.vx * .3, vy: -R(.8, 1.8), life: R(30, 50), max: 50, s0: p.s1 * .6, s1: p.s1 * 1.6, add: false, drag: .97, rise: -.015 }); if (p.hit && Math.random() < .25) vfxBurst(p.x, p.y, 'splash', 2); continue; }
    p.vx *= p.drag; p.vy = p.vy * p.drag + p.rise; p.x += p.vx + (p.wob ? Math.sin(vfxT * .35 + p.wob) * 1.4 : 0); if (p.wob) p.y += Math.cos(vfxT * .3 + p.wob) * .6; p.y += p.vy; keep.push(p);
  }
  vp = keep.length > 900 ? keep.slice(-900) : keep;
  if (GLFX) for (const p of vp) { // these kinds are drawn by the shader, not as sprites
    const ch = p.k === 'water' ? (p.hit ? 1 : -1) : GLK[p.k] ?? -1; if (ch < 0) continue;
    const t = 1 - p.life / p.max, s = p.s0 + (p.s1 - p.s0) * t;
    const a = p.k === 'flame' ? (1 - t) * .13 : p.k === 'burn' ? Math.sin(Math.PI * Math.min(1, t * 1.2)) * .12 : p.k === 'water' ? .1 : p.k === 'wet' ? (1 - t) * .09 : p.k === 'heat' ? (1 - t) * .09 : Math.sin(Math.PI * t) * .08;
    GLFX.dab(ch, p.x, p.y, p.k === 'flame' ? s * .75 : s, a * (p.b ? 2 : 1)); p.gl = 1; glLast = vfxT;
  }
  for (const pass of [false, true]) { // smoke/steam first with normal blending, glow on top additively
    c.globalCompositeOperation = pass ? 'lighter' : 'source-over';
    for (const p of vp) {
      if (p.add !== pass || p.gl) continue;
      const t = 1 - p.life / p.max, s = p.s0 + (p.s1 - p.s0) * t, sp = SPR[p.k === 'flame' ? flameSprite(t) : p.k];
      if (p.k === 'shock') { c.globalAlpha = (1 - t) * .8; c.strokeStyle = '#ffd9a0'; c.lineWidth = 8 * (1 - t) + 1; c.beginPath(); c.arc(p.x, p.y, s, 0, 7); c.stroke(); continue; }
      if (p.k === 'ring') { c.globalAlpha = (1 - t) * .5; c.strokeStyle = '#ffb0a0'; c.lineWidth = 2; c.beginPath(); c.ellipse(p.x, p.y, s * .45, s, p.ang, -1.1, 1.1); c.stroke(); continue; }
      c.globalAlpha = p.k === 'flame' ? Math.min(1, Math.max(0, 1 - t * t) * .5 * (p.b || 1)) : p.k === 'smoke' || p.k === 'steam' ? Math.max(0, 1 - t) * .8 : p.k === 'heat' ? (1 - t) * .55 : Math.max(0, 1 - t);
      c.drawImage(sp, p.x - s, p.y - s, s * 2, s * 2);
    }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  const glBusy = GLFX && vfxT - glLast < 70;
  if (glBusy) GLFX.render(vfxT / 60); else if (GLFX && glLast > -999) { GLFX.reset(); glLast = -999; }
  if (vp.length || vfxOn || glBusy) vfxRaf = requestAnimationFrame(vfxLoop); else { vfxRaf = 0; c.clearRect(0, 0, vfx.width, vfx.height); }
}
window.addEventListener('resize', vfxSize); vfxSize();
