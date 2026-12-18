/* ===== more counter shops: Clinic (in the Medbay), Forge (in the Armory), Bounty Desk (at the hub) =====
   They reuse the Workshop scene: the shuttle lands, a customer walks in, you work on the counter mat, they pay. */
const COUNTERS = {
  workshop: { name: 'Workshop', icon: '🔧', room: 'workshop', need: 'Dock a Workshop' },
  clinic: { name: 'Clinic', icon: '🩺', room: 'medbay', need: 'Dock a Medbay' },
  forge: { name: 'Forge', icon: '🔨', room: 'armory', need: 'Dock an Armory' },
  bounty: { name: 'Bounty Desk', icon: '🎯', room: null, day: 3, need: 'Opens on Day 3' },
};
function counterOpen(k) { const c = COUNTERS[k]; return c.room ? hasRoom(c.room) : S.day >= c.day; }
function counterDone(k) { return k === 'workshop' ? !!S.shopDone : !!(S.cdone && S.cdone[k]); }
function countersLeft() { return Object.keys(COUNTERS).filter(k => counterOpen(k) && !counterDone(k)).length; }
function counterLvl(k) { const c = COUNTERS[k]; if (!c.room) return 1 + Math.floor(S.rep / 2); const m = S.slots.find(m => m && m.kind === 'room' && m.type === c.room); return m ? m.lvl : 1; }

function openCounters() {
  const p = $('#panel');
  p.innerHTML = `<h3>🛎 Counters</h3><p>Each counter serves customers once a day. Dock more rooms to open more counters.</p>
    <div class="cxlist">${Object.entries(COUNTERS).map(([k, c]) => { const op = counterOpen(k), dn = counterDone(k); return `<button data-k="${k}" class="${!op ? 'lock' : dn ? 'done' : 'go'}"><span class="ci">${c.icon}</span><b>${c.name}</b><i>${!op ? c.need : dn ? 'Closed till tomorrow' : 'Open now'}</i></button>`; }).join('')}</div>
    <div class="btns"><button class="ghost" id="pClose">Close</button></div>`;
  p.classList.add('show');
  $('#pClose').onclick = () => { sfx.click(); closePanel(); };
  p.querySelectorAll('.cxlist button').forEach(b => b.onclick = () => {
    const k = b.dataset.k;
    if (!counterOpen(k)) return deny(b, COUNTERS[k].need);
    if (counterDone(k)) return deny(b, 'This counter reopens tomorrow');
    sfx.click(); closePanel(); k === 'workshop' ? openShop() : openCounter(k);
  });
}

/* ---------- the shared counter loop ---------- */
let CX = null; // { kind, jobs, i, earn }
let cxPick = null;
async function openCounter(kind) {
  if (!counterOpen(kind)) { toast(COUNTERS[kind].need); return; }
  if (counterDone(kind)) { toast('This counter reopens tomorrow.'); sfx.bad(); return; }
  closePanel(); show('shopView'); layoutScene(); hint(''); unsay(); restHands();
  app.dataset.counter = kind; mode = 'counter';
  const n = 2 + Math.floor(counterLvl(kind) / 2) + (S.up.beacon ? 1 : 0), jobs = [];
  let last = null;
  for (let i = 0; i < n; i++) { const j = CXJOB[kind](last); last = j.cid; jobs.push(j); }
  CX = { kind, jobs, i: 0 }; shopEarn = 0;
  cxBar(kind);
  await dayCard(COUNTERS[kind].name.toUpperCase(), 'COUNTER OPEN');
  while (CX.i < CX.jobs.length) {
    job = CX.jobs[CX.i++]; cxChips();
    setCust(face(job.cid, 'normal'));
    hint('Incoming shuttle…'); await shuttleLand(); hint(''); await walkIn();
    await CXRUN[kind]();
    await cxLeave();
  }
  S.cdone = S.cdone || {}; S.cdone[kind] = true; save();
  hint(''); unsay(); $('#chips').innerHTML = '';
  await choose(`<div class="big">${COUNTERS[kind].name.toUpperCase()} CLOSED</div><div class="row">Earned here today: ${shopEarn}¢ · ★ ${S.rep.toFixed(1)}</div>`, [{ icon: 'door', t: 'Back to Station', s: '' }]);
  cxEnd(); show('stationView'); renderStation();
}
function cxEnd() { CX = null; job = null; mode = 'idle'; delete app.dataset.counter; $('#tools').classList.remove('cxbar', 'hide'); setCleanBar(false); setTools(false); $$('.cx-ov').forEach(e => e.remove()); }
async function cxLeave() {
  setTools(false); hint(''); unsay();
  const ov = $('.cx-ov'); if (ov) { ov.classList.add('gone'); sfx.whoosh(); }
  const sh = job && job.ship; await walkOut();
  $$('.cx-ov').forEach(e => e.remove()); app.classList.remove('quar'); shuttleOff(sh); job = null; await wait(600);
}

