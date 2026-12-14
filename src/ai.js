'use strict';
// ---------------- enemy AI ----------------
function attackersCount() { return ents.filter(e => e.token && !e.dead).length; }
function updateEnemy(e) {
  if (e.guardOff > 0) e.guardOff--;
  e.t++; if (e.flash > 0) e.flash--; if (e.inv > 0) e.inv--;
  if (e.held) { e.vx = e.vz = 0; return; } // pinned in the player's grip
  if (e.comboT > 0 && --e.comboT === 0) e.combo = 0;
  if (e.headless && e.neckT > 0) {
    e.neckT--;
    if (e.neckT % 24 < 14) { const lying = e.st === 'down' || e.st === 'fall'; const nh = e.waist ? (lying ? e.h + 12 : e.h + 72 * e.T.scale) : (lying ? e.h + 14 : e.h + e.ht * 0.82), nx = lying && !e.waist ? e.x - e.face * e.ht * 0.55 : lying ? e.x - e.face * 30 : e.x;
      parts.push({ type: 'gore', x: nx, z: e.z, h: nh, vx: (lying ? -e.face * rnd(1, 3) : rnd(-1, 1)), vz: rnd(-.5, .5), vh: rnd(3, 8) * (0.3 + e.neckT / 180), life: 45, max: 45, size: rnd(1.5, 4) }); }
  }
  if (e.onDragon) { e.x = e.onDragon.x; e.z = e.onDragon.z; e.h = e.onDragon.h + 70; e.face = e.onDragon.face; return; }
  const T = e.T;
  if (e.kind === 'thief') { updateThief(e); return; }
  if (e.kind === 'colossus') { updateBoss(e); return; }
  if (e.kind === 'matriarch') { updateMatriarch(e); return; }
  if (e.st === 'rise') {
    e.vx = e.vz = 0;
    if (e.t % 3 === 0 && e.t < 64) { parts.push({ type: 'glitter', x: e.x + rnd(-24, 24), z: e.z, h: rnd(0, 20), vx: rnd(-1, 1), vz: 0, vh: rnd(2, 6), life: rnd(40, 80), max: 80, size: rnd(1.5, 3.5) }); parts.push({ type: 'wisp', x: e.x + rnd(-20, 20), z: e.z, h: rnd(0, 60), vx: 0, vz: 0, vh: rnd(0.5, 1.5), life: 50, max: 50, size: rnd(8, 16) }); }
    if (e.t > 70) { e.st = 'walk'; e.cd = 40; }
    return;
  }
  if (e.st === 'fall') {
    e.vh -= 0.5; e.h += e.vh; e.vz = 0;
    if (e.thrown > 0) thrownHits(e);
    if (e.h <= 0) { e.h = 0; if (e.thrown) { e.thrown = 0; cam.shake = Math.max(cam.shake, 9); sfx('boom', 0.45); ring(e.x, e.z, 70, '200,160,120'); } if (inLava(e.x) && !e.dead) return; if (e.vh < -4) { e.vh = 3; e.vx *= 0.5; } else { e.vh = 0; e.vx = 0; e.st = 'down'; e.t = 0; e.jug = 0; dustFx(e.x, e.z, e.T.scale, 6); } }
    return;
  }
  if (e.st === 'down') {
    e.vx = 0;
    if (e.dead) {
      if (!e.pooled && e.t > 6) { e.pooled = true; if (e.kind !== 'spider') decals.push({ x: e.x - e.face * 24 * e.T.scale, z: e.z, r: 5, grow: (e.charred ? 22 : 44) * e.T.scale, life: 99999, seed: Math.random() * 100 }); }
      if (e.smokeT > 0) { e.smokeT--; if (e.smokeT % 5 === 0) parts.push({ type: 'smoke', x: e.x + rnd(-30, 30), z: e.z - 1, h: rnd(5, 30), vx: rnd(-.3, .3), vz: 0, vh: rnd(0.6, 1.2), life: 80, max: 80, size: rnd(6, 11) }); }
      if (e.x < cam.x - 450) e.remove = true;
      return;
    }
    if (e.t > 50) { e.st = 'getup'; e.t = 0; e.inv = 24; }
    return;
  }
  if (e.st === 'getup') { if (e.t > 18) { e.st = 'walk'; e.cd = 40; } return; }
  if (e.st === 'hurt') { e.vx *= 0.85; if (--e.stun <= 0) { e.st = 'walk'; e.cd = Math.max(e.cd, 25); } return; }
  const tgt = P.mount ? P.mount : P;
  const pDown = ['down', 'getup', 'drop', 'fall'].includes(P.st) || P.inv > 0 && P.st !== 'ride';
  if (e.st === 'wind') {
    e.vx = 0; e.vz = 0;
    if (e.kind === 'spider' && e.t === T.wind) { e.st = 'lunge'; e.t = 0; e.vx = e.face * 7; e.vh = 4.5; e.h = 0.1; e.hitList.clear(); sfx('screech', 0.6); }
    else if (e.t >= T.wind && e.kind !== 'spider') { e.st = 'strike'; e.t = 0; e.hitList.clear(); sfx('swing', 0.8); e.vx = e.face * 2; }
    return;
  }
  if (e.st === 'strike') {
    e.vx *= 0.8;
    if (e.t >= 3 && e.t <= 9) hitBox(e, e.x + e.face * 0, e.x + e.face * T.range * 1.15, 22, 20, 160 * T.scale, T.dmg, { kd: e.kind === 'brute', kx: 7, dir: e.face });
    if (e.combo2 && e.t === 15) { e.combo2 = false; e.t = 0; e.hitList.clear(); sfx('swing', 0.8); e.vx = e.face * 2.5; } // second swing of a 2-hit string
    else if (e.t > 26) { e.st = 'walk'; e.cd = T.cd * (aggro() > 1 ? 0.75 : 1) + rnd(0, 40); e.token = false; e.backoff = 24 + rnd(0, 30); }
    return;
  }
  if (e.st === 'chargeW') { e.vx = e.vz = 0; e.face = tgt.x > e.x ? 1 : -1; if (e.t >= 34) { e.st = 'charge'; e.t = 0; e.hitList.clear(); } return; }
  if (e.st === 'charge') { // brute bull-rush
    e.vx = e.face * 7; e.vz = 0;
    if (e.t % 8 === 0) { sfx('step', 0.8); cam.shake = Math.max(cam.shake, 4); }
    hitBox(e, e.x, e.x + e.face * 80, 22, 0, 200, T.dmg, { kd: true, kx: 9, dir: e.face });
    if (e.t > 34 || e.x < cam.x + 50 || e.x > cam.x + W - 50 || inLava(e.x + e.vx * 6)) { e.st = 'walk'; e.vx = 0; e.cd = T.cd + 40; e.token = false; e.backoff = 40; }
    return;
  }
  if (e.st === 'leap') { e.vh -= 0.55; e.h += e.vh; if (e.h <= 0) { e.h = 0; e.vh = 0; e.st = 'walk'; } return; }
  if (e.st === 'lunge') {
    e.vh -= 0.5; e.h += e.vh;
    hitBox(e, e.x - 20 * e.face, e.x + e.face * 60, 22, 0, 120, T.dmg, { dir: e.face });
    if (e.h <= 0) { e.h = 0; e.vh = 0; e.vx = 0; e.st = 'walk'; e.cd = T.cd + rnd(0, 40); e.token = false; }
    return;
  }
  // walk / approach: up to tokenCap() foes press the attack, the rest circle, space out and flank
  e.st = 'walk';
  if (e.flankSide === undefined || frame - (e.sideT || 0) > 100) { e.sideT = frame + (e.ai | 0); e.flankSide = pickSide(e, tgt); }
  const side = e.token ? (e.x < tgt.x ? -1 : 1) : e.flankSide;
  const bonus = tgt.kind === 'dragon' ? 60 : 0;
  const ideal = T.range * 0.8 + bonus;
  let gx = tgt.x + side * ideal, gz = tgt.z + e.strafe * 6;
  const canAtk = e.token || attackersCount() < tokenCap();
  if (!canAtk || pDown || e.backoff > 0) { gx = tgt.x + side * (170 + (e.ai % 70)); gz = tgt.z + Math.sin(e.t * 0.02 + e.ai) * 55; }
  if (e.backoff > 0) e.backoff--;
  // going round to the far side: arc above or below the target instead of walking through it
  if (sgn(e.x - tgt.x) !== side && Math.abs(e.x - tgt.x) < 170) gz = tgt.z + (e.z < tgt.z ? -75 : 75);
  // side-step out of the lane when the player is swinging straight at a waiting foe
  if (!e.token && P.st === 'atk' && Math.abs(P.z - e.z) < 18 && sgn(e.x - P.x) === P.face && Math.abs(e.x - P.x) < 190 && e.kind !== 'brute' && (e.ai | 0) % 3 === 0) gz = e.z + (e.z < P.z ? -40 : 40);
  gz = clamp(gz, 0, DEPTH);
  const dx = gx - e.x, dz = gz - e.z;
  const s = T.spd * (pDown ? 0.6 : 1) * (aggro() > 1 ? 1.08 : 1);
  e.vx = Math.abs(dx) > 6 ? sgn(dx) * s : 0;
  e.vz = Math.abs(dz) > 4 ? sgn(dz) * s * 0.7 : 0;
  e.face = tgt.x > e.x ? 1 : -1;
  if (e.cd > 0) e.cd--;
  const adx = Math.abs(tgt.x - e.x), adz = Math.abs(tgt.z - e.z);
  if (canAtk && !pDown && e.cd <= 0 && adx < T.range + 12 + bonus && adx > 12 && adz < 14) {
    e.token = true; e.st = 'wind'; e.t = 0; e.vx = e.vz = 0;
    e.combo2 = (e.kind === 'demon' || e.kind === 'rime' || e.kind === 'skeleton') && Math.random() < 0.2 + 0.15 * aggro();
  } else if (e.kind === 'brute' && canAtk && !pDown && e.cd <= 0 && adx > 200 && adx < 380 && adz < 16 && Math.random() < 0.04) {
    e.token = true; e.st = 'chargeW'; e.t = 0; e.vx = e.vz = 0; sfx('roar', 0.6);
  }
  // lava: stop at the edge, or leap it if the target is across
  if (e.h <= 0 && e.vx) {
    const ahead = e.x + e.vx * 10;
    if (inLava(ahead)) {
      const L = lavaAt(ahead);
      const across = L && ((e.vx > 0 && tgt.x > L[1]) || (e.vx < 0 && tgt.x < L[0]));
      if (across && e.kind !== 'brute') { e.st = 'leap'; e.t = 0; e.vh = 10; e.h = 0.1; e.vx = sgn(e.vx) * 5.2; e.vz = 0; return; }
      e.vx = 0;
    }
  }
  // keep from stacking on each other
  for (const o of ents) if (o !== e && isFoe(o) && !o.dead && Math.abs(o.x - e.x) < 30 && Math.abs(o.z - e.z) < 10) { e.vz += (e.z < o.z ? -0.5 : 0.5); }
}
function updateThief(e) {
  if (e.st === 'trip') {
    e.vh -= 0.5; e.h += e.vh; e.vx *= 0.97;
    if (e.h <= 0) { e.h = 0; e.vh = 0; e.st = 'run'; e.vx = 0; }
    return;
  }
  e.st = 'run';
  const dir = e.flee ? 1 : -1;
  e.face = dir; e.vx = dir * (e.flee ? 4.2 : 2.6); e.vz = Math.sin(e.t * 0.05) * 0.6;
  if (e.x < cam.x - 120 || e.x > cam.x + W + 150) e.remove = true;
}
function updateBoss(b) {
  const T = b.T;
  if (b.dead) {
    b.vx *= 0.9;
    if (b.st !== 'dying') { b.st = 'dying'; b.t = 0; }
    if (b.t % 8 === 0) { spark(b.x + rnd(-60, 60), b.z, rnd(40, 280), 10, 'fire', 7); sfx('hit', 0.6); }
    if (b.t === 150) { sfx('boom', 1.4); cam.shake = 40; flash = 1; flashCol = '255,160,80'; for (let i = 0; i < 60; i++) parts.push({ type: 'debris', x: b.x + rnd(-80, 80), z: b.z, h: rnd(40, 300), vx: rnd(-8, 8), vz: rnd(-2, 2), vh: rnd(2, 10), life: 80, max: 80, size: rnd(4, 10) }); }
    if (b.t > 160) b.remove = true;
    if (b.t === 200 || b.t > 160) {}
    return;
  }
  if (b.st === 'intro') { b.vx = -0.8; if (b.t > 120) { b.st = 'walk'; b.cd = 40; } if (b.t % 30 === 0) { sfx('step', 1); cam.shake = 6; } return; }
  if (b.st === 'stagger') { b.vx *= 0.9; if (b.t > 40) { b.st = 'walk'; b.cd = 20; } return; }
  const tgt = P.mount || P;
  const dx = tgt.x - b.x, adx = Math.abs(dx), dz = tgt.z - b.z;
  if (b.st === 'walk') {
    b.face = sgn(dx);
    b.vx = adx > 120 ? sgn(dx) * T.spd : 0; b.vz = Math.abs(dz) > 6 ? sgn(dz) * 0.9 : 0;
    if (b.t % 34 === 0 && b.vx) { sfx('step', 0.8); cam.shake = Math.max(cam.shake, 3); }
    if (--b.cd <= 0) {
      const pDown = ['down', 'getup', 'drop'].includes(P.st);
      if (!pDown) {
        const ph2 = b.hp < b.maxhp * 0.5;
        if (adx < 170 && Math.abs(dz) < 40) { b.st = Math.random() < 0.55 ? 'slamW' : 'swipeW'; b.t = 0; b.vx = b.vz = 0; }
        else if (ph2 && adx < 560 && Math.abs(dz) < 60 && Math.random() < 0.5) { b.st = 'slamW'; b.t = 0; b.vx = b.vz = 0; } // long-range quake
        else if (adx > 260 && Math.abs(dz) < 30) { b.st = 'chargeW'; b.t = 0; b.vx = b.vz = 0; sfx('roar', 0.8); }
        else b.cd = 10;
      } else b.cd = 20;
    }
    return;
  }
  if (b.st === 'slamW') { if (b.t >= T.wind) { b.st = 'slam'; b.t = 0; } return; }
  if (b.st === 'slam') {
    if (b.t === 4) {
      sfx('boom', 1.1); cam.shake = 26; ring(b.x + b.face * 120, b.z, 230, '255,120,50');
      for (let i = 0; i < 30; i++) parts.push({ type: 'debris', x: b.x + b.face * rnd(60, 200), z: b.z + rnd(-20, 20), h: 0, vx: rnd(-3, 3), vz: rnd(-1, 1), vh: rnd(3, 9), life: 60, max: 60, size: rnd(3, 7) });
      b.hitList.clear();
      if (Math.abs(tgt.z - b.z) < 45 && sgn(tgt.x - b.x) === b.face && Math.abs(tgt.x - b.x) < 300 && tgt.h < 30) damage(P.mount ? P.mount : P, T.dmg + 4, b.face, { kd: true, kx: 7 });
      if (b.hp < b.maxhp * 0.5) { hazards.push({ kind: 'quake', x: b.x + b.face * 150, z: b.z, vx: b.face * 7.5, t: 0 }); hazards.push({ kind: 'quake', x: b.x - b.face * 60, z: b.z, vx: -b.face * 6, t: 0 }); tip('quake', 'SHOCKWAVES! JUMP OVER THE GLOWING CRACKS'); }
      if (P.mount && P.mount === tgt) {}
    }
    if (b.t > 40) { b.st = 'walk'; b.cd = T.cd; } return;
  }
  if (b.st === 'swipeW') { if (b.t >= 24) { b.st = 'swipe'; b.t = 0; b.hitList.clear(); sfx('swing', 1); } return; }
  if (b.st === 'swipe') {
    if (b.t >= 3 && b.t <= 10) hitBox(b, b.x, b.x + b.face * 210, 40, 0, 260, T.dmg, { kd: true, kx: 9, dir: b.face });
    if (b.t > 34) { if (b.hp < b.maxhp * 0.5 && !b.chained && Math.abs(tgt.z - b.z) < 70) { b.chained = true; b.st = 'slamW'; b.t = T.wind - 14; } else { b.chained = false; b.st = 'walk'; b.cd = b.hp < b.maxhp * 0.5 ? T.cd * 0.6 : T.cd; } } return;
  }
  if (b.st === 'chargeW') { if (b.t >= 34) { b.st = 'charge'; b.t = 0; b.hitList.clear(); } return; }
  if (b.st === 'charge') {
    b.vx = b.face * 7.5; b.vz = 0;
    if (b.t % 10 === 0) { sfx('step', 1); cam.shake = 8; }
    hitBox(b, b.x, b.x + b.face * 110, 34, 0, 260, T.dmg, { kd: true, kx: 10, dir: b.face });
    if (b.t > 55 || b.x < cam.x + 90 || b.x > cam.x + W - 90) { b.st = 'walk'; b.cd = T.cd + 20; b.vx = 0; cam.shake = 14; sfx('boom', 0.6); }
    return;
  }
}

