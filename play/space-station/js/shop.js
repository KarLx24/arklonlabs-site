/* ===== the Workshop counter (the original ad scene, now a room in the station) ===== */
const CAST = [{ id: 'c1', name: 'Lumi' }, { id: 'c2', name: 'Kai' }, { id: 'c3', name: 'Sela' }, { id: 'c4', name: 'Orin' }, { id: 'c5', name: 'Pip' }, { id: 'c6', name: 'Dax' }];
const face = (id, m) => `art/${id}${m === 'shocked' ? '_shock' : m === 'happy' ? '_happy' : ''}.webp`;
const ITEMS = {
  pad: { name: 'Datapad', tasks: ['fix'], base: 40, stolen: 1, lines: ["My datapad won't turn on...", "Screen went black mid-call. Help?", "Dropped my datapad. Now it's dead."] },
  vac: { name: 'Robo-vac', tasks: ['clean', 'fix'], base: 55, lines: ["My robo-vac ate something weird.", "It just spins in circles and smells bad.", "Vacuumed the hydroponics bay. Big mistake."] },
  crate: { name: 'Cargo crate', tasks: ['clean'], base: 35, lines: ["Found this crate in the junk field. Can you clean it?", "My cargo crate sat in a swamp for a week.", "Can you make this crate look new?"] },
  drone: { name: 'Scout drone', tasks: ['fix', 'clean'], base: 60, stolen: 1, lines: ["My drone crashed into a dust storm!", "Drone flew into a mud geyser. Oops.", "It won't hover anymore."] },
  helmet: { name: 'Helmet', tasks: ['clean'], base: 30, lines: ["Can't see a thing through my visor.", "Sneezed in my helmet. Don't ask.", "Visor's all gunked up from the mines."] },
  cell: { name: 'Power cell', tasks: ['fix'], base: 45, stolen: 1, lines: ["This power cell keeps dying.", "My power cell won't hold a charge.", "Battery's flat and my ship won't start."] },
};
const THANKS = ["It works! You're amazing!", "Wow, like brand new!", "Thank you so much!", "Best shop on the station!", "I'll tell all my friends!"];
const hasRole = r => S.crew.some(c => c.role === r);
const scene = $('#scene'), stageEl = $('#stage'), ibox = $('#ibox'), itemEl = $('#item'), itemImg = $('#itemImg'), grime = $('#grime'), gctx = grime.getContext('2d', { willReadFrequently: true });
let job = null, mode = 'idle', dayJobs = [], jobIdx = 0, lastCid = null, shopEarn = 0;

function layoutScene() {
  const r = app.getBoundingClientRect(), ratio = 1080 / 1920;
  let w = r.width, h = w / ratio; if (h < r.height) { h = r.height; w = h * ratio; }
  scene.style.width = w + 'px'; scene.style.height = h + 'px';
}
function setTools(on) { if ($('#tools').classList.contains('cleanbar')) return; $$('#tools .tool').forEach(b => { const t = b.dataset.t; b.classList.toggle('off', !on); b.classList.toggle('need', !!(on && job && job.tasks && t !== 'diag' && job.tasks.includes(t) && !job.done[t])); }); }
function renderChips() {
  const c = $('#chips'), q = dayJobs.length ? `<span class="chip q">Customer ${jobIdx}/${dayJobs.length}</span>` : '';
  if (!job || !job.tasks) { c.innerHTML = q; return; }
  const lab = { clean: 'Clean', fix: 'Fix' }; let h = q + job.tasks.map(t => `<span class="chip ${job.done[t] ? 'done' : ''}">${job.done[t] ? '✓ ' : ''}${lab[t]}</span>`).join('');
  h += job.scanned ? `<span class="chip ${job.toxic ? 'warn' : 'done'}">${job.toxic ? '⚠ Toxic' : '✓ Scanned'}</span>` : `<span class="chip opt">Scan?</span>`;
  c.innerHTML = h;
}
function reachHand(cx, cy) { const h = $('#handR'), a = app.getBoundingClientRect(); const hx = a.width * .8, hy = a.height * .92; const dx = (cx - a.left - hx) * .55, dy = (cy - a.top - hy) * .5; h.style.transform = `translate(${dx}px,${Math.min(0, dy)}px) rotate(${dx * .05}deg)`; }
function restHands() { $('#handR').style.transform = ''; $('#handL').style.transform = ''; }

