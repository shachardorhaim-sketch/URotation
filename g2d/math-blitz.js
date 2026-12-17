// ============================================================
//  חשבון בזק — משחק 2D של URotation (המנוע: g2d/kit.js)
//  תרגיל מופיע, בוחרים את התשובה הנכונה מתוך 4 (או מקלידים אותה) לפני שהפתיל נשרף.
//  רמות קושי משנות את הפעולות (+ − × ÷) ואת טווח המספרים. רצף נכון = בונוס.
//  2 שחקנים: מסך מפוצל, מרוץ — מי שעונה נכון ראשון 12 פעמים מנצח.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const GOAL = 12;                       // תשובות נכונות לניצחון במרוץ
  const BASE_T = [10, 9, 8];             // שניות לתרגיל בהתחלה, לפי רמת הקושי
  const MIN_T = [5, 4, 3.4];
  const LIVES = 3;
  const SLOT_COL = ['#3ec5ff', '#ff6fb5', '#a77bff', '#ffb547'];
  const PCOL = ['#3ec5ff', '#ff8a3d'];
  // משבצות היהלום: 0 למעלה, 1 ימינה, 2 למטה, 3 שמאלה
  const DIA = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const K1 = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  const KP1 = { KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3 };
  const KP2 = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
  const ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));

  // ----- תרגילים -----
  function makeQ(diff, last) {
    for (let tries = 0; tries < 20; tries++) {
      const ops = diff === 0 ? ['+', '+', '−'] : diff === 1 ? ['+', '−', '×', '×'] : ['+', '−', '×', '÷', '×', '÷'];
      const op = ops[Math.floor(Math.random() * ops.length)];
      let a, b, ans;
      if (op === '+') { const m = [10, 50, 100][diff]; a = ri(1, m); b = ri(1, m); if (diff === 0) { a = ri(1, 10); b = ri(1, 10); } ans = a + b; }
      else if (op === '−') { const m = [20, 60, 120][diff]; a = ri(3, m); b = ri(1, a - 1); ans = a - b; }
      else if (op === '×') { const m = diff === 1 ? 10 : 12; a = ri(2, m); b = ri(2, m); ans = a * b; }
      else { b = ri(2, 12); ans = ri(2, 12); a = b * ans; }
      if (last && last.a === a && last.b === b && last.op === op) continue;
      return { a, b, op, ans, opts: options(a, b, op, ans) };
    }
    return { a: 2, b: 2, op: '+', ans: 4, opts: options(2, 2, '+', 4) };
  }
  function options(a, b, op, ans) {
    const c = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10, ans + 3];
    if (op === '×') c.push(a * (b + 1), (a + 1) * b, a + b, a * (b - 1), ans + a, ans - b);
    if (op === '÷') c.push(ans + 1, ans * 2, a - b, b, ans - 1);
    if (op === '+') c.push(Math.abs(a - b), ans + 11, ans - 9);
    if (op === '−') c.push(a + b, ans + 9, ans - 11);
    const set = new Set();
    const pool = GK.U.shuffle(c.filter(v => v >= 0 && v !== ans));
    for (const v of pool) { if (set.size >= 3) break; set.add(v); }
    let k = 4;
    while (set.size < 3) { const v = ans + k++; if (v !== ans) set.add(v); }
    const arr = GK.U.shuffle([ans, ...set]);
    return arr;
  }
  const qText = q => q.a + ' ' + q.op + ' ' + q.b + ' =';

  // ----- מצב -----
  function newPlayer(g, i) {
    return { i, q: makeQ(g.diff), typed: '', stun: 0, correct: 0, streak: 0, bestStreak: 0, flash: null, lock: 0, run: 0, botT: 0, botWait: 60, mood: 0, moodT: 0 };
  }
  function layout(S, two) {
    if (!two) return [{ cx: W / 2, cardY: 112, cardW: 470, cardH: 118, dy: 420, ox: 160, oy: 92, r: 54, fs: 64 }];
    return [0, 1].map(i => ({ cx: 200 + i * 400, cardY: 128, cardW: 330, cardH: 92, dy: 400, ox: 118, oy: 88, r: 46, fs: 46 }));
  }
  const slotPos = (L, s) => ({ x: L.cx + DIA[s][0] * L.ox, y: L.dy + DIA[s][1] * L.oy });
  function tmax(g) { const S = g.s; return Math.max(MIN_T[g.diff], BASE_T[g.diff] - S.p[0].correct * 0.18) * 60; }

  function nextQ(g, P) {
    P.q = makeQ(g.diff, P.q);
    P.typed = ''; P.flash = null; P.lock = 0;
    if (!g.s.two) { g.s.tLeft = g.s.tMax = tmax(g); }
  }

  // תשובה: מהעכבר, מהמקלדת, מהקלדת מספר ומהבוט — הכול עובר כאן
  function answer(g, pi, value, slot) {
    const S = g.s, P = S.p[pi];
    if (S.phase !== 'play' || P.lock || P.stun > 0) return;
    const L = S.L[pi], ok = value === P.q.ans;
    const where = slot != null ? slotPos(L, slot) : { x: L.cx, y: L.cardY + L.cardH / 2 };
    const okSlot = P.q.opts.indexOf(P.q.ans);
    P.flash = { slot, ok, okSlot, t: 0 };
    if (ok) {
      P.correct++; P.streak++; P.bestStreak = Math.max(P.bestStreak, P.streak);
      P.mood = 1; P.moodT = 50;
      g.burst(where.x, where.y, { n: 22 + Math.min(P.streak, 10) * 2, color: ['#ffffff', '#fff27a', SLOT_COL[slot != null ? slot : 2]], speed: 4.2, life: 40, gravity: 0.05 });
      g.sfx('coin', { p: 1 + Math.min(P.streak, 12) * 0.05 });
      if (!S.two) {
        const frac = S.tLeft / S.tMax, pts = 10 + Math.round(frac * 10) + Math.min(P.streak - 1, 10) * 2;
        g.score += pts;
        g.float(where.x, where.y - 50, '+' + pts, { color: '#fff27a', size: 30 });
        if (P.streak === 5 || P.streak === 10 || P.streak === 20) { g.msg(g.t('streakMsg', { n: P.streak }), 1100, '#ffd84d'); g.sfx('power'); g.flash('#fff6a0', 0.15); }
        if (P.correct % 10 === 0) { S.speed++; g.msg(g.t('faster', { n: S.speed }), 1200, '#7ff0ff'); }
      } else {
        g.float(where.x, where.y - 46, P.correct + '/' + GOAL, { color: PCOL[pi], size: 26 });
        if (P.correct >= GOAL) return finish2p(g, pi);
      }
      P.lock = 1;
      g.after(0.38, () => { if (g.s === S && S.phase === 'play') nextQ(g, P); });
    } else {
      P.streak = 0; P.mood = -1; P.moodT = 60;
      g.shake(7); g.sfx('error');
      if (slot != null) g.burst(where.x, where.y, { n: 10, color: ['#ff4d4d', '#ffb0b0'], speed: 2.5, life: 26 });
      if (!S.two) loseLife(g, 'wrong');
      else { P.stun = 70; P.lock = 1; g.after(1.15, () => { if (g.s === S && S.phase === 'play') nextQ(g, P); }); }
    }
  }
  function loseLife(g, why) {
    const S = g.s, P = S.p[0];
    S.lives--; P.lock = 1; P.streak = 0;
    if (why === 'time') { P.flash = { slot: null, ok: false, okSlot: P.q.opts.indexOf(P.q.ans), t: 0 }; g.msg(g.t('timeUp'), 900, '#ff9a6b'); g.sfx('error'); g.shake(5); P.mood = -1; P.moodT = 60; }
    g.flash('#ff3b3b', 0.18);
    S.heartPop = 1;
    if (S.lives <= 0) {
      S.phase = 'done';
      g.after(1.0, () => { if (g.s === S) g.end({ score: g.score, text: g.t('summary', { n: P.correct, s: P.bestStreak }) }); });
      return;
    }
    g.after(1.0, () => { if (g.s === S && S.phase === 'play') nextQ(g, P); });
  }
  function finish2p(g, pi) {
    const S = g.s;
    S.phase = 'done'; S.winner = pi;
    S.wins[pi]++;
    g.flash(PCOL[pi], 0.2);
    for (let k = 0; k < 6; k++) g.burst(S.L[pi].cx + (k - 2.5) * 50, 300, { n: 18, color: [PCOL[pi], '#ffffff', '#fff27a'], speed: 6, life: 70, gravity: 0.15, dir: -Math.PI / 2, spread: 1.4, shape: 'square' });
    g.after(1.2, () => { if (g.s === S) g.end({ winner: g.t(pi ? 'p2' : 'p1'), score: null, text: S.p[0].correct + ' : ' + S.p[1].correct }); });
  }
  function typeDigit(g, d) {
    const S = g.s, P = S.p[0];
    if (S.two || S.phase !== 'play' || P.lock) return;
    if (P.typed.length >= 4) return;
    P.typed += d;
    g.sfx('tick');
    const need = String(P.q.ans).length;
    if (P.typed.length >= need) answer(g, 0, +P.typed, null);
  }

  // ----- בוט לבדיקות: עונה דרך אותה פונקציה, לפעמים טועה -----
  function botFor(g, pi) {
    const S = g.s, P = S.p[pi];
    if (S.phase !== 'play' || P.lock || P.stun > 0) { P.botT = 0; return; }
    if (++P.botT < P.botWait) return;
    P.botT = 0; P.botWait = ri(28, 75);
    const good = Math.random() < 0.84;
    const okSlot = P.q.opts.indexOf(P.q.ans);
    let s = okSlot;
    if (!good) s = (okSlot + ri(1, 3)) % 4;
    if (!S.two && good && Math.random() < 0.3) { for (const ch of String(P.q.ans)) typeDigit(g, ch); return; }
    answer(g, pi, P.q.opts[s], s);
  }

  // ----- ציור -----
  const SYM = [];
  for (let i = 0; i < 26; i++) SYM.push({ x: Math.random(), y: Math.random(), s: 18 + Math.random() * 30, c: ['+', '−', '×', '÷', '=', '7', '3', '9'][i % 8], v: 0.1 + Math.random() * 0.25, r: Math.random() * 6 });
  function drawBg(u, ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1b1450'); gr.addColorStop(0.6, '#2c1a6b'); gr.addColorStop(1, '#3f1d72');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    const rg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.7);
    rg.addColorStop(0, 'rgba(120,180,255,.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
    for (const s of SYM) {
      const y = ((s.y * h - t * s.v * 20) % (h + 60) + h + 60) % (h + 60) - 30;
      u.text(ctx, s.c, s.x * w, y, { size: s.s * (w / 800), color: 'rgba(255,255,255,.07)', weight: 900, dir: 'ltr' });
    }
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 40; i++) { const x = (i * 197 % 1000) / 1000 * w, y = (i * 311 % 1000) / 1000 * h * 0.9; const a = 0.3 + 0.3 * Math.sin(t * 2 + i); ctx.globalAlpha = a; ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = 1;
  }
  function drawCard(u, ctx, L, q, typed, stateCol, t, hide) {
    const x = L.cx - L.cardW / 2, y = L.cardY;
    u.rr(ctx, x, y + 8, L.cardW, L.cardH, 26); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    u.rr(ctx, x, y, L.cardW, L.cardH, 26);
    const gr = ctx.createLinearGradient(0, y, 0, y + L.cardH);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#dfe6ff');
    ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = stateCol || '#8f7bff'; ctx.stroke();
    const cy = y + L.cardH / 2 + 3;
    if (hide) { u.text(ctx, '?', L.cx, cy, { size: L.fs, color: '#2a2366', weight: 900 }); return; }
    const left = qText(q);
    ctx.save(); ctx.font = '900 ' + L.fs + 'px Heebo, Arial, sans-serif';
    const wl = ctx.measureText(left + ' ').width, wr = ctx.measureText(typed || '?').width;
    ctx.restore();
    const sx = L.cx - (wl + wr) / 2;
    u.text(ctx, left, sx, cy, { size: L.fs, color: '#2a2366', weight: 900, align: 'left', dir: 'ltr' });
    const blink = typed ? 1 : 0.55 + 0.45 * Math.sin(t * 6);
    u.text(ctx, typed || '?', sx + wl, cy, { size: L.fs, color: typed ? '#6a3cff' : '#ff4fa3', weight: 900, align: 'left', dir: 'ltr', alpha: blink });
  }
  function drawBubble(u, ctx, x, y, r, val, col, st, t, keyLbl) {
    let dx = 0, sc = 1;
    if (st === 'bad') dx = Math.sin(t * 50) * 5;
    if (st === 'good') sc = 1.12;
    if (st === 'dim') ctx.globalAlpha = 0.35;
    x += dx;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    u.circle(ctx, 0, 7, r); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
    if (st === 'good') { ctx.shadowColor = '#b6ff7a'; ctx.shadowBlur = 30; }
    u.circle(ctx, 0, 0, r);
    const c = st === 'good' ? '#5be35b' : st === 'bad' ? '#ff4d4d' : col;
    const gr = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    gr.addColorStop(0, GK.U.shade(c, 0.55)); gr.addColorStop(0.7, c); gr.addColorStop(1, GK.U.shade(c, -0.35));
    ctx.fillStyle = gr; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.45, r * 0.32, r * 0.17, -0.5, 0, Math.PI * 2); ctx.fill();
    const s = String(val), fs = r * (s.length >= 3 ? 0.62 : 0.8);
    u.text(ctx, s, 0, 3, { size: fs, color: '#ffffff', weight: 900, stroke: 'rgba(20,10,60,.75)', strokeW: 5, dir: 'ltr' });
    if (keyLbl) u.text(ctx, keyLbl, r * 0.72, r * 0.72, { size: 14, color: '#ffffff', weight: 800, stroke: 'rgba(0,0,0,.55)', strokeW: 4, dir: 'ltr' });
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  // הענן הבזקי — הקמע: שמח, עצוב או רגיל
  function drawCloud(u, ctx, x, y, s, mood, t) {
    const bob = Math.sin(t * 2.2) * s * 0.06;
    y += bob;
    ctx.save(); ctx.translate(x, y);
    // ברק מתחת לענן
    ctx.fillStyle = mood < 0 ? '#9aa6c8' : '#ffe14d';
    ctx.beginPath(); ctx.moveTo(-s * 0.1, s * 0.3); ctx.lineTo(s * 0.18, s * 0.3); ctx.lineTo(s * 0.02, s * 0.62); ctx.lineTo(s * 0.2, s * 0.62); ctx.lineTo(-s * 0.16, s * 1.05); ctx.lineTo(-s * 0.02, s * 0.72); ctx.lineTo(-s * 0.2, s * 0.72); ctx.closePath(); ctx.fill();
    const body = mood < 0 ? '#c6cde6' : '#ffffff';
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    for (const [cx, cy, r] of [[-0.42, 0.08, 0.32], [0, -0.12, 0.45], [0.42, 0.06, 0.34], [0.18, 0.2, 0.3], [-0.2, 0.22, 0.3]]) { u.circle(ctx, cx * s, cy * s + s * 0.06, r * s); ctx.fill(); }
    ctx.fillStyle = body;
    for (const [cx, cy, r] of [[-0.42, 0.08, 0.32], [0, -0.12, 0.45], [0.42, 0.06, 0.34], [0.18, 0.2, 0.3], [-0.2, 0.22, 0.3]]) { u.circle(ctx, cx * s, cy * s, r * s); ctx.fill(); }
    // פנים
    const blink = (t % 3.4) < 0.12;
    ctx.fillStyle = '#2a2366';
    for (const sx of [-0.18, 0.18]) {
      if (blink) ctx.fillRect(sx * s - s * 0.06, -s * 0.05, s * 0.12, s * 0.03);
      else { u.circle(ctx, sx * s, -s * 0.04, s * 0.065); ctx.fill(); ctx.fillStyle = '#fff'; u.circle(ctx, sx * s + s * 0.02, -s * 0.06, s * 0.022); ctx.fill(); ctx.fillStyle = '#2a2366'; }
    }
    ctx.fillStyle = 'rgba(255,120,160,.5)';
    u.circle(ctx, -s * 0.3, s * 0.07, s * 0.06); ctx.fill(); u.circle(ctx, s * 0.3, s * 0.07, s * 0.06); ctx.fill();
    ctx.strokeStyle = '#2a2366'; ctx.lineWidth = s * 0.035; ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood > 0) ctx.arc(0, s * 0.06, s * 0.13, 0.15, Math.PI - 0.15);
    else if (mood < 0) ctx.arc(0, s * 0.2, s * 0.1, Math.PI + 0.3, -0.3);
    else { ctx.moveTo(-s * 0.07, s * 0.12); ctx.lineTo(s * 0.07, s * 0.12); }
    ctx.stroke();
    if (mood < 0) { ctx.fillStyle = '#7fc8ff'; for (let k = 0; k < 3; k++) { const ph = ((t * 1.5 + k / 3) % 1); u.circle(ctx, (k - 1) * s * 0.25, s * (0.45 + ph * 0.5), s * 0.035); ctx.fill(); } }
    if (mood > 0) { ctx.fillStyle = '#fff27a'; for (let k = 0; k < 4; k++) { const a = t * 3 + k * 1.57; u.circle(ctx, Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.5 - s * 0.1, s * 0.04); ctx.fill(); } }
    ctx.restore();
  }
  function drawFuse(g, ctx, frac, t) {
    const x = 150, y = 46, w = 500, h = 22;
    g.rr(ctx, x, y, w, h, 11); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    const fw = Math.max(0, w * frac);
    if (fw > 2) {
      g.rr(ctx, x, y, fw, h, 11);
      const c = frac > 0.5 ? '#5be35b' : frac > 0.25 ? '#ffd23f' : '#ff5a4d';
      const gr = ctx.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, GK.U.shade(c, 0.4)); gr.addColorStop(1, c);
      ctx.fillStyle = gr; ctx.fill();
      // ניצוץ בקצה הפתיל
      const sx = x + fw, sy = y + h / 2, r = 9 + Math.sin(t * 30) * 3;
      ctx.save(); ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#fff7b0'; g.circle(ctx, sx, sy, r); ctx.fill();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2;
      for (let k = 0; k < 6; k++) { const a = k * 1.047 + t * 8; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); ctx.lineTo(sx + Math.cos(a) * r * 1.8, sy + Math.sin(a) * r * 1.8); ctx.stroke(); }
      ctx.restore();
    }
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.35)'; g.rr(ctx, x, y, w, h, 11); ctx.stroke();
  }
  function drawHeart(g, ctx, x, y, s, full) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 20, s / 20);
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -4, -8, -16, 0, -8); ctx.bezierCurveTo(8, -16, 14, -4, 0, 6); ctx.closePath();
    ctx.fillStyle = full ? '#ff4f7a' : 'rgba(255,255,255,.18)'; ctx.fill();
    if (full) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-5, -7, 3, 2, -0.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function drawRocket(g, ctx, x, y, col, t, stun) {
    ctx.save(); ctx.translate(x, y);
    if (stun) ctx.rotate(Math.sin(t * 20) * 0.2);
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(-30 - Math.random() * 10, 0); ctx.lineTo(-18, 6); ctx.fill();
    g.rr(ctx, -20, -11, 34, 22, 10); ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -11); ctx.quadraticCurveTo(30, 0, 14, 11); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
    g.circle(ctx, 2, 0, 6); ctx.fillStyle = '#bff0ff'; ctx.fill(); ctx.strokeStyle = '#2a2366'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  function drawRace(g, ctx, S, t) {
    const x0 = 70, x1 = 730;
    for (let i = 0; i < 2; i++) {
      const y = 30 + i * 36;
      g.rr(ctx, x0 - 20, y - 14, x1 - x0 + 50, 28, 14); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      for (let k = 1; k < GOAL; k++) { ctx.fillRect(x0 + (x1 - x0) * k / GOAL - 1, y - 6, 2, 12); }
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { ctx.fillStyle = (r + c) % 2 ? '#ffffff' : '#222'; ctx.fillRect(x1 + 6 + c * 7, y - 14 + r * 7, 7, 7); }
      const P = S.p[i];
      drawRocket(g, ctx, x0 + (x1 - x0) * P.run, y, PCOL[i], t, P.stun > 0);
    }
  }
  function drawStun(g, ctx, x, y, t) {
    for (let k = 0; k < 4; k++) {
      const a = t * 5 + k * 1.57;
      g.text(ctx, '★', x + Math.cos(a) * 60, y + Math.sin(a) * 16, { size: 22, color: '#ffe14d', dir: 'ltr' });
    }
  }
  function drawSide(g, ctx, S, pi, t) {
    const P = S.p[pi], L = S.L[pi], intro = S.phase === 'intro';
    const fl = P.flash, stateCol = fl ? (fl.ok ? '#5be35b' : '#ff4d4d') : S.two ? PCOL[pi] : null;
    drawCard(g, ctx, L, P.q, S.two ? '' : P.typed, stateCol, t, intro);
    for (let s = 0; s < 4; s++) {
      const p = slotPos(L, s);
      let st = null;
      if (fl) { if (s === fl.okSlot && (fl.ok || P.lock)) st = 'good'; else if (s === fl.slot && !fl.ok) st = 'bad'; else st = 'dim'; }
      if (P.stun > 0 && !fl) st = 'dim';
      const lbl = g.touch ? null : S.two ? (pi === 0 ? ['W', 'D', 'S', 'A'][s] : ['↑', '→', '↓', '←'][s]) : null;
      drawBubble(g, ctx, p.x, p.y, L.r, intro ? '?' : P.q.opts[s], SLOT_COL[s], st, t, lbl);
    }
    if (P.stun > 0) drawStun(g, ctx, L.cx, L.dy, t);
  }

  const T = {
    he: { title: 'חשבון בזק', tagline: 'תענה מהר לפני שהפתיל נשרף!', help: ['תרגיל מופיע — בחר את התשובה הנכונה מתוך 4', 'חצים / WASD בוחרים בועה, או הקלד את המספר במקלדת', 'רצף תשובות נכונות = בונוס. 3 טעויות והמשחק נגמר', '2 שחקנים: מרוץ! שחקן 1 עם WASD, שחקן 2 עם החצים. טעות = הקפאה קצרה'], helpTouch: ['תרגיל מופיע — הקש על התשובה הנכונה', 'רצף תשובות נכונות = בונוס. 3 טעויות והמשחק נגמר', '2 שחקנים: כל אחד מקיש בצד שלו של המסך'], streakMsg: 'רצף של {n}! 🔥', faster: 'מהירות {n}!', timeUp: 'נגמר הזמן!', summary: 'תשובות נכונות: {n} · הרצף הכי ארוך: {s}', streak: 'רצף', speed: 'מהירות' },
    en: { title: 'Math Blitz', tagline: 'Answer before the fuse burns out!', help: ['A sum appears — pick the right answer out of 4', 'Arrows / WASD pick a bubble, or type the number', 'Right answers in a row = bonus. 3 mistakes and it is over', '2 players: a race! Player 1 uses WASD, player 2 the arrows. A mistake freezes you briefly'], helpTouch: ['A sum appears — tap the right answer', 'Right answers in a row = bonus. 3 mistakes and it is over', '2 players: each taps on their own half'], streakMsg: '{n} in a row! 🔥', faster: 'Speed {n}!', timeUp: "Time's up!", summary: 'Correct: {n} · Longest streak: {s}', streak: 'Streak', speed: 'Speed' },
    ar: { title: 'حساب البرق', tagline: 'أجب قبل أن يحترق الفتيل!', help: ['تظهر مسألة — اختر الإجابة الصحيحة من 4', 'الأسهم / WASD لاختيار فقاعة، أو اكتب الرقم', 'إجابات صحيحة متتالية = مكافأة. 3 أخطاء وتنتهي اللعبة', 'لاعبان: سباق! اللاعب 1 بـ WASD واللاعب 2 بالأسهم. الخطأ يجمّدك قليلاً'], helpTouch: ['تظهر مسألة — المس الإجابة الصحيحة', 'إجابات صحيحة متتالية = مكافأة. 3 أخطاء وتنتهي اللعبة', 'لاعبان: كل واحد يلمس نصفه من الشاشة'], streakMsg: '{n} متتالية! 🔥', faster: 'السرعة {n}!', timeUp: 'انتهى الوقت!', summary: 'صحيحة: {n} · أطول سلسلة: {s}', streak: 'سلسلة', speed: 'السرعة' },
    es: { title: 'Mate Relámpago', tagline: '¡Responde antes de que se queme la mecha!', help: ['Aparece una cuenta: elige la respuesta correcta de 4', 'Flechas / WASD eligen una burbuja, o escribe el número', 'Aciertos seguidos = bonus. 3 errores y se acaba', '2 jugadores: ¡carrera! El 1 usa WASD y el 2 las flechas. Un error te congela un momento'], helpTouch: ['Aparece una cuenta: toca la respuesta correcta', 'Aciertos seguidos = bonus. 3 errores y se acaba', '2 jugadores: cada uno toca en su mitad'], streakMsg: '¡{n} seguidas! 🔥', faster: '¡Velocidad {n}!', timeUp: '¡Se acabó el tiempo!', summary: 'Aciertos: {n} · Mejor racha: {s}', streak: 'Racha', speed: 'Velocidad' },
    fr: { title: 'Calcul Éclair', tagline: 'Réponds avant que la mèche brûle !', help: ['Un calcul apparaît : choisis la bonne réponse parmi 4', 'Flèches / WASD choisissent une bulle, ou tape le nombre', 'Bonnes réponses à la suite = bonus. 3 erreurs et c’est fini', '2 joueurs : une course ! Joueur 1 avec WASD, joueur 2 avec les flèches. Une erreur te gèle un instant'], helpTouch: ['Un calcul apparaît : touche la bonne réponse', 'Bonnes réponses à la suite = bonus. 3 erreurs et c’est fini', '2 joueurs : chacun touche sa moitié'], streakMsg: '{n} à la suite ! 🔥', faster: 'Vitesse {n} !', timeUp: 'Temps écoulé !', summary: 'Bonnes réponses : {n} · Meilleure série : {s}', streak: 'Série', speed: 'Vitesse' },
    pt: { title: 'Conta Relâmpago', tagline: 'Responda antes que o pavio queime!', help: ['Aparece uma conta: escolha a resposta certa entre 4', 'Setas / WASD escolhem uma bolha, ou digite o número', 'Acertos seguidos = bônus. 3 erros e acabou', '2 jogadores: corrida! O 1 usa WASD e o 2 as setas. Um erro congela você um pouco'], helpTouch: ['Aparece uma conta: toque na resposta certa', 'Acertos seguidos = bônus. 3 erros e acabou', '2 jogadores: cada um toca na sua metade'], streakMsg: '{n} seguidas! 🔥', faster: 'Velocidade {n}!', timeUp: 'Acabou o tempo!', summary: 'Acertos: {n} · Maior sequência: {s}', streak: 'Sequência', speed: 'Velocidade' },
    ru: { title: 'Молния-счёт', tagline: 'Ответь, пока не сгорел фитиль!', help: ['Появляется пример — выбери верный ответ из 4', 'Стрелки / WASD выбирают пузырь, или набери число', 'Верные ответы подряд = бонус. 3 ошибки — конец игры', '2 игрока: гонка! Игрок 1 — WASD, игрок 2 — стрелки. Ошибка ненадолго замораживает'], helpTouch: ['Появляется пример — нажми верный ответ', 'Верные ответы подряд = бонус. 3 ошибки — конец игры', '2 игрока: каждый нажимает на своей половине'], streakMsg: '{n} подряд! 🔥', faster: 'Скорость {n}!', timeUp: 'Время вышло!', summary: 'Верно: {n} · Лучшая серия: {s}', streak: 'Серия', speed: 'Скорость' },
    de: { title: 'Blitzrechnen', tagline: 'Antworte, bevor die Lunte abbrennt!', help: ['Eine Aufgabe erscheint — wähle die richtige von 4 Antworten', 'Pfeile / WASD wählen eine Blase, oder tippe die Zahl', 'Richtige Antworten in Folge = Bonus. 3 Fehler und es ist vorbei', '2 Spieler: ein Rennen! Spieler 1 mit WASD, Spieler 2 mit den Pfeilen. Ein Fehler friert dich kurz ein'], helpTouch: ['Eine Aufgabe erscheint — tippe die richtige Antwort', 'Richtige Antworten in Folge = Bonus. 3 Fehler und es ist vorbei', '2 Spieler: jeder tippt auf seiner Hälfte'], streakMsg: '{n} in Folge! 🔥', faster: 'Tempo {n}!', timeUp: 'Zeit um!', summary: 'Richtig: {n} · Längste Serie: {s}', streak: 'Serie', speed: 'Tempo' },
  };

  GK.register('math-blitz', {
    w: W, h: H, bg: '#2c1a6b', accent: '#ffd23f',
    modes: ['1p', '2p'],
    diffs: true,
    text: T,

    setup(g) { g.s = { wins: [0, 0] }; },

    init(g) {
      const wins = g.s && g.s.wins ? g.s.wins : [0, 0];
      const two = g.mode === '2p' && !g.demo;
      const S = g.s = { wins, two, phase: g.demo ? 'play' : 'intro', introT: 0, t: 0, lives: LIVES, speed: 1, heartPop: 0, winner: -1 };
      S.L = layout(S, two);
      S.p = two ? [newPlayer(g, 0), newPlayer(g, 1)] : [newPlayer(g, 0)];
      S.tMax = S.tLeft = tmax(g);
      if (g.demo) { S.p[0].q = { a: 7, b: 8, op: '×', ans: 56, opts: [54, 56, 63, 48] }; }
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      if (S.heartPop > 0) S.heartPop = Math.max(0, S.heartPop - 0.05);
      if (S.phase === 'intro') {
        const k = Math.floor(S.introT / 40);
        if (S.introT % 40 === 0 && k < 3) g.tone({ f: 520, dur: 0.1, type: 'triangle', vol: 0.15 });
        if (++S.introT >= 120) { S.phase = 'play'; g.tone({ f: 1040, dur: 0.22, type: 'triangle', vol: 0.18 }); }
      }
      for (const P of S.p) {
        if (P.stun > 0) P.stun--;
        if (P.moodT > 0 && --P.moodT === 0) P.mood = 0;
        if (P.flash) P.flash.t++;
        const target = Math.min(1, P.correct / GOAL);
        P.run += (target - P.run) * 0.12;
      }
      if (!S.two && S.phase === 'play' && !S.p[0].lock) {
        S.tLeft--;
        const sec = Math.ceil(S.tLeft / 60);
        if (S.tLeft > 0 && S.tLeft % 60 === 0 && sec <= 3) g.sfx('tick', { p: 1.3 });
        if (S.tLeft <= 0) loseLife(g, 'time');
      }
      if (S.two) g.hud([[g.t('p1'), S.p[0].correct + '/' + GOAL + '  🏆' + S.wins[0], PCOL[0]], [g.t('p2'), S.p[1].correct + '/' + GOAL + '  🏆' + S.wins[1], PCOL[1]]]);
      else { const b = g.getBest(); g.hud([[g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)], [g.t('speed'), S.speed]]); }
    },
    idle(g) { if (g.s) g.s.t += 1 / 60; },

    bot(g) { const S = g.s; for (let i = 0; i < S.p.length; i++) botFor(g, i); },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.two) {
        if (KP1[c] !== undefined) { const P = S.p[0]; answer(g, 0, P.q.opts[KP1[c]], KP1[c]); }
        else if (KP2[c] !== undefined) { const P = S.p[1]; answer(g, 1, P.q.opts[KP2[c]], KP2[c]); }
        return;
      }
      const m = /^(Digit|Numpad)(\d)$/.exec(c);
      if (m) return typeDigit(g, m[2]);
      if (c === 'Backspace') { const P = S.p[0]; if (P.typed) { P.typed = P.typed.slice(0, -1); g.sfx('tick', { p: 0.8 }); } return; }
      if ((c === 'Enter' || c === 'NumpadEnter') && S.p[0].typed) return answer(g, 0, +S.p[0].typed, null);
      if (K1[c] !== undefined && !e.repeat) { const P = S.p[0]; answer(g, 0, P.q.opts[K1[c]], K1[c]); }
    },

    onPointer(g, type, p) {
      if (type !== 'down') return;
      const S = g.s;
      for (let pi = 0; pi < S.p.length; pi++) {
        const L = S.L[pi];
        for (let s = 0; s < 4; s++) {
          const q = slotPos(L, s);
          if (Math.hypot(p.x - q.x, p.y - q.y) <= L.r + 8) return answer(g, pi, S.p[pi].q.opts[s], s);
        }
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S || !S.p) return;
      const t = S.t;
      drawBg(g, ctx, W, H, t);
      if (S.two) {
        ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
        ctx.beginPath(); ctx.moveTo(W / 2, 100); ctx.lineTo(W / 2, H - 20); ctx.stroke(); ctx.setLineDash([]);
        drawRace(g, ctx, S, t);
        drawSide(g, ctx, S, 0, t); drawSide(g, ctx, S, 1, t);
        if (S.phase === 'done' && S.winner >= 0) g.text(ctx, g.t('wins', { name: g.t(S.winner ? 'p2' : 'p1') }), S.L[S.winner].cx, 290, { size: 40, color: '#fff27a', stroke: 'rgba(0,0,0,.6)', strokeW: 7 });
      } else {
        const P = S.p[0];
        drawFuse(g, ctx, S.phase === 'intro' ? 1 : Math.max(0, S.tLeft / S.tMax), t);
        for (let i = 0; i < LIVES; i++) { const pop = i === S.lives ? S.heartPop : 0; drawHeart(g, ctx, 700 + i * 30, 58, 26 * (1 + pop * 0.6), i < S.lives); }
        drawSide(g, ctx, S, 0, t);
        drawCloud(g, ctx, 108, 430, 74, P.mood, t);
        if (P.streak >= 2) {
          const fl = Math.min(P.streak, 15);
          g.text(ctx, '🔥 ' + P.streak, 690, 430, { size: 28 + fl, color: '#ffb547', stroke: 'rgba(0,0,0,.5)', strokeW: 5, dir: 'ltr' });
          g.text(ctx, g.t('streak'), 690, 470, { size: 18, color: 'rgba(255,255,255,.75)' });
        }
        if (!g.touch && !g.demo) g.text(ctx, '0-9 ⌨', W / 2, 584, { size: 14, color: 'rgba(255,255,255,.4)', dir: 'ltr' });
      }
      if (S.phase === 'intro') {
        const k = 3 - Math.floor(S.introT / 40), ph = (S.introT % 40) / 40;
        g.text(ctx, String(Math.max(1, k)), W / 2, 300, { size: 120 * (1.3 - ph * 0.4), color: '#ffffff', alpha: 1 - ph * 0.6, stroke: 'rgba(60,20,120,.7)', strokeW: 10, dir: 'ltr' });
      }
    },

    cover(ctx, w, h, k) {
      drawBg(k, ctx, w, h, 3);
      const L = { cx: w * 0.55, cardY: 70, cardW: 520, cardH: 130, dy: 360, ox: 175, oy: 100, r: 64, fs: 76 };
      drawCard(k, ctx, L, { a: 7, b: 8, op: '×', ans: 56 }, '', '#ffd23f', 0.4, false);
      const vals = [54, 56, 63, 48];
      for (let s = 0; s < 4; s++) drawBubble(k, ctx, L.cx + DIA[s][0] * L.ox, L.dy + DIA[s][1] * L.oy, L.r, vals[s], SLOT_COL[s], s === 1 ? 'good' : null, 0, null);
      drawCloud(k, ctx, 150, 330, 110, 1, 0.5);
      ctx.save(); ctx.globalAlpha = 0.9;
      for (let i = 0; i < 12; i++) { const a = i * 0.52; ctx.fillStyle = ['#fff27a', '#ffffff', '#8be04e'][i % 3]; k.circle(ctx, L.cx + L.ox + Math.cos(a) * (90 + (i % 3) * 14), L.dy + Math.sin(a) * (80 + (i % 2) * 12), 4 + (i % 3) * 2); ctx.fill(); }
      ctx.restore();
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    },
  });
})();
