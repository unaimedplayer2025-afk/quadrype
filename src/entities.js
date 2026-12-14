'use strict';
// ---------------- entities ----------------
function base(kind, x, z) {
  return { kind, x, z, h: 0, vx: 0, vz: 0, vh: 0, face: 1, hp: 1, maxhp: 1, st: 'idle', t: 0, f: 0, inv: 0, flash: 0, w: 30, ht: 150, combo: 0, comboT: 0, hitList: new Set(), dead: false, remove: false, stun: 0 };
}
function makePlayer() {
  const p = base('player', 160, 90);
  Object.assign(p, { hp: 100, maxhp: 100, lives: 3, pots: 1, w: 42, ht: 195, mount: null, chain: 0, queued: false, landed: false, mountHits: 0, spin: 0, safeX: 160, hits: 0, hitsT: 0, grabbed: null, grabT: 0, dashCd: 0, jcount: 0, shield: { out: false, spin: 0, hit: new Set(), x: 0, z: 0, h: 0 } });
  p.h = 400; p.st = 'drop'; p.inv = 120;
  return p;
}
const ETYPES = {
  demon: { hp: 46, spd: 1.55, dmg: 9, range: 84, w: 30, ht: 165, scale: 1.12, wind: 20, cd: 62 },
  brute: { hp: 110, spd: 1.1, dmg: 15, range: 106, w: 42, ht: 210, scale: 1.45, wind: 30, cd: 90 },
  skeleton: { hp: 30, spd: 1.7, dmg: 7, range: 88, w: 26, ht: 160, scale: 1.08, wind: 16, cd: 70 },
  spider: { hp: 30, spd: 2.4, dmg: 7, range: 120, w: 44, ht: 66, scale: 1.15, wind: 18, cd: 80 },
  thief: { hp: 999, spd: 3, dmg: 0, range: 0, w: 20, ht: 70, scale: 1 },
  rime: { hp: 80, spd: 1.25, dmg: 12, range: 96, w: 34, ht: 175, scale: 1.2, wind: 24, cd: 85 },
  matriarch: { hp: 1000, spd: 2.0, dmg: 16, range: 170, w: 120, ht: 170, scale: 3.0, wind: 30, cd: 60 },
  colossus: { hp: 620, spd: 1.0, dmg: 18, range: 140, w: 66, ht: 290, scale: 1.85, wind: 40, cd: 70 },
};
function makeEnemy(type, x, z, extra = {}) {
  const T = ETYPES[type];
  const e = base(type, x, z);
  Object.assign(e, { hp: T.hp, maxhp: T.hp, T, w: T.w, ht: T.ht, cd: 30 + rnd(0, 50), token: false, strafe: rnd(-1, 1), ai: rnd(0, 100), face: x < P.x ? 1 : -1 }, extra);
  if (stage === 2 && (type === 'demon' || type === 'brute' || type === 'spider') && e.frost === undefined) { e.frost = true; e.hp = e.maxhp = Math.round(T.hp * 1.15); }
  ents.push(e); return e;
}
function makeDragon(x, z, rider) {
  const d = base('dragon', x, z);
  Object.assign(d, { hp: 999, w: 90, ht: 170, rider: null, cd: 90, breath: 0, flap: 0, jaw: 0, face: -1, idleT: 0 });
  ents.push(d);
  if (rider) { const r = makeEnemy('demon', x, z, { onDragon: d }); r.hp = r.maxhp = 40; d.rider = r; }
  return d;
}

