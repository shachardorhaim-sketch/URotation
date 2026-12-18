// ============================================================
//  הצוללת הקטנה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  צוללת צהובה צוללת עמוק יותר ויותר בתוך נקיק תת-ימי.
//  החמצן יורד כל הזמן: בועות מפתחי אוויר ומכלי חמצן ממלאים אותו.
//  ככל שיורדים — האור של הפנס קטן. יצורים זוהרים (מדוזות, דגי פנס, אבו-נפחא) מורידים חמצן.
//  פנינים נשמרות בין צלילות וקונים בהן שדרוגים: מכל, פנס, מנוע ושריון.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const PXM = 20;                              // פיקסלים למטר
  const SUB_R = 20;
  const DIFF = [
    { drain: 0.8, mobs: 0.75, sting: 0.8 },
    { drain: 1.0, mobs: 1.0, sting: 1.0 },
    { drain: 1.2, mobs: 1.3, sting: 1.2 },
  ];
  const UPG = [
    { id: 'tank', icon: '🫧', base: 6, max: 5 },
    { id: 'lamp', icon: '🔦', base: 5, max: 5 },
    { id: 'engine', icon: '⚙️', base: 6, max: 4 },
    { id: 'armor', icon: '🛡', base: 8, max: 4 },
  ];
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = s => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t));
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }
  const WATER = [[0, '#3fb6e8'], [1500, '#1670b0'], [4000, '#0a3a6a'], [8000, '#05183a'], [14000, '#020818']];
  function waterAt(y) {
    if (y <= 0) return WATER[0][1];
    for (let i = 0; i < WATER.length - 1; i++) { const a = WATER[i], b = WATER[i + 1]; if (y <= b[0]) return mix(a[1], b[1], (y - a[0]) / (b[0] - a[0])); }
    return WATER[WATER.length - 1][1];
  }
  // דפנות הנקיק
  const wallL = y => (y < 120 ? -200 : 50 + 45 * Math.sin(y * 0.0041 + 1) + 28 * Math.sin(y * 0.0113) + Math.min(130, y * 0.004));
  const wallR = y => (y < 120 ? W + 200 : W - (50 + 45 * Math.sin(y * 0.0037 + 3) + 28 * Math.sin(y * 0.0127 + 2) + Math.min(130, y * 0.004)));

  // ---------- נתונים לפי שדרוגים ----------
  const o2Max = S => 100 + S.up.tank * 30;
  const lightR = (S, y) => Math.max(95, lerp(520, 120, clamp(y / 12000, 0, 1))) + S.up.lamp * 34;
  const speedOf = S => 3.2 + S.up.engine * 0.55;
  const stingOf = S => 20 * S.D.sting * (1 - S.up.armor * 0.17);
  const price = (S, u) => u.base + S.up[u.id] * (u.base - 1);

  function spawnChunk(S, y0) {
    const R = Math.random, D = S.D, k = clamp(y0 / 12000, 0, 1);
    const l = wallL(y0 + 100), r = wallR(y0 + 100), span = r - l;
    // פתח אוויר בקיר
    if (y0 > 300 && R() < 0.42 - k * 0.12) { const left = R() < 0.5; S.vents.push({ x: left ? wallL(y0 + 60) + 6 : wallR(y0 + 60) - 6, y: y0 + 60, left, t: R() * 200 }); }
    // פנינים
    if (R() < 0.75) { const n = 1 + Math.floor(R() * 3), x = l + 60 + R() * (span - 120); for (let i = 0; i < n; i++) S.pearls.push({ x: x + i * 30, y: y0 + 40 + R() * 120, ph: R() * TAU }); }
    if (y0 > 400 && R() < 0.25) { const left = R() < 0.5; const yy = y0 + 100; S.clams.push({ x: left ? wallL(yy) + 22 : wallR(yy) - 22, y: yy, left, open: 0, got: false }); }
    if (y0 > 600 && R() < 0.07 + k * 0.04) S.tanks.push({ x: l + 60 + R() * (span - 120), y: y0 + R() * 200, ph: R() * TAU });
    // יצורים
    const nm = (0.3 + k * 1.4) * D.mobs;
    let m = Math.floor(nm) + (R() < nm % 1 ? 1 : 0);
    if (y0 < 500) m = 0;
    while (m-- > 0) {
      const roll = R(), x = l + 50 + R() * (span - 100), y = y0 + R() * 200;
      if (roll < 0.45) S.mobs.push({ kind: 'jelly', x, y, bx: x, by: y, ph: R() * TAU, r: 20 + R() * 8, col: ['#ff7ae0', '#7af0ff', '#c79bff'][Math.floor(R() * 3)] });
      else if (roll < 0.8) S.mobs.push({ kind: 'lantern', x, y, vx: (R() < 0.5 ? -1 : 1) * (0.7 + R() * 0.8 + k), ph: R() * TAU, r: 18 });
      else S.mobs.push({ kind: 'puffer', x, y, bx: x, by: y, ph: R() * TAU, r: 16, puff: 0 });
    }
    // תיבת אוצר כל 100 מטר
    const mark = Math.floor((y0 + 200) / (PXM * 100));
    if (mark > S.lastChest && (y0 + 200) % (PXM * 100) < 200) { S.lastChest = mark; const yy = mark * PXM * 100; S.chests.push({ x: (wallL(yy) + wallR(yy)) / 2, y: yy, got: false, m: mark * 100 }); }
  }
  function newState(g) {
    const S = {
      t: 0, D: DIFF[g.diff] || DIFF[0], phase: 'dock', over: 0,
      up: Object.assign({ tank: 0, lamp: 0, engine: 0, armor: 0 }, g.load('up', {})), bank: g.load('bank', 0) | 0,
      sub: { x: W / 2, y: 40, vx: 0, vy: 0, face: 1, tilt: 0, stun: 0, prop: 0 },
      o2: 0, maxY: 0, got: 0, camY: -170, genY: 200, lastChest: 0,
      vents: [], bubbles: [], pearls: [], clams: [], tanks: [], mobs: [], chests: [], snow: [], ptr: null, shopSel: 0, shopMsg: 0,
    };
    S.o2 = o2Max(S);
    for (let i = 0; i < 70; i++) S.snow.push({ x: Math.random() * W, y: Math.random() * H, s: 1 + Math.random() * 2, v: 0.2 + Math.random() * 0.4 });
    while (S.genY < 1400) { spawnChunk(S, S.genY); S.genY += 200; }
    return S;
  }
  function saveProg(g) { g.save('up', g.s.up); g.save('bank', g.s.bank); }
  function dive(g) { const S = g.s; if (S.phase !== 'dock') return; S.phase = 'dive'; S.o2 = o2Max(S); g.sfx('splash'); g.sfx('start'); g.msg(g.t('dive') + '!', 900, '#9fe8ff'); }
  function buy(g, i) {
    const S = g.s, u = UPG[i];
    if (!u || S.phase !== 'dock') return;
    if (S.up[u.id] >= u.max) { g.sfx('error'); return; }
    const p = price(S, u);
    if (S.bank < p) { g.sfx('error'); S.shopMsg = 60; return; }
    S.bank -= p; S.up[u.id]++; S.o2 = o2Max(S); saveProg(g);
    g.sfx('power'); const c = CARD(i); g.burst(c.x + c.w / 2, c.y + 40, { n: 16, color: ['#ffe27a', '#9fe8ff', '#ffffff'], speed: 3, life: 26 });
  }

  // ---------- ציור ----------
  function drawSub(ctx, s, t, lampOn) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.tilt); ctx.scale(s.face, 1);
    if (s.stun > 0 && Math.floor(s.stun / 4) % 2 === 0) ctx.globalAlpha = 0.6;
    // מדחף
    ctx.fillStyle = '#c98a10'; ctx.fillRect(-34, -3, 8, 6);
    const pw = Math.abs(Math.sin(s.prop)) * 10 + 2;
    ctx.fillStyle = '#e0e6ef'; ctx.beginPath(); ctx.ellipse(-36, 0, 3, pw, 0, 0, TAU); ctx.fill();
    // גוף
    const gr = ctx.createLinearGradient(0, -20, 0, 18);
    gr.addColorStop(0, '#fff2a0'); gr.addColorStop(0.5, '#ffd23c'); gr.addColorStop(1, '#d99a10');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 2, 30, 18, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#a86a00'; ctx.lineWidth = 2; ctx.stroke();
    // מגדל ופריסקופ
    ctx.fillStyle = '#ffc61a'; GK.U.rr(ctx, -10, -24, 20, 12, 5); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-2, -24); ctx.lineTo(-2, -32); ctx.lineTo(5, -32); ctx.stroke();
    // חלונות
    for (const [x, r] of [[12, 7], [-6, 5], [-19, 4]]) {
      ctx.fillStyle = '#2b6fa8'; ctx.beginPath(); ctx.arc(x, 1, r + 2, 0, TAU); ctx.fill();
      const wg = ctx.createRadialGradient(x - 2, -1, 1, x, 1, r);
      wg.addColorStop(0, '#e8fbff'); wg.addColorStop(1, '#5ec8f0');
      ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(x, 1, r, 0, TAU); ctx.fill();
    }
    // צוללן קטן בחלון הגדול
    ctx.fillStyle = '#ffcfa8'; ctx.beginPath(); ctx.arc(13, 3, 3.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff6a6a'; ctx.beginPath(); ctx.arc(13, 0.5, 3.8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(14, 2, 1.4, 1.4);
    // פנס
    ctx.fillStyle = '#5a6478'; GK.U.rr(ctx, 26, 6, 9, 7, 2); ctx.fill();
    ctx.fillStyle = lampOn ? '#fff7c0' : '#9aa1b0'; ctx.beginPath(); ctx.arc(35, 9.5, 3, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function jellyBody(ctx, m, t) {
    const p = Math.sin(t * 3 + m.ph);
    ctx.save(); ctx.translate(m.x, m.y);
    ctx.strokeStyle = m.col; ctx.lineWidth = 2.2; ctx.globalAlpha *= 0.8;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 6, 4); for (let k = 1; k <= 5; k++) ctx.lineTo(i * 6 + Math.sin(t * 4 + k + i + m.ph) * 4, 4 + k * 7 - p * 3); ctx.stroke(); }
    ctx.globalAlpha /= 0.8;
    const r = m.r * (1 + p * 0.08);
    const gr = ctx.createRadialGradient(0, -r * 0.4, 2, 0, 0, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, m.col);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, r, r * (0.75 - p * 0.06), 0, Math.PI, 0); ctx.quadraticCurveTo(0, r * 0.35, -r, 0); ctx.fill();
    ctx.fillStyle = '#2a1840'; ctx.beginPath(); ctx.arc(-5, -4, 2.2, 0, TAU); ctx.arc(5, -4, 2.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a1840'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -1, 3, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.restore();
  }
  function lanternBody(ctx, m, t) {
    ctx.save(); ctx.translate(m.x, m.y); ctx.scale(m.vx < 0 ? -1 : 1, 1);
    const sw = Math.sin(t * 8 + m.ph) * 4;
    ctx.fillStyle = '#3a4a8a'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-28, -10 + sw); ctx.lineTo(-28, 10 + sw); ctx.closePath(); ctx.fill();
    const gr = ctx.createRadialGradient(4, -5, 2, 0, 0, 20);
    gr.addColorStop(0, '#8aa0e8'); gr.addColorStop(1, '#3a4a8a');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, 18, 13, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8aa0e8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, -11); ctx.quadraticCurveTo(14, -26, 24, -18); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(8, -3, 4.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1a2a'; ctx.beginPath(); ctx.arc(9, -3, 2.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1a1a2a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(12, 4, 4, 0.2, 1.8); ctx.stroke();
    ctx.restore();
  }
  function lanternGlow(ctx, m, t) {
    const s = m.vx < 0 ? -1 : 1, x = m.x + 24 * s, y = m.y - 18;
    const gr = ctx.createRadialGradient(x, y, 1, x, y, 26);
    gr.addColorStop(0, 'rgba(255,250,170,.95)'); gr.addColorStop(0.25, 'rgba(255,230,90,.55)'); gr.addColorStop(1, 'rgba(255,230,90,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 26 + Math.sin(t * 6 + m.ph) * 3, 0, TAU); ctx.fill();
  }
  function pufferBody(ctx, m, t) {
    const r = m.r * (1 + m.puff * 0.7);
    ctx.save(); ctx.translate(m.x, m.y);
    ctx.fillStyle = '#e8a040';
    for (let i = 0; i < 14; i++) { const a = i * TAU / 14; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.12) * r, Math.sin(a - 0.12) * r); ctx.lineTo(Math.cos(a) * (r + 4 + m.puff * 6), Math.sin(a) * (r + 4 + m.puff * 6)); ctx.lineTo(Math.cos(a + 0.12) * r, Math.sin(a + 0.12) * r); ctx.fill(); }
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 2, 0, 0, r);
    gr.addColorStop(0, '#fff0a0'); gr.addColorStop(1, '#f0b040');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.2, r * 0.25, 0, TAU); ctx.arc(r * 0.35, -r * 0.2, r * 0.25, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1a2a'; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.18, r * 0.12, 0, TAU); ctx.arc(r * 0.4, -r * 0.18, r * 0.12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff6a8a'; ctx.beginPath(); ctx.ellipse(0, r * 0.35, r * 0.18, r * (0.1 + m.puff * 0.1), 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawPearl(ctx, x, y, t, ph) {
    const gr = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, 9);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#f4e6ff'); gr.addColorStop(1, '#c8b0e8');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fill();
    const tw = Math.max(0, Math.sin(t * 3 + ph));
    if (tw > 0.7) { ctx.strokeStyle = 'rgba(255,255,255,' + (tw - 0.7) * 3 + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 4, y - 12); ctx.lineTo(x + 4, y - 2); ctx.moveTo(x - 1, y - 7); ctx.lineTo(x + 9, y - 7); ctx.stroke(); }
  }
  function drawClam(ctx, c, t) {
    ctx.save(); ctx.translate(c.x, c.y); if (!c.left) ctx.scale(-1, 1);
    const o = c.open;
    ctx.fillStyle = '#c86a8a'; ctx.beginPath(); ctx.ellipse(0, 6, 20, 9, 0, 0, Math.PI); ctx.fill();
    if (!c.got) drawPearl(ctx, 0, 2, t, 0);
    ctx.save(); ctx.translate(-18, 4); ctx.rotate(-0.15 - o * 0.6);
    ctx.fillStyle = '#e88aa8'; ctx.beginPath(); ctx.ellipse(18, 0, 20, 12, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#b05070'; ctx.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(18 + i * 7, -10); ctx.stroke(); }
    ctx.restore(); ctx.restore();
  }
  function drawTank(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y + Math.sin(t * 2 + o.ph) * 5); ctx.rotate(0.3);
    const gr = ctx.createLinearGradient(-10, 0, 10, 0);
    gr.addColorStop(0, '#2a8a5a'); gr.addColorStop(0.5, '#7dffb0'); gr.addColorStop(1, '#2a8a5a');
    ctx.fillStyle = gr; GK.U.rr(ctx, -10, -18, 20, 36, 8); ctx.fill();
    ctx.fillStyle = '#c9d6ee'; ctx.fillRect(-4, -24, 8, 7);
    g_text(ctx, 'O₂', 0, 2, { size: 13, color: '#0a3a20' });
    ctx.restore();
  }
  let g_text = null;
  function drawChest(ctx, c, t) {
    ctx.save(); ctx.translate(c.x, c.y);
    ctx.fillStyle = '#8a5a2a'; GK.U.rr(ctx, -24, -10, 48, 26, 4); ctx.fill();
    ctx.fillStyle = '#a8703a'; ctx.beginPath(); ctx.moveTo(-24, -10); ctx.quadraticCurveTo(0, c.got ? -40 : -30, 24, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd84d'; ctx.fillRect(-24, -2, 48, 4); ctx.fillRect(-4, -8, 8, 12);
    if (!c.got) { ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 4); ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(0, -6, 34, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  function drawWalls(ctx, S, t) {
    const y0 = S.camY - 20, y1 = S.camY + H + 20, step = 20;
    if (y1 < 120) return;
    const deep = clamp(S.camY / 10000, 0, 1);
    const rc = mix('#4a6a7a', '#141c2a', deep), rc2 = mix('#6a8a8a', '#202838', deep);
    for (const side of [0, 1]) {
      ctx.fillStyle = rc;
      ctx.beginPath();
      const yy0 = Math.max(120, Math.floor(y0 / step) * step);
      ctx.moveTo(side ? W + 10 : -10, yy0 - S.camY);
      for (let y = yy0; y <= y1 + step; y += step) ctx.lineTo((side ? wallR(y) : wallL(y)) + (side ? -1 : 1) * Math.sin(y * 0.05) * 4, y - S.camY);
      ctx.lineTo(side ? W + 10 : -10, y1 + step - S.camY);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rc2; ctx.lineWidth = 5; ctx.beginPath();
      for (let y = yy0; y <= y1 + step; y += step) { const x = (side ? wallR(y) : wallL(y)) + (side ? -1 : 1) * Math.sin(y * 0.05) * 4; if (y === yy0) ctx.moveTo(x, y - S.camY); else ctx.lineTo(x, y - S.camY); }
      ctx.stroke();
      // אצות ואלמוגים
      for (let y = Math.ceil(y0 / 90) * 90; y < y1; y += 90) {
        if (y < 140) continue;
        const h = (Math.sin(y * 12.9898) * 43758.5453) % 1, x = side ? wallR(y) : wallL(y), dir = side ? -1 : 1;
        if (Math.abs(h) < 0.45) {
          ctx.strokeStyle = y < 3000 ? '#3aa86a' : mix('#3aa86a', '#5a3a8a', clamp(y / 8000, 0, 1)); ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x, y - S.camY); ctx.quadraticCurveTo(x + dir * 18, y - 20 - S.camY + Math.sin(t * 2 + y) * 6, x + dir * 10, y - 40 - S.camY); ctx.stroke();
        } else if (Math.abs(h) < 0.7) {
          ctx.fillStyle = ['#ff7a8a', '#ffb06a', '#c88aff'][Math.floor(Math.abs(h) * 30) % 3];
          for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + dir * (6 + k * 6), y - S.camY - k * 9, 6 - k, 0, TAU); ctx.fill(); }
        }
      }
    }
  }

  // ---------- חנות בנמל ----------
  const CARD = i => ({ x: 128 + i * 140, y: 330, w: 124, h: 142 });
  const DIVE = { x: W / 2 - 120, y: 488, w: 240, h: 54 };
  function drawDock(g, ctx, S, t) {
    ctx.fillStyle = 'rgba(5,20,40,.66)'; GK.U.rr(ctx, 90, 250, W - 180, 342, 22); ctx.fill();
    g.text(ctx, g.t('dockTitle'), W / 2, 280, { size: 28, color: '#bff3ff', shadow: true });
    const best = g.getBest();
    g.text(ctx, g.t('pearls') + ': ' + S.bank + '   ·   ' + g.t('best') + ': ' + (best === null ? '—' : best + ' ' + g.t('unit')), W / 2, 312, { size: 18, color: S.shopMsg > 0 && Math.floor(S.shopMsg / 6) % 2 ? '#ff8a8a' : '#ffe9a8' });
    if (S.shopMsg > 0) S.shopMsg--;
    UPG.forEach((u, i) => {
      const c = CARD(i), lvl = S.up[u.id], p = price(S, u), maxed = lvl >= u.max, can = !maxed && S.bank >= p;
      ctx.fillStyle = can ? 'rgba(40,110,170,.95)' : 'rgba(30,50,80,.95)'; GK.U.rr(ctx, c.x, c.y, c.w, c.h, 14); ctx.fill();
      ctx.strokeStyle = S.shopSel === i ? '#ffd84d' : can ? '#9fe8ff' : 'rgba(255,255,255,.2)'; ctx.lineWidth = S.shopSel === i ? 4 : 2; ctx.stroke();
      g.text(ctx, String(i + 1), c.x + 14, c.y + 16, { size: 13, color: 'rgba(255,255,255,.55)' });
      g.text(ctx, u.icon, c.x + c.w / 2, c.y + 32, { size: 28 });
      g.text(ctx, g.t('u_' + u.id), c.x + c.w / 2, c.y + 68, { size: 17, maxW: c.w - 10 });
      for (let k = 0; k < u.max; k++) { ctx.fillStyle = k < lvl ? '#7dffb0' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(c.x + c.w / 2 + (k - (u.max - 1) / 2) * 14, c.y + 94, 5, 0, TAU); ctx.fill(); }
      g.text(ctx, maxed ? g.t('maxed') : p + ' ⚪', c.x + c.w / 2, c.y + 120, { size: 17, color: can ? '#ffe27a' : '#8a90a8' });
    });
    const L = DIVE, pulse = 1 + Math.sin(t * 5) * 0.03;
    ctx.save(); ctx.translate(L.x + L.w / 2, L.y + L.h / 2); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd23c'; GK.U.rr(ctx, -L.w / 2, -L.h / 2, L.w, L.h, 16); ctx.fill();
    g.text(ctx, g.t('dive') + ' ▼', 0, 2, { size: 24, color: '#2a1a00' });
    ctx.restore();
    g.text(ctx, g.t('dockKeys'), W / 2, 572, { size: 13, color: 'rgba(255,255,255,.6)', weight: 600 });
  }

  // ---------- בוט ----------
  function botPlay(g) {
    const S = g.s, s = S.sub;
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) g.keys.delete(k);
    if (S.phase === 'dock') {
      if (S.t % 15 !== 0) return;
      for (const i of [0, 1, 3, 2]) if (S.up[UPG[i].id] < UPG[i].max && S.bank >= price(S, UPG[i])) { buy(g, i); return; }
      dive(g); return;
    }
    if (S.phase !== 'dive') return;
    let tx = (wallL(s.y + 200) + wallR(s.y + 200)) / 2, ty = s.y + 200;
    const low = S.o2 < o2Max(S) * 0.45;
    let best = null, bd = 1e9;
    const consider = (o, w) => { const d = Math.hypot(o.x - s.x, o.y - s.y) * w; if (d < bd) { bd = d; best = o; } };
    if (low) { for (const b of S.bubbles) if (b.y > s.y - 250) consider(b, 1); for (const o of S.tanks) consider(o, 0.6); for (const v of S.vents) if (v.y > s.y - 300 && v.y < s.y + 300) consider({ x: v.x + (v.left ? 40 : -40), y: v.y - 40 }, 1.2); }
    else { for (const p of S.pearls) if (p.y > s.y - 40 && Math.hypot(p.x - s.x, p.y - s.y) < 220) consider(p, 1); for (const c of S.chests) if (!c.got && c.y > s.y - 60) consider(c, 0.5); for (const o of S.tanks) if (Math.hypot(o.x - s.x, o.y - s.y) < 200) consider(o, 1); }
    if (best) { tx = best.x; ty = best.y; }
    let dx = tx - s.x, dy = ty - s.y;
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    for (const m of S.mobs) {
      const ex = s.x - m.x, ey = s.y - m.y, d = Math.hypot(ex, ey) || 1, lim = m.r + SUB_R + 70;
      if (d < lim) { const k = (lim - d) / lim * 2.5; dx += ex / d * k; dy += ey / d * k; }
    }
    const wl = wallL(s.y), wr = wallR(s.y);
    if (s.x - wl < 50) dx += 1; if (wr - s.x < 50) dx -= 1;
    if (dx < -0.25) g.keys.add('ArrowLeft'); else if (dx > 0.25) g.keys.add('ArrowRight');
    if (dy < -0.25) g.keys.add('ArrowUp'); else if (dy > 0.25) g.keys.add('ArrowDown');
  }

  const TX = {
    he: { title: 'הצוללת הקטנה', unit: 'מ׳', help: ['חצים / WASD — שייט · או החזק את העכבר והצוללת שטה אליו', 'צלול כמה שיותר עמוק! החמצן יורד כל הזמן', 'בועות מפתחי אוויר ומכלים ירוקים ממלאים חמצן', 'מדוזות, דגי פנס ואבו-נפחא זוהרים מורידים חמצן', 'פנינים נשמרות — קנה בהן שדרוגים לפני הצלילה'], helpTouch: ['החזק את האצבע והצוללת שטה אליה', 'צלול כמה שיותר עמוק! החמצן יורד כל הזמן', 'בועות ומכלים ירוקים ממלאים חמצן · יצורים זוהרים מורידים', 'פנינים נשמרות — קנה בהן שדרוגים לפני הצלילה'], depth: 'עומק', o2: 'חמצן', pearls: 'פנינים', dive: 'צלול', dockTitle: 'בנמל: שדרג את הצוללת', dockKeys: 'מקשים 1–4 לקנייה · רווח / Enter / חץ למטה כדי לצלול', u_tank: 'מכל חמצן', u_lamp: 'פנס', u_engine: 'מנוע', u_armor: 'שריון', maxed: 'מקסימום', result: 'הגעת לעומק {n} מטר ואספת {p} פנינים', noAir: 'נגמר החמצן — עולים למעלה!', chest: 'אוצר! +{n}', ouch: 'אאוץ׳!' },
    en: { title: 'Deep Diver', unit: 'm', help: ['Arrows / WASD — steer · or hold the mouse and the sub follows', 'Dive as deep as you can! Oxygen keeps dropping', 'Bubbles from air vents and green tanks refill oxygen', 'Glowing jellyfish, lanternfish and puffers cost oxygen', 'Pearls are kept — buy upgrades with them before a dive'], helpTouch: ['Hold your finger and the sub swims to it', 'Dive as deep as you can! Oxygen keeps dropping', 'Bubbles and green tanks refill oxygen · glowing creatures cost it', 'Pearls are kept — buy upgrades with them before a dive'], depth: 'Depth', o2: 'Oxygen', pearls: 'Pearls', dive: 'Dive', dockTitle: 'At the dock: upgrade your sub', dockKeys: 'Keys 1–4 to buy · Space / Enter / Down to dive', u_tank: 'Air tank', u_lamp: 'Lamp', u_engine: 'Engine', u_armor: 'Armor', maxed: 'Max', result: 'You reached {n} m and found {p} pearls', noAir: 'Out of oxygen — heading up!', chest: 'Treasure! +{n}', ouch: 'Ouch!' },
    ar: { title: 'الغوّاصة الصغيرة', unit: 'م', help: ['الأسهم / WASD — توجيه · أو اضغط بالفأرة لتلحقها الغواصة', 'اغطس إلى أعمق ما تستطيع! الأكسجين ينقص باستمرار', 'فقاعات فتحات الهواء والخزانات الخضراء تملأ الأكسجين', 'قناديل البحر والأسماك المضيئة والسمك المنتفخ تُنقص الأكسجين', 'اللآلئ تُحفظ — اشترِ بها تحسينات قبل الغوص'], helpTouch: ['ضع إصبعك وستسبح الغواصة إليه', 'اغطس إلى أعمق ما تستطيع! الأكسجين ينقص باستمرار', 'الفقاعات والخزانات الخضراء تملأ الأكسجين · الكائنات المضيئة تُنقصه', 'اللآلئ تُحفظ — اشترِ بها تحسينات قبل الغوص'], depth: 'العمق', o2: 'الأكسجين', pearls: 'اللآلئ', dive: 'اغطس', dockTitle: 'في الميناء: طوّر الغواصة', dockKeys: 'المفاتيح 1–4 للشراء · المسافة / Enter / السهم للأسفل للغوص', u_tank: 'خزان الهواء', u_lamp: 'المصباح', u_engine: 'المحرك', u_armor: 'الدرع', maxed: 'الأقصى', result: 'وصلت إلى عمق {n} م ووجدت {p} لؤلؤة', noAir: 'نفد الأكسجين — إلى الأعلى!', chest: 'كنز! +{n}', ouch: 'آخ!' },
    es: { title: 'Pequeño Submarino', unit: 'm', help: ['Flechas / WASD: dirige · o mantén el ratón y el submarino lo sigue', '¡Bucea lo más hondo que puedas! El oxígeno baja sin parar', 'Las burbujas de las grietas y los tanques verdes dan oxígeno', 'Medusas, peces linterna y peces globo brillantes quitan oxígeno', 'Las perlas se guardan: compra mejoras antes de bucear'], helpTouch: ['Mantén el dedo y el submarino nada hacia él', '¡Bucea lo más hondo que puedas! El oxígeno baja sin parar', 'Burbujas y tanques verdes dan oxígeno · las criaturas brillantes lo quitan', 'Las perlas se guardan: compra mejoras antes de bucear'], depth: 'Profundidad', o2: 'Oxígeno', pearls: 'Perlas', dive: 'Bucear', dockTitle: 'En el muelle: mejora tu submarino', dockKeys: 'Teclas 1–4 para comprar · Espacio / Enter / abajo para bucear', u_tank: 'Tanque de aire', u_lamp: 'Linterna', u_engine: 'Motor', u_armor: 'Blindaje', maxed: 'Máx.', result: 'Llegaste a {n} m y encontraste {p} perlas', noAir: '¡Sin oxígeno, a la superficie!', chest: '¡Tesoro! +{n}', ouch: '¡Ay!' },
    fr: { title: 'Petit Sous-marin', unit: 'm', help: ['Flèches / WASD : pilote · ou maintiens la souris et le sous-marin suit', 'Plonge le plus profond possible ! L’oxygène baisse sans arrêt', 'Les bulles des failles et les bouteilles vertes redonnent de l’oxygène', 'Méduses, poissons-lanternes et poissons-globes lumineux en coûtent', 'Les perles restent : achète des améliorations avant de plonger'], helpTouch: ['Garde le doigt appuyé et le sous-marin le suit', 'Plonge le plus profond possible ! L’oxygène baisse sans arrêt', 'Bulles et bouteilles vertes en redonnent · les créatures lumineuses en coûtent', 'Les perles restent : achète des améliorations avant de plonger'], depth: 'Profondeur', o2: 'Oxygène', pearls: 'Perles', dive: 'Plonger', dockTitle: 'Au port : améliore ton sous-marin', dockKeys: 'Touches 1–4 pour acheter · Espace / Entrée / bas pour plonger', u_tank: 'Réservoir', u_lamp: 'Lampe', u_engine: 'Moteur', u_armor: 'Blindage', maxed: 'Max', result: 'Tu as atteint {n} m et trouvé {p} perles', noAir: 'Plus d’oxygène, on remonte !', chest: 'Trésor ! +{n}', ouch: 'Aïe !' },
    pt: { title: 'Submarino Pequeno', unit: 'm', help: ['Setas / WASD: pilote · ou segure o mouse e o submarino segue', 'Mergulhe o mais fundo que puder! O oxigênio não para de cair', 'Bolhas das fendas e tanques verdes repõem oxigênio', 'Águas-vivas, peixes-lanterna e baiacus brilhantes tiram oxigênio', 'As pérolas ficam guardadas: compre melhorias antes de mergulhar'], helpTouch: ['Segure o dedo e o submarino nada até ele', 'Mergulhe o mais fundo que puder! O oxigênio não para de cair', 'Bolhas e tanques verdes repõem oxigênio · criaturas brilhantes tiram', 'As pérolas ficam guardadas: compre melhorias antes de mergulhar'], depth: 'Profundidade', o2: 'Oxigênio', pearls: 'Pérolas', dive: 'Mergulhar', dockTitle: 'No porto: melhore o submarino', dockKeys: 'Teclas 1–4 para comprar · Espaço / Enter / baixo para mergulhar', u_tank: 'Tanque de ar', u_lamp: 'Lanterna', u_engine: 'Motor', u_armor: 'Blindagem', maxed: 'Máx.', result: 'Você chegou a {n} m e achou {p} pérolas', noAir: 'Sem oxigênio, subindo!', chest: 'Tesouro! +{n}', ouch: 'Ai!' },
    ru: { title: 'Маленькая субмарина', unit: 'м', help: ['Стрелки / WASD — управление · или держи мышь, и лодка плывёт к ней', 'Ныряй как можно глубже! Кислород всё время убывает', 'Пузыри из расщелин и зелёные баллоны пополняют кислород', 'Светящиеся медузы, рыбы-фонари и рыбы-ежи отнимают кислород', 'Жемчуг сохраняется — покупай улучшения перед погружением'], helpTouch: ['Держи палец, и лодка плывёт к нему', 'Ныряй как можно глубже! Кислород всё время убывает', 'Пузыри и зелёные баллоны пополняют кислород · светящиеся существа отнимают', 'Жемчуг сохраняется — покупай улучшения перед погружением'], depth: 'Глубина', o2: 'Кислород', pearls: 'Жемчуг', dive: 'Нырнуть', dockTitle: 'В порту: улучши субмарину', dockKeys: 'Клавиши 1–4 — купить · Пробел / Enter / вниз — нырнуть', u_tank: 'Баллон', u_lamp: 'Фонарь', u_engine: 'Мотор', u_armor: 'Броня', maxed: 'Макс.', result: 'Ты опустился на {n} м и нашёл {p} жемчужин', noAir: 'Кислород кончился — всплываем!', chest: 'Сокровище! +{n}', ouch: 'Ой!' },
    de: { title: 'Mini-U-Boot', unit: 'm', help: ['Pfeile / WASD — steuern · oder Maus halten, das U-Boot folgt', 'Tauche so tief du kannst! Der Sauerstoff sinkt ständig', 'Blasen aus Luftspalten und grüne Flaschen füllen Sauerstoff auf', 'Leuchtende Quallen, Laternenfische und Kugelfische kosten Sauerstoff', 'Perlen bleiben erhalten — kauf damit Upgrades vor dem Tauchgang'], helpTouch: ['Finger halten, das U-Boot schwimmt hin', 'Tauche so tief du kannst! Der Sauerstoff sinkt ständig', 'Blasen und grüne Flaschen füllen auf · leuchtende Tiere kosten Sauerstoff', 'Perlen bleiben erhalten — kauf damit Upgrades vor dem Tauchgang'], depth: 'Tiefe', o2: 'Sauerstoff', pearls: 'Perlen', dive: 'Abtauchen', dockTitle: 'Im Hafen: rüste dein U-Boot auf', dockKeys: 'Tasten 1–4 zum Kaufen · Leertaste / Enter / runter zum Tauchen', u_tank: 'Lufttank', u_lamp: 'Lampe', u_engine: 'Motor', u_armor: 'Panzerung', maxed: 'Max', result: 'Du hast {n} m erreicht und {p} Perlen gefunden', noAir: 'Kein Sauerstoff mehr — auftauchen!', chest: 'Schatz! +{n}', ouch: 'Autsch!' },
  };

  GK.register('deep-diver', {
    w: W, h: H, bg: '#0a3a6a', accent: '#ffd23c',
    diffs: true,
    touch: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶']],
    fmt: (v, g) => v + ' ' + g.t('unit'),
    text: TX,
    setup(g) { g_text = g.text; },

    init(g) { g_text = g.text; g.s = newState(g); },
    idle(g) { const S = g.s; if (!g.demo) return; S.t++; S.sub.y = 40 + Math.sin(S.t * 0.03) * 4; S.sub.prop += 0.2; },

    step(g) {
      const S = g.s, s = S.sub, D = S.D;
      S.t++;
      s.prop += 0.15 + Math.hypot(s.vx, s.vy) * 0.08;
      if (S.phase === 'dock') {
        s.y = 40 + Math.sin(S.t * 0.03) * 4; s.x = W / 2;
        for (const h of g.hits) {
          if (h.startsWith('Digit')) buy(g, +h.slice(5) - 1);
          else if (h === 'ArrowLeft' || h === 'KeyA') S.shopSel = (S.shopSel + 3) % 4;
          else if (h === 'ArrowRight' || h === 'KeyD') S.shopSel = (S.shopSel + 1) % 4;
          else if (h === 'ArrowUp' || h === 'KeyW') buy(g, S.shopSel);
          else if (h === 'Space' || h === 'Enter' || h === 'ArrowDown' || h === 'KeyS') dive(g);
        }
        g.hud([[g.t('pearls'), S.bank], [g.t('o2'), Math.round(o2Max(S))]]);
        return;
      }
      // ----- שליטה -----
      let ax = 0, ay = 0;
      if (S.phase === 'dive' && s.stun <= 0) {
        const a = g.axis(); ax = a.x; ay = a.y;
        if (!ax && !ay && S.ptr) { const dx = S.ptr.x - s.x, dy = S.ptr.y + S.camY - s.y, d = Math.hypot(dx, dy); if (d > 16) { ax = dx / d; ay = dy / d; } }
      }
      const sp = speedOf(S);
      if (S.phase === 'up') { s.vy += (-6 - s.vy) * 0.05; s.vx *= 0.95; }
      else { s.vx += (ax * sp - s.vx) * 0.07; s.vy += (ay * sp - s.vy) * 0.07 + 0.006; }
      if (s.stun > 0) s.stun--;
      s.x += s.vx; s.y += s.vy;
      if (ax) s.face = ax > 0 ? 1 : -1;
      s.tilt += (clamp(s.vy * 0.06, -0.4, 0.4) * s.face - s.tilt) * 0.1;
      if (s.y < 30 && S.phase === 'dive') { s.y = 30; s.vy = Math.max(0, s.vy); }
      const wl = wallL(s.y), wr = wallR(s.y);
      if (s.x < wl + SUB_R + 8) { s.x = wl + SUB_R + 8; s.vx = Math.abs(s.vx) * 0.6; if (Math.abs(s.vx) > 1) g.sfx('bounce', { p: 0.6 }); }
      if (s.x > wr - SUB_R - 8) { s.x = wr - SUB_R - 8; s.vx = -Math.abs(s.vx) * 0.6; if (Math.abs(s.vx) > 1) g.sfx('bounce', { p: 0.6 }); }
      if (S.t % 6 === 0 && (ax || ay)) S.bubbles.push({ x: s.x - s.face * 36, y: s.y, vy: -0.6, r: 2 + Math.random() * 2, deco: true, life: 60 });
      // ----- מצלמה ויצירה -----
      const want = s.y - 230;
      S.camY += (want - S.camY) * 0.12;
      if (S.camY < -170) S.camY = -170;
      while (S.genY < S.camY + H + 600) { spawnChunk(S, S.genY); S.genY += 200; }
      if (S.phase === 'dive') S.maxY = Math.max(S.maxY, s.y);
      const meters = Math.max(0, Math.floor((S.maxY - 40) / PXM));
      // ----- חמצן -----
      if (S.phase === 'dive') {
        S.o2 -= 0.042 * D.drain * (1 + s.y / 14000);
        if (S.o2 <= 0) { S.o2 = 0; S.phase = 'up'; S.upT = 0; g.sfx('lose'); g.msg(g.t('noAir'), 1400, '#ffb0b0'); }
        else if (S.o2 < o2Max(S) * 0.2 && S.t % 50 === 0) g.sfx('tick', { p: 0.8 });
      }
      // ----- פתחי אוויר ובועות -----
      for (const v of S.vents) {
        v.t++;
        if (v.t % 70 < 24 && v.t % 4 === 0 && Math.abs(v.y - s.y) < 900) S.bubbles.push({ x: v.x + (v.left ? 8 : -8), y: v.y, vx: (v.left ? 1 : -1) * (0.6 + Math.random() * 0.6), vy: -0.9 - Math.random() * 0.6, r: 5 + Math.random() * 5, air: true, life: 360 });
      }
      for (const b of S.bubbles) {
        b.life--; b.y += b.vy; b.x += (b.vx || 0) + Math.sin((b.y + b.x) * 0.05) * 0.3; if (b.vx) b.vx *= 0.98;
        if (b.air && S.phase === 'dive' && Math.hypot(b.x - s.x, b.y - s.y) < SUB_R + b.r + 6) {
          b.life = 0; S.o2 = Math.min(o2Max(S), S.o2 + 2.4 + b.r * 0.45); g.sfx('pop', { p: 1.4 + Math.random() * 0.4 });
        }
        if (b.x < wallL(b.y) || b.x > wallR(b.y)) b.life = 0;
      }
      compact(S.bubbles, b => b.life > 0 && b.y > S.camY - 60);
      // ----- פנינים, צדפות, מכלים, אוצרות -----
      const near = (o, r) => S.phase === 'dive' && Math.hypot(o.x - s.x, o.y - s.y) < r;
      for (const p of S.pearls) if (!p.got && near(p, SUB_R + 14)) { p.got = true; S.got++; g.sfx('coin', { p: 1.2 }); g.burst(p.x, p.y - S.camY, { n: 6, color: ['#ffffff', '#f4e6ff'], speed: 2, life: 18, gravity: 0 }); }
      for (const c of S.clams) {
        c.open = Math.max(0, Math.min(1, c.open + (Math.abs(c.y - s.y) < 160 ? 0.04 : -0.04)));
        if (!c.got && c.open > 0.5 && near(c, SUB_R + 22)) { c.got = true; S.got += 3; g.sfx('score'); g.float(c.x, c.y - S.camY - 20, '+3', { color: '#f4e6ff' }); }
      }
      for (const o of S.tanks) if (!o.got && near(o, SUB_R + 18)) { o.got = true; S.o2 = Math.min(o2Max(S), S.o2 + 45); g.sfx('power'); g.float(o.x, o.y - S.camY - 20, '+O₂', { color: '#7dffb0', size: 24 }); }
      for (const c of S.chests) if (!c.got && near(c, SUB_R + 28)) { c.got = true; const n = 3 + Math.floor(c.m / 100) * 2; S.got += n; g.sfx('win'); g.float(c.x, c.y - S.camY - 30, g.t('chest', { n }), { color: '#ffe27a', size: 26 }); g.burst(c.x, c.y - S.camY, { n: 24, color: ['#ffd84d', '#ffffff', '#f4e6ff'], speed: 4, life: 34 }); }
      // ----- יצורים -----
      for (const m of S.mobs) {
        if (m.kind === 'jelly') { m.y = m.by + Math.sin(S.t * 0.02 + m.ph) * 40; m.x = m.bx + Math.sin(S.t * 0.011 + m.ph) * 20; }
        else if (m.kind === 'lantern') { m.x += m.vx; m.y += Math.sin(S.t * 0.04 + m.ph) * 0.4; if (m.x < wallL(m.y) + 40 || m.x > wallR(m.y) - 40) { m.vx = -m.vx; m.x += m.vx * 2; } }
        else { m.x = m.bx + Math.sin(S.t * 0.015 + m.ph) * 30; m.y = m.by + Math.cos(S.t * 0.02 + m.ph) * 15; m.puff += ((Math.hypot(m.x - s.x, m.y - s.y) < 120 ? 1 : 0) - m.puff) * 0.08; }
        const r = m.kind === 'puffer' ? m.r * (1 + m.puff * 0.7) + 4 : m.r;
        if (S.phase === 'dive' && s.stun <= 0 && Math.hypot(m.x - s.x, m.y - s.y) < r + SUB_R - 4) {
          S.o2 = Math.max(0, S.o2 - stingOf(S)); s.stun = 50;
          const a = Math.atan2(s.y - m.y, s.x - m.x); s.vx = Math.cos(a) * 5; s.vy = Math.sin(a) * 5;
          g.sfx('hit'); g.shake(6); g.flash('#ff7ae0', 0.18); g.float(s.x, s.y - S.camY - 34, g.t('ouch'), { color: '#ffb0d0', size: 22 });
          g.burst(s.x, s.y - S.camY, { n: 10, color: ['#ffffff', '#ff9fe0'], speed: 3, life: 22 });
        }
      }
      const top = S.camY - 300;
      compact(S.pearls, p => !p.got && p.y > top); compact(S.tanks, o => !o.got && o.y > top); compact(S.mobs, m => m.y > top - 200);
      compact(S.clams, c => c.y > top); compact(S.vents, v => v.y > top - 400); compact(S.chests, c => c.y > top);
      for (const f of S.snow) { f.y -= f.v + s.vy * 0.4; f.x += Math.sin(S.t * 0.01 + f.s) * 0.2; if (f.y < -5) { f.y = H + 5; f.x = Math.random() * W; } if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; } }
      // ----- סוף הצלילה -----
      g.score = meters;
      if (S.phase === 'up' && ++S.upT > 110) {
        S.bank += S.got; saveProg(g);
        g.end({ score: meters, scoreLabel: g.t('depth'), text: g.t('result', { n: meters, p: S.got }) });
        return;
      }
      const b = g.getBest();
      g.hud([[g.t('depth'), meters + ' ' + g.t('unit')], [g.t('o2'), Math.ceil(S.o2 / o2Max(S) * 100) + '%', S.o2 < o2Max(S) * 0.25 ? '#ff8a8a' : '#7dffb0'], [g.t('pearls'), S.got], [g.t('best'), b === null ? '—' : Math.max(b, meters) + ' ' + g.t('unit')]]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      if (S.phase === 'dock') {
        if (type !== 'down') return;
        for (let i = 0; i < UPG.length; i++) { const c = CARD(i); if (p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h) { S.shopSel = i; buy(g, i); return; } }
        const L = DIVE; if (p.x > L.x && p.x < L.x + L.w && p.y > L.y && p.y < L.y + L.h) dive(g);
        return;
      }
      if (type === 'down' || (type === 'move' && p.down)) S.ptr = { x: p.x, y: p.y };
      else if (type === 'up') S.ptr = null;
    },
    onPause(g) { if (g.s) g.s.ptr = null; },

    draw(g, ctx) {
      const S = g.s, s = S.sub, t = S.t / 60, cy = S.camY;
      // מים ושמיים
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, waterAt(cy)); gr.addColorStop(1, waterAt(cy + H));
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      if (cy < 0) {
        const sky = ctx.createLinearGradient(0, -cy - 200, 0, -cy);
        sky.addColorStop(0, '#9fdcff'); sky.addColorStop(1, '#e8f8ff');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, W, -cy);
        ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(650, -cy - 120, 36, 0, TAU); ctx.fill();
        // סירה
        const bx = W / 2, by = -cy - 6;
        ctx.fillStyle = '#e05a4a'; ctx.beginPath(); ctx.moveTo(bx - 90, by - 20); ctx.lineTo(bx + 90, by - 20); ctx.lineTo(bx + 66, by + 10); ctx.lineTo(bx - 66, by + 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(bx - 40, by - 48, 60, 28); ctx.fillStyle = '#5ec8f0'; ctx.fillRect(bx - 32, by - 42, 16, 12); ctx.fillRect(bx - 8, by - 42, 16, 12);
        ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx + 50, by - 20); ctx.lineTo(bx + 50, by - 80); ctx.lineTo(bx + 20, by - 66); ctx.stroke();
        if (S.phase === 'dock') { ctx.strokeStyle = '#d8dde8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx + 20, by - 66); ctx.lineTo(s.x, s.y - cy - 30); ctx.stroke(); }
        // גלים
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath(); ctx.moveTo(0, -cy); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, -cy + Math.sin(x * 0.03 + t * 2) * 4); ctx.lineTo(W, -cy + 8); ctx.lineTo(0, -cy + 8); ctx.fill();
      }
      // קרני אור ליד פני המים
      const shallow = clamp(1 - cy / 2500, 0, 1);
      if (shallow > 0) {
        ctx.save(); ctx.globalAlpha = 0.12 * shallow; ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 5; i++) { const x = 80 + i * 170 + Math.sin(t * 0.5 + i) * 30; ctx.beginPath(); ctx.moveTo(x, Math.max(0, -cy)); ctx.lineTo(x + 50, Math.max(0, -cy)); ctx.lineTo(x - 60, H); ctx.lineTo(x - 140, H); ctx.fill(); }
        ctx.restore();
      }
      for (const f of S.snow) { ctx.fillStyle = 'rgba(220,240,255,.35)'; ctx.fillRect(f.x, f.y, f.s, f.s); }
      drawWalls(ctx, S, t);
      ctx.save(); ctx.translate(0, -cy);
      for (const v of S.vents) { ctx.fillStyle = '#2a3440'; ctx.beginPath(); ctx.ellipse(v.x, v.y, 10, 7, 0, 0, TAU); ctx.fill(); }
      for (const c of S.clams) drawClam(ctx, c, t);
      for (const c of S.chests) drawChest(ctx, c, t);
      for (const p of S.pearls) drawPearl(ctx, p.x, p.y + Math.sin(t * 2 + p.ph) * 3, t, p.ph);
      for (const o of S.tanks) drawTank(ctx, o, t);
      for (const b of S.bubbles) {
        ctx.strokeStyle = b.air ? 'rgba(220,250,255,.85)' : 'rgba(220,250,255,.4)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke();
        if (b.air) { ctx.fillStyle = 'rgba(200,245,255,.25)'; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.25, 0, TAU); ctx.fill(); }
      }
      for (const m of S.mobs) { if (m.y < cy - 60 || m.y > cy + H + 60) continue; if (m.kind === 'jelly') jellyBody(ctx, m, t); else if (m.kind === 'lantern') lanternBody(ctx, m, t); else pufferBody(ctx, m, t); }
      drawSub(ctx, s, t, s.y > 600);
      ctx.restore();
      // ----- חושך: רק הפנס מאיר -----
      const dark = clamp((cy + 230 - 500) / 6000, 0, 0.94);
      if (dark > 0) {
        const sx = s.x, sy = s.y - cy, R = lightR(S, s.y);
        const lx = sx + s.face * R * 0.35;
        const dg = ctx.createRadialGradient(lx, sy, R * 0.25, lx, sy, R);
        dg.addColorStop(0, 'rgba(1,4,14,0)'); dg.addColorStop(1, 'rgba(1,4,14,' + dark + ')');
        ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
        // מה שזוהר רואים גם בחושך
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(0, -cy);
        for (const m of S.mobs) {
          if (m.y < cy - 60 || m.y > cy + H + 60) continue;
          if (m.kind === 'lantern') lanternGlow(ctx, m, t);
          else {
            const col = m.kind === 'jelly' ? m.col : '#ffb040', rr = (m.r + 18) * (m.kind === 'puffer' ? 1 + m.puff * 0.6 : 1);
            const gg = ctx.createRadialGradient(m.x, m.y, 2, m.x, m.y, rr);
            gg.addColorStop(0, col); gg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = dark * (0.6 + 0.2 * Math.sin(t * 3 + m.ph)); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(m.x, m.y, rr, 0, TAU); ctx.fill();
          }
        }
        ctx.globalAlpha = dark * 0.7;
        for (const p of S.pearls) { const pg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 14); pg.addColorStop(0, '#f4e6ff'); pg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = pg; ctx.fillRect(p.x - 14, p.y - 14, 28, 28); }
        for (const o of S.tanks) { const pg = ctx.createRadialGradient(o.x, o.y, 1, o.x, o.y, 26); pg.addColorStop(0, '#7dffb0'); pg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = pg; ctx.fillRect(o.x - 26, o.y - 26, 52, 52); }
        ctx.restore();
        // קווי הדפנות נראים קלוש גם בחושך
        ctx.save(); ctx.strokeStyle = 'rgba(90,150,220,' + (dark * 0.35) + ')'; ctx.lineWidth = 2;
        for (const side of [0, 1]) {
          ctx.beginPath();
          for (let y = Math.floor(cy / 20) * 20; y <= cy + H + 20; y += 20) { const x = (side ? wallR(y) : wallL(y)) + (side ? -1 : 1) * Math.sin(y * 0.05) * 4; if (y === Math.floor(cy / 20) * 20) ctx.moveTo(x, y - cy); else ctx.lineTo(x, y - cy); }
          ctx.stroke();
        }
        ctx.restore();
        // אלומת הפנס
        if (dark > 0.25) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(sx, sy); ctx.rotate(s.tilt); ctx.scale(s.face, 1);
          const lg = ctx.createLinearGradient(34, 0, 34 + R, 0);
          lg.addColorStop(0, 'rgba(255,245,190,' + (0.28 * dark) + ')'); lg.addColorStop(1, 'rgba(255,245,190,0)');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(34, 8); ctx.lineTo(34 + R, 8 - R * 0.42); ctx.lineTo(34 + R, 8 + R * 0.42); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
      // מד חמצן גדול בצד
      if (S.phase !== 'dock' && !g.demo) {
        const k = S.o2 / o2Max(S), bx = 18, by = 120, bh = 300;
        ctx.fillStyle = 'rgba(0,0,0,.4)'; GK.U.rr(ctx, bx, by, 18, bh, 9); ctx.fill();
        ctx.fillStyle = k > 0.4 ? '#7df0ff' : k > 0.2 ? '#ffd84d' : '#ff6a6a';
        if (k > 0) { GK.U.rr(ctx, bx + 3, by + 3 + (bh - 6) * (1 - k), 12, (bh - 6) * k, 6); ctx.fill(); }
        g.text(ctx, 'O₂', bx + 9, by - 14, { size: 14, color: '#e8fbff' });
      }
      if (S.phase === 'dock') drawDock(g, ctx, S, t);
    },

    cover(ctx, w, h, k) {
      g_text = k.text;
      ctx.save(); ctx.scale(w / W, w / W); ctx.translate(0, -(H - h * W / w) * 0.5);
      const S = { camY: 2600, up: { lamp: 0 }, snow: [] };
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#1670b0'); gr.addColorStop(1, '#05183a');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) { const x = 120 + i * 200; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 50, 0); ctx.lineTo(x - 60, H); ctx.lineTo(x - 140, H); ctx.fill(); }
      ctx.restore();
      drawWalls(ctx, S, 0.5);
      ctx.translate(0, -S.camY);
      const R = k.seeded(3);
      for (let i = 0; i < 14; i++) { const x = 560 + R() * 60, y = S.camY + 100 + i * 28; ctx.strokeStyle = 'rgba(220,250,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + Math.sin(i) * 10, y, 4 + R() * 6, 0, TAU); ctx.stroke(); }
      jellyBody(ctx, { x: 520, y: S.camY + 170, r: 26, ph: 1, col: '#ff7ae0' }, 0.3);
      jellyBody(ctx, { x: 610, y: S.camY + 430, r: 20, ph: 2, col: '#7af0ff' }, 0.6);
      lanternBody(ctx, { x: 230, y: S.camY + 460, vx: 1, ph: 0 }, 0.2); lanternGlow(ctx, { x: 230, y: S.camY + 460, vx: 1, ph: 0 }, 0.2);
      for (let i = 0; i < 3; i++) drawPearl(ctx, 400 + i * 30, S.camY + 400, 0.4, i);
      drawChest(ctx, { x: 470, y: S.camY + 520, got: false }, 0.3);
      ctx.translate(330, S.camY + 290); ctx.scale(2.2, 2.2);
      const lg = ctx.createLinearGradient(30, 0, 160, 0);
      lg.addColorStop(0, 'rgba(255,250,190,.45)'); lg.addColorStop(1, 'rgba(255,250,190,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(34, 8); ctx.lineTo(170, -40); ctx.lineTo(170, 60); ctx.closePath(); ctx.fill();
      drawSub(ctx, { x: 0, y: 0, face: 1, tilt: 0.12, stun: 0, prop: 0.7 }, 0.4, true);
      ctx.restore();
    },
  });
})();
