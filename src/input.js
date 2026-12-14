'use strict';
// ---------------- input ----------------
const keys = {};
const inp = { x: 0, y: 0, run: false, atk: false, shd: false, jmp: false, mag: false, dash: false, start: false, any: false };
let lastTapDir = 0, lastTapT = 0, kbRun = false;
const KMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyJ: 'atk', KeyZ: 'atk', KeyU: 'shd', KeyV: 'shd', KeyK: 'jmp', KeyX: 'jmp', Space: 'jmp', KeyL: 'mag', KeyC: 'mag', ShiftLeft: 'dash', ShiftRight: 'dash', KeyI: 'dash', KeyB: 'dash', Enter: 'start', KeyP: 'pause', KeyM: 'mute' };
addEventListener('keydown', e => {
  const k = KMAP[e.code]; if (!k) return;
  e.preventDefault();
  if (keys[k]) return;
  keys[k] = true; inp.any = true; usingTouch = false;
  if (k === 'atk') inp.atk = true;
  if (k === 'shd') inp.shd = true;
  if (k === 'jmp') inp.jmp = true;
  if (k === 'mag') inp.mag = true;
  if (k === 'dash') inp.dash = true;
  if (k === 'start') inp.start = true;
  if (k === 'pause') togglePause();
  if (k === 'mute') toggleMute();
  if (k === 'l' || k === 'r') {
    const d = k === 'l' ? -1 : 1, now = performance.now();
    kbRun = (d === lastTapDir && now - lastTapT < 260);
    lastTapDir = d; lastTapT = now;
  }
  userGesture();
});
addEventListener('keyup', e => { const k = KMAP[e.code]; if (!k) return; keys[k] = false; if (k === 'l' || k === 'r') kbRun = false; });

// touch
let usingTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const stick = { id: null, bx: 0, by: 0, x: 0, y: 0 };
const BTN = [
  { k: 'atk', dx: 90, y: H - 96, r: 50, label: 'SWORD' },
  { k: 'shd', dx: 202, y: H - 152, r: 40, label: 'SHIELD' },
  { k: 'jmp', dx: 192, y: H - 50, r: 36, label: 'JUMP' },
  { k: 'mag', dx: 66, y: H - 216, r: 34, label: 'POWER' },
  { k: 'dash', dx: 300, y: H - 64, r: 32, label: 'DASH' },
];
const btnHeld = {};
const touchOwner = {};
function toLogical(cx, cy) { return [(cx * DPR - OX) / K, (cy * DPR - OY) / K]; }
function onTouch(e) {
  e.preventDefault(); usingTouch = true; userGesture();
  for (const t of e.changedTouches) {
    const [x, y] = toLogical(t.clientX, t.clientY);
    if (e.type === 'touchstart') {
      inp.any = true;
      if (uiTap(x, y)) continue;
      let hit = null, best = 1e9;
      for (const b of BTN) { const d2 = (x - b.x) ** 2 + (y - b.y) ** 2; if (d2 < (b.r + 16) ** 2 && d2 < best) { best = d2; hit = b; } }
      if (hit) { touchOwner[t.identifier] = hit.k; btnHeld[hit.k] = true; inp[hit.k] = true; inp.start = true; }
      else if (x < W * 0.55 && stick.id === null) { stick.id = t.identifier; stick.bx = x; stick.by = y; stick.x = x; stick.y = y; touchOwner[t.identifier] = 'stick'; inp.start = true; }
      else inp.start = true;
    } else if (e.type === 'touchmove') {
      if (t.identifier === stick.id) { stick.x = x; stick.y = y; }
    } else {
      const o = touchOwner[t.identifier];
      if (o === 'stick') stick.id = null; else if (o) btnHeld[o] = false;
      delete touchOwner[t.identifier];
    }
  }
}
['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(n => cv.addEventListener(n, onTouch, { passive: false }));
cv.addEventListener('mousedown', e => { if (usingTouch && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; userGesture(); const [x, y] = toLogical(e.clientX, e.clientY); if (!uiTap(x, y)) inp.start = true; inp.any = true; });

function readInput() {
  let x = 0, y = 0, run = false;
  if (keys.l) x -= 1; if (keys.r) x += 1; if (keys.u) y -= 1; if (keys.d) y += 1;
  run = kbRun && x !== 0;
  if (stick.id !== null) {
    const dx = stick.x - stick.bx, dy = stick.y - stick.by, m = Math.hypot(dx, dy);
    if (m > 10) { x = clamp(dx / 55, -1, 1); y = clamp(dy / 55, -1, 1); if (Math.abs(dx) > 62) run = true; }
    if (m > 80) { stick.bx = stick.x - dx / m * 80; stick.by = stick.y - dy / m * 80; }
  }
  inp.x = x; inp.y = y; inp.run = run;
}
function clearEdges() { inp.atk = inp.shd = inp.jmp = inp.mag = inp.dash = inp.start = inp.any = false; }

let gestured = false;
function userGesture() {
  if (gestured) return; gestured = true; initAudio();
  if (AC && AC.state === 'suspended') AC.resume();
}

// UI buttons (mute / pause / fullscreen)
const UIB = [{ id: 'mute', dx: 34, y: 30 }, { id: 'pause', dx: 80, y: 30 }, { id: 'fs', dx: 126, y: 30 }];
let PORTRAIT = false, TS = 1, STICK_HINT = { x: 130, y: H - 110 };
function layoutUI() {
  for (const b of UIB) b.x = W - b.dx;
  for (const b of BTN) if (b.dyb === undefined) { b.dyb = H - b.y; b.r0 = b.r; }
  if (PORTRAIT) {
    // phone held upright: game sits at the top, big thumb controls in the space below it
    const bottom = (cv.height - OY) / K - 24;
    TS = clamp(32 / (50 * K / DPR), 1, 2.6);
    for (const b of BTN) { b.x = W - b.dx * TS; b.y = bottom - b.dyb * TS; b.r = b.r0 * TS; }
    STICK_HINT = { x: 130 * TS, y: bottom - 110 * TS };
  } else {
    TS = 1;
    for (const b of BTN) { b.x = W - b.dx; b.y = H - b.dyb; b.r = b.r0; }
    STICK_HINT = { x: 130, y: H - 110 };
  }
}
layoutUI();
function uiTap(x, y) {
  if (state !== 'play' && state !== 'pause') return false;
  for (const b of UIB) if (Math.abs(x - b.x) < 20 && Math.abs(y - b.y) < 20) {
    if (b.id === 'mute') toggleMute();
    if (b.id === 'pause') togglePause();
    if (b.id === 'fs') { try { const d = document.documentElement; if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen).call(d).catch(() => {}); else document.exitFullscreen(); } catch (e) {} }
    return true;
  }
  return false;
}
function toggleMute() { muted = !muted; for (const n in TR) TR[n].muted = muted; }
function togglePause() {
  if (state === 'play') state = 'pause';
  else if (state === 'pause') state = 'play';
}

