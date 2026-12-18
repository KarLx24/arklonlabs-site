/* ===== clear a sealed module: pick the right tool, scrub the hazard away ===== */
const CL = { i: -1, m: null, tool: null, ctx: null, init: 1, scrubbing: false, last: null, n: 0, done: false, helped: false };
const HAZ_BASE = { goo: 'rgba(52,80,28,.92)', fire: 'rgba(38,26,22,.94)', ice: 'rgba(205,232,255,.93)' };
const NOZ = { flame: [.95, .58], hose: [.885, .405], heat: [.86, .544] };
const crewImg = $('#crewGuy img'); let aimDeg = 0;
function setCrewTool(t) { crewImg.src = `art/${t ? 'crew_' + t : 'crew'}.webp`; $('#crewGuy').dataset.tool = t || ''; crewImg.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.12,.86)' }, { transform: 'scale(.94,1.08)' }, { transform: 'scale(1,1)' }], { duration: 380, easing: 'ease-out' }); }
function nozzle() { const r = $('#crewGuy').getBoundingClientRect(), a = app.getBoundingClientRect(), el = $('#crewGuy'), w = el.offsetWidth, h = el.offsetHeight, n = NOZ[CL.tool] || [.85, .5]; const px = r.left - a.left, ox = (n[0] - .5) * w, oy = (n[1] - 1) * h, rad = aimDeg * Math.PI / 180; const bx = el.offsetLeft + w / 2 + (parseFloat(el.dataset.tx) || 0), by = el.offsetTop + h; return [bx + ox * Math.cos(rad) - oy * Math.sin(rad), by + ox * Math.sin(rad) + oy * Math.cos(rad)]; }
const TOOL_FX = { flame: { kind: 'fire', c1: '#ffb547ee', snd: [520, .14, 'lowpass'] }, hose: { kind: 'water', c1: '#e6f6ffee', snd: [1600, .08, 'highpass'] }, heat: { kind: 'fire', c1: '#ff8a8aee', snd: [1100, .06, 'bandpass'] } };

