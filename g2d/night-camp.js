// ============================================================
//  המדורה של הלילה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  שומרים על המדורה דולקת עד הזריחה: יוצאים לחושך לאסוף עצים ופירות יער,
//  ועוזרים לסל לא להיגנב ע"י פרוותיים חמודים עם עיניים זוהרות שבורחים מהאור.
//  10 לילות, כל לילה קשה יותר.
// ============================================================
(function () {
  const W = 800, H = 600;
  const FX = 400, FY = 300;                  // המדורה
  const BASKET = { x: FX + 142, y: FY + 58 };
  const TENT = { x: FX - 150, y: FY - 70 };
  const BOUNDS = { x0: 26, x1: W - 26, y0: 40, y1: H - 22 };
  const MAX_WOOD = 3, MAX_BERRY = 5;
  const TORCH_CD = 180, TORCH_R = 150;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function nightCfg(n) {
    return {
      len: (52 + n * 5) * 60,
      burn: 1.9 + n * 0.2,                  // דלק לשנייה
      critters: Math.min(7, 1 + Math.floor(n * 0.65)),
      cSpeed: 1.25 + n * 0.08,
      woodN: n >= 7 ? 6 : 7,
      woodMin: n >= 7 ? 215 : 175,
      gusts: n >= 4,
      goal2: 6 + Math.round(n * 1.5),
      goal3: 12 + Math.round(n * 2.4),
    };
  }
  const lightR = S => 72 + S.fuel * 2.3;

  function freeSpot(S, rnd, minR, maxR) {
    for (let t = 0; t < 60; t++) {
      const a = rnd() * Math.PI * 2, r = minR + rnd() * (maxR - minR);
      const x = FX + Math.cos(a) * r * 1.15, y = FY + Math.sin(a) * r * 0.85;
      if (x < BOUNDS.x0 + 10 || x > BOUNDS.x1 - 10 || y < BOUNDS.y0 + 10 || y > BOUNDS.y1 - 10) continue;
      if (S.bushes.some(b => Math.hypot(b.x - x, b.y - y) < 50)) continue;
      if (S.wood.some(w => Math.hypot(w.x - x, w.y - y) < 40)) continue;
      if (Math.hypot(TENT.x - x, TENT.y - y) < 70) continue;
      return { x, y };
    }
    return { x: FX + 240, y: FY };
  }

  function newState(g, n) {
    const C = nightCfg(n);
    const rnd = GK.U.seeded(n * 97 + 5);
    const S = {
      n, C, t: 0, fuel: 72, over: false, won: false,
      p: { x: FX - 40, y: FY + 70, vx: 0, vy: 0, wood: 0, berry: 0, dir: 1, stun: 0, step: 0 },
      goto: null, basket: 0, wood: [], bushes: [], drops: [], crit: [], torch: 0, torchFx: 0,
      gust: 0, gustDir: 1, sparks: [], grass: [], trees: [], intro: 150, warn: 0, stolen: 0,
    };
    for (let i = 0; i < 5; i++) {
      for (let tt = 0; tt < 40; tt++) {
        const a = i / 5 * Math.PI * 2 + rnd() * 0.8, r = 215 + rnd() * 120;
        const x = FX + Math.cos(a) * r * 1.2, y = FY + Math.sin(a) * r * 0.8;
        if (x < 60 || x > W - 60 || y < 80 || y > H - 60) continue;
        if (Math.hypot(TENT.x - x, TENT.y - y) < 90 || Math.hypot(BASKET.x - x, BASKET.y - y) < 90) continue;
        S.bushes.push({ x, y, berries: 3, grow: 0, col: rnd() < 0.5 ? '#5b7cff' : '#ff4f7b' });
        break;
      }
    }
    for (let i = 0; i < C.woodN; i++) S.wood.push(Object.assign(freeSpot(S, rnd, C.woodMin, 380), { a: rnd() * 3, big: rnd() < 0.25 }));
    for (let i = 0; i < 140; i++) S.grass.push({ x: rnd() * W, y: rnd() * H, s: 0.6 + rnd() * 0.8, c: rnd() });
    for (let i = 0; i < 26; i++) {
      const side = i % 4, u = rnd();
      const x = side === 0 ? u * W : side === 1 ? W + 10 - rnd() * 30 : side === 2 ? u * W : -10 + rnd() * 30;
      const y = side === 0 ? -10 + rnd() * 30 : side === 1 ? u * H : side === 2 ? H + 10 - rnd() * 25 : u * H;
      S.trees.push({ x, y, r: 34 + rnd() * 26 });
    }
    for (let i = 0; i < C.critters; i++) S.crit.push(newCritter(S, rnd, i));
    return S;
  }
  function newCritter(S, rnd, i) {
    const a = rnd() * Math.PI * 2;
    return { x: FX + Math.cos(a) * 420, y: FY + Math.sin(a) * 320, vx: 0, vy: 0, carry: 0, scared: 0, away: 60 + i * 120, tx: null, ty: null, ph: rnd() * 6, hue: ['#9b7bff', '#4fd1c5', '#ff9ec7', '#ffb454', '#7bc4ff', '#b5e48c', '#f4a3ff'][i % 7], wave: 0 };
  }

  // ----- מדורה ומשאבים -----
  function burn(g, S) {
    let rate = S.C.burn / 60;
    if (S.gust > 0) { rate *= 2.4; S.gust--; }
    else if (S.C.gusts && Math.random() < 0.0018) { S.gust = 170; S.gustDir = Math.random() < 0.5 ? -1 : 1; g.msg(g.t('gust'), 1200, '#9ad7ff'); g.sfx('whoosh'); }
    S.fuel = Math.max(0, S.fuel - rate);
    if (S.fuel < 25 && S.warn <= 0) { S.warn = 240; g.sfx('error'); }
    if (S.warn > 0) S.warn--;
    if (S.fuel <= 0 && !S.over) {
      S.over = true;
      g.shake(6); g.sfx('lose');
      g.after(1.2, () => { if (g.s === S) g.end({ result: 'lose', score: null, title: g.t('fireOut'), text: g.t('tryNight', { n: S.n }) }); });
    }
  }

  function interact(g, S) {
    const p = S.p;
    // עצים על הרצפה
    for (let i = S.wood.length - 1; i >= 0; i--) {
      const w = S.wood[i];
      if (p.wood < MAX_WOOD && Math.hypot(w.x - p.x, w.y - p.y) < 26) {
        p.wood += w.big ? Math.min(2, MAX_WOOD - p.wood) : 1;
        S.wood.splice(i, 1);
        g.sfx('pop', { p: 0.8 });
        g.burst(w.x, w.y, { n: 6, color: ['#c08a54', '#7a4a24'], speed: 2, life: 18 });
        g.after(2 + Math.random() * 3, () => { if (g.s === S) S.wood.push(Object.assign(freeSpot(S, Math.random, S.C.woodMin, 380), { a: Math.random() * 3, big: Math.random() < 0.25 })); });
      }
    }
    // שיחים
    for (const b of S.bushes) {
      if (b.berries > 0 && p.berry < MAX_BERRY && Math.hypot(b.x - p.x, b.y - p.y) < 36) {
        const take = Math.min(b.berries, MAX_BERRY - p.berry);
        b.berries -= take; p.berry += take;
        g.sfx('coin', { p: 1.1 });
        g.float(b.x, b.y - 26, '+' + take, { color: b.col === '#5b7cff' ? '#a5b8ff' : '#ff9ab3', size: 20 });
      }
    }
    // פירות שנפלו
    for (let i = S.drops.length - 1; i >= 0; i--) {
      const d = S.drops[i];
      if (p.berry < MAX_BERRY && Math.hypot(d.x - p.x, d.y - p.y) < 22) { p.berry++; S.drops.splice(i, 1); g.sfx('coin', { p: 1.3 }); }
    }
    // מדורה וסל
    if (p.wood > 0 && Math.hypot(FX - p.x, FY - p.y) < 62) {
      const add = p.wood * 15;
      S.fuel = Math.min(100, S.fuel + add);
      g.float(FX, FY - 50, '+' + p.wood + ' 🔥', { color: '#ffd166', size: 24 });
      g.burst(FX, FY - 10, { n: 22, color: ['#ffd166', '#ff922b', '#fff3bf'], speed: 3.5, life: 34, gravity: -0.05 });
      g.sfx('power', { p: 0.8 });
      p.wood = 0;
    }
    if (p.berry > 0 && Math.hypot(BASKET.x - p.x, BASKET.y - p.y) < 50) {
      S.basket += p.berry;
      g.float(BASKET.x, BASKET.y - 30, '+' + p.berry, { color: '#ffb3c6', size: 24 });
      g.sfx('score');
      p.berry = 0;
    }
  }

  function wave(g, S) {
    if (S.torch > 0 || S.over || S.won) return;
    S.torch = TORCH_CD; S.torchFx = 30;
    g.sfx('whoosh'); g.sfx('pop', { p: 0.6 });
    for (const c of S.crit) {
      if (Math.hypot(c.x - S.p.x, c.y - S.p.y) < TORCH_R) {
        c.scared = 130;
        if (c.carry) { c.carry = 0; S.drops.push({ x: c.x, y: c.y }); g.float(c.x, c.y - 24, g.t('drop'), { color: '#ffe8a3', size: 18 }); }
      }
    }
  }

  // ----- הפרוותיים -----
  function critStep(g, S, c) {
    if (c.away > 0) { c.away--; if (c.away === 0) { const a = Math.random() * Math.PI * 2; c.x = FX + Math.cos(a) * 470; c.y = FY + Math.sin(a) * 360; c.carry = 0; } return; }
    const LR = lightR(S), dF = Math.hypot(c.x - FX, c.y - FY);
    let tx, ty, sp = S.C.cSpeed;
    const p = S.p, pDark = Math.hypot(p.x - FX, p.y - FY) > LR - 5;
    if (S.won) { tx = c.x + (c.x - FX); ty = c.y + (c.y - FY); sp *= 1.6; }
    else if (c.scared > 0) { c.scared--; tx = c.x + (c.x - p.x); ty = c.y + (c.y - p.y); sp *= 1.7; }
    else if (c.carry) {
      // בורחים לקצה עם הפרי
      const ex = c.x < W / 2 ? -60 : W + 60;
      tx = ex; ty = c.y; sp *= 1.15;
    } else {
      const basketOpen = Math.hypot(BASKET.x - FX, BASKET.y - FY) > LR - 12 && S.basket > 0;
      if (basketOpen) { tx = BASKET.x; ty = BASKET.y; }
      else if (pDark && p.berry > 0) { tx = p.x; ty = p.y; sp *= 0.85; }
      else {
        if (c.tx == null || Math.hypot(c.tx - c.x, c.ty - c.y) < 20 || Math.random() < 0.004) {
          const a = Math.random() * Math.PI * 2, r = LR + 60 + Math.random() * 120;
          c.tx = clamp(FX + Math.cos(a) * r, 20, W - 20); c.ty = clamp(FY + Math.sin(a) * r, 30, H - 20);
        }
        tx = c.tx; ty = c.ty; sp *= 0.6;
      }
    }
    let dx = tx - c.x, dy = ty - c.y;
    const d = Math.hypot(dx, dy) || 1;
    c.vx += (dx / d * sp - c.vx) * 0.12; c.vy += (dy / d * sp - c.vy) * 0.12;
    // לא נכנסים לאור
    if (!S.won && dF < LR + 4) { c.vx += (c.x - FX) / dF * 0.9; c.vy += (c.y - FY) / dF * 0.9; }
    c.x += c.vx; c.y += c.vy;
    c.ph += 0.2;
    if (c.carry && (c.x < -40 || c.x > W + 40)) { c.away = 150 + Math.floor(Math.random() * 120); c.carry = 0; }
    if (S.won && (c.x < -60 || c.x > W + 60 || c.y < -60 || c.y > H + 60)) c.away = 99999;
    if (S.won || c.scared > 0 || c.carry) return;
    // גונבים
    if (Math.hypot(c.x - BASKET.x, c.y - BASKET.y) < 22 && S.basket > 0 && Math.hypot(BASKET.x - FX, BASKET.y - FY) > LR - 12) {
      S.basket--; c.carry = 1; S.stolen++;
      g.sfx('pop', { p: 1.6 }); g.float(BASKET.x, BASKET.y - 30, g.t('hehe'), { color: c.hue, size: 20 });
    } else if (p.berry > 0 && pDark && Math.hypot(c.x - p.x, c.y - p.y) < 22 && p.stun <= 0) {
      p.berry--; c.carry = 1; p.stun = 24; S.stolen++;
      g.sfx('bounce', { p: 1.4 }); g.float(p.x, p.y - 34, g.t('hey'), { color: '#fff', size: 20 });
      c.vx = (c.x - p.x) * 0.3; c.vy = (c.y - p.y) * 0.3;
    }
  }

  // ----- תנועת החניך -----
  function movePlayer(g, S) {
    const p = S.p;
    if (p.stun > 0) { p.stun--; p.vx *= 0.8; p.vy *= 0.8; }
    let ax = 0, ay = 0;
    const k = g.axis();
    if (k.x || k.y) { ax = k.x; ay = k.y; S.goto = null; }
    else if (S.goto) {
      const dx = S.goto.x - p.x, dy = S.goto.y - p.y, d = Math.hypot(dx, dy);
      if (d > 6) { ax = dx / d; ay = dy / d; } else if (!S.goto.hold) S.goto = null;
    }
    const n = Math.hypot(ax, ay) || 1;
    const sp = (p.wood >= MAX_WOOD ? 2.4 : 2.9) * (p.stun > 0 ? 0.3 : 1);
    p.vx += (ax / n * sp - p.vx) * 0.25; p.vy += (ay / n * sp - p.vy) * 0.25;
    p.x = clamp(p.x + p.vx, BOUNDS.x0, BOUNDS.x1); p.y = clamp(p.y + p.vy, BOUNDS.y0, BOUNDS.y1);
    // לא נכנסים לתוך האש
    const df = Math.hypot(p.x - FX, p.y - FY);
    if (df < 34) { p.x = FX + (p.x - FX) / df * 34; p.y = FY + (p.y - FY) / df * 34; }
    if (Math.abs(p.vx) > 0.3) p.dir = p.vx > 0 ? 1 : -1;
    const moving = Math.hypot(p.vx, p.vy) > 0.4;
    if (moving) { p.step += 0.25; if (Math.floor(p.step) % 3 === 0 && Math.floor(p.step) !== p.lastStep) { p.lastStep = Math.floor(p.step); } }
  }

  // ================= ציור =================
  function drawGround(ctx, S) {
    const gr = ctx.createRadialGradient(FX, FY, 40, FX, FY, 520);
    gr.addColorStop(0, '#4f7a3a'); gr.addColorStop(1, '#27452a');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // אדמה סביב המדורה
    ctx.fillStyle = '#6b5233';
    ctx.beginPath(); ctx.ellipse(FX, FY + 6, 95, 70, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7d6140';
    ctx.beginPath(); ctx.ellipse(FX, FY + 4, 75, 54, 0, 0, Math.PI * 2); ctx.fill();
    for (const t of S.grass) {
      ctx.strokeStyle = t.c < 0.5 ? 'rgba(110,160,80,.55)' : 'rgba(60,105,50,.7)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x - 3 * t.s, t.y - 8 * t.s); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + 3 * t.s, t.y - 9 * t.s); ctx.stroke();
    }
  }
  function drawTent(ctx, x, y) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 30, 64, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8833a';
    ctx.beginPath(); ctx.moveTo(x - 60, y + 30); ctx.lineTo(x, y - 40); ctx.lineTo(x + 60, y + 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8642a';
    ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x + 60, y + 30); ctx.lineTo(x + 18, y + 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a2c1a';
    ctx.beginPath(); ctx.moveTo(x - 16, y + 30); ctx.lineTo(x, y - 6); ctx.lineTo(x + 16, y + 30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd8a8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x, y - 52); ctx.stroke();
    ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x + 14, y - 47); ctx.lineTo(x, y - 42); ctx.fill();
  }
  function drawFire(ctx, x, y, fuel, t, gust, gdir) {
    // אבנים
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      ctx.fillStyle = i % 2 ? '#8d8f96' : '#a3a6ad';
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 30, y + 6 + Math.sin(a) * 20, 9, 7, a, 0, Math.PI * 2); ctx.fill();
    }
    // בולי עץ
    ctx.lineCap = 'round';
    for (const [a, c] of [[0.5, '#7a4a24'], [-0.5, '#8a5a30'], [1.57, '#6e421f']]) {
      ctx.strokeStyle = c; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 22, y + 8 - Math.sin(a) * 10); ctx.lineTo(x + Math.cos(a) * 22, y + 8 + Math.sin(a) * 10); ctx.stroke();
    }
    ctx.fillStyle = '#ff6b2b'; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.ellipse(x, y + 8, 16, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    if (fuel <= 0) { ctx.fillStyle = 'rgba(200,200,200,.4)'; ctx.beginPath(); ctx.arc(x, y - 6 - (t * 20) % 30, 6, 0, Math.PI * 2); ctx.fill(); return; }
    const k = 0.45 + Math.min(1, fuel / 70) * 0.75;
    const lean = gust > 0 ? gdir * 0.5 : 0;
    const flame = (h, w, col, ph) => {
      const fl = Math.sin(t * 13 + ph) * 3, tip = Math.sin(t * 9 + ph) * 5 + lean * h;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - w, y + 6);
      ctx.quadraticCurveTo(x - w * 1.1, y - h * 0.45, x + tip, y - h + fl);
      ctx.quadraticCurveTo(x + w * 1.1, y - h * 0.45, x + w, y + 6);
      ctx.closePath(); ctx.fill();
    };
    flame(62 * k, 22 * k, '#ff5a1f', 0);
    flame(48 * k, 16 * k, '#ff9f1c', 1.3);
    flame(32 * k, 10 * k, '#ffe066', 2.1);
    flame(16 * k, 5 * k, '#fffbe6', 3);
  }
  function drawWood(ctx, w, t) {
    ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.a);
    const L = w.big ? 22 : 15;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-L + 2, 1, L * 2, 6);
    ctx.fillStyle = '#9b6a3c'; GK.U.rr(ctx, -L, -4, L * 2, w.big ? 10 : 8, 4); ctx.fill();
    ctx.strokeStyle = '#6e4521'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-L + 5, -1); ctx.lineTo(L - 6, -1); ctx.moveTo(-L + 9, 2); ctx.lineTo(L - 10, 2); ctx.stroke();
    ctx.fillStyle = '#e0b07a'; ctx.beginPath(); ctx.ellipse(L, 0, 2.5, w.big ? 5 : 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawBush(ctx, b) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(b.x + 4, b.y + 16, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
    for (const [dx, dy, r, c] of [[-14, 4, 15, '#2f6b3a'], [14, 4, 15, '#2f6b3a'], [0, -6, 18, '#3c8048'], [-6, 6, 13, '#448c4f'], [8, -2, 12, '#4b9a56']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(b.x + dx, b.y + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    const spots = [[-10, -4], [8, -10], [12, 6], [-4, 8], [2, -2]];
    for (let i = 0; i < b.berries; i++) {
      const [dx, dy] = spots[i];
      ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(b.x + dx, b.y + dy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(b.x + dx - 1.3, b.y + dy - 1.5, 1.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawBasket(g, ctx, n) {
    const x = BASKET.x, y = BASKET.y;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 14, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    // פירות
    const shown = Math.min(n, 12);
    for (let i = 0; i < shown; i++) {
      const a = i * 2.4, r = 4 + (i % 4) * 3.5;
      ctx.fillStyle = i % 2 ? '#5b7cff' : '#ff4f7b';
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y - 6 - Math.floor(i / 6) * 4 + Math.sin(a) * r * 0.4, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#c8955a';
    ctx.beginPath(); ctx.moveTo(x - 24, y - 6); ctx.lineTo(x + 24, y - 6); ctx.lineTo(x + 18, y + 14); ctx.lineTo(x - 18, y + 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5d30'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 22 + i * 2, y - 1 + i * 5); ctx.lineTo(x + 22 - i * 2, y - 1 + i * 5); ctx.stroke(); }
    ctx.strokeStyle = '#8a5d30'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 6, 20, Math.PI, Math.PI * 2); ctx.stroke();
  }
  function drawCamper(ctx, p, t) {
    const bob = Math.sin(p.step * 2) * (Math.hypot(p.vx, p.vy) > 0.4 ? 2 : 0.3);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 15, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(p.x, p.y + bob);
    if (p.stun > 0) ctx.rotate(Math.sin(p.stun) * 0.2);
    // עצים על הגב
    for (let i = 0; i < p.wood; i++) { ctx.fillStyle = i % 2 ? '#8a5a30' : '#9b6a3c'; GK.U.rr(ctx, -16 * p.dir - 2, -10 + i * 6 - 6, 22, 6, 3); ctx.fill(); }
    // רגליים
    const sw = Math.sin(p.step * 2) * 4;
    ctx.fillStyle = '#3b4a6b';
    ctx.fillRect(-7, 6 + Math.max(0, sw) * 0.3, 5, 9); ctx.fillRect(2, 6 + Math.max(0, -sw) * 0.3, 5, 9);
    // גוף
    ctx.fillStyle = '#2f9e6f'; GK.U.rr(ctx, -10, -10, 20, 20, 7); ctx.fill();
    ctx.fillStyle = '#ffd43b'; ctx.fillRect(-10, -2, 20, 3);
    // ראש
    ctx.fillStyle = '#ffd8b5'; ctx.beginPath(); ctx.arc(0, -18, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e03131'; ctx.beginPath(); ctx.arc(0, -21, 10.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -32, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath(); ctx.arc(3 * p.dir - 3, -17, 1.6, 0, Math.PI * 2); ctx.arc(3 * p.dir + 3, -17, 1.6, 0, Math.PI * 2); ctx.fill();
    // פנס ביד
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(12 * p.dir, 2, 4, 0, Math.PI * 2); ctx.fill();
    // פירות בכיס
    for (let i = 0; i < p.berry; i++) { ctx.fillStyle = i % 2 ? '#5b7cff' : '#ff4f7b'; ctx.beginPath(); ctx.arc(-6 + i * 3, 7, 2.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function drawCritterBody(ctx, c, t) {
    const hop = Math.abs(Math.sin(c.ph)) * 4;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 12, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(c.x, c.y - hop);
    ctx.fillStyle = c.hue;
    // פרווה
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, r = 13 + (i % 2) * 2.5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    // אוזניים
    ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(-7, -20); ctx.lineTo(-2, -11); ctx.moveTo(10, -8); ctx.lineTo(7, -20); ctx.lineTo(2, -11); ctx.fill();
    // בטן ופה
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(0, 6, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,60,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 2, 3, 0.2, Math.PI - 0.2); ctx.stroke();
    if (c.carry) { ctx.fillStyle = '#ff4f7b'; ctx.beginPath(); ctx.arc(9, 6, 4.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function drawCritterEyes(ctx, c, t) {
    const hop = Math.abs(Math.sin(c.ph)) * 4, blink = Math.sin(t * 1.3 + c.ph * 3) > 0.97;
    const x = c.x, y = c.y - hop - 3;
    if (blink) { ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x - 2, y); ctx.moveTo(x + 2, y); ctx.lineTo(x + 8, y); ctx.stroke(); return; }
    const gl = ctx.createRadialGradient(x, y, 1, x, y, 18);
    gl.addColorStop(0, 'rgba(255,240,140,.45)'); gl.addColorStop(1, 'rgba(255,240,140,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fff6a8'; ctx.beginPath(); ctx.ellipse(x + s * 5, y, 4.2, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b1d3a'; ctx.beginPath(); ctx.arc(x + s * 5 + (c.vx > 0 ? 1 : -1), y + 1, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + s * 5 - 1, y - 2, 1, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawTreeTop(ctx, tr) {
    ctx.fillStyle = '#163121'; ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e4029'; ctx.beginPath(); ctx.arc(tr.x - tr.r * 0.2, tr.y - tr.r * 0.2, tr.r * 0.7, 0, Math.PI * 2); ctx.fill();
  }

  function drawScene(g, ctx, S) {
    const t = S.t / 60, LR = lightR(S) + Math.sin(t * 11) * 4 + Math.sin(t * 5.3) * 3;
    const prog = S.t / S.C.len;
    drawGround(ctx, S);
    drawTent(ctx, TENT.x, TENT.y);
    // לוגים לישיבה
    ctx.fillStyle = '#7a4a24'; GK.U.rr(ctx, FX - 95, FY + 70, 60, 14, 7); ctx.fill(); GK.U.rr(ctx, FX + 40, FY - 92, 60, 14, 7); ctx.fill();
    for (const b of S.bushes) drawBush(ctx, b);
    for (const w of S.wood) drawWood(ctx, w, t);
    for (const d of S.drops) { ctx.fillStyle = '#ff4f7b'; ctx.beginPath(); ctx.arc(d.x, d.y, 4.5, 0, Math.PI * 2); ctx.fill(); }
    drawBasket(g, ctx, S.basket);
    const ents = [{ y: S.p.y, d: () => drawCamper(ctx, S.p, t) }, { y: FY + 4, d: () => drawFire(ctx, FX, FY, S.fuel, t, S.gust, S.gustDir) }];
    for (const c of S.crit) if (c.away <= 0) ents.push({ y: c.y, d: () => drawCritterBody(ctx, c, t) });
    ents.sort((a, b) => a.y - b.y).forEach(e => e.d());
    for (const tr of S.trees) drawTreeTop(ctx, tr);
    // ניצוצות
    for (const s of S.sparks) { ctx.fillStyle = `rgba(255,${Math.min(225, 120 + (s.life * 2 | 0))},60,${Math.min(1, s.life / 30)})`; ctx.fillRect(s.x, s.y, 2.5, 2.5); }
    // חושך: שקוף סביב המדורה, כהה מסביב. לקראת הזריחה מתבהר
    const dawn = clamp((prog - 0.88) / 0.12, 0, 1);
    const dark = 0.86 * (1 - dawn * 0.8);
    const dg = ctx.createRadialGradient(FX, FY, Math.max(10, LR * 0.55), FX, FY, Math.max(20, LR));
    dg.addColorStop(0, 'rgba(8,10,32,0)'); dg.addColorStop(1, `rgba(8,10,32,${dark})`);
    ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
    // הפנס של החניך ואור הלפיד
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const lr = 58 + (S.torchFx > 0 ? S.torchFx * 4 : 0);
    const lg = ctx.createRadialGradient(S.p.x, S.p.y, 4, S.p.x, S.p.y, lr);
    lg.addColorStop(0, 'rgba(255,220,140,.35)'); lg.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(S.p.x, S.p.y, lr, 0, Math.PI * 2); ctx.fill();
    const fg = ctx.createRadialGradient(FX, FY - 10, 5, FX, FY - 10, 120);
    fg.addColorStop(0, `rgba(255,140,40,${0.25 * Math.min(1, S.fuel / 30)})`); fg.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(FX, FY - 10, 120, 0, Math.PI * 2); ctx.fill();
    // ניצוץ עדין על עצים בחושך כדי שיהיה אפשר למצוא אותם
    for (const w of S.wood) { const a = 0.25 + 0.25 * Math.sin(t * 3 + w.a * 5); ctx.fillStyle = `rgba(255,210,150,${a})`; ctx.beginPath(); ctx.arc(w.x, w.y, 5, 0, Math.PI * 2); ctx.fill(); }
    const spots = [[-10, -4], [8, -10], [12, 6]];
    for (const b of S.bushes) for (let i = 0; i < b.berries; i++) { ctx.fillStyle = b.col === '#5b7cff' ? 'rgba(120,150,255,.35)' : 'rgba(255,110,150,.35)'; ctx.beginPath(); ctx.arc(b.x + spots[i][0], b.y + spots[i][1], 3.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    if (S.torchFx > 0) {
      ctx.strokeStyle = `rgba(255,220,130,${S.torchFx / 30})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(S.p.x, S.p.y, TORCH_R * (1 - S.torchFx / 30) + 20, 0, Math.PI * 2); ctx.stroke();
    }
    for (const c of S.crit) if (c.away <= 0) drawCritterEyes(ctx, c, t);
    // ירח ושמיים: פס התקדמות למעלה
    const mx = 40 + prog * (W - 80);
    g.rr(ctx, 30, 10, W - 60, 8, 4); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
    g.rr(ctx, 30, 10, (W - 60) * prog, 8, 4); ctx.fillStyle = dawn > 0 ? '#ffb86b' : 'rgba(170,190,255,.55)'; ctx.fill();
    ctx.fillStyle = '#f8f4d8'; ctx.beginPath(); ctx.arc(mx, 14, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(8,10,32,.9)'; ctx.beginPath(); ctx.arc(mx + 4, 11, 8, 0, Math.PI * 2); ctx.fill();
    g.text(ctx, '☀', W - 22, 14, { size: 18, color: '#ffc94d' });
    // מד דלק ליד המדורה
    const fw = 74;
    g.rr(ctx, FX - fw / 2, FY + 40, fw, 9, 4.5); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fill();
    g.rr(ctx, FX - fw / 2 + 1.5, FY + 41.5, (fw - 3) * S.fuel / 100, 6, 3); ctx.fillStyle = S.fuel < 25 ? (Math.floor(t * 4) % 2 ? '#ff6b6b' : '#ffd166') : S.fuel < 45 ? '#ffd166' : '#ff922b'; ctx.fill();
    if (S.fuel < 25 && !S.over) g.text(ctx, g.t('low'), FX, FY + 64, { size: 16, color: '#ffc9c9', stroke: 'rgba(0,0,0,.6)', strokeW: 4 });
    // לפיד מוכן?
    if (!g.demo) {
      const r = S.torch > 0 ? 1 - S.torch / TORCH_CD : 1;
      ctx.beginPath(); ctx.arc(S.p.x, S.p.y - 48, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * r); ctx.strokeStyle = r >= 1 ? '#ffd166' : 'rgba(255,209,102,.45)'; ctx.lineWidth = 3; ctx.stroke();
      if (r >= 1) g.text(ctx, '🔥', S.p.x, S.p.y - 48, { size: 10 });
    }
    if (S.intro > 0 && !g.demo) {
      const a = Math.min(1, S.intro / 30);
      g.text(ctx, g.t('nightN', { n: S.n }), W / 2, H * 0.3, { size: 46, color: '#fff3bf', stroke: 'rgba(0,0,0,.6)', strokeW: 8, alpha: a });
      g.text(ctx, g.t('tip' + Math.min(5, Math.ceil(S.n / 2))), W / 2, H * 0.3 + 46, { size: 19, color: '#fff', stroke: 'rgba(0,0,0,.6)', strokeW: 5, alpha: a, maxW: W - 60 });
    }
    if (dawn > 0) { ctx.fillStyle = `rgba(255,170,110,${dawn * 0.18})`; ctx.fillRect(0, 0, W, H); }
  }

  // ================= טקסטים =================
  const TXT = {
    he: { title: 'המדורה של הלילה', help: ['חצים או WASD — ללכת. רווח — לנופף בלפיד ולהבריח פרוותיים', 'המדורה נשרפת ומעגל האור קטן — הבא עצים מהחושך (עד 3 בכל פעם) והמדורה תגדל', 'אסוף פירות יער מהשיחים ושים אותם בסל שליד המדורה', 'הפרוותיים לא אוהבים אור: הם גונבים מהסל רק כשהאור לא מגיע אליו, ומכיסך כשאתה בחושך', 'שמור על האש עד הזריחה! עוד פירות בסל = עוד כוכבים'], helpTouch: ['גע במסך והחזק — החניך הולך לשם. 🔥 — לנופף בלפיד', 'המדורה נשרפת ומעגל האור קטן — הבא עצים מהחושך (עד 3 בכל פעם)', 'אסוף פירות יער מהשיחים ושים אותם בסל שליד המדורה', 'הפרוותיים גונבים מהסל רק כשהאור לא מגיע אליו', 'שמור על האש עד הזריחה! עוד פירות בסל = עוד כוכבים'], nightN: 'לילה {n}', tip1: 'הבא עצים למדורה ופירות לסל', tip2: 'נופף בלפיד (רווח) כשפרוותי מתקרב', tip3: 'שים לב לרוח — היא אוכלת את האש מהר', tip4: 'העצים רחוקים יותר הלילה. תכנן את הדרך!', tip5: 'הלילה הכי ארוך. אתה יכול!', gust: 'משב רוח! 🌬', fireOut: 'המדורה כבתה…', tryNight: 'נסה שוב את לילה {n}', low: 'האש נחלשת!', hehe: 'חי חי!', hey: 'היי!', drop: 'הפיל!', dawnT: 'הזריחה! שרדת את הלילה', berries: 'פירות', fire: 'אש', wood: 'עצים', res: 'פירות בסל: {b} · נגנבו: {s}', need: 'יעד: {a} לשני כוכבים, {b} לשלושה' },
    en: { title: 'Campfire Night', help: ['Arrows or WASD — walk. Space — wave your torch to shoo the critters', 'The fire burns down and the circle of light shrinks — bring wood from the dark (up to 3 at a time)', 'Pick berries from the bushes and put them in the basket next to the fire', 'Critters hate light: they only steal from the basket when the light does not reach it, and from your pockets in the dark', 'Keep the fire going until sunrise! More berries in the basket = more stars'], helpTouch: ['Touch and hold — the camper walks there. 🔥 — wave the torch', 'The fire burns down and the light shrinks — bring wood from the dark (up to 3 at a time)', 'Pick berries from the bushes and put them in the basket next to the fire', 'Critters only steal from the basket when the light does not reach it', 'Keep the fire going until sunrise! More berries in the basket = more stars'], nightN: 'Night {n}', tip1: 'Bring wood to the fire and berries to the basket', tip2: 'Wave your torch (Space) when a critter comes close', tip3: 'Watch out for the wind — it eats the fire fast', tip4: 'The wood is further away tonight. Plan your route!', tip5: 'The longest nights. You can do it!', gust: 'Gust of wind! 🌬', fireOut: 'The fire went out…', tryNight: 'Try night {n} again', low: 'The fire is weak!', hehe: 'Hee hee!', hey: 'Hey!', drop: 'Dropped it!', dawnT: 'Sunrise! You made it through the night', berries: 'Berries', fire: 'Fire', wood: 'Wood', res: 'Berries in basket: {b} · stolen: {s}', need: 'Goal: {a} for two stars, {b} for three' },
    ar: { title: 'ليلة النار', help: ['الأسهم أو WASD — المشي. المسافة — لوّح بالشعلة لإبعاد المخلوقات', 'النار تحترق ودائرة الضوء تصغر — أحضر الحطب من الظلام (حتى 3 في كل مرة)', 'اجمع التوت من الشجيرات وضعه في السلة بجانب النار', 'المخلوقات لا تحب الضوء: تسرق من السلة فقط عندما لا يصلها الضوء، ومن جيبك في الظلام', 'حافظ على النار حتى الشروق! توت أكثر في السلة = نجوم أكثر'], helpTouch: ['المس الشاشة باستمرار — يمشي المخيّم إلى هناك. 🔥 — لوّح بالشعلة', 'النار تحترق والضوء يصغر — أحضر الحطب من الظلام (حتى 3 في كل مرة)', 'اجمع التوت من الشجيرات وضعه في السلة بجانب النار', 'المخلوقات تسرق من السلة فقط عندما لا يصلها الضوء', 'حافظ على النار حتى الشروق! توت أكثر في السلة = نجوم أكثر'], nightN: 'الليلة {n}', tip1: 'أحضر الحطب للنار والتوت للسلة', tip2: 'لوّح بالشعلة (المسافة) عندما يقترب مخلوق', tip3: 'انتبه للريح — إنها تأكل النار بسرعة', tip4: 'الحطب أبعد الليلة. خطط لطريقك!', tip5: 'أطول الليالي. تستطيع ذلك!', gust: 'هبة ريح! 🌬', fireOut: 'انطفأت النار…', tryNight: 'حاول الليلة {n} مجدداً', low: 'النار تضعف!', hehe: 'هي هي!', hey: 'هيه!', drop: 'أسقطها!', dawnT: 'الشروق! نجوت من الليل', berries: 'التوت', fire: 'النار', wood: 'الحطب', res: 'التوت في السلة: {b} · المسروق: {s}', need: 'الهدف: {a} لنجمتين، {b} لثلاث' },
    es: { title: 'Noche de Fogata', help: ['Flechas o WASD — caminar. Espacio — agitar la antorcha para espantar a los bichitos', 'La fogata se consume y el círculo de luz se achica: trae leña de la oscuridad (hasta 3 a la vez)', 'Recoge bayas de los arbustos y ponlas en la cesta junto al fuego', 'A los bichitos no les gusta la luz: solo roban de la cesta cuando la luz no llega, y de tus bolsillos en la oscuridad', '¡Mantén el fuego hasta el amanecer! Más bayas en la cesta = más estrellas'], helpTouch: ['Toca y mantén: el campista camina hasta allí. 🔥 — agitar la antorcha', 'La fogata se consume y la luz se achica: trae leña de la oscuridad (hasta 3 a la vez)', 'Recoge bayas de los arbustos y ponlas en la cesta junto al fuego', 'Los bichitos solo roban de la cesta cuando la luz no llega', '¡Mantén el fuego hasta el amanecer! Más bayas en la cesta = más estrellas'], nightN: 'Noche {n}', tip1: 'Lleva leña al fuego y bayas a la cesta', tip2: 'Agita la antorcha (Espacio) cuando se acerque un bichito', tip3: 'Cuidado con el viento: se come el fuego rápido', tip4: 'Esta noche la leña está más lejos. ¡Planea tu ruta!', tip5: 'Las noches más largas. ¡Tú puedes!', gust: '¡Ráfaga de viento! 🌬', fireOut: 'La fogata se apagó…', tryNight: 'Vuelve a intentar la noche {n}', low: '¡El fuego se debilita!', hehe: '¡Ji, ji!', hey: '¡Eh!', drop: '¡Lo soltó!', dawnT: '¡Amanecer! Sobreviviste a la noche', berries: 'Bayas', fire: 'Fuego', wood: 'Leña', res: 'Bayas en la cesta: {b} · robadas: {s}', need: 'Meta: {a} para dos estrellas, {b} para tres' },
    fr: { title: 'Nuit au Feu de Camp', help: ['Flèches ou WASD — marcher. Espace — agiter la torche pour chasser les bestioles', 'Le feu se consume et le cercle de lumière rétrécit : rapporte du bois depuis le noir (jusqu’à 3 à la fois)', 'Cueille des baies dans les buissons et mets-les dans le panier près du feu', 'Les bestioles détestent la lumière : elles ne volent dans le panier que si la lumière ne l’atteint pas, et dans tes poches dans le noir', 'Garde le feu jusqu’au lever du soleil ! Plus de baies = plus d’étoiles'], helpTouch: ['Touche et maintiens : le campeur y va. 🔥 — agiter la torche', 'Le feu se consume et la lumière rétrécit : rapporte du bois (jusqu’à 3 à la fois)', 'Cueille des baies et mets-les dans le panier près du feu', 'Les bestioles ne volent dans le panier que si la lumière ne l’atteint pas', 'Garde le feu jusqu’au lever du soleil ! Plus de baies = plus d’étoiles'], nightN: 'Nuit {n}', tip1: 'Du bois pour le feu, des baies pour le panier', tip2: 'Agite la torche (Espace) quand une bestiole approche', tip3: 'Attention au vent : il mange le feu très vite', tip4: 'Le bois est plus loin cette nuit. Prévois ton chemin !', tip5: 'Les nuits les plus longues. Tu peux le faire !', gust: 'Coup de vent ! 🌬', fireOut: 'Le feu s’est éteint…', tryNight: 'Retente la nuit {n}', low: 'Le feu faiblit !', hehe: 'Hi hi !', hey: 'Hé !', drop: 'Lâché !', dawnT: 'Lever du soleil ! Tu as tenu toute la nuit', berries: 'Baies', fire: 'Feu', wood: 'Bois', res: 'Baies dans le panier : {b} · volées : {s}', need: 'Objectif : {a} pour deux étoiles, {b} pour trois' },
    pt: { title: 'Noite da Fogueira', help: ['Setas ou WASD — andar. Espaço — balançar a tocha para espantar os bichinhos', 'A fogueira queima e o círculo de luz encolhe: traga lenha do escuro (até 3 por vez)', 'Colha frutinhas nos arbustos e coloque-as no cesto perto do fogo', 'Os bichinhos odeiam luz: só roubam do cesto quando a luz não chega lá, e do seu bolso no escuro', 'Mantenha o fogo até o nascer do sol! Mais frutinhas no cesto = mais estrelas'], helpTouch: ['Toque e segure: o campista anda até lá. 🔥 — balançar a tocha', 'A fogueira queima e a luz encolhe: traga lenha do escuro (até 3 por vez)', 'Colha frutinhas nos arbustos e coloque-as no cesto perto do fogo', 'Os bichinhos só roubam do cesto quando a luz não chega lá', 'Mantenha o fogo até o nascer do sol! Mais frutinhas no cesto = mais estrelas'], nightN: 'Noite {n}', tip1: 'Leve lenha para o fogo e frutinhas para o cesto', tip2: 'Balance a tocha (Espaço) quando um bichinho chegar perto', tip3: 'Cuidado com o vento: ele come o fogo depressa', tip4: 'A lenha está mais longe esta noite. Planeje o caminho!', tip5: 'As noites mais longas. Você consegue!', gust: 'Rajada de vento! 🌬', fireOut: 'A fogueira apagou…', tryNight: 'Tente a noite {n} de novo', low: 'O fogo está fraco!', hehe: 'Hi hi!', hey: 'Ei!', drop: 'Derrubou!', dawnT: 'Amanheceu! Você sobreviveu à noite', berries: 'Frutinhas', fire: 'Fogo', wood: 'Lenha', res: 'Frutinhas no cesto: {b} · roubadas: {s}', need: 'Meta: {a} para duas estrelas, {b} para três' },
    ru: { title: 'Ночь у костра', help: ['Стрелки или WASD — ходить. Пробел — взмахнуть факелом и прогнать зверьков', 'Костёр догорает, и круг света сжимается — носи дрова из темноты (до 3 за раз)', 'Собирай ягоды с кустов и клади их в корзину у костра', 'Зверьки не любят свет: они воруют из корзины, только когда свет до неё не достаёт, и из карманов в темноте', 'Сохрани огонь до рассвета! Больше ягод в корзине — больше звёзд'], helpTouch: ['Коснись и держи — турист идёт туда. 🔥 — взмахнуть факелом', 'Костёр догорает, свет сжимается — носи дрова из темноты (до 3 за раз)', 'Собирай ягоды и клади их в корзину у костра', 'Зверьки воруют из корзины, только когда свет до неё не достаёт', 'Сохрани огонь до рассвета! Больше ягод в корзине — больше звёзд'], nightN: 'Ночь {n}', tip1: 'Дрова — в костёр, ягоды — в корзину', tip2: 'Взмахни факелом (Пробел), когда зверёк рядом', tip3: 'Осторожно, ветер — он быстро съедает огонь', tip4: 'Сегодня дрова дальше. Продумай путь!', tip5: 'Самые длинные ночи. Ты справишься!', gust: 'Порыв ветра! 🌬', fireOut: 'Костёр погас…', tryNight: 'Попробуй ночь {n} ещё раз', low: 'Огонь слабеет!', hehe: 'Хи-хи!', hey: 'Эй!', drop: 'Уронил!', dawnT: 'Рассвет! Ты пережил ночь', berries: 'Ягоды', fire: 'Огонь', wood: 'Дрова', res: 'Ягод в корзине: {b} · украдено: {s}', need: 'Цель: {a} на две звезды, {b} на три' },
    de: { title: 'Lagerfeuer-Nacht', help: ['Pfeile oder WASD — laufen. Leertaste — Fackel schwenken und die Fellknäuel verscheuchen', 'Das Feuer brennt herunter und der Lichtkreis schrumpft — hol Holz aus dem Dunkeln (bis zu 3 auf einmal)', 'Pflück Beeren von den Büschen und leg sie in den Korb neben dem Feuer', 'Fellknäuel mögen kein Licht: Sie stehlen nur aus dem Korb, wenn das Licht ihn nicht erreicht, und aus deinen Taschen im Dunkeln', 'Halte das Feuer bis Sonnenaufgang! Mehr Beeren im Korb = mehr Sterne'], helpTouch: ['Tippen und halten — der Camper läuft dorthin. 🔥 — Fackel schwenken', 'Das Feuer brennt herunter und das Licht schrumpft — hol Holz (bis zu 3 auf einmal)', 'Pflück Beeren und leg sie in den Korb neben dem Feuer', 'Fellknäuel stehlen nur aus dem Korb, wenn das Licht ihn nicht erreicht', 'Halte das Feuer bis Sonnenaufgang! Mehr Beeren im Korb = mehr Sterne'], nightN: 'Nacht {n}', tip1: 'Holz ins Feuer, Beeren in den Korb', tip2: 'Schwenk die Fackel (Leertaste), wenn ein Fellknäuel kommt', tip3: 'Vorsicht, Wind — er frisst das Feuer schnell', tip4: 'Das Holz liegt heute weiter weg. Plane deinen Weg!', tip5: 'Die längsten Nächte. Du schaffst das!', gust: 'Windstoß! 🌬', fireOut: 'Das Feuer ist aus…', tryNight: 'Versuch Nacht {n} noch einmal', low: 'Das Feuer wird schwach!', hehe: 'Hihi!', hey: 'He!', drop: 'Fallen gelassen!', dawnT: 'Sonnenaufgang! Du hast die Nacht geschafft', berries: 'Beeren', fire: 'Feuer', wood: 'Holz', res: 'Beeren im Korb: {b} · gestohlen: {s}', need: 'Ziel: {a} für zwei Sterne, {b} für drei' },
  };

  // ----- בוט לבדיקות: הולך כמו שחקן (דרך נקודת היעד של המגע) ומנופף בלפיד -----
  function botThink(g, S) {
    const p = S.p;
    if (S.over || S.won) return;
    const near = S.crit.find(c => c.away <= 0 && Math.hypot(c.x - p.x, c.y - p.y) < 90);
    if (near && S.torch <= 0) g.hits.add('Space');
    const nearest = arr => arr.reduce((b, o) => (!b || Math.hypot(o.x - p.x, o.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? o : b), null);
    let tgt = null;
    if (p.wood >= MAX_WOOD || (p.wood > 0 && S.fuel < 50)) tgt = { x: FX, y: FY + 30 };
    else if (S.fuel < 78 && S.wood.length) tgt = nearest(S.wood);
    else if (p.berry >= 3 || (p.berry > 0 && !S.bushes.some(b => b.berries))) tgt = BASKET;
    else if (S.drops.length) tgt = nearest(S.drops);
    else { const bs = S.bushes.filter(b => b.berries > 0); tgt = bs.length ? nearest(bs) : p.wood ? { x: FX, y: FY + 30 } : nearest(S.wood); }
    if (tgt) S.goto = { x: tgt.x, y: tgt.y, hold: true, bot: true };
  }

  GK.register('night-camp', {
    w: W, h: H, bg: '#0d1424', accent: '#ffb347',
    levels: 10,
    touch: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶'], null, ['Space', '🔥']],
    text: TXT,

    init(g) {
      const n = g.demo ? 3 : g.level;
      g.s = newState(g, n);
      if (g.demo) { const S = g.s; S.t = 1200; S.fuel = 55; S.basket = 6; S.p.x = FX + 150; S.p.y = FY - 120; S.p.wood = 2; S.intro = 0; for (const c of S.crit) { c.away = 0; const a = Math.random() * 6; c.x = FX + Math.cos(a) * 260; c.y = FY + Math.sin(a) * 200; } }
    },

    step(g) {
      const S = g.s;
      S.t++;
      if (S.intro > 0) S.intro--;
      if (S.torch > 0) S.torch--;
      if (S.torchFx > 0) S.torchFx--;
      for (const b of S.bushes) if (b.berries < 3 && ++b.grow > 540) { b.grow = 0; b.berries++; }
      if (!S.over && !S.won) {
        movePlayer(g, S);
        if (g.hit('Space') || g.hit('Enter')) wave(g, S);
        interact(g, S);
        burn(g, S);
        if (S.t >= S.C.len) {
          S.won = true;
          const b = S.basket, stars = b >= S.C.goal3 ? 3 : b >= S.C.goal2 ? 2 : 1;
          g.sfx('win'); g.msg(g.t('dawnT'), 1600, '#ffc94d');
          g.burst(FX, FY - 20, { n: 50, color: ['#ffd166', '#ff922b', '#fff3bf', '#ffb3c6'], speed: 5, life: 60, gravity: -0.02 });
          g.after(1.8, () => { if (g.s === S) g.completeLevel(stars, { text: g.t('res', { b, s: S.stolen }) }); });
        }
      }
      for (const c of S.crit) critStep(g, S, c);
      // ניצוצות מהמדורה
      if (S.fuel > 0 && Math.random() < 0.25 + S.fuel / 200) S.sparks.push({ x: FX + (Math.random() - 0.5) * 20, y: FY - 20, vx: (Math.random() - 0.5) * 0.8 + (S.gust > 0 ? S.gustDir * 1.5 : 0), vy: -1 - Math.random() * 1.5, life: 40 + Math.random() * 30 });
      for (let i = S.sparks.length - 1; i >= 0; i--) { const s = S.sparks[i]; s.x += s.vx; s.y += s.vy; s.vx += (Math.random() - 0.5) * 0.2; if (--s.life <= 0) S.sparks.splice(i, 1); }
      const left = Math.max(0, Math.ceil((S.C.len - S.t) / 60));
      g.hud([[g.t('level'), S.n], [g.t('fire'), Math.round(S.fuel) + '%', S.fuel < 25 ? '#ff6b6b' : '#ffb347'], [g.t('berries'), S.basket + ' / ' + S.C.goal3, '#ff8fab'], ['☀', Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')]]);
    },

    idle(g) { const S = g.s; if (!S) return; S.t++; for (const c of S.crit) { c.ph += 0.1; } if (Math.random() < 0.5) S.sparks.push({ x: FX + (Math.random() - 0.5) * 20, y: FY - 20, vx: (Math.random() - 0.5) * 0.8, vy: -1 - Math.random(), life: 50 }); for (let i = S.sparks.length - 1; i >= 0; i--) { const s = S.sparks[i]; s.x += s.vx; s.y += s.vy; if (--s.life <= 0) S.sparks.splice(i, 1); } },

    bot(g) { if (g.s) botThink(g, g.s); },

    onPause(g) { if (g.s) g.s.goto = null; },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      if (type === 'down') {
        // נגיעה ישירות על החניך = לפיד
        if (Math.hypot(p.x - S.p.x, p.y - S.p.y) < 26) { wave(g, S); return; }
        S.goto = { x: p.x, y: p.y, hold: true, id: p.id };
      } else if (type === 'move' && S.goto && S.goto.id === p.id) { S.goto.x = p.x; S.goto.y = p.y; }
      else if (type === 'up' && S.goto && S.goto.id === p.id) S.goto.hold = false;
    },

    draw(g, ctx) { if (g.s) drawScene(g, ctx, g.s); },

    cover(ctx, w, h, k) {
      const S = newState({}, 3);
      S.t = 1500; S.fuel = 70; S.basket = 7; S.p.x = FX + 120; S.p.y = FY - 40; S.p.wood = 2; S.p.dir = -1; S.intro = 0;
      S.crit.forEach((c, i) => { c.away = 0; c.x = [FX - 300, FX + 290, FX + 230][i % 3]; c.y = [FY + 150, FY - 170, FY + 200][i % 3]; c.ph = i; });
      for (let i = 0; i < 40; i++) S.sparks.push({ x: FX + (Math.random() - 0.5) * 30, y: FY - 30 - Math.random() * 110, life: 20 + Math.random() * 40 });
      const fake = Object.assign(Object.create(k), { demo: true, t: key => k.t(key) });
      ctx.save();
      const sc = w / W;
      ctx.scale(sc, sc);
      ctx.translate(0, -(H * sc - h) / 2 / sc);
      drawScene(fake, ctx, S);
      ctx.restore();
    },
  });
})();
