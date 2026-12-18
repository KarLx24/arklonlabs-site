/* ===== the claw: catch drifting modules, scrap, gold and escape pods ===== */
const CC = { cv: null, ctx: null, W: 0, H: 0, objs: [], t: 0, last: 0, spawnT: 0, arm: null, running: false, caught: [] };

async function openCatch() {
  if (S.catchesLeft <= 0) {
    if ((S.gems || 0) > 0) {
      const c = await choose(`<div class="big">OUT OF CLAW SHOTS</div><div class="row">You have ${S.gems} Nova Gem${S.gems > 1 ? 's' : ''}</div>`, [{ icon: 'gem', t: 'Use 1 Nova Gem', s: '+1 shot today' }, { icon: 'door', t: 'Not now', s: '' }]);
      if (c !== 0) return; S.gems--; S.catchesLeft = 1; sfx.gem(); hud(); save(); updateBar && updateBar();
    } else { toast('No claw shots left today. Collect Nova Gems at the Workshop for extra shots.', 2600); sfx.bad(); return; }
  }
  closePanel(); show('catchView'); hint('');
  const cv = $('#catchCv'), r = cv.getBoundingClientRect();
  CC.cv = cv; CC.ctx = cv.getContext('2d'); CC.W = r.width; CC.H = r.height; cv.width = r.width * DPR; cv.height = r.height * DPR;
  CC.objs = []; CC.t = 0; CC.spawnT = 0; CC.arm = { state: 'idle', len: 0, ang: 0, tgt: 0, v: 0, hold: null, aiming: false, fireReq: false, aim: null }; CC.caught = [];
  CC.c3 = claw3dInit(CC.W, CC.H);
  for (let i = 0; i < 3; i++) spawnObj(R(.15, .85) * CC.W); // a few already drifting
  $('#catchNote').textContent = `Drag to aim, let go to fire · ${S.catchesLeft} shot${S.catchesLeft > 1 ? 's' : ''} left`;
  CC.running = true; CC.last = performance.now(); requestAnimationFrame(catchLoop);
}
function closeCatch() {
  CC.running = false; show('stationView');
  let dock;
  for (const c of CC.caught) if (c.kind === 'module') dock = c.slot;
  renderStation(dock); save();
  if (dock !== undefined) { sfx.clank(); toast('Module docked! Tap it to clear what\'s inside.'); }
}
$('#catchBack').onclick = () => { if (CC.arm && CC.arm.state !== 'idle') return; sfx.click(); closeCatch(); };

function pickKind() {
  const free = nextFreeSlot() !== undefined && !CC.objs.some(o => o.kind === 'module');
  const w = [['module', free ? 38 : 0], ['scrap', 24], ['gold', 18], ['pod', 11], ['mine', 9]];
  let tot = w.reduce((s, x) => s + x[1], 0), r = Math.random() * tot;
  for (const [k, v] of w) { if ((r -= v) < 0) return k; } return 'scrap';
}
function spawnObj(xStart) {
  const kind = pickKind(), W = CC.W, H = CC.H, fromLeft = Math.random() < .5;
  const size = { module: .34, scrap: .13, gold: .14, pod: .17, mine: .12 }[kind] * W;
  const o = { kind, w: size, h: kind === 'module' || kind === 'pod' ? size * .75 : size, y: R(.2, .56) * H, vx: (fromLeft ? 1 : -1) * R(.09, .17) * W, rot: R(-.3, .3), vr: R(-.4, .4), seed: Math.random() };
  o.x = xStart !== undefined ? xStart : (fromLeft ? -size : W + size);
  o.r = Math.max(o.w, o.h) * .42;
  CC.objs.push(o);
}
function clawGeom() { const W = CC.W, H = CC.H, bx = W / 2, by = H - 128, armW = W * .2; return { bx, by, armW, reach: H * .78 }; }

