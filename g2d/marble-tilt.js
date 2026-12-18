// ============================================================
//  מגש הגולות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מטים מגש עץ לארבעה כיוונים, וכל הגולות מתגלגלות יחד עד שהן נתקעות.
//  כל גולה צריכה ליפול לגומה בצבע שלה (על גומה בצבע אחר היא פשוט עוברת),
//  ומערבולות שחורות בולעות כל גולה — ואז המהלך מתבטל.
//  30 שלבים שנוצרו מראש ונבדקו בחיפוש לרוחב (BFS): לכל שלב יש פתרון,
//  ומספר ההטיות הקטן ביותר הוא היעד לשלושה כוכבים.
// ============================================================
(function () {
  'use strict';
  const LEVELS = [
    "#######/#.#...#/#...#.#/#..r..#/##R..##/#######|3",
    "#######/#...#.#/##.#..#/#...R.#/#..r#.#/#######|3",
    "#######/#.o.#r#/##o...#/#....##/#..R..#/#######|6",
    "#######/#.#R.o#/#.....#/#..#..#/#.r...#/#######|4",
    "########/#...R..#/#...#..#/##..#..#/###ro#.#/#o..#..#/########|4",
    "########/#.....b#/#......#/#.#..#.#/#R#or.##/#..B..##/########|7",
    "########/#...#.##/#..bor##/#o.#...#/##....B#/#.R.#..#/########|8",
    "########/##...#.#/#..###.#/#.r.#.B#/#...#bo#/#.....R#/########|5",
    "########/#......#/##..B#.#/#...Ror#/#...o.b#/#..##.##/########|7",
    "########/#r#..###/#.oo...#/#.....b#/#.RB..##/#.#.#.##/########|6",
    "#########/#br.#.###/#.#..#..#/#.......#/#.B.....#/#..ooR..#/#########|6",
    "#########/#r..###.#/#.#.R.o.#/#.B#o#.##/#.......#/##..b...#/#########|8",
    "#########/##.#....#/#....B..#/#...o..R#/#.b.....#/#...o..##/##.##..r#/#########|9",
    "#########/#...r.B.#/#.#...R.#/#...#..##/#..##...#/#ob...#.#/#oo#....#/#########|8",
    "#########/##....oo#/#.......#/#....#..#/#b#.R#..#/#.....#r#/#o...B..#/#########|8",
    "#########/#.....rB#/#....o..#/#...o.#.#/#.#..ob##/#....#.##/#...R...#/#########|9",
    "#########/#.#o.oo.#/#..#..B.#/#.#b.R.##/#.#G....#/#..###.r#/##.....g#/#########|8",
    "#########/#..o#...#/##o#o#r.#/##g.....#/#.G..##.#/#.bB....#/#..R#...#/#########|11",
    "#########/#.G...#.#/#.....#b#/#Bg..##.#/#..#.o..#/###o.oR##/#..#.r..#/#########|10",
    "#########/#....g#.#/#.oR.#.o#/##.oro###/#B....#.#/#.b#....#/##.....G#/#########|9",
    "##########/#b.#.....#/#...g....#/##......R#/##.G.r.o##/#...B#o.##/#.#o#..o##/##########|10",
    "##########/#..r#....#/#..b..#..#/#..#..og.#/##G#.##o##/#..o.#.#.#/#.o#..RB.#/##########|11",
    "##########/#.b#.#ooR#/#.....o.B#/#.g...o#.#/#..##r...#/#........#/##G#..#..#/##########|12",
    "##########/##..#...b#/#oo#.....#/##.o.#...#/#....rg..#/#.B.#G.R.#/#..#..o..#/##########|12",
    "##########/#.#.#.b.G#/#.#.rR.g.#/##...oB..#/#o...o...#/#.#......#/#o#..#..##/##########|13",
    "##########/#oB#.....#/#r.R.#oGg#/##.b....##/###...o#.#/##..#....#/##o..#..o#/##########|11",
    "##########/#.o...#.o#/##.G.R.o##/##.....#b#/#.#.B..or#/#........#/#...g..o.#/##########|12",
    "##########/#...#....#/#.B.o#...#/#.......b#/#....go.o#/##..RG.#.#/#..r#o..o#/##########|14",
    "##########/#G.grboo.#/##oRo....#/#...##o.B#/#......#.#/##.......#/#.....#..#/##########|14",
    "##########/#.#......#/#oR.#.#.B#/#.o.b....#/#G.....#r#/#oog...#.#/#..o#...##/##########|14"

  ];
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const MCOL = { R: ['#ff5468', '#b3122b', '#ffd0d6'], B: ['#4d95ff', '#1546a8', '#d6e6ff'], G: ['#33d17a', '#0f7a3f', '#d0f7df'], Y: ['#ffcf33', '#b97f00', '#fff3c4'] };
  const PORT = () => { try { return window.innerHeight > window.innerWidth * 1.15; } catch (e) { return false; } };

  function parse(str) {
    const [map, par] = str.split('|');
    const rows = map.split('/');
    const W = rows[0].length, H = rows.length, cells = [], start = [], mcol = [];
    const ms = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = rows[y][x];
      if (/[RBGY]/.test(ch)) { ms.push({ ch, c: y * W + x }); cells.push('.'); }
      else cells.push(ch);
    }
    ms.sort((a, b) => 'RBGY'.indexOf(a.ch) - 'RBGY'.indexOf(b.ch));
    for (const m of ms) { start.push(m.c); mcol.push(m.ch); }
    return { W, H, cells, start, mcol, par: +par };
  }

  // ----- החוק: הטיה בכיוון d. מחזיר את כל הצעדים (לאנימציה) ואת המצב הסופי -----
  // pos[m] = משבצת, -1 = נפלה לגומה שלה, -2 = נבלעה במערבולת
  function tiltSim(L, st, d) {
    const W = L.W, pos = st.slice(), frames = [pos.slice()];
    const lead = m => (pos[m] < 0 ? 0 : -((pos[m] % W) * DX[d] + Math.floor(pos[m] / W) * DY[d]));
    let fell = -1;
    for (let guard = 0; guard < 40; guard++) {
      let moved = false;
      const order = pos.map((p, m) => m).sort((a, b) => lead(a) - lead(b));
      for (const m of order) {
        if (pos[m] < 0) continue;
        const c = pos[m] + DX[d] + DY[d] * W, t = L.cells[c];
        if (t === '#' || pos.includes(c)) continue;
        pos[m] = c; moved = true;
        if (t === 'o') { pos[m] = -2; fell = m; frames.push(pos.slice()); frames[frames.length - 1][m] = c; frames[frames.length - 1].fallAt = m; }
        else if (t === L.mcol[m].toLowerCase()) { pos[m] = -1; }
      }
      if (!moved) break;
      if (fell >= 0) break;
      frames.push(pos.slice());
    }
    return { pos, frames, fell };
  }
  // פותר: הדרך הקצרה ביותר מהמצב הנוכחי (לרמז ולבוט)
  function solve(L, st, cap) {
    const key = s => s.join(',');
    const seen = new Map([[key(st), null]]);
    let front = [st];
    for (let depth = 1; depth <= 40 && front.length; depth++) {
      const nf = [];
      for (const s of front) for (let d = 0; d < 4; d++) {
        const r = tiltSim(L, s, d);
        if (r.fell >= 0) continue;
        const k = key(r.pos);
        if (seen.has(k)) continue;
        seen.set(k, { prev: key(s), d });
        if (r.pos.every(p => p === -1)) {
          const path = [];
          let cur = k;
          while (seen.get(cur)) { path.unshift(seen.get(cur).d); cur = seen.get(cur).prev; }
          return path;
        }
        if (seen.size > (cap || 150000)) return null;
        nf.push(r.pos);
      }
      front = nf;
    }
    return null;
  }

  // ----- מצב -----
  function makeState(g, idx, demo) {
    const L = parse(LEVELS[idx]);
    const S = {
      L, idx, pos: L.start.slice(), hist: [], moves: 0, hints: 0, anim: null, tiltX: 0, tiltY: 0, t: 0, won: false, winT: 0,
      roll: L.start.map(() => 0), sink: L.start.map(() => 0), hintDir: -1, hintT: 0, botPath: null, botT: 0, press: null, pressT: 0,
      hoverBtn: null, swipe: null, fallFx: null, sparkle: [], demo,
    };
    layout(g, S);
    return S;
  }
  function layout(g, S) {
    const W = g.W, H = g.H, L = S.L;
    if (W >= H) {
      const side = 150, c = Math.floor(Math.min((W - side - 70) / L.W, (H - 70) / L.H, 78));
      S.c = c; S.bx = Math.round((W - side - c * L.W) / 2 + 12); S.by = Math.round((H - c * L.H) / 2);
      const sx = Math.round((S.bx + c * L.W + W) / 2) + 6;
      S.btns = [{ id: 'undo', x: sx - 42, y: H / 2 - 150, w: 84, h: 84, key: 'Z' }, { id: 'hint', x: sx - 42, y: H / 2 - 42, w: 84, h: 84, key: 'H' }, { id: 'restart', x: sx - 42, y: H / 2 + 66, w: 84, h: 84, key: 'R' }];
    } else {
      const c = Math.floor(Math.min((W - 40) / L.W, (H - 240) / L.H, 78));
      S.c = c; S.bx = Math.round((W - c * L.W) / 2); S.by = Math.round(24 + (H - 220 - c * L.H) / 2);
      const y = H - 140;
      S.btns = [{ id: 'undo', x: W / 2 - 150, y, w: 88, h: 88, key: 'Z' }, { id: 'hint', x: W / 2 - 44, y, w: 88, h: 88, key: 'H' }, { id: 'restart', x: W / 2 + 62, y, w: 88, h: 88, key: 'R' }];
    }
  }
  const mmss = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function hud(g) {
    if (g.demo) return;
    const S = g.s;
    g.hud([[g.t('level'), g.level], [g.t('moves'), S.moves], [g.t('goal'), S.L.par]]);
  }

  // ----- פעולת השחקן היחידה: הטיה (מקלדת, החלקה, הקשה, רמז ובוט עוברים כאן) -----
  function tilt(g, d) {
    const S = g.s;
    if (S.won || S.anim) return false;
    const r = tiltSim(S.L, S.pos, d);
    const same = r.pos.every((p, i) => p === S.pos[i]);
    S.tiltX = DX[d]; S.tiltY = DY[d];
    if (same) { g.sfx('bounce', { p: 0.7 }); g.shake(2); return false; }
    S.hist.push(S.pos.slice());
    S.moves++;
    S.hintDir = -1;
    S.anim = { d, frames: r.frames, fell: r.fell, end: r.pos, u: 0, v: 0.06, done: new Set(), last: 0 };
    g.noise({ filter: 'lowpass', f: 380, f2: 200, dur: 0.18 + r.frames.length * 0.05, vol: 0.07 });
    hud(g);
    return true;
  }
  function finishAnim(g) {
    const S = g.s, A = S.anim;
    S.anim = null;
    if (A.fell >= 0) {
      // נבלעה: מחזירים את המגש למצב שלפני ההטיה
      S.pos = S.hist.pop();
      S.moves--;
      hud(g);
      return;
    }
    S.pos = A.end;
    if (S.pos.every(p => p === -1)) win(g);
  }
  function win(g) {
    const S = g.s;
    S.won = true; S.winT = 0;
    const par = S.L.par;
    let stars = S.moves <= par ? 3 : S.moves <= Math.ceil(par * 1.5) + 1 ? 2 : 1;
    if (S.hints > 0) stars = Math.min(stars, S.hints > 2 ? 1 : 2);
    if (!g.demo) g.completeLevel(stars, { text: g.t('result', { n: S.moves, p: par }), delay: 1300 });
  }
  function undo(g) {
    const S = g.s;
    if (S.won || S.anim || !S.hist.length) { g.sfx('error'); return; }
    S.pos = S.hist.pop(); S.moves--;
    S.sink = S.sink.map((v, i) => (S.pos[i] === -1 ? 1 : 0));
    g.sfx('whoosh');
    hud(g);
  }
  function hint(g) {
    const S = g.s;
    if (S.won || S.anim) return;
    const path = solve(S.L, S.pos);
    if (!path) { g.msg(g.t('stuck'), 1500, '#ffd166'); g.sfx('error'); return; }
    S.hints++; S.hintDir = path[0]; S.hintT = 0;
    g.sfx('power');
  }
  function press(g, id) {
    const S = g.s;
    S.press = id; S.pressT = 8;
    if (id === 'restart') { g.sfx('click'); g.start(g.level); }
    else if (id === 'undo') undo(g);
    else if (id === 'hint') hint(g);
  }
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;

  function stepAnim(g) {
    const S = g.s, A = S.anim;
    if (!A) return;
    A.v = Math.min(0.42, A.v + 0.018);
    A.u += A.v;
    const n = A.frames.length - 1, W = S.L.W;
    const tick = Math.min(n, Math.floor(A.u));
    // אירועים כשהגולה עוברת משבצת
    for (let k = A.last + 1; k <= tick; k++) {
      const fr = A.frames[k];
      fr.forEach((p, m) => {
        if (A.done.has(m)) return;
        const prev = A.frames[k - 1][m];
        if (p === -1 && prev >= 0) {
          A.done.add(m);
          const c = holeOf(S, m);
          const x = S.bx + (c % W + 0.5) * S.c, y = S.by + (Math.floor(c / W) + 0.5) * S.c;
          g.burst(x, y, { n: 18, color: [MCOL[S.L.mcol[m]][0], '#ffffff', '#fff3a0'], speed: 3.2, life: 34, gravity: 0.02 });
          g.sfx('coin', { p: 1 + m * 0.12 });
          g.float(x, y - S.c * 0.4, '★', { color: '#ffd84d', size: 26 });
        }
        if (fr.fallAt === m && !A.done.has(m)) {
          A.done.add(m);
          const x = S.bx + (p % W + 0.5) * S.c, y = S.by + (Math.floor(p / W) + 0.5) * S.c;
          S.fallFx = { x, y, m, t: 0 };
          g.sfx('whoosh'); g.shake(5);
          g.msg(g.t('oops'), 1100, '#ffd166');
        }
      });
    }
    A.last = tick;
    S.roll = S.roll.map((r, m) => r + A.v * 0.9);
    if (A.u >= n) {
      if (n > 0 && A.v > 0.15 && !A.bonked) { A.bonked = true; g.sfx('bounce', { p: 0.9 }); g.shake(Math.min(4, A.v * 10)); }
      if (A.fell >= 0) { if (!A.hold) A.hold = 0; if (++A.hold < 40) return; }
      finishAnim(g);
    }
  }
  function holeOf(S, m) { const ch = S.L.mcol[m].toLowerCase(); return S.L.cells.indexOf(ch); }
  // מיקום הגולה בציור
  function marblePos(S, m) {
    const W = S.L.W, A = S.anim;
    let p, q, f = 0;
    if (A) {
      if (A.fell === m && A.u >= A.frames.length - 1) return null;
      const n = A.frames.length - 1, u = Math.min(A.u, n), i = Math.floor(u);
      p = A.frames[i][m]; q = A.frames[Math.min(n, i + 1)][m]; f = u - i;
      if (p === -1) p = holeOf(S, m);
      if (q === -1) q = holeOf(S, m);
      if (p === -2 || q === -2) return null;
    } else {
      p = q = S.pos[m];
      if (p === -1) p = q = holeOf(S, m);
      if (p < 0) return null;
    }
    const x1 = p % W, y1 = Math.floor(p / W), x2 = q % W, y2 = Math.floor(q / W);
    return { x: S.bx + (x1 + (x2 - x1) * f + 0.5) * S.c, y: S.by + (y1 + (y2 - y1) * f + 0.5) * S.c };
  }

  // ----- בוט לבדיקות: פותר מהמצב הנוכחי ומטה את המגש כמו שחקן -----
  function botStep(g) {
    const S = g.s;
    if (S.won || S.anim || ++S.botT < 12) return;
    S.botT = 0;
    if (!S.botPath || !S.botPath.length) S.botPath = solve(S.L, S.pos) || [Math.floor(Math.random() * 4)];
    const d = S.botPath.shift();
    if (!tilt(g, d)) S.botPath = null;
  }

  // ----- ציור -----
  function drawRoom(g, ctx, W, H, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#3a2a5c'); gr.addColorStop(1, '#1e1638');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // טפט עם כוכבים קטנים
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    for (let y = 0; y < H; y += 46) for (let x = (y / 46) % 2 ? 23 : 0; x < W; x += 46) { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
    const rg = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H) * 0.7);
    rg.addColorStop(0, 'rgba(255,220,160,.16)'); rg.addColorStop(1, 'rgba(0,0,0,.35)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  function drawTray(g, ctx, S) {
    const L = S.L, c = S.c, W = L.W, bw = W * c, bh = L.H * c, t = S.t;
    const ox = S.tiltX * c * 0.08, oy = S.tiltY * c * 0.08;
    ctx.save();
    // צל המגש (זז לצד ההפוך)
    g.rr(ctx, S.bx - 14 - ox * 1.5, S.by - 6 - oy * 1.5 + 14, bw + 28, bh + 28, 22); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    ctx.translate(ox, oy);
    // רצפה
    const fl = ctx.createLinearGradient(S.bx, S.by, S.bx + bw, S.by + bh);
    fl.addColorStop(0, '#f6dca8'); fl.addColorStop(1, '#e3ba78');
    g.rr(ctx, S.bx - 4, S.by - 4, bw + 8, bh + 8, 16); ctx.fillStyle = fl; ctx.fill();
    ctx.strokeStyle = 'rgba(150,100,40,.18)'; ctx.lineWidth = 1;
    for (let y = 1; y < L.H; y++) { ctx.beginPath(); ctx.moveTo(S.bx, S.by + y * c); ctx.lineTo(S.bx + bw, S.by + y * c); ctx.stroke(); }
    for (let x = 1; x < W; x++) { ctx.beginPath(); ctx.moveTo(S.bx + x * c, S.by); ctx.lineTo(S.bx + x * c, S.by + bh); ctx.stroke(); }
    // גומות ומערבולות
    for (let i = 0; i < L.cells.length; i++) {
      const ch = L.cells[i], cx = S.bx + (i % W + 0.5) * c, cy = S.by + (Math.floor(i / W) + 0.5) * c;
      if (ch === 'o') drawPit(g, ctx, cx, cy, c, t);
      else if (/[rbgy]/.test(ch)) drawHole(g, ctx, cx, cy, c, ch.toUpperCase(), S);
    }
    // קירות: בלוקים מוגבהים
    for (let i = 0; i < L.cells.length; i++) {
      if (L.cells[i] !== '#') continue;
      const x = S.bx + (i % W) * c, y = S.by + Math.floor(i / W) * c;
      const edge = i % W === 0 || i % W === W - 1 || i < W || i >= W * (L.H - 1);
      ctx.fillStyle = 'rgba(60,30,10,.35)'; ctx.fillRect(x + 2, y + c * 0.12, c, c);
      const wg = ctx.createLinearGradient(x, y, x, y + c);
      if (edge) { wg.addColorStop(0, '#a8693a'); wg.addColorStop(1, '#7a4421'); }
      else { wg.addColorStop(0, '#8fd0ff'); wg.addColorStop(1, '#4a8fd1'); }
      g.rr(ctx, x + 1, y + 1, c - 2, c - 2, c * 0.12); ctx.fillStyle = wg; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)'; g.rr(ctx, x + 3, y + 3, c - 6, c * 0.22, c * 0.08); ctx.fill();
      if (!edge) { ctx.strokeStyle = '#2f6aa6'; ctx.lineWidth = 2; g.rr(ctx, x + 1, y + 1, c - 2, c - 2, c * 0.12); ctx.stroke(); }
    }
    // הגולות
    S.L.mcol.forEach((col, m) => {
      const p = marblePos(S, m);
      if (!p) return;
      const sunk = S.pos[m] === -1 && !S.anim ? 1 : S.anim && S.anim.done.has(m) && S.anim.fell !== m ? 1 : 0;
      drawMarble(g, ctx, p.x, p.y, c, col, S.roll[m] + m, sunk ? 0.62 : 1, sunk);
    });
    // מערבולת בולעת
    if (S.fallFx) {
      const F = S.fallFx, k = Math.max(0, 1 - F.t / 30);
      if (k > 0) { ctx.save(); ctx.translate(F.x, F.y); ctx.rotate(F.t * 0.3); drawMarble(g, ctx, 0, 0, c, S.L.mcol[F.m], 0, k * 0.9, 0); ctx.restore(); }
    }
    // חץ רמז
    if (S.hintDir >= 0) {
      const d = S.hintDir, a = Math.atan2(DY[d], DX[d]), pul = 0.5 + Math.sin(S.hintT * 0.2) * 0.5;
      const cx = S.bx + bw / 2 + DX[d] * (bw / 2 + 30), cy = S.by + bh / 2 + DY[d] * (bh / 2 + 30);
      ctx.save(); ctx.translate(cx + DX[d] * pul * 8, cy + DY[d] * pul * 8); ctx.rotate(a);
      ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#7a5200'; ctx.lineWidth = 4; ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-6, -24); ctx.lineTo(-6, -10); ctx.lineTo(-26, -10); ctx.lineTo(-26, 10); ctx.lineTo(-6, 10); ctx.lineTo(-6, 24); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function drawHole(g, ctx, x, y, c, col, S) {
    const C = MCOL[col];
    ctx.fillStyle = C[0]; g.circle(ctx, x, y, c * 0.42); ctx.fill();
    ctx.fillStyle = C[2]; g.circle(ctx, x, y, c * 0.36); ctx.fill();
    const hg = ctx.createRadialGradient(x, y - c * 0.08, c * 0.02, x, y, c * 0.3);
    hg.addColorStop(0, '#000'); hg.addColorStop(1, '#3b2a1a');
    ctx.fillStyle = hg; g.circle(ctx, x, y, c * 0.3); ctx.fill();
    // סימן קטן: נקודות בצבע מסביב
    ctx.fillStyle = C[1];
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + S.t * 0.01; g.circle(ctx, x + Math.cos(a) * c * 0.39, y + Math.sin(a) * c * 0.39, c * 0.025); ctx.fill(); }
  }
  function drawPit(g, ctx, x, y, c, t) {
    const pg = ctx.createRadialGradient(x, y, 1, x, y, c * 0.44);
    pg.addColorStop(0, '#000'); pg.addColorStop(0.7, '#2a1846'); pg.addColorStop(1, 'rgba(60,30,90,0)');
    ctx.fillStyle = pg; g.circle(ctx, x, y, c * 0.46); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.rotate(-t * 0.06);
    ctx.strokeStyle = 'rgba(190,140,255,.75)'; ctx.lineWidth = c * 0.045; ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.rotate(Math.PI * 2 / 3);
      ctx.beginPath();
      for (let s = 0; s <= 14; s++) { const a = s * 0.28, r = c * (0.06 + s * 0.022); const px = Math.cos(a) * r, py = Math.sin(a) * r; if (s) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawMarble(g, ctx, x, y, c, col, roll, scale, sunk) {
    const C = MCOL[col], r = c * 0.36 * scale;
    if (!sunk) { ctx.fillStyle = 'rgba(60,30,10,.3)'; ctx.beginPath(); ctx.ellipse(x + r * 0.18, y + r * 0.5, r * 0.9, r * 0.45, 0, 0, Math.PI * 2); ctx.fill(); }
    const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
    gr.addColorStop(0, C[2]); gr.addColorStop(0.35, C[0]); gr.addColorStop(1, C[1]);
    ctx.fillStyle = gr; g.circle(ctx, x, y, r); ctx.fill();
    // פס מסתובב שמראה גלגול
    ctx.save(); g.circle(ctx, x, y, r); ctx.clip();
    const ph = ((roll % 1) + 1) % 1;
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = r * 0.22;
    for (let k = -1; k <= 1; k++) { const ox = (ph + k) * r * 2.2 - r * 0.2; ctx.beginPath(); ctx.ellipse(x + ox, y, r * 0.25, r * 1.1, 0.5, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.42, r * 0.26, r * 0.16, -0.6, 0, Math.PI * 2); ctx.fill();
    if (sunk) { ctx.fillStyle = 'rgba(255,240,150,.9)'; g.text(ctx, '★', x, y + r * 0.05, { size: Math.round(r * 1.1), color: '#fff6c0', dir: 'ltr' }); }
  }
  function drawIcon(g, ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.13;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.19, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.19); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else if (id === 'undo') {
      ctx.lineWidth = s * 0.13;
      ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.12); ctx.lineTo(s * 0.12, -s * 0.12); ctx.arc(s * 0.12, s * 0.08, s * 0.2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-s * 0.1, s * 0.28); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.12); ctx.lineTo(-s * 0.14, -s * 0.32); ctx.lineTo(-s * 0.14, s * 0.08); ctx.closePath(); ctx.fill();
    } else if (id === 'hint') {
      g.circle(ctx, 0, -s * 0.08, s * 0.26); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.12, s * 0.24, s * 0.11);
      g.rr(ctx, -s * 0.1, s * 0.26, s * 0.2, s * 0.08, s * 0.03); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; g.circle(ctx, -s * 0.09, -s * 0.15, s * 0.07); ctx.fill();
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
    g.rr(ctx, b.x, b.y + 6, b.w, b.h, 22); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 22);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#fff6ff' : '#f3e6ff'); gr.addColorStop(1, hot ? '#d9b8ff' : '#c7a0f5');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#5b3a8c'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.w * 0.62, '#4a2a7a');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, weight: 800, color: '#5b3a8c' });
  }

  const T = {
    he: { title: 'מגש הגולות', help: ['הטה את המגש עם החצים — כל הגולות מתגלגלות יחד עד שהן נעצרות', 'הכנס כל גולה לגומה בצבע שלה (על גומות בצבע אחר היא עוברת)', 'היזהר מהמערבולות הסגולות! אם גולה נבלעת, המהלך מתבטל', 'Z ביטול · H רמז · R התחלה מחדש. מעט הטיות = יותר כוכבים'], helpTouch: ['החלק על המגש (או הקש בצד שאליו רוצים להטות) — כל הגולות מתגלגלות יחד', 'הכנס כל גולה לגומה בצבע שלה (על גומות בצבע אחר היא עוברת)', 'היזהר מהמערבולות הסגולות! אם גולה נבלעת, המהלך מתבטל', 'מעט הטיות = יותר כוכבים'], goal: 'יעד', oops: 'אופס! המערבולת בלעה גולה', stuck: 'מכאן אין דרך — בטל מהלך או התחל מחדש', result: 'הטיות: {n} · יעד ל-3 כוכבים: {p}' },
    en: { title: 'Marble Tray', help: ['Tilt the tray with the arrows — all marbles roll together until they stop', 'Get each marble into the hole of its own color (it rolls over other colors)', 'Watch out for the purple whirlpools! If one swallows a marble, the move is undone', 'Z undo · H hint · R restart. Fewer tilts = more stars'], helpTouch: ['Swipe the tray (or tap the side to tilt toward) — all marbles roll together', 'Get each marble into the hole of its own color (it rolls over other colors)', 'Watch out for the purple whirlpools! If one swallows a marble, the move is undone', 'Fewer tilts = more stars'], goal: 'Target', oops: 'Oops! A whirlpool swallowed a marble', stuck: 'No way from here — undo or restart', result: 'Tilts: {n} · 3-star target: {p}' },
    ar: { title: 'صينية الكرات', help: ['أمِل الصينية بالأسهم — كل الكرات تتدحرج معاً حتى تتوقف', 'أدخل كل كرة في الحفرة التي بلونها (وتعبر فوق الألوان الأخرى)', 'احذر الدوامات البنفسجية! إذا ابتلعت كرة يُلغى الحركة', 'Z تراجع · H تلميح · R إعادة. إمالات أقل = نجوم أكثر'], helpTouch: ['اسحب على الصينية (أو المس الجهة التي تريد الإمالة نحوها) — كل الكرات تتدحرج معاً', 'أدخل كل كرة في الحفرة التي بلونها (وتعبر فوق الألوان الأخرى)', 'احذر الدوامات البنفسجية! إذا ابتلعت كرة يُلغى الحركة', 'إمالات أقل = نجوم أكثر'], goal: 'الهدف', oops: 'أوبس! ابتلعت الدوامة كرة', stuck: 'لا طريق من هنا — تراجع أو ابدأ من جديد', result: 'الإمالات: {n} · هدف 3 نجوم: {p}' },
    es: { title: 'La Bandeja de Canicas', help: ['Inclina la bandeja con las flechas: todas las canicas ruedan juntas hasta parar', 'Mete cada canica en el hoyo de su color (pasa por encima de los otros)', '¡Cuidado con los remolinos morados! Si uno se traga una canica, se deshace el movimiento', 'Z deshacer · H pista · R reiniciar. Menos inclinaciones = más estrellas'], helpTouch: ['Desliza sobre la bandeja (o toca el lado hacia donde inclinar): todas ruedan juntas', 'Mete cada canica en el hoyo de su color (pasa por encima de los otros)', '¡Cuidado con los remolinos morados! Si uno se traga una canica, se deshace el movimiento', 'Menos inclinaciones = más estrellas'], goal: 'Meta', oops: '¡Uy! Un remolino se tragó una canica', stuck: 'No hay salida desde aquí: deshaz o reinicia', result: 'Inclinaciones: {n} · Meta para 3 estrellas: {p}' },
    fr: { title: 'Le Plateau à Billes', help: ["Incline le plateau avec les flèches : toutes les billes roulent ensemble jusqu'à s'arrêter", 'Fais tomber chaque bille dans le trou de sa couleur (elle passe sur les autres)', "Attention aux tourbillons violets ! S'ils avalent une bille, le coup est annulé", 'Z annuler · H indice · R recommencer. Moins de coups = plus d’étoiles'], helpTouch: ['Glisse sur le plateau (ou touche le côté vers lequel pencher) : toutes les billes roulent', 'Fais tomber chaque bille dans le trou de sa couleur (elle passe sur les autres)', "Attention aux tourbillons violets ! S'ils avalent une bille, le coup est annulé", 'Moins de coups = plus d’étoiles'], goal: 'Objectif', oops: 'Oups ! Un tourbillon a avalé une bille', stuck: "Plus d'issue ici : annule ou recommence", result: 'Coups : {n} · Objectif 3 étoiles : {p}' },
    pt: { title: 'A Bandeja de Bolinhas', help: ['Incline a bandeja com as setas: todas as bolinhas rolam juntas até parar', 'Coloque cada bolinha no buraco da sua cor (ela passa por cima das outras)', 'Cuidado com os redemoinhos roxos! Se um engolir uma bolinha, a jogada é desfeita', 'Z desfazer · H dica · R recomeçar. Menos inclinações = mais estrelas'], helpTouch: ['Deslize na bandeja (ou toque no lado para onde inclinar): todas rolam juntas', 'Coloque cada bolinha no buraco da sua cor (ela passa por cima das outras)', 'Cuidado com os redemoinhos roxos! Se um engolir uma bolinha, a jogada é desfeita', 'Menos inclinações = mais estrelas'], goal: 'Meta', oops: 'Ops! Um redemoinho engoliu uma bolinha', stuck: 'Sem saída daqui: desfaça ou recomece', result: 'Inclinações: {n} · Meta de 3 estrelas: {p}' },
    ru: { title: 'Поднос с шариками', help: ['Наклоняй поднос стрелками — все шарики катятся вместе, пока не остановятся', 'Закати каждый шарик в лунку своего цвета (лунки другого цвета он проезжает)', 'Берегись фиолетовых водоворотов! Если шарик проглочен, ход отменяется', 'Z — отмена · H — подсказка · R — заново. Меньше наклонов — больше звёзд'], helpTouch: ['Проведи по подносу (или коснись стороны, куда наклонить) — шарики катятся вместе', 'Закати каждый шарик в лунку своего цвета (лунки другого цвета он проезжает)', 'Берегись фиолетовых водоворотов! Если шарик проглочен, ход отменяется', 'Меньше наклонов — больше звёзд'], goal: 'Цель', oops: 'Ой! Водоворот проглотил шарик', stuck: 'Отсюда пути нет — отмени ход или начни заново', result: 'Наклонов: {n} · Цель на 3 звезды: {p}' },
    de: { title: 'Das Murmeltablett', help: ['Kipp das Tablett mit den Pfeilen – alle Murmeln rollen zusammen, bis sie stoppen', 'Bring jede Murmel ins Loch ihrer Farbe (über andere Farben rollt sie hinweg)', 'Vorsicht vor den lila Strudeln! Verschluckt einer eine Murmel, wird der Zug rückgängig', 'Z zurück · H Tipp · R neu. Weniger Kippen = mehr Sterne'], helpTouch: ['Wisch übers Tablett (oder tippe auf die Seite, zu der es kippen soll) – alle rollen zusammen', 'Bring jede Murmel ins Loch ihrer Farbe (über andere Farben rollt sie hinweg)', 'Vorsicht vor den lila Strudeln! Verschluckt einer eine Murmel, wird der Zug rückgängig', 'Weniger Kippen = mehr Sterne'], goal: 'Ziel', oops: 'Hoppla! Ein Strudel hat eine Murmel verschluckt', stuck: 'Von hier gibt es keinen Weg – zurück oder neu starten', result: 'Kippen: {n} · Ziel für 3 Sterne: {p}' },
  };
  const DIRK = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };

  GK.register('marble-tilt', {
    get w() { return PORT() ? 600 : 880; },
    get h() { return PORT() ? 860 : 620; },
    bg: '#1e1638', accent: '#c7a0f5',
    levels: LEVELS.length,
    text: T,
    touch: [['ArrowLeft', '◀'], ['ArrowRight', '▶'], null, ['ArrowUp', '▲'], ['ArrowDown', '▼']],

    init(g) {
      g.s = makeState(g, g.demo ? 17 : g.level - 1, g.demo);
      g.score = 0;
      hud(g);
    },
    step(g) {
      const S = g.s;
      S.t++; S.hintT++;
      if (S.pressT > 0) S.pressT--;
      if (!S.anim) { S.tiltX *= 0.85; S.tiltY *= 0.85; }
      if (S.fallFx) { S.fallFx.t++; if (S.fallFx.t > 40) S.fallFx = null; }
      stepAnim(g);
      if (S.won) {
        S.winT++;
        if (S.winT % 10 === 0 && S.winT < 70) g.burst(g.W * (0.2 + Math.random() * 0.6), g.H * (0.2 + Math.random() * 0.5), { n: 22, color: ['#ff5468', '#4d95ff', '#33d17a', '#ffcf33', '#ffffff'], speed: 4, life: 45, gravity: 0.06 });
      }
    },
    idle(g) {
      const S = g.s;
      if (!S) return;
      S.t++;
      // בתפריט: הגולות מתגלגלות לבד מצד לצד
      if (!S.anim && S.t % 90 === 0) { const d = [1, 2, 3, 0][(S.t / 90) % 4]; const r = tiltSim(S.L, S.pos, d); if (r.fell < 0 && r.pos.every(p => p >= 0)) { S.tiltX = DX[d]; S.tiltY = DY[d]; S.anim = { d, frames: r.frames, fell: -1, end: r.pos, u: 0, v: 0.06, done: new Set(), last: 0 }; } }
      if (S.anim) { S.anim.v = Math.min(0.3, S.anim.v + 0.015); S.anim.u += S.anim.v; S.roll = S.roll.map(r => r + S.anim.v); if (S.anim.u >= S.anim.frames.length - 1) { S.pos = S.anim.end; S.anim = null; } }
      else { S.tiltX *= 0.9; S.tiltY *= 0.9; }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      const d = DIRK[c];
      if (d !== undefined) { if (!e.repeat) tilt(g, d); return; }
      if (e.repeat) return;
      if (c === 'KeyZ' || c === 'KeyU' || c === 'Backspace') press(g, 'undo');
      else if (c === 'KeyH') press(g, 'hint');
      else if (c === 'KeyR') press(g, 'restart');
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
        if (b) { press(g, b.id); S.swipe = null; return; }
        S.swipe = { x: p.x, y: p.y };
        return;
      }
      if (type === 'up' && S.swipe) {
        let dx = p.x - S.swipe.x, dy = p.y - S.swipe.y;
        S.swipe = null;
        if (Math.hypot(dx, dy) < 24) {
          // הקשה: לכיוון שבו נמצאת הנקודה ביחס למרכז המגש
          dx = p.x - (S.bx + S.L.W * S.c / 2); dy = p.y - (S.by + S.L.H * S.c / 2);
          if (Math.hypot(dx, dy) < S.c * 0.6) return;
        }
        const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        tilt(g, d);
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawRoom(g, ctx, g.W, g.H, S.t);
      drawTray(g, ctx, S);
      if (!g.demo) for (const b of S.btns) drawButton(g, ctx, S, b);
    },

    cover(ctx, w, h, k) {
      const S = makeState({ W: w, H: h }, 23, true);
      const L = S.L;
      S.c = Math.floor(Math.min((w - 120) / L.W, (h - 60) / L.H)); S.bx = (w - S.c * L.W) / 2; S.by = (h - S.c * L.H) / 2; S.t = 20;
      S.tiltX = 1; S.tiltY = 0;
      drawRoom(k, ctx, w, h, 0);
      drawTray(k, ctx, S);
      // נצנוצים
      ctx.fillStyle = '#fff6c0';
      [[0.1, 0.2], [0.9, 0.3], [0.08, 0.8], [0.92, 0.75], [0.5, 0.05]].forEach(([fx, fy], i) => {
        const x = fx * w, y = fy * h, r = 10 + i * 2;
        ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
      });
    },
    dev: { parse, tiltSim, solve, LEVELS },
  });
})();
