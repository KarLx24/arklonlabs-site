/* Kyvern live face v6 (Aelun, 2026-11-12): reel look — electric-blue black-hole backdrop, icy streaking core (rays layer),
   voice-reactive streaks and a gentle glitch shimmer on voice peaks (al11z). Built on v5 (Aelun, 2026-11-11 evening) — real 3D layers from the Blender model (design B look).
   Karl: "black X and core outline, cheap lightning, pale flat shell, rings don't match B" -> rebuilt in real 3D.
   Layers (draft/live3/, made by design/blender/reactor_v7.py + pack.py):
     rings.webm  both broken chrome rings + crackling lightning, spinning; far half (top of the video) and near half (bottom)
     core.webm   the plasma core, looping
     shell_XX    the 4 shell quarters rendered at growing split amounts (real thickness and depth in the gaps)
   Draw order: nebula -> floor reflection -> far rings -> core -> shell -> near rings.
   Per phase: how far the quarters float apart (and breathe), ring speed, core energy. Everything on screen is rendered art. */
(function () {
  'use strict';
  // 04:26 (Karl): a button swaps UI 1 faces. Each face is a folder of rendered layers; the choice is kept and the page reloads with it.
  // 2026-11-16 (Karl): "remove rx-01 from the face in options ... the face would be the forms of Kyvern we would be designing later on." One form
  // for now; new forms get added here as they are designed. The sealed variant stays on disk (draft/face-v17/) but is no longer offered.
  var FACES = [{ id: 'open', name: 'Form I', note: 'Kyvern\u2019s current form', dir: 'draft/live4/' }];
  var FID = 'open'; try { FID = localStorage.getItem('kx.face') || 'open'; } catch (e) {}
  var FACE = FACES.filter(function (f) { return f.id === FID; })[0] || FACES[0];
  var BHLIVE = true, bhC = null, bhX = null;   // 2026-11-16: the black hole is always live (Karl: "We don't need the off black hole")
  window.KxFaces = { live: function () { return BHLIVE; }, setLive: function (v) { BHLIVE = !!v; try { localStorage.setItem('kx.bh', v ? '1' : '0'); } catch (e) {} }, list: FACES, current: FACE.id, set: function (id) { try { localStorage.setItem('kx.face', id); } catch (e) {} location.reload(); } };
  var BASE = FACE.dir;   // RX-01 locked redesign, Blender render v10 (2026-11-13). v8 layers stay in draft/live3/ for rollback.
  var Z = 0.95;                              // size of the reactor relative to the render (1 = sphere radius ~0.28 of screen height)
  var L = { ok: false, meta: null, shell: [], neb: null, bg: null, rings: null, core: null, rays: null };
  function img(src) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = BASE + src; }); }
  function vid(src) {
    return new Promise(function (res, rej) {
      var v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
      var done = false; function ok() { if (done) return; done = true; v.play().catch(function () {}); res(v); }
      v.addEventListener('canplaythrough', ok); v.addEventListener('canplay', function () { setTimeout(ok, 500); });
      v.addEventListener('error', function () { if (!done) { done = true; rej(new Error('video ' + src)); } });
      v.src = BASE + src; v.load();
    });
  }
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); })]); }
  // 2026-11-16 (Karl: "not that old face"): if Form I can't load (e.g. the UI server was restarting), keep retrying
  // instead of giving up; loopface.js shows Kyvern's forming animation meanwhile, never the old video face.
  var tries = 0;
  function loadOnce() { return timeout(fetch(BASE + 'layers.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('no layers'); return r.json(); }).then(function (meta) {
    L.meta = meta;
    return Promise.all([
      Promise.all(meta.shell.files.map(img)).then(function (a) { L.shell = a; }),
      meta.backdrop ? img(meta.backdrop.file).then(function (i) { L.bg = i; }, function () { L.bg = null; })
                    : img('nebula.png').then(function (i) { L.neb = i; }, function () { L.neb = null; }),
      meta.rays ? vid(meta.rays.file).then(function (v) { L.rays = v; }, function () { L.rays = null; }) : Promise.resolve(),
      vid(meta.rings.file).then(function (v) { L.rings = v; }),
      vid(meta.core.file).then(function (v) { L.core = v; })
    ]);
  }), 30000).then(function () { L.ok = true; return true; }); }
  var ready = new Promise(function (res) {
    (function attempt() {
      tries++;
      loadOnce().then(function () { res(true); }).catch(function (e) {
        console.warn('[kyvern live face] try ' + tries, e); L.ok = false;
        setTimeout(attempt, tries < 20 ? 3000 : 15000);
      });
    })();
  });

  // split = how far the quarters float apart (0 closed .. 1 fully apart), br = breathing, spin = ring speed (1 = 45 deg/s), core = energy
  var PH = {
    standby: { split: .03, br: 0 /* 2026-11-23 Karl: nothing drifts in standby (was .012) */, spin: .35, core: .6 },  wake: { split: .07, br: .01, spin: 2.2, core: 1.4 },
    listening: { split: .045, br: .012, spin: .6, core: .9 }, transcribing: { split: .06, br: .012, spin: .9, core: 1.0 },
    thinking: { split: .09, br: .02, spin: 1.3, core: 1.1 },  tool: { split: .12, br: .02, spin: 1.7, core: 1.1 },
    speaking: { split: .05, br: .01, spin: .8, core: 1.0 },   done: { split: .035, br: .01, spin: .7, core: .9 },
    error: { split: .015, br: .004, spin: .15, core: .5 },    diagnostics: { split: .55, br: .03, spin: 1.0, core: 1.2 }
  };
  var cur = { split: .03, br: .012, spin: .35, core: .6 }, t = 0, lastRate = { r: -1, c: -1, y: -1 }, glitchUntil = 0, lastGlitch = -9, prevSpeak = 0;
  var refl = document.createElement('canvas'), rx = refl.getContext('2d');
  var LABEL = { standby: 'STANDBY', wake: 'WAKE', listening: 'LISTENING', transcribing: 'TRANSCRIBING', thinking: 'THINKING', tool: 'WORKING', speaking: 'SPEAKING', done: 'DONE', error: 'CHECK', diagnostics: 'DIAGNOSTICS' }, lblP = '', lblA = 0, shellRot = 0, lowHold = false;
  try { document.fonts.load('600 20px "JetBrains Mono"'); } catch (e) {}

  // ===== 2026-11-18: the v3 opening and dive (Karl approved the preview: "AMAZING"). Timeline and energy shader in kxtransitions.js. =====
  // Opening: energy gathers and the core grows out of it, every shell quarter arrives as 9 plates that slide in and seat, the HUD track
  // draws itself, the rings snap on in 14 segments. Dive (click the core): each quarter opens on its own split with a small stagger,
  // the rings pull away and the view zooms into the core; closing plays the same curve backwards. Floating avatar and reduced motion skip both.
  // 2026-11-21 shrink to the floating avatar (Karl: "same idea for the energy ball, but the shell and ring is being magnetized to their
  // respective position instead ... Coming from different areas in the screen then magnetized to around the energy ball to their respective
  // position, locking and then doing a slow spin. Forming to the reactor Kyvern."). The backdrop dims; the energy ball glides down to where
  // the avatar sits and shrinks to its size; the four shell quarters and the rings break away to different parts of the screen, then are
  // pulled in like magnets (slow, then faster), each locks into its own place round the ball with a small seat and a soft glint, and the
  // assembled reactor does one slow spin. Then the avatar window takes over at the same spot.
  var shr = null, shrTrail = [];
  var introT = -1, diveTau = 0, diveDir = 0, fc = document.createElement('canvas'), fx = fc.getContext('2d');
  function RMOTION() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function KT() { return window.KxTrans; }
  function ringHalf(c, T, X, Y, R, rv, top) {
    var s = T.s, ra = T.ringA == null ? 1 : T.ringA, rs = T.ringS || 1, it = T.it, K = KT(); if (ra < .004) return;
    var sy = top ? 0 : R.h, mx = X(R.x + R.w / 2), my = Y(R.y + R.h / 2), ga = c.globalAlpha, w, h;
    if (it == null || !K || it >= K.TL.FORMED) { c.globalAlpha = ga * ra; w = R.w * s * rs; h = R.h * s * rs; c.drawImage(rv, 0, sy, R.w, R.h, mx - w / 2, my - h / 2, w, h); c.globalAlpha = ga; return; }
    var L_ = K.TL; if (it < L_.RING_T0) return;
    for (var k = 0; k < L_.RING_SEG; k++) {   // each segment: a wedge of the ring that slides in from outside and seats
      var e = K.eo((it - L_.RING_T0 - k * L_.RING_GAP) / L_.RING_DUR); if (e <= 0) continue;
      var a0 = -Math.PI / 2 + k / L_.RING_SEG * 6.2832, a1 = a0 + 6.2832 / L_.RING_SEG + .004, sc = 1 + .09 * (1 - e);
      c.save(); c.beginPath(); c.moveTo(mx, my); c.arc(mx, my, R.w * s, a0, a1); c.closePath(); c.clip();
      c.globalAlpha = ga * Math.min(1, e * 1.6) * ra; w = R.w * s * sc; h = R.h * s * sc; c.drawImage(rv, 0, sy, R.w, R.h, mx - w / 2, my - h / 2, w, h); c.restore();
    }
  }
  // one shell quarter at its own split; frames are motion-compensated (a quarter travels SHELL_PX per axis per unit of split) so the crossfade never doubles
  function quarterDraw(c, q, sp, X, Y, s, alpha) {
    var M = L.meta, S = M.shell, sps = S.splits, n = sps.length, qx = q & 1, qy = q >> 1, dx = qx ? 1 : -1, dy = qy ? 1 : -1, PX = KT().TL.SHELL_PX, ga = c.globalAlpha;
    var se = Math.max(0, Math.min(1, sp)), i = 0; while (i < n - 2 && se > sps[i + 1]) i++;
    var f = Math.max(0, Math.min(1, (se - sps[i]) / (sps[i + 1] - sps[i]))), hwF = S.w / 2;
    function put(k, a) { var im = L.shell[k], hw = (im.naturalWidth || S.w) / 2, off = (sp - sps[k]) * PX; c.globalAlpha = a; c.drawImage(im, qx * hw, qy * hw, hw, hw, X(S.x + qx * hwF + dx * off), Y(S.y + qy * hwF + dy * off), hwF * s, hwF * s); }
    put(i, ga * alpha); if (f > .01) put(i + 1, ga * alpha * f); c.globalAlpha = ga;
  }
  // the plate shift: a quarter drawn as 9 plates (3 bands x 3 sectors), each sliding in from outside and seating with a small overshoot
  function plates(c, T, q, sp, t0, X, Y) {
    var K = KT(), B = K.TL.BAND, s = T.s, it = T.it, Tx = T.x, Ty = T.y, qx = q & 1, qy = q >> 1, dx = qx ? 1 : -1, dy = qy ? 1 : -1, mid = Math.atan2(dy, dx), off = sp * K.TL.SHELL_PX * s, ox = Tx + dx * off, oy = Ty + dy * off, ga = c.globalAlpha;
    for (var b = 2; b >= 0; b--) for (var j = 0; j < 3; j++) {
      var jj = (q & 1) ^ (q >> 1) ? 2 - j : j, u = (it - t0 - b * .13 - jj * .09) / .7; if (u <= 0) continue;
      var e = K.back(u), k = 1 - e, a0 = mid - Math.PI / 4 + j * Math.PI / 6, a1 = a0 + Math.PI / 6, am = (a0 + a1) / 2, dth = (b === 1 ? -1 : 1) * .6 * k, dr = (150 + 95 * b) * s * k;
      c.save(); c.translate(Tx, Ty); c.rotate(dth); c.translate(Math.cos(am) * dr, Math.sin(am) * dr); c.translate(-Tx, -Ty);
      c.beginPath(); c.arc(ox, oy, B[b + 1] * s, a0, a1); c.arc(ox, oy, B[b] * s, a1, a0, true); c.closePath();
      c.save(); c.clip(); quarterDraw(c, q, sp, X, Y, s, Math.min(1, u * 3.2)); c.restore();
      var lit = Math.min(1, Math.abs(k) * 2.2 + (u < 1.25 ? .35 * (1 - K.ss((u - 1) / .25)) * (u >= 1 ? 1 : 0) : 0));   // edges glow while moving, a last glint as the plate seats
      if (lit > .01) {
        if (b === 2) { c.beginPath(); c.arc(ox, oy, 446 * s, a0, a1); c.arc(ox, oy, B[b] * s, a1, a0, true); c.closePath(); }
        c.globalAlpha = ga; c.strokeStyle = 'rgba(150,222,255,' + (.6 * lit).toFixed(3) + ')'; c.lineWidth = Math.max(1, 2.2 * s); c.stroke();
      }
      c.restore();
    }
  }
  // HUD track with ticks that draws itself round the shell during the opening, a green lock pip and a seam glint as each quarter seats
  function introHud(c, T, it) {
    var K = KT(), L_ = K.TL, s = T.s, Tx = T.x, Ty = T.y, hud = K.ss((it - 1.3) / .9) * (1 - K.ss((it - L_.FORMED - .2) / 1.1)); if (hud < .004) return;
    var R0 = 668 * s, sweep = K.ss((it - 1.4) / 2.7), srot = T.shellRot || 0; c.save(); c.lineCap = 'butt';
    c.strokeStyle = 'rgba(140,200,255,' + (.34 * hud).toFixed(3) + ')'; c.lineWidth = Math.max(1, 3.2 * s);
    c.beginPath(); c.arc(Tx, Ty, R0, -Math.PI / 2, -Math.PI / 2 + 6.2832 * sweep); c.stroke();
    c.strokeStyle = 'rgba(140,200,255,' + (.2 * hud).toFixed(3) + ')'; c.lineWidth = Math.max(1, s * 2);
    for (var k = 0; k < 72; k++) { if (k / 72 > sweep) break; var ang = -Math.PI / 2 + k / 72 * 6.2832, r1 = R0 + (k % 6 ? 9 : 20) * s; c.beginPath(); c.moveTo(Tx + Math.cos(ang) * (R0 + 4 * s), Ty + Math.sin(ang) * (R0 + 4 * s)); c.lineTo(Tx + Math.cos(ang) * r1, Ty + Math.sin(ang) * r1); c.stroke(); }
    var QA = [-.75, -.25, .75, .25];
    for (var q = 0; q < 4; q++) {
      var ld = it - (L_.QSTART[q] + L_.QTRAVEL), on = K.ss(ld / .25), pa = QA[q] * Math.PI + srot, px = Tx + Math.cos(pa) * (R0 - 22 * s), py = Ty + Math.sin(pa) * (R0 - 22 * s);
      c.fillStyle = on > 0 ? 'rgba(120,255,190,' + ((.25 + .6 * on) * hud).toFixed(3) + ')' : 'rgba(140,200,255,' + (.25 * hud).toFixed(3) + ')';
      c.save(); c.translate(px, py); c.rotate(pa); c.fillRect(-9 * s, -3.2 * s, 18 * s, 6.4 * s); c.restore();
      var gl = K.ss(ld / .12) * (1 - K.ss((ld - .12) / .7));
      if (gl > .004) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(170,225,255,' + (.5 * gl).toFixed(3) + ')'; c.lineWidth = Math.max(1, 3 * s);
        for (var e2 = -1; e2 <= 1; e2 += 2) { var sa = pa + e2 * Math.PI / 4; c.beginPath(); c.moveTo(Tx + Math.cos(sa) * 215 * s, Ty + Math.sin(sa) * 215 * s); c.lineTo(Tx + Math.cos(sa) * 440 * s, Ty + Math.sin(sa) * 440 * s); c.stroke(); } c.restore(); }
    }
    c.restore();
  }

  function setRate(v, key, r) { r = Math.max(.1, Math.min(4, r)); if (Math.abs(r - lastRate[key]) > .02) { lastRate[key] = r; try { v.playbackRate = r; } catch (e) {} } if (v.paused) v.play().catch(function () {}); }

  // Avatar only: turn a black-background video frame into light on transparency (alpha = brightest channel).
  function AVMODE() { return document.documentElement.classList.contains('avatar'); }
  var keyCv = document.createElement('canvas'), keyCx = keyCv.getContext('2d', { willReadFrequently: true });
  function lumaKey(v, w, h, c) {
    var d = c.getTransform ? c.getTransform().a : 1, kw = Math.max(2, Math.min(720, Math.round(w * d))), kh = Math.max(2, Math.round(kw * h / w));
    if (keyCv.width !== kw || keyCv.height !== kh) { keyCv.width = kw; keyCv.height = kh; }
    keyCx.globalCompositeOperation = 'copy'; keyCx.drawImage(v, 0, 0, kw, kh);
    var im = keyCx.getImageData(0, 0, kw, kh), p = im.data;
    for (var i = 0; i < p.length; i += 4) {
      var a = Math.max(p[i], p[i + 1], p[i + 2]);
      if (a < 6) { p[i + 3] = 0; continue; }
      var k = 255 / a; p[i] = p[i] * k; p[i + 1] = p[i + 1] * k; p[i + 2] = p[i + 2] * k; p[i + 3] = a;
    }
    keyCx.putImageData(im, 0, 0);
    return keyCv;
  }

  // all reactor layers, in screen space through transform T (x, y, s)
  function layers(c, T, sp, corePulse, coreGlow) {
    var M = L.meta, s = T.s, o_ = T.only, dF = !o_ || o_ === 'far', dC = !o_ || o_ === 'core', dS = !o_ || o_ === 'shell', dN = !o_ || o_ === 'near';   // 2026-11-21: one part at a time (shrink to avatar)
    function X(fx) { return T.x + (fx - M.center.x) * s; } function Y(fy) { return T.y + (fy - M.center.y) * s; }
    var R = M.rings, rv = L.rings, hasR = rv && rv.readyState >= 2;
    if (hasR && dF) ringHalf(c, T, X, Y, R, rv, true);                                                       // far half (2026-11-18: segments snap on in the opening, pull away in the dive)
    var C = M.core, cv = L.core;
    if (T.it != null && T.it < 6.5 && KT()) {   // 2026-11-18 opening: a soft ignition and the energy gathering into the seed the core grows from
      var K = KT(), it = T.it, e0x = X(C.x + C.w / 2), e0y = Y(C.y + C.h / 2);
      var ig = (.30 * K.ss((it - 1.2) / 1.5) - .16 * K.ss((it - 3.6) / 2.2)) * (1 - K.ss((it - 4.2) / 1.8));
      if (ig > .002) { c.save(); c.globalCompositeOperation = 'lighter'; var ign = c.createRadialGradient(e0x, e0y, 0, e0x, e0y, C.w * s * 1.5); ign.addColorStop(0, 'rgba(150,205,255,' + ig.toFixed(3) + ')'); ign.addColorStop(1, 'rgba(60,110,255,0)'); c.fillStyle = ign; c.beginPath(); c.arc(e0x, e0y, C.w * s * 1.5, 0, 6.2832); c.fill(); c.restore(); }
      var enA = K.ss((it - K.TL.E0) / .45) * (1 - K.ss((it - (K.TL.E0 + K.TL.EDUR - .1)) / .95));
      if (enA > .004 && it < 4) { var eh = C.w * s * 2.1, ec = K.energy(it, eh * 2); if (ec) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= enA; c.drawImage(ec, e0x - eh, e0y - eh, eh * 2, eh * 2); c.restore(); } }
    }
    if (dC && cv && cv.readyState >= 2) {
      var cA = T.coreA == null ? 1 : Math.min(1, T.coreA), ck = T.coreK == null ? 1 : T.coreK, ga0 = c.globalAlpha;
      var ccx = X(C.x + C.w / 2), ccy = Y(C.y + C.h / 2), cw = C.w * s * corePulse * ck, ch = C.h * s * corePulse * ck;
      if (cA > .004) {
        c.globalAlpha = ga0 * cA; c.drawImage(cv, ccx - cw / 2, ccy - ch / 2, cw, ch); c.globalAlpha = ga0;
        if (coreGlow > .01) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = ga0 * cA * Math.min(1, coreGlow); c.drawImage(cv, ccx - cw / 2, ccy - ch / 2, cw, ch); c.restore(); }
      }
      // 2026-11-25 07:46 (Karl: "energy ball should be reactive to the audio / reacting with a different color - same as the animation we're
      // supposed to have with Kyvern's different phases"): the music phase. While a song plays, the ball takes the song's own colour (the
      // album cover's, KxAudio.color) and it rises and falls with the bass: the plasma is tinted, then a soft halo of the same colour breathes out.
      var _au2 = window.KxAudio;
      if (_au2 && _au2.on && _au2.color && cA > .004) {
        var mc = _au2.color, mk = Math.min(1, .35 + .65 * _au2.bass), rr = cw * .5;
        c.save(); c.beginPath(); c.arc(ccx, ccy, rr * .98, 0, 6.2832); c.clip();
        c.globalCompositeOperation = 'color'; c.globalAlpha = ga0 * cA * (.35 + .4 * mk); c.fillStyle = 'rgb(' + mc[0] + ',' + mc[1] + ',' + mc[2] + ')'; c.fillRect(ccx - rr, ccy - rr, rr * 2, rr * 2);
        c.restore();
        c.save(); c.globalCompositeOperation = 'lighter';
        var hg = c.createRadialGradient(ccx, ccy, rr * .5, ccx, ccy, rr * (1.5 + .7 * _au2.bass));
        hg.addColorStop(0, 'rgba(' + mc[0] + ',' + mc[1] + ',' + mc[2] + ',' + (.22 * mk).toFixed(3) + ')'); hg.addColorStop(1, 'rgba(' + mc[0] + ',' + mc[1] + ',' + mc[2] + ',0)');
        c.globalAlpha = ga0 * cA; c.fillStyle = hg; c.beginPath(); c.arc(ccx, ccy, rr * (1.5 + .7 * _au2.bass), 0, 6.2832); c.fill(); c.restore();
      }
    }
    var Y_ = M.rays, yv = L.rays;                                                                        // charged-particle streaks (additive), behind the shell: they glow through the window and around the rim
    if (dC && Y_ && yv && yv.readyState >= 2 && T.rays > .01) {
      var rcx = X(Y_.x + Y_.w / 2), rcy = Y(Y_.y + Y_.h / 2), rw = Y_.w * s * T.raysScale, rh = Y_.h * s * T.raysScale;
      // Floating avatar (v3, 2026-11-13): the rays video has no alpha, and 'lighter' adds its solid alpha too, which on the
      // transparent avatar window made a black rectangle (the dark disc Karl saw). There, key brightness into alpha first.
      var ysrc = AVMODE() ? lumaKey(yv, rw, rh, c) : yv;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= Math.min(1, T.rays);
      c.drawImage(ysrc, rcx - rw / 2, rcy - rh / 2, rw, rh);
      if (T.glitch > 0) {                                                                                  // gentle chromatic shimmer on voice peaks
        var o = T.glitch * 5; c.globalAlpha = .22 * T.glitch;
        c.drawImage(ysrc, rcx - rw / 2 - o, rcy - rh / 2, rw, rh); c.drawImage(ysrc, rcx - rw / 2 + o, rcy - rh / 2 + o * .4, rw, rh);
      }
      c.restore();
    }
    if (dS) {   // shell pass (2026-11-21: skipped when another part is being drawn on its own)
    var S = M.shell, sps = S.splits, n = sps.length, i = 0;                                              // shell at the right split
    while (i < n - 2 && sp > sps[i + 1]) i++;
    var f = Math.max(0, Math.min(1, (sp - sps[i]) / (sps[i + 1] - sps[i])));
    var sx = X(S.x), sy = Y(S.y), sw = S.w * s, sh = S.h * s, rot = T.shellRot || 0;
    c.save(); if (rot) { c.translate(T.x, T.y); c.rotate(rot); c.translate(-T.x, -T.y); }                // v18: the shell turns slowly, against the tick ring (Karl, 2026-11-15 03:29)
    if (T.qsp && KT()) {   // 2026-11-18: opening (plates) and dive (each quarter on its own split)
      for (var qq = 0; qq < 4; qq++) { var qs = T.qsp[qq]; if (qs == null) continue; if (T.qplate && T.qplate[qq] != null) plates(c, T, qq, qs, T.qplate[qq], X, Y); else quarterDraw(c, qq, qs, X, Y, s, 1); }
    } else {
      // 2026-11-23 16:40 (Karl: "the slowmo double image ... is not pleasing"): the two nearest frames used to be faded over each other where they
      // stood, so every edge (and his name) showed twice, a few px apart. Each panel is now shifted to its true place first, then blended: one sharp image.
      var PXc = (KT() && KT().TL && KT().TL.SHELL_PX) || 320, hwF = S.w / 2, ga0 = c.globalAlpha;
      for (var qd = 0; qd < 4; qd++) { var qx_ = qd & 1, qy_ = qd >> 1, dx_ = qx_ ? 1 : -1, dy_ = qy_ ? 1 : -1;
        for (var kf = i; kf <= i + 1; kf++) { if (kf > i && f <= .02) break; var im_ = L.shell[kf], hw_ = (im_.naturalWidth || S.w) / 2, off_ = (sp - sps[kf]) * PXc;
          c.globalAlpha = ga0 * (kf > i ? f : 1); c.drawImage(im_, qx_ * hw_, qy_ * hw_, hw_, hw_, X(S.x + qx_ * hwF + dx_ * off_), Y(S.y + qy_ * hwF + dy_ * off_), hwF * s, hwF * s); } }
      c.globalAlpha = ga0;
    }
    // the phase, written along the shell's curved screen. It rides the shell as it turns; on the lower half it is set the other way up so it always reads.
    var Dp = M.display;
    if (Dp && Dp.closed && Dp.closed.mid && T.label && sp < .34) {
      var kk = Math.min(1.6, sp / Dp.at), mix = function (p, q) { return [X(p[0] + (q[0] - p[0]) * kk), Y(p[1] + (q[1] - p[1]) * kk)]; };
      var pts = Dp.closed.mid.map(function (p, j) { return mix(p, Dp.open.mid[j]); }), pin = mix(Dp.closed.inner, Dp.open.inner), pout = mix(Dp.closed.outer, Dp.open.outer);
      var mid = pts[pts.length >> 1], ang = Math.atan2(mid[1] - T.y, mid[0] - T.x) + rot, low = Math.sin(ang) > .12 || (Math.sin(ang) > -.12 && T._low);   // below the centre line: flip (with a little hold so it does not flutter at the side)
      T._lowOut = low; if (low) pts = pts.slice().reverse();
      var seg = [0]; for (var j = 1; j < pts.length; j++) seg.push(seg[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
      var Lp = seg[seg.length - 1], fs = Math.hypot(pout[0] - pin[0], pout[1] - pin[1]) * .5, FONT = function () { return '600 ' + fs.toFixed(1) + 'px "JetBrains Mono", "Cascadia Mono", Consolas, monospace'; };
      c.font = FONT(); var sp_ = fs * .2, chars = T.label.split(''), wsum = function () { var w = 0; chars.forEach(function (ch) { w += c.measureText(ch).width + sp_; }); return w - sp_; }, tw = wsum(), dot = fs * 1.0;
      if (tw + dot > Lp * .9) { fs *= Lp * .9 / (tw + dot); sp_ = fs * .2; dot = fs; c.font = FONT(); tw = wsum(); }
      function at(d) { var j = 1; while (j < seg.length - 1 && seg[j] < d) j++; var u = (d - seg[j - 1]) / Math.max(1e-6, seg[j] - seg[j - 1]), p = pts[j - 1], q = pts[j]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, Math.atan2(q[1] - p[1], q[0] - p[0])]; }
      c.globalAlpha = (T.labelA == null ? 1 : T.labelA) * Math.max(0, Math.min(1, (.34 - sp) / .1)); if (!(T.labelA > .004)) c.globalAlpha = 0; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(90,170,255,.95)'; c.shadowBlur = fs * .7;
      var d0 = (Lp - tw - dot) / 2, P0 = at(d0 + fs * .25);
      c.fillStyle = 'rgba(' + (T.labelDot || '170,225,255') + ',' + (window.KxShellFx ? window.KxShellFx.dotA(t, T) : .55 + .4 * Math.sin(t * 1.6)).toFixed(2) + ')'; c.beginPath(); c.arc(P0[0], P0[1], fs * .2, 0, 6.283); c.fill();   // a small status light, breathing slowly
      c.fillStyle = 'rgba(214,240,255,.96)'; var d = d0 + dot;
      chars.forEach(function (ch) { var w = c.measureText(ch).width, P = at(d + w / 2); c.save(); c.translate(P[0], P[1]); c.rotate(P[2]); c.fillText(ch, 0, fs * .04); c.restore(); d += w + sp_; });
      c.globalAlpha = 1; c.shadowBlur = 0;
    }
    if (Dp && Dp.closed && !Dp.closed.mid && T.label && sp < .34) {   // a face with a flat screen plate (v17)
      var kk = Math.min(1.6, sp / Dp.at), q = Dp.closed.map(function (p, j) { return [X(p[0] + (Dp.open[j][0] - p[0]) * kk), Y(p[1] + (Dp.open[j][1] - p[1]) * kk)]; });
      var mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, my = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, wd = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), hd = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
      c.save(); c.translate(mx, my); c.rotate(Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0])); c.globalAlpha = (T.labelA == null ? 1 : T.labelA) * Math.max(0, Math.min(1, (.34 - sp) / .1));
      var fs = hd * .46; c.font = '600 ' + fs.toFixed(1) + 'px "JetBrains Mono", "Cascadia Mono", Consolas, monospace'; try { c.letterSpacing = (fs * .16).toFixed(1) + 'px'; } catch (e) {}
      var tw = c.measureText(T.label).width, avail = wd * .80 - fs * .9; if (tw > avail) { fs *= avail / tw; c.font = '600 ' + fs.toFixed(1) + 'px "JetBrains Mono", "Cascadia Mono", Consolas, monospace'; try { c.letterSpacing = (fs * .16).toFixed(1) + 'px'; } catch (e) {} tw = c.measureText(T.label).width; }
      c.textAlign = 'left'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(90,170,255,.95)'; c.shadowBlur = fs * .7;
      var x0 = -(tw + fs * .9) / 2; c.fillStyle = 'rgba(' + (T.labelDot || '170,225,255') + ',' + (window.KxShellFx ? window.KxShellFx.dotA(t, T) : .55 + .4 * Math.sin(t * 1.6)).toFixed(2) + ')'; c.beginPath(); c.arc(x0 + fs * .22, 0, fs * .2, 0, 6.283); c.fill();   // a small status light, breathing slowly
      c.fillStyle = 'rgba(214,240,255,.96)'; c.fillText(T.label, x0 + fs * .9, fs * .04);
      c.restore();
    }
    if (window.KxShellFx && !AVMODE() && !T.qsp) { try { window.KxShellFx(c, T, sp, X, Y, M); } catch (e) {} }   // 13:36: shell lights (scanner on the opposite plate, green signals)
    c.restore();
    }
    if (hasR && dN) ringHalf(c, T, X, Y, R, rv, false);                                                      // near half
  }

  function sm(u) { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); }
  function eoq(u) { u = u < 0 ? 0 : u > 1 ? 1 : u; var v = 1 - u; return 1 - v * v * v; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function lgs(a, b, u) { return a * Math.pow(b / a, u); }          // scale in log space so the shrink feels even
  var SHR = { core0: .10, core1: 1.0, scat0: .08, scat1: .70, mag: [.80, .90, .98, .86], magR: 1.02, magDur: .52, spin0: 1.58, spin1: 2.30, done: 2.30 };
  function shrinkDraw(c, T, s0, sp, corePulse, coreGlow) {
    var u = performance.now() / 1000 - shr.t0, M = L.meta, cv = c.canvas, dpr = c.getTransform ? c.getTransform().a : 1, W = cv.width / dpr, H = cv.height / dpr;
    if (!shr.init) {   // where each part starts and where it breaks away to (spread over the screen, away from the avatar's corner)
      shr.init = true; shr.x0 = T.x; shr.y0 = T.y; shr.s0 = s0; shr.rot0 = T.shellRot || 0;
      try { var rc = cv.getBoundingClientRect(); shr.cx -= rc.left; shr.cy -= rc.top; } catch (e) { /* canvas at the window's corner */ }
      try { cv.classList.add('kx-face-cv'); } catch (e) {}   // kxshrink.js fades every other canvas (the HUD ring and meter glow)
      var awayX = shr.cx < W / 2 ? 1 : -1, awayY = shr.cy < H / 2 ? 1 : -1;
      shr.q = [0, 1, 2, 3].map(function (q) {
        var dx = (q & 1) ? 1 : -1, dy = (q >> 1) ? 1 : -1;
        return { x: Math.max(W * .1, Math.min(W * .9, T.x + dx * W * (.22 + .05 * q) + awayX * W * .06)), y: Math.max(H * .12, Math.min(H * .88, T.y + dy * H * (.26 + .03 * ((q + 1) % 3)))) };
      });
      shr.r = { x: Math.max(W * .1, Math.min(W * .9, T.x + awayX * W * .30)), y: Math.max(H * .15, Math.min(H * .85, T.y - awayY * H * .30)) };
      var spinBase = shr.rot0 - Math.PI / 4, step = Math.PI / 2; shr.rot1 = Math.floor(spinBase / step) * step;   // ends square, like a freshly formed avatar
    }
    // the energy ball: glides down in a soft arc and shrinks to the avatar's size
    var ec = sm((u - SHR.core0) / (SHR.core1 - SHR.core0)), arc = Math.sin(Math.PI * ec) * Math.min(W, H) * .06;
    var nx = shr.cx - shr.x0, ny = shr.cy - shr.y0, nl = Math.hypot(nx, ny) || 1;
    var cx = lerp(shr.x0, shr.cx, ec) - ny / nl * arc, cy = lerp(shr.y0, shr.cy, ec) + nx / nl * arc, cs = lgs(shr.s0, shr.s1, ec);
    var sMid = shr.s1 * 1.5;
    function part(start, scat, m0, mDur) {   // break away to its own spot, then get pulled in to the ball (slow at first, then fast), lock, seat
      if (u < m0) { var e = eoq((u - SHR.scat0) / (SHR.scat1 - SHR.scat0)); return { x: lerp(start.x, scat.x, e), y: lerp(start.y, scat.y, e), s: lgs(shr.s0, sMid, e), lock: 0 }; }
      var mu = Math.min(1, (u - m0) / mDur), m = mu * mu * mu, seat = mu >= 1 ? Math.sin(Math.PI * Math.min(1, (u - m0 - mDur) / .26)) : 0;
      return { x: lerp(scat.x, cx, m), y: lerp(scat.y, cy, m), s: lgs(sMid, shr.s1, m) * (1 + .045 * seat), lock: mu >= 1 ? 1 - Math.min(1, (u - m0 - mDur) / .45) : 0 };
    }
    var spin = sm((u - SHR.spin0) / (SHR.spin1 - SHR.spin0)), rot = shr.rot0 + (shr.rot1 - shr.rot0) * (u < SHR.spin0 ? 0 : 1 - Math.pow(1 - spin, 2.2));
    if (u < SHR.spin0) rot = shr.rot0 + (shr.rot1 - shr.rot0) * 0;
    function Tp(x, y, sc, extra) { var o = { x: x, y: y, s: sc, shellRot: rot, rays: T.rays * .8, raysScale: T.raysScale, glitch: 0, label: null }; for (var k in extra) o[k] = extra[k]; return o; }
    var start = { x: shr.x0, y: shr.y0 }, rp = part(start, shr.r, SHR.magR, SHR.magDur);
    // a faint trail behind the ball (calm, no flashing)
    shrTrail.push([cx, cy, cs]); if (shrTrail.length > 10) shrTrail.shift();
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var j = 0; j < shrTrail.length - 1; j++) { var p = shrTrail[j], a = .05 * (j + 1) / shrTrail.length * (1 - sm((u - 1.0) / .4)); if (a < .004) continue;
      var rr = M.core.w * p[2] * .7, g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr); g.addColorStop(0, 'rgba(150,205,255,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(70,130,255,0)'); c.fillStyle = g; c.fillRect(p[0] - rr, p[1] - rr, rr * 2, rr * 2); }
    c.restore();
    layers(c, Tp(rp.x, rp.y, rp.s, { only: 'far', ringS: 1 }), sp, corePulse, coreGlow);
    layers(c, Tp(cx, cy, cs, { only: 'core', coreA: 1, coreK: 1 }), sp, corePulse, coreGlow);
    var locks = [];
    for (var q = 0; q < 4; q++) {
      var qp = part(start, shr.q[q], SHR.mag[q], SHR.magDur), qsp = [null, null, null, null];
      qsp[q] = sp + .12 * (1 - Math.min(1, Math.max(0, (u - SHR.mag[q] - SHR.magDur) / .3)));   // a touch open while it travels, closes as it locks
      layers(c, Tp(qp.x, qp.y, qp.s, { only: 'shell', qsp: qsp, qplate: null }), sp, corePulse, coreGlow);
      if (qp.lock > 0) locks.push(qp.lock);
    }
    layers(c, Tp(rp.x, rp.y, rp.s, { only: 'near', ringS: 1 }), sp, corePulse, coreGlow);
    if (rp.lock > 0) locks.push(rp.lock);
    // a soft glint round the ball each time a part locks on
    var gl = 0; locks.forEach(function (v) { gl = Math.max(gl, v); });
    if (gl > .01) { c.save(); c.globalCompositeOperation = 'lighter'; var R2 = Math.max(M.rings.w, M.rings.h) * shr.s1 * .55, g2 = c.createRadialGradient(cx, cy, R2 * .2, cx, cy, R2);
      g2.addColorStop(0, 'rgba(160,215,255,' + (.16 * gl).toFixed(3) + ')'); g2.addColorStop(1, 'rgba(80,140,255,0)'); c.fillStyle = g2; c.fillRect(cx - R2, cy - R2, R2 * 2, R2 * 2); c.restore(); }
    if (u >= SHR.done && shr.cb) { var cb = shr.cb; shr.cb = null; try { cb(); } catch (e) {} }
  }
  function draw(c, G, dt, phase, lv) {
    if (!L.ok) return false;
    t += dt;
    var p = PH[phase] || PH.standby, k = 1 - Math.exp(-2.0 * dt);
    for (var key in cur) cur[key] += (p[key] - cur[key]) * k;
    var speak = phase === 'speaking' ? lv : 0, listen = phase === 'listening' ? lv : 0;
    setRate(L.rings, 'r', cur.spin); setRate(L.core, 'c', (L.meta.core && L.meta.core.calm) ? .82 + .18 * cur.core : .5 + .6 * cur.core);   // v17: a long, slow cloud loop; phases only nudge its speed if (L.rays) setRate(L.rays, 'y', .45 + .55 * cur.core + .8 * speak);
    var M = L.meta, s = G.H / M.frame.h * Z;
    var T = { x: G.left + .5 * G.W, y: G.top + .473 * G.H + Math.sin(t * .55) * .006 * G.H, s: s };   // the whole reactor floats gently
    window.__kxReactor = { x: T.x, y: T.y, s: s };   // 2026-11-25: kxaudio.js draws the music ring round the same centre
    // floating avatar (2026-11-13): only the reactor, sized to the little window, on full transparency
    var AV = document.documentElement.classList.contains('avatar'), aw = 0, ah = 0;
    if (AV) { var dA = c.getTransform ? c.getTransform().a : 1; aw = c.canvas.width / dA; ah = c.canvas.height / dA; s = Math.min(aw, ah) * .86 / Math.max(M.rings.w, M.rings.h); T = { x: aw / 2, y: ah / 2 + Math.sin(t * .55) * .006 * ah, s: s }; }
    var sp = Math.max(0, cur.split + cur.br * Math.sin(t * 1.15) + .05 * speak + .015 * listen);
    if (speak > .62 && prevSpeak <= .62 && t - lastGlitch > 1.6) { glitchUntil = t + .16; lastGlitch = t; }
    prevSpeak = speak;
    T.glitch = t < glitchUntil ? (glitchUntil - t) / .16 : 0;
    if (phase !== lblP) { lblP = phase; lblA = 0; } lblA = Math.min(1, lblA + dt * 1.4); if (window.KX_SHELL_HOLD) { var _d = ((-0.768 - shellRot) % 6.2832 + 9.4248) % 6.2832 - 3.1416; shellRot += _d * Math.min(1, dt * 1.2); } else { if (window._kxSpinT == null) { window._kxSpinT = 0; shellRot = -0.768 - 0.761; } window._kxSpinT += dt; var _v = Math.sin(Math.PI * window._kxSpinT / 60); _v = 3 * _v; _v = (Math.exp(_v) - Math.exp(-_v)) / (Math.exp(_v) + Math.exp(-_v)); shellRot += dt * .03 * _v; }   /* 2026-11-23 16:45 (Karl: "Shell should be spinning slowly. Then change direction ... after a while"): one minute each way, easing through the turn-round; window.KX_SHELL_HOLD = true holds it still */   /* 2026-11-23 16:02 (Karl: "IT KEEPS MOVING"): the shell now settles and holds with his STANDBY screen at the top (KYVERN is engraved just under it); set window.KX_SHELL_TURN = true for the old slow turn */   /* 04:26: a tiny bit faster */ T.shellRot = shellRot;   /* 2026-11-17 (Karl): the floating avatar's shell turns slowly too */ T._low = lowHold; T.label = LABEL[phase] || String(phase).toUpperCase(); if (window.KxPlate) { try { T.label = window.KxPlate(T.label, phase) || T.label; } catch (e) {} } T.labelA = lblA;   /* 2026-11-23: kxbrand.js can cycle the screen text (STANDBY <-> SAY "KYVERNOX") */ T.labelDot = phase === 'error' ? '255,170,150' : '125,240,160'; T.phase = phase; T.lv = lv; T.t = t;   /* 13:36 (Karl): a faint green signal light; kxshellfx.js reads phase, voice and time */
    T.rays = .45 + .3 * cur.core + .6 * speak + .2 * listen; T.raysScale = 1 + .06 * speak + .02 * Math.sin(t * 1.7);
    var _C = (L.meta && L.meta.core) || {}, _cp = _C.pulse || 1.22, _ck = _C.pulse ? .3 : 1, _cg = _C.glow != null ? _C.glow : 1;   // v15 (2026-11-14): the cloud core fills its socket exactly, so the layer file sets its size and glow
    var _calm = _C.calm ? 1 : 0, corePulse = _cp + ((_calm ? .05 : .03) * Math.sin(t * (_calm ? .8 : 2.2)) + (_calm ? .07 : .12) * speak) * _ck,   // v17: breathes slowly, swells only a little with the voice
       _unused = 0, coreGlow = (.55 + .25 * (cur.core - .6) + .55 * speak + .25 * listen) * _cg;
    // 2026-11-25 (Karl: "make the energy ball reactive to the music"): with a song playing, the ball swells on the bass and glows with it
    var _au = window.KxAudio; if (_au && _au.on) { corePulse += (.34 * _au.bass + .1 * _au.level) * _ck; coreGlow += .6 * _au.bass + .15 * _au.high; }   // RX-01: the icy core reads clearly at rest (Karl, 2026-11-13: "the icy core disappeared?")
    // 2026-11-18: where we are in the opening (it, seconds since Form I came up) and the dive (tau, 0 = shell closed .. DIVE_END = inside)
    var K = KT(), TLk = K && K.TL, it = null, tau = 0, zoom = 1, faceA = 1;
    if (K && !AV) {
      if (introT < 0) introT = RMOTION() ? 999 : 0; else introT += dt;
      if (diveDir) { diveTau += diveDir * dt * (diveDir < 0 ? 1.15 : 1); if (diveTau >= TLk.DIVE_END) diveTau = TLk.DIVE_END; if (diveTau <= 0) { diveTau = 0; diveDir = 0; } }
      tau = diveTau; if (introT < TLk.FORMED + 1.4 && tau <= 0) it = introT;
    }
    if (it != null) {
      T.it = it; var cg0 = K.eo((it - 1.3) / 1.15); T.coreA = Math.min(1, cg0 * 1.5); T.coreK = .06 + .94 * cg0;
      T.rays *= T.coreA * K.ss((it - 1.6) / 1.4); T.labelA = (T.labelA == null ? 1 : T.labelA) * K.ss((it - TLk.FORMED + .2) / .8);
      T.shellRot = shellRot + .6 * (1 - K.ss((it - 1.8) / 2.6));   // the shell turns in as it assembles
      T.qsp = []; T.qplate = [];
      for (var q = 0; q < 4; q++) {
        var ua = (it - TLk.QSTART[q]) / TLk.QTRAVEL, land = TLk.QSTART[q] + TLk.QTRAVEL; if (ua <= 0) { T.qsp[q] = null; continue; }
        var asm = ua < 1 ? TLk.QOPEN * (1 - K.ss(ua)) : TLk.BASE * K.ss((it - land - .14) / .4), wq = K.ss((it - land - .6) / 1.0);
        T.qsp[q] = asm * (1 - wq) + sp * wq; T.qplate[q] = it < land + .12 ? TLk.QSTART[q] : null;
      }
    }
    if (tau > 0) {
      var dz = K.ss((tau - .7) / 1.5); zoom = Math.exp(Math.log(8) * dz); faceA = 1 - K.ss((tau - 1.15) / .75);
      T.ringA = 1 - K.ss((tau - .2) / .65); T.ringS = 1 + .12 * K.ss((tau - .14) / 1.25); T.labelA = (T.labelA == null ? 1 : T.labelA) * (1 - K.ss(tau / .3));
      T.qsp = []; T.qplate = null;
      for (var q2 = 0; q2 < 4; q2++) { var u2 = tau - .07 * TLk.QORDER[q2], ant = u2 > 0 && u2 < .22 ? -.016 * Math.sin(Math.PI * u2 / .22) : 0, m2 = K.ss((u2 - .14) / 1.25);
        T.qsp[q2] = Math.max(0, sp * (1 - m2) + .6 * m2 + ant + .55 * K.ss((tau - .75) / 1.3)); }
    }
    // backdrop (design B's nebula), feathered into the wide background
    if (AV) {   // soft glow only, no backdrop, no floor
      var gA = c.createRadialGradient(T.x, T.y, 0, T.x, T.y, Math.min(aw, ah) * .46); gA.addColorStop(0, 'rgba(110,185,255,' + (.20 + .18 * speak + .08 * listen) + ')'); gA.addColorStop(.55, 'rgba(70,140,255,.07)'); gA.addColorStop(1, 'rgba(70,140,255,0)');
      c.fillStyle = gA; c.fillRect(0, 0, aw, ah);
    } else if (L.bg) {
      var B = M.backdrop, cv = c.canvas, dprB = c.getTransform ? c.getTransform().a : 1, Wc = cv.width / dprB, Hc = cv.height / dprB;
      // 12:24 (Karl): "Backdrop blackhole should be in place and not moving around, but live." kxhole.js makes the halo and the disc arms of this
      // same image stream on the GPU while everything else stays exactly where it is.
      var holeDraw = function (al) {
        if (bhC === null) bhC = (window.KxHole && window.KxHole.init(L.bg, B.cx, B.cy)) || false;
        var bgS = (bhC && window.KxHole.draw(t)) || L.bg, bs = Math.max(Wc / B.w, Hc / B.h) * 1.04;
        var bx = Math.min(0, Math.max(Wc - B.w * bs, G.left + .5 * G.W - B.cx * B.w * bs)), by = Math.min(0, Math.max(Hc - B.h * bs, G.top + .473 * G.H - B.cy * B.h * bs));
        c.save(); c.globalAlpha = .85 * al; c.drawImage(bgS, bx, by, B.w * bs, B.h * bs); c.restore();   // a touch dimmer than the source: calm, not glaring
      };
      // 2026-11-16: the backdrop is picked in the island (kxbackdrop.js): the live black hole or a live 4K nebula / Antares
      if (window.KxBackdrop) window.KxBackdrop.paint(c, t, Wc, Hc, G, holeDraw); else { c.fillStyle = '#000'; c.fillRect(0, 0, Wc, Hc); holeDraw(1); }
      // 2026-11-22 (Karl: "take over screen. With the reactor as the default animation. Then slowly apply the wallpapers"): at sign-in
      // (kxboot.js, ?boot=1) the wallpaper starts dark and eases in after the reactor has formed; the reactor itself is drawn on top
      if (window.kxBootVeil) { var bootV = window.kxBootVeil(); if (bootV > .002) { var dprV = c.getTransform ? c.getTransform().a : 1;
        c.save(); c.fillStyle = 'rgba(3,4,14,' + bootV.toFixed(3) + ')'; c.fillRect(0, 0, c.canvas.width / dprV, c.canvas.height / dprV); c.restore(); } }
    } else if (L.neb) c.drawImage(L.neb, G.left, G.top, G.W, G.H);
    if (shr && !AV) { var dimA = Math.min(1, (performance.now() / 1000 - shr.t0) / .5); dimA = dimA * dimA * (3 - 2 * dimA);
      var dprD = c.getTransform ? c.getTransform().a : 1; c.save(); c.fillStyle = 'rgba(4,6,18,' + (.94 * dimA).toFixed(3) + ')'; c.fillRect(0, 0, c.canvas.width / dprD, c.canvas.height / dprD); c.restore(); }
    // song player (2026-11-15): while it is open only the live backdrop is drawn, so the cover and lyrics sit on the black hole alone
    if (!AV && document.documentElement.classList.contains('kx-music')) return true;
    // mirror floor: the reactor reflected under itself, fading out
    var floorY = T.y + M.center.r * s * 1.34, depth = Math.max(10, G.top + G.H - floorY), rw = M.rings.w * s * 1.05;
    var reflA = shr ? 0 : tau > .02 ? 0 : it == null ? 1 : K.ss((it - TLk.FORMED) / .8);   // 2026-11-18: the reflection appears once he has formed
    if (depth > 12 && !AV && reflA > .004) {
      var dpr = (c.getTransform ? c.getTransform().a : 1) * .5, W2 = Math.ceil(rw * dpr), H2 = Math.ceil(depth * dpr);
      if (refl.width !== W2 || refl.height !== H2) { refl.width = W2; refl.height = H2; }
      rx.setTransform(1, 0, 0, 1, 0, 0); rx.clearRect(0, 0, W2, H2);
      rx.setTransform(dpr, 0, 0, -dpr, -(T.x - rw / 2) * dpr, floorY * dpr);   // y flipped about the floor line
      layers(rx, { x: T.x, y: T.y, s: s, shellRot: AV ? 0 : shellRot }, sp, corePulse, 0);
      rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'destination-in';
      var gr = rx.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, 'rgba(0,0,0,.38)'); gr.addColorStop(.55, 'rgba(0,0,0,.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      rx.fillStyle = gr; rx.fillRect(0, 0, W2, H2); rx.globalCompositeOperation = 'source-over';
      c.save(); c.globalAlpha = reflA; c.drawImage(refl, T.x - rw / 2, floorY, rw, depth); c.restore();
    }
    if (shr) { shrinkDraw(c, T, s, sp, corePulse, coreGlow); return true; }
    if (tau > 0) {   // 2026-11-18 dive: the reactor zooms toward you and fades, drawn once into a buffer so the whole face fades as one
      if (faceA > .003) {
        if (fc.width !== c.canvas.width || fc.height !== c.canvas.height) { fc.width = c.canvas.width; fc.height = c.canvas.height; }
        fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fc.width, fc.height); fx.setTransform(c.getTransform());
        fx.translate(T.x, T.y); fx.scale(zoom, zoom); fx.translate(-T.x, -T.y); layers(fx, T, sp, corePulse, coreGlow);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = faceA; c.drawImage(fc, 0, 0); c.restore();
      }
    } else layers(c, T, sp, corePulse, coreGlow);
    if (it != null) introHud(c, T, it);
    lowHold = !!T._lowOut;
    if (AV) {   // fade everything out towards the window edge, so there is never a hard edge or visible circle
      var mA = c.createRadialGradient(T.x, T.y, Math.min(aw, ah) * .40, T.x, T.y, Math.min(aw, ah) * .5); mA.addColorStop(0, 'rgba(0,0,0,1)'); mA.addColorStop(1, 'rgba(0,0,0,0)');
      c.save(); c.globalCompositeOperation = 'destination-in'; c.fillStyle = mA; c.fillRect(0, 0, aw, ah); c.restore();
    }
    return true;
  }
  window.KXLive = { ready: ready, draw: draw, ok: function () { return L.ok; }, _L: L,
    // 2026-11-18: neural.js asks for the dive; false means "not available, use the old CSS dive"
    dive: function (on) { if (!L.ok || !KT() || AVMODE() || RMOTION()) return false; diveDir = on ? 1 : -1; if (!on && diveTau > 2.0) diveTau = 2.0; return true; },
    diving: function () { return diveTau > 0; },
    replay: function () { introT = 0; },
    // 2026-11-21: shrink into the floating avatar at (cx, cy) in this page's CSS pixels; size = the avatar window's width. done() when formed.
    shrink: function (cx, cy, size, done) {
      if (!L.ok || AVMODE() || RMOTION() || !L.meta) return false;
      var M = L.meta; shrTrail = []; diveTau = 0; diveDir = 0;
      shr = { t0: performance.now() / 1000, cx: cx, cy: cy, s1: size * .86 / Math.max(M.rings.w, M.rings.h), cb: done || null };
      return true;
    },
    shrinking: function () { return !!shr; } };
})();
