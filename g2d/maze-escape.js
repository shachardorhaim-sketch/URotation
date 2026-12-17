// ============================================================
//  מבוך המפתח — משחק 2D של URotation (המנוע: g2d/kit.js)
//  האוגר פיפ צריך לאסוף את המפתח ולהגיע לדלת לפני שהזמן נגמר. המבוכים אקראיים בכל משחק.
//  30 שלבים: המבוך גדל, ובהמשך יש ערפל (רואים רק ליד הפנס), דלתות חד-כיווניות וג'לים שזזים.
//  כל מבוך נבדק: מכל משבצת אפשר להגיע לכל משבצת (גם עם הדלתות החד-כיווניות), כך שאי אפשר להיתקע.
// ============================================================
(function () {
  'use strict';
  const LEVELS = 30;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], OPP = [2, 3, 0, 1];
  const SPEED = 1 / 9, SLIME_SPEED = 1 / 16;
  const KEYDIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  const SLIME_COL = [['#7cf27c', '#2fa84a'], ['#ff8fd0', '#c2408f'], ['#7fd6ff', '#2a86c2'], ['#ffd36b', '#c68a12'], ['#c49bff', '#7a4ad1']];

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function levelSpec(n) {
    return {
      cols: Math.min(21, 7 + Math.floor((n - 1) * 0.5)),
      rows: Math.min(14, 5 + Math.floor((n - 1) * 0.33)),
      fog: n >= 6 && (n % 2 === 0 || n >= 21),
      oneway: n >= 10 ? Math.min(9, 2 + Math.floor((n - 10) / 2)) : 0,
      slimes: n >= 14 ? Math.min(5, 1 + Math.floor((n - 14) / 4)) : 0,
      braid: n >= 10 ? 0.14 : 0.06,
    };
  }

  // ----- בניית מבוך -----
  // open[i] = ביטים של כיוונים פתוחים; block[i] = כיוונים שאסור לצאת אליהם (דלת חד-כיוונית)
  function build(n, seed) {
    const L = levelSpec(n), C = L.cols, Rr = L.rows, N = C * Rr;
    for (let a = 0; a < 60; a++) {
      const R = rng(seed + a * 7919);
      const open = new Uint8Array(N), block = new Uint8Array(N), seen = new Uint8Array(N);
      const nb = (i, d) => { const x = i % C + DX[d], y = ((i / C) | 0) + DY[d]; return x >= 0 && y >= 0 && x < C && y < Rr ? y * C + x : -1; };
      // רקורסיה לאחור (מחסנית)
      const st = [Math.floor(R() * N)]; seen[st[0]] = 1;
      while (st.length) {
        const c = st[st.length - 1], ds = [];
        for (let d = 0; d < 4; d++) { const j = nb(c, d); if (j >= 0 && !seen[j]) ds.push(d); }
        if (!ds.length) { st.pop(); continue; }
        const d = ds[Math.floor(R() * ds.length)], j = nb(c, d);
        open[c] |= 1 << d; open[j] |= 1 << OPP[d]; seen[j] = 1; st.push(j);
      }
      // פותחים כמה קירות במבוי סתום כדי שיהיו לולאות
      for (let i = 0; i < N; i++) {
        let k = 0; for (let d = 0; d < 4; d++) if (open[i] & (1 << d)) k++;
        if (k === 1 && R() < L.braid * 3) {
          const ds = []; for (let d = 0; d < 4; d++) { const j = nb(i, d); if (j >= 0 && !(open[i] & (1 << d))) ds.push(d); }
          if (ds.length) { const d = ds[Math.floor(R() * ds.length)], j = nb(i, d); open[i] |= 1 << d; open[j] |= 1 << OPP[d]; }
        }
      }
      const M = { C, R: Rr, N, open, block, nb, L };
      // התחלה בפינה, דלת הכי רחוקה, מפתח רחוק משניהם
      const corners = [0, C - 1, N - C, N - 1];
      M.start = corners[Math.floor(R() * 4)];
      let ds = dist(M, M.start);
      let far = 0; for (let i = 0; i < N; i++) if (ds[i] > ds[far]) far = i;
      M.door = far;
      const dd = dist(M, M.door);
      const cand = []; for (let i = 0; i < N; i++) if (i !== M.start && i !== M.door) cand.push([i, Math.min(ds[i], dd[i]) * 2 + ds[i] + dd[i]]);
      cand.sort((p, q) => q[1] - p[1]);
      M.key = cand[Math.floor(R() * Math.min(5, cand.length))][0];
      // דלתות חד-כיווניות רק כשהמבוך נשאר "מחובר בשני הכיוונים"
      M.gates = [];
      for (let t = 0; t < 400 && M.gates.length < L.oneway; t++) {
        const i = Math.floor(R() * N), d = Math.floor(R() * 4), j = nb(i, d);
        if (j < 0 || !(open[i] & (1 << d)) || (block[j] & (1 << OPP[d])) || (block[i] & (1 << d))) continue;
        if ([i, j].some(c => c === M.start || c === M.door || c === M.key)) continue;
        block[j] |= 1 << OPP[d];          // מ-i ל-j מותר, מ-j חזרה ל-i אסור
        if (strong(M)) M.gates.push([i, d]); else block[j] &= ~(1 << OPP[d]);
      }
      if (M.gates.length < L.oneway) continue;
      const fwd = dist(M, M.start), k2 = dist(M, M.key);
      M.par = fwd[M.key] + k2[M.door];
      if (M.par < (C + Rr) * 0.8) continue;
      // ג'לים: רחוק מההתחלה
      M.slimes = [];
      const far2 = []; for (let i = 0; i < N; i++) if (fwd[i] >= 6 && i !== M.key && i !== M.door) far2.push(i);
      for (let s = 0; s < L.slimes && far2.length; s++) M.slimes.push(far2.splice(Math.floor(R() * far2.length), 1)[0]);
      return M;
    }
    return null;
  }
  const canGo = (M, i, d) => (M.open[i] & (1 << d)) && !(M.block[i] & (1 << d));
  function dist(M, from, rev) {
    const D = new Int16Array(M.N).fill(-1), q = [from];
    D[from] = 0;
    for (let h = 0; h < q.length; h++) {
      const c = q[h];
      for (let d = 0; d < 4; d++) {
        const j = M.nb(c, d);
        if (j < 0 || D[j] >= 0) continue;
        if (rev ? !canGo(M, j, OPP[d]) || !(M.open[c] & (1 << d)) : !canGo(M, c, d)) continue;
        D[j] = D[c] + 1; q.push(j);
      }
    }
    return D;
  }
  function strong(M) {
    const a = dist(M, 0), b = dist(M, 0, true);
    for (let i = 0; i < M.N; i++) if (a[i] < 0 || b[i] < 0) return false;
    return true;
  }
  // הכיוון הראשון במסלול הקצר מ-from אל to (או -1), עם עלות נוספת למשבצות מסוכנות
  function firstStep(M, from, to, danger) {
    const prev = new Int16Array(M.N).fill(-1), D = new Float32Array(M.N).fill(1e9);
    D[from] = 0;
    const q = [from];
    for (let h = 0; h < q.length; h++) {
      const c = q[h];
      for (let d = 0; d < 4; d++) {
        if (!canGo(M, c, d)) continue;
        const j = M.nb(c, d), w = D[c] + 1 + (danger && danger[j] ? 8 : 0);
        if (w < D[j]) { D[j] = w; prev[j] = c; q.push(j); }
      }
    }
    if (D[to] >= 1e9 || to === from) return -1;
    let c = to;
    while (prev[c] !== from) c = prev[c];
    for (let d = 0; d < 4; d++) if (M.nb(from, d) === c) return d;
    return -1;
  }
  function pathTo(M, from, to) {
    const prev = new Int16Array(M.N).fill(-1), q = [from], seen = new Uint8Array(M.N);
    seen[from] = 1;
    for (let h = 0; h < q.length; h++) { const c = q[h]; if (c === to) break; for (let d = 0; d < 4; d++) { if (!canGo(M, c, d)) continue; const j = M.nb(c, d); if (!seen[j]) { seen[j] = 1; prev[j] = c; q.push(j); } } }
    if (!seen[to]) return null;
    const p = []; for (let c = to; c !== from; c = prev[c]) p.unshift(c);
    return p;
  }

  // ----- מצב -----
  function makeState(g, M) {
    const c = Math.floor(Math.min(760 / M.C, 548 / M.R));
    const S = {
      M, c, ox: Math.round((g.W - c * M.C) / 2), oy: Math.round((g.H - c * M.R) / 2 + 4),
      cell: M.start, mv: null, face: 1, want: -1, wantT: 0, run: -1, route: null, hasKey: false, hearts: 3, inv: 0,
      time: Math.ceil(M.par * SPEED ** -1 / 60 * (M.L.fog ? 3 : 2.2) + 8 + M.L.slimes * 3), t: 0, done: false, doorOpen: 0,
      seen: new Uint8Array(M.N), sw: null, bump: 0, botT: 0, keyT: 0, hurt: 0,
    };
    S.time0 = S.time;
    S.slimes = M.slimes.map((i, k) => ({ cell: i, mv: null, last: -1, col: SLIME_COL[k % SLIME_COL.length], ph: k * 1.7 }));
    look(S);
    return S;
  }
  const cxOf = (S, i) => S.ox + (i % S.M.C + 0.5) * S.c;
  const cyOf = (S, i) => S.oy + (((i / S.M.C) | 0) + 0.5) * S.c;
  function posOf(S, o) {
    if (!o.mv) return [cxOf(S, o.cell), cyOf(S, o.cell)];
    const p = o.mv.p, a = o.mv.from, b = o.mv.to;
    return [cxOf(S, a) + (cxOf(S, b) - cxOf(S, a)) * p, cyOf(S, a) + (cyOf(S, b) - cyOf(S, a)) * p];
  }
  function look(S) {
    const M = S.M, x0 = S.cell % M.C, y0 = (S.cell / M.C) | 0;
    for (let i = 0; i < M.N; i++) { const dx = i % M.C - x0, dy = ((i / M.C) | 0) - y0; if (dx * dx + dy * dy <= 6) S.seen[i] = 1; }
  }

  // ----- תזוזת השחקן -----
  function chooseDir(g, S) {
    const M = S.M, i = S.cell;
    if (S.route && S.route.length) {
      const nx = S.route[0];
      for (let d = 0; d < 4; d++) if (M.nb(i, d) === nx && canGo(M, i, d)) return d;
      S.route = null;
    }
    const ax = g.axis();
    if (ax.x || ax.y) {
      const ds = [];
      if (ax.y) ds.push(ax.y < 0 ? 0 : 2);
      if (ax.x) ds.push(ax.x < 0 ? 3 : 1);
      if (S.want >= 0 && ds.includes(S.want)) ds.unshift(S.want);
      for (const d of ds) if (canGo(M, i, d)) { S.want = -1; S.run = -1; return d; }
    }
    if (S.want >= 0 && canGo(M, i, S.want)) { const d = S.want; S.want = -1; return d; }
    if (S.run >= 0) {
      if (canGo(M, i, S.run)) return S.run;
      const ex = []; for (let d = 0; d < 4; d++) if (d !== OPP[S.run] && canGo(M, i, d)) ex.push(d);
      if (ex.length === 1) { S.run = ex[0]; return ex[0]; }
      S.run = -1;
    }
    return -1;
  }
  function tryWalk(g, S) {
    const d = chooseDir(g, S);
    if (d < 0) return;
    const j = S.M.nb(S.cell, d);
    S.mv = { from: S.cell, to: j, p: 0, d };
    if (d === 1) S.face = 1; else if (d === 3) S.face = -1;
    if (S.route && S.route[0] === j) S.route.shift();
  }
  function arrive(g, S) {
    const M = S.M;
    look(S);
    if (!(S.t % 2)) g.tone({ f: 300 + (S.cell % 5) * 30, dur: 0.03, type: 'triangle', vol: 0.04 });
    if (!S.hasKey && S.cell === M.key) {
      S.hasKey = true; S.keyT = 1;
      g.sfx('coin');
      g.burst(cxOf(S, M.key), cyOf(S, M.key), { n: 22, color: ['#ffd84d', '#fff3a0', '#ffffff'], speed: 4, life: 40, gravity: 0 });
      g.float(cxOf(S, M.key), cyOf(S, M.key) - 20, '🔑', { size: 30 });
      if (!g.demo) g.msg(g.t('gotKey'), 1100, '#ffd84d');
    }
    if (S.cell === M.door) {
      if (S.hasKey) win(g, S);
      else if (!S.lockT) { S.lockT = 60; g.sfx('error'); if (!g.demo) g.msg(g.t('needKey'), 1100); }
    }
  }
  function bonk(g, S) {
    if (S.inv > 0 || S.done) return;
    S.hearts--; S.inv = 90; S.hurt = 1;
    g.sfx('bounce'); g.shake(6); g.flash('#ff6b8a', 0.25);
    const [x, y] = posOf(S, S);
    g.burst(x, y, { n: 14, color: ['#ffffff', '#ffe0ea', '#ff8fab'], speed: 3.5, life: 26, gravity: 0 });
    g.float(x, y - 24, '💥', { size: 28 });
    // נרתעים אחורה למשבצת הקודמת
    if (S.mv) { S.mv = { from: S.mv.to, to: S.mv.from, p: 1 - S.mv.p, d: OPP[S.mv.d] }; }
    S.route = null; S.run = -1; S.want = -1;
    if (S.hearts <= 0) lose(g, S, 'slimed');
  }
  function win(g, S) {
    S.done = true; S.won = true; S.doorOpen = 0.01;
    if (g.demo) return;
    g.sfx('win');
    g.burst(cxOf(S, S.M.door), cyOf(S, S.M.door), { n: 40, color: ['#ffd84d', '#7ef0ff', '#ff8fd0', '#ffffff'], speed: 6, life: 60, gravity: 0.1 });
    const frac = S.time / S.time0, stars = frac > 0.5 ? 3 : frac > 0.25 ? 2 : 1;
    g.completeLevel(stars, { text: g.t('result', { s: Math.ceil(S.time) }), delay: 1100 });
  }
  function lose(g, S, why) {
    S.done = true;
    if (g.demo) return;
    g.end({ result: 'lose', score: null, title: g.t(why === 'time' ? 'outOfTime' : 'tooSlimy'), text: g.t('tryAgain'), delay: 900 });
  }
  function hud(g, S) {
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('time'), Math.max(0, Math.ceil(S.time)), S.time < 10 ? '#ff6b6b' : null], [g.t('lives'), '❤'.repeat(Math.max(0, S.hearts)) || '-'], [g.t('key'), S.hasKey ? '🔑' : '—']]);
  }

  // ----- ג'לים: מסתובבים במסדרונות -----
  function stepSlimes(S) {
    const M = S.M;
    for (const s of S.slimes) {
      if (s.mv) {
        s.mv.p += SLIME_SPEED;
        if (s.mv.p >= 1) { s.last = s.mv.from; s.cell = s.mv.to; s.mv = null; }
        continue;
      }
      const ds = [];
      for (let d = 0; d < 4; d++) if (canGo(M, s.cell, d) && M.nb(s.cell, d) !== s.last) ds.push(d);
      if (!ds.length) for (let d = 0; d < 4; d++) if (canGo(M, s.cell, d)) ds.push(d);
      if (!ds.length) continue;
      const d = ds[Math.floor(Math.random() * ds.length)];
      s.mv = { from: s.cell, to: M.nb(s.cell, d), p: 0, d };
    }
  }
  function stepAll(g, S, live) {
    S.t++;
    if (S.inv > 0) S.inv--;
    if (S.hurt > 0) S.hurt = Math.max(0, S.hurt - 0.05);
    if (S.keyT > 0) S.keyT = Math.max(0, S.keyT - 0.02);
    if (S.lockT > 0) S.lockT--;
    if (S.wantT > 0 && --S.wantT === 0) S.want = -1;
    if (S.doorOpen > 0 && S.doorOpen < 1) S.doorOpen = Math.min(1, S.doorOpen + 0.05);
    stepSlimes(S);
    if (S.done) return;
    if (live) {
      S.time -= 1 / 60;
      if (S.time <= 0) { S.time = 0; g.sfx('lose'); lose(g, S, 'time'); return; }
    }
    if (!S.mv) tryWalk(g, S);
    if (S.mv) {
      S.mv.p += SPEED;
      if (S.mv.p >= 1) { S.cell = S.mv.to; S.mv = null; arrive(g, S); if (!S.done) tryWalk(g, S); }
    }
    const [px, py] = posOf(S, S);
    for (const s of S.slimes) { const [sx, sy] = posOf(S, s); if (Math.hypot(px - sx, py - sy) < S.c * 0.62) { bonk(g, S); break; } }
  }

  // ----- ציור -----
  function drawMaze(g, ctx, S) {
    const M = S.M, c = S.c;
    // רצפה
    ctx.fillStyle = '#2b2142'; ctx.fillRect(S.ox - 8, S.oy - 8, c * M.C + 16, c * M.R + 16);
    for (let i = 0; i < M.N; i++) {
      const x = S.ox + (i % M.C) * c, y = S.oy + ((i / M.C) | 0) * c;
      ctx.fillStyle = ((i % M.C) + ((i / M.C) | 0)) % 2 ? '#e9dcc0' : '#f1e6cd';
      ctx.fillRect(x, y, c, c);
    }
    // הדלת והמפתח
    drawDoor(g, ctx, cxOf(S, M.door), cyOf(S, M.door), c, S.hasKey, S.doorOpen, S.t);
    if (!S.hasKey) drawKey(g, ctx, cxOf(S, M.key), cyOf(S, M.key) + Math.sin(S.t * 0.08) * c * 0.06, c * 0.7, S.t);
    // קירות: גדר שיחים
    const w = Math.max(5, c * 0.2);
    ctx.lineCap = 'round';
    const walls = [];
    for (let i = 0; i < M.N; i++) {
      const x = S.ox + (i % M.C) * c, y = S.oy + ((i / M.C) | 0) * c;
      if (!(M.open[i] & 1)) walls.push([x, y, x + c, y]);
      if (!(M.open[i] & 8)) walls.push([x, y, x, y + c]);
      if ((i % M.C) === M.C - 1 && !(M.open[i] & 2)) walls.push([x + c, y, x + c, y + c]);
      if (((i / M.C) | 0) === M.R - 1 && !(M.open[i] & 4)) walls.push([x, y + c, x + c, y + c]);
    }
    const stroke = (col, lw, dy) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (const [a, b, e, f] of walls) { ctx.moveTo(a, b + dy); ctx.lineTo(e, f + dy); } ctx.stroke(); };
    stroke('rgba(0,0,0,.22)', w, w * 0.35);
    stroke('#2f7d3a', w, 0);
    stroke('#52b04f', w * 0.55, -w * 0.12);
    // דלתות חד-כיווניות
    for (const [i, d] of M.gates) drawGate(g, ctx, S, i, d);
  }
  function drawGate(g, ctx, S, i, d) {
    const c = S.c, x = cxOf(S, i) + DX[d] * c * 0.5, y = cyOf(S, i) + DY[d] * c * 0.5;
    ctx.save(); ctx.translate(x, y); ctx.rotate(d * Math.PI / 2);
    // החץ מצביע לכיוון המותר (למעלה = d)
    ctx.fillStyle = 'rgba(155,93,229,.25)'; g.rr(ctx, -c * 0.42, -c * 0.16, c * 0.84, c * 0.32, c * 0.1); ctx.fill();
    ctx.strokeStyle = '#7b3fd0'; ctx.lineWidth = Math.max(2, c * 0.07); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const bob = Math.sin(S.t * 0.12) * c * 0.04;
    for (const k of [0, 1]) { ctx.beginPath(); ctx.moveTo(-c * 0.2, c * 0.1 - k * c * 0.16 - bob); ctx.lineTo(0, -c * 0.06 - k * c * 0.16 - bob); ctx.lineTo(c * 0.2, c * 0.1 - k * c * 0.16 - bob); ctx.stroke(); }
    ctx.restore();
  }
  function drawKey(g, ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 + Math.sin(t * 0.05) * 0.15);
    ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = s * 0.4;
    ctx.fillStyle = '#ffcf3a'; ctx.strokeStyle = '#a86e00'; ctx.lineWidth = Math.max(1.5, s * 0.05);
    g.circle(ctx, -s * 0.22, 0, s * 0.2); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    g.rr(ctx, -s * 0.05, -s * 0.06, s * 0.5, s * 0.12, s * 0.04); ctx.fill(); ctx.stroke();
    ctx.fillRect(s * 0.3, s * 0.02, s * 0.07, s * 0.14); ctx.fillRect(s * 0.17, s * 0.02, s * 0.07, s * 0.1);
    ctx.fillStyle = '#a86e00'; g.circle(ctx, -s * 0.22, 0, s * 0.08); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; g.circle(ctx, -s * 0.28, -s * 0.07, s * 0.04); ctx.fill();
    ctx.restore();
    const sp = (t % 60) / 60;
    ctx.fillStyle = 'rgba(255,255,255,' + (1 - sp).toFixed(3) + ')';
    g.circle(ctx, x + s * 0.35, y - s * 0.35 - sp * s * 0.2, s * 0.05); ctx.fill();
  }
  function drawDoor(g, ctx, x, y, c, unlocked, open, t) {
    const w = c * 0.72, h = c * 0.84;
    ctx.save(); ctx.translate(x, y + c * 0.04);
    ctx.fillStyle = '#3d2a17'; g.rr(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, w * 0.45); ctx.fill();
    if (open > 0) { const gl = ctx.createRadialGradient(0, 0, 2, 0, 0, w); gl.addColorStop(0, '#fffbe0'); gl.addColorStop(1, '#ffcf3a'); ctx.fillStyle = gl; g.rr(ctx, -w / 2, -h / 2, w, h, w * 0.42); ctx.fill(); }
    ctx.save(); ctx.translate(-w / 2, 0); ctx.scale(1 - open * 0.85, 1); ctx.translate(w / 2, 0);
    const gr = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    gr.addColorStop(0, '#9a5b2a'); gr.addColorStop(1, '#c47c3d');
    ctx.fillStyle = gr; g.rr(ctx, -w / 2, -h / 2, w, h, w * 0.42); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,10,.5)'; ctx.lineWidth = Math.max(1, c * 0.025);
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * w * 0.25, -h * 0.4); ctx.lineTo(k * w * 0.25, h * 0.48); ctx.stroke(); }
    // מנעול
    ctx.fillStyle = unlocked ? '#7cf27c' : '#ffcf3a';
    g.circle(ctx, w * 0.22, h * 0.05, c * 0.07); ctx.fill();
    if (!unlocked) { ctx.fillStyle = '#3d2a17'; ctx.fillRect(w * 0.22 - c * 0.015, h * 0.05, c * 0.03, c * 0.07); }
    ctx.restore();
    ctx.restore();
    if (unlocked && !open) { const a = 0.4 + 0.3 * Math.sin(t * 0.15); ctx.strokeStyle = 'rgba(124,242,124,' + a.toFixed(3) + ')'; ctx.lineWidth = 3; g.rr(ctx, x - w / 2 - 6, y - h / 2 - 2, w + 12, h + 12, w * 0.5); ctx.stroke(); }
  }
  function drawSlime(g, ctx, x, y, c, col, t) {
    const sq = Math.sin(t * 0.16) * 0.1, r = c * 0.34;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.85, r * 1.05, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, y + r * 0.8); ctx.scale(1 + sq, 1 - sq);
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 1.2, 2, 0, -r * 0.7, r * 1.3);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, col[0]); gr.addColorStop(1, col[1]);
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.bezierCurveTo(-r * 1.05, -r * 1.3, -r * 0.4, -r * 1.75, 0, -r * 1.7); ctx.bezierCurveTo(r * 0.4, -r * 1.75, r * 1.05, -r * 1.3, r, 0);
    ctx.quadraticCurveTo(r * 0.5, r * 0.15, 0, 0); ctx.quadraticCurveTo(-r * 0.5, r * 0.15, -r, 0); ctx.fill();
    ctx.fillStyle = '#fff';
    for (const s of [-1, 1]) { g.circle(ctx, s * r * 0.33, -r * 0.85, r * 0.24); ctx.fill(); }
    ctx.fillStyle = '#20203a';
    for (const s of [-1, 1]) { g.circle(ctx, s * r * 0.33 + r * 0.05, -r * 0.8, r * 0.12); ctx.fill(); }
    ctx.strokeStyle = '#20203a'; ctx.lineWidth = Math.max(1.2, r * 0.08); ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.18, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
  }
  // פיפ האוגר
  function drawPip(g, ctx, x, y, c, face, t, moving, hurt, lantern) {
    const r = c * 0.33, hop = moving ? Math.abs(Math.sin(t * 0.35)) * c * 0.07 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 0.9, r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, y - hop); ctx.scale(face, 1);
    if (hurt) ctx.rotate(Math.sin(hurt * 20) * 0.2);
    // אוזניים
    ctx.fillStyle = '#e8873a'; g.circle(ctx, -r * 0.55, -r * 0.8, r * 0.3); ctx.fill(); g.circle(ctx, r * 0.45, -r * 0.85, r * 0.3); ctx.fill();
    ctx.fillStyle = '#ffb3c1'; g.circle(ctx, -r * 0.55, -r * 0.8, r * 0.16); ctx.fill(); g.circle(ctx, r * 0.45, -r * 0.85, r * 0.16); ctx.fill();
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 2, 0, 0, r * 1.1);
    gr.addColorStop(0, '#ffc98a'); gr.addColorStop(1, '#e8873a');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.02, r * 0.95, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff2df'; ctx.beginPath(); ctx.ellipse(r * 0.25, r * 0.3, r * 0.6, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e1a2b'; g.circle(ctx, r * 0.45, -r * 0.2, r * 0.13); ctx.fill(); g.circle(ctx, -r * 0.05, -r * 0.2, r * 0.12); ctx.fill();
    ctx.fillStyle = '#fff'; g.circle(ctx, r * 0.49, -r * 0.25, r * 0.05); ctx.fill();
    ctx.fillStyle = '#ff7a95'; g.circle(ctx, r * 0.78, r * 0.05, r * 0.1); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,150,.45)'; g.circle(ctx, r * 0.15, r * 0.12, r * 0.13); ctx.fill();
    if (lantern) {
      ctx.strokeStyle = '#5a4630'; ctx.lineWidth = Math.max(1, r * 0.08);
      ctx.beginPath(); ctx.moveTo(r * 0.8, r * 0.2); ctx.lineTo(r * 1.1, r * 0.1); ctx.stroke();
      ctx.fillStyle = '#ffe680'; ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = r; g.rr(ctx, r * 0.98, r * 0.12, r * 0.32, r * 0.42, r * 0.08); ctx.fill();
    }
    ctx.restore();
  }
  function drawFog(g, ctx, S, px, py) {
    const M = S.M, c = S.c, R1 = c * 1.6, R2 = c * 3.1;
    for (let i = 0; i < M.N; i++) {
      const x = S.ox + (i % M.C) * c, y = S.oy + ((i / M.C) | 0) * c;
      const d = Math.hypot(x + c / 2 - px, y + c / 2 - py);
      const base = S.seen[i] ? 0.72 : 0.97;
      const a = base * Math.max(0, Math.min(1, (d - R1) / (R2 - R1)));
      if (a <= 0.01) continue;
      ctx.fillStyle = 'rgba(12,8,28,' + a.toFixed(3) + ')';
      ctx.fillRect(x - 0.5, y - 0.5, c + 1, c + 1);
    }
    const gl = ctx.createRadialGradient(px, py, 4, px, py, R2);
    gl.addColorStop(0, 'rgba(255,220,120,.16)'); gl.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = gl; ctx.fillRect(px - R2, py - R2, R2 * 2, R2 * 2);
  }
  function drawWorld(g, ctx, S, W, H) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#3a2c5c'); gr.addColorStop(1, '#1d1533');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    drawMaze(g, ctx, S);
    const [px, py] = posOf(S, S);
    for (const s of S.slimes) { const [x, y] = posOf(S, s); drawSlime(g, ctx, x, y, S.c, s.col, S.t + s.ph * 10); }
    if (S.route && S.route.length) {
      ctx.fillStyle = 'rgba(255,140,60,.5)';
      for (const i of S.route) { g.circle(ctx, cxOf(S, i), cyOf(S, i), S.c * 0.08); ctx.fill(); }
    }
    if (!(S.inv > 0 && (S.inv >> 2) % 2) && !(S.won && S.doorOpen >= 1)) drawPip(g, ctx, px, py, S.c, S.face, S.t, !!S.mv, S.hurt, S.M.L.fog);
    if (S.M.L.fog && !S.won) drawFog(g, ctx, S, px, py);
    if (S.hasKey && !S.won) { ctx.save(); ctx.globalAlpha = 0.95; drawKey(g, ctx, px + S.c * 0.3, py - S.c * 0.45, S.c * 0.42, S.t); ctx.restore(); }
  }

  // ----- בוט: הולך במסלול הקצר אל המפתח ואז אל הדלת, ונזהר מג'לים -----
  function botStep(g) {
    const S = g.s;
    if (S.done || S.mv || ++S.botT < 2) return;
    S.botT = 0;
    const M = S.M, danger = new Uint8Array(M.N);
    for (const s of S.slimes) { danger[s.cell] = 1; if (s.mv) danger[s.mv.to] = 1; }
    const d = firstStep(M, S.cell, S.hasKey ? M.door : M.key, danger);
    if (d >= 0) { S.want = d; S.wantT = 20; S.route = null; }
  }

  const T = {
    he: { title: 'מבוך המפתח', help: ['עזור לפיפ האוגר לאסוף את 🔑 ולהגיע לדלת לפני שהזמן נגמר', 'חצים או WASD להליכה. עכבר/מגע: החלקה לכיוון, או הקשה על משבצת', 'בהמשך: ערפל, דלתות חד-כיווניות (רק לכיוון החץ) וג׳לים שקופצים עליך'], helpTouch: ['עזור לפיפ האוגר לאסוף את 🔑 ולהגיע לדלת לפני שהזמן נגמר', 'החלק לכיוון כדי לרוץ, או הקש על משבצת כדי ללכת אליה', 'בהמשך: ערפל, דלתות חד-כיווניות וג׳לים שקופצים עליך'], key: 'מפתח', gotKey: 'יש מפתח! עכשיו לדלת', needKey: 'הדלת נעולה — צריך מפתח', outOfTime: 'נגמר הזמן!', tooSlimy: 'יותר מדי ג׳לי!', tryAgain: 'נסה שוב — המבוך יהיה חדש', newFog: 'ערפל! רואים רק ליד הפנס של פיפ', newGate: 'דלת חד-כיוונית: עוברים רק לכיוון החץ', newSlime: 'זהירות, ג׳לים! אל תיגע בהם', result: 'נשארו {s} שניות' },
    en: { title: 'Key Maze', help: ['Help Pip the hamster grab the 🔑 and reach the door before time runs out', 'Arrows or WASD to walk. Mouse/touch: swipe a direction or tap a square', 'Later: fog, one-way doors (only the arrow way) and bouncy slimes'], helpTouch: ['Help Pip the hamster grab the 🔑 and reach the door before time runs out', 'Swipe to run, or tap a square to walk there', 'Later: fog, one-way doors and bouncy slimes'], key: 'Key', gotKey: 'Got the key! Now the door', needKey: 'Locked — you need the key', outOfTime: "Time's up!", tooSlimy: 'Too much slime!', tryAgain: "Try again — it'll be a new maze", newFog: 'Fog! You only see near Pip’s lantern', newGate: 'One-way door: pass only the arrow way', newSlime: 'Watch out for slimes! Don’t touch them', result: '{s} seconds left' },
    ar: { title: 'متاهة المفتاح', help: ['ساعد الهامستر بيب على أخذ 🔑 والوصول إلى الباب قبل انتهاء الوقت', 'الأسهم أو WASD للمشي. بالفأرة/اللمس: اسحب باتجاه أو انقر مربعاً', 'لاحقاً: ضباب، أبواب باتجاه واحد (باتجاه السهم فقط) وهلام يقفز'], helpTouch: ['ساعد الهامستر بيب على أخذ 🔑 والوصول إلى الباب قبل انتهاء الوقت', 'اسحب لتركض، أو المس مربعاً لتمشي إليه', 'لاحقاً: ضباب، أبواب باتجاه واحد وهلام يقفز'], key: 'مفتاح', gotKey: 'معك المفتاح! الآن إلى الباب', needKey: 'الباب مقفل — تحتاج المفتاح', outOfTime: 'انتهى الوقت!', tooSlimy: 'هلام كثير جداً!', tryAgain: 'حاول مجدداً — ستكون متاهة جديدة', newFog: 'ضباب! ترى فقط قرب فانوس بيب', newGate: 'باب باتجاه واحد: اعبر باتجاه السهم فقط', newSlime: 'احذر الهلام! لا تلمسه', result: 'بقي {s} ثانية' },
    es: { title: 'Laberinto de la Llave', help: ['Ayuda al hámster Pip a coger la 🔑 y llegar a la puerta antes de que acabe el tiempo', 'Flechas o WASD para andar. Ratón/táctil: desliza o toca una casilla', 'Después: niebla, puertas de un solo sentido y babosas saltarinas'], helpTouch: ['Ayuda al hámster Pip a coger la 🔑 y llegar a la puerta a tiempo', 'Desliza para correr o toca una casilla para ir allí', 'Después: niebla, puertas de un solo sentido y babosas'], key: 'Llave', gotKey: '¡Tienes la llave! Ahora a la puerta', needKey: 'Cerrada: necesitas la llave', outOfTime: '¡Se acabó el tiempo!', tooSlimy: '¡Demasiada baba!', tryAgain: 'Inténtalo otra vez: será un laberinto nuevo', newFog: '¡Niebla! Solo ves cerca del farol de Pip', newGate: 'Puerta de un sentido: pasa solo hacia la flecha', newSlime: '¡Cuidado con las babosas! No las toques', result: 'Quedaron {s} segundos' },
    fr: { title: 'Labyrinthe à Clé', help: ['Aide Pip le hamster à prendre la 🔑 et à atteindre la porte à temps', 'Flèches ou ZQSD pour marcher. Souris/tactile : glisse ou touche une case', 'Ensuite : brouillard, portes à sens unique et gelées rebondissantes'], helpTouch: ['Aide Pip le hamster à prendre la 🔑 et à atteindre la porte à temps', 'Glisse pour courir ou touche une case pour y aller', 'Ensuite : brouillard, portes à sens unique et gelées'], key: 'Clé', gotKey: 'Tu as la clé ! Vite, la porte', needKey: 'Fermé — il faut la clé', outOfTime: 'Temps écoulé !', tooSlimy: 'Trop de gelée !', tryAgain: 'Réessaie — ce sera un nouveau labyrinthe', newFog: 'Brouillard ! Tu ne vois que près de la lanterne', newGate: 'Porte à sens unique : seulement dans le sens de la flèche', newSlime: 'Attention aux gelées ! Ne les touche pas', result: 'Il restait {s} secondes' },
    pt: { title: 'Labirinto da Chave', help: ['Ajude o hamster Pip a pegar a 🔑 e chegar à porta antes do tempo acabar', 'Setas ou WASD para andar. Mouse/toque: deslize ou toque numa casa', 'Depois: neblina, portas de mão única e gosmas saltitantes'], helpTouch: ['Ajude o hamster Pip a pegar a 🔑 e chegar à porta a tempo', 'Deslize para correr ou toque numa casa para ir até lá', 'Depois: neblina, portas de mão única e gosmas'], key: 'Chave', gotKey: 'Pegou a chave! Agora a porta', needKey: 'Trancada — precisa da chave', outOfTime: 'Acabou o tempo!', tooSlimy: 'Gosma demais!', tryAgain: 'Tente de novo — será um labirinto novo', newFog: 'Neblina! Só se vê perto da lanterna do Pip', newGate: 'Porta de mão única: passe só na direção da seta', newSlime: 'Cuidado com as gosmas! Não encoste', result: 'Sobraram {s} segundos' },
    ru: { title: 'Лабиринт с ключом', help: ['Помоги хомяку Пипу взять 🔑 и добраться до двери, пока не вышло время', 'Стрелки или WASD — идти. Мышь/касание: проведи в сторону или нажми клетку', 'Дальше: туман, двери в одну сторону и прыгучие желе'], helpTouch: ['Помоги хомяку Пипу взять 🔑 и добраться до двери вовремя', 'Проведи пальцем, чтобы бежать, или нажми клетку', 'Дальше: туман, двери в одну сторону и желе'], key: 'Ключ', gotKey: 'Ключ у тебя! Теперь к двери', needKey: 'Заперто — нужен ключ', outOfTime: 'Время вышло!', tooSlimy: 'Слишком много желе!', tryAgain: 'Попробуй ещё — лабиринт будет новым', newFog: 'Туман! Видно только возле фонарика Пипа', newGate: 'Дверь в одну сторону: только по стрелке', newSlime: 'Осторожно, желе! Не касайся', result: 'Осталось секунд: {s}' },
    de: { title: 'Schlüssel-Labyrinth', help: ['Hilf Hamster Pip, den 🔑 zu holen und rechtzeitig zur Tür zu kommen', 'Pfeile oder WASD zum Laufen. Maus/Touch: wischen oder ein Feld antippen', 'Später: Nebel, Einbahntüren und hüpfende Glibber'], helpTouch: ['Hilf Hamster Pip, den 🔑 zu holen und rechtzeitig zur Tür zu kommen', 'Wischen zum Rennen oder ein Feld antippen', 'Später: Nebel, Einbahntüren und Glibber'], key: 'Schlüssel', gotKey: 'Schlüssel da! Jetzt zur Tür', needKey: 'Verschlossen — du brauchst den Schlüssel', outOfTime: 'Zeit um!', tooSlimy: 'Zu viel Glibber!', tryAgain: 'Nochmal — es gibt ein neues Labyrinth', newFog: 'Nebel! Du siehst nur nahe Pips Laterne', newGate: 'Einbahntür: nur in Pfeilrichtung', newSlime: 'Achtung, Glibber! Nicht berühren', result: 'Noch {s} Sekunden übrig' },
  };

  GK.register('maze-escape', {
    w: 800, h: 600, bg: '#1d1533', accent: '#ffcf3a',
    levels: LEVELS,
    text: T,
    touch: [['ArrowLeft', '◀'], ['ArrowRight', '▶'], null, ['ArrowUp', '▲'], ['ArrowDown', '▼']],

    init(g) {
      if (g.demo) {
        const M = build(16, 1234);
        g.s = makeState(g, M);
        g.s.time = 99;
        return;
      }
      g.s = makeState(g, build(g.level, (Math.random() * 1e9) | 0) || build(g.level, 1));
      hud(g, g.s);
      const intro = g.level === 6 ? 'newFog' : g.level === 10 ? 'newGate' : g.level === 14 ? 'newSlime' : null;
      if (intro) g.after(0.4, () => g.msg(g.t(intro), 2200, '#ffcf3a'));
    },
    step(g) { stepAll(g, g.s, true); if (!g.s.done) hud(g, g.s); },
    idle(g) {
      const S = g.s;
      if (!S) return;
      if (g.demo && !S.done && !S.mv) { botStep({ s: S }); }
      stepAll(g, S, false);
      if (g.demo && S.done) { g.s = makeState(g, build(16, (Math.random() * 1e9) | 0)); g.s.time = 99; }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, d = KEYDIR[e.code];
      if (d === undefined || S.done) return;
      S.want = d; S.wantT = 24; S.route = null; S.run = -1;
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (S.done) return;
      if (type === 'down') { S.sw = { x: p.x, y: p.y, id: p.id, used: false }; return; }
      if (type === 'move' && S.sw && S.sw.id === p.id) {
        const dx = p.x - S.sw.x, dy = p.y - S.sw.y;
        if (Math.hypot(dx, dy) > 26) {
          const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
          S.want = d; S.wantT = 30; S.run = d; S.route = null; S.sw.used = true;
          S.sw.x = p.x; S.sw.y = p.y;
        }
        return;
      }
      if (type === 'up' && S.sw && S.sw.id === p.id) {
        const used = S.sw.used; S.sw = null;
        if (used) return;
        const gx = Math.floor((p.x - S.ox) / S.c), gy = Math.floor((p.y - S.oy) / S.c);
        if (gx < 0 || gy < 0 || gx >= S.M.C || gy >= S.M.R) return;
        const from = S.mv ? S.mv.to : S.cell;
        const path = pathTo(S.M, from, gy * S.M.C + gx);
        if (path && path.length) { S.route = path; S.run = -1; S.want = -1; g.sfx('click'); }
      }
    },

    draw(g, ctx) { if (g.s) drawWorld(g, ctx, g.s, g.W, g.H); },

    cover(ctx, w, h, k) {
      const M = build(10, 77);
      M.L = Object.assign({}, M.L, { fog: false });
      const S = makeState({ W: w, H: h }, M);
      S.c = Math.floor(Math.min((w - 40) / M.C, (h - 30) / M.R)); S.ox = (w - S.c * M.C) / 2; S.oy = (h - S.c * M.R) / 2; S.t = 20;
      // פיפ באמצע הדרך אל המפתח
      const p = pathTo(M, M.start, M.key);
      S.cell = p[Math.floor(p.length * 0.6)];
      S.slimes = [{ cell: p[Math.min(p.length - 1, Math.floor(p.length * 0.6) + 3)], mv: null, col: SLIME_COL[1], ph: 0 }, { cell: M.slimes[0] !== undefined ? M.slimes[0] : M.door - 1, mv: null, col: SLIME_COL[0], ph: 2 }];
      M.gates = M.gates.length ? M.gates : [];
      drawWorld(k, ctx, S, w, h);
    },
    dev: { build, strong, dist, levelSpec, LEVELS },
  });
})();