// ---------------- level script ----------------
const WAVES1 = [
  { at: 380, spawn: [['demon', 'R', 0], ['demon', 'R', 40], ['demon', 'L', 90], ['skeleton', 'G', 160], ['demon', 'L', 220]] },
  { at: 720, spawn: [['skeleton', 'G', 0], ['demon', 'R', 20], ['skeleton', 'G', 40], ['spider', 'L', 80], ['demon', 'R', 150]] },
  { at: 950, thief: ['pot', 'pot', 'pot'], noLock: true },
  { at: 1450, spawn: [['demon', 'R', 0], ['spider', 'R', 30], ['skeleton', 'G', 50], ['spider', 'L', 60], ['brute', 'R', 100], ['skeleton', 'G', 120], ['demon', 'L', 150], ['demon', 'R', 230]] },
  { at: 2250, spawn: [['dragonrider', 'R', 0], ['demon', 'L', 40], ['demon', 'R', 120], ['spider', 'L', 200]] },
  { at: 2600, spawn: [['skeleton', 'G', 0], ['skeleton', 'G', 25], ['brute', 'L', 50], ['demon', 'R', 90], ['demon', 'R', 160]] },
  { at: 2950, thief: ['meat', 'pot', 'pot'], noLock: true },
  { at: 3400, spawn: [['spider', 'R', 0], ['spider', 'R', 20], ['skeleton', 'G', 30], ['spider', 'L', 40], ['brute', 'R', 100], ['skeleton', 'G', 140], ['demon', 'L', 180], ['demon', 'L', 240]] },
  { at: 4300, spawn: [['brute', 'L', 0], ['demon', 'R', 0], ['demon', 'R', 60], ['spider', 'L', 130], ['brute', 'R', 200], ['demon', 'R', 260]] },
  { at: 4600, spawn: [['skeleton', 'G', 0], ['skeleton', 'G', 20], ['demon', 'L', 45], ['demon', 'R', 70], ['spider', 'R', 120]] },
  { at: 4800, thief: ['pot', 'meat', 'pot', 'pot'], noLock: true },
  { at: 0, boss: true },
];
const WAVES2 = [
  { at: 320, spawn: [['demon', 'R', 0], ['demon', 'L', 40], ['spider', 'R', 90]] },
  { at: 700, spawn: [['rime', 'R', 0], ['demon', 'R', 60], ['skeleton', 'G', 90]] },
  { at: 1050, thief: ['pot', 'meat', 'pot'], noLock: true },
  { at: 1450, spawn: [['spider', 'R', 0], ['spider', 'L', 20], ['rime', 'L', 50], ['spider', 'R', 90], ['demon', 'R', 150]] },
  { at: 2100, spawn: [['dragonrider', 'R', 0], ['rime', 'L', 40], ['demon', 'R', 160]] },
  { at: 2600, spawn: [['brute', 'R', 0], ['skeleton', 'G', 30], ['skeleton', 'G', 60], ['demon', 'L', 100]] },
  { at: 3000, thief: ['pot', 'pot', 'meat'], noLock: true },
  { at: 3400, spawn: [['rime', 'R', 0], ['rime', 'L', 30], ['spider', 'R', 80], ['demon', 'L', 140], ['spider', 'R', 200]] },
  { at: 4200, spawn: [['brute', 'L', 0], ['rime', 'R', 20], ['demon', 'R', 90], ['spider', 'L', 150], ['demon', 'R', 220]] },
  { at: 4700, spawn: [['skeleton', 'G', 0], ['rime', 'R', 30], ['skeleton', 'G', 50], ['spider', 'L', 100]] },
  { at: 5000, thief: ['meat', 'pot', 'pot'], noLock: true },
  { at: 0, boss: true },
];
let WAVES = WAVES1;
function updateWaves() {
  if (activeWave) {
    const w = activeWave;
    w.t++;
    let room = 6 - ents.filter(e => isFoe(e) && !e.dead).length;
    for (const s of w.queue) if (!s.done && w.t >= s.delay) {
      if (room <= 0 || w.t - (w.last ?? -99) < 14) break;
      room--; w.last = w.t;
      s.done = true;
      const x = s.side === 'R' ? cam.x + W + 90 : cam.x - 90, z = rnd(20, DEPTH - 20);
      if (s.type === 'dragonrider') { const d = makeDragon(x + (s.side === 'R' ? 60 : -60), z, true); d.face = s.side === 'R' ? -1 : 1; }
      else if (s.side === 'G') riseSkeleton();
      else makeEnemy(s.type, x, z);
    }
    const alive = ents.some(e => isFoe(e) && !e.dead) || ents.some(e => e.kind === 'dragon' && e.rider && e.rider.kind !== 'player');
    if (w.queue.every(s => s.done) && !alive && !w.boss) {
      activeWave = null; cam.lock = null; goT = 900; goX = cam.x + 140; sfx('pickup', 0.5);
    }
    return;
  }
  const list = zone === 'under' ? UWAVES : WAVES, idx = zone === 'under' ? uIdx : waveIdx;
  const nw = list[idx];
  if (!nw) return;
  if ((!nw.boss && cam.x >= Math.min(nw.at, cam.max) - 2) || (nw.boss && cam.x >= LEVEL_END - W - 40)) {
    if (zone === 'under') uIdx++; else waveIdx++;
    if (nw.thief) { const t = makeEnemy('thief', cam.x + W + 60, rnd(40, DEPTH - 30)); t.loot = nw.thief.slice(); t.face = -1; t.st = 'run'; return; }
    if (nw.boss) { startBoss(); return; }
    cam.lock = cam.x;
    let souls = 0;
    activeWave = { t: 0, queue: nw.spawn.filter(([type]) => type !== 'skeleton' || souls++ < 2).map(([type, side, delay]) => ({ type, side, delay, done: false })) };
  }
}
function startBoss() {
  cam.lock = LEVEL_END - W; cam.x = cam.lock;
  if (stage === 2) {
    boss = makeEnemy('matriarch', LEVEL_END - 230, DEPTH * 0.5);
    boss.st = 'intro'; boss.t = 0; boss.face = -1; boss.h = 420; boss.summons = 0; boss.entered = true;
    activeWave = { t: 0, queue: [], boss: true };
    banner = { t: 0, big: 'THE RIME MATRIARCH', small: 'QUEEN OF THE FROZEN CITADEL', dur: 210, ice: true };
    sfx('screech', 1.2); cam.shake = 24;
    if (curTrack === 'power') returnTrack = 'boss2'; else playTrack('boss2');
    return;
  }
  boss = makeEnemy('colossus', LEVEL_END - 160, DEPTH * 0.5);
  boss.st = 'intro'; boss.t = 0; boss.face = -1; boss.summoned = false;
  activeWave = { t: 0, queue: [], boss: true };
  banner = { t: 0, big: 'THE COLOSSUS', small: 'WARDEN OF THE GATE', dur: 210, red: true };
  sfx('roar', 1.2); cam.shake = 30;
  if (curTrack === 'power') returnTrack = 'boss'; else playTrack('boss');
}
function riseSkeleton(x, z) {
  if (x === undefined) { x = P.x + (Math.random() < 0.5 ? -1 : 1) * rnd(260, 420); x = clamp(x, cam.x + 70, cam.x + W - 70); if (Math.abs(x - P.x) < 220) x = clamp(P.x + (x < P.x ? 1 : -1) * 300, cam.x + 70, cam.x + W - 70); if (inLava(x)) x += 120; }
  z = z ?? rnd(10, DEPTH - 10);
  const e = makeEnemy('skeleton', x, z); e.st = 'rise'; e.t = 0; e.face = P.x > x ? 1 : -1; e.hat = Math.random() < 0.6; e.entered = true;
  sfx('boom', 0.3); sfx('wail', 0.9);
  for (let i = 0; i < 14; i++) parts.push({ type: 'debris', x: x + rnd(-30, 30), z, h: 0, vx: rnd(-3, 3), vz: rnd(-1, 1), vh: rnd(3, 8), life: 50, max: 50, size: rnd(3, 6) });
  for (let i = 0; i < 30; i++) parts.push({ type: 'glitter', x: x + rnd(-20, 20), z, h: rnd(0, 10), vx: rnd(-1.5, 1.5), vz: 0, vh: rnd(2, 7), life: rnd(50, 100), max: 100, size: rnd(1.5, 4) });
  return e;
}
const isFoe = e => e.kind === 'demon' || e.kind === 'brute' || e.kind === 'spider' || e.kind === 'colossus' || e.kind === 'skeleton' || e.kind === 'rime' || e.kind === 'matriarch';

