// ============================================================
//  כיבוי החללית — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חידת "כבה את האורות" (מכניקה ידועה, נחלת הכלל) בלוח הבקרה של חללית:
//  לחיצה על כפתור הופכת אותו ואת השכנים שהסמל שעליו מראה (פלוס, איקס, שורה, טור, טבעת, ריבוע).
//  צריך לכבות את כל הכפתורים כדי שהטייס הקטן יוכל לישון. 40 שלבים מ-3×3 עד 7×7,
//  עם חורים בלוח ובהמשך גם כפתורים בשלושה מצבים (כבוי → תכלת → ורוד → כבוי).
//  כל שלב נבנה מלחיצות אקראיות על לוח כבוי (ולכן תמיד פתיר), והמינימום נמצא באלימינציה של גאוס
//  מעל GF(2) או GF(3) ובדיקת כל הפתרונות האפשריים.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600, LEVELS = 40;
  const U = GK.U;
  // הדפוסים: הזזות שהכפתור משפיע עליהן
  const PAT = [
    [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]],                                  // 0 פלוס
    [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]],                                // 1 איקס
    [[0, 0], [-1, 0], [1, 0]],                                                   // 2 שורה קצרה
    [[0, 0], [0, -1], [0, 1]],                                                   // 3 טור קצר
    [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]],      // 4 טבעת (בלי עצמו)
    [[0, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]], // 5 ריבוע מלא
  ];
  const ON2 = ['#2a3242', '#ffd23f'];
  const ON3 = ['#2a3242', '#3fe0ff', '#ff5fd2'];
  const BTN = [{ id: 'hint', x: W - 76, y: 14, w: 62, h: 62, key: 'H' }, { id: 'restart', x: W - 148, y: 14, w: 62, h: 62, key: 'R' }];

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ----- תוכנית השלבים: גודל, דפוסים אפשריים, מצבים, חורים, כמה לחיצות לערבוב -----
  function planOf(n) {
    if (n <= 5) return { size: 3, pats: [0], mod: 2, holes: 0, k: 2 + (n > 2 ? 1 : 0), news: n === 1 ? 'newPlus' : null };
    if (n <= 10) return { size: 4, pats: n <= 7 ? [0, 0, 1] : [0, 1], mod: 2, holes: 0, k: 3 + Math.floor((n - 6) / 2), news: n === 6 ? 'newX' : null };
    if (n <= 15) return { size: n <= 12 ? 4 : 5, pats: [0, 1, 2, 3], mod: 2, holes: n <= 12 ? 2 : 3, k: 4 + Math.floor((n - 11) / 2), news: n === 11 ? 'newLine' : null };
    if (n <= 20) return { size: 5, pats: [0, 1, 2, 3, 4], mod: 2, holes: n % 2 ? 2 : 0, k: 5 + Math.floor((n - 16) / 2), news: n === 16 ? 'newRing' : null };
    if (n <= 25) return { size: n <= 22 ? 4 : 5, pats: [0, 0, 1], mod: 3, holes: n <= 22 ? 0 : 2, k: 3 + Math.floor((n - 21) / 2), news: n === 21 ? 'new3' : null };
    if (n <= 30) return { size: 6, pats: [0, 1, 2, 3, 4, 5], mod: 2, holes: 4, k: 6 + Math.floor((n - 26) / 2), news: n === 26 ? 'newSquare' : null };
    if (n <= 35) return { size: n <= 32 ? 5 : 6, pats: [0, 1, 2, 3], mod: 3, holes: 3, k: 5 + Math.floor((n - 31) / 2), news: null };
    return { size: 7, pats: [0, 1, 2, 3, 4, 5], mod: n % 2 ? 3 : 2, holes: 5, k: 7 + Math.floor((n - 36) / 2), news: null };
  }

  // ----- אלגברה מעל GF(p): הלחיצות שמכבות הכול, עם כמה שפחות לחיצות -----
  function affects(B, v) {   // אילו תאים משתנים בלחיצה על v
    const out = [], x = v % B.size, y = (v / B.size) | 0;
    for (const [dx, dy] of PAT[B.pat[v]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= B.size || ny >= B.size) continue;
      const c = ny * B.size + nx;
      if (B.hole[c]) continue;
      out.push(c);
    }
    return out;
  }
  function solveMin(B, state) {
    const p = B.mod, cells = B.cells, N = cells.length, idx = new Map(cells.map((c, i) => [c, i]));
    // שורה לכל תא: סכום הלחיצות שמשפיעות עליו + המצב שלו = 0
    const M = [];
    for (let r = 0; r < N; r++) M.push(new Int8Array(N + 1));
    cells.forEach((v, j) => { for (const c of B.aff[v]) M[idx.get(c)][j] = (M[idx.get(c)][j] + 1) % p; });
    for (let r = 0; r < N; r++) M[r][N] = (p - state[cells[r]] % p) % p;
    const inv = p === 2 ? [0, 1] : [0, 1, 2];
    const pivCol = [];
    let row = 0;
    for (let col = 0; col < N && row < N; col++) {
      let sel = -1;
      for (let r = row; r < N; r++) if (M[r][col]) { sel = r; break; }
      if (sel < 0) continue;
      [M[row], M[sel]] = [M[sel], M[row]];
      const f = inv[M[row][col]];
      for (let k = col; k <= N; k++) M[row][k] = (M[row][k] * f) % p;
      for (let r = 0; r < N; r++) {
        if (r === row || !M[r][col]) continue;
        const m = M[r][col];
        for (let k = col; k <= N; k++) M[r][k] = ((M[r][k] - m * M[row][k]) % p + p) % p;
      }
      pivCol.push(col); row++;
    }
    for (let r = row; r < N; r++) if (M[r][N]) return null;   // אין פתרון
    const isPiv = new Uint8Array(N);
    pivCol.forEach(c => { isPiv[c] = 1; });
    const free = [];
    for (let c = 0; c < N; c++) if (!isPiv[c]) free.push(c);
    let best = null, bestCost = 1e9;
    const lim = p === 2 ? 10 : 6, combos = Math.pow(p, Math.min(free.length, lim));
    const x = new Int8Array(N);
    for (let m = 0; m < combos; m++) {
      let t = m;
      x.fill(0);
      for (let f = 0; f < free.length && f < lim; f++) { x[free[f]] = t % p; t = Math.floor(t / p); }
      for (let r = 0; r < pivCol.length; r++) {
        let v = M[r][N];
        for (const fc of free) if (M[r][fc]) v = ((v - M[r][fc] * x[fc]) % p + p) % p;
        x[pivCol[r]] = v;
      }
      let cost = 0;
      for (let i = 0; i < N; i++) cost += x[i];
      if (cost < bestCost) { bestCost = cost; best = Int8Array.from(x); }
    }
    const press = new Map();
    cells.forEach((v, i) => { if (best[i]) press.set(v, best[i]); });
    return { cost: bestCost, press };
  }

  // ----- בניית שלב -----
  const cache = {};
  function buildLevel(n) {
    if (cache[n]) return cache[n];
    const P = planOf(n), size = P.size, N = size * size;
    for (let a = 0; a < 400; a++) {
      const R = rng(n * 104729 + a * 7 + 3);
      const hole = new Uint8Array(N);
      let h = 0, guard = 0;
      while (h < P.holes && guard++ < 100) {
        const c = Math.floor(R() * N), x = c % size, y = (c / size) | 0;
        if (hole[c] || (x > 0 && x < size - 1 && y > 0 && y < size - 1 && R() < 0.6)) continue;   // חורים בעיקר בשוליים
        hole[c] = 1; h++;
        if (P.holes >= 2 && h < P.holes && R() < 0.5) { const m = (size - 1 - y) * size + (size - 1 - x); if (!hole[m]) { hole[m] = 1; h++; } }
      }
      const cells = [];
      for (let c = 0; c < N; c++) if (!hole[c]) cells.push(c);
      const pat = new Uint8Array(N);
      for (const c of cells) pat[c] = P.pats[Math.floor(R() * P.pats.length)];
      if (P.pats.length > 1 && new Set(cells.map(c => pat[c])).size < Math.min(3, new Set(P.pats).size)) continue;
      const B = { size, hole, pat, mod: P.mod, cells, aff: [] };
      for (let c = 0; c < N; c++) B.aff.push(hole[c] ? [] : affects(B, c));
      // מערבבים: לוחצים על K כפתורים שונים בלוח כבוי
      const state = new Uint8Array(N), picks = cells.slice();
      for (let i = picks.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [picks[i], picks[j]] = [picks[j], picks[i]]; }
      for (let i = 0; i < Math.min(P.k, picks.length); i++) {
        const times = P.mod === 3 ? 1 + Math.floor(R() * 2) : 1;
        for (let t = 0; t < times; t++) for (const c of B.aff[picks[i]]) state[c] = (state[c] + 1) % P.mod;
      }
      let lit = 0;
      for (const c of cells) if (state[c]) lit++;
      if (lit < Math.max(2, cells.length * 0.2)) continue;
      const sol = solveMin(B, state);
      if (!sol || sol.cost < Math.max(2, P.k - 1)) continue;
      return (cache[n] = Object.assign(B, { start: state, min: sol.cost, news: P.news }));
    }
    return null;
  }

  // ----- מצב משחק -----
  function makeState(g, B) {
    const size = B.size, N = size * size;
    const S = {
      B, size, N, st: Uint8Array.from(B.start), moves: 0, hints: 0, min: B.min,
      glow: new Float32Array(N), squish: new Float32Array(N), ripple: new Float32Array(N),
      cur: B.cells[Math.floor(B.cells.length / 2)], kbd: false, hover: -1, hint: -1, hintT: 0,
      won: false, winT: 0, t: 0, botT: 0, hoverBtn: null, press: null, pressT: 0, sleep: 0, intro: 0,
    };
    for (let c = 0; c < N; c++) S.glow[c] = S.st[c];
    const cs = Math.floor(Math.min(86, 500 / size));
    S.cs = cs; S.bw = cs * size;
    S.bx = Math.round(290 - S.bw / 2); S.by = Math.round(310 - S.bw / 2);
    return S;
  }
  const cellAt = (S, x, y) => {
    const cx = Math.floor((x - S.bx) / S.cs), cy = Math.floor((y - S.by) / S.cs);
    if (cx < 0 || cy < 0 || cx >= S.size || cy >= S.size) return -1;
    const c = cy * S.size + cx;
    return S.B.hole[c] ? -1 : c;
  };
  const btnAt = (x, y) => BTN.find(b => x >= b.x - 5 && x <= b.x + b.w + 5 && y >= b.y - 5 && y <= b.y + b.h + 5) || null;
  const litCount = S => { let n = 0; for (const c of S.B.cells) if (S.st[c]) n++; return n; };

  // ----- פעולות -----
  function pressCell(g, c) {
    const S = g.s;
    if (S.won || c < 0 || S.B.hole[c]) return;
    S.cur = c;
    const aff = S.B.aff[c];
    for (const a of aff) { S.st[a] = (S.st[a] + 1) % S.B.mod; S.ripple[a] = 1; }
    S.squish[c] = 1;
    S.moves++;
    if (S.hint === c) S.hint = -1;
    const lit = litCount(S);
    g.tone({ f: 330 + lit * 18, f2: 260 + lit * 14, dur: 0.08, type: 'square', vol: 0.06 });
    const x = S.bx + (c % S.size + 0.5) * S.cs, y = S.by + (((c / S.size) | 0) + 0.5) * S.cs;
    g.burst(x, y, { n: 6, color: ['#9fe8ff', '#ffffff'], speed: 2, life: 14, gravity: 0 });
    hud(g);
    if (lit === 0) win(g);
  }
  function win(g) {
    const S = g.s;
    S.won = true; S.winT = 0;
    let stars = S.moves <= S.min ? 3 : S.moves <= S.min + Math.max(2, Math.ceil(S.min * 0.5)) ? 2 : 1;
    if (S.hints > 0) stars = Math.min(stars, 2);
    if (!g.demo) g.completeLevel(stars, { text: g.t('result', { n: S.moves, m: S.min }), delay: 1500 });
  }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    const sol = solveMin(S.B, S.st);
    if (!sol || !sol.press.size) return;
    let best = -1;
    for (const c of sol.press.keys()) if (best < 0 || c < best) best = c;
    S.hint = best; S.hintT = 0; S.hints++;
    g.sfx('power');
    g.msg(g.t('left', { n: sol.cost }), 1400);
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); }
    else hint(g);
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('moves'), S.moves], [g.t('goal'), S.min]]);
  }

  function stepWorld(g, S) {
    S.t++;
    if (S.intro < 90) S.intro++;
    if (S.pressT > 0) S.pressT--;
    for (let c = 0; c < S.N; c++) {
      S.glow[c] += (S.st[c] - S.glow[c]) * 0.25;
      if (S.squish[c] > 0) S.squish[c] = Math.max(0, S.squish[c] - 0.08);
      if (S.ripple[c] > 0) S.ripple[c] = Math.max(0, S.ripple[c] - 0.05);
    }
    if (S.hint >= 0) S.hintT++;
    const lit = litCount(S), frac = 1 - lit / S.B.cells.length;
    S.sleep += ((S.won ? 1 : frac * 0.7) - S.sleep) * 0.05;
    if (S.won) {
      S.winT++;
      if (S.winT === 12) { g.sfx('win'); }
      if (S.winT % 20 === 5 && S.winT < 100) g.burst(U.rnd(40, 560), U.rnd(60, 220), { n: 14, color: ['#ffffff', '#fff3a0', '#9fe8ff'], speed: 2.5, life: 50, gravity: 0, size: 3 });
    }
  }

  // ----- בוט: לוחץ על הכפתורים של הפתרון הקצר ביותר -----
  function botStep(g) {
    const S = g.s;
    if (!S || S.won || ++S.botT < (g.demo ? 40 : 12)) return;
    S.botT = 0;
    const sol = solveMin(S.B, S.st);
    if (!sol || !sol.press.size) return;
    let c = -1;
    for (const k of sol.press.keys()) if (c < 0 || k < c) c = k;
    pressCell(g, c);
  }

  // ----- ציור -----
  const starsBg = [];
  (function () { const R = rng(77); for (let i = 0; i < 90; i++) starsBg.push({ x: R(), y: R(), r: 0.5 + R() * 1.6, p: R() * 6 }); })();
  function drawBackdrop(ctx, w, h, t, sleep, win) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1b2440'); gr.addColorStop(1, '#0d1222');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // חלון עגול עם כוכבים
    const wx = win ? win[0] : w * 0.84, wy = win ? win[1] : h * 0.36, wr = win ? win[2] : Math.min(w, h) * 0.2;
    ctx.save();
    U.circle(ctx, wx, wy, wr); ctx.clip();
    const sg = ctx.createRadialGradient(wx - wr * 0.3, wy - wr * 0.3, 4, wx, wy, wr);
    sg.addColorStop(0, '#1f2a5a'); sg.addColorStop(1, '#070a1a');
    ctx.fillStyle = sg; ctx.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
    for (const s of starsBg) {
      const a = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.02 + s.p)) * (0.4 + sleep * 0.6);
      ctx.globalAlpha = a; ctx.fillStyle = '#ffffff';
      U.circle(ctx, wx - wr + s.x * wr * 2, wy - wr + s.y * wr * 2, s.r); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // כוכב לכת
    U.circle(ctx, wx + wr * 0.35, wy + wr * 0.4, wr * 0.32); ctx.fillStyle = '#ff9f6b'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,200,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(wx + wr * 0.35, wy + wr * 0.4, wr * 0.52, wr * 0.12, -0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    U.circle(ctx, wx, wy, wr); ctx.strokeStyle = '#8a97b8'; ctx.lineWidth = 12; ctx.stroke();
    U.circle(ctx, wx, wy, wr + 6); ctx.strokeStyle = '#4b5675'; ctx.lineWidth = 3; ctx.stroke();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; U.circle(ctx, wx + Math.cos(a) * wr, wy + Math.sin(a) * wr, 3.5); ctx.fillStyle = '#c9d2e8'; ctx.fill(); }
    // פסי מתכת
    ctx.fillStyle = 'rgba(255,255,255,.04)';
    for (let y = 0; y < h; y += 46) ctx.fillRect(0, y, w, 2);
  }
  function drawPanel(ctx, S) {
    const p = 18, x = S.bx - p, y = S.by - p, s = S.bw + p * 2;
    U.rr(ctx, x, y + 8, s, s, 22); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    const gr = ctx.createLinearGradient(0, y, 0, y + s);
    gr.addColorStop(0, '#5a6584'); gr.addColorStop(1, '#353d55');
    U.rr(ctx, x, y, s, s, 22); ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#8f9bbb'; ctx.lineWidth = 2.5; ctx.stroke();
    U.rr(ctx, S.bx - 5, S.by - 5, S.bw + 10, S.bw + 10, 12); ctx.fillStyle = '#1a2033'; ctx.fill();
    for (const [sx, sy] of [[x + 10, y + 10], [x + s - 10, y + 10], [x + 10, y + s - 10], [x + s - 10, y + s - 10]]) {
      U.circle(ctx, sx, sy, 4.5); ctx.fillStyle = '#b8c2dc'; ctx.fill();
      ctx.strokeStyle = '#59627e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx - 3, sy); ctx.lineTo(sx + 3, sy); ctx.stroke();
    }
  }
  function drawCell(g, ctx, S, c, opt) {
    const B = S.B, size = S.size, cs = S.cs;
    const gx = c % size, gy = (c / size) | 0, x = S.bx + gx * cs, y = S.by + gy * cs;
    const pad = Math.max(3, cs * 0.07), bs = cs - pad * 2;
    let sc = 1 - S.squish[c] * 0.12;
    if (S.intro < 90 && !opt) { const u = U.clamp((S.intro - (gx + gy) * 3) / 18, 0, 1); sc *= u <= 0 ? 0 : U.ease.back(u); }
    if (sc <= 0.01) return;
    const cx = x + cs / 2, cy = y + cs / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
    const st = S.st[c];
    const mod = B.mod, col = mod === 3 ? ON3[st] : ON2[st];
    // הילה של אור
    if (st) {
      ctx.save();
      const hg = ctx.createRadialGradient(0, 0, bs * 0.2, 0, 0, bs * 0.95);
      hg.addColorStop(0, U.shade(col, 0.2) + 'aa'); hg.addColorStop(1, col + '00');
      ctx.fillStyle = hg; ctx.fillRect(-bs, -bs, bs * 2, bs * 2);
      ctx.restore();
    }
    U.rr(ctx, -bs / 2, -bs / 2 + 4, bs, bs, bs * 0.22); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
    const bg = ctx.createLinearGradient(0, -bs / 2, 0, bs / 2);
    if (st) { bg.addColorStop(0, U.shade(col, 0.55)); bg.addColorStop(0.5, col); bg.addColorStop(1, U.shade(col, -0.25)); }
    else { bg.addColorStop(0, '#465069'); bg.addColorStop(1, '#262d40'); }
    U.rr(ctx, -bs / 2, -bs / 2, bs, bs, bs * 0.22); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = st ? U.shade(col, -0.35) : '#151a28'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,' + (st ? 0.45 : 0.12) + ')'; U.rr(ctx, -bs * 0.36, -bs * 0.4, bs * 0.72, bs * 0.16, bs * 0.08); ctx.fill();
    if (S.ripple[c] > 0) { ctx.strokeStyle = 'rgba(255,255,255,' + (S.ripple[c] * 0.8).toFixed(2) + ')'; ctx.lineWidth = 3; U.rr(ctx, -bs / 2 - (1 - S.ripple[c]) * 8, -bs / 2 - (1 - S.ripple[c]) * 8, bs + (1 - S.ripple[c]) * 16, bs + (1 - S.ripple[c]) * 16, bs * 0.25); ctx.stroke(); }
    // סמל הדפוס: רשת 3×3 של נקודות
    const pat = PAT[B.pat[c]], d = bs * 0.17;
    for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) {
      const on = pat.some(([px, py]) => px === xx && py === yy);
      U.circle(ctx, xx * d, yy * d + bs * 0.06, on ? bs * 0.055 : bs * 0.03);
      ctx.fillStyle = on ? (st ? 'rgba(40,25,0,.75)' : 'rgba(200,220,255,.8)') : (st ? 'rgba(40,25,0,.2)' : 'rgba(200,220,255,.15)');
      ctx.fill();
    }
    ctx.restore();
  }
  function drawBoard(g, ctx, S, opt) {
    drawPanel(ctx, S);
    for (const c of S.B.cells) drawCell(g, ctx, S, c, opt);
    // חורים: ברגים מכוסים
    for (let c = 0; c < S.N; c++) {
      if (!S.B.hole[c]) continue;
      const x = S.bx + (c % S.size + 0.5) * S.cs, y = S.by + (((c / S.size) | 0) + 0.5) * S.cs;
      U.circle(ctx, x, y, S.cs * 0.12); ctx.fillStyle = '#2d354b'; ctx.fill();
    }
    if (opt) return;
    const sel = S.kbd ? S.cur : S.hover;
    if (sel >= 0 && !S.won) {
      const x = S.bx + (sel % S.size) * S.cs, y = S.by + ((sel / S.size) | 0) * S.cs;
      ctx.save(); U.rr(ctx, x + 2, y + 2, S.cs - 4, S.cs - 4, S.cs * 0.22);
      ctx.strokeStyle = S.kbd ? '#ffffff' : 'rgba(255,255,255,.5)'; ctx.lineWidth = S.kbd ? 4 : 3;
      if (S.kbd) { ctx.shadowColor = '#9fe8ff'; ctx.shadowBlur = 12; ctx.globalAlpha = 0.7 + Math.sin(S.t * 0.15) * 0.3; }
      ctx.stroke(); ctx.restore();
      // תצוגה מקדימה: אילו כפתורים יתהפכו
      for (const a of S.B.aff[sel]) {
        const ax = S.bx + (a % S.size + 0.5) * S.cs, ay = S.by + (((a / S.size) | 0) + 0.5) * S.cs;
        U.circle(ctx, ax, ay - S.cs * 0.32, 3.5); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
      }
    }
    if (S.hint >= 0 && !S.won) {
      const c = S.hint, x = S.bx + (c % S.size + 0.5) * S.cs, y = S.by + (((c / S.size) | 0) + 0.5) * S.cs;
      const r = S.cs * (0.55 + Math.sin(S.hintT * 0.15) * 0.06);
      ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 16;
      U.circle(ctx, x, y, r); ctx.stroke(); ctx.restore();
    }
  }
  function drawPilot(g, ctx, x, y, s, sleep, t, won) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // כיסא
    U.rr(ctx, -52, -40, 104, 120, 30); ctx.fillStyle = '#4b5675'; ctx.fill();
    U.rr(ctx, -44, -30, 88, 100, 24); ctx.fillStyle = '#6b7799'; ctx.fill();
    const nod = sleep > 0.85 ? Math.sin(t * 0.04) * 3 + 6 : sleep * 4;
    ctx.translate(0, nod);
    // גוף
    U.rr(ctx, -30, 20, 60, 56, 22); ctx.fillStyle = '#ff8a3d'; ctx.fill();
    // ראש
    const hg = ctx.createRadialGradient(-10, -14, 4, 0, 0, 44);
    hg.addColorStop(0, '#b6f5a8'); hg.addColorStop(1, '#5fcf6f');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0, -4, 40, 34, 0, 0, Math.PI * 2); ctx.fill();
    // אנטנות
    ctx.strokeStyle = '#5fcf6f'; ctx.lineWidth = 4;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 14, -34); ctx.quadraticCurveTo(sx * 22, -54, sx * 28, -58); ctx.stroke(); U.circle(ctx, sx * 28, -58, 6); ctx.fillStyle = sleep > 0.85 ? '#7a88aa' : '#ffd23f'; ctx.fill(); }
    // עיניים: ככל שהלוח כבוי יותר — עפעפיים נסגרים
    const lid = U.clamp(sleep, 0, 1);
    for (const sx of [-15, 15]) {
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(sx, -6, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b2440'; U.circle(ctx, sx + 1, -4, 5.5); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.ellipse(sx, -6, 11.5, 12.5, 0, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#4fbf60'; ctx.fillRect(sx - 13, -20, 26, 27 * lid); ctx.restore();
      if (lid > 0.85) { ctx.strokeStyle = '#2f7f3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sx, -2, 7, 0.2, Math.PI - 0.2); ctx.stroke(); }
    }
    ctx.strokeStyle = '#2f7f3a'; ctx.lineWidth = 3; ctx.beginPath();
    if (lid > 0.85) ctx.ellipse(0, 16, 4, 3 + Math.sin(t * 0.08), 0, 0, Math.PI * 2); else ctx.arc(0, 12, 8, 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.restore();
    if (won || sleep > 0.9) {
      for (let k = 0; k < 3; k++) {
        const ph = ((t * 0.012 + k / 3) % 1);
        g.text(ctx, 'Z', x + 40 * s + ph * 40, y - 60 * s - ph * 70, { size: 18 + k * 6, weight: 900, color: '#bfe9ff', alpha: 1 - ph, dir: 'ltr' });
      }
    }
  }
  function drawIcon(ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.14;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.2, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.2); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else {
      U.circle(ctx, 0, -s * 0.08, s * 0.26); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.12, s * 0.24, s * 0.11);
      U.rr(ctx, -s * 0.1, s * 0.26, s * 0.2, s * 0.07, s * 0.03); ctx.fill();
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 3 : 0;
    U.rr(ctx, b.x, b.y + 5, b.w, b.h, 18); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
    U.rr(ctx, b.x, b.y + dy, b.w, b.h, 18);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#7b88ad' : '#5d698c'); gr.addColorStop(1, hot ? '#4d5878' : '#3b4462');
    ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = '#9fe8ff'; ctx.lineWidth = 2.5; ctx.stroke();
    drawIcon(ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 5), b.w * 0.62, '#dff6ff');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 10 + dy, { size: 12, weight: 800, color: '#9fe8ff' });
  }
  function drawMeter(g, ctx, S) {
    const lit = litCount(S), tot = S.B.cells.length, x = 600, y = 96, w = 180;
    U.rr(ctx, x, y, w, 26, 13); ctx.fillStyle = '#1a2033'; ctx.fill(); ctx.strokeStyle = '#5a6584'; ctx.lineWidth = 2; ctx.stroke();
    const f = lit / tot;
    if (f > 0) { U.rr(ctx, x + 3, y + 3, (w - 6) * f, 20, 10); ctx.fillStyle = S.B.mod === 3 ? '#3fe0ff' : '#ffd23f'; ctx.fill(); }
    g.text(ctx, g.t('lit', { n: lit }), x + w / 2, y + 13, { size: 14, weight: 800, color: '#ffffff', stroke: 'rgba(0,0,0,.5)', strokeW: 3 });
  }

  const T = {
    he: { title: 'כיבוי החללית', help: ['הטייס רוצה לישון — כבה את כל הכפתורים הדולקים!', 'לחיצה על כפתור הופכת אותו ואת השכנים שהנקודות שעליו מראות', 'בהמשך: כפתורים בשלושה צבעים — כל לחיצה מקדמת: כבוי ← תכלת ← ורוד ← כבוי', 'מקלדת: חצים ורווח. H — רמז, R — מההתחלה'], helpTouch: ['הטייס רוצה לישון — כבה את כל הכפתורים הדולקים!', 'הקשה על כפתור הופכת אותו ואת השכנים שהנקודות שעליו מראות', 'בהמשך: כפתורים בשלושה צבעים — כל הקשה מקדמת צבע', 'כמה שפחות לחיצות = יותר כוכבים'], goal: 'מינימום', result: 'לחיצות: {n} · המינימום: {m}', lit: 'דולקים: {n}', left: 'אפשר לסיים ב-{n} לחיצות', newPlus: 'הנקודות על הכפתור מראות מה ייהפך', newX: 'חדש: כפתור איקס — הופך את האלכסונים!', newLine: 'חדש: כפתורי שורה וטור, וחורים בלוח', newRing: 'חדש: כפתור טבעת — לא הופך את עצמו!', new3: 'חדש: שלושה מצבים — כבוי ← תכלת ← ורוד ← כבוי', newSquare: 'חדש: כפתור ריבוע — הופך את כל השכנים' },
    en: { title: 'Power Down', help: ['The pilot wants to sleep — switch off every lit button!', 'Pressing a button flips it and the neighbours its dots show', 'Later: three-colour buttons — each press steps: off → cyan → pink → off', 'Keys: arrows and Space. H — hint, R — restart'], helpTouch: ['The pilot wants to sleep — switch off every lit button!', 'Tapping a button flips it and the neighbours its dots show', 'Later: three-colour buttons — each tap steps the colour', 'Fewer presses = more stars'], goal: 'Minimum', result: 'Presses: {n} · Minimum: {m}', lit: 'Lit: {n}', left: 'You can finish in {n} presses', newPlus: 'The dots on a button show what it flips', newX: 'New: X buttons flip the diagonals!', newLine: 'New: row and column buttons, and holes in the panel', newRing: "New: ring buttons don't flip themselves!", new3: 'New: three states — off → cyan → pink → off', newSquare: 'New: square buttons flip every neighbour' },
    ar: { title: 'إطفاء المركبة', help: ['الطيار يريد أن ينام — أطفئ كل الأزرار المضيئة!', 'الضغط على زر يقلبه ويقلب الجيران الذين تُظهرهم نقاطه', 'لاحقاً: أزرار بثلاثة ألوان — كل ضغطة: مطفأ ← سماوي ← وردي ← مطفأ', 'المفاتيح: الأسهم والمسافة. H تلميح، R من جديد'], helpTouch: ['الطيار يريد أن ينام — أطفئ كل الأزرار المضيئة!', 'لمس الزر يقلبه ويقلب الجيران الذين تُظهرهم نقاطه', 'لاحقاً: أزرار بثلاثة ألوان — كل لمسة تغيّر اللون', 'ضغطات أقل = نجوم أكثر'], goal: 'الأدنى', result: 'الضغطات: {n} · الحد الأدنى: {m}', lit: 'مضيئة: {n}', left: 'يمكنك الإنهاء في {n} ضغطات', newPlus: 'النقاط على الزر تُظهر ما يقلبه', newX: 'جديد: زر إكس يقلب الأقطار!', newLine: 'جديد: أزرار صف وعمود، وثقوب في اللوحة', newRing: 'جديد: زر الحلقة لا يقلب نفسه!', new3: 'جديد: ثلاث حالات — مطفأ ← سماوي ← وردي ← مطفأ', newSquare: 'جديد: زر المربع يقلب كل الجيران' },
    es: { title: 'Apagado Total', help: ['El piloto quiere dormir: ¡apaga todos los botones encendidos!', 'Pulsar un botón lo invierte a él y a los vecinos que muestran sus puntos', 'Después: botones de tres colores; cada pulsación: apagado → celeste → rosa → apagado', 'Teclas: flechas y Espacio. H pista, R reiniciar'], helpTouch: ['El piloto quiere dormir: ¡apaga todos los botones encendidos!', 'Tocar un botón lo invierte a él y a los vecinos que muestran sus puntos', 'Después: botones de tres colores; cada toque cambia el color', 'Menos pulsaciones = más estrellas'], goal: 'Mínimo', result: 'Pulsaciones: {n} · Mínimo: {m}', lit: 'Encendidos: {n}', left: 'Puedes terminar en {n} pulsaciones', newPlus: 'Los puntos del botón muestran qué invierte', newX: 'Nuevo: ¡el botón X invierte las diagonales!', newLine: 'Nuevo: botones de fila y columna, y huecos en el panel', newRing: 'Nuevo: ¡el botón anillo no se invierte a sí mismo!', new3: 'Nuevo: tres estados: apagado → celeste → rosa → apagado', newSquare: 'Nuevo: el botón cuadrado invierte todos los vecinos' },
    fr: { title: 'Extinction', help: ['Le pilote veut dormir : éteins tous les boutons allumés !', 'Appuyer sur un bouton l’inverse, lui et les voisins que montrent ses points', 'Ensuite : boutons à trois couleurs ; chaque appui : éteint → cyan → rose → éteint', 'Clavier : flèches et Espace. H indice, R recommencer'], helpTouch: ['Le pilote veut dormir : éteins tous les boutons allumés !', 'Toucher un bouton l’inverse, lui et les voisins que montrent ses points', 'Ensuite : boutons à trois couleurs ; chaque appui change la couleur', 'Moins d’appuis = plus d’étoiles'], goal: 'Minimum', result: 'Appuis : {n} · Minimum : {m}', lit: 'Allumés : {n}', left: 'Tu peux finir en {n} appuis', newPlus: 'Les points d’un bouton montrent ce qu’il inverse', newX: 'Nouveau : le bouton X inverse les diagonales !', newLine: 'Nouveau : boutons ligne et colonne, et des trous', newRing: 'Nouveau : le bouton anneau ne s’inverse pas lui-même !', new3: 'Nouveau : trois états — éteint → cyan → rose → éteint', newSquare: 'Nouveau : le bouton carré inverse tous ses voisins' },
    pt: { title: 'Desligar a Nave', help: ['O piloto quer dormir — apague todos os botões acesos!', 'Apertar um botão inverte ele e os vizinhos que seus pontos mostram', 'Depois: botões de três cores — cada toque: apagado → ciano → rosa → apagado', 'Teclas: setas e Espaço. H dica, R recomeçar'], helpTouch: ['O piloto quer dormir — apague todos os botões acesos!', 'Tocar um botão inverte ele e os vizinhos que seus pontos mostram', 'Depois: botões de três cores — cada toque muda a cor', 'Menos toques = mais estrelas'], goal: 'Mínimo', result: 'Toques: {n} · Mínimo: {m}', lit: 'Acesos: {n}', left: 'Dá para terminar em {n} toques', newPlus: 'Os pontos no botão mostram o que ele inverte', newX: 'Novo: o botão X inverte as diagonais!', newLine: 'Novo: botões de linha e coluna, e buracos no painel', newRing: 'Novo: o botão anel não inverte a si mesmo!', new3: 'Novo: três estados — apagado → ciano → rosa → apagado', newSquare: 'Novo: o botão quadrado inverte todos os vizinhos' },
    ru: { title: 'Выключи корабль', help: ['Пилот хочет спать — выключи все горящие кнопки!', 'Нажатие переключает кнопку и соседей, которых показывают её точки', 'Дальше: кнопки трёх цветов — каждое нажатие: выкл → голубой → розовый → выкл', 'Клавиши: стрелки и пробел. H — подсказка, R — заново'], helpTouch: ['Пилот хочет спать — выключи все горящие кнопки!', 'Нажатие переключает кнопку и соседей, которых показывают её точки', 'Дальше: кнопки трёх цветов — каждое нажатие меняет цвет', 'Меньше нажатий — больше звёзд'], goal: 'Минимум', result: 'Нажатий: {n} · Минимум: {m}', lit: 'Горит: {n}', left: 'Можно закончить за {n} нажатий', newPlus: 'Точки на кнопке показывают, что она переключит', newX: 'Новое: кнопка-крестик переключает диагонали!', newLine: 'Новое: кнопки строки и столбца, и дыры в панели', newRing: 'Новое: кнопка-кольцо не переключает саму себя!', new3: 'Новое: три состояния — выкл → голубой → розовый → выкл', newSquare: 'Новое: кнопка-квадрат переключает всех соседей' },
    de: { title: 'Licht aus im Raumschiff', help: ['Der Pilot will schlafen — schalte alle leuchtenden Knöpfe aus!', 'Ein Druck schaltet den Knopf und die Nachbarn um, die seine Punkte zeigen', 'Später: dreifarbige Knöpfe — jeder Druck: aus → türkis → pink → aus', 'Tasten: Pfeile und Leertaste. H Tipp, R neu'], helpTouch: ['Der Pilot will schlafen — schalte alle leuchtenden Knöpfe aus!', 'Ein Tipp schaltet den Knopf und die Nachbarn um, die seine Punkte zeigen', 'Später: dreifarbige Knöpfe — jeder Tipp wechselt die Farbe', 'Weniger Drücke = mehr Sterne'], goal: 'Minimum', result: 'Drücke: {n} · Minimum: {m}', lit: 'An: {n}', left: 'Du schaffst es in {n} Drücken', newPlus: 'Die Punkte auf dem Knopf zeigen, was er umschaltet', newX: 'Neu: X-Knöpfe schalten die Diagonalen!', newLine: 'Neu: Reihen- und Spaltenknöpfe und Löcher im Pult', newRing: 'Neu: Ringknöpfe schalten sich selbst nicht um!', new3: 'Neu: drei Zustände — aus → türkis → pink → aus', newSquare: 'Neu: Quadratknöpfe schalten alle Nachbarn um' },
  };

  const KEYMOVE = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowRight: [1, 0], KeyD: [1, 0], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0] };
  let demoB = null;

  GK.register('lights-out', {
    w: W, h: H, bg: '#141a2e', accent: '#ffd23f',
    levels: LEVELS,
    text: T,

    init(g) {
      if (g.demo) {
        if (!demoB) demoB = buildLevel(17);
        g.s = makeState(g, demoB);
        return;
      }
      const B = buildLevel(g.level);
      g.s = makeState(g, B);
      hud(g);
      if (B.news) g.after(0.9, () => g.msg(g.t(B.news), 2600, '#bfe9ff'));
    },
    step(g) { stepWorld(g, g.s); hud(g); },
    idle(g) {
      const S = g.s;
      if (!S) return;
      stepWorld(g, S);
      if (g.state === 'menu') { botStep(g); if (S.won && S.winT > 150) g.s = makeState(g, demoB); }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won) return;
      const mv = KEYMOVE[c];
      if (mv) {
        if (!S.kbd) { S.kbd = true; return; }
        let x = S.cur % S.size, y = (S.cur / S.size) | 0;
        for (let k = 0; k < S.size; k++) {
          x += mv[0]; y += mv[1];
          if (x < 0 || y < 0 || x >= S.size || y >= S.size) break;
          if (!S.B.hole[y * S.size + x]) { S.cur = y * S.size + x; g.sfx('tick'); break; }
        }
        return;
      }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { if (!S.kbd) { S.kbd = true; return; } pressCell(g, S.cur); }
      else if (c === 'KeyR') press(g, BTN[1]);
      else if (c === 'KeyH') press(g, BTN[0]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        S.hover = p.kind === 'touch' ? -1 : cellAt(S, p.x, p.y);
        const b = btnAt(p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (p.kind === 'mouse') S.kbd = false;
        return;
      }
      if (type !== 'down') return;
      const b = btnAt(p.x, p.y);
      if (b) { press(g, b); return; }
      pressCell(g, cellAt(S, p.x, p.y));
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawBackdrop(ctx, W, H, S.t, S.sleep, [690, 250, 96]);
      drawBoard(g, ctx, S);
      drawPilot(g, ctx, 690, 478, 0.95, S.sleep, S.t, S.won);
      if (g.demo) return;
      drawMeter(g, ctx, S);
      for (const b of BTN) drawButton(g, ctx, S, b);
    },

    cover(ctx, w, h, k) {
      const B = { size: 5, hole: new Uint8Array(25), pat: Uint8Array.from([0, 1, 0, 1, 0, 2, 0, 4, 0, 3, 0, 1, 5, 1, 0, 3, 0, 4, 0, 2, 0, 1, 0, 1, 0]), mod: 2, cells: [] };
      for (let c = 0; c < 25; c++) B.cells.push(c);
      B.aff = B.cells.map(c => affects(B, c));
      B.start = Uint8Array.from([1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1]);
      B.min = 0;
      const S = makeState(k, B);
      S.t = 50; S.intro = 99; S.sleep = 0.35;
      const sc = h / H;
      drawBackdrop(ctx, w, h, 50, 0.6);
      ctx.save(); ctx.translate(40, 0); ctx.scale(sc, sc);
      drawBoard(k, ctx, S, true);
      ctx.restore();
      ctx.save(); ctx.translate(w - 800 * sc - 30, 0); ctx.scale(sc, sc);
      drawPilot(k, ctx, 690, 470, 1.05, 0.45, 50, false);
      ctx.restore();
    },

    devInfo: g => 'size=' + g.s.size + ' mod=' + g.s.B.mod + ' min=' + g.s.min + ' moves=' + g.s.moves,
    dev: { buildLevel, solveMin, planOf },
  });
})();
