// ============================================================
//  מספרת חמודים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  כלבים וחתולים מגיעים למספרה: שוטפים בספוג, שוטפים במקלחת, מייבשים, מברישים
//  ומלבישים להם את הקישוט שהם חולמים עליו. כוכבים וטיפים קונים קישוטים וצבעים חדשים.
//  12 ימי עבודה, לכל יום יעד של כוכבים. חתולים שונאים מקלחות!
// ============================================================
(function () {
  'use strict';
  const U = GK.U, TAU = Math.PI * 2;
  const DAYS = 12, W = 800, H = 600;
  const PX = 400, PY = 318, TOOL_Y = 516;
  const TOOLS = ['sponge', 'shower', 'dryer', 'brush', 'style'];
  const ACCS = [
    { id: 'bow', price: 0, tip: 0 }, { id: 'bandana', price: 0, tip: 0 }, { id: 'hat', price: 30, tip: 2 },
    { id: 'flower', price: 45, tip: 3 }, { id: 'glasses', price: 65, tip: 4 }, { id: 'crown', price: 100, tip: 6 },
  ];
  const COLS = [
    { id: 'red', c: '#ff4d6d', price: 0 }, { id: 'blue', c: '#3fa7ff', price: 0 }, { id: 'yellow', c: '#ffd23f', price: 0 },
    { id: 'pink', c: '#ff8fd0', price: 20 }, { id: 'green', c: '#4fd67a', price: 25 }, { id: 'purple', c: '#a06bff', price: 35 },
  ];
  const FURS = [['#d9a066', '#8a5a2b'], ['#f3e3c3', '#c9a46a'], ['#5b4636', '#2e231a'], ['#ffffff', '#c8c8c8'], ['#a7a7b0', '#5f5f6a'], ['#f2a65a', '#b8651d'], ['#2b2b2b', '#111']];
  const RUB = 0.0048;

  const petsFor = d => Math.min(6, 3 + Math.floor((d - 1) / 3));
  const needFor = d => Math.ceil(petsFor(d) * Math.min(2.6, 1.7 + d * 0.07));
  const patienceFor = d => Math.max(24, 48 - d * 1.8);

  // ----- שמירה: מטבעות וקישוטים שנקנו -----
  function loadProg(g) {
    const p = g.load('prog', null) || {};
    return { coins: p.coins || 0, own: Object.assign({ bow: 1, bandana: 1, red: 1, blue: 1, yellow: 1 }, p.own || {}) };
  }
  const saveProg = (g, P) => g.save('prog', { coins: P.coins, own: P.own });

  // ----- חיית מחמד חדשה -----
  function newPet(S, R) {
    R = R || Math.random;
    const own = S.prog.own, accs = ACCS.filter(a => own[a.id]), cols = COLS.filter(c => own[c.id]);
    const cat = R() < 0.4, fur = FURS[Math.floor(R() * FURS.length)];
    // משאלה: קישוטים יקרים מגיעים יותר כשיש אותם
    const acc = accs[Math.min(accs.length - 1, Math.floor(Math.pow(R(), 0.7) * accs.length))];
    const col = cols[Math.floor(R() * cols.length)];
    const wash = !cat && R() < 0.85, brush = cat || R() < 0.6;
    const spots = [];
    const onBody = () => { if (R() < 0.35) { const a = R() * TAU, r = R() * 30; return [Math.cos(a) * r, -48 + Math.sin(a) * r * 0.8]; } const a = R() * TAU, r = Math.sqrt(R()); return [Math.cos(a) * r * 62, 42 + Math.sin(a) * r * 34]; };
    if (wash) for (let i = 0, n = 3 + Math.floor(R() * 2 + S.day / 4); i < n; i++) { const [x, y] = onBody(); spots.push({ x, y, type: 'mud', v: 1, r: 14 + R() * 8 }); }
    if (brush) for (let i = 0, n = 2 + Math.floor(R() * 2 + S.day / 5); i < n; i++) { const [x, y] = onBody(); spots.push({ x, y, type: 'tangle', v: 1, r: 14, s: R() * 10 }); }
    return {
      cat, fur: fur[0], fur2: fur[1], patch: R() < 0.5, wish: { acc: acc.id, col: col.id }, wash, brush,
      spots, acc: null, col: null, pat: 1, x: -160, st: 'enter', t: 0, hiss: 0, happy: 0, ear: R() * TAU, eyes: R() < 0.3 ? '#3a7d44' : '#2b1d12',
    };
  }
  const anyType = (p, t) => p.spots.some(s => s.type === t);
  const cleanLeft = p => p.spots.length;

  // ----- פעולות של השחקן (גם הבוט משתמש בהן) -----
  function setTool(g, i) {
    const S = g.s;
    if (S.phase !== 'run' || i < 0 || i >= TOOLS.length) return;
    if (S.tool !== i) { S.tool = i; g.sfx('click'); }
  }
  function useAt(g, x, y, amt) {
    const S = g.s, p = S.pet;
    if (!p || p.st !== 'sit' || S.phase !== 'run') return;
    const tool = TOOLS[S.tool];
    if (tool === 'style') return;
    const lx = x - PX, ly = y - PY;
    if (tool === 'shower') {
      if (Math.random() < 0.5) g.burst(x, y + 10, { n: 2, color: ['#9fdcff', '#d8f3ff'], speed: 2, dir: Math.PI / 2, spread: 0.6, life: 20, gravity: 0.2, size: 3 });
      if (p.cat && Math.abs(lx) < 110 && ly > -110 && ly < 100) {
        if (p.hiss <= 0) { p.hiss = 60; p.pat = Math.max(0, p.pat - 0.12); g.float(x, y - 30, g.t('hiss'), { color: '#ffb3b3', size: 24 }); g.noise({ f: 3500, f2: 1500, dur: 0.35, vol: 0.12, filter: 'highpass' }); g.shake(4); }
        return;
      }
    }
    if (tool === 'dryer' && Math.random() < 0.3) g.burst(x, y, { n: 1, color: ['rgba(255,255,255,.6)'], speed: 2.5, dir: Math.PI / 2, spread: 0.5, life: 14, gravity: 0, size: 4 });
    const want = { sponge: 'mud', shower: 'foam', dryer: 'wet', brush: 'tangle' }[tool];
    let hit = false;
    for (const s of p.spots) {
      if (s.type !== want || Math.hypot(s.x - lx, s.y - ly) > 38) continue;
      hit = true;
      s.v -= amt;
      if (s.v > 0) continue;
      if (s.type === 'mud') { s.type = 'foam'; s.v = 1; g.sfx('pop', { p: 1.3 }); g.burst(x, y, { n: 8, color: ['#ffffff', '#e8f6ff'], speed: 2, life: 26, gravity: -0.03, size: 6 }); }
      else if (s.type === 'foam') { s.type = 'wet'; s.v = 1; g.sfx('splash'); }
      else if (s.type === 'wet') { s.dead = true; g.tone({ f: 900, f2: 1300, dur: 0.1, type: 'sine', vol: 0.08 }); g.burst(x, y, { n: 6, color: [p.fur, '#ffffff'], speed: 1.6, life: 22, gravity: -0.02, size: 4 }); }
      else { s.dead = true; g.sfx('coin', { p: 1.2 }); g.burst(x, y, { n: 8, color: [p.fur2, p.fur], speed: 2, life: 24, size: 3 }); }
    }
    p.spots = p.spots.filter(s => !s.dead);
    if (hit) {
      S.rubSnd -= amt;
      if (S.rubSnd <= 0) { S.rubSnd = 0.06; if (tool === 'sponge') g.noise({ f: 1200, f2: 600, dur: 0.08, vol: 0.05, filter: 'bandpass', q: 2 }); else if (tool === 'brush') g.noise({ f: 5000, f2: 3000, dur: 0.06, vol: 0.04, filter: 'highpass' }); else if (tool === 'dryer') g.noise({ f: 800, dur: 0.1, vol: 0.04 }); else g.noise({ f: 3000, f2: 2000, dur: 0.1, vol: 0.05, filter: 'bandpass' }); }
      if (!p.spots.length) { p.happy = 60; g.sfx('score'); g.burst(PX, PY - 20, { n: 18, color: ['#ffffff', '#fff6b0'], speed: 3, life: 34, gravity: 0 }); }
    }
  }
  function pickAcc(g, i) {
    const S = g.s, p = S.pet, own = ownedAccs(S);
    if (!p || p.st !== 'sit' || !own[i]) return;
    S.selAcc = i;
    p.acc = own[i].id; p.col = p.col || ownedCols(S)[S.selCol].id;
    g.sfx('place', { p: 1.3 }); g.burst(PX, PY - 95, { n: 10, color: ['#ffffff', '#ffe066'], speed: 2, life: 22, gravity: 0 });
  }
  function pickCol(g, i) {
    const S = g.s, p = S.pet, own = ownedCols(S);
    if (!own[i]) return;
    S.selCol = i;
    if (p && p.st === 'sit' && p.acc) { p.col = own[i].id; g.sfx('pop', { p: 1.1 }); }
    else g.sfx('click');
  }
  const ownedAccs = S => ACCS.filter(a => S.prog.own[a.id]);
  const ownedCols = S => COLS.filter(c => S.prog.own[c.id]);

  function finishPet(g) {
    const S = g.s, p = S.pet;
    if (!p || p.st !== 'sit' || S.phase !== 'run') return;
    const left = cleanLeft(p), accOk = p.acc === p.wish.acc, colOk = accOk && p.col === p.wish.col;
    let stars = 0;
    if (left === 0 && colOk) stars = 3;
    else if ((left === 0 && accOk) || (left <= 1 && colOk)) stars = 2;
    else if (left <= 2 || accOk) stars = 1;
    const acc = ACCS.find(a => a.id === p.wish.acc);
    const tip = stars ? stars * 4 + Math.round(p.pat * 6) + (colOk ? acc.tip : 0) : 0;
    leave(g, stars, tip);
  }
  function leave(g, stars, tip) {
    const S = g.s, p = S.pet;
    p.st = 'leave'; p.t = 0; p.stars = stars;
    S.stars += stars; S.tips += tip; S.served++;
    S.prog.coins += tip; if (!g.demo) saveProg(g, S.prog);
    if (stars >= 2) { g.sfx('win'); g.burst(PX, PY - 60, { n: 30, color: ['#ffd23f', '#ff8fd0', '#ffffff'], speed: 4.5, life: 44 }); }
    else if (stars === 1) g.sfx('score');
    else g.sfx('lose');
    g.float(PX, PY - 140, '★'.repeat(stars) + '☆'.repeat(3 - stars), { color: '#ffd23f', size: 34, life: 80 });
    if (tip) g.float(PX + 90, PY - 100, '+' + tip + '🪙', { color: '#ffe066', size: 24, life: 80 });
  }

  // ----- שלבי היום -----
  function openSalon(g) {
    const S = g.s;
    if (S.phase !== 'prep') return;
    S.phase = 'run'; S.pet = newPet(S); S.queue = petsFor(S.day) - 1;
    g.sfx('start'); g.tone({ f: 1320, dur: 0.12, type: 'triangle', vol: 0.12 }); g.tone({ f: 1760, dur: 0.25, type: 'triangle', vol: 0.12, delay: 0.12 });
  }
  function shopItems() { return ACCS.filter(a => a.price).map(a => ({ kind: 'acc', id: a.id, price: a.price })).concat(COLS.filter(c => c.price).map(c => ({ kind: 'col', id: c.id, price: c.price, c: c.c }))); }
  function buy(g, i) {
    const S = g.s, it = shopItems()[i];
    if (S.phase !== 'prep' || !it) return;
    if (S.prog.own[it.id]) return;
    if (S.prog.coins < it.price) { g.sfx('error'); S.shopShake = 14; S.shopSel = i; return; }
    S.prog.coins -= it.price; S.prog.own[it.id] = 1; saveProg(g, S.prog);
    S.shopSel = i;
    g.sfx('coin'); g.sfx('power');
    const r = shopRects()[i]; g.burst(r.x + r.w / 2, r.y + r.h / 2, { n: 22, color: ['#ffd23f', '#ffffff'], speed: 3.5, life: 34 });
  }

  // ----- פריסה -----
  const toolRects = () => TOOLS.map((t, i) => ({ x: 24 + i * 96, y: TOOL_Y, w: 86, h: 76 }));
  const BELL = { x: 650, y: TOOL_Y, w: 126, h: 76 };
  const accRects = () => [0, 1, 2, 3, 4, 5].map(i => ({ x: 646 + (i % 2) * 74, y: 118 + Math.floor(i / 2) * 74, w: 66, h: 66 }));
  const colRects = () => [0, 1, 2, 3, 4, 5].map(i => ({ x: 650 + (i % 3) * 46, y: 352 + Math.floor(i / 3) * 46, w: 38, h: 38 }));
  const shopRects = () => shopItems().map((it, i) => ({ x: 130 + (i % 4) * 138, y: 168 + Math.floor(i / 4) * 128, w: 124, h: 114 }));
  const OPEN = { x: 300, y: 432, w: 200, h: 56 };
  const inR = (R, x, y) => x >= R.x && x <= R.x + R.w && y >= R.y && y <= R.y + R.h;

  // ----- ציור: חיות, קישוטים, כלים -----
  function drawAcc(ctx, id, col, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const c = col, dk = U.shade(c, -0.35);
    if (id === 'bow') {
      ctx.fillStyle = c; ctx.strokeStyle = dk; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-24, -18, -26, 0); ctx.quadraticCurveTo(-24, 18, 0, 0); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(24, -18, 26, 0); ctx.quadraticCurveTo(24, 18, 0, 0); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fillStyle = dk; ctx.fill();
    } else if (id === 'bandana') {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-34, -6); ctx.quadraticCurveTo(0, 4, 34, -6); ctx.lineTo(0, 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; for (const [a, b] of [[-14, 2], [8, 4], [-2, 16]]) { ctx.beginPath(); ctx.arc(a, b, 2.5, 0, TAU); ctx.fill(); }
    } else if (id === 'hat') {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(0, -46); ctx.lineTo(20, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-13, -14); ctx.lineTo(9, -24); ctx.moveTo(-7, -30); ctx.lineTo(5, -36); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -48, 6, 0, TAU); ctx.fill();
    } else if (id === 'flower') {
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 10, Math.sin(a) * 10, 9, 6, a, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill();
    } else if (id === 'glasses') {
      ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.fillStyle = 'rgba(30,30,50,.7)';
      for (const sx of [-17, 17]) { ctx.beginPath(); ctx.arc(sx, 0, 13, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-5, -2); ctx.quadraticCurveTo(0, -7, 5, -2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-21, -4, 3, 0, TAU); ctx.arc(13, -4, 3, 0, TAU); ctx.fill();
    } else if (id === 'crown') {
      ctx.fillStyle = '#ffcc33'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-24, 6); ctx.lineTo(-26, -20); ctx.lineTo(-12, -8); ctx.lineTo(0, -26); ctx.lineTo(12, -8); ctx.lineTo(26, -20); ctx.lineTo(24, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -4, 5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(-15, -1, 3, 0, TAU); ctx.arc(15, -1, 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  const colOf = id => (COLS.find(c => c.id === id) || COLS[0]).c;
  function accPos(id) { return { bow: [22, -86, 0.9], bandana: [0, 6, 1.15], hat: [-6, -84, 1], flower: [-34, -76, 0.9], glasses: [0, -48, 1], crown: [0, -86, 1] }[id]; }
  function drawPet(g, ctx, p, x, y, t, o) {
    o = o || {};
    const sad = p.pat < 0.3, happy = p.happy > 0 || p.pat > 0.7 || o.happy;
    const wag = Math.sin(t * (happy ? 14 : 5)) * (happy ? 0.5 : 0.2);
    ctx.save(); ctx.translate(x, y);
    const hop = p.st === 'leave' && p.stars >= 2 ? -Math.abs(Math.sin(p.t * 0.2)) * 18 : p.st !== 'sit' ? -Math.abs(Math.sin(p.t * 0.25)) * 6 : 0;
    ctx.translate(0, hop);
    const f = p.fur, f2 = p.fur2;
    // זנב
    ctx.save(); ctx.translate(58, 40); ctx.rotate(-0.6 + wag);
    ctx.strokeStyle = f2; ctx.lineWidth = p.cat ? 10 : 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); if (p.cat) ctx.quadraticCurveTo(30, -10, 26, -46); else ctx.quadraticCurveTo(24, -6, 34, -30); ctx.stroke();
    ctx.restore();
    // גוף ורגליים
    ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(0, 46, 66, 44, 0, 0, TAU); ctx.fill();
    if (p.patch) { ctx.save(); ctx.beginPath(); ctx.ellipse(0, 46, 66, 44, 0, 0, TAU); ctx.clip(); ctx.fillStyle = f2; ctx.beginPath(); ctx.ellipse(28, 30, 30, 22, 0.4, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = U.shade(f, -0.08);
    for (const lx of [-40, -16, 16, 40]) { U.rr(ctx, lx - 11, 66, 22, 28, 10); ctx.fill(); }
    ctx.fillStyle = U.shade(f, 0.2); ctx.beginPath(); ctx.ellipse(0, 58, 34, 22, 0, 0, TAU); ctx.fill();
    // אוזניים
    ctx.fillStyle = f2;
    if (p.cat) {
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 18, -80); ctx.lineTo(s * 38, -112); ctx.lineTo(s * 44, -66); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffb3c6'; ctx.beginPath(); ctx.moveTo(s * 24, -80); ctx.lineTo(s * 37, -101); ctx.lineTo(s * 40, -72); ctx.closePath(); ctx.fill(); ctx.fillStyle = f2; }
    } else {
      const fl = Math.sin(t * 3 + p.ear) * 0.08;
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 36, -78); ctx.rotate(s * (0.35 + fl)); ctx.beginPath(); ctx.ellipse(0, 22, 15, 32, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    }
    // ראש
    ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, -48, 46, 0, TAU); ctx.fill();
    if (p.patch) { ctx.save(); ctx.beginPath(); ctx.arc(0, -48, 46, 0, TAU); ctx.clip(); ctx.fillStyle = f2; ctx.beginPath(); ctx.arc(-26, -62, 22, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = U.shade(f, 0.25); ctx.beginPath(); ctx.ellipse(0, -30, p.cat ? 20 : 25, p.cat ? 14 : 18, 0, 0, TAU); ctx.fill();
    // עיניים
    const blink = Math.sin(t * 1.3 + p.ear * 3) > 0.97;
    for (const s of [-1, 1]) {
      ctx.fillStyle = p.eyes;
      if (blink || (happy && p.happy > 0)) { ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s * 17, -54, 6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(s * 17, -54, 6.5, p.cat ? 8 : 7.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 17 + 2, -57, 2.3, 0, TAU); ctx.fill(); }
      if (sad) { ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(s * 9, -66); ctx.lineTo(s * 24, -70); ctx.stroke(); }
    }
    // אף ופה
    ctx.fillStyle = p.cat ? '#ff8fab' : '#2b1d12';
    ctx.beginPath(); ctx.ellipse(0, -36, p.cat ? 4.5 : 7, p.cat ? 3.5 : 5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 2.2; ctx.beginPath();
    if (sad) { ctx.moveTo(-9, -20); ctx.quadraticCurveTo(0, -27, 9, -20); }
    else { ctx.moveTo(-10, -26); ctx.quadraticCurveTo(-5, -20, 0, -27); ctx.quadraticCurveTo(5, -20, 10, -26); }
    ctx.stroke();
    if (!p.cat && happy && !sad) { ctx.fillStyle = '#ff6f91'; ctx.beginPath(); ctx.ellipse(0, -17, 6, 8, 0, 0, Math.PI); ctx.fill(); }
    if (p.cat) { ctx.strokeStyle = 'rgba(40,30,20,.6)'; ctx.lineWidth = 1.2; for (const s of [-1, 1]) for (const k of [-3, 2]) { ctx.beginPath(); ctx.moveTo(s * 14, -32 + k); ctx.lineTo(s * 40, -36 + k * 2.2); ctx.stroke(); } }
    if (p.hiss > 0) { ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 3; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 52, -90); ctx.lineTo(s * 62, -100); ctx.moveTo(s * 50, -78); ctx.lineTo(s * 64, -80); ctx.stroke(); } }
    // לכלוך, קצף, רטיבות וסבך
    for (const s of p.spots) drawSpot(ctx, p, s, t);
    // קישוט
    if (p.acc) { const [ax, ay, sc] = accPos(p.acc); drawAcc(ctx, p.acc, colOf(p.col), ax, ay, sc); }
    ctx.restore();
  }
  function drawSpot(ctx, p, s, t) {
    const a = Math.max(0.25, s.v);
    if (s.type === 'mud') {
      ctx.fillStyle = 'rgba(110,70,30,' + (0.85 * a) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.arc(s.x + s.r * 0.6, s.y + 4, s.r * 0.6, 0, TAU); ctx.arc(s.x - s.r * 0.5, s.y + s.r * 0.4, s.r * 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(80,50,20,' + (0.8 * a) + ')'; ctx.beginPath(); ctx.arc(s.x - 3, s.y - 2, s.r * 0.35, 0, TAU); ctx.fill();
    } else if (s.type === 'foam') {
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = 'rgba(160,200,230,.8)'; ctx.lineWidth = 1.2;
      for (let k = 0; k < 6; k++) { const an = k * 1.7 + s.x, r = 6 + (k % 3) * 3; ctx.beginPath(); ctx.arc(s.x + Math.cos(an) * 12, s.y + Math.sin(an) * 9 + Math.sin(t * 3 + k) * 1.2, r * (0.6 + a * 0.4), 0, TAU); ctx.fill(); ctx.stroke(); }
    } else if (s.type === 'wet') {
      ctx.fillStyle = 'rgba(60,110,170,' + (0.3 * a) + ')'; ctx.beginPath(); ctx.ellipse(s.x, s.y, 20, 15, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(140,210,255,' + (0.9 * a) + ')';
      for (let k = 0; k < 3; k++) { const dy = ((t * 30 + k * 13 + s.x) % 26); ctx.beginPath(); ctx.arc(s.x - 9 + k * 9, s.y + dy - 6, 2.6, 0, TAU); ctx.fill(); }
    } else {
      ctx.strokeStyle = U.shade(p.fur2, -0.2); ctx.globalAlpha = Math.max(0.3, a); ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let k = 0; k <= 24; k++) { const an = k * 0.9 + s.s, r = 5 + (k % 5) * 2.4; const xx = s.x + Math.cos(an) * r + (k - 12) * 0.6, yy = s.y + Math.sin(an) * r * 0.8; if (k) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
  }
  function toolIcon(ctx, k, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (k === 'sponge') {
      U.rr(ctx, -20, -13, 40, 26, 8); ctx.fillStyle = '#ffd93d'; ctx.fill(); ctx.strokeStyle = '#d4a600'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#e8b800'; for (const [a, b] of [[-10, -4], [4, 3], [11, -5], [-4, 6]]) { ctx.beginPath(); ctx.arc(a, b, 2.6, 0, TAU); ctx.fill(); }
    } else if (k === 'shower') {
      ctx.strokeStyle = '#9aa7b5'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(14, -6); ctx.quadraticCurveTo(14, -18, 2, -18); ctx.stroke();
      ctx.fillStyle = '#c9d3de'; ctx.beginPath(); ctx.moveTo(-14, -12); ctx.lineTo(8, -12); ctx.lineTo(4, -4); ctx.lineTo(-10, -4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5cc8ff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-10 + i * 5, 2 + ((t * 40 + i * 7) % 14), 2, 0, TAU); ctx.fill(); }
    } else if (k === 'dryer') {
      ctx.fillStyle = '#ff7aa8'; U.rr(ctx, -18, -14, 30, 20, 9); ctx.fill();
      ctx.fillStyle = '#e05585'; U.rr(ctx, -6, 2, 10, 18, 4); ctx.fill();
      ctx.fillStyle = '#ffd1e1'; ctx.beginPath(); ctx.arc(-14, -4, 5, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-24, -10 + i * 6); ctx.lineTo(-32, -12 + i * 7); ctx.stroke(); }
    } else if (k === 'brush') {
      ctx.fillStyle = '#a0643a'; U.rr(ctx, -22, -6, 26, 12, 5); ctx.fill();
      U.rr(ctx, 2, -12, 22, 18, 5); ctx.fill();
      ctx.strokeStyle = '#f4f1e6'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(5 + i * 4, 6); ctx.lineTo(5 + i * 4, 15); ctx.stroke(); }
    } else if (k === 'style') drawAcc(ctx, 'bow', '#ff4d6d', 0, 0, 0.8);
    else if (k === 'bell') {
      ctx.fillStyle = '#ffcc33'; ctx.beginPath(); ctx.moveTo(-16, 10); ctx.quadraticCurveTo(-16, -16, 0, -16); ctx.quadraticCurveTo(16, -16, 16, 10); ctx.closePath(); ctx.fill();
      ctx.fillRect(-20, 8, 40, 6); ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.arc(0, -19, 4, 0, TAU); ctx.arc(0, 16, 4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawRoom(ctx, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#ffe3ec'); gr.addColorStop(1, '#ffd0de');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, 430);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let x = 0; x < W; x += 48) ctx.fillRect(x, 0, 20, 430);
    ctx.fillStyle = '#f7b6c9'; for (let x = 24; x < W; x += 48) for (let y = 30; y < 420; y += 60) { ctx.beginPath(); ctx.arc(x + 10, y + ((x / 48) % 2) * 30, 3, 0, TAU); ctx.fill(); }
    // מראה ומדף
    ctx.fillStyle = '#c98bb0'; U.rr(ctx, 296, 22, 208, 120, 60); ctx.fill();
    ctx.fillStyle = '#e8f6ff'; U.rr(ctx, 306, 32, 188, 100, 50); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(330, 120); ctx.lineTo(380, 40); ctx.lineTo(395, 40); ctx.lineTo(345, 120); ctx.fill();
    ctx.fillStyle = '#b07a52'; ctx.fillRect(40, 210, 180, 10);
    for (const [x, c, h2] of [[60, '#7bd3ff', 38], [92, '#ff9ad5', 30], [124, '#9dff9d', 44], [160, '#ffd166', 34], [192, '#c9a2ff', 28]]) { ctx.fillStyle = c; U.rr(ctx, x, 210 - h2, 22, h2, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + 4, 214 - h2, 4, h2 - 10); }
    // רצפה
    ctx.fillStyle = '#f3e6d8'; ctx.fillRect(0, 430, W, H - 430);
    ctx.strokeStyle = 'rgba(180,150,120,.35)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 430); ctx.lineTo(x - 40, H); ctx.stroke(); }
    // שולחן טיפוח
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(PX, 470, 170, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9ad8e6'; U.rr(ctx, PX - 150, 408, 300, 22, 10); ctx.fill();
    ctx.fillStyle = '#6bb8c9'; ctx.fillRect(PX - 120, 430, 14, 40); ctx.fillRect(PX + 106, 430, 14, 40);
  }
  function drawWish(g, ctx, S, p, t) {
    const x = 26, y = 20, w = 196, h = 150;
    ctx.save();
    U.rr(ctx, x, y, w, h, 22); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
    ctx.strokeStyle = '#f29cbc'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.95)'; for (const [a, b, r] of [[210, 190, 10], [236, 214, 6]]) { ctx.beginPath(); ctx.arc(a, b, r, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    g.text(ctx, g.t('wish'), x + w / 2, y + 20, { size: 15, color: '#c0507f' });
    const done = p.acc === p.wish.acc && p.col === p.wish.col;
    ctx.save(); ctx.globalAlpha = 0.95; drawAcc(ctx, p.wish.acc, colOf(p.wish.col), x + 62, y + 84, 1.05); ctx.restore();
    if (done) g.text(ctx, '✓', x + 100, y + 60, { size: 26, color: '#2fbf5a' });
    // רשימת צעדים
    const steps = [];
    if (p.wash) steps.push(['sponge', !anyType(p, 'mud')], ['shower', !anyType(p, 'foam') && !anyType(p, 'mud')], ['dryer', !p.spots.some(s => s.type !== 'tangle')]);
    if (p.brush) steps.push(['brush', !anyType(p, 'tangle')]);
    steps.forEach(([k, ok], i) => {
      const sx = x + 132 + (i % 2) * 34, sy = y + 54 + Math.floor(i / 2) * 36;
      ctx.save(); ctx.globalAlpha = ok ? 0.45 : 1; toolIcon(ctx, k, sx, sy, 0.62, t); ctx.restore();
      if (ok) g.text(ctx, '✓', sx + 10, sy + 8, { size: 16, color: '#2fbf5a' });
    });
    // סבלנות
    U.rr(ctx, x + 16, y + h - 22, w - 32, 10, 5); ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fill();
    U.rr(ctx, x + 16, y + h - 22, (w - 32) * p.pat, 10, 5); ctx.fillStyle = p.pat < 0.3 ? '#ff5a5a' : p.pat < 0.6 ? '#ffb547' : '#4fd67a'; ctx.fill();
  }
  function drawUI(g, ctx, S, t) {
    toolRects().forEach((R, i) => {
      const on = S.tool === i;
      U.rr(ctx, R.x, R.y, R.w, R.h, 16);
      ctx.fillStyle = on ? '#fff' : 'rgba(255,255,255,.6)'; ctx.fill();
      ctx.strokeStyle = on ? '#ff5f9e' : 'rgba(200,120,150,.4)'; ctx.lineWidth = on ? 4 : 2; ctx.stroke();
      toolIcon(ctx, TOOLS[i], R.x + R.w / 2, R.y + 30, 1.05, t);
      g.text(ctx, g.t(TOOLS[i]), R.x + R.w / 2, R.y + 62, { size: 13, color: '#7a3b58', maxW: R.w - 6 });
      g.text(ctx, String(i + 1), R.x + 10, R.y + 11, { size: 10, color: 'rgba(122,59,88,.5)', dir: 'ltr' });
    });
    const ready = S.pet && S.pet.st === 'sit';
    U.rr(ctx, BELL.x, BELL.y, BELL.w, BELL.h, 16);
    ctx.fillStyle = ready ? '#4fd67a' : '#b8c4bb'; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 2; ctx.stroke();
    toolIcon(ctx, 'bell', BELL.x + 30, BELL.y + 38, 1, t);
    g.text(ctx, g.t('done'), BELL.x + 82, BELL.y + 38, { size: 18, color: '#fff', maxW: 74 });
    if (TOOLS[S.tool] === 'style') {
      U.rr(ctx, 636, 92, 158, 410, 18); ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fill(); ctx.strokeStyle = '#f29cbc'; ctx.lineWidth = 2; ctx.stroke();
      g.text(ctx, g.t('style'), 715, 106, { size: 14, color: '#c0507f' });
      const own = ownedAccs(S), cols = ownedCols(S), cc = cols[S.selCol] ? cols[S.selCol].c : '#ff4d6d';
      accRects().forEach((R, i) => {
        if (!own[i]) return;
        U.rr(ctx, R.x, R.y, R.w, R.h, 12); ctx.fillStyle = S.selAcc === i ? '#ffe3ef' : '#fff'; ctx.fill();
        ctx.strokeStyle = S.selAcc === i ? '#ff5f9e' : '#eac0d2'; ctx.lineWidth = S.selAcc === i ? 3 : 1.5; ctx.stroke();
        const sc = own[i].id === 'bandana' ? 0.7 : own[i].id === 'hat' ? 0.62 : 0.8;
        drawAcc(ctx, own[i].id, cc, R.x + R.w / 2, R.y + R.h / 2 + (own[i].id === 'hat' ? 14 : own[i].id === 'bandana' ? -6 : 0), sc);
      });
      colRects().forEach((R, i) => {
        if (!cols[i]) return;
        ctx.fillStyle = cols[i].c; ctx.beginPath(); ctx.arc(R.x + R.w / 2, R.y + R.h / 2, 16, 0, TAU); ctx.fill();
        if (S.selCol === i) { ctx.strokeStyle = '#7a3b58'; ctx.lineWidth = 3; ctx.stroke(); }
      });
    }
    // סמן הכלי
    const tl = TOOLS[S.tool];
    if (tl !== 'style' && S.cur && S.cur.on) toolIcon(ctx, tl, S.cur.x, S.cur.y, 1.3, t);
  }
  function drawPrep(g, ctx, S, t) {
    ctx.fillStyle = 'rgba(60,20,40,.45)'; ctx.fillRect(0, 0, W, H);
    U.rr(ctx, 100, 40, 600, 470, 26); ctx.fillStyle = '#fff7fa'; ctx.fill(); ctx.strokeStyle = '#ff8fbf'; ctx.lineWidth = 4; ctx.stroke();
    g.text(ctx, g.t('dayN', { n: S.day }), 400, 78, { size: 30, color: '#d0407a' });
    g.text(ctx, g.t('goal', { n: needFor(S.day), p: petsFor(S.day) }), 400, 112, { size: 17, color: '#7a3b58' });
    g.text(ctx, g.t('shop') + ' · 🪙 ' + S.prog.coins, 400, 144, { size: 17, color: '#b8860b' });
    const items = shopItems(), sh = S.shopShake > 0 ? Math.sin(S.shopShake * 1.5) * 4 : 0;
    shopRects().forEach((R, i) => {
      const it = items[i], own = !!S.prog.own[it.id], can = S.prog.coins >= it.price;
      ctx.save(); if (S.shopSel === i) ctx.translate(sh, 0);
      U.rr(ctx, R.x, R.y, R.w, R.h, 14);
      ctx.fillStyle = own ? '#e3ffe9' : S.shopSel === i ? '#fff0f6' : '#ffffff'; ctx.fill();
      ctx.strokeStyle = S.shopSel === i ? '#ff5f9e' : own ? '#7ad69a' : '#f0c4d6'; ctx.lineWidth = S.shopSel === i ? 3 : 1.5; ctx.stroke();
      if (it.kind === 'acc') drawAcc(ctx, it.id, '#ff8fd0', R.x + R.w / 2, R.y + 48 + (it.id === 'hat' ? 16 : 0), 0.85);
      else { ctx.fillStyle = it.c; ctx.beginPath(); ctx.arc(R.x + R.w / 2, R.y + 46, 22, 0, TAU); ctx.fill(); }
      g.text(ctx, own ? '✓' : '🪙 ' + it.price, R.x + R.w / 2, R.y + R.h - 18, { size: 16, color: own ? '#2fbf5a' : can ? '#b8860b' : '#c9a0a0' });
      ctx.restore();
    });
    U.rr(ctx, OPEN.x, OPEN.y, OPEN.w, OPEN.h, 16); ctx.fillStyle = '#ff5f9e'; ctx.fill();
    g.text(ctx, g.t('open'), OPEN.x + OPEN.w / 2, OPEN.y + OPEN.h / 2, { size: 22, color: '#fff' });
  }

  function makeState(g, day, demo) {
    const S = { day, prog: loadProg(g), phase: demo ? 'demo' : 'prep', pet: null, queue: 0, served: 0, stars: 0, tips: 0, tool: 0, selAcc: 0, selCol: 0,
      cur: { x: PX, y: PY, on: false }, kb: false, t: 0, rubSnd: 0, botT: 30, shopSel: -1, shopShake: 0, ended: false };
    if (demo) { S.pet = newPet(S, U.seeded(7)); S.pet.st = 'sit'; S.pet.x = PX; S.pet.spots = S.pet.spots.slice(0, 2); S.pet.acc = 'crown'; S.pet.col = 'blue'; S.pet.happy = 0; S.pet.pat = 0.9; }
    return S;
  }

  // ----- בוט לבדיקות: עושה את הצעדים לפי הסדר, ומשפשף עם "עכבר" -----
  function botStep(g) {
    const S = g.s;
    if (S.phase === 'prep') {
      if (--S.botT > 0) return;
      S.botT = 30;
      const items = shopItems(), i = items.findIndex(it => !S.prog.own[it.id] && S.prog.coins >= it.price);
      if (i >= 0 && Math.random() < 0.7) buy(g, i); else openSalon(g);
      return;
    }
    const p = S.pet;
    if (!p || p.st !== 'sit') { S.cur.on = false; return; }
    if (--S.botT > 0) return;
    const order = [['mud', 0], ['foam', 1], ['wet', 2], ['tangle', 3]];
    for (const [type, tool] of order) {
      const s = p.spots.find(q => q.type === type);
      if (!s) continue;
      if (S.tool !== tool) { setTool(g, tool); S.botT = 12; return; }
      const a = g.frame * 0.5, x = PX + s.x + Math.cos(a) * 10, y = PY + s.y + Math.sin(a * 1.3) * 8;
      const d = Math.hypot(x - S.cur.x, y - S.cur.y);
      S.cur.x = x; S.cur.y = y; S.cur.on = true;
      useAt(g, x, y, Math.min(40, d) * RUB);
      return;
    }
    if (p.acc !== p.wish.acc || p.col !== p.wish.col) {
      if (S.tool !== 4) { setTool(g, 4); S.botT = 15; return; }
      const ai = ownedAccs(S).findIndex(a => a.id === p.wish.acc), ci = ownedCols(S).findIndex(c => c.id === p.wish.col);
      if (S.selCol !== ci) { pickCol(g, ci); S.botT = 14; return; }
      pickAcc(g, ai); S.botT = 14;
      if (p.col !== p.wish.col) pickCol(g, ci);
      return;
    }
    finishPet(g); S.botT = 40;
  }

  const KEYDIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

  const T = {
    he: { title: 'מספרת חמודים', help: ['כלבים וחתולים באים להתייפות! בבועה רואים מה הם רוצים', 'ספוג על הבוץ, מקלחת על הקצף, פן על הרטוב, מברשת על הסבך', 'בסוף בחר קישוט וצבע ולחץ "מוכן" — כוכבים וטיפים!', 'חתולים שונאים מקלחת · מקשים: 1-5 כלים, חיצים + רווח, Enter'], helpTouch: ['כלבים וחתולים באים להתייפות! בבועה רואים מה הם רוצים', 'ספוג על הבוץ, מקלחת על הקצף, פן על הרטוב, מברשת על הסבך', 'בחר כלי למטה ושפשף עם האצבע על החיה', 'בסוף בחר קישוט וצבע ולחץ "מוכן". חתולים שונאים מקלחת!'], sponge: 'ספוג', shower: 'מקלחת', dryer: 'פן', brush: 'מברשת', style: 'קישוט', done: 'מוכן!', wish: 'אני רוצה:', hiss: 'פשששש!', dayN: 'יום {n}', goal: 'יעד: {n}★ מ-{p} לקוחות', shop: 'חנות', open: 'פתח את המספרה', day: 'יום', stars: 'כוכבים', coins: 'מטבעות', dayDone: 'יום {n} הצליח!', dayFail: 'לא הגעת ליעד', earned: '{n}★ מתוך {m} · טיפים: {c}', left: 'נמאס לי לחכות!' },
    en: { title: 'Cuddle Salon', help: ['Dogs and cats come to get pretty! The bubble shows their wish', 'Sponge the mud, shower the foam, dry the wet fur, brush the tangles', 'Then pick the accessory and colour and press "Done" — stars and tips!', 'Cats hate showers · Keys: 1-5 tools, arrows + Space, Enter'], helpTouch: ['Dogs and cats come to get pretty! The bubble shows their wish', 'Sponge the mud, shower the foam, dry the wet fur, brush the tangles', 'Pick a tool below and rub on the pet with your finger', 'Then pick the accessory and colour and press "Done". Cats hate showers!'], sponge: 'Sponge', shower: 'Shower', dryer: 'Dryer', brush: 'Brush', style: 'Style', done: 'Done!', wish: 'I want:', hiss: 'Hsssss!', dayN: 'Day {n}', goal: 'Goal: {n}★ from {p} customers', shop: 'Shop', open: 'Open the salon', day: 'Day', stars: 'Stars', coins: 'Coins', dayDone: 'Day {n} was a hit!', dayFail: "You didn't reach the goal", earned: '{n}★ of {m} · Tips: {c}', left: "I'm tired of waiting!" },
    ar: { title: 'صالون الحيوانات اللطيفة', help: ['الكلاب والقطط تأتي لتتجمّل! الفقاعة تُظهر أمنيتها', 'الإسفنجة للطين، الدش للرغوة، المجفف للفرو المبلل، الفرشاة للتشابك', 'ثم اختر الزينة واللون واضغط "جاهز" — نجوم وبقشيش!', 'القطط تكره الدش · المفاتيح: 1-5 الأدوات، الأسهم + المسافة، Enter'], helpTouch: ['الكلاب والقطط تأتي لتتجمّل! الفقاعة تُظهر أمنيتها', 'الإسفنجة للطين، الدش للرغوة، المجفف للفرو المبلل، الفرشاة للتشابك', 'اختر أداة في الأسفل وافرك بإصبعك على الحيوان', 'ثم اختر الزينة واللون واضغط "جاهز". القطط تكره الدش!'], sponge: 'إسفنجة', shower: 'دش', dryer: 'مجفف', brush: 'فرشاة', style: 'زينة', done: 'جاهز!', wish: 'أريد:', hiss: 'فششش!', dayN: 'اليوم {n}', goal: 'الهدف: {n}★ من {p} زبائن', shop: 'المتجر', open: 'افتح الصالون', day: 'اليوم', stars: 'نجوم', coins: 'عملات', dayDone: 'اليوم {n} نجح!', dayFail: 'لم تصل إلى الهدف', earned: '{n}★ من {m} · بقشيش: {c}', left: 'تعبت من الانتظار!' },
    es: { title: 'Salón Mimoso', help: ['¡Perros y gatos vienen a ponerse guapos! La burbuja muestra su deseo', 'Esponja para el barro, ducha para la espuma, secador para lo mojado, cepillo para los nudos', 'Luego elige el adorno y el color y pulsa "Listo" — ¡estrellas y propinas!', 'Los gatos odian la ducha · Teclas: 1-5 herramientas, flechas + Espacio, Enter'], helpTouch: ['¡Perros y gatos vienen a ponerse guapos! La burbuja muestra su deseo', 'Esponja para el barro, ducha para la espuma, secador para lo mojado, cepillo para los nudos', 'Elige una herramienta abajo y frota la mascota con el dedo', 'Luego elige el adorno y el color y pulsa "Listo". ¡Los gatos odian la ducha!'], sponge: 'Esponja', shower: 'Ducha', dryer: 'Secador', brush: 'Cepillo', style: 'Adorno', done: '¡Listo!', wish: 'Quiero:', hiss: '¡Fsssss!', dayN: 'Día {n}', goal: 'Meta: {n}★ de {p} clientes', shop: 'Tienda', open: 'Abrir el salón', day: 'Día', stars: 'Estrellas', coins: 'Monedas', dayDone: '¡El día {n} fue un éxito!', dayFail: 'No llegaste a la meta', earned: '{n}★ de {m} · Propinas: {c}', left: '¡Me cansé de esperar!' },
    fr: { title: 'Le Salon Câlin', help: ['Chiens et chats viennent se faire beaux ! La bulle montre leur souhait', "Éponge sur la boue, douche sur la mousse, séchoir sur le mouillé, brosse sur les nœuds", 'Puis choisis l\'accessoire et la couleur et appuie sur « Prêt » — étoiles et pourboires !', 'Les chats détestent la douche · Touches : 1-5 outils, flèches + Espace, Entrée'], helpTouch: ['Chiens et chats viennent se faire beaux ! La bulle montre leur souhait', "Éponge sur la boue, douche sur la mousse, séchoir sur le mouillé, brosse sur les nœuds", "Choisis un outil en bas et frotte l'animal avec le doigt", "Puis choisis l'accessoire et la couleur et appuie sur « Prêt ». Les chats détestent la douche !"], sponge: 'Éponge', shower: 'Douche', dryer: 'Séchoir', brush: 'Brosse', style: 'Déco', done: 'Prêt !', wish: 'Je veux :', hiss: 'Pfffff !', dayN: 'Jour {n}', goal: 'But : {n}★ sur {p} clients', shop: 'Boutique', open: 'Ouvrir le salon', day: 'Jour', stars: 'Étoiles', coins: 'Pièces', dayDone: 'Le jour {n} est réussi !', dayFail: "Tu n'as pas atteint le but", earned: '{n}★ sur {m} · Pourboires : {c}', left: "J'en ai marre d'attendre !" },
    pt: { title: 'Salão Fofura', help: ['Cães e gatos vêm se embelezar! O balão mostra o desejo deles', 'Esponja no barro, chuveiro na espuma, secador no molhado, escova nos nós', 'Depois escolha o enfeite e a cor e aperte "Pronto" — estrelas e gorjetas!', 'Gatos odeiam chuveiro · Teclas: 1-5 ferramentas, setas + Espaço, Enter'], helpTouch: ['Cães e gatos vêm se embelezar! O balão mostra o desejo deles', 'Esponja no barro, chuveiro na espuma, secador no molhado, escova nos nós', 'Escolha uma ferramenta embaixo e esfregue o bichinho com o dedo', 'Depois escolha o enfeite e a cor e aperte "Pronto". Gatos odeiam chuveiro!'], sponge: 'Esponja', shower: 'Chuveiro', dryer: 'Secador', brush: 'Escova', style: 'Enfeite', done: 'Pronto!', wish: 'Eu quero:', hiss: 'Fsssss!', dayN: 'Dia {n}', goal: 'Meta: {n}★ de {p} clientes', shop: 'Loja', open: 'Abrir o salão', day: 'Dia', stars: 'Estrelas', coins: 'Moedas', dayDone: 'O dia {n} foi um sucesso!', dayFail: 'Você não chegou à meta', earned: '{n}★ de {m} · Gorjetas: {c}', left: 'Cansei de esperar!' },
    ru: { title: 'Салон для пушистиков', help: ['Собаки и кошки приходят прихорашиваться! В облачке — их желание', 'Губка — для грязи, душ — для пены, фен — для мокрой шерсти, щётка — для колтунов', 'Потом выбери украшение и цвет и нажми «Готово» — звёзды и чаевые!', 'Кошки ненавидят душ · Клавиши: 1-5 инструменты, стрелки + пробел, Enter'], helpTouch: ['Собаки и кошки приходят прихорашиваться! В облачке — их желание', 'Губка — для грязи, душ — для пены, фен — для мокрой шерсти, щётка — для колтунов', 'Выбери инструмент внизу и потри питомца пальцем', 'Потом выбери украшение и цвет и нажми «Готово». Кошки ненавидят душ!'], sponge: 'Губка', shower: 'Душ', dryer: 'Фен', brush: 'Щётка', style: 'Наряд', done: 'Готово!', wish: 'Хочу:', hiss: 'Шшшш!', dayN: 'День {n}', goal: 'Цель: {n}★ от {p} клиентов', shop: 'Магазин', open: 'Открыть салон', day: 'День', stars: 'Звёзды', coins: 'Монеты', dayDone: 'День {n} удался!', dayFail: 'Цель не достигнута', earned: '{n}★ из {m} · Чаевые: {c}', left: 'Надоело ждать!' },
    de: { title: 'Kuschel-Salon', help: ['Hunde und Katzen wollen schick werden! Die Blase zeigt ihren Wunsch', 'Schwamm auf den Schlamm, Dusche auf den Schaum, Föhn aufs nasse Fell, Bürste auf die Knoten', 'Dann Schmuck und Farbe wählen und „Fertig" drücken — Sterne und Trinkgeld!', 'Katzen hassen Duschen · Tasten: 1-5 Werkzeuge, Pfeile + Leertaste, Enter'], helpTouch: ['Hunde und Katzen wollen schick werden! Die Blase zeigt ihren Wunsch', 'Schwamm auf den Schlamm, Dusche auf den Schaum, Föhn aufs nasse Fell, Bürste auf die Knoten', 'Wähle unten ein Werkzeug und reibe mit dem Finger über das Tier', 'Dann Schmuck und Farbe wählen und „Fertig" drücken. Katzen hassen Duschen!'], sponge: 'Schwamm', shower: 'Dusche', dryer: 'Föhn', brush: 'Bürste', style: 'Schmuck', done: 'Fertig!', wish: 'Ich will:', hiss: 'Fauch!', dayN: 'Tag {n}', goal: 'Ziel: {n}★ von {p} Kunden', shop: 'Laden', open: 'Salon öffnen', day: 'Tag', stars: 'Sterne', coins: 'Münzen', dayDone: 'Tag {n} war ein Erfolg!', dayFail: 'Ziel nicht erreicht', earned: '{n}★ von {m} · Trinkgeld: {c}', left: 'Ich warte nicht mehr!' },
  };

  GK.register('pet-salon', {
    w: W, h: H,
    bg: '#ffd0de', accent: '#ff5f9e',
    levels: DAYS,
    text: T,

    init(g) { g.s = makeState(g, g.demo ? 5 : g.level, g.demo); },

    step(g) {
      const S = g.s, p = S.pet;
      S.t += 1 / 60;
      if (S.shopShake > 0) S.shopShake--;
      g.hud([[g.t('day'), S.day + '/' + DAYS, '#ff5f9e'], [g.t('stars'), S.stars + '/' + needFor(S.day), S.stars >= needFor(S.day) ? '#4fd67a' : '#ffd23f'], [g.t('coins'), '🪙 ' + S.prog.coins, '#ffd23f']]);
      if (S.phase !== 'run') return;
      // מקלדת: חיצים מזיזים את הכלי, רווח משפשף
      const ax = g.axis();
      if (TOOLS[S.tool] !== 'style' && (ax.x || ax.y)) { S.kb = true; S.cur.on = true; S.cur.x = U.clamp(S.cur.x + ax.x * 6, PX - 140, PX + 140); S.cur.y = U.clamp(S.cur.y + ax.y * 6, PY - 140, PY + 110); }
      if (S.kb && g.key('Space') && TOOLS[S.tool] !== 'style') { const j = Math.sin(S.t * 30) * 6; useAt(g, S.cur.x + j, S.cur.y, 4.5 * RUB); }
      if (!p) return;
      p.t++;
      if (p.hiss > 0) p.hiss--;
      if (p.happy > 0) p.happy--;
      if (p.st === 'enter') { p.x = Math.min(PX, p.x + 7); if (p.x >= PX) { p.st = 'sit'; g.sfx(p.cat ? 'pop' : 'bounce', { p: p.cat ? 1.6 : 1.2 }); g.tone({ f: p.cat ? 900 : 500, f2: p.cat ? 1200 : 700, dur: 0.15, type: 'triangle', vol: 0.12, delay: 0.1 }); } }
      else if (p.st === 'sit') {
        p.pat -= 1 / 60 / patienceFor(S.day);
        if (p.pat <= 0) { p.pat = 0; g.msg(g.t('left'), 1200, '#ffb3b3'); leave(g, 0, 0); }
      } else if (p.st === 'leave') {
        p.x += 8;
        if (p.x > W + 180) {
          S.pet = null; S.cur.on = false; S.selAcc = -1;
          if (S.queue > 0) { S.queue--; S.pet = newPet(S); }
          else if (!S.ended) {
            S.ended = true;
            const need = needFor(S.day), text = g.t('earned', { n: S.stars, m: petsFor(S.day) * 3, c: S.tips });
            if (S.stars >= need) g.completeLevel(S.stars >= petsFor(S.day) * 3 - 1 ? 3 : S.stars >= need + 2 ? 2 : 1, { text, title: g.t('dayDone', { n: S.day }) });
            else g.end({ result: 'lose', score: null, text, title: g.t('dayFail') });
          }
        }
      }
    },
    idle(g) { if (g.s) { g.s.t += 1 / 60; if (g.s.pet) g.s.pet.t++; } },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.phase === 'prep') {
        const n = shopItems().length;
        if (c === 'Enter') openSalon(g);
        else if (c === 'ArrowRight' || c === 'KeyD') { S.shopSel = (S.shopSel + 1) % n; g.sfx('tick'); }
        else if (c === 'ArrowLeft' || c === 'KeyA') { S.shopSel = (S.shopSel - 1 + n) % n; g.sfx('tick'); }
        else if (c === 'ArrowDown' || c === 'KeyS') { S.shopSel = Math.min(n - 1, S.shopSel + 4); g.sfx('tick'); }
        else if (c === 'ArrowUp' || c === 'KeyW') { S.shopSel = Math.max(0, S.shopSel - 4); g.sfx('tick'); }
        else if (c === 'Space' && S.shopSel >= 0) buy(g, S.shopSel);
        return;
      }
      if (S.phase !== 'run' || e.repeat) return;
      const d = /^Digit([1-5])$/.exec(c);
      if (d) { setTool(g, +d[1] - 1); return; }
      if (c === 'Enter') { finishPet(g); return; }
      if (TOOLS[S.tool] === 'style' && KEYDIR[c]) {
        const [dx, dy] = KEYDIR[c], na = ownedAccs(S).length, nc = ownedCols(S).length;
        if (dx) pickAcc(g, ((S.selAcc < 0 ? 0 : S.selAcc + dx) + na) % na);
        else pickCol(g, (S.selCol + dy + nc) % nc);
      } else if (TOOLS[S.tool] === 'style' && c === 'Space') pickAcc(g, Math.max(0, S.selAcc));
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (S.phase === 'prep') {
        if (type !== 'down') return;
        if (inR(OPEN, p.x, p.y)) return openSalon(g);
        shopRects().forEach((R, i) => { if (inR(R, p.x, p.y)) buy(g, i); });
        return;
      }
      if (S.phase !== 'run') return;
      if (type === 'down') {
        const ti = toolRects().findIndex(R => inR(R, p.x, p.y));
        if (ti >= 0) return setTool(g, ti);
        if (inR(BELL, p.x, p.y)) return finishPet(g);
        if (TOOLS[S.tool] === 'style') {
          const ai = accRects().findIndex(R => inR(R, p.x, p.y)), ci = colRects().findIndex(R => inR(R, p.x, p.y));
          if (ai >= 0) return pickAcc(g, ai);
          if (ci >= 0) return pickCol(g, ci);
        }
        S.kb = false; S.cur = { x: p.x, y: p.y, on: p.y < TOOL_Y };
        if (p.y < TOOL_Y) useAt(g, p.x, p.y, 4 * RUB);
        return;
      }
      if (type === 'move') {
        if (p.y >= TOOL_Y - 4) { if (p.kind === 'mouse') S.cur.on = false; return; }
        const d = Math.hypot(p.x - S.cur.x, p.y - S.cur.y);
        S.kb = false; S.cur.x = p.x; S.cur.y = p.y; S.cur.on = p.kind === 'mouse' || p.down;
        if (p.down) useAt(g, p.x, p.y, Math.min(40, d) * RUB);
      }
      if (type === 'up' && p.kind !== 'mouse') S.cur.on = false;
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawRoom(ctx, S.t);
      if (S.pet) drawPet(g, ctx, S.pet, S.pet.x, PY, S.t);
      if (S.pet && S.pet.st !== 'leave' && S.phase !== 'demo') drawWish(g, ctx, S, S.pet, S.t);
      if (S.phase === 'run') drawUI(g, ctx, S, S.t);
      if (S.phase === 'prep') drawPrep(g, ctx, S, S.t);
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, h / 450); ctx.translate(0, -60);
      drawRoom(ctx, 0);
      const S = { day: 6, prog: { coins: 0, own: { bow: 1, crown: 1, red: 1, blue: 1 } } };
      const dog = newPet(S, U.seeded(11)); dog.cat = false; dog.fur = '#d9a066'; dog.fur2 = '#8a5a2b'; dog.patch = true; dog.spots = []; dog.acc = 'crown'; dog.col = 'blue'; dog.st = 'sit'; dog.happy = 10; dog.pat = 1;
      const cat = newPet(S, U.seeded(12)); cat.cat = true; cat.fur = '#a7a7b0'; cat.fur2 = '#5f5f6a'; cat.patch = false; cat.spots = []; cat.acc = 'bow'; cat.col = 'red'; cat.st = 'sit'; cat.pat = 1;
      ctx.save(); ctx.translate(170, 70); ctx.scale(0.8, 0.8); drawPet(k, ctx, cat, 160, 330, 0.4); ctx.restore();
      dog.spots = [{ x: -30, y: 40, type: 'foam', v: 1 }, { x: 34, y: 56, type: 'foam', v: 1 }, { x: 10, y: -84, type: 'foam', v: 1 }];
      drawPet(k, ctx, dog, 470, 318, 0.2);
      toolIcon(ctx, 'sponge', 590, 300, 2, 0);
      toolIcon(ctx, 'dryer', 690, 200, 2.2, 0);
      for (let i = 0; i < 9; i++) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.strokeStyle = 'rgba(160,200,230,.8)'; ctx.beginPath(); ctx.arc(560 + (i * 37) % 160, 160 + (i * 53) % 200, 6 + (i % 4) * 4, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    },
  });
})();
