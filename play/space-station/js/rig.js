/* ===== character rigs: full-body walkers for the landing pad, and a two-layer head/body rig for the counter portraits ===== */
const LOOK = {
  c1: { skin: '#f6d2bd', hair: '#8fc4f0', suit: '#eef2f7', trim: '#ff8a3d', boot: '#5b6576', helmet: true, ears: 'elf' },
  c2: { skin: '#e8b48c', hair: '#6b4428', suit: '#d65a2a', trim: '#4a2e1c', boot: '#3a2a20' },
  c3: { skin: '#f4d3bd', hair: '#1c1a22', suit: '#5d6e3a', trim: '#5a3a24', boot: '#3a2a20', long: true, ears: 'elf' },
  c4: { skin: '#e2b08c', hair: '#c9ccd2', suit: '#26304a', trim: '#e0b23a', boot: '#2a2a2a', beard: true, goggles: true },
  c5: { skin: '#f0c8a8', hair: '#ff8fc0', suit: '#7a4ad0', trim: '#3fe8e0', boot: '#2a2440', ears: 'cat', tails: true },
  c6: { skin: '#7a4a32', hair: '#1a1410', suit: '#eef2f7', trim: '#1f7a80', boot: '#2a303a', locs: true },
};
function setCust(src) { $$('#cust img').forEach(i => i.src = src); }

/* side-view chibi, facing right. Limbs are groups that rotate around hips and shoulders. */
function chibiSVG(cid) {
  const L = LOOK[cid] || LOOK.c2, o = '#1d2433';
  const hairBack = L.long ? `<path d="M19 20 Q14 44 22 58 L42 58 Q46 40 41 20Z" fill="${L.hair}" stroke="${o}" stroke-width="1.5"/>`
    : L.tails ? `<path d="M18 16 Q6 22 10 40 Q16 30 20 26Z" fill="${L.hair}" stroke="${o}" stroke-width="1.5"/>`
      : L.locs ? `<path d="M18 14 Q12 26 16 36 M21 12 Q16 26 20 38 M24 12 Q22 26 24 36" stroke="${L.hair}" stroke-width="4" stroke-linecap="round" fill="none"/>` : '';
  const ears = L.ears === 'elf' ? `<path d="M22 24 L12 18 L21 30Z" fill="${L.skin}" stroke="${o}" stroke-width="1.2"/>` : L.ears === 'cat' ? `<path d="M26 7 L30 -2 L35 7Z M36 7 L42 0 L44 10Z" fill="${L.hair}" stroke="${o}" stroke-width="1.2"/>` : '';
  const arm = (cls, shade) => `<g class="${cls}"><rect x="27" y="40" width="8" height="17" rx="4" fill="${shade}" stroke="${o}" stroke-width="1.4"/><circle cx="31" cy="58" r="3.6" fill="${L.skin}" stroke="${o}" stroke-width="1.2"/></g>`;
  const leg = (cls, shade) => `<g class="${cls}"><rect x="25.5" y="60" width="9" height="16" rx="3.5" fill="${shade}" stroke="${o}" stroke-width="1.4"/><path d="M24.5 74 h12 q4 0 4 4 v2 h-16z" fill="${L.boot}" stroke="${o}" stroke-width="1.4"/></g>`;
  const dark = 'color-mix(in srgb,' + L.suit + ' 70%, #000)';
  return `<svg viewBox="0 -4 60 90" class="chibi">
    <ellipse cx="30" cy="83" rx="13" ry="2.6" fill="#0007" class="shadow"/>
    <g class="all">
      <g class="head">${hairBack}</g>
      ${leg('leg back', dark)}${arm('arm back', dark)}
      <g class="torso"><rect x="21" y="38" width="18" height="25" rx="6" fill="${L.suit}" stroke="${o}" stroke-width="1.5"/><path d="M21 52 h18" stroke="${L.trim}" stroke-width="3"/><rect x="30" y="41" width="6" height="5" rx="1" fill="${L.trim}"/></g>
      ${leg('leg front', L.suit)}
      <g class="head">
        <circle cx="31" cy="22" r="14" fill="${L.skin}" stroke="${o}" stroke-width="1.5"/>
        ${ears}
        <path d="M17 22 Q16 6 31 6 Q46 6 45 18 Q38 12 30 14 Q24 15 22 24Z" fill="${L.hair}" stroke="${o}" stroke-width="1.5"/>
        <g class="eye"><ellipse cx="38" cy="23" rx="2.1" ry="3" fill="${o}"/><circle cx="38.7" cy="21.8" r=".8" fill="#fff"/></g>
        <path d="M40 30 q2 1 3 0" stroke="${o}" stroke-width="1.2" fill="none"/>
        ${L.beard ? `<path d="M26 30 Q31 40 42 32 Q40 28 36 30 Q30 31 26 30Z" fill="${L.hair}" stroke="${o}" stroke-width="1"/>` : ''}
        ${L.goggles ? `<path d="M18 13 Q31 6 44 12" stroke="#8a6a3a" stroke-width="3" fill="none"/><circle cx="38" cy="11" r="3.2" fill="#3a3f48" stroke="#8a6a3a" stroke-width="1.5"/>` : ''}
        ${L.helmet ? `<circle cx="31" cy="21" r="17" fill="#bfe6ff33" stroke="#e6f6ff" stroke-width="1.5"/><path d="M22 10 Q28 6 34 7" stroke="#fff" stroke-width="1.5" fill="none" opacity=".8"/>` : ''}
      </g>
      ${arm('arm front', L.suit)}
    </g></svg>`;
}

/* layered portrait at the counter: the head is a second copy of the picture, masked to the head, so it can bob and tilt on its own */
(function rigPortrait() {
  const w = $('#cust .walker');
  w.innerHTML = '<img class="base" alt=""><div class="headw"><img class="head" alt=""></div>';
})();
/* v5: the split head made a ghost double of the hair whenever the two copies drifted apart. The portrait is now one
   clean picture; head moves become a gentle tilt and dip of the whole bust, added on top of whatever else it is doing. */
function headMove(frames, opts) {
  const w = $('#cust .walker'); if (!w) return;
  const soft = frames.map(f => { const o = { ...f }; if (o.transform) o.transform = o.transform
    .replace(/rotate\((-?[\d.]+)deg\)/g, (_, d) => `rotate(${(+d * .3).toFixed(2)}deg)`)
    .replace(/translate([XY]?)\((-?[\d.]+)%(?:,\s*(-?[\d.]+)%)?\)/g, (_, ax, x, y) => y !== undefined ? `translate(${x * .5}%,${y * .5}%)` : `translate${ax}(${x * .5}%)`); return o; });
  try { return w.animate(soft, { ...opts, composite: 'add' }); } catch (_) { return w.animate(soft, opts); }
}
