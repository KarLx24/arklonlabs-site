/* ===== 3D claw (three.js), drawn over the 2D catch canvas in screen pixels =====
   Orthographic camera in pixel space, so the claw lines up exactly with the game's 2D hit-testing. */
const C3 = { ok: false };
function claw3dInit(W, H) {
  if (C3.ok) { claw3dSize(W, H); return true; }
  if (typeof THREE === 'undefined') return false;
  const cv = $('#claw3d');
  let r; try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return false; }
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setClearColor(0x000000, 0);
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .95;
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, W / H, 1, 20000);
  s.environment = envMap(r);
  s.add(new THREE.HemisphereLight(0xaad8ff, 0x2a1420, 1.0));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(.6, .9, 1); s.add(key);
  const rim = new THREE.DirectionalLight(0xff9a50, .9); rim.position.set(-1, -.6, .4); s.add(rim);
  const fill = new THREE.DirectionalLight(0x7fc8ff, .6); fill.position.set(1, -.2, -.6); s.add(fill);
  const M = (c, m, ro, em) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: ro, emissive: em || 0x000000 });
  const steel = M(0xaab6c6, .7, .3), chrome = M(0xc9d3df, .85, .16), dark = M(0x34405a, .5, .42), orange = M(0xff8a3d, .25, .4, 0x401800), glowM = new THREE.MeshBasicMaterial({ color: 0x7fe0ff });
  const root = new THREE.Group(); s.add(root);
  // base turret
  const base = new THREE.Group(); root.add(base);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(.62, .78, .34, 6), dark); plinth.rotation.x = .35; base.add(plinth);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.79, .79, .08, 6), orange); band.position.y = -.05; band.rotation.x = .35; base.add(band);
  const lights = []; for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), glowM.clone()); l.position.set(-.35 + i * .35, -.02, .62); base.add(l); lights.push(l); }
  // swing pivot + arm
  const pivot = new THREE.Group(); pivot.position.y = .12; base.add(pivot);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 16), chrome); pivot.add(ball);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.3, .06, 10, 24), orange); collar.rotation.x = Math.PI / 2; collar.position.y = .12; pivot.add(collar);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(.17, .2, .9, 20), steel); sleeve.position.y = .55; pivot.add(sleeve);
  const tubeA = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 1, 16), chrome), tubeB = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, 1, 14), steel);
  pivot.add(tubeA, tubeB);
  const stripeA = new THREE.Mesh(new THREE.CylinderGeometry(.125, .125, .05, 16), orange), stripeB = stripeA.clone(); pivot.add(stripeA, stripeB);
  // gripper head
  const head = new THREE.Group(); head.scale.setScalar(1.4); pivot.add(head);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.24, .3, .26, 20), dark); head.add(hub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .06, 20), orange); cap.position.y = -.12; head.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.27, .035, 8, 28), glowM.clone()); ring.rotation.x = Math.PI / 2; ring.position.y = .02; head.add(ring);
  const fingers = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.rotation.y = i * Math.PI * 2 / 3 + .4; head.add(g);
    const k = new THREE.Group(); k.position.set(.2, .1, 0); g.add(k);
    const a = new THREE.Mesh(new THREE.BoxGeometry(.13, .42, .18), steel); a.position.y = .2; k.add(a);
    const kn = new THREE.Mesh(new THREE.SphereGeometry(.095, 12, 10), orange); kn.position.y = .42; k.add(kn);
    const b = new THREE.Group(); b.position.y = .42; k.add(b);
    const bm = new THREE.Mesh(new THREE.BoxGeometry(.12, .32, .16), chrome); bm.position.y = .15; b.add(bm);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.08, .16, 8), dark); tip.position.y = .36; b.add(tip);
    fingers.push({ k, b });
  }
  Object.assign(C3, { ok: true, r, s, cam, root, base, pivot, head, tubeA, tubeB, stripeA, stripeB, sleeve, ring, lights, fingers, grip: .2, kick: 0, spin: 0 });
  claw3dSize(W, H); return true;
}
function claw3dSize(W, H) {
  C3.r.setSize(W, H, false); const d = (H / 2) / Math.tan(THREE.MathUtils.degToRad(C3.cam.fov / 2));
  C3.cam.aspect = W / H; C3.cam.position.set(W / 2, -H / 2, d); C3.cam.lookAt(W / 2, -H / 2, 0); C3.cam.far = d * 4; C3.cam.updateProjectionMatrix();
}
/* a soft space-station environment for reflections: deep blue above, warm deck glow below, bright window strips */
function envMap(r) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#0b1a3a'); g.addColorStop(.45, '#3c6fa8'); g.addColorStop(.55, '#9fd0ff'); g.addColorStop(.7, '#2a3550'); g.addColorStop(1, '#5a3420');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#ffffff'; [[20, 40], [90, 36], [160, 42], [215, 38]].forEach(([a, b]) => x.fillRect(a, b, 26, 10));
  x.fillStyle = '#ffb060'; x.fillRect(0, 100, 256, 4);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding;
  const pm = new THREE.PMREMGenerator(r), e = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose(); return e;
}
/* ---------- 3D space rocks, gold ore and mines, kept in step with the 2D game objects ---------- */
function rand(seed) { let a = Math.floor(seed * 1e9) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rockGeo(seed, gold) {
  const g = new THREE.SphereGeometry(1, 56, 40), p = g.attributes.position, rn = rand(seed), cols = [];
  const bumps = []; for (let i = 0; i < 9; i++) bumps.push([new THREE.Vector3(rn() - .5, rn() - .5, rn() - .5).normalize(), .1 + rn() * .25, rn() < .5 ? -1 : 1]);
  const craters = []; for (let i = 0; i < 5; i++) craters.push([new THREE.Vector3(rn() - .5, rn() - .5, rn() - .5).normalize(), .18 + rn() * .2]);
  const ore = []; for (let i = 0; i < 16; i++) ore.push(new THREE.Vector3(rn() - .5, rn() - .5, rn() - .5).normalize());
  const sq = [1 + (rn() - .5) * .5, 1 + (rn() - .5) * .4, 1 + (rn() - .5) * .5];
  const v = new THREE.Vector3(), base = gold ? new THREE.Color(0x3a281c) : new THREE.Color(0x585f6c), dark = gold ? new THREE.Color(0x160e09) : new THREE.Color(0x1f232b), au = new THREE.Color(0xffc640);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let r = 1;
    for (const [d, w, s] of bumps) { const k = n.dot(d); if (k > 1 - w) r += s * .09 * (k - (1 - w)) / w; }
    let cr = 0; for (const [d, w] of craters) { const k = n.dot(d); if (k > 1 - w) { const q = (k - (1 - w)) / w; r -= .1 * Math.sin(q * Math.PI) * (q < .7 ? 1 : -.4); cr = Math.max(cr, q); } }
    const nz = (f, o) => Math.sin(n.x * f + o) * Math.sin(n.y * f * 1.13 + o * 1.7) * Math.sin(n.z * f * .91 + o * 2.3);
    const det = nz(7, seed * 30) * .06 + nz(15, seed * 11) * .035 + nz(31, seed * 5) * .018 + nz(63, seed * 3) * .008;
    r += det;
    v.copy(n).multiplyScalar(r); v.x *= sq[0]; v.y *= sq[1]; v.z *= sq[2]; p.setXYZ(i, v.x, v.y, v.z);
    const c = base.clone().lerp(dark, Math.max(0, Math.min(1, cr * 1.1 + (1 - r) * 2.5 - det * 4 + .15)));
    if (gold) for (const d of ore) { const k = n.dot(d); if (k > .975) c.lerp(au, Math.min(1, (k - .975) / .012)); }
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
}
function mineMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(.62, 28, 20), new THREE.MeshStandardMaterial({ color: 0x5a1f22, metalness: .6, roughness: .35 })); g.add(body);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.63, .06, 10, 32), new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: .8, roughness: .3 })); band.rotation.x = Math.PI / 2; g.add(band);
  const spikeM = new THREE.MeshStandardMaterial({ color: 0xc9d1dc, metalness: .85, roughness: .25 });
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [.7, .7, 0], [-.7, .7, 0], [.7, -.7, 0], [-.7, -.7, 0], [0, .7, .7], [0, -.7, .7], [0, .7, -.7], [0, -.7, -.7]];
  for (const d of dirs) { const v = new THREE.Vector3(...d).normalize(); const sp = new THREE.Mesh(new THREE.ConeGeometry(.1, .42, 10), spikeM); sp.position.copy(v.clone().multiplyScalar(.78)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); g.add(sp); const tip = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4050 })); tip.position.copy(v.clone().multiplyScalar(1.0)); g.add(tip); }
  const core = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff3b4a })); core.position.z = .55; g.add(core); g.userData.core = core;
  return g;
}
const ROCK_MAT = { scrap: null, gold: null };
function objMesh(o) {
  if (o.kind === 'mine') return mineMesh();
  const gold = o.kind === 'gold';
  if (!ROCK_MAT[o.kind]) ROCK_MAT[o.kind] = new THREE.MeshStandardMaterial({ vertexColors: true, color: gold ? 0x9a9a9a : 0x5c5c5c, metalness: gold ? .3 : .1, roughness: gold ? .6 : .95, envMapIntensity: .25 });
  return new THREE.Mesh(rockGeo(o.seed, gold), ROCK_MAT[o.kind]);
}
function claw3dObjs(t) {
  if (!C3.objs) { C3.objs = new Map(); C3.objRoot = new THREE.Group(); C3.s.add(C3.objRoot); }
  const live = new Set();
  for (const o of CC.objs) {
    if (!/^(scrap|gold|mine)$/.test(o.kind)) continue; live.add(o);
    let m = C3.objs.get(o); if (!m) { m = objMesh(o); m.userData.rx = (o.seed - .5) * 1.6; m.userData.ry = .4 + o.seed; C3.objRoot.add(m); C3.objs.set(o, m); }
    const r = (o.kind === 'mine' ? o.w / 2 * .82 : o.w / 2);
    m.position.set(o.x, -o.y, 0); m.scale.setScalar(r);
    m.rotation.set(t * m.userData.rx + o.seed * 6, t * m.userData.ry, -o.rot);
    if (m.userData.core) m.userData.core.material.color.setHex(Math.floor(t * 4) % 2 ? 0xff3b4a : 0x5a1018);
  }
  for (const [o, m] of C3.objs) if (!live.has(o)) { C3.objRoot.remove(m); if (m.geometry) m.geometry.dispose(); C3.objs.delete(o); }
}
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
function claw3dRender(g, arm, dt) {
  const u = g.armW, t = CC.t;
  C3.root.position.set(g.bx, -(g.by), 0); C3.root.scale.setScalar(u); C3.root.rotation.x = -.38;
  // swing: pivot turns with the arm; base turns a little, like the 2D version
  C3.pivot.rotation.z = -arm.ang * .65; C3.base.rotation.z = -arm.ang * .35;
  // recoil kick when firing, settling smoothly
  C3.kick = damp(C3.kick, 0, 9, dt); C3.base.position.y = -C3.kick * .12;
  const L = arm.len / u; // extension in claw units
  const a0 = .95, la = L * .55, lb = L * .45;
  C3.tubeA.scale.y = Math.max(.001, la); C3.tubeA.position.y = a0 + la / 2; C3.tubeA.visible = L > .02;
  C3.tubeB.scale.y = Math.max(.001, lb); C3.tubeB.position.y = a0 + la + lb / 2; C3.tubeB.visible = L > .02;
  C3.stripeA.position.y = a0 + la; C3.stripeB.position.y = a0 + la + lb; C3.stripeA.visible = C3.stripeB.visible = L > .05;
  C3.head.position.y = a0 + L + .18;
  // fingers: smooth open/close with a damped spring
  const want = arm.state === 'out' ? 0 : arm.state === 'back' ? (arm.hold ? 1 : .55) : .22 + Math.sin(t * 2) * .04;
  C3.grip = damp(C3.grip, want, arm.state === 'back' ? 16 : 10, dt);
  C3.fingers.forEach(f => { f.k.rotation.z = -.55 + C3.grip * .62; f.b.rotation.z = -.15 + C3.grip * .75; });
  // head: slow idle spin, faster while flying
  C3.spin += dt * (arm.state === 'idle' ? .6 : 3.5); C3.head.rotation.y = C3.spin;
  C3.head.rotation.x = Math.sin(t * 1.3) * .08;
  const pulse = .5 + Math.sin(t * 6) * .5; C3.ring.material.color.setHSL(.53, 1, arm.state === 'idle' ? .45 + pulse * .15 : .7);
  C3.lights.forEach((l, i) => l.material.color.setHSL(arm.state === 'idle' ? .53 : .02, 1, (Math.floor(t * 4 + i) % 3 === 0) ? .7 : .3));
  claw3dObjs(t);
  C3.r.render(C3.s, C3.cam);
}
function claw3dKick() { C3.kick = 1; }