// ---------------- combat ----------------
function spark(x, z, h, n = 10, col = 'spark', sp = 6) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), s = rnd(1, sp);
    parts.push({ type: col, x, z, h, vx: Math.cos(a) * s, vz: rnd(-1, 1), vh: Math.sin(a) * s + 2, life: rnd(14, 28), max: 28, size: rnd(1.5, 3.5) });
  }
}
function ring(x, z, r = 60, col = '255,180,80') { parts.push({ type: 'ring', x, z, h: 0, r0: 10, r1: r, life: 18, max: 18, col }); }
function addText(x, z, h, s, col) { texts.push({ x, z, h, s, col, life: 50 }); }

function damage(t, dmg, dir, o = {}) {
  if (t.dead) return;
  if (GOD && (t === P || (P.mount && t === P.mount))) return;
  if (t.kind === 'dragon') { // hitting a dragon knocks its rider
    if (t.rider) damage(t.rider, dmg, dir, Object.assign({}, o, { kd: true, unseat: true }));
    return;
  }
  if (t.kind === 'player' && t.power > 0 && !t.mount) {
    t.hp -= dmg * 0.35; t.flash = 6; sfx('hit', 0.6); spark(t.x, t.z, t.h + 120, 10, 'elec', 6);
    if (t.hp <= 0) { t.power = 0; t.hp = 0; powerMusic(false); killed(t); knock(t, dir, 7); }
    return;
  }
  if (t.kind === 'player' && t.mount) {
    t.mountHits++;
    if (t.mountHits >= 2 || o.kd) { dismount(t, dir); t.hp -= dmg * 0.5; knock(t, dir, 5); }
    t.flash = 8; sfx('hit'); spark(t.x, t.z, 120, 8);
    return;
  }
  if (t.kind === 'rime' && rimeBlock(t, dir, o)) return;
  if (t.kind === 'player' && t.grabbed) releaseGrab(t, 0);
  if (t.kind !== 'player' && !isBoss(t) && (t.st === 'fall' || t.h > 4)) { t.jug = (t.jug || 0) + 1; dmg *= Math.max(0.35, 1 - 0.16 * (t.jug - 1)); } // juggle damage scaling
  t.hp -= dmg; t.flash = 10;
  const heavy = o.kd || dmg >= 14, lethal = t.hp <= 0;
  hitstop = Math.max(hitstop, lethal ? 11 : heavy ? 9 : 5);
  if (o.fin && t.kind !== 'player') { hitstop = Math.max(hitstop, 13); cam.shake = Math.max(cam.shake, 16); ring(t.x, t.z, 110, o.elec ? '140,200,255' : '255,180,80'); }
  cam.shake = Math.max(cam.shake, lethal ? 14 : heavy ? 12 : t.kind === 'player' ? 8 : 4);
  if (t.kind === 'player') { flash = Math.max(flash, 0.3); flashCol = '255,40,20'; }
  sfx(heavy ? 'heavy' : 'hit');
  impactFx(t, dir, heavy);
  spark(t.x - dir * t.w * 0.4, t.z, t.h + t.ht * 0.55, heavy ? 18 : 10, o.elec ? 'elec' : 'spark', heavy ? 8 : 6);
  if (t.kind !== 'player') for (let i = 0; i < (heavy ? 18 : 10); i++) parts.push({ type: t.kind === 'matriarch' ? 'glitter' : t.kind === 'spider' ? 'goo' : t.kind === 'skeleton' ? 'glitter' : (i % 2 ? 'gore' : 'ichor'), x: t.x, z: t.z, h: t.h + t.ht * rnd(0.35, 0.7), vx: dir * rnd(1.5, 7), vz: rnd(-1.2, 1.2), vh: rnd(1, 7), life: 50, max: 50, size: rnd(2, 5) });
  if (t.onDragon && (o.unseat || o.kd || true)) {
    const d = t.onDragon; d.rider = null; t.onDragon = null; t.x = d.x; t.h = 80; d.st = 'idle'; d.breath = 0; knock(t, dir, 6);
    if (t.hp <= 0) killed(t);
    return;
  }
  if (t.kind === 'matriarch') {
    t.stagger = (t.stagger || 0) + dmg;
    if (t.hp <= 0) { killed(t); return; }
    if ((t.stagger > 150 || o.magic) && t.st === 'walk' && frame - (t.lastStag || -999) > 420) { t.stagger = 0; t.lastStag = frame; t.st = 'stagger'; t.t = 0; t.vx = dir * 2; }
    return;
  }
  if (t.kind === 'colossus') {
    t.stagger = (t.stagger || 0) + dmg;
    if (t.hp <= 0) { if (o.blade) behead(t, dir); else if (o.saw) bisect(t, dir); else if (o.fire) t.charred = true; killed(t); knock(t, dir, 3); return; }
    if (t.stagger > 70 || o.magic) { t.stagger = 0; t.st = 'stagger'; t.t = 0; t.vx = dir * 2; }
    if (!t.summoned && t.hp < t.maxhp * 0.5) { t.summoned = true; makeEnemy('demon', cam.x - 80, 40); makeEnemy('demon', cam.x - 80, 140); makeEnemy('spider', cam.x - 120, 90); for (let i = 0; i < 2; i++) riseSkeleton(); sfx('roar'); }
    return;
  }
  if (t.kind === 'player') { t.chain = 0; }
  t.comboT = 50; t.combo++;
  if (t.hp <= 0 && t.kind === 'skeleton') { boneBurst(t, dir); killed(t); t.remove = true; return; }
  if (t.hp <= 0) {
    const hum = t.kind === 'demon' || t.kind === 'brute';
    if (t.kind === 'spider') spiderGore(t, dir);
    if (hum && o.blade) behead(t, dir); else if (hum && o.saw) bisect(t, dir); else if (o.fire) { t.charred = true; t.smokeT = 300; }
    killed(t); knock(t, dir, 7);
    if (o.magic && (hum || t.kind === 'spider')) explode(t);
    return;
  }
  if (o.launch && !isBoss(t)) { knock(t, dir, 1.6); t.vh = 13.5; t.h = Math.max(t.h, 2); }
  else if (o.kd || t.combo >= 5 || t.h > 4) { knock(t, dir, (o.kx || 6) * 1.25); if (t.jug > 1) t.vh *= Math.max(0.5, 1 - 0.14 * t.jug); }
  else { t.st = 'hurt'; t.t = 0; t.stun = o.stun || 22; t.vx = dir * (o.push || 2.5) * 1.6; t.token = false; if (t.kind === 'player') { t.stun = 16; t.inv = 50; } }
}
function knock(t, dir, f) {
  if (t.held) releaseHeld(t);
  if (t.kind === 'player' && t.grabbed) releaseGrab(t, 0);
  t.st = 'fall'; t.t = 0; t.vx = dir * f; t.vh = 6 + f * 0.4; t.h = Math.max(t.h, 1); t.combo = 0; t.token = false;
  if (t.kind === 'player') { t.chain = 0; t.mount = null; t.w = 38; }
}
const SCORE = { demon: 100, skeleton: 60, spider: 80, brute: 250, rime: 220, colossus: 5000, matriarch: 8000 };
function killed(t) {
  deathFx(t);
  t.dead = true; stats.kills += t.kind === 'player' ? 0 : 1;
  if (t.kind !== 'player') { stats.score = (stats.score || 0) + (SCORE[t.kind] || 100); addText(t.x, t.z, t.ht + 20, '+' + (SCORE[t.kind] || 100), '255,220,140'); }
  if (t.kind === 'spider') sfx('screech'); else sfx('die');
  if (isBoss(t)) { slowmo = 90; cam.shake = 40; sfx('boom', 1.3); flash = 1; flashCol = '255,140,60'; }
}
function dismount(p, dir) {
  const d = p.mount; if (!d) return;
  d.rider = null; d.st = 'idle'; d.breath = 0; p.mount = null; p.mountHits = 0;
}
function hitBox(att, x0, x1, dz, h0, h1, dmg, o = {}) {
  let n = 0;
  const targets = att.kind === 'player' || att.rider === P ? ents.filter(e => (isFoe(e) || e.kind === 'thief' || (e.kind === 'dragon' && e.rider && e.rider !== P)) && !e.dead) : [P].concat(P.mount ? [] : []);
  for (const t of targets) {
    if (t.inv > 0 || t.st === 'down' || t.st === 'getup' || t.st === 'drop' || (t.st === 'fall' && (!o.juggle || (t.jug || 0) >= 5)) || t.st === 'intro' || t.st === 'rise') continue;
    if (t === att) continue;
    const ax0 = Math.min(x0, x1), ax1 = Math.max(x0, x1);
    if (t.x + t.w < ax0 || t.x - t.w > ax1) continue;
    if (Math.abs(t.z - att.z) > dz + (t.kind === 'colossus' ? 20 : t.kind === 'matriarch' ? 34 : 0) + (t.kind === 'dragon' ? 18 : 0)) continue;
    const th0 = t.h, th1 = t.h + t.ht;
    if (th1 < h0 || th0 > h1) continue;
    if (att.hitList.has(t)) continue;
    att.hitList.add(t);
    const dir = o.dir || sgn(t.x - att.x);
    if (t.kind === 'thief') { thiefHit(t, dir); n++; continue; }
    damage(t, dmg, dir, o); n++;
    if (att === P) pHit();
  }
  return n;
}
function thiefHit(t, dir) {
  sfx('hit'); spark(t.x, t.z, 40, 8); hitstop = 4;
  const item = t.loot.shift();
  if (item) { pickups.push({ type: item, x: t.x, z: t.z, h: 30, vh: 5, vx: -dir * 1.5, t: 0 }); }
  t.st = 'trip'; t.t = 0; t.vx = dir * 3; t.vh = 4; t.h = 1;
  if (!t.loot.length) t.flee = true;
}

