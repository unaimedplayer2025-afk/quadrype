'use strict';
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

