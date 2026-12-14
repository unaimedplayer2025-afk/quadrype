'use strict';
{
// ============================================================
//  IRON & SCALES — one-stage fantasy beat 'em up
// ============================================================
let W = 960;
const H = 540, FLOOR = 336, DEPTH = 176, LEVEL_END = 6200;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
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
const TR = {};
const musicReady = Promise.resolve();
let curTrack = null, titleMusicOn = false, returnTrack = null;
// ---- procedural music: a tiny step sequencer (no audio files) ----
const _ = null;
const SONGS = {
  title: { bpm: 66, root: 38, bass: [0, _, _, _, _, _, _, _, 0, _, _, _, 7, _, _, _], chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], kick: 0, lead: [12, _, _, _, 10, _, 7, _, _, _, 8, _, 7, _, _, _, 15, _, _, _, 14, _, 12, _, _, _, 10, _, 12, _, _, _], leadType: 'triangle', leadVol: 0.05, pad: 0.026 },
  stage: { bpm: 118, root: 38, bass: [0, _, 0, 12, 0, _, 0, 10, 0, _, 0, 12, 3, _, 5, 7], chords: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], kick: 1, snare: 1, hat: 2, lead: [12, _, _, 15, _, _, 14, _, 12, _, 10, _, 7, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], leadType: 'square', leadVol: 0.028, pad: 0.016 },
  boss: { bpm: 140, root: 37, bass: [0, 0, 12, 0, 0, 0, 1, 0, 0, 0, 12, 0, 6, 6, 1, 0], chords: [[0, 1, 7], [0, 1, 7], [-2, 1, 5], [-1, 3, 6]], kick: 2, snare: 1, hat: 1, lead: [12, _, 13, _, 12, _, _, _, 18, _, 17, _, 13, _, 12, _], leadType: 'sawtooth', leadVol: 0.022, pad: 0.016 },
  power: { bpm: 152, root: 43, bass: [0, 0, 12, 0, 0, 0, 12, 0, 5, 5, 17, 5, 7, 7, 19, 7], chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], kick: 3, snare: 1, hat: 1, lead: [12, 16, 19, 24, 19, 16, 12, 16], leadType: 'square', leadVol: 0.022, pad: 0.012 },
  stage2: { bpm: 104, root: 40, bass: [0, _, _, 0, _, _, 7, _, 0, _, _, 0, _, 3, 5, _], chords: [[0, 3, 7], [-3, 0, 4], [-7, -3, 0], [-5, -2, 2]], kick: 1, snare: 1, hat: 1, lead: [19, _, 24, _, 22, _, 19, _, 15, _, _, _, 17, _, 15, _, 12, _, _, _, _, _, _, _, 14, _, 15, _, 17, _, 19, _], leadType: 'triangle', leadVol: 0.05, pad: 0.02 },
  boss2: { bpm: 132, root: 40, bass: [0, 0, 0, 12, 0, 0, 0, 11, 0, 0, 0, 12, 1, 1, 0, 0], chords: [[0, 3, 6], [0, 3, 6], [1, 4, 8], [-1, 3, 6]], kick: 2, snare: 1, hat: 1, lead: [24, 23, 24, _, 18, _, 19, _, 24, 23, 24, _, 27, _, 25, _], leadType: 'triangle', leadVol: 0.04, pad: 0.016 },
  victory: { bpm: 84, root: 43, bass: [0, _, _, _, 7, _, _, _, 0, _, _, _, 7, _, 12, _], chords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [7, 11, 14]], kick: 0, lead: [12, _, 16, _, 19, _, 24, _, 23, _, 19, _, 21, _, _, _], leadType: 'triangle', leadVol: 0.05, pad: 0.024 },
};
let musK = null, musStep = 0, musNext = 0, musBus = null;
function powerMusic(on) {
  if (on) { if (curTrack !== 'power') returnTrack = curTrack; curTrack = musK = 'power'; musStep = 0; musNext = 0; }
  else if (curTrack === 'power') { curTrack = musK = returnTrack; returnTrack = null; musStep = 0; musNext = 0; }
}
function playTrack(k) { returnTrack = null; curTrack = musK = k; musStep = 0; musNext = 0; }
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function mtone(type, f, t, dur, vol, cut) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
  let node = o; if (cut) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); node = fl; }
  node.connect(g); g.connect(musBus);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.05);
}
function mdrum(kind, t, vol) {
  if (kind === 'kick') { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.14); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g); g.connect(musBus); o.start(t); o.stop(t + 0.25); return; }
  const n = noise(), f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1700;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'hat' ? 0.04 : 0.16));
  n.connect(f); f.connect(g); g.connect(musBus); n.start(t, Math.random()); n.stop(t + 0.2);
}
const KICKS = [[], [0, 8], [0, 3, 8, 10], [0, 4, 8, 12]];
function musStepAt(S, i, t, spb) {
  const st = i % 16, bar = i / 16 | 0, ch = S.chords[bar % S.chords.length], c0 = ch[0];
  if (st === 0) for (const n of ch) mtone('sawtooth', mtof(S.root + 12 + n), t, spb * 15.5, S.pad, 650);
  const b = S.bass[st]; if (b !== null) mtone('sawtooth', mtof(S.root + c0 + b), t, spb * 1.7, 0.13, 380);
  const l = S.lead ? S.lead[i % S.lead.length] : null; if (l !== null && bar % 4 !== 3) mtone(S.leadType, mtof(S.root + 12 + c0 + l), t, spb * 2.4, S.leadVol);
  if (KICKS[S.kick || 0].includes(st)) mdrum('kick', t, 0.42);
  if (S.snare && (st === 4 || st === 12)) mdrum('snare', t, 0.16);
  if (S.hat && st % (S.hat === 2 ? 2 : 1) === 0) mdrum('hat', t, st % 4 === 2 ? 0.05 : 0.025);
}
function musicTick() {
  if (!AC || !musK || muted || state === 'pause' || AC.state !== 'running') { musNext = 0; return; }
  const S = SONGS[musK]; if (!S) return;
  if (!musBus) { musBus = AC.createGain(); musBus.gain.value = 0.55; musBus.connect(master); }
  const spb = 60 / S.bpm / 4, now = AC.currentTime;
  if (musNext < now) musNext = now + 0.05;
  while (musNext < now + 0.18) { musStepAt(S, musStep, musNext, spb); musStep++; musNext += spb; }
}

// white silhouettes for hit flashes
function tint(img, col) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in';
  x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c;
}

function rimOf(img) {
  const c = tint(img, '#ff8a3a'), x = c.getContext('2d');
  x.globalCompositeOperation = 'destination-out'; x.drawImage(img, 7, 5);
  const c2 = tint(img, '#7ab8ff'), x2 = c2.getContext('2d');
  x2.globalCompositeOperation = 'destination-out'; x2.drawImage(img, -5, 4);
  x.globalCompositeOperation = 'source-over'; x.drawImage(c2, 0, 0);
  return c;
}
// ---------------- audio (synth sfx) ----------------
let AC = null, master = null, muted = false;
function initAudio() {
  if (AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination);
  } catch (e) { AC = null; }
}
let noiseBuf = null;
function noise() {
  if (!noiseBuf) {
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 1.5, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = AC.createBufferSource(); s.buffer = noiseBuf; return s;
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function sfx(type, v = 1) {
  if (!AC || muted) return;
  const t = AC.currentTime;
  const out = AC.createGain(); out.gain.value = v; out.connect(master);
  if (type === 'hit' || type === 'heavy') {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(type === 'heavy' ? 140 : 190, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.18);
    env(g, t, 0.003, type === 'heavy' ? 1 : 0.7, 0.22); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    const n = noise(), f = AC.createBiquadFilter(), g2 = AC.createGain();
    f.type = 'bandpass'; f.frequency.value = type === 'heavy' ? 900 : 2200; f.Q.value = 0.8;
    env(g2, t, 0.002, type === 'heavy' ? 0.9 : 0.6, 0.12); n.connect(f); f.connect(g2); g2.connect(out); n.start(t, Math.random()); n.stop(t + 0.2);
  } else if (type === 'swing') {
    const n = noise(), f = AC.createBiquadFilter(), g = AC.createGain();
    f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.16);
    env(g, t, 0.04, 0.35, 0.14); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + 0.25);
  } else if (type === 'zap') {
    for (let i = 0; i < 2; i++) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(900 - i * 300, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.35);
      env(g, t, 0.005, 0.25, 0.35); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.45);
    }
    const n = noise(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'highpass'; f.frequency.value = 2500;
    env(g, t, 0.002, 0.5, 0.3); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + 0.4);
  } else if (type === 'thunder') {
    const n = noise(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(120, t + 1.2);
    env(g, t, 0.01, 1.2, 1.3); n.connect(f); f.connect(g); g.connect(out); n.start(t); n.stop(t + 1.5);
    const o = AC.createOscillator(), g2 = AC.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 1);
    env(g2, t, 0.01, 0.9, 1.0); o.connect(g2); g2.connect(out); o.start(t); o.stop(t + 1.2);
  } else if (type === 'boom') {
    const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(25, t + 0.8);
    env(g, t, 0.005, 1.3, 0.9); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1);
    const n = noise(), f = AC.createBiquadFilter(), g2 = AC.createGain(); f.type = 'lowpass'; f.frequency.value = 500;
    env(g2, t, 0.003, 1, 0.4); n.connect(f); f.connect(g2); g2.connect(out); n.start(t); n.stop(t + 0.5);
  } else if (type === 'roar') {
    const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.linearRampToValueAtTime(70, t + 1.1);
    o2.frequency.setValueAtTime(116, t); o2.frequency.linearRampToValueAtTime(64, t + 1.1);
    f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(300, t + 1.1);
    const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 22; lg.gain.value = 25; lfo.connect(lg); lg.connect(o.frequency);
    env(g, t, 0.08, 0.6, 1.1); o.connect(f); o2.connect(f); f.connect(g); g.connect(out);
    [o, o2, lfo].forEach(x => { x.start(t); x.stop(t + 1.3); });
    const n = noise(), nf = AC.createBiquadFilter(), ng = AC.createGain(); nf.type = 'bandpass'; nf.frequency.value = 600;
    env(ng, t, 0.05, 0.4, 1.0); n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t); n.stop(t + 1.3);
  } else if (type === 'fire') {
    const n = noise(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = 900;
    env(g, t, 0.03, 0.35, 0.22); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + 0.3);
  } else if (type === 'pickup') {
    [660, 990, 1320].forEach((fq, i) => {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = fq;
      env(g, t + i * 0.06, 0.005, 0.3, 0.18); o.connect(g); g.connect(out); o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.25);
    });
  } else if (type === 'bow') {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.25);
    env(g, t, 0.002, 0.5, 0.25); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    const n = noise(), f = AC.createBiquadFilter(), g2 = AC.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(2500, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.4); f.Q.value = 3;
    env(g2, t + 0.02, 0.02, 0.3, 0.35); n.connect(f); f.connect(g2); g2.connect(out); n.start(t, Math.random()); n.stop(t + 0.45);
  } else if (type === 'squeal') {
    const o = AC.createOscillator(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain(), f = AC.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.9);
    lfo.frequency.value = 14; lg.gain.value = 60; lfo.connect(lg); lg.connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 2200;
    env(g, t, 0.02, 0.35, 0.9); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 1.1); lfo.start(t); lfo.stop(t + 1.1);
  } else if (type === 'wail') {
    for (let k = 0; k < 3; k++) {
      const o = AC.createOscillator(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
      const f0 = [330, 392, 466][k] * (0.95 + Math.random() * 0.1); o.type = 'sine';
      o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0 * 1.15, t + 0.6); o.frequency.linearRampToValueAtTime(f0 * 0.7, t + 1.5);
      lfo.frequency.value = 5.5 + k; lg.gain.value = f0 * 0.025; lfo.connect(lg); lg.connect(o.frequency);
      env(g, t + k * 0.08, 0.3, 0.12, 1.2); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.7); lfo.start(t); lfo.stop(t + 1.7);
    }
  } else if (type === 'shatter') {
    for (let i = 0; i < 9; i++) {
      const tt = t + i * 0.035 + Math.random() * 0.02, o = AC.createOscillator(), g = AC.createGain();
      o.type = 'triangle'; o.frequency.value = 1800 + Math.random() * 2600 - i * 90;
      env(g, tt, 0.002, 0.16, 0.35); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.45);
    }
    const n = noise(), f = AC.createBiquadFilter(), g2 = AC.createGain(); f.type = 'highpass'; f.frequency.value = 5000;
    env(g2, t, 0.003, 0.3, 0.4); n.connect(f); f.connect(g2); g2.connect(out); n.start(t); n.stop(t + 0.5);
  } else if (type === 'chain' || type === 'clank') {
    // chain: a run of metal link clinks (reel-in is faster), clank: the catch
    const links = type === 'clank' ? 1 : 12, gap = type === 'clank' ? 0 : (arguments[2] ? 0.016 : 0.028);
    for (let i = 0; i < links; i++) {
      const tt = t + i * gap * (0.8 + Math.random() * 0.4);
      const n = noise(), f = AC.createBiquadFilter(), g = AC.createGain();
      f.type = 'bandpass'; f.frequency.value = 3200 + Math.random() * 2500; f.Q.value = 6;
      env(g, tt, 0.001, (type === 'clank' ? 0.9 : 0.35) * (1 - i / links * 0.4), type === 'clank' ? 0.12 : 0.03); n.connect(f); f.connect(g); g.connect(out); n.start(tt, Math.random()); n.stop(tt + 0.15);
      for (const fr of type === 'clank' ? [520, 1390, 2210, 3170] : [2600 + Math.random() * 1800]) {
        const o = AC.createOscillator(), g2 = AC.createGain(); o.type = 'sine'; o.frequency.value = fr;
        env(g2, tt, 0.001, type === 'clank' ? 0.25 : 0.08, type === 'clank' ? 0.35 : 0.04); o.connect(g2); g2.connect(out); o.start(tt); o.stop(tt + 0.4);
      }
    }
  } else if (type === 'step') {
    const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(80, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.1);
    env(g, t, 0.003, 0.35, 0.1); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.15);
  } else if (type === 'screech') {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(500, t + 0.25);
    const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200;
    env(g, t, 0.01, 0.18, 0.25); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
  } else if (type === 'die') {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.6);
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
    env(g, t, 0.02, 0.4, 0.6); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 0.7);
  }
}