// ---------------- player update ----------------
const ATK = {
  // the string: J J J then a finisher (neutral = crusher, hold forward = pierce, hold up = launcher)
  a1: { len: 22, act: [8, 13], dmg: 10, reach: [0, 148], h: [10, 140], push: 3, stun: 24 },
  a2: { len: 20, act: [6, 11], dmg: 10, reach: [-10, 128], h: [30, 190], push: 2.5, stun: 24 },
  a3: { len: 24, act: [7, 13], dmg: 12, reach: [0, 135], h: [30, 230], elec: true, gb: true, push: 2, stun: 28 },
  a4: { len: 34, act: [12, 18], dmg: 22, reach: [-10, 152], h: [0, 250], kd: true, kx: 12, elec: true, fin: true, pose: 'a2' },
  thrust: { len: 30, act: [8, 16], dmg: 20, reach: [0, 178], h: [20, 185], kd: true, kx: 15, fin: true, pose: 'run' },
  up: { len: 30, act: [7, 14], dmg: 16, reach: [0, 135], h: [20, 260], launch: true, elec: true, fin: true, pose: 'a3' },
  run: { len: 26, act: [3, 16], dmg: 14, reach: [0, 125], h: [20, 185], kd: true, kx: 9 },
  dash: { len: 24, act: [3, 13], dmg: 15, reach: [0, 130], h: [20, 185], kd: true, kx: 10, pose: 'run' },
  throwF: { len: 22, act: [99, 99], dmg: 0, reach: [0, 0], h: [0, 0], pose: 'a3' },
  throwB: { len: 24, act: [99, 99], dmg: 0, reach: [0, 0], h: [0, 0], pose: 'a2' },
  jump: { dmg: 13, reach: [-20, 118] },
};
const SHIELD_H = 114;
function throwShield(p) {
  const s = p.shield;
  Object.assign(s, { out: true, ret: false, x: p.x + p.face * 62 * p.pscale, z: p.z, h: p.h + SHIELD_H * p.pscale, vx: p.face * 17 * (p.power > 0 ? 1.3 : 1), dist: 0, t: 0, dir: p.face, spd: 0, sc: p.pscale, pw: p.power > 0 });
  s.hit.clear(); sfx('swing', 1); sfx('chain', 1, 0);
}
function updateShield(p) {
  const s = p.shield;
  if (!s.out) { s.spin += 0.09; if (frame % 5 === 0 && p.st !== 'down') { const [hx, hh] = handWorld(p); parts.push({ type: 'fire', dark: 1, x: hx + rnd(-30, 30), z: p.z - 1, h: hh + rnd(-30, 30), vx: rnd(-.3, .3), vz: 0, vh: rnd(0.8, 1.6), life: 16, max: 18, size: rnd(4, 7) }); } return; }
  s.t++; s.spin += 0.6 * s.dir;
  if (!s.ret) {
    s.x += s.vx; s.vx *= 0.972; s.dist += Math.abs(s.vx);
    if (s.dist > 310 || Math.abs(s.vx) < 7 || s.x < cam.x - 30 || s.x > cam.x + W + 30) { s.ret = true; s.hit.clear(); s.spd = 8; sfx('chain', 0.9, 1); }
  } else {
    const [hx, hh] = handWorld(p);
    const dx = hx - s.x, dh = hh - s.h, dz = p.z - s.z, d = Math.hypot(dx, dh, dz) || 1;
    s.spd = Math.min(34, s.spd + 3);
    if (d < s.spd + 10 || s.t > 160) { s.out = false; sfx('clank', 0.9); spark(hx, p.z, hh - 10, 6, 'spark', 3); return; }
    s.x += dx / d * s.spd; s.h += dh / d * s.spd; s.z += dz / d * s.spd;
  }
  if (s.t % 9 === 0) sfx('swing', 0.15);
  for (let i = 0; i < 2; i++) parts.push({ type: 'fire', dark: 1, x: s.x + rnd(-14, 14), z: s.z, h: s.h + rnd(-18, 18), vx: -(s.ret ? sgn(p.x - s.x) : s.dir) * rnd(0.5, 2), vz: 0, vh: rnd(0.5, 1.8), life: rnd(14, 22), max: 22, size: rnd(6, 11) });
  if (s.t % 2 === 0) parts.push({ type: 'spark', x: s.x, z: s.z, h: s.h - 24, vx: rnd(-2, 2), vz: 0, vh: rnd(-1, 2), life: 12, max: 14, size: 1.5 });
  for (const t of ents) {
    if (!(isFoe(t) || t.kind === 'thief' || (t.kind === 'dragon' && t.rider && t.rider !== P)) || t.dead) continue;
    if (t.inv > 0 || ['down', 'getup', 'fall', 'intro', 'dying', 'rise'].includes(t.st) || s.hit.has(t)) continue;
    if (Math.abs(t.x - s.x) > t.w + 30 * (s.sc || 1)) continue;
    if (Math.abs(t.z - s.z) > 28 * (s.sc || 1) + (t.kind === 'colossus' ? 22 : t.kind === 'matriarch' ? 34 : 0) + (t.kind === 'dragon' ? 20 : 0)) continue;
    if (s.h < t.h - 24 * (s.sc || 1) || s.h > t.h + t.ht + 30) continue;
    s.hit.add(t);
    const dir = s.ret ? sgn(p.x - t.x) : s.dir;
    if (t.kind === 'thief') thiefHit(t, dir);
    else { damage(t, (s.ret ? 8 : 11) * (s.pw ? 2.5 : 1), dir, { push: 4, stun: 16, saw: true, kd: s.pw }); pHit(); }
  }
}
function updatePlayer(p) {
  p.t++; if (p.inv > 0) p.inv--; if (p.flash > 0) p.flash--;
  // overcharge: chest core floods the frame, grows 2x, faster and stronger
  if (p.power > 0) {
    p.power--;
    if (p.power % 22 === 0) sfx('zap', 0.35);
    if (frame % 2 === 0) parts.push({ type: 'elec', x: p.x + rnd(-60, 60) * p.pscale, z: p.z, h: p.h + rnd(20, 190) * p.pscale, vx: rnd(-3, 3), vz: 0, vh: rnd(-3, 3), life: 10, max: 12, size: 2 });
    if (p.power === 0) { sfx('die', 0.5); spark(p.x, p.z, 150, 20, 'elec', 7); powerMusic(false); }
  }
  p.pscale = lerp(p.pscale || 1, p.power > 0 && !p.mount ? 2 : (p.st === 'magic' && p.t > 20 ? 2 : 1), 0.12);
  if (!p.mount) { p.w = 42 * p.pscale; p.ht = 195 * p.pscale; }
  if (p.comboT > 0 && --p.comboT === 0) p.combo = 0;
  if (p.hitsT > 0 && --p.hitsT === 0) p.hits = 0;
  if (p.dashCd > 0) p.dashCd--;
  updateShield(p);
  const mx = inp.x, mz = inp.y;
  const free = ['idle', 'walk', 'run'].includes(p.st);

  if (p.mount) { updateMounted(p); return; }

  if (p.st === 'drop') { // falling in from the sky
    p.vh -= 0.6; p.h += p.vh;
    if (p.h <= 0) { p.h = 0; p.vh = 0; p.st = 'land'; p.t = 0; cam.shake = 14; sfx('boom', 0.6); ring(p.x, p.z, 120);
      for (const e of ents) if (isFoe(e) && !e.dead && Math.abs(e.x - p.x) < 260 && !isBoss(e)) knock(e, sgn(e.x - p.x), 6); }
    return;
  }
  if (p.st === 'land') { if (p.t > 12) p.st = 'idle'; return; }

  if (free) {
    let spd = 2.7, zs = 1.9; const boost = p.power > 0 ? 1.75 : 1;
    const running = inp.run || p.st === 'run' && mx !== 0 && Math.sign(mx) === p.face;
    if (running && mx !== 0) { spd = 5.4; p.st = 'run'; } else p.st = (mx || mz) ? 'walk' : 'idle';
    p.vx = mx * spd * boost; p.vz = mz * zs * boost;
    if (p.power > 0 && p.st !== 'idle' && p.t % (p.st === 'run' ? 8 : 12) === 0) { cam.shake = Math.max(cam.shake, 5); sfx('boom', 0.25); }
    if (mx) p.face = sgn(mx);
    if (p.st !== 'idle' && p.t % (p.st === 'run' ? 12 : 18) === 0) { sfx('step', 0.4); }
    if (inp.dash && p.dashCd <= 0) { startDash(p, mx); return; }
    if (inp.mag && p.pots > 0) { startMagic(p); return; }
    if (inp.jmp) {
      const d = p.power > 0 ? null : ents.find(e => e.kind === 'dragon' && !e.rider && Math.abs(e.x - p.x) < 90 && Math.abs(e.z - p.z) < 26 && !e.leaving);
      if (d) { mountDragon(p, d); return; }
      p.st = 'jump'; p.t = 0; p.vh = p.power > 0 ? 11.5 : 10; p.h = 0.1;
      p.jvx = mx ? sgn(mx) * Math.max(Math.abs(p.vx), 4.3) : 0; p.jvz = p.vz; p.jatk = false; p.jcount = 0; p.dive = false; sfx('swing', 0.6); return;
    }
    if (!inp.atk && !inp.shd && tryGrab(p, mx)) return;
    if (inp.shd && !p.shield.out) { p.st = 'throw'; p.f = 0; p.vx = p.vz = 0; return; }
    if (inp.atk) {
      if (p.st === 'run') { startAtk(p, 'run'); p.vx = p.face * 6.5; return; }
      startAtk(p, nextAtk(p)); return;
    }
    if (p.t - (p.lastAtkT || 0) > 40) p.chain = 0;
  } else if (p.st === 'throw') {
    p.f++; p.vx *= 0.7; p.vz *= 0.7;
    if (p.f === 4) throwShield(p);
    if (p.f > 5 && inp.atk) p.queued = true;
    if (p.f >= 12) { p.st = 'idle'; if (p.queued) { p.queued = false; startAtk(p, 'a1'); } }
    if (p.f > 5 && inp.atk) p.queued = true;
  } else if (p.st === 'atk') {
    const A = ATK[p.atk];
    p.f++;
    if (p.atk === 'run' || p.atk === 'thrust' || p.atk === 'dash') { p.vx *= 0.93; }
    else p.vx *= 0.75; p.vz *= 0.6;
    if (p.atk === 'a1' && p.f === A.act[0]) { p.vx = p.face * 4; cam.shake = Math.max(cam.shake, 3); }
    if (p.atk === 'a1' && p.f === 6) sfx('step', 0.7);
    if (p.f === A.act[0]) { sfx(A.elec ? 'zap' : 'swing'); if (A.fin) sfx('heavy', 0.5); }
    if (p.f >= A.act[0] && p.f <= A.act[1]) {
      const k = p.pscale, pw = p.power > 0;
      const n = hitBox(p, p.x + p.face * A.reach[0] * k, p.x + p.face * A.reach[1] * k, pw ? 34 : 22, A.h[0] * k, A.h[1] * k, A.dmg * (pw ? 2.5 : 1), { kd: A.kd || pw, elec: A.elec || pw, kx: pw ? 10 : A.kx, push: A.push, dir: p.face, blade: true, juggle: true, launch: A.launch, gb: A.gb, stun: A.stun, fin: A.fin });
      if (n) p.connected = true;
      if (A.elec && p.f % 2 === 0) for (let i = 0; i < 3; i++) parts.push({ type: 'elec', x: p.x + p.face * rnd(40, 110), z: p.z, h: rnd(90, 220), vx: rnd(-3, 3), vz: 0, vh: rnd(-3, 3), life: 10, max: 12, size: 2 });
    }
    if (p.f >= A.len) {
      p.lastAtkT = p.t;
      p.chain = p.connected ? ({ a1: 1, a2: 2, a3: 3 }[p.atk] || 0) : 0;
      p.st = 'idle';
      if (p.queued) { p.queued = false; startAtk(p, nextAtk(p)); }
      else if (p.queuedShd && !p.shield.out) { p.st = 'throw'; p.f = 0; }
      p.queuedShd = false;
    } else { if (inp.dash && p.dashCd <= 0 && p.f > A.act[1]) { startDash(p, inp.x); return; } if (inp.atk && p.f > 5) { p.queued = true; p.qx = inp.x; p.qy = inp.y; } if (inp.shd) p.queuedShd = true; }
  } else if (p.st === 'jump') {
    p.vh -= 0.55; p.h += p.vh;
    p.vx = p.jvx * 0.92 + mx * 0.6; p.vz = p.jvz * 0.9;
    if (inp.shd && !p.shield.out) { throwShield(p); p.airThrow = 12; }
    airAttackInput(p);
    if (p.airThrow > 0) p.airThrow--;
    if (p.dive) diveUpdate(p);
    else if (p.jatk) hitBox(p, p.x + p.face * ATK.jump.reach[0] * p.pscale, p.x + p.face * ATK.jump.reach[1] * p.pscale, 24 * p.pscale, p.h - 50, p.h + 120 * p.pscale, ATK.jump.dmg * (p.power > 0 ? 2.5 : 1), { kd: true, kx: 6, dir: p.face, blade: true, juggle: true });
    if (p.h <= 0) { p.h = 0; p.vh = 0; p.st = 'land'; p.t = 0; p.jatk = false; p.airThrow = 0; p.jcount = 0; if (p.dive) diveLand(p); sfx('step', 0.8); cam.shake = Math.max(cam.shake, 3); }
  } else if (p.st === 'dash') { updateDash(p);
  } else if (p.st === 'grab') { updateGrab(p);
  } else if (p.st === 'hurt') {
    p.vx *= 0.85; p.vz = 0;
    if (--p.stun <= 0) p.st = 'idle';
  } else if (p.st === 'fall') {
    p.vh -= 0.5; p.h += p.vh; p.vz = 0;
    if (p.h <= 0) {
      p.h = 0;
      if (p.vh < -4 && !inLava(p.x)) { p.vh = 3; p.vx *= 0.5; sfx('step'); cam.shake = 6; } else if (!inLava(p.x)) { p.vh = 0; p.vx = 0; p.st = 'down'; p.t = 0; }
    }
  } else if (p.st === 'down') {
    if (p.hp <= 0) {
      if (p.t > 80) respawn(p);
    } else if (p.t > 36) { p.st = 'getup'; p.t = 0; p.inv = 60; }
  } else if (p.st === 'getup') { if (p.t > 16) p.st = 'idle'; }
  else if (p.st === 'magic') updateMagic(p);
}
function startAtk(p, a) {
  p.st = 'atk'; p.atk = a; p.f = 0; p.connected = false; p.hitList.clear(); p.queued = false; p.grabT = 0;
  if (a === 'thrust') p.vx = p.face * 7.5; else if (a === 'dash') p.vx = p.face * 8; else if (a === 'a4') p.vx = p.face * 2.5;
}