function catchLoop(now) {
  if (!CC.running) return;
  const dt = Math.min(.05, (now - CC.last) / 1000); CC.last = now; CC.t += dt;
  const { W, H, ctx, objs, arm } = CC, g = clawGeom();
  // spawn + drift
  CC.spawnT -= dt; if (CC.spawnT <= 0 && objs.length < 5) { spawnObj(); CC.spawnT = R(1.1, 2.0); }
  for (const o of objs) { if (o === arm.hold) continue; o.x += o.vx * dt; o.rot += o.vr * dt * .3; }
  CC.objs = objs.filter(o => o === arm.hold || (o.x > -o.w * 1.5 && o.x < W + o.w * 1.5));
  // arm
  // aiming: the claw turns smoothly toward where you point (no auto swing)
  if (arm.state === 'idle') { arm.len = 0; arm.ang = damp(arm.ang, arm.tgt, 14, dt); if (arm.fireReq && Math.abs(arm.ang - arm.tgt) < .03) { arm.fireReq = false; launch(); } }
  const speed = H * 1.7;
  if (arm.state === 'out') {
    arm.v = Math.min(speed, arm.v + speed * 7 * dt); arm.len += arm.v * dt;
    const tip = tipPos(g, arm);
    const hit = CC.objs.find(o => o !== arm.hold && Math.hypot(o.x - tip.x, o.y - tip.y) < o.r + 10);
    if (hit && hit.kind === 'mine') { const [ex, ey] = toAppC(tip.x, tip.y); CC.objs = CC.objs.filter(o => o !== hit); arm.state = 'back'; arm.boom = true; vfxExplode(ex, ey); sfx.boom(); shake(); flash(); }
    else if (hit) { arm.hold = hit; arm.state = 'back'; sfx.clank(); spawn(...toAppC(tip.x, tip.y), 14, 'spark'); }
    else if (arm.len >= g.reach) { arm.state = 'back'; }
  } else if (arm.state === 'back') {
    arm.len -= speed * .55 * dt * (arm.hold && arm.hold.kind === 'module' ? .6 : 1) * clamp(arm.len / (g.armW * 1.4), .3, 1);
    if (arm.hold) { const tip = tipPos(g, arm); arm.hold.x = tip.x; arm.hold.y = tip.y - arm.hold.h * .25; }
    if (arm.len <= 0) { arm.len = 0; arm.state = 'idle'; const got = arm.hold || (arm.boom ? { kind: 'mine' } : null); arm.hold = null; arm.boom = false; if (got) { CC.objs = CC.objs.filter(o => o !== got); reward(got); } else { $('#catchNote').textContent = 'Missed!'; sfx.bad(); afterShot(); } }
  }
  if (arm.state !== 'idle') { // thrusters on the gripper; smoke trail if a mine blew up on it
    const tip = tipPos(g, arm), [jx, jy] = toAppC(tip.x - Math.sin(arm.ang) * g.armW * .25, tip.y + Math.cos(arm.ang) * g.armW * .25);
    const outAng = Math.atan2(-Math.cos(arm.ang), Math.sin(arm.ang));
    vfxJet(jx, jy, arm.state === 'out' ? outAng + Math.PI : outAng, arm.state === 'out' ? 4 : 2);
    if (arm.boom && Math.random() < .5) vfxSmoke(jx, jy);
  }
  drawCatch(g); if (CC.c3) claw3dRender(g, arm, dt);
  requestAnimationFrame(catchLoop);
}
const toAppC = (x, y) => { const r = CC.cv.getBoundingClientRect(), a = app.getBoundingClientRect(); return [x + r.left - a.left, y + r.top - a.top]; };
function tipPos(g, arm) { const L = g.armW * 1.25 + arm.len; return { x: g.bx + Math.sin(arm.ang) * L, y: g.by - Math.cos(arm.ang) * L }; }

