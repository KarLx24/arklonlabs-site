/* ===== night cinematics on the station map: raider fights and meteor showers ===== */
const cineCv = $('#cine'), cx2 = cineCv.getContext('2d');
let actors = [], cineRaf = 0, cineT = 0, dome = 0;
function cineSize() { const r = app.getBoundingClientRect(); cineCv.width = r.width * DPR; cineCv.height = r.height * DPR; }
function cineKick() { if (!cineRaf) cineRaf = requestAnimationFrame(cineLoop); }
const hubPt = () => { const r = $('#hubImg').getBoundingClientRect(), a = app.getBoundingClientRect(); return [r.left - a.left + r.width / 2, r.top - a.top + r.height / 2, r.width / 2]; };
const slotPts = () => { const a = app.getBoundingClientRect(); return $$('.slot:not(.empty)').map(e => { const r = e.getBoundingClientRect(); return { i: +e.dataset.i, x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2, el: e }; }); };
const armoryPts = () => slotPts().filter(p => S.slots[p.i] && S.slots[p.i].type === 'armory');

function drawShip(c, s) {
  c.save(); c.translate(s.x, s.y); c.rotate(s.ang); c.scale(1.35, 1.35); c.shadowColor = '#ff2a3a'; c.shadowBlur = 12;
  c.fillStyle = '#2a1820'; c.strokeStyle = '#ff4d5a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(26, 0); c.lineTo(-14, -16); c.lineTo(-6, -4); c.lineTo(-18, 0); c.lineTo(-6, 4); c.lineTo(-14, 16); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = Math.floor(cineT / 8) % 2 ? '#ff3b4a' : '#7a1f2a'; c.beginPath(); c.arc(4, 0, 4, 0, 7); c.fill();
  c.fillStyle = '#ffb547'; c.beginPath(); c.arc(-12, -11, 2, 0, 7); c.arc(-12, 11, 2, 0, 7); c.fill();
  c.restore();
}
function drawMeteor(c, m) {
  c.save(); c.translate(m.x, m.y); c.rotate(m.rot);
  const g = c.createRadialGradient(-m.r * .3, -m.r * .3, m.r * .1, 0, 0, m.r); g.addColorStop(0, '#a3786a'); g.addColorStop(.7, '#5a3a30'); g.addColorStop(1, '#2a1a16');
  c.fillStyle = g; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, rr = m.r * (.8 + .2 * Math.sin(m.seed + i * 2.1)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill();
  c.fillStyle = '#2a1a16aa'; c.beginPath(); c.arc(m.r * .25, m.r * .1, m.r * .22, 0, 7); c.arc(-m.r * .3, m.r * .35, m.r * .14, 0, 7); c.fill();
  c.globalCompositeOperation = 'lighter'; const h = c.createRadialGradient(0, 0, m.r * .5, 0, 0, m.r * 2.2); h.addColorStop(0, '#ff8a3d55'); h.addColorStop(1, '#ff8a3d00'); c.fillStyle = h; c.fillRect(-m.r * 2.2, -m.r * 2.2, m.r * 4.4, m.r * 4.4);
  c.restore();
}
function cineLoop() {
  cineT++; const c = cx2; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, cineCv.width, cineCv.height);
  if (dome > 0) { const [hx, hy, hr] = hubPt(), R0 = hr * 3.3; c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(hx, hy, R0 * .7, hx, hy, R0); g.addColorStop(0, '#3fa9ff00'); g.addColorStop(.85, `rgba(90,190,255,${.22 + dome * .45})`); g.addColorStop(1, '#3fa9ff00'); c.fillStyle = g; c.beginPath(); c.arc(hx, hy, R0, 0, 7); c.fill(); c.strokeStyle = `rgba(170,225,255,${.35 + dome * .5})`; c.lineWidth = 2; c.setLineDash([10, 6]); c.lineDashOffset = -cineT; c.stroke(); c.setLineDash([]); c.globalCompositeOperation = 'source-over'; dome = Math.max(.15, dome * .96); }
  const keep = [];
  for (const a of actors) { if (a.update() !== false) keep.push(a); }
  actors = keep;
  for (const a of actors) a.draw && a.draw(c);
  if (actors.length || dome > 0) cineRaf = requestAnimationFrame(cineLoop); else { cineRaf = 0; c.clearRect(0, 0, cineCv.width, cineCv.height); }
}
function bolt(x0, y0, x1, y1, col, onHit) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(6, d / 14); let k = 0; sfx.click(); tone(col === 'g' ? 1400 : 700, .12, 'sawtooth', .04, col === 'g' ? 500 : 250);
  actors.push({ update() { k++; if (k >= n) { onHit && onHit(); return false; } }, draw(c) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, tx = x - (x1 - x0) / n * 3, ty = y - (y1 - y0) / n * 3; c.globalCompositeOperation = 'lighter'; c.strokeStyle = col === 'g' ? '#6dffb0' : '#ff4d5a'; c.lineWidth = 7; c.globalAlpha = .35; c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y); c.stroke(); c.lineWidth = 2.5; c.globalAlpha = 1; c.strokeStyle = '#fff'; c.stroke(); c.globalCompositeOperation = 'source-over'; } });
  cineKick();
}
function shipActor(from, to) {
  const s = { x: from[0], y: from[1], tx: to[0], ty: to[1], ang: 0, dead: false, leave: null };
  s.update = () => {
    if (s.dead) return false;
    const gx = s.leave ? s.leave[0] : s.tx, gy = s.leave ? s.leave[1] : s.ty, dx = gx - s.x, dy = gy - s.y;
    s.x += dx * (s.leave ? .05 : .06) + Math.sin(cineT * .07 + s.tx) * .6; s.y += dy * (s.leave ? .05 : .06) + Math.cos(cineT * .06 + s.ty) * .5;
    const [hx, hy] = hubPt(); s.ang = s.leave ? Math.atan2(dy, dx) : Math.atan2(hy - s.y, hx - s.x);
    vfxJet(s.x - Math.cos(s.ang) * 16, s.y - Math.sin(s.ang) * 16, s.ang + Math.PI, 1);
    if (s.leave && Math.hypot(dx, dy) < 20) return false;
  };
  s.draw = c => drawShip(c, s); actors.push(s); cineKick(); return s;
}
function edgePt() { const r = app.getBoundingClientRect(), side = RI(0, 3); return side === 0 ? [-40, R(100, r.height * .6)] : side === 1 ? [r.width + 40, R(100, r.height * .6)] : side === 2 ? [R(0, r.width), -40] : [R(0, r.width), r.height * .65]; }

