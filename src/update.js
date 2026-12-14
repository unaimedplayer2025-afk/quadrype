'use strict';
function update() {
  frame++; stateT++;
  if (state === 'title') {
    const pressed = inp.start || inp.atk || inp.jmp || inp.any;
    if (pressed && !titleMusicOn) { titleMusicOn = true; playTrack('title'); return; }
    if ((inp.start || inp.atk || inp.shd || inp.jmp) && stateT > 10) { state = 'intro'; stateT = 0; }
    return;
  }
  if (state === 'intro') { if ((inp.start || inp.atk || inp.jmp) && stateT > 20) { state = 'play'; stateT = 0; newGame(); } if (stateT > 660) { state = 'play'; stateT = 0; newGame(); } return; }
  if (state === 'over') { if (stateT > 90 && (inp.start || inp.atk || inp.jmp)) { const sc = stats.stageScore0 || 0; state = 'play'; stateT = 0; P = null; startStage(stage, false); stats.score = sc; } return; }
  if (state === 'stageclear') { if (stateT > 90 && (inp.start || inp.atk || inp.jmp)) { if (!BG2.sky) { buildBG2(); paintBgArt(); } state = 'card'; stateT = 0; playTrack('stage2'); } return; }
  if (state === 'card') { if (stateT > 210 || (stateT > 40 && (inp.start || inp.atk || inp.jmp))) { state = 'play'; stateT = 0; startStage(2, true); } return; }
  if (state === 'victory' || state === 'clear') { if (stateT > 150 && (inp.start || inp.atk || inp.jmp)) { state = 'title'; stateT = 0; stage = 1; titleMusicOn = true; playTrack('title'); } return; }
  if (state !== 'play' || window.__freeze) return;
  if (slowmo > 0) { slowmo--; if (slowmo % 3 !== 0) { updateParts(); return; } }
  if (fadeTo) { fadeT++; if (fadeT === 32) doSwitch(fadeTo); if (fadeT >= 64) fadeTo = null; updateParts(); return; }
  if (hitstop > 0) { hitstop--; return; }
  updatePlayer(P);
  heroFx(P);
  if (stage === 1) updateZones();
  for (const e of ents) {
    if (e.kind === 'player') { physics(e); lavaCheck(e); continue; }
    if (e.kind === 'dragon') updateDragon(e);
    else updateEnemy(e);
    physics(e); lavaCheck(e);
  }
  if (!P.lavaHint) { const L = LAVA.find(([a]) => a > P.x && a - P.x < 330); if (L) { P.lavaHint = true; texts.push({ x: (L[0] + L[1]) / 2, z: 60, h: 210, s: 'JUMP THE LAVA!', col: '255,190,90', life: 150 }); } }
  if (frame % 2 === 0) for (const [a, b] of LAVA) if (b > cam.x - 50 && a < cam.x + W + 50) parts.push({ type: 'ember', x: rnd(a + 10, b - 10), z: rnd(0, DEPTH), h: 0, vx: rnd(-.3, .3), vz: 0, vh: rnd(1, 2.6), life: rnd(40, 90), max: 90, size: rnd(1.5, 3) });
  ents = ents.filter(e => !e.remove);
  { const dead = ents.filter(e => e.dead && !isBoss(e) && e.kind !== 'player'); if (dead.length > 30) dead[0].remove = true; }
  if (P.gore > 0) P.gore = Math.max(0, P.gore - 0.00015);
  for (const b of screenBlood) b.life--; screenBlood = screenBlood.filter(b => b.life > 0);
  updatePickups();
  updateHazards();
  if (zone === 'surface' && stage === 1) updateWalrus();
  updateWaves();
  ambient();
  updateParts();
  updateFx();
  // camera
  const target = P.x - W * 0.42;
  cam.max = zoneEnd() - W;
  if (cam.lock !== null) cam.x = lerp(cam.x, cam.lock, 0.15);
  else { cam.x = Math.max(cam.x, Math.min(target, cam.x + 6)); cam.x = clamp(cam.x, cam.min, cam.max); cam.min = cam.x; }
  if (cam.shake > 0) cam.shake *= 0.86;
  if (cam.shake < 0.3) cam.shake = 0;
  if (flash > 0) flash = Math.max(0, flash - 0.06);
  if (lightningT > 0) lightningT--;
  if (goT > 0) { goT--; if (cam.x > goX) goT = 0; }
  updateTips(); checkTips();
  if (banner) { banner.t++; if (banner.t > banner.dur) banner = null; }
  // boss defeated
  if (boss && boss.remove && state === 'play') { stats.time = (performance.now() - stats.t0) / 1000; state = stage === 1 ? 'stageclear' : 'victory'; stateT = 0; playTrack('victory'); }
}