// ---------------- input ----------------
const keys = {};
const inp = { x: 0, y: 0, run: false, atk: false, shd: false, jmp: false, mag: false, start: false, any: false };
let lastTapDir = 0, lastTapT = 0, kbRun = false;
const KMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyJ: 'atk', KeyZ: 'atk', KeyU: 'shd', KeyV: 'shd', KeyK: 'jmp', KeyX: 'jmp', Space: 'jmp', KeyL: 'mag', KeyC: 'mag', Enter: 'start', KeyP: 'pause', KeyM: 'mute' };
addEventListener('keydown', e => {
  const k = KMAP[e.code]; if (!k) return;
  e.preventDefault();
  if (keys[k]) return;
  keys[k] = true; inp.any = true; usingTouch = false;
  if (k === 'atk') inp.atk = true;
  if (k === 'shd') inp.shd = true;
  if (k === 'jmp') inp.jmp = true;
  if (k === 'mag') inp.mag = true;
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
function clearEdges() { inp.atk = inp.shd = inp.jmp = inp.mag = inp.start = inp.any = false; }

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

// ---------------- background (pre-rendered parallax) ----------------
let BG = {};
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w * LQ); c.height = Math.ceil(h * LQ); const x = c.getContext('2d'); x.scale(LQ, LQ); return [c, x]; }
function buildBG() {
  LQ = Math.min(K, 2);
  seed = 99;
  // sky
  {
    const [c, x] = mk(W, H);
    const g = x.createLinearGradient(0, 0, 0, FLOOR + 20);
    g.addColorStop(0, '#120c16'); g.addColorStop(0.45, '#2c1a24'); g.addColorStop(0.78, '#7a2e1c'); g.addColorStop(1, '#c4521e');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // moon behind storm
    const mg = x.createRadialGradient(720, 90, 10, 720, 90, 150);
    mg.addColorStop(0, 'rgba(255,220,200,.55)'); mg.addColorStop(0.15, 'rgba(220,120,90,.25)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = mg; x.fillRect(500, 0, 460, 300);
    x.fillStyle = '#d8b9a6'; x.globalAlpha = 0.7; x.beginPath(); x.arc(720, 90, 26, 0, TAU); x.fill(); x.globalAlpha = 1;
    // clouds
    for (let i = 0; i < 520; i++) {
      const cx = srnd() * W, cy = srnd() * 260, r = 30 + srnd() * 90;
      const light = cy > 170 ? 0.08 + srnd() * 0.12 : 0.05 + srnd() * 0.08;
      const cg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      const warm = cy / 300;
      cg.addColorStop(0, `rgba(${90 + warm * 140 | 0},${60 + warm * 40 | 0},${70 - warm * 20 | 0},${light * 1.6})`);
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = cg; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    for (let i = 0; i < 60; i++) {
      const cx = srnd() * W, cy = srnd() * 120, r = 40 + srnd() * 100;
      const cg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      cg.addColorStop(0, 'rgba(10,6,12,.35)'); cg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = cg; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // distant volcanoes glowing through the storm
    for (const [vx, vw, vh] of [[W * 0.22, 260, 120], [W * 0.72, 340, 150]]) {
      const base = FLOOR - 30;
      x.fillStyle = '#1e1218'; x.beginPath(); x.moveTo(vx - vw, base); x.lineTo(vx - 34, base - vh); x.lineTo(vx + 30, base - vh + 4); x.lineTo(vx + vw, base); x.closePath(); x.fill();
      const lg = x.createRadialGradient(vx, base - vh, 2, vx, base - vh, 90); lg.addColorStop(0, 'rgba(255,140,40,.7)'); lg.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = lg; x.fillRect(vx - 90, base - vh - 90, 180, 180);
      x.strokeStyle = 'rgba(255,110,30,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(vx - 10, base - vh + 2); x.quadraticCurveTo(vx - 40, base - vh * 0.5, vx - 70, base); x.stroke();
    }
    BG.sky = c;
  }
  // far gothic skyline (tile 1400)
  {
    const TW = 1400; const [c, x] = mk(TW, H);
    const glow = x.createLinearGradient(0, 180, 0, FLOOR);
    glow.addColorStop(0, 'rgba(0,0,0,0)'); glow.addColorStop(1, 'rgba(255,110,40,.55)');
    x.fillStyle = glow; x.fillRect(0, 180, TW, FLOOR - 180);
    x.fillStyle = '#2a1a1e';
    const base = FLOOR - 40;
    for (let k = -1; k <= 1; k++) {
      seed = 5;
      for (let i = 0; i < 26; i++) {
        const bx = srnd() * TW + k * TW, bw = 30 + srnd() * 70, bh = 60 + srnd() * 140;
        tower(x, bx, base, bw, bh, srnd() < 0.4);
      }
    }
    x.fillRect(0, base - 6, TW, H);
    // fire windows
    seed = 21;
    for (let i = 0; i < 90; i++) {
      const wx = srnd() * TW, wy = base - srnd() * 150;
      x.fillStyle = `rgba(255,${120 + srnd() * 80 | 0},40,${0.3 + srnd() * 0.5})`; x.fillRect(wx, wy, 2, 4);
    }
    BG.far = c; BG.farW = TW;
  }
  // mid ruins (tile 1600)
  {
    const TW = 1600; const [c, x] = mk(TW, H);
    for (let k = -1; k <= 1; k++) {
      seed = 31;
      for (let i = 0; i < 9; i++) {
        const bx = i * 180 + srnd() * 80 + k * TW, bw = 110 + srnd() * 120, bh = 34 + srnd() * 70;
        ruin(x, bx, FLOOR + 6, bw, bh);
      }
    }
    BG.mid = c; BG.midW = TW;
  }
  // floor (tile 800)
  {
    const TW = 800; const [c, x] = mk(TW, H - FLOOR + 10);
    const g = x.createLinearGradient(0, 0, 0, H - FLOOR);
    g.addColorStop(0, '#161618'); g.addColorStop(1, '#0a0a0b');
    x.fillStyle = g; x.fillRect(0, 0, TW, H);
    seed = 41;
    // heaped coal: lumps grow toward the viewer, each with a glassy facet
    for (let i = 0; i < 2600; i++) {
      const yy = Math.pow(srnd(), 0.9) * (H - FLOOR + 12), sz = (2.5 + yy * 0.075) * (0.6 + srnd() * 0.9), cx = srnd() * TW, l = 14 + srnd() * 24 | 0;
      const nv = 5 + (srnd() * 3 | 0), rad = [], a0 = srnd() * TAU;
      for (let k = 0; k < nv; k++) rad.push(sz * (0.65 + srnd() * 0.55));
      const shine = 0.12 + srnd() * 0.3;
      for (const dx of [0, TW, -TW]) {
        x.beginPath(); for (let k = 0; k < nv; k++) { const an = a0 + k / nv * TAU; x.lineTo(cx + dx + Math.cos(an) * rad[k], yy + Math.sin(an) * rad[k] * 0.7); } x.closePath();
        x.fillStyle = `rgb(${l},${l},${l + 4})`; x.fill(); x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 0.8; x.stroke();
        x.fillStyle = `rgba(170,180,200,${shine})`; x.beginPath(); x.moveTo(cx + dx - sz * 0.45, yy - sz * 0.15); x.lineTo(cx + dx - sz * 0.05, yy - sz * 0.5); x.lineTo(cx + dx + sz * 0.2, yy - sz * 0.25); x.closePath(); x.fill();
      }
    }
    // smoldering embers deep in the coal
    for (let i = 0; i < 70; i++) {
      const cx = srnd() * TW, cy = 6 + srnd() * (H - FLOOR - 6), r = 1 + srnd() * 2.2;
      for (const dx of [0, TW, -TW]) {
        const sg = x.createRadialGradient(cx + dx, cy, 0, cx + dx, cy, r * 5); sg.addColorStop(0, 'rgba(255,120,40,.5)'); sg.addColorStop(1, 'rgba(255,40,0,0)');
        x.fillStyle = sg; x.fillRect(cx + dx - r * 5, cy - r * 5, r * 10, r * 10);
        x.fillStyle = '#ffb060'; x.fillRect(cx + dx, cy, r * 0.7, r * 0.7);
      }
    }
    const fade = x.createLinearGradient(0, 0, 0, 30); fade.addColorStop(0, 'rgba(10,16,15,.9)'); fade.addColorStop(1, 'rgba(10,16,15,0)');
    x.fillStyle = fade; x.fillRect(0, 0, TW, 30);
    BG.floor = c; BG.floorW = TW;
    {
      const [c2, x2] = mk(TW, H - FLOOR + 10);
      const g2 = x2.createLinearGradient(0, 0, 0, H - FLOOR); g2.addColorStop(0, '#2c120e'); g2.addColorStop(1, '#120605');
      x2.fillStyle = g2; x2.fillRect(0, 0, TW, H);
      seed = 61;
      for (let i = 0; i < 1500; i++) {
        const yy = Math.pow(srnd(), 0.9) * (H - FLOOR + 12), sz = (3 + yy * 0.08) * (0.6 + srnd() * 0.9), cx = srnd() * TW, l = 22 + srnd() * 22 | 0;
        const nv = 5 + (srnd() * 3 | 0), rad = [], a0 = srnd() * TAU; for (let k = 0; k < nv; k++) rad.push(sz * (0.65 + srnd() * 0.55));
        for (const dx of [0, TW, -TW]) {
          x2.beginPath(); for (let k = 0; k < nv; k++) { const an = a0 + k / nv * TAU; x2.lineTo(cx + dx + Math.cos(an) * rad[k], yy + Math.sin(an) * rad[k] * 0.7); } x2.closePath();
          x2.fillStyle = `rgb(${l + 14},${l * 0.55 | 0},${l * 0.45 | 0})`; x2.fill(); x2.strokeStyle = 'rgba(0,0,0,.6)'; x2.lineWidth = 0.8; x2.stroke();
        }
      }
      // red-hot cracks
      x2.strokeStyle = 'rgba(255,90,20,.55)'; x2.lineWidth = 1.5;
      for (let i = 0; i < 26; i++) { let cx = srnd() * TW, cy = srnd() * (H - FLOOR); x2.beginPath(); x2.moveTo(cx, cy); for (let k = 0; k < 6; k++) { cx += srnd() * 30 - 15; cy += srnd() * 10 - 3; x2.lineTo(cx, cy); } x2.stroke(); }
      // green slime puddles like the painting's ooze
      for (let i = 0; i < 12; i++) {
        const cx = srnd() * TW, cy = 14 + srnd() * (H - FLOOR - 20), r = 14 + srnd() * 26;
        for (const dx of [0, TW, -TW]) {
          const sg = x2.createRadialGradient(cx + dx, cy, 1, cx + dx, cy, r); sg.addColorStop(0, 'rgba(150,255,60,.55)'); sg.addColorStop(0.6, 'rgba(60,160,20,.35)'); sg.addColorStop(1, 'rgba(20,60,0,0)');
          x2.fillStyle = sg; x2.beginPath(); x2.ellipse(cx + dx, cy, r, r * 0.35, 0, 0, TAU); x2.fill();
        }
      }
      const fd = x2.createLinearGradient(0, 0, 0, 30); fd.addColorStop(0, 'rgba(20,4,2,.9)'); fd.addColorStop(1, 'rgba(20,4,2,0)'); x2.fillStyle = fd; x2.fillRect(0, 0, TW, 30);
      BG.ufloor = c2;
    }
  }
  // vignette
  {
    const [c, x] = mk(W, H);
    const g = x.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, H * 1.0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.75)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    BG.vig = c;
  }
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function tower(x, bx, base, bw, bh, spire) {
  x.beginPath(); x.moveTo(bx, base); x.lineTo(bx, base - bh);
  if (spire) { x.lineTo(bx + bw * 0.15, base - bh); x.lineTo(bx + bw / 2, base - bh - bw * 1.6); x.lineTo(bx + bw * 0.85, base - bh); }
  else {
    const n = 3 + (srnd() * 3 | 0);
    for (let i = 0; i < n; i++) { const a = bx + bw * i / n; x.lineTo(a, base - bh - 8); x.lineTo(a + bw / n * 0.5, base - bh - 8); x.lineTo(a + bw / n * 0.5, base - bh); x.lineTo(a + bw / n, base - bh); }
  }
  x.lineTo(bx + bw, base - bh); x.lineTo(bx + bw, base); x.closePath(); x.fill();
}
function ruin(x, bx, base, bw, bh) {
  const g = x.createLinearGradient(0, base - bh, 0, base);
  g.addColorStop(0, '#3e4a46'); g.addColorStop(0.6, '#26302e'); g.addColorStop(1, '#1a2220');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(bx, base);
  const steps = 7; let topY = base - bh;
  x.lineTo(bx, topY + srnd() * 30);
  for (let i = 1; i <= steps; i++) { x.lineTo(bx + bw * i / steps, topY + srnd() * bh * 0.45); }
  x.lineTo(bx + bw, base); x.closePath(); x.fill();
  // brick rows
  x.save(); x.clip();
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1;
  for (let yy = base - bh; yy < base; yy += 12) { x.beginPath(); x.moveTo(bx, yy); x.lineTo(bx + bw, yy); x.stroke(); }
  for (let yy = base - bh, r = 0; yy < base; yy += 12, r++) for (let xx = bx + (r % 2) * 14; xx < bx + bw; xx += 28) { x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx, yy + 12); x.stroke(); }
  // gothic arch windows with firelight
  const nw = bh > 70 ? Math.max(1, bw / 90 | 0) : 0;
  for (let i = 0; i < nw; i++) {
    const wx = bx + bw * (i + 0.5) / nw - 11, wy = base - bh * 0.55;
    const fg = x.createLinearGradient(0, wy, 0, wy + 50); fg.addColorStop(0, '#ff9b3a'); fg.addColorStop(1, '#7a1606');
    x.fillStyle = srnd() < 0.7 ? fg : '#08060a';
    x.beginPath(); x.moveTo(wx, wy + 50); x.lineTo(wx, wy + 14); x.quadraticCurveTo(wx + 11, wy - 8, wx + 22, wy + 14); x.lineTo(wx + 22, wy + 50); x.fill();
  }
  // fire glow at base
  const fg2 = x.createLinearGradient(0, base - 60, 0, base); fg2.addColorStop(0, 'rgba(60,200,150,0)'); fg2.addColorStop(1, 'rgba(60,180,140,.18)');
  x.fillStyle = fg2; x.fillRect(bx, base - 60, bw, 60);
  x.restore();
}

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
// ---------------- entities ----------------
function base(kind, x, z) {
  return { kind, x, z, h: 0, vx: 0, vz: 0, vh: 0, face: 1, hp: 1, maxhp: 1, st: 'idle', t: 0, f: 0, inv: 0, flash: 0, w: 30, ht: 150, combo: 0, comboT: 0, hitList: new Set(), dead: false, remove: false, stun: 0 };
}
function makePlayer() {
  const p = base('player', 160, 90);
  Object.assign(p, { hp: 100, maxhp: 100, lives: 3, pots: 1, w: 42, ht: 195, mount: null, chain: 0, queued: false, landed: false, mountHits: 0, spin: 0, safeX: 160, shield: { out: false, spin: 0, hit: new Set(), x: 0, z: 0, h: 0 } });
  p.h = 400; p.st = 'drop'; p.inv = 120;
  return p;
}
const ETYPES = {
  demon: { hp: 46, spd: 1.5, dmg: 8, range: 84, w: 30, ht: 165, scale: 1.12, wind: 20, cd: 70 },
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
  Object.assign(e, { hp: T.hp, maxhp: T.hp, T, w: T.w, ht: T.ht, cd: 60 + rnd(0, 60), token: false, strafe: rnd(-1, 1), ai: rnd(0, 100), face: x < P.x ? 1 : -1 }, extra);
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
  { at: 380, spawn: [['demon', 'R', 0], ['demon', 'R', 50], ['demon', 'L', 160]] },
  { at: 720, spawn: [['skeleton', 'G', 0], ['skeleton', 'G', 30], ['skeleton', 'G', 70]] },
  { at: 950, thief: ['pot', 'pot', 'pot'], noLock: true },
  { at: 1450, spawn: [['demon', 'R', 0], ['spider', 'R', 30], ['skeleton', 'G', 50], ['spider', 'L', 60], ['skeleton', 'G', 100], ['demon', 'L', 140]] },
  { at: 2250, spawn: [['dragonrider', 'R', 0], ['demon', 'L', 40], ['demon', 'R', 200]] },
  { at: 2600, spawn: [['skeleton', 'G', 0], ['skeleton', 'G', 25], ['skeleton', 'G', 50], ['skeleton', 'G', 90]] },
  { at: 2950, thief: ['meat', 'pot', 'pot'], noLock: true },
  { at: 3400, spawn: [['spider', 'R', 0], ['spider', 'R', 20], ['skeleton', 'G', 30], ['spider', 'L', 40], ['brute', 'R', 100], ['skeleton', 'G', 140], ['demon', 'L', 220]] },
  { at: 4300, spawn: [['brute', 'L', 0], ['demon', 'R', 0], ['demon', 'R', 60], ['spider', 'L', 160], ['demon', 'R', 240]] },
  { at: 4600, spawn: [['skeleton', 'G', 0], ['skeleton', 'G', 20], ['skeleton', 'G', 45], ['skeleton', 'G', 70]] },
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
    let room = 5 - ents.filter(e => isFoe(e) && !e.dead).length;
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
  t.hp -= dmg; t.flash = 10;
  const heavy = o.kd || dmg >= 14, lethal = t.hp <= 0;
  hitstop = Math.max(hitstop, lethal ? 11 : heavy ? 9 : 5);
  cam.shake = Math.max(cam.shake, lethal ? 14 : heavy ? 12 : t.kind === 'player' ? 8 : 4);
  if (t.kind === 'player') { flash = Math.max(flash, 0.3); flashCol = '255,40,20'; }
  sfx(heavy ? 'heavy' : 'hit');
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
  if (o.kd || t.combo >= 4 || t.h > 4) knock(t, dir, (o.kx || 6) * 1.25);
  else { t.st = 'hurt'; t.t = 0; t.stun = o.stun || 22; t.vx = dir * (o.push || 2.5) * 1.6; t.token = false; if (t.kind === 'player') { t.stun = 16; t.inv = 50; } }
}
function knock(t, dir, f) {
  t.st = 'fall'; t.t = 0; t.vx = dir * f; t.vh = 6 + f * 0.4; t.h = Math.max(t.h, 1); t.combo = 0; t.token = false;
  if (t.kind === 'player') { t.chain = 0; t.mount = null; t.w = 38; }
}
const SCORE = { demon: 100, skeleton: 60, spider: 80, brute: 250, rime: 220, colossus: 5000, matriarch: 8000 };
function killed(t) {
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
    if (t.inv > 0 || t.st === 'down' || t.st === 'getup' || t.st === 'drop' || (t.st === 'fall' && !o.juggle) || t.st === 'intro' || t.st === 'rise') continue;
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
  a1: { len: 24, act: [9, 14], dmg: 11, reach: [0, 148], h: [10, 140], push: 4 },
  a2: { len: 20, act: [6, 11], dmg: 10, reach: [-10, 128], h: [30, 190], push: 3 },
  a3: { len: 28, act: [8, 15], dmg: 16, reach: [0, 132], h: [40, 240], kd: true, elec: true, kx: 8 },
  run: { len: 26, act: [3, 16], dmg: 14, reach: [0, 125], h: [20, 185], kd: true, kx: 9 },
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
    else damage(t, (s.ret ? 8 : 11) * (s.pw ? 2.5 : 1), dir, { push: 4, stun: 16, saw: true, kd: s.pw });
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
    if (inp.mag && p.pots > 0) { startMagic(p); return; }
    if (inp.jmp) {
      const d = p.power > 0 ? null : ents.find(e => e.kind === 'dragon' && !e.rider && Math.abs(e.x - p.x) < 90 && Math.abs(e.z - p.z) < 26 && !e.leaving);
      if (d) { mountDragon(p, d); return; }
      p.st = 'jump'; p.t = 0; p.vh = p.power > 0 ? 11.5 : 10; p.h = 0.1;
      p.jvx = mx ? sgn(mx) * Math.max(Math.abs(p.vx), 4.3) : 0; p.jvz = p.vz; p.jatk = false; sfx('swing', 0.6); return;
    }
    if (inp.shd && !p.shield.out) { p.st = 'throw'; p.f = 0; p.vx = p.vz = 0; return; }
    if (inp.atk) {
      if (p.st === 'run') { startAtk(p, 'run'); p.vx = p.face * 6.5; return; }
      const next = p.chain === 1 ? 'a2' : p.chain === 2 ? 'a3' : 'a1';
      startAtk(p, next); return;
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
    if (p.atk === 'run') { p.vx *= 0.93; }
    else p.vx *= 0.75; p.vz *= 0.6;
    if (p.atk === 'a1' && p.f === A.act[0]) { p.vx = p.face * 4; cam.shake = Math.max(cam.shake, 3); }
    if (p.atk === 'a1' && p.f === 6) sfx('step', 0.7);
    if (p.f === A.act[0]) sfx(p.atk === 'a3' ? 'zap' : 'swing');
    if (p.f >= A.act[0] && p.f <= A.act[1]) {
      const k = p.pscale, pw = p.power > 0;
      const n = hitBox(p, p.x + p.face * A.reach[0] * k, p.x + p.face * A.reach[1] * k, pw ? 34 : 22, A.h[0] * k, A.h[1] * k, A.dmg * (pw ? 2.5 : 1), { kd: A.kd || pw, elec: A.elec || pw, kx: pw ? 10 : A.kx, push: A.push, dir: p.face, blade: true });
      if (n) p.connected = true;
      if (p.atk === 'a3' && p.f % 2 === 0) for (let i = 0; i < 3; i++) parts.push({ type: 'elec', x: p.x + p.face * rnd(40, 110), z: p.z, h: rnd(90, 220), vx: rnd(-3, 3), vz: 0, vh: rnd(-3, 3), life: 10, max: 12, size: 2 });
    }
    if (p.f >= A.len) {
      p.lastAtkT = p.t;
      if (p.connected && p.atk === 'a1') p.chain = 1; else if (p.connected && p.atk === 'a2') p.chain = 2; else p.chain = 0;
      if (p.atk === 'a3' || p.atk === 'run') p.chain = 0;
      p.st = 'idle';
      if (p.queued) { p.queued = false; startAtk(p, p.chain === 1 ? 'a2' : p.chain === 2 ? 'a3' : 'a1'); }
      else if (p.queuedShd && !p.shield.out) { p.st = 'throw'; p.f = 0; }
      p.queuedShd = false;
    } else { if (inp.atk && p.f > 5) p.queued = true; if (inp.shd) p.queuedShd = true; }
  } else if (p.st === 'jump') {
    p.vh -= 0.55; p.h += p.vh;
    p.vx = p.jvx * 0.92 + mx * 0.6; p.vz = p.jvz * 0.9;
    if (inp.shd && !p.shield.out) { throwShield(p); p.airThrow = 12; }
    if (inp.atk && !p.jatk) { p.jatk = true; p.hitList.clear(); sfx('swing'); }
    if (p.airThrow > 0) p.airThrow--;
    if (p.jatk) hitBox(p, p.x + p.face * ATK.jump.reach[0] * p.pscale, p.x + p.face * ATK.jump.reach[1] * p.pscale, 24 * p.pscale, p.h - 50, p.h + 120 * p.pscale, ATK.jump.dmg * (p.power > 0 ? 2.5 : 1), { kd: true, kx: 6, dir: p.face, blade: true });
    if (p.h <= 0) { p.h = 0; p.vh = 0; p.st = 'land'; p.t = 0; p.jatk = false; p.airThrow = 0; sfx('step', 0.8); cam.shake = Math.max(cam.shake, 3); }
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
function startAtk(p, a) { p.st = 'atk'; p.atk = a; p.f = 0; p.connected = false; p.hitList.clear(); p.queued = false; }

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

// ---------------- enemy AI ----------------
function attackersCount() { return ents.filter(e => e.token && !e.dead).length; }
function updateEnemy(e) {
  if (e.guardOff > 0) e.guardOff--;
  e.t++; if (e.flash > 0) e.flash--; if (e.inv > 0) e.inv--;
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
    if (e.h <= 0) { e.h = 0; if (inLava(e.x) && !e.dead) return; if (e.vh < -4) { e.vh = 3; e.vx *= 0.5; } else { e.vh = 0; e.vx = 0; e.st = 'down'; e.t = 0; } }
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
    if (e.t > 26) { e.st = 'walk'; e.cd = T.cd + rnd(0, 40); e.token = false; }
    return;
  }
  if (e.st === 'leap') { e.vh -= 0.55; e.h += e.vh; if (e.h <= 0) { e.h = 0; e.vh = 0; e.st = 'walk'; } return; }
  if (e.st === 'lunge') {
    e.vh -= 0.5; e.h += e.vh;
    hitBox(e, e.x - 20 * e.face, e.x + e.face * 60, 22, 0, 120, T.dmg, { dir: e.face });
    if (e.h <= 0) { e.h = 0; e.vh = 0; e.vx = 0; e.st = 'walk'; e.cd = T.cd + rnd(0, 40); e.token = false; }
    return;
  }
  // walk / approach
  e.st = 'walk';
  const side = e.x < tgt.x ? -1 : 1;
  const bonus = tgt.kind === 'dragon' ? 60 : 0;
  const ideal = T.range * 0.8 + bonus;
  let gx = tgt.x + side * ideal, gz = tgt.z + e.strafe * 6;
  const canAtk = e.token || attackersCount() < 2;
  if (!canAtk || pDown) { gx = tgt.x + side * (190 + (e.ai % 60)); gz = clamp(tgt.z + Math.sin(e.t * 0.02 + e.ai) * 50, 0, DEPTH); }
  const dx = gx - e.x, dz = gz - e.z;
  const s = T.spd * (pDown ? 0.6 : 1);
  e.vx = Math.abs(dx) > 6 ? sgn(dx) * s : 0;
  e.vz = Math.abs(dz) > 4 ? sgn(dz) * s * 0.7 : 0;
  e.face = tgt.x > e.x ? 1 : -1;
  if (e.cd > 0) e.cd--;
  const adx = Math.abs(tgt.x - e.x), adz = Math.abs(tgt.z - e.z);
  if (canAtk && !pDown && e.cd <= 0 && adx < T.range + 12 + bonus && adx > 12 && adz < 14) {
    e.token = true; e.st = 'wind'; e.t = 0; e.vx = e.vz = 0;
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
        if (adx < 170 && Math.abs(dz) < 40) { b.st = Math.random() < 0.55 ? 'slamW' : 'swipeW'; b.t = 0; b.vx = b.vz = 0; }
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
      if (P.mount && P.mount === tgt) {}
    }
    if (b.t > 40) { b.st = 'walk'; b.cd = T.cd; } return;
  }
  if (b.st === 'swipeW') { if (b.t >= 24) { b.st = 'swipe'; b.t = 0; b.hitList.clear(); sfx('swing', 1); } return; }
  if (b.st === 'swipe') {
    if (b.t >= 3 && b.t <= 10) hitBox(b, b.x, b.x + b.face * 210, 40, 0, 260, T.dmg, { kd: true, kx: 9, dir: b.face });
    if (b.t > 34) { b.st = 'walk'; b.cd = T.cd; } return;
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

// ============================================================
//  STAGE 2 — THE FROZEN CITADEL
// ============================================================
const isBoss = e => e.kind === 'colossus' || e.kind === 'matriarch';
let icicleT = 260;
function startStage(n, carry) {
  const keep = carry && P ? { lives: P.lives, pots: P.pots } : null;
  stage = n; WAVES = n === 2 ? WAVES2 : WAVES1;
  if (n === 2 && !BG2.sky) buildBG2();
  ents = []; parts = []; pickups = []; decals = []; texts = []; screenBlood = []; hazards = [];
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
  if (o.kd || o.magic || o.fire) {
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
      if (adx < 240 && Math.abs(dz) < 44) { b.st = 'biteW'; b.t = 0; }
      else if (adx > 430 || Math.random() < 0.4) { b.st = 'leapW'; b.t = 0; b.mark = { x: clamp(tgt.x, cam.x + 150, cam.x + W - 150), z: clamp(tgt.z, 20, DEPTH - 20) }; sfx('screech', 0.7); }
      else { b.st = 'volleyW'; b.t = 0; b.lane = tgt.z; sfx('zap', 0.6); }
      b.vx = b.vz = 0;
    }
    return;
  }
  if (b.st === 'biteW') { b.tele = true; b.vx = 0; b.vz = 0; if (b.t >= 28) { b.st = 'bite'; b.t = 0; b.hitList.clear(); b.vx = b.face * 7; sfx('screech', 0.9); } return; }
  if (b.st === 'bite') { b.vx *= 0.85; if (b.t >= 2 && b.t <= 10) hitBox(b, b.x, b.x + b.face * 210, 40, 0, 170, T.dmg, { kd: true, kx: 8, dir: b.face }); if (b.t > 34) { b.st = 'walk'; b.cd = T.cd; } return; }
  if (b.st === 'volleyW') { b.tele = true; b.vx = b.vz = 0; if (b.t >= 52) { b.st = 'volley'; b.t = 0; } return; }
  if (b.st === 'volley') {
    if (b.t % 14 === 0 && b.t <= 28) { hazards.push({ kind: 'shard', x: b.x + b.face * 120, z: b.lane, h: 34, vx: b.face * 9.5, t: 0 }); sfx('swing', 1); sfx('zap', 0.4); }
    if (b.t > 56) { b.st = 'walk'; b.cd = T.cd; b.lane = null; }
    return;
  }
  if (b.st === 'leapW') { b.tele = true; b.vx = b.vz = 0; if (b.t >= 36) { b.st = 'leap'; b.t = 0; b.lx = b.x; b.lz = b.z; } return; }
  if (b.st === 'leap') {
    const k = Math.min(1, b.t / 40); b.x = lerp(b.lx, b.mark.x, k); b.z = lerp(b.lz, b.mark.z, k); b.h = Math.sin(k * Math.PI) * 260; b.vx = b.vz = 0;
    if (b.mark.x !== b.lx) b.face = sgn(b.mark.x - b.lx);
    if (k >= 1) {
      b.h = 0; b.st = 'recover'; b.t = 0; sfx('boom', 1.2); cam.shake = 28; ring(b.x, b.z, 240, '170,230,255');
      if (!P.dead && P.inv <= 0 && Math.abs(P.x - b.x) < 150 && Math.abs(P.z - b.z) < 46 && P.h < 40 && !['down', 'getup', 'drop', 'fall'].includes(P.st)) damage(P.mount ? P.mount : P, T.dmg + 4, sgn(P.x - b.x) || 1, { kd: true, kx: 9 });
      for (const e of ents) if (isFoe(e) && e !== b && !e.dead && Math.abs(e.x - b.x) < 150 && Math.abs(e.z - b.z) < 46) damage(e, 30, sgn(e.x - b.x) || 1, { kd: true });
      for (let i = 0; i < 30; i++) parts.push({ type: 'glitter', x: b.x + rnd(-120, 120), z: b.z + rnd(-20, 20), h: 0, vx: rnd(-4, 4), vz: rnd(-1, 1), vh: rnd(3, 9), life: 60, max: 60, size: rnd(2, 4) });
      b.mark = null;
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
  for (const h of hazards) if (h.kind === 'icicle') {
    const k = Math.min(1, h.t / h.warn), x = SX(h.x), y = SY(h.z, 0);
    ctx.fillStyle = 'rgba(10,20,40,' + (0.25 + k * 0.4) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 14 + k * 26, 5 + k * 8, 0, 0, TAU); ctx.fill();
    if (h.t > h.warn - 26 && frame % 6 < 3) { ctx.strokeStyle = 'rgba(255,80,60,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 42, 14, 0, 0, TAU); ctx.stroke(); }
  }
  if (boss && boss.kind === 'matriarch' && !boss.dead) {
    if ((boss.st === 'volleyW' || boss.st === 'volley') && boss.lane != null) {
      const y = SY(boss.lane, 0), a = 0.3 + 0.4 * Math.abs(Math.sin(frame * 0.3));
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
  if (stateT > 230) T_('combo', 'J / Z: SWORD \u2014 TAP 3 TIMES FOR A COMBO  \u00b7  DOUBLE-TAP \u2192 TO RUN', 'SWORD \u00d73 FOR A COMBO  \u00b7  PUSH THE STICK HARD TO RUN');
  if (activeWave && !activeWave.boss) T_('shield', 'U / V: THROW THE SAW-SHIELD \u2014 IT CUTS BOTH WAYS AND FLIES BACK', 'SHIELD: THROW THE SAW \u2014 IT CUTS BOTH WAYS AND FLIES BACK');
  if (ents.some(e => e.kind === 'thief' && e.x < cam.x + W - 20)) T_('thief', 'HIT THE SACK THIEF TO SHAKE LOOSE POWER POTS AND MEAT');
  if (P.pots >= 2 || (P.pots > 0 && P.hp < 55 && activeWave)) T_('power', 'L / C: UNLEASH POWER \u2014 MORE POTS = BIGGER STORM', 'POWER: UNLEASH THE STORM \u2014 MORE POTS = BIGGER BLAST');
  if (ents.some(e => e.kind === 'dragon' && !e.rider && e.x > cam.x && e.x < cam.x + W)) T_('dragon', 'A FREE DRAGON! PRESS JUMP BESIDE IT TO RIDE \u2014 SWORD BREATHES FIRE', 'A FREE DRAGON! TAP JUMP BESIDE IT TO RIDE \u2014 SWORD BREATHES FIRE');
  if (boss && boss.kind === 'colossus' && boss.st === 'walk') T_('boss1', 'THE COLOSSUS: WATCH FOR THE  !  \u2014 STEP AWAY, THEN PUNISH AFTER IT SLAMS');
  if (stage === 2 && ents.some(e => e.kind === 'rime' && !e.dead && e.x < cam.x + W)) T_('rime', 'SHIELD KNIGHTS BLOCK LIGHT HITS FROM THE FRONT \u2014 USE THE 3RD COMBO HIT, RUN/JUMP ATTACKS OR HIT THEIR BACK');
  if (stage === 2 && hazards.some(h => h.kind === 'icicle')) T_('icicle', 'ICICLES! GET OUT OF THE SHADOWS ON THE GROUND \u2014 THEY HURT FOES TOO');
  if (boss && boss.kind === 'matriarch' && boss.st === 'walk') T_('boss2', 'GLOWING LINE = ICE VOLLEY: STEP OFF IT  \u00b7  RED RING = SHE LANDS THERE  \u00b7  HIT HER WHILE SHE IS DAZED');
}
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
  if (state === 'stageclear') { if (stateT > 90 && (inp.start || inp.atk || inp.jmp)) { if (!BG2.sky) buildBG2(); state = 'card'; stateT = 0; playTrack('stage2'); } return; }
  if (state === 'card') { if (stateT > 210 || (stateT > 40 && (inp.start || inp.atk || inp.jmp))) { state = 'play'; stateT = 0; startStage(2, true); } return; }
  if (state === 'victory' || state === 'clear') { if (stateT > 150 && (inp.start || inp.atk || inp.jmp)) { state = 'title'; stateT = 0; stage = 1; titleMusicOn = true; playTrack('title'); } return; }
  if (state !== 'play' || window.__freeze) return;
  if (slowmo > 0) { slowmo--; if (slowmo % 3 !== 0) { updateParts(); return; } }
  if (fadeTo) { fadeT++; if (fadeT === 32) doSwitch(fadeTo); if (fadeT >= 64) fadeTo = null; updateParts(); return; }
  if (hitstop > 0) { hitstop--; return; }
  updatePlayer(P);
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

// ============================================================
//  RENDERING
// ============================================================
let shx = 0, shy = 0;
const SX = x => x - cam.x + shx;
const SY = (z, h) => FLOOR + z - h + shy;

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(K, 0, 0, K, OX, OY);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (state === 'title') drawTitle();
  else if (state === 'intro') drawIntro();
  else if (state === 'card') drawCard();
  else if (state === 'play' || state === 'pause' || state === 'over' || state === 'clear' || state === 'stageclear' || state === 'victory') {
    drawWorld();
    if (!window.__cine) drawHUD();
    if (state === 'pause') drawPause();
    if (state === 'over') drawOver();
    if (state === 'clear' || state === 'stageclear') drawClear();
    if (state === 'victory') drawVictory();
  }
  ctx.restore();
  if (usingTouch && (state === 'play')) drawTouch();
}

// stormy volcanic sea: one image stretched across the whole stage, drifting slowly
const SEA_PAR = 0.08;
const VOLC = [[0.312, 0.245, 1], [0.70, 0.215, 1], [0.548, 0.39, 0.6], [0.70, 0.455, 0.45], [0.86, 0.47, 0.45], [0.035, 0.405, 0.35], [0.22, 0.47, 0.3]];
function drawSea() {
  const img = IMG.sea;
  const dw = W + (LEVEL_END - W) * SEA_PAR + 60, dh = FLOOR + 200;
  const x = -cam.x * SEA_PAR - 30 + shx * SEA_PAR, y = -18 + shy * 0.1;
  if (img) ctx.drawImage(img, x, y, dw, dh); else { drawProcSky(); return; }
  // volcano glow flicker
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [u, v, s] of VOLC) {
    const vx = x + u * dw, vy = y + v * dh; if (vx < -100 || vx > W + 100) continue;
    const f = 0.55 + Math.sin(frame * 0.09 + u * 20) * 0.2 + Math.sin(frame * 0.23 + v * 9) * 0.1;
    const g = ctx.createRadialGradient(vx, vy, 2, vx, vy, 70 * s); g.addColorStop(0, `rgba(255,150,50,${0.35 * f})`); g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g; ctx.fillRect(vx - 70 * s, vy - 70 * s, 140 * s, 140 * s);
  }
  ctx.restore();
  // horizon haze where the sea meets the seawall
  const hz = ctx.createLinearGradient(0, FLOOR - 120, 0, FLOOR); hz.addColorStop(0, 'rgba(20,40,38,0)'); hz.addColorStop(1, 'rgba(20,40,38,.55)');
  ctx.fillStyle = hz; ctx.fillRect(0, FLOOR - 120, W, 120);
}
let walrus = null, walrusT = 480, wSpray = [];
let archer = null, archerDone = false, arrows = [], wCorpse = null;
function archerPos() { return [archer.sx - (cam.x - archer.camAt) * 0.4 + shx * 0.4, FLOOR - 34 + shy * 0.4]; }
function fireArrow(lethal) {
  const w = walrus; if (!w) return;
  const [ax, ay] = archerPos(), hx = ax + archer.face * 14, hy = ay - 78;
  const sp = 15, d = Math.hypot(w.x - hx, w.y - hy), T = d / sp;
  let tx = w.x + w.vx * T, ty = w.y;
  if (!lethal) { tx -= w.dir * 95; ty -= 55; }
  const a = Math.atan2(ty - hy, tx - hx);
  arrows.push({ x: hx, y: hy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.05 * T / 2, lethal, life: 150 });
  sfx('bow', 1);
}
function updateArcher() {
  if (!archer) return;
  const A = archer; A.t++;
  const w = walrus;
  if (w && !w.dead) A.aim = Math.atan2(w.y - (FLOOR - 112), w.x - archerPos()[0]);
  if (A.t === 70 && w && !w.dead) fireArrow(false);
  if (A.t === 160 && w && !w.dead) fireArrow(true);
  if (A.t > 160 && (!walrus || walrus.dead) && !A.cheer) A.cheer = A.t;
  if (A.t > 360 || (A.t > 170 && walrus && !walrus.dead && (walrus.x < -150 || walrus.x > W + 150))) { A.fade = (A.fade || 0) + 1; if (A.fade > 50) archer = null; }
}
function updateArrows() {
  for (const a of arrows) {
    a.life--;
    const w = walrus;
    if (a.lethal && w && !w.dead) { // the killing shot finds its mark
      const d = Math.hypot(w.x - a.x, w.y - a.y), sp = Math.hypot(a.vx, a.vy);
      a.vx = lerp(a.vx, (w.x - a.x) / d * sp, 0.12); a.vy = lerp(a.vy, (w.y - a.y) / d * sp, 0.12);
      if (d < 34 * w.sc) { a.life = 0; killWalrus(w, a); continue; }
    } else a.vy += 0.05;
    a.x += a.vx; a.y += a.vy;
    if (!a.lethal && w && !w.dead && !a.passed && Math.hypot(w.x - a.x, w.y - a.y) < 120) { a.passed = true; w.dodge = 34; w.vx *= 1.25; sfx('squeal', 0.4); }
  }
  arrows = arrows.filter(a => a.life > 0 && a.x > -200 && a.x < W + 200 && a.y > -200);
}
function killWalrus(w, a) {
  w.dead = true; w.arrow = true; w.vy = -3; w.rot = 0; w.vx *= 0.6;
  sfx('squeal', 1); sfx('hit', 0.8);
  for (let i = 0; i < 40; i++) { const an = rnd(0, TAU), sp = rnd(1, 6); wSpray.push({ x: w.x, y: w.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 1, g: 0.18, life: rnd(30, 60), max: 60, r: rnd(2, 5) * w.sc, grow: 1, kind: i % 4 ? 'drop' : 'mist' }); }
}
function updateCorpse() {
  const c = wCorpse; if (!c) return;
  c.t++;
  if (c.x < cam.x - 600) { wCorpse = null; return; }
  const k = Math.min(1, c.t / 2400);
  if (k > 0.25 && k < 0.95 && c.t % 14 === 0) parts.push({ type: 'stink', x: c.x + rnd(-50, 50), z: c.z, h: rnd(10, 40), vx: rnd(-0.3, 0.3), vz: 0, vh: rnd(0.4, 0.9), life: 90, max: 90, size: rnd(10, 18) });
}
function drawCorpse() {
  const c = wCorpse; if (!c) return;
  const x = SX(c.x), y = SY(c.z, 0), k = Math.min(1, c.t / 2400);
  if (x < -200 || x > W + 200) return;
  const bloat = 1 + Math.sin(Math.min(1, c.t / 700) * Math.PI) * 0.18, deflate = 1 - Math.max(0, k - 0.4) * 0.6;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 90 * c.sc, 14 * c.sc, 0, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(x, y - 24 * c.sc * deflate); ctx.scale(c.dir * c.sc * bloat, c.sc * bloat * deflate); ctx.rotate(Math.PI - 0.08);
  ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.55) * 2.2);
  walrusShape(0, 0.25, true, k);
  drawArrowShaft(-8, -14, -0.7, 1);
  // putrid green tint creeping in
  if (k > 0.1) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(${255 - k * 130 | 0},${255 - k * 60 | 0},${255 - k * 160 | 0},1)`; ctx.beginPath(); ctx.ellipse(-4, 0, 70, 38, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = 1;
  // bones show through as it rots away
  if (k > 0.4) {
    const ba = Math.min(1, (k - 0.4) * 2.5); ctx.globalAlpha = ba;
    ctx.strokeStyle = '#d8ccb0'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-58, 0); ctx.quadraticCurveTo(-10, -16, 30, -6); ctx.stroke();
    for (let i = 0; i < 7; i++) { const rx = -44 + i * 11; ctx.beginPath(); ctx.moveTo(rx, -10 + Math.abs(i - 3)); ctx.quadraticCurveTo(rx + 6, 10, rx + 2, 22); ctx.stroke(); }
    ctx.fillStyle = '#d8ccb0'; ctx.beginPath(); ctx.ellipse(46, -8, 16, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#140c08'; ctx.beginPath(); ctx.arc(50, -12, 3.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#efe6d0'; for (const tx of [49, 57]) { ctx.beginPath(); ctx.moveTo(tx - 3, 2); ctx.lineTo(tx + 1, 40); ctx.lineTo(tx + 4, 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // flies buzzing
  if (k > 0.15) { ctx.fillStyle = '#0a0a0a'; for (let i = 0; i < 9; i++) { const an = frame * (0.11 + i * 0.013) + i * 2.1; ctx.fillRect(x + Math.cos(an) * (30 + i * 6) + Math.sin(frame * 0.7 + i) * 3, y - 40 - Math.sin(an * 1.3) * 22, 2.5, 2.5); } }
}
function drawArcher() {
  if (!archer) return;
  const A = archer; const [x, y] = archerPos();
  if (x < -120 || x > W + 120) return;
  const t = A.t, f = A.face;
  const drawK = A.cheer ? 0 : (t > 40 && t < 70) ? (t - 40) / 30 : (t > 115 && t < 160) ? (t - 115) / 45 : 0;
  ctx.save(); ctx.globalAlpha = A.fade ? Math.max(0, 1 - A.fade / 50) : 1;
  // rubble heap behind the seawall
  ctx.fillStyle = '#1c2422'; ctx.beginPath(); ctx.moveTo(x - 60, y + 40); ctx.lineTo(x - 40, y + 4); ctx.lineTo(x - 12, y - 2); ctx.lineTo(x + 18, y + 2); ctx.lineTo(x + 46, y + 8); ctx.lineTo(x + 64, y + 40); ctx.fill();
  ctx.translate(x, y); const sc = 0.8; ctx.scale(f * sc, sc);
  const hop = A.cheer ? -Math.abs(Math.sin((t - A.cheer) * 0.18)) * 12 : 0; ctx.translate(0, hop);
  const skin = '#8a5a3a', dark = '#120a06';
  // fur cloak
  ctx.fillStyle = '#3a2a1c'; ctx.beginPath(); ctx.moveTo(-8, -96); ctx.quadraticCurveTo(-30, -60, -26 + Math.sin(frame * 0.08) * 4, -26); ctx.lineTo(-14, -30); ctx.lineTo(-6, -24); ctx.lineTo(0, -60); ctx.fill();
  // legs with fur boots
  seg(-4, -44, -12, -4, 7, 6, skin, dark); seg(6, -44, 14, -4, 7, 6, skin, dark);
  ctx.fillStyle = '#4a3624'; rr(ctx, -20, -14, 14, 14, 4); ctx.fill(); rr(ctx, 6, -14, 14, 14, 4); ctx.fill();
  // fur loincloth and belt
  ctx.fillStyle = '#5a4028'; ctx.beginPath(); ctx.moveTo(-12, -50); ctx.lineTo(14, -50); ctx.lineTo(12, -32); ctx.lineTo(4, -36); ctx.lineTo(-2, -30); ctx.lineTo(-10, -34); ctx.fill();
  ctx.fillStyle = dark; ctx.fillRect(-12, -54, 26, 5);
  // muscled torso with bone straps & war paint
  ctx.beginPath(); ctx.moveTo(-12, -52); ctx.lineTo(-16, -84); ctx.lineTo(-10, -98); ctx.lineTo(14, -98); ctx.lineTo(18, -84); ctx.lineTo(14, -52); ctx.closePath();
  const tg = ctx.createLinearGradient(-16, 0, 18, 0); tg.addColorStop(0, '#5a3820'); tg.addColorStop(0.5, '#9a6a44'); tg.addColorStop(1, '#4a2e1a'); ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-12, -94); ctx.lineTo(14, -60); ctx.stroke();
  ctx.strokeStyle = 'rgba(170,20,10,.85)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-8, -82 + i * 7); ctx.lineTo(10, -80 + i * 7); ctx.stroke(); }
  // head: braids, war paint, horned iron helm
  ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.moveTo(-6, -108); ctx.quadraticCurveTo(-16, -94, -12, -76); ctx.lineTo(-8, -76); ctx.quadraticCurveTo(-10, -94, -2, -104); ctx.fill();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(2, -108, 9, 11, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = 'rgba(170,20,10,.9)'; ctx.fillRect(2, -110, 9, 3);
  ctx.fillStyle = '#3a3a3e'; ctx.beginPath(); ctx.ellipse(2, -116, 11, 7, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#d8ccb0'; ctx.beginPath(); ctx.moveTo(-8, -118); ctx.quadraticCurveTo(-22, -122, -20, -138); ctx.quadraticCurveTo(-14, -124, -4, -121); ctx.fill(); ctx.beginPath(); ctx.moveTo(12, -118); ctx.quadraticCurveTo(26, -122, 24, -138); ctx.quadraticCurveTo(18, -124, 8, -121); ctx.fill();
  // arms + recurve bow aimed at the walrus
  const aim = A.cheer ? -1.45 : (A.aim !== undefined ? (f > 0 ? A.aim : Math.PI - A.aim) : -0.5);
  const sh = [6, -92], hand = [sh[0] + Math.cos(aim) * 34, sh[1] + Math.sin(aim) * 34];
  seg(sh[0], sh[1], hand[0], hand[1], 5.5, 4.5, skin, dark);
  const pull = 8 + drawK * 22, nock = [hand[0] - Math.cos(aim) * pull, hand[1] - Math.sin(aim) * pull];
  seg(-4, -92, nock[0], nock[1], 5, 4.5, skin, dark);
  ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(aim);
  ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-4, -34); ctx.quadraticCurveTo(10, -26, 2, -10); ctx.quadraticCurveTo(6, 0, 2, 10); ctx.quadraticCurveTo(10, 26, -4, 34); ctx.stroke();
  ctx.strokeStyle = '#d8d0c0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-4, -34); ctx.lineTo(-pull, 0); ctx.lineTo(-4, 34); ctx.stroke();
  if (drawK > 0) drawArrowShaft(-pull + 30, 0, 0, 0.9);
  ctx.restore();
  // quiver
  ctx.fillStyle = '#4a2e1a'; ctx.save(); ctx.translate(-10, -86); ctx.rotate(-0.4); ctx.fillRect(-4, -14, 9, 30); ctx.fillStyle = '#c8c0b0'; ctx.fillRect(-3, -20, 2, 6); ctx.fillRect(1, -21, 2, 7); ctx.restore();
  ctx.restore();
}
function updateWalrus() {
  for (const q of wSpray) { q.x += q.vx; q.y += q.vy; q.vy += q.g; q.vx *= 0.985; q.life--; q.r *= q.grow; }
  wSpray = wSpray.filter(q => q.life > 0);
  updateArcher(); updateArrows(); updateCorpse();
  if (walrus && walrus.dead) {
    const w = walrus; w.t++; w.vy += 0.22; w.y += w.vy; w.x += w.vx; w.rot += 0.07 * w.dir;
    if (w.t % 2 === 0) wSpray.push({ x: w.x, y: w.y, vx: rnd(-2, 2), vy: rnd(-3, -1), g: 0.15, life: 40, max: 40, r: rnd(2, 4) * w.sc, grow: 1, kind: 'drop' });
    if (w.y >= FLOOR + 6) {
      wCorpse = { x: cam.x + w.x, z: 8, dir: w.dir, sc: w.sc, t: 0 };
      decals.push({ x: cam.x + w.x, z: 12, r: 10, grow: 70 * w.sc, life: 99999, seed: 3 });
      for (let i = 0; i < 30; i++) parts.push({ type: 'gore', x: cam.x + w.x, z: 10, h: 20, vx: rnd(-5, 5), vz: rnd(-1, 1), vh: rnd(2, 8), life: 50, max: 50, size: rnd(2, 5) });
      sfx('boom', 0.8); sfx('hit', 0.7); cam.shake = 12; walrus = null; walrusT = 2400 + Math.random() * 1200;
    }
  } else if (walrus) {
    const w = walrus; w.t++; w.x += w.vx; if (w.dodge) w.dodge *= 0.97;
    // jet of blood blasting out behind it
    const bob = Math.sin(w.t * 0.045) * 14, tx = w.x - w.dir * 84 * w.sc, ty = w.y + bob + 8 * w.sc;
    for (let i = 0; i < 5; i++) wSpray.push({ x: tx, y: ty + rnd(-4, 4) * w.sc, vx: -w.dir * rnd(4, 9) * w.sc + w.vx * 0.3, vy: rnd(-1.2, 1.2), g: 0.06, life: rnd(26, 46), max: 46, r: rnd(2, 4.5) * w.sc, grow: 1.012, kind: Math.random() < 0.3 ? 'mist' : 'drop' });
    if (w.t % 3 === 0) wSpray.push({ x: w.x + w.dir * 50 * w.sc, y: w.y + bob + 40 * w.sc, vx: w.vx * 0.5, vy: 1, g: 0.18, life: 60, max: 60, r: 2.2 * w.sc, grow: 1, kind: 'drop' });
    if ((w.vx > 0 && w.x > W + 220) || (w.vx < 0 && w.x < -220)) { walrus = null; walrusT = 900 + Math.random() * 1500; }
  } else if (--walrusT <= 0) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    walrus = { x: dir > 0 ? -200 : W + 200, y: rnd(60, 180), vx: dir * rnd(1.6, 2.6), dir, sc: rnd(0.85, 1.2), t: 0 };
    if (!archerDone) { archerDone = true; walrus.vx = dir * 1.7; walrus.y = rnd(90, 150); archer = { sx: W * 0.8, camAt: cam.x, t: 0, face: dir > 0 ? -1 : 1 }; }
  }
}
function drawWalrus() {
  // spray first so it trails behind the beast
  for (const q of wSpray) {
    const a = q.life / q.max;
    if (q.kind === 'mist') { const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r * 4); g.addColorStop(0, `rgba(150,10,8,${a * 0.35})`); g.addColorStop(1, 'rgba(90,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(q.x - q.r * 4, q.y - q.r * 4, q.r * 8, q.r * 8); }
    else { ctx.fillStyle = `rgba(${130 + (q.r * 10 | 0) % 60},6,4,${a})`; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r * 1.3, q.r, Math.atan2(q.vy, q.vx), 0, TAU); ctx.fill(); }
  }
  const w = walrus;
  if (w) {
    ctx.save(); ctx.translate(w.x, w.y + (w.dead ? 0 : Math.sin(w.t * 0.045) * 14) - (w.dodge || 0)); ctx.scale(w.dir * w.sc, w.sc); ctx.rotate(w.dead ? w.rot : Math.sin(w.t * 0.045 + 1) * 0.07 + 0.06);
    walrusShape(w.t, w.dead ? Math.sin(w.t * 0.9) * 0.4 : Math.sin(w.t * 0.3), w.dead, 0);
    if (w.arrow) drawArrowShaft(-8, -14, -0.7, 1);
    ctx.restore();
  }
  for (const a of arrows) { ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(Math.atan2(a.vy, a.vx)); drawArrowShaft(0, 0, 0, 1.1); ctx.restore(); }
}
function drawArrowShaft(x, y, ang, sc) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
  ctx.strokeStyle = '#3a2614'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(8, 0); ctx.stroke();
  ctx.fillStyle = '#8a8a90'; ctx.beginPath(); ctx.moveTo(8, -3.5); ctx.lineTo(18, 0); ctx.lineTo(8, 3.5); ctx.fill();
  ctx.fillStyle = '#c8c0b0'; ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(-30, -5); ctx.lineTo(-26, 0); ctx.lineTo(-30, 5); ctx.fill();
  ctx.restore();
}
function walrusShape(t, flap, dead, rotK) {
  const ol = '#0a0504';
  if (!dead) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const jg = ctx.createRadialGradient(-84, 8, 2, -84, 8, 30); jg.addColorStop(0, 'rgba(255,60,40,.7)'); jg.addColorStop(1, 'rgba(150,0,0,0)'); ctx.fillStyle = jg; ctx.fillRect(-120, -26, 70, 70);
    ctx.restore();
  }
  // far torn flipper-wing
  const wing = (x, y, rot, col, len) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-24, -len * 0.6, -8, -len);
    ctx.lineTo(-2, -len * 0.82); ctx.lineTo(4, -len * 0.9); ctx.lineTo(8, -len * 0.7); ctx.lineTo(14, -len * 0.74); ctx.quadraticCurveTo(18, -len * 0.4, 20, -4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ol; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#d8ccb0'; for (const [cx, cy] of [[-8, -len], [4, -len * 0.9], [14, -len * 0.74]]) { ctx.beginPath(); ctx.moveTo(cx - 2, cy + 2); ctx.lineTo(cx, cy - 8); ctx.lineTo(cx + 2, cy + 2); ctx.fill(); }
    ctx.restore();
  };
  wing(-4, -18, -0.4 - flap * 0.7, '#24160e', 64);
  // body: scarred, dark hide
  const g = ctx.createRadialGradient(-6, -18, 6, 0, 0, 62); g.addColorStop(0, '#6a4630'); g.addColorStop(0.55, '#3a2418'); g.addColorStop(1, '#140a06');
  ctx.beginPath(); ctx.moveTo(-62, 6); ctx.bezierCurveTo(-54, -30, 0, -38, 34, -24); ctx.bezierCurveTo(64, -12, 68, 20, 42, 26); ctx.bezierCurveTo(10, 34, -42, 30, -62, 6); ctx.closePath();
  ctx.fillStyle = g; ctx.fill(); ctx.save(); ctx.globalAlpha = 0.7; ctx.fillStyle = grime(); ctx.fill(); ctx.restore(); ctx.strokeStyle = ol; ctx.lineWidth = 2.5; ctx.stroke();
  // scars with stitches
  ctx.strokeStyle = '#b07068'; ctx.lineWidth = 2;
  for (const [x1, y1, x2, y2] of [[-40, -14, -10, 8], [0, -24, 18, -2], [-24, 14, 6, 20]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.lineWidth = 1.2; for (let i = 1; i < 5; i++) { const u = i / 5, sx = lerp(x1, x2, u), sy = lerp(y1, y2, u); ctx.beginPath(); ctx.moveTo(sx - 3, sy + 3); ctx.lineTo(sx + 3, sy - 3); ctx.stroke(); } ctx.lineWidth = 2;
  }
  // spiked iron back plates
  ctx.fillStyle = '#1c1a1c';
  for (let i = 0; i < 5; i++) { const px = -44 + i * 17, py = -28 + Math.abs(i - 2) * 3; ctx.beginPath(); ctx.moveTo(px - 8, py + 6); ctx.lineTo(px, py - 14 - (i % 2) * 5); ctx.lineTo(px + 8, py + 6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#5a5458'; ctx.lineWidth = 1; ctx.stroke(); }
  // tail flippers
  ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.moveTo(-60, 4); ctx.lineTo(-86, -8 + flap * 6); ctx.lineTo(-78, 6); ctx.lineTo(-88, 18 - flap * 6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = 2; ctx.stroke();
  // head
  const hg = ctx.createRadialGradient(40, -16, 3, 44, -8, 24); hg.addColorStop(0, '#5a3a28'); hg.addColorStop(1, '#1e120a');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(46, -8, 21, 0, TAU); ctx.fill(); ctx.strokeStyle = ol; ctx.stroke();
  // spiked collar
  ctx.fillStyle = '#2a2628'; ctx.beginPath(); ctx.ellipse(28, -4, 7, 24, -0.15, 0, TAU); ctx.fill(); ctx.strokeStyle = '#6a6468'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#9a949a'; for (let i = -2; i <= 2; i++) { const cy = -4 + i * 9; ctx.beginPath(); ctx.moveTo(32, cy - 3); ctx.lineTo(41, cy); ctx.lineTo(32, cy + 3); ctx.fill(); }
  // snarling open mouth with fangs
  ctx.fillStyle = '#3a0404'; ctx.beginPath(); ctx.moveTo(44, 6); ctx.quadraticCurveTo(58, 18 + Math.abs(flap) * 4, 68, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8dcc0'; for (let i = 0; i < 5; i++) { const fx = 47 + i * 4.5; ctx.beginPath(); ctx.moveTo(fx, 6); ctx.lineTo(fx + 1.5, 11); ctx.lineTo(fx + 3, 6); ctx.fill(); }
  // whisker pads & bristles
  ctx.fillStyle = '#6a4a36'; ctx.beginPath(); ctx.arc(58, 0, 9, 0, TAU); ctx.arc(48, 2, 9, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(20,10,6,.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i < 6; i++) { ctx.moveTo(60, -2 + i * 2); ctx.lineTo(76, -8 + i * 4); } ctx.stroke();
  // jagged bloody tusks
  for (const tx of [49, 57]) {
    ctx.beginPath(); ctx.moveTo(tx - 3, 8); ctx.lineTo(tx + 1, 22); ctx.lineTo(tx - 1, 24); ctx.lineTo(tx + 2, 34); ctx.lineTo(tx - 1, 50); ctx.lineTo(tx + 5, 34); ctx.lineTo(tx + 3, 24); ctx.lineTo(tx + 5, 22); ctx.lineTo(tx + 3, 8); ctx.closePath();
    const tg = ctx.createLinearGradient(0, 8, 0, 50); tg.addColorStop(0, '#f0e6d0'); tg.addColorStop(0.55, '#c8b898'); tg.addColorStop(0.75, '#8a1008'); tg.addColorStop(1, '#5a0402');
    ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // angry brow and glowing red eyes
  ctx.fillStyle = '#0e0604'; ctx.beginPath(); ctx.moveTo(36, -26); ctx.lineTo(60, -16); ctx.lineTo(58, -12); ctx.lineTo(36, -20); ctx.fill();
  if (dead) { ctx.strokeStyle = '#d8c8b0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(46, -19); ctx.lineTo(54, -11); ctx.moveTo(54, -19); ctx.lineTo(46, -11); ctx.stroke(); } else {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const eg = ctx.createRadialGradient(50, -15, 0, 50, -15, 14); eg.addColorStop(0, 'rgba(255,60,30,1)'); eg.addColorStop(0.3, 'rgba(255,20,10,.6)'); eg.addColorStop(1, 'rgba(255,0,0,0)');
  ctx.fillStyle = eg; ctx.fillRect(34, -31, 32, 32);
  ctx.fillStyle = '#ffd0b0'; ctx.beginPath(); ctx.ellipse(50, -15, 3.5, 1.6, 0.35, 0, TAU); ctx.fill();
  ctx.restore(); }
  // near torn flipper-wing
  wing(8, -16, -0.2 - flap * 0.9, '#3a2418', 78);
}
// ---- the silver pinball riding the painting: down the stairs, a big bounce, up the coaster, round the loop ----
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function polyAt(pts, u) {
  const L = polyLen(pts) * clamp(u, 0, 1); let acc = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + d >= L) { const k = (L - acc) / (d || 1); return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; } acc += d; }
  return pts[pts.length - 1].slice();
}
const PB_ROUTE = [
  { kind: 'poly', f: 80, hop: 9, pts: [[420, 226], [350, 282], [285, 330], [252, 357]] },           // bounce down the big stair
  { kind: 'poly', f: 55, hop: 7, pts: [[252, 362], [300, 410], [346, 455]] },                        // down the crossing stair
  { kind: 'arc', f: 64, a: [346, 455], b: [800, 470], peak: 205 },                                    // pinball launch over the pyramid
  { kind: 'poly', f: 110, ease: 'in', pts: [[800, 470], [816, 430], [833, 398], [845, 360], [850, 322], [860, 286], [875, 262], [890, 252]] }, // lift hill
  { kind: 'poly', f: 22, ease: 'acc', pts: [[890, 252], [915, 260], [935, 284], [948, 312], [961, 324]] }, // the drop
  { kind: 'loop', f: 42, cx: 1003, cy: 305, rx: 48, ry: 37, a0: 2.62, a1: 2.62 + TAU },            // round the loop
  { kind: 'poly', f: 40, fade: true, pts: [[961, 324], [1010, 343], [1060, 343], [1110, 333], [1170, 328]] },
  { kind: 'wait', f: 70 },
];
let pbT = 0; const pbTrail = [];
function pinballPos() {
  let t = pbT;
  for (const sg of PB_ROUTE) {
    if (t < sg.f) {
      let u = t / sg.f;
      if (sg.ease === 'in') u = u * u * (3 - 2 * u) * 0.25 + u * 0.75;
      if (sg.ease === 'acc') u = u * u;
      if (sg.kind === 'wait') return null;
      if (sg.kind === 'poly') { const q = polyAt(sg.pts, u); if (sg.hop) { const steps = polyLen(sg.pts) / 24; q[1] -= Math.abs(Math.sin(u * steps * Math.PI)) * sg.hop * (1 - u * 0.3); } return { x: q[0], y: q[1], a: sg.fade ? 1 - Math.max(0, (u - 0.7) / 0.3) : 1 }; }
      if (sg.kind === 'arc') { const x = lerp(sg.a[0], sg.b[0], u), base = lerp(sg.a[1], sg.b[1], u); return { x, y: base - Math.sin(u * Math.PI) * (base - sg.peak) * 1.0, a: 1 }; }
      if (sg.kind === 'loop') { const th = lerp(sg.a0, sg.a1, u); return { x: sg.cx + Math.cos(th) * sg.rx, y: sg.cy + Math.sin(th) * sg.ry, a: 1 }; }
    }
    t -= sg.f;
  }
  return null;
}
const PB_TOTAL = PB_ROUTE.reduce((a, s) => a + s.f, 0);
function drawPinball(ox, oy, dw, dh) {
  pbT = (pbT + 1) % PB_TOTAL;
  const p = pinballPos();
  if (!p) { pbTrail.length = 0; return; }
  const sx = ox + p.x / 1344 * dw, sy = oy + p.y / 756 * dh;
  pbTrail.push([sx, sy]); if (pbTrail.length > 10) pbTrail.shift();
  ctx.save();
  // motion streak
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < pbTrail.length; i++) { const k = i / pbTrail.length; ctx.fillStyle = `rgba(230,235,255,${k * 0.25 * p.a})`; ctx.beginPath(); ctx.arc(pbTrail[i][0], pbTrail[i][1], 5 * k + 1, 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = p.a;
  const r = 7.5;
  // chrome ball: sky-dark top, fire reflected underneath, hard specular
  const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.4, r * 0.1, sx, sy, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#dfe3ea'); g.addColorStop(0.55, '#8a9098'); g.addColorStop(0.8, '#3a3e44'); g.addColorStop(1, '#c8784a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = 'rgba(255,140,60,.45)'; ctx.beginPath(); ctx.ellipse(sx, sy + r * 0.5, r * 0.6, r * 0.25, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx - r * 0.35, sy - r * 0.4, r * 0.22, 0, TAU); ctx.fill();
  // glint star
  const tw = Math.max(0, Math.sin(frame * 0.25));
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,255,255,${0.8 * tw * p.a})`; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(sx - r * 0.35 - 7, sy - r * 0.4); ctx.lineTo(sx - r * 0.35 + 7, sy - r * 0.4); ctx.moveTo(sx - r * 0.35, sy - r * 0.4 - 7); ctx.lineTo(sx - r * 0.35, sy - r * 0.4 + 7); ctx.stroke();
  ctx.restore();
}
// underworld backdrop: the hellscape painting stretched across the whole underground stretch
const UGLOW = [[0.14, 0.21], [0.46, 0.18], [0.56, 0.25], [0.83, 0.33], [0.62, 0.46], [0.9, 0.62], [0.33, 0.52]];
function drawUnderBG() {
  const img = IMG.under, par = 0.1;
  const dw = W + (UNDER_END - W) * par + 60, dh = FLOOR + 220;
  const x = -cam.x * par - 30 + shx * par, y = -24 + shy * 0.1;
  if (img) { ctx.drawImage(img, x, y, dw, dh); drawPinball(x, y, dw, dh); } else drawProcCave();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [u, v] of UGLOW) {
    const gx = x + u * dw, gy = y + v * dh; if (gx < -120 || gx > W + 120) continue;
    const f = 0.5 + Math.sin(frame * 0.07 + u * 30) * 0.25;
    const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 90); g.addColorStop(0, `rgba(255,110,30,${0.22 * f})`); g.addColorStop(1, 'rgba(255,40,0,0)');
    ctx.fillStyle = g; ctx.fillRect(gx - 90, gy - 90, 180, 180);
  }
  // falling ash from the burning city above
  ctx.fillStyle = 'rgba(255,160,90,.5)';
  for (let i = 0; i < 40; i++) { const ax = ((i * 151.3 - cam.x * 0.3) % (W + 40) + W + 40) % (W + 40) - 20, ay = (i * 67.1 + frame * (0.6 + (i % 4) * 0.2)) % FLOOR; ctx.fillRect(ax + Math.sin(frame * 0.02 + i) * 8, ay, 2, 2); }
  ctx.restore();
  // heat haze where the painting meets the cavern floor
  const hz = ctx.createLinearGradient(0, FLOOR - 110, 0, FLOOR); hz.addColorStop(0, 'rgba(40,6,2,0)'); hz.addColorStop(1, 'rgba(40,6,2,.7)');
  ctx.fillStyle = hz; ctx.fillRect(0, FLOOR - 110, W, 110);
}
function drawShafts() {
  const near = (x) => Math.abs(P.x - x) < 46 && Math.abs(P.z - SHAFT.z) < 34 && !activeWave && cam.lock === null && !P.mount;
  if (zone === 'surface') {
    const x = SX(SHAFT.x), y = SY(SHAFT.z, 0);
    if (x < -150 || x > W + 150) return;
    // broken mineshaft in the coal, soul-light spilling up
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y - 30, 4, x, y - 30, 120); g.addColorStop(0, `rgba(255,190,80,${0.3 + Math.sin(frame * 0.08) * 0.08})`); g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 120, y - 150, 240, 180); ctx.restore();
    ctx.fillStyle = '#050304'; ctx.beginPath(); ctx.ellipse(x, y, 58, 22, 0, 0, TAU); ctx.fill();
    const ig = ctx.createRadialGradient(x, y + 4, 2, x, y + 4, 50); ig.addColorStop(0, 'rgba(255,170,60,.55)'); ig.addColorStop(1, 'rgba(120,20,0,0)');
    ctx.fillStyle = ig; ctx.beginPath(); ctx.ellipse(x, y + 2, 50, 17, 0, 0, TAU); ctx.fill();
    // splintered planks and chain ladder
    ctx.fillStyle = '#2a1a10'; ctx.strokeStyle = '#0a0604'; ctx.lineWidth = 2;
    for (const [px, py, w2, rr2] of [[-62, -6, 36, -0.2], [30, -12, 40, 0.15], [-20, 14, 46, 0.05], [44, 10, 26, -0.3]]) { ctx.save(); ctx.translate(x + px, y + py); ctx.rotate(rr2); ctx.fillRect(0, -4, w2, 8); ctx.strokeRect(0, -4, w2, 8); ctx.restore(); }
    ctx.strokeStyle = '#8a8070'; ctx.lineWidth = 2;
    for (const cx of [x - 10, x + 10]) for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(cx, y - 18 + i * 8, 2.5, 4, 0, 0, TAU); ctx.stroke(); }
    if (zNear && !fadeTo) hint(x, y - 80, zBlocked ? 'DEFEAT THE ENEMIES TO OPEN THE SHAFT' : (usingTouch ? '▼ PULL STICK DOWN TO DESCEND' : '▼ HOLD DOWN TO DESCEND'), holdT);
    else if (!fadeTo && Math.abs(P.x - SHAFT.x) < 500) hint(x, y - 70, '▼ UNDERWORLD', 0);
  } else {
    const ex = uExitX(), x = SX(ex), y = SY(SHAFT.z, 0);
    if (x < -150 || x > W + 150) return;
    // shaft of daylight-fire from above with a hanging chain
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, 0, 0, y); g.addColorStop(0, 'rgba(255,200,120,.35)'); g.addColorStop(1, 'rgba(255,140,40,.08)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 40, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 70, y); ctx.lineTo(x - 70, y); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#a89478'; ctx.lineWidth = 2;
    for (let i = 0; i < Math.floor(y / 9); i++) { const sway = Math.sin(frame * 0.03 + i * 0.1) * i * 0.04; ctx.beginPath(); ctx.ellipse(x + sway, i * 9, i % 2 ? 2 : 4, 5, 0, 0, TAU); ctx.stroke(); }
    if (zNear && !fadeTo) hint(x, y - 230, zBlocked ? 'DEFEAT THE ENEMIES FIRST' : (usingTouch ? '▲ PUSH STICK UP TO CLIMB OUT' : '▲ HOLD UP TO CLIMB OUT'), holdT);
    else if (!fadeTo && Math.abs(P.x - ex) < 500) hint(x, y - 220, '▲ EXIT', 0);
  }
}
let pendingHint = null;
function hint(x, y, txt, hold) { pendingHint = [x, y, txt, hold]; }
function drawHint(x, y, txt, hold) {
  ctx.save(); ctx.font = '700 16px Oswald, Impact, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,.6)'; const w2 = ctx.measureText(txt).width + 20; rr(ctx, x - w2 / 2, y - 18, w2, 26, 6); ctx.fill();
  if (hold > 0) { ctx.fillStyle = 'rgba(255,170,60,.6)'; ctx.fillRect(x - w2 / 2, y + 6, w2 * Math.min(1, hold / 8), 3); }
  ctx.fillStyle = '#ffd08a'; ctx.fillText(txt, x, y + 1); ctx.restore();
}
function drawRain() {
  ctx.save(); ctx.strokeStyle = 'rgba(200,230,225,.22)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let i = 0; i < 140; i++) {
    const sp = 9 + (i % 5) * 2, len = 12 + (i % 4) * 5;
    const x = ((i * 137.7 - frame * sp * 0.35 - cam.x * 0.6) % (W + 120) + W + 120) % (W + 120) - 60;
    const y = ((i * 89.3 + frame * sp) % (H + 60)) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - len * 0.35, y + len);
  }
  ctx.stroke(); ctx.restore();
}
function drawLayer(img, tw, par, y = 0) {
  const off = ((cam.x * par) % tw + tw) % tw;
  const sw = img.width / LQ;
  for (let x = -off; x < W; x += tw) ctx.drawImage(img, 0, 0, img.width, img.height, x + shx * par, y + shy * par, sw, img.height / LQ);
}
function drawWorld() {
  shx = cam.shake ? rnd(-cam.shake, cam.shake) * 0.6 : 0; shy = cam.shake ? rnd(-cam.shake, cam.shake) * 0.4 : 0;
  if (zone === 'under') drawUnderBG();
  else if (stage === 2) { drawFrostSky(); drawLayer(BG2.mid, BG2.midW, 0.4); drawGate(); }
  else {
    drawSea();
    drawWalrus();
    if (lightningT > 0) {
      ctx.fillStyle = `rgba(190,230,230,${lightningT / 14 * 0.22})`; ctx.fillRect(0, 0, W, FLOOR);
      if (lightningT > 8) skyBolt(300 + (frame * 37 % 400), 0, FLOOR - 160);
    }
    drawLayer(BG.mid, BG.midW, 0.4);
    drawArcher();
    drawGate();
  }
  // floor
  const FLR = zone === 'under' ? BG.ufloor : stage === 2 ? BG2.floor : BG.floor;
  const fo = ((cam.x % BG.floorW) + BG.floorW) % BG.floorW;
  for (let x = -fo; x < W; x += BG.floorW) ctx.drawImage(FLR, 0, 0, FLR.width, FLR.height, x + shx, FLOOR - 4 + shy, BG.floorW, FLR.height / LQ);
  if (stage === 1) drawShafts();
  if (zone === 'surface' && stage === 1) drawCorpse();
  // decals
  for (const d of decals) {
    const a = Math.min(1, d.life / 200) * 0.82, dx = SX(d.x), dy = SY(d.z, 0), sd = d.seed || 0;
    ctx.fillStyle = `rgba(${d.col || '112,8,6'},${a})`;
    ctx.beginPath(); ctx.ellipse(dx, dy, d.r, d.r * 0.38, 0, 0, TAU);
    for (let i = 0; i < 4; i++) { const an = sd + i * 1.7, rr2 = d.r * (0.9 + (i % 2) * 0.35); ctx.moveTo(dx + Math.cos(an) * rr2 + d.r * 0.18, dy + Math.sin(an) * rr2 * 0.38); ctx.ellipse(dx + Math.cos(an) * rr2, dy + Math.sin(an) * rr2 * 0.38, d.r * 0.18, d.r * 0.08, 0, 0, TAU); }
    ctx.fill();
    if (d.r > 14 && !d.col) { ctx.fillStyle = `rgba(150,20,12,${a * 0.35})`; ctx.beginPath(); ctx.ellipse(dx - d.r * 0.2, dy - d.r * 0.08, d.r * 0.45, d.r * 0.12, 0, 0, TAU); ctx.fill(); }
  }
  drawLava();
  drawHazardsGround();
  // shadows
  for (const e of ents) shadow(e);
  for (const k of pickups) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(SX(k.x), SY(k.z, 0), 14, 5, 0, 0, TAU); ctx.fill(); }
  // sort & draw
  const list = ents.filter(e => !(e.onDragon) && !(e.kind === 'player' && e.mount)).concat(pickups.map(k => ({ kind: 'pickup', k, z: k.z, x: k.x })));
  if (P && P.shield.out) { list.push({ kind: 'shieldfx', z: P.shield.z + 0.5, x: P.shield.x }); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(SX(P.shield.x), SY(P.shield.z, 0), 26, 7, 0, 0, TAU); ctx.fill(); }
  list.sort((a, b) => a.z - b.z);
  for (const e of list) drawEnt(e);
  drawHazardsAir();
  drawParts();
  drawFg();
  if (zone === 'surface') { if (stage === 2) drawSnow(); else drawRain(); }
  if (pendingHint) { drawHint(...pendingHint); pendingHint = null; }
  // magic storm overlay
  if (magicFx) drawMagic();
  // texts
  for (const t of texts) { ctx.globalAlpha = Math.min(1, t.life / 20); ctx.font = '700 18px Oswald, Impact, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = `rgb(${t.col})`; ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.strokeText(t.s, SX(t.x), SY(t.z, t.h)); ctx.fillText(t.s, SX(t.x), SY(t.z, t.h)); ctx.globalAlpha = 1; }
  // grade: warm fire light from below, vignette
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgba(236,246,242,1)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(BG.vig, 0, 0, W, H);
  if (flash > 0) { ctx.fillStyle = `rgba(${flashCol},${flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
  if (fadeTo) { ctx.fillStyle = `rgba(0,0,0,${fadeT < 32 ? fadeT / 32 : (64 - fadeT) / 32})`; ctx.fillRect(0, 0, W, H); }
  // blood on the lens
  for (const b of screenBlood) {
    const a = Math.min(1, b.life / 60), age = 170 - b.life;
    ctx.fillStyle = `rgba(105,0,0,${a * 0.78})`; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU);
    for (let i = 0; i < 7; i++) { const an = b.seed + i * 0.9, d = b.r * (1.1 + (i % 3) * 0.3); ctx.moveTo(b.x + Math.cos(an) * d + 6, b.y + Math.sin(an) * d); ctx.arc(b.x + Math.cos(an) * d, b.y + Math.sin(an) * d, 3 + (i % 3) * 3, 0, TAU); }
    ctx.fill();
    for (let i = 0; i < 3; i++) { const dx = b.x + (i - 1) * b.r * 0.5, len = Math.min(b.r * 3, age * (0.5 + i * 0.25)); ctx.fillRect(dx - 2.5, b.y, 5, len); ctx.beginPath(); ctx.arc(dx, b.y + len, 4, 0, TAU); ctx.fill(); }
  }
}
function skyBolt(x, y0, y1) {
  ctx.strokeStyle = 'rgba(220,220,255,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y0);
  let xx = x; for (let y = y0; y < y1; y += 18) { xx += rnd(-18, 18); ctx.lineTo(xx, y); } ctx.stroke();
}
const FIRES = []; for (let i = 0; i < 40; i++) FIRES.push({ x: i * 170 + rnd(0, 120), y: rnd(FLOOR - 70, FLOOR - 20), s: rnd(0.5, 1.2) });
function drawFiresFar() {
  ctx.globalCompositeOperation = 'lighter';
  for (const f of FIRES) {
    const x = f.x - cam.x * 0.4; const wx = ((x % 6800) + 6800) % 6800 - 200;
    if (wx < -100 || wx > W + 100) continue;
    for (let i = 0; i < 4; i++) {
      const fl = Math.sin(frame * 0.2 + i * 2 + f.x) * 0.5 + 0.5;
      const g = ctx.createRadialGradient(wx, f.y, 0, wx, f.y - 20 * f.s, 60 * f.s);
      g.addColorStop(0, `rgba(255,${140 + fl * 60 | 0},60,${0.18 + fl * 0.1})`); g.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = g; ctx.fillRect(wx - 70 * f.s, f.y - 90 * f.s, 140 * f.s, 120 * f.s);
    }
    flameShape(wx + shx * 0.4, f.y + 20 + shy * 0.4, 18 * f.s, 50 * f.s, f.x);
  }
  ctx.globalCompositeOperation = 'source-over';
}
function flameShape(x, y, w, h, s) {
  for (let i = 0; i < 3; i++) {
    const k = 1 - i * 0.28, t = frame * 0.25 + s + i;
    const g = ctx.createLinearGradient(0, y - h * k, 0, y);
    g.addColorStop(0, 'rgba(255,60,0,0)'); g.addColorStop(0.5, `rgba(255,${120 + i * 50},30,.55)`); g.addColorStop(1, `rgba(255,${200 + i * 20},120,.7)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w * k, y);
    ctx.quadraticCurveTo(x - w * k * 0.8 + Math.sin(t) * 6, y - h * k * 0.6, x + Math.sin(t * 1.3) * 8, y - h * k);
    ctx.quadraticCurveTo(x + w * k * 0.8 + Math.sin(t * 0.7) * 6, y - h * k * 0.6, x + w * k, y); ctx.fill();
  }
}
function drawGate() {
  const ice = stage === 2;
  // the colossus' citadel gate appears near the end of the stage
  const x = (W / 2 - 290) + (LEVEL_END - W - cam.x) * 0.7 + shx * 0.7;
  if (x > W + 50 || x < -900) return;
  const y = FLOOR + 4 + shy * 0.7;
  const g = ctx.createLinearGradient(0, y - 330, 0, y);
  g.addColorStop(0, ice ? '#2a3a52' : '#2b2124'); g.addColorStop(1, ice ? '#101826' : '#151012');
  ctx.fillStyle = g;
  // towers
  for (const [tx, tw, th] of [[x - 40, 150, 330], [x + 470, 150, 330]]) {
    ctx.fillRect(tx, y - th, tw, th);
    for (let i = 0; i < 5; i++) ctx.fillRect(tx + i * 32, y - th - 18, 20, 18);
    ctx.fillStyle = ice ? '#8fe0ff' : '#ff8a2a'; ctx.globalAlpha = 0.6 + Math.sin(frame * 0.1 + tx) * 0.2;
    ctx.fillRect(tx + 60, y - th + 60, 14, 34); ctx.fillRect(tx + 60, y - th + 150, 14, 34);
    ctx.globalAlpha = 1; ctx.fillStyle = g;
  }
  ctx.fillRect(x + 110, y - 250, 360, 250);
  for (let i = 0; i < 11; i++) ctx.fillRect(x + 110 + i * 33, y - 268, 20, 18);
  // gate arch with portcullis & hellfire behind
  const ax = x + 200, aw = 180, ah = 200;
  const fg = ctx.createLinearGradient(0, y - ah, 0, y);
  fg.addColorStop(0, ice ? '#04101a' : '#1a0604'); fg.addColorStop(0.6, ice ? '#1a5a8a' : '#8a1c08'); fg.addColorStop(1, ice ? '#a8ecff' : '#ff7a20');
  ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(ax, y); ctx.lineTo(ax, y - ah + 60); ctx.quadraticCurveTo(ax + aw / 2, y - ah - 40, ax + aw, y - ah + 60); ctx.lineTo(ax + aw, y); ctx.fill();
  ctx.strokeStyle = '#0c0808'; ctx.lineWidth = 6;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(ax + aw * i / 6, y - ah + 10); ctx.lineTo(ax + aw * i / 6, y); ctx.stroke(); }
  for (let j = 1; j < 5; j++) { ctx.beginPath(); ctx.moveTo(ax, y - j * 40); ctx.lineTo(ax + aw, y - j * 40); ctx.stroke(); }
  // skull keystone
  ctx.fillStyle = '#c9b9a0'; ctx.beginPath(); ctx.arc(ax + aw / 2, y - ah - 10, 16, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff3a10'; ctx.fillRect(ax + aw / 2 - 9, y - ah - 14, 6, 6); ctx.fillRect(ax + aw / 2 + 3, y - ah - 14, 6, 6);
  // banners
  for (const bx of [x + 140, x + 410]) {
    ctx.fillStyle = ice ? '#0a2a4a' : '#5a0a08'; ctx.beginPath(); ctx.moveTo(bx, y - 230); ctx.lineTo(bx + 34, y - 230); ctx.lineTo(bx + 34, y - 120); ctx.lineTo(bx + 17, y - 135 + Math.sin(frame * 0.05) * 4); ctx.lineTo(bx, y - 120); ctx.fill();
    ctx.strokeStyle = '#c2a060'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx + 17, y - 190, 9, 0, TAU); ctx.stroke();
  }
}
const FG = []; seed = 77; for (let i = 0; i < 9; i++) FG.push({ x: 600 + i * 900 + srnd() * 300, type: 'pillar', w: 22 + srnd() * 16 });
function drawFg() {
  return;
  for (const f of FG) {
    const x = f.x - cam.x * 1.25 + shx * 1.3;
    if (x < -120 || x > W + 120) continue;
    if (f.type === 'pillar') {
      const g = ctx.createLinearGradient(x, 0, x + f.w, 0); g.addColorStop(0, '#060405'); g.addColorStop(0.5, '#1a1214'); g.addColorStop(1, '#050304');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 4, 200 + f.w); ctx.lineTo(x + f.w * 0.4, 180 + f.w * 1.2); ctx.lineTo(x + f.w * 0.7, 210 + f.w); ctx.lineTo(x + f.w, 230 + f.w); ctx.lineTo(x + f.w + 6, H); ctx.fill();
    } else {
      ctx.strokeStyle = '#0a0708'; ctx.lineWidth = 5;
      for (let i = 0; i < 14; i++) { const yy = i * 22 + Math.sin(frame * 0.03 + f.x) * 2; ctx.beginPath(); ctx.ellipse(x + Math.sin(i * 0.3 + frame * 0.02) * 3, yy, i % 2 ? 4 : 8, 11, 0, 0, TAU); ctx.stroke(); }
    }
  }
}
function shadow(e) {
  if (e.onDragon) return;
  if (e.kind === 'skeleton') { const g = ctx.createRadialGradient(SX(e.x), SY(e.z, 0), 2, SX(e.x), SY(e.z, 0), 46); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(SX(e.x) - 46, SY(e.z, 0) - 18, 92, 36); return; }
  const s = e.kind === 'matriarch' ? 150 : e.kind === 'colossus' ? 110 : e.kind === 'dragon' ? 150 : e.kind === 'brute' ? 55 : e.kind === 'spider' ? 60 : e.kind === 'thief' ? 24 : 55 * (e.pscale || 1);
  const k = 1 / (1 + e.h / 200);
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.ellipse(SX(e.x), SY(e.z, 0), s * k, s * 0.25 * k, 0, 0, TAU); ctx.fill();
}
function drawEnt(e) {
  if (e.kind === 'pickup') { drawPickup(e.k); return; }
  if (e.kind === 'shieldfx') { drawShieldWorld(P); return; }
  const jit = e.kind !== 'player' && !e.dead && (e.st === 'hurt' || e.st === 'stagger') ? Math.sin(frame * 2.3) * 4 : 0;
  const x = SX(e.x) + jit, y = SY(e.z, e.h);
  if (e.kind === 'player') { if (e.inv > 0 && e.st !== 'magic' && e.st !== 'drop' && frame % 4 < 2) return; drawMech(e, x, y, MS * (e.pscale || 1)); }
  else if (e.kind === 'dragon') drawDragon(e, x, y);
  else if (e.kind === 'spider') drawSpider(e, x, y);
  else if (e.kind === 'matriarch') drawMatriarch(e, x, y);
  else if (e.kind === 'skeleton') (IMG.ghost ? drawGhost : drawSoul)(e, x, y);
  else if (e.kind === 'thief') drawThief(e, x, y);
  else drawHumanoid(e, x, y, e.bisected ? 'lower' : undefined);
  if (e.kind !== 'player' && e.kind !== 'dragon' && e.kind !== 'thief' && !isBoss(e) && !e.dead && e.hp < e.maxhp) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 22, y - e.ht - 14, 44, 5);
    ctx.fillStyle = '#d0281a'; ctx.fillRect(x - 21, y - e.ht - 13, 42 * Math.max(0, e.hp / e.maxhp), 3);
  }
  // wind-up telegraph so incoming attacks are readable
  if (!e.dead && e.kind !== 'player' && (e.st === 'wind' || e.st === 'slamW' || e.st === 'swipeW' || e.st === 'chargeW' || e.tele) && frame % 6 < 4) {
    const hy = y - e.ht * (e.kind === 'colossus' ? 1.1 : e.kind === 'spider' ? 1.6 : 1) - 24;
    ctx.font = '900 28px Oswald, Impact, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1a0402'; ctx.fillStyle = '#ff3a1a'; ctx.strokeText('!', x, hy); ctx.fillText('!', x, hy);
  }
}