function openClear(i) {
  closePanel();
  const m = S.slots[i]; CL.i = i; CL.m = m; CL.tool = null; CL.done = false; CL.helped = false; CL.n = 0;
  show('clearView'); hint('');
  $('#clearTitle').textContent = m.scanned || CL.m.peeked ? ROOMS[m.type].name.toUpperCase() : 'SEALED MODULE';
  $('#clearSub').textContent = `${HAZ_ICON[m.haz]} ${HAZ[m.haz].name} inside · pick a tool`;
  $('#clearRoom').src = `art/room_${m.type}.webp`;
  $('#helpBubble').classList.remove('show'); $('#clearFill').style.width = '0%'; $('#clearPct').textContent = '0%';
  $('#toolRow').innerHTML = Object.entries(TOOLS).map(([k, t]) => `<button class="tbtn" data-k="${k}"><span class="ti">${t.icon}</span>${t.name}</button>`).join('');
  setCrewTool(null); $('#clearCv').className = 'haz-' + m.haz;
  $$('.tbtn').forEach(b => b.onclick = () => { sfx.click(); if (CL.tool !== b.dataset.k) { setCrewTool(b.dataset.k); sfx.snap(); } CL.tool = b.dataset.k; $$('.tbtn').forEach(x => x.classList.toggle('sel', x === b)); hint(CL.tool === HAZ[m.haz].tool ? 'Drag across the module to clear it' : 'Hmm… drag to try it'); });
  requestAnimationFrame(() => { sizeClear(); paintHazard(); say(`Crew: ${HAZ[m.haz].line}`, 1); });
}
function sizeClear() { const r = $('#clearBox').getBoundingClientRect(), cv = $('#clearCv'); cv.width = Math.max(1, Math.round(r.width * DPR)); cv.height = Math.max(1, Math.round(r.height * DPR)); CL.ctx = cv.getContext('2d', { willReadFrequently: true }); }
function paintHazard() {
  const c = CL.ctx, w = c.canvas.width, h = c.canvas.height, m = CL.m, room = IMG['room_' + m.type], hz = IMG[m.haz];
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h);
  if (room) c.drawImage(room, 0, 0, w, h);
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = HAZ_BASE[m.haz]; c.fillRect(0, 0, w, h);
  if (hz) { c.drawImage(hz, -w * .04, -h * .04, w * 1.08, h * 1.08); c.drawImage(hz, w * .1, h * .08, w * .85, h * .85); }
  c.fillStyle = HAZ[m.haz].tint; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
  CL.init = Math.max(1, hazLeft());
}
function hazLeft() { const d = CL.ctx.getImageData(0, 0, CL.ctx.canvas.width, CL.ctx.canvas.height).data; let n = 0; for (let i = 3; i < d.length; i += 64) if (d[i] > 60) n++; return n; }
function scrubHaz(e) {
  if (CL.done) return;
  if (!CL.tool) { hint('Pick a tool first 👇'); return; }
  const r = $('#clearBox').getBoundingClientRect(), c = CL.ctx, h = c.canvas.height;
  const x = (e.clientX - r.left) * DPR, y = (e.clientY - r.top) * DPR, right = CL.tool === HAZ[CL.m.haz].tool;
  const brush = h * (right ? .11 : .028) * (S.up.washer ? 1.5 : 1);
  const SC = { flame: 'rgba(25,12,5,.42)', hose: 'rgba(25,40,55,.3)', heat: 'rgba(70,130,180,.3)' }[CL.tool];
  c.globalCompositeOperation = 'source-atop'; const sg = c.createRadialGradient(x, y, brush * .7, x, y, brush * 1.8); sg.addColorStop(0, SC); sg.addColorStop(1, SC.replace(/[\d.]+\)$/, '0)')); c.fillStyle = sg; c.fillRect(x - brush * 2, y - brush * 2, brush * 4, brush * 4);
  c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; c.lineWidth = brush * 2;
  c.beginPath(); c.moveTo(CL.last ? CL.last.x : x, CL.last ? CL.last.y : y); c.lineTo(x, y); c.stroke(); CL.last = { x, y };
  c.globalCompositeOperation = 'source-over';
  const [ax, ay] = toApp(e.clientX, e.clientY), cg = $('#crewGuy'), cr = cg.getBoundingClientRect(), [cx0, cy0] = toApp(cr.left + cr.width * .5, cr.top + cr.height * .5);
  aimDeg = clamp(Math.atan2(ay - cy0, ax - cx0) * 180 / Math.PI * .45, -24, 10);
  cg.style.transform = `rotate(${aimDeg}deg)`; cg.classList.add('firing');
  const [gx, gy] = nozzle();
  vfxAim(gx, gy, ax, ay); if (CL.n % 3 === 0) spawn(ax, ay, right ? 3 : 1, CL.m.haz === 'goo' ? 'goo' : CL.m.haz === 'ice' ? 'ice' : 'spark');
  if (right && CL.n % 4 === 0) { vfxBurst(ax + R(-25, 25), ay + R(-15, 10), CL.tool === 'flame' ? 'ember' : 'steam', CL.tool === 'flame' ? 3 : 2); if (CL.tool !== 'flame' || CL.m.haz === 'goo') { noiseBurst(.12, R(4000, 7000), .05); if (CL.tool === 'flame') vfxBurst(ax, ay, 'steam', 1); } }
  if (++CL.n % 6 === 0) {
    const p = 1 - hazLeft() / CL.init, pct = Math.min(100, Math.round(p / .9 * 100));
    $('#clearFill').style.width = pct + '%'; $('#clearPct').textContent = pct + '%';
    if (!right && CL.n % 30 === 0) hint(`${TOOLS[CL.tool].name} barely works on ${HAZ[CL.m.haz].name.toLowerCase()}. Try the ${TOOLS[HAZ[CL.m.haz].tool].name}!`);
    if (CL.m.survivor && p > .5 && !CL.helped) { CL.helped = true; $('#helpBubble').classList.add('show'); sfx.alarm(); }
    if (p >= .9) finishClear();
  }
}
$('#clearStage').addEventListener('pointerdown', e => { CL.scrubbing = true; CL.last = null; try { $('#clearStage').setPointerCapture(e.pointerId); } catch (_) { } if (CL.tool && !CL.done) { const s = TOOL_FX[CL.tool].snd; loopOn(s[0], s[1], s[2]); vfxStart(CL.tool); } scrubHaz(e); });
$('#clearStage').addEventListener('pointermove', e => { if (CL.scrubbing) scrubHaz(e); });
['pointerup', 'pointercancel'].forEach(t => $('#clearStage').addEventListener(t, () => { CL.scrubbing = false; CL.last = null; loopOff(); vfxStop(); aimDeg = 0; $('#crewGuy').style.transform = ''; $('#crewGuy').classList.remove('firing'); }));
$('#clearBack').onclick = () => { if (CL.done) return; sfx.click(); loopOff(); vfxStop(); show('stationView'); renderStation(); unsay(); hint(''); };

