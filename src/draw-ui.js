'use strict';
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
  // top centre: boss bar, or the stage progress strip (narrow portrait view: second row, under the player panel)
  const NY = W < 900 ? 58 : 0;
  if (boss && !boss.remove) {
    const bw = Math.min(380, W * (NY ? 0.6 : 0.34)), bx = W / 2 - bw / 2, by = 26 + NY;
    ctx.fillStyle = 'rgba(8,5,6,.7)'; rr(ctx, bx - 10, 5 + NY, bw + 20, 36, 6); ctx.fill();
    ctx.font = '700 12px Cinzel, Georgia, serif'; ctx.fillStyle = boss.kind === 'matriarch' ? '#cdeeff' : '#ffcf9a'; ctx.textAlign = 'center'; ctx.fillText(BOSSNAME(), W / 2, 20 + NY);
    ctx.fillStyle = '#1a0806'; ctx.fillRect(bx, by, bw, 8);
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    if (boss.kind === 'matriarch') { g.addColorStop(0, '#bff0ff'); g.addColorStop(1, '#2a6ab0'); } else { g.addColorStop(0, '#ff6020'); g.addColorStop(1, '#8a0a04'); }
    ctx.fillStyle = g; ctx.fillRect(bx, by, bw * Math.max(0, boss.hp / boss.maxhp), 8);
  } else if (zone !== 'under') {
    const bw = Math.min(260, W * (NY ? 0.45 : 0.24)), bx = W / 2 - bw / 2 + (NY ? 20 : 0), by = 18 + NY, span = Math.max(1, LEVEL_END - W), f = clamp(cam.x / span, 0, 1);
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
    const raw = ctx.measureText(tipCur.txt).width, fs = Math.max(9, Math.min(15, 15 * (W - 40) / raw)); // shrink long tips to fit narrow screens
    ctx.font = '600 ' + fs.toFixed(1) + 'px Oswald, sans-serif';
    const tw = ctx.measureText(tipCur.txt).width + 30, ty = 50 + NY + (NY ? 22 : 0);
    ctx.fillStyle = 'rgba(10,6,4,.8)'; rr(ctx, W / 2 - tw / 2, ty, tw, 28, 14); ctx.fill(); ctx.strokeStyle = 'rgba(255,200,120,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffe2b0'; ctx.fillText(tipCur.txt, W / 2, ty + 14 + fs * 0.33); ctx.globalAlpha = 1;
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