// ---------- lava ----------
function drawLava() {
  for (const [a, b] of LAVA) {
    const x0 = SX(a), x1 = SX(b);
    if (x1 < -120 || x0 > W + 120) continue;
    const top = FLOOR - 3 + shy, bot = H + 6, cx = (x0 + x1) / 2;
    // light spilling onto the street and up the walls
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(cx, top + 90, 20, cx, top + 90, 280);
    gl.addColorStop(0, `rgba(255,40,15,${0.34 + Math.sin(frame * 0.07 + a) * 0.06})`); gl.addColorStop(1, 'rgba(200,10,0,0)');
    ctx.fillStyle = gl; ctx.fillRect(cx - 290, top - 200, 580, bot - top + 200);
    ctx.restore();
    const edge = (y, side) => side * (7 + Math.sin(y * 0.08 + a) * 5 + Math.sin(y * 0.21 + a * 0.3) * 3);
    // charred rim
    ctx.fillStyle = '#140805'; ctx.beginPath();
    for (let y = top; y <= bot; y += 6) ctx.lineTo(x0 - 12 + edge(y, -1), y);
    for (let y = bot; y >= top; y -= 6) ctx.lineTo(x1 + 12 + edge(y, 1), y);
    ctx.closePath(); ctx.fill();
    // molten channel
    ctx.save(); ctx.beginPath();
    for (let y = top; y <= bot; y += 6) ctx.lineTo(x0 + edge(y, 1) * 0.6, y);
    for (let y = bot; y >= top; y -= 6) ctx.lineTo(x1 + edge(y, -1) * 0.6, y);
    ctx.closePath();
    const lg = ctx.createLinearGradient(x0, 0, x1, 0);
    lg.addColorStop(0, '#3a0200'); lg.addColorStop(0.22, '#a80c04'); lg.addColorStop(0.5, '#ff3a12'); lg.addColorStop(0.78, '#a80c04'); lg.addColorStop(1, '#3a0200');
    ctx.fillStyle = lg; ctx.fill(); ctx.clip();
    // flowing bright veins and dark crust drifting toward the viewer
    const w = x1 - x0;
    for (let i = 0; i < 16; i++) {
      const yy = top + ((i * 53 + frame * (0.5 + (i % 3) * 0.15)) % (bot - top + 40)) - 20;
      const xx = x0 + ((i * 37) % 100) / 100 * w;
      if (i % 3 === 0) { ctx.fillStyle = 'rgba(30,2,2,.6)'; ctx.beginPath(); ctx.ellipse(xx, yy, 14 + i % 5 * 3, 5, 0.2, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = `rgba(255,${80 + (i % 4) * 18},${40 + (i % 3) * 10},.55)`; ctx.beginPath(); ctx.ellipse(xx, yy, 10 + i % 4 * 4, 2.5, 0, 0, TAU); ctx.fill(); }
    }
    // bubbles
    for (let i = 0; i < 4; i++) {
      const ph = (frame * 0.02 + i * 0.27 + a * 0.01) % 1;
      const bx = x0 + w * (0.2 + ((i * 0.37 + Math.floor(frame * 0.02 + i * 0.27) * 0.61) % 0.6)), by = top + 20 + ((i * 71 + Math.floor(frame * 0.02 + i * 0.27) * 97) % (bot - top - 30));
      ctx.strokeStyle = `rgba(255,110,70,${1 - ph})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(bx, by, 3 + ph * 10, 1.5 + ph * 4, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    // heat glow rising above the channel
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const hg = ctx.createRadialGradient(cx, top, 4, cx, top, 130); hg.addColorStop(0, 'rgba(255,40,15,.32)'); hg.addColorStop(1, 'rgba(200,10,0,0)');
    ctx.fillStyle = hg; ctx.fillRect(cx - 150, top - 150, 300, 160);
    ctx.restore();
  }
}
// ---------- the mech (player) ----------
let FL = {}, RIM = {};
const MS = 1.15;
const HIP_L = [127, 201], HIP_R = [242, 201], ANCH = [189, 346], HAND = [279, 144], SHO = [80, 90];
function armPose(p) {
  // angles from straight down, positive = toward the front (+x)
  const st = p.st, t = p.t;
  let ua = 0.35 + Math.sin(t * 0.06) * 0.04, fa = 1.2 + Math.sin(t * 0.06) * 0.05, glow = 0.25, trail = null;
  if (st === 'walk' || st === 'run') { const ph = t * (st === 'run' ? 0.3 : 0.17); ua = 0.3 - Math.sin(ph) * (st === 'run' ? 0.45 : 0.25); fa = ua + 0.9; }
  else if (st === 'atk') {
    const A = ATK[p.atk], k = p.f / A.len;
    if (p.atk === 'a1') { // drop to one knee, then drive the blade forward
      if (k < 0.36) { const e = k / 0.36; ua = lerp(0.35, -0.35, e); fa = lerp(1.2, 0.7, e); }
      else if (k < 0.62) { const e = Math.min(1, (k - 0.36) / 0.08); ua = lerp(-0.35, 1.52, e); fa = lerp(0.7, 1.6, e); if (e < 1) trail = { a0: -0.35, a1: ua, kind: 'arc' }; }
      else { const e = (k - 0.62) / 0.38; ua = lerp(1.52, 0.35, e); fa = lerp(1.6, 1.2, e); }
    } else if (p.atk === 'a2') { // overhead slash
      const e = clamp((k - 0.15) / 0.35, 0, 1), ee = 1 - (1 - e) * (1 - e);
      ua = k < 0.15 ? lerp(0.35, -2.5, k / 0.15) : lerp(-2.5, 1.35, ee); fa = ua + 0.35;
      if (k > 0.15 && k < 0.6) trail = { a0: -2.5, a1: ua, kind: 'arc' };
    } else if (p.atk === 'a3') { // rising rip
      const e = clamp((k - 0.2) / 0.3, 0, 1), ee = 1 - (1 - e) * (1 - e);
      ua = k < 0.2 ? lerp(0.35, 0.6, k / 0.2) : lerp(0.6, 2.75, ee); fa = ua + 0.15; glow = 1;
      if (k > 0.2 && k < 0.65) trail = { a0: 0.6, a1: ua, kind: 'arc', elec: true };
    } else if (p.atk === 'run') { ua = 1.45; fa = 1.55; }
  } else if (st === 'throw') { ua = -0.4; fa = 0.3; }
  else if (st === 'jump') { if (p.jatk) { ua = 0.7; fa = 0.25; } else { ua = -0.3; fa = 0.9; } }
  else if (st === 'hurt') { ua = -0.6; fa = 0.2; }
  else if (st === 'magic') { const k = Math.min(1, t / 16); ua = lerp(0.35, 3.0, k); fa = lerp(1.2, 3.1, k); glow = 1; }
  else if (st === 'fall' || st === 'down' || st === 'getup') { ua = -0.4; fa = 0.4; }
  else if (st === 'ride') { ua = 0.6; fa = 1.4; }
  return { ua, fa, glow, trail };
}
function drawDaggerArm(ap, flash) {
  const S0 = [SHO[0] - ANCH[0], SHO[1] - ANCH[1]];
  const el = pt(S0[0], S0[1], ap.ua, 66), wr = pt(el[0], el[1], ap.fa, 76), tip = pt(wr[0], wr[1], ap.fa, 158);
  const dark = '#120c08';
  // swing trail
  if (ap.trail) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const n = 12;
    for (let i = 0; i < n; i++) {
      const u0 = lerp(ap.trail.a0, ap.trail.a1, i / n), u1 = lerp(ap.trail.a0, ap.trail.a1, (i + 1) / n);
      const t0 = pt(...pt(...pt(S0[0], S0[1], u0, 66), u0 + 0.3, 76), u0 + 0.3, 158), t1 = pt(...pt(...pt(S0[0], S0[1], u1, 66), u1 + 0.3, 76), u1 + 0.3, 158);
      ctx.strokeStyle = ap.trail.elec ? `rgba(120,200,255,${i / n * 0.7})` : `rgba(230,240,255,${i / n * 0.55})`;
      ctx.lineWidth = 6 + i * 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.lineTo(t1[0], t1[1]); ctx.stroke();
    }
    ctx.restore();
  }
  const steel = flash ? '#fff' : '#4e4842', steel2 = flash ? '#eee' : '#3a3430';
  // upper arm with piston
  seg(S0[0], S0[1], el[0], el[1], 25, 21, steel2, dark);
  ctx.strokeStyle = flash ? '#fff' : '#b8a890'; ctx.lineWidth = 5; ctx.beginPath(); const pm = pt(S0[0], S0[1], ap.ua, 22); const pf = pt(el[0], el[1], ap.fa, 30); ctx.moveTo(pm[0] + 10, pm[1]); ctx.lineTo(pf[0], pf[1]); ctx.stroke();
  // forearm
  seg(el[0], el[1], wr[0], wr[1], 23, 21, steel, dark);
  if (!flash) {
    ctx.fillStyle = 'rgba(120,60,24,.55)'; ctx.beginPath(); const rm = pt(el[0], el[1], ap.fa, 40); ctx.ellipse(rm[0], rm[1], 12, 7, -ap.fa, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,180,.18)'; ctx.lineWidth = 3; ctx.beginPath(); const h1 = pt(el[0], el[1], ap.fa, 10), h2 = pt(el[0], el[1], ap.fa, 66); ctx.moveTo(h1[0] - 8, h1[1] - 8); ctx.lineTo(h2[0] - 8, h2[1] - 8); ctx.stroke();
  }
  // bronze joints
  for (const [jx, jy, r] of [[el[0], el[1], 19], [wr[0], wr[1], 17]]) {
    const g = ctx.createRadialGradient(jx - 5, jy - 5, 2, jx, jy, r); g.addColorStop(0, flash ? '#fff' : '#d8a060'); g.addColorStop(1, flash ? '#ddd' : '#4a2a10');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(jx, jy, r, 0, TAU); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#1a1008'; ctx.beginPath(); ctx.arc(jx, jy, 5, 0, TAU); ctx.fill();
  }
  // rune on forearm (the old power core, now feeding the blade)
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const rc = pt(el[0], el[1], ap.fa, 42);
  const rg = ctx.createRadialGradient(rc[0], rc[1], 1, rc[0], rc[1], 18 + ap.glow * 14); rg.addColorStop(0, `rgba(140,220,255,${0.5 + ap.glow * 0.5})`); rg.addColorStop(1, 'rgba(40,120,255,0)');
  ctx.fillStyle = rg; ctx.fillRect(rc[0] - 34, rc[1] - 34, 68, 68); ctx.restore();
  // blade
  const ang = Math.atan2(tip[1] - wr[1], tip[0] - wr[0]), nx = -Math.sin(ang), ny = Math.cos(ang);
  const L = 158, base = 17;
  const P_ = (d, o) => [wr[0] + Math.cos(ang) * d + nx * o, wr[1] + Math.sin(ang) * d + ny * o];
  ctx.beginPath();
  let q = P_(8, base); ctx.moveTo(q[0], q[1]);
  for (let i = 1; i <= 10; i++) { const d = 8 + i * (L * 0.84 - 8) / 10; const o = lerp(base, base * 0.62, i / 10) + (i % 2 ? 6 : -3) + (i % 3 === 0 ? 3 : 0); q = P_(d, o); ctx.lineTo(q[0], q[1]); }
  q = P_(L, 0); ctx.lineTo(q[0], q[1]);
  for (let i = 10; i >= 0; i--) { const d = 12 + i * (L * 0.82 - 12) / 10; const o = -base * (0.9 - i * 0.03) - (i % 2 ? 7 : 0); q = P_(d, o); ctx.lineTo(q[0], q[1]); }
  ctx.closePath();
  const bg = ctx.createLinearGradient(...P_(0, base), ...P_(0, -base));
  bg.addColorStop(0, flash ? '#fff' : '#b8bcc0'); bg.addColorStop(0.25, flash ? '#fff' : '#5a5e64'); bg.addColorStop(0.6, flash ? '#eee' : '#24272b'); bg.addColorStop(1, flash ? '#ddd' : '#0c0d0f');
  ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
  if (!flash && P && P.gore > 0.02) { ctx.fillStyle = `rgba(115,0,0,${P.gore * 0.75})`; ctx.fill(); }
  // fuller
  ctx.strokeStyle = 'rgba(20,24,28,.6)'; ctx.lineWidth = 3; ctx.beginPath(); q = P_(16, -2); ctx.moveTo(q[0], q[1]); q = P_(L * 0.7, -1); ctx.lineTo(q[0], q[1]); ctx.stroke();
  // edge glint / electric edge
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(150,215,255,${0.25 + ap.glow * 0.6})`; ctx.lineWidth = 3 + ap.glow * 4;
  ctx.beginPath(); q = P_(8, base); ctx.moveTo(q[0], q[1]); q = P_(L * 0.82, base * 0.65); ctx.lineTo(q[0], q[1]); q = P_(L, 0); ctx.lineTo(q[0], q[1]); ctx.stroke();
  if (ap.glow > 0.9) { ctx.strokeStyle = 'rgba(200,235,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); let bx = tip[0], by = tip[1]; ctx.moveTo(bx, by); for (let i = 0; i < 5; i++) { bx += rnd(-18, 18); by += rnd(-18, 18); ctx.lineTo(bx, by); } ctx.stroke(); }
  ctx.restore();
  return tip;
}
function drawMech(p, x, y, sc) {
  if (IMG.m2_idle) return drawMech2(p, x, y, sc);
  const st = p.st, t = p.t;
  let lean = 0, bob = 0, lL = 0, lR = 0, rot = 0, liftL = 0, liftR = 0, legDrop = 0, sL = 1, sR = 1;
  const ph = t * (st === 'run' ? 0.3 : 0.17);
  if (st === 'idle' || st === 'ride') bob = Math.sin(t * 0.06) * 2;
  else if (st === 'walk' || st === 'run') {
    const a = st === 'run' ? 0.32 : 0.2;
    lL = Math.sin(ph) * a; lR = -Math.sin(ph) * a; liftL = Math.max(0, -Math.cos(ph)) * 10; liftR = Math.max(0, Math.cos(ph)) * 10;
    bob = -Math.abs(Math.sin(ph)) * (st === 'run' ? 9 : 5); lean = st === 'run' ? 0.12 : 0.035;
  } else if (st === 'atk') {
    const A = ATK[p.atk], k = p.f / A.len;
    lean = p.atk === 'run' ? 0.2 : (k > 0.25 && k < 0.7 ? 0.1 : 0.02); lL = 0.12; lR = -0.12;
    if (p.atk === 'a1') {
      const kn = k < 0.3 ? 1 - Math.pow(1 - k / 0.3, 3) : k < 0.78 ? 1 : 1 - (k - 0.78) / 0.22;
      legDrop = bob = 62 * kn; lR = -0.95 * kn; lL = 0.3 * kn; sL = 1 - 0.42 * kn;
      lean = k > 0.36 && k < 0.7 ? 0.14 : 0.05 * kn;
    }
  } else if (st === 'throw') { const k = p.f / 12; lean = k < 0.35 ? -0.06 : 0.12; lL = 0.1; lR = -0.14; }
  else if (st === 'jump') { lL = 0.25; lR = -0.25; liftL = liftR = 14; lean = p.vh > 0 ? -0.03 : 0.06; if (p.jatk) lean = 0.15; }
  else if (st === 'land') { bob = 10 * Math.max(0, 1 - t / 10); lL = -0.08; lR = 0.08; }
  else if (st === 'hurt') { lean = -0.16; bob = 3; }
  else if (st === 'fall' || st === 'down') { rot = st === 'down' ? -1.45 : -Math.min(1.45, p.t * 0.08); }
  else if (st === 'getup') { rot = -1.45 * (1 - t / 16); }
  else if (st === 'magic') { lean = -0.12 * Math.min(1, t / 12); bob = -Math.min(1, t / 12) * 6; lL = -0.12; lR = 0.12; }
  else if (st === 'drop') { lL = 0.2; lR = -0.2; liftL = liftR = 10; }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(p.face * 0.5 * sc, 0.5 * sc);
  if (rot) { ctx.translate(0, -150 * Math.min(1, Math.abs(rot) / 1.45)); ctx.translate(0, -20); ctx.rotate(rot); ctx.translate(0, 20); }
  const flash = p.flash > 0 && p.flash % 2 === 0;
  const leg = (img, hip, a, lift, key) => {
    ctx.save(); ctx.translate(hip[0] - ANCH[0], hip[1] - ANCH[1] + (legDrop ? legDrop : bob * 0.3) - lift); ctx.rotate(a); ctx.scale(1, key === 'mech_legL' ? sL : sR);
    if (img) ctx.drawImage(flash ? FL[key] : img, -hip[0], -hip[1]); else pLeg(key === 'mech_legR', flash);
    if (!flash && RIM[key]) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55; ctx.drawImage(RIM[key], -hip[0], -hip[1]); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore();
  };
  if (!p.mount) { leg(IMG.mech_legL, HIP_L, lL, liftL, 'mech_legL'); leg(IMG.mech_legR, HIP_R, lR, liftR, 'mech_legR'); }
  ctx.save();
  ctx.translate(0, bob);
  ctx.translate(0, -140); ctx.rotate(lean); ctx.translate(0, 140);
  if (p.mount) { ctx.save(); ctx.beginPath(); ctx.rect(-400, -520, 800, 375); ctx.clip(); }
  if (IMG.mech_body) ctx.drawImage(flash ? FL.mech_body : IMG.mech_body, -ANCH[0], -ANCH[1]); else pTorso(flash, p);
  if (!flash && RIM.mech_body) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; ctx.drawImage(RIM.mech_body, -ANCH[0], -ANCH[1]); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  if (p.mount) ctx.restore();
  // glowing core + eyes
  ctx.globalCompositeOperation = 'lighter';
  const cg = ctx.createRadialGradient(199 - ANCH[0], 96 - ANCH[1], 2, 199 - ANCH[0], 96 - ANCH[1], 46);
  const pulse = 0.25 + Math.sin(frame * 0.12) * 0.1 + (st === 'magic' ? 0.4 : 0);
  cg.addColorStop(0, `rgba(120,220,255,${pulse})`); cg.addColorStop(1, 'rgba(0,120,255,0)');
  ctx.fillStyle = cg; ctx.fillRect(199 - ANCH[0] - 50, 96 - ANCH[1] - 50, 100, 100);
  ctx.globalCompositeOperation = 'source-over';
  drawHelmet(flash);
  if (p.power > 0 || (st === 'magic' && t > 20)) { // electrified body
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const fade = p.power > 0 ? Math.min(1, p.power / 40) : 1;
    const ag = ctx.createRadialGradient(10, -96 - 150, 10, 10, -96 - 150, 330); ag.addColorStop(0, `rgba(120,200,255,${0.4 * fade})`); ag.addColorStop(1, 'rgba(40,80,255,0)');
    ctx.fillStyle = ag; ctx.fillRect(-340, -580, 680, 660);
    ctx.globalAlpha = (0.12 + Math.random() * 0.12) * fade; if (FL.mech_body) ctx.drawImage(FL.mech_body, -ANCH[0], -ANCH[1]); ctx.globalAlpha = 1;
    const cg2 = ctx.createRadialGradient(199 - ANCH[0], 96 - ANCH[1], 2, 199 - ANCH[0], 96 - ANCH[1], 90); cg2.addColorStop(0, `rgba(230,250,255,${0.95 * fade})`); cg2.addColorStop(0.35, `rgba(110,200,255,${0.6 * fade})`); cg2.addColorStop(1, 'rgba(30,90,255,0)');
    ctx.fillStyle = cg2; ctx.fillRect(199 - ANCH[0] - 90, 96 - ANCH[1] - 90, 180, 180);
    for (let k = 0; k < 5; k++) {
      ctx.strokeStyle = k % 2 ? `rgba(255,255,255,${0.9 * fade})` : `rgba(120,200,255,${0.8 * fade})`; ctx.lineWidth = k % 2 ? 2 : 4.5;
      let ax = rnd(-190, 190), ay = rnd(-340, -20); ctx.beginPath(); ctx.moveTo(ax, ay);
      for (let i = 0; i < 6; i++) { ax += rnd(-50, 50); ay += rnd(-50, 50); ctx.lineTo(ax, ay); } ctx.stroke();
    }
    ctx.restore();
  }
  // dagger arm
  const ap = armPose(p);
  const tip = drawDaggerArm(ap, flash);
  if (st === 'magic') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(170,225,255,.95)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(tip[0], tip[1]);
    let bx = tip[0], by = tip[1]; for (let i = 0; i < 12; i++) { bx += rnd(-16, 16); by -= 70; ctx.lineTo(bx, by); } ctx.stroke(); ctx.restore();
  }
  // shield in hand (front side)
  if (!p.shield.out) {
    let sx = HAND[0] - ANCH[0], sy = HAND[1] - ANCH[1] + Math.sin(t * 0.06) * 3;
    if (st === 'throw') { const k = p.f / 12; sx += k < 0.35 ? -60 * (k / 0.35) : 90; sy += k < 0.35 ? -30 * (k / 0.35) : -10; }
    if (st === 'atk' && p.atk === 'run') { sx += 60; sy += 10; }
    if (st === 'atk' && p.atk === 'a1') { const k = p.f / ATK.a1.len, e = k < 0.3 ? k / 0.3 : k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25; sx -= 150 * e; sy -= 70 * e; }
    drawSaw(sx, sy, 74, p.shield.spin, st === 'throw' || (st === 'atk' && p.atk === 'run'), flash);
  }
  ctx.restore();
  ctx.restore();
}
// side-profile helmet so the mech looks where it's heading (front = +x)
function drawHelmet(fl) {
  ctx.save(); ctx.translate(12, -318);
  const W_ = fl ? '#fff' : null, dark = '#0c0806';
  ctx.lineCap = 'round';
  ctx.strokeStyle = W_ || '#7a3e1c'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(30, 16); ctx.quadraticCurveTo(14, 36, -8, 28); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,190,140,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(29, 13); ctx.quadraticCurveTo(14, 32, -8, 25); ctx.stroke();
  // shell
  ctx.beginPath(); ctx.moveTo(-24, 22); ctx.bezierCurveTo(-36, 4, -30, -24, -6, -30); ctx.bezierCurveTo(14, -34, 28, -22, 31, -9); ctx.lineTo(37, -6); ctx.lineTo(41, 6); ctx.lineTo(37, 19); ctx.lineTo(24, 25); ctx.lineTo(-6, 28); ctx.closePath();
  const g = ctx.createLinearGradient(0, -32, 0, 28); g.addColorStop(0, W_ || '#867668'); g.addColorStop(0.45, W_ || '#4c423c'); g.addColorStop(1, W_ || '#1c1714');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
  if (!fl) {
    ctx.fillStyle = 'rgba(126,62,24,.55)'; ctx.beginPath(); ctx.ellipse(-11, -12, 9, 6, 0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, 16, 7, 4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,200,.28)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(-4, -4, 24, -2.6, -1.0); ctx.stroke();
  }
  // crest ridge
  ctx.fillStyle = W_ || '#2a221e'; ctx.beginPath(); ctx.moveTo(-24, -12); ctx.quadraticCurveTo(-2, -42, 20, -27); ctx.lineTo(17, -22); ctx.quadraticCurveTo(-2, -33, -19, -8); ctx.closePath(); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
  // visor band
  ctx.fillStyle = W_ || '#141010'; ctx.beginPath(); ctx.moveTo(10, -13); ctx.lineTo(35, -9); ctx.lineTo(38, -1); ctx.lineTo(10, -1); ctx.closePath(); ctx.fill();
  // respirator snout with grille
  ctx.fillStyle = W_ || '#2c2622'; ctx.beginPath(); ctx.moveTo(21, 3); ctx.lineTo(42, 5); ctx.lineTo(39, 19); ctx.lineTo(21, 22); ctx.closePath(); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 2; for (const gx of [26, 31, 36]) { ctx.beginPath(); ctx.moveTo(gx, 6); ctx.lineTo(gx - 1, 19); ctx.stroke(); }
  // rivets
  ctx.fillStyle = W_ || '#a89880'; for (const [rx, ry] of [[-17, 19], [-5, 22], [7, 22], [-24, 2], [-20, -14]]) { ctx.beginPath(); ctx.arc(rx, ry, 2.4, 0, TAU); ctx.fill(); }
  // glowing eye, looking forward
  if (!fl) {
    ctx.globalCompositeOperation = 'lighter';
    const eg = ctx.createRadialGradient(28, -6, 1, 28, -6, 26); eg.addColorStop(0, 'rgba(255,90,50,.9)'); eg.addColorStop(0.3, 'rgba(255,30,10,.45)'); eg.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = eg; ctx.fillRect(2, -32, 52, 52);
    ctx.fillStyle = '#ffd0b0'; ctx.beginPath(); ctx.ellipse(28, -6, 7, 2.6, 0.08, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}
// ---------- procedural Warden (the painted sprite sheets were never shipped, so the mech is drawn in code) ----------
function pLeg(front, fl) {
  const dk = '#0c0806';
  const a = fl ? '#ffffff' : front ? '#5c4e44' : '#3c332d', b2 = fl ? '#ffffff' : front ? '#4a3f37' : '#2e2723';
  seg(0, 0, 10, 72, 30, 25, a, dk);
  seg(10, 72, 0, 128, 26, 20, b2, dk);
  if (!fl) { ctx.strokeStyle = front ? '#b8a890' : '#6a5e50'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-16, 14); ctx.lineTo(-8, 104); ctx.stroke(); }
  const g = ctx.createRadialGradient(4, 66, 3, 10, 72, 22); g.addColorStop(0, fl ? '#fff' : front ? '#d8a060' : '#8a6038'); g.addColorStop(1, fl ? '#ddd' : '#3a2008');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(10, 72, 21, 0, TAU); ctx.fill(); ctx.strokeStyle = dk; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = fl ? '#fff' : '#1a120c'; ctx.beginPath(); ctx.arc(10, 72, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = fl ? '#fff' : '#2a221d'; ctx.beginPath(); ctx.moveTo(22, 58); ctx.lineTo(50, 64); ctx.lineTo(24, 82); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fl ? '#fff' : front ? '#2e2620' : '#1e1814';
  ctx.beginPath(); ctx.moveTo(-34, 152); ctx.lineTo(-30, 126); ctx.lineTo(26, 120); ctx.lineTo(58, 136); ctx.lineTo(64, 152); ctx.closePath(); ctx.fill(); ctx.strokeStyle = dk; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = fl ? '#fff' : '#b8a890'; for (const tx of [40, 54]) { ctx.beginPath(); ctx.moveTo(tx, 140); ctx.lineTo(tx + 18, 152); ctx.lineTo(tx, 152); ctx.fill(); }
}
function pTorso(fl, p) {
  const dk = '#0c0806', C = c => fl ? '#ffffff' : c;
  // exhaust stacks
  seg(-86, -292, -100, -352, 13, 11, C('#3a302a'), dk); seg(-54, -300, -60, -342, 10, 9, C('#463a32'), dk);
  ctx.fillStyle = C('#140e0a'); ctx.beginPath(); ctx.ellipse(-100, -354, 14, 6, -0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(-60, -344, 11, 5, -0.1, 0, TAU); ctx.fill();
  if (!fl) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [sx, sy] of [[-100, -356], [-60, -346]]) { const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 22); sg.addColorStop(0, 'rgba(255,150,60,.55)'); sg.addColorStop(1, 'rgba(255,60,0,0)'); ctx.fillStyle = sg; ctx.fillRect(sx - 22, sy - 22, 44, 44); } ctx.restore(); }
  // hip skirt
  ctx.beginPath(); ctx.moveTo(-98, -178); ctx.lineTo(82, -182); ctx.lineTo(94, -128); ctx.lineTo(42, -110); ctx.lineTo(0, -124); ctx.lineTo(-44, -108); ctx.lineTo(-102, -128); ctx.closePath();
  let g = ctx.createLinearGradient(0, -182, 0, -108); g.addColorStop(0, C('#4a3e36')); g.addColorStop(1, C('#1a1512')); ctx.fillStyle = g; ctx.fill();
  if (!fl) { ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = grime(); ctx.fill(); ctx.restore(); }
  ctx.strokeStyle = dk; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-44, -176); ctx.lineTo(-44, -110); ctx.moveTo(0, -178); ctx.lineTo(0, -124); ctx.moveTo(42, -180); ctx.lineTo(42, -112); ctx.stroke();
  // barrel chest
  ctx.beginPath(); ctx.moveTo(-118, -214); ctx.bezierCurveTo(-132, -270, -110, -302, -60, -308); ctx.lineTo(56, -310); ctx.bezierCurveTo(102, -302, 118, -262, 110, -214); ctx.bezierCurveTo(102, -184, 78, -168, 40, -164); ctx.lineTo(-70, -164); ctx.bezierCurveTo(-100, -170, -114, -186, -118, -214); ctx.closePath();
  g = ctx.createLinearGradient(-110, -310, 100, -170); g.addColorStop(0, C('#93806e')); g.addColorStop(0.35, C('#5e4e43')); g.addColorStop(1, C('#241d19'));
  ctx.fillStyle = g; ctx.fill();
  if (!fl) {
    ctx.save(); ctx.globalAlpha = 0.75; ctx.fillStyle = grime(); ctx.fill(); ctx.restore();
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(126,58,20,.5)'; for (const [rx, ry, rw, rh] of [[-70, -240, 22, 12], [40, -200, 26, 10], [-20, -190, 16, 9], [70, -270, 12, 8]]) { ctx.beginPath(); ctx.ellipse(rx, ry, rw, rh, 0.3, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(110,50,16,.45)'; ctx.lineWidth = 3; for (const rx of [-40, 28, 66]) { ctx.beginPath(); ctx.moveTo(rx, -226); ctx.lineTo(rx - 2, -186); ctx.stroke(); }
    const ao = ctx.createLinearGradient(0, -240, 0, -164); ao.addColorStop(0, 'rgba(0,0,0,0)'); ao.addColorStop(1, 'rgba(0,0,0,.5)'); ctx.fillStyle = ao; ctx.fillRect(-140, -240, 280, 80);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,110,40,.4)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-124, -250); ctx.quadraticCurveTo(-124, -190, -96, -168); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,210,230,.2)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-60, -306); ctx.lineTo(60, -308); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-112, -230); ctx.quadraticCurveTo(0, -218, 108, -232); ctx.moveTo(-96, -190); ctx.quadraticCurveTo(0, -180, 96, -192); ctx.stroke();
    ctx.fillStyle = 'rgba(210,196,170,.6)'; for (const [rx, ry] of [[-96, -282], [-50, -296], [0, -298], [50, -296], [92, -280], [-104, -206], [100, -208], [-60, -176], [60, -176]]) { ctx.beginPath(); ctx.arc(rx, ry, 3, 0, TAU); ctx.fill(); }
    // belly furnace grille
    ctx.fillStyle = '#0c0806'; rr(ctx, -34, -204, 70, 22, 5); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(255,' + (110 + (Math.sin(frame * 0.2 + i) * 40 | 0)) + ',30,.75)'; ctx.fillRect(-28 + i * 13, -200, 7, 14); } ctx.restore();
  }
  ctx.strokeStyle = dk; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-118, -214); ctx.bezierCurveTo(-132, -270, -110, -302, -60, -308); ctx.lineTo(56, -310); ctx.bezierCurveTo(102, -302, 118, -262, 110, -214); ctx.bezierCurveTo(102, -184, 78, -168, 40, -164); ctx.lineTo(-70, -164); ctx.bezierCurveTo(-100, -170, -114, -186, -118, -214); ctx.stroke();
  // core housing
  g = ctx.createRadialGradient(4, -256, 4, 10, -250, 30); g.addColorStop(0, C('#e0a868')); g.addColorStop(1, C('#4a2a10'));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(10, -250, 28, 0, TAU); ctx.fill(); ctx.strokeStyle = dk; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = fl ? '#fff' : '#0a1420'; ctx.beginPath(); ctx.arc(10, -250, 18, 0, TAU); ctx.fill();
  if (!fl) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(140,220,255,' + (0.55 + Math.sin(frame * 0.12) * 0.2) + ')'; ctx.beginPath(); ctx.arc(10, -250, 12, 0, TAU); ctx.fill(); ctx.restore(); }
  // front shoulder and the stubby shield arm
  seg(66, -272, 108, -238, 24, 19, C('#4e4238'), dk); seg(108, -238, 90, -204, 19, 16, C('#5a4c42'), dk);
  ctx.beginPath(); ctx.ellipse(66, -278, 38, 28, 0.15, Math.PI, 0); ctx.lineTo(102, -266); ctx.lineTo(30, -266); ctx.closePath();
  g = ctx.createLinearGradient(30, -306, 100, -262); g.addColorStop(0, C('#8a7666')); g.addColorStop(1, C('#2e2620')); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = dk; ctx.lineWidth = 3; ctx.stroke();
  // great back pauldron (dagger shoulder)
  ctx.beginPath(); ctx.ellipse(-104, -268, 50, 42, -0.2, Math.PI * 0.92, Math.PI * 2.08); ctx.closePath();
  g = ctx.createLinearGradient(-150, -310, -60, -240); g.addColorStop(0, C('#9a8672')); g.addColorStop(0.5, C('#5a4a3e')); g.addColorStop(1, C('#221b17')); ctx.fillStyle = g; ctx.fill();
  if (!fl) { ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = grime(); ctx.fill(); ctx.restore(); }
  ctx.strokeStyle = dk; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = C('#c8b898'); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-104 + i * 22 - 6, -302 + Math.abs(i) * 6); ctx.lineTo(-104 + i * 30, -336 + Math.abs(i) * 12); ctx.lineTo(-104 + i * 22 + 6, -302 + Math.abs(i) * 6); ctx.fill(); }
}
// ---------- procedural dragon wing membrane ----------
function pWing(px, py, rot, sc, flapY, far) {
  ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(-sc, sc * flapY); ctx.translate(-24, -300);
  const tips = [[484, 130], [392, 262], [300, 214], [236, 322], [160, 268], [96, 350], [26, 300]];
  ctx.beginPath(); ctx.moveTo(26, 300); ctx.lineTo(40, 170); ctx.lineTo(54, 40); ctx.lineTo(150, 44); ctx.lineTo(300, 82); ctx.lineTo(420, 112); ctx.lineTo(484, 130);
  for (let i = 1; i < tips.length; i++) { const [ax, ay] = tips[i - 1], [bx, by] = tips[i], mx = (ax + bx) / 2, my = (ay + by) / 2; ctx.quadraticCurveTo(mx + (54 - mx) * 0.2, my + (40 - my) * 0.2, bx, by); }
  ctx.closePath();
  const g = ctx.createLinearGradient(54, 40, 300, 320); g.addColorStop(0, far ? '#0c0606' : '#341612'); g.addColorStop(1, far ? '#050303' : '#140707');
  ctx.fillStyle = g; ctx.fill();
  if (!far) { ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(220, 170, 10, 220, 170, 220); rg.addColorStop(0, 'rgba(255,60,20,.16)'); rg.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, 500, 360); ctx.restore(); }
  ctx.strokeStyle = '#050303'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = far ? '#080505' : '#40281f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [tx, ty] of [[392, 262], [236, 322], [96, 350]]) { ctx.beginPath(); ctx.moveTo(54, 44); ctx.quadraticCurveTo((54 + tx) / 2 + 24, (44 + ty) / 2 - 24, tx, ty); ctx.stroke(); }
  const arm = tube([[26, 300, 22], [40, 170, 18], [54, 40, 15], [150, 44, 12], [300, 82, 9], [420, 112, 6], [484, 130, 3]], far ? '#060405' : dragonPat(), 6);
  if (!far) { shadeTube(arm, 0.5, 0.35); spikesAlong(arm, 3, arm.length - 4, 4, 22, -0.3, 5); }
  spike(54, 30, -2.2, 46, 9);
  ctx.restore();
}
// ---------- procedural skies and screen backdrops ----------
function drawProcSky() {
  ctx.drawImage(BG.sky, 0, 0, W, H);
  drawLayer(BG.far, BG.farW, 0.15, 6);
  drawFiresFar();
}
function drawProcCave() {
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, '#0a0303'); g.addColorStop(0.6, '#2a0806'); g.addColorStop(1, '#5a1608'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, FLOOR + 10);
  for (const [par, col, n] of [[0.15, '#1e0805', 13], [0.35, '#110403', 11]]) {
    ctx.fillStyle = col;
    const span = 1800, off = ((cam.x * par) % span + span) % span;
    for (let k = -1; k < 2; k++) for (let i = 0; i < n; i++) {
      const sx = i * span / n + ((i * 73) % 60) + k * span - off;
      if (sx < -200 || sx > W + 200) continue;
      const w2 = 30 + (i * 37 % 40), h2 = (60 + (i * 53 % 110)) * (par > 0.2 ? 1.25 : 1), bh = 40 + (i * 29 % 90);
      ctx.beginPath(); ctx.moveTo(sx - w2, 0); ctx.lineTo(sx, h2); ctx.lineTo(sx + w2 * 0.7, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(sx + 60 - w2 * 1.4, FLOOR + 6); ctx.lineTo(sx + 60 - w2 * 0.3, FLOOR - bh); ctx.lineTo(sx + 60 + w2 * 0.4, FLOOR - bh * 0.8); ctx.lineTo(sx + 60 + w2 * 1.2, FLOOR + 6); ctx.fill();
    }
  }
}
function drawBackdrop(off, dim) {
  const cx = cam.x; cam.x = off; shx = shy = 0;
  if (stage === 2 && BG2.sky) drawFrostSky(); else { ctx.drawImage(BG.sky, 0, 0, W, H); drawLayer(BG.far, BG.farW, 0.15, 6); }
  const L = stage === 2 && BG2.sky ? BG2 : BG;
  drawLayer(L.mid, L.midW, 0.4);
  const FLR = L.floor, fo = ((off % L.floorW) + L.floorW) % L.floorW;
  for (let x = -fo; x < W; x += L.floorW) ctx.drawImage(FLR, 0, 0, FLR.width, FLR.height, x, FLOOR - 4, L.floorW, FLR.height / LQ);
  cam.x = cx;
  if (dim) { ctx.fillStyle = 'rgba(0,0,0,' + dim + ')'; ctx.fillRect(0, 0, W, H); }
}
const fakeWarden = (st, t) => ({ st, t, face: 1, flash: 0, power: 0, mount: null, pscale: 1, shield: { out: false, spin: t * 0.05 }, atk: 'a1', f: 0, h: 0, inv: 0 });
function drawTitleScene(t) {
  drawBackdrop(t * 0.5, 0);
  drawMech(fakeWarden('idle', t), W / 2 + 330, H - 34, MS * 1.15);
  drawRain();
}
// ---------- painted hero sprite (frames from the artist) ----------
const M2A = [221.5, 470.5], M2CHEST = [33.5, -278.5];
function m2frame(p) {
  const st = p.st;
  if (st === 'walk' || st === 'run') return ((p.t / (st === 'run' ? 5 : 9)) | 0) % 2 ? 'walk' : 'idle';
  if (st === 'atk') return p.f / ATK[p.atk].len < 0.34 ? 'slash' : 'idle';
  if (st === 'magic') return 'slash';
  if (st === 'jump' && p.jatk) return 'slash';
  return 'idle';
}
function drawMech2(p, x, y, sc) {
  const st = p.st, t = p.t, name = 'm2_' + m2frame(p) + (p.shield.out ? '_ns' : '');
  const img = IMG[name]; if (!img) return;
  const k = 0.412 * sc;
  let lean = 0, bob = 0, rot = 0, sqy = 1, lunge = 0, trail = null, stab = 0;
  if (st === 'idle' || st === 'ride') bob = Math.sin(t * 0.06) * 3;
  else if (st === 'walk' || st === 'run') { bob = -Math.abs(Math.sin(t * (st === 'run' ? 0.3 : 0.17))) * (st === 'run' ? 10 : 6); lean = st === 'run' ? 0.1 : 0.03; }
  else if (st === 'atk') {
    const A = ATK[p.atk], q = p.f / A.len;
    if (p.atk === 'a1') { // kneel and drive the blade forward
      const kn = q < 0.3 ? q / 0.3 : q < 0.78 ? 1 : 1 - (q - 0.78) / 0.22;
      sqy = 1 - 0.16 * kn; lean = q > 0.36 && q < 0.7 ? 0.12 : 0.04 * kn; lunge = q > 0.36 && q < 0.7 ? 40 : 0;
      if (q > 0.36 && q < 0.66) stab = 1 - (q - 0.36) / 0.3;
    } else if (p.atk === 'a2') { lean = q < 0.34 ? -0.08 : 0.12; lunge = q > 0.34 ? 26 : 0; if (q > 0.34 && q < 0.7) trail = { a0: -2.4, a1: lerp(-2.4, 0.9, (q - 0.34) / 0.36), r: 250 }; }
    else if (p.atk === 'a3') { lean = q < 0.3 ? 0.06 : -0.1; if (q > 0.3 && q < 0.7) trail = { a0: 1.1, a1: lerp(1.1, -1.4, (q - 0.3) / 0.4), r: 240, elec: true }; }
    else if (p.atk === 'run') { lean = 0.2; lunge = 30; stab = 0.8; }
  } else if (st === 'throw') { lean = p.f < 4 ? -0.08 : 0.14; lunge = p.f < 4 ? -10 : 20; }
  else if (st === 'jump') lean = p.vh > 0 ? -0.04 : 0.08;
  else if (st === 'land') { sqy = 1 - 0.12 * Math.max(0, 1 - t / 10); }
  else if (st === 'hurt') lean = -0.16;
  else if (st === 'fall' || st === 'down') rot = st === 'down' ? -1.45 : -Math.min(1.45, p.t * 0.08);
  else if (st === 'getup') rot = -1.45 * (1 - t / 16);
  else if (st === 'magic') { lean = -0.1 * Math.min(1, t / 12); bob = -Math.min(1, t / 12) * 10; }
  const flash = p.flash > 0 && p.flash % 2 === 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(p.face * k, k);
  if (rot) { ctx.translate(0, -200 * Math.min(1, Math.abs(rot) / 1.45)); ctx.translate(0, -20); ctx.rotate(rot); ctx.translate(0, 20); }
  ctx.translate(lunge, bob);
  ctx.scale(1, sqy);
  ctx.translate(0, -200); ctx.rotate(lean); ctx.translate(0, 200);
  if (p.mount) { ctx.save(); ctx.beginPath(); ctx.rect(-500, -700, 1000, 700 - 175); ctx.clip(); }
  ctx.drawImage(flash ? FL[name] : img, -M2A[0], -M2A[1]);
  if (!flash && RIM[name]) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4; ctx.drawImage(RIM[name], -M2A[0], -M2A[1]); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  if (p.mount) ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  // pulsing chest core
  const pulse = 0.22 + Math.sin(frame * 0.12) * 0.1 + (st === 'magic' ? 0.5 : 0);
  const cg = ctx.createRadialGradient(M2CHEST[0], M2CHEST[1], 3, M2CHEST[0], M2CHEST[1], 70); cg.addColorStop(0, `rgba(130,220,255,${pulse})`); cg.addColorStop(1, 'rgba(0,120,255,0)');
  ctx.fillStyle = cg; ctx.fillRect(M2CHEST[0] - 70, M2CHEST[1] - 70, 140, 140);
  // blade trails
  if (trail) {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a0 = lerp(trail.a0, trail.a1, i / n), a1 = lerp(trail.a0, trail.a1, (i + 1) / n);
      ctx.strokeStyle = trail.elec ? `rgba(120,200,255,${i / n * 0.75})` : `rgba(235,240,255,${i / n * 0.6})`; ctx.lineWidth = 10 + i * 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-40 + Math.cos(a0) * trail.r, -300 + Math.sin(a0) * trail.r); ctx.lineTo(-40 + Math.cos(a1) * trail.r, -300 + Math.sin(a1) * trail.r); ctx.stroke();
    }
  }
  if (stab > 0) {
    const g = ctx.createLinearGradient(60, 0, 440, 0); g.addColorStop(0, 'rgba(235,240,255,0)'); g.addColorStop(0.7, `rgba(235,240,255,${0.75 * stab})`); g.addColorStop(1, `rgba(255,255,255,${stab})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(60, -232); ctx.lineTo(440, -214); ctx.lineTo(60, -196); ctx.closePath(); ctx.fill();
  }
  // electrified overcharge
  if (p.power > 0 || (st === 'magic' && t > 20)) {
    const fade = p.power > 0 ? Math.min(1, p.power / 40) : 1;
    const ag = ctx.createRadialGradient(0, -230, 20, 0, -230, 420); ag.addColorStop(0, `rgba(120,200,255,${0.38 * fade})`); ag.addColorStop(1, 'rgba(40,80,255,0)');
    ctx.fillStyle = ag; ctx.fillRect(-440, -660, 880, 700);
    ctx.globalAlpha = (0.12 + Math.random() * 0.14) * fade; ctx.drawImage(FL[name], -M2A[0], -M2A[1]); ctx.globalAlpha = 1;
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 ? `rgba(255,255,255,${0.9 * fade})` : `rgba(120,200,255,${0.8 * fade})`; ctx.lineWidth = i % 2 ? 3 : 7;
      let ax = rnd(-220, 220), ay = rnd(-440, -30); ctx.beginPath(); ctx.moveTo(ax, ay);
      for (let j = 0; j < 6; j++) { ax += rnd(-70, 70); ay += rnd(-70, 70); ctx.lineTo(ax, ay); } ctx.stroke();
    }
  }
  if (st === 'magic') { ctx.strokeStyle = 'rgba(170,225,255,.95)'; ctx.lineWidth = 7; ctx.beginPath(); let bx = -150, by = -470; ctx.moveTo(bx, by); for (let i = 0; i < 12; i++) { bx += rnd(-24, 24); by -= 90; ctx.lineTo(bx, by); } ctx.stroke(); }
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
function handWorld(p) { const k = p.pscale || 1; return IMG.m2_idle ? [p.x + p.face * 79 * k, p.h + 112 * k] : [p.x + p.face * 52 * k, p.h + SHIELD_H * k]; }
function drawShieldWorld(p) {
  const s = p.shield; if (!s.out) return;
  const [hx, hh] = handWorld(p);
  const x0 = SX(hx), y0 = SY(p.z, hh), x1 = SX(s.x), y1 = SY(s.z, s.h);
  // chain
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, d / 9 | 0), ang = Math.atan2(y1 - y0, x1 - x0);
  for (let i = 0; i <= n; i++) {
    const u = i / n, sag = Math.sin(u * Math.PI) * Math.min(18, d * 0.05) * (s.ret ? 1.4 : 0.6);
    const cx = lerp(x0, x1, u), cy = lerp(y0, y1, u) + sag;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang + (i % 2 ? Math.PI / 2 : 0));
    ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 3, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#a89478'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 3, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // afterimages + blade
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x1, y1, 4, x1, y1, 60); g.addColorStop(0, 'rgba(255,170,80,.45)'); g.addColorStop(1, 'rgba(255,80,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x1 - 60, y1 - 60, 120, 120);
  ctx.strokeStyle = 'rgba(255,190,110,.35)'; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - (s.ret ? sgn(x0 - x1) : s.dir) * 50, y1); ctx.stroke();
  ctx.restore();
  if (IMG.shield2) { const d = 88 * (s.sc || 1); ctx.save(); ctx.translate(x1, y1); ctx.rotate(s.spin); ctx.drawImage(IMG.shield2, -d / 2, -d / 2, d, d); ctx.restore(); }
  else { ctx.save(); ctx.translate(x1, y1); ctx.scale(0.5 * MS * (s.sc || 1), 0.5 * MS * 0.92 * (s.sc || 1)); drawSaw(0, 0, 74, s.spin, true, false); ctx.restore(); }
}
const SAW_BLADES = Array.from({ length: 10 }, (_, i) => { seed = 500 + i * 13; return Array.from({ length: 9 }, () => srnd()); });
function drawSaw(x, y, r, ang, hot, flash) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const n = SAW_BLADES.length, gore = (P && P.gore) || 0;
  // dark hellfire trailing the blades
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const fi = hot ? 1 : 0.5;
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU;
    for (let k = 0; k < 4; k++) {
      const aa = a0 - k * 0.12, rr2 = r * (1.28 + k * 0.03) + Math.sin(frame * 0.6 + i * 2 + k) * 3;
      const fx = Math.cos(aa) * rr2, fy = Math.sin(aa) * rr2, fr = r * (0.26 - k * 0.045) * (0.8 + Math.sin(frame * 0.8 + i + k * 2) * 0.25);
      const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
      g.addColorStop(0, k === 0 ? `rgba(255,170,80,${0.8 * fi})` : `rgba(230,${70 - k * 12},10,${0.7 * fi})`); g.addColorStop(0.55, `rgba(150,10,0,${0.45 * fi})`); g.addColorStop(1, 'rgba(60,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
    }
  }
  const ring = ctx.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 1.55); ring.addColorStop(0, `rgba(200,20,0,${0.35 * fi})`); ring.addColorStop(1, 'rgba(80,0,0,0)');
  ctx.fillStyle = ring; ctx.beginPath(); ctx.arc(0, 0, r * 1.55, 0, TAU); ctx.fill();
  ctx.restore();
  // jagged blackened blades
  for (let i = 0; i < n; i++) {
    const J = SAW_BLADES[i];
    ctx.save(); ctx.rotate(i / n * TAU + J[0] * 0.08);
    const len = r * (1.22 + J[1] * 0.16);
    ctx.beginPath(); ctx.moveTo(r * 0.7, -r * 0.2);
    // leading edge: ragged teeth
    for (let k = 1; k <= 4; k++) { const u = k / 5; ctx.lineTo(lerp(r * 0.7, len, u) - r * 0.03, -r * (0.2 + 0.05 * Math.sin(u * 3)) - r * (0.09 + J[k + 1] * 0.08)); ctx.lineTo(lerp(r * 0.7, len, u + 0.1), -r * (0.16 - u * 0.12)); }
    ctx.lineTo(len + r * 0.08, -r * 0.08); // hooked tip
    ctx.lineTo(len - r * 0.04, r * 0.04);
    // trailing edge: notched
    ctx.lineTo(len - r * 0.14, r * (0.1 + J[6] * 0.05)); ctx.lineTo(len - r * 0.2, r * 0.05); ctx.lineTo(lerp(r * 0.7, len, 0.45), r * (0.16 + J[7] * 0.06)); ctx.lineTo(lerp(r * 0.7, len, 0.35), r * 0.1); ctx.lineTo(r * 0.7, r * 0.2);
    ctx.closePath();
    const bg = ctx.createLinearGradient(r * 0.7, -r * 0.3, r * 0.9, r * 0.25);
    bg.addColorStop(0, flash ? '#fff' : '#6a6266'); bg.addColorStop(0.3, flash ? '#fff' : '#2c272a'); bg.addColorStop(1, flash ? '#ddd' : '#08070a');
    ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5; ctx.stroke();
    if (!flash) {
      if (gore > 0.02) { ctx.fillStyle = `rgba(120,0,0,${gore * 0.7})`; ctx.fill(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,50,10,${hot ? 0.65 : 0.35})`; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  // black iron disc
  ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, TAU);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r * 0.9);
  g.addColorStop(0, flash ? '#fff' : '#4a4446'); g.addColorStop(0.45, flash ? '#fff' : '#1c1819'); g.addColorStop(1, flash ? '#ddd' : '#060505');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.stroke();
  if (!flash) {
    // spikes ring
    ctx.fillStyle = '#0c0a0b';
    for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate(i / 8 * TAU + 0.2); ctx.beginPath(); ctx.moveTo(r * 0.5, -6); ctx.lineTo(r * 0.72, 0); ctx.lineTo(r * 0.5, 6); ctx.fill(); ctx.restore(); }
    // glowing red rune circle + sigil
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.55 + Math.sin(frame * 0.12) * 0.2 + (hot ? 0.25 : 0);
    ctx.strokeStyle = `rgba(255,30,10,${pulse})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a1 = i / 3 * TAU - Math.PI / 2, a2 = (i + 1) / 3 * TAU - Math.PI / 2; ctx.moveTo(Math.cos(a1) * r * 0.6, Math.sin(a1) * r * 0.6); ctx.lineTo(Math.cos(a2 + TAU / 6) * r * 0.6, Math.sin(a2 + TAU / 6) * r * 0.6); }
    ctx.stroke();
    for (let i = 0; i < 12; i++) { const an = i / 12 * TAU; ctx.fillStyle = `rgba(255,40,10,${pulse * 0.8})`; ctx.fillRect(Math.cos(an) * r * 0.7 - 1.5, Math.sin(an) * r * 0.7 - 1.5, 3, 3); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(200,190,200,.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * 0.78, -2.5, -0.9); ctx.stroke();
  }
  // spiked hub with a slit eye
  ctx.fillStyle = flash ? '#fff' : '#0a0809'; ctx.beginPath();
  for (let i = 0; i < 12; i++) { const an = i / 12 * TAU, rr2 = i % 2 ? r * 0.2 : r * 0.32; ctx.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2); } ctx.closePath(); ctx.fill();
  if (!flash) {
    ctx.save(); ctx.rotate(-ang); ctx.globalCompositeOperation = 'lighter';
    const eg = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 0.3); eg.addColorStop(0, 'rgba(255,80,30,.95)'); eg.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = eg; ctx.fillRect(-r * 0.3, -r * 0.3, r * 0.6, r * 0.6);
    ctx.fillStyle = '#ffd0a0'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.04, r * 0.13, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// ---------- humanoid rig (demons, brute, colossus) ----------
const SHADE = {};
function shades(hex) {
  if (SHADE[hex]) return SHADE[hex];
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (k, add) => `rgb(${Math.min(255, r * k + add) | 0},${Math.min(255, g * k + add * 0.8) | 0},${Math.min(255, b * k + add * 0.7) | 0})`;
  return (SHADE[hex] = [f(0.35, 0), f(1, 0), f(1.35, 26), f(0.55, 0)]);
}
let GRIME = null;
function grime() {
  if (GRIME) return GRIME;
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  seed = 901;
  for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(0,0,0,${0.08 + srnd() * 0.25})`; x.fillRect(srnd() * 96, srnd() * 96, 1 + srnd() * 3, 1 + srnd() * 2); }
  for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(${srnd() < 0.5 ? '255,230,210' : '0,0,0'},${0.08 + srnd() * 0.12})`; x.lineWidth = 0.7; x.beginPath(); const a = srnd() * 96, b = srnd() * 96; x.moveTo(a, b); x.lineTo(a + srnd() * 14 - 7, b + srnd() * 14 - 7); x.stroke(); }
  for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(90,20,10,${0.06 + srnd() * 0.12})`; x.beginPath(); x.arc(srnd() * 96, srnd() * 96, 2 + srnd() * 5, 0, TAU); x.fill(); }
  GRIME = ctx.createPattern(c, 'repeat'); return GRIME;
}
function seg(x1, y1, x2, y2, w1, w2, fill, stroke) {
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a);
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1, y1 + ny * w1); ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
  ctx.arc(x2, y2, w2, a + Math.PI / 2, a - Math.PI / 2, true);
  ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
  ctx.arc(x1, y1, w1, a - Math.PI / 2, a + Math.PI / 2, true);
  ctx.closePath();
  if (typeof fill === 'string' && fill[0] === '#' && fill.length === 7) {
    const sh = shades(fill), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, w = Math.max(w1, w2);
    const g = ctx.createLinearGradient(mx - nx * w, my - ny * w, mx + nx * w, my + ny * w);
    g.addColorStop(0, sh[0]); g.addColorStop(0.3, sh[1]); g.addColorStop(0.52, sh[2]); g.addColorStop(0.75, sh[1]); g.addColorStop(1, sh[3]);
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = grime(); ctx.fill(); ctx.restore();
  } else { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}