function makeJob() {
  const type = pick(Object.keys(ITEMS)), it = ITEMS[type];
  let c; do { c = pick(CAST); } while (c.id === lastCid); lastCid = c.id;
  const j = { type, cid: c.id, name: c.name, tasks: [...it.tasks], done: {}, scanned: false };
  j.stolen = !!it.stolen && Math.random() < .24; j.toxic = it.tasks.includes('clean') && Math.random() < .4; j.poor = !j.stolen && Math.random() < .3;
  return j;
}
async function openShop() {
  if (!hasRoom('workshop')) { toast('No Workshop docked.'); return; }
  if (S.shopDone) { toast('The counter is closed until tomorrow.'); sfx.bad(); return; }
  closePanel(); show('shopView'); layoutScene(); hint(''); unsay(); restHands(); setTools(false);
  const w = S.slots.find(m => m && m.type === 'workshop');
  const n = 2 + Math.floor(w.lvl / 2) + (S.up.beacon ? 1 : 0), list = [];
  const due = S.karma.find(k => k.day <= S.day);
  if (due) { S.karma = S.karma.filter(k => k !== due); list.push({ type: 'return', cid: due.cid, name: due.name, item: due.item }); lastCid = due.cid; }
  while (list.length < n) list.push(makeJob());
  dayJobs = list; jobIdx = 0; shopEarn = 0;
  await dayCard('WORKSHOP', 'COUNTER OPEN');
  nextCustomer();
}
async function closeShop() {
  dayJobs = []; renderChips(); S.shopDone = true; save(); setTools(false); hint(''); unsay();
  await choose(`<div class="big">COUNTER CLOSED</div><div class="row">Earned at the counter: ${shopEarn}¢ · ★ ${S.rep.toFixed(1)}</div>`, [{ icon: 'door', t: 'Back to Station', s: '' }]);
  show('stationView'); renderStation();
}
/* ---- arrivals: a shuttle lands outside the window, then the customer walks in ---- */
const winclip = $('#winclip');
function puff() { for (let i = 0; i < 5; i++) { const p = document.createElement('i'); p.className = 'puff'; p.style.setProperty('--dx', R(-60, 60) + 'px'); p.style.animationDelay = i * 30 + 'ms'; winclip.appendChild(p); setTimeout(() => p.remove(), 900); } }
let stepTimer = 0;
function steps(on) { clearInterval(stepTimer); if (on) { sfx.step(); stepTimer = setInterval(sfx.step, 380); } }
async function walkOut() {
  if (typeof idleLife === 'function') idleLife(false);
  const c = $('#cust'), w = c.querySelector('.walker'); c.getAnimations().forEach(a => a.cancel());
  w.classList.add('walking'); steps(true);
  const a = c.animate([
    { transform: 'translate(-50%,0) scale(1)', opacity: 1 },
    { opacity: 1, offset: .75 },
    { transform: 'translate(50%,2%) scale(.84)', opacity: 0 }], { duration: 1300, easing: 'cubic-bezier(.5,0,.75,.6)', fill: 'forwards' });
  await a.finished; steps(false); w.classList.remove('walking'); sfx.door();
}
async function nextCustomer() {
  if (jobIdx >= dayJobs.length) return closeShop();
  job = dayJobs[jobIdx++]; mode = 'busy'; renderChips(); setTools(false);
  setCust(face(job.cid, job.type === 'return' ? 'happy' : 'normal'));
  hint('Incoming shuttle…');
  await shuttleLand(); hint('');
  await walkIn();
  if (job.type === 'return') return returnVisit();
  await say(`${job.name}: ${pick(ITEMS[job.type].lines)}`, 1700);
  placeItem(); renderChips();
  await wait(500);
  if (S.up.scanner) { hint('Auto-scanner running…'); tone(300, 1, 'sine', .04, 1100); await wait(900); const r = await afterScan(); if (r === 'gone') return; }
  mode = 'idle'; setTools(true); hint('Pick a tool up top');
}
function placeItem() {
  resetItem(); itemImg.src = `art/${job.type}.webp`;
  if (job.tasks.includes('fix')) itemEl.classList.add('dead');
  void itemEl.offsetWidth; itemEl.classList.add('in'); sfx.pop();
  sizeGrime(); if (job.tasks.includes('clean')) drawGrime();
}
function resetItem() {
  itemEl.className = ''; $('#lock').classList.remove('on'); itemImg.style.clipPath = '';
  itemEl.querySelectorAll('.lid,.beams,.latch').forEach(e => e.remove()); ibox.querySelectorAll('.gunk').forEach(e => e.remove());
  gctx.clearRect(0, 0, grime.width, grime.height); fctx2.clearRect(0, 0, foam.width, foam.height);
}
async function returnVisit() {
  await say(`${job.name}: Remember me? You fixed my ${job.item.toLowerCase()} for free.`, 2300);
  const role = pick(['Scrubber', 'Tinkerer', 'Scout', 'Cook', 'Engineer']);
  await say(`${job.name}: I'm a ${role.toLowerCase()}. Let me use my skills on your station!`, 2300);
  addCrew(job.name, role, job.cid); repUp(.3);
  await choose(`<img src="${face(job.cid, 'happy')}" alt=""><div class="big">NEW CREW MEMBER</div>${job.name} the ${role}<small>${roleDesc(role)}</small>`, [{ icon: 'heart', t: 'Welcome aboard', s: '' }]);
  await leave();
}
function roleDesc(r) { return { Scrubber: 'Grime is half gone before you start', Tinkerer: 'Fixes one broken module for you', Scout: '+10¢ tip on every job', Cook: '+1 food every night', Engineer: '+1 power for the station', Medic: '+3 morale every night', Guard: 'Raiders think twice', Farmer: '+1 food every night' }[r] || 'Helps around the station'; }
async function leave() {
  setTools(false); hint(''); mode = 'busy'; unsay();
  if (itemEl.classList.contains('in') && !itemEl.classList.contains('gone')) { itemEl.classList.add('gone'); sfx.whoosh(); }
  const sh = job && job.ship;
  await walkOut(); resetItem();
  shuttleOff(sh);
  job = null; renderChips(); await wait(700); nextCustomer();
}
function allDone() { return job.tasks.every(t => job.done[t]); }
function taskDone(t) { job.done[t] = true; renderChips(); sfx.ok(); mode = 'idle'; if (allDone()) { finishJob(); return true; } setTools(true); hint('Next tool'); return false; }
async function finishJob() {
  setTools(false); mode = 'busy'; hint(''); itemEl.classList.remove('shine'); void itemEl.offsetWidth; itemEl.classList.add('shine');
  await wait(600);
  if (job.type === 'crate' && !job.opened) await openChest();
  let pay = Math.round(ITEMS[job.type].base * (1 + S.rep * .08) * (S.up.beacon ? 1.25 : 1) * (job.shady ? 1.5 : 1));
  if (hasRole('Scout')) pay += 10;
  if (job.scanned && !job.stolen) { pay = Math.round(pay * 1.15); hint('+15% for a thorough scan'); }
  if (job.poor) {
    setMood('normal');
    await say(`${job.name}: I... don't have much. How can I repay you?`, 1500);
    const c = await choose('How can I repay you?', [{ icon: 'heart', t: 'Free Assistance', s: '+ reputation' }, { icon: 'coins', t: 'Take Payment', s: `+${Math.round(pay * .6)}¢` }]);
    giveBack();
    if (c === 0) { repUp(.5); S.karma.push({ day: S.day + 2, cid: job.cid, name: job.name, item: ITEMS[job.type].name }); setMood('happy'); await say(`${job.name}: Really?! I won't forget this.`, 1800); }
    else { repUp(-.2); await say(`${job.name}: ...here. That's everything I had.`, 1400); await dropLoot(Math.round(pay * .6), 0); }
  } else {
    setMood('happy'); await say(`${job.name}: ${pick(THANKS)}`, 1300); giveBack();
    await say(`${job.name}: ${pick(['Here, this is for you!', 'Keep the change!', "Worth every coin!", 'Payment, as promised!'])}`, 700);
    repUp(.15); await dropLoot(pay, job.type === 'crate' ? 0 : (Math.random() < .14 ? 1 : 0));
  }
  if (job.stolen) S.risks.push({ item: ITEMS[job.type].name });
  await leave();
}
function giveBack() { if (itemEl.classList.contains('in')) { itemEl.classList.add('gone'); sfx.whoosh(); } }