// ---------------- lava ----------------
const LAVA = [];
const lavaAt = x => LAVA.find(([a, b]) => x > a + 14 && x < b - 14);
const inLava = x => !!lavaAt(x);
function burn(e) {
  const L = lavaAt(e.x); if (!L) return;
  const mid = (L[0] + L[1]) / 2;
  const dir = e.kind === 'player' ? (sgn((e.safeX ?? (mid - 100)) - mid)) : (e.x < mid ? -1 : 1);
  e.hp -= e.kind === 'player' ? 14 : 34; e.flash = 10;
  sfx('fire', 1); sfx('hit', 0.6); cam.shake = Math.max(cam.shake, 8);
  for (let i = 0; i < 26; i++) parts.push({ type: 'fire', x: e.x + rnd(-24, 24), z: e.z, h: rnd(0, 40), vx: rnd(-1.5, 1.5), vz: 0, vh: rnd(2, 6), life: rnd(20, 34), max: 34, size: rnd(8, 16) });
  e.st = 'fall'; e.t = 0; e.vx = dir * 4.6; e.vh = 9.5; e.h = 1; e.combo = 0; e.token = false;
  if (e.kind === 'player') { e.chain = 0; if (e.hp <= 0) { e.hp = 0; killed(e); } addText(e.x, e.z, 150, 'BURNED!', '255,140,60'); }
  else if (e.hp <= 0 && !e.dead) { e.charred = true; e.smokeT = 300; killed(e); }
}
function lavaCheck(e) {
  if (e.kind === 'dragon' || e.kind === 'thief' || e.kind === 'colossus' || e.onDragon || (e.kind === 'player' && (e.mount || e.st === 'drop' || e.power > 0))) return;
  if (e.h > 0.5) return;
  if (inLava(e.x)) { if (!(e.dead && e.st === 'down')) burn(e); }
  else if (e.kind === 'player') e.safeX = e.x;
}
function respawn(p) {
  p.lives--; stats.lostLives++;
  if (p.lives < 0) { state = 'over'; stateT = 0; playTrack(null); return; }
  p.dead = false; p.mount = null; p.w = 42; p.hp = p.maxhp; p.st = 'drop'; if (p.power > 0) { p.power = 0; powerMusic(false); } p.pscale = 1;
  for (const [a, b] of LAVA) if (p.x > a - 40 && p.x < b + 40) p.x = b + 70; p.h = 420; p.vh = 0; p.inv = 150; p.x = clamp(p.x, cam.x + 120, cam.x + W - 120); p.pots = Math.max(p.pots, 1);
}
function mountDragon(p, d) {
  p.mount = d; d.rider = p; p.st = 'ride'; p.mountHits = 0; d.st = 'idle'; d.face = p.face; sfx('roar', 0.8);
  p.x = d.x; p.z = d.z;
}
function updateMounted(p) {
  const d = p.mount;
  p.st = 'ride'; p.w = 95;
  const mx = inp.x, mz = inp.y;
  d.vx = mx * 3.0; d.vz = mz * 2.0; if (mx) d.face = sgn(mx);
  p.face = d.face;
  if (d.st !== 'hop' && inp.jmp) { d.st = 'hop'; d.vh = 8; d.h = 0.1; }
  if (inp.atk || inp.shd || (keys.atk && d.breath > 0) || (btnHeld.atk && d.breath > 0)) { if (d.breath <= 0) sfx('roar', 0.5); d.breath = Math.max(d.breath, 22); }
  if (inp.mag && p.pots > 0) { /* dismount to cast */ dismount(p); p.h = 60; startMagic(p); }
  p.x = d.x; p.z = d.z; p.h = d.h;
}

