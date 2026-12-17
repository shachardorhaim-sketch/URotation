// ============================================================
//  האקווריום הקטן — משחק 2D של URotation (המנוע: g2d/kit.js)
//  אקווריום נעים: מקישים במים כדי לפזר אוכל, הדגים גדלים ומפילים מטבעות,
//  מנקים אצות מהזכוכית, וקונים דגים וקישוטים חדשים. בכל שלב יש יעדים,
//  והאקווריום כולו (דגים, קישוטים ומטבעות) נשמר עם g.save.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2, DT = 1 / 60;
  const W = 800, H = 600;
  const TANK = { x: 14, y: 56, w: 772, h: 530 };
  const TOP = 92, SAND = 520;            // פני המים ושורת החול
  const MAX_FISH = 12, MAX_FOOD = 7, MAX_ALGAE = 16;
  const SHOP_BTN = { x: 704, y: 470, r: 34 };
  const FEED_BTN = { x: 704, y: 386, r: 28 };
  const DECO_X = [120, 230, 330, 470, 560, 650, 180, 400];

  // ---------- דגים וקישוטים ----------
  const FISH = {
    gold: { cost: 10, lv: 1, val: 1, every: 9, len: 46, body: '#ffa23a', belly: '#ffd27a', fin: '#ff7b1c', kind: 'fish' },
    stripe: { cost: 25, lv: 1, val: 2, every: 9, len: 44, body: '#ff7a1a', belly: '#ffb35c', fin: '#ff5a00', kind: 'fish', stripes: true },
    blue: { cost: 50, lv: 3, val: 3, every: 10, len: 52, body: '#2f7dff', belly: '#7fb6ff', fin: '#ffd23f', kind: 'fish', tang: true },
    puffer: { cost: 80, lv: 5, val: 5, every: 11, len: 44, body: '#ffd84d', belly: '#fff3b8', fin: '#e0a800', kind: 'puffer' },
    angel: { cost: 120, lv: 6, val: 6, every: 11, len: 48, body: '#e8eef5', belly: '#ffffff', fin: '#2a2f3a', kind: 'angel' },
    seahorse: { cost: 200, lv: 8, val: 10, every: 12, len: 50, body: '#ff8fb8', belly: '#ffd0e2', fin: '#ff5f97', kind: 'seahorse' },
    jelly: { cost: 160, lv: 9, val: 8, every: 12, len: 46, body: '#d59bff', belly: '#f3dcff', fin: '#b56bff', kind: 'jelly' },
    rainbow: { cost: 250, lv: 10, val: 12, every: 12, len: 54, body: '#7b5cff', belly: '#ffd6f5', fin: '#ff5fd2', kind: 'fish', rainbow: true },
  };
  const FISH_IDS = Object.keys(FISH);
  const DECO = {
    plant: { cost: 15, lv: 1 }, shell: { cost: 20, lv: 2 }, coral: { cost: 40, lv: 4 },
    bubbler: { cost: 35, lv: 5 }, castle: { cost: 60, lv: 6 }, chest: { cost: 90, lv: 8 },
  };
  const DECO_IDS = Object.keys(DECO);

  // יעדים לכל שלב: [סוג, כמה]
  const LEVELS = [
    [['feed', 5], ['coins', 10]],
    [['clean', 5], ['coins', 25]],
    [['buy', 1], ['adult', 1]],
    [['deco', 1], ['coins', 40]],
    [['species', 2], ['feed', 15]],
    [['adult', 3], ['clean', 10]],
    [['fish', 6], ['coins', 80]],
    [['deco', 3], ['species', 3]],
    [['coins', 150], ['adult', 5]],
    [['species', 4], ['deco', 4]],
    [['fish', 9], ['coins', 250]],
    [['species', 6], ['deco', 6], ['adult', 8]],
  ];
  const NLV = LEVELS.length;
  const STAGE_XP = [0, 4, 10];               // תינוק → צעיר → בוגר
  const stageOf = f => (f.xp >= STAGE_XP[2] ? 2 : f.xp >= STAGE_XP[1] ? 1 : 0);
  const scaleOf = f => [0.7, 0.85, 1][stageOf(f)];

  // ---------- שמירה ----------
  function defaultTank() { return { coins: 15, fish: [{ sp: 'gold', xp: 2 }, { sp: 'gold', xp: 0 }], deco: [] }; }
  function loadTank(g) {
    const d = g.load('tank', null);
    if (!d || !Array.isArray(d.fish)) return defaultTank();
    return { coins: Math.max(0, +d.coins || 0), fish: d.fish.filter(f => FISH[f.sp]).slice(0, MAX_FISH), deco: (d.deco || []).filter(x => DECO[x]).slice(0, DECO_X.length) };
  }
  function saveTank(g) {
    const S = g.s;
    if (g.demo || !S || !S.fish) return;
    g.save('tank', { coins: S.coins, fish: S.fish.map(f => ({ sp: f.sp, xp: f.xp })), deco: S.deco.map(d => d.id) });
  }

  function newFish(sp, xp, x, y) {
    return {
      sp, xp: xp || 0, x: x != null ? x : 120 + Math.random() * 520, y: y != null ? y : TOP + 60 + Math.random() * 300,
      vx: 0, vy: 0, face: Math.random() < 0.5 ? -1 : 1, tx: 0, ty: 0, wt: 0, hunger: 0.55 + Math.random() * 0.3,
      coinT: 3 + Math.random() * FISH[sp].every, ph: Math.random() * TAU, puff: 0, love: 0, born: 0,
    };
  }

  // ---------- יעדים ----------
  function goalValue(S, kind) {
    switch (kind) {
      case 'feed': return S.cnt.feed;
      case 'coins': return S.cnt.coins;
      case 'clean': return S.cnt.clean;
      case 'buy': return S.cnt.buy;
      case 'fish': return S.fish.length;
      case 'adult': return S.fish.filter(f => stageOf(f) === 2).length;
      case 'deco': return S.deco.length;
      case 'species': return new Set(S.fish.map(f => f.sp)).size;
    }
    return 0;
  }
  const goalsDone = S => S.goals.every(([k, n]) => goalValue(S, k) >= n);

  // ---------- פעולות ----------
  function dropFood(g, x, y) {
    const S = g.s;
    if (S.food.length >= MAX_FOOD) { if (S.t - S.warnT > 1.5) { S.warnT = S.t; g.msg(g.t('tooMuch'), 1000, '#ffd6a5'); } g.sfx('error'); return; }
    x = Math.max(TANK.x + 30, Math.min(TANK.x + TANK.w - 30, x));
    for (let k = 0; k < 3; k++) S.food.push({ x: x + (k - 1) * 9 + (Math.random() - 0.5) * 6, y: Math.max(TOP + 4, Math.min(y, SAND - 40)) - k * 5, vy: 0.5, rest: 0, sway: Math.random() * TAU });
    g.burst(x, Math.max(TOP + 4, y), { n: 6, color: ['#c98a4b', '#e9b77a'], speed: 1.2, life: 18, gravity: 0.04 });
    g.sfx('splash');
  }
  function collectCoin(g, c) {
    const S = g.s;
    c.dead = true;
    S.coins += c.val; S.cnt.coins += c.val;
    g.float(c.x, c.y - 16, '+' + c.val, { color: c.kind === 'gem' ? '#a5f3ff' : '#ffd84d', size: 22 });
    g.burst(c.x, c.y, { n: 10, color: c.kind === 'gem' ? ['#a5f3ff', '#ffffff'] : ['#ffd84d', '#fff6c4'], speed: 2.5, life: 24, gravity: 0 });
    g.sfx('coin', { p: c.kind === 'gem' ? 1.3 : 1 });
    S.coinPop = 1;
  }
  function scrub(g, a, power) {
    const S = g.s;
    a.r -= power;
    g.burst(a.x, a.y, { n: 4, color: ['#7fe07f', '#c8ffc8', '#ffffff'], speed: 1.6, life: 18, gravity: 0.02 });
    if (a.r < 5) {
      a.dead = true; S.cnt.clean++;
      g.sfx('pop', { p: 1.3 });
      g.burst(a.x, a.y, { n: 10, color: ['#ffffff', '#c9f6ff'], speed: 2, life: 26, gravity: -0.03 });
    } else g.noise({ f: 3000, f2: 1500, dur: 0.06, vol: 0.05, filter: 'bandpass' });
  }
  function buyFish(g, sp) {
    const S = g.s, F = FISH[sp];
    if (S.level < F.lv) { g.sfx('error'); g.msg(g.t('fromLevel', { n: F.lv }), 1000, '#ffd6a5'); return false; }
    if (S.fish.length >= MAX_FISH) { g.sfx('error'); g.msg(g.t('tankFull'), 1000, '#ffd6a5'); return false; }
    if (S.coins < F.cost) { g.sfx('error'); g.msg(g.t('noMoney'), 900, '#ffd6a5'); return false; }
    S.coins -= F.cost; S.cnt.buy++;
    const f = newFish(sp, 0, W / 2, TOP + 10); f.vy = 3; f.born = 1;
    S.fish.push(f);
    g.sfx('power'); g.burst(W / 2, TOP + 20, { n: 24, color: [F.body, F.belly, '#ffffff'], speed: 3, life: 36 });
    g.msg(g.t('welcome', { name: g.t('f_' + sp) }), 1200, '#c9f6ff');
    saveTank(g);
    return true;
  }
  function buyDeco(g, id) {
    const S = g.s, D = DECO[id];
    if (S.deco.some(d => d.id === id)) { g.sfx('error'); return false; }
    if (S.level < D.lv) { g.sfx('error'); g.msg(g.t('fromLevel', { n: D.lv }), 1000, '#ffd6a5'); return false; }
    if (S.coins < D.cost) { g.sfx('error'); g.msg(g.t('noMoney'), 900, '#ffd6a5'); return false; }
    S.coins -= D.cost;
    S.deco.push({ id, x: DECO_X[S.deco.length % DECO_X.length], t: 0, open: 0 });
    g.sfx('power');
    const d = S.deco[S.deco.length - 1];
    g.burst(d.x, SAND - 20, { n: 26, color: ['#fff6c4', '#ffd84d', '#c9f6ff'], speed: 3, life: 36 });
    saveTank(g);
    return true;
  }

  // ---------- סימולציה ----------
  function stepFish(g, S) {
    const clean = 1 - S.algae.length / MAX_ALGAE;
    const decoBonus = 1 + S.deco.length * 0.06;
    for (const f of S.fish) {
      const F = FISH[f.sp], sc = scaleOf(f);
      f.ph += DT;
      f.hunger = Math.max(0, f.hunger - DT / 32);
      if (f.love > 0) f.love -= DT;
      if (f.puff > 0) f.puff -= DT;
      // מטרה: אוכל קרוב כשרעבים, אחרת שיטוט
      let tx = f.tx, ty = f.ty, speed = F.kind === 'seahorse' || F.kind === 'jelly' ? 0.7 : 1.15;
      let chase = null;
      if (f.hunger < 0.7 && S.food.length) {
        let bd = 1e9;
        for (const p of S.food) { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < bd) { bd = d; chase = p; } }
        if (chase) { tx = chase.x; ty = chase.y; speed *= 1.9; }
      }
      if (!chase) {
        f.wt -= DT;
        if (f.wt <= 0 || Math.hypot(f.tx - f.x, f.ty - f.y) < 20) {
          f.tx = TANK.x + 60 + Math.random() * (TANK.w - 120);
          f.ty = TOP + 40 + Math.random() * (SAND - TOP - 90);
          f.wt = 3 + Math.random() * 4;
        }
        tx = f.tx; ty = f.ty;
      }
      const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1;
      const want = Math.min(speed, d / 18) * (f.hunger <= 0 ? 0.6 : 1);
      f.vx += (dx / d * want - f.vx) * 0.05;
      f.vy += (dy / d * want * 0.7 - f.vy) * 0.05;
      if (F.kind === 'jelly') f.vy += Math.sin(f.ph * 2.5) * 0.03;
      if (f.born > 0) { f.born -= DT; f.vy *= 0.97; }
      f.x += f.vx; f.y += f.vy;
      f.x = Math.max(TANK.x + 30, Math.min(TANK.x + TANK.w - 30, f.x));
      f.y = Math.max(TOP + 14, Math.min(SAND - 14, f.y));
      if (Math.abs(f.vx) > 0.15) f.face = f.vx > 0 ? 1 : -1;
      // אוכלים
      if (chase && Math.hypot(chase.x - f.x - f.face * F.len * sc * 0.4, chase.y - f.y) < 16 + sc * 10) {
        chase.dead = true;
        S.food = S.food.filter(p => !p.dead);
        f.hunger = Math.min(1, f.hunger + 0.28);
        const before = stageOf(f);
        f.xp++;
        S.cnt.feed++;
        g.sfx('pop', { p: 1.6 + Math.random() * 0.3 });
        if (stageOf(f) > before) {
          g.float(f.x, f.y - 30, g.t(stageOf(f) === 2 ? 'grewAdult' : 'grew'), { color: '#c9f6ff', size: 20, life: 70 });
          g.burst(f.x, f.y, { n: 20, color: ['#ffffff', F.body, '#c9f6ff'], speed: 2.6, life: 32 });
          g.sfx('score');
        }
      }
      // מטבעות: רק דג שאינו תינוק ואינו רעב
      if (stageOf(f) > 0 && f.hunger > 0) {
        f.coinT -= DT * (0.55 + 0.45 * clean) * decoBonus;
        if (f.coinT <= 0) {
          f.coinT = F.every * (0.85 + Math.random() * 0.3);
          const val = F.val * (stageOf(f) === 2 ? 2 : 1);
          S.coinsF.push({ x: f.x, y: f.y + 6, vy: 0.4, val, kind: f.sp === 'rainbow' ? 'gem' : val >= 6 ? 'gold' : 'silver', rest: 0, spin: Math.random() * TAU });
          g.sfx('tick', { p: 1.2 });
        }
      }
    }
  }
  function stepWorld(g, S) {
    // אוכל שוקע
    for (const p of S.food) {
      if (p.y < SAND - 6) { p.y += p.vy; p.sway += DT * 3; p.x += Math.sin(p.sway) * 0.25; }
      else { p.rest += DT; if (p.rest > 5) { p.dead = true; S.dirt += 1; } }
    }
    S.food = S.food.filter(p => !p.dead);
    // מטבעות שוקעים ונעלמים אחרי זמן על החול
    for (const c of S.coinsF) {
      c.spin += DT * 4;
      if (c.y < SAND - 8) c.y += c.vy; else { c.rest += DT; if (c.rest > 8) c.dead = true; }
    }
    S.coinsF = S.coinsF.filter(c => !c.dead);
    // אצות על הזכוכית
    S.algT -= DT * (0.6 + S.fish.length * 0.12 + S.dirt * 0.25);
    if (S.algT <= 0) {
      S.algT = 6;
      S.dirt = Math.max(0, S.dirt - 1);
      if (S.algae.length < MAX_ALGAE) {
        S.algae.push({ x: TANK.x + 40 + Math.random() * (TANK.w - 160), y: TOP + 30 + Math.random() * (SAND - TOP - 70), r: 6, max: 18 + Math.random() * 14, seed: Math.random() * 100 });
      }
    }
    for (const a of S.algae) if (a.r < a.max) a.r += DT * 2.2;
    S.algae = S.algae.filter(a => !a.dead);
    // קישוטים: תיבת אוצר שנפתחת ומפילה מטבע זהב
    for (const d of S.deco) {
      d.t += DT;
      if (d.id === 'chest') {
        if (d.t > 14) { d.t = 0; d.open = 1.6; S.coinsF.push({ x: d.x, y: SAND - 40, vy: -1.2, val: 10, kind: 'gold', rest: 0, spin: 0 }); g.sfx('coin', { p: 0.8 }); }
        if (d.open > 0) d.open -= DT;
      }
      if ((d.id === 'bubbler' || d.id === 'castle') && Math.random() < (d.id === 'bubbler' ? 0.25 : 0.05)) S.bubbles.push({ x: d.x + (Math.random() - 0.5) * 8, y: SAND - (d.id === 'castle' ? 90 : 26), r: 2 + Math.random() * 4, vy: 0.8 + Math.random() * 0.8 });
    }
    if (Math.random() < 0.08) S.bubbles.push({ x: TANK.x + 30 + Math.random() * (TANK.w - 60), y: SAND, r: 1.5 + Math.random() * 2.5, vy: 0.6 + Math.random() * 0.6 });
    for (const b of S.bubbles) { b.y -= b.vy; b.x += Math.sin(b.y * 0.05) * 0.3; }
    S.bubbles = S.bubbles.filter(b => b.y > TOP);
    if (S.bubbles.length > 140) S.bubbles.splice(0, S.bubbles.length - 140);
  }

  // ---------- פגיעה ----------
  const near = (a, x, y, r) => Math.hypot(a.x - x, a.y - y) < r;
  function shopLayout(S) {
    const P = { x: 110, y: 100, w: 580, h: 410 };
    const ids = S.shopTab === 0 ? FISH_IDS : DECO_IDS;
    const cols = S.shopTab === 0 ? 4 : 3, cw = (P.w - 40) / cols, ch = 150;
    const cards = ids.map((id, i) => ({ id, x: P.x + 20 + (i % cols) * cw + 6, y: P.y + 86 + Math.floor(i / cols) * (ch + 10), w: cw - 12, h: ch }));
    return { P, cards, tabs: [{ x: P.x + 20, y: P.y + 20, w: 200, h: 46 }, { x: P.x + 230, y: P.y + 20, w: 200, h: 46 }], close: { x: P.x + P.w - 30, y: P.y + 30, r: 22 } };
  }
  function tapShop(g, x, y) {
    const S = g.s, L = shopLayout(S);
    if (Math.hypot(x - L.close.x, y - L.close.y) < L.close.r + 6 || x < L.P.x || x > L.P.x + L.P.w || y < L.P.y || y > L.P.y + L.P.h) { S.shop = false; g.sfx('click'); return; }
    L.tabs.forEach((b, i) => { if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h && S.shopTab !== i) { S.shopTab = i; S.shopSel = 0; g.sfx('click'); } });
    L.cards.forEach((c, i) => { if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) { S.shopSel = i; if (S.shopTab === 0) buyFish(g, c.id); else buyDeco(g, c.id); } });
  }
  function tapTank(g, x, y) {
    const S = g.s;
    if (Math.hypot(x - SHOP_BTN.x, y - SHOP_BTN.y) < SHOP_BTN.r + 6) { S.shop = true; S.shopSel = 0; g.sfx('click'); return; }
    if (Math.hypot(x - FEED_BTN.x, y - FEED_BTN.y) < FEED_BTN.r + 6) { dropFood(g, 160 + Math.random() * 400, TOP + 10); return; }
    for (const c of S.coinsF) if (near(c, x, y, 30)) { collectCoin(g, c); S.coinsF = S.coinsF.filter(k => !k.dead); return; }
    for (const a of S.algae) if (near(a, x, y, a.r + 12)) { scrub(g, a, 9); S.algae = S.algae.filter(k => !k.dead); S.scrubbing = true; return; }
    for (const f of S.fish) {
      const sc = scaleOf(f);
      if (Math.abs(f.x - x) < FISH[f.sp].len * sc * 0.6 && Math.abs(f.y - y) < 22 * sc + 6 && f.hunger > 0.6) {
        f.love = 1.2; if (f.sp === 'puffer') f.puff = 1.5;
        g.float(f.x, f.y - 26, '♥', { color: '#ff8fb8', size: 22 }); g.sfx('bounce', { p: 1.6 });
        return;
      }
    }
    if (y > TOP - 30 && y < SAND) dropFood(g, x, y);
  }

  // ---------- ציור ----------
  function drawWater(U, ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#3ec5e8'); gr.addColorStop(0.5, '#1c7fb8'); gr.addColorStop(1, '#0d4a7a');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // קרני אור
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const x = w * (0.1 + i * 0.17) + Math.sin(t * 0.4 + i) * 20;
      const lg = ctx.createLinearGradient(0, 0, 0, h * 0.8);
      lg.addColorStop(0, 'rgba(200,245,255,.16)'); lg.addColorStop(1, 'rgba(200,245,255,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x + 110, h * 0.85); ctx.lineTo(x + 30, h * 0.85); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // סלעים רחוקים
    ctx.fillStyle = 'rgba(8,50,90,.55)';
    ctx.beginPath(); ctx.moveTo(0, h * 0.86);
    for (let x = 0; x <= w; x += 40) ctx.lineTo(x, h * 0.76 + Math.sin(x * 0.012) * h * 0.05 + Math.sin(x * 0.04) * 10);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  }
  function drawSand(ctx, x0, w, y, h) {
    const sg = ctx.createLinearGradient(0, y - 10, 0, y + h);
    sg.addColorStop(0, '#f3d9a0'); sg.addColorStop(1, '#c99a5b');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.moveTo(x0, y + h);
    for (let x = x0; x <= x0 + w; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.03) * 5 + Math.sin(x * 0.011) * 4);
    ctx.lineTo(x0 + w, y + h); ctx.fill();
    ctx.fillStyle = 'rgba(140,100,50,.35)';
    for (let i = 0; i < 70; i++) { const px = x0 + (i * 97.3) % w, py = y + 10 + (i * 37.1) % (h - 10); ctx.beginPath(); ctx.arc(px, py, 1.5 + (i % 3), 0, TAU); ctx.fill(); }
    // חלוקי נחל
    const cols = ['#e8a87c', '#b8c4d6', '#f4f0e6', '#d9b38c'];
    for (let i = 0; i < 18; i++) { ctx.fillStyle = cols[i % 4]; ctx.beginPath(); ctx.ellipse(x0 + (i * 173.7) % w, y + 18 + (i * 13) % 30, 7 + (i % 3) * 2, 5, 0, 0, TAU); ctx.fill(); }
  }
  function drawFish(U, ctx, sp, x, y, size, face, t, o) {
    o = o || {};
    const F = FISH[sp], L = F.len * size;
    ctx.save(); ctx.translate(x, y);
    if (F.kind === 'jelly') return drawJelly(U, ctx, F, L, t, o);
    if (F.kind === 'seahorse') { ctx.scale(face, 1); return drawSeahorse(U, ctx, F, L, t, o); }
    ctx.scale(face, 1);
    const wag = Math.sin(t * 9) * 0.25;
    if (F.kind === 'puffer') {
      const p = Math.max(0, Math.min(1, o.puff || 0)), r = L * (0.42 + p * 0.22);
      ctx.fillStyle = F.fin;
      ctx.save(); ctx.translate(-r * 0.95, 0); ctx.rotate(wag); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.5, -r * 0.35); ctx.lineTo(-r * 0.5, r * 0.35); ctx.fill(); ctx.restore();
      if (p > 0.05) { ctx.strokeStyle = '#c99400'; ctx.lineWidth = 2; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r + 7 * p), Math.sin(a) * (r + 7 * p)); ctx.stroke(); } }
      const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
      bg.addColorStop(0, F.belly); bg.addColorStop(1, F.body);
      ctx.fillStyle = bg; U.circle(ctx, 0, 0, r); ctx.fill();
      ctx.fillStyle = 'rgba(150,100,20,.45)';
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(-r * 0.4 + (k % 3) * r * 0.35, -r * 0.45 + Math.floor(k / 3) * r * 0.28, r * 0.07, 0, TAU); ctx.fill(); }
      eye(U, ctx, r * 0.45, -r * 0.18, r * 0.2, o);
      ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(r * 0.72, r * 0.12, r * 0.1, -0.5, 1.6); ctx.stroke();
      ctx.restore(); return;
    }
    const bh = L * (F.kind === 'angel' ? 0.62 : 0.5);
    // זנב
    ctx.save(); ctx.translate(-L * 0.42, 0); ctx.rotate(wag);
    ctx.fillStyle = F.tang ? '#ffd23f' : F.fin;
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(-L * 0.2, -bh * 0.9, -L * 0.3, -bh * 0.75); ctx.quadraticCurveTo(-L * 0.18, 0, -L * 0.3, bh * 0.75); ctx.quadraticCurveTo(-L * 0.2, bh * 0.9, 4, 0); ctx.fill();
    ctx.restore();
    // סנפירים
    ctx.fillStyle = F.fin;
    if (F.kind === 'angel') {
      ctx.beginPath(); ctx.moveTo(-L * 0.1, -bh * 0.4); ctx.quadraticCurveTo(-L * 0.05, -bh * 1.6, -L * 0.4, -bh * 1.5); ctx.lineTo(L * 0.2, -bh * 0.3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-L * 0.1, bh * 0.4); ctx.quadraticCurveTo(-L * 0.05, bh * 1.6, -L * 0.4, bh * 1.5); ctx.lineTo(L * 0.2, bh * 0.3); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-L * 0.2, -bh * 0.35); ctx.quadraticCurveTo(0, -bh * 0.95, L * 0.15, -bh * 0.4); ctx.fill();
    }
    // גוף
    const bg = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
    if (F.rainbow) { bg.addColorStop(0, '#5b8cff'); bg.addColorStop(0.35, '#b06bff'); bg.addColorStop(0.65, '#ff6fc8'); bg.addColorStop(1, '#ffd36b'); }
    else { bg.addColorStop(0, U.shade(F.body, -0.1)); bg.addColorStop(0.6, F.body); bg.addColorStop(1, F.belly); }
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 0, L * 0.5, bh / 2, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, L * 0.5, bh / 2, 0, 0, TAU); ctx.clip();
    if (F.stripes) {
      for (const sx of [L * 0.18, -L * 0.12, -L * 0.38]) { ctx.fillStyle = '#1b1b1b'; ctx.fillRect(sx - 5.5, -bh, 11, bh * 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 4, -bh, 8, bh * 2); }
    }
    if (F.tang) { ctx.fillStyle = '#10204a'; ctx.beginPath(); ctx.ellipse(-L * 0.05, -bh * 0.12, L * 0.36, bh * 0.16, -0.15, 0, TAU); ctx.fill(); }
    if (F.kind === 'angel') { ctx.fillStyle = 'rgba(30,35,50,.85)'; for (const sx of [L * 0.18, -L * 0.08, -L * 0.32]) ctx.fillRect(sx - 3, -bh, 6, bh * 2); }
    if (F.rainbow) { ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(-L * 0.3 + k * L * 0.1, -bh * 0.1 + (k % 2) * 5, 3, 0, TAU); ctx.fill(); } }
    ctx.restore();
    // סנפיר צד
    ctx.fillStyle = U.shade(F.fin, 0.15); ctx.globalAlpha = 0.85;
    ctx.save(); ctx.translate(L * 0.02, bh * 0.12); ctx.rotate(0.5 + Math.sin(t * 6) * 0.3); ctx.beginPath(); ctx.ellipse(-L * 0.08, 0, L * 0.12, bh * 0.14, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.globalAlpha = 1;
    eye(U, ctx, L * 0.28, -bh * 0.08, Math.max(3, bh * 0.17), o);
    ctx.strokeStyle = 'rgba(60,20,0,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(L * 0.42, bh * 0.08, 3, 0.2, 1.8); ctx.stroke();
    ctx.restore();
  }
  function eye(U, ctx, x, y, r, o) {
    ctx.fillStyle = '#fff'; U.circle(ctx, x, y, r); ctx.fill();
    if (o.love > 0) { ctx.fillStyle = '#ff5f97'; ctx.font = (r * 1.8 | 0) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♥', x, y + 1); return; }
    ctx.fillStyle = '#14202e'; U.circle(ctx, x + r * 0.2, y + (o.sad ? r * 0.25 : 0), r * 0.58); ctx.fill();
    ctx.fillStyle = '#fff'; U.circle(ctx, x + r * 0.05, y - r * 0.25, r * 0.22); ctx.fill();
    if (o.sad) { ctx.strokeStyle = '#14202e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - r, y - r * 0.9); ctx.lineTo(x + r, y - r * 1.3); ctx.stroke(); }
  }
  function drawJelly(U, ctx, F, L, t, o) {
    const pulse = 1 + Math.sin(t * 2.5) * 0.08, r = L * 0.42;
    ctx.strokeStyle = 'rgba(220,170,255,.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let k = 0; k < 5; k++) {
      const x0 = -r * 0.7 + k * r * 0.35;
      ctx.beginPath(); ctx.moveTo(x0, r * 0.2);
      for (let s = 1; s <= 6; s++) ctx.lineTo(x0 + Math.sin(t * 3 + k + s * 0.8) * 4, r * 0.2 + s * L * 0.11);
      ctx.stroke();
    }
    const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.5, 2, 0, 0, r * 1.2);
    bg.addColorStop(0, '#fff0ff'); bg.addColorStop(1, 'rgba(190,120,255,.85)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, r * pulse, r * 0.85 / pulse, 0, Math.PI, 0); ctx.quadraticCurveTo(0, r * 0.45, -r * pulse, 0); ctx.fill();
    eye(U, ctx, -r * 0.3, -r * 0.25, r * 0.18, o); eye(U, ctx, r * 0.3, -r * 0.25, r * 0.18, o);
    ctx.fillStyle = 'rgba(255,120,180,.5)'; ctx.beginPath(); ctx.ellipse(-r * 0.55, -r * 0.02, r * 0.12, r * 0.07, 0, 0, TAU); ctx.ellipse(r * 0.55, -r * 0.02, r * 0.12, r * 0.07, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawSeahorse(U, ctx, F, L, t, o) {
    const s = L / 50, b = Math.sin(t * 3) * 2;
    ctx.translate(0, b);
    ctx.strokeStyle = F.body; ctx.lineCap = 'round'; ctx.lineWidth = 12 * s;
    ctx.beginPath(); ctx.moveTo(0, -10 * s); ctx.quadraticCurveTo(-10 * s, 8 * s, -2 * s, 22 * s); ctx.quadraticCurveTo(6 * s, 32 * s, -4 * s, 34 * s); ctx.stroke();
    ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.arc(-6 * s, 31 * s, 5 * s, 0, Math.PI * 1.6); ctx.stroke();
    ctx.fillStyle = F.body; ctx.beginPath(); ctx.ellipse(0, -2 * s, 9 * s, 14 * s, 0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = F.belly; ctx.beginPath(); ctx.ellipse(3 * s, 0, 4 * s, 10 * s, 0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = F.body; ctx.beginPath(); ctx.ellipse(2 * s, -20 * s, 9 * s, 7 * s, 0.2, 0, TAU); ctx.fill();
    ctx.fillRect(8 * s, -21 * s, 10 * s, 5 * s);
    ctx.fillStyle = F.fin; ctx.beginPath(); ctx.moveTo(-8 * s, -6 * s); ctx.lineTo(-16 * s - Math.sin(t * 12) * 2 * s, -2 * s); ctx.lineTo(-8 * s, 4 * s); ctx.fill();
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-4 * s + k * 3 * s, -27 * s); ctx.lineTo(-2 * s + k * 3 * s, -32 * s); ctx.lineTo(0 + k * 3 * s, -27 * s); ctx.fill(); }
    eye(U, ctx, 4 * s, -22 * s, 3.5 * s, o);
    ctx.restore();
  }
  function drawDeco(U, ctx, id, x, y, t, d) {
    ctx.save(); ctx.translate(x, y);
    if (id === 'plant') {
      const cols = ['#2fa84f', '#47c46a', '#1f8a3d'];
      for (let k = 0; k < 6; k++) {
        ctx.strokeStyle = cols[k % 3]; ctx.lineWidth = 7; ctx.lineCap = 'round';
        const h = 70 + (k * 23) % 50, bx = (k - 2.5) * 8;
        ctx.beginPath(); ctx.moveTo(bx, 4);
        for (let s = 1; s <= 6; s++) ctx.lineTo(bx + Math.sin(t * 1.5 + k + s * 0.6) * s * 1.6, 4 - s * h / 6);
        ctx.stroke();
      }
    } else if (id === 'coral') {
      ctx.strokeStyle = '#ff6f8e'; ctx.lineCap = 'round';
      const br = (bx, by, a, len, w, n) => { if (n <= 0) return; const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke(); br(ex, ey, a - 0.45, len * 0.72, w * 0.72, n - 1); br(ex, ey, a + 0.45, len * 0.72, w * 0.72, n - 1); };
      br(0, 6, -Math.PI / 2, 34, 11, 4);
      ctx.fillStyle = '#ffb3c4'; for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.arc((k - 3.5) * 10, -60 - ((k * 17) % 20), 3.5, 0, TAU); ctx.fill(); }
    } else if (id === 'shell') {
      const g2 = ctx.createLinearGradient(0, -36, 0, 4); g2.addColorStop(0, '#ffe3ea'); g2.addColorStop(1, '#ff9eb5');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(-30, 2); ctx.quadraticCurveTo(-34, -36, 0, -38); ctx.quadraticCurveTo(34, -36, 30, 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(200,90,120,.6)'; ctx.lineWidth = 2;
      for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(k * 9, -34 + Math.abs(k) * 3); ctx.stroke(); }
      ctx.fillStyle = '#ffffff'; U.circle(ctx, 22, -4, 6); ctx.fill(); ctx.fillStyle = 'rgba(200,220,255,.8)'; U.circle(ctx, 20, -6, 2); ctx.fill();
    } else if (id === 'castle') {
      const st = '#a7b3c4', dk = '#7d8aa0';
      ctx.fillStyle = st; ctx.fillRect(-44, -70, 88, 74); ctx.fillRect(-56, -100, 30, 104); ctx.fillRect(26, -100, 30, 104);
      ctx.fillStyle = dk; for (const tx of [-56, 26]) for (let k = 0; k < 3; k++) ctx.fillRect(tx + k * 11, -108, 8, 10);
      for (let k = 0; k < 5; k++) ctx.fillRect(-44 + k * 19, -78, 12, 10);
      ctx.fillStyle = '#2b3446'; ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(-14, -30); ctx.arc(0, -30, 14, Math.PI, 0); ctx.lineTo(14, 4); ctx.fill();
      ctx.fillStyle = '#ffe08a'; ctx.fillRect(-46, -80, 8, 12); ctx.fillRect(36, -80, 8, 12);
      ctx.fillStyle = '#ff5f6d'; ctx.beginPath(); ctx.moveTo(-41, -108); ctx.lineTo(-41, -130); ctx.lineTo(-24 + Math.sin(t * 3) * 3, -124); ctx.lineTo(-41, -118); ctx.fill();
      ctx.strokeStyle = '#7d8aa0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-41, -108); ctx.lineTo(-41, -132); ctx.stroke();
    } else if (id === 'chest') {
      const open = d ? Math.max(0, Math.min(1, d.open)) : 0;
      ctx.fillStyle = '#8a5a2b'; U.rr(ctx, -34, -34, 68, 38, 6); ctx.fill();
      ctx.fillStyle = '#c9a227'; ctx.fillRect(-34, -22, 68, 5); ctx.fillRect(-4, -34, 8, 38);
      if (open > 0) { ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.ellipse(0, -34, 28, 8, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.globalAlpha = open * 0.5; ctx.fillStyle = '#fff6c4'; ctx.beginPath(); ctx.moveTo(-20, -34); ctx.lineTo(20, -34); ctx.lineTo(40, -110); ctx.lineTo(-40, -110); ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.translate(0, -34 - open * 12); ctx.scale(1, 1 - open * 0.45);
      ctx.fillStyle = '#9c6a35'; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-34, -22, 0, -24); ctx.quadraticCurveTo(34, -22, 34, 0); ctx.fill();
      ctx.fillStyle = '#c9a227'; ctx.fillRect(-4, -24, 8, 24); ctx.restore();
    } else if (id === 'bubbler') {
      ctx.fillStyle = '#7a8598'; ctx.beginPath(); ctx.ellipse(0, -10, 26, 16, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#95a1b5'; ctx.beginPath(); ctx.ellipse(-6, -16, 12, 7, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a5466'; ctx.beginPath(); ctx.ellipse(0, -24, 6, 3, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawCoin(ctx, c) {
    const w = Math.abs(Math.cos(c.spin)) * 0.7 + 0.3;
    ctx.save(); ctx.translate(c.x, c.y);
    if (c.rest > 5) ctx.globalAlpha = Math.max(0, 1 - (c.rest - 5) / 3) * (Math.floor(c.rest * 6) % 2 ? 0.5 : 1);
    if (c.kind === 'gem') {
      ctx.scale(w, 1); ctx.fillStyle = '#7fe8ff'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(10, -3); ctx.lineTo(0, 11); ctx.lineTo(-10, -3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(4, -3); ctx.lineTo(-4, -3); ctx.fill();
    } else {
      const gold = c.kind === 'gold';
      ctx.scale(w, 1);
      ctx.fillStyle = gold ? '#e0a800' : '#9aa7b8'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
      ctx.fillStyle = gold ? '#ffd84d' : '#dfe6ee'; ctx.beginPath(); ctx.arc(0, -1, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = gold ? '#e0a800' : '#9aa7b8'; ctx.font = '900 10px Heebo, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 0, 0);
    }
    ctx.restore();
  }
  function drawAlgae(ctx, a) {
    ctx.save(); ctx.globalAlpha = 0.85;
    const r = a.r;
    for (let k = 0; k < 6; k++) {
      const an = a.seed + k * 1.1, d = r * 0.45;
      ctx.fillStyle = k % 2 ? 'rgba(70,150,60,.75)' : 'rgba(110,180,70,.7)';
      ctx.beginPath(); ctx.arc(a.x + Math.cos(an) * d, a.y + Math.sin(an) * d * 0.8, r * (0.45 + (k % 3) * 0.12), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawButton(U, ctx, b, kind, t, hot) {
    ctx.save(); ctx.translate(b.x, b.y);
    const s = hot ? 1.08 : 1; ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; U.circle(ctx, 0, 4, b.r); ctx.fill();
    const gr = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.4, 2, 0, 0, b.r);
    gr.addColorStop(0, kind === 'shop' ? '#ffe9a8' : '#ffd0a0'); gr.addColorStop(1, kind === 'shop' ? '#f0a020' : '#d9772e');
    ctx.fillStyle = gr; U.circle(ctx, 0, 0, b.r); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2.5; ctx.stroke();
    if (kind === 'shop') {
      ctx.fillStyle = '#7a3e00'; U.rr(ctx, -14, -8, 28, 22, 4); ctx.fill();
      ctx.strokeStyle = '#7a3e00'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -8, 8, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#ffd84d'; U.circle(ctx, 0, 3, 5); ctx.fill();
    } else {
      ctx.fillStyle = '#7a3e00'; U.rr(ctx, -10, -12, 20, 24, 5); ctx.fill();
      ctx.fillStyle = '#e9b77a'; for (let k = 0; k < 5; k++) U.circle(ctx, -5 + (k % 3) * 5, -4 + Math.floor(k / 3) * 7, 2.2), ctx.fill();
    }
    ctx.restore();
  }
  function drawGoals(g, ctx, S) {
    const x = 26, y = 66, w = 270, lh = 30, h = 40 + S.goals.length * lh;
    ctx.fillStyle = 'rgba(5,30,55,.55)'; g.rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(200,245,255,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    g.text(ctx, g.t('goalsTitle', { n: S.level }), x + w / 2, y + 18, { size: 16, color: '#c9f6ff' });
    S.goals.forEach(([k, n], i) => {
      const v = Math.min(n, goalValue(S, k)), done = v >= n, yy = y + 46 + i * lh;
      ctx.fillStyle = done ? '#43e97b' : 'rgba(255,255,255,.18)'; g.circle(ctx, g.rtl ? x + w - 18 : x + 18, yy, 9); ctx.fill();
      if (done) g.text(ctx, '✓', g.rtl ? x + w - 18 : x + 18, yy + 1, { size: 13, color: '#0b2a14' });
      g.text(ctx, g.t('g_' + k, { a: v, b: n }), g.rtl ? x + w - 36 : x + 36, yy, { size: 16, weight: 700, color: done ? '#9cffb8' : '#ffffff', align: g.rtl ? 'right' : 'left', maxW: w - 50 });
    });
  }
  function drawShop(g, ctx, S, t) {
    const L = shopLayout(S), P = L.P;
    ctx.fillStyle = 'rgba(0,20,40,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#123a5e'; g.rr(ctx, P.x, P.y, P.w, P.h, 22); ctx.fill();
    ctx.strokeStyle = '#7fd8ff'; ctx.lineWidth = 3; ctx.stroke();
    L.tabs.forEach((b, i) => {
      ctx.fillStyle = S.shopTab === i ? '#ffd166' : 'rgba(255,255,255,.1)'; g.rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
      g.text(ctx, g.t(i ? 'decoTab' : 'fishTab'), b.x + b.w / 2, b.y + b.h / 2 + 1, { size: 19, color: S.shopTab === i ? '#3a2400' : '#fff' });
    });
    g.text(ctx, '🪙 ' + S.coins, P.x + P.w - 110, P.y + 43, { size: 22, color: '#ffd84d' });
    ctx.fillStyle = 'rgba(255,255,255,.15)'; g.circle(ctx, L.close.x, L.close.y, L.close.r); ctx.fill();
    g.text(ctx, '✕', L.close.x, L.close.y + 1, { size: 22, color: '#fff' });
    L.cards.forEach((c, i) => {
      const isFish = S.shopTab === 0, D = isFish ? FISH[c.id] : DECO[c.id];
      const locked = S.level < D.lv, owned = !isFish && S.deco.some(d => d.id === c.id), afford = S.coins >= D.cost;
      ctx.fillStyle = S.shopSel === i ? 'rgba(127,216,255,.28)' : 'rgba(255,255,255,.08)'; g.rr(ctx, c.x, c.y, c.w, c.h, 14); ctx.fill();
      if (S.shopSel === i) { ctx.strokeStyle = '#7fd8ff'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.save(); if (locked) ctx.globalAlpha = 0.35;
      if (isFish) drawFish(g, ctx, c.id, c.x + c.w / 2, c.y + 50, 1.05, 1, t + i, {});
      else { ctx.save(); ctx.translate(c.x + c.w / 2, c.y + 84); ctx.scale(0.55, 0.55); drawDeco(g, ctx, c.id, 0, 0, t, { open: 0 }); ctx.restore(); }
      ctx.restore();
      g.text(ctx, g.t((isFish ? 'f_' : 'd_') + c.id), c.x + c.w / 2, c.y + 104, { size: 15, color: '#fff', weight: 700, maxW: c.w - 10 });
      const label = locked ? '🔒 ' + g.t('fromLevel', { n: D.lv }) : owned ? '✓' : '🪙 ' + D.cost;
      g.text(ctx, label, c.x + c.w / 2, c.y + 130, { size: locked ? 13 : 17, color: locked ? '#c9d6e0' : owned ? '#43e97b' : afford ? '#ffd84d' : '#ff9a8a', maxW: c.w - 10 });
    });
    if (S.shopTab === 0) g.text(ctx, g.t('fishCount', { a: S.fish.length, b: MAX_FISH }), P.x + P.w / 2, P.y + P.h - 22, { size: 14, color: 'rgba(255,255,255,.7)', weight: 600 });
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: {
      title: 'האקווריום הקטן', tagline: 'דגים, בועות ומטבעות — אקווריום שגדל איתך',
      help: ['הקש במים כדי לפזר אוכל. דגים שאוכלים גדלים', 'דגים גדולים מפילים מטבעות — הקש עליהם כדי לאסוף', 'נקה אצות ירוקות מהזכוכית בהקשה (הן מאטות את המטבעות)', 'בחנות (שקית) קונים דגים וקישוטים. השלם את היעדים כדי לעבור שלב', 'מקלדת: חצים מזיזים את היד · רווח — פעולה · F אוכל · B חנות'],
      helpTouch: ['הקש במים כדי לפזר אוכל. דגים שאוכלים גדלים', 'דגים גדולים מפילים מטבעות — הקש עליהם כדי לאסוף', 'נקה אצות ירוקות מהזכוכית בהקשה (הן מאטות את המטבעות)', 'בחנות (שקית) קונים דגים וקישוטים. השלם את היעדים כדי לעבור שלב'],
      coins: 'מטבעות', goalsTitle: 'יעדי שלב {n}', fishTab: '🐟 דגים', decoTab: '🏰 קישוטים',
      g_feed: 'האכל דגים {a}/{b}', g_coins: 'אסוף מטבעות {a}/{b}', g_clean: 'נקה אצות {a}/{b}', g_buy: 'קנה דג חדש {a}/{b}', g_fish: 'דגים באקווריום {a}/{b}', g_adult: 'דגים בוגרים {a}/{b}', g_deco: 'קישוטים {a}/{b}', g_species: 'סוגי דגים {a}/{b}',
      f_gold: 'דג זהב', f_stripe: 'דג פסים', f_blue: 'דג כחול', f_puffer: 'דג נפוח', f_angel: 'דג מלאך', f_seahorse: 'סוסון ים', f_jelly: 'מדוזה', f_rainbow: 'דג קשת',
      d_plant: 'צמח ים', d_shell: 'צדף', d_coral: 'אלמוג', d_bubbler: 'אבן בועות', d_castle: 'טירה', d_chest: 'תיבת אוצר',
      tooMuch: 'מספיק אוכל בינתיים!', noMoney: 'אין מספיק מטבעות', tankFull: 'האקווריום מלא', fromLevel: 'משלב {n}', welcome: 'ברוך הבא, {name}!',
      grew: 'גדל!', grewAdult: 'בוגר! ⭐', fishCount: 'דגים: {a}/{b}', levelText: 'זמן: {s} שניות · מטבעות בקופה: {c}',
    },
    en: {
      title: 'The Little Aquarium', tagline: 'Fish, bubbles and coins — a tank that grows with you',
      help: ['Tap the water to drop food. Fish that eat grow bigger', 'Grown fish drop coins — tap them to collect', 'Tap green algae on the glass to clean it (it slows the coins)', 'Buy fish and decorations in the shop (bag). Finish the goals to clear the level', 'Keys: arrows move the hand · Space — action · F food · B shop'],
      helpTouch: ['Tap the water to drop food. Fish that eat grow bigger', 'Grown fish drop coins — tap them to collect', 'Tap green algae on the glass to clean it (it slows the coins)', 'Buy fish and decorations in the shop (bag). Finish the goals to clear the level'],
      coins: 'Coins', goalsTitle: 'Level {n} goals', fishTab: '🐟 Fish', decoTab: '🏰 Decor',
      g_feed: 'Feed fish {a}/{b}', g_coins: 'Collect coins {a}/{b}', g_clean: 'Clean algae {a}/{b}', g_buy: 'Buy a new fish {a}/{b}', g_fish: 'Fish in the tank {a}/{b}', g_adult: 'Grown-up fish {a}/{b}', g_deco: 'Decorations {a}/{b}', g_species: 'Fish kinds {a}/{b}',
      f_gold: 'Goldfish', f_stripe: 'Stripy', f_blue: 'Blue fish', f_puffer: 'Puffer', f_angel: 'Angelfish', f_seahorse: 'Seahorse', f_jelly: 'Jellyfish', f_rainbow: 'Rainbow fish',
      d_plant: 'Sea plant', d_shell: 'Shell', d_coral: 'Coral', d_bubbler: 'Bubble stone', d_castle: 'Castle', d_chest: 'Treasure chest',
      tooMuch: 'That’s enough food for now!', noMoney: 'Not enough coins', tankFull: 'The tank is full', fromLevel: 'Level {n}', welcome: 'Welcome, {name}!',
      grew: 'Grew!', grewAdult: 'All grown up! ⭐', fishCount: 'Fish: {a}/{b}', levelText: 'Time: {s} s · Coins saved: {c}',
    },
    ar: {
      title: 'الحوض الصغير', tagline: 'أسماك وفقاعات وعملات — حوض يكبر معك',
      help: ['المس الماء لتنثر الطعام. الأسماك التي تأكل تكبر', 'الأسماك الكبيرة تُسقط عملات — المسها لتجمعها', 'نظّف الطحالب الخضراء عن الزجاج بلمسة (تبطّئ العملات)', 'في المتجر (الحقيبة) تشتري أسماكاً وزينة. أكمل الأهداف لتنهي المرحلة', 'المفاتيح: الأسهم تحرك اليد · المسافة — فعل · F طعام · B المتجر'],
      helpTouch: ['المس الماء لتنثر الطعام. الأسماك التي تأكل تكبر', 'الأسماك الكبيرة تُسقط عملات — المسها لتجمعها', 'نظّف الطحالب الخضراء عن الزجاج بلمسة (تبطّئ العملات)', 'في المتجر (الحقيبة) تشتري أسماكاً وزينة. أكمل الأهداف لتنهي المرحلة'],
      coins: 'العملات', goalsTitle: 'أهداف المرحلة {n}', fishTab: '🐟 أسماك', decoTab: '🏰 زينة',
      g_feed: 'أطعم الأسماك {a}/{b}', g_coins: 'اجمع العملات {a}/{b}', g_clean: 'نظّف الطحالب {a}/{b}', g_buy: 'اشترِ سمكة جديدة {a}/{b}', g_fish: 'أسماك في الحوض {a}/{b}', g_adult: 'أسماك بالغة {a}/{b}', g_deco: 'زينة {a}/{b}', g_species: 'أنواع الأسماك {a}/{b}',
      f_gold: 'سمكة ذهبية', f_stripe: 'سمكة مخططة', f_blue: 'سمكة زرقاء', f_puffer: 'سمكة منتفخة', f_angel: 'سمكة الملاك', f_seahorse: 'حصان البحر', f_jelly: 'قنديل البحر', f_rainbow: 'سمكة قوس قزح',
      d_plant: 'نبتة بحرية', d_shell: 'صدفة', d_coral: 'مرجان', d_bubbler: 'حجر فقاعات', d_castle: 'قلعة', d_chest: 'صندوق كنز',
      tooMuch: 'يكفي طعام الآن!', noMoney: 'لا تكفي العملات', tankFull: 'الحوض ممتلئ', fromLevel: 'المرحلة {n}', welcome: 'أهلاً، {name}!',
      grew: 'كبرت!', grewAdult: 'صارت بالغة! ⭐', fishCount: 'الأسماك: {a}/{b}', levelText: 'الوقت: {s} ث · العملات المدخرة: {c}',
    },
    es: {
      title: 'El Pequeño Acuario', tagline: 'Peces, burbujas y monedas: un acuario que crece contigo',
      help: ['Toca el agua para echar comida. Los peces que comen crecen', 'Los peces grandes sueltan monedas: tócalas para recogerlas', 'Toca las algas verdes del cristal para limpiarlas (frenan las monedas)', 'En la tienda (bolsa) compras peces y adornos. Cumple las metas para pasar de nivel', 'Teclas: flechas mueven la mano · Espacio, acción · F comida · B tienda'],
      helpTouch: ['Toca el agua para echar comida. Los peces que comen crecen', 'Los peces grandes sueltan monedas: tócalas para recogerlas', 'Toca las algas verdes del cristal para limpiarlas (frenan las monedas)', 'En la tienda (bolsa) compras peces y adornos. Cumple las metas para pasar de nivel'],
      coins: 'Monedas', goalsTitle: 'Metas del nivel {n}', fishTab: '🐟 Peces', decoTab: '🏰 Adornos',
      g_feed: 'Alimenta peces {a}/{b}', g_coins: 'Junta monedas {a}/{b}', g_clean: 'Limpia algas {a}/{b}', g_buy: 'Compra un pez {a}/{b}', g_fish: 'Peces en el acuario {a}/{b}', g_adult: 'Peces adultos {a}/{b}', g_deco: 'Adornos {a}/{b}', g_species: 'Tipos de peces {a}/{b}',
      f_gold: 'Pez dorado', f_stripe: 'Pez rayado', f_blue: 'Pez azul', f_puffer: 'Pez globo', f_angel: 'Pez ángel', f_seahorse: 'Caballito de mar', f_jelly: 'Medusa', f_rainbow: 'Pez arcoíris',
      d_plant: 'Planta marina', d_shell: 'Concha', d_coral: 'Coral', d_bubbler: 'Piedra de burbujas', d_castle: 'Castillo', d_chest: 'Cofre del tesoro',
      tooMuch: '¡Ya hay bastante comida!', noMoney: 'No tienes monedas suficientes', tankFull: 'El acuario está lleno', fromLevel: 'Nivel {n}', welcome: '¡Bienvenido, {name}!',
      grew: '¡Creció!', grewAdult: '¡Ya es adulto! ⭐', fishCount: 'Peces: {a}/{b}', levelText: 'Tiempo: {s} s · Monedas ahorradas: {c}',
    },
    fr: {
      title: 'Le Petit Aquarium', tagline: 'Poissons, bulles et pièces : un aquarium qui grandit avec toi',
      help: ['Touche l’eau pour donner à manger. Les poissons qui mangent grandissent', 'Les grands poissons lâchent des pièces : touche-les pour les ramasser', 'Touche les algues vertes sur la vitre pour nettoyer (elles ralentissent les pièces)', 'Dans la boutique (sac), achète poissons et décors. Remplis les objectifs pour finir le niveau', 'Touches : flèches pour la main · Espace, action · F nourriture · B boutique'],
      helpTouch: ['Touche l’eau pour donner à manger. Les poissons qui mangent grandissent', 'Les grands poissons lâchent des pièces : touche-les pour les ramasser', 'Touche les algues vertes sur la vitre pour nettoyer (elles ralentissent les pièces)', 'Dans la boutique (sac), achète poissons et décors. Remplis les objectifs pour finir le niveau'],
      coins: 'Pièces', goalsTitle: 'Objectifs du niveau {n}', fishTab: '🐟 Poissons', decoTab: '🏰 Décors',
      g_feed: 'Nourris les poissons {a}/{b}', g_coins: 'Ramasse des pièces {a}/{b}', g_clean: 'Nettoie les algues {a}/{b}', g_buy: 'Achète un poisson {a}/{b}', g_fish: 'Poissons dans l’aquarium {a}/{b}', g_adult: 'Poissons adultes {a}/{b}', g_deco: 'Décors {a}/{b}', g_species: 'Sortes de poissons {a}/{b}',
      f_gold: 'Poisson rouge', f_stripe: 'Poisson rayé', f_blue: 'Poisson bleu', f_puffer: 'Poisson-globe', f_angel: 'Poisson-ange', f_seahorse: 'Hippocampe', f_jelly: 'Méduse', f_rainbow: 'Poisson arc-en-ciel',
      d_plant: 'Plante marine', d_shell: 'Coquillage', d_coral: 'Corail', d_bubbler: 'Pierre à bulles', d_castle: 'Château', d_chest: 'Coffre au trésor',
      tooMuch: 'Assez de nourriture pour l’instant !', noMoney: 'Pas assez de pièces', tankFull: 'L’aquarium est plein', fromLevel: 'Niveau {n}', welcome: 'Bienvenue, {name} !',
      grew: 'Il grandit !', grewAdult: 'Adulte ! ⭐', fishCount: 'Poissons : {a}/{b}', levelText: 'Temps : {s} s · Pièces gardées : {c}',
    },
    pt: {
      title: 'O Pequeno Aquário', tagline: 'Peixes, bolhas e moedas: um aquário que cresce com você',
      help: ['Toque na água para jogar comida. Peixes que comem crescem', 'Peixes grandes soltam moedas: toque para recolher', 'Toque nas algas verdes do vidro para limpar (elas atrasam as moedas)', 'Na loja (sacola) você compra peixes e enfeites. Cumpra as metas para passar de fase', 'Teclas: setas movem a mão · Espaço, ação · F comida · B loja'],
      helpTouch: ['Toque na água para jogar comida. Peixes que comem crescem', 'Peixes grandes soltam moedas: toque para recolher', 'Toque nas algas verdes do vidro para limpar (elas atrasam as moedas)', 'Na loja (sacola) você compra peixes e enfeites. Cumpra as metas para passar de fase'],
      coins: 'Moedas', goalsTitle: 'Metas da fase {n}', fishTab: '🐟 Peixes', decoTab: '🏰 Enfeites',
      g_feed: 'Alimente peixes {a}/{b}', g_coins: 'Junte moedas {a}/{b}', g_clean: 'Limpe algas {a}/{b}', g_buy: 'Compre um peixe {a}/{b}', g_fish: 'Peixes no aquário {a}/{b}', g_adult: 'Peixes adultos {a}/{b}', g_deco: 'Enfeites {a}/{b}', g_species: 'Tipos de peixe {a}/{b}',
      f_gold: 'Peixe dourado', f_stripe: 'Peixe listrado', f_blue: 'Peixe azul', f_puffer: 'Baiacu', f_angel: 'Peixe-anjo', f_seahorse: 'Cavalo-marinho', f_jelly: 'Água-viva', f_rainbow: 'Peixe arco-íris',
      d_plant: 'Planta marinha', d_shell: 'Concha', d_coral: 'Coral', d_bubbler: 'Pedra de bolhas', d_castle: 'Castelo', d_chest: 'Baú do tesouro',
      tooMuch: 'Já tem comida suficiente!', noMoney: 'Moedas insuficientes', tankFull: 'O aquário está cheio', fromLevel: 'Fase {n}', welcome: 'Bem-vindo, {name}!',
      grew: 'Cresceu!', grewAdult: 'Adulto! ⭐', fishCount: 'Peixes: {a}/{b}', levelText: 'Tempo: {s} s · Moedas guardadas: {c}',
    },
    ru: {
      title: 'Маленький аквариум', tagline: 'Рыбки, пузыри и монетки — аквариум, который растёт с тобой',
      help: ['Нажми на воду, чтобы насыпать корм. Сытые рыбки растут', 'Большие рыбки роняют монетки — нажимай, чтобы собрать', 'Нажимай на зелёные водоросли на стекле, чтобы чистить (они замедляют монетки)', 'В магазине (сумка) покупай рыбок и украшения. Выполни цели, чтобы пройти уровень', 'Клавиши: стрелки — рука · Пробел — действие · F корм · B магазин'],
      helpTouch: ['Нажми на воду, чтобы насыпать корм. Сытые рыбки растут', 'Большие рыбки роняют монетки — нажимай, чтобы собрать', 'Нажимай на зелёные водоросли на стекле, чтобы чистить (они замедляют монетки)', 'В магазине (сумка) покупай рыбок и украшения. Выполни цели, чтобы пройти уровень'],
      coins: 'Монеты', goalsTitle: 'Цели уровня {n}', fishTab: '🐟 Рыбки', decoTab: '🏰 Декор',
      g_feed: 'Покорми рыбок {a}/{b}', g_coins: 'Собери монеты {a}/{b}', g_clean: 'Очисти водоросли {a}/{b}', g_buy: 'Купи рыбку {a}/{b}', g_fish: 'Рыбок в аквариуме {a}/{b}', g_adult: 'Взрослых рыбок {a}/{b}', g_deco: 'Украшений {a}/{b}', g_species: 'Видов рыбок {a}/{b}',
      f_gold: 'Золотая рыбка', f_stripe: 'Полосатик', f_blue: 'Синяя рыбка', f_puffer: 'Рыба-шар', f_angel: 'Скалярия', f_seahorse: 'Морской конёк', f_jelly: 'Медуза', f_rainbow: 'Радужная рыбка',
      d_plant: 'Водоросль', d_shell: 'Ракушка', d_coral: 'Коралл', d_bubbler: 'Камень с пузырями', d_castle: 'Замок', d_chest: 'Сундук с сокровищем',
      tooMuch: 'Корма пока хватит!', noMoney: 'Не хватает монет', tankFull: 'Аквариум полон', fromLevel: 'Уровень {n}', welcome: 'Добро пожаловать, {name}!',
      grew: 'Подросла!', grewAdult: 'Совсем взрослая! ⭐', fishCount: 'Рыбок: {a}/{b}', levelText: 'Время: {s} с · Монет в копилке: {c}',
    },
    de: {
      title: 'Das kleine Aquarium', tagline: 'Fische, Blasen und Münzen – ein Aquarium, das mit dir wächst',
      help: ['Tippe ins Wasser, um Futter zu streuen. Fische, die fressen, wachsen', 'Große Fische lassen Münzen fallen – tippe sie an zum Einsammeln', 'Tippe grüne Algen an der Scheibe weg (sie bremsen die Münzen)', 'Im Laden (Tasche) kaufst du Fische und Deko. Erfülle die Ziele für das nächste Level', 'Tasten: Pfeile bewegen die Hand · Leertaste Aktion · F Futter · B Laden'],
      helpTouch: ['Tippe ins Wasser, um Futter zu streuen. Fische, die fressen, wachsen', 'Große Fische lassen Münzen fallen – tippe sie an zum Einsammeln', 'Tippe grüne Algen an der Scheibe weg (sie bremsen die Münzen)', 'Im Laden (Tasche) kaufst du Fische und Deko. Erfülle die Ziele für das nächste Level'],
      coins: 'Münzen', goalsTitle: 'Ziele für Level {n}', fishTab: '🐟 Fische', decoTab: '🏰 Deko',
      g_feed: 'Fische füttern {a}/{b}', g_coins: 'Münzen sammeln {a}/{b}', g_clean: 'Algen putzen {a}/{b}', g_buy: 'Neuen Fisch kaufen {a}/{b}', g_fish: 'Fische im Becken {a}/{b}', g_adult: 'Erwachsene Fische {a}/{b}', g_deco: 'Dekorationen {a}/{b}', g_species: 'Fischarten {a}/{b}',
      f_gold: 'Goldfisch', f_stripe: 'Streifenfisch', f_blue: 'Blaufisch', f_puffer: 'Kugelfisch', f_angel: 'Skalar', f_seahorse: 'Seepferdchen', f_jelly: 'Qualle', f_rainbow: 'Regenbogenfisch',
      d_plant: 'Wasserpflanze', d_shell: 'Muschel', d_coral: 'Koralle', d_bubbler: 'Sprudelstein', d_castle: 'Burg', d_chest: 'Schatztruhe',
      tooMuch: 'Genug Futter für jetzt!', noMoney: 'Nicht genug Münzen', tankFull: 'Das Becken ist voll', fromLevel: 'Level {n}', welcome: 'Willkommen, {name}!',
      grew: 'Gewachsen!', grewAdult: 'Ganz groß! ⭐', fishCount: 'Fische: {a}/{b}', levelText: 'Zeit: {s} s · Gesparte Münzen: {c}',
    },
  };

  let bgCache = null;
  function background(g) {
    if (bgCache) return bgCache;
    try {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      const x = c.getContext('2d'); x.scale(2, 2);
      x.fillStyle = '#0a2238'; x.fillRect(0, 0, W, H);
      x.save(); g.rr(x, TANK.x, TANK.y, TANK.w, TANK.h, 18); x.clip();
      x.translate(TANK.x, TANK.y); drawWater(g, x, TANK.w, TANK.h, 0); x.translate(-TANK.x, -TANK.y);
      drawSand(x, TANK.x, TANK.w, SAND, TANK.y + TANK.h - SAND);
      x.restore();
      bgCache = c;
    } catch (e) { bgCache = null; }
    return bgCache;
  }

  GK.register('fish-tank', {
    w: W, h: H, bg: '#0a2238', accent: '#7fd8ff',
    levels: NLV,
    text: TEXT,

    init(g) {
      const T = loadTank(g);
      const level = g.demo ? 6 : g.level;
      const S = g.s = {
        t: 0, level, goals: LEVELS[Math.min(NLV, level) - 1], coins: T.coins,
        fish: T.fish.map(f => newFish(f.sp, f.xp)), deco: T.deco.map((id, i) => ({ id, x: DECO_X[i % DECO_X.length], t: Math.random() * 10, open: 0 })),
        food: [], coinsF: [], algae: [], bubbles: [], dirt: 0, algT: 4,
        cnt: { feed: 0, coins: 0, clean: 0, buy: 0 }, shop: false, shopTab: 0, shopSel: 0, warnT: -9,
        cur: { x: W / 2, y: 300 }, saveT: 5, doneT: 0, botT: 0, coinPop: 0, hover: null, down: false,
      };
      if (g.demo && S.fish.length < 5) {
        S.fish = ['gold', 'stripe', 'blue', 'puffer', 'angel', 'gold'].map((sp, i) => newFish(sp, i % 2 ? 12 : 6));
        S.deco = ['plant', 'castle', 'coral', 'chest'].map((id, i) => ({ id, x: DECO_X[i], t: 0, open: 0 }));
      }
      // כמה אצות ומטבעות בהתחלה, כדי שיהיה מה לעשות מיד
      for (let k = 0; k < (g.demo ? 3 : 2); k++) S.algae.push({ x: 150 + Math.random() * 450, y: 180 + Math.random() * 220, r: 14, max: 24, seed: Math.random() * 100 });
      for (const f of S.fish) { f.tx = f.x; f.ty = f.y; }
    },

    step(g) {
      const S = g.s;
      S.t += DT;
      if (S.coinPop > 0) S.coinPop = Math.max(0, S.coinPop - DT * 4);
      // מקלדת: היד זזה עם החצים
      if (!S.shop) {
        const ax = (g.key('ArrowRight') ? 1 : 0) - (g.key('ArrowLeft') ? 1 : 0), ay = (g.key('ArrowDown') ? 1 : 0) - (g.key('ArrowUp') ? 1 : 0);
        if (ax || ay) { S.kbd = true; S.cur.x = Math.max(30, Math.min(W - 30, S.cur.x + ax * 6)); S.cur.y = Math.max(TOP, Math.min(SAND, S.cur.y + ay * 6)); }
      }
      stepFish(g, S);
      stepWorld(g, S);
      // שמירה מדי פעם
      if ((S.saveT -= DT) <= 0) { S.saveT = 5; saveTank(g); }
      // יעדים
      if (!S.doneT && goalsDone(S)) {
        S.doneT = S.t + 1.2;
        g.sfx('win'); g.flash('#c9f6ff', 0.25);
        for (let k = 0; k < 4; k++) g.after(k * 0.15, () => g.burst(150 + Math.random() * 500, 150 + Math.random() * 250, { n: 24, color: ['#ffd84d', '#7fd8ff', '#ff8fb8', '#ffffff'], speed: 4, life: 45 }));
      }
      if (S.doneT && S.t >= S.doneT && g.state === 'play') {
        saveTank(g);
        const par = 50 + S.level * 22, sec = Math.round(S.t);
        g.completeLevel(sec <= par ? 3 : sec <= par * 1.8 ? 2 : 1, { text: g.t('levelText', { s: sec, c: S.coins }) });
      }
      g.hud([[g.t('coins'), '🪙 ' + S.coins, '#ffd84d'], [g.t('level'), S.level + '/' + NLV], [g.t('time'), Math.floor(S.t)]]);
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.fish) return;
      S.t += DT;
      if (g.demo) { stepFish(g, S); for (const b of S.bubbles) b.y -= b.vy; if (Math.random() < 0.1) S.bubbles.push({ x: 40 + Math.random() * 720, y: SAND, r: 2 + Math.random() * 2, vy: 0.8 }); S.bubbles = S.bubbles.filter(b => b.y > TOP); S.coinsF.length = 0; if (S.fish.some(f => f.hunger < 0.4)) S.fish.forEach(f => { f.hunger = 0.9; }); }
    },

    destroy(g) { saveTank(g); try { g.canvas.style.cursor = ''; } catch (e) {} },

    // בוט לבדיקות: אוסף מטבעות, מנקה אצות, מאכיל ברעב וקונה לפי היעדים — הכול בהקשות
    bot(g) {
      const S = g.s;
      if (++S.botT < 12) return;
      S.botT = 0;
      const tap = (x, y) => { spec.onPointer(g, 'down', { x, y, id: 5 }); spec.onPointer(g, 'up', { x, y, id: 5 }); };
      if (S.shop) {
        const L = shopLayout(S);
        const want = S.goals.map(q => q[0]);
        const fishWish = FISH_IDS.filter(id => FISH[id].lv <= S.level && FISH[id].cost <= S.coins && (want.includes('species') ? !S.fish.some(f => f.sp === id) : true));
        const decoWish = DECO_IDS.filter(id => DECO[id].lv <= S.level && DECO[id].cost <= S.coins && !S.deco.some(d => d.id === id));
        if (S.shopTab === 0 && fishWish.length && S.fish.length < MAX_FISH) { const c = L.cards.find(k => k.id === fishWish[0]); tap(c.x + c.w / 2, c.y + c.h / 2); }
        else if (S.shopTab === 1 && decoWish.length) { const c = L.cards.find(k => k.id === decoWish[0]); tap(c.x + c.w / 2, c.y + c.h / 2); }
        else if (S.shopTab === 0 && want.includes('deco') && decoWish.length) tap(L.tabs[1].x + 20, L.tabs[1].y + 20);
        else tap(L.close.x, L.close.y);
        return;
      }
      const c = S.coinsF[0];
      if (c) { tap(c.x, c.y); return; }
      const a = S.algae.find(k => k.r > 12);
      if (a) { tap(a.x, a.y); return; }
      if (S.food.length < 3 && S.fish.some(f => f.hunger < 0.6)) { tap(150 + Math.random() * 400, TOP + 30); return; }
      const needBuy = S.goals.some(([k, n]) => (k === 'buy' || k === 'fish' || k === 'species' || k === 'deco') && goalValue(S, k) < n);
      if ((needBuy && S.coins >= 15) || S.coins > 120) tap(SHOP_BTN.x, SHOP_BTN.y);
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (c === 'KeyB' && !e.repeat) { S.shop = !S.shop; S.shopSel = 0; g.sfx('click'); return; }
      if (S.shop) {
        const n = S.shopTab === 0 ? FISH_IDS.length : DECO_IDS.length, cols = S.shopTab === 0 ? 4 : 3;
        if (c === 'ArrowRight' || c === 'KeyD') S.shopSel = (S.shopSel + 1) % n;
        else if (c === 'ArrowLeft' || c === 'KeyA') S.shopSel = (S.shopSel - 1 + n) % n;
        else if (c === 'ArrowDown' || c === 'KeyS') S.shopSel = Math.min(n - 1, S.shopSel + cols);
        else if (c === 'ArrowUp' || c === 'KeyW') S.shopSel = Math.max(0, S.shopSel - cols);
        else if (c === 'Tab' || c === 'KeyT' || c === 'Digit1' || c === 'Digit2') { S.shopTab = c === 'Digit1' ? 0 : c === 'Digit2' ? 1 : 1 - S.shopTab; S.shopSel = 0; g.sfx('click'); if (e.preventDefault) e.preventDefault(); }
        else if ((c === 'Space' || c === 'Enter') && !e.repeat) { const id = (S.shopTab === 0 ? FISH_IDS : DECO_IDS)[S.shopSel]; if (S.shopTab === 0) buyFish(g, id); else buyDeco(g, id); }
        return;
      }
      if (c === 'KeyF' && !e.repeat) { dropFood(g, S.cur.x, TOP + 10); return; }
      if ((c === 'Space' || c === 'Enter') && !e.repeat) tapTank(g, S.cur.x, S.cur.y);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.fish) return;
      if (type === 'down') {
        S.down = true;
        S.cur = { x: p.x, y: p.y };
        if (S.shop) tapShop(g, p.x, p.y); else tapTank(g, p.x, p.y);
      } else if (type === 'move') {
        S.cur = { x: p.x, y: p.y }; S.kbd = false;
        // גרירה על אצות מנקה אותן
        if (p.down && !S.shop) for (const a of S.algae) if (near(a, p.x, p.y, a.r + 6)) { scrub(g, a, 1.6); S.algae = S.algae.filter(k => !k.dead); break; }
        if (!S.shop) S.hover = Math.hypot(p.x - SHOP_BTN.x, p.y - SHOP_BTN.y) < SHOP_BTN.r ? 'shop' : Math.hypot(p.x - FEED_BTN.x, p.y - FEED_BTN.y) < FEED_BTN.r ? 'feed' : null;
      } else if (type === 'up') S.down = false;
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S || !S.fish) return;
      const t = S.t;
      const bgc = background(g);
      if (bgc) ctx.drawImage(bgc, 0, 0, W, H);
      else { ctx.save(); g.rr(ctx, TANK.x, TANK.y, TANK.w, TANK.h, 18); ctx.clip(); ctx.translate(TANK.x, TANK.y); drawWater(g, ctx, TANK.w, TANK.h, 0); ctx.restore(); drawSand(ctx, TANK.x, TANK.w, SAND, TANK.y + TANK.h - SAND); }
      ctx.save(); g.rr(ctx, TANK.x, TANK.y, TANK.w, TANK.h, 18); ctx.clip();
      // גלים על פני המים
      ctx.fillStyle = 'rgba(220,250,255,.25)';
      ctx.beginPath(); ctx.moveTo(TANK.x, TANK.y);
      for (let x = TANK.x; x <= TANK.x + TANK.w; x += 16) ctx.lineTo(x, TOP - 6 + Math.sin(x * 0.03 + t * 2) * 4);
      ctx.lineTo(TANK.x + TANK.w, TANK.y); ctx.fill();
      for (const d of S.deco) drawDeco(g, ctx, d.id, d.x, SAND + 8, t, d);
      for (const b of S.bubbles) { ctx.strokeStyle = 'rgba(230,250,255,.6)'; ctx.lineWidth = 1.2; g.circle(ctx, b.x, b.y, b.r); ctx.stroke(); }
      for (const p of S.food) { ctx.fillStyle = '#c98a4b'; g.circle(ctx, p.x, p.y, 3.2); ctx.fill(); ctx.fillStyle = '#e9b77a'; g.circle(ctx, p.x - 1, p.y - 1, 1.3); ctx.fill(); }
      for (const f of S.fish) {
        const sc = scaleOf(f);
        drawFish(g, ctx, f.sp, f.x, f.y, sc, f.face, f.ph * (f.hunger < 0.6 ? 1.4 : 1), { love: f.love, puff: f.puff, sad: f.hunger <= 0 });
        if (f.hunger < 0.25) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5); g.text(ctx, '🍽', f.x, f.y - 26 * sc - 10, { size: 14 }); ctx.globalAlpha = 1; }
      }
      for (const c of S.coinsF) drawCoin(ctx, c);
      for (const a of S.algae) drawAlgae(ctx, a);
      // השתקפות על הזכוכית
      ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.beginPath(); ctx.moveTo(TANK.x + 40, TANK.y); ctx.lineTo(TANK.x + 120, TANK.y); ctx.lineTo(TANK.x + 40, TANK.y + TANK.h); ctx.lineTo(TANK.x - 40, TANK.y + TANK.h); ctx.fill();
      ctx.restore();
      // מסגרת
      ctx.strokeStyle = '#2b5a7d'; ctx.lineWidth = 8; g.rr(ctx, TANK.x, TANK.y, TANK.w, TANK.h, 18); ctx.stroke();
      ctx.fillStyle = '#20445f'; g.rr(ctx, TANK.x - 6, TANK.y - 14, TANK.w + 12, 18, 8); ctx.fill();
      if (!g.demo) {
        drawGoals(g, ctx, S);
        drawButton(g, ctx, FEED_BTN, 'feed', t, S.hover === 'feed');
        drawButton(g, ctx, SHOP_BTN, 'shop', t, S.hover === 'shop');
        // יד (במקלדת) או ספוג (מעל אצות)
        if (S.kbd && !S.shop) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; g.circle(ctx, S.cur.x, S.cur.y, 16); ctx.stroke(); g.text(ctx, '👆', S.cur.x + 4, S.cur.y + 18, { size: 22 }); }
        if (S.shop) drawShop(g, ctx, S, t);
      }
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, h / 540);
      drawWater(k, ctx, 800, 540, 1);
      drawSand(ctx, 0, 800, 455, 85);
      drawDeco(k, ctx, 'castle', 600, 470, 0.5, {});
      drawDeco(k, ctx, 'plant', 90, 470, 1, {});
      drawDeco(k, ctx, 'coral', 720, 472, 0, {});
      drawDeco(k, ctx, 'chest', 330, 476, 0, { open: 1 });
      drawDeco(k, ctx, 'plant', 470, 472, 2.5, {});
      drawFish(k, ctx, 'stripe', 250, 210, 1.5, 1, 0.3, {});
      drawFish(k, ctx, 'gold', 470, 150, 1.4, -1, 1.1, {});
      drawFish(k, ctx, 'blue', 560, 300, 1.4, -1, 0.7, {});
      drawFish(k, ctx, 'puffer', 150, 340, 1.3, 1, 0.2, { puff: 1 });
      drawFish(k, ctx, 'angel', 370, 300, 1.2, 1, 0.9, {});
      drawFish(k, ctx, 'jelly', 690, 140, 1.3, 1, 0.5, {});
      drawFish(k, ctx, 'seahorse', 60, 190, 1.2, 1, 0.5, {});
      for (const c of [{ x: 300, y: 400, spin: 0, kind: 'gold', rest: 0 }, { x: 420, y: 360, spin: 0.6, kind: 'silver', rest: 0 }, { x: 520, y: 420, spin: 0.2, kind: 'gem', rest: 0 }]) drawCoin(ctx, c);
      for (let i = 0; i < 22; i++) { ctx.strokeStyle = 'rgba(230,250,255,.6)'; ctx.lineWidth = 1.5; k.circle(ctx, (i * 137) % 800, (i * 71) % 420 + 20, 2 + (i % 4) * 1.5); ctx.stroke(); }
      for (let i = 0; i < 10; i++) { ctx.fillStyle = '#c98a4b'; k.circle(ctx, 230 + (i % 5) * 12 + i, 90 + i * 9, 3.2); ctx.fill(); }
      ctx.restore();
    },
  });
  const spec = GK.games['fish-tank'];
})();