/* tool bar for a counter: tap the glowing tool to run its minigame */
const CXTOOLS = {
  scan: { n: 'Scan', svg: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12h18M12 10v4"/></svg>' },
  germ: { n: 'Disinfect', svg: '<svg viewBox="0 0 24 24"><rect x="7" y="9" width="8" height="12" rx="2"/><path d="M9 9V6h4v3M16 5l3-2M17 8h3"/></svg>' },
  stitch: { n: 'Stitch', svg: '<svg viewBox="0 0 24 24"><path d="M4 20L20 4M7 13l4 4M10 10l4 4M13 7l4 4"/></svg>' },
  wrap: { n: 'Bandage', svg: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="8" rx="4"/><path d="M10 8v8M14 8v8"/></svg>' },
  inject: { n: 'Inject', svg: '<svg viewBox="0 0 24 24"><path d="M18 2l4 4M20 4l-9 9M13 7l4 4M15 5l-9 9-3 1 1-3 9-9M4 20l-2 2"/></svg>' },
  heat: { n: 'Heat', svg: '<svg viewBox="0 0 24 24"><path d="M12 3c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 2-5 0 2 1 3 2 3 0-3 0-5 1-8z"/></svg>' },
  hammer: { n: 'Hammer', svg: '<svg viewBox="0 0 24 24"><path d="M14 4l6 6-3 3-6-6zM11 7l-8 8 3 3 8-8"/></svg>' },
  quench: { n: 'Quench', svg: '<svg viewBox="0 0 24 24"><path d="M4 10h16v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM8 6c0-2 2-2 2-4M12 6c0-2 2-2 2-4M16 6c0-2 2-2 2-4"/></svg>' },
};
const CXSET = { clinic: ['scan', 'germ', 'stitch', 'wrap', 'inject'], forge: ['heat', 'hammer', 'quench'], bounty: [] };
function cxBar(kind) {
  const t = $('#tools'); t.classList.remove('cleanbar'); t.classList.add('cxbar'); t.classList.toggle('hide', !CXSET[kind].length);
  t.innerHTML = CXSET[kind].map(k => `<button class="tool off" data-t="cx-${k}">${CXTOOLS[k].svg}${CXTOOLS[k].n}</button>`).join('');
}
function cxTools(on) {
  $$('#tools .tool').forEach(b => { const k = b.dataset.t.slice(3); b.classList.toggle('off', !on); b.classList.toggle('need', !!(on && job && job.steps && job.steps.includes(k) && !job.done[k] && cxNext() === k)); b.classList.toggle('done', !!(job && job.done && job.done[k])); });
}
function cxNext() { return job.steps.find(s => !job.done[s]); }
function cxChips() {
  const c = $('#chips'); let h = `<span class="chip q">Customer ${CX.i}/${CX.jobs.length}</span>`;
  if (job && job.steps) h += job.steps.map(s => `<span class="chip ${job.done[s] ? 'done' : ''}">${job.done[s] ? '✓ ' : ''}${CXTOOLS[s].n}</span>`).join('');
  if (job && job.canScan) h += job.scanned ? `<span class="chip ${job.contagious ? 'warn' : 'done'}">${job.contagious ? '⚠ Contagious' : '✓ Scanned'}</span>` : `<span class="chip opt">Scan?</span>`;
  if (job && job.q !== undefined && CX.kind === 'forge') h += `<span class="chip">${'★'.repeat(job.q)}${'☆'.repeat(3 - job.q)}</span>`;
  c.innerHTML = h;
}
$('#tools').addEventListener('click', e => {
  const b = e.target.closest('.tool'); if (!b || !CX || !b.dataset.t.startsWith('cx-') || !cxPick) return;
  const k = b.dataset.t.slice(3);
  if (k === 'scan') { if (!job.canScan) return; if (job.scanned) { hint('Already scanned.'); return; } }
  else if (!job.steps.includes(k)) { sfx.bad(); hint("This one doesn't need that."); return; }
  else if (job.done[k]) { hint('Already done.'); return; }
  else if (cxNext() !== k) { sfx.bad(); hint(`Not yet. ${CXTOOLS[cxNext()].n} first.`); return; }
  sfx.click(); const r = cxPick; cxPick = null; r(k);
});
const cxWaitTool = () => new Promise(r => { cxPick = r; cxTools(true); });
async function cxWork(run) {
  // let the player pick tools until every step is done; scan is optional
  while (job.steps.some(s => !job.done[s])) {
    hint(job.canScan && !job.scanned ? 'Pick a tool up top (Scan first is safer)' : `Pick ${CXTOOLS[cxNext()].n} up top`);
    const k = await cxWaitTool(); cxTools(false); hint('');
    await run(k);
    if (k !== 'scan') job.done[k] = true;
    cxChips(); sfx.ok();
  }
  cxTools(false);
}
function cxOverlay(html, cls = '') { $$('.cx-ov').forEach(e => e.remove()); const o = document.createElement('div'); o.className = 'cx-ov ' + cls; o.innerHTML = html; ibox.appendChild(o); requestAnimationFrame(() => o.classList.add('in')); sfx.pop(); return o; }
const cxCenter = el => { const r = el.getBoundingClientRect(), A = app.getBoundingClientRect(); return [r.left - A.left + r.width / 2, r.top - A.top + r.height / 2]; };
function cxPay(base) { let p = Math.round(base * (1 + S.rep * .08) * (S.up.beacon ? 1.25 : 1)); if (hasRole('Scout')) p += 10; return p; }
async function cxPoorOrPay(pay, itemName) {
  if (job.poor) {
    await say(`${job.name}: I... don't have much. How can I repay you?`, 1500);
    const c = await choose('How can I repay you?', [{ icon: 'heart', t: 'Free Assistance', s: '+ reputation' }, { icon: 'coins', t: 'Take Payment', s: `+${Math.round(pay * .6)}¢` }]);
    if (c === 0) { repUp(.5); S.karma.push({ day: S.day + 2, cid: job.cid, name: job.name, item: itemName }); setMood('happy'); await say(`${job.name}: Really?! I won't forget this.`, 1700); }
    else { repUp(-.2); await say(`${job.name}: ...here. That's everything I had.`, 1400); await dropLoot(Math.round(pay * .6), 0); }
  } else { setMood('happy'); await say(`${job.name}: ${pick(THANKS)}`, 1300); repUp(.15); await dropLoot(pay, Math.random() < .12 ? 1 : 0); }
}
function pickCast(last, avoid) { let c; do { c = pick(CAST); } while (c.id === last || c.id === avoid); return c; }

/* =====================================================================
   CLINIC: patients with cuts, burns, fevers and sprains
   ===================================================================== */
const AILMENTS = {
  cut: { name: 'Deep cut', item: 'cut arm', steps: ['germ', 'stitch'], base: 45, lines: ['Sliced my arm on a hull panel. It won\'t stop bleeding.', 'Cargo strap snapped and caught my arm. Ow.'] },
  burn: { name: 'Plasma burn', item: 'burned arm', steps: ['germ', 'wrap'], base: 40, lines: ['Touched a reactor pipe. Bad idea.', 'My stove exploded. My arm is so hot!'] },
  fever: { name: 'Fever', item: 'fever', steps: ['inject'], base: 35, lines: ['I feel awful. Hot, then cold, then hot again.', 'Everything is spinning. I think I\'m sick.'] },
  sprain: { name: 'Sprained wrist', item: 'sprained wrist', steps: ['wrap', 'inject'], base: 40, lines: ['Fell off a ladder in zero-g. Wrist went crunch.', 'Arm-wrestled a cargo bot. Lost.'] },
};
const CXJOB = {
  clinic(last) { const a = pick(Object.keys(AILMENTS)), c = pickCast(last); return { a, cid: c.id, name: c.name, steps: [...AILMENTS[a].steps], done: {}, canScan: true, scanned: false, contagious: (a === 'fever' || a === 'cut') && Math.random() < .4, poor: Math.random() < .25 }; },
  forge(last) { const it = pick(Object.keys(FORGE_ITEMS)), c = pickCast(last); return { it, cid: c.id, name: c.name, steps: ['heat', 'hammer', 'quench'], done: {}, q: 3, poor: Math.random() < .2 }; },
  bounty(last) { const h = pickCast(last), o = pickCast(h.id, last); return { cid: h.id, name: h.name, outlaw: o, fake: Math.random() < .4, bribe: Math.random() < .25 }; },
};
function limbSVG(a) {
  const skin = '#f2c6a0', sh = '#d79c74';
  const wound = a === 'cut' ? `<path class="wound" d="M120 150 Q170 138 215 152 T300 146" stroke="#c0182b" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M120 150 Q170 138 215 152 T300 146" stroke="#ff6070" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>`
    : a === 'burn' ? `<ellipse class="wound" cx="210" cy="150" rx="70" ry="30" fill="#e8574a" opacity=".75"/><ellipse cx="200" cy="146" rx="40" ry="16" fill="#ff8b6b" opacity=".8"/><circle cx="240" cy="158" r="6" fill="#ffd0b8"/><circle cx="178" cy="140" r="4" fill="#ffd0b8"/>`
      : a === 'sprain' ? `<ellipse class="wound" cx="320" cy="150" rx="34" ry="36" fill="#9a6fd0" opacity=".45"/>`
        : `<path d="M140 150 Q220 140 300 152" stroke="#6d8fd8" stroke-width="4" fill="none" opacity=".6"/>`;
  return `<svg class="limb" viewBox="0 0 400 300"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skin}"/><stop offset="1" stop-color="${sh}"/></linearGradient></defs>
    <rect x="20" y="108" width="80" height="84" rx="10" fill="#e9eff7" stroke="#24304a" stroke-width="3"/><rect x="24" y="112" width="72" height="16" fill="#ff8a3d"/>
    <path d="M96 116 L320 120 Q350 112 370 128 Q392 150 370 174 Q350 190 320 182 L96 186 Z" fill="url(#lg)" stroke="#8a5a3c" stroke-width="3"/>
    <path d="M352 126 Q384 116 392 132 M356 176 Q386 186 392 168" stroke="#8a5a3c" stroke-width="3" fill="none"/>
    ${wound}<g class="marks"></g></svg>${a === 'fever' ? '<div class="thermo"><i></i><b>39.8°</b></div>' : ''}`;
}
const CXRUN = {};
CXRUN.clinic = async function () {
  const A = AILMENTS[job.a];
  await say(`${job.name}: ${pick(A.lines)}`, 1700);
  const ov = cxOverlay(limbSVG(job.a), 'clinic'); cxChips();
  await cxWork(async k => {
    if (k === 'scan') { await holdScan(); restHands(); job.scanned = true; cxChips(); if (job.contagious) await clinicContagious(); else { hint(`✓ ${A.name}. Nothing contagious.`); sfx.ok(); await wait(700); } }
    else if (k === 'germ') await doGerms(ov);
    else if (k === 'stitch') await doStitch(ov);
    else if (k === 'wrap') await doWrap(ov);
    else if (k === 'inject') await doInject(ov);
  });
  ov.classList.add('healed'); sfx.tada(); const [cx, cy] = cxCenter(ov); spawn(cx, cy, 30, 'ice');
  await wait(500);
  let pay = cxPay(A.base) * (job.quarantine ? 1 : job.treatHere ? 1.5 : 1);
  if (job.quarantine) pay = Math.max(5, Math.round(pay) - 10);
  await cxPoorOrPay(Math.round(pay), A.item);
  if (job.contagious && !job.quarantine && Math.random() < (job.scanned ? .35 : .55)) {
    S.morale = clamp(S.morale - 10, 0, 100); hud(); sfx.bad(); toast(`Your crew caught ${job.name}'s spore fever. Morale −10.${job.scanned ? '' : ' (A scan would have warned you.)'}`, 2800);
  }
};
async function clinicContagious() {
  sfx.alarm(); shake(); setMood('shocked');
  await say(`${job.name}: Is... is it bad?`, 1200);
  const c = await choose('Spore fever. It spreads to anyone nearby.', [{ icon: 'shield', t: 'Quarantine Pod', s: '−10¢ · safe' }, { icon: 'coins', t: 'Treat at Counter', s: '+50% pay · crew may catch it', warn: true }]);
  if (c === 0) { job.quarantine = true; repUp(.3); hint('Patient moved to the quarantine pod. Treat them through the glass.'); app.classList.add('quar'); }
  else job.treatHere = true;
  setMood('normal'); await wait(600);
}
function doGerms(ov) {
  return new Promise(res => {
    const box = ov.getBoundingClientRect(), n = hasRole('Medic') ? 4 : 6, germs = [];
    for (let i = 0; i < n; i++) {
      const g = document.createElement('i'); g.className = 'germ'; const st = { x: R(.25, .78), y: R(.38, .62), vx: R(-.004, .004), vy: R(-.003, .003), el: g };
      g.style.setProperty('--h', RI(70, 130)); ov.appendChild(g); germs.push(st);
    }
    hint('Tap the germs to zap them'); let left = n, raf;
    const tick = () => {
      for (const s of germs) { if (s.dead) continue; s.x += s.vx; s.y += s.vy; if (s.x < .22 || s.x > .82) s.vx *= -1; if (s.y < .36 || s.y > .64) s.vy *= -1; if (Math.random() < .02) { s.vx = R(-.005, .005); s.vy = R(-.004, .004); } s.el.style.left = s.x * 100 + '%'; s.el.style.top = s.y * 100 + '%'; }
      raf = requestAnimationFrame(tick);
    }; tick();
    const hit = e => {
      reachHand(e.clientX, e.clientY);
      for (const s of germs) { if (s.dead) continue; const r = s.el.getBoundingClientRect(); if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < Math.max(30, r.width)) {
        s.dead = true; left--; sfx.splat(); s.el.classList.add('pop'); const [x, y] = cxCenter(s.el); spawn(x, y, 10, 'goo'); setTimeout(() => s.el.remove(), 300);
        if (!left) { cancelAnimationFrame(raf); ov.removeEventListener('pointerdown', hit); ov.removeEventListener('pointermove', mv); restHands(); setTimeout(res, 300); }
      } }
    };
    const mv = e => { if (e.buttons) hit(e); };
    ov.addEventListener('pointerdown', hit); ov.addEventListener('pointermove', mv);
  });
}
function doStitch(ov) {
  return new Promise(res => {
    const pts = [[30, 51], [41.5, 47.5], [53.5, 50.5], [64.5, 49.5], [75, 48.5]], dots = [];
    pts.forEach((p, i) => { const d = document.createElement('b'); d.className = 'sdot'; d.textContent = i + 1; d.style.left = p[0] + '%'; d.style.top = p[1] + '%'; ov.appendChild(d); dots.push(d); });
    dots[0].classList.add('next'); hint('Drag through the dots in order to stitch'); let k = 0;
    const marks = ov.querySelector('.marks');
    const go = e => {
      if (e.type === 'pointermove' && !e.buttons) return; const d = dots[k]; if (!d) return; const r = d.getBoundingClientRect();
      if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < 34) {
        reachHand(e.clientX, e.clientY); d.classList.remove('next'); d.classList.add('ok'); sfx.screw();
        const [x, y] = [pts[k][0] * 4, pts[k][1] * 3];
        marks.insertAdjacentHTML('beforeend', `<path d="M${x - 9} ${y - 14} L${x + 9} ${y + 14} M${x + 9} ${y - 14} L${x - 9} ${y + 14}" stroke="#1d2b44" stroke-width="4" stroke-linecap="round"/>`);
        if (k > 0) { const [px, py] = [pts[k - 1][0] * 4, pts[k - 1][1] * 3]; marks.insertAdjacentHTML('beforeend', `<path d="M${px} ${py} L${x} ${y}" stroke="#1d2b44" stroke-width="2" stroke-dasharray="4 4"/>`); }
        k++; if (dots[k]) dots[k].classList.add('next');
        else { ov.removeEventListener('pointerdown', go); ov.removeEventListener('pointermove', go); dots.forEach(d => d.remove()); ov.querySelector('.wound') && ov.querySelector('.wound').setAttribute('stroke', '#8a3a3a'); restHands(); setTimeout(res, 250); }
      }
    };
    ov.addEventListener('pointerdown', go); ov.addEventListener('pointermove', go);
  });
}
function doWrap(ov) {
  return new Promise(res => {
    const need = 5; let wraps = 0, dir = 0, x0 = null, span = 0;
    const meter = document.createElement('div'); meter.className = 'cxmeter'; meter.innerHTML = '<i></i>'; ov.appendChild(meter);
    hint('Swipe left and right across the arm to wrap it');
    const marks = ov.querySelector('.marks'), cx = job.a === 'sprain' ? 320 : 210;
    const mv = e => {
      if (!e.buttons && e.pointerType !== 'touch') return; reachHand(e.clientX, e.clientY);
      const r = ov.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      if (x0 === null) { x0 = x; return; }
      const d = Math.sign(x - x0); if (d && d !== dir) { if (span > .25) addWrap(); dir = d; span = 0; } span += Math.abs(x - x0); x0 = x;
    };
    const addWrap = () => {
      wraps++; noiseBurst(.12, 2500, .08);
      const o = (wraps - 3) * 16; marks.insertAdjacentHTML('beforeend', `<rect x="${cx - 26 + o}" y="114" width="28" height="74" rx="6" fill="#f7f7f2" stroke="#c9c9bf" stroke-width="2" transform="rotate(${wraps % 2 ? 10 : -10} ${cx + o} 150)"/>`);
      meter.querySelector('i').style.width = (wraps / need * 100) + '%';
      if (wraps >= need) { ov.removeEventListener('pointermove', mv); ov.removeEventListener('pointerdown', dn); meter.remove(); restHands(); setTimeout(res, 250); }
    };
    const dn = e => { x0 = null; try { ov.setPointerCapture(e.pointerId); } catch (_) { } };
    ov.addEventListener('pointerdown', dn); ov.addEventListener('pointermove', mv);
  });
}
function doInject(ov) {
  return new Promise(res => {
    const sy = document.createElement('div'); sy.className = 'syringe'; sy.innerHTML = '<div class="gauge"><u></u><i></i></div><div class="barrel"><i></i></div><b class="needle"></b>'; ov.appendChild(sy);
    hint('Hold to push the dose. Let go in the green zone.'); let t0 = 0, raf = 0, p = 0;
    const T = 1500, fill = sy.querySelector('.barrel i'), gi = sy.querySelector('.gauge i');
    const tick = () => { p = (performance.now() - t0) / T; fill.style.height = Math.min(100, p * 100) + '%'; gi.style.width = Math.min(100, p * 100) + '%'; if (p > 1.05) { up(true); return; } raf = requestAnimationFrame(tick); };
    const dn = e => { try { sy.setPointerCapture(e.pointerId); } catch (_) { } t0 = performance.now(); reachHand(e.clientX, e.clientY); loopOn(900, .03, 'lowpass'); tick(); };
    const up = (over) => {
      if (!t0) return; cancelAnimationFrame(raf); loopOff(); restHands(); t0 = 0;
      if (!over && p >= .7 && p <= .9) { sfx.ok(); sy.classList.add('done'); sy.removeEventListener('pointerdown', dn); const th = ov.querySelector('.thermo b'); if (th) th.textContent = '36.9°'; ov.classList.add('cool'); setTimeout(() => { sy.remove(); res(); }, 450); return; }
      sfx.bad(); hint(p > .9 ? 'Too much! Try again, gently.' : 'Not enough. Hold a bit longer.'); if (p > .9) { S.rep = clampRep(S.rep - .05); hud(); }
      fill.style.height = '0%'; gi.style.width = '0%';
    };
    sy.addEventListener('pointerdown', dn); sy.addEventListener('pointerup', () => up(false)); sy.addEventListener('pointercancel', () => up(false));
  });
}