// ---------------- magic ----------------
function startMagic(p) {
  p.st = 'magic'; p.t = 0; p.vx = p.vz = 0;
  const lvl = p.pots; p.pots = 0;
  magicFx = { t: 0, lvl, targets: ents.filter(e => (isFoe(e) || (e.kind === 'dragon' && e.rider && e.rider !== P)) && !e.dead && e.x > cam.x - 40 && e.x < cam.x + W + 40), done: false };
  sfx('zap'); slowmo = 20;
}
function updateMagic(p) {
  p.inv = 10;
  const m = magicFx; if (!m) { p.st = 'idle'; return; }
  if (p.h > 0) { p.vh = (p.vh || 0) - 0.5; p.h = Math.max(0, p.h + p.vh); }
  if (p.t === 30) { sfx('thunder', 1.2); flash = 1; flashCol = '170,200,255'; cam.shake = 20; }
  if (p.t === 34) {
    p.power = p.powerMax = 300 + 120 * m.lvl; ring(p.x, p.z, 320, '140,200,255'); powerMusic(true);
    addText(p.x, p.z, 260, 'OVERCHARGE!', '140,210,255');
    const dmg = 10 + m.lvl * 10;
    for (const e of m.targets) {
      if (e.dead) continue;
      const tgt = e.kind === 'dragon' ? e.rider : e;
      if (!tgt) continue;
      damage(tgt, e.kind === 'colossus' ? dmg * 0.8 : dmg, sgn(tgt.x - p.x), { kd: true, kx: 5, elec: true, magic: true });
    }
  }
  if (p.t > 56) { p.st = 'idle'; magicFx = null; }
}