/* ---- payment: coins, gold bars and Nova Gems drop on the counter; tap or swipe to collect ---- */
const lootL = $('#loot');
function lootPieces(cr, gems) {
  const p = []; let left = cr, bars = 0;
  while (left >= 30 && bars < 3) { p.push({ k: 'bar', v: 25 }); left -= 25; bars++; }
  let n = Math.min(8, Math.max(left > 0 ? 1 : 0, Math.round(left / 5)));
  for (let i = 0; i < n; i++) { const v = i === n - 1 ? left - Math.floor(left / n) * (n - 1) : Math.floor(left / n); if (v > 0) p.push({ k: 'coin', v }); }
  for (let i = 0; i < gems; i++) p.push({ k: 'gem', v: 1 });
  return p;
}
function dropLoot(cr, gems, from) {
  return new Promise(async res => {
    const A = app.getBoundingClientRect(), pcs = lootPieces(cr, gems), els = [];
    const [x0, y0] = from || [A.width * R(.42, .58), A.height * .52];
    lootL.classList.add('on');
    pcs.forEach((pc, i) => {
      const el = document.createElement('img'); el.src = `art/${pc.k}.webp`; el.className = 'lootp ' + pc.k; el._pc = pc;
      const tx = A.width * R(.12, .88), ty = A.height * R(.71, .86); el.style.left = tx + 'px'; el.style.top = ty + 'px';
      lootL.appendChild(el); els.push(el);
      const dx = x0 - tx, dy = y0 - ty, dur = R(650, 850), del = i * 110;
      el.animate([
        { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.5) rotate(-40deg)`, opacity: 0 },
        { transform: `translate(-50%,-50%) translate(${dx * .5}px,${dy * .5 - 90}px) scale(.95) rotate(${R(-120, 120)}deg)`, opacity: 1, offset: .45 },
        { transform: 'translate(-50%,-50%) scale(1.05,.9)', offset: .82 },
        { transform: 'translate(-50%,-50%) translateY(-12px) scale(1)', offset: .91 },
        { transform: 'translate(-50%,-50%)' }], { duration: dur, delay: del, easing: 'ease-in', fill: 'backwards' });
      setTimeout(() => { (pc.k === 'bar' ? sfx.clunk : pc.k === 'gem' ? sfx.gem : sfx.clink)(); el.classList.add('glint'); }, del + dur * .82);
    });
    await wait(pcs.length * 110 + 700);
    hint('Tap or swipe the payment to collect it!');
    let left = els.length, idle;
    const finish = () => { clearTimeout(idle); lootL.classList.remove('on'); lootL.onpointerdown = lootL.onpointermove = null; hint(''); setTimeout(res, 350); };
    const grab = el => {
      if (el._got) return; el._got = true; left--;
      const r = el.getBoundingClientRect(), tgt = (el._pc.k === 'gem' ? $('#gemPill') : $('#hCr').parentElement).getBoundingClientRect();
      const a = el.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(-50%,-50%) translate(${tgt.left + tgt.width / 2 - r.left - r.width / 2}px,${tgt.top + tgt.height / 2 - r.top - r.height / 2}px) scale(.35)`, opacity: .4 }], { duration: 480, easing: 'cubic-bezier(.5,-.3,.7,1)', fill: 'forwards' });
      spawn(r.left - A.left + r.width / 2, r.top - A.top + r.height / 2, 8, el._pc.k === 'gem' ? 'ice' : 'gold'); sfx.collect();
      a.finished.then(() => {
        el.remove();
        if (el._pc.k === 'gem') { S.gems = (S.gems || 0) + 1; hud(); sfx.gem(); floatText('+1 💎', '#c9a6ff', $('#gemPill')); if (!S.flags.gemTip) { S.flags.gemTip = 1; toast('Nova Gem! Spend it for an extra claw shot.', 2600); } }
        else { S.credits += el._pc.v; dayEarn += el._pc.v; shopEarn += el._pc.v; hud(); floatText('+' + el._pc.v + '¢', '#ffd76a', $('#hCr')); sfx.clink(); }
        $('#' + (el._pc.k === 'gem' ? 'gemPill' : 'hCr')).animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 220 });
        if (left === 0) finish();
      });
    };
    const near = e => { for (const el of els) { if (el._got) continue; const r = el.getBoundingClientRect(); if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < Math.max(36, r.width * .7)) grab(el); } resetIdle(); };
    const resetIdle = () => { clearTimeout(idle); idle = setTimeout(() => els.forEach((el, i) => setTimeout(() => grab(el), i * 90)), 5000); };
    lootL.onpointerdown = e => { try { lootL.setPointerCapture(e.pointerId); } catch (_) { } near(e); };
    lootL.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') near(e); };
    resetIdle();
    if (!els.length) finish();
  });
}