/* raiders: arrive, then pay / win / lose plays out */
async function raidArrive() {
  const [hx, hy, hr] = hubPt(), ships = [];
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .8, d = hr * 2.6; ships.push(shipActor(edgePt(), [hx + Math.cos(a) * d * 1.1, hy + Math.sin(a) * d * .8 - 20])); }
  engine(1.4, false); await wait(1200); return ships;
}
async function raidPlay(ships, outcome) {
  const [hx, hy] = hubPt(), rooms = slotPts(), guns = armoryPts().length ? armoryPts() : [{ x: hx, y: hy }];
  if (outcome === 'pay') {
    for (let i = 0; i < 8; i++) { const s = pick(ships), cr = $('#hCr').getBoundingClientRect(), a = app.getBoundingClientRect(); coinFly(cr.left - a.left + 10, cr.top - a.top + 10, s.x, s.y, i * 90); }
    await wait(1300); ships.forEach(s => s.leave = edgePt()); engine(1.2, true); await wait(1400); return;
  }
  for (let k = 0; k < 7; k++) { // exchange fire
    const s = pick(ships.filter(x => !x.dead)); if (!s) break;
    const tgt = rooms.length ? pick(rooms) : { x: hx, y: hy };
    bolt(s.x, s.y, tgt.x + R(-12, 12), tgt.y + R(-12, 12), 'r', () => { vfxExplode(tgt.x + R(-10, 10), tgt.y + R(-10, 10), .35); sfx.screw(); if (tgt.el && outcome === 'lose') tgt.el.animate([{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-53%,-50%)' }, { transform: 'translate(-47%,-50%)' }, { transform: 'translate(-50%,-50%)' }], { duration: 250 }); });
    await wait(180);
    const g = pick(guns); bolt(g.x, g.y, s.x + R(-8, 8), s.y + R(-8, 8), 'g', () => vfxExplode(s.x, s.y, .25));
    await wait(220);
  }
  if (outcome === 'win') {
    for (const s of ships) { const g = pick(guns); bolt(g.x, g.y, s.x, s.y, 'g', () => { s.dead = true; vfxExplode(s.x, s.y, .9); sfx.boom(); shake(); }); await wait(380); }
    await wait(700);
  } else {
    for (const s of ships) { const t = rooms.length ? pick(rooms) : { x: hx, y: hy }; bolt(s.x, s.y, t.x, t.y, 'r', () => { vfxExplode(t.x, t.y, .6); sfx.boom(); }); await wait(260); }
    shake(); await wait(500); ships.forEach(s => s.leave = edgePt()); engine(1.2, true); await wait(1300);
  }
  ships.forEach(s => s.dead = true);
}
function coinFly(x0, y0, x1, y1, delay) {
  setTimeout(() => { const el = document.createElement('img'); el.src = 'art/coin.webp'; el.className = 'lootp'; el.style.left = x0 + 'px'; el.style.top = y0 + 'px'; el.style.width = '28px'; el.style.zIndex = 30; app.appendChild(el); sfx.clink();
    el.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(-50%,-50%) translate(${(x1 - x0) / 2}px,${(y1 - y0) / 2 - 60}px) scale(1.2) rotate(180deg)`, offset: .5 }, { transform: `translate(-50%,-50%) translate(${x1 - x0}px,${y1 - y0}px) scale(.4) rotate(360deg)`, opacity: .3 }], { duration: 700, easing: 'ease-in' }).finished.then(() => el.remove()); }, delay);
}

/* meteors: streak in with fire trails; burst on the shield dome or slam into a room */
async function meteorShower(hitIdx) {
  const [hx, hy, hr] = hubPt(), R0 = hr * 3.3, A = app.getBoundingClientRect(), rooms = slotPts();
  if (S.up.shield) dome = .4;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const tgtRoom = !S.up.shield && i === n - 1 && hitIdx !== undefined ? rooms.find(r => r.i === hitIdx) : null;
    const tx = tgtRoom ? tgtRoom.x : hx + R(-R0, R0), ty = tgtRoom ? tgtRoom.y : hy + R(-R0 * .8, R0 * .6);
    const sx0 = tx + R(-260, -120) * (Math.random() < .5 ? 1 : -1), sy0 = -60;
    const m = { x: sx0, y: sy0, r: R(9, 16), rot: 0, seed: R(0, 9) }, dx = tx - sx0, dy = ty - sy0, d = Math.hypot(dx, dy), sp = R(7, 10);
    m.vx = dx / d * sp; m.vy = dy / d * sp;
    m.update = () => {
      m.x += m.vx; m.y += m.vy; m.rot += .05;
      for (let k = 0; k < 3; k++) vp.push({ k: 'flame', x: m.x - m.vx * R(0, 1.5), y: m.y - m.vy * R(0, 1.5), vx: -m.vx * R(.15, .35) + R(-.6, .6), vy: -m.vy * R(.15, .35) + R(-.6, .6), life: R(18, 30), max: 30, s0: m.r * .9, s1: m.r * 2.6, add: true, drag: .95, rise: -.05, wob: R(0, 6) });
      if (Math.random() < .3) vfxSmoke(m.x - m.vx * 3, m.y - m.vy * 3);
      vfxKick();
      if (S.up.shield && Math.hypot(m.x - hx, m.y - hy) < R0) { dome = 1; vfxExplode(m.x, m.y, .45); tone(300, .3, 'sine', .08, 900); return false; }
      if (Math.hypot(m.x - tx, m.y - ty) < sp * 1.2) { vfxExplode(tx, ty, tgtRoom ? 1 : .55); sfx.boom(); if (tgtRoom) { shake(); flash('#ffb070'); } return false; }
      if (m.y > A.height + 60) return false;
    };
    m.draw = c => drawMeteor(c, m); actors.push(m); cineKick();
    tone(900, .5, 'sine', .03, 200);
    await wait(R(260, 480));
  }
  await wait(1300); dome = 0;
}
window.addEventListener('resize', cineSize); cineSize();