function drawCatch(g) {
  const { ctx, W, H, arm } = CC; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
  // aim guide while idle
  if (arm.state === 'idle') {
    const t = tipPos(g, { ang: arm.ang, len: g.reach }), on = arm.aiming;
    ctx.strokeStyle = on ? 'rgba(109,255,176,.8)' : 'rgba(127,208,255,.35)'; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -CC.t * 30; ctx.lineWidth = on ? 2.5 : 2; ctx.beginPath(); ctx.moveTo(g.bx, g.by); ctx.lineTo(t.x, t.y); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const o of CC.objs) drawObj(o);
  if (arm.state === 'idle' && arm.aiming && arm.aim) { const [ax, ay] = arm.aim, rr = 24 + Math.sin(CC.t * 8) * 2; ctx.shadowColor = '#6dffb0'; ctx.shadowBlur = 10; ctx.strokeStyle = '#6dffb0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ax, ay, rr, 0, 7); ctx.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + CC.t; ctx.beginPath(); ctx.moveTo(ax + Math.cos(a) * (rr - 7), ay + Math.sin(a) * (rr - 7)); ctx.lineTo(ax + Math.cos(a) * (rr + 8), ay + Math.sin(a) * (rr + 8)); ctx.stroke(); } ctx.shadowBlur = 0; }
  if (CC.c3) return;
  // arm: cable + gripper + base
  const claw = IMG.claw, tip = tipPos(g, arm);
  if (arm.len > 2) { ctx.strokeStyle = '#e9eef5'; ctx.lineWidth = g.armW * .16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(g.bx, g.by - g.armW * .4); ctx.lineTo(tip.x, tip.y); ctx.stroke(); ctx.strokeStyle = '#ff8a3d'; ctx.lineWidth = g.armW * .05; ctx.setLineDash([10, 10]); ctx.stroke(); ctx.setLineDash([]); }
  if (claw) {
    const iw = claw.width, ih = claw.height, dw = g.armW * 1.4, gh = ih * .32, dh = dw * gh / iw;
    ctx.save(); ctx.translate(tip.x, tip.y); ctx.rotate(arm.ang); ctx.drawImage(claw, 0, 0, iw, gh, -dw / 2, -dh * .35, dw, dh); ctx.restore();
    const bh = ih * .62, bdh = dw * bh / iw; // lower arm + wheeled base, static
    ctx.save(); ctx.translate(g.bx, g.by); ctx.rotate(arm.ang * .35); ctx.drawImage(claw, 0, ih * .38, iw, bh, -dw / 2, -bdh * .45, dw, bdh); ctx.restore();
  }
}
function drawObj(o) {
  if (CC.c3 && /^(scrap|gold|mine)$/.test(o.kind)) return; // drawn in 3D
  const ctx = CC.ctx; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot);
  if (o.kind === 'module') { ctx.drawImage(IMG.capsule, -o.w / 2, -o.h / 2, o.w, o.h); if (S.up.scanner && o.peek === undefined) o.peek = 1; }
  else if (o.kind === 'pod') {
    ctx.drawImage(IMG.capsule, -o.w / 2, -o.h / 2, o.w, o.h);
    if (Math.floor(CC.t * 3) % 2) { ctx.rotate(-o.rot); ctx.font = `700 ${o.w * .28}px Rajdhani`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff3b4a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeText('HELP', 0, -o.h * .55); ctx.fillText('HELP', 0, -o.h * .55); }
  } else if (o.kind === 'scrap' || o.kind === 'gold') {
    const n = 9, r = o.w / 2; ctx.beginPath();
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = r * (.75 + .25 * Math.sin(o.seed * 50 + i * 2.3)); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath();
    const gr = ctx.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r);
    if (o.kind === 'gold') { gr.addColorStop(0, '#8a6a45'); gr.addColorStop(1, '#3d2a1e'); } else { gr.addColorStop(0, '#9aa6b8'); gr.addColorStop(1, '#3a4252'); }
    ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = '#0006'; ctx.lineWidth = 2; ctx.stroke();
    if (o.kind === 'gold') { ctx.fillStyle = '#ffd76a'; for (let i = 0; i < 5; i++) { const a = o.seed * 20 + i * 1.7; ctx.beginPath(); ctx.arc(Math.cos(a) * r * .45, Math.sin(a) * r * .45, r * .12, 0, 7); ctx.fill(); } ctx.shadowColor = '#ffd76a'; }
    else { ctx.strokeStyle = '#c9d4e3'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-r * .4, 0); ctx.lineTo(r * .4, 0); ctx.stroke(); }
  } else if (o.kind === 'mine') {
    const r = o.w / 2; ctx.strokeStyle = '#ff6b76'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .6, Math.sin(a) * r * .6); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); }
    ctx.fillStyle = '#5a1f22'; ctx.beginPath(); ctx.arc(0, 0, r * .62, 0, 7); ctx.fill();
    ctx.fillStyle = Math.floor(CC.t * 4) % 2 ? '#ff3b4a' : '#7a1f2a'; ctx.beginPath(); ctx.arc(0, 0, r * .2, 0, 7); ctx.fill();
  }
  ctx.restore();
  if (o.kind === 'module' && S.up.scanner) { ctx.font = '700 13px Rajdhani'; ctx.textAlign = 'center'; ctx.fillStyle = '#7fd0ff'; ctx.fillText('SCAN: sealed room', o.x, o.y + o.h * .7); }
}

