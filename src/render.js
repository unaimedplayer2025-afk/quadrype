'use strict';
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
    if (!window.__cine) { drawHUD(); drawComboHUD(); }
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
    drawSmokePlumes();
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
  drawFloorFx();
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
  xrayPlayer();
  drawHazardsAir();
  drawParts();
  drawFx();
  drawMist();
  drawFg();
  if (zone === 'surface') { if (stage === 2) drawSnow2(); else drawRain2(); }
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
  if (spriteFor(e) && (e.kind !== 'player' || !(e.inv > 0 && e.st !== 'magic' && e.st !== 'drop' && frame % 4 < 2))) drawSpriteEnt(e, x, y);
  else if (e.kind === 'player') { if (e.inv > 0 && e.st !== 'magic' && e.st !== 'drop' && frame % 4 < 2) return; drawHero(e, x, y, MS * (e.pscale || 1)); }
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
