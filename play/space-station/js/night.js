/* ===== night: production, food, choice cards, events, upgrades, next day ===== */
const comic = t => `<span class="comic">${t}</span>`;
const CARDS = [
  { id: 'airlock', w: 3, cond: () => true, run: async () => {
    const c = await choose(comic('Two survivors bang on the airlock. Their ship is falling apart.') + 'Let them in?', [{ icon: 'door', t: 'Let Them In', s: '+2 crew · −4 food' }, { icon: 'lock', t: 'Seal the Door', s: '−8 morale', warn: true }]);
    if (c === 0) { addCrew(pick(NAMES), pick(CREW_ROLES)); addCrew(pick(NAMES), pick(CREW_ROLES)); S.food = Math.max(0, S.food - 4); repUp(.3); toast('Two new crew members!'); }
    else { S.morale = clamp(S.morale - 8, 0, 100); repUp(-.2); toast('The crew watched them drift away…'); }
  } },
  { id: 'windfall', w: 2, cond: () => true, run: async () => {
    const c = await choose(comic('A cargo drone drops off a pile of salvage. What will you build?'), [{ icon: 'crown', t: 'Golden Toilet', s: 'For the captain only', warn: true }, { icon: 'wrench', t: 'Repair Station', s: '+12 parts' }]);
    if (c === 0) { S.flags.selfish = (S.flags.selfish || 0) + 1; S.morale = clamp(S.morale - 10, 0, 100); toast('Very shiny. The crew is muttering.'); }
    else { gain('parts', 12, $('#hPa')); S.morale = clamp(S.morale + 4, 0, 100); }
  } },
  { id: 'rations', w: 2, cond: () => S.crew.length >= 3, run: async () => {
    const c = await choose(comic('The cook asks about this week\'s menu.'), [{ icon: 'coins', t: 'Cheap Rations', s: '+25¢ · −10 morale', warn: true }, { icon: 'food', t: 'Real Meals', s: '−4 food · +10 morale' }]);
    if (c === 0) { earn(25); S.morale = clamp(S.morale - 10, 0, 100); S.flags.selfish = (S.flags.selfish || 0) + 1; }
    else { S.food = Math.max(0, S.food - 4); S.morale = clamp(S.morale + 10, 0, 100); }
  } },
  { id: 'stranger', w: 1, cond: () => !S.flags.stranger, run: async () => {
    S.flags.stranger = 1;
    const c = await choose(comic('An injured pilot hides in your cargo bay. Her face is on a wanted poster: 80¢ reward.'), [{ icon: 'shield', t: 'Protect Her', s: '+1 crew · raiders notice' }, { icon: 'coins', t: 'Turn Her In', s: '+80¢ · −★', warn: true }]);
    if (c === 0) { addCrew('Remy', 'Guard'); S.heat += 2; repUp(.2); toast('Remy joins as a Guard. She owes you one.'); }
    else { earn(80); repUp(-.4); }
  } },
  { id: 'rival', w: 1, cond: () => !S.flags.rivalAsked && S.day >= 3, run: async () => {
    S.flags.rivalAsked = 1;
    const c = await choose(comic('A slick rival station owner offers to "invest" in your station.'), [{ icon: 'coins', t: 'Take the Money', s: '+150¢ now · he takes 10% forever', warn: true }, { icon: 'shield', t: 'Decline', s: 'Stay independent' }]);
    if (c === 0) { earn(150); S.flags.rival = 1; } else repUp(.2);
  } },
  { id: 'crate', w: 2, cond: () => S.credits >= 30, run: async () => {
    const c = await choose(comic('A trader offers a sealed mystery crate for 30¢.'), [{ icon: 'coins', t: 'Buy It', s: '−30¢ · could be anything' }, { icon: 'door', t: 'Pass', s: 'Keep your money' }]);
    if (c === 0) { earn(-30); const r = Math.random(); if (r < .35) { gain('parts', 18, $('#hPa')); toast('Spare parts! +18'); } else if (r < .6) { earn(70); toast('A gold bar inside! +70¢'); } else if (r < .8) { gain('food', 8, $('#hFo')); toast('Space jerky. +8 food'); } else { toast('…it\'s a rubber duck. Morale +5'); S.morale = clamp(S.morale + 5, 0, 100); } }
  } },
  { id: 'inspect', w: 2, cond: () => true, run: async () => {
    const c = await choose(comic('Station inspectors arrive tomorrow.'), [{ icon: 'spray', t: 'Deep Clean', s: '−5 parts · +★' }, { icon: 'coins', t: 'Bribe Them', s: '−30¢ · raises heat', warn: true }]);
    if (c === 0) { S.parts = Math.max(0, S.parts - 5); repUp(.4); } else { earn(-30); S.heat += 1; repUp(.1); }
  } },
  { id: 'stowaway', w: 1, cond: () => !S.flags.kid, run: async () => {
    S.flags.kid = 1;
    const c = await choose(comic('A kid stowed away in a cargo crate. They want to be a mechanic.'), [{ icon: 'heart', t: 'Let Them Stay', s: '+1 crew · +10 morale' }, { icon: 'rocket', t: 'Send Them Home', s: '+★' }]);
    if (c === 0) { addCrew('Pico', 'Tinkerer'); S.morale = clamp(S.morale + 10, 0, 100); } else repUp(.3);
  } },
  { id: 'goo', w: 4, cond: () => S.slots.some(m => m && m.kind === 'sealed' && m.haz === 'goo'), run: async () => {
    const i = S.slots.findIndex(m => m && m.kind === 'sealed' && m.haz === 'goo');
    const c = await choose(comic('The alien goo in a sealed module is pushing against the hatch!'), [{ icon: 'fight', t: 'Fight It Tonight', s: '−6 morale · module stays' }, { icon: 'cut', t: 'Cut It Loose', s: 'Lose the module', warn: true }]);
    if (c === 0) S.morale = clamp(S.morale - 6, 0, 100); else { S.slots[i] = null; renderStation(); toast('The module drifts off into the dark.'); }
  } },
  { id: 'power', w: 4, cond: () => powerUse() > powerGen(), run: async () => {
    const c = await choose(comic('⚡ Not enough power. The lights flicker all night.'), [{ icon: 'bolt', t: 'Rig a Generator', s: '−10 parts · fixes it for tonight' }, { icon: 'ear', t: 'Live With It', s: '−8 morale', warn: true }]);
    if (c === 0) { S.parts = Math.max(0, S.parts - 10); S.flags.tempPower = 1; } else S.morale = clamp(S.morale - 8, 0, 100);
  } },
  { id: 'mutiny', w: 6, cond: () => S.morale < 35 && S.crew.length > 2, run: async () => {
    const c = await choose(comic('The crew gathers in the mess hall. They are not happy.'), [{ icon: 'ear', t: 'Hear Them Out', s: '−30¢ · +15 morale' }, { icon: 'fight', t: 'Crack Down', s: 'Someone may quit', warn: true }]);
    if (c === 0) { earn(-30); S.morale = clamp(S.morale + 15, 0, 100); } else { S.heat += 1; if (Math.random() < .6) { const q = S.crew.splice(RI(1, S.crew.length - 1), 1)[0]; toast(`${q.name} packed up and left.`); } S.morale = clamp(S.morale - 4, 0, 100); }
  } },
];
function pickCard() {
  const ok = CARDS.filter(c => c.cond() && c.id !== S.flags.lastCard);
  let tot = ok.reduce((s, c) => s + c.w, 0), r = Math.random() * tot;
  for (const c of ok) { if ((r -= c.w) < 0) return c; } return ok.at(0);
}

