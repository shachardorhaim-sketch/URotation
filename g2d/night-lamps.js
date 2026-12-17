// ============================================================
//  פנסי הלילה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  העיר הולכת לישון: לחיצה על פנס מדליקה או מכבה אותו ואת ארבעת השכנים שלו.
//  צריך לכבות את כל הפנסים. 30 שלבים מ-5×5 עד 7×7. כל שלב נבנה מלחיצות אקראיות
//  על לוח כבוי (ולכן תמיד פתיר), והפתרון הקצר ביותר מחושב בחשבון ביטים (GF(2)).
// ============================================================
(function () {
  'use strict';
  const LEVELS = 30;
  const SIZE = n => (n <= 10 ? 5 : n <= 20 ? 6 : 7);
  const PRESSES = n => (n <= 10 ? 3 + Math.floor((n - 1) / 2) : n <= 20 ? 5 + Math.floor((n - 11) / 2) : 7 + Math.floor((n - 21) / 1.5));
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const portrait = () => typeof innerWidth === 'number' && innerHeight > innerWidth * 1.05;

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ----- לחיצה: הופכת את התא ואת ארבעת שכניו -----
  function toggle(lit, n, i) {
    const x = i % n, y = (i / n) | 0;
    lit[i] ^= 1;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx >= 0 && ny >= 0 && nx < n && ny < n) lit[ny * n + nx] ^= 1;
    }
  }

  // ----- פותר: חילוץ גאוס מעל GF(2), ואז בוחרים את הפתרון עם הכי מעט לחיצות -----
  function solve(n, lit) {
    const N = n * n, M = [];
    for (let i = 0; i < N; i++) {
      const row = new Uint8Array(N + 1);
      const x = i % n, y = (i / n) | 0;
      row[i] = 1;
      for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < n && ny < n) row[ny * n + nx] = 1; }
      row[N] = lit[i];
      M.push(row);
    }
    const where = new Int16Array(N).fill(-1);
    let r = 0;
    for (let c = 0; c < N && r < N; c++) {
      let p = -1;
      for (let q = r; q < N; q++) if (M[q][c]) { p = q; break; }
      if (p < 0) continue;
      const tmp = M[p]; M[p] = M[r]; M[r] = tmp;
      for (let q = 0; q < N; q++) if (q !== r && M[q][c]) { const a = M[q], b = M[r]; for (let k = c; k <= N; k++) a[k] ^= b[k]; }
      where[c] = r; r++;
    }
    for (let q = r; q < N; q++) if (M[q][N]) return null;
    const free = [];
    for (let c = 0; c < N; c++) if (where[c] < 0) free.push(c);
    let best = null, bw = 1e9;
    for (let mask = 0; mask < (1 << free.length); mask++) {
      const x = new Uint8Array(N);
      free.forEach((f, k) => { x[f] = (mask >> k) & 1; });
      for (let c = 0; c < N; c++) {
        if (where[c] < 0) continue;
        const row = M[where[c]];
        let v = row[N];
        for (const f of free) if (row[f] && x[f]) v ^= 1;
        x[c] = v;
      }
      let w = 0;
      for (let i = 0; i < N; i++) w += x[i];
      if (w < bw) { bw = w; best = x; }
    }
    return best;
  }

  function build(n, k, seed) {
    for (let a = 0; a < 200; a++) {
      const R = rng(seed * 97 + a * 131 + 7), N = n * n, lit = new Uint8Array(N), cells = [];
      for (let i = 0; i < N; i++) cells.push(i);
      for (let i = N - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
      for (let i = 0; i < k; i++) toggle(lit, n, cells[i]);
      const sol = solve(n, lit);
      let par = 0, on = 0;
      for (let i = 0; i < N; i++) { par += sol[i]; on += lit[i]; }
      if (on === 0 || par < Math.max(2, k - 2)) continue;
      return { n, lit, par };
    }
    const lit = new Uint8Array(n * n); toggle(lit, n, Math.floor(n * n / 2));
    return { n, lit, par: 1 };
  }
  const levelPuzzle = lv => build(SIZE(lv), PRESSES(lv), 5000 + lv * 71);

  // ----- מצב -----
  function makeState(g, P, demo) {
    const N = P.n * P.n;
    const S = {
      P, n: P.n, N, lit: Uint8Array.from(P.lit), vis: new Float32Array(N), delay: new Int16Array(N), pop: new Float32Array(N),
      moves: 0, hints: 0, hintCell: -1, hintT: 0, cur: Math.floor(N / 2), kbd: false, hover: -1, hoverBtn: null, press: null, pressT: 0,
      won: false, winT: 0, t: 0, botT: 0, intro: demo ? 99 : 0, history: [],
    };
    for (let i = 0; i < N; i++) S.vis[i] = S.lit[i];
    layout(g, S);
    return S;
  }
  function layout(g, S) {
    const W = g.W, H = g.H, n = S.n;
    if (W >= H) {
      const side = 150, c = Math.floor(Math.min((W - side - 70) / n, (H - 60) / n, 96));
      S.c = c; S.bs = c * n;
      S.bx = Math.round((W - side - S.bs) / 2 + 14); S.by = Math.round((H - S.bs) / 2 + 4);
      const sx = Math.round((S.bx + S.bs + 24 + W) / 2);
      S.counter = { x: sx, y: H / 2 - 170 };
      S.btns = [
        { id: 'undo', x: sx - 42, y: H / 2 - 110, w: 84, h: 84, key: 'Z' },
        { id: 'hint', x: sx - 42, y: H / 2 - 8, w: 84, h: 84, key: 'H' },
        { id: 'restart', x: sx - 42, y: H / 2 + 94, w: 84, h: 84, key: 'R' },
      ];
    } else {
      const c = Math.floor(Math.min((W - 50) / n, (H - 250) / n, 96));
      S.c = c; S.bs = c * n;
      S.bx = Math.round((W - S.bs) / 2); S.by = Math.round(40 + (H - 250 - S.bs) / 2);
      const y = S.by + S.bs + 60;
      S.counter = { x: W / 2, y: y - 26 };
      S.btns = [
        { id: 'undo', x: W / 2 - 150, y: y + 10, w: 84, h: 84, key: 'Z' },
        { id: 'hint', x: W / 2 - 42, y: y + 10, w: 84, h: 84, key: 'H' },
        { id: 'restart', x: W / 2 + 66, y: y + 10, w: 84, h: 84, key: 'R' },
      ];
    }
  }
  const cellAt = (S, x, y) => {
    const cx = Math.floor((x - S.bx) / S.c), cy = Math.floor((y - S.by) / S.c);
    return cx >= 0 && cy >= 0 && cx < S.n && cy < S.n ? cy * S.n + cx : -1;
  };
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;
  const litCount = S => { let k = 0; for (let i = 0; i < S.N; i++) k += S.lit[i]; return k; };

  // ----- פעולות -----
  function pressCell(g, i, o) {
    const S = g.s;
    if (S.won || i < 0) return;
    o = o || {};
    const n = S.n, x = i % n, y = (i / n) | 0;
    toggle(S.lit, n, i);
    S.delay[i] = 0; S.pop[i] = 1;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx >= 0 && ny >= 0 && nx < n && ny < n) { const j = ny * n + nx; S.delay[j] = 5; S.pop[j] = 0.6; }
    }
    if (!o.undo) { S.moves++; S.history.push(i); }
    if (S.hintCell === i) { S.hintCell = -1; S.hintT = 0; }
    const on = S.lit[i];
    g.tone({ f: on ? 520 : 680, f2: on ? 780 : 380, dur: 0.1, type: 'triangle', vol: 0.12 });
    g.tone({ f: on ? 1040 : 1360, dur: 0.05, type: 'sine', vol: 0.05, delay: 0.08 });
    hud(g);
    if (litCount(S) === 0) win(g);
  }
  function undo(g) {
    const S = g.s;
    if (S.won || !S.history.length) { g.sfx('error'); return; }
    const i = S.history.pop();
    pressCell(g, i, { undo: true });
    S.moves++;
    hud(g);
  }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    const sol = solve(S.n, S.lit);
    if (!sol) return;
    let pick = -1;
    for (let i = 0; i < S.N; i++) if (sol[i]) { if (pick < 0 || (S.lit[i] && !S.lit[pick])) pick = i; }
    if (pick < 0) return;
    if (S.hintCell !== pick) { S.hints++; S.moves += 2; }
    S.hintCell = pick; S.hintT = 240;
    g.sfx('power');
    const x = S.bx + (pick % S.n + 0.5) * S.c, y = S.by + (((pick / S.n) | 0) + 0.5) * S.c;
    g.burst(x, y, { n: 14, color: ['#bff6ff', '#ffffff', '#8fd3ff'], speed: 2.6, life: 28, gravity: 0 });
    hud(g);
  }
  function win(g) {
    const S = g.s, par = S.P.par;
    S.won = true; S.winT = 0; S.kbd = false;
    const stars = S.moves <= par ? 3 : S.moves <= par + Math.ceil(par * 0.5) + 1 ? 2 : 1;
    if (!g.demo) {
      g.sfx('win');
      for (let k = 0; k < 6; k++) g.burst(S.bx + Math.random() * S.bs, S.by + Math.random() * S.bs, { n: 10, color: ['#d9ff7a', '#fff6a8', '#a8ffcf'], speed: 1.6, life: 70, gravity: -0.01, size: 5 });
      g.completeLevel(stars, { text: g.t('result', { n: S.moves, p: par }), delay: 1100 });
    }
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); }
    else if (b.id === 'hint') hint(g);
    else if (b.id === 'undo') undo(g);
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('moves'), S.moves], [g.t('goal'), S.P.par]]);
  }

  // ----- עולם -----
  function stepWorld(g, S) {
    S.t++;
    if (S.intro < 99) S.intro++;
    for (let i = 0; i < S.N; i++) {
      if (S.delay[i] > 0) { S.delay[i]--; continue; }
      S.vis[i] += (S.lit[i] - S.vis[i]) * 0.25;
      if (S.pop[i] > 0) S.pop[i] = Math.max(0, S.pop[i] - 0.06);
    }
    if (S.hintT > 0 && --S.hintT === 0) S.hintCell = -1;
    if (S.won) S.winT++;
  }

  function botStep(g) {
    const S = g.s;
    if (S.won || ++S.botT < 9) return;
    S.botT = 0;
    const sol = solve(S.n, S.lit);
    if (!sol) return;
    for (let i = 0; i < S.N; i++) if (sol[i]) { S.cur = i; pressCell(g, i); return; }
  }

  // ----- ציור -----
  const skies = {};
  function skyFor(W, H) {
    const k = W + 'x' + H;
    if (!skies[k]) {
      const R = rng(W * 13 + H * 7), stars = [], roofs = [];
      for (let i = 0; i < 120; i++) stars.push({ x: R() * W, y: R() * H * 0.9, r: 0.6 + R() * 1.8, p: R() * 6.28, s: 0.02 + R() * 0.05 });
      let x = -20;
      while (x < W + 20) { const w = 50 + R() * 90, h = 40 + R() * 90; roofs.push({ x, w, h, peak: R() < 0.5, win: Math.floor(R() * 3) }); x += w - 4; }
      skies[k] = { stars, roofs };
    }
    return skies[k];
  }
  function drawSky(g, ctx, W, H, t, dark) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#070b24'); gr.addColorStop(0.6, '#15214f'); gr.addColorStop(1, '#2a2f6b');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const sk = skyFor(W, H);
    for (const s of sk.stars) {
      const a = (0.25 + 0.75 * dark) * (0.55 + 0.45 * Math.sin(t * s.s + s.p));
      ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = '#fffbe0';
      g.circle(ctx, s.x, s.y, s.r); ctx.fill();
      if (s.r > 2 && dark > 0.6) { ctx.fillRect(s.x - s.r * 2.5, s.y - 0.5, s.r * 5, 1); ctx.fillRect(s.x - 0.5, s.y - s.r * 2.5, 1, s.r * 5); }
    }
    ctx.globalAlpha = 1;
    // ירח ישנוני
    const mx = W * 0.1, my = H * 0.13, mr = Math.min(W, H) * 0.06;
    const mg = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3);
    mg.addColorStop(0, 'rgba(255,245,200,.25)'); mg.addColorStop(1, 'rgba(255,245,200,0)');
    ctx.fillStyle = mg; ctx.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
    g.circle(ctx, mx, my, mr); ctx.fillStyle = '#fff1b8'; ctx.fill();
    ctx.fillStyle = 'rgba(220,190,120,.35)'; g.circle(ctx, mx + mr * 0.35, my + mr * 0.35, mr * 0.18); ctx.fill(); g.circle(ctx, mx - mr * 0.4, my + mr * 0.45, mr * 0.1); ctx.fill();
    ctx.strokeStyle = '#7a5b2a'; ctx.lineWidth = mr * 0.07; ctx.lineCap = 'round';
    const open = dark > 0.95 ? 0.2 : 0;
    for (const ex of [-0.35, 0.2]) { ctx.beginPath(); ctx.arc(mx + ex * mr, my - mr * 0.1, mr * 0.15, 0.2 - open, Math.PI - 0.2 + open); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(mx - mr * 0.07, my + mr * 0.22, mr * 0.17, 0.3, Math.PI - 0.3); ctx.stroke();
    // גגות העיר
    const base = H;
    for (const r of sk.roofs) {
      const top = base - r.h;
      ctx.fillStyle = '#0a0f2a';
      ctx.beginPath(); ctx.moveTo(r.x, base); ctx.lineTo(r.x, top);
      if (r.peak) ctx.lineTo(r.x + r.w / 2, top - r.w * 0.3);
      ctx.lineTo(r.x + r.w, top); ctx.lineTo(r.x + r.w, base); ctx.fill();
      for (let k = 0; k < r.win; k++) {
        const wx = r.x + 12 + k * 22, wy = top + 14;
        if (wx + 12 > r.x + r.w - 6) break;
        ctx.fillStyle = 'rgba(255,214,120,' + (0.15 + 0.5 * (1 - dark)).toFixed(3) + ')';
        ctx.fillRect(wx, wy, 11, 14);
      }
    }
  }
  function drawPanel(g, ctx, x, y, w, h, c) {
    const p = Math.max(12, c * 0.18);
    g.rr(ctx, x - p, y - p + 8, w + 2 * p, h + 2 * p, 22); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    g.rr(ctx, x - p, y - p, w + 2 * p, h + 2 * p, 22);
    const gr = ctx.createLinearGradient(0, y - p, 0, y + h + p);
    gr.addColorStop(0, '#3a3f66'); gr.addColorStop(1, '#22264a');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#5a6098'; ctx.lineWidth = 3; ctx.stroke();
    g.rr(ctx, x - 4, y - 4, w + 8, h + 8, 12); ctx.fillStyle = '#15183a'; ctx.fill();
  }
  // פנס אחד במרכז (0,0). v = כמה הוא דולק (0..1)
  function drawLamp(g, ctx, c, v, t, seed, hintA) {
    const s = c * 0.5;
    // אבן מרוצפת
    g.rr(ctx, -s + 3, -s + 3, c - 6, c - 6, c * 0.16);
    ctx.fillStyle = '#2a2e58'; ctx.fill();
    g.rr(ctx, -s + 3, -s + 3, c - 6, (c - 6) * 0.3, c * 0.16); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill();
    if (hintA > 0) {
      g.rr(ctx, -s + 3, -s + 3, c - 6, c - 6, c * 0.16);
      ctx.strokeStyle = 'rgba(140,220,255,' + hintA.toFixed(3) + ')'; ctx.lineWidth = 4; ctx.stroke();
    }
    // הילה
    if (v > 0.02) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const rg = ctx.createRadialGradient(0, -c * 0.02, c * 0.05, 0, -c * 0.02, c * 0.62);
      rg.addColorStop(0, 'rgba(255,214,110,' + (0.55 * v).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = rg; g.circle(ctx, 0, 0, c * 0.62); ctx.fill();
      ctx.restore();
    }
    const bw = c * 0.34, bh = c * 0.4, top = -c * 0.22;
    // מתלה וכובע
    ctx.strokeStyle = '#11132a'; ctx.lineWidth = c * 0.04;
    ctx.beginPath(); ctx.arc(0, top - c * 0.11, c * 0.05, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#1b1d3a';
    ctx.beginPath(); ctx.moveTo(-bw * 0.62, top + c * 0.02); ctx.lineTo(bw * 0.62, top + c * 0.02); ctx.lineTo(bw * 0.25, top - c * 0.1); ctx.lineTo(-bw * 0.25, top - c * 0.1); ctx.closePath(); ctx.fill();
    // זכוכית
    g.rr(ctx, -bw / 2, top + c * 0.02, bw, bh, c * 0.06);
    const gg = ctx.createLinearGradient(0, top, 0, top + bh);
    if (v > 0.5) { gg.addColorStop(0, '#fff6c8'); gg.addColorStop(1, '#ffb53d'); }
    else { gg.addColorStop(0, '#3b4680'); gg.addColorStop(1, '#232a57'); }
    ctx.fillStyle = gg; ctx.fill();
    if (v > 0.02 && v < 0.98) { g.rr(ctx, -bw / 2, top + c * 0.02, bw, bh, c * 0.06); ctx.fillStyle = 'rgba(255,220,120,' + (v < 0.5 ? v : 1 - v).toFixed(3) + ')'; ctx.fill(); }
    // להבה
    if (v > 0.3) {
      const fl = 1 + Math.sin(t * 0.25 + seed) * 0.08, fy = top + c * 0.02 + bh * 0.6;
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, v).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(0, fy - c * 0.12 * fl); ctx.quadraticCurveTo(c * 0.06, fy, 0, fy + c * 0.03); ctx.quadraticCurveTo(-c * 0.06, fy, 0, fy - c * 0.12 * fl); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.18)'; g.rr(ctx, -bw * 0.32, top + c * 0.06, bw * 0.14, bh * 0.6, 3); ctx.fill();
    }
    ctx.strokeStyle = '#11132a'; ctx.lineWidth = c * 0.035;
    g.rr(ctx, -bw / 2, top + c * 0.02, bw, bh, c * 0.06); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, top + c * 0.02); ctx.lineTo(0, top + c * 0.02 + bh); ctx.stroke();
    // בסיס ועמוד קצר
    ctx.fillStyle = '#1b1d3a';
    g.rr(ctx, -bw * 0.6, top + bh + c * 0.01, bw * 1.2, c * 0.07, c * 0.03); ctx.fill();
    ctx.fillRect(-c * 0.03, top + bh + c * 0.07, c * 0.06, c * 0.12);
    g.rr(ctx, -c * 0.12, top + bh + c * 0.18, c * 0.24, c * 0.05, c * 0.02); ctx.fill();
  }
  function drawBoard(g, ctx, S) {
    const c = S.c, n = S.n;
    drawPanel(g, ctx, S.bx, S.by, S.bs, S.bs, c);
    for (let i = 0; i < S.N; i++) {
      const gx = i % n, gy = (i / n) | 0;
      let sc = 1;
      if (S.intro < 99) { const u = Math.max(0, Math.min(1, (S.intro - (gx + gy) * 1.5) / 14)); sc = u <= 0 ? 0 : g.ease.back(u); }
      if (sc <= 0.01) continue;
      sc *= 1 + Math.sin(S.pop[i] * Math.PI) * 0.12;
      ctx.save();
      ctx.translate(S.bx + (gx + 0.5) * c, S.by + (gy + 0.5) * c);
      ctx.scale(sc, sc);
      const ha = S.hintCell === i ? 0.55 + 0.45 * Math.sin(S.t * 0.2) : 0;
      drawLamp(g, ctx, c, S.vis[i], S.t, i * 1.3, ha);
      ctx.restore();
    }
  }
  function drawIcon(g, ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.14;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.2, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.2); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else if (id === 'undo') {
      ctx.lineWidth = s * 0.14;
      ctx.beginPath(); ctx.moveTo(-s * 0.18, -s * 0.12); ctx.lineTo(s * 0.12, -s * 0.12); ctx.arc(s * 0.12, s * 0.08, s * 0.2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-s * 0.1, s * 0.28); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.12); ctx.lineTo(-s * 0.14, -s * 0.32); ctx.lineTo(-s * 0.14, s * 0.08); ctx.closePath(); ctx.fill();
    } else if (id === 'hint') {
      g.circle(ctx, 0, -s * 0.08, s * 0.25); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.1, s * 0.24, s * 0.12);
      g.rr(ctx, -s * 0.1, s * 0.25, s * 0.2, s * 0.07, s * 0.03); ctx.fill();
      ctx.lineWidth = s * 0.06;
      for (let k = 0; k < 5; k++) { const a = -Math.PI * (0.15 + k * 0.175); ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.34, -s * 0.08 + Math.sin(a) * s * 0.34); ctx.lineTo(Math.cos(a) * s * 0.45, -s * 0.08 + Math.sin(a) * s * 0.45); ctx.stroke(); }
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
    g.rr(ctx, b.x, b.y + 6, b.w, b.h, 20); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 20);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#5d6ac0' : '#4b56a6'); gr.addColorStop(1, hot ? '#3a4390' : '#2e3577');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#8f9bf0'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.w * 0.62, '#ffe08a');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, weight: 800, color: '#c8cdf7' });
  }
  function drawCounter(g, ctx, S) {
    const x = S.counter.x, y = S.counter.y, k = litCount(S);
    ctx.save(); ctx.translate(x - 30, y + 4);
    drawLamp(g, ctx, 46, k ? 1 : 0, S.t, 0, 0);
    ctx.restore();
    g.text(ctx, String(k), x + 14, y + 2, { size: 32, weight: 900, color: k ? '#ffd76a' : '#9fe8ff', align: 'left', stroke: 'rgba(0,0,0,.45)', strokeW: 5, dir: 'ltr' });
  }

  const T = {
    he: { title: 'פנסי הלילה', help: ['העיר רוצה לישון! לחיצה על פנס הופכת אותו ואת 4 השכנים שלו', 'כבה את כל הפנסים כדי שהכוכבים יזרחו', 'פחות לחיצות = יותר כוכבים. מקלדת: חצים ורווח, Z ביטול, H רמז'], helpTouch: ['העיר רוצה לישון! נגיעה בפנס הופכת אותו ואת 4 השכנים שלו', 'כבה את כל הפנסים כדי שהכוכבים יזרחו', 'פחות לחיצות = יותר כוכבים. הנורה נותנת רמז'], goal: 'יעד', result: 'לחיצות: {n} · יעד ל-3 כוכבים: {p}' },
    en: { title: 'Night Lanterns', help: ['The town wants to sleep! Clicking a lantern flips it and its 4 neighbours', 'Switch every lantern off so the stars can shine', 'Fewer moves = more stars. Keys: arrows and Space, Z undo, H hint'], helpTouch: ['The town wants to sleep! Tapping a lantern flips it and its 4 neighbours', 'Switch every lantern off so the stars can shine', 'Fewer moves = more stars. The bulb gives a hint'], goal: 'Target', result: 'Moves: {n} · 3-star target: {p}' },
    ar: { title: 'فوانيس الليل', help: ['المدينة تريد النوم! النقر على فانوس يقلبه ويقلب جيرانه الأربعة', 'أطفئ كل الفوانيس لتلمع النجوم', 'حركات أقل = نجوم أكثر. المفاتيح: الأسهم والمسافة، Z تراجع، H تلميح'], helpTouch: ['المدينة تريد النوم! لمس فانوس يقلبه ويقلب جيرانه الأربعة', 'أطفئ كل الفوانيس لتلمع النجوم', 'حركات أقل = نجوم أكثر. المصباح يعطي تلميحاً'], goal: 'الهدف', result: 'الحركات: {n} · هدف 3 نجوم: {p}' },
    es: { title: 'Faroles de noche', help: ['¡La ciudad quiere dormir! Al pulsar un farol cambias él y sus 4 vecinos', 'Apaga todos los faroles para que brillen las estrellas', 'Menos movimientos = más estrellas. Teclas: flechas y Espacio, Z deshacer, H pista'], helpTouch: ['¡La ciudad quiere dormir! Al tocar un farol cambias él y sus 4 vecinos', 'Apaga todos los faroles para que brillen las estrellas', 'Menos movimientos = más estrellas. La bombilla da una pista'], goal: 'Meta', result: 'Movimientos: {n} · Meta de 3 estrellas: {p}' },
    fr: { title: 'Lanternes de nuit', help: ['La ville veut dormir ! Cliquer sur une lanterne l’inverse avec ses 4 voisines', 'Éteins toutes les lanternes pour faire briller les étoiles', "Moins de coups = plus d'étoiles. Clavier : flèches et Espace, Z annuler, H indice"], helpTouch: ['La ville veut dormir ! Toucher une lanterne l’inverse avec ses 4 voisines', 'Éteins toutes les lanternes pour faire briller les étoiles', "Moins de coups = plus d'étoiles. L'ampoule donne un indice"], goal: 'Objectif', result: 'Coups : {n} · Objectif 3 étoiles : {p}' },
    pt: { title: 'Lanternas da noite', help: ['A cidade quer dormir! Clicar numa lanterna inverte ela e as 4 vizinhas', 'Apague todas as lanternas para as estrelas brilharem', 'Menos jogadas = mais estrelas. Teclas: setas e Espaço, Z desfazer, H dica'], helpTouch: ['A cidade quer dormir! Tocar numa lanterna inverte ela e as 4 vizinhas', 'Apague todas as lanternas para as estrelas brilharem', 'Menos jogadas = mais estrelas. A lâmpada dá uma dica'], goal: 'Meta', result: 'Jogadas: {n} · Meta de 3 estrelas: {p}' },
    ru: { title: 'Ночные фонарики', help: ['Город хочет спать! Нажатие на фонарик переключает его и 4 соседей', 'Погаси все фонарики, чтобы засияли звёзды', 'Меньше ходов — больше звёзд. Клавиши: стрелки и пробел, Z отмена, H подсказка'], helpTouch: ['Город хочет спать! Касание фонарика переключает его и 4 соседей', 'Погаси все фонарики, чтобы засияли звёзды', 'Меньше ходов — больше звёзд. Лампочка даёт подсказку'], goal: 'Цель', result: 'Ходов: {n} · Цель на 3 звезды: {p}' },
    de: { title: 'Nachtlaternen', help: ['Die Stadt will schlafen! Ein Klick schaltet eine Laterne und ihre 4 Nachbarn um', 'Schalte alle Laternen aus, damit die Sterne leuchten', 'Weniger Züge = mehr Sterne. Tasten: Pfeile und Leertaste, Z zurück, H Tipp'], helpTouch: ['Die Stadt will schlafen! Tippen schaltet eine Laterne und ihre 4 Nachbarn um', 'Schalte alle Laternen aus, damit die Sterne leuchten', 'Weniger Züge = mehr Sterne. Die Glühbirne gibt einen Tipp'], goal: 'Ziel', result: 'Züge: {n} · Ziel für 3 Sterne: {p}' },
  };

  const KEYMOVE = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  let demoP = null;

  GK.register('night-lamps', {
    get w() { return portrait() ? 600 : 800; },
    get h() { return portrait() ? 860 : 600; },
    bg: '#0b1030', accent: '#ffd76a',
    levels: LEVELS,
    text: T,

    init(g) {
      if (g.demo) {
        if (!demoP) demoP = build(5, 5, 99);
        g.s = makeState(g, demoP, true);
        return;
      }
      g.s = makeState(g, levelPuzzle(g.level), false);
      hud(g);
    },
    step(g) {
      const S = g.s;
      if (S.pressT > 0) S.pressT--;
      stepWorld(g, S);
    },
    idle(g) {
      const S = g.s;
      if (!S) return;
      stepWorld(g, S);
      if (g.state === 'menu' && S.t % 50 === 0) { const i = Math.floor(Math.random() * S.N); toggle(S.lit, S.n, i); }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won) return;
      const mv = KEYMOVE[c];
      if (mv !== undefined) {
        if (!S.kbd) { S.kbd = true; return; }
        const x = S.cur % S.n + DX[mv], y = ((S.cur / S.n) | 0) + DY[mv];
        if (x >= 0 && y >= 0 && x < S.n && y < S.n) { S.cur = y * S.n + x; g.sfx('tick'); }
        return;
      }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') {
        if (!S.kbd) { S.kbd = true; return; }
        pressCell(g, S.cur);
      } else if (c === 'KeyZ' || c === 'KeyU' || c === 'Backspace') press(g, S.btns[0]);
      else if (c === 'KeyH') press(g, S.btns[1]);
      else if (c === 'KeyR') press(g, S.btns[2]);
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        S.hover = p.kind === 'touch' ? -1 : cellAt(S, p.x, p.y);
        const b = btnAt(S, p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (p.kind === 'mouse') S.kbd = false;
        return;
      }
      if (type !== 'down') return;
      const b = btnAt(S, p.x, p.y);
      if (b) { press(g, b); return; }
      const i = cellAt(S, p.x, p.y);
      if (i >= 0) { S.cur = i; pressCell(g, i); }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      const dark = 1 - litCount(S) / S.N;
      drawSky(g, ctx, g.W, g.H, S.t, dark);
      drawBoard(g, ctx, S);
      if (g.state === 'play' && !S.won) {
        const hv = S.kbd ? S.cur : S.hover;
        if (hv >= 0) {
          const c = S.c, x = S.bx + (hv % S.n) * c, y = S.by + ((hv / S.n) | 0) * c;
          ctx.save();
          g.rr(ctx, x + 4, y + 4, c - 8, c - 8, c * 0.15);
          if (S.kbd) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 14; ctx.globalAlpha = 0.75 + Math.sin(S.t * 0.15) * 0.25; ctx.stroke(); }
          else { ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); }
          ctx.restore();
        }
      }
      if (!g.demo) {
        drawCounter(g, ctx, S);
        for (const b of S.btns) drawButton(g, ctx, S, b);
      }
      if (S.won) {
        // גחליליות מרחפות אחרי הניצחון
        for (let k = 0; k < 14; k++) {
          const a = S.winT * 0.02 + k * 2.1, x = S.bx + S.bs / 2 + Math.cos(a * 1.3 + k) * S.bs * 0.45, y = S.by + S.bs / 2 + Math.sin(a + k * 0.7) * S.bs * 0.4;
          ctx.globalAlpha = 0.5 + 0.5 * Math.sin(S.winT * 0.2 + k);
          ctx.fillStyle = '#d9ff7a'; g.circle(ctx, x, y, 3.2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    },

    cover(ctx, w, h, k) {
      const t = 30;
      drawSky(k, ctx, w, h, t, 0.75);
      const cols = 7, rows = 4, c = 92, bx = (w - cols * c) / 2 + 40, by = (h - rows * c) / 2 + 10;
      const S = { c, bs: 0 };
      drawPanel(k, ctx, bx, by, cols * c, rows * c, c);
      const on = [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1];
      for (let i = 0; i < cols * rows; i++) {
        ctx.save(); ctx.translate(bx + (i % cols + 0.5) * c, by + (((i / cols) | 0) + 0.5) * c);
        drawLamp(k, ctx, c, on[i], t, i, i === 9 ? 0.9 : 0);
        ctx.restore();
      }
      for (let i = 0; i < 18; i++) {
        const x = bx - 30 + ((i * 137) % (cols * c + 60)), y = by - 20 + ((i * 89) % (rows * c + 40));
        ctx.fillStyle = 'rgba(217,255,122,.85)'; k.circle(ctx, x, y, 2.5 + (i % 3)); ctx.fill();
      }
      void S;
    },

    dev: { solve, build, levelPuzzle, toggle, LEVELS, SIZE },
  });
})();