// ---------------- generic physics ----------------
function physics(e) {
  if (e.kind === 'dragon') return;
  if (e.onDragon || (e.kind === 'player' && e.mount)) return;
  e.x += e.vx; e.z = clamp(e.z + e.vz, 0, DEPTH);
  if (e.kind === 'player') { const m = 50 + ((e.pscale || 1) - 1) * 120; e.x = clamp(e.x, cam.x + m, cam.x + W - m); }
  else if (e.kind !== 'thief' && cam.lock !== null && !e.dead && e.st !== 'fall') {
    // foes that entered the arena stay in it
    if (e.x > cam.x + 30 && e.x < cam.x + W - 30) e.entered = true;
    if (e.entered) e.x = clamp(e.x, cam.x + 30, cam.x + W - 30);
  }
}

// ---------------- pickups ----------------
function updatePickups() {
  for (const k of pickups) {
    k.t++;
    if (k.h > 0 || k.vh) { k.vh -= 0.4; k.h += k.vh; k.x += k.vx; if (k.h <= 0) { k.h = 0; k.vh = Math.abs(k.vh) > 2 ? -k.vh * 0.4 : 0; k.vx *= 0.6; } }
    if (!P.dead && Math.abs(P.x - k.x) < 44 && Math.abs(P.z - k.z) < 20 && P.h < 30 && k.t > 20) {
      k.got = true; sfx('pickup');
      if (k.type === 'pot') { P.pots = Math.min(6, P.pots + 1); addText(k.x, k.z, 80, '+ POWER', '120,190,255'); }
      else { P.hp = Math.min(P.maxhp, P.hp + 40); addText(k.x, k.z, 80, '+ HEALTH', '255,120,90'); }
      spark(k.x, k.z, 20, 12, k.type === 'pot' ? 'elec' : 'spark', 4);
    }
  }
  pickups = pickups.filter(k => !k.got && k.x > cam.x - 200);
}

