// walk-cycle sprite sheets made from each customer's own art (art/walk_<cid>.webp, one row of frames, right-facing)
window.WALK_META = {
  c1: { n: 18, w: 140, h: 260, fps: 24, spd: 0.406 }, c2: { n: 18, w: 138, h: 260, fps: 24, spd: 0.471 }, c3: { n: 23, w: 144, h: 260, fps: 24, spd: 0.369 },
  c4: { n: 19, w: 140, h: 260, fps: 24, spd: 0.394 }, c5: { n: 19, w: 159, h: 260, fps: 24, spd: 0.541 }, c6: { n: 21, w: 160, h: 260, fps: 24, spd: 0.431 }
};
// preload so the first step never flashes empty
Object.keys(window.WALK_META).forEach(c => { const i = new Image(); i.src = `art/walk_${c}.webp`; });
// front-facing walk cycles (walking toward the counter window): art/walkf_<cid>.webp
window.WALKF_META = {
  c1: { n: 37, w: 186, h: 480, fps: 24 }, c2: { n: 36, w: 167, h: 480, fps: 24 }, c3: { n: 36, w: 182, h: 480, fps: 24 },
  c4: { n: 33, w: 197, h: 480, fps: 24 }, c5: { n: 35, w: 191, h: 480, fps: 24 }, c6: { n: 34, w: 175, h: 480, fps: 24 }
};
Object.keys(window.WALKF_META).forEach(c => { const i = new Image(); i.src = `art/walkf_${c}.webp`; });
{ const i = new Image(); i.src = 'art/winview.webp'; }
