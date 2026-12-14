'use strict';
// ============================================================
//  OPTIONAL PAINTED ART
//  Put PNGs under assets/ and list them in assets/manifest.json (see assets/README.md).
//  Anything not listed (or that fails to load) keeps the code-drawn art.
// ============================================================
const SPR = {};      // sprite key -> { img, frames, fps, h, ax, ay, loop }
const ART_BG = {};   // background key -> Image
function loadImage(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => { console.warn('[assets] could not load ' + src + ' - using code-drawn art'); res(null); }; i.src = src; }); }
function loadAssets() {
  if (QS.has('noart') || typeof fetch !== 'function') return Promise.resolve();
  return fetch('assets/manifest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null).then(m => {
    if (!m) return;
    const jobs = [];
    for (const [k, d0] of Object.entries(m.sprites || {})) {
      const d = typeof d0 === 'string' ? { file: d0 } : d0;
      jobs.push(loadImage('assets/' + (d.file || ('sprites/' + k + '.png'))).then(img => { if (img) SPR[k] = Object.assign({ frames: 1, fps: 10, h: 0, ax: 0.5, ay: 1, loop: true }, d, { img }); }));
    }
    for (const [k, f] of Object.entries(m.backgrounds || {})) jobs.push(loadImage('assets/' + f).then(img => { if (img) ART_BG[k] = img; }));
    return Promise.all(jobs);
  });
}
// full-screen pictures reuse the original hooks the game already checks
function applyArtHooks() {
  const map = { title: 'title', stage1_sky: 'sea', under_sky: 'under', clear: 'clear', story1: 'story1', story2: 'story2', story3: 'story3' };
  for (const k in map) if (ART_BG[k]) IMG[map[k]] = ART_BG[k];
}
// tiling strips are painted into the pre-rendered layer canvases so the parallax maths stays the same
function paintBgArt() {
  const put = (c, img) => { if (!c || !img) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); };
  put(BG.mid, ART_BG.stage1_mid); put(BG.floor, ART_BG.stage1_floor); put(BG.ufloor, ART_BG.under_floor);
  put(BG2.mid, ART_BG.stage2_mid); put(BG2.floor, ART_BG.stage2_floor);
}
// state -> animation name
const ANIM_OF = {
  idle: 'idle', walk: 'walk', run: 'run', dash: 'dash', jump: 'jump', drop: 'jump', land: 'idle', hurt: 'hurt', stagger: 'hurt', recover: 'hurt',
  fall: 'fall', down: 'down', getup: 'getup', dying: 'down', grab: 'grab', throw: 'throw', magic: 'magic', ride: 'idle', intro: 'walk', rise: 'rise',
  wind: 'windup', slamW: 'windup', swipeW: 'windup', chargeW: 'windup', biteW: 'windup', volleyW: 'windup', leapW: 'windup', screech: 'windup',
  strike: 'attack', slam: 'attack', swipe: 'attack', bite: 'attack', volley: 'attack', lunge: 'attack', charge: 'run', leap: 'jump', trip: 'hurt',
};
function spriteFor(e) {
  const base = SPR[e.kind + '_idle']; if (!base) return null;
  let anim = ANIM_OF[e.st] || 'idle';
  if (e.kind === 'player' && e.st === 'atk') anim = 'atk_' + e.atk;
  if (e.kind === 'player' && e.st === 'jump' && e.jatk) anim = 'jump_attack';
  const fb = { dash: 'run', getup: 'down', atk_run: 'atk_a1', atk_dash: 'atk_a1', atk_thrust: 'atk_a1', atk_a4: 'atk_a2', atk_up: 'atk_a3', atk_throwF: 'throw', atk_throwB: 'throw', jump_attack: 'jump', windup: 'idle', attack: 'idle', grab: 'idle', throw: 'idle' };
  let s = SPR[e.kind + '_' + anim], used = anim;
  while (!s && fb[used]) { used = fb[used]; s = SPR[e.kind + '_' + used]; }
  if (!s && anim.startsWith('atk_')) { s = SPR[e.kind + '_attack']; used = 'attack'; }
  if (!s) { s = base; used = 'idle'; }
  return { s, used, anim };
}
function drawSpriteEnt(e, x, y) {
  const r = spriteFor(e); if (!r) return false;
  const { s, used } = r, fw = s.img.width / s.frames, fh = s.img.height;
  let fi;
  if (e.kind === 'player' && e.st === 'atk' && ATK[e.atk]) fi = Math.floor(clamp(e.f / ATK[e.atk].len, 0, 0.999) * s.frames);
  else { const n = Math.floor(e.t * s.fps / 60); fi = s.loop ? n % s.frames : Math.min(s.frames - 1, n); }
  const hgt = (s.h || e.ht * 1.12) * (e.pscale || 1), sc = hgt / fh;
  ctx.save(); ctx.translate(x, y);
  if (used === 'idle' && (e.st === 'fall' || e.st === 'down' || e.st === 'dying')) ctx.rotate(-e.face * Math.PI / 2 * (e.st === 'fall' ? Math.min(1, e.t / 12) : 1));
  ctx.scale(e.face * sc, sc);
  if (e.flash > 0) ctx.filter = 'brightness(2.6)';
  if (e.dead && e.st === 'dying') ctx.globalAlpha = clamp(1 - (e.t - 100) / 60, 0, 1);
  ctx.drawImage(s.img, fi * fw, 0, fw, fh, -fw * s.ax, -fh * s.ay, fw, fh);
  ctx.restore();
  return true;
}
