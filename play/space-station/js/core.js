/* ===== core: helpers, audio, state, shared UI ===== */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const R = (a, b) => a + Math.random() * (b - a), RI = (a, b) => Math.floor(R(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const app = $('#app');
const DPR = Math.min(2, window.devicePixelRatio || 1);

/* ---------- assets ---------- */
const IMG = {};
const ART = ['space', 'hub', 'capsule', 'claw', 'crew', 'goo', 'fire', 'ice',
  'room_greenhouse', 'room_medbay', 'room_quarters', 'room_kitchen', 'room_barn', 'room_workshop', 'room_armory', 'room_reactor',
  'bg', 'hand', 'c1', 'c1_shock', 'c1_happy', 'c2', 'c2_shock', 'c2_happy', 'c3', 'c3_shock', 'c3_happy', 'c4', 'c4_shock', 'c4_happy', 'c5', 'c5_shock', 'c5_happy', 'c6', 'c6_shock', 'c6_happy',
  'crate', 'vac', 'drone', 'helmet', 'pad', 'cell', 'crate_dirty', 'vac_dirty', 'drone_dirty', 'helmet_dirty', 'tower1', 'tower5', 'coin', 'bar', 'gem', 'crew_flame', 'crew_hose', 'crew_heat'];
function preload() {
  let done = 0; const bar = $('#loader i');
  return Promise.all(ART.map(n => new Promise(res => {
    const im = new Image(); im.onload = () => { IMG[n] = im; fin(); }; im.onerror = fin; im.src = `art/${n}.webp`;
    function fin() { done++; bar.style.width = (done / ART.length * 100) + '%'; res(); }
  })));
}

/* ---------- audio (all synthesized) ---------- */
let AC = null, muted = false, noiseBuf = null, loopNode = null;
function ac() { if (muted) return null; try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return null; } return AC; }
function tone(f, d = .12, type = 'sine', v = .1, f2) { const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, a.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + d); g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d + .03); }
function getNoise(a) { if (noiseBuf) return noiseBuf; const b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return noiseBuf = b; }
function noiseBurst(d = .15, freq = 2000, v = .15) { const a = ac(); if (!a) return; const s = a.createBufferSource(); s.buffer = getNoise(a); const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; const g = a.createGain(); g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d); s.connect(f); f.connect(g); g.connect(a.destination); s.start(); s.stop(a.currentTime + d + .03); }
function loopOn(freq = 1800, vol = .08, type = 'highpass') { const a = ac(); if (!a || loopNode) return; const s = a.createBufferSource(); s.buffer = getNoise(a); s.loop = true; const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = a.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(vol, a.currentTime + .05); s.connect(f); f.connect(g); g.connect(a.destination); s.start(); loopNode = { s, g }; }
function loopOff() { if (!loopNode || !AC) { loopNode = null; return; } const { s, g } = loopNode; try { g.gain.linearRampToValueAtTime(0, AC.currentTime + .08); s.stop(AC.currentTime + .1); } catch (e) { } loopNode = null; }
const sfx = {
  click: () => tone(900, .05, 'square', .04),
  screw: () => { noiseBurst(.09, 3800, .14); tone(260, .06, 'square', .04); },
  coin: () => { tone(988, .08, 'square', .05); setTimeout(() => tone(1319, .25, 'square', .05), 80); },
  alarm: () => { for (let i = 0; i < 3; i++) setTimeout(() => tone(700, .2, 'sawtooth', .06, 440), i * 280); },
  ok: () => { tone(523, .1, 'triangle', .1); setTimeout(() => tone(784, .2, 'triangle', .1), 90); },
  bad: () => tone(180, .25, 'sawtooth', .07, 90),
  whoosh: () => noiseBurst(.3, 900, .08),
  pop: () => tone(600, .08, 'sine', .08, 1200),
  blip: () => { tone(1200, .04, 'square', .025); setTimeout(() => tone(1500, .04, 'square', .025), 60); },
  clank: () => { noiseBurst(.12, 600, .2); tone(120, .2, 'square', .08, 60); },
  fire: () => tone(220, .25, 'sawtooth', .05, 440),
  build: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .14, 'triangle', .08), i * 90)); },
  step: () => { noiseBurst(.07, 240, .28); tone(70, .06, 'sine', .06, 50); },
  chime: () => { tone(1319, .4, 'sine', .06); setTimeout(() => tone(1047, .6, 'sine', .06), 230); },
  door: () => { noiseBurst(.42, 1200, .08); tone(200, .35, 'sine', .035, 110); },
  thud: () => { tone(95, .3, 'sine', .16, 45); noiseBurst(.18, 320, .16); },
  splat: () => { noiseBurst(.12, 650, .2); tone(320, .12, 'sine', .07, 110); },
  snap: () => { noiseBurst(.05, 5200, .22); setTimeout(() => noiseBurst(.05, 4300, .2), 120); },
  creak: () => tone(130, .7, 'sawtooth', .035, 280),
  tada: () => { [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, .32, 'triangle', .07), i * 110)); },
  clink: () => { const f = R(2300, 3100); tone(f, .14, 'sine', .05); setTimeout(() => tone(f * 1.5, .2, 'sine', .03), 45); },
  clunk: () => { tone(420, .14, 'triangle', .09, 280); noiseBurst(.08, 1500, .1); },
  gem: () => { [1568, 2093, 2637].forEach((f, i) => setTimeout(() => tone(f, .28, 'sine', .05), i * 70)); },
  collect: () => tone(1046, .09, 'square', .03, 1568),
  boom: () => { noiseBurst(.9, 260, .55); tone(70, .7, 'sine', .3, 28); setTimeout(() => noiseBurst(.4, 1800, .12), 90); for (let i = 0; i < 5; i++) setTimeout(() => noiseBurst(.05, R(3000, 7000), .06), 150 + i * 70); },
  unlock: () => { [523, 784, 1047, 1319, 1568].forEach((f, i) => setTimeout(() => tone(f, .35, 'triangle', .07), i * 80)); setTimeout(() => noiseBurst(.6, 6000, .05), 380); },
};
function engine(d = 1.2, rising = false) {
  const a = ac(); if (!a) return; const s = a.createBufferSource(); s.buffer = getNoise(a); s.loop = true;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(rising ? 300 : 1000, a.currentTime); f.frequency.linearRampToValueAtTime(rising ? 1200 : 220, a.currentTime + d);
  const g = a.createGain(); g.gain.setValueAtTime(.0001, a.currentTime); g.gain.linearRampToValueAtTime(.13, a.currentTime + .25); g.gain.linearRampToValueAtTime(.0001, a.currentTime + d);
  s.connect(f); f.connect(g); g.connect(a.destination); s.start(); s.stop(a.currentTime + d + .05);
}
/* character voices: little babble blips, a different pitch and timbre for everyone */
const VOICE = { You: { f: 140, w: 'sawtooth' }, Lumi: { f: 330, w: 'triangle' }, Kai: { f: 175, w: 'sawtooth' }, Sela: { f: 290, w: 'triangle' }, Orin: { f: 125, w: 'sawtooth' }, Pip: { f: 430, w: 'square' }, Dax: { f: 160, w: 'square' }, Crew: { f: 220, w: 'triangle' } };
function voiceBlip(name) {
  const a = ac(); if (!a) return; const v = VOICE[name] || { f: 240, w: 'triangle' };
  const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime, fr = v.f * R(.85, 1.3);
  o.type = v.w; o.frequency.setValueAtTime(fr, t); o.frequency.linearRampToValueAtTime(fr * R(.85, 1.15), t + .07);
  f.type = 'bandpass'; f.frequency.value = R(650, 1700); f.Q.value = 2.5;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.16, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .08);
  o.connect(f); f.connect(g); g.connect(a.destination); o.start(t); o.stop(t + .09);
}

