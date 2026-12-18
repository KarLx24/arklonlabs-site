/* ===== boot, title, buttons ===== */
$('#btnClaw').onclick = () => { sfx.click(); openCatch(); };
$('#btnShop').onclick = () => { sfx.click(); openCounters(); };
$('#btnCrew').onclick = () => { sfx.click(); openCrew(); };
$('#btnEnd').onclick = () => { sfx.click(); endDay(); };
$('#mute').onclick = () => { muted = !muted; if (muted) loopOff(); $('#mute').textContent = muted ? '🔇' : '🔊'; };
$('#stationView').addEventListener('pointerdown', e => { if (!e.target.closest('.slot') && !e.target.closest('#panel')) closePanel(); });

function showTitle() {
  const saved = load(); S = saved || fresh();
  const t = $('#title');
  t.innerHTML = `<div class="tower"><img src="art/space.webp" alt="" style="height:100%;object-fit:cover;bottom:0"><img src="art/hub.webp" alt="" style="width:62%;left:19%;bottom:auto;top:22%;filter:drop-shadow(0 20px 30px #000)"></div>
   <h1>SPACE<br>MAINTENANCE<br>STATION</h1><h2>CATCH · CLEAR · BUILD · SERVE · DECIDE</h2>
   ${saved ? `<button class="btn" id="cont">CONTINUE · DAY ${saved.day}</button><button class="btn ghost" id="neu">Start a new station</button>` : `<button class="btn" id="neu">START</button>`}<div style="height:18px;flex:none"></div>`;
  t.classList.add('show');
  const go = async (isNew) => {
    ac(); sfx.click(); t.classList.remove('show'); hud(); show('stationView'); renderStation();
    if (isNew) await intro();
    await dayCard('DAY ' + S.day, 'STATION DAY');
    if (S.day === 1 && isNew) toast('Tap 🦾 Claw to catch your first module', 3200);
  };
  const c = t.querySelector('#cont'); if (c) c.onclick = () => go(false);
  t.querySelector('#neu').onclick = () => { S = fresh(); save(); go(true); };
}
async function intro() {
  await choose(comic('Earth ran out of almost everything. You spent your last credits on a broken maintenance station at the edge of the system.'), [{ icon: 'rocket', t: 'Keep Going', s: '' }]);
  await choose(comic('Then the message came: an ark carrying 100,000 refugees is on its way. Your station is the only dock for light-years.'), [{ icon: 'heart', t: 'Get Ready', s: '' }]);
  await choose(comic('Catch drifting modules with the claw. Clear what\'s inside. Build rooms. Fix things for strangers. Make hard calls at night.') + '<small>Fill the ARK READY bar to 100%.</small>', [{ icon: 'wrench', t: 'Let\'s Go', s: '' }]);
}

window.addEventListener('resize', () => { fxSize(); layoutScene(); if ($('#stationView').classList.contains('on')) renderStation(); });
fxSize(); requestAnimationFrame(fxLoop);
preload().then(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 500); showTitle(); });