const pt = (x, y, a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];
const PAL = {
  rime: { skin: '#2c3a4a', arm: '#1e2a38', plate: '#6a8aa6', hi: '#bfe0f4', cloth: '#1a3050', eye: '120,220,255', horn: '#e8f4ff', metal: '#a8c8e0', cape: '#1a3a5a', cape2: '#06101c' },
  frost_demon: { skin: '#3a4452', arm: '#2a323e', plate: '#4c5a6a', hi: '#8aa4b8', cloth: '#163050', eye: '90,200,255', horn: '#e0ecf4', metal: '#9ab0c0', cape: '#12304a', cape2: '#040c16' },
  frost_brute: { skin: '#40506a', arm: '#304058', plate: '#4a5468', hi: '#9ab4cc', cloth: '#102848', eye: '140,230,255', horn: '#f0f8ff', metal: '#a0b4c8', cape: '#10284a', cape2: '#040a14' },
  demon: { skin: '#3a2a2c', arm: '#2a2224', plate: '#4a3c3a', hi: '#7a5e52', cloth: '#5a120e', eye: '255,40,10', horn: '#d9ccb0', metal: '#8a8682' },
  brute: { skin: '#4a2020', arm: '#3a1c1c', plate: '#3e3436', hi: '#8a6a56', cloth: '#3a0c0a', eye: '255,120,10', horn: '#e8dcc0', metal: '#9a948c' },
  colossus: { skin: '#2a221e', arm: '#3a2e26', plate: '#4a3a2e', hi: '#7a5a3e', cloth: '#2a0a08', eye: '255,140,30', horn: '#2a2220', metal: '#7a6a5a' },
};
function humanPose(e) {
  const t = e.t, st = e.st;
  const P_ = { lean: 0, bob: 0, legF: 0, legB: 0, knF: 0.1, knB: 0.1, armF: 0.4, elF: -0.6, armB: -0.2, elB: -0.5, wep: 0, rot: 0, head: 0 };
  if (st === 'walk' || st === 'intro' || st === 'charge') {
    const ph = t * (st === 'charge' ? 0.32 : 0.16) + e.ai;
    P_.legF = Math.sin(ph) * 0.45; P_.legB = -Math.sin(ph) * 0.45; P_.knF = 0.2 + Math.max(0, Math.cos(ph)) * 0.6; P_.knB = 0.2 + Math.max(0, -Math.cos(ph)) * 0.6;
    P_.bob = -Math.abs(Math.sin(ph)) * 3; P_.armB = -Math.sin(ph) * 0.4; P_.armF = 0.4 + Math.sin(ph) * 0.2; P_.lean = st === 'charge' ? 0.35 : 0.08;
  } else if (st === 'wind' || st === 'slamW' || st === 'swipeW' || st === 'chargeW') {
    const k = Math.min(1, e.t / 14);
    P_.armF = lerp(0.4, -2.6, k); P_.elF = -0.3; P_.lean = -0.12 * k; P_.legF = 0.35; P_.legB = -0.3; P_.knF = 0.3; P_.armB = lerp(-0.2, -2.3, k * (e.kind === 'colossus' ? 1 : 0.2));
    if (st === 'swipeW') { P_.armF = lerp(0.4, -1.4, k); P_.armB = 0.6; P_.lean = -0.2 * k; }
    if (st === 'chargeW') { P_.lean = 0.3 * k; P_.armF = 0.9; P_.armB = 0.9; P_.knF = 0.6; P_.knB = 0.6; }
  } else if (st === 'strike' || st === 'slam' || st === 'swipe') {
    const k = Math.min(1, e.t / 5);
    P_.armF = lerp(-2.6, 1.3, k); P_.elF = -0.1; P_.lean = 0.25 * k; P_.legF = 0.55; P_.legB = -0.45; P_.knF = 0.4; P_.bob = 4 * k;
    if (st === 'slam') { P_.armB = lerp(-2.3, 1.2, k); P_.knB = 0.6; P_.bob = 14 * k; }
    if (st === 'swipe') { P_.armF = lerp(-1.4, 1.8, k); P_.elF = 0; P_.armB = 0.4; }
  } else if (st === 'hurt' || st === 'stagger') { P_.lean = -0.3; P_.armF = -0.4; P_.armB = -0.8; P_.head = -0.3; P_.legF = 0.2; P_.knB = 0.3; }
  else if (st === 'fall' || st === 'down' || st === 'dying') { P_.rot = st === 'down' ? -1.5 : Math.max(-1.5, -e.t * 0.09); P_.armF = -1.8; P_.armB = -2.2; P_.legF = 0.4; P_.knF = 0.5; if (st === 'dying') P_.rot = Math.min(0, -e.t * 0.01); }
  else if (st === 'getup') { P_.rot = -1.5 * (1 - e.t / 18); P_.knF = 1; P_.knB = 1.2; }
  else if (st === 'rise') { const k = Math.min(1, e.t / 60); P_.armF = -2.4 + Math.sin(e.t * 0.3) * 0.4; P_.armB = -2.1 + Math.cos(e.t * 0.3) * 0.4; P_.elF = -0.4; P_.elB = -0.5; P_.lean = -0.2 * (1 - k); P_.head = -0.3 * (1 - k); }
  else { P_.bob = Math.sin(t * 0.07) * 1.5; P_.armF = 0.5 + Math.sin(t * 0.07) * 0.05; }
  return P_;
}
function drawHumanoid(e, x, y, part) {
  const pal = (e.frost && PAL['frost_' + e.kind]) || PAL[e.kind] || PAL.demon, s = e.T.scale, P_ = humanPose(e);
  const fl = e.flash > 7 || (e.flash > 0 && e.flash % 2 === 0);
  ctx.save(); ctx.translate(x, y); ctx.scale(e.face * s, s);
  if (P_.rot) { ctx.translate(0, -20); ctx.rotate(P_.rot); }
  const hipY = -72 + P_.bob, hip = [0, hipY];
  const dark = '#0a0607';
  const C = fl ? { skin: '#fff', arm: '#eee', plate: '#fff', hi: '#fff', cloth: '#fff', metal: '#fff', horn: '#fff' } : e.charred ? CHAR : pal;
  // legs
  const legDraw = (a, kn, front) => {
    const knee = pt(hip[0] + (front ? 6 : -6), hip[1], a, 38), foot = pt(knee[0], knee[1], a - kn, 36);
    seg(hip[0] + (front ? 6 : -6), hip[1], knee[0], knee[1], 13, 10, front ? C.skin : C.arm, dark);
    seg(knee[0], knee[1], foot[0], foot[1], 11, 8, front ? C.plate : C.arm, dark);
    // knee spike & boot
    ctx.fillStyle = C.plate; ctx.beginPath(); ctx.arc(knee[0], knee[1], 7, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(knee[0] + 4, knee[1] - 4); ctx.lineTo(knee[0] + 16, knee[1] - 2); ctx.lineTo(knee[0] + 5, knee[1] + 4); ctx.fillStyle = C.horn; ctx.fill();
    ctx.fillStyle = dark; rr(ctx, foot[0] - 9, foot[1] - 5, 24, 10, 4); ctx.fill();
  };
  // back arm
  const shY = hipY - 52;
  const torsoTop = [Math.sin(P_.lean) * 52, hipY - Math.cos(P_.lean) * 52];
  const shB = [torsoTop[0] - 10, torsoTop[1] + 6], shF = [torsoTop[0] + 12, torsoTop[1] + 6];
  const armDraw = (sh, a, el, front) => {
    const elb = pt(sh[0], sh[1], a, 32), hand = pt(elb[0], elb[1], a + el, 30);
    seg(sh[0], sh[1], elb[0], elb[1], 12, 9.5, front ? C.skin : C.arm, dark);
    seg(elb[0], elb[1], hand[0], hand[1], 11, 8, front ? C.plate : C.arm, dark);
    // bracer spikes
    ctx.fillStyle = C.horn; ctx.beginPath(); ctx.moveTo(elb[0], elb[1]); ctx.lineTo(elb[0] - 10, elb[1] - 6); ctx.lineTo(elb[0] - 2, elb[1] + 5); ctx.fill();
    ctx.fillStyle = C.skin; ctx.beginPath(); ctx.arc(hand[0], hand[1], e.kind === 'colossus' ? 12 : 7, 0, TAU); ctx.fill(); ctx.stroke();
    return { hand, ang: a + el };
  };
  // cape behind
  if (e.kind !== 'colossus' && part !== 'lower') {
    if (fl) ctx.fillStyle = '#fff'; else { const cg = ctx.createLinearGradient(-40, hipY - 50, 0, 0); cg.addColorStop(0, pal.cape || '#3a0c08'); cg.addColorStop(1, pal.cape2 || '#120403'); ctx.fillStyle = cg; }
    ctx.beginPath(); ctx.moveTo(shB[0] - 6, shB[1]); ctx.quadraticCurveTo(-40 - Math.sin(e.t * 0.1) * 6, hipY + 10, -30 + Math.sin(e.t * 0.13) * 8, -6);
    for (let i = 0; i < 5; i++) ctx.lineTo(-30 + i * 9 + Math.sin(e.t * 0.2 + i) * 3, i % 2 ? -18 : -2);
    ctx.lineTo(shF[0] - 14, hipY); ctx.fill();
  }
  if (part !== 'lower') armDraw(shB, P_.armB, P_.elB, false);
  if (part !== 'upper') legDraw(P_.legB, P_.knB, false);
  if (part === 'lower') { // severed at the waist
    ctx.fillStyle = dark; ctx.fillRect(-20, hipY - 6, 40, 9);
    ctx.fillStyle = C.cloth; ctx.beginPath(); ctx.moveTo(-14, hipY + 2); ctx.lineTo(14, hipY + 2); ctx.lineTo(10, hipY + 30); ctx.lineTo(2, hipY + 24); ctx.lineTo(-6, hipY + 32); ctx.lineTo(-12, hipY + 22); ctx.fill();
    gash(0, hipY - 6, 20, 8);
  } else {
  // torso
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(-P_.lean * -1 * 0 + P_.lean);
  const tg = ctx.createLinearGradient(-20, -60, 24, 0); tg.addColorStop(0, C.hi); tg.addColorStop(0.4, C.plate); tg.addColorStop(1, C.skin);
  ctx.fillStyle = tg; ctx.beginPath();
  ctx.moveTo(-18, 2); ctx.lineTo(-26, -40); ctx.lineTo(-22, -58); ctx.lineTo(24, -60); ctx.lineTo(30, -40); ctx.lineTo(18, 2); ctx.closePath(); ctx.fill();
  if (!fl) {
    ctx.save(); ctx.globalAlpha = 0.7; ctx.fillStyle = grime(); ctx.fill(); ctx.restore();
    // ambient occlusion low on the torso, firelight rim on the back edge
    const ao = ctx.createLinearGradient(0, -60, 0, 2); ao.addColorStop(0, 'rgba(0,0,0,0)'); ao.addColorStop(1, 'rgba(0,0,0,.45)'); ctx.fillStyle = ao; ctx.fill();
    ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = stage === 2 ? 'rgba(130,200,255,.4)' : 'rgba(255,110,40,.45)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-28, -42); ctx.lineTo(-20, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,220,210,.18)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-22, -60); ctx.lineTo(24, -62); ctx.stroke();
    ctx.restore();
    // abdominal plates & rivets
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.5;
    for (let r = 0; r < 3; r++) { ctx.beginPath(); ctx.moveTo(-14 + r, -26 + r * 9); ctx.quadraticCurveTo(2, -22 + r * 9, 20 - r, -27 + r * 9); ctx.stroke(); }
    ctx.fillStyle = 'rgba(200,190,170,.5)'; for (const [rx, ry] of [[-18, -50], [22, -52], [-16, -8], [16, -8]]) { ctx.beginPath(); ctx.arc(rx, ry, 1.8, 0, TAU); ctx.fill(); }
  }
  ctx.strokeStyle = dark; ctx.lineWidth = 2.5; ctx.stroke();
  // plate lines & rune
  ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, -30); ctx.lineTo(26, -32); ctx.moveTo(-16, -14); ctx.lineTo(22, -15); ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  const rg = ctx.createRadialGradient(4, -38, 1, 4, -38, e.kind === 'colossus' ? 13 : 12);
  rg.addColorStop(0, `rgba(${pal.eye},.9)`); rg.addColorStop(1, `rgba(${pal.eye},0)`); ctx.fillStyle = rg; ctx.fillRect(-24, -64, 56, 52);
  if (e.kind === 'colossus') { // molten seams
    ctx.strokeStyle = `rgba(${pal.eye},${0.5 + Math.sin(frame * 0.1) * 0.2})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, -50); ctx.lineTo(-4, -30); ctx.lineTo(-12, -10); ctx.moveTo(14, -54); ctx.lineTo(8, -26); ctx.lineTo(16, -6); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  // belt + loincloth
  ctx.fillStyle = dark; ctx.fillRect(-20, -6, 40, 9);
  ctx.fillStyle = C.metal; ctx.beginPath(); ctx.arc(0, -2, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = C.cloth; ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(14, 2); ctx.lineTo(10 + Math.sin(e.t * 0.15) * 3, 30); ctx.lineTo(2, 24); ctx.lineTo(-6, 32); ctx.lineTo(-12, 22); ctx.fill();
  // pauldrons with spikes
  for (const [px, sz] of [[-20, 15], [24, 17]]) {
    ctx.fillStyle = C.plate; ctx.beginPath(); ctx.ellipse(px, -56, sz, sz * 0.75, 0, Math.PI, 0); ctx.lineTo(px + sz, -50); ctx.lineTo(px - sz, -50); ctx.fill(); ctx.strokeStyle = dark; ctx.stroke();
    ctx.fillStyle = C.horn;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(px + i * 8 - 3, -62 - Math.abs(i) * -2); ctx.lineTo(px + i * 10, -80 + Math.abs(i) * 6); ctx.lineTo(px + i * 8 + 3, -62); ctx.fill(); }
  }
  // head (or a bleeding stump)
  if (!e.headless) { ctx.save(); ctx.translate(4, -64); ctx.rotate(P_.head); drawDemonHead(e.kind, pal, C, fl, e.st); ctx.restore(); }
  else { ctx.fillStyle = '#3a0604'; ctx.beginPath(); ctx.ellipse(4, -62, 9, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a1408'; ctx.beginPath(); ctx.ellipse(4, -63, 6, 3, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
  if (part === 'upper') gash(0, hipY + 2, 20, 8);
  }
  // front leg & arm (with weapon)
  if (part !== 'upper') legDraw(P_.legF, P_.knF, true);
  if (part === 'lower') { ctx.restore(); return; }
  const arm = armDraw(shF, P_.armF, P_.elF, true);
  if (e.kind !== 'colossus') drawWeapon(arm.hand, arm.ang, e.kind === 'brute', fl, e.st === 'strike');
  else { // giant molten fist
    ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createRadialGradient(arm.hand[0], arm.hand[1], 2, arm.hand[0], arm.hand[1], 22);
    fg.addColorStop(0, `rgba(${pal.eye},${e.st.includes('W') ? 0.9 : 0.35})`); fg.addColorStop(1, `rgba(${pal.eye},0)`); ctx.fillStyle = fg; ctx.fillRect(arm.hand[0] - 24, arm.hand[1] - 24, 48, 48);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (e.kind === 'rime') drawRimeShield(e, fl);
  ctx.restore();
  ctx.globalAlpha = 1;
}
const CHAR = { skin: '#151010', arm: '#0e0a0a', plate: '#1c1515', hi: '#2c2220', cloth: '#0a0606', metal: '#262020', horn: '#2c2622' };
function gash(x, y, w, h) { // raw torn flesh with spine
  ctx.fillStyle = '#4a0402'; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#9a1208'; ctx.beginPath(); ctx.ellipse(x, y - 1, w * 0.75, h * 0.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8dcc4'; ctx.beginPath(); ctx.ellipse(x - 2, y - 1, w * 0.18, h * 0.45, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#6a0804'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let i = -2; i <= 2; i++) { ctx.moveTo(x + i * w * 0.35, y + h * 0.5); ctx.lineTo(x + i * w * 0.35 + Math.sin(frame * 0.1 + i) * 2, y + h * 0.5 + 6 + Math.abs(i) * 2); }
  ctx.stroke();
}
function drawDemonHead(kind, pal, C, fl, st) {
  const dark = '#0a0607';
  if (!fl && kind !== 'colossus') { // bony jaw and teeth under the helm
    ctx.fillStyle = '#b8a890'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -2); ctx.lineTo(15, 8); ctx.lineTo(4, 10); ctx.closePath(); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#e8dcc0'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(5 + i * 3, 0); ctx.lineTo(6.5 + i * 3, 5); ctx.lineTo(8 + i * 3, 0); ctx.fill(); }
    ctx.fillStyle = '#3a0a06'; ctx.fillRect(4, 4.5, 11, 1.5);
  }
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-12, -20); ctx.quadraticCurveTo(0, -32, 14, -20); ctx.lineTo(16, -6); ctx.lineTo(10, -2); ctx.lineTo(-6, 2);
  if (fl) { ctx.fillStyle = '#fff'; ctx.fill(); }
  else {
    const hg2 = ctx.createRadialGradient(4, -22, 2, 0, -12, 22); hg2.addColorStop(0, '#4a3c3a'); hg2.addColorStop(0.55, '#1e1618'); hg2.addColorStop(1, '#080506');
    ctx.fillStyle = hg2; ctx.fill(); ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = grime(); ctx.fill(); ctx.restore();
    ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,110,40,.4)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-13, -2); ctx.lineTo(-12, -20); ctx.stroke(); ctx.restore();
  }
  ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
  if (kind !== 'colossus') {
    const hs = kind === 'brute' ? 1.4 : 1;
    const hgr = ctx.createLinearGradient(0, -20, 0, -60 * hs); hgr.addColorStop(0, '#2a1a14'); hgr.addColorStop(1, C.horn);
    ctx.fillStyle = hgr;
    ctx.beginPath(); ctx.moveTo(-8, -22); ctx.quadraticCurveTo(-34 * hs, -30 * hs, -26 * hs, -62 * hs); ctx.quadraticCurveTo(-22 * hs, -38 * hs, -2, -27); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -24); ctx.quadraticCurveTo(30 * hs, -36 * hs, 20 * hs, -66 * hs); ctx.quadraticCurveTo(22 * hs, -40 * hs, 2, -28); ctx.fill();
    if (!fl) { ctx.strokeStyle = 'rgba(40,24,16,.7)'; ctx.lineWidth = 1.2; for (let i = 1; i < 6; i++) { const u = i / 6; ctx.beginPath(); ctx.moveTo(lerp(-8, -26 * hs, u) - 3, lerp(-22, -62 * hs, u) + 2); ctx.lineTo(lerp(-2, -26 * hs, u) + 3, lerp(-27, -62 * hs, u)); ctx.moveTo(lerp(8, 20 * hs, u) + 3, lerp(-24, -66 * hs, u) + 2); ctx.lineTo(lerp(2, 20 * hs, u) - 3, lerp(-28, -66 * hs, u)); ctx.stroke(); } }
  } else {
    ctx.fillStyle = C.plate; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 6 - 3, -26); ctx.lineTo(i * 7, -40 - (2 - Math.abs(i)) * 5); ctx.lineTo(i * 6 + 3, -26); ctx.fill(); }
  }
  ctx.globalCompositeOperation = 'lighter';
  const eyeA = st === 'wind' || st === 'slamW' || st === 'swipeW' || st === 'chargeW' ? 1 : st === 'dead' ? 0.35 : 0.75;
  ctx.fillStyle = `rgba(${pal.eye},${eyeA})`; ctx.fillRect(2, -16, 12, 3.5);
  const eg = ctx.createRadialGradient(8, -14, 1, 8, -14, 14); eg.addColorStop(0, `rgba(${pal.eye},${eyeA * 0.7})`); eg.addColorStop(1, `rgba(${pal.eye},0)`); ctx.fillStyle = eg; ctx.fillRect(-8, -30, 32, 32);
  ctx.globalCompositeOperation = 'source-over';
  // ragged neck
  ctx.fillStyle = '#6a0c06'; ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(8, 4); ctx.lineTo(5, 9); ctx.lineTo(1, 6); ctx.lineTo(-3, 10); ctx.closePath(); ctx.fill();
}
function screenSplat(t, n) {
  if (Math.abs(t.x - P.x) > 280) return;
  for (let i = 0; i < n; i++) screenBlood.push({ x: rnd(60, W - 60), y: rnd(60, H - 140), r: rnd(18, 46), life: 170, seed: Math.random() * 100 });
}
function boneBurst(t, dir) { // a dead soul shatters into gold glitter
  const sc = t.T.scale;
  for (let i = 0; i < 70; i++) { const an = rnd(0, TAU), sp = rnd(1, 7); parts.push({ type: 'glitter', x: t.x, z: t.z, h: t.h + rnd(40, 140) * sc, vx: Math.cos(an) * sp + dir * 1.5, vz: rnd(-1, 1), vh: Math.sin(an) * sp + 2, life: rnd(60, 130), max: 130, size: rnd(1.5, 4.5) }); }
  for (let i = 0; i < 14; i++) parts.push({ type: 'wisp', x: t.x + rnd(-30, 30), z: t.z, h: t.h + rnd(20, 150), vx: rnd(-1, 1), vz: 0, vh: rnd(0.5, 2), life: 60, max: 60, size: rnd(10, 20) });
  parts.push({ type: 'soulfx', x: t.x, z: t.z, h: t.h + 130 * sc, vx: 0, vz: 0, vh: 1.2, face: t.face, sc, life: 110, max: 110 });
  ring(t.x, t.z, 90, '210,225,240');
  sfx('shatter', 1); sfx('wail', 0.5); hitstop = Math.max(hitstop, 6);
}
function bisect(t, dir) {
  if (t.bisected || t.headless) return;
  t.bisected = true; t.neckT = 160; t.waist = true;
  const sc = t.T.scale;
  const ghost = { kind: t.kind, T: t.T, face: t.face, st: 'hurt', t: t.t, ai: t.ai, flash: 0, headless: false, charred: t.charred };
  parts.push({ type: 'torso', ent: ghost, sc, x: t.x, z: t.z, h: t.h + 72 * sc, vx: dir * rnd(3, 5), vz: 0, vh: rnd(8, 11), rot: 0, vr: dir * rnd(0.12, 0.22), life: 6000, max: 6000, keep: 1 });
  for (let i = 0; i < 46; i++) parts.push({ type: i % 3 ? 'gore' : 'ichor', x: t.x, z: t.z, h: t.h + 72 * sc, vx: dir * rnd(-2, 6), vz: rnd(-1.5, 1.5), vh: rnd(1, 9), life: 60, max: 60, size: rnd(2, 5) });
  for (let i = 0; i < 5; i++) gib(t.x, t.z, t.h + 72 * sc, dir);
  sfx('heavy', 1.2); sfx('die', 0.8); hitstop = Math.max(hitstop, 12); slowmo = Math.max(slowmo, 22); cam.shake = Math.max(cam.shake, 14);
  screenSplat(t, 3); P.gore = Math.min(1, (P.gore || 0) + 0.3);
}
function gib(x, z, h, dir, bone) {
  parts.push({ type: 'gib', x, z, h, vx: dir * rnd(-2, 7), vz: rnd(-2, 2), vh: rnd(4, 11), rot: rnd(0, 6), vr: rnd(-0.4, 0.4), life: 3000, max: 3000, size: rnd(5, 11), bone: bone ?? Math.random() < 0.35, keep: 1, pts: Array.from({ length: 6 }, () => rnd(0.6, 1.2)) });
}
function explode(t) { // magic blows them apart
  const sc = t.T.scale, cy = t.h + 80 * sc;
  for (let i = 0; i < 16; i++) gib(t.x, t.z, cy + rnd(-40, 40), rnd(-1, 1) < 0 ? -1 : 1);
  for (let i = 0; i < 60; i++) { const a = rnd(0, TAU); parts.push({ type: i % 2 ? 'gore' : 'ichor', x: t.x, z: t.z, h: cy, vx: Math.cos(a) * rnd(2, 9), vz: rnd(-2, 2), vh: Math.sin(a) * rnd(2, 9) + 3, life: 60, max: 60, size: rnd(2, 6) }); }
  if (t.kind !== 'spider') parts.push({ type: 'head', kind: t.kind, face: t.face, sc, x: t.x, z: t.z, h: t.h + t.ht * 0.9, vx: rnd(-4, 4), vz: 0, vh: rnd(9, 13), rot: 0, vr: rnd(-0.4, 0.4), life: 6000, max: 6000, keep: 1, charred: true });
  decals.push({ x: t.x, z: t.z, r: 8, grow: 46 * sc, life: 99999, seed: Math.random() * 100 });
  t.remove = true; sfx('boom', 0.7); screenSplat(t, 4);
}
function spiderGore(t, dir) {
  for (let i = 0; i < 40; i++) parts.push({ type: 'goo', x: t.x, z: t.z, h: t.h + 30, vx: dir * rnd(-3, 6), vz: rnd(-1.5, 1.5), vh: rnd(2, 8), life: 60, max: 60, size: rnd(2, 5) });
  for (let i = 0; i < 4; i++) parts.push({ type: 'sleg', x: t.x, z: t.z, h: t.h + 30, vx: rnd(-5, 5), vz: rnd(-1, 1), vh: rnd(5, 10), rot: rnd(0, 6), vr: rnd(-0.5, 0.5), life: 3000, max: 3000, keep: 1 });
  decals.push({ x: t.x, z: t.z, r: 8, grow: 40, life: 99999, col: '70,90,10', seed: Math.random() * 100 });
}
function behead(t, dir) {
  if (t.headless) return;
  t.headless = true; t.neckT = 180;
  const sc = t.T.scale;
  parts.push({ type: 'head', kind: t.kind, face: t.face, sc, x: t.x + t.face * 4 * sc, z: t.z, h: t.h + t.ht * 0.86, vx: dir * rnd(3, 5.5), vz: rnd(-0.6, 0.6), vh: rnd(7.5, 10.5), rot: 0, vr: dir * rnd(0.18, 0.32), life: 6000, max: 6000, keep: 1 });
  for (let i = 0; i < 34; i++) parts.push({ type: 'gore', x: t.x, z: t.z, h: t.h + t.ht * 0.82, vx: dir * rnd(-1, 5) , vz: rnd(-1, 1), vh: rnd(2, 9), life: 50, max: 50, size: rnd(2, 4.5) });
  sfx('heavy', 1.1); sfx('die', 0.7); hitstop = Math.max(hitstop, 10); slowmo = Math.max(slowmo, 18); cam.shake = Math.max(cam.shake, 10);
  for (let i = 0; i < 20; i++) parts.push({ type: 'gore', x: t.x, z: t.z, h: t.h + t.ht * 0.82, vx: rnd(-2, 2), vz: rnd(-1, 1), vh: rnd(8, 14), life: 70, max: 70, size: rnd(2, 4) });
  screenSplat(t, 2); P.gore = Math.min(1, (P.gore || 0) + 0.3);
}
function drawFlyingHead(q, x, y, a) {
  const pal = q.charred ? Object.assign({}, PAL[q.kind] || PAL.demon, CHAR, { eye: '80,20,10' }) : PAL[q.kind] || PAL.demon;
  ctx.save(); ctx.globalAlpha = Math.min(1, q.life / 60); ctx.translate(x, y); ctx.scale(q.face * q.sc, q.sc); ctx.rotate(q.rot); ctx.translate(-4, 14);
  drawDemonHead(q.kind, pal, pal, false, 'dead'); ctx.restore(); ctx.globalAlpha = 1;
}
function soulHead(x, y, glow, scream, fl) {
  ctx.save(); ctx.translate(x, y);
  // hair wisps streaming back
  ctx.strokeStyle = `rgba(255,215,130,${0.35 * glow})`; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-4 + i * 3, -22); ctx.bezierCurveTo(-14 + i * 2, -36 - i * 2, -28 + Math.sin(frame * 0.1 + i) * 6, -26 + i * 3, -38 + Math.sin(frame * 0.08 + i * 2) * 8, -12 + i * 4); ctx.stroke(); }
  // glowing skull-like face
  const hg = ctx.createRadialGradient(2, -12, 2, 2, -10, 22); hg.addColorStop(0, fl ? 'rgba(255,255,255,1)' : `rgba(255,228,140,${0.95 * glow})`); hg.addColorStop(0.6, `rgba(250,180,50,${0.65 * glow})`); hg.addColorStop(1, 'rgba(255,170,40,0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(2, -10, 15, 19, 0.1, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'source-over';
  // hollow sorrowful eyes and screaming mouth
  ctx.fillStyle = `rgba(40,20,4,${0.85 * glow})`;
  ctx.beginPath(); ctx.ellipse(-1, -16, 3.2, 5, 0.25, 0, TAU); ctx.ellipse(9, -15, 3.2, 5, -0.15, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(5, -2 + scream * 2, 3.5, 4 + scream * 6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = `rgba(255,255,230,${glow})`; ctx.fillRect(-1.5, -15, 1.6, 1.6); ctx.fillRect(8.5, -14, 1.6, 1.6);
  ctx.restore();
}
// ---------- virus ghost (painted sprite) ----------
const GH_A = [97, 320], GH_EYES = [[61.5, 135.5], [117.5, 135.5]], GH_BELLY = [92.5, 250.5];
function drawGhost(e, x, y) {
  const img = IMG.ghost, s = e.T.scale, fl = e.flash > 0 && e.flash % 2 === 0;
  let sink = 0, k = 1;
  if (e.st === 'rise') { k = Math.min(1, e.t / 60); sink = (1 - k) * 210 * s; }
  const hover = Math.sin(e.t * 0.08 + e.ai) * 7 - 24;
  let lean = Math.sin(e.t * 0.05 + e.ai) * 0.07, stretch = Math.sin(e.t * 0.11 + e.ai) * 0.03, lunge = 0, eye = 0.7 + Math.sin(frame * 0.15 + e.ai) * 0.2;
  if (e.st === 'wind') { lean -= 0.18 * Math.min(1, e.t / 10); eye = 1.3; stretch = -0.05; }
  if (e.st === 'strike') { const q = Math.min(1, e.t / 5); lean += 0.3 * q; lunge = 26 * q; stretch = 0.08 * q; eye = 1.2; }
  if (e.st === 'hurt') { lunge = Math.sin(e.t * 2) * 6; }
  if (e.st === 'rise') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const cg = ctx.createLinearGradient(0, y - 320, 0, y); cg.addColorStop(0, 'rgba(220,235,240,0)'); cg.addColorStop(1, `rgba(220,235,240,${0.3 * (1 - k * 0.6)})`);
    ctx.fillStyle = cg; ctx.fillRect(x - 36 * s, y - 320, 72 * s, 320); ctx.restore();
  }
  ctx.save();
  if (sink > 0) { ctx.beginPath(); ctx.rect(x - 200, y - 460, 400, 460); ctx.clip(); }
  ctx.translate(x + e.face * lunge, y + sink + hover);
  const sc = 0.45 * s;
  ctx.scale(-e.face * sc * (1 - stretch), sc * (1 + stretch));
  ctx.rotate(-lean);
  ctx.globalAlpha = e.dead ? 0.35 : 0.97;
  ctx.drawImage(fl ? FL.ghost : img, -GH_A[0], -GH_A[1]);
  ctx.globalAlpha = 1;
  if (!fl) {
    ctx.globalCompositeOperation = 'lighter';
    for (const [ex, ey] of GH_EYES) { const g = ctx.createRadialGradient(ex - GH_A[0], ey - GH_A[1], 1, ex - GH_A[0], ey - GH_A[1], 34); g.addColorStop(0, `rgba(235,245,255,${0.75 * eye})`); g.addColorStop(0.35, `rgba(170,210,255,${0.3 * eye})`); g.addColorStop(1, 'rgba(120,170,255,0)'); ctx.fillStyle = g; ctx.fillRect(ex - GH_A[0] - 34, ey - GH_A[1] - 34, 68, 68); }
    const bp = 0.3 + Math.sin(frame * 0.1 + e.ai) * 0.15;
    const bg = ctx.createRadialGradient(GH_BELLY[0] - GH_A[0], GH_BELLY[1] - GH_A[1], 2, GH_BELLY[0] - GH_A[0], GH_BELLY[1] - GH_A[1], 50); bg.addColorStop(0, `rgba(220,235,255,${bp})`); bg.addColorStop(1, 'rgba(150,180,220,0)');
    ctx.fillStyle = bg; ctx.fillRect(GH_BELLY[0] - GH_A[0] - 50, GH_BELLY[1] - GH_A[1] - 50, 100, 100);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  // drifting virus spores around it
  ctx.save(); ctx.fillStyle = 'rgba(60,64,70,.85)'; ctx.strokeStyle = 'rgba(60,64,70,.85)'; ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const an = e.t * 0.03 + i * 1.6 + e.ai, sx = x + Math.cos(an) * 46 * s, sy = y + sink + hover - 110 * s + Math.sin(an * 1.3) * 40 * s;
    ctx.beginPath(); ctx.arc(sx, sy, 3, 0, TAU); ctx.fill();
    for (let j = 0; j < 6; j++) { const a2 = j / 6 * TAU; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a2) * 3, sy + Math.sin(a2) * 3); ctx.lineTo(sx + Math.cos(a2) * 6, sy + Math.sin(a2) * 6); ctx.stroke(); }
  }
  ctx.restore();
}
function drawSoul(e, x, y) {
  const s = e.T.scale, P_ = humanPose(e), fl = e.flash > 0 && e.flash % 2 === 0;
  let sink = 0, k = 1;
  if (e.st === 'rise') { k = Math.min(1, e.t / 60); sink = (1 - k) * 160 * s; }
  const hover = Math.sin(e.t * 0.08 + e.ai) * 6 - 10;
  // pillar of gold light while rising
  if (e.st === 'rise') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const cg = ctx.createLinearGradient(0, y - 320, 0, y); cg.addColorStop(0, 'rgba(255,200,90,0)'); cg.addColorStop(1, `rgba(255,210,110,${0.35 * (1 - k * 0.6)})`); ctx.fillStyle = cg; ctx.fillRect(x - 34 * s, y - 320, 68 * s, 320); ctx.restore(); }
  ctx.save();
  if (sink > 0) { ctx.beginPath(); ctx.rect(x - 200, y - 420, 400, 420); ctx.clip(); }
  ctx.translate(x, y + sink + hover); ctx.scale(e.face * s, s);
  if (P_.rot) { ctx.translate(0, -40); ctx.rotate(P_.rot * 0.6); }
  const hipY = -72 + P_.bob;
  const tt = [Math.sin(P_.lean) * 52, hipY - Math.cos(P_.lean) * 52];
  const shB = [tt[0] - 10, tt[1] + 6], shF = [tt[0] + 12, tt[1] + 6];
  const alpha = (e.dead ? 0.3 : 1) * (0.75 + Math.sin(frame * 0.15 + e.ai) * 0.1);
  ctx.globalCompositeOperation = 'lighter';
  // outer aura
  const ag = ctx.createRadialGradient(tt[0], hipY - 30, 4, tt[0], hipY - 30, 90); ag.addColorStop(0, `rgba(255,200,90,${0.28 * alpha})`); ag.addColorStop(1, 'rgba(255,150,20,0)');
  ctx.fillStyle = ag; ctx.fillRect(-100, hipY - 130, 200, 200);
  // wispy body tapering into a tail instead of legs
  const sw = e.t * 0.12 + e.ai;
  ctx.beginPath(); ctx.moveTo(shB[0] - 4, shB[1]);
  ctx.bezierCurveTo(-26, hipY - 10, -18 + Math.sin(sw) * 6, hipY + 30, -36 + Math.sin(sw + 1) * 12, -6 + Math.cos(sw) * 4);
  ctx.bezierCurveTo(-14 + Math.sin(sw + 2) * 8, hipY + 40, 16, hipY + 10, shF[0] + 4, shF[1]);
  ctx.closePath();
  const bg = ctx.createLinearGradient(0, tt[1], 0, 0); bg.addColorStop(0, fl ? 'rgba(255,255,255,.9)' : `rgba(255,205,80,${0.65 * alpha})`); bg.addColorStop(0.55, `rgba(240,160,30,${0.4 * alpha})`); bg.addColorStop(1, 'rgba(255,150,30,0)');
  ctx.fillStyle = bg; ctx.fill();
  // ribs of light
  ctx.strokeStyle = `rgba(255,240,190,${0.35 * alpha})`; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { const u = 0.45 + i * 0.12, rx = lerp(0, tt[0], u), ry = lerp(hipY, tt[1], u); ctx.beginPath(); ctx.moveTo(rx - 10, ry); ctx.quadraticCurveTo(rx + 2, ry - 5, rx + 14, ry + 2); ctx.stroke(); }
  // reaching arms with long claws
  const arm = (sh, a, el, front) => {
    const elb = pt(sh[0], sh[1], a, 32), h = pt(elb[0], elb[1], a + el, 30);
    ctx.strokeStyle = `rgba(250,190,60,${(front ? 0.65 : 0.45) * alpha})`; ctx.lineCap = 'round';
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(elb[0], elb[1]); ctx.lineTo(h[0], h[1]); ctx.stroke();
    ctx.strokeStyle = `rgba(255,245,210,${(front ? 0.7 : 0.45) * alpha})`; ctx.lineWidth = 3; ctx.stroke();
    const ang = Math.atan2(h[1] - elb[1], h[0] - elb[0]);
    ctx.lineWidth = 1.6; ctx.strokeStyle = `rgba(255,250,220,${0.8 * alpha})`;
    for (let i = -2; i <= 2; i++) { const fa2 = ang + i * 0.22; ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.quadraticCurveTo(h[0] + Math.cos(fa2) * 10, h[1] + Math.sin(fa2) * 10, h[0] + Math.cos(fa2 + 0.3) * 18, h[1] + Math.sin(fa2 + 0.3) * 18); ctx.stroke(); }
  };
  arm(shB, P_.armB, P_.elB, false);
  arm(shF, P_.armF, P_.elF, true);
  // glitter sparkling across the body
  for (let i = 0; i < 16; i++) {
    const gx = Math.sin(i * 12.9 + e.ai) * 22 + tt[0] * 0.5, gy = hipY - 50 + ((i * 17.3 + e.t * 0.6) % 90) - 20;
    const tw = Math.max(0, Math.sin(frame * 0.3 + i * 1.7 + e.ai)), r = 1 + tw * 3;
    if (tw < 0.2) continue;
    ctx.strokeStyle = `rgba(255,225,120,${tw * alpha})`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(gx - r * 2, gy); ctx.lineTo(gx + r * 2, gy); ctx.moveTo(gx, gy - r * 2); ctx.lineTo(gx, gy + r * 2); ctx.stroke();
  }
  // head
  ctx.save(); ctx.translate(tt[0] + 4, tt[1] - 2); ctx.rotate(P_.head);
  soulHead(0, 0, alpha, e.st === 'wind' || e.st === 'strike' || e.st === 'rise' ? 1 : 0.35 + Math.sin(e.t * 0.1) * 0.2, fl);
  ctx.restore();
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}
function boneSeg(x1, y1, x2, y2, w, col) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1c1610'; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = col || '#d6c8a6'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.fillStyle = col || '#e6dabc';
  for (const [bx, by] of [[x1, y1], [x2, y2]]) { ctx.beginPath(); ctx.arc(bx, by, w * 0.9, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(90,70,40,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x1, y1 + w * 0.3); ctx.lineTo(x2, y2 + w * 0.3); ctx.stroke();
}
function drawSkull(hat, fl, jaw, eyeA) {
  const bone = fl ? '#fff' : '#ddd0b0', dark = '#140e08';
  // cranium
  const g = ctx.createRadialGradient(0, -20, 2, 2, -14, 18); g.addColorStop(0, fl ? '#fff' : '#f0e6cc'); g.addColorStop(1, fl ? '#ddd' : '#a89878');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-11, -2); ctx.bezierCurveTo(-14, -30, 16, -32, 15, -10); ctx.lineTo(13, -2); ctx.lineTo(4, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 1.8; ctx.stroke();
  if (!fl) { ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = grime(); ctx.fill(); ctx.restore(); }
  // jaw (chatters)
  ctx.save(); ctx.translate(2, 0); ctx.rotate(jaw);
  ctx.fillStyle = bone; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(12, 0); ctx.lineTo(11, 7); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = dark; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-2 + i * 3, 0); ctx.lineTo(-2 + i * 3, 3); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = dark; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0 + i * 3, -3); ctx.lineTo(0 + i * 3, 0); ctx.stroke(); }
  // sockets & nose
  ctx.fillStyle = '#060404'; ctx.beginPath(); ctx.ellipse(6, -12, 4.5, 4, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(11, -7); ctx.lineTo(13, -3); ctx.lineTo(9, -3); ctx.fill();
  if (eyeA > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const eg = ctx.createRadialGradient(6, -12, 0, 6, -12, 12); eg.addColorStop(0, `rgba(160,255,190,${eyeA})`); eg.addColorStop(0.4, `rgba(60,220,120,${eyeA * 0.6})`); eg.addColorStop(1, 'rgba(0,120,60,0)'); ctx.fillStyle = eg; ctx.fillRect(-6, -24, 24, 24); ctx.restore(); }
  // crack
  ctx.strokeStyle = 'rgba(40,30,20,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-4, -24); ctx.lineTo(-1, -18); ctx.lineTo(-5, -13); ctx.stroke();
  if (hat) { // tricorn with skull & crossbones
    ctx.fillStyle = fl ? '#fff' : '#141012'; ctx.beginPath(); ctx.moveTo(-22, -20); ctx.quadraticCurveTo(-4, -30, 24, -22); ctx.lineTo(18, -30); ctx.quadraticCurveTo(4, -46, -12, -34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b8902a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-22, -20); ctx.quadraticCurveTo(-4, -30, 24, -22); ctx.stroke();
    ctx.fillStyle = '#e8e0d0'; ctx.beginPath(); ctx.arc(2, -32, 2.6, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-3, -28); ctx.lineTo(7, -36); ctx.moveTo(7, -28); ctx.lineTo(-3, -36); ctx.stroke();
  } else { // tattered red bandana
    ctx.fillStyle = fl ? '#fff' : '#7a1010'; ctx.beginPath(); ctx.moveTo(-13, -14); ctx.bezierCurveTo(-12, -32, 14, -32, 15, -16); ctx.lineTo(-13, -14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-12, -18); ctx.lineTo(-24, -10); ctx.lineTo(-20, -6); ctx.lineTo(-26, -2); ctx.lineTo(-12, -12); ctx.fill();
    ctx.fillStyle = 'rgba(240,230,210,.7)'; for (const [dx, dy] of [[-4, -24], [4, -26], [10, -21], [-8, -19]]) { ctx.beginPath(); ctx.arc(dx, dy, 1.2, 0, TAU); ctx.fill(); }
  }
}
function drawSkeleton(e, x, y) {
  const s = e.T.scale, P_ = humanPose(e), fl = e.flash > 0 && e.flash % 2 === 0;
  let sink = 0;
  if (e.st === 'rise') sink = (1 - Math.min(1, e.t / 60)) * 175 * s;
  ctx.save();
  if (sink > 0) { ctx.beginPath(); ctx.rect(x - 200, y - 420, 400, 420); ctx.clip(); }
  ctx.translate(x, y + sink); ctx.scale(e.face * s, s);
  if (P_.rot) { ctx.translate(0, -20); ctx.rotate(P_.rot); }
  const hipY = -72 + P_.bob, B = fl ? '#ffffff' : undefined;
  const tt = [Math.sin(P_.lean) * 52, hipY - Math.cos(P_.lean) * 52];
  const shB = [tt[0] - 8, tt[1] + 6], shF = [tt[0] + 10, tt[1] + 6];
  // tattered coat behind
  if (!fl) {
    const cg = ctx.createLinearGradient(0, hipY - 50, 0, hipY + 20); cg.addColorStop(0, '#3a1612'); cg.addColorStop(1, '#14080a'); ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(shB[0] - 4, shB[1] - 4); ctx.quadraticCurveTo(-34 - Math.sin(e.t * 0.1) * 6, hipY, -26 + Math.sin(e.t * 0.13) * 6, hipY + 26);
    for (let i = 0; i < 6; i++) ctx.lineTo(-26 + i * 7 + Math.sin(e.t * 0.2 + i) * 3, hipY + (i % 2 ? 12 : 26));
    ctx.lineTo(shF[0] - 6, shF[1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8902a'; ctx.beginPath(); ctx.arc(shF[0] - 8, shF[1] + 10, 1.8, 0, TAU); ctx.arc(shF[0] - 9, shF[1] + 20, 1.8, 0, TAU); ctx.fill();
  }
  const leg = (a, kn, off) => { const k = pt(off, hipY, a, 38), f = pt(k[0], k[1], a - kn, 36); boneSeg(off, hipY, k[0], k[1], 4.5, B); boneSeg(k[0], k[1], f[0], f[1], 4, B); boneSeg(f[0] - 2, f[1], f[0] + 12, f[1] + 2, 3, B); };
  const arm = (sh, a, el) => { const elb = pt(sh[0], sh[1], a, 30), h = pt(elb[0], elb[1], a + el, 28); boneSeg(sh[0], sh[1], elb[0], elb[1], 3.8, B); boneSeg(elb[0], elb[1], h[0], h[1], 3.4, B); return { h, ang: a + el }; };
  const backArm = arm(shB, P_.armB, P_.elB);
  // iron hook on the back hand
  ctx.strokeStyle = fl ? '#fff' : '#4a4448'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(backArm.h[0] + 4, backArm.h[1] + 6, 6, -2.5, 1.6); ctx.stroke();
  leg(P_.legB, P_.knB, -5);
  // pelvis, spine, ribcage
  ctx.fillStyle = B || '#cfc2a0'; ctx.strokeStyle = '#1c1610'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-12, hipY - 4); ctx.lineTo(12, hipY - 4); ctx.lineTo(8, hipY + 6); ctx.lineTo(-8, hipY + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 7; i++) { const u = i / 7, vx = lerp(0, tt[0], u), vy = lerp(hipY - 4, tt[1], u); ctx.beginPath(); ctx.arc(vx, vy, 3.2, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const u = 0.4 + i * 0.12, rx = lerp(0, tt[0], u), ry = lerp(hipY - 4, tt[1], u);
    ctx.strokeStyle = '#1c1610'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(rx + 18, ry - 4, rx + 14, ry + 9); ctx.stroke();
    ctx.strokeStyle = B || '#d6c8a6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(rx + 18, ry - 4, rx + 14, ry + 9); ctx.stroke();
  }
  // ghost light inside the ribs
  if (!fl) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(tt[0] * 0.6 + 6, hipY - 34, 2, tt[0] * 0.6 + 6, hipY - 34, 26); gg.addColorStop(0, `rgba(90,255,150,${0.35 + Math.sin(frame * 0.12 + e.ai) * 0.12})`); gg.addColorStop(1, 'rgba(0,140,70,0)'); ctx.fillStyle = gg; ctx.fillRect(-30, hipY - 64, 70, 60); ctx.restore(); }
  // skull
  ctx.save(); ctx.translate(tt[0] + 3, tt[1] - 4); ctx.rotate(P_.head);
  drawSkull(e.hat, fl, Math.max(0, Math.sin(e.t * 0.35)) * 0.35, e.st === 'wind' ? 1 : 0.75);
  ctx.restore();
  leg(P_.legF, P_.knF, 5);
  const fa = arm(shF, P_.armF, P_.elF);
  // rusty cutlass
  ctx.save(); ctx.translate(fa.h[0], fa.h[1]); ctx.rotate(-(fa.ang + 1.05));
  ctx.fillStyle = fl ? '#fff' : '#b8902a'; ctx.fillRect(-7, -3, 14, 4);
  ctx.beginPath(); ctx.moveTo(-3, 0); ctx.quadraticCurveTo(-12, 34, -2, 66); ctx.quadraticCurveTo(4, 36, 3, 0); ctx.closePath();
  const bg = ctx.createLinearGradient(-10, 0, 6, 0); bg.addColorStop(0, fl ? '#fff' : '#8a8478'); bg.addColorStop(0.5, fl ? '#fff' : '#d0cabe'); bg.addColorStop(1, fl ? '#ddd' : '#5a3a24');
  ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = '#140c06'; ctx.lineWidth = 1.5; ctx.stroke();
  if (!fl) { ctx.fillStyle = 'rgba(120,60,20,.5)'; ctx.beginPath(); ctx.ellipse(-4, 30, 3, 6, 0, 0, TAU); ctx.fill(); }
  if (e.st === 'strike') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(120,255,170,.6)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
  ctx.restore();
  ctx.restore();
  // dirt clods at the surface while clawing out
  if (sink > 0) { ctx.fillStyle = '#0c0b0c'; ctx.beginPath(); ctx.ellipse(x, y, 40 * s, 9 * s, 0, 0, TAU); ctx.fill(); }
}
function drawWeapon(h, a, big, fl, swing) {
  ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(-(a + 1.05));
  const L = big ? 92 : 64;
  ctx.fillStyle = fl ? '#fff' : '#3a2418'; ctx.fillRect(-3, -L * 0.15, 6, L);
  // jagged cleaver head
  const bg = ctx.createLinearGradient(-30, 0, 30, 0); bg.addColorStop(0, '#5a5650'); bg.addColorStop(0.5, '#b8b2a8'); bg.addColorStop(1, '#3a3632');
  ctx.fillStyle = fl ? '#fff' : bg; ctx.beginPath();
  if (big) { ctx.moveTo(0, L - 10); ctx.quadraticCurveTo(-46, L + 4, -40, L + 40); ctx.lineTo(-30, L + 30); ctx.lineTo(-20, L + 38); ctx.lineTo(0, L + 18); ctx.lineTo(20, L + 38); ctx.lineTo(30, L + 30); ctx.lineTo(40, L + 40); ctx.quadraticCurveTo(46, L + 4, 0, L - 10); }
  else { ctx.moveTo(-2, L * 0.5); ctx.lineTo(-26, L * 0.62); ctx.lineTo(-22, L + 8); ctx.lineTo(-14, L + 2); ctx.lineTo(-8, L + 12); ctx.lineTo(2, L + 4); ctx.closePath(); }
  ctx.fill(); ctx.strokeStyle = '#0a0607'; ctx.lineWidth = 2; ctx.stroke();
  if (swing) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,90,40,.6)'; ctx.lineWidth = 3; ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
}

// ---------- spider ----------
function drawSpider(e, x, y) {
  const fl = e.flash > 7 || (e.flash > 0 && e.flash % 2 === 0);
  const FR = e.frost || e.kind === 'matriarch';
  ctx.save(); ctx.translate(x, y); ctx.scale(e.face * e.T.scale, e.T.scale);
  if (e.st === 'down' || e.st === 'fall') { ctx.scale(1, -1); ctx.translate(0, 40); }
  const walk = e.st === 'walk' ? e.t * 0.35 : (e.st === 'lunge' || e.st === 'leap') ? 2 : 0;
  const bodyY = -38 + Math.sin(walk * 2) * 1.5;
  const dark = '#050304';
  // legs
  for (let side = 0; side < 2; side++) for (let i = 0; i < 4; i++) {
    const ph = walk + i * 1.6 + side * 0.8;
    const bx = -6 + i * 9, by = bodyY + 4;
    const reach = (i - 1.5) * 26 + Math.sin(ph) * 10;
    const kx = bx + reach * 0.6, ky = bodyY - 34 + (side ? 6 : 0) - Math.max(0, Math.cos(ph)) * 8;
    const fx = bx + reach * 1.35, fy = (e.st === 'lunge' || e.st === 'leap') ? bodyY + 20 : 0 - Math.max(0, Math.cos(ph)) * 6;
    ctx.strokeStyle = FR ? (side ? '#3a4c60' : '#223040') : side ? '#1e1418' : '#120a0c'; ctx.lineWidth = side ? 5 : 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,60,40,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,12,14,.9)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let k2 = 1; k2 < 7; k2++) { const u = k2 / 7; const sx2 = lerp(bx, kx, u), sy2 = lerp(by, ky, u); ctx.moveTo(sx2, sy2); ctx.lineTo(sx2 - 3, sy2 - 4); const tx = lerp(kx, fx, u), ty = lerp(ky, fy, u); ctx.moveTo(tx, ty); ctx.lineTo(tx + 3, ty - 3); }
    ctx.stroke();
    ctx.fillStyle = '#2a1a1c'; ctx.beginPath(); ctx.arc(kx, ky, side ? 3.5 : 3, 0, TAU); ctx.fill();
  }
  // abdomen
  const ag = ctx.createRadialGradient(-28, bodyY - 14, 2, -26, bodyY - 4, 34);
  ag.addColorStop(0, fl ? '#fff' : FR ? '#7a9cbc' : '#4a3236'); ag.addColorStop(1, fl ? '#ddd' : FR ? '#0c1826' : '#0c0608');
  ctx.fillStyle = ag; ctx.beginPath(); ctx.ellipse(-28, bodyY - 4, 32, 24, -0.15, 0, TAU); ctx.fill();
  if (!fl) {
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = grime(); ctx.fill(); ctx.restore();
    // bristly hair around the abdomen
    ctx.strokeStyle = 'rgba(30,20,22,.9)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < 40; i++) { const an = i / 40 * TAU, ex = -28 + Math.cos(an) * 32, ey = bodyY - 4 + Math.sin(an) * 24; ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(an) * 5 + Math.sin(frame * 0.2 + i) * 0.8, ey + Math.sin(an) * 5); }
    ctx.stroke();
    // wet gloss
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(200,210,230,.16)'; ctx.beginPath(); ctx.ellipse(-34, bodyY - 16, 14, 5, -0.3, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(-38, bodyY - 18, 5, 2, -0.3, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
  // glowing hourglass mark
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = (FR ? 'rgba(120,220,255,' : 'rgba(255,40,20,') + (0.6 + Math.sin(frame * 0.15) * 0.2) + ')';
  ctx.beginPath(); ctx.moveTo(-36, bodyY - 18); ctx.lineTo(-22, bodyY - 18); ctx.lineTo(-32, bodyY - 6); ctx.lineTo(-22, bodyY + 6); ctx.lineTo(-36, bodyY + 6); ctx.lineTo(-26, bodyY - 6); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  // carapace
  const cg = ctx.createRadialGradient(6, bodyY - 8, 1, 8, bodyY, 20); cg.addColorStop(0, fl ? '#fff' : FR ? '#9abcd8' : '#5a4448'); cg.addColorStop(1, fl ? '#ddd' : FR ? '#122030' : '#140c0e');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(8, bodyY, 20, 15, 0.1, 0, TAU); ctx.fill(); ctx.stroke();
  // fangs & eyes
  ctx.fillStyle = '#d8c8a8'; ctx.beginPath(); ctx.moveTo(24, bodyY + 4); ctx.lineTo(30, bodyY + 16 + (e.st === 'wind' ? 4 : 0)); ctx.lineTo(22, bodyY + 8); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  for (const [ex, ey, r] of [[20, bodyY - 6, 3], [24, bodyY - 3, 2.5], [15, bodyY - 8, 2], [26, bodyY - 8, 1.8]]) {
    const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 3); g.addColorStop(0, FR ? 'rgba(140,235,255,1)' : 'rgba(255,60,30,1)'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(ex - r * 3, ey - r * 3, r * 6, r * 6);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore(); ctx.globalAlpha = 1;
}

// ---------- thief (sack-carrying imp) ----------
function drawThief(e, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.scale(e.face, 1);
  const ph = e.t * 0.4, bob = -Math.abs(Math.sin(ph)) * 4;
  if (e.st === 'trip') ctx.rotate(-0.6);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#2a2a1c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -24 + bob); ctx.lineTo(Math.sin(ph) * 12, -2); ctx.moveTo(0, -24 + bob); ctx.lineTo(-Math.sin(ph) * 12, -2); ctx.stroke();
  // sack
  const hasPot = e.loot && e.loot.includes('pot');
  const sg = ctx.createRadialGradient(-18, -42 + bob, 2, -16, -38 + bob, 22); sg.addColorStop(0, '#9a8060'); sg.addColorStop(1, '#3a2a1a');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(-16, -40 + bob, 18, 20, 0.3, 0, TAU); ctx.fill(); ctx.strokeStyle = '#140c06'; ctx.lineWidth = 2; ctx.stroke();
  if (hasPot) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(-12, -56 + bob, 1, -12, -56 + bob, 18); g.addColorStop(0, 'rgba(120,200,255,.8)'); g.addColorStop(1, 'rgba(40,80,255,0)'); ctx.fillStyle = g; ctx.fillRect(-32, -76 + bob, 40, 40); ctx.globalCompositeOperation = 'source-over'; }
  // body & hood
  ctx.fillStyle = '#3a3a24'; ctx.beginPath(); ctx.ellipse(2, -34 + bob, 12, 16, 0.2, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a4428'; ctx.beginPath(); ctx.moveTo(-6, -46 + bob); ctx.quadraticCurveTo(4, -72 + bob, 18, -50 + bob); ctx.lineTo(16, -42 + bob); ctx.lineTo(-4, -40 + bob); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd040'; ctx.fillRect(10, -50 + bob, 3, 3);
  ctx.restore();
}

// ---------- dragon ----------
let scalePat = null;
function getScalePat() {
  if (scalePat) return scalePat;
  const c = document.createElement('canvas'); c.width = 22; c.height = 16; const x = c.getContext('2d');
  x.fillStyle = '#100c0e'; x.fillRect(0, 0, 22, 16);
  for (const [ox, oy] of [[0, 0], [11, 8], [22, 0], [0, 16], [22, 16], [-11, 8]]) {
    const g = x.createLinearGradient(ox, oy, ox, oy + 9); g.addColorStop(0, '#2a2022'); g.addColorStop(1, '#120d0f');
    x.fillStyle = g; x.beginPath(); x.arc(ox + 5.5, oy, 7, 0, Math.PI); x.fill();
    x.strokeStyle = 'rgba(140,70,50,.22)'; x.lineWidth = 1; x.beginPath(); x.arc(ox + 5.5, oy, 7, 0.3, Math.PI - 0.3); x.stroke();
  }
  scalePat = ctx.createPattern(c, 'repeat'); return scalePat;
}
// ---------- dragon (painted wing + armored scale texture, after the key art) ----------
let dPat = null, dWingDark = null, wingMap = null, swarm = null, botSpr = null, swarmCv = null;
function dragonPat() {
  if (dPat) return dPat;
  if (!IMG.dscale) return getScalePat();
  dPat = ctx.createPattern(IMG.dscale, 'repeat');
  if (dPat.setTransform) dPat.setTransform(new DOMMatrix().scale(0.42));
  return dPat;
}
function initSwarm() {
  const im = IMG.dwing, W0 = im.width, H0 = im.height;
  const c = document.createElement('canvas'); c.width = W0; c.height = H0; const x = c.getContext('2d');
  x.drawImage(im, 0, 0);
  const da = x.getImageData(0, 0, W0, H0).data;
  const G = 4, gw = Math.ceil(W0 / G), gh = Math.ceil(H0 / G);
  wingMap = { G, gw, gh, a: new Uint8Array(gw * gh) };
  const ok = [];
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const v = da[((j * G) * W0 + i * G) * 4 + 3]; wingMap.a[j * gw + i] = v; if (v > 220) ok.push([i * G, j * G]); }
  swarm = [];
  for (let i = 0; i < 520; i++) { const q = ok[(Math.random() * ok.length) | 0]; swarm.push({ x: q[0], y: q[1], a: Math.random() * TAU, sp: 0.4 + Math.random() * 0.9, ph: Math.random() * 6, sz: 0.42 + Math.random() * 0.36 }); }
  // dark copy for the far wing
  dWingDark = document.createElement('canvas'); dWingDark.width = W0; dWingDark.height = H0;
  const y = dWingDark.getContext('2d'); y.drawImage(im, 0, 0); y.globalCompositeOperation = 'source-atop'; y.fillStyle = 'rgba(0,0,0,.55)'; y.fillRect(0, 0, W0, H0);
  // two-frame spider-bot sprite
  botSpr = [0, 1].map(f => {
    const b = document.createElement('canvas'); b.width = 24; b.height = 24; const g = b.getContext('2d');
    g.translate(12, 12); g.strokeStyle = '#38302f'; g.lineWidth = 1.6; g.lineCap = 'round';
    for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 4; k++) {
      const ang = (-0.9 + k * 0.6) + ((k + f) % 2 ? 0.22 : -0.22);
      const kx = Math.cos(ang) * 5 * side, ky = Math.sin(ang) * 5;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(kx * 1.3, ky * 1.3 - 3); g.lineTo(kx * 2.1, ky * 2.1 + 1); g.stroke();
    }
    const bg = g.createRadialGradient(-1, -2, 0, 0, 0, 5); bg.addColorStop(0, '#7a7072'); bg.addColorStop(0.5, '#2a2425'); bg.addColorStop(1, '#0c0a0b');
    g.fillStyle = bg; g.beginPath(); g.ellipse(0, 1, 4, 5, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a1617'; g.beginPath(); g.arc(0, -4, 2.6, 0, TAU); g.fill();
    return b;
  });
  swarmCv = {};
}
function wingAlpha(x, y) { const m = wingMap, i = (x / m.G) | 0, j = (y / m.G) | 0; if (i < 0 || j < 0 || i >= m.gw || j >= m.gh) return 0; return m.a[j * m.gw + i]; }
let swarmFrame = -1;
function stepSwarm() {
  if (swarmFrame === frame) return; swarmFrame = frame;
  for (const b of swarm) {
    b.a += (Math.random() - 0.5) * 0.5;
    const nx = b.x + Math.cos(b.a) * b.sp, ny = b.y + Math.sin(b.a) * b.sp;
    if (wingAlpha(nx, ny) > 200) { b.x = nx; b.y = ny; } else b.a += Math.PI * (0.6 + Math.random() * 0.8);
  }
}
// the wing: painted membrane overlaid with a crawling swarm of micro spider-bots (their red eyes are the embers)
function dWing(px, py, rot, sc, flapY, far) {
  const im = IMG.dwing; if (!im) { pWing(px, py, rot, sc, flapY, far); return; }
  if (!swarm) initSwarm();
  stepSwarm();
  const W0 = im.width, H0 = im.height, PIV = [24, 300];
  const key = far ? 1 : 0;
  if (!swarmCv[key]) { const c = document.createElement('canvas'); c.width = W0; c.height = H0; swarmCv[key] = c; swarmCv['f' + key] = -9; }
  const cv = swarmCv[key];
  if (frame - swarmCv['f' + key] >= 2 || frame < swarmCv['f' + key]) {
    swarmCv['f' + key] = frame;
    const g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W0, H0);
    g.drawImage(far ? dWingDark : im, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = far ? 'rgba(0,0,0,.2)' : 'rgba(0,0,0,.28)'; g.fillRect(0, 0, W0, H0);
    const fr = (frame >> 2) & 1, n = far ? swarm.length >> 1 : swarm.length;
    g.globalAlpha = far ? 0.55 : 1;
    for (let i = 0; i < n; i++) {
      const b = swarm[i], ang = b.a + Math.PI / 2, c = Math.cos(ang) * b.sz, sn = Math.sin(ang) * b.sz;
      g.setTransform(c, sn, -sn, c, b.x, b.y);
      g.drawImage(botSpr[(fr + (b.ph > 3 ? 1 : 0)) & 1], -12, -12);
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const b = swarm[i];
      const pul = 0.55 + 0.45 * Math.sin(frame * 0.12 + b.ph * 3);
      const ex = b.x + Math.cos(b.a) * 4 * b.sz, ey = b.y + Math.sin(b.a) * 4 * b.sz;
      g.fillStyle = `rgba(255,40,15,${(far ? 0.35 : 0.9) * pul})`; g.fillRect(ex - 1.1, ey - 1.1, 2.4, 2.4);
      if (i % 3 === 0) { g.fillStyle = `rgba(255,60,20,${(far ? 0.08 : 0.22) * pul})`; g.fillRect(ex - 3.5, ey - 3.5, 7, 7); }
    }
    g.globalCompositeOperation = 'source-over';
  }
  ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(-sc, sc * flapY);
  ctx.drawImage(cv, -PIV[0], -PIV[1]);
  // armored wing-arm along the leading edge, with a hooked thumb claw
  ctx.translate(-PIV[0], -PIV[1]);
  const arm = tube([[26, 300, 22], [40, 170, 18], [54, 40, 15], [150, 44, 12], [300, 82, 9], [420, 112, 6], [484, 130, 3]], far ? '#060405' : dragonPat(), 6);
  if (!far) { shadeTube(arm, 0.5, 0.35); spikesAlong(arm, 3, arm.length - 4, 4, 22, -0.3, 5); }
  spike(54, 30, -2.2, 46, 9);
  ctx.restore();
}
function catmull(P, n) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), f(p0[2], p1[2], p2[2], p3[2])]);
    }
  }
  out.push(P[P.length - 1]); return out;
}
// tube along a spine of [x, y, radius]; returns the sampled spine with normals
function tube(P, fill, n = 8) {
  const S = catmull(P, n), L = [], R = [];
  for (let i = 0; i < S.length; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    S[i].nx = ty; S[i].ny = -tx;
    L.push([S[i][0] + ty * S[i][2], S[i][1] - tx * S[i][2]]); R.push([S[i][0] - ty * S[i][2], S[i][1] + tx * S[i][2]]);
  }
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
  for (const q of L) ctx.lineTo(q[0], q[1]);
  const e = S[S.length - 1]; ctx.arc(e[0], e[1], Math.max(0.5, e[2]), Math.atan2(L[L.length - 1][1] - e[1], L[L.length - 1][0] - e[0]), Math.atan2(R[R.length - 1][1] - e[1], R[R.length - 1][0] - e[0]));
  for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#020102'; ctx.lineWidth = 2.5; ctx.stroke();
  return S;
}
function shadeTube(S, top = 0.25, bot = 0.6) {
  // rim light on the upper side, shadow on the lower side
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < S.length - 1; i++) {
    const q = S[i], r = S[i + 1];
    ctx.strokeStyle = `rgba(150,140,150,${top * 0.5})`; ctx.lineWidth = Math.max(1, q[2] * 0.18);
    ctx.beginPath(); ctx.moveTo(q[0] + q.nx * q[2] * 0.72, q[1] + q.ny * q[2] * 0.72); ctx.lineTo(r[0] + r.nx * r[2] * 0.72, r[1] + r.ny * r[2] * 0.72); ctx.stroke();
    ctx.strokeStyle = `rgba(0,0,0,${bot})`; ctx.lineWidth = Math.max(1, q[2] * 0.7);
    ctx.beginPath(); ctx.moveTo(q[0] - q.nx * q[2] * 0.62, q[1] - q.ny * q[2] * 0.62); ctx.lineTo(r[0] - r.nx * r[2] * 0.62, r[1] - r.ny * r[2] * 0.62); ctx.stroke();
  }
  ctx.restore();
}
function spike(x, y, ang, len, wid) {
  const ca = Math.cos(ang), sa = Math.sin(ang), px = -sa, py = ca;
  const g = ctx.createLinearGradient(x, y, x + ca * len, y + sa * len); g.addColorStop(0, '#0c0909'); g.addColorStop(0.6, '#2c2426'); g.addColorStop(1, '#8a7c72');
  ctx.fillStyle = g; ctx.beginPath();
  ctx.moveTo(x + px * wid, y + py * wid);
  ctx.quadraticCurveTo(x + ca * len * 0.5 + px * wid * 0.6, y + sa * len * 0.5 + py * wid * 0.6, x + ca * len - px * len * 0.12, y + sa * len - py * len * 0.12);
  ctx.quadraticCurveTo(x + ca * len * 0.45 - px * wid * 0.2, y + sa * len * 0.45 - py * wid * 0.2, x - px * wid, y - py * wid);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#020102'; ctx.lineWidth = 1.2; ctx.stroke();
}
function spikesAlong(S, from, to, every, len, lean, wid = 6) {
  for (let i = from; i < Math.min(to, S.length); i += every) {
    const q = S[i]; const ang = Math.atan2(q.ny, q.nx) - lean;
    spike(q[0] + q.nx * q[2] * 0.8, q[1] + q.ny * q[2] * 0.8, ang, len * (0.6 + 0.4 * Math.sin(i / to * Math.PI)), wid);
  }
}
function drawDragon(d, x, y) {
  const S = 1.05, fl = d.flash > 0 && d.flash % 2 === 0;
  const moving = Math.abs(d.vx) + Math.abs(d.vz) > 0.3;
  const ph = d.t * (moving ? 0.14 : 0.035);
  const flap = Math.sin(d.flap) * (moving ? 1 : 0.35) + (d.st === 'hop' ? 0.8 : 0);
  const breathe = Math.sin(d.t * 0.05);
  ctx.save(); ctx.translate(x, y); ctx.scale(d.face * S, S);
  const by = -112 + Math.sin(ph * 2) * (moving ? 3 : 1.2) + breathe * 1.5;
  const pat = dragonPat();
  // far wing (darker, behind everything)
  dWing(-14, by - 56, 0.28 - flap * 0.3, 0.62, 1 - flap * 0.22, true);
  // tail: thick, sweeping back then curling up into a spiked coil
  const tw = Math.sin(d.t * 0.04) * 10;
  const T = tube([[-80, by + 4, 42], [-150, by + 34, 34], [-220, by + 70 + tw * 0.3, 26], [-290, by + 84 + tw * 0.5, 19], [-338, by + 62 + tw, 14], [-326, by + 30 + tw, 10], [-292, by + 34 + tw, 7], [-298, by + 54 + tw, 4]], pat, 6);
  shadeTube(T, 0.3, 0.55);
  spikesAlong(T, 2, T.length - 3, 2, 22, 0.55, 5);
  // far legs
  dLeg2(-78, by + 10, Math.sin(ph + Math.PI) * 0.35, false, true);
  dLeg2(78, by + 8, Math.sin(ph) * 0.35, false, false);
  // hulking body: low rump, massive hunched shoulders
  const B = tube([[-112, by + 4, 48], [-60, by - 6, 58], [0, by - 14, 64], [56, by - 22, 68], [96, by - 14, 58]], pat, 8);
  // belly shadow + plated underside
  ctx.save(); ctx.clip();
  { const vg = ctx.createLinearGradient(0, by - 70, 0, by + 60); vg.addColorStop(0, 'rgba(170,160,175,.14)'); vg.addColorStop(0.4, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.75)'); ctx.fillStyle = vg; ctx.fillRect(-170, by - 80, 300, 150); }
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2;
  for (let i = -5; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 22 - 8, by + 28); ctx.quadraticCurveTo(i * 22, by + 62, i * 22 + 10, by + 30); ctx.stroke(); }
  // firelight from below
  const rl = ctx.createLinearGradient(0, by + 60, 0, by + 10); rl.addColorStop(0, 'rgba(255,80,25,.28)'); rl.addColorStop(1, 'rgba(255,80,25,0)'); ctx.fillStyle = rl; ctx.fillRect(-170, by + 10, 300, 60);
  // glowing red seams
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,40,15,${0.4 + Math.sin(frame * 0.06) * 0.15})`; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-70, by - 30); ctx.lineTo(-52, by - 12); ctx.lineTo(-60, by + 8); ctx.moveTo(26, by - 40); ctx.lineTo(40, by - 22); ctx.lineTo(34, by - 6); ctx.moveTo(-10, by + 14); ctx.lineTo(4, by + 26); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
  shadeTube(B, 0.35, 0.2);
  // dorsal blades down the spine
  spikesAlong(B, 2, B.length - 4, 3, 30, 0.6, 7);
  // chains slung over the shoulders
  ctx.strokeStyle = '#5c5654'; ctx.lineWidth = 2.6;
  for (const [x0, x1, sag] of [[-30, 70, 58], [-10, 90, 40]]) for (let i = 0; i < 15; i++) { const tt = i / 14; const cx = lerp(x0, x1, tt), cy = by - 58 + Math.sin(tt * Math.PI) * sag; ctx.beginPath(); ctx.ellipse(cx, cy, 5, 3.4, tt * 2 + (i % 2) * 1.4, 0, TAU); ctx.stroke(); }
  // near wing, rising behind the rider
  dWing(6, by - 62, 0.42 - flap * 0.32, 0.7, 1 - flap * 0.22, false);
  // rider
  if (d.rider) {
    ctx.save(); ctx.scale(1 / S, 1 / S);
    const r = d.rider;
    ctx.scale(d.face, 1);
    if (r.kind === 'player') drawMech(r, d.face * -6, (by + 6) * S, MS * 0.95);
    else drawHumanoid(r, d.face * -4, (by - 22) * S);
    ctx.restore();
  }
  // near legs
  dLeg2(-66, by + 16, Math.sin(ph) * 0.4, true, true);
  dLeg2(96, by + 10, Math.sin(ph + Math.PI) * 0.4, true, false);
  // neck: thick, low and forward like a hunting beast
  const hx = 196 + breathe * 2, hy = by + 10 + Math.sin(d.t * 0.06) * 3 + (d.breath > 0 ? -6 : 0);
  const N = tube([[70, by - 34, 50], [126, by - 50, 42], [170, by - 32, 34], [hx - 6, hy - 8, 28]], pat, 6);
  shadeTube(N, 0.35, 0.4);
  spikesAlong(N, 1, N.length - 1, 2, 30, 0.9, 7);
  dHead2(hx, hy, d.jaw, fl);
  ctx.restore();
  if (d.breath > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const gx = x + d.face * 330, gy = y;
    const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, 220); g.addColorStop(0, 'rgba(255,120,30,.35)'); g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g; ctx.fillRect(gx - 220, gy - 220, 440, 300); ctx.globalCompositeOperation = 'source-over';
  }
}
// thick armored leg with bone talons
function dLeg2(x, y, a, near, hind) {
  const pat = near ? dragonPat() : '#070506';
  const sh = 0.28 * a;
  let P;
  if (hind) P = [[x, y - 10, near ? 40 : 34], [x + 26 + a * 30, y + 46, near ? 26 : 22], [x - 4 + a * 40, y + 80, 15], [x + 8 + a * 46, y + 108, 13]];
  else P = [[x, y - 14, near ? 42 : 34], [x + 6 + a * 22, y + 50, near ? 26 : 21], [x + 10 + a * 36, y + 112, 18]];
  const L = tube(P, pat, 5);
  if (near) shadeTube(L, 0.3, 0.45);
  // armor plates on the shin
  if (near) { const q = L[Math.floor(L.length * 0.55)]; spike(q[0] - 4, q[1], -2.2, 22, 6); }
  const f = P[P.length - 1];
  // foot + talons
  ctx.fillStyle = near ? pat : '#070506'; ctx.beginPath(); ctx.ellipse(f[0] + 10, f[1] + 2, 24, 10, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#020102'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const cx = f[0] - 8 + i * 12, cy = f[1] + 6;
    const g = ctx.createLinearGradient(cx, cy, cx + 16, cy + 10); g.addColorStop(0, '#1a1414'); g.addColorStop(1, near ? '#b8a890' : '#5a5048');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 3, cy - 4); ctx.quadraticCurveTo(cx + 14, cy - 2, cx + 18, cy + 9); ctx.quadraticCurveTo(cx + 8, cy + 4, cx + 3, cy + 4); ctx.closePath(); ctx.fill();
  }
}
function dHead2(x, y, jaw, fl) {
  const pat = dragonPat();
  ctx.save(); ctx.translate(x, y); ctx.scale(1.32, 1.32); ctx.rotate(0.12);
  // crown of swept-back horns
  for (const [hx, hy, ang, len, w] of [[-6, -24, -2.35, 84, 10], [4, -26, -2.1, 66, 9], [-14, -16, -2.6, 70, 9], [12, -24, -1.9, 46, 7], [-18, -6, -2.9, 52, 8], [20, -20, -1.7, 30, 6], [-10, 4, -3.1, 34, 6]]) spike(hx, hy, ang, len, w);
  // lower jaw
  ctx.save(); ctx.translate(-2, 8); ctx.rotate(jaw * 0.5);
  ctx.fillStyle = pat; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(62, 2); ctx.lineTo(58, 12); ctx.lineTo(20, 22); ctx.lineTo(-8, 16); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#020102'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d8ccb0'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(8 + i * 7.5, 2); ctx.lineTo(10 + i * 7.5, -7 - (i % 2) * 3); ctx.lineTo(14 + i * 7.5, 2); ctx.fill(); }
  // chin spikes
  spike(4, 16, 2.3, 18, 4); spike(18, 18, 2.0, 14, 4);
  ctx.restore();
  // mouth glow
  ctx.globalCompositeOperation = 'lighter';
  if (jaw > 0.1) { const g = ctx.createRadialGradient(34, 10, 2, 34, 10, 46); g.addColorStop(0, `rgba(255,230,140,${jaw})`); g.addColorStop(0.4, `rgba(255,120,30,${jaw * 0.7})`); g.addColorStop(1, 'rgba(255,40,0,0)'); ctx.fillStyle = g; ctx.fillRect(-12, -36, 92, 92); }
  else { ctx.fillStyle = `rgba(255,90,25,${0.5 + Math.sin(frame * 0.08) * 0.2})`; ctx.fillRect(12, 8, 44, 3); }
  ctx.globalCompositeOperation = 'source-over';
  // upper skull: long wedge, armored
  ctx.fillStyle = fl ? '#fff' : pat; ctx.beginPath();
  ctx.moveTo(-26, 0); ctx.quadraticCurveTo(-20, -30, 8, -28); ctx.lineTo(40, -14); ctx.lineTo(66, -4); ctx.lineTo(70, 4); ctx.lineTo(60, 10); ctx.lineTo(0, 12); ctx.quadraticCurveTo(-22, 14, -26, 0); ctx.fill(); ctx.strokeStyle = '#020102'; ctx.lineWidth = 2.5; ctx.stroke();
  // plate seams + rim light
  ctx.strokeStyle = 'rgba(160,150,160,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-14, -22); ctx.quadraticCurveTo(10, -30, 60, -6); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(30, -10); ctx.moveTo(26, 2); ctx.lineTo(48, -6); ctx.stroke();
  // nose horns + brow blades
  spike(56, -6, -1.2, 16, 4); spike(44, -12, -1.4, 12, 3);
  spike(6, -24, -1.9, 22, 5); spike(20, -20, -1.6, 16, 4);
  // upper fangs
  ctx.fillStyle = '#e0d4b8'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(10 + i * 7.5, 10); ctx.lineTo(13 + i * 7.5, 18 + (i % 2) * 5); ctx.lineTo(16 + i * 7.5, 10); ctx.fill(); }
  // burning red eye + red seam glow
  ctx.globalCompositeOperation = 'lighter';
  const eg = ctx.createRadialGradient(18, -10, 0, 18, -10, 16); eg.addColorStop(0, 'rgba(255,235,200,1)'); eg.addColorStop(0.2, 'rgba(255,40,10,1)'); eg.addColorStop(1, 'rgba(255,0,0,0)');
  ctx.fillStyle = eg; ctx.fillRect(0, -28, 36, 36);
  ctx.strokeStyle = `rgba(255,40,15,${0.5 + Math.sin(frame * 0.07) * 0.2})`; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(-6, -2); ctx.lineTo(-2, 6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,90,30,.6)'; ctx.beginPath(); ctx.arc(64, 0, 2.5, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

