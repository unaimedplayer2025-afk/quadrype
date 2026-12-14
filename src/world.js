'use strict';
// ---------------- world state ----------------
let state = 'loading';
let cam = { x: 0, min: 0, max: LEVEL_END - W, lock: null, shake: 0 };
// ---- zones: the burning city above, the underworld below ----
const UNDER_END = 2700, SHAFT = { x: 2760, z: 96 }, SURF_RETURN_X = 3500;
let zone = 'surface', uIdx = 0, fadeT = 0, fadeTo = null, holdT = 0;
const UWAVES = [
  { at: 140, spawn: [['skeleton', 'G', 0], ['demon', 'R', 20], ['skeleton', 'G', 40], ['demon', 'L', 90]] },
  { at: 620, thief: ['pot', 'meat', 'pot'], noLock: true },
  { at: 1000, spawn: [['spider', 'R', 0], ['skeleton', 'G', 20], ['spider', 'L', 30], ['skeleton', 'G', 60], ['spider', 'R', 120]] },
  { at: 1560, spawn: [['brute', 'R', 0], ['demon', 'L', 30], ['skeleton', 'G', 50], ['demon', 'R', 100], ['skeleton', 'G', 130]] },
];
const zoneEnd = () => zone === 'under' ? UNDER_END : LEVEL_END;
const uExitX = () => UNDER_END - 180;
function startTransition(to) { if (fadeTo) return; fadeTo = to; fadeT = 0; holdT = 0; sfx('chain', 0.8, to === 'surface' ? 1 : 0); }
function doSwitch(to) {
  ents = [P]; parts = []; pickups = []; decals = []; texts = []; screenBlood = [];
  P.mount = null; P.w = 42; P.shield.out = false; P.st = 'idle'; P.vx = P.vz = 0; P.h = 0; P.inv = 60;
  activeWave = null; cam.lock = null; goT = 0;
  if (to === 'under') {
    zone = 'under'; uIdx = 0;
    P.x = 170; P.z = SHAFT.z; cam.x = 0; cam.min = 0; cam.max = UNDER_END - W;
    banner = { t: 0, big: 'THE UNDERWORLD', small: 'BENEATH THE BURNING CITY', dur: 220, red: true };
    for (const [x, type] of [[880, 'pot'], [1320, 'pot'], [1880, 'meat'], [2240, 'pot']]) pickups.push({ type, x, z: rnd(40, DEPTH - 40), h: 0, vh: 0, vx: 0, t: 30 });
    sfx('boom', 0.8); cam.shake = 14;
  } else {
    zone = 'surface';
    P.x = SURF_RETURN_X; P.z = SHAFT.z; cam.max = LEVEL_END - W; cam.x = clamp(P.x - W * 0.42, 0, cam.max); cam.min = cam.x;
    while (WAVES[waveIdx] && !WAVES[waveIdx].boss && WAVES[waveIdx].at < cam.x + 40) waveIdx++;
    banner = { t: 0, big: 'SURFACE', small: 'BACK INTO THE FIRE', dur: 150 };
    sfx('boom', 0.6); cam.shake = 10;
  }
}
let zNear = false, zBlocked = false;
function updateZones() {
  const nearS = zone === 'surface' && Math.abs(P.x - SHAFT.x) < 64 && Math.abs(P.z - SHAFT.z) < 48;
  const nearE = zone === 'under' && Math.abs(P.x - uExitX()) < 64 && Math.abs(P.z - SHAFT.z) < 48;
  zNear = nearS || nearE; zBlocked = !!(activeWave || cam.lock !== null);
  if (!zNear || zBlocked || P.mount || P.st === 'down' || P.st === 'drop') { holdT = 0; return; }
  const free = ['idle', 'walk', 'run'].includes(P.st) && P.h <= 0;
  const want = nearS ? inp.y > 0.4 : inp.y < -0.4;
  if (free && want) { P.vz = 0; P.vx *= 0.3; P.z = lerp(P.z, SHAFT.z, 0.2); if (++holdT > 8) startTransition(nearS ? 'under' : 'surface'); }
  else holdT = 0;
}
let hitstop = 0, flash = 0, flashCol = '255,255,255', frame = 0, lightningT = 0, slowmo = 0;
let ents = [], parts = [], pickups = [], decals = [], texts = [], screenBlood = [];
let P = null, boss = null, waveIdx = 0, activeWave = null, goT = 0, banner = null, stats = {};
let magicFx = null;
let stateT = 0;
let stage = 1, BG2 = {}, tipCur = null, goX = 0, hazards = [];
const tipQ = [], tipsSeen = {};
function tip(id, kb, touch) { if (tipsSeen[id]) return; tipsSeen[id] = 1; tipQ.push({ txt: usingTouch ? (touch || kb) : kb, t: 0, dur: 300 }); }
function updateTips() { if (tipCur) { tipCur.t++; if (tipCur.t > tipCur.dur) tipCur = null; } else if (tipQ.length && !banner) tipCur = tipQ.shift(); }
const BOSSNAME = () => boss && boss.kind === 'matriarch' ? 'THE RIME MATRIARCH' : 'THE COLOSSUS';

function newGame() {
  stats = { kills: 0, t0: performance.now(), lostLives: 0, score: 0 };
  P = null;
  startStage(START_STAGE, false);
}
