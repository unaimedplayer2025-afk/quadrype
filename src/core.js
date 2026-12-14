'use strict';
// ============================================================
//  IRON & SCALES — one-stage fantasy beat 'em up
// ============================================================
let W = 960;
const H = 540, FLOOR = 336, DEPTH = 176, LEVEL_END = 6200;
const cv = document.getElementById('c');
let ctx = cv.getContext('2d'); // let: the x-ray pass briefly points it at an offscreen canvas
let DPR = 1, K = 1, OX = 0, OY = 0, LQ = 1;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const sgn = v => v < 0 ? -1 : 1;
let seed = 7;
const srnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const QS = new URLSearchParams(location.search);
const GOD = QS.has('god'), START_STAGE = QS.get('stage') === '2' ? 2 : 1, TO_BOSS = QS.has('boss');

// ---------------- assets ----------------
const IMG = {};
const SRCS = []; // the painted art files never shipped with this source, so everything is drawn in code
let loaded = 0;
const total = SRCS.length + 1;
function bump() { loaded++; const el = document.getElementById('pc'); if (el) el.textContent = Math.round(loaded / total * 100) + '%'; }
function loadImg(n) {
  return new Promise(res => {
    const i = new Image();
    i.onload = () => { IMG[n] = i; bump(); res(); };
    i.onerror = () => { bump(); res(); };
    i.src = 'assets/' + n + (['title', 'clear', 'story1', 'story2', 'story3', 'sea', 'under'].includes(n) ? '.jpg' : '.png');
  });
}