// ---------- pickups ----------
function drawPickup(k) {
  const x = SX(k.x), y = SY(k.z, k.h) - 4 + Math.sin(k.t * 0.1) * 2;
  if (k.type === 'pot') {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y - 12, 2, x, y - 12, 30); g.addColorStop(0, 'rgba(120,200,255,.8)'); g.addColorStop(1, 'rgba(30,60,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 30, y - 42, 60, 60); ctx.globalCompositeOperation = 'source-over';
    const bg = ctx.createLinearGradient(x - 10, 0, x + 10, 0); bg.addColorStop(0, '#1a3aa0'); bg.addColorStop(0.5, '#6ac0ff'); bg.addColorStop(1, '#10206a');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(x, y - 9, 10, 11, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#05081a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x - 4, y - 25, 8, 7); ctx.fillStyle = '#c8a060'; ctx.fillRect(x - 6, y - 20, 12, 3);
  } else {
    ctx.fillStyle = '#e8dcc8'; ctx.fillRect(x - 2, y - 20, 6, 16);
    const g = ctx.createRadialGradient(x - 3, y - 14, 2, x, y - 10, 16); g.addColorStop(0, '#d0603a'); g.addColorStop(1, '#5a1a0a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x - 4, y - 8, 14, 10, -0.5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1a0804'; ctx.lineWidth = 2; ctx.stroke();
  }
}

// ---------- particles ----------
function drawParts() {
  for (const q of parts) {
    const x = SX(q.x), y = SY(q.z, q.h), a = Math.max(0, q.life / q.max);
    if (q.type === 'smoke') {
      ctx.fillStyle = `rgba(150,140,140,${a * 0.22})`; ctx.beginPath(); ctx.arc(x, y, q.size, 0, TAU); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const q of parts) {
    const x = SX(q.x), y = SY(q.z, q.h), a = Math.max(0, q.life / q.max);
    switch (q.type) {
      case 'spark': ctx.strokeStyle = `rgba(255,${180 + a * 70 | 0},${80 + a * 100 | 0},${a})`; ctx.lineWidth = q.size; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - q.vx * 2, y + q.vh * 2); ctx.stroke(); break;
      case 'elec': ctx.strokeStyle = `rgba(150,210,255,${a})`; ctx.lineWidth = q.size * 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - q.vx * 2 + rnd(-4, 4), y + q.vh * 2 + rnd(-4, 4)); ctx.stroke(); break;
      case 'glitter': { const tw = (Math.sin(q.life * 0.7 + q.x) * 0.5 + 0.5), r = q.size * (0.6 + tw * 0.8); ctx.strokeStyle = `rgba(${200 + tw * 50 | 0},${210 + tw * 45 | 0},${225 + tw * 30 | 0},${a * (0.5 + tw * 0.45)})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - r * 1.8, y); ctx.lineTo(x + r * 1.8, y); ctx.moveTo(x, y - r * 1.8); ctx.lineTo(x, y + r * 1.8); ctx.stroke(); ctx.fillStyle = `rgba(235,240,250,${a})`; ctx.fillRect(x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8); break; }
      case 'soulfx': { if (IMG.ghost) { ctx.save(); ctx.globalAlpha = a * 0.5; ctx.translate(x, y); const sc2 = 0.45 * q.sc * (1 + (1 - a) * 0.4); ctx.scale(-q.face * sc2, sc2); ctx.drawImage(IMG.ghost, -GH_A[0], -GH_A[1] + 140); ctx.restore(); } else { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(q.face * q.sc, q.sc); soulHead(0, 0, 0.9 * a, 1, 0); ctx.restore(); } break; }
      case 'stink': { const g = ctx.createRadialGradient(x, y, 0, x, y, q.size); g.addColorStop(0, `rgba(140,190,60,${a * 0.25})`); g.addColorStop(1, 'rgba(80,120,20,0)'); ctx.fillStyle = g; ctx.fillRect(x - q.size, y - q.size, q.size * 2, q.size * 2); break; }
      case 'wisp': { const g = ctx.createRadialGradient(x, y, 0, x, y, q.size); g.addColorStop(0, `rgba(150,155,165,${a * 0.3})`); g.addColorStop(1, 'rgba(60,64,70,0)'); ctx.fillStyle = g; ctx.fillRect(x - q.size, y - q.size, q.size * 2, q.size * 2); break; }
      case 'ember': ctx.fillStyle = `rgba(255,${120 + a * 100 | 0},40,${a})`; ctx.fillRect(x, y, q.size, q.size); break;
      case 'fire': {
        const r = q.size, t = 1 - a;
        const col = q.dark ? (t < 0.25 ? '255,150,70' : t < 0.55 ? '220,40,5' : t < 0.8 ? '120,10,0' : '40,8,8') : t < 0.2 ? '255,240,180' : t < 0.5 ? '255,160,40' : t < 0.8 ? '220,60,10' : '90,20,10';
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a * 0.9})`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); break;
      }
      case 'tracer': ctx.strokeStyle = `rgba(255,220,140,${a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - q.vx * 1.4, y); ctx.stroke(); break;
      case 'bolt': {
        ctx.strokeStyle = `rgba(140,200,255,${a})`; ctx.lineWidth = 5; const x2 = SX(q.x2);
        ctx.beginPath(); ctx.moveTo(x, y); let bx = x; const n = 8; for (let i = 1; i <= n; i++) { bx = lerp(x, x2, i / n); ctx.lineTo(bx, y + rnd(-14, 14)); } ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 1.5; ctx.stroke(); break;
      }
      case 'ring': {
        const k = 1 - a, r = lerp(q.r0, q.r1, 1 - (1 - k) * (1 - k));
        ctx.strokeStyle = `rgba(${q.col},${a * 0.8})`; ctx.lineWidth = 6 * a + 1; ctx.beginPath(); ctx.ellipse(x, SY(q.z, 0), r, r * 0.28, 0, 0, TAU); ctx.stroke(); break;
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const q of parts) {
    const x = SX(q.x), y = SY(q.z, q.h), a = Math.max(0, q.life / q.max);
    if (q.type === 'ichor') { ctx.fillStyle = `rgba(90,10,8,${a})`; ctx.beginPath(); ctx.arc(x, y, q.size, 0, TAU); ctx.fill(); }
    else if (q.type === 'gore') { ctx.fillStyle = `rgba(150,12,8,${a})`; ctx.beginPath(); ctx.ellipse(x, y, q.size, q.size * 1.3, 0, 0, TAU); ctx.fill(); }
    else if (q.type === 'head') drawFlyingHead(q, x, y, a);
    else if (q.type === 'chip') { ctx.fillStyle = `rgba(222,210,180,${a})`; ctx.fillRect(x, y, q.size, q.size * 0.7); }
    else if (q.type === 'bone') { ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); boneSeg(-q.len / 2, 0, q.len / 2, 0, 3.2); ctx.restore(); }
    else if (q.type === 'skull') { ctx.save(); ctx.translate(x, y); ctx.scale(q.face * q.sc, q.sc); ctx.rotate(q.rot); ctx.translate(-4, 12); drawSkull(q.hat, false, 0.3, 0.25); ctx.restore(); }
    else if (q.type === 'dbot') { if (botSpr) { ctx.save(); ctx.translate(x, y - 3); ctx.rotate(q.rot + Math.PI / 2); const k = 0.8 * q.sz; ctx.scale(k, k); ctx.drawImage(botSpr[(frame >> 2) & 1], -12, -12); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,40,15,.9)'; ctx.fillRect(x + Math.cos(q.rot) * 3 - 1.2, y - 3 + Math.sin(q.rot) * 3 - 1.2, 2.6, 2.6); ctx.globalCompositeOperation = 'source-over'; } }
    else if (q.type === 'goo') { ctx.fillStyle = `rgba(140,170,30,${a})`; ctx.beginPath(); ctx.arc(x, y, q.size, 0, TAU); ctx.fill(); }
    else if (q.type === 'torso') { ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); drawHumanoid(q.ent, 0, 72 * q.sc, 'upper'); ctx.restore(); }
    else if (q.type === 'gib') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); const r = q.size;
      ctx.fillStyle = q.charred ? '#1a1010' : '#6a0a06'; ctx.beginPath(); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU; ctx.lineTo(Math.cos(an) * r * q.pts[i], Math.sin(an) * r * q.pts[i] * 0.8); } ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b01a10'; ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.2, r * 0.45, r * 0.3, 0, 0, TAU); ctx.fill();
      if (q.bone) { ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * 1.3, 0); ctx.lineTo(r * 1.3, 0); ctx.stroke(); ctx.fillStyle = '#e8dcc4'; ctx.beginPath(); ctx.arc(r * 1.3, 0, 3, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    else if (q.type === 'sleg') { ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); ctx.strokeStyle = '#120a0c'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(0, -12); ctx.lineTo(20, 4); ctx.stroke(); ctx.fillStyle = '#8aa020'; ctx.beginPath(); ctx.arc(-18, 0, 3, 0, TAU); ctx.fill(); ctx.restore(); }
    else if (q.type === 'shell') { ctx.fillStyle = `rgba(210,160,80,${a})`; ctx.fillRect(x, y, 4, 2); }
    else if (q.type === 'debris') { ctx.fillStyle = `rgba(50,40,40,${a})`; ctx.fillRect(x, y, q.size, q.size * 0.8); }
  }
}
function drawMagic() {
  const m = magicFx, t = P.t;
  ctx.fillStyle = `rgba(20,30,80,${Math.min(0.45, t / 40)})`; ctx.fillRect(0, 0, W, H);
  if (t >= 26 && t < 60) {
    ctx.globalCompositeOperation = 'lighter';
    for (const e of m.targets) {
      const tg = e.kind === 'dragon' ? e : e;
      const x = SX(tg.x), y = SY(tg.z, tg.h + tg.ht * 0.5);
      for (let k = 0; k < 2 + Math.min(4, m.lvl); k++) {
        ctx.strokeStyle = k ? 'rgba(255,255,255,.9)' : 'rgba(120,170,255,.7)'; ctx.lineWidth = k ? 2 : 10;
        ctx.beginPath(); let bx = x + rnd(-80, 80); ctx.moveTo(bx, -10);
        for (let yy = 0; yy < y; yy += 30) { bx += rnd(-26, 26); ctx.lineTo(bx, yy); }
        ctx.lineTo(x, y); ctx.stroke();
      }
      const g = ctx.createRadialGradient(x, y, 4, x, y, 80); g.addColorStop(0, 'rgba(200,230,255,.8)'); g.addColorStop(1, 'rgba(60,100,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 80, y - 80, 160, 160);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------- HUD ----------------
function drawHUD() {
  // compact player panel, top-left and clear of the fighting lane
  const hx = 8, hy = 6;
  ctx.fillStyle = 'rgba(8,5,6,.58)'; rr(ctx, hx, hy, 258, 50, 7); ctx.fill(); ctx.strokeStyle = 'rgba(176,119,58,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(hx + 24, hy + 25, 19, 0, TAU); ctx.fillStyle = '#1a1210'; ctx.fill(); ctx.clip();
  ctx.translate(hx + 21, hy + 28); ctx.scale(0.6, 0.6); ctx.translate(-12, 318); drawHelmet(false); ctx.restore();
  ctx.strokeStyle = '#b0773a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hx + 24, hy + 25, 19, 0, TAU); ctx.stroke();
  ctx.textAlign = 'left'; ctx.font = '700 12px Cinzel, Georgia, serif'; ctx.fillStyle = '#e8dcc8'; ctx.fillText('IRON WARDEN', hx + 50, hy + 16);
  ctx.font = '600 12px Oswald, sans-serif'; ctx.fillStyle = '#c9b28c'; ctx.fillText('\u00d7' + Math.max(0, P.lives), hx + 150, hy + 16);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd890'; ctx.fillText(String(stats.score || 0).padStart(6, '0'), hx + 250, hy + 16); ctx.textAlign = 'left';
  const segs = 10, hp = Math.max(0, P.hp / P.maxhp);
  for (let i = 0; i < segs; i++) {
    const part = clamp(hp * segs - i, 0, 1);
    ctx.fillStyle = '#1a0a08'; ctx.fillRect(hx + 50 + i * 20, hy + 22, 18, 9);
    if (part > 0) { ctx.fillStyle = hp < 0.3 ? (frame % 20 < 10 ? '#ff5030' : '#b01808') : '#ff9a40'; ctx.fillRect(hx + 50 + i * 20, hy + 22, 18 * part, 9); }
  }
  if (P.power > 0) {
    ctx.fillStyle = '#06101e'; ctx.fillRect(hx + 50, hy + 36, 198, 9);
    const g2 = ctx.createLinearGradient(hx + 50, 0, hx + 248, 0); g2.addColorStop(0, '#d8f4ff'); g2.addColorStop(1, '#2a7aff');
    ctx.fillStyle = g2; ctx.fillRect(hx + 50, hy + 36, 198 * P.power / P.powerMax, 9);
    ctx.fillStyle = '#06101e'; ctx.font = '700 9px Oswald, sans-serif'; ctx.fillText('OVERCHARGE', hx + 54, hy + 44);
  } else {
    for (let i = 0; i < 6; i++) {
      const px = hx + 56 + i * 15, py = hy + 42, on = i < P.pots;
      ctx.fillStyle = on ? '#5ab0ff' : 'rgba(80,90,120,.35)'; ctx.beginPath(); ctx.ellipse(px, py, 4.5, 5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = on ? '#a07040' : 'rgba(80,70,60,.4)'; ctx.fillRect(px - 2, py - 8, 4, 3);
    }
    ctx.font = '600 10px Oswald, sans-serif'; ctx.fillStyle = '#8fb8e8'; ctx.fillText(P.pots ? 'POWER READY' : 'POWER', hx + 148, hy + 46);
  }
  if (P.mount) { ctx.font = '600 11px Oswald, sans-serif'; ctx.fillStyle = '#ff9040'; ctx.fillText('RIDING \u2014 SWORD BREATHES FIRE', hx + 4, hy + 70); }
  // top centre: boss bar, or the stage progress strip
  if (boss && !boss.remove) {
    const bw = Math.min(380, W * 0.34), bx = W / 2 - bw / 2, by = 26;
    ctx.fillStyle = 'rgba(8,5,6,.7)'; rr(ctx, bx - 10, 5, bw + 20, 36, 6); ctx.fill();
    ctx.font = '700 12px Cinzel, Georgia, serif'; ctx.fillStyle = boss.kind === 'matriarch' ? '#cdeeff' : '#ffcf9a'; ctx.textAlign = 'center'; ctx.fillText(BOSSNAME(), W / 2, 20);
    ctx.fillStyle = '#1a0806'; ctx.fillRect(bx, by, bw, 8);
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    if (boss.kind === 'matriarch') { g.addColorStop(0, '#bff0ff'); g.addColorStop(1, '#2a6ab0'); } else { g.addColorStop(0, '#ff6020'); g.addColorStop(1, '#8a0a04'); }
    ctx.fillStyle = g; ctx.fillRect(bx, by, bw * Math.max(0, boss.hp / boss.maxhp), 8);
  } else if (zone !== 'under') {
    const bw = Math.min(260, W * 0.24), bx = W / 2 - bw / 2, by = 18, span = Math.max(1, LEVEL_END - W), f = clamp(cam.x / span, 0, 1);
    ctx.font = '600 11px Oswald, sans-serif'; ctx.fillStyle = 'rgba(232,220,200,.8)'; ctx.textAlign = 'right'; ctx.fillText('STAGE ' + stage, bx - 12, by + 4);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; rr(ctx, bx - 2, by - 3, bw + 4, 6, 3); ctx.fill();
    ctx.fillStyle = stage === 2 ? '#8fd8ff' : '#ffb050'; ctx.fillRect(bx, by - 1, bw * f, 2);
    for (const wv of WAVES) if (!wv.boss && !wv.thief) { const u = clamp(wv.at / span, 0, 1); ctx.fillStyle = u <= f ? 'rgba(255,200,120,.8)' : 'rgba(232,220,200,.4)'; ctx.fillRect(bx + bw * u - 1, by - 4, 2, 8); }
    ctx.fillStyle = '#fff2d8'; ctx.beginPath(); ctx.moveTo(bx + bw * f, by - 3); ctx.lineTo(bx + bw * f - 5, by - 11); ctx.lineTo(bx + bw * f + 5, by - 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8c8b0'; ctx.beginPath(); ctx.arc(bx + bw + 10, by, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#c01808'; ctx.fillRect(bx + bw + 6, by - 2, 3, 3); ctx.fillRect(bx + bw + 11, by - 2, 3, 3);
  } else { ctx.font = '700 12px Cinzel, Georgia, serif'; ctx.fillStyle = '#ff9a60'; ctx.textAlign = 'center'; ctx.fillText('THE UNDERWORLD \u2014 FIND THE CHAIN TO CLIMB OUT', W / 2, 22); }
  // one-time control tips
  if (tipCur) {
    const a = Math.max(0, Math.min(1, tipCur.t / 12, (tipCur.dur - tipCur.t) / 20));
    ctx.globalAlpha = a; ctx.font = '600 15px Oswald, sans-serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(tipCur.txt).width + 30;
    ctx.fillStyle = 'rgba(10,6,4,.8)'; rr(ctx, W / 2 - tw / 2, 50, tw, 28, 14); ctx.fill(); ctx.strokeStyle = 'rgba(255,200,120,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffe2b0'; ctx.fillText(tipCur.txt, W / 2, 69); ctx.globalAlpha = 1;
  }
  // GO arrow after a wave is cleared
  if (goT > 0) {
    const on = (frame / 14 | 0) % 2 === 0;
    ctx.textAlign = 'right'; ctx.font = '900 46px Cinzel Decorative, Georgia, serif'; ctx.lineWidth = 6; ctx.strokeStyle = '#2a0a04';
    ctx.fillStyle = on ? '#ffe08a' : '#c98a3a'; ctx.strokeText('GO', W - 100, 214); ctx.fillText('GO', W - 100, 214);
    for (let i = 0; i < 3; i++) {
      const ph = (frame * 0.04 + i / 3) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI); ctx.fillStyle = '#ffcf6a'; const ax = W - 90 + ph * 44;
      ctx.beginPath(); ctx.moveTo(ax, 176); ctx.lineTo(ax + 22, 198); ctx.lineTo(ax, 220); ctx.lineTo(ax + 8, 198); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // banner
  if (banner) {
    const k = banner.t, a = Math.min(1, k / 20) * Math.min(1, (banner.dur - k) / 25);
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 170, W, 120);
    ctx.textAlign = 'center';
    ctx.font = '900 56px Cinzel Decorative, Georgia, serif';
    ctx.fillStyle = banner.red ? '#ff4a20' : banner.ice ? '#c8eeff' : '#e8c890'; ctx.strokeStyle = banner.ice ? '#04101e' : '#140604'; ctx.lineWidth = 6;
    const sc = 1 + Math.max(0, (20 - k) / 20) * 0.3;
    ctx.save(); ctx.translate(W / 2, 236); ctx.scale(sc, sc); ctx.strokeText(banner.big, 0, 0); ctx.fillText(banner.big, 0, 0); ctx.restore();
    ctx.font = '700 18px Cinzel, Georgia, serif'; ctx.fillStyle = banner.ice ? '#9ccbe0' : '#c9b28c'; ctx.fillText(banner.small, W / 2, 270);
    ctx.globalAlpha = 1;
  }
  // corner buttons
  ctx.textAlign = 'center';
  for (const b of UIB) {
    ctx.fillStyle = 'rgba(8,5,6,.6)'; ctx.beginPath(); ctx.arc(b.x, b.y, 17, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(176,119,58,.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#e8dcc8'; ctx.fillStyle = '#e8dcc8'; ctx.lineWidth = 2;
    if (b.id === 'mute') { ctx.beginPath(); ctx.moveTo(b.x - 8, b.y - 3); ctx.lineTo(b.x - 4, b.y - 3); ctx.lineTo(b.x + 2, b.y - 8); ctx.lineTo(b.x + 2, b.y + 8); ctx.lineTo(b.x - 4, b.y + 3); ctx.lineTo(b.x - 8, b.y + 3); ctx.fill(); if (muted) { ctx.beginPath(); ctx.moveTo(b.x + 5, b.y - 5); ctx.lineTo(b.x + 11, b.y + 5); ctx.moveTo(b.x + 11, b.y - 5); ctx.lineTo(b.x + 5, b.y + 5); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(b.x + 3, b.y, 6, -0.8, 0.8); ctx.stroke(); } }
    if (b.id === 'pause') { ctx.fillRect(b.x - 6, b.y - 7, 4, 14); ctx.fillRect(b.x + 2, b.y - 7, 4, 14); }
    if (b.id === 'fs') { ctx.strokeRect(b.x - 7, b.y - 6, 14, 12); }
  }
  ctx.restore();
}
function drawTouch() {
  ctx.setTransform(K, 0, 0, K, OX, OY);
  ctx.save();
  if (stick.id !== null) {
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.strokeStyle = 'rgba(232,220,200,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(stick.bx, stick.by, 62, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(232,200,150,.35)'; ctx.beginPath(); ctx.arc(stick.bx + clamp(stick.x - stick.bx, -62, 62), stick.by + clamp(stick.y - stick.by, -62, 62), 26, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(232,220,200,.18)'; ctx.font = '600 13px Oswald, sans-serif'; ctx.textAlign = 'center';
    ctx.font = (13 * TS | 0) + 'px Oswald, sans-serif'; ctx.beginPath(); ctx.arc(STICK_HINT.x, STICK_HINT.y, 56 * TS, 0, TAU); ctx.strokeStyle = 'rgba(232,220,200,.18)'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillText('MOVE', STICK_HINT.x, STICK_HINT.y + 4 * TS);
  }
  for (const b of BTN) {
    const held = btnHeld[b.k];
    const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 2, b.x, b.y, b.r);
    const col = b.k === 'mag' ? ['90,160,255', '20,40,120'] : b.k === 'atk' ? ['210,225,240', '60,70,90'] : b.k === 'shd' ? ['255,150,50', '130,40,8'] : ['230,200,150', '80,60,40'];
    g.addColorStop(0, `rgba(${col[0]},${held ? 0.75 : 0.45})`); g.addColorStop(1, `rgba(${col[1]},${held ? 0.7 : 0.4})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (held ? 0.94 : 1), 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,190,.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff6e8'; ctx.font = '700 ' + ((b.k === 'atk' ? 15 : 12) * TS | 0) + 'px Oswald, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(b.label, b.x, b.y + 5 * TS);
    if (b.k === 'mag') { ctx.fillStyle = '#bfe0ff'; ctx.font = '700 11px Oswald'; ctx.fillText(P ? P.pots + '/6' : '', b.x, b.y + 19 * TS); }
  }
  ctx.restore();
}

// ---------------- screens ----------------
function cover(img, zoom = 1, px = 0.5, py = 0.5) {
  if (!img) return;
  const s = Math.max(W / img.width, H / img.height) * zoom;
  const w = img.width * s, h = img.height * s;
  ctx.drawImage(img, (W - w) * px, (H - h) * py, w, h);
}
function titleText(txt, y, size, col = '#e8c890', low = '#8a4a1a') {
  ctx.textAlign = 'center'; ctx.font = `900 ${size}px "Cinzel Decorative", Georgia, serif`;
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(20,4,2,.9)'; ctx.strokeText(txt, W / 2, y);
  const g = ctx.createLinearGradient(0, y - size, 0, y); g.addColorStop(0, '#fff0d0'); g.addColorStop(0.5, col); g.addColorStop(1, low);
  ctx.fillStyle = g; ctx.fillText(txt, W / 2, y);
}
function drawTitle() {
  const t = stateT;
  if (IMG.title) cover(IMG.title, 1.08 + Math.sin(t * 0.004) * 0.03, 0.5, 0.42); else drawTitleScene(t);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(0.55, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.92)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(BG.vig, 0, 0, W, H);
  // embers
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 60; i++) { const x = (i * 97 + t * (0.4 + (i % 5) * 0.2)) % W, y = H - ((i * 53 + t * (0.8 + (i % 3) * 0.4)) % H); ctx.fillStyle = `rgba(255,${120 + (i % 4) * 30},40,${0.4 + (i % 3) * 0.2})`; ctx.fillRect(W - x, y, 2, 2); }
  ctx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.shadowColor = 'rgba(255,60,20,.8)'; ctx.shadowBlur = 30;
  titleText('QUADRAYPE', 380, 78);
  ctx.restore();
  ctx.font = '700 16px Cinzel, Georgia, serif'; ctx.fillStyle = '#c9b28c'; ctx.textAlign = 'center';
  ctx.fillText('STAGE 1 · THE BURNING CITY', W / 2, 412);
  if ((t / 30 | 0) % 2 === 0) { ctx.font = '700 22px Oswald, Impact, sans-serif'; ctx.fillStyle = '#ffdd99'; ctx.fillText(!titleMusicOn ? (usingTouch ? 'TAP ANYWHERE' : 'PRESS ANY KEY') : (usingTouch ? 'TAP TO START' : 'PRESS ENTER OR ATTACK TO START'), W / 2, 462); }
  ctx.font = '500 13px Oswald, sans-serif'; ctx.fillStyle = 'rgba(232,220,200,.75)';
  ctx.fillText(usingTouch ? 'Left thumb: move (push hard to run)  ·  SWORD stabs  ·  SHIELD throws  ·  JUMP over lava and onto dragons' : 'Move: Arrows/WASD (double-tap to run)  ·  Sword: J/Z  ·  Shield throw: U/V  ·  Jump: K/X/Space  ·  Power: L/C', W / 2, 500);
  ctx.fillText('Turn your phone sideways for the best view', W / 2, 522 + (usingTouch && innerHeight > innerWidth ? 0 : 999));
}
const STORY = [
  { img: 'story1', lines: ['The old world fell to the Horned Legion.', 'Its cities burn. Its kings are bones.'] },
  { img: 'story2', lines: ['One war-engine still walks —', 'chained to a beast of fire and fury.'] },
  { img: 'story3', lines: ['Tonight he marches on the Colossus’ gate.', 'No mercy. No retreat.'] },
];
function drawIntro() {
  const t = stateT, per = 220, i = Math.min(2, t / per | 0), k = (t - i * per) / per;
  const s = STORY[i];
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const img = IMG[s.img];
  const a = Math.min(1, k * 6) * Math.min(1, (1 - k) * 6);
  if (!img) { drawBackdrop(t * 0.8 + i * 1500, 0.5); if (i === 1) drawMech(fakeWarden('walk', t), W * 0.5, H - 30, MS * 1.05); }
  ctx.globalAlpha = Math.max(0, a);
  if (img) {
    const sz = 400 * (1 + k * 0.08);
    ctx.drawImage(img, W / 2 - sz / 2 - 180, H / 2 - sz / 2 - 10, sz, sz);
    ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 200 - 180, H / 2 - 210, 400, 400);
  }
  ctx.textAlign = 'left'; ctx.font = (img ? '700 22px' : '700 28px') + ' Cinzel, Georgia, serif'; ctx.fillStyle = '#e8dcc8';
  s.lines.forEach((ln, j) => {
    const shown = Math.floor(clamp((k * per - 20 - j * 60) * 0.9, 0, ln.length));
    if (img) { ctx.fillText(ln.slice(0, shown), W / 2 + 50, H / 2 - 20 + j * 40); return; }
    const x0 = W / 2 - ctx.measureText(ln).width / 2, y0 = 130 + j * 46;
    ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = 6; ctx.strokeText(ln.slice(0, shown), x0, y0); ctx.fillText(ln.slice(0, shown), x0, y0);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'right'; ctx.font = '600 13px Oswald, sans-serif'; ctx.fillStyle = 'rgba(232,220,200,.6)'; ctx.fillText(usingTouch ? 'Tap to skip' : 'Press Enter to skip', W - 24, H - 20);
}
function drawPause() {
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
  titleText('PAUSED', H / 2, 54);
  ctx.font = '600 16px Oswald'; ctx.fillStyle = '#c9b28c'; ctx.textAlign = 'center'; ctx.fillText(usingTouch ? 'Tap the pause button to resume' : 'Press P to resume', W / 2, H / 2 + 40);
}
function drawOver() {
  const a = Math.min(1, stateT / 60);
  ctx.fillStyle = `rgba(20,0,0,${a * 0.75})`; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a; titleText('GAME OVER', H / 2, 70, '#ff4a20');
  ctx.font = '600 18px Oswald'; ctx.fillStyle = '#e8dcc8'; ctx.textAlign = 'center';
  if (stateT > 90) ctx.fillText((usingTouch ? 'Tap' : 'Press Enter') + ' to continue from Stage ' + stage, W / 2, H / 2 + 50);
  ctx.globalAlpha = 1;
}
function drawClear() {
  const a = Math.min(1, stateT / 60);
  ctx.globalAlpha = a;
  if (IMG.clear) cover(IMG.clear, 1.02 + stateT * 0.0002, 0.5, 0.35); else { drawBackdrop(stateT * 0.5, 0.25); drawMech(fakeWarden('idle', stateT), W - 190, H - 70, MS * 0.95); }
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.9)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.shadowColor = 'rgba(255,60,20,.8)'; ctx.shadowBlur = 24; titleText('STAGE CLEAR', 90, 56); ctx.restore();
  ctx.font = '600 17px Oswald'; ctx.fillStyle = '#e8dcc8'; ctx.textAlign = 'center';
  const tm = stats.time || 0;
  ctx.fillText(`Foes slain ${stats.kills}   ·   Time ${Math.floor(tm / 60)}:${String(Math.floor(tm % 60)).padStart(2, '0')}   ·   Lives lost ${stats.lostLives}`, W / 2, 126);
  ctx.font = '900 30px "Cinzel Decorative", Georgia, serif'; ctx.fillStyle = '#ff5a2a'; ctx.fillText('NEXT: THE FROZEN CITADEL', W / 2, H - 52); ctx.font = '700 20px Oswald, sans-serif'; ctx.fillStyle = '#ffd890'; ctx.fillText('SCORE ' + (stats.score || 0), W / 2, 156);
  if (stateT > 90) { ctx.font = '600 15px Oswald'; ctx.fillStyle = '#c9b28c'; ctx.fillText(usingTouch ? 'Tap to march on' : 'Press Enter to march on', W / 2, H - 22); }
  ctx.globalAlpha = 1;
}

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
  W = Math.round(clamp(H * innerWidth / innerHeight, 960, 1200));
  K = Math.min(cv.width / W, cv.height / H); OX = (cv.width - W * K) / 2; OY = (cv.height - H * K) / 2;
  PORTRAIT = innerHeight > innerWidth * 1.15;
  if (PORTRAIT) OY = Math.round(Math.min(OY, cv.height * 0.07));
  layoutUI(); if (cam) cam.max = (zone === 'under' ? UNDER_END : LEVEL_END) - W;
  ctx.imageSmoothingQuality = 'high';
  buildBG(); if (stage === 2 || BG2.sky) buildBG2();
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); });

Promise.all(SRCS.map(loadImg).concat([musicReady.then(bump), document.fonts ? document.fonts.ready : Promise.resolve()])).then(() => {
  if (IMG.ghost) FL.ghost = tint(IMG.ghost, '#ffffff');
  for (const k of ['mech_body', 'mech_legL', 'mech_legR', 'm2_idle', 'm2_walk', 'm2_slash', 'm2_idle_ns', 'm2_walk_ns', 'm2_slash_ns']) if (IMG[k]) { FL[k] = tint(IMG[k], '#ffffff'); RIM[k] = rimOf(IMG[k]); }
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
}
