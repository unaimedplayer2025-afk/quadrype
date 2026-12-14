'use strict';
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