// ---------------- dragon ----------------
function updateDragon(d) {
  d.t++; d.flap += 0.05 + (Math.abs(d.vx) > 0.2 ? 0.07 : 0); if (d.flash > 0) d.flash--;
  const r = d.rider;
  if (d.st === 'hop') {
    d.vh -= 0.5; d.h += d.vh;
    if (d.h <= 0) { d.h = 0; d.vh = 0; d.st = 'idle'; cam.shake = 8; sfx('boom', 0.5); ring(d.x, d.z, 90);
      if (r === P) for (const e of ents) if (isFoe(e) && !e.dead && Math.abs(e.x - d.x) < 120 && Math.abs(e.z - d.z) < 30 && e.kind !== 'colossus') damage(e, 10, sgn(e.x - d.x), { kd: true }); }
  }
  if (r && r !== P && !r.dead) {
    // enemy-controlled dragon AI
    r.x = d.x; r.z = d.z;
    const want = P.x - d.face * 170;
    d.face = P.x > d.x ? 1 : -1;
    const dx = want - d.x, dz = P.z - d.z;
    if (d.breath <= 0) { d.vx = clamp(dx * 0.03, -2.2, 2.2); d.vz = clamp(dz * 0.05, -1.6, 1.6); }
    else { d.vx *= 0.8; d.vz *= 0.8; }
    if (--d.cd <= 0 && Math.abs(dz) < 20 && Math.abs(P.x - d.x) < 260 && Math.abs(P.x - d.x) > 90) { d.breath = 70; d.cd = 170; sfx('roar', 0.7); }
  } else if (!r) {
    d.vx *= 0.85; d.vz *= 0.85;
    d.idleT++;
    // free demons may climb on
    if (!d.leaving) for (const e of ents) if (e.kind === 'demon' && !e.dead && !e.onDragon && e.st === 'walk' && Math.abs(e.x - d.x) < 50 && Math.abs(e.z - d.z) < 16 && d.idleT > 120) {
      d.rider = e; e.onDragon = d; e.st = 'idle'; d.idleT = 0; sfx('roar', 0.5); break;
    }
  }
  if (d.breath > 0) {
    d.breath--; d.jaw = Math.min(1, d.jaw + 0.25);
    const mxp = d.x + d.face * 296, mh = d.h + 92;
    for (let i = 0; i < 3; i++) parts.push({ type: 'fire', x: mxp, z: d.z + rnd(-4, 4), h: mh + rnd(-6, 2), vx: d.face * rnd(7, 11), vz: rnd(-.6, .6), vh: rnd(-1.6, 0.2), life: rnd(26, 36), max: 36, size: rnd(8, 14) });
    if (d.breath % 6 === 0) {
      sfx('fire', 0.6);
      d.hitList.clear();
      const x0 = d.x + d.face * 90, x1 = d.x + d.face * 470;
      if (r === P) {
        for (const e of ents) if ((isFoe(e) || (e.kind === 'dragon' && e.rider && e !== d)) && !e.dead && e.st !== 'down' && e.inv <= 0) {
          if (e.x + e.w > Math.min(x0, x1) && e.x - e.w < Math.max(x0, x1) && Math.abs(e.z - d.z) < 30) damage(e.kind === 'dragon' ? e : e, e.kind === 'colossus' ? 5 : 6, d.face, { kd: d.breath % 24 === 0, stun: 14, push: 2, fire: true });
        }
      } else if (!P.dead && P.inv <= 0 && !['down', 'getup', 'drop', 'fall'].includes(P.st)) {
        if (P.x + P.w > Math.min(x0, x1) && P.x - P.w < Math.max(x0, x1) && Math.abs(P.z - d.z) < 26 && P.h < 140) damage(P, 5, d.face, { kd: d.breath % 24 === 0, stun: 14, push: 2 });
      }
    }
  } else d.jaw = Math.max(0, d.jaw - 0.12);
  // micro spider-bots shake loose from the wings, hit the coal and scuttle back to the dragon
  if ((Math.abs(d.vx) + Math.abs(d.vz) > 0.3 || d.breath > 0) && Math.random() < 0.14) {
    const far = Math.random() < 0.4;
    parts.push({ type: 'dbot', x: d.x - d.face * rnd(40, 190), z: d.z + (far ? -6 : 6), h: d.h + rnd(110, 250), vx: d.vx * 0.5 + rnd(-1.2, 1.2), vz: 0, vh: rnd(-0.5, 1.5), life: 260, max: 260, d, rot: rnd(0, TAU), vr: rnd(-0.3, 0.3), sz: rnd(1.1, 1.5), land: false });
  }
  d.x += d.vx; d.z = clamp(d.z + d.vz, 0, DEPTH);
  if (r === P) d.x = clamp(d.x, cam.x + 100, cam.x + W - 100);
}