async function raidEvent() {
  const def = S.slots.filter(m => m && m.type === 'armory').reduce((s, m) => s + m.lvl * .25, 0) + (hasRole('Guard') ? .25 : 0);
  show('stationView'); sfx.alarm(); const ships = await raidArrive(); shake();
  const c = await choose(comic('🚨 Raiders pull up to the docking ring. "Pay up, or we take it."'), [{ icon: 'coins', t: 'Pay Them Off', s: '−50¢ · they\'ll be back', warn: true }, { icon: 'shield', t: 'Fight Back', s: def > 0 ? `Defense ${Math.round(Math.min(.9, def) * 100)}%` : 'No armory…' }]);
  if (c === 0) { await raidPlay(ships, 'pay'); earn(-Math.min(50, S.credits)); S.heat = Math.max(0, S.heat - 1); S.flags.paidRaiders = (S.flags.paidRaiders || 0) + 1; }
  else if (Math.random() < Math.min(.9, def)) { await raidPlay(ships, 'win'); earn(40); repUp(.4); S.heat = 0; toast('Turrets drove them off! They dropped 40¢ of loot.'); }
  else { await raidPlay(ships, 'lose'); const l = Math.min(S.parts, 12); S.parts -= l; S.food = Math.max(0, S.food - 5); S.morale = clamp(S.morale - 10, 0, 100); S.heat = Math.max(0, S.heat - 2); hud(); toast(`They looted ${l} parts and 5 food.`, 2400); }
}
async function meteorEvent() {
  show('stationView');
  if (S.up.shield) { toast('☄ Meteor shower! The shield dome is up.', 2400); await meteorShower(); toast('The shield dome took every hit.', 2000); return; }
  sfx.alarm(); shake();
  const rooms = S.slots.map((m, i) => m && m.kind === 'room' ? i : -1).filter(i => i >= 0);
  const c = await choose(comic('☄ Meteor shower incoming! Where does the crew take shelter?'), [{ icon: 'shield', t: 'Inner Hub', s: 'Safe · rooms may crack' }, { icon: 'food', t: 'Stay at Posts', s: 'Rooms safer · crew scared', warn: true }]);
  if (c === 0) {
    const hitI = rooms.length && Math.random() < .6 ? pick(rooms) : undefined;
    await meteorShower(hitI);
    if (hitI !== undefined) { const m = S.slots[hitI]; if (m.lvl > 1) { m.lvl--; renderStation(); toast(`A meteor hit the ${ROOMS[m.type].name}. It dropped to LV${m.lvl}.`, 2400); } else { S.parts = Math.max(0, S.parts - 6); hud(); toast('A meteor cracked a hull plate. −6 parts.', 2200); } }
  }
  else { await meteorShower(); S.morale = clamp(S.morale - 12, 0, 100); hud(); }
}

