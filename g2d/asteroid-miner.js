// ============================================================
//  כורה האסטרואידים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  ספינת כרייה קטנה בחגורת סלעים: קרן משיכה תופסת גבישים, גוררים אותם לתחנה.
//  בכל אזור יש מכסה וזמן. סלעים נסחפים — מכה מורידה מגן ומשחררת את הגבישים.
//  בין אזור לאזור: חנות שדרוגים (מנוע, קרן, מטען, מגן, תיקון) שמשלמים בגבישים.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const ST = { x: 96, y: 300, r: 62 };        // התחנה
  const SHIP_R = 17, REST = 36;
  const DIFF = [
    { quota: 0.8, rocks: 0.75, speed: 0.8, time: 80 },
    { quota: 1.0, rocks: 1.0, speed: 1.0, time: 75 },
    { quota: 1.2, rocks: 1.25, speed: 1.2, time: 70 },
  ];
  const UPG = [
    { id: 'engine', icon: '🚀', base: 6, max: 4 },
    { id: 'beam', icon: '🧲', base: 5, max: 4 },
    { id: 'cargo', icon: '📦', base: 8, max: 3 },
    { id: 'hull', icon: '🛡', base: 7, max: 3 },
    { id: 'repair', icon: '🔧', base: 3, max: 99 },
  ];
  const CRY = [['#7ff0ff', '#1f9fd0'], ['#ff9fe0', '#c43c9a'], ['#b8ff8a', '#3aa84a']];
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrap = (v, m, pad) => (v < -pad ? v + m + pad * 2 : v > m + pad ? v - m - pad * 2 : v);

  // ---------- נתוני הספינה לפי השדרוגים ----------
  const accOf = S => 0.22 + S.up.engine * 0.05;
  const vmaxOf = S => 3.6 + S.up.engine * 0.65;
  const beamOf = S => 78 + S.up.beam * 22;
  const capOf = S => 1 + S.up.cargo;
  const hullMax = S => 3 + S.up.hull;
  function priceOf(S, u) { if (u.id === 'repair') return u.base; return u.base + S.up[u.id] * (u.base - 1); }

  function rockShape(R, n) { const pts = []; for (let i = 0; i < n; i++) pts.push(0.75 + R() * 0.3); return pts; }
  function newRock(S, R, edge) {
    const D = S.D, r = 18 + R() * (16 + Math.min(20, S.sector * 2));
    const sp = (0.5 + R() * (0.7 + S.sector * 0.08)) * D.speed;
    const a = R() * TAU;
    let x = 260 + R() * (W - 280), y = R() * H;
    if (edge) { x = R() < 0.5 ? -r : W + r; y = R() * H; }
    return { x, y, r, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: R() * TAU, vr: (R() - 0.5) * 0.03, shape: rockShape(R, 11), hue: R() };
  }
  function newCrystal(S, R) {
    let x, y;
    for (let k = 0; k < 30; k++) { x = 240 + R() * (W - 280); y = 40 + R() * (H - 80); if (!S.rocks.some(r => Math.hypot(r.x - x, r.y - y) < r.r + 30)) break; }
    const big = R() < 0.18 + S.sector * 0.01;
    return { x, y, vx: (R() - 0.5) * 0.4, vy: (R() - 0.5) * 0.4, big, val: big ? 3 : 1, c: Math.floor(R() * 3), tow: false, rot: R() * TAU, ph: R() * TAU };
  }
  function startSector(g, S) {
    const D = S.D;
    S.phase = 'fly'; S.t0 = S.t;
    S.quota = Math.round((7 + S.sector * 3) * D.quota);
    S.delivered = 0; S.timeLeft = D.time * 60;
    S.rocks = []; S.crys = []; S.puffs = [];
    const R = Math.random;
    const nr = Math.round(Math.min(15, 3 + S.sector * 1.3) * D.rocks);
    for (let i = 0; i < nr; i++) S.rocks.push(newRock(S, R, false));
    for (let i = 0; i < 9; i++) S.crys.push(newCrystal(S, R));
    const sh = S.ship;
    sh.x = ST.x + 90; sh.y = ST.y; sh.vx = 0; sh.vy = 0; sh.inv = 90; sh.tow = [];
    if (!g.demo) g.msg(g.t('sector') + ' ' + S.sector, 1200, '#9fe8ff');
  }
  function newState(g) {
    const S = {
      t: 0, D: DIFF[g.diff] || DIFF[0], sector: 1, bank: 0, total: 0, phase: 'fly', over: 0,
      up: { engine: 0, beam: 0, cargo: 0, hull: 0 }, hull: 3,
      ship: { x: ST.x + 90, y: ST.y, vx: 0, vy: 0, ang: 0, inv: 0, tow: [], thrust: { x: 0, y: 0 } },
      rocks: [], crys: [], puffs: [], stars: [], ptr: null, shopSel: 0, shopMsg: 0,
    };
    const R = GK.U.seeded(77);
    for (let i = 0; i < 120; i++) S.stars.push({ x: R() * W, y: R() * H, s: R() < 0.12 ? 2 : 1, a: 0.3 + R() * 0.7, tw: R() * TAU });
    startSector(g, S);
    return S;
  }

  // ---------- ציור ----------
  function drawSpace(ctx, S, t) {
    const gr = ctx.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#0b0f2e'); gr.addColorStop(0.6, '#1a1240'); gr.addColorStop(1, '#2a0f3a');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const nb = ctx.createRadialGradient(560, 160, 10, 560, 160, 300);
    nb.addColorStop(0, 'rgba(120,80,220,.28)'); nb.addColorStop(1, 'rgba(120,80,220,0)');
    ctx.fillStyle = nb; ctx.fillRect(0, 0, W, H);
    const nb2 = ctx.createRadialGradient(250, 520, 10, 250, 520, 260);
    nb2.addColorStop(0, 'rgba(40,160,220,.18)'); nb2.addColorStop(1, 'rgba(40,160,220,0)');
    ctx.fillStyle = nb2; ctx.fillRect(0, 0, W, H);
    for (const s of S.stars) { ctx.globalAlpha = s.a * (0.6 + 0.4 * Math.sin(t * 2 + s.tw)); ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, s.s, s.s); }
    ctx.globalAlpha = 1;
    // כוכב לכת רחוק
    const pg = ctx.createRadialGradient(700, 520, 10, 730, 560, 150);
    pg.addColorStop(0, '#ffb380'); pg.addColorStop(0.6, '#c0507a'); pg.addColorStop(1, '#3a1840');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(740, 580, 140, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,170,.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(740, 580, 220, 40, -0.25, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  function drawStation(ctx, t, glow) {
    ctx.save(); ctx.translate(ST.x, ST.y);
    if (glow) { const lg = ctx.createRadialGradient(0, 0, 30, 0, 0, 110); lg.addColorStop(0, 'rgba(120,255,200,.3)'); lg.addColorStop(1, 'rgba(120,255,200,0)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 0, 110, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.rotate(t * 0.3);
    ctx.strokeStyle = '#8fa3c8'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, ST.r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#c9d6ee'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, ST.r, 0, TAU); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.save(); ctx.rotate(i * TAU / 6);
      ctx.fillStyle = '#5d6f96'; ctx.fillRect(14, -3, ST.r - 18, 6);
      ctx.fillStyle = '#e6ecf8'; GK.U.rr(ctx, ST.r - 9, -9, 18, 18, 4); ctx.fill();
      ctx.fillStyle = (Math.floor(t * 2) + i) % 3 === 0 ? '#7dffb0' : '#ffd84d'; ctx.beginPath(); ctx.arc(ST.r, 0, 3.5, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    const cg = ctx.createRadialGradient(-6, -8, 3, 0, 0, 28);
    cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.5, '#b9c8e8'); cg.addColorStop(1, '#5d6f96');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a3a60'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7dffb0'; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5); ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.restore();
  }
  function drawRock(ctx, r) {
    ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
    const n = r.shape.length;
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const a = i * TAU / n, rr = r.r * r.shape[i]; if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath();
    const base = r.hue < 0.5 ? ['#a08a7a', '#5a4a44'] : ['#8a8fa8', '#4a4a62'];
    const gr = ctx.createRadialGradient(-r.r * 0.35, -r.r * 0.35, 2, 0, 0, r.r * 1.1);
    gr.addColorStop(0, base[0]); gr.addColorStop(1, base[1]);
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.arc(r.r * 0.25, r.r * 0.1, r.r * 0.22, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-r.r * 0.3, r.r * 0.35, r.r * 0.14, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(r.r * 0.05, -r.r * 0.4, r.r * 0.1, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawCrystal(ctx, c, t) {
    const s = c.big ? 1.5 : 1, col = CRY[c.c];
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot + Math.sin(t * 2 + c.ph) * 0.2);
    const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, 26 * s);
    lg.addColorStop(0, col[0]); lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 4 + c.ph); ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 0, 26 * s, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.scale(s, s);
    const pts = [[0, -14], [9, -3], [5, 12], [-5, 12], [-9, -3]];
    ctx.fillStyle = col[1]; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col[0]; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, -3); ctx.lineTo(0, 2); ctx.lineTo(-9, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(1, -10); ctx.lineTo(-3, -2); ctx.fill();
    ctx.restore();
  }
  function drawShip(ctx, sh, t, S) {
    ctx.save(); ctx.translate(sh.x, sh.y);
    if (sh.inv > 0 && Math.floor(sh.inv / 5) % 2 === 0) ctx.globalAlpha = 0.5;
    // להבות לפי כיוון הדחיפה
    const th = sh.thrust;
    if (th.x || th.y) {
      const a = Math.atan2(-th.y, -th.x);
      ctx.save(); ctx.rotate(a);
      const fl = 16 + Math.sin(t * 50) * 4;
      const fg = ctx.createLinearGradient(SHIP_R - 4, 0, SHIP_R + fl, 0);
      fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.4, '#ffb347'); fg.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(SHIP_R - 4, -6); ctx.quadraticCurveTo(SHIP_R + fl * 1.5, 0, SHIP_R - 4, 6); ctx.fill();
      ctx.restore();
    }
    ctx.rotate(sh.ang);
    // זרועות
    ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(6, sg * 10); ctx.lineTo(18, sg * 16); ctx.lineTo(25, sg * 9); ctx.stroke(); }
    // גוף
    const gr = ctx.createRadialGradient(-5, -6, 2, 0, 0, SHIP_R + 4);
    gr.addColorStop(0, '#fff1b0'); gr.addColorStop(0.55, '#ffc23c'); gr.addColorStop(1, '#d98a12');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, SHIP_R + 3, SHIP_R - 1, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#9a5c08'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#3a4258'; ctx.fillRect(-SHIP_R - 1, -4, 8, 8);
    // תא טייס
    const cg = ctx.createRadialGradient(4, -4, 1, 6, 0, 10);
    cg.addColorStop(0, '#e8fbff'); cg.addColorStop(1, '#3aa6d8');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(6, 0, 9, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1f5a7a'; ctx.lineWidth = 1.5; ctx.stroke();
    // טייס קטן (חתלתול חלל)
    ctx.fillStyle = '#7d5bd6'; ctx.beginPath(); ctx.arc(6, 1, 4.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(3, -2); ctx.lineTo(3.5, -6); ctx.lineTo(5.5, -3); ctx.fill(); ctx.beginPath(); ctx.moveTo(7, -3); ctx.lineTo(9, -6); ctx.lineTo(9.5, -2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(7.5, 0.5, 1.3, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ---------- חנות ----------
  const CARD = (i) => ({ x: 70 + i * 136, y: 210, w: 122, h: 170 });
  const LAUNCH = { x: W / 2 - 120, y: 430, w: 240, h: 58 };
  function buy(g, i) {
    const S = g.s, u = UPG[i];
    if (!u) return;
    const lvl = u.id === 'repair' ? 0 : S.up[u.id];
    const price = priceOf(S, u);
    if (u.id !== 'repair' && lvl >= u.max) { g.sfx('error'); return; }
    if (u.id === 'repair' && S.hull >= hullMax(S)) { g.sfx('error'); return; }
    if (S.bank < price) { g.sfx('error'); S.shopMsg = 60; return; }
    S.bank -= price;
    if (u.id === 'repair') S.hull++;
    else { S.up[u.id]++; if (u.id === 'hull') S.hull = hullMax(S); }
    g.sfx('power'); const c = CARD(i);
    g.burst(c.x + c.w / 2, c.y + 50, { n: 16, color: ['#ffd84d', '#7dffb0', '#ffffff'], speed: 3, life: 26 });
  }
  function launch(g) { const S = g.s; S.sector++; startSector(g, S); g.sfx('start'); }
  function drawShop(g, ctx, S, t) {
    ctx.fillStyle = 'rgba(6,8,24,.72)'; ctx.fillRect(0, 0, W, H);
    g.text(ctx, g.t('shopTitle', { n: S.sector }), W / 2, 92, { size: 34, color: '#9fe8ff', shadow: true });
    g.text(ctx, g.t('bank') + ': ' + S.bank + ' 💎', W / 2, 144, { size: 24, color: S.shopMsg > 0 && Math.floor(S.shopMsg / 6) % 2 ? '#ff8a8a' : '#ffe27a' });
    if (S.shopMsg > 0) S.shopMsg--;
    UPG.forEach((u, i) => {
      const c = CARD(i), lvl = u.id === 'repair' ? 0 : S.up[u.id], price = priceOf(S, u);
      const maxed = u.id !== 'repair' && lvl >= u.max, full = u.id === 'repair' && S.hull >= hullMax(S);
      const can = !maxed && !full && S.bank >= price;
      ctx.fillStyle = can ? 'rgba(60,90,160,.9)' : 'rgba(40,46,70,.9)'; GK.U.rr(ctx, c.x, c.y, c.w, c.h, 14); ctx.fill();
      ctx.strokeStyle = S.shopSel === i ? '#ffd84d' : can ? '#9fe8ff' : 'rgba(255,255,255,.2)'; ctx.lineWidth = S.shopSel === i ? 4 : 2; ctx.stroke();
      g.text(ctx, String(i + 1), c.x + 14, c.y + 16, { size: 13, color: 'rgba(255,255,255,.55)' });
      g.text(ctx, u.icon, c.x + c.w / 2, c.y + 40, { size: 32 });
      g.text(ctx, g.t('u_' + u.id), c.x + c.w / 2, c.y + 82, { size: 17, color: '#fff', maxW: c.w - 10 });
      if (u.id !== 'repair') for (let k = 0; k < u.max; k++) { ctx.fillStyle = k < lvl ? '#7dffb0' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(c.x + c.w / 2 + (k - (u.max - 1) / 2) * 15, c.y + 108, 5, 0, TAU); ctx.fill(); }
      else g.text(ctx, '❤'.repeat(S.hull) + '♡'.repeat(Math.max(0, hullMax(S) - S.hull)), c.x + c.w / 2, c.y + 108, { size: 13, color: '#ff8aa0', maxW: c.w - 10 });
      g.text(ctx, maxed ? g.t('maxed') : full ? g.t('full') : price + ' 💎', c.x + c.w / 2, c.y + 142, { size: 18, color: can ? '#ffe27a' : '#8a90a8' });
    });
    const L = LAUNCH, pulse = 1 + Math.sin(t * 5) * 0.03;
    ctx.save(); ctx.translate(L.x + L.w / 2, L.y + L.h / 2); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffc23c'; GK.U.rr(ctx, -L.w / 2, -L.h / 2, L.w, L.h, 16); ctx.fill();
    g.text(ctx, g.t('launch'), 0, 2, { size: 24, color: '#2a1a00' });
    ctx.restore();
    g.text(ctx, g.t('shopKeys'), W / 2, 520, { size: 14, color: 'rgba(255,255,255,.6)', weight: 600 });
  }

  // ---------- בוט: גבישים קרובים, הימנעות מסלעים, חזרה לתחנה ----------
  function botPlay(g) {
    const S = g.s, sh = S.ship;
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) g.keys.delete(k);
    if (S.over) return;
    if (S.phase === 'shop') {
      if (S.t % 20 !== 0) return;
      const order = S.hull < hullMax(S) - 1 ? [4, 0, 2, 1, 3] : [2, 0, 1, 3];
      for (const i of order) { const u = UPG[i]; const ok = (u.id === 'repair' ? S.hull < hullMax(S) : S.up[u.id] < u.max) && S.bank >= priceOf(S, u); if (ok) { buy(g, i); return; } }
      launch(g); return;
    }
    if (S.phase !== 'fly') return;
    let tx, ty;
    const free = S.crys.filter(c => !c.tow);
    if (sh.tow.length < capOf(S) && free.length && !(sh.tow.length && S.timeLeft < 600)) {
      let best = null, bd = 1e9;
      for (const c of free) { const d = Math.hypot(c.x - sh.x, c.y - sh.y) - (c.big ? 80 : 0); if (d < bd) { bd = d; best = c; } }
      tx = best.x; ty = best.y;
    } else { tx = ST.x; ty = ST.y; }
    let dx = tx - sh.x, dy = ty - sh.y;
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    // דחייה מסלעים שבדרך
    for (const r of S.rocks) {
      const px = r.x + r.vx * 20, py = r.y + r.vy * 20, ex = sh.x - px, ey = sh.y - py, d = Math.hypot(ex, ey);
      const lim = r.r + SHIP_R + 60;
      if (d < lim) { const k = (lim - d) / lim * 2.2; dx += ex / d * k; dy += ey / d * k; }
    }
    const want = Math.min(vmaxOf(S), dl * 0.08 + 0.5);
    const ex = dx / (Math.hypot(dx, dy) || 1) * want - sh.vx, ey = dy / (Math.hypot(dx, dy) || 1) * want - sh.vy;
    if (ex < -0.3) g.keys.add('ArrowLeft'); else if (ex > 0.3) g.keys.add('ArrowRight');
    if (ey < -0.3) g.keys.add('ArrowUp'); else if (ey > 0.3) g.keys.add('ArrowDown');
  }

  function dropTow(S) { for (const c of S.ship.tow) { c.tow = false; c.vx = (Math.random() - 0.5) * 3; c.vy = (Math.random() - 0.5) * 3; } S.ship.tow = []; }

  const TX = {
    he: { title: 'כורה האסטרואידים', help: ['חצים / WASD — טיסה · או החזק את העכבר והספינה טסה אליו', 'קרן המשיכה תופסת גבישים לבד כשאתה קרוב', 'גרור אותם לתחנה (משמאל) כדי למלא את המכסה בזמן', 'סלע שפוגע מוריד לב ומפיל את הגבישים', 'בין אזורים: קנה שדרוגים בחנות'], helpTouch: ['החזק את האצבע והספינה טסה אליה', 'קרן המשיכה תופסת גבישים לבד כשאתה קרוב', 'גרור אותם לתחנה (משמאל) כדי למלא את המכסה בזמן', 'סלע שפוגע מוריד לב · בין אזורים: שדרוגים'], sector: 'אזור', quota: 'מכסה', hull: 'מגן', timeL: 'זמן', bank: 'גבישים בבנק', shopTitle: 'אזור {n} הושלם! חנות שדרוגים', launch: 'לאזור הבא ▶', shopKeys: 'מקשים 1–5 לקנייה · רווח / Enter להמשך', u_engine: 'מנוע', u_beam: 'קרן משיכה', u_cargo: 'מטען', u_hull: 'מגן', u_repair: 'תיקון', maxed: 'מקסימום', full: 'מלא', timeUp: 'נגמר הזמן לפני שהמכסה התמלאה', broken: 'הספינה ספגה יותר מדי מכות', result: 'הגעת לאזור {n} ומסרת {m} גבישים', bonus: 'בונוס זמן +{n}' },
    en: { title: 'Asteroid Miner', help: ['Arrows / WASD — fly · or hold the mouse and the ship flies to it', 'The tractor beam grabs crystals by itself when you get close', 'Tow them to the station (left) to fill the quota in time', 'A rock hit costs a heart and drops your crystals', 'Between sectors: buy upgrades in the shop'], helpTouch: ['Hold your finger and the ship flies to it', 'The tractor beam grabs crystals by itself when you get close', 'Tow them to the station (left) to fill the quota in time', 'A rock hit costs a heart · upgrades between sectors'], sector: 'Sector', quota: 'Quota', hull: 'Shield', timeL: 'Time', bank: 'Crystals in bank', shopTitle: 'Sector {n} done! Upgrade shop', launch: 'Next sector ▶', shopKeys: 'Keys 1–5 to buy · Space / Enter to go on', u_engine: 'Engine', u_beam: 'Tractor beam', u_cargo: 'Cargo', u_hull: 'Shield', u_repair: 'Repair', maxed: 'Max', full: 'Full', timeUp: 'Time ran out before the quota was filled', broken: 'The ship took too many hits', result: 'You reached sector {n} and delivered {m} crystals', bonus: 'Time bonus +{n}' },
    ar: { title: 'عامل مناجم الكويكبات', help: ['الأسهم / WASD — طيران · أو اضغط بالفأرة لتطير السفينة إليها', 'شعاع الجذب يلتقط البلورات وحده عندما تقترب', 'اسحبها إلى المحطة (يساراً) لتملأ الحصة في الوقت', 'ضربة صخرة تكلّفك قلباً وتُسقط البلورات', 'بين القطاعات: اشترِ تحسينات من المتجر'], helpTouch: ['ضع إصبعك وستطير السفينة إليه', 'شعاع الجذب يلتقط البلورات وحده عندما تقترب', 'اسحبها إلى المحطة (يساراً) لتملأ الحصة في الوقت', 'ضربة صخرة تكلّفك قلباً · تحسينات بين القطاعات'], sector: 'القطاع', quota: 'الحصة', hull: 'الدرع', timeL: 'الوقت', bank: 'البلورات في البنك', shopTitle: 'اكتمل القطاع {n}! متجر التحسينات', launch: 'القطاع التالي ▶', shopKeys: 'المفاتيح 1–5 للشراء · المسافة / Enter للمتابعة', u_engine: 'المحرك', u_beam: 'شعاع الجذب', u_cargo: 'الحمولة', u_hull: 'الدرع', u_repair: 'إصلاح', maxed: 'الأقصى', full: 'ممتلئ', timeUp: 'انتهى الوقت قبل امتلاء الحصة', broken: 'تلقّت السفينة ضربات كثيرة', result: 'وصلت إلى القطاع {n} وسلّمت {m} بلورة', bonus: 'مكافأة الوقت +{n}' },
    es: { title: 'Minero de Asteroides', help: ['Flechas / WASD: vuela · o mantén el ratón y la nave va hacia él', 'El rayo tractor atrapa cristales solo cuando te acercas', 'Llévalos a la estación (izquierda) para cumplir la cuota a tiempo', 'Un golpe de roca cuesta un corazón y suelta tus cristales', 'Entre sectores: compra mejoras en la tienda'], helpTouch: ['Mantén el dedo y la nave vuela hacia él', 'El rayo tractor atrapa cristales solo cuando te acercas', 'Llévalos a la estación (izquierda) para cumplir la cuota a tiempo', 'Un golpe de roca cuesta un corazón · mejoras entre sectores'], sector: 'Sector', quota: 'Cuota', hull: 'Escudo', timeL: 'Tiempo', bank: 'Cristales en el banco', shopTitle: '¡Sector {n} listo! Tienda de mejoras', launch: 'Siguiente sector ▶', shopKeys: 'Teclas 1–5 para comprar · Espacio / Enter para seguir', u_engine: 'Motor', u_beam: 'Rayo tractor', u_cargo: 'Carga', u_hull: 'Escudo', u_repair: 'Reparar', maxed: 'Máx.', full: 'Lleno', timeUp: 'Se acabó el tiempo antes de la cuota', broken: 'La nave recibió demasiados golpes', result: 'Llegaste al sector {n} y entregaste {m} cristales', bonus: 'Bono de tiempo +{n}' },
    fr: { title: 'Mineur d’Astéroïdes', help: ['Flèches / WASD : vole · ou maintiens la souris et le vaisseau y va', 'Le rayon tracteur attrape les cristaux tout seul quand tu es près', 'Remorque-les à la station (à gauche) pour remplir le quota à temps', 'Un choc avec un rocher coûte un cœur et lâche tes cristaux', 'Entre les secteurs : achète des améliorations'], helpTouch: ['Garde le doigt appuyé et le vaisseau y va', 'Le rayon tracteur attrape les cristaux tout seul quand tu es près', 'Remorque-les à la station (à gauche) pour remplir le quota à temps', 'Un choc coûte un cœur · améliorations entre les secteurs'], sector: 'Secteur', quota: 'Quota', hull: 'Bouclier', timeL: 'Temps', bank: 'Cristaux en banque', shopTitle: 'Secteur {n} réussi ! Boutique', launch: 'Secteur suivant ▶', shopKeys: 'Touches 1–5 pour acheter · Espace / Entrée pour continuer', u_engine: 'Moteur', u_beam: 'Rayon tracteur', u_cargo: 'Soute', u_hull: 'Bouclier', u_repair: 'Réparer', maxed: 'Max', full: 'Plein', timeUp: 'Temps écoulé avant le quota', broken: 'Le vaisseau a pris trop de coups', result: 'Tu as atteint le secteur {n} et livré {m} cristaux', bonus: 'Bonus de temps +{n}' },
    pt: { title: 'Minerador de Asteroides', help: ['Setas / WASD: voar · ou segure o mouse e a nave vai até ele', 'O raio trator pega cristais sozinho quando você chega perto', 'Reboque-os até a estação (esquerda) para bater a cota no tempo', 'Uma pedrada custa um coração e solta seus cristais', 'Entre setores: compre melhorias na loja'], helpTouch: ['Segure o dedo e a nave voa até ele', 'O raio trator pega cristais sozinho quando você chega perto', 'Reboque-os até a estação (esquerda) para bater a cota no tempo', 'Uma pedrada custa um coração · melhorias entre setores'], sector: 'Setor', quota: 'Cota', hull: 'Escudo', timeL: 'Tempo', bank: 'Cristais no banco', shopTitle: 'Setor {n} concluído! Loja de melhorias', launch: 'Próximo setor ▶', shopKeys: 'Teclas 1–5 para comprar · Espaço / Enter para seguir', u_engine: 'Motor', u_beam: 'Raio trator', u_cargo: 'Carga', u_hull: 'Escudo', u_repair: 'Consertar', maxed: 'Máx.', full: 'Cheio', timeUp: 'O tempo acabou antes da cota', broken: 'A nave levou pancadas demais', result: 'Você chegou ao setor {n} e entregou {m} cristais', bonus: 'Bônus de tempo +{n}' },
    ru: { title: 'Шахтёр астероидов', help: ['Стрелки / WASD — полёт · или держи мышь, и корабль летит к ней', 'Луч захвата сам берёт кристаллы, когда ты рядом', 'Тащи их на станцию (слева), чтобы успеть выполнить план', 'Удар о камень стоит сердечка и роняет кристаллы', 'Между секторами покупай улучшения'], helpTouch: ['Держи палец, и корабль летит к нему', 'Луч захвата сам берёт кристаллы, когда ты рядом', 'Тащи их на станцию (слева), чтобы успеть выполнить план', 'Удар о камень стоит сердечка · улучшения между секторами'], sector: 'Сектор', quota: 'План', hull: 'Щит', timeL: 'Время', bank: 'Кристаллы в банке', shopTitle: 'Сектор {n} пройден! Магазин улучшений', launch: 'Следующий сектор ▶', shopKeys: 'Клавиши 1–5 — купить · Пробел / Enter — дальше', u_engine: 'Двигатель', u_beam: 'Луч захвата', u_cargo: 'Трюм', u_hull: 'Щит', u_repair: 'Ремонт', maxed: 'Макс.', full: 'Полон', timeUp: 'Время вышло, план не выполнен', broken: 'Корабль получил слишком много ударов', result: 'Ты дошёл до сектора {n} и сдал {m} кристаллов', bonus: 'Бонус за время +{n}' },
    de: { title: 'Asteroiden-Kumpel', help: ['Pfeile / WASD — fliegen · oder Maus halten, das Schiff fliegt hin', 'Der Traktorstrahl schnappt Kristalle von selbst, wenn du nah bist', 'Zieh sie zur Station (links), um das Soll rechtzeitig zu schaffen', 'Ein Steintreffer kostet ein Herz und lässt die Kristalle fallen', 'Zwischen den Sektoren: Upgrades im Laden kaufen'], helpTouch: ['Finger halten, das Schiff fliegt hin', 'Der Traktorstrahl schnappt Kristalle von selbst, wenn du nah bist', 'Zieh sie zur Station (links), um das Soll rechtzeitig zu schaffen', 'Ein Treffer kostet ein Herz · Upgrades zwischen Sektoren'], sector: 'Sektor', quota: 'Soll', hull: 'Schild', timeL: 'Zeit', bank: 'Kristalle auf der Bank', shopTitle: 'Sektor {n} geschafft! Upgrade-Laden', launch: 'Nächster Sektor ▶', shopKeys: 'Tasten 1–5 zum Kaufen · Leertaste / Enter weiter', u_engine: 'Antrieb', u_beam: 'Traktorstrahl', u_cargo: 'Laderaum', u_hull: 'Schild', u_repair: 'Reparatur', maxed: 'Max', full: 'Voll', timeUp: 'Die Zeit war um, bevor das Soll erfüllt war', broken: 'Das Schiff hat zu viele Treffer abbekommen', result: 'Du hast Sektor {n} erreicht und {m} Kristalle geliefert', bonus: 'Zeitbonus +{n}' },
  };

  GK.register('asteroid-miner', {
    w: W, h: H, bg: '#0b0f2e', accent: '#ffc23c',
    diffs: true,
    touch: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶']],
    text: TX,

    init(g) { g.s = newState(g); },
    idle(g) {
      const S = g.s;
      if (!g.demo) return;
      S.t++;
      for (const r of S.rocks) { r.x = wrap(r.x + r.vx, W, r.r); r.y = wrap(r.y + r.vy, H, r.r); r.rot += r.vr; }
      const sh = S.ship; sh.x = ST.x + 160 + Math.cos(S.t * 0.01) * 80; sh.y = ST.y + Math.sin(S.t * 0.02) * 90; sh.ang = Math.atan2(Math.cos(S.t * 0.02) * 1.8, -Math.sin(S.t * 0.01) * 0.8);
    },

    step(g) {
      const S = g.s, sh = S.ship;
      S.t++;
      if (S.phase === 'shop') {
        for (const h of g.hits) {
          if (h.startsWith('Digit')) buy(g, +h.slice(5) - 1);
          else if (h === 'ArrowLeft' || h === 'KeyA') S.shopSel = (S.shopSel + 4) % 5;
          else if (h === 'ArrowRight' || h === 'KeyD') S.shopSel = (S.shopSel + 1) % 5;
          else if (h === 'ArrowUp' || h === 'KeyW') buy(g, S.shopSel);
          else if (h === 'Space' || h === 'Enter') launch(g);
        }
        g.hud([[g.t('sector'), S.sector], [g.t('bank'), S.bank + ' 💎'], [g.t('score'), S.total]]);
        return;
      }
      if (S.phase === 'done') {   // המכסה התמלאה: רגע של חגיגה ואז חנות
        if (++S.doneT > 80) { S.phase = 'shop'; S.shopSel = 0; g.sfx('coin'); }
      }
      // ----- תנועה -----
      let ax = 0, ay = 0;
      if (S.phase === 'fly' && !S.over) {
        const a = g.axis(); ax = a.x; ay = a.y;
        if (!ax && !ay && S.ptr) { const dx = S.ptr.x - sh.x, dy = S.ptr.y - sh.y, d = Math.hypot(dx, dy); if (d > 14) { ax = dx / d; ay = dy / d; } }
        else if (ax && ay) { ax *= 0.7071; ay *= 0.7071; }
      }
      sh.thrust = { x: ax, y: ay };
      const acc = accOf(S), vm = vmaxOf(S) * (1 - sh.tow.reduce((s, c) => s + (c.big ? 0.12 : 0.05), 0));
      sh.vx += ax * acc; sh.vy += ay * acc;
      const sp = Math.hypot(sh.vx, sh.vy);
      if (sp > vm) { sh.vx *= vm / sp; sh.vy *= vm / sp; }
      if (!ax) sh.vx *= 0.97; if (!ay) sh.vy *= 0.97;
      sh.x += sh.vx; sh.y += sh.vy;
      if (sh.x < SHIP_R) { sh.x = SHIP_R; sh.vx = Math.abs(sh.vx) * 0.5; } if (sh.x > W - SHIP_R) { sh.x = W - SHIP_R; sh.vx = -Math.abs(sh.vx) * 0.5; }
      if (sh.y < SHIP_R) { sh.y = SHIP_R; sh.vy = Math.abs(sh.vy) * 0.5; } if (sh.y > H - SHIP_R) { sh.y = H - SHIP_R; sh.vy = -Math.abs(sh.vy) * 0.5; }
      if (sp > 0.4) { const ta = Math.atan2(sh.vy, sh.vx); let d = ta - sh.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); sh.ang += d * 0.15; }
      if ((ax || ay) && S.t % 3 === 0) g.burst(sh.x - ax * 20, sh.y - ay * 20, { n: 1, color: ['#ffb347', '#ffe27a'], speed: 1.5, life: 14, dir: Math.atan2(-ay, -ax), spread: 0.6, gravity: 0, size: 4 });
      if (sh.inv > 0) sh.inv--;
      // התחנה דוחפת בעדינות החוצה
      const sd = Math.hypot(sh.x - ST.x, sh.y - ST.y);
      if (sd < 34) { sh.x = ST.x + (sh.x - ST.x) / (sd || 1) * 34; sh.y = ST.y + (sh.y - ST.y) / (sd || 1) * 34; }
      // ----- סלעים -----
      for (const r of S.rocks) {
        r.x = wrap(r.x + r.vx, W, r.r); r.y = wrap(r.y + r.vy, H, r.r); r.rot += r.vr;
        // התחנה מגינה על עצמה: סלעים נדחפים ממנה
        const dx = r.x - ST.x, dy = r.y - ST.y, d = Math.hypot(dx, dy);
        if (d < ST.r + r.r + 40) { r.vx += dx / d * 0.08; r.vy += dy / d * 0.08; const s2 = Math.hypot(r.vx, r.vy), mx = 2.2; if (s2 > mx) { r.vx *= mx / s2; r.vy *= mx / s2; } }
        if (S.phase === 'fly' && !S.over && sh.inv <= 0 && Math.hypot(r.x - sh.x, r.y - sh.y) < r.r * 0.85 + SHIP_R) {
          S.hull--; sh.inv = 100;
          const a = Math.atan2(sh.y - r.y, sh.x - r.x);
          sh.vx = Math.cos(a) * 5; sh.vy = Math.sin(a) * 5;
          dropTow(S);
          g.sfx('hit'); g.shake(9); g.flash('#ff6060', 0.2);
          g.burst(sh.x, sh.y, { n: 16, color: ['#ffd84d', '#ffffff', '#ff9f43'], speed: 3.5, life: 26 });
          if (S.hull <= 0) { S.over = 1; S.why = 'broken'; g.burst(sh.x, sh.y, { n: 40, color: ['#ffc23c', '#ffffff', '#9fe8ff'], speed: 5, life: 40 }); g.sfx('boom'); }
        }
      }
      // ----- גבישים וקרן משיכה -----
      const beam = beamOf(S);
      for (const c of S.crys) {
        c.rot += 0.01;
        if (c.tow) continue;
        c.x += c.vx; c.y += c.vy; c.vx *= 0.99; c.vy *= 0.99;
        if (c.x < 230 && c.x > ST.x + ST.r) c.vx += 0.02;   // גבישים לא נסחפים לתוך התחנה בלי הספינה
        c.x = clamp(c.x, 20, W - 20); c.y = clamp(c.y, 20, H - 20);
        if (S.phase === 'fly' && !S.over && sh.tow.length < capOf(S) && Math.hypot(c.x - sh.x, c.y - sh.y) < beam) {
          c.tow = true; sh.tow.push(c); g.sfx('laser', { p: 1.6 });
        }
      }
      let lead = { x: sh.x, y: sh.y };
      for (const c of sh.tow) {
        const dx = c.x - lead.x, dy = c.y - lead.y, d = Math.hypot(dx, dy) || 1;
        const tx = lead.x + dx / d * REST, ty = lead.y + dy / d * REST;
        const k = c === sh.tow[0] && d > REST * 1.5 ? 0.12 : 0.2;
        c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
        lead = c;
      }
      // ----- מסירה בתחנה -----
      if (S.phase === 'fly' && sh.tow.length && Math.hypot(sh.x - ST.x, sh.y - ST.y) < ST.r + 30) {
        for (const c of sh.tow) {
          S.delivered += c.val; S.total += c.val; S.bank += c.val;
          S.puffs.push({ x: c.x, y: c.y, c: c.c, big: c.big, t: 0 });
          g.float(c.x, c.y - 10, '+' + c.val, { color: CRY[c.c][0], size: 22 });
          c.dead = true;
        }
        sh.tow = [];
        g.sfx('coin'); g.sfx('score', { p: 1.2 });
        if (S.delivered >= S.quota) {
          const bonus = Math.floor(S.timeLeft / 60 / 5);
          S.total += bonus; S.bank += bonus;
          S.phase = 'done'; S.doneT = 0; g.sfx('win');
          g.msg(g.t('levelDone') + (bonus ? ' · ' + g.t('bonus', { n: bonus }) : ''), 1500, '#7dffb0');
          g.burst(ST.x, ST.y, { n: 40, color: ['#7dffb0', '#ffd84d', '#9fe8ff', '#ffffff'], speed: 5, life: 45 });
        }
      }
      compact(S.crys, c => !c.dead);
      for (const p of S.puffs) { p.t++; p.x += (ST.x - p.x) * 0.15; p.y += (ST.y - p.y) * 0.15; }
      compact(S.puffs, p => p.t < 25);
      // גבישים חדשים ממשיכים להופיע, וסלע חדש מדי פעם
      if (S.phase === 'fly' && S.crys.length < 7 && S.t % 90 === 0) S.crys.push(newCrystal(S, Math.random));
      // ----- זמן וסוף -----
      if (S.phase === 'fly' && !S.over) {
        S.timeLeft--;
        if (S.timeLeft <= 0) { S.over = 1; S.why = 'timeUp'; g.sfx('lose'); }
        else if (S.timeLeft < 600 && S.timeLeft % 60 === 0) g.sfx('tick', { p: 1.3 });
      }
      if (S.over && ++S.over > 70) { g.end({ score: S.total, text: g.t(S.why) + ' · ' + g.t('result', { n: S.sector, m: S.total }) }); return; }
      g.score = S.total;
      const hearts = '❤'.repeat(Math.max(0, S.hull)) + '♡'.repeat(Math.max(0, hullMax(S) - S.hull));
      g.hud([[g.t('sector'), S.sector], [g.t('quota'), Math.min(S.delivered, S.quota) + '/' + S.quota, S.delivered >= S.quota ? '#7dffb0' : null], [g.t('timeL'), Math.ceil(S.timeLeft / 60), S.timeLeft < 600 ? '#ff8a8a' : null], [g.t('hull'), hearts, '#ff8aa0']]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      if (S.phase === 'shop') {
        if (type !== 'down') return;
        for (let i = 0; i < UPG.length; i++) { const c = CARD(i); if (p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h) { S.shopSel = i; buy(g, i); return; } }
        const L = LAUNCH; if (p.x > L.x && p.x < L.x + L.w && p.y > L.y && p.y < L.y + L.h) launch(g);
        return;
      }
      if (type === 'down' || (type === 'move' && p.down)) S.ptr = { x: p.x, y: p.y };
      else if (type === 'up') S.ptr = null;
    },
    onPause(g) { if (g.s) g.s.ptr = null; },

    draw(g, ctx) {
      const S = g.s, sh = S.ship, t = S.t / 60;
      drawSpace(ctx, S, t);
      drawStation(ctx, t, sh.tow.length > 0 && S.phase === 'fly');
      for (const p of S.puffs) { ctx.globalAlpha = 1 - p.t / 25; drawCrystal(ctx, { x: p.x, y: p.y, c: p.c, big: p.big, rot: 0, ph: 0 }, t); }
      ctx.globalAlpha = 1;
      // טווח הקרן
      if (S.phase === 'fly' && !S.over && sh.tow.length < capOf(S)) {
        ctx.strokeStyle = 'rgba(127,240,255,.18)'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -t * 20;
        ctx.beginPath(); ctx.arc(sh.x, sh.y, beamOf(S), 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      // קרני משיכה
      let lead = sh;
      for (const c of sh.tow) {
        ctx.strokeStyle = 'rgba(127,240,255,.55)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(lead.x, lead.y);
        const mx = (lead.x + c.x) / 2 + Math.sin(t * 12) * 5, my = (lead.y + c.y) / 2 + Math.cos(t * 12) * 5;
        ctx.quadraticCurveTo(mx, my, c.x, c.y); ctx.stroke();
        lead = c;
      }
      for (const c of S.crys) drawCrystal(ctx, c, t);
      for (const r of S.rocks) drawRock(ctx, r);
      if (!(S.over && S.why === 'broken')) drawShip(ctx, sh, t, S);
      // חץ לתחנה כשגוררים
      if (S.phase === 'fly' && sh.tow.length >= capOf(S) && Math.hypot(sh.x - ST.x, sh.y - ST.y) > 200) {
        const a = Math.atan2(ST.y - sh.y, ST.x - sh.x);
        ctx.save(); ctx.translate(sh.x + Math.cos(a) * 42, sh.y + Math.sin(a) * 42); ctx.rotate(a);
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 8); ctx.fillStyle = '#7dffb0';
        ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.fill(); ctx.restore();
      }
      if (S.phase === 'shop') drawShop(g, ctx, S, t);
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / W, w / W); ctx.translate(0, -(H - h * W / w) * 0.5);
      const R = k.seeded(5);
      const S = { stars: [] };
      for (let i = 0; i < 140; i++) S.stars.push({ x: R() * W, y: R() * H, s: R() < 0.15 ? 2 : 1, a: 0.4 + R() * 0.6, tw: R() * TAU });
      drawSpace(ctx, S, 0.3);
      drawStation(ctx, 0.4, true);
      const rocks = [[520, 150, 40], [660, 300, 30], [420, 470, 34], [730, 120, 22], [300, 120, 20]];
      for (const [x, y, r] of rocks) drawRock(ctx, { x, y, r, rot: x * 0.01, shape: rockShape(R, 11), hue: R() });
      const sh = { x: 330, y: 300, ang: Math.PI * 0.95, inv: 0, thrust: { x: -1, y: 0 } };
      const cr = [{ x: 390, y: 290, c: 0, big: false }, { x: 434, y: 268, c: 1, big: true }];
      ctx.strokeStyle = 'rgba(127,240,255,.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(cr[0].x, cr[0].y); ctx.lineTo(cr[1].x, cr[1].y); ctx.stroke();
      for (const c of cr) drawCrystal(ctx, Object.assign({ rot: 0.2, ph: 0 }, c), 0.2);
      drawCrystal(ctx, { x: 590, y: 400, c: 2, big: false, rot: 0, ph: 1 }, 0.2);
      drawCrystal(ctx, { x: 520, y: 260, c: 0, big: true, rot: 0.5, ph: 2 }, 0.2);
      ctx.translate(sh.x, sh.y); ctx.scale(1.8, 1.8); ctx.translate(-sh.x, -sh.y);
      drawShip(ctx, sh, 0.3);
      ctx.restore();
    },
  });
})();
