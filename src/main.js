'use strict';
// ---------------- loop ----------------
let last = 0, acc = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  if (!last) last = ts;
  acc += Math.min(100, ts - last); last = ts;
  readInput();
  let steps = 0;
  while (acc >= 1000 / 60 && steps < 4) {
    update(); clearEdges(); acc -= 1000 / 60; steps++;
  }
  if (steps === 4) acc = 0;
  render();
  musicTick();
}
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(innerWidth * DPR); cv.height = Math.round(innerHeight * DPR);
  // phones held upright get a narrower (taller-on-screen) view instead of a thin strip
  W = Math.round(clamp(H * innerWidth / innerHeight, innerHeight > innerWidth * 1.15 ? 560 : 960, 1200));
  K = Math.min(cv.width / W, cv.height / H); OX = (cv.width - W * K) / 2; OY = (cv.height - H * K) / 2;
  PORTRAIT = innerHeight > innerWidth * 1.15;
  if (PORTRAIT) OY = Math.round(Math.min(OY, cv.height * 0.07));
  layoutUI(); if (cam) cam.max = (zone === 'under' ? UNDER_END : LEVEL_END) - W;
  ctx.imageSmoothingQuality = 'high';
  buildBG(); if (stage === 2 || BG2.sky) buildBG2();
  paintBgArt();
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); });

Promise.all(SRCS.map(loadImg).concat([musicReady.then(bump), loadAssets(), document.fonts ? document.fonts.ready : Promise.resolve()])).then(() => {
  if (IMG.ghost) FL.ghost = tint(IMG.ghost, '#ffffff');
  for (const k of ['mech_body', 'mech_legL', 'mech_legR', 'm2_idle', 'm2_walk', 'm2_slash', 'm2_idle_ns', 'm2_walk_ns', 'm2_slash_ns']) if (IMG[k]) { FL[k] = tint(IMG[k], '#ffffff'); RIM[k] = rimOf(IMG[k]); }
  applyArtHooks();
  const ld = document.getElementById('ld'); if (ld) ld.remove();
  resize();
  state = 'title'; stateT = 0;
  P = makePlayer();
  requestAnimationFrame(loop);
});
window.__game = {
  get stage() { return stage; }, get audio() { return AC ? AC.state + ':' + musK + ':' + musStep : 'none'; }, get P() { return P; }, get bossObj() { return boss; }, get ents() { return ents; }, get cam() { return cam; }, get hz() { return hazards; }, get stats() { return stats; }, get tip() { return tipCur && tipCur.txt; },
  step(n) { const fz = window.__freeze; window.__freeze = false; for (let i = 0; i < n; i++) { if (window.__dir) window.__dir(); readInput(); update(); clearEdges(); } window.__freeze = fz; render(); },
  dbg2: { riseSkeleton, startTransition, makeDragon, makeEnemy, mountDragon, get walrus() { return walrus; }, get archer() { return archer; }, setCam(x) { cam.x = cam.min = x; }, get boss() { return boss; } },
  get corpse() { return wCorpse; }, get zone() { return zone; }, skipWaves: () => { waveIdx = WAVES.length - 1; uIdx = UWAVES.length; activeWave = null; cam.lock = null; }, spawnWalrus: () => { walrusT = 1; }, get track() { return curTrack; }, dbg: { makeDragon, makeEnemy, mountDragon, startMagic, get boss() { return boss; }, get pickups() { return pickups; } }, get state() { return state; }, set state(v) { state = v; }, get P() { return P; }, get ents() { return ents; }, get cam() { return cam; }, newGame, keys, inp, startBoss: () => { cam.x = LEVEL_END - W; cam.min = cam.x; waveIdx = WAVES.length - 1; P.x = cam.x + 200; } };