/* ---- cargo crates open up after they're clean ---- */
async function openChest() {
  job.opened = true; mode = 'chest';
  const lid = document.createElement('img'); lid.src = 'art/crate.webp'; lid.className = 'lid'; itemEl.appendChild(lid);
  itemImg.style.clipPath = 'inset(38% 0 0 0)';
  const latch = document.createElement('div'); latch.className = 'latch'; itemEl.appendChild(latch);
  hint('Tap the latch to open the crate!');
  await wait(350);
  await new Promise(r => { stageEl.addEventListener('pointerdown', function h(e) { stageEl.removeEventListener('pointerdown', h); reachHand(e.clientX, e.clientY); r(); }); });
  latch.remove(); hint(''); sfx.click(); await wait(150); restHands();
  lid.classList.add('rattle'); sfx.creak(); await wait(520);
  const beams = document.createElement('div'); beams.className = 'beams'; itemEl.insertBefore(beams, lid);
  lid.classList.remove('rattle'); lid.classList.add('open'); sfx.tada();
  const r = ibox.getBoundingClientRect(), A = app.getBoundingClientRect(), cx = r.left - A.left + r.width / 2, cy = r.top - A.top + r.height * .4;
  spawn(cx, cy, 40, 'gold'); await wait(450);
  setMood('shocked'); await say(`${job.name}: No way... it was full of treasure!`, 1300);
  await dropLoot(RI(20, 40), 1, [cx, cy]);
  setMood('happy'); await say(`${job.name}: Keep that share. You earned it!`, 1100);
}