/* ---------- state & save ---------- */
const SAVE = 'sms_station_v1';
let S;
function fresh() {
  return {
    day: 1, credits: 80, parts: 10, food: 12, rep: 2.5, morale: 70, heat: 0,
    crew: [{ name: 'You', role: 'Captain', cid: null }],
    // slots: 8 around the hub; workshop starts docked at the west port
    slots: [null, null, null, { kind: 'room', type: 'workshop', lvl: 1 }, null, null, null, null],
    gems: 0, up: {}, karma: [], risks: [], flags: {}, shopRuns: 0, catchesLeft: 3, ark: 0,
    log: []
  };
}
function save() { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { } }
function load() { try { const t = localStorage.getItem(SAVE); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
const clampRep = v => Math.max(0, Math.min(5, Math.round(v * 10) / 10));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- rooms ---------- */
const ROOMS = {
  workshop: { name: 'Workshop', icon: '🔧', desc: 'Repair counter. Serve customers for credits.', out: l => ({}) , power: 1 },
  greenhouse: { name: 'Greenhouse', icon: '🌱', desc: 'Grows food every night.', out: l => ({ food: 2 + l }), power: 1 },
  kitchen: { name: 'Pizza Diner', icon: '🍕', desc: 'Feeds the crew and sells slices.', out: l => ({ food: 1 + l, credits: 8 * l }), power: 1 },
  quarters: { name: 'Crew Quarters', icon: '🛏', desc: 'Beds for more crew.', out: l => ({}), cap: l => 2 + l, power: 1 },
  medbay: { name: 'Medbay', icon: '➕', desc: 'Keeps crew healthy and happy.', out: l => ({ morale: 3 + 2 * l }), power: 1 },
  barn: { name: 'Cow Barn', icon: '🐄', desc: 'Milk and cheese for the station.', out: l => ({ food: 1 + l, credits: 4 * l }), power: 1 },
  armory: { name: 'Armory', icon: '🛡', desc: 'Turrets. Raiders and meteors do less harm.', out: l => ({}), power: 1 },
  reactor: { name: 'Reactor', icon: '⚡', desc: 'More power for your rooms.', out: l => ({}), powerGen: l => 2 + l, power: 0 },
};
const HAZ = {
  goo: { name: 'Alien goo', tool: 'flame', tint: 'rgba(120,220,60,.25)', line: 'Something is growing in there…' },
  fire: { name: 'Fire', tool: 'hose', tint: 'rgba(255,120,40,.25)', line: 'Smoke pouring out of the hatch!' },
  ice: { name: 'Ice', tool: 'heat', tint: 'rgba(120,200,255,.25)', line: 'It\'s frozen solid inside.' },
};
const TOOLS = { flame: { name: 'Flamethrower', icon: '🔥' }, hose: { name: 'Hose', icon: '💧' }, heat: { name: 'Heater', icon: '♨️' } };
const UPS = [
  { id: 'claw', name: 'Claw Motor', cost: 60, parts: 10, desc: '+1 claw shot every day.' },
  { id: 'scanner', name: 'Hologram Scanner', cost: 70, parts: 8, desc: 'See what\'s inside drifting modules. Auto-scans items at the counter.' },
  { id: 'washer', name: 'Pressure Washer', cost: 60, parts: 6, desc: 'Clear hazards and grime faster.' },
  { id: 'shield', name: 'Shield Dome', cost: 160, parts: 25, desc: 'Meteor showers bounce off.' },
  { id: 'beacon', name: 'Station Beacon', cost: 220, parts: 30, desc: '+1 customer a day and +25% pay.' },
];
const CREW_ROLES = ['Scrubber', 'Tinkerer', 'Scout', 'Medic', 'Cook', 'Guard', 'Engineer', 'Farmer'];
const NAMES = ['Mira', 'Juno', 'Tavi', 'Ezra', 'Rhea', 'Coby', 'Ivy', 'Wren', 'Nova', 'Orla', 'Bo', 'Kip', 'Zia', 'Lev', 'Ash', 'Remy'];

function powerGen() { return 3 + S.crew.filter(c => c.role === 'Engineer').length + S.slots.reduce((s, m) => s + (m && m.kind === 'room' && m.type === 'reactor' ? ROOMS.reactor.powerGen(m.lvl) : 0), 0); }
function powerUse() { return S.slots.reduce((s, m) => s + (m && m.kind === 'room' ? (ROOMS[m.type].power || 0) : 0), 0); }
function crewCap() { return 3 + S.slots.reduce((s, m) => s + (m && m.kind === 'room' && m.type === 'quarters' ? ROOMS.quarters.cap(m.lvl) : 0), 0); }
function roomsBuilt() { return S.slots.filter(m => m && m.kind === 'room').length; }
function hasRoom(t) { return S.slots.some(m => m && m.kind === 'room' && m.type === t); }
function arkReady() { // the long goal: be ready for the refugee ark
  const r = Math.min(1, roomsBuilt() / 8) * 40 + Math.min(1, S.crew.length / 10) * 30 + Math.min(1, S.food / 40) * 15 + Math.min(1, S.rep / 4) * 15;
  return Math.round(r);
}

/* ---------- HUD ---------- */
function hud() {
  $('#hDay').textContent = 'DAY ' + S.day;
  $('#hCr').textContent = S.credits;
  $('#hPa').textContent = S.parts;
  $('#hFo').textContent = S.food;
  $('#hGe').textContent = S.gems || 0;
  $('#hCw').textContent = S.crew.length + '/' + crewCap();
  const pu = powerUse(), pg = powerGen();
  $('#hPw').textContent = pu + '/' + pg; $('#hPw').parentElement.classList.toggle('warn', pu > pg);
  $('#hRp').textContent = S.rep.toFixed(1);
  $('#hMo').textContent = Math.round(S.morale);
  $('#arkFill').style.width = arkReady() + '%'; $('#arkPct').textContent = arkReady() + '%';
}
function floatText(txt, color, el) {
  const r = (el || $('#hCr')).getBoundingClientRect(), a = app.getBoundingClientRect();
  const f = document.createElement('div'); f.className = 'float'; f.textContent = txt; f.style.color = color;
  f.style.left = (r.left - a.left) + 'px'; f.style.top = (r.bottom - a.top + 4) + 'px'; app.appendChild(f); setTimeout(() => f.remove(), 1300);
}
let dayEarn = 0;
function earn(n) { if (!n) return; S.credits += n; dayEarn += n; hud(); floatText((n > 0 ? '+' : '−') + Math.abs(n) + '¢', n > 0 ? '#ffd76a' : '#ff6b76', $('#hCr')); if (n > 0) sfx.coin(); }
function gain(key, n, el) { if (!n) return; S[key] += n; hud(); const col = { parts: '#bfe3ff', food: '#a6f5c9', morale: '#ffb3e6' }[key] || '#fff'; floatText((n > 0 ? '+' : '−') + Math.abs(n) + ' ' + key, col, el || $('#hCr')); }
function repUp(d) { S.rep = clampRep(S.rep + d); hud(); if (Math.abs(d) >= .3) floatText((d > 0 ? '+' : '−') + '★', d > 0 ? '#9fe0ff' : '#ff6b76', $('#hRp')); }
function toast(t, ms = 1800) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), ms); }

