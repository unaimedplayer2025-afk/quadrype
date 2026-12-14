'use strict';
// ============================================================
//  STAGE 2 — THE FROZEN CITADEL
// ============================================================
const isBoss = e => e.kind === 'colossus' || e.kind === 'matriarch';
let icicleT = 260;
function startStage(n, carry) {
  const keep = carry && P ? { lives: P.lives, pots: P.pots } : null;
  stage = n; WAVES = n === 2 ? WAVES2 : WAVES1;
  if (n === 2 && !BG2.sky) { buildBG2(); paintBgArt(); }
  ents = []; parts = []; fx = []; pickups = []; decals = []; texts = []; screenBlood = []; hazards = [];
  cam = { x: 0, min: 0, max: LEVEL_END - W, lock: null, shake: 0 };
  zone = 'surface'; uIdx = 0; fadeTo = null; fadeT = 0; holdT = 0;
  walrus = null; walrusT = 480; wSpray = []; archer = null; archerDone = n === 2; arrows = []; wCorpse = null;
  P = makePlayer(); if (keep) { P.lives = keep.lives; P.pots = Math.max(1, keep.pots); }
  ents.push(P);
  boss = null; waveIdx = 0; activeWave = null; goT = 0; magicFx = null; slowmo = 0; hitstop = 0; icicleT = 300; flash = 0;
  stats.stageScore0 = stats.score || 0;
  banner = n === 2 ? { t: 0, big: 'STAGE 2', small: 'THE FROZEN CITADEL', dur: 200, ice: true } : { t: 0, big: 'STAGE 1', small: 'THE BURNING CITY', dur: 200 };
  playTrack(n === 2 ? 'stage2' : 'stage');
  if (TO_BOSS) { waveIdx = WAVES.length - 1; cam.x = cam.min = LEVEL_END - W - 300; P.x = cam.x + 220; }
}
// a shield knight turns light hits that land on its front
function rimeBlock(t, dir, o) {
  if (t.guardOff > 0 || ['hurt', 'down', 'fall', 'getup', 'rise'].includes(t.st)) return false;
  if (o.kd || o.magic || o.fire || o.gb) {
    if (dir === -t.face) { t.guardOff = 100; spark(t.x + t.face * 30, t.z, 95, 16, 'glitter', 6); addText(t.x, t.z, t.ht + 16, 'GUARD BROKEN', '160,220,255'); sfx('clank', 1.1); }
    return false;
  }
  if (dir !== -t.face) return false; // struck from behind: no block
  t.vx = dir * 2.4; t.flash = 3; hitstop = Math.max(hitstop, 3); sfx('clank', 1); spark(t.x + t.face * 34, t.z, 95, 10, 'spark', 5);
  t.blocks = (t.blocks || 0) + 1;
  if (frame - (t.blockTxt || -99) > 30) { addText(t.x, t.z, t.ht + 16, 'BLOCKED', '170,210,255'); t.blockTxt = frame; }
  if (t.blocks >= 4) { t.blocks = 0; t.guardOff = 90; addText(t.x, t.z, t.ht + 30, 'GUARD BROKEN', '160,220,255'); t.st = 'hurt'; t.t = 0; t.stun = 40; t.token = false; }
  return true;
}
function drawRimeShield(e, fl) {
  if (e.st === 'fall' || e.st === 'down' || e.st === 'getup' || e.dead) return;
  const down = e.guardOff > 0 || e.st === 'hurt';
  ctx.save(); ctx.translate(down ? 18 : 30, down ? -40 : -84); ctx.rotate(down ? 0.8 : 0.06);
  ctx.beginPath(); ctx.moveTo(-16, -40); ctx.quadraticCurveTo(0, -48, 16, -40); ctx.lineTo(18, 14); ctx.quadraticCurveTo(10, 36, 0, 46); ctx.quadraticCurveTo(-10, 36, -18, 14); ctx.closePath();
  const g = ctx.createLinearGradient(-18, -40, 18, 40); g.addColorStop(0, fl ? '#fff' : '#d8f0ff'); g.addColorStop(0.4, fl ? '#fff' : '#7aa4c8'); g.addColorStop(1, fl ? '#eee' : '#24384e');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#0a1422'; ctx.lineWidth = 2.5; ctx.stroke();
  if (!fl) {
    ctx.strokeStyle = 'rgba(230,250,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-12, -34); ctx.lineTo(-12, 12); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,220,255,' + (down ? 0.2 : 0.75) + ')'; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(7, 0); ctx.lineTo(0, 18); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    if (e.guardOff > 0) { ctx.strokeStyle = '#0a1422'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(2, -6); ctx.lineTo(-4, 8); ctx.lineTo(8, 30); ctx.stroke(); }
  }
  ctx.restore();
}
// ---- the Rime Matriarch: a frost spider queen with three readable attacks ----
function updateMatriarch(b) {
  const T = b.T;
  b.tele = false;
  if (b.dead) {
    b.vx *= 0.9; b.vz = 0; b.h = Math.max(0, b.h - 8);
    if (b.st !== 'dying') { b.st = 'dying'; b.t = 0; }
    if (b.t % 7 === 0) { spark(b.x + rnd(-90, 90), b.z, rnd(20, 140), 12, 'glitter', 7); sfx('hit', 0.6); }
    if (b.t === 120) { sfx('boom', 1.4); cam.shake = 40; flash = 1; flashCol = '200,240,255'; for (let i = 0; i < 70; i++) parts.push({ type: 'glitter', x: b.x + rnd(-130, 130), z: b.z, h: rnd(20, 200), vx: rnd(-7, 7), vz: rnd(-2, 2), vh: rnd(2, 9), life: rnd(60, 100), max: 100, size: rnd(2, 5) }); }
    if (b.t > 160) b.remove = true;
    return;
  }
  if (b.st === 'intro') {
    b.vx = 0; b.h = Math.max(0, b.h - 6);
    if (b.h === 0 && !b.landed) { b.landed = true; sfx('boom', 1.1); cam.shake = 26; ring(b.x, b.z, 220, '170,230,255'); }
    if (b.t > 130) { b.st = 'walk'; b.cd = 50; }
    return;
  }
  if (b.st === 'stagger' || b.st === 'recover') { b.vx *= 0.85; b.vz = 0; if (b.t > (b.st === 'recover' ? 80 : 50)) { b.st = 'walk'; b.cd = 25; } return; }
  const tgt = P.mount || P, dx = tgt.x - b.x, adx = Math.abs(dx), dz = tgt.z - b.z;
  const pDown = ['down', 'getup', 'drop'].includes(P.st);
  if (b.st === 'walk' && b.summons < 2 && b.hp < b.maxhp * (b.summons === 0 ? 0.66 : 0.33)) { b.summons++; b.st = 'screech'; b.t = 0; sfx('screech', 1.2); cam.shake = 16; ring(b.x, b.z, 260, '170,230,255'); }
  if (b.st === 'screech') {
    b.vx = b.vz = 0; b.tele = b.t < 30;
    if (b.t === 30) for (const side of [-1, 1]) { const s = makeEnemy('spider', side < 0 ? cam.x + 90 : cam.x + W - 90, rnd(30, DEPTH - 30), { frost: true }); s.h = 360; s.vh = -2; s.st = 'fall'; s.entered = true; }
    if (b.t > 60) { b.st = 'walk'; b.cd = 40; }
    return;
  }
  if (b.st === 'walk') {
    b.face = sgn(dx);
    const want = adx > 340 ? 1 : adx < 190 ? -0.6 : 0;
    b.vx = sgn(dx) * T.spd * want; b.vz = Math.abs(dz) > 8 ? sgn(dz) * 1.2 : 0;
    if (b.t % 20 === 0 && b.vx) sfx('step', 0.5);
    if (--b.cd <= 0 && !pDown) {
      const close = adx < 240 && Math.abs(dz) < 44;
      if (close && Math.random() < 0.65) { b.st = 'biteW'; b.t = 0; }
      else if (!close && (adx > 430 || Math.random() < 0.5)) { b.st = 'leapW'; b.t = 0; b.mark = { x: clamp(tgt.x, cam.x + 150, cam.x + W - 150), z: clamp(tgt.z, 20, DEPTH - 20) }; sfx('screech', 0.7); }
      else { b.st = 'volleyW'; b.t = 0; b.lane = tgt.z; b.lanes = b.hp < b.maxhp * 0.66 ? [b.lane, b.lane - 52, b.lane + 52].filter(z => z >= 0 && z <= DEPTH) : [b.lane]; sfx('zap', 0.6); }
      b.vx = b.vz = 0;
    }
    return;
  }
  if (b.st === 'biteW') { b.tele = true; b.vx = 0; b.vz = 0; if (b.t >= 28) { b.st = 'bite'; b.t = 0; b.hitList.clear(); b.vx = b.face * 7; sfx('screech', 0.9); } return; }
  if (b.st === 'bite') { b.vx *= 0.85; if (b.t >= 2 && b.t <= 10) hitBox(b, b.x, b.x + b.face * 210, 40, 0, 170, T.dmg, { kd: true, kx: 8, dir: b.face }); if (b.t > 34) { b.st = 'walk'; b.cd = T.cd; } return; }
  if (b.st === 'volleyW') { b.tele = true; b.vz = 0; b.vx = b.t < 24 && adx < 300 ? -b.face * 3.2 : 0; if (b.t >= 52) { b.st = 'volley'; b.t = 0; } return; } // skitters back to make room, then fires
  if (b.st === 'volley') {
    if (b.t % 14 === 0 && b.t <= 28) {
      // phase 1: three shards down one lane; phase 2+: the middle shot splits to the neighbouring lanes (stand in a gap)
      const zs = b.lanes && b.lanes.length > 1 && b.t === 14 ? b.lanes.slice(1) : [b.lane], spd = b.hp < b.maxhp * 0.33 ? 11.5 : 9.5;
      for (const z of zs) hazards.push({ kind: 'shard', x: b.x + b.face * 70, z, h: 34, vx: b.face * spd, t: 0 });
      sfx('swing', 1); sfx('zap', 0.4); stats.shards = (stats.shards || 0) + zs.length;
    }
    if (b.t > 56) { b.st = 'walk'; b.cd = T.cd; b.lane = null; b.lanes = null; }
    return;
  }
  if (b.st === 'leapW') { b.tele = true; b.vx = b.vz = 0; if (b.t >= 36) { b.st = 'leap'; b.t = 0; b.lx = b.x; b.lz = b.z; } return; }
  if (b.st === 'leap') {
    const k = Math.min(1, b.t / 40); b.x = lerp(b.lx, b.mark.x, k); b.z = lerp(b.lz, b.mark.z, k); b.h = Math.sin(k * Math.PI) * 260; b.vx = b.vz = 0;
    if (b.mark.x !== b.lx) b.face = sgn(b.mark.x - b.lx);
    if (k >= 1) {
      b.h = 0; b.st = 'recover'; b.t = b.hp < b.maxhp * 0.33 ? 25 : 0; sfx('boom', 1.2); cam.shake = 28; ring(b.x, b.z, 240, '170,230,255');
      if (!P.dead && P.inv <= 0 && Math.abs(P.x - b.x) < 150 && Math.abs(P.z - b.z) < 46 && P.h < 40 && !['down', 'getup', 'drop', 'fall'].includes(P.st)) damage(P.mount ? P.mount : P, T.dmg + 4, sgn(P.x - b.x) || 1, { kd: true, kx: 9 });
      for (const e of ents) if (isFoe(e) && e !== b && !e.dead && Math.abs(e.x - b.x) < 150 && Math.abs(e.z - b.z) < 46) damage(e, 30, sgn(e.x - b.x) || 1, { kd: true });
      for (let i = 0; i < 30; i++) parts.push({ type: 'glitter', x: b.x + rnd(-120, 120), z: b.z + rnd(-20, 20), h: 0, vx: rnd(-4, 4), vz: rnd(-1, 1), vh: rnd(3, 9), life: 60, max: 60, size: rnd(2, 4) });
      b.mark = null;
      if (b.hp < b.maxhp * 0.33 && !b.leap2 && !P.dead) { b.leap2 = true; b.st = 'leapW'; b.t = 14; b.mark = { x: clamp(tgt.x, cam.x + 150, cam.x + W - 150), z: clamp(tgt.z, 20, DEPTH - 20) }; sfx('screech', 0.7); } else b.leap2 = false; // enraged: a second leap
    }
    return;
  }
  b.st = 'walk';
}
function drawMatriarch(e, x, y) {
  const s = e.T.scale, bodyY = -38;
  if (e.st === 'intro' && e.h > 0) { ctx.strokeStyle = 'rgba(220,240,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - 80); ctx.stroke(); }
  const fade = e.st === 'dying' ? clamp(1 - (e.t - 110) / 50, 0, 1) : 1;
  ctx.globalAlpha = fade; drawSpider(e, x, y); ctx.globalAlpha = fade;
  ctx.save(); ctx.translate(x, y); ctx.scale(e.face * s, s);
  ctx.fillStyle = 'rgba(210,240,255,.92)'; ctx.strokeStyle = '#0a1828'; ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) { const ax = -52 + i * 9, ay = bodyY - 22 + Math.abs(i - 2.5) * 2.5, L = 16 + (i % 2) * 8; ctx.beginPath(); ctx.moveTo(ax - 3.5, ay + 4); ctx.lineTo(ax + 1, ay - L); ctx.lineTo(ax + 4.5, ay + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.globalCompositeOperation = 'lighter';
  const ch = e.st === 'volleyW' ? Math.min(1, e.t / 30) : e.st === 'biteW' ? 0.6 : 0.15;
  const g = ctx.createRadialGradient(28, bodyY + 6, 1, 28, bodyY + 6, 10 + ch * 22); g.addColorStop(0, 'rgba(180,240,255,' + (0.3 + ch * 0.7) + ')'); g.addColorStop(1, 'rgba(80,160,255,0)'); ctx.fillStyle = g; ctx.fillRect(-10, bodyY - 40, 80, 90);
  ctx.globalCompositeOperation = 'source-over';
  if (e.st === 'recover' || e.st === 'stagger') {
    for (let i = 0; i < 3; i++) { const an = frame * 0.12 + i * TAU / 3, sx = 4 + Math.cos(an) * 22, sy = bodyY - 34 + Math.sin(an) * 6; ctx.fillStyle = '#fff6a0'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 1.6 : 4; ctx.lineTo(sx + Math.cos(k * Math.PI / 5) * r, sy + Math.sin(k * Math.PI / 5) * r); } ctx.fill(); }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
// ---- hazards: falling icicles (stage 2) and the Matriarch's ice shards ----
function updateHazards() {
  if (stage === 2 && zone === 'surface' && !fadeTo && P.st !== 'drop') {
    const bossOn = boss && !boss.dead;
    if (--icicleT <= 0) {
      icicleT = bossOn ? rnd(220, 320) : activeWave ? rnd(150, 240) : rnd(260, 380);
      if (!(boss && boss.st === 'intro')) {
        const n = bossOn ? 2 : 1;
        for (let i = 0; i < n; i++) hazards.push({ kind: 'icicle', x: clamp(P.x + rnd(-130, 130) + i * (Math.random() < 0.5 ? -220 : 220), cam.x + 60, cam.x + W - 60), z: clamp(P.z + rnd(-30, 30), 8, DEPTH - 8), t: 0, warn: 66, h: 420 });
      }
    }
  }
  for (const h of hazards) {
    h.t++;
    if (h.kind === 'icicle') {
      if (h.t === h.warn) sfx('swing', 0.7);
      if (h.t > h.warn) {
        h.h = Math.max(0, 420 * (1 - (h.t - h.warn) / 12));
        if (h.h === 0) {
          h.dead = true; sfx('clank', 1); sfx('hit', 0.4); cam.shake = Math.max(cam.shake, 6);
          for (let i = 0; i < 22; i++) parts.push({ type: 'glitter', x: h.x + rnd(-12, 12), z: h.z, h: rnd(0, 10), vx: rnd(-4, 4), vz: rnd(-1, 1), vh: rnd(2, 7), life: rnd(30, 50), max: 50, size: rnd(1.5, 3.5) });
          const hitIt = e => Math.abs(e.x - h.x) < 36 + e.w * 0.3 && Math.abs(e.z - h.z) < 20 && e.h < 40;
          if (!P.dead && P.inv <= 0 && !['down', 'getup', 'drop', 'fall'].includes(P.st) && hitIt(P)) damage(P.mount ? P.mount : P, 12, sgn(P.x - h.x) || 1, { kd: true, kx: 4 });
          for (const e of ents) if (isFoe(e) && !e.dead && !isBoss(e) && e.st !== 'rise' && hitIt(e)) damage(e, 34, sgn(e.x - h.x) || 1, { kd: true });
        }
      }
    } else if (h.kind === 'quake') {
      h.x += h.vx;
      if (h.t % 2 === 0) parts.push({ type: 'debris', x: h.x, z: h.z + rnd(-14, 14), h: 0, vx: rnd(-1, 1), vz: 0, vh: rnd(3, 7), life: 30, max: 30, size: rnd(3, 6) });
      if (h.t % 6 === 0) sfx('step', 0.4);
      if (!P.dead && P.inv <= 0 && !['down', 'getup', 'drop', 'fall'].includes(P.st) && Math.abs(P.x - h.x) < 34 + (P.mount ? 50 : 0) && Math.abs(P.z - h.z) < 28 && (P.mount ? P.mount.h : P.h) < 18) { damage(P.mount ? P.mount : P, 12, sgn(h.vx), { kd: true, kx: 5 }); h.dead = true; }
      if (h.x < cam.x - 80 || h.x > cam.x + W + 80 || h.t > 170) h.dead = true;
    } else if (h.kind === 'shard') {
      h.x += h.vx;
      if (h.t % 2 === 0) parts.push({ type: 'glitter', x: h.x, z: h.z, h: h.h, vx: -h.vx * 0.2, vz: 0, vh: rnd(-0.5, 1), life: 22, max: 22, size: rnd(1.5, 3) });
      if (!P.dead && P.inv <= 0 && !['down', 'getup', 'drop', 'fall'].includes(P.st) && Math.abs(P.x - h.x) < 30 + (P.mount ? 60 : 0) && Math.abs(P.z - h.z) < 18 && P.h < 60) { damage(P.mount ? P.mount : P, 11, sgn(h.vx), { kd: true, kx: 5 }); h.dead = true; spark(h.x, h.z, h.h, 12, 'glitter', 5); sfx('clank', 0.8); }
      if (h.x < cam.x - 80 || h.x > cam.x + W + 80) h.dead = true;
    }
  }
  hazards = hazards.filter(h => !h.dead);
}
function icicleShape(x, y, s) {
  ctx.fillStyle = 'rgba(200,235,255,.95)'; ctx.strokeStyle = '#0a1828'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 11 * s, y - 70 * s); ctx.lineTo(x + 11 * s, y - 70 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(x - 2, y - 8); ctx.lineTo(x - 6 * s, y - 64 * s); ctx.lineTo(x - 2 * s, y - 64 * s); ctx.closePath(); ctx.fill();
}
function drawHazardsGround() {
  for (const h of hazards) if (h.kind === 'quake') { // colossus shockwave: glowing crack with rock spikes
    const x = SX(h.x), y = SY(h.z, 0);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 2, x, y, 46); g.addColorStop(0, 'rgba(255,170,60,.9)'); g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 46, 14, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = stage === 2 ? '#9cc8e8' : '#3a2a22'; ctx.strokeStyle = '#0a0606'; ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i++) { const sx = x + i * 11, hh = 22 + (2 - Math.abs(i)) * 9 + Math.sin(frame * 0.9 + i) * 4; ctx.beginPath(); ctx.moveTo(sx - 6, y + 2); ctx.lineTo(sx + i, y - hh); ctx.lineTo(sx + 6, y + 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
  for (const h of hazards) if (h.kind === 'icicle') {
    const k = Math.min(1, h.t / h.warn), x = SX(h.x), y = SY(h.z, 0);
    ctx.fillStyle = 'rgba(10,20,40,' + (0.25 + k * 0.4) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 14 + k * 26, 5 + k * 8, 0, 0, TAU); ctx.fill();
    if (h.t > h.warn - 26 && frame % 6 < 3) { ctx.strokeStyle = 'rgba(255,80,60,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 42, 14, 0, 0, TAU); ctx.stroke(); }
  }
  if (boss && boss.kind === 'matriarch' && !boss.dead) {
    if ((boss.st === 'volleyW' || boss.st === 'volley') && boss.lane != null) for (const ln of (boss.lanes || [boss.lane])) {
      const y = SY(ln, 0), a = 0.3 + 0.4 * Math.abs(Math.sin(frame * 0.3));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, y - 14, 0, y + 14); g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(0.5, 'rgba(140,230,255,' + a + ')'); g.addColorStop(1, 'rgba(120,220,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, y - 14, W, 28); ctx.restore();
    }
    if (boss.mark && (boss.st === 'leapW' || boss.st === 'leap')) {
      const x = SX(boss.mark.x), y = SY(boss.mark.z, 0), p2 = 1 + Math.sin(frame * 0.4) * 0.06;
      ctx.strokeStyle = 'rgba(255,60,40,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y, 150 * p2, 46 * p2, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,40,20,.15)'; ctx.fill();
    }
  }
}
function drawHazardsAir() {
  for (const h of hazards) {
    if (h.kind === 'icicle') {
      const x = SX(h.x) + (h.t < h.warn ? Math.sin(frame * 1.7) * 1.5 : 0);
      const y = h.t <= h.warn ? -8 + Math.min(1, h.t / 20) * 30 : SY(h.z, h.h);
      icicleShape(x, y, 1);
    } else if (h.kind === 'shard') {
      const x = SX(h.x), y = SY(h.z, h.h);
      ctx.save(); ctx.translate(x, y); ctx.scale(sgn(h.vx), 1);
      ctx.fillStyle = 'rgba(220,245,255,.95)'; ctx.strokeStyle = '#0a1828'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(0, -10); ctx.lineTo(-26, -4); ctx.lineTo(-20, 0); ctx.lineTo(-26, 5); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,220,255,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 40, 14, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
}
// ---- stage 2 backdrop: aurora sky, ice spires, frozen ruins, packed snow ----
function buildBG2() {
  {
    const [c, x] = mk(W, H);
    const g = x.createLinearGradient(0, 0, 0, FLOOR + 20); g.addColorStop(0, '#03050c'); g.addColorStop(0.5, '#0e1a30'); g.addColorStop(0.85, '#2a4a6a'); g.addColorStop(1, '#6a90b0');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    seed = 199;
    for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(220,235,255,' + (0.3 + srnd() * 0.6) + ')'; const s = srnd() < 0.1 ? 2 : 1; x.fillRect(srnd() * W, srnd() * 220, s, s); }
    x.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) {
      const y0 = 60 + b * 34, amp = 26 + b * 8, col = b === 1 ? '120,255,190' : '90,200,255';
      for (let xx = 0; xx < W; xx += 3) {
        const yy = y0 + Math.sin(xx * 0.008 + b * 2) * amp + Math.sin(xx * 0.021 + b) * 10, hgt = 60 + Math.sin(xx * 0.013 + b * 3) * 30;
        const ag = x.createLinearGradient(0, yy - hgt, 0, yy); ag.addColorStop(0, 'rgba(' + col + ',0)'); ag.addColorStop(1, 'rgba(' + col + ',' + (0.06 + 0.03 * Math.sin(xx * 0.05)) + ')');
        x.fillStyle = ag; x.fillRect(xx, yy - hgt, 3, hgt);
      }
    }
    x.globalCompositeOperation = 'source-over';
    const mg = x.createRadialGradient(240, 90, 8, 240, 90, 120); mg.addColorStop(0, 'rgba(230,245,255,.5)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = mg; x.fillRect(120, 0, 240, 220);
    x.fillStyle = '#e8f2ff'; x.beginPath(); x.arc(240, 90, 24, 0, TAU); x.fill();
    x.fillStyle = '#1c2c44'; x.beginPath(); x.moveTo(0, FLOOR); for (let xx = 0; xx <= W + 40; xx += 40) x.lineTo(xx, FLOOR - 90 - Math.abs(Math.sin(xx * 0.011)) * 70 - srnd() * 20); x.lineTo(W, FLOOR); x.closePath(); x.fill();
    BG2.sky = c;
  }
  {
    const TW = 1400; const [c, x] = mk(TW, H); const base = FLOOR - 40;
    const glow = x.createLinearGradient(0, 180, 0, FLOOR); glow.addColorStop(0, 'rgba(0,0,0,0)'); glow.addColorStop(1, 'rgba(120,190,255,.22)'); x.fillStyle = glow; x.fillRect(0, 180, TW, FLOOR - 180);
    x.fillStyle = '#17223a';
    for (let k = -1; k <= 1; k++) { seed = 205; for (let i = 0; i < 22; i++) { const bx = srnd() * TW + k * TW, bw = 26 + srnd() * 60, bh = 80 + srnd() * 170; tower(x, bx, base, bw, bh, srnd() < 0.7); } }
    x.fillRect(0, base - 6, TW, H);
    seed = 221; for (let i = 0; i < 80; i++) { x.fillStyle = 'rgba(150,' + (210 + srnd() * 40 | 0) + ',255,' + (0.3 + srnd() * 0.5) + ')'; x.fillRect(srnd() * TW, base - srnd() * 180, 2, 4); }
    BG2.far = c; BG2.farW = TW;
  }
  {
    const TW = 1600; const [c, x] = mk(TW, H);
    for (let k = -1; k <= 1; k++) { seed = 231; for (let i = 0; i < 9; i++) { const bx = i * 180 + srnd() * 80 + k * TW, bw = 110 + srnd() * 120, bh = 34 + srnd() * 80; ruinIce(x, bx, FLOOR + 6, bw, bh); } }
    BG2.mid = c; BG2.midW = TW;
  }
  {
    const TW = 800; const [c, x] = mk(TW, H - FLOOR + 10);
    const g = x.createLinearGradient(0, 0, 0, H - FLOOR); g.addColorStop(0, '#7c94ac'); g.addColorStop(1, '#4a5e76'); x.fillStyle = g; x.fillRect(0, 0, TW, H);
    seed = 241;
    for (let i = 0; i < 900; i++) {
      const yy = Math.pow(srnd(), 0.9) * (H - FLOOR + 12), sz = (3 + yy * 0.09) * (0.6 + srnd() * 0.9), cx = srnd() * TW, l = srnd();
      for (const dx of [0, TW, -TW]) { x.fillStyle = 'rgba(' + (200 + l * 55 | 0) + ',' + (215 + l * 40 | 0) + ',255,' + (0.2 + l * 0.3) + ')'; x.beginPath(); x.ellipse(cx + dx, yy, sz * 1.6, sz * 0.45, 0, 0, TAU); x.fill(); }
    }
    for (let i = 0; i < 16; i++) { const cx = srnd() * TW, cy = 12 + srnd() * (H - FLOOR - 24), r = 30 + srnd() * 50; for (const dx of [0, TW, -TW]) { const sg = x.createRadialGradient(cx + dx, cy, 2, cx + dx, cy, r); sg.addColorStop(0, 'rgba(110,180,235,.5)'); sg.addColorStop(1, 'rgba(60,110,170,0)'); x.fillStyle = sg; x.beginPath(); x.ellipse(cx + dx, cy, r, r * 0.3, 0, 0, TAU); x.fill(); } }
    x.strokeStyle = 'rgba(30,60,100,.5)'; x.lineWidth = 1.2;
    for (let i = 0; i < 30; i++) { let cx = srnd() * TW, cy = srnd() * (H - FLOOR); x.beginPath(); x.moveTo(cx, cy); for (let k = 0; k < 5; k++) { cx += srnd() * 34 - 17; cy += srnd() * 10 - 4; x.lineTo(cx, cy); } x.stroke(); }
    const fade = x.createLinearGradient(0, 0, 0, 26); fade.addColorStop(0, 'rgba(30,50,80,.8)'); fade.addColorStop(1, 'rgba(30,50,80,0)'); x.fillStyle = fade; x.fillRect(0, 0, TW, 26);
    BG2.floor = c; BG2.floorW = TW;
  }
}
function ruinIce(x, bx, base, bw, bh) {
  const g = x.createLinearGradient(0, base - bh, 0, base); g.addColorStop(0, '#5a7290'); g.addColorStop(0.6, '#34465e'); g.addColorStop(1, '#202c3e');
  x.fillStyle = g; const topY = base - bh, pts = [[bx, topY + srnd() * 30]];
  for (let i = 1; i <= 7; i++) pts.push([bx + bw * i / 7, topY + srnd() * bh * 0.45]);
  x.beginPath(); x.moveTo(bx, base); for (const [px, py] of pts) x.lineTo(px, py); x.lineTo(bx + bw, base); x.closePath(); x.fill();
  x.save(); x.clip(); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1;
  for (let yy = topY; yy < base; yy += 12) { x.beginPath(); x.moveTo(bx, yy); x.lineTo(bx + bw, yy); x.stroke(); }
  for (let yy = topY, r = 0; yy < base; yy += 12, r++) for (let xx = bx + (r % 2) * 14; xx < bx + bw; xx += 28) { x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx, yy + 12); x.stroke(); }
  x.restore();
  x.strokeStyle = '#e8f4ff'; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke();
  x.fillStyle = 'rgba(210,235,255,.85)';
  for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [cx2, cy2] = pts[i + 1]; for (let k = 0; k < 2; k++) { const u = 0.25 + k * 0.5, ix = lerp(ax, cx2, u), iy = lerp(ay, cy2, u), L = 6 + srnd() * 16; x.beginPath(); x.moveTo(ix - 3, iy); x.lineTo(ix, iy + L); x.lineTo(ix + 3, iy); x.fill(); } }
}
function drawFrostSky() {
  ctx.drawImage(BG2.sky, 0, 0, W, H);
  drawAurora();
  drawLayer(BG2.far, BG2.farW, 0.15, 6);
}
function drawSnow() {
  ctx.save(); ctx.fillStyle = 'rgba(235,245,255,.75)';
  for (let i = 0; i < 130; i++) {
    const sp = 0.6 + (i % 4) * 0.35, sz = 1.2 + (i % 3) * 0.8;
    const x = ((i * 137.7 + Math.sin(frame * 0.012 + i) * 30 - cam.x * (0.3 + (i % 3) * 0.2) - frame * 0.5) % (W + 40) + W + 40) % (W + 40) - 20;
    const y = ((i * 89.3 + frame * sp) % (H + 20)) - 10;
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.restore();
}
function drawCard() {
  const t = stateT, a = Math.max(0, Math.min(1, t / 30, (210 - t) / 30));
  ctx.fillStyle = '#02040a'; ctx.fillRect(0, 0, W, H);
  if (BG2.sky) { ctx.globalAlpha = 0.5 * a; ctx.drawImage(BG2.sky, 0, 0, W, H); ctx.globalAlpha = 1; const bg = ctx.createLinearGradient(0, FLOOR - 140, 0, FLOOR + 10); bg.addColorStop(0, 'rgba(2,4,10,0)'); bg.addColorStop(1, 'rgba(2,4,10,1)'); ctx.fillStyle = bg; ctx.fillRect(0, FLOOR - 140, W, H); }
  drawSnow();
  ctx.globalAlpha = a;
  ctx.save(); ctx.shadowColor = 'rgba(120,200,255,.8)'; ctx.shadowBlur = 26; titleText('STAGE 2', H / 2 - 20, 72, '#bfe8ff', '#2a5a8a'); ctx.restore();
  ctx.font = '700 22px Cinzel, Georgia, serif'; ctx.fillStyle = '#9ccbe0'; ctx.textAlign = 'center'; ctx.fillText('THE FROZEN CITADEL', W / 2, H / 2 + 26);
  ctx.font = '500 15px Oswald, sans-serif'; ctx.fillStyle = 'rgba(220,235,255,.75)'; ctx.fillText('Past the Colossus\u2019 gate the old fortress has frozen solid. Something enormous nests in its vaults.', W / 2, H / 2 + 70);
  ctx.globalAlpha = 1;
}
function drawVictory() {
  const a = Math.min(1, stateT / 60);
  ctx.globalAlpha = a;
  drawBackdrop(stateT * 0.4, 0.3); drawSnow();
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.5, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  drawMech(fakeWarden('idle', stateT), W / 2, H - 40, MS * 1.1);
  ctx.save(); ctx.shadowColor = 'rgba(255,200,120,.8)'; ctx.shadowBlur = 24; titleText('VICTORY', 86, 64); ctx.restore();
  ctx.textAlign = 'center'; ctx.font = '700 18px Cinzel, Georgia, serif'; ctx.fillStyle = '#e8dcc8';
  ['The Colossus is ash. The Matriarch is shattered.', 'The Iron Warden walks on \u2014 rusted, smoking, unbroken.'].forEach((ln, j) => ctx.fillText(ln, W / 2, 128 + j * 26));
  const tm = stats.time || 0;
  ctx.font = '600 16px Oswald, sans-serif'; ctx.fillStyle = '#ffd890';
  ctx.fillText('SCORE ' + (stats.score || 0) + '   \u00b7   FOES SLAIN ' + stats.kills + '   \u00b7   TIME ' + Math.floor(tm / 60) + ':' + String(Math.floor(tm % 60)).padStart(2, '0') + '   \u00b7   LIVES LOST ' + stats.lostLives, W / 2, 192);
  if (stateT > 150) { ctx.font = '600 15px Oswald, sans-serif'; ctx.fillStyle = '#c9b28c'; ctx.fillText(usingTouch ? 'Tap to return to the title' : 'Press Enter to return to the title', W / 2, H - 14); }
  ctx.globalAlpha = 1;
}
// ---------------- main update ----------------
function checkTips() {
  if (state !== 'play' || !P) return;
  const T_ = (id, kb, touch) => tip(id, kb, touch);
  if (stateT > 230) T_('combo', 'J / Z: SWORD \u2014 TAP 4 TIMES FOR A COMBO  \u00b7  DOUBLE-TAP \u2192 TO RUN', 'SWORD \u00d74 FOR A COMBO  \u00b7  PUSH THE STICK HARD TO RUN');
  if (stats.kills >= 4) T_('fin', '4TH HIT FINISHERS: HOLD \u2192 = PIERCE  \u00b7  HOLD \u2191 = LAUNCH, THEN JUMP-ATTACK TO JUGGLE', 'HOLD THE STICK FORWARD OR UP ON THE 4TH HIT FOR A FINISHER');
  if (stats.kills >= 8) T_('dash', 'SHIFT / I: DASH THROUGH ATTACKS  \u00b7  WALK INTO A STUNNED FOE TO GRAB IT', 'DASH THROUGH ATTACKS  \u00b7  WALK INTO A STUNNED FOE TO GRAB IT');
  if (stats.kills >= 12) T_('dive', 'IN THE AIR: J TWICE FOR 2 HITS  \u00b7  HOLD \u2193 + J TO DIVE-STOMP');
  if (activeWave && !activeWave.boss) T_('shield', 'U / V: THROW THE SAW-SHIELD \u2014 IT CUTS BOTH WAYS AND FLIES BACK', 'SHIELD: THROW THE SAW \u2014 IT CUTS BOTH WAYS AND FLIES BACK');
  if (ents.some(e => e.kind === 'thief' && e.x < cam.x + W - 20)) T_('thief', 'HIT THE SACK THIEF TO SHAKE LOOSE POWER POTS AND MEAT');
  if (P.pots >= 2 || (P.pots > 0 && P.hp < 55 && activeWave)) T_('power', 'L / C: UNLEASH POWER \u2014 MORE POTS = BIGGER STORM', 'POWER: UNLEASH THE STORM \u2014 MORE POTS = BIGGER BLAST');
  if (ents.some(e => e.kind === 'dragon' && !e.rider && e.x > cam.x && e.x < cam.x + W)) T_('dragon', 'A FREE DRAGON! PRESS JUMP BESIDE IT TO RIDE \u2014 SWORD BREATHES FIRE', 'A FREE DRAGON! TAP JUMP BESIDE IT TO RIDE \u2014 SWORD BREATHES FIRE');
  if (boss && boss.kind === 'colossus' && boss.st === 'walk') T_('boss1', 'THE COLOSSUS: WATCH FOR THE  !  \u2014 STEP AWAY, THEN PUNISH AFTER IT SLAMS  \u00b7  HURT IT AND IT SENDS SHOCKWAVES');
  if (stage === 2 && ents.some(e => e.kind === 'rime' && !e.dead && e.x < cam.x + W)) T_('rime', 'SHIELD KNIGHTS BLOCK LIGHT HITS FROM THE FRONT \u2014 USE THE 3RD COMBO HIT, RUN/JUMP ATTACKS OR HIT THEIR BACK');
  if (stage === 2 && hazards.some(h => h.kind === 'icicle')) T_('icicle', 'ICICLES! GET OUT OF THE SHADOWS ON THE GROUND \u2014 THEY HURT FOES TOO');
  if (boss && boss.kind === 'matriarch' && boss.st === 'walk') T_('boss2', 'GLOWING LINE = ICE VOLLEY: STEP OFF IT  \u00b7  RED RING = SHE LANDS THERE  \u00b7  HIT HER WHILE SHE IS DAZED');
}