const MAIN_TOOLS = $('#tools').innerHTML;
const CLEAN_STEPS = {
  scrape: { n: 'Scraper', svg: '<svg viewBox="0 0 24 24"><path d="M4 20l6-6M9 15l7-7 4 4-7 7zM14 6l4 4"/></svg>' },
  foam: { n: 'Foam', svg: '<svg viewBox="0 0 24 24"><rect x="6" y="9" width="9" height="12" rx="2"/><path d="M8 9V6h5l4 2M18 4h.01M20 7h.01M18 10h.01"/></svg>' },
  rinse: { n: 'Rinse', svg: '<svg viewBox="0 0 24 24"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/></svg>' },
};
let cleanStep = null, cleanPick = null;
function setCleanBar(on) {
  const t = $('#tools');
  t.innerHTML = on ? Object.entries(CLEAN_STEPS).map(([k, v]) => `<button class="tool" data-t="${k}">${v.svg}${v.n}</button>`).join('') : MAIN_TOOLS;
  t.classList.toggle('cleanbar', on);
}
function markClean(step) { $$('#tools .tool').forEach(b => { const done = Object.keys(CLEAN_STEPS).indexOf(b.dataset.t) < Object.keys(CLEAN_STEPS).indexOf(step); b.classList.toggle('need', b.dataset.t === step); b.classList.toggle('done', done); b.classList.remove('sel'); }); }
$('#tools').addEventListener('click', e => {
  const b = e.target.closest('.tool'); if (!b || !job) return; const t = b.dataset.t;
  if (CLEAN_STEPS[t]) {
    if (!cleanPick) return;
    if (t !== cleanStep) { sfx.bad(); hint(b.classList.contains('done') ? 'Already did that step.' : `Not yet. Use the ${CLEAN_STEPS[cleanStep].n} first.`); return; }
    sfx.click(); b.classList.add('sel'); b.classList.remove('need'); const r = cleanPick; cleanPick = null; r(); return;
  }
  if (mode !== 'idle') return; sfx.click();
  if (t === 'diag') { if (job.scanned) { hint('Already scanned.'); return; } runDiag(); return; }
  if (!job.tasks.includes(t)) { hint("This one doesn't need that."); sfx.bad(); return; }
  if (job.done[t]) { hint('Already done.'); return; }
  t === 'clean' ? runClean() : runFix();
});