function aimAt(e) {
  const r = CC.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, g = clawGeom();
  CC.arm.aim = [x, y]; CC.arm.tgt = clamp(Math.atan2(x - g.bx, g.by - y), -1.25, 1.25);
}
function launch() { const a = CC.arm; if (a.state !== 'idle' || S.catchesLeft <= 0) return; ac(); S.catchesLeft--; a.state = 'out'; a.v = 0; sfx.whoosh(); if (CC.c3) claw3dKick(); $('#catchNote').textContent = ''; }
$('#catchCv').addEventListener('pointerdown', e => { if (!CC.running || CC.arm.state !== 'idle' || S.catchesLeft <= 0) return; try { CC.cv.setPointerCapture(e.pointerId); } catch (_) { } CC.arm.aiming = true; aimAt(e); sfx.click(); });
$('#catchCv').addEventListener('pointermove', e => { if (CC.arm && CC.arm.aiming) aimAt(e); });
['pointerup', 'pointercancel'].forEach(t => $('#catchCv').addEventListener(t, () => { const a = CC.arm; if (!a || !a.aiming) return; a.aiming = false; a.aim = null; a.fireReq = true; }));

function roomPick() {
  const pool = ['greenhouse', 'kitchen', 'quarters', 'medbay', 'barn', 'armory', 'reactor'];
  const owned = t => S.slots.filter(m => m && (m.type === t)).length;
  const w = pool.map(t => {
    let v = 10 / (1 + owned(t) * 2);
    if (t === 'reactor' && powerUse() + 1 >= powerGen()) v += 14;
    if (t === 'quarters' && S.crew.length >= crewCap()) v += 10;
    if (t === 'greenhouse' && S.food < 8) v += 8;
    return v;
  });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { if ((r -= w.at(i)) < 0) return pool.at(i); } return 'greenhouse';
}
async function reward(o) {
  const [x, y] = toAppC(CC.W / 2, CC.H - 150);
  if (o.kind === 'module') {
    const slot = nextFreeSlot();
    if (slot === undefined) { gain('parts', 10); toast('No free port, so you scrapped it for parts.'); }
    else {
      S.slots[slot] = { kind: 'sealed', haz: pick(['goo', 'fire', 'ice']), type: roomPick(), survivor: Math.random() < .35, scanned: !!S.up.scanner };
      CC.caught.push({ kind: 'module', slot }); sfx.ok(); spawn(x, y, 30, 'spark');
      $('#catchNote').textContent = 'Module caught! It will dock at the station.';
    }
  } else if (o.kind === 'scrap') { const n = RI(4, 7); gain('parts', n); spawn(x, y, 20, 'spark'); $('#catchNote').textContent = `Scrap: +${n} parts`; }
  else if (o.kind === 'gold') { const n = RI(15, 30); earn(n); spawn(x, y, 30, 'gold'); $('#catchNote').textContent = `Gold ore: +${n}¢`; }
  else if (o.kind === 'pod') { const nm = pick(NAMES), role = pick(CREW_ROLES); addCrew(nm, role); sfx.ok(); spawn(x, y, 24, 'spark'); $('#catchNote').textContent = `Escape pod! ${nm} the ${role} joins your crew.`; }
  else if (o.kind === 'mine') { sfx.bad(); S.parts = Math.max(0, S.parts - 4); hud(); floatText('−4 parts', '#ff6b76', $('#hPa')); $('#catchNote').textContent = 'Space mine! It blew up on the claw. −4 parts'; }
  CC.caught.push({ kind: o.kind }); save(); afterShot();
}
async function afterShot() {
  hud();
  if (S.catchesLeft <= 0) { await wait(1300); if (CC.running) { $('#catchNote').textContent = 'Out of claw shots for today'; await wait(800); closeCatch(); } }
  else setTimeout(() => { if (CC.running && CC.arm.state === 'idle') $('#catchNote').textContent = `Drag to aim, let go to fire · ${S.catchesLeft} shot${S.catchesLeft > 1 ? 's' : ''} left`; }, 1200);
}