/* ---------- dialogue: chat bubbles in the shop, subtitles elsewhere ---------- */
let sayTok = 0;
async function say(text, hold = 1800) {
  const i = text.indexOf(': '), named = i > 0 && i < 16, who = named ? text.slice(0, i) : '', body = named ? text.slice(i + 2) : text;
  if (named && $('#shopView').classList.contains('on')) return bubble(who, body, hold);
  const s = $('#sub');
  s.innerHTML = named ? `<span class="nm">${who}</span>${body}` : text; s.classList.add('show');
  if (named) { for (let k = 0; k < Math.min(8, body.length / 3); k++) setTimeout(() => voiceBlip(who), k * 70); }
  await wait(hold);
}
async function bubble(who, body, hold) {
  const tok = ++sayTok, me = who === 'You', b = $('#bub');
  const tb = $('#topbar'); if (tb) b.style.top = (tb.getBoundingClientRect().bottom - app.getBoundingClientRect().top + 12) + 'px';
  b.className = me ? 'me' : 'them'; b.querySelector('.nm').textContent = me ? 'YOU' : who.toUpperCase();
  const tEl = b.querySelector('.t'), rEl = b.querySelector('.r'); tEl.textContent = ''; rEl.textContent = body;
  void b.offsetWidth; b.classList.add('show'); sfx.pop();
  if (!me) { const c = $('#cust'); c.classList.remove('talk'); void c.offsetWidth; c.classList.add('talk'); }
  const CH = 24;
  for (let k = 0; k < body.length; k++) {
    if (tok !== sayTok) return;
    tEl.textContent = body.slice(0, k + 1); rEl.textContent = body.slice(k + 1);
    if (k % 3 === 0 && /[a-z0-9]/i.test(body[k])) voiceBlip(who);
    await wait(/[.!?,]/.test(body[k]) ? CH * 4 : CH);
  }
  if (!me) $('#cust').classList.remove('talk');
  await wait(Math.max(650, hold - body.length * CH));
}
function unsay() { sayTok++; $('#sub').classList.remove('show'); $('#bub').classList.remove('show'); const c = $('#cust'); if (c) c.classList.remove('talk'); }
function hint(t) { $('#hint').textContent = t || ''; if (t && !$('#shopView').classList.contains('on')) unsay(); }