/* diagnostics */
function holdScan() {
  return new Promise(res => {
    const ov = document.createElement('div'); ov.className = 'scanov'; ov.innerHTML = '<div class="line"></div><div class="pbar"><i></i></div>'; ibox.appendChild(ov);
    hint('Hold on the item to scan'); let t0 = 0, raf = 0; const T = 1300;
    const tick = () => { const p = Math.min(1, (performance.now() - t0) / T); ov.style.setProperty('--p', p); if (p >= 1) { ov.remove(); loopOff(); res(); return; } raf = requestAnimationFrame(tick); };
    ov.addEventListener('pointerdown', e => { try { ov.setPointerCapture(e.pointerId); } catch (_) { } t0 = performance.now(); loopOn(2600, .04, 'bandpass'); tone(300, 1.3, 'sine', .04, 1100); reachHand(e.clientX, e.clientY); tick(); });
    const stop = () => { if (!ov.isConnected) return; cancelAnimationFrame(raf); loopOff(); ov.style.setProperty('--p', 0); restHands(); };
    ov.addEventListener('pointerup', stop); ov.addEventListener('pointercancel', stop);
  });
}
async function runDiag() { unsay(); mode = 'diag'; setTools(false); await holdScan(); restHands(); const r = await afterScan(); if (r !== 'gone') { mode = 'idle'; setTools(true); } }
async function afterScan() {
  hint(''); job.scanned = true; renderChips(); if (job.type === 'pad') $('#lock').classList.add('on');
  if (job.stolen) {
    setTools(false);
    await say("You: What's the unlock code?", 1300);
    setMood('shocked'); await say(`${job.name}: Uh... I forgot it.`, 1400);
    $('#banner').classList.add('show'); sfx.alarm(); shake();
    await wait(1300);
    const c = await choose('This item was reported stolen.', [{ icon: 'shield', t: 'Report It', s: '+20¢ reward' }, { icon: 'wrench', t: 'Fix It Anyway', s: '+50% pay · risky', warn: true }]);
    $('#banner').classList.remove('show');
    if (c === 0) { earn(20); shopEarn += 20; repUp(.4); await say(`${job.name}: W-wait, I can explain—!`, 1300); await leave(); return 'gone'; }
    job.shady = true; S.heat += 1; setMood('normal'); await say(`${job.name}: ...thanks. Let's keep this between us.`, 1700);
    return 'ok';
  }
  hint(job.toxic ? '⚠ Toxic residue on this one. Careful.' : '✓ All clear. Owner verified.'); sfx.ok();
  return 'ok';
}

/* cleaning: pick the Scraper, then Foam, then Rinse, each from the tool bar */
const foam = document.createElement('canvas'); foam.id = 'foam'; ibox.appendChild(foam); const fctx2 = foam.getContext('2d', { willReadFrequently: true });
let act = null, dragging = false, lastPt = null, initGrime = 1, mask = [], moves = 0;
function sizeGrime() { const r = ibox.getBoundingClientRect(); grime.width = foam.width = Math.max(1, Math.round(r.width * DPR)); grime.height = foam.height = Math.max(1, Math.round(r.height * DPR)); }
function drawGrime() {
  if (!job) return; const w = grime.width, h = grime.height; gctx.globalCompositeOperation = 'source-over'; gctx.clearRect(0, 0, w, h);
  const dirty = IMG[job.type + '_dirty']; if (dirty) gctx.drawImage(dirty, 0, 0, w, h);
  if (job.toxic) { gctx.globalCompositeOperation = 'source-atop'; const g = gctx.createRadialGradient(w / 2, h / 2, h * .1, w / 2, h / 2, h * .75); g.addColorStop(0, 'rgba(140,230,50,.45)'); g.addColorStop(1, 'rgba(80,150,20,.3)'); gctx.fillStyle = g; gctx.fillRect(0, 0, w, h); }
  if (hasRole('Scrubber')) { gctx.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { gctx.beginPath(); gctx.arc(R(.15, .85) * w, R(.15, .85) * h, R(.08, .14) * h, 0, 7); gctx.fill(); } }
  gctx.globalCompositeOperation = 'source-over';
}
function buildMask() { const d = gctx.getImageData(0, 0, grime.width, grime.height).data; mask = []; for (let i = 3; i < d.length; i += 64) if (d[i] > 60) mask.push(i); initGrime = Math.max(1, mask.length); }
function coverage(ctx, thr = 90) { const d = ctx.getImageData(0, 0, grime.width, grime.height).data; let c = 0; for (const i of mask) if (d[i] > thr) c++; return c / initGrime; }
function local(e) { const r = ibox.getBoundingClientRect(); return { x: (e.clientX - r.left) * DPR, y: (e.clientY - r.top) * DPR }; }
stageEl.addEventListener('pointerdown', e => { if (mode !== 'clean' || !act) return; dragging = true; lastPt = null; moves = 0; try { stageEl.setPointerCapture(e.pointerId); } catch (_) { } act.start && act.start(); act.move(e); });
stageEl.addEventListener('pointermove', e => { if (dragging && act) act.move(e); });
['pointerup', 'pointercancel'].forEach(t => stageEl.addEventListener(t, () => { if (dragging) { dragging = false; lastPt = null; loopOff(); restHands(); act && act.end && act.end(); } }));
const pickTool = step => new Promise(r => { cleanStep = step; markClean(step); hint(`Pick the ${CLEAN_STEPS[step].n} up top`); cleanPick = r; });

