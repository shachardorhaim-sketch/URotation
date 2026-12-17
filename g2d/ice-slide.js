// ============================================================
//  פיפו על הקרח — משחק 2D של URotation (המנוע: g2d/kit.js)
//  פיפו הפינגווין מחליק על הקרח ולא יכול לעצור עד שהוא נתקע בסלע (או מגיע לשלג).
//  צריך להגיע לדג. בהמשך: חורים במים, חיצים שמשנים כיוון, ומפתח שפותח שערים.
//  30 שלבים שנוצרים מזרע קבוע, וכל שלב נבדק בחיפוש לרוחב (BFS) — יש לו פתרון
//  ומספר המהלכים הקטן ביותר הוא היעד לשלושה כוכבים.
// ============================================================
(function () {
  'use strict';
  const LEVELS = 30;
  const ICE = 0, ROCK = 1, SNOW = 2, HOLE = 3, ARR = 4 /* 4..7 */, KEY = 8, DOOR = 9, WALL = 10;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const portrait = () => typeof innerWidth === 'number' && innerHeight > innerWidth * 1.05;
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // =================== חוקי ההחלקה ===================
  // מחליק מ-(sx,sy) בכיוון d. מחזיר את המסלול ואיך זה נגמר: stop / fish / hole / none
  function slide(L, sx, sy, key, d) {
    let x = sx, y = sy, k = key;
    const path = [], seen = new Set();
    for (let s = 0; s < 300; s++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) break;
      const t = L.map[ny * L.cols + nx];
      if (t === ROCK || t === WALL || (t === DOOR && !k)) break;
      x = nx; y = ny;
      const step = { x, y, d };
      path.push(step);
      if (x === L.fx && y === L.fy) return { x, y, k, path, res: 'fish' };
      if (t === HOLE) return { x, y, k, path, res: 'hole' };
      if (t === KEY && !k) { k = 1; step.key = 1; }
      if (t === SNOW) { step.snow = 1; break; }
      if (t >= ARR && t < ARR + 4) {
        d = t - ARR; step.turn = d;
        const sg = x + ',' + y + ',' + d;
        if (seen.has(sg)) break;
        seen.add(sg);
      }
    }
    return { x, y, k, path, res: path.length ? 'stop' : 'none' };
  }
  // BFS: מסלול קצר ביותר (רשימת כיוונים) מהמצב הנתון, או null
  function bfs(L, sx, sy, key) {
    const enc = (x, y, k) => (k * L.rows + y) * L.cols + x;
    const prev = new Map(), q = [[sx, sy, key]];
    prev.set(enc(sx, sy, key), null);
    for (let h = 0; h < q.length; h++) {
      const [x, y, k] = q[h];
      for (let d = 0; d < 4; d++) {
        const r = slide(L, x, y, k, d);
        if (r.res === 'none' || r.res === 'hole') continue;
        const e = enc(r.x, r.y, r.k);
        if (r.res === 'fish') {
          const dirs = [d];
          let cur = enc(x, y, k);
          while (prev.get(cur)) { const p = prev.get(cur); dirs.push(p.d); cur = p.from; }
          return dirs.reverse();
        }
        if (prev.has(e)) continue;
        prev.set(e, { from: enc(x, y, k), d });
        q.push([r.x, r.y, r.k]);
      }
    }
    return null;
  }

  // =================== יצירת שלבים ===================
  function spec(lv) {
    if (lv <= 5) return { cols: 7, rows: 6, rocks: 0.13, snow: 0, holes: 0, arrows: 0, key: 0, lo: [2, 2, 3, 3, 4][lv - 1], hi: [2, 3, 3, 4, 4][lv - 1] };
    if (lv <= 10) return { cols: 8, rows: 6, rocks: 0.12, snow: 3, holes: 0, arrows: 0, key: 0, lo: 4 + Math.floor((lv - 6) / 3), hi: 5 + Math.floor((lv - 6) / 2), need: 'snow' };
    if (lv <= 15) return { cols: 9, rows: 7, rocks: 0.12, snow: 2, holes: 4, arrows: 0, key: 0, lo: 5, hi: 6 + Math.floor((lv - 11) / 2), need: 'hole' };
    if (lv <= 20) return { cols: 9, rows: 7, rocks: 0.11, snow: 1, holes: 2, arrows: 3, key: 0, lo: 5, hi: 7 + Math.floor((lv - 16) / 2), need: 'arrow' };
    if (lv <= 25) return { cols: 10, rows: 8, rocks: 0.11, snow: 2, holes: 2, arrows: 0, key: 1, lo: 6, hi: 8 + Math.floor((lv - 21) / 2), need: 'key' };
    return { cols: 10, rows: 8, rocks: 0.11, snow: 2, holes: 3, arrows: 3, key: 1, lo: 7, hi: 9 + Math.floor((lv - 26) / 2), need: 'key' };
  }
  function build(lv, seed) {
    const sp = spec(lv);
    let best = null;
    for (let a = 0; a < 6000; a++) {
      const R = rng(seed * 7919 + a * 104729 + 11), cols = sp.cols, rows = sp.rows, N = cols * rows;
      const map = new Uint8Array(N);
      const free = () => { for (let t = 0; t < 200; t++) { const i = Math.floor(R() * N); if (map[i] === ICE) return i; } return -1; };
      const nr = Math.round(N * sp.rocks * (0.8 + R() * 0.4));
      for (let k = 0; k < nr; k++) { const i = free(); if (i >= 0) map[i] = ROCK; }
      for (let k = 0; k < sp.snow; k++) { const i = free(); if (i >= 0) map[i] = SNOW; }
      for (let k = 0; k < sp.holes; k++) { const i = free(); if (i >= 0) map[i] = HOLE; }
      for (let k = 0; k < sp.arrows; k++) { const i = free(); if (i >= 0) map[i] = ARR + Math.floor(R() * 4); }
      let doors = [];
      if (sp.key) {
        const i = free(); if (i >= 0) map[i] = KEY;
        // קיר שערים: חוצה את הלוח בטור אחד, עם שער אחד או שניים
        const c = 2 + Math.floor(R() * (cols - 4));
        for (let y = 0; y < rows; y++) { const j = y * cols + c; if (map[j] !== KEY) map[j] = WALL; }
        const nd = 1 + Math.floor(R() * 2);
        for (let k = 0; k < nd; k++) { const y = Math.floor(R() * rows); map[y * cols + c] = DOOR; doors.push(y * cols + c); }
      }
      const s = free(); if (s < 0) continue;
      map[s] = ICE;
      const f = free(); if (f < 0 || f === s) continue;
      const L = { cols, rows, map, sx: s % cols, sy: (s / cols) | 0, fx: f % cols, fy: (f / cols) | 0 };
      if (Math.abs(L.sx - L.fx) + Math.abs(L.sy - L.fy) < 3) continue;
      const sol = bfs(L, L.sx, L.sy, 0);
      if (!sol || sol.length < sp.lo || sol.length > sp.hi + 2) continue;
      // הכלי החדש צריך להיות חלק מהפתרון
      if (sp.need === 'key') {
        const L2 = Object.assign({}, L, { map: map.map(v => (v === DOOR ? ROCK : v)) });
        if (bfs(L2, L.sx, L.sy, 0)) continue;
      }
      if (sp.need === 'snow' || sp.need === 'arrow') {
        let x = L.sx, y = L.sy, k = 0, used = false;
        for (const d of sol) { const r = slide(L, x, y, k, d); if (r.path.some(p => (sp.need === 'snow' ? p.snow : p.turn !== undefined))) used = true; x = r.x; y = r.y; k = r.k; }
        if (!used) continue;
      }
      if (sp.need === 'hole') {
        // לפחות חור אחד צמוד למסלול, כדי שיהיה מסוכן באמת
        let x = L.sx, y = L.sy, near = false;
        for (const d of sol) { const r = slide(L, x, y, 0, d); for (const p of r.path) for (let e = 0; e < 4; e++) { const nx = p.x + DX[e], ny = p.y + DY[e]; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && map[ny * cols + nx] === HOLE) near = true; } x = r.x; y = r.y; }
        if (!near) continue;
      }
      L.par = sol.length; L.sol = sol;
      if (sol.length <= sp.hi) return L;
      if (!best || sol.length < best.par) best = L;
    }
    return best;
  }
  const levelCache = {};
  const levelMap = lv => levelCache[lv] || (levelCache[lv] = build(lv, 600 + lv * 37));

  // =================== מצב ===================
  function makeState(g, L, demo) {
    const S = {
      L, map: Uint8Array.from(L.map), px: L.sx, py: L.sy, key: 0, dir: 2,
      dx: L.sx, dy: L.sy, anim: null, queue: -1, moves: 0, hints: 0, hintDir: -1, hintT: 0, hist: [],
      falling: 0, won: false, winT: 0, t: 0, botT: 0, intro: demo ? 99 : 0, hoverBtn: null, press: null, pressT: 0,
      squash: 0, tilt: 0, keyGot: 0, doorOpen: 0, swipe: null, demoT: 0,
    };
    layout(g, S);
    return S;
  }
  function layout(g, S) {
    const L = S.L, W = g.W, H = g.H;
    if (W >= H) {
      const side = 140, c = Math.floor(Math.min((W - side - 80) / L.cols, (H - 80) / L.rows, 84));
      S.c = c; S.bw = c * L.cols; S.bh = c * L.rows;
      S.bx = Math.round((W - side - S.bw) / 2 + 10); S.by = Math.round((H - S.bh) / 2 + 8);
      const sx = Math.round((S.bx + S.bw + 30 + W) / 2);
      S.btns = [
        { id: 'undo', x: sx - 38, y: H / 2 - 150, w: 76, h: 76, key: 'Z' },
        { id: 'hint', x: sx - 38, y: H / 2 - 50, w: 76, h: 76, key: 'H' },
        { id: 'restart', x: sx - 38, y: H / 2 + 50, w: 76, h: 76, key: 'R' },
      ];
      S.keySlot = { x: sx, y: H / 2 - 210 };
    } else {
      const c = Math.floor(Math.min((W - 50) / L.cols, (H - 260) / L.rows, 84));
      S.c = c; S.bw = c * L.cols; S.bh = c * L.rows;
      S.bx = Math.round((W - S.bw) / 2); S.by = Math.round(40 + (H - 260 - S.bh) / 2);
      const y = S.by + S.bh + 50;
      S.btns = ['undo', 'hint', 'restart'].map((id, i) => ({ id, x: W / 2 - 138 + i * 100, y, w: 76, h: 76, key: 'ZHR'[i] }));
      S.keySlot = { x: W / 2 + 210, y: y + 38 };
    }
  }
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;
  const curL = S => ({ cols: S.L.cols, rows: S.L.rows, map: S.map, fx: S.L.fx, fy: S.L.fy });

  // =================== פעולות ===================
  function move(g, d) {
    const S = g.s;
    if (S.won || S.falling) return;
    if (S.anim) { S.queue = d; return; }
    S.dir = d;
    const r = slide(curL(S), S.px, S.py, S.key, d);
    if (r.res === 'none') { S.squash = 1; g.sfx('bounce', { p: 1.4 }); return; }
    S.hist.push({ x: S.px, y: S.py, k: S.key });
    S.moves++;
    S.hintDir = -1; S.hintT = 0;
    S.anim = { path: r.path, i: 0, f: 0, sx: S.px, sy: S.py, res: r.res, k: r.k };
    g.sfx('whoosh');
    hud(g);
  }
  function finishSlide(g) {
    const S = g.s, A = S.anim;
    S.anim = null;
    S.px = A.path[A.path.length - 1].x; S.py = A.path[A.path.length - 1].y;
    S.dx = S.px; S.dy = S.py;
    if (A.res === 'fish') { win(g); return; }
    if (A.res === 'hole') {
      S.falling = 1;
      g.sfx('splash'); g.shake(5);
      const x = S.bx + (S.px + 0.5) * S.c, y = S.by + (S.py + 0.5) * S.c;
      g.burst(x, y, { n: 26, color: ['#ffffff', '#a8e6ff', '#4fb8ff'], speed: 4, life: 34, gravity: 0.18 });
      return;
    }
    S.squash = 1;
    g.sfx('bounce');
    const last = A.path[A.path.length - 1];
    if (last.snow) g.burst(S.bx + (S.px + 0.5) * S.c, S.by + (S.py + 0.75) * S.c, { n: 14, color: ['#ffffff', '#e6f6ff'], speed: 2.2, life: 26, gravity: 0.06 });
    if (S.queue >= 0) { const q = S.queue; S.queue = -1; move(g, q); }
  }
  function respawn(g) {
    const S = g.s;
    S.falling = 0;
    S.px = S.dx = S.L.sx; S.py = S.dy = S.L.sy; S.key = 0; S.keyGot = 0; S.doorOpen = 0;
    S.map = Uint8Array.from(S.L.map);
    S.hist = [];
    S.squash = 1;
    g.sfx('pop');
    g.burst(S.bx + (S.px + 0.5) * S.c, S.by + (S.py + 0.5) * S.c, { n: 12, color: ['#ffffff', '#bff0ff'], speed: 2, life: 24, gravity: 0 });
  }
  function undo(g) {
    const S = g.s;
    if (S.won || S.anim || S.falling || !S.hist.length) { g.sfx('error'); return; }
    const h = S.hist.pop();
    S.px = S.dx = h.x; S.py = S.dy = h.y;
    if (S.key && !h.k) { S.key = 0; S.keyGot = 0; S.doorOpen = 0; S.map = Uint8Array.from(S.L.map); }
    g.sfx('whoosh');
    hud(g);
  }
  function hint(g) {
    const S = g.s;
    if (S.won || S.anim || S.falling) return;
    const sol = bfs(curL(S), S.px, S.py, S.key);
    if (!sol) { g.msg(g.t('stuck'), 1800); return; }
    if (S.hintDir !== sol[0]) { S.hints++; S.moves += 2; }
    S.hintDir = sol[0]; S.hintT = 200;
    g.sfx('power');
    hud(g);
  }
  function win(g) {
    const S = g.s, par = S.L.par;
    S.won = true; S.winT = 0;
    const stars = S.moves <= par ? 3 : S.moves <= par + 2 ? 2 : 1;
    const x = S.bx + (S.px + 0.5) * S.c, y = S.by + (S.py + 0.5) * S.c;
    g.burst(x, y, { n: 30, color: ['#ffd93d', '#ffffff', '#7fd3ff', '#ff7ab8'], speed: 4.5, life: 50, gravity: 0.08, shape: 'square', size: 5 });
    g.sfx('coin');
    if (!g.demo) g.completeLevel(stars, { text: g.t('result', { n: S.moves, p: par }), delay: 1200 });
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); }
    else if (b.id === 'undo') undo(g);
    else if (b.id === 'hint') hint(g);
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('moves'), S.moves], [g.t('goal'), S.L.par]]);
  }

  function stepWorld(g, S) {
    S.t++;
    if (S.intro < 99) S.intro++;
    if (S.squash > 0) S.squash = Math.max(0, S.squash - 0.07);
    if (S.hintT > 0 && --S.hintT === 0) S.hintDir = -1;
    if (S.keyGot > 0 && S.keyGot < 1) S.keyGot = Math.min(1, S.keyGot + 0.04);
    if (S.doorOpen > 0 && S.doorOpen < 1) S.doorOpen = Math.min(1, S.doorOpen + 0.03);
    if (S.falling) { S.falling++; if (S.falling > 50) respawn(g); }
    if (S.won) S.winT++;
    const A = S.anim;
    if (A) {
      A.f = Math.min(0.55, A.f + 0.06);              // מאיץ
      A.i += A.f;
      while (A.i >= 1 && A.path.length) {
        const st = A.path.shift();
        A.i -= 1;
        A.sx = st.x; A.sy = st.y;
        if (st.key) {
          S.key = 1; S.keyGot = 0.01; S.doorOpen = 0.01;
          S.map[st.y * S.L.cols + st.x] = ICE;
          g.sfx('power');
          g.burst(S.bx + (st.x + 0.5) * S.c, S.by + (st.y + 0.5) * S.c, { n: 18, color: ['#ffd93d', '#fff3a0', '#ffffff'], speed: 3, life: 30, gravity: 0 });
        }
        if (st.turn !== undefined) { S.dir = st.turn; g.tone({ f: 500, f2: 900, dur: 0.08, type: 'triangle', vol: 0.1 }); }
        if (!A.path.length) { A.path.push(st); finishSlide(g); return; }
      }
      const nx = A.path[0].x, ny = A.path[0].y;
      S.dx = A.sx + (nx - A.sx) * A.i; S.dy = A.sy + (ny - A.sy) * A.i;
      if (S.t % 3 === 0) g.burst(S.bx + (S.dx + 0.5) * S.c, S.by + (S.dy + 0.85) * S.c, { n: 1, color: '#e8f8ff', speed: 0.6, life: 18, gravity: 0, size: 3 });
    }
  }
  function botStep(g) {
    const S = g.s;
    if (S.won || S.anim || S.falling || ++S.botT < 10) return;
    S.botT = 0;
    const sol = bfs(curL(S), S.px, S.py, S.key);
    if (!sol) { press(g, S.btns[2]); return; }
    move(g, sol[0]);
  }

  // =================== ציור ===================
  function drawBack(g, ctx, W, H, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#7cc6f2'); gr.addColorStop(0.55, '#cdeeff'); gr.addColorStop(1, '#eaf8ff');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#b6dcf2';
    ctx.beginPath(); ctx.moveTo(0, H * 0.5);
    for (let x = 0; x <= W; x += W / 8) ctx.lineTo(x, H * (0.3 + 0.12 * Math.abs(Math.sin(x * 0.013 + 1))));
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(0, H * 0.62);
    for (let x = 0; x <= W; x += W / 6) ctx.lineTo(x, H * (0.55 + 0.06 * Math.sin(x * 0.02)));
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    // פתיתי שלג
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + Math.sin(t * 0.01 + i) * 20 + t * 0.2) % W, y = (i * 53 + t * (0.4 + (i % 3) * 0.2)) % H;
      g.circle(ctx, x, y, 1.2 + (i % 3) * 0.8); ctx.fill();
    }
  }
  function drawField(g, ctx, S) {
    const L = S.L, c = S.c;
    // גדת שלג סביב הלוח
    g.rr(ctx, S.bx - 18, S.by - 18 + 8, S.bw + 36, S.bh + 36, 26); ctx.fillStyle = 'rgba(40,90,140,.25)'; ctx.fill();
    g.rr(ctx, S.bx - 18, S.by - 18, S.bw + 36, S.bh + 36, 26); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#d6ecfa'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let x = S.bx + 4; x <= S.bx + S.bw - 4; x += 34) { g.circle(ctx, x, S.by - 16, 9); ctx.fill(); g.circle(ctx, x + 17, S.by + S.bh + 16, 9); ctx.fill(); }
    for (let y = S.by + 4; y <= S.by + S.bh - 4; y += 34) { g.circle(ctx, S.bx - 16, y + 17, 9); ctx.fill(); g.circle(ctx, S.bx + S.bw + 16, y, 9); ctx.fill(); }
    const ig = ctx.createLinearGradient(S.bx, S.by, S.bx + S.bw, S.by + S.bh);
    ig.addColorStop(0, '#bfeaff'); ig.addColorStop(0.5, '#9fdcfb'); ig.addColorStop(1, '#b8e6ff');
    g.rr(ctx, S.bx - 2, S.by - 2, S.bw + 4, S.bh + 4, 10); ctx.fillStyle = ig; ctx.fill();
    // סדקים וברק
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < L.cols * L.rows; i++) {
      const x = S.bx + (i % L.cols) * c, y = S.by + ((i / L.cols) | 0) * c;
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.strokeRect(x + 0.5, y + 0.5, c - 1, c - 1);
      if ((i * 7) % 5 === 0) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(x + c * 0.2, y + c * 0.3); ctx.lineTo(x + c * 0.4, y + c * 0.25); ctx.lineTo(x + c * 0.5, y + c * 0.4); ctx.stroke(); }
    }
    const sh = ((S.t * 2) % (S.bw * 3)) - S.bw;
    ctx.save(); g.rr(ctx, S.bx, S.by, S.bw, S.bh, 8); ctx.clip();
    const lg = ctx.createLinearGradient(S.bx + sh - 80, S.by, S.bx + sh + 80, S.by + S.bh);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,.25)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg; ctx.fillRect(S.bx, S.by, S.bw, S.bh);
    ctx.restore();
  }
  function drawTile(g, ctx, S, t, x, y, c, i) {
    const tt = S.t;
    if (t === ROCK) {
      ctx.fillStyle = 'rgba(30,60,90,.25)'; ctx.beginPath(); ctx.ellipse(x + c / 2, y + c * 0.82, c * 0.4, c * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      const rg = ctx.createLinearGradient(x, y, x + c, y + c);
      rg.addColorStop(0, '#9aa7b8'); rg.addColorStop(1, '#5d6a7e');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.moveTo(x + c * 0.12, y + c * 0.8); ctx.lineTo(x + c * 0.18, y + c * 0.42); ctx.lineTo(x + c * 0.4, y + c * 0.2); ctx.lineTo(x + c * 0.7, y + c * 0.22); ctx.lineTo(x + c * 0.88, y + c * 0.48); ctx.lineTo(x + c * 0.88, y + c * 0.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(x + c * 0.2, y + c * 0.42); ctx.lineTo(x + c * 0.4, y + c * 0.2); ctx.lineTo(x + c * 0.7, y + c * 0.22); ctx.lineTo(x + c * 0.84, y + c * 0.42); ctx.quadraticCurveTo(x + c * 0.6, y + c * 0.36, x + c * 0.5, y + c * 0.44); ctx.quadraticCurveTo(x + c * 0.35, y + c * 0.36, x + c * 0.2, y + c * 0.42); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x + c * 0.25, y + c * 0.5, c * 0.12, c * 0.2);
    } else if (t === WALL) {
      const wg = ctx.createLinearGradient(x, y, x, y + c);
      wg.addColorStop(0, '#e9f8ff'); wg.addColorStop(1, '#a9d8f2');
      ctx.fillStyle = wg; ctx.fillRect(x, y + 1, c, c - 2);
      ctx.strokeStyle = '#7fb8dc'; ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, c - 2, c - 2);
      ctx.beginPath(); ctx.moveTo(x, y + c / 2); ctx.lineTo(x + c, y + c / 2); ctx.moveTo(x + c / 2, y + 1); ctx.lineTo(x + c / 2, y + c / 2); ctx.moveTo(x + c * 0.25, y + c / 2); ctx.lineTo(x + c * 0.25, y + c - 1); ctx.moveTo(x + c * 0.75, y + c / 2); ctx.lineTo(x + c * 0.75, y + c - 1); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 4, y + 4, c * 0.3, 3);
    } else if (t === SNOW) {
      ctx.fillStyle = '#ffffff';
      for (const [ox, oy, r] of [[0.3, 0.6, 0.22], [0.55, 0.5, 0.26], [0.72, 0.65, 0.2], [0.45, 0.7, 0.22]]) { g.circle(ctx, x + c * ox, y + c * oy, c * r); ctx.fill(); }
      ctx.fillStyle = 'rgba(160,200,230,.5)'; ctx.beginPath(); ctx.ellipse(x + c * 0.5, y + c * 0.85, c * 0.38, c * 0.06, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#bfe8ff'; const sp = (tt * 0.05 + i) % 6.28; g.circle(ctx, x + c * (0.4 + 0.2 * Math.sin(sp)), y + c * 0.45, c * 0.03); ctx.fill();
    } else if (t === HOLE) {
      ctx.fillStyle = '#e8f8ff'; ctx.beginPath(); ctx.ellipse(x + c / 2, y + c / 2, c * 0.44, c * 0.38, 0, 0, Math.PI * 2); ctx.fill();
      const hg = ctx.createRadialGradient(x + c / 2, y + c / 2, 2, x + c / 2, y + c / 2, c * 0.4);
      hg.addColorStop(0, '#0d3a6e'); hg.addColorStop(1, '#1f6fb0');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(x + c / 2, y + c / 2, c * 0.38, c * 0.32, 0, 0, Math.PI * 2); ctx.fill();
      const ph = (tt % 70) / 70;
      ctx.strokeStyle = 'rgba(180,230,255,' + (0.6 * (1 - ph)).toFixed(3) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x + c / 2, y + c / 2, c * 0.3 * ph + 2, c * 0.25 * ph + 2, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (t >= ARR && t < ARR + 4) {
      const d = t - ARR;
      g.rr(ctx, x + c * 0.08, y + c * 0.08, c * 0.84, c * 0.84, c * 0.16); ctx.fillStyle = 'rgba(70,140,255,.35)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.translate(x + c / 2, y + c / 2); ctx.rotate(d * Math.PI / 2);
      for (let k = 0; k < 2; k++) {
        const o = ((tt * 0.03 + k * 0.5) % 1) * c * 0.3 - c * 0.15;
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(((tt * 0.03 + k * 0.5) % 1) * Math.PI);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = c * 0.1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(-c * 0.18, -o + c * 0.08); ctx.lineTo(0, -o - c * 0.1); ctx.lineTo(c * 0.18, -o + c * 0.08); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    } else if (t === KEY) {
      const b = Math.sin(tt * 0.08 + i) * c * 0.05;
      ctx.save(); ctx.translate(x + c / 2, y + c / 2 + b); ctx.rotate(-0.6);
      ctx.fillStyle = 'rgba(255,230,120,.35)'; g.circle(ctx, 0, 0, c * 0.36); ctx.fill();
      ctx.strokeStyle = '#c98a12'; ctx.fillStyle = '#ffd23f'; ctx.lineWidth = 2;
      g.circle(ctx, -c * 0.14, 0, c * 0.13); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9fdcfb'; g.circle(ctx, -c * 0.14, 0, c * 0.05); ctx.fill();
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(-c * 0.02, -c * 0.04, c * 0.3, c * 0.08); ctx.strokeRect(-c * 0.02, -c * 0.04, c * 0.3, c * 0.08);
      ctx.fillRect(c * 0.18, c * 0.04, c * 0.06, c * 0.08); ctx.fillRect(c * 0.08, c * 0.04, c * 0.05, c * 0.06);
      ctx.restore();
    } else if (t === DOOR) {
      const op = S.key ? S.doorOpen : 0;
      ctx.globalAlpha = 1 - op * 0.75;
      const dg = ctx.createLinearGradient(x, y, x + c, y);
      dg.addColorStop(0, '#6fb6e8'); dg.addColorStop(0.5, '#a8dcff'); dg.addColorStop(1, '#5aa3d8');
      g.rr(ctx, x + c * 0.08, y + c * 0.06, c * 0.84, c * 0.88, c * 0.12); ctx.fillStyle = dg; ctx.fill();
      ctx.strokeStyle = '#2f6fa0'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + c * (0.08 + k * 0.21), y + c * 0.1); ctx.lineTo(x + c * (0.08 + k * 0.21), y + c * 0.9); ctx.stroke(); }
      if (!S.key) {
        g.rr(ctx, x + c * 0.34, y + c * 0.42, c * 0.32, c * 0.28, c * 0.05); ctx.fillStyle = '#ffd23f'; ctx.fill();
        ctx.strokeStyle = '#c98a12'; ctx.lineWidth = c * 0.05; ctx.beginPath(); ctx.arc(x + c / 2, y + c * 0.42, c * 0.1, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#6b4a10'; g.circle(ctx, x + c / 2, y + c * 0.54, c * 0.035); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  function drawFish(g, ctx, x, y, c, t) {
    const b = Math.sin(t * 0.12) * c * 0.04, w = Math.sin(t * 0.25) * 0.25;
    ctx.save(); ctx.translate(x, y + b);
    ctx.fillStyle = 'rgba(255,240,150,.4)'; g.circle(ctx, 0, 0, c * 0.38 + Math.sin(t * 0.1) * 2); ctx.fill();
    ctx.rotate(w * 0.3);
    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath(); ctx.moveTo(c * 0.18, 0); ctx.lineTo(c * 0.36, -c * 0.14 + w * c * 0.1); ctx.lineTo(c * 0.36, c * 0.14 + w * c * 0.1); ctx.closePath(); ctx.fill();
    const fg = ctx.createLinearGradient(0, -c * 0.14, 0, c * 0.14);
    fg.addColorStop(0, '#ffb347'); fg.addColorStop(1, '#ff7a2e');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(-c * 0.02, 0, c * 0.24, c * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe2b8'; ctx.beginPath(); ctx.ellipse(-c * 0.04, c * 0.05, c * 0.16, c * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; g.circle(ctx, -c * 0.14, -c * 0.03, c * 0.05); ctx.fill();
    ctx.fillStyle = '#1a1a2a'; g.circle(ctx, -c * 0.15, -c * 0.03, c * 0.025); ctx.fill();
    ctx.restore();
  }
  // פיפו: פינגווין עם צעיף אדום
  function drawPenguin(g, ctx, x, y, c, dir, o) {
    o = o || {};
    const sq = o.squash || 0, sl = o.sliding ? 1 : 0, t = o.t || 0;
    ctx.save(); ctx.translate(x, y + c * 0.06);
    ctx.fillStyle = 'rgba(30,70,110,.25)'; ctx.beginPath(); ctx.ellipse(0, c * 0.32, c * 0.26, c * 0.07, 0, 0, Math.PI * 2); ctx.fill();
    const face = dir === 1 ? 1 : dir === 3 ? -1 : 0;
    const lean = sl ? (face ? face * 0.22 : 0) : Math.sin(t * 0.08) * 0.04;
    ctx.rotate(lean);
    ctx.scale(1 + Math.sin(sq * Math.PI) * 0.15, 1 - Math.sin(sq * Math.PI) * 0.15);
    if (o.scale != null) ctx.scale(o.scale, o.scale);
    // רגליים
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath(); ctx.ellipse(-c * 0.1, c * 0.3, c * 0.09, c * 0.04, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(c * 0.1, c * 0.3, c * 0.09, c * 0.04, 0, 0, Math.PI * 2); ctx.fill();
    // גוף
    ctx.fillStyle = '#26314d';
    ctx.beginPath(); ctx.ellipse(0, c * 0.02, c * 0.25, c * 0.31, 0, 0, Math.PI * 2); ctx.fill();
    // כנפיים
    const fl = sl ? 0.9 : 0.3 + Math.sin(t * 0.1) * 0.05;
    ctx.save(); ctx.translate(-c * 0.22, c * 0.02); ctx.rotate(fl); ctx.beginPath(); ctx.ellipse(0, c * 0.1, c * 0.06, c * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(c * 0.22, c * 0.02); ctx.rotate(-fl); ctx.beginPath(); ctx.ellipse(0, c * 0.1, c * 0.06, c * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (dir !== 0) {
      // בטן לבנה ופנים
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(face * c * 0.04, c * 0.07, c * 0.17, c * 0.23, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(face * c * 0.04 - c * 0.07, -c * 0.13, c * 0.08, c * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(face * c * 0.04 + c * 0.07, -c * 0.13, c * 0.08, c * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      const blink = (t % 180) < 6;
      ctx.fillStyle = '#1a1a2a';
      if (blink) { ctx.fillRect(face * c * 0.06 - c * 0.1, -c * 0.13, c * 0.06, c * 0.015); ctx.fillRect(face * c * 0.06 + c * 0.04, -c * 0.13, c * 0.06, c * 0.015); }
      else { g.circle(ctx, face * c * 0.06 - c * 0.07, -c * 0.13, c * 0.035); ctx.fill(); g.circle(ctx, face * c * 0.06 + c * 0.07, -c * 0.13, c * 0.035); ctx.fill(); ctx.fillStyle = '#fff'; g.circle(ctx, face * c * 0.06 - c * 0.06, -c * 0.145, c * 0.012); ctx.fill(); g.circle(ctx, face * c * 0.06 + c * 0.08, -c * 0.145, c * 0.012); ctx.fill(); }
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath(); ctx.moveTo(face * c * 0.06 - c * 0.05, -c * 0.06); ctx.lineTo(face * c * 0.06 + c * 0.05, -c * 0.06); ctx.lineTo(face * c * 0.06 + face * c * 0.06, -c * 0.01); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,120,150,.45)'; g.circle(ctx, face * c * 0.04 - c * 0.13, -c * 0.04, c * 0.03); ctx.fill(); g.circle(ctx, face * c * 0.04 + c * 0.13, -c * 0.04, c * 0.03); ctx.fill();
    }
    // צעיף
    ctx.fillStyle = '#e8434f';
    g.rr(ctx, -c * 0.22, c * 0.0, c * 0.44, c * 0.07, c * 0.03); ctx.fill();
    const tail = sl ? -face * c * 0.12 : 0;
    ctx.beginPath(); ctx.moveTo(c * 0.1, c * 0.05); ctx.lineTo(c * 0.16 + tail, c * 0.2); ctx.lineTo(c * 0.06 + tail, c * 0.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-c * 0.12, c * 0.015, c * 0.04, c * 0.04); ctx.fillRect(c * 0.04, c * 0.015, c * 0.04, c * 0.04);
    // כובע גרב קטן
    ctx.fillStyle = '#3b7bff';
    ctx.beginPath(); ctx.arc(0, -c * 0.2, c * 0.16, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; g.circle(ctx, 0, -c * 0.37, c * 0.05); ctx.fill();
    ctx.restore();
  }
  function drawWorld(g, ctx, S) {
    const L = S.L, c = S.c;
    drawField(g, ctx, S);
    for (let i = 0; i < L.cols * L.rows; i++) {
      const t = S.map[i];
      if (t === ICE) continue;
      const gx = i % L.cols, gy = (i / L.cols) | 0;
      let sc = 1;
      if (S.intro < 99) { const u = Math.max(0, Math.min(1, (S.intro - (gx + gy) * 1.2) / 12)); sc = u <= 0 ? 0 : g.ease.back(u); }
      if (sc < 0.01) continue;
      const x = S.bx + gx * c, y = S.by + gy * c;
      ctx.save(); ctx.translate(x + c / 2, y + c / 2); ctx.scale(sc, sc); ctx.translate(-x - c / 2, -y - c / 2);
      drawTile(g, ctx, S, t, x, y, c, i);
      ctx.restore();
    }
    if (!S.won) drawFish(g, ctx, S.bx + (L.fx + 0.5) * c, S.by + (L.fy + 0.5) * c, c, S.t);
    // רמז: חץ גדול ליד פיפו
    if (S.hintDir >= 0) {
      const d = S.hintDir, x = S.bx + (S.px + 0.5 + DX[d] * 0.75) * c, y = S.by + (S.py + 0.5 + DY[d] * 0.75) * c;
      ctx.save(); ctx.translate(x, y); ctx.rotate(d * Math.PI / 2); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(S.t * 0.25);
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a06a00'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -c * 0.3); ctx.lineTo(c * 0.24, 0); ctx.lineTo(c * 0.09, 0); ctx.lineTo(c * 0.09, c * 0.22); ctx.lineTo(-c * 0.09, c * 0.22); ctx.lineTo(-c * 0.09, 0); ctx.lineTo(-c * 0.24, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    const px = S.bx + (S.dx + 0.5) * c, py = S.by + (S.dy + 0.5) * c;
    if (S.falling) {
      const k = Math.max(0, 1 - S.falling / 25);
      if (k > 0) drawPenguin(g, ctx, px, py + (1 - k) * c * 0.2, c, S.dir, { scale: k, t: S.t });
    } else {
      const jump = S.won ? Math.abs(Math.sin(S.winT * 0.15)) * c * 0.25 : 0;
      drawPenguin(g, ctx, px, py - jump, c, S.won ? 2 : S.dir, { squash: S.squash, sliding: !!S.anim, t: S.t });
      if (S.won && S.winT < 60) drawFish(g, ctx, px + c * 0.2, py - c * 0.1 - jump, c * 0.6, S.t);
    }
    if (S.key) {
      // המפתח שנאסף מופיע בפינה
      const k = S.keyGot;
      ctx.save(); ctx.translate(S.keySlot.x, S.keySlot.y); ctx.scale(k, k);
      ctx.fillStyle = 'rgba(255,255,255,.75)'; g.circle(ctx, 0, 0, 30); ctx.fill();
      drawTile(g, ctx, S, KEY, -c / 2, -c / 2, c, 0);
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
    g.rr(ctx, b.x, b.y + 6, b.w, b.h, 20); ctx.fillStyle = 'rgba(40,90,140,.3)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 20);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#6fb0ff' : '#4f95f0'); gr.addColorStop(1, hot ? '#3a74d0' : '#2f62b8');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.w * 0.62, '#ffffff');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, weight: 800, color: '#dbeaff' });
  }

  const T = {
    he: { title: 'פיפו על הקרח', help: ['פיפו הפינגווין רעב! הבא אותו אל הדג', 'על הקרח הוא מחליק עד שהוא נתקע בסלע. על שלג הוא עוצר', 'היזהר מחורים במים! חיצים משנים כיוון, ומפתח פותח שערים. חצים / WASD, Z ביטול, H רמז'], helpTouch: ['פיפו הפינגווין רעב! הבא אותו אל הדג', 'החלק עם האצבע לכיוון הרצוי. על הקרח הוא מחליק עד שהוא נתקע בסלע', 'היזהר מחורים במים! חיצים משנים כיוון, ומפתח פותח שערים'], goal: 'יעד', stuck: 'מכאן אין דרך לדג — בטל צעד או התחל מחדש', result: 'מהלכים: {n} · יעד ל-3 כוכבים: {p}' },
    en: { title: 'Pipo on Ice', help: ['Pipo the penguin is hungry! Get him to the fish', 'On ice he slides until he bumps into a rock. Snow stops him', 'Watch out for water holes! Arrows change direction and a key opens gates. Arrows / WASD, Z undo, H hint'], helpTouch: ['Pipo the penguin is hungry! Get him to the fish', 'Swipe in a direction. On ice he slides until he bumps into a rock', 'Watch out for water holes! Arrows change direction and a key opens gates'], goal: 'Target', stuck: 'No way to the fish from here — undo or restart', result: 'Moves: {n} · 3-star target: {p}' },
    ar: { title: 'بيبو على الجليد', help: ['البطريق بيبو جائع! أوصله إلى السمكة', 'على الجليد ينزلق حتى يصطدم بصخرة. الثلج يوقفه', 'احذر ثقوب الماء! الأسهم تغيّر الاتجاه والمفتاح يفتح البوابات. الأسهم / WASD، Z تراجع، H تلميح'], helpTouch: ['البطريق بيبو جائع! أوصله إلى السمكة', 'اسحب إصبعك في اتجاه. على الجليد ينزلق حتى يصطدم بصخرة', 'احذر ثقوب الماء! الأسهم تغيّر الاتجاه والمفتاح يفتح البوابات'], goal: 'الهدف', stuck: 'لا طريق إلى السمكة من هنا — تراجع أو ابدأ من جديد', result: 'الحركات: {n} · هدف 3 نجوم: {p}' },
    es: { title: 'Pipo en el hielo', help: ['¡El pingüino Pipo tiene hambre! Llévalo hasta el pez', 'En el hielo resbala hasta chocar con una roca. La nieve lo frena', '¡Cuidado con los agujeros! Las flechas cambian la dirección y la llave abre puertas. Flechas / WASD, Z deshacer, H pista'], helpTouch: ['¡El pingüino Pipo tiene hambre! Llévalo hasta el pez', 'Desliza el dedo en una dirección. En el hielo resbala hasta chocar con una roca', '¡Cuidado con los agujeros! Las flechas cambian la dirección y la llave abre puertas'], goal: 'Meta', stuck: 'Desde aquí no se llega al pez: deshaz o reinicia', result: 'Movimientos: {n} · Meta de 3 estrellas: {p}' },
    fr: { title: 'Pipo sur la glace', help: ['Pipo le pingouin a faim ! Amène-le jusqu’au poisson', 'Sur la glace il glisse jusqu’à heurter un rocher. La neige l’arrête', 'Attention aux trous d’eau ! Les flèches changent la direction et la clé ouvre les portes. Flèches / WASD, Z annuler, H indice'], helpTouch: ['Pipo le pingouin a faim ! Amène-le jusqu’au poisson', 'Glisse le doigt dans une direction. Sur la glace il glisse jusqu’à heurter un rocher', 'Attention aux trous d’eau ! Les flèches changent la direction et la clé ouvre les portes'], goal: 'Objectif', stuck: "D'ici on n'atteint pas le poisson : annule ou recommence", result: 'Coups : {n} · Objectif 3 étoiles : {p}' },
    pt: { title: 'Pipo no gelo', help: ['O pinguim Pipo está com fome! Leve-o até o peixe', 'No gelo ele desliza até bater numa pedra. A neve o faz parar', 'Cuidado com os buracos! As setas mudam a direção e a chave abre portões. Setas / WASD, Z desfazer, H dica'], helpTouch: ['O pinguim Pipo está com fome! Leve-o até o peixe', 'Deslize o dedo numa direção. No gelo ele desliza até bater numa pedra', 'Cuidado com os buracos! As setas mudam a direção e a chave abre portões'], goal: 'Meta', stuck: 'Daqui não dá para chegar ao peixe: desfaça ou recomece', result: 'Jogadas: {n} · Meta de 3 estrelas: {p}' },
    ru: { title: 'Пипо на льду', help: ['Пингвин Пипо проголодался! Доведи его до рыбки', 'По льду он скользит, пока не упрётся в камень. Снег его останавливает', 'Осторожно, полыньи! Стрелки меняют направление, а ключ открывает ворота. Стрелки / WASD, Z отмена, H подсказка'], helpTouch: ['Пингвин Пипо проголодался! Доведи его до рыбки', 'Проведи пальцем в нужную сторону. По льду он скользит до камня', 'Осторожно, полыньи! Стрелки меняют направление, а ключ открывает ворота'], goal: 'Цель', stuck: 'Отсюда до рыбки не добраться — отмени ход или начни заново', result: 'Ходов: {n} · Цель на 3 звезды: {p}' },
    de: { title: 'Pipo auf dem Eis', help: ['Pinguin Pipo hat Hunger! Bring ihn zum Fisch', 'Auf dem Eis rutscht er, bis er gegen einen Felsen stößt. Schnee bremst ihn', 'Vorsicht, Wasserlöcher! Pfeile ändern die Richtung, ein Schlüssel öffnet Tore. Pfeile / WASD, Z zurück, H Tipp'], helpTouch: ['Pinguin Pipo hat Hunger! Bring ihn zum Fisch', 'Wische in eine Richtung. Auf dem Eis rutscht er bis zu einem Felsen', 'Vorsicht, Wasserlöcher! Pfeile ändern die Richtung, ein Schlüssel öffnet Tore'], goal: 'Ziel', stuck: 'Von hier gibt es keinen Weg zum Fisch — zurück oder neu starten', result: 'Züge: {n} · Ziel für 3 Sterne: {p}' },
  };

  const KEYDIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };

  GK.register('ice-slide', {
    get w() { return portrait() ? 600 : 800; },
    get h() { return portrait() ? 860 : 600; },
    bg: '#9fdcfb', accent: '#3b7bff',
    levels: LEVELS,
    text: T,
    touch: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶']],

    init(g) {
      if (g.demo) { g.s = makeState(g, levelMap(4), true); return; }
      g.s = makeState(g, levelMap(g.level), false);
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
      // בתפריט: פיפו פותר לבד ברקע
      if (g.state === 'menu' && !S.anim && !S.falling && ++S.demoT % 45 === 0) {
        if (S.won) { if (S.winT > 90) g.s = makeState(g, levelMap(1 + Math.floor(Math.random() * 8)), true); }
        else { const sol = bfs(curL(S), S.px, S.py, S.key); if (sol) move(g, sol[0]); }
      }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      const d = KEYDIR[c];
      if (d !== undefined) { move(g, d); return; }
      if (e.repeat) return;
      if (c === 'KeyZ' || c === 'Backspace' || c === 'KeyU') press(g, S.btns[0]);
      else if (c === 'KeyH') press(g, S.btns[1]);
      else if (c === 'KeyR') press(g, S.btns[2]);
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        const b = btnAt(S, p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        return;
      }
      if (type === 'down') {
        const b = btnAt(S, p.x, p.y);
        if (b) { press(g, b); S.swipe = null; return; }
        S.swipe = { x: p.x, y: p.y, id: p.id };
        return;
      }
      if (type === 'up' && S.swipe) {
        const sw = S.swipe; S.swipe = null;
        let dx = p.x - sw.x, dy = p.y - sw.y;
        if (Math.hypot(dx, dy) < 24) {
          // הקשה: הכיוון מפיפו אל מקום ההקשה
          dx = sw.x - (S.bx + (S.px + 0.5) * S.c); dy = sw.y - (S.by + (S.py + 0.5) * S.c);
          if (Math.hypot(dx, dy) < S.c * 0.4) return;
        }
        move(g, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawBack(g, ctx, g.W, g.H, S.t);
      drawWorld(g, ctx, S);
      if (!g.demo) for (const b of S.btns) drawButton(g, ctx, S, b);
    },

    cover(ctx, w, h, k) {
      drawBack(k, ctx, w, h, 40);
      const cols = 9, rows = 5, c = 86, map = new Uint8Array(cols * rows);
      const put = (x, y, t) => { map[y * cols + x] = t; };
      put(0, 0, ROCK); put(4, 0, ROCK); put(8, 1, ROCK); put(2, 3, ROCK); put(6, 4, ROCK); put(7, 2, HOLE); put(3, 1, SNOW); put(5, 3, ARR + 0); put(1, 4, KEY); put(8, 3, DOOR);
      const S = { L: { cols, rows, fx: 6, fy: 1 }, map, c, bx: (w - cols * c) / 2, by: (h - rows * c) / 2 + 10, bw: cols * c, bh: rows * c, t: 30, key: 0, doorOpen: 0 };
      drawField(k, ctx, S);
      for (let i = 0; i < cols * rows; i++) if (map[i]) drawTile(k, ctx, S, map[i], S.bx + (i % cols) * c, S.by + ((i / cols) | 0) * c, c, i);
      drawFish(k, ctx, S.bx + 6.5 * c, S.by + 1.5 * c, c, 20);
      // שובל החלקה
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([2, 14]);
      ctx.beginPath(); ctx.moveTo(S.bx + 0.5 * c, S.by + 2.5 * c); ctx.lineTo(S.bx + 3.2 * c, S.by + 2.5 * c); ctx.stroke(); ctx.setLineDash([]);
      drawPenguin(k, ctx, S.bx + 3.6 * c, S.by + 2.45 * c, c * 1.25, 1, { sliding: true, t: 20 });
    },

    dev: { slide, bfs, build, levelMap, spec, LEVELS },
  });
})();
