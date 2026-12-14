'use strict';
// ============================================================
//  DEEPER COMBAT: 4-hit strings with finishers, dash, grabs & throws,
//  juggles and air attacks, thrown bodies bowling over the crowd
// ============================================================
function pHit(n = 1) { if (!P) return; P.hits += n; P.hitsT = 110; if (P.hits > (stats.maxHits || 0)) stats.maxHits = P.hits; }
// which swing comes next in the string: J, J, J, then a finisher picked by the stick
function nextAtk(p) {
  if (p.chain === 1) return 'a2';
  if (p.chain === 2) return 'a3';
  if (p.chain === 3) {
    // the stick direction counts from when the button was pressed (queued presses) or right now
    const ix = p.qx || inp.x, iy = p.qy || inp.y; p.qx = p.qy = 0;
    if (iy < -0.3) return 'up';                            // launcher
    if (ix && sgn(ix) === p.face) return 'thrust';         // piercing lunge
    if (ix) p.face = sgn(ix);
    return 'a4';                                          // overhead crusher
  }
  p.qx = p.qy = 0;
  return 'a1';
}
// ---- dash: a short burst with a few invulnerable frames; cancels attack recovery ----
function startDash(p, mx) {
  if (mx) p.face = sgn(mx);
  p.st = 'dash'; p.f = 0; p.vz = inp.y * 1.6; p.vx = p.face * 10.5 * (p.power > 0 ? 1.3 : 1); p.dashCd = 26; p.inv = Math.max(p.inv, 9);
  p.grabT = 0; sfx('swing', 0.7); sfx('step', 0.6);
  for (let i = 0; i < 10; i++) parts.push({ type: 'smoke', x: p.x - p.face * rnd(0, 40), z: p.z - 1, h: rnd(0, 30), vx: -p.face * rnd(0.5, 2), vz: 0, vh: rnd(0.2, 1), life: 30, max: 30, size: rnd(6, 10) });
}
function updateDash(p) {
  p.f++; p.vx *= 0.88; p.vz *= 0.85;
  if (p.f % 3 === 0) parts.push({ type: 'smoke', x: p.x - p.face * 30, z: p.z - 1, h: rnd(0, 20), vx: -p.face, vz: 0, vh: 0.5, life: 24, max: 24, size: rnd(5, 8) });
  if (inp.atk) { startAtk(p, 'dash'); return; }
  if (inp.jmp && p.f > 2) { p.st = 'jump'; p.t = 0; p.vh = 10.5; p.h = 0.1; p.jvx = p.face * 6.2; p.jvz = 0; p.jatk = false; p.jcount = 0; p.dive = false; sfx('swing', 0.6); return; }
  if (p.f >= 16) p.st = 'idle';
}
// ---- grabs: walk into a foe (instantly if it is staggered) ----
const GRABBABLE = { demon: 1, skeleton: 1, rime: 1, brute: 1 };
function grabbable(o, p, dir) {
  if (!GRABBABLE[o.kind] || o.dead || o.onDragon || o.held || o.h > 0.5) return false;
  if (o.st !== 'hurt') return false; // only staggered foes: walking up to a fresh one never grabs by accident
  if (sgn(o.x - p.x) !== dir || Math.abs(o.z - p.z) > 14) return false;
  const reach = 84 + o.w;
  return Math.abs(o.x - p.x) < reach * (p.pscale || 1);
}
function tryGrab(p, mx) {
  if (!mx || p.power > 0) { p.grabT = 0; return false; }
  const e = ents.find(o => grabbable(o, p, sgn(mx)));
  if (!e) { p.grabT = 0; return false; }
  p.grabT = (p.grabT || 0) + 1;
  if (p.grabT < 3) return false;
  p.grabT = 0; p.st = 'grab'; p.f = 0; p.knees = 0; p.kneeF = 0; p.grabbed = e; p.face = sgn(mx); p.vx = p.vz = 0;
  e.held = true; e.st = 'hurt'; e.stun = 999; e.token = false; e.vx = e.vz = 0; e.face = -p.face; e.combo = 0;
  sfx('clank', 0.8); hitstop = Math.max(hitstop, 4); stats.grabs = (stats.grabs || 0) + 1;
  tip('grab2', 'GRABBED!  J: KNEE  \u00b7  K, OR J WITH \u2190 HELD: THROW \u2014 THROWN FOES BOWL OVER OTHERS', 'GRABBED!  SWORD: KNEE  \u00b7  JUMP: THROW');
  return true;
}
function releaseHeld(e) { e.held = false; if (P && P.grabbed === e) { P.grabbed = null; if (P.st === 'grab') P.st = 'idle'; } }
function releaseGrab(p, shove) {
  const e = p.grabbed; p.grabbed = null; if (p.st === 'grab') p.st = 'idle';
  if (e) { e.held = false; if (!e.dead && e.st === 'hurt') { e.stun = 12; if (shove) { e.vx = p.face * 3; addText(e.x, e.z, e.ht + 10, 'BREAK!', '210,210,210'); } } }
}
function updateGrab(p) {
  const e = p.grabbed;
  if (!e || e.dead || e.remove || !e.held) { releaseGrab(p, 0); return; }
  p.f++; p.vx = p.vz = 0;
  e.x = p.x + p.face * (54 + e.w * 0.6) * (p.pscale || 1); e.z = p.z; e.h = 0; e.face = -p.face; e.st = 'hurt'; e.stun = 999; e.vx = e.vz = 0;
  if (p.kneeF > 0) {
    p.kneeF++;
    if (p.kneeF === 7) {
      e.combo = 0; damage(e, 7, p.face, { stun: 999, push: 0.01 }); pHit();
      if (e.dead || !e.held) { releaseGrab(p, 0); return; }
      e.st = 'hurt'; spark(e.x - p.face * 10, e.z, 80, 10); sfx('heavy', 0.7); cam.shake = Math.max(cam.shake, 5);
    }
    if (p.kneeF >= 16) p.kneeF = 0;
    return;
  }
  const back = !!inp.x && sgn(inp.x) !== p.face;
  if (inp.jmp || (inp.atk && (back || p.knees >= 2))) { throwGrabbed(p, back ? -p.face : p.face, back); return; }
  if (inp.atk) { p.knees++; p.kneeF = 1; return; }
  if (p.f > 120) releaseGrab(p, 1); // held too long: it wriggles free
}
function throwGrabbed(p, dir, back) {
  const e = p.grabbed; p.grabbed = null; e.held = false; e.combo = 0;
  p.st = 'atk'; p.atk = back ? 'throwB' : 'throwF'; p.f = 0; p.connected = true; p.hitList.clear(); p.queued = false; p.queuedShd = false;
  if (back) { e.x = p.x + dir * 40; p.face = dir; }
  e.tHit = new Set();
  damage(e, back ? 20 : 18, dir, { kd: true, kx: 11 });
  pHit(); stats.throws = (stats.throws || 0) + 1;
  if (e.st === 'fall') { e.thrown = 55; e.vh = back ? 11 : 8; e.vx = dir * (back ? 7.5 : 11); }
  sfx('heavy'); sfx('swing', 1); cam.shake = Math.max(cam.shake, 12); hitstop = Math.max(hitstop, 8);
}
// a thrown body is a weapon: it knocks down every foe it flies through
function thrownHits(e) {
  e.thrown--; if (!e.tHit) e.tHit = new Set();
  for (const o of ents) {
    if (o === e || !isFoe(o) || o.dead || o.held || e.tHit.has(o) || ['fall', 'down', 'getup', 'rise', 'intro', 'dying'].includes(o.st)) continue;
    if (Math.abs(o.x - e.x) > 40 + o.w * 0.6 || Math.abs(o.z - e.z) > 26 || e.h > o.ht) continue;
    e.tHit.add(o);
    if (isBoss(o)) { damage(o, 14, sgn(e.vx) || 1, {}); pHit(); e.vx *= -0.3; e.thrown = 0; return; }
    damage(o, 16, sgn(e.vx) || 1, { kd: true, kx: 7 }); pHit(); spark(o.x, o.z, 80, 14); addText(o.x, o.z, o.ht + 20, 'STRIKE!', '255,200,120');
  }
}
// ---- air game: two swings per jump, or hold DOWN + J for a diving stomp ----
function airAttackInput(p) {
  if (p.jatk) p.jatkF = (p.jatkF || 0) + 1;
  if (!inp.atk || p.dive) return;
  if (inp.y > 0.3 && p.h > 30) { p.dive = true; p.jatk = true; p.vh = -12; p.jvx = p.face * 5.5; p.hitList.clear(); sfx('swing', 1); return; }
  if (!p.jatk || (p.jatkF > 12 && (p.jcount || 0) < 2)) {
    p.jatk = true; p.jatkF = 0; p.jcount = (p.jcount || 0) + 1; p.hitList.clear(); sfx('swing');
    if (p.jcount === 2) p.vh = Math.max(p.vh, 3.5); // a little hang time for the second air hit
  }
}
function diveUpdate(p) {
  hitBox(p, p.x - 30 * p.face, p.x + p.face * 90, 26, p.h - 40, p.h + 120, 15 * (p.power > 0 ? 2.5 : 1), { kd: true, kx: 7, dir: p.face, juggle: true });
  if (frame % 2 === 0) parts.push({ type: 'fire', dark: 1, x: p.x + rnd(-20, 20), z: p.z, h: p.h + rnd(0, 80), vx: 0, vz: 0, vh: rnd(1, 2), life: 14, max: 14, size: rnd(6, 10) });
}
function diveLand(p) {
  p.dive = false; p.t = -10; // heavier landing recovery: whiffing it is punishable
  cam.shake = Math.max(cam.shake, 14); sfx('boom', 0.7); ring(p.x, p.z, 120, '255,150,60'); hitstop = Math.max(hitstop, 5);
  for (const e of ents) if (isFoe(e) && !e.dead && !isBoss(e) && !e.held && !['down', 'getup', 'rise', 'intro', 'fall'].includes(e.st) && Math.abs(e.x - p.x) < 110 && Math.abs(e.z - p.z) < 30) { damage(e, 10, sgn(e.x - p.x) || p.face, { kd: true, kx: 6 }); pHit(); }
  for (let i = 0; i < 16; i++) parts.push({ type: 'debris', x: p.x + rnd(-60, 60), z: p.z + rnd(-10, 10), h: 0, vx: rnd(-3, 3), vz: rnd(-1, 1), vh: rnd(3, 8), life: 45, max: 45, size: rnd(3, 6) });
}
// ---- enemy squad logic helpers ----
function aggro() { return stage === 2 ? 2 : waveIdx >= 2 ? 2 : 1; }
function tokenCap() { return boss && !boss.dead ? 2 : aggro() > 1 ? 3 : 2; }
function pickSide(e, tgt) {
  let L = 0, R = 0;
  for (const o of ents) if (o !== e && isFoe(o) && !o.dead && !isBoss(o)) { if (o.x < tgt.x) L++; else R++; }
  let cur = sgn(e.x - tgt.x) || 1;
  if ((cur < 0 ? L : R) > (cur < 0 ? R : L) + 1) cur = -cur; // crowded side: go round the back
  const gx = tgt.x + cur * 120;
  if (gx < cam.x + 50 || gx > cam.x + W - 50) cur = -cur;  // never pick a spot off the edge of the arena
  return cur;
}
// ---- drawing: map the new moves onto the mech's existing poses ----
function drawPlayerPosed(p, x, y, sc) {
  const st0 = p.st, atk0 = p.atk, f0 = p.f, jatk0 = p.jatk;
  if (p.st === 'atk' && ATK[p.atk] && ATK[p.atk].pose) { const A = ATK[p.atk], B = ATK[A.pose]; p.atk = A.pose; p.f = Math.round(f0 / A.len * B.len); }
  else if (p.st === 'dash') p.st = 'run';
  else if (p.st === 'grab') { if (p.kneeF > 0) { p.st = 'atk'; p.atk = 'a1'; p.f = Math.round(clamp(p.kneeF / 16, 0, 1) * ATK.a1.len); } else p.st = 'throw'; }
  else if (p.st === 'jump' && p.dive) p.jatk = true;
  try { drawMech(p, x, y, sc); } finally { p.st = st0; p.atk = atk0; p.f = f0; p.jatk = jatk0; }
}
// a huge boss standing in front of the player no longer hides it: draw a see-through ghost of the mech on top
let XR = null;
function xrayPlayer() {
  if (!P || P.mount || (P.dead && P.st === 'down') || P.st === 'drop') return;
  const b = ents.find(e => (isBoss(e) || e.kind === 'brute' || e.kind === 'dragon') && !e.dead && e.z > P.z + 1 && Math.abs(e.x - P.x) < e.w * 1.8 + 70 && Math.abs(e.z - P.z) < 120);
  if (!b) return;
  if (P.inv > 0 && P.st !== 'magic' && frame % 4 < 2) return;
  if (!XR) XR = document.createElement('canvas');
  if (XR.width !== cv.width || XR.height !== cv.height) { XR.width = cv.width; XR.height = cv.height; }
  const xc = XR.getContext('2d'); xc.setTransform(1, 0, 0, 1, 0, 0); xc.clearRect(0, 0, XR.width, XR.height); xc.setTransform(K, 0, 0, K, OX, OY);
  const main = ctx; ctx = xc;
  try { drawPlayerPosed(P, SX(P.x), SY(P.z, P.h), MS * (P.pscale || 1)); } finally { ctx = main; }
  xc.setTransform(1, 0, 0, 1, 0, 0); xc.globalCompositeOperation = 'source-atop'; xc.fillStyle = 'rgba(255,190,110,.35)'; xc.fillRect(0, 0, XR.width, XR.height); xc.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.6; ctx.drawImage(XR, 0, 0); ctx.restore();
}
// ---- HUD: hit counter ----
function drawComboHUD() {
  if (!P || P.hits < 2) return;
  const a = Math.min(1, P.hitsT / 20), pop = 1 + Math.max(0, (P.hitsT - 100) / 10) * 0.35;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W - 30, W < 900 ? 150 : 92); ctx.scale(pop, pop);
  ctx.textAlign = 'right'; ctx.font = '900 40px Oswald, Impact, sans-serif'; ctx.lineWidth = 6; ctx.strokeStyle = '#1a0402';
  ctx.fillStyle = P.hits >= 10 ? '#ffe070' : P.hits >= 5 ? '#ffb040' : '#ff7a3a';
  ctx.strokeText(String(P.hits), -64, 0); ctx.fillText(String(P.hits), -64, 0);
  ctx.font = '700 20px Oswald, Impact, sans-serif'; ctx.strokeText('HITS', 0, 0); ctx.fillStyle = '#e8dcc8'; ctx.fillText('HITS', 0, 0);
  ctx.restore();
}
