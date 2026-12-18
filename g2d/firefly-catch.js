// ============================================================
//  פנס הגחליליות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  לילה רגוע באחו: מניפים רשת ותופסים גחליליות. כל גחלילית עפה לצנצנת בצבע שלה.
//  ממלאים את כל הצנצנות (והפנס נדלק) לפני שהירח שוקע. דבורות ישנוניות — לא לגעת!
//  20 שלבים: עוד צבעים, עוד דבורות, גחליליות זריזות יותר.
// ============================================================
(function () {
  'use strict';
  const U = GK.U, TAU = Math.PI * 2;
  const LEVELS = 20;
  const W = 800, H = 600, TOP = 44, BOT = 462;
  const HOOP = 34, SWEEP = 4;
  const COLS = [
    { c: '#fff35c', g: 'rgba(255,240,90,', name: 'yellow', f: 784 },
    { c: '#7dff8a', g: 'rgba(120,255,140,', name: 'green', f: 880 },
    { c: '#6fd3ff', g: 'rgba(110,210,255,', name: 'blue', f: 1047 },
    { c: '#ff8fe0', g: 'rgba(255,140,224,', name: 'pink', f: 1175 },
  ];
  const GOLD = { c: '#ffd23f', g: 'rgba(255,200,60,', f: 1319 };

  function levelCfg(n) {
    const colors = n <= 3 ? 2 : n <= 9 ? 3 : 4;
    const need = Math.min(8, 3 + Math.floor(n / 3));
    const total = colors * need;
    return {
      n, colors, need, total,
      time: Math.round(14 + total * (2.6 - n * 0.03)),
      bees: n < 3 ? 0 : Math.min(4, 1 + Math.floor((n - 3) / 4)),
      beeSp: 0.9 + n * 0.04,
      speed: 0.75 + n * 0.045,
      maxFlies: 6 + colors * 2,
    };
  }

  // ----- רקע קבוע (נבנה פעם אחת) -----
  const R0 = U.seeded(4242);
  const STARS = Array.from({ length: 90 }, () => ({ x: R0() * W, y: R0() * 330, r: 0.6 + R0() * 1.6, p: R0() * TAU }));
  const GRASS = Array.from({ length: 120 }, (_, i) => ({ x: i * 6.8 + R0() * 6, h: 18 + R0() * 34, p: R0() * TAU, c: R0() < 0.5 ? '#123a24' : '#0f2f1d' }));
  const FLOWERS = Array.from({ length: 14 }, () => ({ x: 20 + R0() * 760, y: 470 + R0() * 22, c: ['#b98cff', '#ff9ad5', '#ffffff'][Math.floor(R0() * 3)] }));

  const jarX = (S, i) => 70 + (i + 0.5) * (560 / S.cfg.colors);
  const JAR_Y = 528, LANT = { x: 715, y: 505 };

  function spawnFly(g, gold) {
    const S = g.s, cfg = S.cfg;
    // צבעים שעוד צריך מקבלים עדיפות, אבל לפעמים מגיעה גם גחלילית של צנצנת מלאה
    const needed = [];
    for (let i = 0; i < cfg.colors; i++) if (S.jars[i] < cfg.need) needed.push(i);
    let ci = needed.length && Math.random() < 0.82 ? needed[Math.floor(Math.random() * needed.length)] : Math.floor(Math.random() * cfg.colors);
    const side = Math.random() < 0.5 ? -1 : 1;
    const f = {
      x: side < 0 ? -20 : W + 20, y: TOP + 30 + Math.random() * (BOT - TOP - 80),
      vx: side < 0 ? 1 : -1, vy: 0, ci: gold ? -1 : ci, gold: !!gold,
      ph: Math.random() * TAU, blink: Math.random() * TAU, wob: 0.6 + Math.random() * 0.8, sp: cfg.speed * (0.8 + Math.random() * 0.45) * (gold ? 1.5 : 1),
      tx: 120 + Math.random() * 560, ty: TOP + 40 + Math.random() * (BOT - TOP - 90), retarget: 120 + Math.random() * 160, st: 'fly', t: 0,
      dart: 0, shy: gold ? 0.5 : Math.min(0.32, 0.06 + cfg.n * 0.014),
    };
    S.flies.push(f);
  }
  function spawnBee(g) {
    const S = g.s;
    S.bees.push({ x: Math.random() < 0.5 ? 120 : 680, y: TOP + 60 + Math.random() * 280, vx: 0, vy: 0, tx: 400, ty: 250, ph: Math.random() * TAU, retarget: 0, bonk: 0, face: 1 });
  }

  // ----- תפיסה -----
  function catchFly(g, f) {
    const S = g.s, cfg = S.cfg;
    f.st = 'jar'; f.t = 0; f.sx = f.x; f.sy = f.y;
    const col = f.gold ? GOLD : COLS[f.ci];
    g.tone({ f: col.f, f2: col.f * 1.5, dur: 0.18, type: 'sine', vol: 0.14 });
    g.tone({ f: col.f * 2, dur: 0.22, type: 'triangle', vol: 0.05, delay: 0.06 });
    g.burst(f.x, f.y, { n: 12, color: [col.c, '#ffffff'], speed: 2.2, life: 26, gravity: -0.02, size: 3 });
    S.combo = S.comboT > 0 ? S.combo + 1 : 1; S.comboT = 70;
    if (f.gold) { f.target = -2; g.float(f.x, f.y - 18, '★', { color: '#ffd23f', size: 28 }); return; }
    if (S.jars[f.ci] + S.coming[f.ci] >= cfg.need) { f.st = 'free'; f.t = 0; g.float(f.x, f.y - 16, '♪', { color: col.c, size: 20 }); return; }
    S.coming[f.ci]++;
    f.target = f.ci;
    if (S.combo >= 3) g.float(f.x, f.y - 22, '×' + S.combo, { color: '#fff', size: 20 });
  }
  function landInJar(g, f) {
    const S = g.s, cfg = S.cfg;
    if (f.target === -2) {
      // גחלילית זהב: אחת לכל צנצנת שעוד לא מלאה
      for (let i = 0; i < cfg.colors; i++) if (S.jars[i] < cfg.need) { S.jars[i]++; S.pulse[i] = 1; }
      g.sfx('power'); g.flash('#ffe9a0', 0.18);
      g.burst(LANT.x, LANT.y - 30, { n: 30, color: ['#ffd23f', '#fff6c0'], speed: 3.5, life: 40, gravity: -0.03 });
    } else {
      S.coming[f.target]--;
      S.jars[f.target] = Math.min(cfg.need, S.jars[f.target] + 1);
      S.pulse[f.target] = 1;
      g.score++;
      if (S.jars[f.target] === cfg.need) {
        const x = jarX(S, f.target);
        [0, 1, 2].forEach(k => g.tone({ f: COLS[f.target].f * [1, 1.25, 1.5][k], dur: 0.2, type: 'triangle', vol: 0.1, delay: k * 0.08 }));
        g.burst(x, JAR_Y - 20, { n: 26, color: [COLS[f.target].c, '#ffffff'], speed: 3, life: 40, gravity: -0.04 });
        g.float(x, JAR_Y - 70, '✓', { color: COLS[f.target].c, size: 30 });
      } else g.tone({ f: COLS[f.target].f * 0.5, dur: 0.08, type: 'sine', vol: 0.08 });
    }
    f.dead = true;
    checkDone(g);
  }
  function checkDone(g) {
    const S = g.s, cfg = S.cfg;
    if (S.done || g.demo) return;
    for (let i = 0; i < cfg.colors; i++) if (S.jars[i] < cfg.need) return;
    S.done = true;
    const left = 1 - S.time / cfg.time;
    const stars = left > 0.38 ? 3 : left > 0.18 ? 2 : 1;
    g.sfx('win'); g.flash('#fff6c0', 0.3);
    g.burst(LANT.x, LANT.y - 40, { n: 60, color: ['#fff35c', '#7dff8a', '#6fd3ff', '#ff8fe0', '#ffffff'], speed: 5, life: 60, gravity: -0.02 });
    g.after(1.4, () => g.completeLevel(stars, { text: g.t('result', { n: Math.round(left * 100) }) }));
  }
  function beeBonk(g, b) {
    const S = g.s;
    if (S.dizzy > 0) return;
    S.dizzy = 75; b.bonk = 40;
    const a = Math.atan2(b.y - S.ny, b.x - S.nx);
    b.vx = Math.cos(a) * 6; b.vy = Math.sin(a) * 6;
    g.noise({ f: 300, f2: 160, dur: 0.35, vol: 0.12, filter: 'bandpass', q: 6 });
    g.sfx('bounce', { p: 0.8 }); g.shake(5);
    g.float(b.x, b.y - 20, g.t('bzz'), { color: '#ffd23f', size: 22 });
    // גחלילית אחת בורחת מהצנצנת המלאה ביותר
    let best = -1;
    for (let i = 0; i < S.cfg.colors; i++) if (S.jars[i] > 0 && (best < 0 || S.jars[i] > S.jars[best])) best = i;
    if (best >= 0) {
      S.jars[best]--; g.score = Math.max(0, g.score - 1);
      const x = jarX(S, best);
      S.flies.push({ x, y: JAR_Y - 30, vx: 0, vy: -2, ci: best, gold: false, ph: 0, blink: 0, wob: 1, sp: S.cfg.speed, tx: x + (Math.random() - 0.5) * 200, ty: 200, retarget: 100, st: 'fly', t: 0 });
      g.tone({ f: COLS[best].f, f2: COLS[best].f * 0.6, dur: 0.3, type: 'sine', vol: 0.1 });
    }
  }

  // ----- עדכון -----
  function stepWorld(g, S, live) {
    const cfg = S.cfg;
    S.t += 1 / 60;
    // הרשת רודפת אחרי היעד (עכבר, אצבע או מקשים)
    if (live) {
      const ax = g.axis();
      if (ax.x || ax.y) { S.kb = true; S.tx = U.clamp(S.tx + ax.x * 8.5, 20, W - 20); S.ty = U.clamp(S.ty + ax.y * 8.5, TOP, BOT + 20); }
    }
    const k = S.dizzy > 0 ? 0.08 : 0.32;
    const ox = S.nx, oy = S.ny;
    S.nx += (S.tx - S.nx) * k; S.ny += (S.ty - S.ny) * k;
    S.nvx = S.nx - ox; S.nvy = S.ny - oy;
    const sp = Math.hypot(S.nvx, S.nvy);
    S.speed = S.speed * 0.7 + sp * 0.3;
    S.swing = U.clamp(S.swing * 0.85 + S.nvx * 0.02, -0.6, 0.6);
    if (S.dizzy > 0) S.dizzy--;
    if (S.comboT > 0) S.comboT--;
    for (let i = 0; i < S.pulse.length; i++) if (S.pulse[i] > 0) S.pulse[i] = Math.max(0, S.pulse[i] - 0.04);
    // גחליליות
    for (const f of S.flies) {
      f.t++;
      f.blink += 0.05 + f.wob * 0.02;
      if (f.st === 'fly') {
        if (--f.retarget <= 0) { f.tx = 60 + Math.random() * 680; f.ty = TOP + 30 + Math.random() * (BOT - TOP - 70); f.retarget = 140 + Math.random() * 200; }
        let ax = (f.tx - f.x) * 0.002, ay = (f.ty - f.y) * 0.002;
        ax += Math.cos(f.t * 0.05 * f.wob + f.ph) * 0.04; ay += Math.sin(f.t * 0.07 * f.wob + f.ph) * 0.05;
        // ביישניות: רשת איטית וקרובה מבריחה אותן
        const dx = f.x - S.nx, dy = f.y - S.ny, d = Math.hypot(dx, dy);
        if (live && d < 110 && d > 1) {
          const push = (S.speed < SWEEP ? 0.16 : 0.06) * (1 - d / 110); ax += dx / d * push; ay += dy / d * push;
          // רשת שמתקרבת מהר: הגחלילית מזנקת הצידה (צריך לנופף בתזמון)
          const toward = -(S.nvx * dx + S.nvy * dy) / d;
          if (toward > 3 && d < 80 && f.dart <= 0) { f.dart = 50; if (Math.random() < f.shy) { const s2 = Math.random() < 0.5 ? 1 : -1; f.vx += -dy / d * s2 * 3.2; f.vy += dx / d * s2 * 3.2; f.dashing = 22; } }
        }
        if (f.dart > 0) f.dart--;
        if (f.dashing > 0) f.dashing--;
        for (const b of S.bees) { const bx = f.x - b.x, by = f.y - b.y, bd = Math.hypot(bx, by); if (bd < 60 && bd > 1) { ax += bx / bd * 0.05; ay += by / bd * 0.05; } }
        f.vx = (f.vx + ax) * 0.97; f.vy = (f.vy + ay) * 0.97;
        const v = Math.hypot(f.vx, f.vy), mv = f.sp * (f.dashing > 0 ? 3.4 : 1.6);
        if (v > mv) { f.vx *= mv / v; f.vy *= mv / v; }
        f.x += f.vx; f.y += f.vy;
        if (f.y < TOP) f.vy += 0.1; if (f.y > BOT) f.vy -= 0.12;
        if (f.t > 60 && (f.x < 10 || f.x > W - 10)) f.vx += f.x < 10 ? 0.12 : -0.12;
        if (live && !S.done && S.dizzy <= 0 && d < HOOP + 5 && S.speed > SWEEP) catchFly(g, f);
        if (f.gold && f.t > 60 * 9) { f.st = 'free'; f.t = 0; }
      } else if (f.st === 'jar') {
        const tx = f.target === -2 ? LANT.x : jarX(S, f.target), ty = f.target === -2 ? LANT.y - 40 : JAR_Y - 10;
        const u = Math.min(1, f.t / 40), e = U.ease.inOut(u);
        f.x = U.lerp(f.sx, tx, e); f.y = U.lerp(f.sy, ty, e) - Math.sin(u * Math.PI) * 60;
        if (u >= 1) landInJar(g, f);
      } else if (f.st === 'free') {
        f.vy -= 0.06; f.vx += Math.sin(f.t * 0.1) * 0.08; f.x += f.vx; f.y += f.vy;
        if (f.y < -30) f.dead = true;
      }
    }
    S.flies = S.flies.filter(f => !f.dead && f.x > -60 && f.x < W + 60);
    // דבורות: מסתובבות לאט, נמשכות קצת אל הרשת
    for (const b of S.bees) {
      b.ph += 0.2;
      if (b.bonk > 0) { b.bonk--; b.x += b.vx; b.y += b.vy; b.vx *= 0.92; b.vy *= 0.92; continue; }
      if (--b.retarget <= 0) { b.retarget = 90 + Math.random() * 120; const r = Math.random() < 0.45; b.tx = r ? S.nx : 80 + Math.random() * 640; b.ty = r ? S.ny : TOP + 40 + Math.random() * (BOT - TOP - 80); }
      const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1, sp = cfg.beeSp;
      b.vx += (dx / d * sp - b.vx) * 0.04; b.vy += (dy / d * sp - b.vy) * 0.04;
      b.x += b.vx; b.y += b.vy + Math.sin(b.ph * 0.5) * 0.6;
      if (Math.abs(b.vx) > 0.15) b.face = b.vx > 0 ? 1 : -1;
      b.x = U.clamp(b.x, 20, W - 20); b.y = U.clamp(b.y, TOP, BOT);
      if (live && !S.done && Math.hypot(b.x - S.nx, b.y - S.ny) < HOOP * 0.8 + 12) beeBonk(g, b);
    }
    // גחליליות חדשות
    if (--S.spawnT <= 0) {
      S.spawnT = 30 + Math.random() * 40;
      const alive = S.flies.filter(f => f.st === 'fly').length;
      if (alive < cfg.maxFlies) spawnFly(g, live && S.t > 12 && Math.random() < 0.05 && !S.flies.some(f => f.gold));
    }
    // צרצרים
    if (--S.cricket <= 0) { S.cricket = 140 + Math.random() * 240; for (let i = 0; i < 3; i++) g.tone({ f: 4200 + Math.random() * 300, dur: 0.03, vol: 0.025, delay: i * 0.07 }); }
  }

  // ----- ציור -----
  function drawSky(ctx, S, p, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#070b24'); gr.addColorStop(0.55, '#16234f'); gr.addColorStop(1, '#2b3a6b');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    for (const s of STARS) { ctx.globalAlpha = 0.45 + Math.sin(t * 1.6 + s.p) * 0.35; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    // הירח: עולה משמאל ושוקע מימין
    const mx = 70 + p * 660, my = 380 - Math.sin(p * Math.PI) * 300;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
    mg.addColorStop(0, 'rgba(255,250,220,.35)'); mg.addColorStop(1, 'rgba(255,250,220,0)');
    ctx.fillStyle = mg; ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = '#fff8dc'; ctx.beginPath(); ctx.arc(mx, my, 34, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(200,190,150,.45)';
    for (const [cx, cy, r] of [[-10, -8, 8], [12, 6, 6], [-4, 14, 4], [14, -14, 3.5]]) { ctx.beginPath(); ctx.arc(mx + cx, my + cy, r, 0, TAU); ctx.fill(); }
    // גבעות ועצים
    ctx.fillStyle = '#18264a';
    ctx.beginPath(); ctx.moveTo(0, 330); ctx.quadraticCurveTo(160, 250, 330, 320); ctx.quadraticCurveTo(520, 270, 640, 310); ctx.quadraticCurveTo(740, 280, 800, 300); ctx.lineTo(800, H); ctx.lineTo(0, H); ctx.fill();
    ctx.fillStyle = '#12203d';
    for (const [x, y, s] of [[90, 330, 1], [150, 345, 0.7], [600, 320, 1.1], [680, 335, 0.8]]) {
      ctx.fillRect(x - 4 * s, y - 10, 8 * s, 50);
      ctx.beginPath(); ctx.arc(x, y - 30 * s, 34 * s, 0, TAU); ctx.arc(x - 22 * s, y - 14 * s, 24 * s, 0, TAU); ctx.arc(x + 22 * s, y - 12 * s, 26 * s, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#0f2a2a';
    ctx.beginPath(); ctx.moveTo(0, 380); ctx.quadraticCurveTo(250, 340, 470, 385); ctx.quadraticCurveTo(650, 360, 800, 380); ctx.lineTo(800, H); ctx.lineTo(0, H); ctx.fill();
  }
  function drawGrass(ctx, t) {
    const gg = ctx.createLinearGradient(0, 440, 0, H);
    gg.addColorStop(0, '#163d27'); gg.addColorStop(1, '#0b2014');
    ctx.fillStyle = gg; ctx.fillRect(0, 470, W, H - 470);
    ctx.lineCap = 'round';
    for (const b of GRASS) {
      const sw = Math.sin(t * 1.2 + b.p) * 5;
      ctx.strokeStyle = b.c; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.x, 482); ctx.quadraticCurveTo(b.x + sw * 0.5, 482 - b.h * 0.6, b.x + sw, 482 - b.h); ctx.stroke();
    }
    for (const f of FLOWERS) { ctx.fillStyle = f.c; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function glowDot(ctx, x, y, col, a, r) {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
    gr.addColorStop(0, col.g + (0.75 * a) + ')'); gr.addColorStop(0.35, col.g + (0.25 * a) + ')'); gr.addColorStop(1, col.g + '0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
    ctx.fillStyle = col.c; ctx.globalAlpha = 0.5 + a * 0.5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  function drawFly(ctx, f, t) {
    const col = f.gold ? GOLD : COLS[f.ci], a = 0.55 + Math.sin(f.blink) * 0.45;
    // גוף קטן וכנפיים מנצנצות
    ctx.save(); ctx.translate(f.x, f.y);
    const wing = Math.sin(t * 40 + f.ph) * 0.6;
    ctx.fillStyle = 'rgba(220,230,255,.35)';
    ctx.beginPath(); ctx.ellipse(-3, -4, 5, 2.5, -0.6 + wing, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3, -4, 5, 2.5, 0.6 - wing, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a2a3a'; ctx.beginPath(); ctx.ellipse(0, -2, 2.6, 3.4, 0, 0, TAU); ctx.fill();
    ctx.restore();
    glowDot(ctx, f.x, f.y + 2.5, col, a, f.gold ? 6 : 5);
    if (f.gold) { ctx.strokeStyle = 'rgba(255,230,120,' + (0.4 + a * 0.4) + ')'; ctx.lineWidth = 1.5; for (let k = 0; k < 4; k++) { const an = t * 2 + k * TAU / 4; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(an) * 10, f.y + Math.sin(an) * 10); ctx.lineTo(f.x + Math.cos(an) * 15, f.y + Math.sin(an) * 15); ctx.stroke(); } }
  }
  function drawBee(ctx, b, t) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.face, 1);
    if (b.bonk > 0) ctx.rotate(Math.sin(b.bonk * 0.6) * 0.4);
    const wing = Math.sin(t * 50) * 0.5;
    ctx.fillStyle = 'rgba(230,240,255,.7)';
    ctx.beginPath(); ctx.ellipse(-3, -11, 7, 4, -0.5 + wing, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4, -11, 7, 4, 0.5 - wing, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = '#2b2118'; ctx.fillRect(-6, -10, 4, 20); ctx.fillRect(1, -10, 4, 20); ctx.restore();
    ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-18, -2); ctx.lineTo(-13, 3); ctx.fill();
    // פנים ישנוניות
    ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(11, -2, 6.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 1.5; ctx.beginPath();
    if (b.bonk > 0) { ctx.moveTo(10, -5); ctx.lineTo(14, -1); ctx.moveTo(14, -5); ctx.lineTo(10, -1); }
    else { ctx.arc(12.5, -3, 2, 0.1, Math.PI - 0.1); }
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -8); ctx.quadraticCurveTo(12, -15, 15, -15); ctx.stroke();
    ctx.restore();
  }
  function drawJar(g, ctx, S, i, t) {
    const x = jarX(S, i), y = JAR_Y, col = COLS[i], n = S.jars[i], need = S.cfg.need, full = n >= need;
    const p = S.pulse[i] || 0, sc = 1 + p * 0.12;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    const fill = n / need;
    // אור מבפנים
    if (n > 0) { const gr = ctx.createRadialGradient(0, -6, 2, 0, -6, 50 + fill * 30); gr.addColorStop(0, col.g + (0.25 + fill * 0.35) + ')'); gr.addColorStop(1, col.g + '0)'); ctx.fillStyle = gr; ctx.fillRect(-80, -86, 160, 160); }
    U.rr(ctx, -26, -38, 52, 64, 14);
    ctx.fillStyle = 'rgba(200,230,255,.12)'; ctx.fill();
    ctx.strokeStyle = 'rgba(220,240,255,.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    // גחליליות בתוך הצנצנת
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + t * 0.8, rr = 6 + (k % 3) * 5;
      const fx = Math.cos(a) * rr * 0.9, fy = -6 + Math.sin(a * 1.3) * rr;
      ctx.fillStyle = col.c; ctx.globalAlpha = 0.6 + Math.sin(t * 3 + k) * 0.4; ctx.beginPath(); ctx.arc(fx, fy, 2.8, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-20, -32, 5, 40);
    // מכסה בצבע הצנצנת
    U.rr(ctx, -22, -46, 44, 10, 4); ctx.fillStyle = col.c; ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(-22, -39, 44, 3);
    ctx.restore();
    g.text(ctx, full ? '✓' : n + '/' + need, x, y + 44, { size: 16, color: full ? col.c : '#e8eefc', dir: 'ltr', stroke: 'rgba(0,0,0,.5)', strokeW: 3 });
  }
  function drawLantern(ctx, S, t) {
    const cfg = S.cfg;
    let got = 0; for (let i = 0; i < cfg.colors; i++) got += S.jars[i];
    const f = cfg.total ? got / cfg.total : 0, x = LANT.x, y = LANT.y;
    // עמוד
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x + 34, y - 130, 6, 220);
    ctx.fillRect(x - 2, y - 130, 42, 5);
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 125); ctx.lineTo(x, y - 62); ctx.stroke();
    if (f > 0) { const gr = ctx.createRadialGradient(x, y - 30, 4, x, y - 30, 60 + f * 110); gr.addColorStop(0, 'rgba(255,230,140,' + (0.25 + f * 0.45) + ')'); gr.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = gr; ctx.fillRect(x - 180, y - 210, 360, 360); }
    ctx.fillStyle = '#4a3420'; U.rr(ctx, x - 22, y - 64, 44, 10, 4); ctx.fill();
    U.rr(ctx, x - 20, y - 56, 40, 56, 8);
    const lg = ctx.createLinearGradient(0, y - 56, 0, y);
    lg.addColorStop(0, 'rgba(255,240,180,' + (0.15 + f * 0.75) + ')'); lg.addColorStop(1, 'rgba(255,190,80,' + (0.12 + f * 0.7) + ')');
    ctx.fillStyle = lg; ctx.fill();
    ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 56); ctx.lineTo(x, y); ctx.stroke();
    // מד מילוי לצד הפנס
    U.rr(ctx, x - 34, y - 56, 7, 56, 3); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
    U.rr(ctx, x - 34, y - 56 * f, 7, 56 * f, 3); ctx.fillStyle = '#ffd86b'; ctx.fill();
    ctx.fillStyle = '#4a3420'; U.rr(ctx, x - 22, y, 44, 9, 4); ctx.fill();
  }
  function drawNet(ctx, S, t) {
    const x = S.nx, y = S.ny, sw = S.swing;
    // מקל מהפינה התחתונה
    ctx.save();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const hx = x + 22 + sw * 30, hy = y + HOOP + 4;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(x + 140 + sw * 60, H + 40); ctx.stroke();
    ctx.translate(x, y); ctx.rotate(sw * 0.5);
    // שק הרשת שמתנופף
    ctx.fillStyle = 'rgba(230,240,255,.14)'; ctx.strokeStyle = 'rgba(230,240,255,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-HOOP, 0); ctx.quadraticCurveTo(-HOOP * 0.6 - sw * 40, HOOP * 1.7, sw * -30, HOOP * 1.9); ctx.quadraticCurveTo(HOOP * 0.6 - sw * 40, HOOP * 1.7, HOOP, 0); ctx.fill(); ctx.stroke();
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * HOOP * 0.4, 2); ctx.quadraticCurveTo(k * HOOP * 0.25 - sw * 30, HOOP, sw * -30, HOOP * 1.85); ctx.stroke(); }
    ctx.strokeStyle = S.dizzy > 0 ? '#ff9a9a' : '#f4f1e6'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, HOOP, HOOP * 0.42, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    if (S.dizzy > 0) for (let k = 0; k < 3; k++) { const a = t * 6 + k * TAU / 3; ctx.fillStyle = '#ffe066'; ctx.font = '16px Arial'; ctx.fillText('★', x + Math.cos(a) * 30 - 6, y - 26 + Math.sin(a) * 8); }
    if (S.speed > SWEEP) { ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - S.nvx * 4, y - S.nvy * 4); ctx.stroke(); }
  }
  function drawWorld(g, ctx, S, t, opt) {
    const p = U.clamp(S.time / S.cfg.time, 0, 1);
    drawSky(ctx, S, p, t);
    drawGrass(ctx, t);
    // מדף הצנצנות
    ctx.fillStyle = '#5a3a1e'; U.rr(ctx, 40, JAR_Y + 26, 600, 12, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(44, JAR_Y + 27, 592, 2);
    for (let i = 0; i < S.cfg.colors; i++) drawJar(g, ctx, S, i, t);
    drawLantern(ctx, S, t);
    for (const b of S.bees) drawBee(ctx, b, t);
    for (const f of S.flies) drawFly(ctx, f, t);
    if (!opt || !opt.noNet) drawNet(ctx, S, t);
  }

  function makeState(n, demo) {
    const cfg = levelCfg(n);
    return { cfg, jars: new Array(cfg.colors).fill(0), coming: new Array(cfg.colors).fill(0), pulse: new Array(cfg.colors).fill(0), flies: [], bees: [],
      nx: 400, ny: 300, tx: 400, ty: 300, nvx: 0, nvy: 0, speed: 0, swing: 0, dizzy: 0, t: 0, time: 0, spawnT: 0, cricket: 100, combo: 0, comboT: 0, done: false, kb: false, botT: 0, demo };
  }

  // ----- בוט לבדיקות: רודף אחרי הגחלילית הנחוצה הקרובה ומתרחק מדבורות -----
  function botStep(g) {
    const S = g.s;
    if (S.done) return;
    let best = null, bd = 1e9;
    for (const f of S.flies) {
      if (f.st !== 'fly' || f.x < 10 || f.x > W - 10) continue;
      const needed = f.gold || S.jars[f.ci] + S.coming[f.ci] < S.cfg.need;
      const d = Math.hypot(f.x - S.nx, f.y - S.ny) + (needed ? 0 : 600);
      if (d < bd) { bd = d; best = f; }
    }
    let tx = S.tx, ty = S.ty;
    if (best) { tx = best.x + (best.x - S.nx) * 0.6; ty = best.y + (best.y - S.ny) * 0.6; }
    for (const b of S.bees) { const d = Math.hypot(b.x - S.nx, b.y - S.ny); if (d < 95) { tx = S.nx + (S.nx - b.x) * 2; ty = S.ny + (S.ny - b.y) * 2; } }
    S.tx = U.clamp(tx, 20, W - 20); S.ty = U.clamp(ty, TOP, BOT);
  }

  const T = {
    he: { title: 'פנס הגחליליות', help: ['לילה באחו! הנף את הרשת כדי לתפוס גחליליות', 'כל גחלילית עפה לצנצנת בצבע שלה — מלא את כולן', 'צריך לנופף מהר: גחליליות בורחות מרשת איטית', 'אל תיגע בדבורות! מלא הכול לפני שהירח שוקע · מקשים: חיצים'], helpTouch: ['לילה באחו! הנף את הרשת כדי לתפוס גחליליות', 'כל גחלילית עפה לצנצנת בצבע שלה — מלא את כולן', 'גרור את האצבע מהר: גחליליות בורחות מרשת איטית', 'אל תיגע בדבורות! מלא הכול לפני שהירח שוקע'], bzz: 'בזזז!', moonSet: 'הירח שקע...', result: 'נשאר {n}% מהלילה', caught: 'גחליליות', hint: 'נופף מהר!' },
    en: { title: 'Firefly Lantern', help: ['A night in the meadow! Swing the net to catch fireflies', 'Each firefly flies to the jar of its colour — fill them all', 'Swing fast: fireflies dodge a slow net', "Don't touch the bees! Fill everything before the moon sets · Keys: arrows"], helpTouch: ['A night in the meadow! Swing the net to catch fireflies', 'Each firefly flies to the jar of its colour — fill them all', 'Drag your finger fast: fireflies dodge a slow net', "Don't touch the bees! Fill everything before the moon sets"], bzz: 'Bzzz!', moonSet: 'The moon has set...', result: '{n}% of the night left', caught: 'Fireflies', hint: 'Swing fast!' },
    ar: { title: 'فانوس اليراعات', help: ['ليلة في المرج! لوّح بالشبكة لتصطاد اليراعات', 'كل يراعة تطير إلى البرطمان بلونها — املأها كلها', 'لوّح بسرعة: اليراعات تهرب من الشبكة البطيئة', 'لا تلمس النحل! املأ كل شيء قبل غروب القمر · المفاتيح: الأسهم'], helpTouch: ['ليلة في المرج! لوّح بالشبكة لتصطاد اليراعات', 'كل يراعة تطير إلى البرطمان بلونها — املأها كلها', 'اسحب إصبعك بسرعة: اليراعات تهرب من الشبكة البطيئة', 'لا تلمس النحل! املأ كل شيء قبل غروب القمر'], bzz: 'بززز!', moonSet: 'غاب القمر...', result: 'بقي {n}% من الليل', caught: 'يراعات', hint: 'لوّح بسرعة!' },
    es: { title: 'Farol de Luciérnagas', help: ['¡Una noche en el prado! Mueve la red para atrapar luciérnagas', 'Cada luciérnaga vuela al frasco de su color — llénalos todos', 'Muévela rápido: esquivan una red lenta', '¡No toques las abejas! Llena todo antes de que se ponga la luna · Teclas: flechas'], helpTouch: ['¡Una noche en el prado! Mueve la red para atrapar luciérnagas', 'Cada luciérnaga vuela al frasco de su color — llénalos todos', 'Arrastra el dedo rápido: esquivan una red lenta', '¡No toques las abejas! Llena todo antes de que se ponga la luna'], bzz: '¡Bzzz!', moonSet: 'La luna se puso...', result: 'Queda {n}% de la noche', caught: 'Luciérnagas', hint: '¡Muévela rápido!' },
    fr: { title: 'La Lanterne des Lucioles', help: ['Une nuit dans la prairie ! Balance le filet pour attraper des lucioles', 'Chaque luciole vole vers le bocal de sa couleur — remplis-les tous', 'Balance vite : elles esquivent un filet lent', "Ne touche pas les abeilles ! Remplis tout avant que la lune se couche · Touches : flèches"], helpTouch: ['Une nuit dans la prairie ! Balance le filet pour attraper des lucioles', 'Chaque luciole vole vers le bocal de sa couleur — remplis-les tous', 'Glisse le doigt vite : elles esquivent un filet lent', 'Ne touche pas les abeilles ! Remplis tout avant que la lune se couche'], bzz: 'Bzzz !', moonSet: 'La lune s\'est couchée...', result: 'Il reste {n}% de la nuit', caught: 'Lucioles', hint: 'Balance vite !' },
    pt: { title: 'Lanterna de Vaga-lumes', help: ['Uma noite no campo! Balance a rede para pegar vaga-lumes', 'Cada vaga-lume voa para o pote da sua cor — encha todos', 'Balance rápido: eles fogem de uma rede lenta', 'Não toque nas abelhas! Encha tudo antes de a lua se pôr · Teclas: setas'], helpTouch: ['Uma noite no campo! Balance a rede para pegar vaga-lumes', 'Cada vaga-lume voa para o pote da sua cor — encha todos', 'Arraste o dedo rápido: eles fogem de uma rede lenta', 'Não toque nas abelhas! Encha tudo antes de a lua se pôr'], bzz: 'Bzzz!', moonSet: 'A lua se pôs...', result: 'Restou {n}% da noite', caught: 'Vaga-lumes', hint: 'Balance rápido!' },
    ru: { title: 'Фонарь светлячков', help: ['Ночь на лугу! Взмахивай сачком и лови светлячков', 'Каждый светлячок летит в банку своего цвета — наполни все', 'Маши быстро: от медленного сачка они уворачиваются', 'Не задевай пчёл! Успей до захода луны · Клавиши: стрелки'], helpTouch: ['Ночь на лугу! Взмахивай сачком и лови светлячков', 'Каждый светлячок летит в банку своего цвета — наполни все', 'Веди пальцем быстро: от медленного сачка они уворачиваются', 'Не задевай пчёл! Успей до захода луны'], bzz: 'Ж-ж-ж!', moonSet: 'Луна зашла...', result: 'Осталось {n}% ночи', caught: 'Светлячки', hint: 'Маши быстрее!' },
    de: { title: 'Glühwürmchen-Laterne', help: ['Eine Nacht auf der Wiese! Schwing das Netz und fang Glühwürmchen', 'Jedes fliegt ins Glas seiner Farbe — füll alle Gläser', 'Schwing schnell: einem langsamen Netz weichen sie aus', 'Berühr keine Bienen! Füll alles, bevor der Mond untergeht · Tasten: Pfeile'], helpTouch: ['Eine Nacht auf der Wiese! Schwing das Netz und fang Glühwürmchen', 'Jedes fliegt ins Glas seiner Farbe — füll alle Gläser', 'Wisch schnell mit dem Finger: einem langsamen Netz weichen sie aus', 'Berühr keine Bienen! Füll alles, bevor der Mond untergeht'], bzz: 'Bzzz!', moonSet: 'Der Mond ist untergegangen...', result: 'Noch {n}% der Nacht übrig', caught: 'Glühwürmchen', hint: 'Schnell schwingen!' },
  };

  GK.register('firefly-catch', {
    w: W, h: H,
    bg: '#0d1533', accent: '#fff35c',
    levels: LEVELS,
    text: T,

    init(g) {
      g.s = makeState(g.demo ? 8 : g.level, g.demo);
      const S = g.s;
      for (let i = 0; i < S.cfg.bees; i++) spawnBee(g);
      for (let i = 0; i < Math.min(5, S.cfg.maxFlies); i++) { spawnFly(g, false); const f = S.flies[S.flies.length - 1]; f.x = 100 + Math.random() * 600; f.t = 60; }
      if (g.demo) { S.jars = S.jars.map((_, i) => Math.min(S.cfg.need, 2 + i)); S.time = S.cfg.time * 0.35; }
      S.lastHint = 0;
    },
    step(g) {
      const S = g.s;
      if (!S.done) S.time += 1 / 60;
      stepWorld(g, S, true);
      if (!S.done && S.time >= S.cfg.time) {
        S.done = true;
        g.end({ result: 'lose', score: null, title: g.t('moonSet'), text: g.t('caught') + ': ' + g.score + '/' + S.cfg.total });
      }
      // רמז כשהרשת עומדת ליד גחלילית
      if (g.level <= 2 && !S.done && S.t - S.lastHint > 8 && S.speed < 1 && S.flies.some(f => f.st === 'fly' && Math.hypot(f.x - S.nx, f.y - S.ny) < 80)) { S.lastHint = S.t; g.msg(g.t('hint'), 1100); }
      let got = 0; for (const j of S.jars) got += j;
      g.hud([[g.t('level'), g.level + '/' + LEVELS], [g.t('caught'), got + '/' + S.cfg.total, '#fff35c']]);
    },
    idle(g) {
      const S = g.s;
      if (!S) return;
      S.time = (S.time + 1 / 60 * 0.3) % S.cfg.time;
      S.tx = 400 + Math.cos(S.t * 0.7) * 220; S.ty = 250 + Math.sin(S.t * 1.3) * 110;
      stepWorld(g, S, false);
    },
    bot: botStep,

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'down' || (type === 'move' && (p.kind === 'mouse' || p.down))) { S.tx = U.clamp(p.x, 20, W - 20); S.ty = U.clamp(p.y, TOP - 10, BOT + 30); S.kb = false; }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawWorld(g, ctx, S, S.t, { noNet: g.demo });
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, h / 450); ctx.translate(0, -100);
      const S = makeState(12, true);
      S.jars = [5, 3, 6, 2]; S.time = S.cfg.time * 0.42; S.t = 3.3;
      const R = U.seeded(99);
      for (let i = 0; i < 22; i++) S.flies.push({ x: 40 + R() * 720, y: 130 + R() * 330, ci: i % 4, gold: i === 7, ph: R() * 6, blink: R() * 6, st: 'fly', t: 0 });
      S.bees.push({ x: 540, y: 220, face: -1, bonk: 0 });
      S.nx = 300; S.ny = 300; S.swing = -0.25; S.speed = 0; S.nvx = 0; S.nvy = 0;
      drawWorld(k, ctx, S, S.t, {});
      ctx.restore();
    },

    dev: { levelCfg, LEVELS },
  });
})();
