// ============================================================
//  הסוס הקופץ — משחק 2D של URotation (המנוע: g2d/kit.js)
//  סיור הפרש (חידה עתיקה, נחלת הכלל): הסוסון קופץ כמו פרש בשחמט —
//  שתיים לצד אחד ואחת הצידה — וצריך לבקר בכל משבצת בגינה בדיוק פעם אחת.
//  25 שלבים: לוחות קטנים, לוחות עם בריכות ושיחים באמצע, ובסוף לוח שחמט שלם 8×8.
//  לכל שלב נבדק מראש שיש סיור מהמשבצת שבה מתחילים. הרמז משתמש בכלל של ורנסדורף
//  (קופצים למשבצת שיש ממנה הכי מעט יציאות) ובחיפוש לאחור, כדי לא להוביל למבוי סתום.
// ============================================================
(function () {
  'use strict';
  const LEVELS = [
    "..../..../....@0",
    "...#/..../..../...#@0",
    "#..#/..../..../..../#..#@1",
    "...../...../...../..#..@0",
    "...../...../...../.....@0",
    "......./......./.......@0",
    "......../......../........@0",
    "....../....../....../......@0",
    "...../...../..#../...../.....@0",
    "##..##/#....#/....../....../#....#/##..##@2",
    "...../...../...../...../.....@0",
    "......./......./......./.......@0",
    "....../....../....../....../......@0",
    "##...##/#.....#/......./......./#.....#/##...##@2",
    "#....#/....../....../....../....../#....#@1",
    "....../.#..#./....../....../.#..#./......@0",
    "##...##/##...##/......./...#.../......./##...##/##...##@3",
    "......./......./......./......./.......@0",
    "....../....../....../....../....../......@0",
    "......./......./......./......./......./.......@0",
    "......./......./......./...#.../......./......./.......@0",
    "......../......../......../......../......../........@0",
    "......./......./......./......./......./......./.......@0",
    "......../......../......../......../......../......../........@0",
    "......../......../......../......../......../......../......../........@0"
  ];
  const KM = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const FLOWER = ['#ff6fa3', '#ffb238', '#b979ff', '#ff6b4a', '#4fb8ff', '#ffe14d', '#62d97c', '#ff8ad8'];
  const PORT = () => { try { return window.innerHeight > window.innerWidth * 1.15; } catch (e) { return false; } };

  function parse(str) {
    const [map, st] = str.split('@');
    const rows = map.split('/');
    const W = rows[0].length, H = rows.length, ok = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ok.push(rows[y][x] === '.');
    return { W, H, ok, n: ok.filter(Boolean).length, start: +st };
  }
  function movesFrom(B, vis, c) {
    const x = c % B.W, y = (c / B.W) | 0, r = [];
    for (const [dx, dy] of KM) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= B.W || ny >= B.H) continue;
      const k = ny * B.W + nx;
      if (B.ok[k] && !vis[k]) r.push(k);
    }
    return r;
  }
  const exits = (B, vis, k) => { vis[k] = 1; const d = movesFrom(B, vis, k).length; vis[k] = 0; return d; };
  // חיפוש סיור מהמצב הנוכחי: ורנסדורף + חזרה לאחור, עם תקרה על כמות העבודה
  function solveFrom(B, path, limit) {
    const vis = new Uint8Array(B.W * B.H);
    path.forEach(c => (vis[c] = 1));
    const p = path.slice();
    let nodes = 0;
    function dfs(c) {
      if (p.length === B.n) return true;
      if (++nodes > limit) return false;
      const ms = movesFrom(B, vis, c).map(k => [exits(B, vis, k), k]).sort((a, b) => a[0] - b[0]);
      // משבצת שנשארה בלי שום יציאה (שאינה האחרונה) = מבוי סתום
      for (const [, k] of ms) {
        vis[k] = 1; p.push(k);
        if (dfs(k)) return true;
        p.pop(); vis[k] = 0;
        if (nodes > limit) return false;
      }
      return false;
    }
    const ok = dfs(p[p.length - 1]);
    return ok ? p : nodes > limit ? 'unknown' : null;
  }

  // ----- מצב -----
  function makeState(g, idx, demo) {
    const B = parse(LEVELS[idx]);
    const S = {
      B, idx, path: [B.start], vis: new Uint8Array(B.W * B.H), hints: 0, undos: 0, cur: B.start, kbd: false, hover: -1, hoverBtn: null,
      jump: null, t: 0, won: false, winT: 0, bloom: new Float32Array(B.W * B.H), hintCell: -1, hintT: 0, showExits: 0, stuck: false,
      botPath: null, botT: 0, press: null, pressT: 0, bonk: 0, demo,
    };
    S.vis[B.start] = 1; S.bloom[B.start] = 1;
    if (demo) {
      const p = solveFrom(B, [B.start], 300000);
      if (Array.isArray(p)) { S.path = p; p.forEach(c => { S.vis[c] = 1; S.bloom[c] = 1; }); }
    }
    layout(g, S);
    return S;
  }
  function layout(g, S) {
    const W = g.W, H = g.H, B = S.B;
    if (W >= H) {
      const side = 150, c = Math.floor(Math.min((W - side - 70) / B.W, (H - 70) / B.H, 92));
      S.c = c; S.bx = Math.round((W - side - c * B.W) / 2 + 12); S.by = Math.round((H - c * B.H) / 2 + 4);
      const sx = Math.round((S.bx + c * B.W + W) / 2) + 6;
      S.btns = [{ id: 'undo', x: sx - 42, y: H / 2 - 150, w: 84, h: 84, key: 'Z' }, { id: 'hint', x: sx - 42, y: H / 2 - 42, w: 84, h: 84, key: 'H' }, { id: 'restart', x: sx - 42, y: H / 2 + 66, w: 84, h: 84, key: 'R' }];
    } else {
      const c = Math.floor(Math.min((W - 40) / B.W, (H - 250) / B.H, 92));
      S.c = c; S.bx = Math.round((W - c * B.W) / 2); S.by = Math.round(30 + (H - 230 - c * B.H) / 2);
      const y = H - 140;
      S.btns = [{ id: 'undo', x: W / 2 - 150, y, w: 88, h: 88, key: 'Z' }, { id: 'hint', x: W / 2 - 44, y, w: 88, h: 88, key: 'H' }, { id: 'restart', x: W / 2 + 62, y, w: 88, h: 88, key: 'R' }];
    }
  }
  const cx = (S, k) => S.bx + (k % S.B.W + 0.5) * S.c;
  const cy = (S, k) => S.by + (((k / S.B.W) | 0) + 0.5) * S.c;
  const here = S => S.path[S.path.length - 1];
  const legal = S => movesFrom(S.B, S.vis, here(S));
  function hud(g) {
    if (g.demo) return;
    const S = g.s;
    g.hud([[g.t('level'), g.level], [g.t('visited'), S.path.length + '/' + S.B.n], [g.t('hints'), S.hints]]);
  }

  // ----- הקפיצה: הפעולה היחידה שמזיזה את הסוס (עכבר, מגע, מקלדת, רמז ובוט) -----
  function jump(g, k) {
    const S = g.s;
    if (S.won || S.jump) return false;
    if (!legal(S).includes(k)) {
      if (S.B.ok[k] && k !== here(S)) { g.sfx('error'); S.bonk = 1; }
      return false;
    }
    S.jump = { from: here(S), to: k, u: 0 };
    S.hintCell = -1; S.showExits = 0;
    g.sfx('jump');
    return true;
  }
  function land(g) {
    const S = g.s, k = S.jump.to;
    S.jump = null;
    S.path.push(k); S.vis[k] = 1; S.cur = k;
    g.sfx('pop', { p: 0.8 + Math.min(0.6, S.path.length / S.B.n * 0.6) });
    g.burst(cx(S, k), cy(S, k) + S.c * 0.2, { n: 10, color: ['#b98a50', '#d9b27a', '#8bd36b'], speed: 2.2, life: 22, gravity: 0.1 });
    hud(g);
    if (S.path.length === S.B.n) { win(g); return; }
    if (!legal(S).length) {
      S.stuck = true;
      g.sfx('lose');
      g.msg(g.t('stuck'), 1800, '#ffd166');
    }
  }
  function win(g) {
    const S = g.s;
    S.won = true; S.winT = 0;
    const stars = S.hints === 0 ? 3 : S.hints <= 2 ? 2 : 1;
    if (!g.demo) g.completeLevel(stars, { text: g.t('result', { h: S.hints, u: S.undos }), delay: 1600 });
  }
  function undo(g) {
    const S = g.s;
    if (S.won || S.jump || S.path.length < 2) { g.sfx('error'); return; }
    const k = S.path.pop();
    S.vis[k] = 0; S.bloom[k] = 0; S.undos++; S.stuck = false; S.cur = here(S); S.hintCell = -1;
    g.sfx('whoosh');
    hud(g);
  }
  function hint(g) {
    const S = g.s;
    if (S.won || S.jump) return;
    let p = solveFrom(S.B, S.path, 150000);
    S.showExits = 240;
    if (p === 'unknown') {
      // החיפוש לא הספיק: לפחות כלל ורנסדורף — המשבצת עם הכי מעט יציאות
      const ms = legal(S).map(k => [exits(S.B, S.vis, k), k]).filter(m => m[0] > 0 || S.path.length + 1 === S.B.n).sort((a, b) => a[0] - b[0]);
      p = ms.length ? S.path.concat([ms[0][1]]) : null;
    }
    if (Array.isArray(p)) {
      S.hints++; S.hintCell = p[S.path.length]; S.hintT = 0;
      g.sfx('power');
      hud(g);
    } else {
      // אין סיור מכאן: צריך לחזור אחורה
      S.hintCell = -1;
      g.msg(g.t('deadEnd'), 2000, '#ffd166');
      g.sfx('error');
      S.press = 'undo'; S.pressT = 30;
    }
  }
  function press(g, id) {
    const S = g.s;
    S.press = id; S.pressT = 8;
    if (id === 'restart') { g.sfx('click'); g.start(g.level); }
    else if (id === 'undo') undo(g);
    else if (id === 'hint') hint(g);
  }
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;
  const cellAt = (S, x, y) => {
    const gx = Math.floor((x - S.bx) / S.c), gy = Math.floor((y - S.by) / S.c);
    return gx >= 0 && gy >= 0 && gx < S.B.W && gy < S.B.H ? gy * S.B.W + gx : -1;
  };

  // ----- בוט לבדיקות: הולך לפי סיור שנמצא בחיפוש, דרך אותה פעולת קפיצה -----
  function botStep(g) {
    const S = g.s;
    if (S.won || S.jump || ++S.botT < 10) return;
    S.botT = 0;
    if (S.stuck) { undo(g); S.botPath = null; return; }
    if (!S.botPath || S.botPath[S.path.length - 1] !== here(S)) {
      const p = solveFrom(S.B, S.path, 200000);
      S.botPath = Array.isArray(p) ? p : null;
      if (!S.botPath) { const m = legal(S); if (m.length) jump(g, m[0]); else undo(g); return; }
    }
    jump(g, S.botPath[S.path.length]);
  }

  // ----- ציור -----
  function drawGarden(g, ctx, W, H) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#9fdc7c'); gr.addColorStop(1, '#5aa84e');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const R = g.seeded(W * 3 + H);
    for (let i = 0; i < 90; i++) {
      const x = R() * W, y = R() * H, s = 4 + R() * 6;
      ctx.strokeStyle = R() < 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(30,90,30,.25)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - s * 0.4, y - s); ctx.lineTo(x, y); ctx.lineTo(x + s * 0.4, y - s); ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const x = R() * W, y = R() * H, col = FLOWER[i % FLOWER.length];
      ctx.fillStyle = col;
      for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.circle(ctx, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.2); ctx.fill(); }
      ctx.fillStyle = '#fff3a0'; g.circle(ctx, x, y, 2.4); ctx.fill();
    }
  }
  function drawBush(g, ctx, x, y, c, k) {
    if (k % 3 === 0) {   // בריכה קטנה
      ctx.fillStyle = '#3fa0d8'; ctx.beginPath(); ctx.ellipse(x, y + c * 0.05, c * 0.4, c * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7fd0f5'; ctx.beginPath(); ctx.ellipse(x - c * 0.1, y - c * 0.02, c * 0.18, c * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3cb54a'; ctx.beginPath(); ctx.arc(x + c * 0.15, y + c * 0.12, c * 0.09, 0.4, Math.PI * 2 - 0.4); ctx.closePath(); ctx.fill();
    } else {             // שיח
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + c * 0.3, c * 0.38, c * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2f8a3a';
      [[-0.18, 0.05, 0.22], [0.18, 0.05, 0.22], [0, -0.12, 0.26], [0, 0.12, 0.24]].forEach(([dx, dy, r]) => { g.circle(ctx, x + dx * c, y + dy * c, r * c); ctx.fill(); });
      ctx.fillStyle = '#4fb35a'; g.circle(ctx, x - c * 0.06, y - c * 0.16, c * 0.12); ctx.fill();
      ctx.fillStyle = '#ff6fa3'; g.circle(ctx, x + c * 0.14, y - c * 0.05, c * 0.05); ctx.fill(); g.circle(ctx, x - c * 0.16, y + c * 0.1, c * 0.045); ctx.fill();
    }
  }
  function drawBoard(g, ctx, S) {
    const B = S.B, c = S.c;
    // מסגרת גדר עץ
    g.rr(ctx, S.bx - 12, S.by - 12 + 8, B.W * c + 24, B.H * c + 24, 18); ctx.fillStyle = 'rgba(0,50,0,.25)'; ctx.fill();
    for (let k = 0; k < B.W * B.H; k++) {
      const x = S.bx + (k % B.W) * c, y = S.by + ((k / B.W) | 0) * c;
      if (!B.ok[k]) { drawBush(g, ctx, x + c / 2, y + c / 2, c, k); continue; }
      const dark = ((k % B.W) + ((k / B.W) | 0)) % 2;
      ctx.fillStyle = dark ? '#7cc24f' : '#a7dd73';
      g.rr(ctx, x + 1, y + 1, c - 2, c - 2, c * 0.12); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.12)'; g.rr(ctx, x + 3, y + 3, c - 6, c * 0.2, c * 0.08); ctx.fill();
    }
    // שביל הקפיצות
    if (S.path.length > 1) {
      ctx.save(); ctx.strokeStyle = 'rgba(120,70,30,.35)'; ctx.lineWidth = Math.max(2, c * 0.05); ctx.setLineDash([c * 0.1, c * 0.1]); ctx.lineCap = 'round';
      ctx.beginPath(); S.path.forEach((k, i) => (i ? ctx.lineTo(cx(S, k), cy(S, k)) : ctx.moveTo(cx(S, k), cy(S, k)))); ctx.stroke();
      ctx.restore();
    }
    // משבצות שביקרנו: פרח ומספר
    S.path.forEach((k, i) => {
      if (S.jump && i === S.path.length - 1 && false) return;
      const b = S.bloom[k];
      const x = cx(S, k), y = cy(S, k), col = FLOWER[i % FLOWER.length];
      const wave = S.won ? Math.max(0, Math.sin(Math.min(Math.PI, (S.winT - i * 2) / 10))) : 0;
      const r = c * 0.3 * b * (1 + wave * 0.25);
      if (r > 1) {
        ctx.fillStyle = col;
        for (let p = 0; p < 6; p++) { const a = p * Math.PI / 3 + i; g.circle(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42); ctx.fill(); }
        ctx.fillStyle = '#fff6d0'; g.circle(ctx, x, y, r * 0.55); ctx.fill();
      }
      if (b > 0.5) g.text(ctx, i + 1, x, y + 1, { size: Math.round(c * 0.26), weight: 900, color: '#6b3f1d', dir: 'ltr' });
    });
    if (g.state === 'play' && !S.won) {
      // משבצות שאפשר לקפוץ אליהן
      const ms = S.jump ? [] : legal(S);
      ms.forEach(k => {
        const x = cx(S, k), y = cy(S, k), pul = 0.5 + Math.sin(S.t * 0.12) * 0.5;
        const isHint = k === S.hintCell;
        ctx.save();
        ctx.fillStyle = isHint ? 'rgba(255,225,77,' + (0.55 + pul * 0.35).toFixed(3) + ')' : 'rgba(255,255,255,' + (0.35 + pul * 0.25).toFixed(3) + ')';
        if (isHint) { ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 18; }
        g.circle(ctx, x, y, c * (isHint ? 0.3 : 0.18)); ctx.fill();
        ctx.restore();
        if (S.showExits > 0) {
          const e = exits(S.B, S.vis, k);
          ctx.fillStyle = '#ffffff'; g.circle(ctx, x + c * 0.3, y - c * 0.3, c * 0.15); ctx.fill();
          ctx.strokeStyle = '#2f6a1f'; ctx.lineWidth = 2; ctx.stroke();
          g.text(ctx, e, x + c * 0.3, y - c * 0.3 + 1, { size: Math.round(c * 0.2), weight: 900, color: '#2f6a1f', dir: 'ltr' });
        }
      });
      const hv = S.kbd ? S.cur : S.hover;
      if (hv >= 0 && B.ok[hv] && !S.jump) {
        const x = S.bx + (hv % B.W) * c, y = S.by + ((hv / B.W) | 0) * c, can = ms.includes(hv);
        ctx.save(); ctx.strokeStyle = can ? '#ffffff' : 'rgba(255,255,255,.4)'; ctx.lineWidth = S.kbd ? 4 : 3;
        if (S.kbd) { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 10; }
        g.rr(ctx, x + 3, y + 3, c - 6, c - 6, c * 0.14); ctx.stroke(); ctx.restore();
      }
    }
    // הסוסון
    let kx, ky, lift = 0, face = 1;
    if (S.jump) {
      const u = g.ease.inOut(S.jump.u);
      kx = cx(S, S.jump.from) + (cx(S, S.jump.to) - cx(S, S.jump.from)) * u;
      ky = cy(S, S.jump.from) + (cy(S, S.jump.to) - cy(S, S.jump.from)) * u;
      lift = Math.sin(S.jump.u * Math.PI) * c * 0.7;
      face = cx(S, S.jump.to) >= cx(S, S.jump.from) ? 1 : -1;
      S.face = face;
    } else { kx = cx(S, here(S)); ky = cy(S, here(S)); face = S.face || 1; }
    const bonk = S.bonk > 0 ? Math.sin(S.bonk * 20) * c * 0.04 : 0;
    drawPony(g, ctx, kx + bonk, ky, lift, c, face, S.t, S.stuck);
  }
  // הסוסון "פוני" — ראש סוס מצויר (המקורי שלנו), עם רעמה סגולה וכתר קטן
  function drawPony(g, ctx, x, y, lift, c, face, t, sad) {
    const s = c * 0.9;
    ctx.fillStyle = 'rgba(0,40,0,' + (0.3 - lift / c * 0.15).toFixed(3) + ')';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.38, s * 0.3 * (1 - lift / c * 0.3), s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(x, y - lift + Math.sin(t * 0.08) * s * 0.01);
    ctx.scale(face, 1);
    // בסיס (כמו כלי שחמט)
    const bg = ctx.createLinearGradient(0, s * 0.2, 0, s * 0.42);
    bg.addColorStop(0, '#fff7e6'); bg.addColorStop(1, '#e0c9a0');
    ctx.fillStyle = bg; g.rr(ctx, -s * 0.3, s * 0.22, s * 0.6, s * 0.17, s * 0.07); ctx.fill();
    ctx.strokeStyle = '#a88355'; ctx.lineWidth = s * 0.025; ctx.stroke();
    // צוואר וראש
    const hg = ctx.createLinearGradient(-s * 0.2, -s * 0.4, s * 0.3, s * 0.2);
    hg.addColorStop(0, '#fffaf2'); hg.addColorStop(1, '#f0dcc0');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, s * 0.24);
    ctx.bezierCurveTo(-s * 0.26, s * 0.0, -s * 0.2, -s * 0.28, -s * 0.02, -s * 0.38);
    ctx.bezierCurveTo(s * 0.1, -s * 0.44, s * 0.22, -s * 0.36, s * 0.3, -s * 0.18);
    ctx.bezierCurveTo(s * 0.36, -s * 0.08, s * 0.34, s * 0.02, s * 0.24, s * 0.03);
    ctx.bezierCurveTo(s * 0.14, s * 0.04, s * 0.08, -s * 0.02, s * 0.04, -s * 0.04);
    ctx.bezierCurveTo(s * 0.06, s * 0.08, s * 0.14, s * 0.16, s * 0.18, s * 0.24);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a88355'; ctx.lineWidth = s * 0.025; ctx.stroke();
    // אוזן
    ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.36); ctx.lineTo(s * 0.02, -s * 0.52); ctx.lineTo(s * 0.1, -s * 0.38); ctx.closePath();
    ctx.fillStyle = '#fffaf2'; ctx.fill(); ctx.stroke();
    // רעמה
    ctx.fillStyle = '#9b5cf0';
    for (let i = 0; i < 5; i++) { const py = -s * 0.32 + i * s * 0.12, px = -s * 0.18 - Math.sin(i * 1.3 + t * 0.06) * s * 0.02; g.circle(ctx, px, py, s * 0.08); ctx.fill(); }
    // אף ועין
    ctx.fillStyle = '#e9b9a0'; ctx.beginPath(); ctx.ellipse(s * 0.25, -s * 0.06, s * 0.08, s * 0.06, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b3f1d'; g.circle(ctx, s * 0.27, -s * 0.07, s * 0.018); ctx.fill();
    ctx.fillStyle = '#2a1a0e';
    if (sad) { ctx.lineWidth = s * 0.025; ctx.strokeStyle = '#2a1a0e'; ctx.beginPath(); ctx.arc(s * 0.1, -s * 0.2, s * 0.04, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    else { g.circle(ctx, s * 0.1, -s * 0.22, s * 0.045); ctx.fill(); ctx.fillStyle = '#fff'; g.circle(ctx, s * 0.115, -s * 0.235, s * 0.016); ctx.fill(); }
    // כתר קטן
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#b07d00'; ctx.lineWidth = s * 0.015;
    ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.4); ctx.lineTo(-s * 0.08, -s * 0.52); ctx.lineTo(-s * 0.03, -s * 0.45); ctx.lineTo(0, -s * 0.55); ctx.lineTo(s * 0.03, -s * 0.45); ctx.lineTo(s * 0.06, -s * 0.5); ctx.lineTo(s * 0.06, -s * 0.4); ctx.closePath();
    ctx.save(); ctx.translate(-s * 0.08, -s * 0.0); ctx.rotate(-0.25); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.restore();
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
    const hot = S.hoverBtn === b.id || (b.id === 'undo' && S.stuck), down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
    g.rr(ctx, b.x, b.y + 6, b.w, b.h, 22); ctx.fillStyle = 'rgba(0,50,0,.3)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 22);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#fffdf0' : '#fff6d8'); gr.addColorStop(1, hot ? '#ffe08a' : '#f2d08a');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = b.id === 'undo' && S.stuck ? '#e0453a' : '#8a5a2b'; ctx.lineWidth = b.id === 'undo' && S.stuck ? 5 : 3; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.w * 0.62, '#6b3f1d');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, weight: 800, color: '#8a5a2b' });
  }

  const T = {
    he: { title: 'הסוס הקופץ', help: ['הסוסון קופץ כמו פרש בשחמט: שתי משבצות לכיוון אחד ואחת הצידה', 'בקר בכל משבצת דשא בדיוק פעם אחת — אי אפשר לחזור למשבצת עם פרח', 'לחץ על נקודה לבנה כדי לקפוץ. נתקעת? Z מבטל קפיצה', 'רמז (H): נקודה זהובה ומספר היציאות מכל משבצת — טיפ: קפוץ למשבצת עם הכי מעט יציאות!', 'מקלדת: חצים להזיז את המסגרת, רווח לקפוץ'], helpTouch: ['הסוסון קופץ כמו פרש בשחמט: שתי משבצות לכיוון אחד ואחת הצידה', 'בקר בכל משבצת דשא בדיוק פעם אחת — אי אפשר לחזור למשבצת עם פרח', 'הקש על נקודה לבנה כדי לקפוץ. נתקעת? כפתור הביטול מחזיר קפיצה', 'רמז: נקודה זהובה ומספר היציאות מכל משבצת — טיפ: קפוץ למשבצת עם הכי מעט יציאות!'], visited: 'משבצות', hints: 'רמזים', stuck: 'אין לאן לקפוץ! בטל כמה קפיצות', deadEnd: 'מכאן כבר אי אפשר לבקר בכל המשבצות — בטל קפיצה', result: 'רמזים: {h} · ביטולים: {u}' },
    en: { title: 'Hop the Pony', help: ['The pony jumps like a chess knight: two squares one way and one to the side', 'Visit every grass square exactly once — you cannot land on a flower again', 'Click a white dot to jump. Stuck? Z takes a jump back', 'Hint (H): a golden dot plus the number of exits from each square — tip: jump where there are the fewest exits!', 'Keys: arrows move the frame, Space jumps'], helpTouch: ['The pony jumps like a chess knight: two squares one way and one to the side', 'Visit every grass square exactly once — you cannot land on a flower again', 'Tap a white dot to jump. Stuck? The undo button takes a jump back', 'Hint: a golden dot plus the number of exits from each square — tip: jump where there are the fewest exits!'], visited: 'Squares', hints: 'Hints', stuck: 'Nowhere to jump! Undo a few jumps', deadEnd: "From here you can't reach every square — undo a jump", result: 'Hints: {h} · Undos: {u}' },
    ar: { title: 'المهر القافز', help: ['المهر يقفز مثل حصان الشطرنج: مربعان في اتجاه وواحد إلى الجانب', 'زُر كل مربع عشب مرة واحدة بالضبط — لا يمكن العودة إلى مربع فيه زهرة', 'انقر على نقطة بيضاء للقفز. علقت؟ Z يلغي قفزة', 'التلميح (H): نقطة ذهبية وعدد المخارج من كل مربع — نصيحة: اقفز حيث المخارج أقل!', 'المفاتيح: الأسهم لتحريك الإطار، المسافة للقفز'], helpTouch: ['المهر يقفز مثل حصان الشطرنج: مربعان في اتجاه وواحد إلى الجانب', 'زُر كل مربع عشب مرة واحدة بالضبط — لا يمكن العودة إلى مربع فيه زهرة', 'المس نقطة بيضاء للقفز. علقت؟ زر التراجع يلغي قفزة', 'التلميح: نقطة ذهبية وعدد المخارج من كل مربع — نصيحة: اقفز حيث المخارج أقل!'], visited: 'المربعات', hints: 'تلميحات', stuck: 'لا مكان للقفز! تراجع بضع قفزات', deadEnd: 'من هنا لا يمكن زيارة كل المربعات — تراجع قفزة', result: 'التلميحات: {h} · التراجعات: {u}' },
    es: { title: 'El Poni Saltarín', help: ['El poni salta como el caballo del ajedrez: dos casillas en una dirección y una al lado', 'Visita cada casilla de hierba exactamente una vez: no puedes volver a una flor', 'Haz clic en un punto blanco para saltar. ¿Atascado? Z deshace un salto', 'Pista (H): un punto dorado y las salidas de cada casilla. Truco: ¡salta donde haya menos salidas!', 'Teclas: flechas para mover el marco, Espacio para saltar'], helpTouch: ['El poni salta como el caballo del ajedrez: dos casillas en una dirección y una al lado', 'Visita cada casilla de hierba exactamente una vez: no puedes volver a una flor', 'Toca un punto blanco para saltar. ¿Atascado? El botón deshacer quita un salto', 'Pista: un punto dorado y las salidas de cada casilla. Truco: ¡salta donde haya menos salidas!'], visited: 'Casillas', hints: 'Pistas', stuck: '¡No hay adónde saltar! Deshaz algunos saltos', deadEnd: 'Desde aquí no se pueden visitar todas: deshaz un salto', result: 'Pistas: {h} · Deshacer: {u}' },
    fr: { title: 'Le Poney Sauteur', help: ["Le poney saute comme le cavalier aux échecs : deux cases d'un côté et une sur le côté", "Visite chaque case d'herbe une seule fois : impossible de revenir sur une fleur", 'Clique sur un point blanc pour sauter. Coincé ? Z annule un saut', "Indice (H) : un point doré et le nombre de sorties de chaque case. Astuce : saute là où il y en a le moins !", 'Touches : flèches pour déplacer le cadre, Espace pour sauter'], helpTouch: ["Le poney saute comme le cavalier aux échecs : deux cases d'un côté et une sur le côté", "Visite chaque case d'herbe une seule fois : impossible de revenir sur une fleur", 'Touche un point blanc pour sauter. Coincé ? Le bouton annuler reprend un saut', "Indice : un point doré et le nombre de sorties de chaque case. Astuce : saute là où il y en a le moins !"], visited: 'Cases', hints: 'Indices', stuck: 'Plus aucun saut possible ! Annule quelques sauts', deadEnd: "D'ici, impossible de visiter toutes les cases : annule un saut", result: 'Indices : {h} · Annulations : {u}' },
    pt: { title: 'O Pônei Saltador', help: ['O pônei pula como o cavalo do xadrez: duas casas para um lado e uma para o lado', 'Visite cada casa de grama exatamente uma vez: não dá para voltar a uma flor', 'Clique num ponto branco para pular. Preso? Z desfaz um pulo', 'Dica (H): um ponto dourado e o número de saídas de cada casa. Truque: pule onde há menos saídas!', 'Teclas: setas movem a moldura, Espaço pula'], helpTouch: ['O pônei pula como o cavalo do xadrez: duas casas para um lado e uma para o lado', 'Visite cada casa de grama exatamente uma vez: não dá para voltar a uma flor', 'Toque num ponto branco para pular. Preso? O botão desfazer volta um pulo', 'Dica: um ponto dourado e o número de saídas de cada casa. Truque: pule onde há menos saídas!'], visited: 'Casas', hints: 'Dicas', stuck: 'Não há para onde pular! Desfaça alguns pulos', deadEnd: 'Daqui não dá para visitar todas as casas: desfaça um pulo', result: 'Dicas: {h} · Desfeitos: {u}' },
    ru: { title: 'Прыгучий пони', help: ['Пони прыгает как шахматный конь: две клетки в одну сторону и одну вбок', 'Побывай на каждой клетке травы ровно один раз — на цветок возвращаться нельзя', 'Нажми на белую точку, чтобы прыгнуть. Застрял? Z отменяет прыжок', 'Подсказка (H): золотая точка и число выходов из каждой клетки. Совет: прыгай туда, где выходов меньше всего!', 'Клавиши: стрелки двигают рамку, пробел — прыжок'], helpTouch: ['Пони прыгает как шахматный конь: две клетки в одну сторону и одну вбок', 'Побывай на каждой клетке травы ровно один раз — на цветок возвращаться нельзя', 'Коснись белой точки, чтобы прыгнуть. Застрял? Кнопка отмены вернёт прыжок', 'Подсказка: золотая точка и число выходов из каждой клетки. Совет: прыгай туда, где выходов меньше всего!'], visited: 'Клетки', hints: 'Подсказки', stuck: 'Прыгать некуда! Отмени несколько прыжков', deadEnd: 'Отсюда не обойти все клетки — отмени прыжок', result: 'Подсказок: {h} · Отмен: {u}' },
    de: { title: 'Das Springpony', help: ['Das Pony springt wie der Springer im Schach: zwei Felder in eine Richtung und eins zur Seite', 'Besuche jedes Grasfeld genau einmal – auf eine Blume darfst du nicht zurück', 'Klicke auf einen weißen Punkt zum Springen. Fest? Z nimmt einen Sprung zurück', 'Tipp (H): ein goldener Punkt und die Ausgänge jedes Feldes. Trick: Spring dorthin, wo es die wenigsten Ausgänge gibt!', 'Tasten: Pfeile bewegen den Rahmen, Leertaste springt'], helpTouch: ['Das Pony springt wie der Springer im Schach: zwei Felder in eine Richtung und eins zur Seite', 'Besuche jedes Grasfeld genau einmal – auf eine Blume darfst du nicht zurück', 'Tippe auf einen weißen Punkt zum Springen. Fest? Der Zurück-Knopf nimmt einen Sprung zurück', 'Tipp: ein goldener Punkt und die Ausgänge jedes Feldes. Trick: Spring dorthin, wo es die wenigsten Ausgänge gibt!'], visited: 'Felder', hints: 'Tipps', stuck: 'Kein Sprung mehr möglich! Nimm ein paar Sprünge zurück', deadEnd: 'Von hier aus geht nicht mehr jedes Feld – nimm einen Sprung zurück', result: 'Tipps: {h} · Zurück: {u}' },
  };
  const DIRK = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowRight: [1, 0], KeyD: [1, 0], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0] };

  GK.register('knight-tour', {
    get w() { return PORT() ? 600 : 880; },
    get h() { return PORT() ? 860 : 620; },
    bg: '#5aa84e', accent: '#ffd166',
    levels: LEVELS.length,
    text: T,

    init(g) {
      g.s = makeState(g, g.demo ? 11 : g.level - 1, g.demo);
      g.score = 0;
      hud(g);
    },
    step(g) {
      const S = g.s;
      S.t++; S.hintT++;
      if (S.pressT > 0) S.pressT--;
      if (S.showExits > 0) S.showExits--;
      if (S.bonk > 0) S.bonk = Math.max(0, S.bonk - 0.06);
      for (const k of S.path) if (S.bloom[k] < 1 && !(S.jump && false)) S.bloom[k] = Math.min(1, S.bloom[k] + 0.08);
      if (S.jump) { S.jump.u += 0.065; if (S.jump.u >= 1) land(g); }
      if (S.won) {
        S.winT++;
        if (S.winT % 8 === 0 && S.winT < 80) { const k = S.path[Math.floor(Math.random() * S.path.length)]; g.burst(cx(S, k), cy(S, k), { n: 14, color: FLOWER, speed: 3.5, life: 40, gravity: 0.05 }); g.tone({ f: 600 + Math.random() * 500, dur: 0.08, type: 'triangle', vol: 0.07 }); }
      }
    },
    idle(g) { const S = g.s; if (S) S.t++; },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      const d = DIRK[c];
      if (d) {
        if (!S.kbd) { S.kbd = true; return; }
        const x = S.cur % S.B.W + d[0], y = ((S.cur / S.B.W) | 0) + d[1];
        if (x >= 0 && y >= 0 && x < S.B.W && y < S.B.H) { S.cur = y * S.B.W + x; g.sfx('tick'); }
        return;
      }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { if (!S.kbd) { S.kbd = true; return; } jump(g, S.cur); }
      else if (c === 'KeyZ' || c === 'KeyU' || c === 'Backspace') press(g, 'undo');
      else if (c === 'KeyH') press(g, 'hint');
      else if (c === 'KeyR') press(g, 'restart');
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        if (p.kind === 'mouse') S.kbd = false;
        S.hover = p.kind === 'touch' ? -1 : cellAt(S, p.x, p.y);
        const b = btnAt(S, p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        return;
      }
      if (type !== 'down') return;
      const b = btnAt(S, p.x, p.y);
      if (b) { press(g, b.id); return; }
      const k = cellAt(S, p.x, p.y);
      if (k >= 0) { jump(g, k); S.cur = k; }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawGarden(g, ctx, g.W, g.H);
      drawBoard(g, ctx, S);
      if (!g.demo) for (const b of S.btns) drawButton(g, ctx, S, b);
    },

    cover(ctx, w, h, k) {
      const S = makeState({ W: w, H: h }, 18, false);
      const B = S.B;
      const full = solveFrom(B, [B.start], 300000);
      const upto = 22;
      S.path = full.slice(0, upto); S.path.forEach(c => { S.vis[c] = 1; S.bloom[c] = 1; });
      S.c = Math.floor(Math.min((w - 200) / B.W, (h - 50) / B.H)); S.bx = (w - S.c * B.W) / 2; S.by = (h - S.c * B.H) / 2 + 6; S.t = 10;
      S.jump = { from: full[upto - 1], to: full[upto], u: 0.45 };
      drawGarden(k, ctx, w, h);
      const fake = Object.assign(Object.create(k), { state: 'cover' });
      drawBoard(fake, ctx, S);
      // נקודות הקפיצה הבאות
      const ms = movesFrom(B, Object.assign(new Uint8Array(S.vis), { [S.jump.to]: 1 }), S.jump.to);
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ms.forEach(m => { k.circle(ctx, cx(S, m), cy(S, m), S.c * 0.17); ctx.fill(); });
    },
    dev: { parse, solveFrom, LEVELS },
  });
})();
