'use strict';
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

