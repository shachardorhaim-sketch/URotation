// ============================================================
//  סקייטפארק: קומבו! — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מבט מהצד: גולשים בפארק עם רמפות, מעקות, קופסאות וקפיצות מעל בורות. 90 שניות לכל ריצה.
//  אולי, קיקפליפ, תפיסה, סלטות באוויר, גריינד על מעקות ומניואל — וכל הטריקים ברצף הם קומבו.
//  נקודות מצטברות פותחות קרשים חדשים.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const Y0 = 470;                       // גובה הקרקע הרגיל
  const G = 1100, OLLIE = 440, HOLD_G = 0.55;   // כוח המשיכה, קפיצת אולי, כמה המשיכה נחלשת כשמחזיקים את הקפיצה
  const CRUISE = 230, VMAX = 440, PUSH = 260;
  const SPIN = 7;                       // מהירות סיבוב באוויר (רדיאנים לשנייה)
  const LAND_OK = 0.62;                 // כמה הזווית יכולה להיות עקומה בנחיתה
  const RUN = 90;
  const MULT_MAX = 6, COAST = 0.4;      // הכפל המקסימלי של קומבו, וכמה זמן על הקרקע עד שהקומבו נסגר
  const BOARDS = [
    { need: 0, deck: '#e85d3f', deck2: '#ffb347', wheel: '#fff3c4', pat: 'stripe', pop: 1, spin: 1 },
    { need: 5000, deck: '#2d9cdb', deck2: '#9be7ff', wheel: '#ffffff', pat: 'wave', pop: 1.03, spin: 1.04 },
    { need: 15000, deck: '#27ae60', deck2: '#d4ff6a', wheel: '#ffe066', pat: 'dots', pop: 1.05, spin: 1.08 },
    { need: 30000, deck: '#8e44ad', deck2: '#ff7ad9', wheel: '#ffffff', pat: 'star', pop: 1.07, spin: 1.12 },
    { need: 60000, deck: '#222831', deck2: '#ff4d4d', wheel: '#ff4d4d', pat: 'flame', pop: 1.09, spin: 1.16 },
    { need: 100000, deck: '#f1c40f', deck2: '#ffffff', wheel: '#7cf0b0', pat: 'bolt', pop: 1.12, spin: 1.2 },
  ];
  const PTS = { ollie: 50, kickflip: 150, grab: 100, grabS: 220, flip: 500, air: 120, grind: 100, grindS: 320, manual: 60, manualS: 160, boost: 0 };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ================= הפארק =================
  // הקרקע היא קו שבור (נקודות), מעקות הם קטעים, ובורות הם קרקע עמוקה
  function newCourse(seed) {
    const rnd = GK.U.seeded(seed);
    const c = { pts: [[-400, Y0], [520, Y0]], rails: [], pits: [], deco: [], cx: 520, rnd, n: 0 };
    return c;
  }
  const P = (c, x, y) => { c.pts.push([x, y]); };
  function curve(c, x0, y0, x1, y1, n, bend) {
    for (let i = 1; i <= n; i++) { const u = i / n, e = bend ? u * u : u; P(c, x0 + (x1 - x0) * u, y0 + (y1 - y0) * (bend === 'out' ? 1 - (1 - u) * (1 - u) : e)); }
  }
  function addFeature(c) {
    const r = c.rnd, x = c.cx, k = c.n++ < 1 ? 0 : Math.floor(r() * 6);
    let end;
    if (k === 0) {          // קיקר
      const h = 50 + r() * 20, L = 95;
      curve(c, x, Y0, x + L, Y0 - h, 6, true);
      P(c, x + L + 0.5, Y0);
      c.deco.push({ k: 'kick', x, L, h });
      end = x + L + 260 + r() * 120;
    } else if (k === 1) {   // קופסה עם רמפות ומעקה למעלה
      const h = 64, up = 110, top = 180 + r() * 80;
      curve(c, x, Y0, x + up, Y0 - h, 5, false);
      P(c, x + up + top, Y0 - h);
      curve(c, x + up + top, Y0 - h, x + up * 2 + top, Y0, 5, false);
      if (r() < 0.6) c.rails.push({ x0: x + up + 20, x1: x + up + top - 20, y0: Y0 - h - 40, y1: Y0 - h - 40 });
      c.deco.push({ k: 'box', x, up, top, h });
      end = x + up * 2 + top + 150;
    } else if (k === 2) {   // מעקה על הקרקע
      const L = 220 + r() * 120, h = 46;
      c.rails.push({ x0: x + 40, x1: x + 40 + L, y0: Y0 - h, y1: Y0 - h });
      end = x + L + 200;
    } else if (k === 3) {   // מדרגות עם מעקה
      const h = 90, up = 130, top = 120, down = 200;
      curve(c, x, Y0, x + up, Y0 - h, 6, false);
      P(c, x + up + top, Y0 - h);
      P(c, x + up + top + down, Y0);
      c.rails.push({ x0: x + up + top - 10, x1: x + up + top + down + 20, y0: Y0 - h - 44, y1: Y0 - 38 });
      c.deco.push({ k: 'stairs', x: x + up + top, down, h, up, top, x0: x });
      end = x + up + top + down + 180;
    } else if (k === 4) {   // בור: קיקר, בור ורמפת נחיתה
      const h = 58, L = 95, gap = 150 + r() * 70, land = 130;
      curve(c, x, Y0, x + L, Y0 - h, 6, true);
      P(c, x + L + 0.5, Y0 + 420);
      P(c, x + L + gap, Y0 + 420);
      P(c, x + L + gap + 0.5, Y0 - h);
      P(c, x + L + gap + land, Y0);
      c.pits.push({ x0: x + L, x1: x + L + gap });
      c.deco.push({ k: 'gap', x, L, h, gap, land });
      end = x + L + gap + land + 200;
    } else {                // גבעה עגולה (בנק)
      const h = 70, L = 170;
      curve(c, x, Y0, x + L, Y0 - h, 7, 'out');
      curve(c, x + L, Y0 - h, x + 2 * L, Y0, 7, true);
      c.deco.push({ k: 'hill', x, L, h });
      end = x + 2 * L + 160;
    }
    P(c, end, Y0);
    c.cx = end;
  }
  function ensure(c, upTo) { while (c.cx < upTo) addFeature(c); }
  function seg(c, x) {
    const p = c.pts;
    let lo = 0, hi = p.length - 2;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (p[m][0] <= x) lo = m; else hi = m - 1; }
    return lo;
  }
  function groundAt(c, x) {
    const i = seg(c, x), a = c.pts[i], b = c.pts[i + 1] || a, dx = b[0] - a[0];
    if (dx <= 0.0001) return b[1];
    return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / dx, 0, 1);
  }
  function slopeAt(c, x) {
    const i = seg(c, x), a = c.pts[i], b = c.pts[i + 1] || a, dx = b[0] - a[0];
    return dx > 0.6 ? (b[1] - a[1]) / dx : 0;
  }
  const railY = (r, x) => r.y0 + (r.y1 - r.y0) * (x - r.x0) / (r.x1 - r.x0);
  const railSlope = r => (r.y1 - r.y0) / (r.x1 - r.x0);
  const inPit = (c, x) => c.pits.some(p => x > p.x0 && x < p.x1);
  const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

  // ================= הגולש =================
  function newSkater(x) { return { x, y: Y0, vx: CRUISE, vy: 0, rot: 0, mode: 'ground', air: 0, flipT: 0, flipN: 0, grab: false, grabT: 0, spun: 0, rail: null, manual: 0, bail: 0, crouch: 0, coast: 0, ollieHold: false }; }
  function addTrick(g, name, pts) {
    const S = g.s;
    S.combo.push({ name, pts });
    S.comboPts += pts;
    S.lastTrick = { name, t: g.time };
  }
  const mult = S => Math.min(S.combo.length, MULT_MAX);
  function bankCombo(g) {
    const S = g.s;
    if (!S.combo.length) return;
    const total = Math.round(S.comboPts * mult(S));
    g.score += total;
    if (S.combo.length >= 2 || total >= 300) {
      g.float(W / 2, 150, '+' + total, { color: '#ffd84d', size: 30 + Math.min(14, S.combo.length * 2) });
      g.sfx(S.combo.length >= 4 ? 'power' : 'coin');
    }
    if (total > S.bestCombo) S.bestCombo = total;
    S.combo = []; S.comboPts = 0;
  }
  function bail(g) {
    const S = g.s, k = S.sk;
    if (k.mode === 'bail') return;
    k.mode = 'bail'; k.bail = 1.3; k.grab = false; k.flipT = 0; k.rail = null;
    S.combo = []; S.comboPts = 0;
    g.shake(8); g.sfx('hit'); g.msg(g.t('bail'), 900, '#ff8a8a');
    g.burst(k.x - S.camX, k.y - S.camY - 10, { n: 18, color: ['#ffffff', '#c7b299', '#ffd84d'], speed: 3.5 });
  }
  function land(g, slope) {
    const S = g.s, k = S.sk, ga = Math.atan(slope);
    if (k.flipT > 0 || k.grab || Math.abs(angDiff(k.rot, ga)) > LAND_OK) { bail(g); k.y = groundAt(S.c, k.x); return; }
    // סלטות שהושלמו באוויר
    const turns = Math.round(Math.abs(k.spun) / (Math.PI * 2));
    if (turns > 0) addTrick(g, g.t(k.spun < 0 ? 'backflip' : 'frontflip') + (turns > 1 ? ' ×' + turns : ''), PTS.flip * turns);
    if (k.air > 0.55) addTrick(g, g.t('air'), Math.round(PTS.air * k.air));
    k.rot = ga; k.mode = 'ground'; k.spun = 0; k.coast = 0;
    g.sfx('bounce', { p: 0.8 }); g.burst(k.x - S.camX, k.y - S.camY, { n: 8, color: '#d9d2c3', speed: 2, life: 18 });
  }
  function ollie(g) {
    const S = g.s, k = S.sk, b = BOARDS[S.board];
    if (k.mode !== 'ground' && k.mode !== 'rail') return;
    const s = k.mode === 'rail' ? railSlope(k.rail) : slopeAt(S.c, k.x);
    k.vy = k.vx * s - OLLIE * b.pop;
    if (k.mode === 'rail') bankRail(g);
    if (k.manual > 0) { addTrick(g, g.t('manual'), Math.round(PTS.manual + PTS.manualS * k.manual)); k.manual = 0; }
    k.mode = 'air'; k.air = 0; k.spun = 0; k.ollieHold = true;
    addTrick(g, g.t('ollie'), PTS.ollie);
    g.sfx('jump');
  }
  function bankRail(g) {
    const k = g.s.sk;
    addTrick(g, g.t('grind'), Math.round(PTS.grind + PTS.grindS * k.grindT));
    k.rail = null;
  }
  function stepSkater(g) {
    const S = g.s, k = S.sk, c = S.c, b = BOARDS[S.board], dt = 1 / 60;
    const holdJump = g.key('Space') || g.key('ArrowUp') || g.key('KeyW') || (g.ptr.down && S.ptrJump);
    if (k.mode === 'bail') {
      k.bail -= dt; k.vx *= 0.97; k.x += k.vx * dt; k.rot += 0.12;
      k.y = Math.min(k.y + 4, inPit(c, k.x) ? Y0 + 300 : groundAt(c, k.x));
      if (k.bail <= 0) {
        // ממשיכים אחרי הבור, על הקרקע
        let x = k.x;
        for (const p of c.pits) if (x > p.x0 - 60 && x < p.x1 + 80) x = p.x1 + 140;
        Object.assign(k, newSkater(x)); k.y = groundAt(c, x);
      }
      return;
    }
    if (k.mode === 'ground') {
      const s = slopeAt(c, k.x);
      // דחיפה, בלימה ומדרון
      const push = g.key('ArrowRight') || g.key('KeyD');
      if (push) k.vx += PUSH * dt; else if (k.vx < CRUISE) k.vx += 120 * dt;
      if (g.key('ArrowLeft') || g.key('KeyA')) k.vx -= 200 * dt;
      k.vx += G * s / (1 + s * s) * dt * 0.9;
      k.vx = clamp(k.vx * 0.9993, 110, VMAX);
      // מניואל
      const man = g.key('ArrowDown') || g.key('KeyS');
      if (man) { k.manual += dt; k.coast = 0; }
      else if (k.manual > 0) { if (k.manual > 0.3) addTrick(g, g.t('manual'), Math.round(PTS.manual + PTS.manualS * k.manual)); k.manual = 0; }
      if (g.hit('Space') || g.hit('ArrowUp') || g.hit('KeyW')) { ollie(g); return; }
      const xn = k.x + k.vx * dt, vy = k.vx * s, yb = k.y + vy * dt + 0.5 * G * dt * dt, yg = groundAt(c, xn);
      k.x = xn;
      if (yg > yb + 1.2) { k.mode = 'air'; k.vy = vy; k.air = 0; k.spun = 0; k.ollieHold = false; k.y = yb; }
      else { k.y = yg; k.rot += (Math.atan(slopeAt(c, k.x)) - k.rot) * 0.5; }
      if (!man) { k.coast += dt; if (k.coast > COAST && S.combo.length) bankCombo(g); }
      return;
    }
    if (k.mode === 'rail') {
      const r = k.rail, s = railSlope(r);
      k.vx = clamp(k.vx + G * s / (1 + s * s) * dt * 0.6 - 10 * dt, 120, VMAX);
      k.x += k.vx * dt; k.grindT += dt;
      k.rot += (Math.atan(s) - k.rot) * 0.4;
      if (g.frame % 3 === 0) g.burst(k.x - S.camX, k.y - S.camY, { n: 2, color: ['#ffd84d', '#ffffff'], speed: 2.4, life: 12, gravity: 0.15 });
      if (g.hit('Space') || g.hit('ArrowUp') || g.hit('KeyW')) { ollie(g); return; }
      if (k.x >= r.x1) { k.vy = k.vx * s; bankRail(g); k.mode = 'air'; k.air = 0; k.spun = 0; k.ollieHold = false; }
      else k.y = railY(r, k.x);
      return;
    }
    // באוויר
    k.air += dt;
    if (!holdJump || k.vy > 0) k.ollieHold = false;
    k.vy += G * (k.ollieHold ? HOLD_G : 1) * dt;
    const px = k.x, py = k.y;
    k.x += k.vx * dt; k.y += k.vy * dt;
    // סלטות
    const dir = (g.key('ArrowRight') || g.key('KeyD') ? 1 : 0) - (g.key('ArrowLeft') || g.key('KeyA') ? 1 : 0);
    if (dir) { const d = dir * SPIN * b.spin * dt; k.rot += d; k.spun += d; }
    // קיקפליפ
    if ((g.hit('KeyZ') || g.hit('KeyJ')) && k.flipT <= 0) { k.flipT = 0.42; k.flipN++; addTrick(g, g.t('kickflip'), PTS.kickflip); g.sfx('whoosh'); }
    if (k.flipT > 0) k.flipT -= dt;
    // תפיסה
    const grab = g.key('KeyX') || g.key('KeyK');
    if (grab && !k.grab) { k.grab = true; k.grabT = 0; }
    if (k.grab) { k.grabT += dt; if (!grab) { k.grab = false; if (k.grabT > 0.12) addTrick(g, g.t('grab'), Math.round(PTS.grab + PTS.grabS * k.grabT)); } }
    // מעקה
    if (k.vy > 0) for (const r of c.rails) {
      if (k.x < r.x0 || k.x > r.x1) continue;
      const ry = railY(r, k.x);
      if (py <= railY(r, px) + 2 && k.y >= ry - 1) {
        if (Math.abs(angDiff(k.rot, Math.atan(railSlope(r)))) > LAND_OK + 0.15 || k.flipT > 0.1) { bail(g); return; }
        k.mode = 'rail'; k.rail = r; k.grindT = 0; k.y = ry; k.grab = false; k.flipT = 0;
        const turns = Math.round(Math.abs(k.spun) / (Math.PI * 2));
        if (turns > 0) addTrick(g, g.t(k.spun < 0 ? 'backflip' : 'frontflip'), PTS.flip * turns);
        k.spun = 0;
        g.sfx('laser', { p: 0.5 });
        return;
      }
    }
    // נחיתה
    if (inPit(c, k.x) && k.y > Y0 + 40) { bail(g); return; }
    const yg = groundAt(c, k.x);
    if (k.y >= yg && !inPit(c, k.x)) { k.y = yg; land(g, slopeAt(c, k.x)); }
  }

  // ================= ציור =================
  const SEEDED = (s, n) => { const r = GK.U.seeded(s), a = []; for (let i = 0; i < n; i++) a.push([r(), r(), r()]); return a; };
  const CITY = SEEDED(3, 40), TREES = SEEDED(5, 30), CLOUDS = SEEDED(9, 12);
  function drawBack(ctx, camX, camY, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#ff9a5a'); sky.addColorStop(0.45, '#ffcf7a'); sky.addColorStop(1, '#ffe7b8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,230,.7)'; ctx.beginPath(); ctx.arc(640, 140 - camY * 0.05, 60, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (const [a, b, s] of CLOUDS) { const x = ((a * 2400 - camX * 0.08 - t * 6) % 2400 + 2400) % 2400 - 200, y = 50 + b * 140 - camY * 0.1; ctx.beginPath(); ctx.ellipse(x, y, 50 + s * 40, 16 + s * 8, 0, 0, Math.PI * 2); ctx.ellipse(x + 30, y - 10, 30, 16, 0, 0, Math.PI * 2); ctx.fill(); }
    // עיר רחוקה
    for (const [a, b, s] of CITY) {
      const x = ((a * 2000 - camX * 0.2) % 2000 + 2000) % 2000 - 100, w = 40 + s * 50, h = 90 + b * 170, y = Y0 - 40 - camY * 0.3;
      ctx.fillStyle = '#c1747a'; ctx.fillRect(x, y - h, w, h);
      ctx.fillStyle = 'rgba(255,230,170,.55)';
      for (let wy = y - h + 12; wy < y - 10; wy += 22) for (let wx = x + 8; wx < x + w - 8; wx += 14) if ((wx * 7 + wy) % 5 < 3) ctx.fillRect(wx, wy, 6, 9);
    }
    // עצים וגדר
    for (const [a, b, s] of TREES) {
      const x = ((a * 1600 - camX * 0.5) % 1600 + 1600) % 1600 - 80, y = Y0 - 10 - camY * 0.5;
      ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 4, y - 50, 8, 50);
      ctx.fillStyle = b > 0.5 ? '#3f9b5a' : '#2f8a6a'; ctx.beginPath(); ctx.arc(x, y - 66, 26 + s * 12, 0, Math.PI * 2); ctx.arc(x - 18, y - 52, 18, 0, Math.PI * 2); ctx.arc(x + 18, y - 52, 18, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(80,80,90,.35)'; ctx.lineWidth = 2;
    const fy = Y0 - 6 - camY * 0.7;
    ctx.beginPath(); ctx.moveTo(0, fy - 40); ctx.lineTo(W, fy - 40); ctx.stroke();
    for (let x = -((camX * 0.7) % 24); x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, fy - 40); ctx.lineTo(x + 24, fy); ctx.moveTo(x + 24, fy - 40); ctx.lineTo(x, fy); ctx.stroke(); }
  }
  const GRAFF = ['#ff4d6d', '#4dd2ff', '#7cf06b', '#ffd84d', '#c77dff'];
  function drawCourse(ctx, c, camX, camY) {
    const x0 = camX - 20, x1 = camX + W + 20;
    // צבע על הרמפות
    for (const d of c.deco) {
      if (d.k === 'box' && d.x + d.up * 2 + d.top > x0 && d.x < x1) {
        ctx.fillStyle = GRAFF[(d.x / 7 | 0) % GRAFF.length]; ctx.globalAlpha = 0.5;
        GK.U.rr(ctx, d.x + d.up + 20 - camX, Y0 - d.h + 14 - camY, d.top - 40, d.h - 24, 10); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    // הקרקע
    const i0 = seg(c, x0), i1 = Math.min(c.pts.length - 1, seg(c, x1) + 1);
    ctx.beginPath(); ctx.moveTo(c.pts[i0][0] - camX, H + 40);
    for (let i = i0; i <= i1; i++) ctx.lineTo(c.pts[i][0] - camX, Math.min(H + 40, c.pts[i][1] - camY));
    ctx.lineTo(c.pts[i1][0] - camX, H + 40); ctx.closePath();
    const gr = ctx.createLinearGradient(0, Y0 - 100 - camY, 0, H);
    gr.addColorStop(0, '#b9b3a7'); gr.addColorStop(1, '#8e877b');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#efe9dc'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = i0; i <= i1; i++) { const y = c.pts[i][1] - camY; if (c.pts[i][1] > Y0 + 50) { ctx.moveTo(c.pts[i][0] - camX, H + 50); continue; } if (i === i0) ctx.moveTo(c.pts[i][0] - camX, y); else ctx.lineTo(c.pts[i][0] - camX, y); }
    ctx.stroke();
    // בורות: מים כחולים עם גלים
    for (const p of c.pits) {
      if (p.x1 < x0 || p.x0 > x1) continue;
      ctx.fillStyle = '#3a8ccf'; ctx.fillRect(p.x0 - camX, Y0 + 30 - camY, p.x1 - p.x0, H);
      ctx.fillStyle = 'rgba(255,255,255,.4)';
      for (let x = p.x0 + 10; x < p.x1 - 10; x += 26) { ctx.beginPath(); ctx.ellipse(x - camX, Y0 + 32 - camY, 9, 3, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    // מדרגות
    for (const d of c.deco) if (d.k === 'stairs' && d.x + d.down > x0 && d.x < x1) {
      ctx.strokeStyle = 'rgba(90,80,70,.5)'; ctx.lineWidth = 2;
      for (let s = 1; s < 6; s++) { const x = d.x + d.down * s / 6 - camX, y = Y0 - d.h + d.h * s / 6 - camY; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 14); ctx.stroke(); }
    }
    // מעקות
    for (const r of c.rails) {
      if (r.x1 < x0 || r.x0 > x1) continue;
      ctx.strokeStyle = '#555c66'; ctx.lineWidth = 4;
      for (let x = r.x0 + 8; x < r.x1; x += 70) { const y = railY(r, x); ctx.beginPath(); ctx.moveTo(x - camX, y - camY); ctx.lineTo(x - camX, groundAt(c, x) - camY); ctx.stroke(); }
      ctx.strokeStyle = '#e6e9ee'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(r.x0 - camX, r.y0 - camY); ctx.lineTo(r.x1 - camX, r.y1 - camY); ctx.stroke();
      ctx.strokeStyle = '#ff5a7a'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  function drawBoard(ctx, b, flip, k) {
    // הקרש מהצד; flip = כמה הקרש מסתובב סביב עצמו בקיקפליפ
    const sq = Math.cos(flip * Math.PI * 2), th = 5 * k * Math.max(0.25, Math.abs(sq));
    ctx.fillStyle = sq >= 0 ? b.deck : b.deck2;
    GK.U.rr(ctx, -30 * k, -th, 60 * k, th, 3 * k); ctx.fill();
    if (sq >= 0) {
      ctx.fillStyle = b.deck2;
      if (b.pat === 'stripe') ctx.fillRect(-20 * k, -th, 10 * k, th);
      if (b.pat === 'dots') for (let i = -2; i <= 2; i++) ctx.fillRect(i * 10 * k - 2, -th * 0.7, 4, th * 0.4);
      if (b.pat === 'wave' || b.pat === 'flame' || b.pat === 'star' || b.pat === 'bolt') ctx.fillRect(-26 * k, -th * 0.6, 52 * k, th * 0.3);
    }
    if (Math.abs(sq) > 0.4) {
      ctx.fillStyle = '#444'; ctx.fillRect(-20 * k, 0, 4 * k, 3 * k); ctx.fillRect(16 * k, 0, 4 * k, 3 * k);
      ctx.fillStyle = b.wheel; ctx.beginPath(); ctx.arc(-18 * k, 5 * k, 4.5 * k, 0, Math.PI * 2); ctx.arc(18 * k, 5 * k, 4.5 * k, 0, Math.PI * 2); ctx.fill();
    }
  }
  // הגולש: קסדה, קפוצ'ון וכתפיים; התנוחה לפי מה שהוא עושה
  function drawSkater(ctx, k, b, pose, t) {
    const crouch = pose.crouch || 0, grab = pose.grab, man = pose.manual;
    ctx.save();
    if (man) ctx.rotate(-0.22);
    ctx.save(); ctx.translate(0, -8); drawBoard(ctx, b, pose.flip || 0, 1); ctx.restore();
    const hip = -36 + crouch * 12, sh = hip - 30, kneeOut = 6 + crouch * 8;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // רגליים
    ctx.strokeStyle = '#2b4c7e'; ctx.lineWidth = 8;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 12, -13); ctx.lineTo(s * 10 + kneeOut * 0.5, (hip - 13) / 2 - 4); ctx.lineTo(s * 4, hip); ctx.stroke(); }
    ctx.fillStyle = '#222'; for (const s of [-1, 1]) { GK.U.rr(ctx, s * 12 - 7, -17, 14, 6, 3); ctx.fill(); }
    // גוף
    ctx.fillStyle = '#ff6b4a'; GK.U.rr(ctx, -12, sh, 24, hip - sh + 4, 9); ctx.fill();
    ctx.fillStyle = '#ffd84d'; ctx.fillRect(-12, sh + 12, 24, 4);
    // ידיים
    ctx.strokeStyle = '#ff6b4a'; ctx.lineWidth = 6;
    if (grab) { ctx.beginPath(); ctx.moveTo(-6, sh + 6); ctx.lineTo(-4, -14); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6, sh + 6); ctx.lineTo(22, sh - 6 + Math.sin(t * 9) * 3); ctx.stroke(); }
    else { const sw = Math.sin(t * 6) * 5; ctx.beginPath(); ctx.moveTo(-8, sh + 6); ctx.lineTo(-24, sh + 18 + sw); ctx.stroke(); ctx.beginPath(); ctx.moveTo(8, sh + 6); ctx.lineTo(24, sh + 14 - sw); ctx.stroke(); }
    ctx.fillStyle = '#f3c9a5'; ctx.beginPath(); ctx.arc(grab ? -4 : -24, grab ? -14 : sh + 18, 3.5, 0, Math.PI * 2); ctx.fill();
    // ראש וקסדה
    ctx.fillStyle = '#f3c9a5'; ctx.beginPath(); ctx.arc(2, sh - 12, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2d9cdb'; ctx.beginPath(); ctx.arc(1, sh - 15, 12.5, Math.PI * 1.02, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(-11, sh - 16, 25, 4);
    ctx.fillStyle = '#fff'; ctx.fillRect(-2, sh - 26, 3, 8);
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(8, sh - 11, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(7, sh - 7, 3, 0.1, Math.PI * 0.8); ctx.stroke();
    ctx.restore();
  }
  function drawPicker(g, ctx, S, t) {
    ctx.fillStyle = 'rgba(20,12,30,.62)'; ctx.fillRect(0, 0, W, H);
    g.text(ctx, g.t('pick'), W / 2, 92, { size: 34, color: '#ffd84d', stroke: 'rgba(0,0,0,.5)', strokeW: 6 });
    const total = S.total;
    BOARDS.forEach((b, i) => {
      const x = 120 + i * 112, y = 280, sel = i === S.board, open = total >= b.need;
      ctx.save(); ctx.translate(x, y + (sel ? Math.sin(t * 4) * 4 : 0));
      ctx.fillStyle = sel ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.08)'; GK.U.rr(ctx, -48, -110, 96, 190, 18); ctx.fill();
      if (sel) { ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 3; GK.U.rr(ctx, -48, -110, 96, 190, 18); ctx.stroke(); }
      // הקרש מלמטה (עומד)
      ctx.globalAlpha = open ? 1 : 0.35;
      ctx.fillStyle = b.deck; GK.U.rr(ctx, -20, -90, 40, 140, 20); ctx.fill();
      ctx.fillStyle = b.deck2;
      if (b.pat === 'stripe') { ctx.fillRect(-20, -40, 40, 12); ctx.fillRect(-20, 0, 40, 12); }
      if (b.pat === 'dots') for (let j = 0; j < 6; j++) { ctx.beginPath(); ctx.arc(-8 + (j % 2) * 16, -64 + j * 22, 5, 0, Math.PI * 2); ctx.fill(); }
      if (b.pat === 'wave') { ctx.strokeStyle = b.deck2; ctx.lineWidth = 5; ctx.beginPath(); for (let yy = -80; yy <= 40; yy += 4) ctx.lineTo(Math.sin(yy / 10) * 10, yy); ctx.stroke(); }
      if (b.pat === 'star') { ctx.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, r = j % 2 ? 7 : 16; ctx.lineTo(Math.cos(a) * r, -20 + Math.sin(a) * r); } ctx.fill(); }
      if (b.pat === 'flame') { ctx.beginPath(); ctx.moveTo(-18, 50); for (let j = 0; j <= 4; j++) { ctx.quadraticCurveTo(-18 + j * 9 - 4, 10 - (j % 2) * 30, -14 + j * 8, 50); } ctx.fill(); }
      if (b.pat === 'bolt') { ctx.beginPath(); ctx.moveTo(4, -70); ctx.lineTo(-10, -10); ctx.lineTo(2, -10); ctx.lineTo(-6, 40); ctx.lineTo(12, -24); ctx.lineTo(0, -24); ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (!open) { g.text(ctx, '🔒', 0, -20, { size: 30 }); g.text(ctx, String(b.need), 0, 64, { size: 15, color: '#ffd84d' }); }
      ctx.restore();
    });
    g.text(ctx, g.t('totalPts', { n: total }), W / 2, 450, { size: 18, color: '#fff', weight: 700 });
    g.text(ctx, g.touch ? g.t('pickTouch') : g.t('pickKeys'), W / 2, 500, { size: 16, color: 'rgba(255,255,255,.85)', weight: 700 });
  }

  // ================= רישום =================
  const T = {
    he: { title: 'סקייטפארק: קומבו!', help: ['→ דחיפה · ← בלימה · רווח (או ↑) — אולי. מחזיקים = קפיצה גבוהה יותר', 'באוויר: ← → סלטה · Z קיקפליפ · X תפיסה', 'נוחתים ישר על הגלגלים! נחיתה עקומה, באמצע קיקפליפ או תוך כדי תפיסה = נפילה', 'נוחתים על מעקה = גריינד. על הקרקע: ↓ = מניואל', 'כל הטריקים ברצף הם קומבו: הניקוד מוכפל במספר הטריקים. 90 שניות!'], helpTouch: ['הקש על המסך (או ⤒) — אולי. מחזיקים = קפיצה גבוהה יותר', 'באוויר: ↺ ↻ סלטה · ✦ קיקפליפ · ✋ תפיסה', 'נוחתים ישר על הגלגלים! נחיתה עקומה = נפילה', 'נוחתים על מעקה = גריינד. כל הטריקים ברצף = קומבו'], ollie: 'אולי', kickflip: 'קיקפליפ', grab: 'תפיסה', backflip: 'סלטה אחורה', frontflip: 'סלטה קדימה', air: 'אוויר', grind: 'גריינד', manual: 'מניואל', bail: 'נפילה! הקומבו אבד', pick: 'בחר קרש', totalPts: 'סך הנקודות שלך: {n}', pickKeys: '← → לבחור · רווח להתחיל', pickTouch: 'הקש על קרש כדי להתחיל', unlocked: 'קרש חדש נפתח!', combo: 'קומבו', bestCombo: 'הקומבו הכי טוב: {n}', go: 'צא!' },
    en: { title: 'Skate Park Combo!', help: ['→ push · ← brake · Space (or ↑) — ollie. Hold for a higher jump', 'In the air: ← → flip · Z kickflip · X grab', 'Land straight on your wheels! Landing crooked, mid-kickflip or while grabbing = bail', 'Land on a rail to grind. On the ground: ↓ = manual', 'Tricks in a row make a combo: points × number of tricks. 90 seconds!'], helpTouch: ['Tap the screen (or ⤒) to ollie. Hold for a higher jump', 'In the air: ↺ ↻ flip · ✦ kickflip · ✋ grab', 'Land straight on your wheels! Crooked landing = bail', 'Land on a rail to grind. Tricks in a row = combo'], ollie: 'Ollie', kickflip: 'Kickflip', grab: 'Grab', backflip: 'Backflip', frontflip: 'Frontflip', air: 'Big air', grind: 'Grind', manual: 'Manual', bail: 'Bail! Combo lost', pick: 'Pick a board', totalPts: 'Your total points: {n}', pickKeys: '← → choose · Space to start', pickTouch: 'Tap a board to start', unlocked: 'New board unlocked!', combo: 'Combo', bestCombo: 'Best combo: {n}', go: 'Go!' },
    ar: { title: 'حديقة التزلج: كومبو!', help: ['→ دفع · ← فرملة · المسافة (أو ↑) — أولي. اضغط باستمرار لقفزة أعلى', 'في الهواء: ← → شقلبة · Z كيكفليب · X إمساك اللوح', 'انزل مستقيماً على العجلات! النزول المائل أو أثناء الكيكفليب أو الإمساك = سقوط', 'انزل على حاجز لتنزلق عليه. على الأرض: ↓ = مانيوال', 'الحركات المتتالية = كومبو: النقاط × عدد الحركات. 90 ثانية!'], helpTouch: ['انقر على الشاشة (أو ⤒) — أولي. اضغط باستمرار لقفزة أعلى', 'في الهواء: ↺ ↻ شقلبة · ✦ كيكفليب · ✋ إمساك', 'انزل مستقيماً على العجلات! النزول المائل = سقوط', 'انزل على حاجز لتنزلق. الحركات المتتالية = كومبو'], ollie: 'أولي', kickflip: 'كيكفليب', grab: 'إمساك', backflip: 'شقلبة للخلف', frontflip: 'شقلبة للأمام', air: 'طيران', grind: 'انزلاق', manual: 'مانيوال', bail: 'سقوط! ضاع الكومبو', pick: 'اختر لوحاً', totalPts: 'مجموع نقاطك: {n}', pickKeys: '← → للاختيار · المسافة للبدء', pickTouch: 'انقر على لوح للبدء', unlocked: 'لوح جديد مفتوح!', combo: 'كومبو', bestCombo: 'أفضل كومبو: {n}', go: 'انطلق!' },
    es: { title: '¡Skatepark Combo!', help: ['→ impulsar · ← frenar · Espacio (o ↑) — ollie. Mantén para saltar más alto', 'En el aire: ← → mortal · Z kickflip · X agarre', '¡Aterriza recto sobre las ruedas! Aterrizar torcido, en pleno kickflip o agarrando = caída', 'Aterriza en una baranda para hacer grind. En el suelo: ↓ = manual', 'Trucos seguidos = combo: puntos × número de trucos. ¡90 segundos!'], helpTouch: ['Toca la pantalla (o ⤒) para el ollie. Mantén para saltar más', 'En el aire: ↺ ↻ mortal · ✦ kickflip · ✋ agarre', '¡Aterriza recto! Torcido = caída', 'Baranda = grind. Trucos seguidos = combo'], ollie: 'Ollie', kickflip: 'Kickflip', grab: 'Agarre', backflip: 'Mortal atrás', frontflip: 'Mortal adelante', air: 'Vuelo', grind: 'Grind', manual: 'Manual', bail: '¡Caída! Combo perdido', pick: 'Elige una tabla', totalPts: 'Tus puntos totales: {n}', pickKeys: '← → elegir · Espacio para empezar', pickTouch: 'Toca una tabla para empezar', unlocked: '¡Nueva tabla desbloqueada!', combo: 'Combo', bestCombo: 'Mejor combo: {n}', go: '¡Ya!' },
    fr: { title: 'Skatepark Combo !', help: ['→ pousser · ← freiner · Espace (ou ↑) — ollie. Maintiens pour sauter plus haut', 'En l\'air : ← → salto · Z kickflip · X grab', 'Atterris bien droit sur tes roues ! De travers, pendant un kickflip ou en grab = chute', 'Atterris sur une rampe pour grinder. Au sol : ↓ = manual', 'Des figures enchaînées = combo : points × nombre de figures. 90 secondes !'], helpTouch: ['Touche l\'écran (ou ⤒) pour l\'ollie. Maintiens pour sauter plus haut', 'En l\'air : ↺ ↻ salto · ✦ kickflip · ✋ grab', 'Atterris bien droit ! De travers = chute', 'Rampe = grind. Figures enchaînées = combo'], ollie: 'Ollie', kickflip: 'Kickflip', grab: 'Grab', backflip: 'Salto arrière', frontflip: 'Salto avant', air: 'Gros saut', grind: 'Grind', manual: 'Manual', bail: 'Chute ! Combo perdu', pick: 'Choisis une planche', totalPts: 'Tes points au total : {n}', pickKeys: '← → choisir · Espace pour partir', pickTouch: 'Touche une planche pour partir', unlocked: 'Nouvelle planche débloquée !', combo: 'Combo', bestCombo: 'Meilleur combo : {n}', go: 'Go !' },
    pt: { title: 'Skatepark Combo!', help: ['→ remar · ← frear · Espaço (ou ↑) — ollie. Segure para pular mais alto', 'No ar: ← → mortal · Z kickflip · X grab', 'Aterrisse reto nas rodinhas! Torto, no meio do kickflip ou segurando = tombo', 'Aterrisse num corrimão para dar grind. No chão: ↓ = manual', 'Manobras seguidas = combo: pontos × número de manobras. 90 segundos!'], helpTouch: ['Toque na tela (ou ⤒) para o ollie. Segure para pular mais', 'No ar: ↺ ↻ mortal · ✦ kickflip · ✋ grab', 'Aterrisse reto! Torto = tombo', 'Corrimão = grind. Manobras seguidas = combo'], ollie: 'Ollie', kickflip: 'Kickflip', grab: 'Grab', backflip: 'Mortal para trás', frontflip: 'Mortal para frente', air: 'Voo', grind: 'Grind', manual: 'Manual', bail: 'Tombo! Combo perdido', pick: 'Escolha um shape', totalPts: 'Seus pontos no total: {n}', pickKeys: '← → escolher · Espaço para começar', pickTouch: 'Toque num shape para começar', unlocked: 'Novo shape liberado!', combo: 'Combo', bestCombo: 'Melhor combo: {n}', go: 'Já!' },
    ru: { title: 'Скейтпарк: комбо!', help: ['→ толчок · ← тормоз · Пробел (или ↑) — олли. Держи — прыжок выше', 'В воздухе: ← → сальто · Z кикфлип · X грэб', 'Приземляйся ровно на колёса! Криво, во время кикфлипа или с грэбом — падение', 'Приземлись на перила — будет грайнд. На земле: ↓ — мэнуал', 'Трюки подряд — комбо: очки × число трюков. 90 секунд!'], helpTouch: ['Нажми на экран (или ⤒) — олли. Держи — прыжок выше', 'В воздухе: ↺ ↻ сальто · ✦ кикфлип · ✋ грэб', 'Приземляйся ровно! Криво — падение', 'Перила — грайнд. Трюки подряд — комбо'], ollie: 'Олли', kickflip: 'Кикфлип', grab: 'Грэб', backflip: 'Сальто назад', frontflip: 'Сальто вперёд', air: 'Полёт', grind: 'Грайнд', manual: 'Мэнуал', bail: 'Падение! Комбо потеряно', pick: 'Выбери доску', totalPts: 'Всего очков: {n}', pickKeys: '← → выбор · Пробел — старт', pickTouch: 'Нажми на доску, чтобы начать', unlocked: 'Открыта новая доска!', combo: 'Комбо', bestCombo: 'Лучшее комбо: {n}', go: 'Вперёд!' },
    de: { title: 'Skatepark-Combo!', help: ['→ anschieben · ← bremsen · Leertaste (oder ↑) — Ollie. Halten = höherer Sprung', 'In der Luft: ← → Salto · Z Kickflip · X Grab', 'Lande gerade auf den Rollen! Schief, mitten im Kickflip oder beim Grab = Sturz', 'Lande auf einem Geländer zum Grinden. Am Boden: ↓ = Manual', 'Tricks hintereinander = Combo: Punkte × Anzahl der Tricks. 90 Sekunden!'], helpTouch: ['Tippe auf den Bildschirm (oder ⤒) für den Ollie. Halten = höher', 'In der Luft: ↺ ↻ Salto · ✦ Kickflip · ✋ Grab', 'Lande gerade! Schief = Sturz', 'Geländer = Grind. Tricks hintereinander = Combo'], ollie: 'Ollie', kickflip: 'Kickflip', grab: 'Grab', backflip: 'Rückwärtssalto', frontflip: 'Vorwärtssalto', air: 'Big Air', grind: 'Grind', manual: 'Manual', bail: 'Sturz! Combo weg', pick: 'Wähle ein Board', totalPts: 'Deine Punkte insgesamt: {n}', pickKeys: '← → wählen · Leertaste zum Start', pickTouch: 'Tippe auf ein Board zum Start', unlocked: 'Neues Board freigeschaltet!', combo: 'Combo', bestCombo: 'Beste Combo: {n}', go: 'Los!' },
  };

  GK.register('skate-park', {
    w: W, h: H, bg: '#ffcf7a', accent: '#ff6b4a',
    touch: [['ArrowLeft', '↺'], ['ArrowRight', '↻'], null, ['KeyX', '✋'], ['KeyZ', '✦'], ['Space', '⤒']],
    text: T,

    init(g) {
      const total = g.load ? g.load('total', 0) : 0;
      let board = g.load ? g.load('board', 0) : 0;
      if (!BOARDS[board] || BOARDS[board].need > total) board = 0;
      const c = newCourse((Math.random() * 1e9) | 0);
      ensure(c, 1800);
      g.s = { c, sk: newSkater(160), camX: 0, camY: 0, phase: g.demo ? 'run' : 'pick', left: RUN, combo: [], comboPts: 0, bestCombo: 0, lastTrick: null, board, total, ptrJump: false };
      g.s.sk.y = groundAt(c, 160);
    },

    step(g) {
      const S = g.s;
      if (S.phase === 'pick') {
        if (g.hit('ArrowLeft') || g.hit('KeyA')) { S.board = (S.board + BOARDS.length - 1) % BOARDS.length; g.sfx('click'); }
        if (g.hit('ArrowRight') || g.hit('KeyD')) { S.board = (S.board + 1) % BOARDS.length; g.sfx('click'); }
        if ((g.hit('Space') || g.hit('Enter')) && g.time > 0.2) {
          if (BOARDS[S.board].need <= S.total) { S.phase = 'run'; g.save('board', S.board); g.sfx('start'); g.msg(g.t('go'), 800); }
          else g.sfx('error');
        }
        g.hud([[g.t('score'), 0], [g.t('time'), RUN]]);
        return;
      }
      if (S.phase !== 'run') return;
      S.left -= 1 / 60;
      stepSkater(g);
      const k = S.sk;
      ensure(S.c, k.x + W * 1.5);
      // מנקים מה שנשאר הרחק מאחור
      if (S.c.pts.length > 400) { const cut = seg(S.c, k.x - 900); if (cut > 50) S.c.pts.splice(0, cut); S.c.rails = S.c.rails.filter(r => r.x1 > k.x - 900); S.c.pits = S.c.pits.filter(p => p.x1 > k.x - 900); S.c.deco = S.c.deco.filter(d => d.x > k.x - 1500); }
      S.camX += (k.x - 230 - S.camX) * 0.2;
      const cy = clamp(k.y - 300, -500, 0);
      S.camY += (cy - S.camY) * 0.1;
      if (S.left <= 10 && Math.ceil(S.left) !== Math.ceil(S.left + 1 / 60)) g.sfx('tick');
      if (S.left <= 0) {
        if (k.mode !== 'bail') { if (k.mode === 'rail') bankRail(g); bankCombo(g); }
        S.phase = 'done';
        const before = S.total, after = before + g.score;
        g.save('total', after);
        const opened = BOARDS.filter(b => b.need > before && b.need <= after).length;
        g.end({ score: g.score, text: g.t('bestCombo', { n: S.bestCombo }) + (opened ? ' · ' + g.t('unlocked') : '') });
      }
      const b = g.getBest();
      g.hud([[g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)], [g.t('time'), Math.max(0, Math.ceil(S.left))]]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (S.phase === 'pick') {
        if (type !== 'down') return;
        // הקשה על קרש פתוח: בוחרים ומתחילים. על קרש נעול: רק מראים אותו
        const i = Math.round((p.x - 120) / 112);
        if (i >= 0 && i < BOARDS.length && Math.abs(p.y - 260) < 120) {
          S.board = i;
          if (BOARDS[i].need <= S.total) { S.phase = 'run'; g.save('board', i); g.sfx('start'); g.msg(g.t('go'), 800); } else g.sfx('error');
        }
        return;
      }
      if (type === 'down') { S.ptrJump = true; if (S.sk.mode === 'ground' || S.sk.mode === 'rail') ollie(g); }
      if (type === 'up') S.ptrJump = false;
    },

    // בוט לבדיקות (GK.bot): דוחף, קופץ לפני רמפות, מעקות ובורות, עושה קיקפליפ ותפיסה כשיש זמן באוויר
    bot(g) {
      const S = g.s, k = S.sk, c = S.c;
      if (S.phase === 'pick') { if (g.time > 0.5) { S.board = 0; g.hits.add('Space'); } return; }
      ['ArrowRight', 'ArrowLeft', 'KeyX', 'Space'].forEach(c2 => g.keys.delete(c2));
      if (k.mode === 'ground') {
        if (k.vx < 330) g.keys.add('ArrowRight');
        const ahead = x => groundAt(c, x);
        const lip = ahead(k.x + 18) > k.y + 25 && slopeAt(c, k.x) < -0.2;            // קצה של קיקר
        const pit = c.pits.some(p => p.x0 - k.x > 0 && p.x0 - k.x < 40);
        const rail = c.rails.some(r => r.x0 - k.x > 30 && r.x0 - k.x < 80 && Math.abs(railY(r, r.x0) - k.y) < 70);
        if (lip || pit || rail) { g.hits.add('Space'); g.keys.add('Space'); }
      } else if (k.mode === 'air') {
        if (k.vy < 0) g.keys.add('Space');
        // כמה זמן עד הנחיתה: מסלול קדימה עד שפוגעים בקרקע
        let x = k.x, y = k.y, vy = k.vy, tLand = 0;
        while (tLand < 3) { vy += G / 60; x += k.vx / 60; y += vy / 60; tLand += 1 / 60; if (y >= groundAt(c, x) && !inPit(c, x)) break; }
        if (tLand > 0.62 && k.flipT <= 0 && k.flipN < 1) { g.hits.add('KeyZ'); k.flipN++; }
        else if (tLand > 0.4 && k.flipT <= 0 && !k.grabbed) { g.keys.add('KeyX'); if (tLand < 0.5) k.grabbed = true; }
        const want = Math.atan(slopeAt(c, x)), d = angDiff(k.rot, want);
        if (Math.abs(d) > 0.2) g.keys.add(d > 0 ? 'ArrowLeft' : 'ArrowRight');
      } else if (k.mode === 'rail') { if (k.rail && k.rail.x1 - k.x < 25) g.hits.add('Space'); }
      if (k.mode !== 'air') { k.flipN = 0; k.grabbed = false; }
    },

    draw(g, ctx) {
      const S = g.s, t = g.demo ? performance.now() / 1000 : g.time, k = S.sk;
      drawBack(ctx, S.camX, S.camY, t);
      drawCourse(ctx, S.c, S.camX, S.camY);
      // הגולש
      ctx.save();
      ctx.translate(k.x - S.camX, k.y - S.camY);
      ctx.rotate(k.rot);
      const pose = { crouch: k.mode === 'air' ? (k.vy < 0 ? 0.6 : 0.3) : k.mode === 'rail' ? 0.5 : 0, grab: k.grab, manual: k.manual > 0 && k.mode === 'ground', flip: k.flipT > 0 ? 1 - k.flipT / 0.42 : 0 };
      if (k.mode === 'bail') { ctx.globalAlpha = 0.85; ctx.rotate(0.8); }
      drawSkater(ctx, k, BOARDS[S.board], pose, t);
      ctx.restore();
      // הקומבו
      if (S.combo.length && S.phase === 'run') {
        const names = S.combo.slice(-4).map(x => x.name).join(' + ');
        g.text(ctx, names, W / 2, 58, { size: 20, color: '#fff', stroke: 'rgba(0,0,0,.55)', strokeW: 5, maxW: 740 });
        g.text(ctx, Math.round(S.comboPts) + ' × ' + mult(S), W / 2, 92, { size: 30, color: '#ffd84d', stroke: 'rgba(0,0,0,.55)', strokeW: 6 });
      }
      if (S.phase === 'run' && S.left < 10) g.text(ctx, String(Math.max(0, Math.ceil(S.left))), W - 50, 50, { size: 40, color: '#ff4d4d', stroke: 'rgba(0,0,0,.5)', strokeW: 6 });
      if (S.phase === 'pick' && !g.demo) drawPicker(g, ctx, S, t);
    },

    cover(ctx, w, h, k) {
      ctx.save();
      ctx.scale(w / 800, w / 800);
      ctx.translate(0, -70);
      const c = newCourse(77);
      c.n = 1; c.pts = [[-400, Y0], [140, Y0]]; c.cx = 140;
      curve(c, 140, Y0, 235, Y0 - 62, 6, true); P(c, 235.5, Y0); P(c, 520, Y0);
      c.rails.push({ x0: 560, x1: 860, y0: Y0 - 46, y1: Y0 - 46 }); P(c, 1000, Y0);
      drawBack(ctx, 0, 0, 2);
      drawCourse(ctx, c, 0, 0);
      ctx.save(); ctx.translate(390, 250); ctx.rotate(-0.35); ctx.scale(1.5, 1.5);
      drawSkater(ctx, null, BOARDS[3], { crouch: 0.6, grab: true, flip: 0 }, 1);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(330, 330, 70 + i * 16, Math.PI * 0.9, Math.PI * 1.25); ctx.stroke(); }
      ctx.restore();
    },
  });
})();