async function finishClear() {
  if (CL.done) return; CL.done = true; CL.scrubbing = false; loopOff(); vfxStop();
  const cv = $('#clearCv'), box = $('#clearBox'), cg = $('#crewGuy'), m = CL.m, type = m.type;
  cg.classList.remove('firing'); cg.style.transform = ''; aimDeg = 0;
  const r = box.getBoundingClientRect(), [cx, cy] = toApp(r.left + r.width / 2, r.top + r.height / 2);
  // 1. what's left of the hazard bursts away
  cv.style.transition = 'transform .55s ease-out, opacity .55s, filter .55s'; cv.style.filter = 'brightness(2.4) blur(4px)'; cv.style.transform = 'scale(1.15)'; cv.style.opacity = 0;
  if (m.haz === 'fire') { for (let i = 0; i < 14; i++) vfxBurst(cx + R(-r.width * .4, r.width * .4), cy + R(-r.height * .3, r.height * .3), 'steam', 2); }
  else if (m.haz === 'ice') { spawn(cx, cy, 90, 'ice'); for (let i = 0; i < 8; i++) vfxBurst(cx + R(-120, 120), cy + R(-60, 60), 'steam', 1); }
  else { spawn(cx, cy, 80, 'goo'); for (let i = 0; i < 8; i++) vfxBurst(cx + R(-120, 120), cy + R(-60, 60), 'steam', 1); }
  vfxKick(); sfx.whoosh(); $('#clearFill').style.width = '100%'; $('#clearPct').textContent = '100%'; hint('');
  await wait(450);
  // 2. the room shines, pops, and the banner drops in
  box.classList.add('reveal'); sfx.unlock(); spawn(cx, cy, 70, 'gold'); flash('#ffffff');
  const u = $('#unlock'); u.querySelector('i').textContent = ROOMS[type].icon; u.querySelector('span').textContent = ROOMS[type].name.toUpperCase(); u.classList.add('show');
  cg.classList.add('cheer');
  const pa = RI(4, 8); gain('parts', pa, $('#hPa')); earn(10);
  await wait(1500);
  if (m.survivor) {
    $('#helpBubble').classList.remove('show');
    const nm = pick(NAMES), role = pick(CREW_ROLES);
    await say(`${nm}: You got me out! I'm a ${role.toLowerCase()}. Let me help around here.`, 2200);
    addCrew(nm, role);
  }
  S.slots[CL.i] = { kind: 'room', type, lvl: 1 }; repUp(.1); save();
  // 3. the finished room flies off to dock at the station
  u.classList.remove('show'); sfx.whoosh();
  await box.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.06)', offset: .25 }, { transform: 'translate(-50%,-140%) scale(.25)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.5,-.2,.7,1)' }).finished;
  cv.style.transition = ''; cv.style.opacity = 1; cv.style.transform = ''; cv.style.filter = ''; box.classList.remove('reveal'); cg.classList.remove('cheer'); unsay();
  show('stationView'); renderStation(CL.i);
  if (ROOMS[type].power && !poweredSet().has(CL.i)) toast('⚡ Not enough power for this room. Find or level a Reactor.', 2600);
}