function doScrape() {
  return new Promise(res => {
    const n = hasRole('Scrubber') ? 4 : 6, blobs = [], cells = [[22, 30], [50, 26], [78, 32], [26, 64], [54, 68], [80, 62]].sort(() => Math.random() - .5);
    for (let i = 0; i < n; i++) {
      const g = document.createElement('div'); g.className = 'gunk' + (job.toxic ? ' tox' : '');
      g.style.left = cells[i][0] + R(-6, 6) + '%'; g.style.top = cells[i][1] + R(-6, 6) + '%'; g.style.setProperty('--s', R(.8, 1.25)); g.style.borderRadius = `${RI(40, 60)}% ${RI(40, 60)}% ${RI(40, 60)}% ${RI(40, 60)}%`;
      ibox.appendChild(g); blobs.push(g); g.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 250, delay: i * 60, easing: 'cubic-bezier(.2,.9,.3,1.4)', fill: 'backwards' });
    }
    hint('Swipe the gunk off the item'); let left = n;
    act = { move: e => {
      reachHand(e.clientX, e.clientY);
      for (const g of blobs) { if (g._off) continue; const r = g.getBoundingClientRect(); if (e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 14 && e.clientY < r.bottom + 14) {
        g._off = true; left--; sfx.splat(); const A = app.getBoundingClientRect(); spawn(r.left - A.left + r.width / 2, r.top - A.top + r.height / 2, 10, 'goo');
        const dx = (r.left + r.width / 2 > e.clientX ? 1 : -1) * R(120, 220); g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${R(-160, -60)}px) rotate(${dx * 2}deg) scale(.6)`, opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'forwards' });
        setTimeout(() => g.remove(), 460); if (left === 0) { act = null; dragging = false; restHands(); setTimeout(res, 250); }
      } }
    } };
  });
}
function doFoam() {
  return new Promise(res => {
    buildMask(); hint('Drag to cover the grime in foam');
    act = {
      start: () => loopOn(5200, .05, 'highpass'),
      move: e => {
        const p = local(e), br = .09 * grime.height * (S.up.washer ? 1.5 : 1);
        for (let i = 0; i < 6; i++) { const x = p.x + R(-br, br), y = p.y + R(-br, br), rr = R(.25, .6) * br; const g = fctx2.createRadialGradient(x - rr * .3, y - rr * .3, rr * .1, x, y, rr); g.addColorStop(0, '#ffffff'); g.addColorStop(.75, '#eef7ff'); g.addColorStop(1, '#b9dcff'); fctx2.fillStyle = g; fctx2.beginPath(); fctx2.arc(x, y, rr, 0, 7); fctx2.fill(); }
        const A = app.getBoundingClientRect(); beam = { x0: A.width * .84, y0: A.height * .97, x1: e.clientX - A.left, y1: e.clientY - A.top, life: 3, c0: '#ffffff00', c1: '#ffffffcc' }; spawn(e.clientX - A.left, e.clientY - A.top, 2, 'ice'); reachHand(e.clientX, e.clientY);
        if (++moves % 5 === 0) { const c = coverage(fctx2); hint(`Foam it up · ${Math.min(100, Math.round(c / .85 * 100))}%`); if (c >= .85) { act = null; dragging = false; loopOff(); restHands(); setTimeout(res, 200); } }
      } };
  });
}
function doRinse() {
  return new Promise(res => {
    hint('Drag to rinse it all off');
    const nz = () => { const h = $('#handR').getBoundingClientRect(), A = app.getBoundingClientRect(); return [h.left - A.left + h.width * .28, h.top - A.top + h.height * .12]; };
    act = {
      start: () => { loopOn(1600, .08); vfxStart('hose'); },
      end: () => vfxStop(),
      move: e => {
        const p = local(e), brush = .085 * grime.height * (S.up.washer ? 1.7 : 1);
        for (const c of [gctx, fctx2]) { c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; c.lineWidth = brush * 2; c.beginPath(); c.moveTo(lastPt ? lastPt.x : p.x, lastPt ? lastPt.y : p.y); c.lineTo(p.x, p.y); c.stroke(); c.globalCompositeOperation = 'source-over'; }
        lastPt = p; const A = app.getBoundingClientRect(), ax = e.clientX - A.left, ay = e.clientY - A.top;
        reachHand(e.clientX, e.clientY); const [hx, hy] = nz(); vfxAim(hx, hy, ax, ay); if (moves % 3 === 0) spawn(ax, ay, 2, 'water');
        if (++moves % 6 === 0) { const left = Math.max(coverage(gctx, 60), coverage(fctx2, 60)), done = 1 - left; hint(`Rinse it off · ${Math.min(100, Math.round(done / .9 * 100))}%`); if (done >= .9) { act = null; dragging = false; loopOff(); vfxStop(); restHands(); setTimeout(res, 150); } }
      } };
  });
}
async function glovesOn() {
  const hs = $$('.hand'); hs.forEach(h => h.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(115%)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }));
  await wait(300); app.classList.add('gloves'); sfx.snap(); hint('Gloves on!');
  const an = hs.map(h => h.animate([{ transform: 'translateY(115%)' }, { transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'forwards' }));
  await Promise.all(an.map(a => a.finished)); an.forEach(a => a.cancel()); hs.forEach(h => h.getAnimations().forEach(a => a.cancel())); await wait(300);
}
async function runClean() {
  mode = 'busy'; setTools(false); unsay();
  if (job.toxic && !job.gloveDecided) {
    job.gloveDecided = true;
    const c = await choose('Sticky toxic sludge. Gloves?', [{ icon: 'spray', t: 'Bare Hands', s: '−0¢' }, { icon: 'glove', t: 'Wear Gloves', s: '−10¢', warn: true }]);
    if (c === 1) { earn(-10); await glovesOn(); } else job.bare = true;
  }
  setCleanBar(true); mode = 'clean';
  await pickTool('scrape'); await doScrape(); sfx.ok();
  await pickTool('foam'); await doFoam(); sfx.ok();
  await pickTool('rinse'); await doRinse();
  cleanStep = null; mode = 'busy';
  const r = ibox.getBoundingClientRect(), a = app.getBoundingClientRect();
  for (const c of [grime, foam]) { c.style.transition = 'opacity .5s'; c.style.opacity = 0; }
  spawn(r.left - a.left + r.width / 2, r.top - a.top + r.height / 2, 50, 'water'); sfx.ok();
  await wait(520); gctx.clearRect(0, 0, grime.width, grime.height); fctx2.clearRect(0, 0, foam.width, foam.height);
  for (const c of [grime, foam]) { c.style.transition = ''; c.style.opacity = 1; }
  setCleanBar(false);
  if (job.bare && Math.random() < .5) { sfx.bad(); shake(); await say('You: Ouch! That sludge burns...', 1400); earn(-15); hint('−15¢ for burn cream'); await wait(700); }
  if (app.classList.contains('gloves')) { app.classList.remove('gloves'); sfx.snap(); }
  taskDone('clean');
}

/* fixing */
