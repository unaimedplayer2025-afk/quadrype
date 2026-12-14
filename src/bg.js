'use strict';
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