/* =====================================================================
   FORGE: heat, hammer and quench tools and blades back into shape
   ===================================================================== */
const FORGE_ITEMS = {
  blade: { name: 'Cutter blade', base: 55, lines: ['My cutter blade is bent like a noodle.', 'Chipped my blade on an asteroid. Can you reforge it?'],
    svg: '<path d="M60 160 L300 132 Q350 130 372 150 Q350 168 300 168 Z" class="metal"/><rect x="20" y="146" width="48" height="22" rx="6" fill="#4a3426" stroke="#24304a" stroke-width="3"/>' },
  plate: { name: 'Hull plate', base: 45, lines: ['Meteor dented my hull plate. Flatten it?', 'This plate got crushed in the docking clamp.'],
    svg: '<path d="M70 90 L330 96 L322 210 L78 204 Z" class="metal"/><circle cx="92" cy="110" r="6" fill="#24304a"/><circle cx="308" cy="114" r="6" fill="#24304a"/><circle cx="96" cy="188" r="6" fill="#24304a"/><circle cx="304" cy="192" r="6" fill="#24304a"/>' },
  wrench: { name: 'Big wrench', base: 40, lines: ['My wrench snapped in half. Weld and reforge?', 'Wrench got bent prying a stuck airlock.'],
    svg: '<path d="M80 160 L290 146 L292 166 L82 180 Z" class="metal"/><path d="M286 126 Q330 116 352 140 L330 146 L326 162 L350 168 Q330 194 288 184 Z" class="metal"/>' },
  drill: { name: 'Drill bit', base: 50, lines: ['My mining drill bit went blunt.', 'Drill bit cracked on a hard rock.'],
    svg: '<path d="M60 136 L120 136 L120 166 L60 166 Z" fill="#555c68" stroke="#24304a" stroke-width="3"/><path d="M118 130 L320 142 L370 151 L320 160 L118 172 Z" class="metal"/><path d="M150 132 L170 170 M200 135 L220 168 M250 138 L268 164 M296 141 L310 160" stroke="#24304a" stroke-width="3"/>' },
};
CXRUN.forge = async function () {
  const F = FORGE_ITEMS[job.it];
  await say(`${job.name}: ${pick(F.lines)}`, 1700);
  const ov = cxOverlay(`<svg class="forged" viewBox="0 0 400 300">${F.svg}</svg><div class="glowfx"></div>`, 'forge'); cxChips();
  if (Math.random() < .35 && S.parts >= 4) {
    const c = await choose('Use the rare ark alloy? It makes anything better.', [{ icon: 'bolt', t: 'Ark Alloy', s: '−4⚙ · +1 star' }, { icon: 'wrench', t: 'Standard Steel', s: '' }]);
    if (c === 0) { S.parts -= 4; hud(); job.alloy = true; ov.classList.add('alloy'); }
  }
  await cxWork(async k => { if (k === 'heat') await doHeat(ov); else if (k === 'hammer') await doHammer(ov); else await doQuench(ov); });
  const stars = Math.min(3, job.q + (job.alloy ? 1 : 0));
  ov.classList.add('shine'); sfx.tada(); const [cx, cy] = cxCenter(ov); spawn(cx, cy, 30, 'gold');
  hint(stars >= 3 ? '★★★ Masterwork!' : stars === 2 ? '★★ Good work' : '★ It works... mostly'); await wait(900);
  let pay = cxPay(F.base) * (.4 + stars * .2);
  if (Math.random() < .3) {
    setMood('normal'); await say(`${job.name}: Actually... could you sharpen it into a weapon? For "protection".`, 1900);
    const c = await choose('Turn it into a weapon?', [{ icon: 'fight', t: 'Forge a Weapon', s: '+60% pay · raiders notice', warn: true }, { icon: 'shield', t: 'Tools Only', s: '+ reputation' }]);
    if (c === 0) { pay *= 1.6; S.heat += 1; } else { repUp(.3); await say(`${job.name}: Fair enough. Rules are rules.`, 1300); }
  }
  if (stars <= 1) repUp(-.1);
  await cxPoorOrPay(Math.round(pay), F.name);
};
function forgeGauge(ov, label) { const g = document.createElement('div'); g.className = 'fgauge'; g.innerHTML = `<span>${label}</span><div class="tr"><u></u><i></i></div>`; ov.appendChild(g); return g; }
function doHeat(ov) {
  return new Promise(res => {
    const g = forgeGauge(ov, 'HEAT'), bar = g.querySelector('i'), glow = ov.querySelector('.glowfx'); let t0 = 0, p = 0, raf = 0;
    hint('Hold to heat it. Let go in the gold zone.'); const T = 1900;
    const paint = () => { bar.style.width = Math.min(100, p * 100) + '%'; glow.style.opacity = Math.min(1, p * 1.1); ov.style.setProperty('--heat', Math.min(1, p)); };
    const tick = () => { p = (performance.now() - t0) / T; paint(); if (Math.random() < .3) { const [x, y] = cxCenter(ov); spawn(x + R(-60, 60), y + R(-10, 10), 1, 'fire'); } if (p > 1.02) { up(true); return; } raf = requestAnimationFrame(tick); };
    const dn = e => { try { ov.setPointerCapture(e.pointerId); } catch (_) { } t0 = performance.now(); reachHand(e.clientX, e.clientY); loopOn(260, .1, 'lowpass'); tick(); };
    const up = over => {
      if (!t0) return; cancelAnimationFrame(raf); loopOff(); restHands(); t0 = 0;
      if (!over && p >= .72 && p <= .9) { sfx.ok(); ov.removeEventListener('pointerdown', dn); g.remove(); ov.classList.add('hot'); setTimeout(res, 250); return; }
      if (p > .9) { job.q = Math.max(1, job.q - 1); cxChips(); sfx.bad(); shake(); hint('Overheated! It cracked a little. Let it cool and try again.'); }
      else { sfx.bad(); hint('Not hot enough. Hold longer.'); }
      p = 0; paint();
    };
    ov.addEventListener('pointerdown', dn); ov.addEventListener('pointerup', () => up(false)); ov.addEventListener('pointercancel', () => up(false));
  });
}
function doHammer(ov) {
  return new Promise(res => {
    const g = forgeGauge(ov, 'HAMMER'); g.classList.add('swing'); const mk = g.querySelector('i');
    let hits = 0, tries = 0, t0 = performance.now(), raf = 0, x = 0;
    const need = 3, speed = 1.1 + S.day * .02;
    hint('Tap when the marker is in the gold zone (3 hits)');
    const tick = () => { x = (Math.sin((performance.now() - t0) / 1000 * Math.PI * speed) + 1) / 2; mk.style.left = x * 100 + '%'; raf = requestAnimationFrame(tick); }; tick();
    const dn = e => {
      reachHand(e.clientX, e.clientY); tries++;
      const [cx, cy] = cxCenter(ov), good = Math.abs(x - .5) < .1;
      ov.querySelector('.forged').animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.04,.9)' }, { transform: 'scale(1,1)' }], { duration: 180 });
      sfx.clank(); spawn(cx + R(-40, 40), cy, good ? 18 : 6, 'spark');
      if (good) { hits++; hint(`Clang! ${hits}/${need}`); g.querySelector('span').textContent = `HAMMER ${hits}/${need}`; }
      else { hint('Off the mark. That leaves a dent.'); if (tries - hits === 2 || tries - hits === 4) { job.q = Math.max(1, job.q - 1); cxChips(); } }
      setTimeout(restHands, 120);
      if (hits >= need) { cancelAnimationFrame(raf); ov.removeEventListener('pointerdown', dn); g.remove(); setTimeout(res, 300); }
    };
    ov.addEventListener('pointerdown', dn);
  });
}
function doQuench(ov) {
  return new Promise(res => {
    const tank = document.createElement('div'); tank.className = 'tank'; tank.innerHTML = '<i></i><span>WATER</span>'; ov.appendChild(tank);
    hint('Drag the hot metal down into the water'); let y0 = null; const it = ov.querySelector('.forged');
    const dn = e => { y0 = e.clientY; try { ov.setPointerCapture(e.pointerId); } catch (_) { } reachHand(e.clientX, e.clientY); };
    const mv = e => {
      if (y0 === null) return; const dy = Math.max(0, e.clientY - y0), h = ov.getBoundingClientRect().height;
      it.style.transform = `translateY(${Math.min(dy, h * .45)}px)`;
      if (dy > h * .35) {
        y0 = null; ov.removeEventListener('pointerdown', dn); ov.removeEventListener('pointermove', mv);
        const [cx, cy] = cxCenter(tank); vfxBurst(cx, cy - 10, 'steam', 10); vfxBurst(cx, cy, 'splash', 8); noiseBurst(.9, 3000, .12); spawn(cx, cy, 20, 'water');
        ov.classList.remove('hot'); ov.style.setProperty('--heat', 0); ov.querySelector('.glowfx').style.opacity = 0;
        setTimeout(() => { it.style.transition = 'transform .35s'; it.style.transform = ''; tank.remove(); restHands(); setTimeout(() => { it.style.transition = ''; res(); }, 380); }, 500);
      }
    };
    const up = () => { if (y0 !== null) { y0 = null; it.style.transform = ''; restHands(); } };
    ov.addEventListener('pointerdown', dn); ov.addEventListener('pointermove', mv); ov.addEventListener('pointerup', up);
  });
}

