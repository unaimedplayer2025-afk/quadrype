'use strict';
// ============================================================
//  ART PASS (all code-drawn): hero lighting, squash & stretch and afterimages,
//  impact / dust / death effects, layered weather, firelit and frozen backdrops
// ============================================================
let fx = [];
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// ---------- effects ----------
function impactFx(t, dir, heavy) {
  const x = t.x - dir * t.w * 0.4, h = t.h + t.ht * 0.55;
  fx.push({ type: 'impact', x, z: t.z + 0.5, h, life: heavy ? 9 : 7, max: heavy ? 9 : 7, size: heavy ? 46 : 32, rot: rnd(0, TAU), col: t.kind === 'player' ? '255,90,60' : stage === 2 ? '200,240,255' : '255,230,170' });
}
function dustFx(x, z, s = 1, n = 7) {
  const snow = stage === 2 && zone === 'surface';
  for (let i = 0; i < n; i++) fx.push({ type: 'dust', x: x + rnd(-30, 30) * s, z: z + rnd(-6, 6), h: rnd(0, 8), vx: rnd(-1.6, 1.6) * s, vz: 0, vh: rnd(0.2, 1.1), life: rnd(26, 40), max: 40, size: rnd(8, 15) * s, col: snow ? '225,238,255' : '120,100,90' });
}
function deathFx(t) {
  if (t.kind === 'player' || isBoss(t)) return;
  const icy = stage === 2 || t.frost;
  const n = t.kind === 'brute' ? 26 : 16;
  for (let i = 0; i < n; i++) {
    if (icy) fx.push({ type: 'ice', x: t.x + rnd(-20, 20), z: t.z, h: t.h + rnd(20, t.ht * 0.8), vx: rnd(-5, 5), vz: rnd(-1, 1), vh: rnd(2, 8), life: rnd(40, 70), max: 70, size: rnd(3, 7), rot: rnd(0, TAU), vr: rnd(-0.3, 0.3) });
    else parts.push({ type: 'ember', x: t.x + rnd(-24, 24), z: t.z, h: t.h + rnd(10, t.ht * 0.8), vx: rnd(-2.5, 2.5), vz: 0, vh: rnd(1, 4), life: rnd(50, 110), max: 110, size: rnd(1.5, 3.2) });
  }
}
function heroFx(p) {
  if (!p || p.mount) return;
  const k = p.pscale || 1;
  if (p.st === 'run' && p.t % 7 === 0) fx.push({ type: 'dust', x: p.x - p.face * 30 * k, z: p.z, h: 2, vx: -p.face * rnd(0.5, 1.5), vz: 0, vh: rnd(0.2, 0.8), life: 28, max: 28, size: rnd(8, 12) * k, col: stage === 2 ? '225,238,255' : '120,100,90' });
  if ((p.st === 'dash' || (p.st === 'atk' && (p.atk === 'thrust' || p.atk === 'dash'))) && p.t % 2 === 0) parts.push({ type: 'spark', x: p.x - p.face * 20, z: p.z, h: 4, vx: -p.face * rnd(2, 5), vz: 0, vh: rnd(1, 3), life: 12, max: 14, size: 1.6 });
  if (p.st === 'land' && p._ls !== 'land') dustFx(p.x, p.z, k, p.dive ? 14 : 8);
  p._ls = p.st;
  // afterimage trail
  p.trail = p.trail || [];
  p.trail.push(p.x); if (p.trail.length > 10) p.trail.shift();
}
function updateFx() {
  for (const q of fx) {
    q.life--;
    if (q.type === 'dust') { q.x += q.vx; q.h += q.vh; q.vx *= 0.94; q.size *= 1.025; }
    else if (q.type === 'ice') { q.x += q.vx; q.z += q.vz; q.h += q.vh; q.vh -= 0.4; q.rot += q.vr; if (q.h < 0) { q.h = 0; q.vh *= -0.3; q.vx *= 0.5; q.vr *= 0.5; } }
  }
  fx = fx.filter(q => q.life > 0);
  if (fx.length > 400) fx.splice(0, fx.length - 400);
}
function drawFx() {
  for (const q of fx) {
    const x = SX(q.x), y = SY(q.z, q.h), a = Math.max(0, q.life / q.max);
    if (q.type === 'dust') { const g = ctx.createRadialGradient(x, y, 0, x, y, q.size); g.addColorStop(0, 'rgba(' + q.col + ',' + (a * 0.35) + ')'); g.addColorStop(1, 'rgba(' + q.col + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - q.size, y - q.size, q.size * 2, q.size * 2); }
    else if (q.type === 'ice') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); ctx.globalAlpha = Math.min(1, a * 2);
      ctx.fillStyle = 'rgba(215,240,255,.95)'; ctx.strokeStyle = 'rgba(40,80,120,.9)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, -q.size); ctx.lineTo(q.size * 0.55, 0); ctx.lineTo(0, q.size); ctx.lineTo(-q.size * 0.55, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(-1, -q.size * 0.6, 1.5, q.size * 0.5); ctx.restore();
    }
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const q of fx) if (q.type === 'impact') {
    const x = SX(q.x), y = SY(q.z, q.h), a = q.life / q.max, r = q.size * (1.25 - a * 0.6);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 0.55); g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(' + q.col + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(' + q.col + ',' + (a * 0.95) + ')'; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const an = q.rot + i * TAU / 16, rr2 = i % 2 ? r * 0.28 : r * (i % 4 ? 0.8 : 1.15); ctx.lineTo(x + Math.cos(an) * rr2, y + Math.sin(an) * rr2 * 0.8); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// ---------- hero: lit off-screen, squash & stretch, afterimages ----------
let HC = null;
function drawHero(p, x, y, sc) {
  if (ctx.canvas !== cv) { drawPlayerPosed(p, x, y, sc); return; } // x-ray pass
  // squash & stretch around the feet
  let sx = 1, sy = 1, tilt = 0;
  if (p.st === 'land' && p.t < 9) { const k = (9 - Math.max(0, p.t)) / 9; sx = 1 + 0.08 * k; sy = 1 - 0.1 * k; }
  else if (p.st === 'jump') { const v = clamp(p.vh / 10, -1, 1); sy = 1 + v * 0.05; sx = 1 - v * 0.035; }
  else if (p.st === 'atk' && ATK[p.atk] && ATK[p.atk].act && p.f < ATK[p.atk].act[0]) { const k = p.f / ATK[p.atk].act[0]; sx = 1 + 0.035 * k; sy = 1 - 0.03 * k; }
  else if (p.st === 'hurt') { tilt = -0.07 * Math.min(1, p.stun / 10); }
  else if (p.st === 'dash') { sx = 1.06; sy = 0.96; }
  // render into an off-screen buffer (only the box around the hero) so it can be relit and echoed
  const fast = p.st === 'dash' || (p.st === 'atk' && (p.atk === 'thrust' || p.atk === 'dash' || p.atk === 'run'));
  if (!fast || window.__noGhost) {
    // normal path: draw straight to the screen (an off-screen pass every frame costs too much on weak GPUs)
    ctx.save(); ctx.translate(x, y); if (tilt) ctx.rotate(tilt * p.face); ctx.scale(sx, sy); ctx.translate(-x, -y);
    drawPlayerPosed(p, x, y, sc); ctx.restore();
    heroGroundLight(p, x, y); return;
  }
  // dashing / lunging: render into a small off-screen buffer so the mech can leave afterimages
  const s = (p.pscale || 1);
  const bx0 = Math.floor(OX + (x - 330 * s) * K), by0 = Math.floor(OY + (y - 470 * s) * K);
  const bw = Math.ceil(660 * s * K), bh = Math.ceil(520 * s * K);
  if (!HC) HC = document.createElement('canvas');
  if (HC.width < bw || HC.height < bh) { HC.width = bw; HC.height = bh; }
  const hc = HC.getContext('2d');
  hc.setTransform(1, 0, 0, 1, 0, 0); hc.clearRect(0, 0, bw, bh);
  hc.setTransform(K, 0, 0, K, OX - bx0, OY - by0);
  const main = ctx; ctx = hc;
  try {
    ctx.save(); ctx.translate(x, y); if (tilt) ctx.rotate(tilt * p.face); ctx.scale(sx, sy); ctx.translate(-x, -y);
    drawPlayerPosed(p, x, y, sc); ctx.restore();
  } finally { ctx = main; }
  // environment light: firelight from below in the burning city, cold skylight in the citadel
  if (!window.__noLight) {
  hc.setTransform(1, 0, 0, 1, 0, 0); hc.globalCompositeOperation = 'source-atop';
  const fy = OY + y * K - by0, ty = OY + (y - 260 * s) * K - by0;
  const lg = hc.createLinearGradient(0, fy, 0, ty);
  if (zone === 'under') { lg.addColorStop(0, 'rgba(255,60,20,.28)'); lg.addColorStop(1, 'rgba(255,60,20,0)'); }
  else if (stage === 2) { lg.addColorStop(0, 'rgba(120,170,230,.10)'); lg.addColorStop(0.6, 'rgba(120,170,230,0)'); lg.addColorStop(1, 'rgba(190,225,255,.22)'); }
  else { lg.addColorStop(0, 'rgba(255,120,40,.30)'); lg.addColorStop(0.55, 'rgba(255,120,40,.04)'); lg.addColorStop(1, 'rgba(255,170,90,0)'); }
  hc.fillStyle = lg; hc.fillRect(0, 0, bw, bh);
  if (stage === 1 && zone === 'surface') { const fl = 0.10 + Math.sin(frame * 0.23) * 0.03 + Math.sin(frame * 0.61) * 0.02; const cx0 = OX + x * K - bx0; const kg = hc.createLinearGradient(cx0 + 120 * s * K, 0, cx0 - 40 * s * K, 0); kg.addColorStop(0, 'rgba(255,150,60,' + fl + ')'); kg.addColorStop(1, 'rgba(255,150,60,0)'); hc.fillStyle = kg; hc.fillRect(0, 0, bw, bh); }
  hc.globalCompositeOperation = 'source-over';
  }
  // afterimages
  main.save(); main.setTransform(1, 0, 0, 1, 0, 0);
  if (fast && p.trail && p.trail.length > 3) {
    for (let i = 0; i < 3; i++) { const tx = p.trail[Math.max(0, p.trail.length - 3 - i * 2)]; const dx = Math.round((tx - p.x) * K); main.globalAlpha = 0.22 - i * 0.06; main.drawImage(HC, 0, 0, bw, bh, bx0 + dx, by0, bw, bh); }
  }
  main.globalAlpha = 1; main.drawImage(HC, 0, 0, bw, bh, bx0, by0, bw, bh);
  main.restore();
  heroGroundLight(p, x, y);
}
// cheap local light: firelight bouncing off the wet street / cold glow on the ice around the hero's feet
function heroGroundLight(p, x, y) {
  if (zone !== 'surface' || p.h > 60) return;
  const s = p.pscale || 1, gy = y + p.h, fl = stage === 2 ? 0.07 : 0.11 + Math.sin(frame * 0.23) * 0.03;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, gy, 0, x, gy, 110 * s); g.addColorStop(0, stage === 2 ? 'rgba(150,200,255,' + fl + ')' : 'rgba(255,130,50,' + fl + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, gy, 110 * s, 30 * s, 0, 0, TAU); ctx.fill(); ctx.restore();
}
// ---------- humanoid extras: smear, lava veins / frost crystals, breath, hurt squash ----------
function humanExtras(e, pal, P_, hipY, fl) {
  if (fl || e.charred || e.dead) return;
  const icy = e.frost || e.kind === 'rime';
  ctx.save(); ctx.translate(0, hipY); ctx.rotate(P_.lean);
  if (icy) {
    // frost crystals on the shoulders and a cold sheen down the chest
    ctx.fillStyle = 'rgba(220,245,255,.85)'; ctx.strokeStyle = 'rgba(30,70,110,.8)'; ctx.lineWidth = 1;
    for (const [cx0, cy0, a0, L] of [[-24, -60, -0.5, 14], [-18, -63, -0.15, 18], [26, -62, 0.35, 16], [30, -58, 0.8, 11], [-6, -8, 2.6, 8]]) { ctx.save(); ctx.translate(cx0, cy0); ctx.rotate(a0); ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(0, -L); ctx.lineTo(3, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(160,225,255,' + (0.16 + Math.sin(frame * 0.07 + e.ai) * 0.06) + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-16, -52); ctx.lineTo(-8, -30); ctx.lineTo(-14, -10); ctx.stroke();
  } else if (e.kind === 'demon' || e.kind === 'brute') {
    // molten veins pulsing under the hide
    ctx.globalCompositeOperation = 'lighter'; const pu = 0.35 + Math.sin(frame * 0.12 + e.ai) * 0.18;
    ctx.strokeStyle = 'rgba(255,' + (90 + (pu * 80 | 0)) + ',30,' + pu + ')'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-10, -48); ctx.lineTo(-4, -36); ctx.lineTo(-11, -24); ctx.lineTo(-6, -12); ctx.moveTo(12, -50); ctx.lineTo(7, -38); ctx.lineTo(14, -28); ctx.moveTo(-4, -36); ctx.lineTo(6, -34); ctx.stroke();
  }
  ctx.restore(); ctx.globalCompositeOperation = 'source-over';
  // weapon smear on the strike
  if (e.st === 'strike' && e.t < 9) {
    const shX = Math.sin(P_.lean) * 52 + 12, shY = hipY - Math.cos(P_.lean) * 52 + 6, k = Math.min(1, e.t / 5), a0 = -2.4, a1 = lerp(-2.4, 1.4, k);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const col = icy ? '170,230,255' : '255,170,90';
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(' + col + ',' + ((0.32 - i * 0.09) * (1 - e.t / 9)) + ')'; ctx.lineWidth = 14 - i * 4; ctx.beginPath(); ctx.arc(shX, shY, 78 + i * 6, -Math.PI / 2 - a0 + Math.PI, -Math.PI / 2 - a1 + Math.PI, a1 > a0); ctx.stroke(); }
    ctx.restore();
  }
  // breath vapour in the cold
  if (stage === 2 && zone === 'surface' && (frame + (e.ai | 0)) % 70 === 0 && window.__freeze !== true) parts.push({ type: 'smoke', x: e.x + e.face * 14 * e.T.scale, z: e.z - 1, h: e.h + e.ht * 0.86, vx: e.face * 0.6, vz: 0, vh: 0.3, life: 40, max: 40, size: 5 });
}
// ---------- spider legs: tapered, shaded, tetrapod gait, death curl ----------
function spiderLegs(e, bodyY, walk, FR, fl) {
  const lunging = e.st === 'lunge' || e.st === 'leap';
  const curl = (e.dead && (e.st === 'down' || e.st === 'dying')) ? Math.min(1, e.t / 18) : e.st === 'hurt' ? 0.25 : 0;
  for (let side = 1; side >= 0; side--) for (let i = 0; i < 4; i++) {
    const ph = walk + (i % 2 ? Math.PI : 0) + (side ? Math.PI : 0);
    const lift = e.st === 'walk' ? Math.max(0, Math.sin(ph)) : 0;
    const bx = -6 + i * 9, by = bodyY + 2;
    const reach = (i - 1.5) * 26 + (e.st === 'walk' ? Math.cos(ph) * 11 : 0);
    let kx = bx + reach * 0.6, ky = bodyY - 36 + (side ? 6 : 0) - lift * 9;
    let fx2 = bx + reach * 1.38, fy = lunging ? bodyY + 20 : -lift * 7;
    if (curl) { kx = lerp(kx, bx + reach * 0.3, curl); ky = lerp(ky, bodyY - 24, curl); fx2 = lerp(fx2, bx + reach * 0.12, curl); fy = lerp(fy, bodyY - 6, curl); }
    const col = fl ? '#ffffff' : FR ? (side ? '#28384a' : '#4e6a86') : (side ? '#1c1416' : '#3c2c2e');
    seg(bx, by, kx, ky, side ? 3.4 : 4.2, side ? 2.8 : 3.4, col, '#050304', 1.2);
    seg(kx, ky, fx2, fy, side ? 2.8 : 3.4, 1, col, '#050304', 1.2);
    if (!fl) {
      ctx.strokeStyle = 'rgba(10,6,8,.9)'; ctx.lineWidth = 0.8; ctx.beginPath();
      for (let k2 = 1; k2 < 6; k2++) { const u = k2 / 6, tx = lerp(kx, fx2, u), ty = lerp(ky, fy, u); ctx.moveTo(tx, ty); ctx.lineTo(tx + 3, ty - 3); }
      ctx.stroke();
      ctx.fillStyle = FR ? '#a8d0ee' : '#6a4a48'; ctx.beginPath(); ctx.arc(kx, ky, side ? 2.4 : 3, 0, TAU); ctx.fill();
      if (FR && !side) { ctx.fillStyle = 'rgba(225,248,255,.9)'; ctx.beginPath(); ctx.moveTo(kx - 2.5, ky); ctx.lineTo(kx + 1, ky - 9); ctx.lineTo(kx + 3, ky); ctx.fill(); }
    }
  }
}
function spiderShell(e, bodyY, FR, fl) {
  if (fl) return;
  ctx.save();
  // segment bands + rim light across the abdomen
  ctx.beginPath(); ctx.ellipse(-28, bodyY - 4, 32, 24, -0.15, 0, TAU); ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(-28 + i * 7, bodyY - 4, 8 + i * 2, 26, 0, -1.2, 1.2); ctx.stroke(); }
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = FR ? 'rgba(170,225,255,.35)' : 'rgba(255,120,50,.32)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(-28, bodyY - 4, 31, 23, -0.15, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
  ctx.restore();
  if (FR) { // ice crystals along the back
    ctx.fillStyle = 'rgba(220,245,255,.9)'; ctx.strokeStyle = 'rgba(30,70,110,.85)'; ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) { const ax = -48 + i * 9, ay = bodyY - 22 + Math.abs(i - 2) * 3, L = 9 + (i % 2) * 6; ctx.beginPath(); ctx.moveTo(ax - 3, ay + 3); ctx.lineTo(ax + 1, ay - L); ctx.lineTo(ax + 4, ay + 3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
}
// ---------- backdrops ----------
function drawSmokePlumes() { // burning city: rising smoke columns lit from below
  for (let i = 0; i < 6; i++) {
    const wx = 400 + i * 1150 + hash(i) * 400, x = wx - cam.x * 0.3; const sx = ((x % 2200) + 2200) % 2200 - 300;
    if (sx < -260 || sx > W + 260) continue;
    const base = FLOOR - 40 - hash(i + 9) * 40;
    for (let k = 0; k < 7; k++) {
      const u = ((frame * 0.0025 + k / 7 + hash(i * 3)) % 1), r = 30 + u * 90, yy = base - u * 280, xx = sx + Math.sin(u * 4 + i) * 30 + u * 60;
      const g = ctx.createRadialGradient(xx, yy, 0, xx, yy, r); g.addColorStop(0, 'rgba(28,20,22,' + (0.42 * (1 - u)) + ')'); g.addColorStop(1, 'rgba(28,20,22,0)');
      ctx.fillStyle = g; ctx.fillRect(xx - r, yy - r, r * 2, r * 2);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const fl = 0.18 + Math.sin(frame * 0.2 + i) * 0.05;
    const g2 = ctx.createRadialGradient(sx, base + 10, 0, sx, base + 10, 90); g2.addColorStop(0, 'rgba(255,120,40,' + fl + ')'); g2.addColorStop(1, 'rgba(255,60,0,0)'); ctx.fillStyle = g2; ctx.fillRect(sx - 90, base - 80, 180, 180); ctx.restore();
  }
}
function drawAurora() {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    const y0 = 50 + k * 26, amp = 18 + k * 6, col = k === 1 ? '150,120,255' : '90,255,200';
    for (let x = -20; x < W + 20; x += 14) {
      const y = y0 + Math.sin(x * 0.006 + frame * 0.008 + k * 2) * amp + Math.sin(x * 0.017 - frame * 0.013) * 6;
      const a = (0.05 + 0.04 * Math.sin(x * 0.01 + frame * 0.02 + k)) * (1 - k * 0.2);
      const g = ctx.createLinearGradient(0, y - 50, 0, y + 10); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(0.8, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = g; ctx.fillRect(x, y - 50, 15, 60);
    }
  }
  ctx.restore();
}
function drawFloorFx() {
  if (zone !== 'surface') return;
  if (stage === 1) {
    // wet cobbles: warm sheen near the horizon, flickering pools of firelight, rain rings
    const sh = ctx.createLinearGradient(0, FLOOR - 4, 0, FLOOR + 60); sh.addColorStop(0, 'rgba(255,120,50,' + (0.1 + Math.sin(frame * 0.17) * 0.02) + ')'); sh.addColorStop(1, 'rgba(255,120,50,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, FLOOR - 4, W, 64);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const wx = 300 + i * 760 + hash(i + 3) * 300, x = SX(wx), y = SY(10 + hash(i) * 30, 0);
      if (x < -160 || x > W + 160) continue;
      const fl = 0.14 + Math.sin(frame * 0.25 + i * 2) * 0.04 + Math.sin(frame * 0.71 + i) * 0.02;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 130); g.addColorStop(0, 'rgba(255,130,40,' + fl + ')'); g.addColorStop(1, 'rgba(255,80,10,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 130, 36, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // burning rubble along the back of the street
    for (let i = 0; i < 8; i++) { const wx = 520 + i * 820 + hash(i + 21) * 260, x = SX(wx), y = SY(-12, 0); if (x < -60 || x > W + 60) continue; ctx.fillStyle = '#120c0c'; ctx.beginPath(); ctx.ellipse(x, y + 4, 34, 9, 0, 0, TAU); ctx.fill(); flameShape(x, y + 2, 16, 40 + hash(i) * 20, i * 3.1); }
    ctx.strokeStyle = 'rgba(200,225,230,.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const per = 26, t = (frame + i * 17) % per, cyc = Math.floor((frame + i * 17) / per);
      const x = hash(i * 7 + cyc) * W, y = FLOOR + 6 + hash(i * 11 + cyc) * (DEPTH + 20), r = 2 + t * 0.7;
      ctx.globalAlpha = 1 - t / per; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    // frozen flagstones: twinkling ice glints
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) {
      const wx = i * 97 + hash(i) * 80, x = SX(wx), y = SY(hash(i + 50) * DEPTH, 0);
      if (x < -10 || x > W + 10) continue;
      const tw = Math.pow(Math.max(0, Math.sin(frame * 0.045 + i * 1.7)), 10); if (tw < 0.05) continue;
      const r = 2 + tw * 5; ctx.fillStyle = 'rgba(220,245,255,' + tw + ')';
      ctx.fillRect(x - r, y - 0.6, r * 2, 1.2); ctx.fillRect(x - 0.6, y - r, 1.2, r * 2);
    }
    ctx.restore();
  }
}
function drawRain2() {
  const boost = 1 + lightningT / 8, wind = 0.35 + Math.sin(frame * 0.004) * 0.08;
  const layers = [[120, 0.10, 0.8, 9, 10, 0.25], [110, 0.2, 1.1, 13, 16, 0.6], [26, 0.32, 2, 20, 30, 1.0]];
  ctx.save();
  layers.forEach(([n, al, lw, sp0, len0, par], L) => {
    ctx.strokeStyle = 'rgba(200,230,225,' + Math.min(0.6, al * boost) + ')'; ctx.lineWidth = lw; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const sp = sp0 + (i % 5) * 1.5, len = len0 + (i % 4) * 4;
      const x = ((i * 137.7 + L * 53 - frame * sp * wind - cam.x * par) % (W + 160) + W + 160) % (W + 160) - 80;
      const y = ((i * 89.3 + L * 31 + frame * sp) % (H + 60)) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - len * wind, y + len);
    }
    ctx.stroke();
  });
  ctx.restore();
}
function drawSnow2() {
  const gust = Math.sin(frame * 0.005) * 0.8;
  ctx.save();
  ctx.fillStyle = 'rgba(235,245,255,.55)';
  for (let i = 0; i < 140; i++) { const x = ((i * 137.7 + Math.sin(frame * 0.012 + i) * 20 - cam.x * 0.2 - frame * (0.3 + gust * 0.4)) % (W + 40) + W + 40) % (W + 40) - 20, y = ((i * 89.3 + frame * (0.4 + (i % 3) * 0.15)) % (H + 20)) - 10; ctx.fillRect(x, y, 1.2, 1.2); }
  ctx.fillStyle = 'rgba(240,248,255,.85)';
  for (let i = 0; i < 70; i++) { const x = ((i * 211.3 + Math.sin(frame * 0.02 + i) * 34 - cam.x * 0.5 - frame * (0.6 + gust)) % (W + 40) + W + 40) % (W + 40) - 20, y = ((i * 71.9 + frame * (0.9 + (i % 4) * 0.25)) % (H + 20)) - 10; ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3) * 0.5, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 16; i++) { // big soft flakes right in front of the lens
    const r = 4 + (i % 4) * 1.6, x = ((i * 331.7 + Math.sin(frame * 0.015 + i * 2) * 60 - cam.x * 1.2 - frame * (1.2 + gust * 1.5)) % (W + 80) + W + 80) % (W + 80) - 40, y = ((i * 157.1 + frame * (1.6 + (i % 3) * 0.4)) % (H + 40)) - 20;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(245,250,255,.5)'); g.addColorStop(1, 'rgba(245,250,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}
function drawMist() { // low drifting frost mist in front of the fighters' feet
  if (stage !== 2 || zone !== 'surface') return;
  for (let i = 0; i < 5; i++) {
    const w = 380 + i * 60, x = ((i * 410 - cam.x * 1.1 + frame * (0.25 + i * 0.05)) % (W + w * 2) + W + w * 2) % (W + w * 2) - w, y = FLOOR + 40 + i * 32;
    const g = ctx.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, 'rgba(215,232,250,.10)'); g.addColorStop(1, 'rgba(215,232,250,0)');
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.fillRect(x - w, y - w, w * 2, w * 2); ctx.restore();
  }
}
