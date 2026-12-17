// ============================================================
//  דוכן הלימונדה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מנהלים דוכן לימונדה 14 ימים: בודקים תחזית, קונים לימונים, סוכר, כוסות וקרח,
//  קובעים מתכון ומחיר, ורואים איך הלקוחות המצוירים מגיבים. אירועים מפתיעים,
//  גרף כסף, והניקוד הוא הרווח בסוף.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const DAYS = 14, START = 30, CUPS_PER = 8;
  const DAY_FRAMES = 2100;                          // יום שלם במהירות רגילה (35 שניות)
  const WEATHER = {
    hot: { icon: '🔥', t: [32, 37], thirst: 0.78, walk: 60, ideal: 5, ice: 4 },
    sunny: { icon: '☀️', t: [26, 31], thirst: 0.62, walk: 48, ideal: 4, ice: 3 },
    cloudy: { icon: '⛅', t: [20, 25], thirst: 0.42, walk: 34, ideal: 3, ice: 2 },
    rainy: { icon: '🌧️', t: [14, 19], thirst: 0.26, walk: 20, ideal: 2, ice: 1 },
  };
  const WORDER = ['rainy', 'cloudy', 'sunny', 'hot'];
  const ITEMS = [
    { id: 'lemons', icon: '🍋', pack: 12, price: 5 },
    { id: 'sugar', icon: '🍬', pack: 20, price: 3 },
    { id: 'cups', icon: '🥤', pack: 25, price: 3 },
    { id: 'ice', icon: '🧊', pack: 50, price: 3 },
  ];
  const RECIPE = [
    { id: 'rL', min: 1, max: 9 }, { id: 'rS', min: 0, max: 9 }, { id: 'rI', min: 0, max: 6 }, { id: 'price', min: 1, max: 12 },
  ];
  const EVENTS = ['parade', 'lemonUp', 'sugarSale', 'roadwork', 'rival', 'heat', 'cat', 'festival'];
  const SKIN = ['#ffd3b0', '#e9b48c', '#c68642', '#8d5524', '#f1c27d'];
  const SHIRT = ['#ff595e', '#1982c4', '#8ac926', '#6a4c93', '#ff924c', '#00bbf9', '#f15bb5', '#2ec4b6'];

  // ---------- פריסת לוח התכנון ----------
  const SHOP_ROW = i => ({ y: 206 + i * 68 });
  const C = { shopMinus: 288, shopPlus: 340, recMinus: 560, recPlus: 690, bw: 46, bh: 46 };
  const OPEN_BTN = { x: 470, y: 500, w: 290, h: 62 };
  const NEXT_BTN = { x: 270, y: 500, w: 260, h: 62 };
  const SPEED_BTNS = [1, 2, 4].map((s, i) => ({ x: 560 + i * 62, y: 540, w: 56, h: 44, s }));
  const SKIP_BTN = { x: 746, y: 540, w: 44, h: 44 };
  const inBox = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  function planCtl(i) {
    if (i < 4) { const y = SHOP_ROW(i).y; return { minus: { x: C.shopMinus, y: y - 23, w: C.bw, h: C.bh }, plus: { x: C.shopPlus, y: y - 23, w: C.bw, h: C.bh } }; }
    if (i < 8) { const y = SHOP_ROW(i - 4).y; return { minus: { x: C.recMinus, y: y - 23, w: C.bw, h: C.bh }, plus: { x: C.recPlus, y: y - 23, w: C.bw, h: C.bh } }; }
    return { btn: OPEN_BTN };
  }

  // ---------- כלכלה ----------
  function priceOf(S, it) {
    let p = it.price;
    if (S.event === 'lemonUp' && it.id === 'lemons') p = 9;
    if (S.event === 'sugarSale' && it.id === 'sugar') p = 1;
    return p;
  }
  function idealIce(w) { return WEATHER[w].ice; }
  function taste(S, iceUsed) {
    const L = S.rL, Sg = S.rS, I = iceUsed, w = S.weather;
    const picky = 1 + S.day * 0.05;                  // הלקוחות נעשים בררנים יותר עם הימים
    const q = 1 - picky * (0.12 * Math.abs(L - Sg - 1) + 0.07 * Math.abs(L + Sg - 8) + 0.12 * Math.abs(I - idealIce(w)));
    let issue = null, worst = 0;
    const cand = [
      ['sour', L - Sg - 2.5], ['sweet', Sg - L + 0.5], ['watery', 5.5 - (L + Sg)], ['strong', L + Sg - 11.5], ['warm', idealIce(w) - I - 1.5], ['cold', I - idealIce(w) - 1.5],
    ];
    for (const [k, v] of cand) if (v > worst) { worst = v; issue = k; }
    return { q: Math.max(0, Math.min(1, q)), issue };
  }
  function idealPrice(S) { return WEATHER[S.weather].ideal - (S.event === 'rival' ? 1 : 0) + (S.pop > 0.75 ? 1 : 0); }
  function buyChance(S) {
    const ip = idealPrice(S), p = S.price;
    const pf = p <= ip ? 1 + (ip - p) * 0.05 : Math.max(0, 1 - (p - ip) * (0.24 + S.day * 0.008));
    return { p: Math.min(0.95, WEATHER[S.weather].thirst * pf * (0.5 + S.pop)), pricey: pf < 0.6 };
  }
  function costPerCup(S) {
    const lp = ITEMS[0].price / ITEMS[0].pack, sp = ITEMS[1].price / ITEMS[1].pack;
    return (S.rL * lp + S.rS * sp) / CUPS_PER + ITEMS[2].price / ITEMS[2].pack + S.rI * ITEMS[3].price / ITEMS[3].pack;
  }

  // ---------- יום חדש ----------
  function newDay(g) {
    const S = g.s;
    S.day++;
    S.event = null; S.eventNote = null;
    if (S.day > 1 && Math.random() < 0.4) S.event = g.pick(EVENTS);
    let f = g.pick(S.day < 3 ? ['sunny', 'sunny', 'cloudy', 'hot'] : WORDER.concat(['sunny', 'sunny', 'hot']));
    if (S.event === 'heat') f = 'hot';
    S.forecast = f;
    S.temp = g.ri(WEATHER[f].t[0], WEATHER[f].t[1]);
    // התחזית לפעמים טועה
    S.weather = Math.random() < 0.18 && S.event !== 'heat' ? WORDER[Math.max(0, Math.min(3, WORDER.indexOf(f) + g.pick([-1, 1])))] : f;
    if (S.event === 'cat') { const lost = Math.floor(S.inv.lemons * 0.35); S.inv.lemons -= lost; S.eventNote = lost; }
    S.bought = [0, 0, 0, 0];
    S.spent = 0;
    S.phase = 'plan'; S.focus = 8;
    S.inv.ice = 0;                     // הקרח נמס בלילה
  }

  function openStand(g) {
    const S = g.s;
    if (S.phase !== 'plan') return;
    S.phase = 'sell'; S.clock = 0; S.speed = S.speed || 1;
    S.sold = 0; S.revenue = 0; S.walkers = []; S.custs = []; S.reacts = {}; S.lostSold = 0;
    const evm = { parade: 1.6, festival: 1.9, roadwork: 0.6 }[S.event] || 1;
    const n = Math.round(WEATHER[S.weather].walk * (0.85 + S.pop * 0.5) * evm * (0.9 + Math.random() * 0.2));
    S.queue = [];
    for (let i = 0; i < n; i++) S.queue.push(Math.random() * DAY_FRAMES * 0.92);
    S.queue.sort((a, b) => a - b);
    S.pitcher = 0;
    if (S.weather !== S.forecast) g.after(0.4, () => g.msg(g.t('surprise', { w: g.t(S.weather) }), 1600, '#ffd166'));
    g.sfx('start');
  }

  function closeDay(g) {
    const S = g.s;
    S.phase = 'report'; S.pt = 0;
    S.history.push(S.money);
    S.profitToday = S.revenue - S.spent;
    g.sfx(S.profitToday > 0 ? 'win' : 'lose');
  }

  function nextDay(g) {
    const S = g.s;
    if (S.phase !== 'report') return;
    if (S.day >= DAYS) {
      S.phase = 'over';
      const profit = S.money - START;
      return g.end({ score: profit, scoreLabel: g.t('profit'), text: g.t('finalText', { m: S.money, c: S.totalSold }), result: profit > 0 ? 'win' : 'lose', title: profit > 0 ? g.t('bizWin') : g.t('bizLose') });
    }
    newDay(g);
  }

  // ---------- פעולות (אותן פעולות לשחקן ולבוט) ----------
  const act = {
    buy(g, i) {
      const S = g.s, it = ITEMS[i], p = priceOf(S, it);
      if (S.money < p) { g.sfx('error'); g.msg(g.t('noMoney'), 900, '#ff6b6b'); return; }
      S.money -= p; S.spent += p; S.inv[it.id] += it.pack; S.bought[i]++;
      g.sfx('coin', { p: 0.9 + i * 0.08 });
      S.bump[i] = 1;
    },
    unbuy(g, i) {
      const S = g.s, it = ITEMS[i], p = priceOf(S, it);
      if (!S.bought[i] || S.inv[it.id] < it.pack) { g.sfx('error'); return; }
      S.money += p; S.spent -= p; S.inv[it.id] -= it.pack; S.bought[i]--;
      g.sfx('move', { p: 0.8 });
      S.bump[i] = 1;
    },
    rec(g, i, d) {
      const S = g.s, R = RECIPE[i];
      const v = Math.max(R.min, Math.min(R.max, S[R.id] + d));
      if (v === S[R.id]) { g.sfx('error'); return; }
      S[R.id] = v; g.sfx('tick', { p: 0.8 + v * 0.05 });
      S.bump[4 + i] = 1;
    },
    speed(g, s) { g.s.speed = s; g.sfx('click'); },
    skip(g) { const S = g.s; if (S.phase === 'sell') { S.skip = true; g.sfx('whoosh'); } },
  };
  function ctlAdjust(g, i, d) {
    if (i < 4) { if (d > 0) act.buy(g, i); else act.unbuy(g, i); }
    else if (i < 8) act.rec(g, i - 4, d);
  }

  // ---------- לקוחות ----------
  function newWalker(g) {
    const S = g.s, dir = Math.random() < 0.5 ? 1 : -1;
    return {
      x: dir > 0 ? -40 : W + 40, dir, speed: g.rnd(1.1, 1.8), skin: g.pick(SKIN), shirt: g.pick(SHIRT), hair: g.pick(['#2b2118', '#5a3825', '#e0b05a', '#a23e1a', '#111']),
      kid: Math.random() < 0.45, hat: Math.random() < 0.3, state: 'walk', t: 0, decided: false, cup: false, bubble: null, bubT: 0, step: Math.random() * 6,
      umb: S.weather === 'rainy', shades: S.weather === 'hot' && Math.random() < 0.6, wantStop: (dir > 0 ? 262 : 538) - dir * g.rnd(0, 34),
    };
  }
  function serve(g, w) {
    const S = g.s;
    if (S.pitcher <= 0) {
      if (S.inv.lemons >= S.rL && S.inv.sugar >= S.rS) { S.inv.lemons -= S.rL; S.inv.sugar -= S.rS; S.pitcher = CUPS_PER; S.pour = 30; }
      else return 'out';
    }
    if (S.inv.cups <= 0) return 'out';
    const ice = Math.min(S.rI, S.inv.ice);
    S.inv.ice -= ice; S.inv.cups--; S.pitcher--;
    S.money += S.price; S.revenue += S.price; S.sold++; S.totalSold++;
    const t = taste(S, ice);
    S.pop = Math.max(0.05, Math.min(1, S.pop + (t.q - 0.6) * 0.014));
    return t;
  }
  function stepWalkers(g) {
    const S = g.s;
    for (let i = S.walkers.length - 1; i >= 0; i--) {
      const w = S.walkers[i];
      w.t++; w.step += 0.18 * w.speed;
      if (w.bubT > 0) w.bubT--;
      if (w.state === 'walk') {
        w.x += w.dir * w.speed;
        if (!w.decided && Math.abs(w.x - w.wantStop) < 4) {
          w.decided = true;
          const bc = buyChance(S);
          if (Math.random() < bc.p) { w.state = 'queue'; w.t = 0; }
          else if (bc.pricey && Math.random() < 0.7) { w.bubble = 'pricey'; w.bubT = 90; countReact(S, 'pricey'); }
          else if (Math.random() < 0.25) { w.bubble = WEATHER[S.weather].thirst < 0.4 ? 'notThirsty' : 'pass'; w.bubT = 70; }
        }
      } else if (w.state === 'queue') {
        if (w.t === 26) {
          const r = serve(g, w);
          if (r === 'out') { w.bubble = 'soldOut'; w.bubT = 90; S.lostSold++; countReact(S, 'soldOut'); g.sfx('error'); }
          else {
            w.cup = true; g.sfx('coin');
            g.float(w.x, 250, '+' + S.price + ' 🪙', { color: '#ffd166', size: 20 });
            w.bubble = r.q > 0.78 ? 'yum' : r.issue || 'ok'; w.bubT = 120; w.delay = 30; countReact(S, w.bubble);
          }
        }
        if (w.t > 40) w.state = 'walk';
      }
      if (w.x < -60 || w.x > W + 60) S.walkers.splice(i, 1);
    }
  }
  function countReact(S, k) { S.reacts[k] = (S.reacts[k] || 0) + 1; }

  // ---------- ציור ----------
  function drawSky(c, k, w, h, weather, t) {
    const top = { hot: '#ff9e5e', sunny: '#6ec6ff', cloudy: '#9fb4c7', rainy: '#6c7a89' }[weather];
    const bot = { hot: '#ffe29a', sunny: '#d4f1ff', cloudy: '#dfe7ee', rainy: '#a9b4bf' }[weather];
    const gr = c.createLinearGradient(0, 0, 0, h * 0.62);
    gr.addColorStop(0, top); gr.addColorStop(1, bot);
    c.fillStyle = gr; c.fillRect(0, 0, w, h * 0.62);
    if (weather === 'hot' || weather === 'sunny') {
      const sx = w * 0.84, sy = h * 0.14, r = h * 0.07;
      c.fillStyle = 'rgba(255,230,120,.35)'; c.beginPath(); c.arc(sx, sy, r * 1.8 + Math.sin(t * 2) * 4, 0, 7); c.fill();
      c.fillStyle = weather === 'hot' ? '#ffb703' : '#ffd60a'; c.beginPath(); c.arc(sx, sy, r, 0, 7); c.fill();
    }
    const nCl = { hot: 1, sunny: 2, cloudy: 5, rainy: 6 }[weather];
    c.fillStyle = weather === 'rainy' ? '#7d8b99' : weather === 'cloudy' ? '#eef2f5' : 'rgba(255,255,255,.9)';
    for (let i = 0; i < nCl; i++) {
      const x = ((i * 190 + t * 10) % (w + 200)) - 100, y = h * (0.07 + (i % 3) * 0.06), s = h / 600;
      for (const [dx, dy, r] of [[0, 0, 26], [28, -12, 32], [58, 0, 26], [30, 8, 26]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); }
    }
    // בתים ברקע
    const hy = h * 0.62;
    const cols = ['#f4a261', '#e9c46a', '#a8dadc', '#e5989b', '#b5838d', '#90be6d'];
    for (let i = 0; i < 7; i++) {
      const x = i * w / 6 - 30, bw = w / 7, bh = h * (0.2 + (i % 3) * 0.05);
      c.fillStyle = cols[i % cols.length]; c.fillRect(x, hy - bh, bw, bh);
      c.fillStyle = k.shade(cols[i % cols.length], -0.3); c.beginPath(); c.moveTo(x - 6, hy - bh); c.lineTo(x + bw / 2, hy - bh - 30 * h / 600); c.lineTo(x + bw + 6, hy - bh); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)';
      for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) c.fillRect(x + bw * (0.2 + q * 0.42), hy - bh + bh * (0.2 + r * 0.38), bw * 0.2, bh * 0.2);
    }
    // מדרכה וכביש
    c.fillStyle = '#d6cfc2'; c.fillRect(0, hy, w, h * 0.16);
    c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 2;
    for (let x = 0; x < w; x += 60) { c.beginPath(); c.moveTo(x, hy); c.lineTo(x, hy + h * 0.16); c.stroke(); }
    c.fillStyle = '#5c6370'; c.fillRect(0, hy + h * 0.16, w, h);
    c.fillStyle = '#f1f1f1'; for (let x = 20; x < w; x += 90) c.fillRect(x, hy + h * 0.27, 44, 6);
  }
  function drawRain(c, w, h, t) {
    c.strokeStyle = 'rgba(220,235,255,.55)'; c.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const x = (i * 97 + t * 60) % w, y = (i * 53 + t * 520) % (h * 0.9);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 14); c.stroke();
    }
  }
  function drawStand(c, k, x, y, s, pitcher, sign, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    // מוכר
    c.fillStyle = '#ffd3b0'; c.beginPath(); c.arc(0, -92, 24, 0, 7); c.fill();
    c.fillStyle = '#e76f51'; c.beginPath(); c.arc(0, -100, 25, Math.PI, 0); c.fill(); c.fillRect(-25, -104, 50, 6);
    c.fillStyle = '#e76f51'; c.fillRect(-28, -102, 56, 5);
    c.fillStyle = '#222'; c.beginPath(); c.arc(-8, -90, 3, 0, 7); c.arc(8, -90, 3, 0, 7); c.fill();
    c.strokeStyle = '#222'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -84, 8, 0.2, Math.PI - 0.2); c.stroke();
    c.fillStyle = '#ffd60a'; k.rr(c, -26, -68, 52, 40, 12); c.fill();
    // גגון
    c.fillStyle = '#8d5a3b'; c.fillRect(-118, -170, 10, 170); c.fillRect(108, -170, 10, 170);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#ffd60a';
      c.beginPath(); c.moveTo(-128 + i * 32, -150); c.lineTo(-96 + i * 32, -150); c.lineTo(-96 + i * 32, -126); c.quadraticCurveTo(-112 + i * 32, -112, -128 + i * 32, -126); c.closePath(); c.fill();
    }
    c.fillStyle = '#ffd60a'; c.beginPath(); c.moveTo(-132, -150); c.lineTo(0, -186); c.lineTo(132, -150); c.closePath(); c.fill();
    c.strokeStyle = '#f4a261'; c.lineWidth = 3; c.stroke();
    // דלפק
    const wood = c.createLinearGradient(0, -30, 0, 60);
    wood.addColorStop(0, '#c8875a'); wood.addColorStop(1, '#8d5a3b');
    c.fillStyle = wood; c.fillRect(-120, -30, 240, 90);
    c.fillStyle = '#e9b17a'; c.fillRect(-128, -38, 256, 12);
    c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 2;
    for (let i = -100; i < 120; i += 40) { c.beginPath(); c.moveTo(i, -26); c.lineTo(i, 60); c.stroke(); }
    // שלט
    c.fillStyle = '#fffbe6'; k.rr(c, -86, -8, 172, 46, 10); c.fill();
    c.strokeStyle = '#ffb703'; c.lineWidth = 4; c.stroke();
    k.text(c, sign, 0, 16, { size: 24, color: '#e76f51', maxW: 160 });
    // קנקן
    c.fillStyle = 'rgba(220,240,255,.7)'; k.rr(c, 50, -86, 40, 50, 8); c.fill();
    const lvl = Math.max(0, Math.min(1, pitcher / CUPS_PER));
    c.fillStyle = '#fff176'; k.rr(c, 52, -38 - 44 * lvl, 36, 44 * lvl + 0.1, 6); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; k.rr(c, 50, -86, 40, 50, 8); c.stroke();
    c.beginPath(); c.arc(92, -62, 10, -1.2, 1.2); c.stroke();
    // לימונים על הדלפק
    for (let i = 0; i < 3; i++) { c.fillStyle = '#ffe14d'; c.beginPath(); c.ellipse(-80 + i * 20, -46, 11, 8, 0.3, 0, 7); c.fill(); c.fillStyle = '#7cb342'; c.fillRect(-82 + i * 20, -56, 4, 4); }
    c.restore();
    void t;
  }
  function drawPerson(c, k, p, t) {
    const s = p.kid ? 0.78 : 1, y = 470;
    c.save(); c.translate(p.x, y); c.scale(s * p.dir, s);
    const sw = p.state === 'walk' ? Math.sin(p.step) * 10 : 0;
    c.strokeStyle = '#34495e'; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-5, -40); c.lineTo(-5 + sw, 0); c.moveTo(5, -40); c.lineTo(5 - sw, 0); c.stroke();
    c.fillStyle = p.shirt; k.rr(c, -17, -92, 34, 56, 12); c.fill();
    c.fillStyle = p.skin; c.beginPath(); c.arc(0, -108, 18, 0, 7); c.fill();
    c.fillStyle = p.hair; c.beginPath(); c.arc(-2, -114, 18, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    if (p.hat) { c.fillStyle = '#264653'; c.beginPath(); c.ellipse(0, -122, 24, 6, 0, 0, 7); c.fill(); k.rr(c, -14, -140, 28, 18, 5); c.fill(); }
    if (p.shades) { c.fillStyle = '#111'; k.rr(c, 2, -114, 16, 7, 3); c.fill(); }
    else { c.fillStyle = '#222'; c.beginPath(); c.arc(9, -110, 2.5, 0, 7); c.fill(); }
    // יד עם כוס
    c.strokeStyle = p.skin; c.lineWidth = 8;
    if (p.cup) {
      const sip = p.bubT > 60 ? 1 : 0;
      c.beginPath(); c.moveTo(4, -80); c.lineTo(16, sip ? -100 : -70); c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(12, sip ? -114 : -84); c.lineTo(26, sip ? -114 : -84); c.lineTo(23, sip ? -96 : -66); c.lineTo(15, sip ? -96 : -66); c.closePath(); c.fill();
      c.fillStyle = '#fff176'; c.fillRect(14, sip ? -110 : -80, 11, 8);
    } else { c.beginPath(); c.moveTo(4, -80); c.lineTo(8 - sw * 0.4, -52); c.stroke(); }
    if (p.umb) {
      c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, -80); c.lineTo(-10, -170); c.stroke();
      c.fillStyle = p.shirt; c.beginPath(); c.moveTo(-60, -160); c.quadraticCurveTo(-10, -215, 40, -160); c.closePath(); c.fill();
    }
    c.restore();
  }
  function drawBubble(g, c, p) {
    if (!p.bubble || p.bubT <= 0) return;
    const y = p.umb ? 228 : p.kid ? 330 : 310, a = Math.min(1, p.bubT / 20);
    const icon = { yum: '😋', ok: '🙂', sour: '😖', sweet: '🤢', watery: '😐', strong: '😵', warm: '🥵', cold: '🥶', pricey: '💸', notThirsty: '🙅', pass: '🚶', soldOut: '😢' }[p.bubble] || '🙂';
    c.globalAlpha = a;
    c.fillStyle = '#fff'; g.rr(c, p.x - 52, y - 26, 104, 46, 16); c.fill();
    c.beginPath(); c.moveTo(p.x - 6, y + 18); c.lineTo(p.x + 4, y + 32); c.lineTo(p.x + 10, y + 18); c.fill();
    g.text(c, icon + ' ' + g.t('r_' + p.bubble), p.x, y - 3, { size: 15, color: '#333', maxW: 96 });
    c.globalAlpha = 1;
  }

  function board(g, c, x, y, w, h) {
    c.fillStyle = 'rgba(0,0,0,.3)'; g.rr(c, x + 4, y + 6, w, h, 20); c.fill();
    c.fillStyle = '#2f4a3a'; g.rr(c, x, y, w, h, 20); c.fill();
    c.strokeStyle = '#a0703f'; c.lineWidth = 10; c.stroke();
  }
  function smallBtn(g, c, b, label, on, col) {
    c.fillStyle = on ? '#ffd60a' : (col || 'rgba(255,255,255,.16)'); g.rr(c, b.x, b.y, b.w, b.h, 12); c.fill();
    g.text(c, label, b.x + b.w / 2, b.y + b.h / 2 + 1, { size: 26, color: on ? '#333' : '#fff' });
  }
  function bigBtn(g, c, b, label, col) {
    c.fillStyle = g.shade(col, -0.35); g.rr(c, b.x, b.y + 5, b.w, b.h, 18); c.fill();
    c.fillStyle = col; g.rr(c, b.x, b.y, b.w, b.h, 18); c.fill();
    g.text(c, label, b.x + b.w / 2, b.y + b.h / 2 + 1, { size: 26, color: '#fff', stroke: 'rgba(0,0,0,.25)', strokeW: 4, maxW: b.w - 16 });
  }

  function drawPlan(g, c) {
    const S = g.s, t = S.t;
    board(g, c, 20, 18, 760, 568);
    const wf = WEATHER[S.forecast];
    g.text(c, g.t('dayN', { n: S.day, m: DAYS }), 110, 58, { size: 30, color: '#fff' });
    g.text(c, '🪙 ' + S.money, 400, 58, { size: 34, color: '#ffd166' });
    c.fillStyle = 'rgba(255,255,255,.12)'; g.rr(c, 560, 30, 196, 60, 14); c.fill();
    g.text(c, wf.icon + ' ' + S.temp + '°', 610, 60, { size: 26, color: '#fff' });
    g.text(c, g.t(S.forecast), 708, 60, { size: 18, color: '#cfe8d8', maxW: 90 });
    g.text(c, g.t('forecast'), 658, 102, { size: 13, color: 'rgba(255,255,255,.6)' });
    if (S.event) {
      c.fillStyle = 'rgba(255,214,10,.18)'; g.rr(c, 40, 100, 500, 34, 12); c.fill();
      g.text(c, '📣 ' + g.t('ev_' + S.event, { n: S.eventNote || 0 }), 290, 117, { size: 17, color: '#ffe66d', maxW: 490 });
    }
    // קניות
    g.text(c, '🛒 ' + g.t('shop'), 210, 158, { size: 20, color: '#cfe8d8' });
    g.text(c, '🧪 ' + g.t('recipe'), 590, 158, { size: 20, color: '#cfe8d8' });
    ITEMS.forEach((it, i) => {
      const y = SHOP_ROW(i).y, foc = S.focus === i, bump = S.bump[i] || 0;
      if (foc) { c.strokeStyle = '#ffd60a'; c.lineWidth = 3; g.rr(c, 34, y - 30, 358, 60, 12); c.stroke(); }
      g.text(c, it.icon, 58, y, { size: 30 * (1 + bump * 0.25) });
      g.text(c, g.t(it.id), 136, y - 11, { size: 18, color: '#fff', maxW: 104 });
      g.text(c, g.t('have', { n: S.inv[it.id] }), 136, y + 12, { size: 14, color: '#cfe8d8', maxW: 104 });
      const p = priceOf(S, it);
      g.text(c, '+' + it.pack + ' = ' + p + '🪙', 238, y, { dir: 'ltr', maxW: 92, size: 14, color: p !== it.price ? '#ffd60a' : 'rgba(255,255,255,.75)' });
      const ct = planCtl(i);
      smallBtn(g, c, ct.minus, '−', false, S.bought[i] ? null : 'rgba(255,255,255,.06)');
      smallBtn(g, c, ct.plus, '+', false, '#2a9d8f');
    });
    RECIPE.forEach((r, i) => {
      const y = SHOP_ROW(i).y, foc = S.focus === 4 + i, bump = S.bump[4 + i] || 0;
      if (foc) { c.strokeStyle = '#ffd60a'; c.lineWidth = 3; g.rr(c, 412, y - 30, 350, 60, 12); c.stroke(); }
      g.text(c, g.t(r.id), 484, y, { size: 17, color: '#fff', maxW: 140 });
      const ct = planCtl(4 + i);
      smallBtn(g, c, ct.minus, '−');
      smallBtn(g, c, ct.plus, '+', false, '#2a9d8f');
      g.text(c, (r.id === 'price' ? '🪙' : '') + S[r.id], 652, y, { dir: 'ltr', size: 28 * (1 + bump * 0.25), color: '#ffd166' });
    });
    g.text(c, g.t('costCup', { n: costPerCup(S).toFixed(2) }), 590, 470, { size: 15, color: '#cfe8d8' });
    g.text(c, g.t('canMake', { n: cupsPossible(S) }), 210, 470, { size: 15, color: cupsPossible(S) < 20 ? '#ffb4a2' : '#cfe8d8' });
    bigBtn(g, c, OPEN_BTN, '🍋 ' + g.t('open') + ' ▶', S.focus === 8 ? '#f4a261' : '#e76f51');
    if (S.focus === 8) { c.strokeStyle = '#ffd60a'; c.lineWidth = 3; g.rr(c, OPEN_BTN.x - 4, OPEN_BTN.y - 4, OPEN_BTN.w + 8, OPEN_BTN.h + 8, 20); c.stroke(); }
    g.text(c, g.t('tip_' + tipFor(S)), 250, 530, { size: 15, color: '#ffe66d', maxW: 400 });
    void t;
  }
  function cupsPossible(S) {
    const byL = S.rL ? Math.floor(S.inv.lemons / S.rL) : 99, byS = S.rS ? Math.floor(S.inv.sugar / S.rS) : 99;
    return Math.max(0, Math.min(Math.min(byL, byS) * CUPS_PER + S.pitcher, S.inv.cups));
  }
  function tipFor(S) {
    if (S.inv.cups < 10) return 'cups';
    if (cupsPossible(S) < 15) return 'stock';
    if (S.rI > 0 && S.inv.ice < S.rI * 15) return 'ice';
    if (S.forecast === 'hot') return 'hot';
    if (S.forecast === 'rainy') return 'rain';
    return 'gen';
  }

  function drawSellHud(g, c) {
    const S = g.s;
    c.fillStyle = 'rgba(0,0,0,.4)'; g.rr(c, 12, 12, 776, 44, 14); c.fill();
    const hr = 9 + Math.floor(S.clock / DAY_FRAMES * 8), mn = Math.floor((S.clock / DAY_FRAMES * 8 % 1) * 60);
    g.text(c, '🕘 ' + hr + ':' + String(mn).padStart(2, '0'), 80, 34, { size: 20, color: '#fff', dir: 'ltr' });
    c.fillStyle = 'rgba(255,255,255,.2)'; g.rr(c, 150, 28, 200, 12, 6); c.fill();
    c.fillStyle = '#ffd60a'; g.rr(c, 150, 28, 200 * Math.min(1, S.clock / DAY_FRAMES), 12, 6); c.fill();
    g.text(c, '🥤 ' + S.sold, 420, 34, { size: 20, color: '#fff' });
    g.text(c, '🪙 ' + S.money, 520, 34, { size: 22, color: '#ffd166' });
    g.text(c, WEATHER[S.weather].icon + ' ' + S.temp + '°', 640, 34, { size: 20, color: '#fff' });
    g.text(c, '❤ ' + Math.round(S.pop * 100) + '%', 735, 34, { size: 18, color: '#ff8fab' });
    // מלאי
    c.fillStyle = 'rgba(0,0,0,.4)'; g.rr(c, 12, 540, 410, 46, 14); c.fill();
    ITEMS.forEach((it, i) => g.text(c, it.icon + ' ' + S.inv[it.id], 64 + i * 100, 563, { size: 19, color: S.inv[it.id] < 10 ? '#ffb4a2' : '#fff', dir: 'ltr' }));
    SPEED_BTNS.forEach(b => smallBtn(g, c, b, b.s + '×', S.speed === b.s));
    smallBtn(g, c, SKIP_BTN, '⏭', false, '#e76f51');
  }

  function drawReport(g, c) {
    const S = g.s;
    board(g, c, 40, 30, 720, 548);
    g.text(c, g.t('dayEnd', { n: S.day }), 400, 74, { size: 32, color: '#fff' });
    const rows = [
      ['🥤 ' + g.t('sold'), S.sold],
      ['💰 ' + g.t('revenue'), '+' + S.revenue],
      ['🛒 ' + g.t('spentL'), '−' + S.spent],
      ['📈 ' + g.t('profitDay'), (S.profitToday >= 0 ? '+' : '') + S.profitToday],
      ['🪙 ' + g.t('money'), S.money],
    ];
    rows.forEach(([a, b], i) => {
      const y = 140 + i * 46;
      g.text(c, a, 80, y, { size: 19, color: '#cfe8d8', align: 'left', dir: g.rtl ? 'rtl' : 'ltr', maxW: 200 });
      g.text(c, '⁦' + b + '⁩', 330, y, { size: 24, color: i === 3 ? (S.profitToday >= 0 ? '#95d5b2' : '#ffb4a2') : '#fff' });
    });
    // תגובות
    const top = Object.entries(S.reacts).sort((a, b) => b[1] - a[1]).slice(0, 3);
    g.text(c, g.t('heard'), 210, 380, { size: 17, color: '#ffe66d' });
    top.forEach(([k2, n], i) => g.text(c, g.t('r_' + k2) + ' ×' + n, 210, 412 + i * 28, { size: 16, color: '#fff', maxW: 300 }));
    if (!top.length) g.text(c, '—', 210, 412, { size: 16, color: '#fff' });
    if (S.lostSold > 0) g.text(c, g.t('lost', { n: S.lostSold }), 210, 470, { size: 15, color: '#ffb4a2', maxW: 320 });
    drawChart(g, c, 420, 110, 320, 330, S.history);
    bigBtn(g, c, NEXT_BTN, S.day >= DAYS ? '🏁 ' + g.t('finish') : g.t('nextDay') + ' ▶', '#2a9d8f');
  }
  function drawChart(g, c, x, y, w, h, hist) {
    c.fillStyle = 'rgba(255,255,255,.08)'; g.rr(c, x, y, w, h, 14); c.fill();
    g.text(c, '📊 ' + g.t('chart'), x + w / 2, y + 20, { size: 16, color: '#cfe8d8' });
    const pts = [START].concat(hist);
    const mx = Math.max(START * 2, ...pts), mn = Math.min(0, ...pts);
    const px = i => x + 20 + i * (w - 40) / DAYS, py = v => y + h - 24 - (v - mn) / (mx - mn) * (h - 64);
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; c.setLineDash([4, 5]);
    c.beginPath(); c.moveTo(x + 16, py(START)); c.lineTo(x + w - 16, py(START)); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#ffd60a'; c.lineWidth = 4; c.lineJoin = 'round';
    c.beginPath(); pts.forEach((v, i) => (i ? c.lineTo(px(i), py(v)) : c.moveTo(px(i), py(v)))); c.stroke();
    pts.forEach((v, i) => { c.fillStyle = i && v < pts[i - 1] ? '#ff8fa3' : '#95d5b2'; c.beginPath(); c.arc(px(i), py(v), 5, 0, 7); c.fill(); });
    g.text(c, '1', px(0), y + h - 10, { size: 12, color: 'rgba(255,255,255,.6)' });
    g.text(c, String(DAYS), px(DAYS), y + h - 10, { size: 12, color: 'rgba(255,255,255,.6)' });
    g.text(c, String(pts[pts.length - 1]), px(pts.length - 1), py(pts[pts.length - 1]) - 16, { size: 14, color: '#fff' });
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'דוכן הלימונדה', help: ['14 ימים לנהל דוכן לימונדה ולהרוויח כמה שיותר', 'כל בוקר: בדוק את התחזית, קנה לימונים, סוכר, כוסות וקרח, וקבע מתכון ומחיר', 'ביום חם צמאים יותר ורוצים יותר קרח. מחיר גבוה מדי — הלקוחות הולכים', 'לקוחות מרוצים מביאים עוד לקוחות. הקרח נמס בסוף כל יום!', 'מקלדת: ↑ ↓ לבחירה, ← → לשינוי, Enter לפתיחת הדוכן'], helpTouch: ['14 ימים לנהל דוכן לימונדה ולהרוויח כמה שיותר', 'כל בוקר: בדוק את התחזית, קנה מצרכים וקבע מתכון ומחיר', 'ביום חם צמאים יותר ורוצים יותר קרח. מחיר גבוה מדי — הלקוחות הולכים', 'לקוחות מרוצים מביאים עוד לקוחות. הקרח נמס בסוף כל יום!'], sign: 'לימונדה!', dayN: 'יום {n}/{m}', day: 'יום', money: 'כסף', forecast: 'תחזית', hot: 'לוהט', sunny: 'שמשי', cloudy: 'מעונן', rainy: 'גשום', shop: 'קניות', recipe: 'מתכון', lemons: 'לימונים', sugar: 'סוכר', cups: 'כוסות', ice: 'קרח', have: 'יש: {n}', rL: 'לימונים לקנקן', rS: 'כפות סוכר לקנקן', rI: 'קוביות קרח לכוס', price: 'מחיר לכוס', costCup: 'עלות כוס: {n} 🪙', canMake: 'אפשר להכין {n} כוסות', open: 'פתח את הדוכן', noMoney: 'אין מספיק כסף!', surprise: 'הפתעה! היום {w}', sold: 'כוסות שנמכרו', revenue: 'הכנסות', spentL: 'קניות', profitDay: 'רווח היום', dayEnd: 'סוף יום {n}', heard: 'מה הלקוחות אמרו:', lost: '{n} לקוחות הלכו כי נגמר המלאי', chart: 'הכסף שלך', nextDay: 'ליום הבא', finish: 'סיום', profit: 'רווח', finalText: 'נשארו לך {m} 🪙 · נמכרו {c} כוסות', bizWin: 'עסק מצליח!', bizLose: 'הפעם הפסדת…', pop: 'פופולריות', ev_parade: 'מצעד בעיר — יגיעו הרבה יותר אנשים!', ev_lemonUp: 'הלימונים התייקרו היום!', ev_sugarSale: 'מבצע על סוכר!', ev_roadwork: 'עבודות בכביש — פחות אנשים יעברו', ev_rival: 'ילד מהשכונה פתח דוכן מתחרה — אל תיקח מחיר גבוה', ev_heat: 'גל חום! כולם צמאים', ev_cat: 'חתול שובב הפיל {n} לימונים!', ev_festival: 'פסטיבל בפארק — המון לקוחות!', tip_cups: 'טיפ: נגמרות לך הכוסות!', tip_stock: 'טיפ: אין מספיק מצרכים לכוסות רבות', tip_ice: 'טיפ: קנה קרח — הוא נמס כל לילה', tip_hot: 'טיפ: חם היום — יותר קרח ואפשר מחיר גבוה יותר', tip_rain: 'טיפ: גשום — מעט לקוחות, אל תקנה יותר מדי', tip_gen: 'טיפ: 4–5 לימונים ו-3–4 כפות סוכר זה טעים', r_yum: 'טעים!', r_ok: 'נחמד', r_sour: 'חמוץ מדי', r_sweet: 'מתוק מדי', r_watery: 'מימי', r_strong: 'חזק מדי', r_warm: 'חם מדי', r_cold: 'קר מדי', r_pricey: 'יקר מדי!', r_notThirsty: 'לא צמא', r_pass: 'אולי מחר', r_soldOut: 'נגמר?!' },
    en: { title: 'Lemonade Stand', help: ['Run a lemonade stand for 14 days and earn as much as you can', 'Every morning: check the forecast, buy lemons, sugar, cups and ice, and set the recipe and price', 'Hot days mean thirsty people who want more ice. Price too high — they walk away', 'Happy customers bring more customers. Ice melts at the end of every day!', 'Keyboard: ↑ ↓ select, ← → change, Enter opens the stand'], helpTouch: ['Run a lemonade stand for 14 days and earn as much as you can', 'Every morning: check the forecast, buy supplies, set the recipe and price', 'Hot days mean thirsty people who want more ice. Price too high — they walk away', 'Happy customers bring more customers. Ice melts at the end of every day!'], sign: 'Lemonade!', dayN: 'Day {n}/{m}', day: 'Day', money: 'Money', forecast: 'Forecast', hot: 'Scorching', sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rainy', shop: 'Shopping', recipe: 'Recipe', lemons: 'Lemons', sugar: 'Sugar', cups: 'Cups', ice: 'Ice', have: 'Have: {n}', rL: 'Lemons per pitcher', rS: 'Sugar per pitcher', rI: 'Ice cubes per cup', price: 'Price per cup', costCup: 'Cost per cup: {n} 🪙', canMake: 'You can make {n} cups', open: 'Open the stand', noMoney: 'Not enough money!', surprise: 'Surprise! Today is {w}', sold: 'Cups sold', revenue: 'Income', spentL: 'Shopping', profitDay: "Today's profit", dayEnd: 'End of day {n}', heard: 'What customers said:', lost: '{n} customers left because you sold out', chart: 'Your money', nextDay: 'Next day', finish: 'Finish', profit: 'Profit', finalText: 'You have {m} 🪙 · {c} cups sold', bizWin: 'Great business!', bizLose: 'You lost money this time…', pop: 'Popularity', ev_parade: 'Parade in town — lots more people!', ev_lemonUp: 'Lemons cost more today!', ev_sugarSale: 'Sugar is on sale!', ev_roadwork: 'Roadwork — fewer people pass by', ev_rival: 'A kid opened a rival stand — keep the price low', ev_heat: 'Heat wave! Everyone is thirsty', ev_cat: 'A naughty cat knocked over {n} lemons!', ev_festival: 'Festival in the park — tons of customers!', tip_cups: 'Tip: you are running out of cups!', tip_stock: 'Tip: not enough supplies for many cups', tip_ice: 'Tip: buy ice — it melts every night', tip_hot: 'Tip: hot day — more ice, and you can charge more', tip_rain: 'Tip: rainy — few customers, do not overbuy', tip_gen: 'Tip: 4–5 lemons and 3–4 sugar taste great', r_yum: 'Yum!', r_ok: 'Nice', r_sour: 'Too sour', r_sweet: 'Too sweet', r_watery: 'Watery', r_strong: 'Too strong', r_warm: 'Too warm', r_cold: 'Too icy', r_pricey: 'Too pricey!', r_notThirsty: 'Not thirsty', r_pass: 'Maybe tomorrow', r_soldOut: 'Sold out?!' },
    ar: { title: 'كشك الليموناضة', help: ['أدِر كشك ليموناضة لمدة 14 يوماً واربح قدر ما تستطيع', 'كل صباح: تفقد النشرة الجوية، اشترِ الليمون والسكر والأكواب والثلج، وحدد الوصفة والسعر', 'في الأيام الحارة يعطش الناس ويريدون ثلجاً أكثر. السعر المرتفع جداً يبعدهم', 'الزبائن السعداء يجلبون زبائن أكثر. الثلج يذوب في نهاية كل يوم!', 'لوحة المفاتيح: ↑ ↓ للاختيار، ← → للتغيير، Enter لفتح الكشك'], helpTouch: ['أدِر كشك ليموناضة لمدة 14 يوماً واربح قدر ما تستطيع', 'كل صباح: تفقد النشرة، اشترِ المستلزمات وحدد الوصفة والسعر', 'في الأيام الحارة يعطش الناس ويريدون ثلجاً أكثر. السعر المرتفع جداً يبعدهم', 'الزبائن السعداء يجلبون زبائن أكثر. الثلج يذوب في نهاية كل يوم!'], sign: 'ليموناضة!', dayN: 'اليوم {n}/{m}', day: 'اليوم', money: 'المال', forecast: 'النشرة', hot: 'حار جداً', sunny: 'مشمس', cloudy: 'غائم', rainy: 'ممطر', shop: 'المشتريات', recipe: 'الوصفة', lemons: 'ليمون', sugar: 'سكر', cups: 'أكواب', ice: 'ثلج', have: 'لديك: {n}', rL: 'ليمون لكل إبريق', rS: 'سكر لكل إبريق', rI: 'ثلج لكل كوب', price: 'سعر الكوب', costCup: 'تكلفة الكوب: {n} 🪙', canMake: 'يمكنك تحضير {n} كوباً', open: 'افتح الكشك', noMoney: 'المال لا يكفي!', surprise: 'مفاجأة! الطقس اليوم {w}', sold: 'أكواب مُباعة', revenue: 'الدخل', spentL: 'المشتريات', profitDay: 'ربح اليوم', dayEnd: 'نهاية اليوم {n}', heard: 'ماذا قال الزبائن:', lost: '{n} زبائن ذهبوا لأن البضاعة نفدت', chart: 'أموالك', nextDay: 'اليوم التالي', finish: 'إنهاء', profit: 'الربح', finalText: 'لديك {m} 🪙 · بِعت {c} كوباً', bizWin: 'تجارة ناجحة!', bizLose: 'خسرت هذه المرة…', pop: 'الشعبية', ev_parade: 'استعراض في المدينة — ناس أكثر بكثير!', ev_lemonUp: 'الليمون أغلى اليوم!', ev_sugarSale: 'تخفيض على السكر!', ev_roadwork: 'أعمال طرق — يمر ناس أقل', ev_rival: 'طفل فتح كشكاً منافساً — اجعل السعر منخفضاً', ev_heat: 'موجة حر! الجميع عطشان', ev_cat: 'قطة شقية أوقعت {n} ليمونات!', ev_festival: 'مهرجان في الحديقة — زبائن كثيرون!', tip_cups: 'نصيحة: الأكواب على وشك النفاد!', tip_stock: 'نصيحة: المستلزمات لا تكفي لأكواب كثيرة', tip_ice: 'نصيحة: اشترِ ثلجاً — يذوب كل ليلة', tip_hot: 'نصيحة: يوم حار — ثلج أكثر ويمكن رفع السعر', tip_rain: 'نصيحة: ممطر — زبائن قليلون، لا تشترِ كثيراً', tip_gen: 'نصيحة: 4–5 ليمونات و3–4 ملاعق سكر طعمها رائع', r_yum: 'لذيذ!', r_ok: 'جيد', r_sour: 'حامض جداً', r_sweet: 'حلو جداً', r_watery: 'مائي', r_strong: 'قوي جداً', r_warm: 'دافئ جداً', r_cold: 'بارد جداً', r_pricey: 'غالٍ جداً!', r_notThirsty: 'لست عطشاناً', r_pass: 'ربما غداً', r_soldOut: 'نفد؟!' },
    es: { title: 'Puesto de Limonada', help: ['Lleva un puesto de limonada durante 14 días y gana todo lo que puedas', 'Cada mañana: mira el pronóstico, compra limones, azúcar, vasos y hielo, y fija la receta y el precio', 'En días calurosos hay más sed y quieren más hielo. Si el precio es muy alto, se van', 'Los clientes felices traen más clientes. ¡El hielo se derrite cada noche!', 'Teclado: ↑ ↓ elegir, ← → cambiar, Enter abre el puesto'], helpTouch: ['Lleva un puesto de limonada durante 14 días y gana todo lo que puedas', 'Cada mañana: mira el pronóstico, compra ingredientes y fija receta y precio', 'En días calurosos hay más sed y quieren más hielo. Si el precio es muy alto, se van', 'Los clientes felices traen más clientes. ¡El hielo se derrite cada noche!'], sign: '¡Limonada!', dayN: 'Día {n}/{m}', day: 'Día', money: 'Dinero', forecast: 'Pronóstico', hot: 'Muy caluroso', sunny: 'Soleado', cloudy: 'Nublado', rainy: 'Lluvioso', shop: 'Compras', recipe: 'Receta', lemons: 'Limones', sugar: 'Azúcar', cups: 'Vasos', ice: 'Hielo', have: 'Tienes: {n}', rL: 'Limones por jarra', rS: 'Azúcar por jarra', rI: 'Hielo por vaso', price: 'Precio por vaso', costCup: 'Costo por vaso: {n} 🪙', canMake: 'Puedes hacer {n} vasos', open: 'Abrir el puesto', noMoney: '¡No alcanza el dinero!', surprise: '¡Sorpresa! Hoy está {w}', sold: 'Vasos vendidos', revenue: 'Ingresos', spentL: 'Compras', profitDay: 'Ganancia de hoy', dayEnd: 'Fin del día {n}', heard: 'Qué dijeron los clientes:', lost: '{n} clientes se fueron porque se acabó todo', chart: 'Tu dinero', nextDay: 'Día siguiente', finish: 'Terminar', profit: 'Ganancia', finalText: 'Tienes {m} 🪙 · vendiste {c} vasos', bizWin: '¡Gran negocio!', bizLose: 'Esta vez perdiste dinero…', pop: 'Popularidad', ev_parade: '¡Desfile en la ciudad — mucha más gente!', ev_lemonUp: '¡Hoy los limones están más caros!', ev_sugarSale: '¡Oferta de azúcar!', ev_roadwork: 'Obras en la calle — pasa menos gente', ev_rival: 'Un niño abrió un puesto rival — precio bajo', ev_heat: '¡Ola de calor! Todos tienen sed', ev_cat: '¡Un gato travieso tiró {n} limones!', ev_festival: '¡Festival en el parque — muchísimos clientes!', tip_cups: 'Consejo: ¡se te acaban los vasos!', tip_stock: 'Consejo: no tienes ingredientes para muchos vasos', tip_ice: 'Consejo: compra hielo — se derrite cada noche', tip_hot: 'Consejo: hace calor — más hielo y puedes cobrar más', tip_rain: 'Consejo: llueve — pocos clientes, no compres de más', tip_gen: 'Consejo: 4–5 limones y 3–4 de azúcar saben genial', r_yum: '¡Rico!', r_ok: 'Bien', r_sour: 'Muy ácida', r_sweet: 'Muy dulce', r_watery: 'Aguada', r_strong: 'Muy fuerte', r_warm: 'Muy tibia', r_cold: 'Muy helada', r_pricey: '¡Muy cara!', r_notThirsty: 'Sin sed', r_pass: 'Quizás mañana', r_soldOut: '¿¡Se acabó!?' },
    fr: { title: 'Le Stand de Limonade', help: ['Tiens un stand de limonade pendant 14 jours et gagne le plus possible', 'Chaque matin : regarde la météo, achète citrons, sucre, gobelets et glaçons, choisis la recette et le prix', 'Quand il fait chaud, on a plus soif et on veut plus de glace. Trop cher — les gens partent', 'Les clients contents en amènent d’autres. La glace fond chaque nuit !', 'Clavier : ↑ ↓ choisir, ← → changer, Entrée ouvre le stand'], helpTouch: ['Tiens un stand de limonade pendant 14 jours et gagne le plus possible', 'Chaque matin : regarde la météo, achète les ingrédients, choisis recette et prix', 'Quand il fait chaud, on a plus soif et on veut plus de glace. Trop cher — les gens partent', 'Les clients contents en amènent d’autres. La glace fond chaque nuit !'], sign: 'Limonade !', dayN: 'Jour {n}/{m}', day: 'Jour', money: 'Argent', forecast: 'Météo', hot: 'Canicule', sunny: 'Ensoleillé', cloudy: 'Nuageux', rainy: 'Pluvieux', shop: 'Courses', recipe: 'Recette', lemons: 'Citrons', sugar: 'Sucre', cups: 'Gobelets', ice: 'Glaçons', have: 'Stock : {n}', rL: 'Citrons par carafe', rS: 'Sucre par carafe', rI: 'Glaçons par verre', price: 'Prix du verre', costCup: 'Coût par verre : {n} 🪙', canMake: 'Tu peux faire {n} verres', open: 'Ouvrir le stand', noMoney: 'Pas assez d’argent !', surprise: 'Surprise ! Aujourd’hui : {w}', sold: 'Verres vendus', revenue: 'Recettes', spentL: 'Courses', profitDay: 'Bénéfice du jour', dayEnd: 'Fin du jour {n}', heard: 'Ce que les clients ont dit :', lost: '{n} clients sont partis : rupture de stock', chart: 'Ton argent', nextDay: 'Jour suivant', finish: 'Terminer', profit: 'Bénéfice', finalText: 'Il te reste {m} 🪙 · {c} verres vendus', bizWin: 'Super business !', bizLose: 'Tu as perdu de l’argent cette fois…', pop: 'Popularité', ev_parade: 'Défilé en ville — beaucoup plus de monde !', ev_lemonUp: 'Les citrons sont plus chers aujourd’hui !', ev_sugarSale: 'Promo sur le sucre !', ev_roadwork: 'Travaux — moins de passants', ev_rival: 'Un enfant a ouvert un stand rival — garde un prix bas', ev_heat: 'Vague de chaleur ! Tout le monde a soif', ev_cat: 'Un chat coquin a fait tomber {n} citrons !', ev_festival: 'Festival au parc — plein de clients !', tip_cups: 'Astuce : tu vas manquer de gobelets !', tip_stock: 'Astuce : pas assez d’ingrédients pour beaucoup de verres', tip_ice: 'Astuce : achète de la glace — elle fond chaque nuit', tip_hot: 'Astuce : il fait chaud — plus de glace, prix plus élevé', tip_rain: 'Astuce : il pleut — peu de clients, n’achète pas trop', tip_gen: 'Astuce : 4–5 citrons et 3–4 de sucre, c’est délicieux', r_yum: 'Miam !', r_ok: 'Pas mal', r_sour: 'Trop acide', r_sweet: 'Trop sucré', r_watery: 'Trop d’eau', r_strong: 'Trop fort', r_warm: 'Trop tiède', r_cold: 'Trop glacé', r_pricey: 'Trop cher !', r_notThirsty: 'Pas soif', r_pass: 'Demain peut-être', r_soldOut: 'Plus rien ?!' },
    pt: { title: 'Barraca de Limonada', help: ['Cuide de uma barraca de limonada por 14 dias e lucre o máximo', 'Toda manhã: veja a previsão, compre limões, açúcar, copos e gelo, e defina receita e preço', 'Em dias quentes há mais sede e querem mais gelo. Preço alto demais — vão embora', 'Clientes felizes trazem mais clientes. O gelo derrete toda noite!', 'Teclado: ↑ ↓ escolher, ← → mudar, Enter abre a barraca'], helpTouch: ['Cuide de uma barraca de limonada por 14 dias e lucre o máximo', 'Toda manhã: veja a previsão, compre ingredientes, defina receita e preço', 'Em dias quentes há mais sede e querem mais gelo. Preço alto demais — vão embora', 'Clientes felizes trazem mais clientes. O gelo derrete toda noite!'], sign: 'Limonada!', dayN: 'Dia {n}/{m}', day: 'Dia', money: 'Dinheiro', forecast: 'Previsão', hot: 'Muito quente', sunny: 'Ensolarado', cloudy: 'Nublado', rainy: 'Chuvoso', shop: 'Compras', recipe: 'Receita', lemons: 'Limões', sugar: 'Açúcar', cups: 'Copos', ice: 'Gelo', have: 'Tem: {n}', rL: 'Limões por jarra', rS: 'Açúcar por jarra', rI: 'Gelo por copo', price: 'Preço do copo', costCup: 'Custo por copo: {n} 🪙', canMake: 'Dá para fazer {n} copos', open: 'Abrir a barraca', noMoney: 'Dinheiro insuficiente!', surprise: 'Surpresa! Hoje está {w}', sold: 'Copos vendidos', revenue: 'Receita', spentL: 'Compras', profitDay: 'Lucro de hoje', dayEnd: 'Fim do dia {n}', heard: 'O que os clientes disseram:', lost: '{n} clientes foram embora porque acabou tudo', chart: 'Seu dinheiro', nextDay: 'Próximo dia', finish: 'Terminar', profit: 'Lucro', finalText: 'Você tem {m} 🪙 · vendeu {c} copos', bizWin: 'Ótimo negócio!', bizLose: 'Desta vez você perdeu dinheiro…', pop: 'Popularidade', ev_parade: 'Desfile na cidade — muito mais gente!', ev_lemonUp: 'Os limões estão mais caros hoje!', ev_sugarSale: 'Promoção de açúcar!', ev_roadwork: 'Obras na rua — passa menos gente', ev_rival: 'Uma criança abriu uma barraca rival — preço baixo', ev_heat: 'Onda de calor! Todo mundo com sede', ev_cat: 'Um gato levado derrubou {n} limões!', ev_festival: 'Festival no parque — muitos clientes!', tip_cups: 'Dica: os copos estão acabando!', tip_stock: 'Dica: não há ingredientes para muitos copos', tip_ice: 'Dica: compre gelo — ele derrete toda noite', tip_hot: 'Dica: dia quente — mais gelo e dá para cobrar mais', tip_rain: 'Dica: chuva — poucos clientes, não compre demais', tip_gen: 'Dica: 4–5 limões e 3–4 de açúcar ficam ótimos', r_yum: 'Delícia!', r_ok: 'Legal', r_sour: 'Azeda demais', r_sweet: 'Doce demais', r_watery: 'Aguada', r_strong: 'Forte demais', r_warm: 'Morna demais', r_cold: 'Gelada demais', r_pricey: 'Cara demais!', r_notThirsty: 'Sem sede', r_pass: 'Talvez amanhã', r_soldOut: 'Acabou?!' },
    ru: { title: 'Лимонадный киоск', help: ['Управляй лимонадным киоском 14 дней и заработай побольше', 'Каждое утро: смотри прогноз, покупай лимоны, сахар, стаканы и лёд, выбирай рецепт и цену', 'В жару все хотят пить и любят больше льда. Слишком дорого — уходят', 'Довольные покупатели приводят новых. Лёд тает каждую ночь!', 'Клавиатура: ↑ ↓ выбор, ← → изменить, Enter — открыть киоск'], helpTouch: ['Управляй лимонадным киоском 14 дней и заработай побольше', 'Каждое утро: смотри прогноз, покупай продукты, выбирай рецепт и цену', 'В жару все хотят пить и любят больше льда. Слишком дорого — уходят', 'Довольные покупатели приводят новых. Лёд тает каждую ночь!'], sign: 'Лимонад!', dayN: 'День {n}/{m}', day: 'День', money: 'Деньги', forecast: 'Прогноз', hot: 'Жара', sunny: 'Солнечно', cloudy: 'Облачно', rainy: 'Дождь', shop: 'Покупки', recipe: 'Рецепт', lemons: 'Лимоны', sugar: 'Сахар', cups: 'Стаканы', ice: 'Лёд', have: 'Есть: {n}', rL: 'Лимонов на кувшин', rS: 'Сахара на кувшин', rI: 'Льда на стакан', price: 'Цена стакана', costCup: 'Себестоимость: {n} 🪙', canMake: 'Можно сделать {n} стаканов', open: 'Открыть киоск', noMoney: 'Не хватает денег!', surprise: 'Сюрприз! Сегодня: {w}', sold: 'Продано стаканов', revenue: 'Выручка', spentL: 'Покупки', profitDay: 'Прибыль за день', dayEnd: 'Конец дня {n}', heard: 'Что говорили покупатели:', lost: '{n} покупателей ушли: всё закончилось', chart: 'Твои деньги', nextDay: 'Следующий день', finish: 'Завершить', profit: 'Прибыль', finalText: 'У тебя {m} 🪙 · продано {c} стаканов', bizWin: 'Отличный бизнес!', bizLose: 'В этот раз — убыток…', pop: 'Популярность', ev_parade: 'Парад в городе — людей гораздо больше!', ev_lemonUp: 'Лимоны сегодня дороже!', ev_sugarSale: 'Скидка на сахар!', ev_roadwork: 'Ремонт дороги — прохожих меньше', ev_rival: 'Соседский ребёнок открыл свой киоск — держи цену ниже', ev_heat: 'Жара! Все хотят пить', ev_cat: 'Озорной кот уронил {n} лимонов!', ev_festival: 'Фестиваль в парке — куча покупателей!', tip_cups: 'Совет: заканчиваются стаканы!', tip_stock: 'Совет: продуктов мало для многих стаканов', tip_ice: 'Совет: купи лёд — он тает каждую ночь', tip_hot: 'Совет: жарко — больше льда, можно поднять цену', tip_rain: 'Совет: дождь — покупателей мало, не закупай много', tip_gen: 'Совет: 4–5 лимонов и 3–4 сахара — вкусно', r_yum: 'Вкусно!', r_ok: 'Неплохо', r_sour: 'Кисло', r_sweet: 'Приторно', r_watery: 'Водянисто', r_strong: 'Слишком крепко', r_warm: 'Тёплый', r_cold: 'Ледяной', r_pricey: 'Дорого!', r_notThirsty: 'Не хочу пить', r_pass: 'Может, завтра', r_soldOut: 'Всё кончилось?!' },
    de: { title: 'Limonadenstand', help: ['Führe 14 Tage lang einen Limonadenstand und verdiene so viel wie möglich', 'Jeden Morgen: Wetter prüfen, Zitronen, Zucker, Becher und Eis kaufen, Rezept und Preis festlegen', 'An heißen Tagen haben alle Durst und wollen mehr Eis. Zu teuer — sie gehen weiter', 'Zufriedene Kunden bringen neue Kunden. Das Eis schmilzt jede Nacht!', 'Tastatur: ↑ ↓ wählen, ← → ändern, Enter öffnet den Stand'], helpTouch: ['Führe 14 Tage lang einen Limonadenstand und verdiene so viel wie möglich', 'Jeden Morgen: Wetter prüfen, Zutaten kaufen, Rezept und Preis festlegen', 'An heißen Tagen haben alle Durst und wollen mehr Eis. Zu teuer — sie gehen weiter', 'Zufriedene Kunden bringen neue Kunden. Das Eis schmilzt jede Nacht!'], sign: 'Limonade!', dayN: 'Tag {n}/{m}', day: 'Tag', money: 'Geld', forecast: 'Vorhersage', hot: 'Glühend heiß', sunny: 'Sonnig', cloudy: 'Bewölkt', rainy: 'Regnerisch', shop: 'Einkauf', recipe: 'Rezept', lemons: 'Zitronen', sugar: 'Zucker', cups: 'Becher', ice: 'Eis', have: 'Vorrat: {n}', rL: 'Zitronen pro Krug', rS: 'Zucker pro Krug', rI: 'Eiswürfel pro Becher', price: 'Preis pro Becher', costCup: 'Kosten pro Becher: {n} 🪙', canMake: 'Reicht für {n} Becher', open: 'Stand öffnen', noMoney: 'Nicht genug Geld!', surprise: 'Überraschung! Heute ist es {w}', sold: 'Verkaufte Becher', revenue: 'Einnahmen', spentL: 'Einkauf', profitDay: 'Gewinn heute', dayEnd: 'Ende von Tag {n}', heard: 'Das sagten die Kunden:', lost: '{n} Kunden gingen, weil alles ausverkauft war', chart: 'Dein Geld', nextDay: 'Nächster Tag', finish: 'Fertig', profit: 'Gewinn', finalText: 'Du hast {m} 🪙 · {c} Becher verkauft', bizWin: 'Super Geschäft!', bizLose: 'Diesmal Verlust gemacht…', pop: 'Beliebtheit', ev_parade: 'Umzug in der Stadt — viel mehr Leute!', ev_lemonUp: 'Zitronen sind heute teurer!', ev_sugarSale: 'Zucker im Angebot!', ev_roadwork: 'Baustelle — weniger Leute kommen vorbei', ev_rival: 'Ein Kind hat einen Konkurrenzstand — halte den Preis niedrig', ev_heat: 'Hitzewelle! Alle haben Durst', ev_cat: 'Eine freche Katze hat {n} Zitronen umgeworfen!', ev_festival: 'Fest im Park — jede Menge Kunden!', tip_cups: 'Tipp: Die Becher gehen aus!', tip_stock: 'Tipp: Zu wenig Zutaten für viele Becher', tip_ice: 'Tipp: Kauf Eis — es schmilzt jede Nacht', tip_hot: 'Tipp: Heiß heute — mehr Eis, du kannst mehr verlangen', tip_rain: 'Tipp: Regen — wenige Kunden, kauf nicht zu viel', tip_gen: 'Tipp: 4–5 Zitronen und 3–4 Zucker schmecken super', r_yum: 'Lecker!', r_ok: 'Gut', r_sour: 'Zu sauer', r_sweet: 'Zu süß', r_watery: 'Wässrig', r_strong: 'Zu stark', r_warm: 'Zu warm', r_cold: 'Zu eisig', r_pricey: 'Zu teuer!', r_notThirsty: 'Kein Durst', r_pass: 'Vielleicht morgen', r_soldOut: 'Ausverkauft?!' },
  };

  GK.register('lemonade-stand', {
    w: W, h: H, bg: '#6ec6ff', accent: '#ffd60a',
    text: TEXT,
    fmt: v => v + ' 🪙',

    init(g) {
      const S = g.s = {
        day: 0, money: START, inv: { lemons: 0, sugar: 0, cups: 0, ice: 0 }, rL: 4, rS: 4, rI: 2, price: 3, pop: 0.35,
        history: [], phase: 'plan', focus: 8, bump: {}, speed: 1, t: 0, walkers: [], reacts: {}, totalSold: 0, sold: 0, revenue: 0, spent: 0, pitcher: 0, pour: 0, clock: 0, queue: [], skip: false, pt: 0, lostSold: 0, profitToday: 0,
        weather: 'sunny', forecast: 'sunny', temp: 28, event: null, bought: [0, 0, 0, 0], botStep: 0,
      };
      newDay(g);
      if (g.demo) {
        S.phase = 'sell'; S.weather = 'sunny'; S.inv = { lemons: 99, sugar: 99, cups: 99, ice: 99 }; S.pitcher = 6;
        for (let i = 0; i < 5; i++) { const w = newWalker(g); w.x = 80 + i * 160; w.decided = true; if (i === 2) { w.cup = true; w.bubble = 'yum'; w.bubT = 999; } S.walkers.push(w); }
      }
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.walkers) return;
      S.t += 1 / 60;
      for (const w of S.walkers) { w.x += w.dir * w.speed * 0.6; w.step += 0.12; if (w.x > W + 50) w.x = -50; if (w.x < -50) w.x = W + 50; }
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60; S.pt++;
      for (const k in S.bump) S.bump[k] *= 0.85;
      if (S.phase === 'plan') {
        for (const c of g.hits) {
          if (c === 'ArrowUp' || c === 'KeyW') { S.focus = S.focus === 8 ? 7 : S.focus % 4 === 0 ? (S.focus === 0 ? 8 : S.focus === 4 ? 8 : S.focus - 1) : S.focus - 1; g.sfx('tick'); }
          else if (c === 'ArrowDown' || c === 'KeyS') { S.focus = S.focus === 8 ? 0 : S.focus === 3 || S.focus === 7 ? 8 : S.focus + 1; g.sfx('tick'); }
          else if (c === 'ArrowLeft' || c === 'KeyA') ctlAdjust(g, S.focus, -1);
          else if (c === 'ArrowRight' || c === 'KeyD') ctlAdjust(g, S.focus, 1);
          else if (c === 'Tab') { S.focus = (S.focus + 4) % 9; g.sfx('tick'); }
          else if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { if (S.focus === 8) openStand(g); else ctlAdjust(g, S.focus, 1); }
        }
      } else if (S.phase === 'sell') {
        for (const c of g.hits) {
          if (c === 'Digit1') act.speed(g, 1); else if (c === 'Digit2') act.speed(g, 2); else if (c === 'Digit3' || c === 'Digit4') act.speed(g, 4);
          else if (c === 'Space') act.speed(g, S.speed === 1 ? 2 : S.speed === 2 ? 4 : 1);
          else if (c === 'Enter') act.skip(g);
        }
        const n = S.skip ? 40 : S.speed;
        for (let i = 0; i < n && S.phase === 'sell'; i++) {
          S.clock++;
          while (S.queue.length && S.queue[0] <= S.clock) { S.queue.shift(); S.walkers.push(newWalker(g)); }
          stepWalkers(g);
          if (S.pour > 0) S.pour--;
          if (S.clock >= DAY_FRAMES && S.walkers.length === 0) closeDay(g);
          if (S.clock > DAY_FRAMES + 900) { S.walkers.length = 0; closeDay(g); }
        }
      } else if (S.phase === 'report') {
        for (const c of g.hits) if ((c === 'Enter' || c === 'Space' || c === 'NumpadEnter') && S.pt > 20) nextDay(g);
      }
      g.hud([[g.t('day'), Math.min(S.day, DAYS) + '/' + DAYS], [g.t('money'), S.money + ' 🪙', '#ffd166'], [g.t('pop'), Math.round(S.pop * 100) + '%', '#ff8fab']]);
    },

    onPointer(g, type, p) {
      if (type !== 'down') return;
      const S = g.s;
      if (S.phase === 'plan') {
        for (let i = 0; i < 9; i++) {
          const ct = planCtl(i);
          if (ct.btn && inBox(p, ct.btn)) { S.focus = 8; return openStand(g); }
          if (ct.minus && inBox(p, ct.minus)) { S.focus = i; return ctlAdjust(g, i, -1); }
          if (ct.plus && inBox(p, ct.plus)) { S.focus = i; return ctlAdjust(g, i, 1); }
        }
      } else if (S.phase === 'sell') {
        for (const b of SPEED_BTNS) if (inBox(p, b)) return act.speed(g, b.s);
        if (inBox(p, SKIP_BTN)) act.skip(g);
      } else if (S.phase === 'report' && inBox(p, NEXT_BTN) && S.pt > 20) nextDay(g);
    },

    // בוט לבדיקות: קונה לפי התחזית, קובע מתכון טוב ומחיר נכון, ומדלג על הימים
    bot(g) {
      const S = g.s;
      if (!S || g.state !== 'play') return;
      if (S.phase === 'plan') {
        if (++S.botStep % 4) return;
        const w = WEATHER[S.forecast];
        const want = { rL: 5, rS: 4, rI: w.ice, price: w.ideal };
        for (let i = 0; i < 4; i++) { const id = RECIPE[i].id; if (S[id] !== want[id]) return act.rec(g, i, Math.sign(want[id] - S[id])); }
        const cups = Math.round(w.walk * 0.8);
        const need = { lemons: Math.ceil(cups / CUPS_PER) * S.rL, sugar: Math.ceil(cups / CUPS_PER) * S.rS, cups, ice: cups * S.rI };
        for (let i = 0; i < 4; i++) { const it = ITEMS[i]; if (S.inv[it.id] < need[it.id] && S.money >= priceOf(S, it) + 2) return act.buy(g, i); }
        S.focus = 8; g.hits.add('Enter');
      } else if (S.phase === 'sell') { if (S.speed !== 4) act.speed(g, 4); }
      else if (S.phase === 'report' && S.pt > 30) g.hits.add('Enter');
    },

    draw(g, ctx) {
      const S = g.s, t = S.t;
      const wth = S.phase === 'plan' ? S.forecast : S.weather;
      drawSky(ctx, g, W, H, wth, t);
      drawStand(ctx, g, 400, 420, 1, S.pitcher, g.t('sign'), t);
      if (S.pour > 0) { ctx.fillStyle = '#ffe14d'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(470 + Math.random() * 10, 330 - Math.random() * 30, 4, 0, 7); ctx.fill(); } }
      const order = S.walkers.slice().sort((a, b) => (a.kid ? 1 : 0) - (b.kid ? 1 : 0));
      for (const w of order) drawPerson(ctx, g, w, t);
      if (wth === 'rainy') drawRain(ctx, W, H, t);
      for (const w of S.walkers) drawBubble(g, ctx, w);
      if (g.demo) return;
      if (S.phase === 'plan') drawPlan(g, ctx);
      else if (S.phase === 'sell') drawSellHud(g, ctx);
      else if (S.phase === 'report' || S.phase === 'over') drawReport(g, ctx);
    },

    cover(ctx, w, h, k) {
      drawSky(ctx, k, w, h, 'sunny', 1);
      const s = h / 600;
      drawStand(ctx, k, w * 0.5, h * 0.72, s * 1.12, 6, k.t('sign'), 0);
      const people = [
        { x: w * 0.18, dir: 1, skin: '#ffd3b0', shirt: '#ff595e', hair: '#5a3825', kid: true, hat: false, state: 'walk', step: 1, cup: true, bubT: 90, shades: true },
        { x: w * 0.82, dir: -1, skin: '#c68642', shirt: '#1982c4', hair: '#111', kid: false, hat: true, state: 'queue', step: 0, cup: false, bubT: 0 },
        { x: w * 0.93, dir: -1, skin: '#f1c27d', shirt: '#8ac926', hair: '#e0b05a', kid: true, hat: false, state: 'walk', step: 2, cup: false, bubT: 0 },
      ];
      ctx.save(); ctx.translate(0, h * 0.8 - 470 * s * 1.1); ctx.scale(1, 1);
      for (const p of people) { ctx.save(); ctx.translate(p.x, 470); ctx.scale(s * 1.1, s * 1.1); ctx.translate(-p.x, -470); drawPerson(ctx, k, p, 0); ctx.restore(); }
      ctx.restore();
      // לימונים מעופפים
      for (const [x, y, r] of [[0.08, 0.2, 26], [0.3, 0.12, 18], [0.66, 0.1, 22]]) {
        ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.ellipse(w * x, h * y, r, r * 0.75, 0.4, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff59d'; ctx.beginPath(); ctx.ellipse(w * x - r * 0.3, h * y - r * 0.25, r * 0.3, r * 0.18, 0.4, 0, 7); ctx.fill();
        ctx.fillStyle = '#7cb342'; ctx.beginPath(); ctx.ellipse(w * x + r * 0.7, h * y - r * 0.55, r * 0.35, r * 0.15, -0.5, 0, 7); ctx.fill();
      }
    },
  });
})();