/* =====================================================================
   BOUNTY DESK: hunters bring in outlaws. Check the claim against the poster.
   ===================================================================== */
const MARKS = ['Scar over left eye', 'Cyber-arm (right)', 'Star tattoo on neck', 'Gold tooth', 'Burn mark on cheek', 'Missing left ear tip'];
const SECTORS = ['Rust Belt', 'Glass Moon', 'Dock 9', 'Ice Rings', 'Old Mines', 'Nebula Gate'];
CXRUN.bounty = async function () {
  const o = job.outlaw, id = `${pick(['KX', 'VR', 'ZT', 'QM', 'HB'])}-${RI(1000, 9999)}`, reward = RI(4, 9) * 10;
  const real = { Name: o.name + ' ' + pick(['Vex', 'Rook', 'Slade', 'Moss', 'Crane', 'Rusk']), ID: id, Mark: pick(MARKS), Sector: pick(SECTORS) };
  const claim = { ...real }; let bad = null;
  if (job.fake) {
    bad = pick(Object.keys(real));
    if (bad === 'ID') { const d = id.split(''); const i = RI(3, 6); d[i] = String((+d[i] + RI(1, 8)) % 10); claim.ID = d.join(''); }
    else if (bad === 'Mark') claim.Mark = pick(MARKS.filter(m => m !== real.Mark));
    else if (bad === 'Sector') claim.Sector = pick(SECTORS.filter(s => s !== real.Sector));
    else claim.Name = o.name + ' ' + pick(['Vax', 'Roak', 'Slaid', 'Mos', 'Crain', 'Rusck'].filter(n => !real.Name.endsWith(n)));
  }
  await say(`${job.name}: Got one. ${real.Name.split(' ')[0]} is in my brig. Pay up.`, 1800);
  if (job.bribe) {
    await say(`${job.name}: Tell you what. 30¢ for you if we skip the paperwork.`, 1700);
    const c = await choose('The hunter offers a bribe to skip the check.', [{ icon: 'coins', t: 'Take the Bribe', s: '+30¢ · risky', warn: true }, { icon: 'shield', t: 'Check It Properly', s: '' }]);
    if (c === 0) {
      earn(30); shopEarn += 30; S.heat += 1;
      if (job.fake) { await wait(300); sfx.alarm(); toast(`The claim was fake. The law office fined you ${reward}¢.`, 2600); earn(-reward); shopEarn -= reward; repUp(-.4); }
      else { setMood('happy'); await say(`${job.name}: Pleasure doing business.`, 1200); }
      return;
    }
    await say(`${job.name}: Tch. Fine.`, 900);
  }
  const ov = cxOverlay(`<div class="poster"><h4>WANTED</h4><img src="${face(o.id, 'normal')}" alt=""><dl>${Object.entries(real).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><em>${reward}¢</em></div>
    <div class="claim"><h4>CAPTURE CLAIM</h4><p class="by">Hunter: ${job.name}</p><div class="fields">${Object.entries(claim).map(([k, v]) => `<button data-k="${k}"><small>${k}</small>${v}</button>`).join('')}</div></div>
    <div class="verdict"><button class="pay">Pay Bounty</button><button class="flag">Flag Fake</button></div>`, 'bounty');
  hint('Spot a mismatch? Tap it, then Flag Fake.');
  let flagged = null;
  ov.querySelectorAll('.fields button').forEach(b => b.onclick = () => { sfx.click(); ov.querySelectorAll('.fields button').forEach(x => x !== b && x.classList.remove('bad')); b.classList.toggle('bad'); flagged = b.classList.contains('bad') ? b.dataset.k : null; });
  const v = await new Promise(r => {
    ov.querySelector('.pay').onclick = () => r('pay');
    ov.querySelector('.flag').onclick = e => { if (!flagged) { deny(e.target, 'Tap the line that doesn\'t match first'); return; } r('flag'); };
  });
  ov.querySelector('.verdict').remove(); hint('');
  if (v === 'pay' && !job.fake) {
    sfx.ok(); setMood('happy'); await say(`${job.name}: Clean and simple. Here's the station's cut.`, 1500);
    repUp(.2); await dropLoot(Math.round(reward * .4 + cxPay(10)), 0);
  } else if (v === 'flag' && job.fake && flagged === bad) {
    ov.querySelector(`.fields button[data-k="${bad}"]`).classList.add('caught'); sfx.alarm(); shake(); setMood('shocked');
    await say(`${job.name}: That's... a typo! Honest!`, 1400);
    hint(`Forgery caught. The law office pays you ${reward}¢.`); repUp(.4); await dropLoot(reward, Math.random() < .3 ? 1 : 0);
  } else if (v === 'pay' && job.fake) {
    sfx.bad(); shake(); toast(`That claim was forged (${bad} didn't match). The law office won't refund you. −${reward}¢`, 3000);
    earn(-reward); shopEarn -= reward; repUp(-.3); ov.querySelector(`.fields button[data-k="${bad}"]`).classList.add('caught'); await wait(1600);
  } else {
    sfx.bad(); setMood('shocked'); await say(job.fake ? `${job.name}: Wrong line, genius. Your loss.` : `${job.name}: Fake?! That claim is real. I'm telling every hunter in the sector.`, 2000);
    repUp(-.4); if (job.fake) ov.querySelector(`.fields button[data-k="${bad}"]`).classList.add('caught'); await wait(900);
  }
};
