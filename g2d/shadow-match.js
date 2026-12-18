// ============================================================
//  תיאטרון הצללים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  צורה תלת־ממדית מקוביות (מצוירת בקוד) עומדת מול קיר, והאור מגיע מלפנים.
//  מסובבים אותה ברבעי סיבוב עד שהצל שלה על הקיר מתאים לקו המקווקו.
//  שלושה מצבים: חידות רגועות, "איזה צל?" עם שעון, ומרוץ צללים של דקה.
// ============================================================
(function () {
  'use strict';
  const U = GK.U, TAU = Math.PI * 2;
  const CUBES = [4, 5, 6];
  const PUZZLES = 8;
  const PICK_T = [11, 8, 6];
  const RUSH_T = 60, RUSH_ADD = [8, 7, 6];
  const COLORS = ['#ff8c42', '#4fb8ff', '#7bd389', '#c38cff', '#ff6b8b', '#ffd166'];

  // ----- מטריצות -----
  function rot(ax, a) {
    const c = Math.cos(a), s = Math.sin(a);
    if (ax === 'x') return [1, 0, 0, 0, c, -s, 0, s, c];
    if (ax === 'y') return [c, 0, s, 0, 1, 0, -s, 0, c];
    return [c, -s, 0, s, c, 0, 0, 0, 1];
  }
  function mul(A, B) {
    const R = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
    return R;
  }
  const ap = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
  const round = M => M.map(v => Math.round(v) || 0);
  const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  // המהלכים: חץ ימינה מסובב את החזית ימינה, חץ למעלה מעלה את החזית, ↻ מסובב עם כיוון השעון
  const MOVES = { right: ['y', Math.PI / 2], left: ['y', -Math.PI / 2], up: ['x', -Math.PI / 2], down: ['x', Math.PI / 2], cw: ['z', -Math.PI / 2], ccw: ['z', Math.PI / 2] };
  const MKEYS = Object.keys(MOVES);
  const MAT = {};
  for (const k of MKEYS) MAT[k] = round(rot(MOVES[k][0], MOVES[k][1]));
  const ORIENTS = (() => { const seen = new Map([[ID.join(), ID]]), q = [ID]; while (q.length) { const M = q.shift(); for (const k of MKEYS) { const N = mul(MAT[k], M); if (!seen.has(N.join())) { seen.set(N.join(), N); q.push(N); } } } return [...seen.values()]; })();

  // ----- צורה: קוביות מחוברות שלא שוכבות במישור אחד -----
  function makeShape(n, R) {
    for (let att = 0; att < 400; att++) {
      const cubes = [[0, 0, 0]], has = new Set(['0,0,0']);
      while (cubes.length < n) {
        const b = cubes[Math.floor(R() * cubes.length)], d = Math.floor(R() * 6), v = b.slice();
        v[d >> 1] += d & 1 ? 1 : -1;
        if (has.has(v.join())) continue;
        has.add(v.join()); cubes.push(v);
      }
      const mn = [0, 1, 2].map(k => Math.min(...cubes.map(c => c[k]))), mx = [0, 1, 2].map(k => Math.max(...cubes.map(c => c[k])));
      const ext = mn.map((v, k) => mx[k] - v + 1);
      if (n >= 4 && ext.filter(e => e >= 2).length < 3) continue;
      if (Math.max(...ext) > 3 + (n >= 6 ? 1 : 0)) continue;
      const piv = mn.map((v, k) => (v + mx[k]) / 2);
      const cs = cubes.map(c => c.map((v, k) => v - piv[k]));
      return { cubes: cs, has: new Set(cs.map(c => c.join())), ext: Math.max(...ext) };
    }
    return null;
  }
  // הצל: איזה משבצות (x,y) מכוסות, מנורמל להזזה
  function projOf(shape, M) {
    const pts = shape.cubes.map(c => { const v = ap(M, c); return [Math.round(v[0] * 2) / 2, Math.round(v[1] * 2) / 2]; });
    const mnx = Math.min(...pts.map(p => p[0])), mny = Math.min(...pts.map(p => p[1]));
    const set = [...new Set(pts.map(p => (p[0] - mnx) + ',' + (p[1] - mny)))].sort();
    return set.join(';');
  }
  const cellsOf = key => key.split(';').map(s => s.split(',').map(Number));
  function mirrorKey(key) {
    const c = cellsOf(key), mx = Math.max(...c.map(p => p[0]));
    return [...new Set(c.map(p => (mx - p[0]) + ',' + p[1]))].sort().join(';');
  }
  // הדרך הקצרה מכיוון נתון לכל כיוון שמטיל את הצל הנכון
  function pathTo(shape, M, key) {
    const start = M.join(), prev = new Map([[start, null]]), q = [M];
    if (projOf(shape, M) === key) return [];
    while (q.length) {
      const A = q.shift();
      for (const k of MKEYS) {
        const B = mul(MAT[k], A), id = B.join();
        if (prev.has(id)) continue;
        prev.set(id, [A.join(), k]);
        if (projOf(shape, B) === key) {
          const path = [];
          let cur = id;
          while (prev.get(cur)) { path.unshift(prev.get(cur)[1]); cur = prev.get(cur)[0]; }
          return path;
        }
        q.push(B);
      }
    }
    return null;
  }

  function newPuzzle(g) {
    const S = g.s, n = Math.min(7, CUBES[g.diff] + (g.mode === 'relax' && S.round >= 5 ? 1 : 0));
    const R = Math.random, want = [1, 2, 2][g.diff] + (g.mode !== 'rush' && S.round >= 4 && g.diff ? 1 : 0);
    let best = null;
    for (let att = 0; att < 40; att++) {
      const shape = makeShape(n, R);
      if (!shape) continue;
      const M = ORIENTS[Math.floor(R() * ORIENTS.length)], start = projOf(shape, M);
      const keys = U.shuffle([...new Set(ORIENTS.map(T => projOf(shape, T)))].filter(k => k !== start));
      for (const key of keys) {
        const path = pathTo(shape, M, key);
        if (!path) continue;
        const sc = path.length >= want ? 100 - (path.length - want) : path.length;
        if (!best || sc > best.sc) best = { sc, shape, M, key, par: path.length };
      }
      if (best && best.sc === 100) break;
    }
    if (!best) return;
    Object.assign(S, { shape: best.shape, M: best.M, key: best.key, par: best.par, moves: 0, matched: false, anim: null, queue: [] });
    S.col = COLORS[Math.floor(R() * COLORS.length)];
    S.cs = Math.min(54, 270 / best.shape.ext);
    S.ck = Math.min(50, 168 / best.shape.ext);
    S.appear = 0;
  }
  function newPick(g) {
    const S = g.s, R = Math.random;
    for (let att = 0; att < 80; att++) {
      const shape = makeShape(CUBES[g.diff], R);
      if (!shape) continue;
      const M = ORIENTS[Math.floor(R() * ORIENTS.length)], right = projOf(shape, M);
      const pool = new Set();
      const mir = mirrorKey(right);
      if (mir !== right) pool.add(mir);
      for (const T of U.shuffle(ORIENTS.slice())) { const k = projOf(shape, T); if (k !== right) pool.add(k); }
      const other = makeShape(CUBES[g.diff], R);
      if (other) for (const T of U.shuffle(ORIENTS.slice()).slice(0, 4)) { const k = projOf(other, T); if (k !== right) pool.add(k); }
      const wrong = [...pool];
      if (wrong.length < 3) continue;
      // הכי מבלבל: מראה ראשונה, ואז צללים עם אותו מספר משבצות
      const sameN = wrong.filter(k => k !== mir && cellsOf(k).length === cellsOf(right).length);
      const restW = wrong.filter(k => k !== mir && !sameN.includes(k));
      const pickW = (mir !== right ? [mir] : []).concat(U.shuffle(sameN), U.shuffle(restW)).slice(0, 3);
      const cards = U.shuffle([right].concat(pickW)).map(k => ({ key: k, st: 0 }));
      S.shape = shape; S.M = M; S.key = right; S.cards = cards; S.matched = false; S.anim = null; S.answered = -1;
      S.col = COLORS[Math.floor(R() * COLORS.length)];
      S.cs = Math.min(40, 220 / shape.ext); S.ck = Math.min(54, 190 / shape.ext);
      S.qT = Math.max(3.5, PICK_T[g.diff] - S.right * 0.25); S.qMax = S.qT; S.appear = 0; S.reveal = 0;
      return;
    }
  }

  // ----- פעולות -----
  function turn(g, k) {
    const S = g.s;
    if (g.mode === 'pick' || S.matched || S.over) return;
    if (S.anim) { if (S.queue.length < 2) S.queue.push(k); return; }
    S.anim = { k, t: 0, M0: S.M };
    S.moves++;
    g.sfx('whoosh');
  }
  function stepAnim(g) {
    const S = g.s;
    if (!S.anim) { if (S.queue.length && !S.matched) turn(g, S.queue.shift()); return; }
    S.anim.t += 1 / 11;
    if (S.anim.t < 1) return;
    S.M = round(mul(MAT[S.anim.k], S.anim.M0));
    S.anim = null;
    g.sfx('place', { p: 1.4 });
    if (projOf(S.shape, S.M) === S.key) matched(g);
  }
  function curM(S) {
    if (!S.anim) return S.M;
    const [ax, a] = MOVES[S.anim.k];
    return mul(rot(ax, a * U.ease.inOut(Math.min(1, S.anim.t))), S.anim.M0);
  }
  function matched(g) {
    const S = g.s;
    S.matched = true; S.queue = [];
    S.solved++;
    const perfect = S.moves <= S.par;
    let pts = 100 + (perfect ? 50 : 0);
    if (g.mode === 'rush') { pts = 100 + (perfect ? 40 : 0); S.clock = Math.min(99, S.clock + RUSH_ADD[g.diff]); g.float(400, 200, '+' + RUSH_ADD[g.diff] + 's', { color: '#9effa8', size: 26 }); }
    g.score += pts;
    g.float(400, 120, '+' + pts, { color: '#ffe066', size: 30 });
    if (perfect) g.after(0.25, () => g.msg(g.t('perfect'), 900, '#ffe066'));
    g.burst(400, 180, { n: 40, color: [S.col, '#ffffff', '#ffe066'], speed: 5, life: 46 });
    g.sfx('score'); g.flash('#fff3c4', 0.2);
    g.after(1.2, () => {
      if (g.state !== 'play') return;
      S.round++;
      if (g.mode === 'relax' && S.round > PUZZLES) return g.end({ score: g.score, text: g.t('solvedN', { n: S.solved }) });
      newPuzzle(g);
    });
  }
  function answer(g, i) {
    const S = g.s;
    if (g.mode !== 'pick' || S.answered >= 0 || S.over || !S.cards || !S.cards[i]) return;
    S.answered = i; S.reveal = 0;
    const ok = S.cards[i].key === S.key;
    S.cards.forEach(c => { c.st = c.key === S.key ? 1 : 0; });
    if (!ok) S.cards[i].st = -1;
    const r = cardRects()[i];
    if (ok) {
      S.right++; S.streak++;
      const pts = 10 + Math.ceil(S.qT) * 2 + Math.min(10, S.streak * 2);
      g.score += pts;
      g.float(r.x + r.w / 2, r.y + 20, '+' + pts, { color: '#ffe066', size: 26 });
      g.burst(r.x + r.w / 2, r.y + r.h / 2, { n: 26, color: ['#7dff9b', '#ffffff', '#ffe066'], speed: 4, life: 36 });
      g.sfx('score');
    } else wrongPick(g, r);
    g.after(1.3, () => {
      if (g.state !== 'play') return;
      if (S.lives <= 0) return g.end({ score: g.score, text: g.t('rightN', { n: S.right }) });
      newPick(g);
    });
  }
  function wrongPick(g, r) {
    const S = g.s;
    S.lives--; S.streak = 0;
    g.sfx('error'); g.shake(6);
    if (r) g.burst(r.x + r.w / 2, r.y + r.h / 2, { n: 14, color: ['#ff6b6b', '#ffb3b3'], speed: 3, life: 28 });
  }

  // ----- ציור -----
  const VIEW = mul(rot('x', 0.42), rot('y', -0.5));
  const LIGHT = (() => { const l = [0.35, 0.75, 0.6], m = Math.hypot(...l); return l.map(v => v / m); })();
  const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
  function faceQuad(c, ax, sg) {
    const o = [0, 1, 2].filter(k => k !== ax), pts = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = c.slice(); v[ax] += sg * 0.5; v[o[0]] += a * 0.5; v[o[1]] += b * 0.5; pts.push(v); }
    return pts;
  }
  function drawObject(ctx, shape, M, cx, cy, k, col, o) {
    o = o || {};
    const V = o.view || VIEW, VM = mul(V, M), faces = [];
    for (const c of shape.cubes) for (const [ax, sg] of FACES) {
      const nb = c.slice(); nb[ax] += sg;
      if (shape.has.has(nb.join())) continue;
      const n = [0, 0, 0]; n[ax] = sg;
      const nv = ap(VM, n);
      if (nv[2] <= 0.001) continue;
      const pts = faceQuad(c, ax, sg).map(p => ap(VM, p));
      faces.push({ pts, z: pts.reduce((a, p) => a + p[2], 0) / 4, b: 0.5 + 0.5 * Math.max(0, nv[0] * LIGHT[0] + nv[1] * LIGHT[1] + nv[2] * LIGHT[2]) });
    }
    faces.sort((a, b) => a.z - b.z);
    // צל רך על הבמה
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(cx, cy + k * shape.ext * 0.62 + 8, k * shape.ext * 0.62, k * 0.32, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.lineJoin = 'round';
    for (const f of faces) {
      ctx.beginPath();
      f.pts.forEach((p, i) => { const x = cx + p[0] * k, y = cy - p[1] * k; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.closePath();
      ctx.fillStyle = U.shade(col, f.b > 0.8 ? (f.b - 0.8) * 1.2 : -(0.8 - f.b) * 0.9);
      ctx.fill();
      ctx.strokeStyle = U.shade(col, -0.45); ctx.lineWidth = 2; ctx.stroke();
    }
  }
  function drawShadow(ctx, shape, M, cx, cy, cs, color) {
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
    for (const c of shape.cubes) for (const [ax, sg] of FACES) {
      const pts = faceQuad(c, ax, sg).map(p => ap(M, p));
      ctx.beginPath();
      pts.forEach((p, i) => { const x = cx + p[0] * cs, y = cy - p[1] * cs; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  // קו מתאר של צל לפי משבצות, ממורכז בנקודה
  function drawOutline(ctx, key, cx, cy, cs, o) {
    const cells = cellsOf(key), set = new Set(cells.map(c => c.join()));
    const w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1;
    const X = x => cx + (x - w / 2) * cs, Y = y => cy - (y - h / 2) * cs;
    if (o.fill) { ctx.fillStyle = o.fill; for (const [x, y] of cells) ctx.fillRect(X(x) - 0.5, Y(y + 1) - 0.5, cs + 1, cs + 1); }
    if (!o.stroke) return;
    ctx.save();
    ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 3; ctx.lineCap = 'round';
    if (o.dash) { ctx.setLineDash(o.dash); ctx.lineDashOffset = o.dashOff || 0; }
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = 10; }
    ctx.beginPath();
    for (const [x, y] of cells) {
      if (!set.has(x + ',' + (y + 1))) { ctx.moveTo(X(x), Y(y + 1)); ctx.lineTo(X(x + 1), Y(y + 1)); }
      if (!set.has(x + ',' + (y - 1))) { ctx.moveTo(X(x), Y(y)); ctx.lineTo(X(x + 1), Y(y)); }
      if (!set.has((x - 1) + ',' + y)) { ctx.moveTo(X(x), Y(y)); ctx.lineTo(X(x), Y(y + 1)); }
      if (!set.has((x + 1) + ',' + y)) { ctx.moveTo(X(x + 1), Y(y)); ctx.lineTo(X(x + 1), Y(y + 1)); }
    }
    ctx.stroke(); ctx.restore();
  }
  function drawRoom(ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a1d3f'); gr.addColorStop(1, '#170f26');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // וילונות של תיאטרון
    for (const side of [0, 1]) {
      ctx.save(); if (side) { ctx.translate(w, 0); ctx.scale(-1, 1); }
      const cg = ctx.createLinearGradient(0, 0, w * 0.16, 0);
      cg.addColorStop(0, '#5c0f22'); cg.addColorStop(1, '#a3203d');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.15, 0);
      ctx.quadraticCurveTo(w * 0.07, h * 0.45, w * 0.1, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(w * 0.035 * i, 0); ctx.quadraticCurveTo(w * 0.03 * i - 4, h * 0.5, w * 0.025 * i, h); ctx.stroke(); }
      ctx.restore();
    }
    ctx.fillStyle = '#8f1a33';
    for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.arc(x + 20, 4, 22, 0, Math.PI); ctx.fill(); }
    // רצפת במה
    const fg = ctx.createLinearGradient(0, h * 0.8, 0, h);
    fg.addColorStop(0, '#6b4224'); fg.addColorStop(1, '#3d2311');
    ctx.fillStyle = fg; ctx.fillRect(0, h * 0.82, w, h * 0.18);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, h * 0.82, w, 3);
  }
  function drawWall(ctx, R, glow, t) {
    ctx.save();
    U.rr(ctx, R.x - 8, R.y - 8, R.w + 16, R.h + 16, 12); ctx.fillStyle = '#3b2a1c'; ctx.fill();
    U.rr(ctx, R.x, R.y, R.w, R.h, 6);
    const wg = ctx.createRadialGradient(R.x + R.w / 2, R.y + R.h * 0.55, 10, R.x + R.w / 2, R.y + R.h / 2, R.w * 0.75);
    wg.addColorStop(0, glow ? '#fffbe6' : '#fff1c9'); wg.addColorStop(1, '#d9b98a');
    ctx.fillStyle = wg; ctx.fill();
    ctx.restore();
  }
  function spinIcon(ctx, cw) {
    ctx.save(); if (cw) ctx.scale(-1, 1);
    ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 13, -Math.PI * 0.9, Math.PI * 0.45); ctx.stroke();
    const a = -Math.PI * 0.9, x = Math.cos(a) * 13, y = Math.sin(a) * 13;
    ctx.beginPath(); ctx.moveTo(x - 7, y + 1); ctx.lineTo(x + 6, y - 6); ctx.lineTo(x + 4, y + 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const WALL = { x: 250, y: 34, w: 300, h: 300 };
  const PWALL = { x: 70, y: 40, w: 280, h: 230 };
  const OBJ = { x: 400, y: 458 }, POBJ = { x: 210, y: 420 };
  const BTN = [
    { k: 'left', x: 256, y: OBJ.y, l: '◀' }, { k: 'right', x: 544, y: OBJ.y, l: '▶' },
    { k: 'up', x: 120, y: 402, l: '▲' }, { k: 'down', x: 120, y: 500, l: '▼' },
    { k: 'ccw', x: 680, y: 402, l: '↺' }, { k: 'cw', x: 680, y: 500, l: '↻' },
  ];
  const BR = 34;
  function cardRects() { const out = []; for (let i = 0; i < 4; i++) out.push({ x: 430 + (i % 2) * 180, y: 96 + Math.floor(i / 2) * 210, w: 164, h: 190 }); return out; }

  function drawPlay(g, ctx, S, t) {
    drawRoom(ctx, g.W, g.H, t);
    if (!S.shape) return;
    const M = curM(S), done = S.matched;
    drawWall(ctx, WALL, done, t);
    const cx = WALL.x + WALL.w / 2, cy = WALL.y + WALL.h / 2;
    ctx.save(); U.rr(ctx, WALL.x, WALL.y, WALL.w, WALL.h, 6); ctx.clip();
    drawShadow(ctx, S.shape, M, cx, cy, S.cs, done ? '#2c1a3c' : '#3d2c4e');
    drawOutline(ctx, S.key, cx, cy, S.cs, { stroke: done ? '#7dff9b' : '#ff5fa2', lw: done ? 5 : 3.5, dash: done ? null : [10, 7], dashOff: -t * 30, glow: done ? '#7dff9b' : '#ff5fa2' });
    ctx.restore();
    // אלומת אור מהמנורה לקיר
    ctx.save();
    const lg = ctx.createLinearGradient(0, 560, 0, WALL.y + WALL.h);
    lg.addColorStop(0, 'rgba(255,240,180,.16)'); lg.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(380, 590); ctx.lineTo(420, 590); ctx.lineTo(WALL.x + WALL.w, WALL.y + WALL.h); ctx.lineTo(WALL.x, WALL.y + WALL.h); ctx.closePath(); ctx.fill();
    ctx.restore();
    const ap0 = U.ease.back(Math.min(1, S.appear));
    ctx.save(); ctx.translate(OBJ.x, OBJ.y); ctx.scale(ap0, ap0);
    drawObject(ctx, S.shape, M, 0, 0, S.ck, S.col);
    ctx.restore();
    // כפתורים
    if (!g.demo) for (const b of BTN) {
      const hv = S.hoverBtn === b.k, pr = S.pressBtn === b.k;
      ctx.save(); ctx.translate(b.x, b.y); if (pr) ctx.scale(0.9, 0.9);
      ctx.fillStyle = hv ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.13)'; ctx.beginPath(); ctx.arc(0, 0, BR, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke();
      if (b.k === 'cw' || b.k === 'ccw') spinIcon(ctx, b.k === 'cw');
      else g.text(ctx, b.l, 0, 1, { size: 28, color: '#fff', dir: 'ltr' });
      ctx.restore();
    }
    if (g.mode === 'rush' && !g.demo) {
      const f = Math.max(0, S.clock / RUSH_T);
      U.rr(ctx, 250, 8, 300, 12, 6); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
      U.rr(ctx, 250, 8, 300 * Math.min(1, f), 12, 6); ctx.fillStyle = S.clock < 10 ? '#ff6b6b' : '#7dff9b'; ctx.fill();
    }
    if (!g.demo && !done) g.text(ctx, g.t('par', { n: S.par }), WALL.x + WALL.w - 10, WALL.y + WALL.h + 26, { size: 15, color: 'rgba(255,255,255,.75)', align: g.rtl ? 'right' : 'right' });
  }
  function drawPick(g, ctx, S, t) {
    drawRoom(ctx, g.W, g.H, t);
    if (!S.shape) return;
    const rev = S.answered >= 0;
    drawWall(ctx, PWALL, rev, t);
    const cx = PWALL.x + PWALL.w / 2, cy = PWALL.y + PWALL.h / 2;
    if (rev) { ctx.save(); ctx.globalAlpha = Math.min(1, S.reveal * 3); drawShadow(ctx, S.shape, S.M, cx, cy, S.cs, '#3d2c4e'); ctx.restore(); }
    else g.text(ctx, '?', cx, cy, { size: 90, color: 'rgba(90,60,40,.35)' });
    const wob = mul(VIEW, rot('y', Math.sin(t * 1.3) * 0.12));
    const ap0 = U.ease.back(Math.min(1, S.appear));
    ctx.save(); ctx.translate(POBJ.x, POBJ.y); ctx.scale(ap0, ap0);
    drawObject(ctx, S.shape, S.M, 0, 0, S.ck * 0.82, S.col, { view: wob });
    ctx.restore();
    // שעון
    const f = Math.max(0, S.qT / S.qMax);
    U.rr(ctx, 430, 52, 344, 14, 7); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
    U.rr(ctx, 430, 52, 344 * f, 14, 7); ctx.fillStyle = f < 0.3 ? '#ff6b6b' : '#ffd166'; ctx.fill();
    g.text(ctx, g.t('which'), 602, 30, { size: 19, color: '#fff' });
    cardRects().forEach((r, i) => {
      const c = S.cards[i];
      if (!c) return;
      const hv = S.hoverCard === i && !rev;
      ctx.save();
      U.rr(ctx, r.x, r.y, r.w, r.h, 16);
      ctx.fillStyle = c.st === 1 && rev ? '#d9ffe2' : c.st === -1 ? '#ffd6d6' : hv ? '#fff8e6' : '#f4e6c8'; ctx.fill();
      ctx.lineWidth = c.st && rev ? 5 : 2; ctx.strokeStyle = c.st === 1 && rev ? '#2fbf5a' : c.st === -1 ? '#e04848' : hv ? '#ffd166' : '#b89663'; ctx.stroke();
      const cells = cellsOf(c.key), ext = Math.max(Math.max(...cells.map(p => p[0])) + 1, Math.max(...cells.map(p => p[1])) + 1);
      const cs = Math.min(34, 130 / ext);
      drawOutline(ctx, c.key, r.x + r.w / 2, r.y + r.h / 2 - 8, cs, { fill: '#3d2a4f', stroke: '#24152f', lw: 2 });
      g.text(ctx, String(i + 1), r.x + 16, r.y + r.h - 16, { size: 14, color: '#8a6a3a', dir: 'ltr' });
      ctx.restore();
    });
  }

  // ----- קלט -----
  function btnAt(x, y) { for (const b of BTN) if (Math.hypot(x - b.x, y - b.y) < BR + 6) return b.k; return null; }
  function cardAt(x, y) { const rs = cardRects(); for (let i = 0; i < 4; i++) { const r = rs[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i; } return -1; }

  // ----- בוט לבדיקות -----
  function botStep(g) {
    const S = g.s;
    if (!S.shape || S.over || --S.botT > 0) return;
    if (g.mode === 'pick') {
      if (S.answered >= 0) return;
      S.botT = 50 + Math.floor(Math.random() * 120);
      const right = S.cards.findIndex(c => c.key === S.key);
      answer(g, Math.random() < 0.8 ? right : Math.floor(Math.random() * 4));
      return;
    }
    S.botT = 18 + Math.floor(Math.random() * 16);
    if (S.anim || S.matched) return;
    const path = pathTo(S.shape, S.M, S.key);
    if (path && path.length) turn(g, Math.random() < 0.1 ? MKEYS[Math.floor(Math.random() * 6)] : path[0]);
  }

  const KEYMOVE = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', KeyQ: 'ccw', KeyZ: 'ccw', KeyE: 'cw', KeyX: 'cw' };

  const T = {
    he: { title: 'תיאטרון הצללים', mode_relax: 'חידות צל', mode_pick: 'איזה צל?', mode_rush: 'מרוץ צללים', help: ['האור מגיע מלפנים והצורה מטילה צל על הקיר', 'סובב את הצורה עד שהצל ממלא בדיוק את הקו הוורוד', 'חיצים: לסובב ימינה/שמאלה ולמעלה/למטה · Q/E: לסובב כמו שעון', '"איזה צל?": בחר מהר את הצל הנכון מבין 4 (מקשים 1-4)'], helpTouch: ['האור מגיע מלפנים והצורה מטילה צל על הקיר', 'סובב את הצורה עד שהצל ממלא בדיוק את הקו הוורוד', 'הכפתורים העגולים מסובבים, או החלק על הצורה', '"איזה צל?": גע מהר בצל הנכון מבין 4'], par: 'אפשר ב-{n} סיבובים', perfect: 'מושלם!', which: 'איזה צל תטיל הצורה על הקיר?', solvedN: 'פתרת {n} חידות', rightN: '{n} תשובות נכונות', puzzle: 'חידה', timeUp: 'נגמר הזמן!' },
    en: { title: 'Shadow Theater', mode_relax: 'Shadow puzzles', mode_pick: 'Which shadow?', mode_rush: 'Shadow rush', help: ['The light comes from the front and the shape casts a shadow on the wall', 'Turn the shape until its shadow fills the pink outline exactly', 'Arrows: turn left/right and up/down · Q/E: spin like a clock', '"Which shadow?": quickly pick the right shadow of 4 (keys 1-4)'], helpTouch: ['The light comes from the front and the shape casts a shadow on the wall', 'Turn the shape until its shadow fills the pink outline exactly', 'The round buttons turn it, or swipe on the shape', '"Which shadow?": quickly tap the right shadow of 4'], par: 'Can be done in {n} turns', perfect: 'Perfect!', which: 'Which shadow will it cast on the wall?', solvedN: 'You solved {n} puzzles', rightN: '{n} correct answers', puzzle: 'Puzzle', timeUp: "Time's up!" },
    ar: { title: 'مسرح الظلال', mode_relax: 'ألغاز الظل', mode_pick: 'أي ظل؟', mode_rush: 'سباق الظلال', help: ['الضوء يأتي من الأمام والشكل يلقي ظلاً على الجدار', 'أدِر الشكل حتى يملأ ظله الخط الوردي تماماً', 'الأسهم: أدِر يميناً/يساراً وأعلى/أسفل · Q/E: أدِر كالساعة', '"أي ظل؟": اختر بسرعة الظل الصحيح من 4 (المفاتيح 1-4)'], helpTouch: ['الضوء يأتي من الأمام والشكل يلقي ظلاً على الجدار', 'أدِر الشكل حتى يملأ ظله الخط الوردي تماماً', 'الأزرار الدائرية تديره، أو اسحب على الشكل', '"أي ظل؟": المس بسرعة الظل الصحيح من 4'], par: 'ممكن في {n} دورات', perfect: 'ممتاز!', which: 'أي ظل سيلقي الشكل على الجدار؟', solvedN: 'حللت {n} ألغاز', rightN: '{n} إجابات صحيحة', puzzle: 'لغز', timeUp: 'انتهى الوقت!' },
    es: { title: 'Teatro de Sombras', mode_relax: 'Puzles de sombra', mode_pick: '¿Qué sombra?', mode_rush: 'Carrera de sombras', help: ['La luz viene de frente y la figura proyecta una sombra en la pared', 'Gira la figura hasta que su sombra llene justo el contorno rosa', 'Flechas: girar izq./der. y arriba/abajo · Q/E: girar como un reloj', '"¿Qué sombra?": elige rápido la sombra correcta de 4 (teclas 1-4)'], helpTouch: ['La luz viene de frente y la figura proyecta una sombra en la pared', 'Gira la figura hasta que su sombra llene justo el contorno rosa', 'Los botones redondos la giran, o desliza sobre la figura', '"¿Qué sombra?": toca rápido la sombra correcta de 4'], par: 'Se puede en {n} giros', perfect: '¡Perfecto!', which: '¿Qué sombra proyectará en la pared?', solvedN: 'Resolviste {n} puzles', rightN: '{n} respuestas correctas', puzzle: 'Puzle', timeUp: '¡Se acabó el tiempo!' },
    fr: { title: "Théâtre d'Ombres", mode_relax: "Énigmes d'ombre", mode_pick: 'Quelle ombre ?', mode_rush: "Course d'ombres", help: ["La lumière vient de face et la forme projette une ombre sur le mur", "Tourne la forme jusqu'à ce que son ombre remplisse le contour rose", 'Flèches : tourner gauche/droite et haut/bas · Q/E : tourner comme une horloge', '« Quelle ombre ? » : choisis vite la bonne ombre parmi 4 (touches 1-4)'], helpTouch: ["La lumière vient de face et la forme projette une ombre sur le mur", "Tourne la forme jusqu'à ce que son ombre remplisse le contour rose", 'Les boutons ronds la tournent, ou glisse sur la forme', '« Quelle ombre ? » : touche vite la bonne ombre parmi 4'], par: 'Possible en {n} tours', perfect: 'Parfait !', which: 'Quelle ombre projettera-t-elle sur le mur ?', solvedN: 'Tu as résolu {n} énigmes', rightN: '{n} bonnes réponses', puzzle: 'Énigme', timeUp: 'Temps écoulé !' },
    pt: { title: 'Teatro de Sombras', mode_relax: 'Enigmas de sombra', mode_pick: 'Qual sombra?', mode_rush: 'Corrida de sombras', help: ['A luz vem da frente e a forma projeta uma sombra na parede', 'Gire a forma até a sombra preencher exatamente o contorno rosa', 'Setas: girar esq./dir. e cima/baixo · Q/E: girar como relógio', '"Qual sombra?": escolha rápido a sombra certa entre 4 (teclas 1-4)'], helpTouch: ['A luz vem da frente e a forma projeta uma sombra na parede', 'Gire a forma até a sombra preencher exatamente o contorno rosa', 'Os botões redondos giram, ou deslize sobre a forma', '"Qual sombra?": toque rápido na sombra certa entre 4'], par: 'Dá em {n} giros', perfect: 'Perfeito!', which: 'Que sombra ela vai fazer na parede?', solvedN: 'Você resolveu {n} enigmas', rightN: '{n} respostas certas', puzzle: 'Enigma', timeUp: 'O tempo acabou!' },
    ru: { title: 'Театр теней', mode_relax: 'Теневые загадки', mode_pick: 'Какая тень?', mode_rush: 'Гонка теней', help: ['Свет падает спереди, и фигура отбрасывает тень на стену', 'Поворачивай фигуру, пока тень точно не заполнит розовый контур', 'Стрелки: влево/вправо и вверх/вниз · Q/E: вращать как часы', '«Какая тень?»: быстро выбери верную тень из 4 (клавиши 1-4)'], helpTouch: ['Свет падает спереди, и фигура отбрасывает тень на стену', 'Поворачивай фигуру, пока тень точно не заполнит розовый контур', 'Круглые кнопки поворачивают её, или проведи по фигуре', '«Какая тень?»: быстро коснись верной тени из 4'], par: 'Можно за {n} поворотов', perfect: 'Идеально!', which: 'Какую тень фигура отбросит на стену?', solvedN: 'Решено загадок: {n}', rightN: 'Верных ответов: {n}', puzzle: 'Загадка', timeUp: 'Время вышло!' },
    de: { title: 'Schattentheater', mode_relax: 'Schattenrätsel', mode_pick: 'Welcher Schatten?', mode_rush: 'Schattenrennen', help: ['Das Licht kommt von vorn und die Figur wirft einen Schatten an die Wand', 'Dreh die Figur, bis ihr Schatten genau den rosa Umriss füllt', 'Pfeile: links/rechts und hoch/runter drehen · Q/E: wie eine Uhr drehen', '„Welcher Schatten?": wähle schnell den richtigen von 4 (Tasten 1-4)'], helpTouch: ['Das Licht kommt von vorn und die Figur wirft einen Schatten an die Wand', 'Dreh die Figur, bis ihr Schatten genau den rosa Umriss füllt', 'Die runden Knöpfe drehen sie, oder wische über die Figur', '„Welcher Schatten?": tippe schnell den richtigen von 4'], par: 'Geht mit {n} Drehungen', perfect: 'Perfekt!', which: 'Welchen Schatten wirft sie an die Wand?', solvedN: 'Du hast {n} Rätsel gelöst', rightN: '{n} richtige Antworten', puzzle: 'Rätsel', timeUp: 'Zeit um!' },
  };

  GK.register('shadow-match', {
    w: 800, h: 600,
    bg: '#1d1430', accent: '#ff5fa2',
    modes: [{ id: 'relax', label: 'mode_relax' }, { id: 'pick', label: 'mode_pick' }, { id: 'rush', label: 'mode_rush' }],
    diffs: true, diffDefault: 1,
    text: T,

    init(g) {
      g.s = { round: 1, solved: 0, right: 0, streak: 0, lives: 3, clock: RUSH_T, queue: [], t: 0, botT: 40, over: false, hoverBtn: null, pressBtn: null, pressT: 0, hoverCard: -1, swipe: null };
      if (g.mode === 'pick' && !g.demo) newPick(g);
      else newPuzzle(g);
      if (g.demo) { g.s.appear = 1; g.s.demoT = 0; }
    },
    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      if (S.appear < 1) S.appear = Math.min(1, S.appear + 0.06);
      if (S.pressT > 0 && --S.pressT === 0) S.pressBtn = null;
      if (g.mode === 'pick') {
        if (S.answered < 0 && S.shape && !S.over) {
          S.qT -= 1 / 60;
          if (S.qT < 3 && Math.floor(S.qT * 60) % 60 === 0) g.sfx('tick');
          if (S.qT <= 0) {
            S.answered = 4; S.reveal = 0;
            S.cards.forEach(c => { c.st = c.key === S.key ? 1 : 0; });
            g.msg(g.t('timeUp'), 900, '#ffb3b3');
            wrongPick(g, null);
            g.after(1.3, () => { if (g.state !== 'play') return; if (S.lives <= 0) return g.end({ score: g.score, text: g.t('rightN', { n: S.right }) }); newPick(g); });
          }
        } else S.reveal += 1 / 60;
        g.hud([[g.t('lives'), '♥'.repeat(Math.max(0, S.lives)) || '—', '#ff6b8b'], [g.t('score'), String(g.score)], [g.t('best'), String(g.getBest() || 0)]]);
        return;
      }
      stepAnim(g);
      if (g.mode === 'rush' && !S.over) {
        S.clock -= 1 / 60;
        if (S.clock < 5 && Math.floor(S.clock * 60) % 60 === 0) g.sfx('tick');
        if (S.clock <= 0) { S.clock = 0; S.over = true; g.msg(g.t('timeUp'), 1000, '#ffb3b3'); g.end({ score: g.score, text: g.t('solvedN', { n: S.solved }) }); }
        g.hud([[g.t('time'), String(Math.ceil(S.clock)), S.clock < 10 ? '#ff6b6b' : '#7dff9b'], [g.t('score'), String(g.score)], [g.t('best'), String(g.getBest() || 0)]]);
      } else g.hud([[g.t('puzzle'), Math.min(S.round, PUZZLES) + '/' + PUZZLES], [g.t('moves'), String(S.moves)], [g.t('score'), String(g.score)]]);
    },
    idle(g) {
      const S = g.s;
      if (!S || !S.shape) return;
      S.t += 1 / 60;
      // ברקע התפריט הצורה מסתובבת לאט
      if (S.anim) { S.anim.t += 1 / 40; if (S.anim.t >= 1) { S.M = round(mul(MAT[S.anim.k], S.anim.M0)); S.anim = null; } }
      else if ((S.demoT = (S.demoT || 0) + 1) % 80 === 0) S.anim = { k: MKEYS[Math.floor(Math.random() * 4)], t: 0, M0: S.M };
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (g.mode === 'pick') { const d = /^Digit([1-4])$/.exec(c); if (d && !e.repeat) answer(g, +d[1] - 1); return; }
      const k = KEYMOVE[c];
      if (k) { turn(g, k); const b = BTN.find(b => b.k === k); if (b) { S.pressBtn = k; S.pressT = 8; } }
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (g.mode === 'pick') {
        if (type === 'move') S.hoverCard = p.kind === 'touch' ? -1 : cardAt(p.x, p.y);
        else if (type === 'down') { const i = cardAt(p.x, p.y); if (i >= 0) answer(g, i); }
        return;
      }
      if (type === 'move') {
        S.hoverBtn = p.kind === 'touch' ? null : btnAt(p.x, p.y);
        if (S.swipe && p.down) {
          const dx = p.x - S.swipe.x, dy = p.y - S.swipe.y;
          if (Math.hypot(dx, dy) > 40) {
            turn(g, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy < 0 ? 'up' : 'down'));
            S.swipe = { x: p.x, y: p.y };
          }
        }
        return;
      }
      if (type === 'up') { S.swipe = null; return; }
      if (type !== 'down') return;
      const b = btnAt(p.x, p.y);
      if (b) { turn(g, b); S.pressBtn = b; S.pressT = 8; return; }
      if (Math.hypot(p.x - OBJ.x, p.y - OBJ.y) < 150 || (p.y > 360 && p.x > 180 && p.x < 620)) S.swipe = { x: p.x, y: p.y };
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      if (g.mode === 'pick' && !g.demo) drawPick(g, ctx, S, S.t);
      else drawPlay(g, ctx, S, S.t);
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, h / 450);
      drawRoom(ctx, 800, 450, 0);
      const R = U.seeded(77);
      let shape = null;
      for (let i = 0; i < 20 && !shape; i++) shape = makeShape(5, R);
      const M = ORIENTS[5], key = projOf(shape, M);
      const wall = { x: 250, y: 30, w: 300, h: 250 };
      drawWall(ctx, wall, true, 0);
      const cs = 56;
      ctx.save(); U.rr(ctx, wall.x, wall.y, wall.w, wall.h, 6); ctx.clip();
      drawShadow(ctx, shape, M, wall.x + wall.w / 2, wall.y + wall.h / 2, cs, '#3d2c4e');
      drawOutline(ctx, key, wall.x + wall.w / 2, wall.y + wall.h / 2, cs, { stroke: '#7dff9b', lw: 5, glow: '#7dff9b' });
      ctx.restore();
      const lg = ctx.createLinearGradient(0, 450, 0, 280);
      lg.addColorStop(0, 'rgba(255,240,180,.22)'); lg.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(370, 450); ctx.lineTo(430, 450); ctx.lineTo(550, 280); ctx.lineTo(250, 280); ctx.closePath(); ctx.fill();
      drawObject(ctx, shape, mul(rot('y', 0.18), M), 400, 360, 46, '#ff8c42');
      // עוד שתי צורות קטנות בצד
      let s2 = null; for (let i = 0; i < 20 && !s2; i++) s2 = makeShape(4, R);
      drawObject(ctx, s2, ORIENTS[9], 150, 350, 36, '#4fb8ff');
      let s3 = null; for (let i = 0; i < 20 && !s3; i++) s3 = makeShape(4, R);
      drawObject(ctx, s3, ORIENTS[14], 655, 350, 36, '#7bd389');
      ctx.restore();
    },

    dev: { makeShape, projOf, pathTo, ORIENTS },
  });
})();
