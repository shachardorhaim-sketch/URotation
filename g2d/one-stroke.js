// ============================================================
//  זחל זיגזג — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מובילים זחל רעב בקו אחד רציף דרך כל העלים בגינה, כל עלה פעם אחת בדיוק.
//  36 שלבים. כל שלב נבנה מטיול אמיתי על הלוח (כלל ורנסדורף עם זרע קבוע),
//  והמשבצות שהטיול לא עבר בהן הופכות לאבנים — כך שלכל שלב יש פתרון בוודאות.
// ============================================================
(function () {
  'use strict';
  const LEVELS = 36;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const BODY = ['#8fdc4a', '#ffd23f'];
  const KEYDIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // גודל הלוח ומספר האבנים לפי השלב
  function sizeOf(n) {
    if (n <= 3) return [4, 4, 0, 2];
    if (n <= 7) return [5, 4 + (n > 5 ? 1 : 0), 1, 3];
    if (n <= 12) return [6, 5, 1, 4];
    if (n <= 18) return [6, 6, 2, 5];
    if (n <= 24) return [7, 6, 2, 6];
    if (n <= 30) return [7, 7, 3, 7];
    return [8, 7, 3, 8];
  }

  // ----- בניית שלב: אבנים אקראיות, ואז טיול ורנסדורף שמכסה את השאר -----
  function build(cols, rows, seed, rLo, rHi) {
    const n = cols * rows;
    for (let a = 0; a < 3000; a++) {
      const R = rng(seed * 977 + a * 131 + 7);
      const rock = new Uint8Array(n);
      const pre = Math.floor(R() * (rHi - rLo + 1)) + rLo;
      for (let k = 0; k < Math.min(pre, 2 + (n >> 4)); k++) rock[Math.floor(R() * n)] = 1;
      const open = []; for (let i = 0; i < n; i++) if (!rock[i]) open.push(i);
      const start = open[Math.floor(R() * open.length)];
      const seen = new Uint8Array(n), path = [start];
      seen[start] = 1;
      const nb = i => { const x = i % cols, y = (i / cols) | 0, o = []; for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) { const j = ny * cols + nx; if (!rock[j] && !seen[j]) o.push(j); } } return o; };
      for (;;) {
        const c = path[path.length - 1], opts = nb(c);
        if (!opts.length) break;
        let best = [], bv = 9;
        for (const j of opts) { seen[j] = 1; const v = nb(j).length; seen[j] = 0; if (v < bv) { bv = v; best = [j]; } else if (v === bv) best.push(j); }
        const pickFrom = R() < 0.12 ? opts : best;
        const j = pickFrom[Math.floor(R() * pickFrom.length)];
        seen[j] = 1; path.push(j);
      }
      for (let i = 0; i < n; i++) if (!seen[i]) rock[i] = 1;
      let rocks = 0; for (let i = 0; i < n; i++) rocks += rock[i];
      if (rocks < rLo || rocks > rHi) continue;
      // צריך מספיק פניות כדי שיהיה מעניין
      let turns = 0;
      for (let k = 2; k < path.length; k++) { const a1 = path[k - 1] - path[k - 2], a2 = path[k] - path[k - 1]; if (a1 !== a2) turns++; }
      if (turns < path.length * 0.4) continue;
      return { cols, rows, rock, start, sol: path, total: path.length };
    }
    return null;
  }
  const cache = {};
  function levelPuzzle(n) {
    if (cache[n]) return cache[n];
    const [c, r, lo, hi] = sizeOf(n);
    let P = null;
    for (let s = 0; !P && s < 50; s++) P = build(c, r, 5000 + n * 61 + s * 7, lo, hi);
    return (cache[n] = P);
  }
  // פותר נפרד (לבדיקות): חיפוש לעומק של מסלול שעובר בכל המשבצות הפתוחות
  function solve(P) {
    const n = P.cols * P.rows, seen = Uint8Array.from(P.rock);
    let cnt = 0;
    const go = (i, left) => {
      if (++cnt > 2e6) return false;
      if (left === 0) return true;
      const x = i % P.cols, y = (i / P.cols) | 0;
      for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= P.cols || ny >= P.rows) continue; const j = ny * P.cols + nx; if (seen[j]) continue; seen[j] = 1; if (go(j, left - 1)) return true; seen[j] = 0; }
      return false;
    };
    seen[P.start] = 1;
    return go(P.start, P.total - 1);
  }

  // ----- מצב -----
  function makeState(g, P, demo) {
    const S = {
      P, path: [P.start], on: new Uint8Array(P.cols * P.rows), hints: 0, moves: 0, won: false, winT: 0, t: 0,
      drag: false, hover: -1, hoverBtn: null, press: null, pressT: 0, glow: -1, glowT: 0, bump: 0, botT: 0, look: 1,
      hx: 0, hy: 0, intro: 0, wob: new Float32Array(P.cols * P.rows),
    };
    S.on[P.start] = 1;
    if (demo) { const k = Math.floor(P.sol.length * 0.62); for (let i = 1; i < k; i++) { S.path.push(P.sol[i]); S.on[P.sol[i]] = 1; } S.intro = 99; }
    layout(g, S);
    const h = S.path[S.path.length - 1];
    S.hx = cx(S, h); S.hy = cy(S, h);
    return S;
  }
  function layout(g, S) {
    const P = S.P, W = g.W, H = g.H, side = 150;
    const c = Math.floor(Math.min((W - side - 70) / P.cols, (H - 60) / P.rows, 104));
    S.c = c; S.bw = c * P.cols; S.bh = c * P.rows;
    S.bx = Math.round((W - side - S.bw) / 2 + 14); S.by = Math.round((H - S.bh) / 2);
    const sx = W - side / 2 - 10;
    S.btns = [
      { id: 'undo', x: sx - 42, y: H / 2 - 150, w: 84, h: 84, key: 'Z' },
      { id: 'restart', x: sx - 42, y: H / 2 - 42, w: 84, h: 84, key: 'R' },
      { id: 'hint', x: sx - 42, y: H / 2 + 66, w: 84, h: 84, key: 'H' },
    ];
  }
  const cx = (S, i) => S.bx + (i % S.P.cols + 0.5) * S.c;
  const cy = (S, i) => S.by + (((i / S.P.cols) | 0) + 0.5) * S.c;
  const cellAt = (S, x, y) => { const gx = Math.floor((x - S.bx) / S.c), gy = Math.floor((y - S.by) / S.c); return gx >= 0 && gy >= 0 && gx < S.P.cols && gy < S.P.rows ? gy * S.P.cols + gx : -1; };
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;
  const head = S => S.path[S.path.length - 1];
  const adj = (S, a, b) => { const C = S.P.cols, ax = a % C, ay = (a / C) | 0, bx = b % C, by = (b / C) | 0; return Math.abs(ax - bx) + Math.abs(ay - by) === 1; };

  // ----- פעולות: הכול (עכבר, מגע, מקלדת, בוט) עובר כאן -----
  function canGo(S, j) { return j >= 0 && !S.P.rock[j] && !S.on[j] && adj(S, head(S), j); }
  function extend(g, j, quiet) {
    const S = g.s;
    if (S.won || !canGo(S, j)) return false;
    const h = head(S);
    S.look = j - h === 1 ? 1 : j - h === -1 ? -1 : S.look;
    S.path.push(j); S.on[j] = 1; S.moves++;
    if (!quiet) g.tone({ f: 420 + S.path.length * 9, dur: 0.06, type: 'triangle', vol: 0.12 });
    g.burst(cx(S, j), cy(S, j), { n: 5, color: ['#a6e86b', '#5fbf3a'], speed: 1.6, life: 18, size: 4, gravity: 0.05 });
    if (S.path.length === S.P.total) win(g);
    hud(g);
    return true;
  }
  function undo(g, quiet) {
    const S = g.s;
    if (S.won || S.path.length <= 1) { if (!quiet) g.sfx('error'); return false; }
    const j = S.path.pop(); S.on[j] = 0;
    if (!quiet) g.tone({ f: 330, f2: 260, dur: 0.06, type: 'sine', vol: 0.1 });
    hud(g);
    return true;
  }
  function truncate(g, i) {
    const S = g.s, k = S.path.indexOf(i);
    if (k < 0 || S.won) return;
    if (k < S.path.length - 1) g.sfx('whoosh');
    while (S.path.length > k + 1) { const j = S.path.pop(); S.on[j] = 0; }
    hud(g);
  }
  function stepToward(g, target) {
    const S = g.s, C = S.P.cols;
    for (let guard = 0; guard < 24 && !S.won; guard++) {
      const h = head(S);
      if (h === target) return;
      const prev = S.path.length > 1 ? S.path[S.path.length - 2] : -1;
      const dx = target % C - h % C, dy = ((target / C) | 0) - ((h / C) | 0);
      const cands = [];
      if (Math.abs(dx) >= Math.abs(dy)) { if (dx) cands.push(h + Math.sign(dx)); if (dy) cands.push(h + Math.sign(dy) * C); }
      else { if (dy) cands.push(h + Math.sign(dy) * C); if (dx) cands.push(h + Math.sign(dx)); }
      let moved = false;
      for (const j of cands) {
        if (j === prev) { undo(g); moved = true; break; }
        if (canGo(S, j)) { extend(g, j); moved = true; break; }
      }
      if (!moved) return;
    }
  }
  function keyMove(g, d) {
    const S = g.s, C = S.P.cols, h = head(S), x = h % C + DX[d], y = ((h / C) | 0) + DY[d];
    if (x < 0 || y < 0 || x >= C || y >= S.P.rows) { S.bump = 1; g.sfx('error'); return; }
    const j = y * C + x;
    if (S.path.length > 1 && j === S.path[S.path.length - 2]) { undo(g); return; }
    if (!extend(g, j)) { S.bump = 1; S.wob[j] = 1; g.sfx('error'); }
  }
  // כמה מהמסלול הנוכחי זהה לפתרון
  function prefix(S) { let k = 0; while (k < S.path.length && S.path[k] === S.P.sol[k]) k++; return k; }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    const k = prefix(S);
    while (S.path.length > k) { const j = S.path.pop(); S.on[j] = 0; }
    S.hints++;
    const nx = S.P.sol[S.path.length];
    if (nx !== undefined) { extend(g, nx, true); S.glow = nx; S.glowT = 1; }
    g.sfx('power');
    g.float(cx(S, nx), cy(S, nx) - S.c * 0.3, '💡', { size: 26 });
    hud(g);
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'undo') undo(g);
    else if (b.id === 'restart') { if (S.path.length > 1 && !S.won) { g.sfx('whoosh'); truncate(g, S.P.start); } }
    else if (b.id === 'hint') hint(g);
  }
  function win(g) {
    const S = g.s;
    S.won = true; S.winT = 0; S.drag = false;
    if (g.demo) return;
    g.sfx('win');
    const stars = S.hints === 0 ? 3 : S.hints <= 2 ? 2 : 1;
    g.completeLevel(stars, { text: g.t('result', { n: S.P.total, h: S.hints }), delay: 1500 });
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('leaves'), S.path.length + '/' + S.P.total], [g.t('hints'), S.hints]]);
  }

  function stepWorld(g, S) {
    S.t++;
    if (S.intro < 99) S.intro++;
    if (S.pressT > 0) S.pressT--;
    if (S.glowT > 0) S.glowT = Math.max(0, S.glowT - 0.012);
    if (S.bump > 0) S.bump = Math.max(0, S.bump - 0.08);
    for (let i = 0; i < S.wob.length; i++) if (S.wob[i] > 0) S.wob[i] = Math.max(0, S.wob[i] - 0.06);
    const h = head(S);
    S.hx += (cx(S, h) - S.hx) * 0.35; S.hy += (cy(S, h) - S.hy) * 0.35;
    if (S.won) {
      S.winT++;
      const k = Math.floor(S.winT / 2);
      if (k < S.path.length && S.winT % 2 === 0) { const i = S.path[k]; g.burst(cx(S, i), cy(S, i), { n: 4, color: ['#fff7b0', '#ffd23f', '#ffffff'], speed: 1.8, life: 22, gravity: -0.02 }); if (k % 3 === 0) g.tone({ f: 500 + k * 14, dur: 0.05, vol: 0.06, type: 'sine' }); }
      if (S.winT === S.path.length * 2 + 10) {
        g.sfx('pop');
        for (let k2 = 0; k2 < 6; k2++) g.burst(S.hx, S.hy, { n: 10, color: ['#ff7ad9', '#7ad3ff', '#ffd23f', '#b98cff'], speed: 5, life: 60, size: 7, gravity: -0.03 });
        g.shake(4);
      }
    }
  }

  // ----- ציור -----
  const dots = {};
  function backdrop(g, ctx, W, H) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#6cc56a'); gr.addColorStop(1, '#2f8a47');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const k = W + 'x' + H;
    if (!dots[k]) { const R = rng(W + H * 3), a = []; for (let i = 0; i < 90; i++) a.push([R() * W, R() * H, 2 + R() * 4, Math.floor(R() * 4)]); dots[k] = a; }
    const cols = ['#ffffff', '#ffe066', '#ff9ecf', '#b7f0ff'];
    for (const [x, y, r, c] of dots[k]) {
      ctx.fillStyle = cols[c]; ctx.globalAlpha = 0.55;
      for (let p = 0; p < 5; p++) { const a = p * 1.2566; g.circle(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.7); ctx.fill(); }
      ctx.globalAlpha = 0.8; ctx.fillStyle = '#ffcc33'; g.circle(ctx, x, y, r * 0.55); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawLeaf(g, ctx, x, y, c, eaten, wob) {
    ctx.save(); ctx.translate(x, y);
    if (wob) ctx.rotate(Math.sin(wob * 20) * 0.12 * wob);
    const s = c * 0.42;
    ctx.rotate(-0.6);
    ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.85, s, 0); ctx.quadraticCurveTo(0, s * 0.85, -s, 0); ctx.closePath();
    ctx.fillStyle = eaten ? '#c9e6a3' : '#4cbb3c'; ctx.fill();
    ctx.strokeStyle = eaten ? '#a7c97c' : '#2a7d26'; ctx.lineWidth = c * 0.025; ctx.stroke();
    if (!eaten) {
      ctx.beginPath(); ctx.moveTo(-s * 0.85, 0); ctx.lineTo(s * 0.85, 0);
      for (let k = -2; k <= 2; k++) { ctx.moveTo(k * s * 0.3, 0); ctx.lineTo(k * s * 0.3 + s * 0.2, -s * 0.28); ctx.moveTo(k * s * 0.3, 0); ctx.lineTo(k * s * 0.3 + s * 0.2, s * 0.28); }
      ctx.strokeStyle = 'rgba(220,255,190,.55)'; ctx.lineWidth = c * 0.018; ctx.stroke();
    } else {
      ctx.fillStyle = '#e8f6d4';
      g.circle(ctx, s * 0.2, -s * 0.3, s * 0.32); ctx.fill(); g.circle(ctx, -s * 0.35, s * 0.25, s * 0.25); ctx.fill();
    }
    ctx.restore();
  }
  function drawRock(g, ctx, x, y, c) {
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y + c * 0.26, c * 0.34, c * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    const gr = ctx.createLinearGradient(x, y - c * 0.3, x, y + c * 0.3);
    gr.addColorStop(0, '#b9b4ab'); gr.addColorStop(1, '#77716a');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(x - c * 0.36, y + c * 0.24); ctx.quadraticCurveTo(x - c * 0.4, y - c * 0.1, x - c * 0.12, y - c * 0.28); ctx.quadraticCurveTo(x + c * 0.2, y - c * 0.36, x + c * 0.35, y - c * 0.05); ctx.quadraticCurveTo(x + c * 0.42, y + c * 0.2, x + c * 0.3, y + c * 0.26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5c5751'; ctx.lineWidth = c * 0.025; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(x - c * 0.1, y - c * 0.16, c * 0.1, c * 0.05, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6fbf4a'; g.circle(ctx, x + c * 0.16, y - c * 0.2, c * 0.06); ctx.fill(); g.circle(ctx, x + c * 0.24, y - c * 0.14, c * 0.05); ctx.fill();
  }
  function drawBoard(g, ctx, S) {
    const P = S.P, c = S.c;
    g.rr(ctx, S.bx - 14, S.by - 6, S.bw + 28, S.bh + 28, 22); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill();
    g.rr(ctx, S.bx - 14, S.by - 14, S.bw + 28, S.bh + 28, 22);
    const fr = ctx.createLinearGradient(0, S.by, 0, S.by + S.bh);
    fr.addColorStop(0, '#9c6b3f'); fr.addColorStop(1, '#6e4524'); ctx.fillStyle = fr; ctx.fill();
    g.rr(ctx, S.bx - 4, S.by - 4, S.bw + 8, S.bh + 8, 12); ctx.fillStyle = '#5a3a1e'; ctx.fill();
    for (let i = 0; i < P.cols * P.rows; i++) {
      const gx = i % P.cols, gy = (i / P.cols) | 0, x = S.bx + gx * c, y = S.by + gy * c;
      let sc = 1;
      if (S.intro < 99) { const u = Math.max(0, Math.min(1, (S.intro - (gx + gy) * 1.5) / 14)); sc = u <= 0 ? 0 : g.ease.back(u); }
      if (sc <= 0.01) continue;
      ctx.save(); ctx.translate(x + c / 2, y + c / 2); ctx.scale(sc, sc); ctx.translate(-x - c / 2, -y - c / 2);
      g.rr(ctx, x + 2, y + 2, c - 4, c - 4, c * 0.16);
      ctx.fillStyle = P.rock[i] ? '#8a6a48' : (gx + gy) % 2 ? '#7a5434' : '#835c3a'; ctx.fill();
      if (P.rock[i]) drawRock(g, ctx, x + c / 2, y + c / 2, c);
      else {
        if (i === S.glow && S.glowT > 0) { g.rr(ctx, x + 3, y + 3, c - 6, c - 6, c * 0.15); ctx.fillStyle = 'rgba(255,240,140,' + (S.glowT * 0.7).toFixed(3) + ')'; ctx.fill(); }
        drawLeaf(g, ctx, x + c / 2, y + c / 2, c, S.on[i], S.wob[i]);
      }
      ctx.restore();
    }
    // הקן בנקודת ההתחלה
    const sx = cx(S, P.start), sy = cy(S, P.start);
    ctx.strokeStyle = '#d9a35b'; ctx.lineWidth = c * 0.06;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(sx, sy + c * 0.08, c * (0.36 - k * 0.03), c * (0.2 - k * 0.02), k * 0.4, 0, Math.PI * 2); ctx.stroke(); }
  }
  function drawCaterpillar(g, ctx, S) {
    const c = S.c, n = S.path.length, pts = [];
    for (let k = 0; k < n; k++) pts.push(k === n - 1 ? [S.hx, S.hy] : [cx(S, S.path[k]), cy(S, S.path[k])]);
    const wave = k => (S.won ? Math.max(0, Math.sin((S.winT - k * 2) * 0.25)) * (S.winT - k * 2 > 0 && S.winT - k * 2 < 13 ? 1 : 0) : 0);
    if (n > 1) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.strokeStyle = '#2e6e1f'; ctx.lineWidth = c * 0.5; ctx.stroke();
      ctx.strokeStyle = '#6cc63a'; ctx.lineWidth = c * 0.4; ctx.stroke();
    }
    for (let k = 0; k < n - 1; k++) {
      const [x, y] = pts[k], wv = wave(k), r = c * (0.27 + wv * 0.08);
      // רגליים קטנות
      ctx.fillStyle = '#2e6e1f';
      g.circle(ctx, x - c * 0.22, y + c * 0.2, c * 0.05); ctx.fill(); g.circle(ctx, x + c * 0.22, y + c * 0.2, c * 0.05); ctx.fill();
      g.circle(ctx, x, y, r); ctx.fillStyle = BODY[k % 2]; ctx.fill();
      ctx.strokeStyle = '#2e6e1f'; ctx.lineWidth = c * 0.03; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; g.circle(ctx, x - r * 0.3, y - r * 0.35, r * 0.3); ctx.fill();
      if (k % 2) { ctx.fillStyle = '#ff8c42'; g.circle(ctx, x, y + r * 0.1, r * 0.22); ctx.fill(); }
    }
    // הראש
    const [x, y] = pts[n - 1], bob = Math.sin(S.t * 0.12) * c * 0.02, r = c * 0.34 * (1 + S.bump * 0.12);
    const hx = x + (S.bump ? Math.sin(S.bump * 30) * c * 0.04 : 0);
    ctx.strokeStyle = '#2e6e1f'; ctx.lineWidth = c * 0.035; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(hx + s * r * 0.35, y - r * 0.7 + bob); ctx.quadraticCurveTo(hx + s * r * 0.6, y - r * 1.4, hx + s * r * 0.85, y - r * 1.45 + bob); ctx.stroke();
      ctx.fillStyle = '#ff5d8f'; g.circle(ctx, hx + s * r * 0.85, y - r * 1.45 + bob, c * 0.055); ctx.fill();
    }
    const gr = ctx.createRadialGradient(hx - r * 0.3, y - r * 0.3 + bob, r * 0.1, hx, y + bob, r);
    gr.addColorStop(0, '#c6f27c'); gr.addColorStop(1, '#5bb52e');
    g.circle(ctx, hx, y + bob, r); ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#2e6e1f'; ctx.lineWidth = c * 0.035; ctx.stroke();
    const lk = S.look * r * 0.12, blink = (S.t % 200) < 6;
    for (const s of [-1, 1]) {
      const ex = hx + s * r * 0.36 + lk, ey = y - r * 0.12 + bob;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.24, blink ? r * 0.04 : r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
      if (!blink) { ctx.fillStyle = '#1b1b2a'; g.circle(ctx, ex + lk * 0.8, ey + r * 0.04, r * 0.13); ctx.fill(); ctx.fillStyle = '#fff'; g.circle(ctx, ex + lk * 0.8 - r * 0.05, ey - r * 0.03, r * 0.05); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(255,120,150,.55)'; g.circle(ctx, hx - r * 0.62, y + r * 0.28 + bob, r * 0.14); ctx.fill(); g.circle(ctx, hx + r * 0.62, y + r * 0.28 + bob, r * 0.14); ctx.fill();
    ctx.strokeStyle = '#1b3a12'; ctx.lineWidth = c * 0.03;
    ctx.beginPath(); ctx.arc(hx + lk, y + r * 0.25 + bob, r * (S.won ? 0.3 : 0.2), 0.15, Math.PI - 0.15); ctx.stroke();
  }
  function drawIcon(g, ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.13;
    if (id === 'undo') {
      ctx.beginPath(); ctx.arc(s * 0.02, s * 0.06, s * 0.3, Math.PI * 1.05, Math.PI * 2.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.42, -s * 0.12); ctx.lineTo(-s * 0.26, s * 0.12); ctx.lineTo(-s * 0.06, -s * 0.1); ctx.closePath(); ctx.fill();
    } else if (id === 'restart') {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.32, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.32, ay = Math.sin(a) * s * 0.32;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.18, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.19); ctx.lineTo(ax - s * 0.03, ay + s * 0.11); ctx.closePath(); ctx.fill();
    } else {
      g.circle(ctx, 0, -s * 0.08, s * 0.25); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.1, s * 0.24, s * 0.12);
      g.rr(ctx, -s * 0.1, s * 0.25, s * 0.2, s * 0.07, s * 0.03); ctx.fill();
    }
    ctx.restore();
  }
  function drawButtons(g, ctx, S) {
    for (const b of S.btns) {
      const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
      g.rr(ctx, b.x, b.y + 6, b.w, b.h, 22); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
      g.rr(ctx, b.x, b.y + dy, b.w, b.h, 22);
      const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      gr.addColorStop(0, hot ? '#fffbe8' : '#fff4d6'); gr.addColorStop(1, hot ? '#ffd98a' : '#f2c66e');
      ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = '#7a4d22'; ctx.lineWidth = 3; ctx.stroke();
      drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.w * 0.62, '#6b3f1d');
      if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, color: '#8a5a2b' });
    }
  }

  // ----- בוט: הולך לפי הפתרון, ואם סטה — חוזר אחורה -----
  function botStep(g) {
    const S = g.s;
    if (S.won || ++S.botT < 7) return;
    S.botT = 0;
    const k = prefix(S);
    if (k < S.path.length) { undo(g); return; }
    const nx = S.P.sol[S.path.length];
    const h = head(S), C = S.P.cols, d = nx - h === -C ? 0 : nx - h === 1 ? 1 : nx - h === C ? 2 : 3;
    keyMove(g, d);
  }

  const T = {
    he: { title: 'זחל זיגזג', help: ['הזחל רעב! גרור אותו בקו אחד דרך כל העלים', 'כל עלה פעם אחת בלבד, ומתחילים מהקן. אבנים חוסמות', 'גרירה חזרה או Z מבטלים צעד · R מתחיל מחדש · H רמז'], helpTouch: ['הזחל רעב! גרור אותו בקו אחד דרך כל העלים', 'כל עלה פעם אחת בלבד, ומתחילים מהקן. אבנים חוסמות', 'גרור את הראש אחורה כדי לבטל צעד'], leaves: 'עלים', hints: 'רמזים', result: 'הזחל אכל {n} עלים · רמזים: {h}' },
    en: { title: 'Zigzag Caterpillar', help: ['The caterpillar is hungry! Drag it in one line through every leaf', 'Each leaf only once, starting from the nest. Rocks block the way', 'Drag back or Z to undo · R restart · H hint'], helpTouch: ['The caterpillar is hungry! Drag it in one line through every leaf', 'Each leaf only once, starting from the nest. Rocks block the way', 'Drag the head back to undo a step'], leaves: 'Leaves', hints: 'Hints', result: 'It ate {n} leaves · hints: {h}' },
    ar: { title: 'اليرقة المتعرجة', help: ['اليرقة جائعة! اسحبها بخط واحد عبر كل الأوراق', 'كل ورقة مرة واحدة فقط، والبداية من العش. الصخور تسد الطريق', 'اسحب للخلف أو Z للتراجع · R من جديد · H تلميح'], helpTouch: ['اليرقة جائعة! اسحبها بخط واحد عبر كل الأوراق', 'كل ورقة مرة واحدة فقط، والبداية من العش. الصخور تسد الطريق', 'اسحب الرأس للخلف للتراجع'], leaves: 'الأوراق', hints: 'تلميحات', result: 'أكلت {n} ورقة · تلميحات: {h}' },
    es: { title: 'Oruga Zigzag', help: ['¡La oruga tiene hambre! Arrástrala en una sola línea por todas las hojas', 'Cada hoja solo una vez, empezando en el nido. Las rocas bloquean', 'Arrastra atrás o Z para deshacer · R reiniciar · H pista'], helpTouch: ['¡La oruga tiene hambre! Arrástrala en una sola línea por todas las hojas', 'Cada hoja solo una vez, empezando en el nido. Las rocas bloquean', 'Arrastra la cabeza atrás para deshacer'], leaves: 'Hojas', hints: 'Pistas', result: 'Comió {n} hojas · pistas: {h}' },
    fr: { title: 'Chenille Zigzag', help: ['La chenille a faim ! Fais-la passer en une seule ligne par toutes les feuilles', 'Chaque feuille une seule fois, en partant du nid. Les rochers bloquent', 'Reviens en arrière ou Z pour annuler · R recommencer · H indice'], helpTouch: ['La chenille a faim ! Fais-la passer en une seule ligne par toutes les feuilles', 'Chaque feuille une seule fois, en partant du nid. Les rochers bloquent', 'Ramène la tête en arrière pour annuler'], leaves: 'Feuilles', hints: 'Indices', result: 'Elle a mangé {n} feuilles · indices : {h}' },
    pt: { title: 'Lagarta Zigue-Zague', help: ['A lagarta está com fome! Arraste-a numa só linha por todas as folhas', 'Cada folha só uma vez, começando no ninho. Pedras bloqueiam', 'Arraste de volta ou Z para desfazer · R recomeçar · H dica'], helpTouch: ['A lagarta está com fome! Arraste-a numa só linha por todas as folhas', 'Cada folha só uma vez, começando no ninho. Pedras bloqueiam', 'Arraste a cabeça de volta para desfazer'], leaves: 'Folhas', hints: 'Dicas', result: 'Comeu {n} folhas · dicas: {h}' },
    ru: { title: 'Гусеница-зигзаг', help: ['Гусеница голодна! Проведи её одной линией по всем листьям', 'Каждый лист — только один раз, начиная с гнезда. Камни мешают', 'Назад или Z — отменить · R — заново · H — подсказка'], helpTouch: ['Гусеница голодна! Проведи её одной линией по всем листьям', 'Каждый лист — только один раз, начиная с гнезда. Камни мешают', 'Потяни голову назад, чтобы отменить ход'], leaves: 'Листья', hints: 'Подсказки', result: 'Съедено листьев: {n} · подсказок: {h}' },
    de: { title: 'Zickzack-Raupe', help: ['Die Raupe hat Hunger! Zieh sie in einer Linie über alle Blätter', 'Jedes Blatt nur einmal, Start im Nest. Steine blockieren', 'Zurückziehen oder Z = rückgängig · R neu · H Tipp'], helpTouch: ['Die Raupe hat Hunger! Zieh sie in einer Linie über alle Blätter', 'Jedes Blatt nur einmal, Start im Nest. Steine blockieren', 'Zieh den Kopf zurück, um einen Schritt rückgängig zu machen'], leaves: 'Blätter', hints: 'Tipps', result: '{n} Blätter gefressen · Tipps: {h}' },
  };

  let demoP = null;
  GK.register('one-stroke', {
    w: 800, h: 600, bg: '#2f8a47', accent: '#ffd23f',
    levels: LEVELS,
    text: T,
    touch: [['KeyZ', '↶'], null, ['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶']],

    init(g) {
      if (g.demo) { if (!demoP) demoP = build(6, 5, 321, 1, 3); g.s = makeState(g, demoP, true); return; }
      g.s = makeState(g, levelPuzzle(g.level), false);
      hud(g);
    },
    step(g) { stepWorld(g, g.s); },
    idle(g) { if (g.s) stepWorld(g, g.s); },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won) return;
      const d = KEYDIR[c];
      if (d !== undefined) { keyMove(g, d); return; }
      if (e.repeat) return;
      if (c === 'KeyZ' || c === 'Backspace' || c === 'KeyU') press(g, S.btns[0]);
      else if (c === 'KeyR') press(g, S.btns[1]);
      else if (c === 'KeyH') press(g, S.btns[2]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        S.hover = cellAt(S, p.x, p.y);
        const b = btnAt(S, p.x, p.y); S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (S.drag && p.down) { const i = cellAt(S, p.x, p.y); if (i >= 0) stepToward(g, i); }
        return;
      }
      if (type === 'up') { S.drag = false; return; }
      if (type !== 'down' || S.won) return;
      const b = btnAt(S, p.x, p.y);
      if (b) { press(g, b); return; }
      const i = cellAt(S, p.x, p.y);
      if (i < 0) return;
      if (S.on[i]) { truncate(g, i); S.drag = true; return; }
      if (canGo(S, i)) { extend(g, i); S.drag = true; return; }
      // לחיצה רחוקה: מנסים להגיע בקו ישר, אחרת הראש מתנער
      stepToward(g, i);
      S.drag = true;
      if (head(S) !== i) { S.bump = 1; if (!S.P.rock[i]) S.wob[i] = 1; }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      backdrop(g, ctx, g.W, g.H);
      drawBoard(g, ctx, S);
      // סימון: לאן אפשר להמשיך
      if (g.state === 'play' && !S.won) {
        const h = head(S), C = S.P.cols, x = h % C, y = (h / C) | 0;
        for (let d = 0; d < 4; d++) {
          const nx = x + DX[d], ny = y + DY[d];
          if (nx < 0 || ny < 0 || nx >= C || ny >= S.P.rows) continue;
          const j = ny * C + nx;
          if (S.P.rock[j] || S.on[j]) continue;
          const a = 0.35 + Math.sin(S.t * 0.12) * 0.15;
          g.circle(ctx, cx(S, j), cy(S, j), S.c * 0.44); ctx.strokeStyle = 'rgba(255,255,200,' + a.toFixed(3) + ')'; ctx.lineWidth = 3; ctx.stroke();
        }
      }
      drawCaterpillar(g, ctx, S);
      if (!g.demo) drawButtons(g, ctx, S);
      else {
        // פרפרים מתעופפים בתפריט
        for (let k = 0; k < 3; k++) { const t = S.t * 0.01 + k * 2.1; drawButterfly(g, ctx, 120 + k * 260 + Math.sin(t * 1.3) * 60, 90 + Math.cos(t) * 40 + k * 30, 22, S.t * 0.3 + k, ['#ff7ad9', '#7ad3ff', '#ffd23f'][k]); }
      }
    },

    cover(ctx, w, h, k) {
      const P = build(9, 5, 4321, 2, 4);
      const S = makeState({ W: w, H: h }, P, true);
      S.c = 92; S.bw = 9 * 92; S.bh = 5 * 92; S.bx = (w - S.bw) / 2; S.by = (h - S.bh) / 2 + 8; S.t = 30;
      const hd = S.path[S.path.length - 1]; S.hx = cx(S, hd); S.hy = cy(S, hd);
      backdrop(k, ctx, w, h);
      drawBoard(k, ctx, S);
      drawCaterpillar(k, ctx, S);
      drawButterfly(k, ctx, 70, 60, 64, 1, '#ff7ad9');
      drawButterfly(k, ctx, 900, 490, 56, 2.5, '#7ad3ff');
    },
    dev: { build, levelPuzzle, solve, LEVELS },
  });

  function drawButterfly(g, ctx, x, y, s, t, col) {
    const f = 0.55 + Math.abs(Math.sin(t)) * 0.45;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5;
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(sd * s * 0.45 * f, -s * 0.2, s * 0.45 * f, s * 0.38, sd * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sd * s * 0.32 * f, s * 0.25, s * 0.3 * f, s * 0.26, -sd * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (const sd of [-1, 1]) { g.circle(ctx, sd * s * 0.5 * f, -s * 0.25, s * 0.1); ctx.fill(); }
    ctx.fillStyle = '#3a2a1b'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.08, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
})();
