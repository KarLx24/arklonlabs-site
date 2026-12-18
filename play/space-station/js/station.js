/* ===== station map: slots, rooms, panels ===== */
const SLOT_POS = [[50, 17], [82.5, 50], [50, 83], [17.5, 50], [82.5, 17], [82.5, 83], [17.5, 83], [17.5, 17]];
const SLOT_PARENT = [-1, -1, -1, -1, 0, 2, 2, 0];
const DOCK_ORDER = [0, 1, 2, 3, 4, 7, 5, 6];
const HAZ_ICON = { goo: '🦠', fire: '🔥', ice: '🧊' };

function slotOpen(i) { const p = SLOT_PARENT[i]; return p < 0 || !!S.slots[p]; }
function nextFreeSlot() { return DOCK_ORDER.find(i => !S.slots[i] && slotOpen(i)); }
function poweredSet() {
  const gen = powerGen(); let used = 0; const ok = new Set();
  S.slots.forEach((m, i) => { if (m && m.kind === 'room') { const p = ROOMS[m.type].power || 0; if (used + p <= gen) { used += p; ok.add(i); } } });
  return ok;
}

function renderStation(dockIdx) {
  const wrap = $('#slots'); wrap.innerHTML = '';
  const pw = poweredSet();
  let tubes = '';
  S.slots.forEach((m, i) => {
    if (!m && !slotOpen(i)) return;
    const [x, y] = SLOT_POS[i], p = SLOT_PARENT[i], [px, py] = p < 0 ? [50, 50] : SLOT_POS[p];
    tubes += `<line x1="${px}" y1="${py}" x2="${x}" y2="${y}" class="${m ? '' : 'empty'}"/>`;
    const el = document.createElement('button'); el.className = 'slot'; el.style.left = x + '%'; el.style.top = y + '%';
    if (!m) { el.classList.add('empty'); el.textContent = '+'; el.onclick = () => { sfx.click(); toast(S.catchesLeft > 0 ? 'Use the 🦾 Claw to catch a module for this port' : 'No claw shots left today'); }; }
    else if (m.kind === 'sealed') {
      el.classList.add('sealed');
      el.innerHTML = `<img src="art/capsule.webp" alt=""><span class="badge">${HAZ_ICON[m.haz]}${m.survivor && m.scanned ? '🆘' : ''}</span><span class="tag go">${m.scanned ? ROOMS[m.type].icon + ' ' : ''}TAP TO CLEAR</span>`;
      el.onclick = () => { sfx.click(); openClear(i); };
    } else {
      const r = ROOMS[m.type];
      if (r.power && !pw.has(i)) el.classList.add('nopower');
      el.innerHTML = `<img src="art/room_${m.type}.webp" alt=""><span class="lv">LV${m.lvl}</span><span class="tag">${r.icon} ${r.name}${r.power && !pw.has(i) ? ' · no power' : ''}</span><span class="prod"></span>`;
      el.onclick = () => { sfx.click(); openRoom(i); };
    }
    if (i === dockIdx) el.classList.add('dock');
    el.dataset.i = i; wrap.appendChild(el);
  });
  $('#tubes').innerHTML = tubes;
  updateBar(); hud();
}
function updateBar() {
  $('#clawLeft').textContent = S.catchesLeft + ' left';
  $('#btnClaw').classList.toggle('dim', S.catchesLeft <= 0);
  $('#btnClaw').classList.toggle('glow', S.catchesLeft > 0 && nextFreeSlot() !== undefined && !S.slots.some(m => m && m.kind === 'sealed'));
  const cl = countersLeft();
  $('#shopState').textContent = cl ? cl + ' open' : 'closed';
  $('#btnShop').classList.toggle('dim', !cl);
  $('#btnShop').classList.toggle('glow', !!cl && !S.slots.some(m => m && m.kind === 'sealed') && S.catchesLeft <= 0);
  $('#crewState').textContent = S.crew.length + '/' + crewCap();
  $('#btnEnd').classList.toggle('glow', S.catchesLeft <= 0 && !countersLeft() && !S.slots.some(m => m && m.kind === 'sealed'));
}
function prodPop(i, txt) { const el = $(`.slot[data-i="${i}"] .prod`); if (!el) return; el.textContent = txt; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }

/* ---------- room panel ---------- */
const ROOM_COUNTER = { workshop: 'workshop', medbay: 'clinic', armory: 'forge' };
function closePanel() { $('#panel').classList.remove('show'); }
function outText(type, lvl) {
  const r = ROOMS[type], o = r.out(lvl), bits = [];
  if (o.food) bits.push(`+${o.food} food`); if (o.credits) bits.push(`+${o.credits}¢`); if (o.morale) bits.push(`+${o.morale} morale`);
  if (r.cap) bits.push(`${r.cap(lvl)} beds`); if (r.powerGen) bits.push(`+${r.powerGen(lvl)} power`);
  if (type === 'armory') bits.push(`defense ${lvl * 25}%`, `Forge: ${2 + Math.floor(lvl / 2) + (S.up.beacon ? 1 : 0)} customers a day`);
  if (type === 'medbay') bits.push(`Clinic: ${2 + Math.floor(lvl / 2) + (S.up.beacon ? 1 : 0)} patients a day`);
  if (type === 'workshop') bits.push(`${2 + Math.floor(lvl / 2) + (S.up.beacon ? 1 : 0)} customers a day`);
  return bits.join(' · ') + (bits.length && type !== 'workshop' && !r.cap && !r.powerGen && type !== 'armory' ? ' every night' : '');
}
function openRoom(i) {
  const m = S.slots[i], r = ROOMS[m.type], pw = poweredSet(), cost = { cr: 30 * m.lvl, pa: 8 * m.lvl }, maxed = m.lvl >= 5;
  const p = $('#panel');
  p.innerHTML = `<div class="ph"><img src="art/room_${m.type}.webp" alt=""><div><h3>${r.icon} ${r.name} <small style="font-size:14px;color:#a6f5c9">LV${m.lvl}</small></h3><p>${r.desc}</p><div class="out">${outText(m.type, m.lvl)}</div>${r.power && !pw.has(i) ? '<p style="color:#ff9aa2;font-weight:700">⚡ No power: build a Reactor or level one up.</p>' : ''}</div></div>
    <div class="btns">${ROOM_COUNTER[m.type] ? `<button id="pOpen" class="${counterDone(ROOM_COUNTER[m.type]) ? 'nope' : ''}">${counterDone(ROOM_COUNTER[m.type]) ? 'Closed for today' : `Open the ${COUNTERS[ROOM_COUNTER[m.type]].name}`}</button>` : ''}
    <button id="pUp" class="${maxed || S.credits < cost.cr || S.parts < cost.pa ? 'nope' : ''}">${maxed ? 'Max level' : `Upgrade · ${cost.cr}¢ ${cost.pa}⚙`}</button><button class="ghost" id="pClose">Close</button></div>`;
  p.classList.add('show');
  $('#pClose').onclick = () => { sfx.click(); closePanel(); };
  $('#pUp').onclick = () => { if (maxed) return deny($('#pUp'), 'Already at max level'); if (S.credits < cost.cr || S.parts < cost.pa) return deny($('#pUp'), S.credits < cost.cr ? `Need ${cost.cr - S.credits}¢ more` : `Need ${cost.pa - S.parts} more parts`); S.credits -= cost.cr; S.parts -= cost.pa; m.lvl++; sfx.build(); save(); renderStation(); openRoom(i); const el = $(`.slot[data-i="${i}"]`); if (el) { const r2 = el.getBoundingClientRect(); const [x, y] = toApp(r2.left + r2.width / 2, r2.top + r2.height / 2); spawn(x, y, 40, 'gold'); } };
  const op = $('#pOpen'); if (op) op.onclick = () => { const k = ROOM_COUNTER[m.type]; if (counterDone(k)) return deny(op, 'The counter reopens tomorrow'); sfx.click(); closePanel(); k === 'workshop' ? openShop() : openCounter(k); };
}
function openCrew() {
  const p = $('#panel'), cap = crewCap();
  p.innerHTML = `<h3>👥 Crew ${S.crew.length}/${cap}</h3><p>Every crew member eats 1 food a night. Happy crew work faster. Rescue survivors from sealed modules, or help broke customers for free and they may come back to join.</p>
   <div class="crewlist">${S.crew.map(c => `<span>${c.cid ? `<img src="art/${c.cid}_happy.webp" alt="">` : '<i class="dot">🧑‍🚀</i>'}${c.name} · ${c.role}</span>`).join('')}</div>
   <div class="btns"><button class="ghost" id="pClose">Close</button></div>`;
  p.classList.add('show'); $('#pClose').onclick = () => { sfx.click(); closePanel(); };
}
function addCrew(name, role, cid) {
  if (S.crew.length >= crewCap()) { S.morale = clamp(S.morale - 6, 0, 100); toast(`${name} joined, but there's no bed. Morale −6. Build Crew Quarters!`, 2600); }
  S.crew.push({ name, role, cid: cid || null }); hud();
}