// ---------------- particles ----------------
function updateParts() {
  for (const q of parts) {
    q.life--;
    if (q.type === 'ring' || q.type === 'bolt') continue;
    q.x += q.vx || 0; q.z += q.vz || 0; q.h += q.vh || 0;
    if (q.type === 'fire') { q.vh += 0.08; q.vx *= 0.96; q.size *= 1.04; }
    else if (q.type === 'smoke') { q.vh = Math.min(q.vh + 0.02, 1.2); q.size *= 1.015; q.vx *= 0.98; }
    else if (q.type === 'ember') { q.vh += 0.02; q.vx += Math.sin(q.life * 0.2) * 0.05; }
    else if (q.type === 'tracer') { }
    else if (q.type === 'wisp' || q.type === 'stink') { q.vh += 0.02; q.size *= 1.01; }
    else if (q.type === 'glitter') { q.vh -= 0.05; q.vx *= 0.97; q.vh *= 0.98; if (q.h < 0) { q.h = 0; q.vh = 0; q.vx *= 0.5; } }
    else if (q.type === 'soulfx') { q.vh *= 1.01; }
    else if (q.type === 'dbot') {
      if (!q.land) { q.vh -= 0.3; q.rot += q.vr; if (q.h <= 0) { q.h = 0; q.land = true; q.vh = 0; if (Math.random() < 0.3) parts.push({ type: 'spark', x: q.x, z: q.z, h: 2, vx: rnd(-2, 2), vz: 0, vh: rnd(1, 3), life: 10, max: 10, size: 1.2 }); } }
      else { const dd = q.d, tx = dd && !dd.dead ? dd.x - dd.face * 40 : q.x; const dir = sgn(tx - q.x) || 1; q.vx = dir * 2.6; q.vh = 0; q.rot = dir > 0 ? 0 : Math.PI; if (Math.abs(tx - q.x) < 30 || q.life < 2) q.life = Math.min(q.life, 1); }
    }
    else if (q.type === 'torso' || q.type === 'gib' || q.type === 'sleg' || q.type === 'bone' || q.type === 'skull') {
      q.vh -= 0.42; q.rot += q.vr;
      if (q.h < (q.type === 'torso' ? 14 * q.sc : 0)) { q.h = q.type === 'torso' ? 14 * q.sc : 0; if (q.vh < -2.5 && q.type !== 'bone' && q.type !== 'skull') { decals.push({ x: q.x, z: q.z, r: q.type === 'torso' ? 18 : 6, life: 4000, seed: Math.random() * 100, col: q.type === 'sleg' ? '70,90,10' : undefined }); sfx('step', 0.4); } q.vh = Math.abs(q.vh) > 2.5 ? -q.vh * 0.32 : 0; q.vx *= 0.5; q.vr *= 0.5;
        if (q.type === 'torso' && Math.abs(q.vh) < 0.1) { const tgt = Math.round(q.rot / (Math.PI / 2)) * (Math.PI / 2); q.rot += (tgt - q.rot) * 0.2; q.vr = 0; } }
      if (q.type === 'torso' && q.life > q.max - 120 && q.life % 2 === 0) parts.push({ type: 'gore', x: q.x, z: q.z, h: q.h, vx: rnd(-1.5, 1.5), vz: 0, vh: rnd(0, 3), life: 30, max: 30, size: rnd(2, 3.5) });
    }
    else if (q.type === 'head') { q.vh -= 0.42; q.rot += q.vr; if (q.h < 0) { q.h = 0; if (q.vh < -2) { decals.push({ x: q.x, z: q.z, r: 9, life: 4000, seed: Math.random() * 100 }); sfx('step', 0.5); } q.vh = Math.abs(q.vh) > 2 ? -q.vh * 0.38 : 0; q.vx *= 0.55; q.vr *= 0.55; } if (q.life > q.max - 70 && q.life % 3 === 0) parts.push({ type: 'gore', x: q.x, z: q.z, h: q.h, vx: rnd(-1, 1), vz: 0, vh: rnd(0, 2), life: 30, max: 30, size: 2 }); }
    else { q.vh -= 0.35; if (q.h < 0) { q.h = 0; q.vh *= -0.35; q.vx *= 0.6; q.vz *= 0.6; if ((q.type === 'ichor' || q.type === 'gore' || q.type === 'goo') && !q.splat) { q.splat = 1; decals.push({ x: q.x, z: q.z, r: q.size * 2.6, life: 4000, seed: Math.random() * 100, col: q.type === 'goo' ? '80,100,10' : undefined }); q.life = Math.min(q.life, 3); } } }
  }
  parts = parts.filter(q => q.life > 0 && !(q.keep && q.x < cam.x - 500));
  if (parts.length > 1100) { let ex = parts.length - 1100; parts = parts.filter(q => q.keep || ex-- <= 0); }
  for (const d of decals) { d.life--; if (d.grow && d.r < d.grow) d.r += 0.14; }
  decals = decals.filter(d => d.life > 0 && d.x > cam.x - 500);
  if (decals.length > 320) decals.splice(0, decals.length - 320);
  for (const t of texts) { t.life--; t.h += 0.8; }
  texts = texts.filter(t => t.life > 0);
}
function ambient() {
  // embers and ash drifting through the scene
  if (frame % 3 === 0 && stage === 1) parts.push({ type: 'ember', x: cam.x + rnd(0, W + 200), z: rnd(-20, DEPTH), h: rnd(-10, 20), vx: rnd(-1.2, -0.2), vz: 0, vh: rnd(0.6, 1.8), life: rnd(100, 200), max: 200, size: rnd(1, 2.6) });
  if (zone === 'surface' && stage === 1 && frame % 50 === 0 && Math.random() < 0.5) { lightningT = 14; if (Math.random() < 0.6) sfx('thunder', 0.25); }
  // smoke from the mech's stacks
  if (P && !P.mount && frame % 6 === 0 && state === 'play') {
    const sx = P.x + P.face * -8 + rnd(-34, 34) * (P.pscale || 1), sh = P.h + 192 * (P.pscale || 1);
    parts.push({ type: 'smoke', x: sx, z: P.z - 1, h: sh, vx: rnd(-.4, .4) - P.vx * 0.3, vz: 0, vh: rnd(0.6, 1.2), life: 70, max: 70, size: rnd(6, 10) });
  }
}