/* ---------- choice cards (glass cards from the ads) ---------- */
const ICON = {
  heart: '<svg viewBox="0 0 64 64"><path d="M32 46C14 34 12 20 20 15c6-4 10-1 12 4 2-5 6-8 12-4 8 5 6 19-12 31z"/><path d="M10 54c6-4 12-5 18-3l12 1c3 0 3 4 0 4H30"/></svg>',
  coins: '<svg viewBox="0 0 64 64"><ellipse cx="24" cy="18" rx="13" ry="5"/><path d="M11 18v8c0 3 6 5 13 5s13-2 13-5v-8M11 26v8c0 3 6 5 13 5s13-2 13-5v-8M11 34v8c0 3 6 5 13 5s13-2 13-5v-8"/><rect x="34" y="36" width="24" height="16" rx="3"/><path d="M34 42h24"/></svg>',
  spray: '<svg viewBox="0 0 64 64"><rect x="18" y="28" width="22" height="28" rx="5"/><path d="M23 28v-9h12l9 5v-6M24 38h10"/><path d="M48 14l7-3M48 20h8M48 26l7 3"/></svg>',
  glove: '<svg viewBox="0 0 64 64"><path d="M20 56V30c0-3 5-3 5 0V16c0-3 5-3 5 0v-4c0-3 5-3 5 0v4c0-3 5-3 5 0v16c2-5 8-4 7 1l-4 13c-2 6-6 10-12 10z"/><path d="M20 48h20"/></svg>',
  piggy: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="36" rx="20" ry="15"/><path d="M22 23l-3-8 9 5M24 50v6M40 50v6M28 22h8M52 33h5v6h-5"/><circle cx="41" cy="32" r="1.5"/></svg>',
  shop: '<svg viewBox="0 0 64 64"><path d="M10 30h40l-5-12H15zM14 30v24h32V30"/><rect x="25" y="40" width="12" height="14"/><path d="M52 18V4M46 10l6-6 6 6"/></svg>',
  shield: '<svg viewBox="0 0 64 64"><path d="M32 8l20 8v14c0 14-9 22-20 26-11-4-20-12-20-26V16z"/><path d="M24 31l6 6 11-12"/></svg>',
  wrench: '<svg viewBox="0 0 64 64"><path d="M44 10a10 10 0 0 0-9 14L12 47a4 4 0 0 0 6 6l23-23a10 10 0 0 0 14-9l-6 6-6-2-2-6z"/></svg>',
  door: '<svg viewBox="0 0 64 64"><rect x="16" y="8" width="32" height="48" rx="3"/><circle cx="40" cy="33" r="2"/><path d="M8 56h48"/></svg>',
  lock: '<svg viewBox="0 0 64 64"><rect x="14" y="28" width="36" height="26" rx="4"/><path d="M22 28v-8a10 10 0 0 1 20 0v8"/><circle cx="32" cy="41" r="3"/></svg>',
  cut: '<svg viewBox="0 0 64 64"><circle cx="18" cy="46" r="7"/><circle cx="46" cy="46" r="7"/><path d="M23 41L48 10M41 41L16 10"/></svg>',
  fight: '<svg viewBox="0 0 64 64"><path d="M12 52l26-26M38 26l6-14 8 8-14 6M18 40l6 6"/><path d="M52 52L26 26"/></svg>',
  crown: '<svg viewBox="0 0 64 64"><path d="M10 46l4-26 12 12 6-16 6 16 12-12 4 26z"/><path d="M10 52h44"/></svg>',
  food: '<svg viewBox="0 0 64 64"><path d="M14 30h36c0 12-8 20-18 20S14 42 14 30z"/><path d="M24 22c0-6 4-6 4-12M34 22c0-6 4-6 4-12"/></svg>',
  bolt: '<svg viewBox="0 0 64 64"><path d="M36 6L14 36h16l-4 22 24-32H34z"/></svg>',
  rocket: '<svg viewBox="0 0 64 64"><path d="M32 6c10 8 14 20 12 34H20C18 26 22 14 32 6z"/><circle cx="32" cy="24" r="5"/><path d="M20 40l-8 10h12M44 40l8 10H40M28 46v10M36 46v10"/></svg>',
  gem: '<svg viewBox="0 0 64 64"><path d="M32 6l18 22-18 30-18-30z"/><path d="M14 28h36M32 6l-7 22 7 30 7-30z"/></svg>',
  ear: '<svg viewBox="0 0 64 64"><path d="M20 26a14 14 0 0 1 28 0c0 10-10 12-10 22a8 8 0 0 1-16 0"/><path d="M28 28a6 6 0 0 1 12 0"/></svg>',
};
/* button states everywhere: green glow = you can do it, red = decline / can't afford */
function lack(txt) {
  if (!S || !txt) return '';
  const c = txt.match(/−(\d+)¢/), p = txt.match(/−(\d+) parts/), f = txt.match(/−(\d+) food/);
  if (c && S.credits < +c[1]) return `Need ${+c[1] - S.credits}¢ more`;
  if (p && S.parts < +p[1]) return `Need ${+p[1] - S.parts} more parts`;
  if (f && S.food < +f[1]) return 'Not enough food';
  return '';
}
function deny(el, msg) { sfx.bad(); el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 320 }); if (msg) toast(msg, 1800); }
function choose(prompt, opts) {
  return new Promise(res => {
    const o = $('#choice'); o.querySelector('.q').innerHTML = prompt;
    const w = o.querySelector('.cards');
    let why = opts.map(op => lack(op.s)); if (why.every(Boolean)) why = why.map(() => '');
    w.innerHTML = opts.map((op, i) => { const st = why[i] ? 'nope' : /^(not now|pass|decline|close|cancel)$/i.test(op.t) ? 'no' : 'ok'; return `<button class="card ${st} ${op.warn ? 'warn' : ''}" data-i="${i}"><div class="ic">${ICON[op.icon] || ICON.wrench}</div><div class="ct">${op.t}</div>${op.s ? `<div class="cs">${op.s}</div>` : ''}<div class="sel">${why[i] ? why[i].toUpperCase() : 'SELECT'}</div></button>`; }).join('');
    o.classList.add('show'); sfx.whoosh(); let done = false;
    w.querySelectorAll('.card').forEach(b => b.onclick = () => { if (done) return; if (b.classList.contains('nope')) { deny(b, why[+b.dataset.i]); return; } done = true; sfx.click(); b.classList.add('picked'); setTimeout(() => { o.classList.remove('show'); res(+b.dataset.i); }, 380); });
  });
}
function flash(col = '#fff3d6') { const f = document.createElement('div'); f.style.cssText = `position:absolute;inset:0;background:${col};z-index:44;pointer-events:none`; app.appendChild(f); f.animate([{ opacity: .5 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' }).finished.then(() => f.remove()); }
function shake() { app.classList.add('shake'); setTimeout(() => app.classList.remove('shake'), 400); }

/* ---------- particles (shared fx canvas) ---------- */
const fx = $('#fx'), fctx = fx.getContext('2d');
let parts = [], beam = null;
function fxSize() { const r = app.getBoundingClientRect(); fx.width = r.width * DPR; fx.height = r.height * DPR; }
function spawn(x, y, n, kind) {
  for (let i = 0; i < n; i++) {
    const spark = kind === 'spark' || kind === 'fire', a = spark ? R(0, Math.PI * 2) : R(-Math.PI * .95, -Math.PI * .05), sp = spark ? R(1.5, 5) : R(1, 4.5);
    const col = kind === 'fire' ? pick(['#ffd27a', '#ff8a3d', '#ff5a3a']) : kind === 'spark' ? pick(['#ffd27a', '#ffb547', '#fff']) : kind === 'goo' ? pick(['#9cf05a', '#5fbf3a', '#c8ff8a']) : kind === 'ice' ? pick(['#e6f6ff', '#9fe0ff', '#ffffff']) : kind === 'gold' ? pick(['#ffd76a', '#ffe9a8']) : pick(['#e6f6ff', '#9fe0ff', '#ffffff']);
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: R(18, 34), max: 34, size: spark ? R(1, 2.6) : R(1.5, 3.8), c: col, g: kind === 'fire' ? -.05 : spark ? .15 : .22 });
  }
}
function fxLoop() {
  fctx.setTransform(DPR, 0, 0, DPR, 0, 0); fctx.clearRect(0, 0, fx.width, fx.height);
  if (beam && beam.life-- > 0) { const g = fctx.createLinearGradient(beam.x0, beam.y0, beam.x1, beam.y1); g.addColorStop(0, beam.c0 || '#9fe0ff00'); g.addColorStop(1, beam.c1 || '#e6f6ffdd'); fctx.strokeStyle = g; fctx.lineWidth = 9; fctx.lineCap = 'round'; fctx.beginPath(); fctx.moveTo(beam.x0, beam.y0); fctx.lineTo(beam.x1, beam.y1); fctx.stroke(); fctx.lineWidth = 3; fctx.strokeStyle = '#ffffffcc'; fctx.stroke(); }
  parts = parts.filter(p => p.life > 0); for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--; fctx.globalAlpha = Math.max(0, p.life / p.max); fctx.fillStyle = p.c; fctx.beginPath(); fctx.arc(p.x, p.y, p.size, 0, 7); fctx.fill(); }
  fctx.globalAlpha = 1; requestAnimationFrame(fxLoop);
}
const toApp = (cx, cy) => { const a = app.getBoundingClientRect(); return [cx - a.left, cy - a.top]; };

/* ---------- views ---------- */
function show(view) { $$('.view').forEach(v => v.classList.toggle('on', v.id === view)); if (typeof GLFX !== 'undefined' && GLFX) GLFX.setScene(view === 'shopView' ? 'shop' : view === 'clearView' ? 'clear' : null); }
async function dayCard(t, sub) { const d = $('#daycard'); d.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); d.classList.add('show'); sfx.whoosh(); await wait(1200); d.classList.remove('show'); await wait(350); }
