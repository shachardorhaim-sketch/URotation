// ============================================================
//  המאפייה המתוקה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מקישים על התנור כדי לאפות לחמים ועוגות. הם עוברים לוויטרינה, והלקוחות
//  (חיות חמודות) קונים את מה שהם מבקשים. עם המטבעות קונים שדרוגים: תנור גדול,
//  אופים עוזרים שאופים לבד, מדף גדול ושלט נוצץ. בכל יום יש יעד, ויעדים פותחים
//  מאפים חדשים. המטבעות והשדרוגים נשמרים עם g.save.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2, DT = 1 / 60;
  const W = 800, H = 600;
  const DAYS = 12;
  const TREATS = [
    { id: 'bread', taps: 5, price: 3, lv: 1 },
    { id: 'croissant', taps: 7, price: 5, lv: 2 },
    { id: 'cupcake', taps: 9, price: 8, lv: 4 },
    { id: 'donut', taps: 11, price: 12, lv: 6 },
    { id: 'pie', taps: 14, price: 18, lv: 8 },
    { id: 'cake', taps: 18, price: 26, lv: 10 },
    { id: 'rainbow', taps: 24, price: 40, lv: 12 },
  ];
  const TID = {}; TREATS.forEach((t, i) => { TID[t.id] = i; });
  const UPG = [
    { id: 'oven', base: 20, mul: 2, max: 5 },
    { id: 'helper', base: 30, mul: 2.2, max: 5 },
    { id: 'shelf', base: 25, mul: 2, max: 4 },
    { id: 'sign', base: 40, mul: 2, max: 4 },
  ];
  const TARGET = [0, 20, 35, 50, 65, 85, 100, 120, 140, 165, 190, 220, 260];
  const dayLen = d => (d === 1 ? 60 : 75);
  const OVEN = { x: 325, y: 300, w: 230, h: 250 };
  const SPOTS = [560, 660, 755];
  const COUNTER_Y = 352;
  const ANIMALS = [
    { kind: 'bear', fur: '#b07a4f', inner: '#e8c49c', shirt: '#4f9dff' },
    { kind: 'cat', fur: '#f2a65a', inner: '#ffe0c2', shirt: '#ff6f91' },
    { kind: 'bunny', fur: '#f1f1f6', inner: '#ffc4d6', shirt: '#7ed957' },
    { kind: 'frog', fur: '#6fcf6f', inner: '#c8f5c0', shirt: '#ffcf4d' },
    { kind: 'panda', fur: '#ffffff', inner: '#2a2a2a', shirt: '#b18cff' },
  ];

  const upCost = (u, lvl) => Math.round(u.base * Math.pow(u.mul, lvl));
  const tapPower = U => 1 + U.oven * 0.6;
  const helperRate = U => U.helper * 0.9;     // הקשות בשנייה
  const shelfCap = U => 4 + U.shelf * 2;
  const arriveEvery = U => Math.max(1.8, 4.2 - U.sign * 0.55);
  const tipMul = U => 1 + U.sign * 0.1;

  // ---------- שמירה ----------
  function loadProg(g) {
    const d = g.load('bake', null) || {};
    const up = Object.assign({ oven: 0, helper: 0, shelf: 0, sign: 0 }, d.up || {});
    for (const u of UPG) up[u.id] = Math.max(0, Math.min(u.max, +up[u.id] || 0));
    return { coins: Math.max(0, +d.coins || 0), up };
  }
  function saveProg(g) { const S = g.s; if (!g.demo && S) g.save('bake', { coins: S.coins, up: S.up }); }

  // ---------- מיקומים ----------
  const RECIPE_Y = 548;
  function recipeBtns(S) {
    const n = TREATS.length, w = 78, gap = 8, x0 = 190;
    return TREATS.map((t, i) => ({ i, x: x0 + i * (w + gap), y: RECIPE_Y - 38, w, h: 76 }));
  }
  function upgBtns() { return UPG.map((u, i) => ({ i, x: 12, y: 74 + i * 108, w: 158, h: 98 })); }
  function shelfSlot(S, k) {
    const cap = shelfCap(S.up), per = Math.ceil(cap / 2), row = Math.floor(k / per), col = k % per;
    const x0 = 486, x1 = 786, sw = (x1 - x0) / per;
    return { x: x0 + sw * (col + 0.5), y: 418 + row * 52, s: Math.min(1, sw / 56) };
  }
  const inR = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  const unlocked = (S, i) => S.day >= TREATS[i].lv;

  // ---------- פעולות ----------
  function bake(g, amt, byHand) {
    const S = g.s, T = TREATS[S.recipe];
    if (S.held) { if (byHand) { S.ovenBump = 0.6; if (S.t - S.warnT > 1.2) { S.warnT = S.t; g.msg(g.t('shelfFull'), 900, '#ffd6a5'); } g.sfx('error'); } return; }
    S.prog += amt;
    if (byHand) {
      S.ovenBump = 1;
      g.sfx('tick', { p: 0.8 + Math.min(1, S.prog / T.taps) * 0.8 });
      g.burst(OVEN.x + (Math.random() - 0.5) * 80, OVEN.y - 40, { n: 4, color: ['#ffffff', '#fff3dc'], speed: 1.6, life: 22, gravity: -0.02 });
    }
    if (S.prog >= T.taps) {
      S.prog -= T.taps;
      if (S.shelf.length >= shelfCap(S.up)) { S.held = S.recipe; S.prog = 0; return; }
      addToShelf(g, S.recipe);
    }
  }
  function addToShelf(g, ti) {
    const S = g.s;
    S.shelf.push({ ti, born: S.t });
    S.made++;
    const sl = shelfSlot(S, S.shelf.length - 1);
    S.flyIn.push({ ti, x0: OVEN.x, y0: OVEN.y + 10, x1: sl.x, y1: sl.y, t: 0 });
    g.sfx('pop', { p: 1 + ti * 0.06 });
    g.burst(OVEN.x, OVEN.y + 10, { n: 14, color: ['#ffd27a', '#fff3dc', '#ff9e5e'], speed: 3, life: 28 });
    g.float(OVEN.x, OVEN.y - 70, g.t('t_' + TREATS[ti].id) + '!', { color: '#fff3dc', size: 20 });
  }
  // מכירה מהירה: מקישים על מאפה בוויטרינה ומוכרים אותו בחצי מחיר (כדי לפנות מקום)
  function quickSell(g, k) {
    const S = g.s;
    if (k < 0 || k >= S.shelf.length) return;
    const sl = shelfSlot(S, k), it = S.shelf.splice(k, 1)[0];
    const pay = Math.ceil(TREATS[it.ti].price / 2);
    S.coins += pay; S.earned += pay;
    g.float(sl.x, sl.y - 30, '+' + pay, { color: '#ffd84d', size: 20 });
    g.sfx('coin', { p: 0.8 });
    if (S.earned >= S.target && !S.reached) { S.reached = true; g.msg(g.t('goalHit'), 1500, '#9cffb8'); g.sfx('score'); }
  }
  function pickRecipe(g, i) {
    const S = g.s;
    if (i < 0 || i >= TREATS.length) return;
    if (!unlocked(S, i)) { g.sfx('error'); g.msg(g.t('fromDay', { n: TREATS[i].lv }), 900, '#ffd6a5'); return; }
    if (S.recipe === i) return;
    S.recipe = i; S.prog = 0;
    g.sfx('click');
  }
  function buyUpg(g, i) {
    const S = g.s, u = UPG[i], lvl = S.up[u.id];
    if (lvl >= u.max) { g.sfx('error'); return; }
    const c = upCost(u, lvl);
    if (S.coins < c) { g.sfx('error'); g.msg(g.t('noMoney'), 800, '#ffd6a5'); return; }
    S.coins -= c; S.up[u.id] = lvl + 1;
    S.upPop[i] = 1;
    g.sfx('power');
    const b = upgBtns()[i];
    g.burst(b.x + b.w / 2, b.y + b.h / 2, { n: 20, color: ['#ffd84d', '#ffffff', '#ff9e5e'], speed: 3, life: 30 });
    if (u.id === 'helper') S.helpers.push({ ph: Math.random() * TAU });
    if (u.id === 'shelf' && S.held != null && S.shelf.length < shelfCap(S.up)) { const h = S.held; S.held = null; addToShelf(g, h); }
    saveProg(g);
  }

  function newCustomer(S, spot) {
    // הלקוחות מבקשים בעיקר מאפים זולים, ולפעמים משהו מפואר
    const open = TREATS.map((t, i) => i).filter(i => unlocked(S, i));
    let want = open[Math.floor(Math.pow(Math.random(), 0.8) * open.length)];
    if (Math.random() < 0.3) want = open[open.length - 1];
    // לפעמים הלקוח מתלהב ממשהו שכבר מחכה בוויטרינה
    const taken = S.cust.filter(c => c).map(c => c.want);
    const free = S.shelf.filter(it => taken.indexOf(it.ti) < 0);
    if (free.length && Math.random() < 0.45) want = free[Math.floor(Math.random() * free.length)].ti;
    const look = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
    return { spot, x: 860, tx: SPOTS[spot], want, look, st: 0, t: 0, pat: 15 + Math.random() * 4, max: 19, mood: 0, ph: Math.random() * TAU };
  }

  function stepDay(g, S) {
    // עוזרים
    if (S.up.helper > 0) { S.helpAcc += helperRate(S.up) * DT; while (S.helpAcc >= 1) { S.helpAcc -= 1; bake(g, 1, false); } }
    // לקוחות
    const open = S.left > 0;
    if (open && (S.nextC -= DT) <= 0) {
      const free = [0, 1, 2].filter(i => !S.cust[i]);
      if (free.length) { const sp = free[Math.floor(Math.random() * free.length)]; S.cust[sp] = newCustomer(S, sp); g.tone({ f: 1046, dur: 0.08, type: 'triangle', vol: 0.08 }); g.tone({ f: 1318, dur: 0.14, type: 'triangle', vol: 0.08, delay: 0.09 }); }
      S.nextC = arriveEvery(S.up) * (0.75 + Math.random() * 0.5);
    }
    S.cust.forEach((c, i) => {
      if (!c) return;
      c.t += DT; c.ph += DT;
      if (c.st === 0) { c.x += (c.tx - c.x) * 0.08; if (Math.abs(c.x - c.tx) < 2) { c.x = c.tx; c.st = 1; c.t = 0; } }
      else if (c.st === 1) {
        const k = S.shelf.findIndex(it => it.ti === c.want);
        if (k >= 0) {
          const it = S.shelf.splice(k, 1)[0];
          const T = TREATS[it.ti], fast = c.pat / c.max;
          const tip = fast > 0.7 ? Math.ceil(T.price * 0.3) : 0;
          const pay = Math.round((T.price + tip) * tipMul(S.up));
          S.coins += pay; S.earned += pay; S.sold++;
          c.st = 2; c.mood = 1; c.t = 0; c.got = it.ti;
          g.float(c.x, 150, '+' + pay, { color: '#ffd84d', size: 26 });
          g.burst(c.x, 200, { n: 14, color: ['#ffd84d', '#fff6c4', '#ff8fb8'], speed: 3, life: 30 });
          g.sfx('coin', { p: 1 + Math.min(0.4, pay / 80) });
          S.coinPop = 1;
          if (tip) g.after(0.25, () => g.float(c.x, 120, g.t('tip'), { color: '#ff8fb8', size: 18 }));
          if (S.earned >= S.target && !S.reached) { S.reached = true; g.msg(g.t('goalHit'), 1500, '#9cffb8'); g.sfx('score'); g.flash('#fff6c4', 0.2); }
        } else {
          c.pat -= DT;
          if (c.pat <= 0) { c.st = 2; c.mood = -1; c.t = 0; S.lost++; g.sfx('lose', { p: 1.5 }); }
        }
      } else {
        c.x += Math.min(10, 2 + c.t * 12);
        if (c.x > 900) S.cust[i] = null;
      }
    });
    // מאפים שעפים לוויטרינה
    for (const f of S.flyIn) f.t += DT * 2.2;
    S.flyIn = S.flyIn.filter(f => f.t < 1);
  }

  // ---------- ציור ----------
  function drawRoom(U, ctx, w, h) {
    // קיר עם טפט פסים
    const wall = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    wall.addColorStop(0, '#ffe7d6'); wall.addColorStop(1, '#ffd2bd');
    ctx.fillStyle = wall; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let x = 0; x < w; x += 44) ctx.fillRect(x, 0, 20, h * 0.62);
    // חלון ראווה
    const wx = w * 0.62, wy = h * 0.1, ww = w * 0.34, wh = h * 0.3;
    ctx.fillStyle = '#9fd8ff'; U.rr(ctx, wx, wy, ww, wh, 10); ctx.fill();
    const sky = ctx.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, '#bfe8ff'); sky.addColorStop(1, '#e8f7ff');
    ctx.fillStyle = sky; U.rr(ctx, wx + 6, wy + 6, ww - 12, wh - 12, 6); ctx.fill();
    ctx.fillStyle = '#c9e7b4'; ctx.fillRect(wx + 6, wy + wh * 0.7, ww - 12, wh * 0.3 - 6);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(wx + 20, wy + 6); ctx.lineTo(wx + 60, wy + 6); ctx.lineTo(wx + 20, wy + wh - 6); ctx.lineTo(wx + 6, wy + wh - 6); ctx.fill();
    ctx.strokeStyle = '#a46a3c'; ctx.lineWidth = 6; U.rr(ctx, wx, wy, ww, wh, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
    // סוכך
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = k % 2 ? '#ffffff' : '#ff7b8a';
      const sx = wx - 10 + k * (ww + 20) / 8;
      ctx.beginPath(); ctx.moveTo(sx, wy - 26); ctx.lineTo(sx + (ww + 20) / 8, wy - 26); ctx.lineTo(sx + (ww + 20) / 8, wy - 4); ctx.arc(sx + (ww + 20) / 16, wy - 4, (ww + 20) / 16, 0, Math.PI); ctx.fill();
    }
    // מדף עם צנצנות
    ctx.fillStyle = '#b77c45'; ctx.fillRect(w * 0.27, h * 0.2, w * 0.28, 10);
    const jars = ['#ffd84d', '#ff8fb8', '#9fdcff', '#c8f5c0'];
    for (let k = 0; k < 4; k++) {
      const jx = w * 0.29 + k * w * 0.066, jy = h * 0.2;
      ctx.fillStyle = 'rgba(255,255,255,.6)'; U.rr(ctx, jx, jy - 38, 34, 38, 6); ctx.fill();
      ctx.fillStyle = jars[k]; U.rr(ctx, jx + 3, jy - 24, 28, 22, 4); ctx.fill();
      ctx.fillStyle = '#a46a3c'; ctx.fillRect(jx + 4, jy - 44, 26, 7);
    }
    // רצפת משבצות
    const fy = h * 0.62;
    for (let y = fy, r = 0; y < h; y += 30, r++) for (let x = (r % 2) * 30 - 30; x < w; x += 60) { ctx.fillStyle = '#f6efe6'; ctx.fillRect(x, y, 30, 30); ctx.fillStyle = '#e6d9c8'; ctx.fillRect(x + 30, y, 30, 30); }
    ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, fy, w, 6);
  }
  function drawTreat(U, ctx, id, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(0, 16, 24, 5, 0, 0, TAU); ctx.fill();
    if (id === 'bread') {
      const g2 = ctx.createLinearGradient(0, -14, 0, 16); g2.addColorStop(0, '#e6a050'); g2.addColorStop(1, '#a8622a');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.ellipse(0, 2, 26, 15, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffe0a8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * 11 - 5, -6); ctx.lineTo(k * 11 + 5, 4); ctx.stroke(); }
    } else if (id === 'croissant') {
      ctx.fillStyle = '#e8a24f'; ctx.strokeStyle = '#b8702a'; ctx.lineWidth = 2;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.ellipse(k * 9, 4 - (2 - Math.abs(k)) * 4, 8 + (2 - Math.abs(k)) * 2, 10 + (2 - Math.abs(k)) * 2, k * 0.35, 0, TAU); ctx.fill(); ctx.stroke(); }
    } else if (id === 'cupcake') {
      ctx.fillStyle = '#6fb6ff'; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.lineTo(11, 18); ctx.lineTo(-11, 18); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 5, 0); ctx.lineTo(k * 4, 18); ctx.stroke(); }
      ctx.fillStyle = '#ffc2dc'; ctx.beginPath(); ctx.arc(0, -2, 17, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, -12, 11, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, -19, 6, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ff2e4d'; U.circle(ctx, 2, -26, 5); ctx.fill();
    } else if (id === 'donut') {
      ctx.fillStyle = '#d99a5b'; U.circle(ctx, 0, 2, 20); ctx.fill();
      ctx.fillStyle = '#ff7fbf'; ctx.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * TAU, r = 17 + Math.sin(k * 2.3) * 2; ctx.lineTo(Math.cos(a) * r, 2 + Math.sin(a) * r * 0.9); } ctx.fill();
      ctx.fillStyle = '#ffe7d6'; U.circle(ctx, 0, 2, 6.5); ctx.fill();
      const sp = ['#ffffff', '#ffd84d', '#6fe3ff', '#7ed957'];
      for (let k = 0; k < 10; k++) { const a = k * 2.4, r = 11 + (k % 3) * 2; ctx.fillStyle = sp[k % 4]; ctx.save(); ctx.translate(Math.cos(a) * r, 2 + Math.sin(a) * r * 0.85); ctx.rotate(a); ctx.fillRect(-3, -1, 6, 2.2); ctx.restore(); }
    } else if (id === 'pie') {
      ctx.fillStyle = '#c87a3a'; ctx.beginPath(); ctx.ellipse(0, 6, 26, 12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#9b2c4a'; ctx.beginPath(); ctx.ellipse(0, 2, 22, 9, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#f0b66d'; ctx.lineWidth = 3.5;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 8, -6); ctx.lineTo(k * 8, 10); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-20, k * 3.5 + 2); ctx.lineTo(20, k * 3.5 + 2); ctx.stroke(); }
    } else if (id === 'cake' || id === 'rainbow') {
      const layers = id === 'cake' ? ['#7a4a2a', '#fff3dc', '#7a4a2a'] : ['#ff6b6b', '#ffb347', '#ffe066', '#7ed957', '#6fb6ff', '#b18cff'];
      const lh = 30 / layers.length;
      layers.forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(-22, 16 - (k + 1) * lh, 44, lh + 0.5); });
      ctx.fillStyle = id === 'cake' ? '#ffffff' : '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -14, 23, 6, 0, 0, TAU); ctx.fill();
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.ellipse(k * 9, -10, 3, 5, 0, 0, TAU); ctx.fill(); }
      if (id === 'cake') { ctx.fillStyle = '#ff2e4d'; for (const k of [-10, 0, 10]) { U.circle(ctx, k, -19, 4); ctx.fill(); } }
      else { ctx.fillStyle = '#ffd84d'; ctx.fillRect(-1.5, -32, 3, 16); ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.ellipse(0, -35, 3, 5, 0, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  function drawOven(U, ctx, x, y, s, prog, bump, t, tier) {
    ctx.save(); ctx.translate(x, y + 110 * s);
    const sq = 1 + bump * 0.05; ctx.scale(sq * s, (2 - sq) * s); ctx.translate(0, -110);
    // גוף התנור (לבנים בצבע שמנת עם אדום)
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 112, 120, 14, 0, 0, TAU); ctx.fill();
    const body = ctx.createLinearGradient(-110, 0, 110, 0); body.addColorStop(0, '#d9464f'); body.addColorStop(0.5, '#ff6b6b'); body.addColorStop(1, '#c93a43');
    ctx.fillStyle = body; U.rr(ctx, -108, -110, 216, 220, 26); ctx.fill();
    ctx.fillStyle = '#fff3e6'; U.rr(ctx, -96, -98, 192, 46, 14); ctx.fill();
    // כפתורים
    for (let k = 0; k < 3; k++) { ctx.fillStyle = '#3a3a48'; U.circle(ctx, -50 + k * 50, -75, 12); ctx.fill(); ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-50 + k * 50, -75); ctx.lineTo(-50 + k * 50 + Math.cos(t * 2 + k) * 8, -75 + Math.sin(t * 2 + k) * 8); ctx.stroke(); }
    // דלת עם חלון זוהר
    ctx.fillStyle = '#3a3a48'; U.rr(ctx, -88, -38, 176, 128, 18); ctx.fill();
    const glow = 0.4 + prog * 0.6;
    const wg = ctx.createRadialGradient(0, 26, 6, 0, 26, 80);
    wg.addColorStop(0, 'rgba(255,210,100,' + glow + ')'); wg.addColorStop(1, 'rgba(255,110,40,' + glow * 0.6 + ')');
    ctx.fillStyle = wg; U.rr(ctx, -70, -22, 140, 92, 14); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(-60, -18); ctx.lineTo(-30, -18); ctx.lineTo(-56, 64); ctx.lineTo(-66, 64); ctx.fill();
    ctx.fillStyle = '#d8d8e0'; U.rr(ctx, -60, -32, 120, 9, 4); ctx.fill();
    // רגליים
    ctx.fillStyle = '#3a3a48'; ctx.fillRect(-92, 108, 18, 10); ctx.fillRect(74, 108, 18, 10);
    // כוכבי שדרוג
    for (let k = 0; k < tier; k++) { ctx.fillStyle = '#ffd84d'; star(ctx, -84 + k * 20, -122, 7); }
    // ארובה ועשן
    ctx.fillStyle = '#9c3036'; ctx.fillRect(60, -150, 30, 44);
    ctx.restore();
    // עשן
    for (let k = 0; k < 3; k++) {
      const u = ((t * 0.5 + k / 3) % 1), sx = x + 75 * s + Math.sin(u * 6 + k) * 8, sy = y - 50 * s - u * 70;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 * (1 - u)) + ')'; U.circle(ctx, sx, sy, (10 + u * 14) * s); ctx.fill();
    }
  }
  function star(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  function drawChef(U, ctx, x, y, s, ph) {
    ctx.save(); ctx.translate(x, y + Math.abs(Math.sin(ph * 6)) * -4 * s); ctx.scale(s, s);
    ctx.fillStyle = '#ffffff'; U.rr(ctx, -16, -6, 32, 34, 10); ctx.fill();
    ctx.fillStyle = '#ffd2a8'; U.circle(ctx, 0, -18, 14); ctx.fill();
    ctx.fillStyle = '#ffffff'; U.circle(ctx, -8, -38, 9); ctx.fill(); U.circle(ctx, 8, -38, 9); ctx.fill(); U.circle(ctx, 0, -42, 10); ctx.fill(); ctx.fillRect(-11, -36, 22, 8);
    ctx.fillStyle = '#2a2a3a'; U.circle(ctx, -5, -19, 2); ctx.fill(); U.circle(ctx, 5, -19, 2); ctx.fill();
    ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -14, 4, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = '#ffd2a8'; const arm = Math.sin(ph * 12) * 5; U.circle(ctx, -18, 6 + arm, 5); ctx.fill(); U.circle(ctx, 18, 6 - arm, 5); ctx.fill();
    ctx.restore();
  }
  function drawAnimal(U, ctx, c, x, y, t) {
    const L = c.look, bob = Math.sin(c.ph * 3) * 2;
    ctx.save(); ctx.translate(x, y + bob);
    // גוף
    ctx.fillStyle = L.shirt; U.rr(ctx, -34, 10, 68, 90, 24); ctx.fill();
    // אוזניים
    ctx.fillStyle = L.kind === 'panda' ? '#2a2a2a' : L.fur;
    if (L.kind === 'bunny') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 13, -62, 9, 26, s * 0.15, 0, TAU); ctx.fill(); ctx.fillStyle = L.inner; ctx.beginPath(); ctx.ellipse(s * 13, -60, 4, 18, s * 0.15, 0, TAU); ctx.fill(); ctx.fillStyle = L.fur; } }
    else if (L.kind === 'cat') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 30, -20); ctx.lineTo(s * 26, -52); ctx.lineTo(s * 8, -36); ctx.fill(); } }
    else if (L.kind !== 'frog') { for (const s of [-1, 1]) { U.circle(ctx, s * 26, -34, 12); ctx.fill(); } }
    // ראש
    ctx.fillStyle = L.fur; ctx.beginPath(); ctx.ellipse(0, -12, 36, 32, 0, 0, TAU); ctx.fill();
    if (L.kind === 'frog') { for (const s of [-1, 1]) { U.circle(ctx, s * 16, -40, 13); ctx.fill(); } }
    if (L.kind === 'panda') { ctx.fillStyle = '#2a2a2a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 13, -14, 9, 11, s * 0.4, 0, TAU); ctx.fill(); } }
    ctx.fillStyle = L.kind === 'panda' ? '#ffffff' : L.inner; ctx.beginPath(); ctx.ellipse(0, -2, 18, 13, 0, 0, TAU); ctx.fill();
    // עיניים
    const ey = L.kind === 'frog' ? -40 : -16;
    for (const s of [-1, 1]) {
      if (c.mood === 1) { ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s * 14, ey + 2, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      else { ctx.fillStyle = L.kind === 'panda' ? '#ffffff' : '#2a2a3a'; U.circle(ctx, s * 14, ey, 4.5); ctx.fill(); if (L.kind === 'panda') { ctx.fillStyle = '#2a2a3a'; U.circle(ctx, s * 14, ey, 2.5); ctx.fill(); } }
    }
    ctx.fillStyle = '#2a2a3a'; ctx.beginPath(); ctx.ellipse(0, -6, 4, 3, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = 2.5; ctx.beginPath();
    if (c.mood === -1) ctx.arc(0, 8, 6, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(0, 0, 6, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,150,.35)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 24, 0, 6, 4, 0, 0, TAU); ctx.fill(); }
    if (c.st === 2 && c.got != null) drawTreat(U, ctx, TREATS[c.got].id, 30, 40, 0.7);
    ctx.restore();
  }
  function drawBubble(g, ctx, c, x, y) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.95)'; g.rr(ctx, x - 34, y - 34, 68, 62, 16); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 6, y + 27); ctx.lineTo(x + 6, y + 27); ctx.lineTo(x, y + 38); ctx.fill();
    drawTreat(g, ctx, TREATS[c.want].id, x, y - 6, 0.85);
    // פס סבלנות
    const k = Math.max(0, c.pat / c.max);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; g.rr(ctx, x - 26, y + 16, 52, 6, 3); ctx.fill();
    ctx.fillStyle = k > 0.5 ? '#43c46b' : k > 0.25 ? '#ffb020' : '#ff5a5a'; g.rr(ctx, x - 26, y + 16, 52 * k, 6, 3); ctx.fill();
    ctx.restore();
  }
  function drawCounter(U, ctx) {
    // ויטרינה מזכוכית מעל דלפק עץ
    const x = 474, w = 326;
    ctx.fillStyle = 'rgba(200,240,255,.28)'; U.rr(ctx, x, COUNTER_Y, w, 120, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; U.rr(ctx, x, COUNTER_Y, w, 120, 10); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(x + 8, 438 + 4, w - 16, 4);
    const wood = ctx.createLinearGradient(0, 470, 0, 510); wood.addColorStop(0, '#c98a4b'); wood.addColorStop(1, '#8f5a2b');
    ctx.fillStyle = wood; ctx.fillRect(x - 6, 470, w + 12, 40);
    ctx.fillStyle = '#e7b47c'; ctx.fillRect(x - 6, 470, w + 12, 6);
  }
  function drawGoalBar(g, ctx, S) {
    const x = 186, y = 10, w = 600, h = 46;
    ctx.fillStyle = 'rgba(90,40,20,.75)'; g.rr(ctx, x, y, w, h, 14); ctx.fill();
    const k = Math.min(1, S.earned / S.target);
    g.rr(ctx, x + 150, y + 14, w - 300, 18, 9); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    if (k > 0) { g.rr(ctx, x + 150, y + 14, (w - 300) * k, 18, 9); ctx.fillStyle = S.reached ? '#7ed957' : '#ffd84d'; ctx.fill(); }
    g.text(ctx, S.earned + ' / ' + S.target + ' 🪙', x + w / 2, y + 24, { size: 15, color: '#3a1d05', dir: 'ltr' });
    g.text(ctx, g.t('dayN', { n: S.day }), g.rtl ? x + w - 76 : x + 76, y + 23, { size: 19, color: '#fff3dc' });
    const sec = Math.max(0, Math.ceil(S.left));
    g.text(ctx, '⏱ ' + sec, g.rtl ? x + 70 : x + w - 70, y + 23, { size: 20, color: sec <= 10 ? '#ff8a80' : '#fff3dc', dir: 'ltr' });
  }
  function drawUpg(g, ctx, S, t) {
    upgBtns().forEach((b, i) => {
      const u = UPG[i], lvl = S.up[u.id], max = lvl >= u.max, c = max ? 0 : upCost(u, lvl), can = !max && S.coins >= c;
      const pop = S.upPop[i] || 0;
      ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(1 + pop * 0.06, 1 + pop * 0.06); ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
      ctx.fillStyle = 'rgba(0,0,0,.15)'; g.rr(ctx, b.x, b.y + 4, b.w, b.h, 16); ctx.fill();
      ctx.fillStyle = can ? '#fff8ec' : '#f1e4d4'; g.rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill();
      ctx.strokeStyle = can ? '#ffb347' : 'rgba(150,100,60,.3)'; ctx.lineWidth = can ? 3 : 2; ctx.stroke();
      // סמל
      const ix = b.x + 30, iy = b.y + 34;
      if (u.id === 'oven') { drawOven(g, ctx, ix, iy - 6, 0.16, 0.8, 0, t, 0); }
      else if (u.id === 'helper') drawChef(g, ctx, ix, iy + 4, 0.75, t);
      else if (u.id === 'shelf') { ctx.fillStyle = '#c98a4b'; ctx.fillRect(ix - 20, iy + 6, 40, 5); ctx.fillRect(ix - 20, iy - 12, 40, 5); drawTreat(g, ctx, 'bread', ix - 9, iy - 18, 0.35); drawTreat(g, ctx, 'donut', ix + 9, iy - 1, 0.35); }
      else { ctx.fillStyle = '#ff7b8a'; g.rr(ctx, ix - 20, iy - 14, 40, 26, 6); ctx.fill(); ctx.fillStyle = '#ffd84d'; star(ctx, ix, iy - 1, 9); }
      g.text(ctx, g.t('u_' + u.id), b.x + 98, b.y + 26, { size: 14, color: '#5a2d0c', maxW: 112 });
      for (let k = 0; k < u.max; k++) { ctx.fillStyle = k < lvl ? '#ff9e3d' : 'rgba(150,100,60,.25)'; g.circle(ctx, b.x + 68 + k * 13, b.y + 50, 5); ctx.fill(); }
      g.text(ctx, max ? g.t('maxed') : '🪙 ' + c, b.x + b.w / 2, b.y + 78, { size: 17, color: max ? '#43a35b' : can ? '#c46a00' : '#b07a5a', dir: 'ltr' });
      ctx.restore();
      if (S.kUp === i) { ctx.strokeStyle = '#4f9dff'; ctx.lineWidth = 3; g.rr(ctx, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 18); ctx.stroke(); }
    });
  }
  function drawRecipes(g, ctx, S, t) {
    recipeBtns(S).forEach(b => {
      const T = TREATS[b.i], open = unlocked(S, b.i), on = S.recipe === b.i;
      ctx.fillStyle = on ? '#ffd84d' : open ? '#fff8ec' : 'rgba(255,255,255,.45)'; g.rr(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill();
      ctx.strokeStyle = on ? '#e08a00' : 'rgba(150,100,60,.35)'; ctx.lineWidth = on ? 3 : 1.5; ctx.stroke();
      if (open) {
        drawTreat(g, ctx, T.id, b.x + b.w / 2, b.y + 30, 0.8);
        g.text(ctx, '🪙' + T.price, b.x + b.w / 2, b.y + 63, { size: 14, color: '#7a3e00', dir: 'ltr' });
        if (!g.touch) g.text(ctx, String(b.i + 1), b.x + 11, b.y + 11, { size: 11, color: 'rgba(122,62,0,.6)' });
      } else {
        ctx.save(); ctx.globalAlpha = 0.25; drawTreat(g, ctx, T.id, b.x + b.w / 2, b.y + 30, 0.8); ctx.restore();
        g.text(ctx, '🔒 ' + T.lv, b.x + b.w / 2, b.y + 63, { size: 13, color: '#7a5a40', dir: 'ltr' });
      }
    });
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: {
      title: 'המאפייה המתוקה', tagline: 'הקש, אפה, מכור — והפוך למאפייה הכי טעימה בעיר!',
      help: ['הקש על התנור כדי לאפות. כשהפס מתמלא — המאפה עובר לוויטרינה', 'הלקוחות קונים לבד את מה שבבועה שלהם, אם יש בוויטרינה', 'בחר מה לאפות בכפתורים למטה. מאפים מפוארים שווים יותר · הקשה על מאפה בוויטרינה מוכרת אותו בחצי מחיר', 'בשדרוגים (משמאל): תנור גדול, אופים עוזרים, מדף גדול ושלט נוצץ', 'מקלדת: רווח — לאפות · 1-7 מתכון · Q W E R שדרוגים · X מכירה מהירה'],
      helpTouch: ['הקש על התנור כדי לאפות. כשהפס מתמלא — המאפה עובר לוויטרינה', 'הלקוחות קונים לבד את מה שבבועה שלהם, אם יש בוויטרינה', 'בחר מה לאפות בכפתורים למטה. מאפים מפוארים שווים יותר · הקשה על מאפה בוויטרינה מוכרת אותו בחצי מחיר', 'בשדרוגים (משמאל): תנור גדול, אופים עוזרים, מדף גדול ושלט נוצץ'],
      t_bread: 'לחם', t_croissant: 'קרואסון', t_cupcake: 'קאפקייק', t_donut: 'סופגנייה', t_pie: 'פאי', t_cake: 'עוגה', t_rainbow: 'עוגת קשת',
      u_oven: 'תנור גדול', u_helper: 'אופה עוזר', u_shelf: 'מדף גדול', u_sign: 'שלט נוצץ', maxed: 'מקסימום!',
      dayN: 'יום {n}', coins: 'מטבעות', shelfFull: 'הוויטרינה מלאה!', noMoney: 'אין מספיק מטבעות', fromDay: 'נפתח ביום {n}', tip: 'טיפ! 💖',
      goalHit: 'היעד הושג! עוד כוכבים על כל מטבע', closing: 'המאפייה נסגרת!', dayDone: 'יום {n} הצליח!', dayFail: 'כמעט! לא הגעת ליעד',
      earned: 'הרווחת {n} מתוך {m}', newTreat: 'מאפה חדש נפתח: {name}!', tapOven: 'הקש על התנור!',
    },
    en: {
      title: 'The Sweet Bakery', tagline: 'Tap, bake, sell — become the yummiest bakery in town!',
      help: ['Tap the oven to bake. When the bar fills, the treat goes to the display', 'Customers buy what’s in their bubble by themselves — if it’s on display', 'Pick what to bake with the buttons below. Fancy treats are worth more · Tap a treat on display to sell it for half price', 'Upgrades (left): bigger oven, helper bakers, bigger shelf and a shiny sign', 'Keys: Space — bake · 1-7 recipe · Q W E R upgrades · X quick sale'],
      helpTouch: ['Tap the oven to bake. When the bar fills, the treat goes to the display', 'Customers buy what’s in their bubble by themselves — if it’s on display', 'Pick what to bake with the buttons below. Fancy treats are worth more · Tap a treat on display to sell it for half price', 'Upgrades (left): bigger oven, helper bakers, bigger shelf and a shiny sign'],
      t_bread: 'Bread', t_croissant: 'Croissant', t_cupcake: 'Cupcake', t_donut: 'Donut', t_pie: 'Pie', t_cake: 'Cake', t_rainbow: 'Rainbow cake',
      u_oven: 'Big oven', u_helper: 'Helper baker', u_shelf: 'Big shelf', u_sign: 'Shiny sign', maxed: 'Max!',
      dayN: 'Day {n}', coins: 'Coins', shelfFull: 'The display is full!', noMoney: 'Not enough coins', fromDay: 'Opens on day {n}', tip: 'Tip! 💖',
      goalHit: 'Goal reached! Every extra coin means more stars', closing: 'Closing time!', dayDone: 'Day {n} done!', dayFail: 'So close! Goal not reached',
      earned: 'You earned {n} of {m}', newTreat: 'New treat unlocked: {name}!', tapOven: 'Tap the oven!',
    },
    ar: {
      title: 'المخبز الحلو', tagline: 'المس، اخبز، بِع — وكن أطيب مخبز في المدينة!',
      help: ['المس الفرن لتخبز. عندما يمتلئ الشريط — تنتقل الحلوى إلى الواجهة', 'الزبائن يشترون وحدهم ما في فقاعتهم، إن كان في الواجهة', 'اختر ما تخبزه من الأزرار في الأسفل. الحلويات الفاخرة أغلى', 'التحسينات (يساراً): فرن كبير، خبازون مساعدون، رف كبير ولافتة لامعة', 'المفاتيح: المسافة — اخبز · 1-7 الوصفة · Q W E R تحسينات'],
      helpTouch: ['المس الفرن لتخبز. عندما يمتلئ الشريط — تنتقل الحلوى إلى الواجهة', 'الزبائن يشترون وحدهم ما في فقاعتهم، إن كان في الواجهة', 'اختر ما تخبزه من الأزرار في الأسفل. الحلويات الفاخرة أغلى', 'التحسينات (يساراً): فرن كبير، خبازون مساعدون، رف كبير ولافتة لامعة'],
      t_bread: 'خبز', t_croissant: 'كرواسون', t_cupcake: 'كب كيك', t_donut: 'دونات', t_pie: 'فطيرة', t_cake: 'كعكة', t_rainbow: 'كعكة قوس قزح',
      u_oven: 'فرن كبير', u_helper: 'خباز مساعد', u_shelf: 'رف كبير', u_sign: 'لافتة لامعة', maxed: 'الأقصى!',
      dayN: 'اليوم {n}', coins: 'العملات', shelfFull: 'الواجهة ممتلئة!', noMoney: 'لا تكفي العملات', fromDay: 'يُفتح في اليوم {n}', tip: 'بقشيش! 💖',
      goalHit: 'تحقق الهدف! كل عملة إضافية تعني نجوماً أكثر', closing: 'وقت الإغلاق!', dayDone: 'نجح اليوم {n}!', dayFail: 'قريب جداً! لم تصل للهدف',
      earned: 'ربحت {n} من {m}', newTreat: 'حلوى جديدة: {name}!', tapOven: 'المس الفرن!',
    },
    es: {
      title: 'La Pastelería Dulce', tagline: 'Toca, hornea, vende: ¡la pastelería más rica de la ciudad!',
      help: ['Toca el horno para hornear. Cuando la barra se llena, el dulce va a la vitrina', 'Los clientes compran solos lo de su burbuja, si está en la vitrina', 'Elige qué hornear con los botones de abajo. Los dulces finos valen más', 'Mejoras (izquierda): horno grande, pasteleros ayudantes, estante grande y cartel brillante', 'Teclas: Espacio, hornear · 1-7 receta · Q W E R mejoras'],
      helpTouch: ['Toca el horno para hornear. Cuando la barra se llena, el dulce va a la vitrina', 'Los clientes compran solos lo de su burbuja, si está en la vitrina', 'Elige qué hornear con los botones de abajo. Los dulces finos valen más', 'Mejoras (izquierda): horno grande, pasteleros ayudantes, estante grande y cartel brillante'],
      t_bread: 'Pan', t_croissant: 'Cruasán', t_cupcake: 'Magdalena', t_donut: 'Dona', t_pie: 'Tarta', t_cake: 'Pastel', t_rainbow: 'Pastel arcoíris',
      u_oven: 'Horno grande', u_helper: 'Ayudante', u_shelf: 'Estante grande', u_sign: 'Cartel brillante', maxed: '¡Máximo!',
      dayN: 'Día {n}', coins: 'Monedas', shelfFull: '¡La vitrina está llena!', noMoney: 'No tienes monedas suficientes', fromDay: 'Se abre el día {n}', tip: '¡Propina! 💖',
      goalHit: '¡Meta cumplida! Cada moneda extra da más estrellas', closing: '¡Hora de cerrar!', dayDone: '¡Día {n} superado!', dayFail: '¡Casi! No llegaste a la meta',
      earned: 'Ganaste {n} de {m}', newTreat: 'Nuevo dulce: {name}!', tapOven: '¡Toca el horno!',
    },
    fr: {
      title: 'La Douce Boulangerie', tagline: 'Touche, cuis, vends : deviens la boulangerie la plus gourmande !',
      help: ['Touche le four pour cuire. Quand la barre est pleine, la douceur va en vitrine', 'Les clients achètent seuls ce qui est dans leur bulle, si c’est en vitrine', 'Choisis quoi cuire avec les boutons du bas. Les douceurs chics valent plus', 'Améliorations (à gauche) : grand four, mitrons, grande étagère et enseigne brillante', 'Touches : Espace, cuire · 1-7 recette · Q W E R améliorations'],
      helpTouch: ['Touche le four pour cuire. Quand la barre est pleine, la douceur va en vitrine', 'Les clients achètent seuls ce qui est dans leur bulle, si c’est en vitrine', 'Choisis quoi cuire avec les boutons du bas. Les douceurs chics valent plus', 'Améliorations (à gauche) : grand four, mitrons, grande étagère et enseigne brillante'],
      t_bread: 'Pain', t_croissant: 'Croissant', t_cupcake: 'Cupcake', t_donut: 'Beignet', t_pie: 'Tarte', t_cake: 'Gâteau', t_rainbow: 'Gâteau arc-en-ciel',
      u_oven: 'Grand four', u_helper: 'Mitron', u_shelf: 'Grande étagère', u_sign: 'Enseigne', maxed: 'Max !',
      dayN: 'Jour {n}', coins: 'Pièces', shelfFull: 'La vitrine est pleine !', noMoney: 'Pas assez de pièces', fromDay: 'Ouvre au jour {n}', tip: 'Pourboire ! 💖',
      goalHit: 'Objectif atteint ! Chaque pièce en plus donne des étoiles', closing: 'C’est l’heure de fermer !', dayDone: 'Jour {n} réussi !', dayFail: 'Presque ! Objectif manqué',
      earned: 'Tu as gagné {n} sur {m}', newTreat: 'Nouvelle douceur : {name} !', tapOven: 'Touche le four !',
    },
    pt: {
      title: 'A Padaria Doce', tagline: 'Toque, asse, venda: vire a padaria mais gostosa da cidade!',
      help: ['Toque no forno para assar. Quando a barra enche, o doce vai para a vitrine', 'Os clientes compram sozinhos o que está no balão, se estiver na vitrine', 'Escolha o que assar nos botões de baixo. Doces chiques valem mais', 'Melhorias (esquerda): forno grande, padeiros ajudantes, prateleira grande e placa brilhante', 'Teclas: Espaço, assar · 1-7 receita · Q W E R melhorias'],
      helpTouch: ['Toque no forno para assar. Quando a barra enche, o doce vai para a vitrine', 'Os clientes compram sozinhos o que está no balão, se estiver na vitrine', 'Escolha o que assar nos botões de baixo. Doces chiques valem mais', 'Melhorias (esquerda): forno grande, padeiros ajudantes, prateleira grande e placa brilhante'],
      t_bread: 'Pão', t_croissant: 'Croissant', t_cupcake: 'Cupcake', t_donut: 'Rosquinha', t_pie: 'Torta', t_cake: 'Bolo', t_rainbow: 'Bolo arco-íris',
      u_oven: 'Forno grande', u_helper: 'Ajudante', u_shelf: 'Prateleira', u_sign: 'Placa brilhante', maxed: 'Máximo!',
      dayN: 'Dia {n}', coins: 'Moedas', shelfFull: 'A vitrine está cheia!', noMoney: 'Moedas insuficientes', fromDay: 'Abre no dia {n}', tip: 'Gorjeta! 💖',
      goalHit: 'Meta batida! Cada moeda a mais vale estrelas', closing: 'Hora de fechar!', dayDone: 'Dia {n} concluído!', dayFail: 'Quase! Não chegou à meta',
      earned: 'Você ganhou {n} de {m}', newTreat: 'Novo doce: {name}!', tapOven: 'Toque no forno!',
    },
    ru: {
      title: 'Сладкая пекарня', tagline: 'Нажимай, пеки, продавай — стань самой вкусной пекарней города!',
      help: ['Нажимай на печь, чтобы печь. Когда полоска заполнится, выпечка попадёт на витрину', 'Покупатели сами берут то, что в их облачке, если это есть на витрине', 'Выбирай, что печь, кнопками внизу. Нарядная выпечка дороже', 'Улучшения (слева): большая печь, помощники, большая полка и яркая вывеска', 'Клавиши: Пробел — печь · 1-7 рецепт · Q W E R улучшения'],
      helpTouch: ['Нажимай на печь, чтобы печь. Когда полоска заполнится, выпечка попадёт на витрину', 'Покупатели сами берут то, что в их облачке, если это есть на витрине', 'Выбирай, что печь, кнопками внизу. Нарядная выпечка дороже', 'Улучшения (слева): большая печь, помощники, большая полка и яркая вывеска'],
      t_bread: 'Хлеб', t_croissant: 'Круассан', t_cupcake: 'Капкейк', t_donut: 'Пончик', t_pie: 'Пирог', t_cake: 'Торт', t_rainbow: 'Радужный торт',
      u_oven: 'Большая печь', u_helper: 'Помощник', u_shelf: 'Большая полка', u_sign: 'Яркая вывеска', maxed: 'Максимум!',
      dayN: 'День {n}', coins: 'Монеты', shelfFull: 'Витрина заполнена!', noMoney: 'Не хватает монет', fromDay: 'Откроется в день {n}', tip: 'Чаевые! 💖',
      goalHit: 'Цель выполнена! Каждая лишняя монета — больше звёзд', closing: 'Пекарня закрывается!', dayDone: 'День {n} пройден!', dayFail: 'Почти! Цель не достигнута',
      earned: 'Ты заработал {n} из {m}', newTreat: 'Новая выпечка: {name}!', tapOven: 'Нажми на печь!',
    },
    de: {
      title: 'Die süße Bäckerei', tagline: 'Tippen, backen, verkaufen – werde die leckerste Bäckerei der Stadt!',
      help: ['Tippe auf den Ofen, um zu backen. Ist der Balken voll, kommt das Gebäck in die Vitrine', 'Kunden kaufen selbst, was in ihrer Blase ist – wenn es in der Vitrine liegt', 'Wähle unten, was du backst. Feines Gebäck bringt mehr', 'Upgrades (links): großer Ofen, Helfer-Bäcker, großes Regal und ein glänzendes Schild', 'Tasten: Leertaste backen · 1-7 Rezept · Q W E R Upgrades'],
      helpTouch: ['Tippe auf den Ofen, um zu backen. Ist der Balken voll, kommt das Gebäck in die Vitrine', 'Kunden kaufen selbst, was in ihrer Blase ist – wenn es in der Vitrine liegt', 'Wähle unten, was du backst. Feines Gebäck bringt mehr', 'Upgrades (links): großer Ofen, Helfer-Bäcker, großes Regal und ein glänzendes Schild'],
      t_bread: 'Brot', t_croissant: 'Croissant', t_cupcake: 'Cupcake', t_donut: 'Donut', t_pie: 'Kuchen', t_cake: 'Torte', t_rainbow: 'Regenbogentorte',
      u_oven: 'Großer Ofen', u_helper: 'Helfer', u_shelf: 'Großes Regal', u_sign: 'Glanzschild', maxed: 'Max!',
      dayN: 'Tag {n}', coins: 'Münzen', shelfFull: 'Die Vitrine ist voll!', noMoney: 'Nicht genug Münzen', fromDay: 'Ab Tag {n}', tip: 'Trinkgeld! 💖',
      goalHit: 'Ziel erreicht! Jede weitere Münze bringt Sterne', closing: 'Feierabend!', dayDone: 'Tag {n} geschafft!', dayFail: 'Knapp! Ziel nicht erreicht',
      earned: 'Du hast {n} von {m} verdient', newTreat: 'Neues Gebäck: {name}!', tapOven: 'Tippe auf den Ofen!',
    },
  };

  let bgCache = null;
  function background(g) {
    if (bgCache) return bgCache;
    try {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      const x = c.getContext('2d'); x.scale(2, 2);
      drawRoom(g, x, W, H);
      bgCache = c;
    } catch (e) { bgCache = null; }
    return bgCache;
  }

  GK.register('bakery-tap', {
    w: W, h: H, bg: '#3b1f12', accent: '#ffb347',
    levels: DAYS,
    text: TEXT,

    init(g) {
      const P = loadProg(g), day = g.demo ? 9 : g.level;
      const S = g.s = {
        t: 0, day, coins: P.coins, up: P.up, target: TARGET[day], left: dayLen(day), earned: 0, sold: 0, made: 0, lost: 0,
        recipe: 0, prog: 0, held: null, shelf: [], flyIn: [], cust: [null, null, null], nextC: 1.5, helpAcc: 0,
        helpers: [], ovenBump: 0, upPop: [0, 0, 0, 0], coinPop: 0, warnT: -9, reached: false, closing: false, endT: 0, botT: 0, kUp: -1, tapsHand: 0,
      };
      for (let k = 0; k < S.up.helper; k++) S.helpers.push({ ph: k * 1.3 });
      if (g.demo) {
        S.shelf = [0, 2, 3, 1, 4, 0].map(ti => ({ ti, born: 0 }));
        S.cust = [0, 1, 2].map(i => { const c = newCustomer(S, i); c.x = SPOTS[i]; c.st = 1; c.want = [2, 4, 5][i]; c.look = ANIMALS[[0, 2, 4][i]]; c.pat = c.max * (0.9 - i * 0.25); return c; });
        S.prog = 6; S.recipe = 3;
        if (!S.helpers.length) S.helpers = [{ ph: 0 }, { ph: 1 }];
      }
    },

    step(g) {
      const S = g.s;
      S.t += DT;
      if (S.ovenBump > 0) S.ovenBump = Math.max(0, S.ovenBump - DT * 6);
      if (S.coinPop > 0) S.coinPop = Math.max(0, S.coinPop - DT * 4);
      for (let i = 0; i < 4; i++) if (S.upPop[i] > 0) S.upPop[i] = Math.max(0, S.upPop[i] - DT * 4);
      for (const h of S.helpers) h.ph += DT;
      // אם התפנה מקום בוויטרינה — המאפה שחיכה בתנור יוצא
      if (S.held != null && S.shelf.length < shelfCap(S.up)) { const h = S.held; S.held = null; addToShelf(g, h); }
      if (S.left > 0) {
        S.left -= DT;
        if (S.left <= 10 && Math.floor(S.left + DT) !== Math.floor(S.left)) g.sfx('tick', { p: 1.3 });
        if (S.left <= 0) { S.left = 0; S.closing = true; g.msg(g.t('closing'), 1400, '#ffe066'); g.sfx('power'); }
      }
      stepDay(g, S);
      if (S.closing && !S.endT && !S.cust.some(c => c && c.st < 2)) S.endT = S.t + 0.8;
      if (S.closing && !S.endT) { // לקוחות שעוד מחכים הולכים הביתה בסגירה אחרי רגע
        S.cust.forEach(c => { if (c && c.st === 1) c.pat = Math.min(c.pat, 1.2); });
      }
      if (S.endT && S.t >= S.endT && g.state === 'play') {
        saveProg(g);
        const text = g.t('earned', { n: S.earned, m: S.target });
        if (S.earned >= S.target) {
          const nt = TREATS.find(t => t.lv === S.day + 1);
          const extra = nt ? ' · ' + g.t('newTreat', { name: g.t('t_' + nt.id) }) : '';
          g.completeLevel(S.earned >= S.target * 1.5 ? 3 : S.earned >= S.target * 1.2 ? 2 : 1, { text: text + extra, title: g.t('dayDone', { n: S.day }) });
        } else g.end({ result: 'lose', score: null, text, title: g.t('dayFail') });
      }
      g.hud([[g.t('coins'), '🪙 ' + S.coins, '#ffd84d'], [g.t('level'), S.day + '/' + DAYS]]);
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.shelf) return;
      S.t += DT;
      for (const h of S.helpers) h.ph += DT;
      for (const c of S.cust) if (c) c.ph += DT;
    },

    destroy(g) { saveProg(g); try { g.canvas.style.cursor = ''; } catch (e) {} },

    // בוט לבדיקות: מקיש על התנור, בוחר את מה שהלקוחות מבקשים וקונה שדרוגים
    bot(g) {
      const S = g.s;
      S.botT++;
      if (S.botT % 5 === 0) spec.onPointer(g, 'down', { x: OVEN.x, y: OVEN.y, id: 3 });
      if (S.botT % 40 === 0) {
        const need = S.cust.filter(c => c && c.st === 1 && !S.shelf.some(it => it.ti === c.want)).map(c => c.want);
        if (need.length && need[0] !== S.recipe && S.prog < 2) { const b = recipeBtns(S)[need[0]]; spec.onPointer(g, 'down', { x: b.x + b.w / 2, y: b.y + b.h / 2, id: 3 }); }
        if (need.length && S.shelf.length >= shelfCap(S.up)) {
          const wants = S.cust.filter(c => c && c.st === 1).map(c => c.want);
          const k = S.shelf.findIndex(it => wants.indexOf(it.ti) < 0);
          if (k >= 0) { const sl = shelfSlot(S, k); spec.onPointer(g, 'down', { x: sl.x, y: sl.y, id: 3 }); }
        }
        for (let i = 0; i < UPG.length; i++) { const u = UPG[i], l = S.up[u.id]; if (l < u.max && S.coins >= upCost(u, l) * 1.3) { const b = upgBtns()[i]; spec.onPointer(g, 'down', { x: b.x + b.w / 2, y: b.y + b.h / 2, id: 3 }); break; } }
      }
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { if (!e.repeat) bake(g, tapPower(S.up), true); return; }
      const m = /^(?:Digit|Numpad)([1-7])$/.exec(c);
      if (m) { pickRecipe(g, +m[1] - 1); return; }
      const u = { KeyQ: 0, KeyW: 1, KeyE: 2, KeyR: 3 }[c];
      if (u != null && !e.repeat) { S.kUp = u; buyUpg(g, u); return; }
      if ((c === 'KeyX' || c === 'Backspace') && !e.repeat) quickSell(g, 0);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.shelf) return;
      if (type === 'move') {
        const over = Math.abs(p.x - OVEN.x) < 115 && Math.abs(p.y - OVEN.y) < 130 || upgBtns().some(b => inR(p, b)) || recipeBtns(S).some(b => inR(p, b));
        try { g.canvas.style.cursor = over ? 'pointer' : 'default'; } catch (er) {}
        return;
      }
      if (type !== 'down') return;
      if (Math.abs(p.x - OVEN.x) < 115 && Math.abs(p.y - OVEN.y) < 130) { bake(g, tapPower(S.up), true); return; }
      const u = upgBtns().find(b => inR(p, b));
      if (u) { S.kUp = -1; buyUpg(g, u.i); return; }
      const r = recipeBtns(S).find(b => inR(p, b));
      if (r) { pickRecipe(g, r.i); return; }
      for (let k = S.shelf.length - 1; k >= 0; k--) { const sl = shelfSlot(S, k); if (Math.abs(p.x - sl.x) < 26 && Math.abs(p.y - sl.y) < 24) { quickSell(g, k); return; } }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S || !S.shelf) return;
      const t = S.t;
      const bgc = background(g);
      if (bgc) ctx.drawImage(bgc, 0, 0, W, H); else drawRoom(g, ctx, W, H);
      // לקוחות מאחורי הוויטרינה
      for (const c of S.cust) if (c) drawAnimal(g, ctx, c, c.x, 268, t);
      drawCounter(g, ctx);
      // מדפים בוויטרינה
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(482, 438, 300, 4);
      S.shelf.forEach((it, k) => { if (S.flyIn.some(f => f.ti === it.ti && f.t < 1 && k === S.shelf.length - 1)) return; const sl = shelfSlot(S, k); drawTreat(g, ctx, TREATS[it.ti].id, sl.x, sl.y, 0.82 * sl.s); });
      for (const c of S.cust) if (c && c.st === 1) drawBubble(g, ctx, c, c.x, 166);
      // תנור, עוזרים ופס התקדמות
      const T = TREATS[S.recipe], k = Math.min(1, S.prog / T.taps);
      S.helpers.forEach((h, i) => drawChef(g, ctx, OVEN.x + (i % 2 ? 140 : -140), OVEN.y + 60 - Math.floor(i / 2) * 70, 1, h.ph + i));
      drawOven(g, ctx, OVEN.x, OVEN.y, 1, k, S.ovenBump, t, S.up.oven);
      ctx.save(); ctx.globalAlpha = 0.85; drawTreat(g, ctx, T.id, OVEN.x, OVEN.y + 34, 0.9 + k * 0.3); ctx.restore();
      g.rr(ctx, OVEN.x - 100, OVEN.y + 150, 200, 20, 10); ctx.fillStyle = 'rgba(60,20,10,.35)'; ctx.fill();
      if (k > 0) { g.rr(ctx, OVEN.x - 98, OVEN.y + 152, 196 * k, 16, 8); ctx.fillStyle = S.held != null ? '#ff8a80' : '#ffb347'; ctx.fill(); }
      g.text(ctx, S.held != null ? g.t('shelfFull') : g.t('t_' + T.id), OVEN.x, OVEN.y + 160, { size: 13, color: '#fff', stroke: 'rgba(60,20,10,.6)', strokeW: 3 });
      if (!g.demo && S.made === 0 && S.t > 1.5) g.text(ctx, g.t('tapOven') + ' 👆', OVEN.x, OVEN.y - 152 + Math.sin(t * 5) * 4, { size: 22, color: '#5a2d0c', stroke: '#fff3dc', strokeW: 5 });
      // מאפים שעפים
      for (const f of S.flyIn) { const e = g.ease.inOut(Math.min(1, f.t)); drawTreat(g, ctx, TREATS[f.ti].id, f.x0 + (f.x1 - f.x0) * e, f.y0 + (f.y1 - f.y0) * e - Math.sin(e * Math.PI) * 90, 0.9); }
      if (!g.demo) { drawGoalBar(g, ctx, S); drawUpg(g, ctx, S, t); drawRecipes(g, ctx, S, t); }
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, h / 540); ctx.translate(0, -30);
      drawRoom(k, ctx, 800, 600);
      const S = { up: { shelf: 1 } };
      [[0, 'bear', 2], [1, 'bunny', 5], [2, 'cat', 3]].forEach(([i, kind, want]) => { const c = { look: ANIMALS.find(a => a.kind === kind), ph: i, mood: i === 0 ? 1 : 0, st: 1, want, pat: 10, max: 12 }; drawAnimal(k, ctx, c, SPOTS[i], 268, 0); drawBubble(k, ctx, c, SPOTS[i], 166); });
      drawCounter(k, ctx);
      ['bread', 'cupcake', 'donut', 'croissant', 'pie', 'cake'].forEach((id, i) => { const sl = shelfSlot(S, i); drawTreat(k, ctx, id, sl.x, sl.y, 0.82); });
      drawChef(k, ctx, 175, 350, 1.3, 0.3);
      drawOven(k, ctx, 330, 330, 1.15, 0.9, 0, 0.4, 3);
      drawTreat(k, ctx, 'rainbow', 330, 372, 1.5);
      for (let i = 0; i < 18; i++) { ctx.fillStyle = ['#ffffff', '#ffd84d', '#ff8fb8'][i % 3]; k.circle(ctx, 250 + (i * 47) % 180, 150 + (i * 31) % 70, 3 + (i % 3)); ctx.fill(); }
      ctx.restore();
    },
  });
  const spec = GK.games['bakery-tap'];
})();