async function endDay() {
  closePanel(); show('stationView'); renderStation();
  const cl = countersLeft();
  if (S.catchesLeft > 0 || cl) {
    const c = await choose('End the day early?<small>' + [S.catchesLeft > 0 ? `${S.catchesLeft} claw shot${S.catchesLeft > 1 ? 's' : ''} left` : '', cl ? `${cl} counter${cl > 1 ? 's' : ''} still open` : ''].filter(Boolean).join(' · ') + '</small>', [{ icon: 'door', t: 'Keep Working', s: '' }, { icon: 'rocket', t: 'End Day', s: 'Go to night' }]);
    if (c === 0) return;
  }
  $('#bar').style.pointerEvents = 'none';
  await dayCard('NIGHT', 'DAY ' + S.day);
  // production
  const pw = poweredSet(), tot = { food: 0, credits: 0, morale: 0 };
  S.slots.forEach((m, i) => {
    if (!m || m.kind !== 'room') return;
    const r = ROOMS[m.type]; if (r.power && !pw.has(i) && !S.flags.tempPower) return;
    const o = r.out(m.lvl), bits = [];
    for (const k of ['food', 'credits', 'morale']) if (o[k]) { tot[k] += o[k]; bits.push((k === 'credits' ? '+' + o[k] + '¢' : '+' + o[k] + (k === 'food' ? '🍞' : '♥'))); }
    if (bits.length) setTimeout(() => prodPop(i, bits.join(' ')), RI(0, 500));
  });
  S.flags.tempPower = 0;
  tot.food += S.crew.filter(c => c.role === 'Cook' || c.role === 'Farmer').length;
  tot.morale += S.crew.filter(c => c.role === 'Medic').length * 3;
  if (tot.credits) earn(tot.credits);
  S.food += tot.food; S.morale = clamp(S.morale + tot.morale, 0, 100); hud();
  if (tot.food || tot.credits) sfx.coin();
  await wait(1400);
  // eating
  const eat = S.crew.length; S.food -= eat; let hungry = 0;
  if (S.food < 0) { hungry = -S.food; S.food = 0; S.morale = clamp(S.morale - 6 * hungry, 0, 100); }
  if (S.crew.length > crewCap()) S.morale = clamp(S.morale - 5, 0, 100);
  if (!hungry) S.morale = clamp(S.morale + 2, 0, 100);
  hud();
  const notes = [`Crew ate ${eat} food${hungry ? ` (${hungry} went hungry!)` : ''}`];
  if (tot.food || tot.credits || tot.morale) notes.unshift(`Rooms made ${[tot.food ? '+' + tot.food + ' food' : '', tot.credits ? '+' + tot.credits + '¢' : '', tot.morale ? '+' + tot.morale + ' morale' : ''].filter(Boolean).join(', ')}`);
  if (S.flags.rival && dayEarn > 0) { const cut = Math.round(dayEarn * .1); S.credits -= cut; notes.push(`Rival took his 10%: −${cut}¢`); }
  for (const r of S.risks) { if (Math.random() < .5) { S.credits -= 40; repUp(-.5); S.heat += 1; notes.push(`🚨 Security traced a stolen ${r.item.toLowerCase()} to you: −40¢`); } }
  S.risks = []; hud();
  // the night's choice
  const card = pickCard(); S.flags.lastCard = card.id; await card.run(); hud();
  // events
  if ((S.flags.selfish || 0) >= 3 && !S.flags.revolt) { S.flags.revolt = 1; await choose(comic('The crew has had enough of the captain\'s luxuries. They lock you in the golden bathroom for a night.') + 'Lesson learned?', [{ icon: 'heart', t: 'Crew First', s: 'From now on' }]); S.morale = clamp(S.morale - 15, 0, 100); S.flags.selfish = 0; }
  if (S.morale <= 0 && S.crew.length > 1) { const q = S.crew.splice(RI(1, S.crew.length - 1), 1)[0]; S.morale = 40; earn(-Math.min(30, S.credits)); await choose(comic(`Mutiny! ${q.name} and the others stage a walkout. ${q.name} leaves for good.`), [{ icon: 'ear', t: 'Make It Right', s: 'Morale reset to 40' }]); }
  else if (S.heat >= 3 && Math.random() < .6) await raidEvent();
  else if (S.day > 2 && Math.random() < .12) await raidEvent();
  else if (S.day > 3 && Math.random() < .12) await meteorEvent();
  hud();
  // summary + save/upgrade (the ad's last card)
  const interest = Math.min(50, Math.max(5, Math.round(Math.max(0, S.credits) * .1)));
  const c = await choose(`<div class="big">DAY ${S.day} DONE</div>${notes.map(n => `<div class="row">${n}</div>`).join('')}<div class="row">Ark ready: ${arkReady()}%</div><br>What now?`,
    [{ icon: 'piggy', t: 'Save Up', s: `+${interest}¢ interest` }, { icon: 'shop', t: 'Upgrade Station', s: 'buy upgrades' }]);
  if (c === 0) earn(interest); else await showUpgrades();
  // ark
  if (arkReady() >= 100 && !S.flags.arkDone) { S.flags.arkDone = 1; await arkArrives(); }
  // next day
  S.day++; S.catchesLeft = 3 + (S.up.claw ? 1 : 0); S.shopDone = false; S.cdone = {}; dayEarn = 0; save();
  if (S.day === COUNTERS.bounty.day) toast('🎯 The Bounty Desk is open! Find it under Counters.', 3000);
  $('#bar').style.pointerEvents = '';
  await dayCard('DAY ' + S.day, 'STATION DAY');
  renderStation();
}
function showUpgrades() {
  return new Promise(res => {
    const st = $('#upgrades');
    const render = () => {
      st.innerHTML = `<div class="uphead"><h3>STATION UPGRADES</h3><p class="blurb">${S.credits}¢ · ${S.parts}⚙ parts</p></div>
       <div class="shoplist">${UPS.map(u => { const own = S.up[u.id], can = S.credits >= u.cost && S.parts >= u.parts; return `<div class="up ${own ? 'own' : ''}"><div class="tx"><b>${u.name}</b><p>${u.desc}</p></div><button data-id="${u.id}" class="${own ? 'own' : !can ? 'nope' : ''}">${own ? 'OWNED' : `${u.cost}¢<br>${u.parts}⚙`}</button></div>`; }).join('')}</div>
       <p class="blurb">Level up rooms by tapping them on the station map.</p>
       <button class="btn" id="upDone">DONE</button><div style="height:18px;flex:none"></div>`;
      st.querySelectorAll('.up button').forEach(b => b.onclick = () => { const u = UPS.find(x => x.id === b.dataset.id); if (S.up[u.id]) return deny(b, 'Already owned'); if (S.credits < u.cost || S.parts < u.parts) return deny(b, S.credits < u.cost ? `Need ${u.cost - S.credits}¢ more` : `Need ${u.parts - S.parts} more parts`); S.credits -= u.cost; S.parts -= u.parts; S.up[u.id] = 1; sfx.build(); hud(); save(); render(); });
      st.querySelector('#upDone').onclick = () => { sfx.click(); st.classList.remove('show'); setTimeout(res, 350); };
    };
    render(); st.scrollTop = 0; st.classList.add('show');
  });
}
async function arkArrives() {
  sfx.build();
  await choose(`<img src="art/tower5.webp" alt="" style="width:160px">` + comic('The refugee ark docks at your station. 100,000 people step aboard a home you built from scrap.') + `<div class="big">ARK DOCKED</div><small>Day ${S.day}. Keep going: the station never sleeps.</small>`, [{ icon: 'heart', t: 'Welcome Home', s: '' }]);
  repUp(1);
}
