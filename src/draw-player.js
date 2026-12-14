'use strict';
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

