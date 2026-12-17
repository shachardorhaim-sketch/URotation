// ============================================================
//  ויטראז' קסום — משחק 2D של URotation (המנוע: g2d/kit.js)
//  ממלאים חלון בטירה בחלקי זכוכית צבעוניים (פוליאומינו) בלי רווחים: גוררים, מסובבים והופכים.
//  36 שלבים. כל שלב נבנה מצורת חלון (לרוב סימטרית) שנחתכת לחלקים — כך שלכל שלב יש פתרון בוודאות.
// ============================================================
(function () {
  'use strict';
  const LEVELS = 36;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const GLASS = ['#ef476f', '#3a86ff', '#06d6a0', '#ffb703', '#9b5de5', '#f15bb5', '#8ac926', '#fb8500', '#4cc9f0', '#e76f51', '#00b4d8'];
  const BX0 = 24, BY0 = 24, BW0 = 476, BH0 = 552;
  const TX = 520, TY = 16, TW = 266, TH = 492;

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // [רוחב, גובה, תאים מינימום, מקסימום, גודל חלק מינימלי, מקסימלי]
  function specOf(n) {
    if (n <= 4) return [4, 4, 9, 12, 2, 4];
    if (n <= 10) return [5, 5, 13, 18, 3, 4];
    if (n <= 17) return [6, 6, 19, 25, 3, 5];
    if (n <= 24) return [7, 6, 25, 31, 3, 5];
    if (n <= 30) return [7, 7, 30, 38, 3, 6];
    return [8, 7, 36, 44, 4, 6];
  }
  // ----- הצורות -----
  function norm(cells) {
    let mx = 99, my = 99;
    for (const [x, y] of cells) { if (x < mx) mx = x; if (y < my) my = y; }
    return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  function orient(cells, rot, flip) {
    let c = cells.map(([x, y]) => [flip ? -x : x, y]);
    for (let r = 0; r < rot; r++) c = c.map(([x, y]) => [-y, x]);
    return norm(c);
  }
  const keyOf = cells => cells.map(c => c.join(',')).join(';');
  const dims = cells => { let w = 0, h = 0; for (const [x, y] of cells) { if (x + 1 > w) w = x + 1; if (y + 1 > h) h = y + 1; } return [w, h]; };

  function build(n, seed) {
    const [W, H, lo, hi, sMin, sMax] = specOf(n);
    for (let a = 0; a < 4000; a++) {
      const R = rng(seed * 7717 + a * 313 + 11);
      const inS = new Uint8Array(W * H);
      const target = lo + Math.floor(R() * (hi - lo + 1));
      if (n % 4 === 0 && a < 200) {
        // מלבן מלא (עם פינות חתוכות לפעמים)
        for (let i = 0; i < W * H; i++) inS[i] = 1;
        let cnt = W * H;
        const corners = [0, W - 1, (H - 1) * W, H * W - 1];
        for (const cc of corners) if (cnt > hi && R() < 0.9) { inS[cc] = 0; cnt--; }
        if (cnt > hi) { for (let x = 0; x < W && cnt > hi; x++) { inS[x] = 0; cnt--; } }
      } else {
        // חלון סימטרי: גדל בחצי השמאלי ומשתקף
        const half = Math.ceil(W / 2), mid = half - 1;
        const set = (x, y) => { inS[y * W + x] = 1; inS[y * W + (W - 1 - x)] = 1; };
        set(mid, Math.floor(H / 2));
        let cnt = W % 2 ? 1 : 2, guard = 0;
        while (cnt < target && guard++ < 500) {
          const fr = [];
          for (let y = 0; y < H; y++) for (let x = 0; x < half; x++) {
            if (inS[y * W + x]) continue;
            let k = 0;
            for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < W && ny < H && inS[ny * W + nx]) k++; }
            if (k) fr.push([x, y, k]);
          }
          if (!fr.length) break;
          fr.sort((p, q) => q[2] - p[2]);
          const pick = R() < 0.6 ? fr[Math.floor(R() * Math.min(fr.length, 3))] : fr[Math.floor(R() * fr.length)];
          const add = W % 2 && pick[0] === mid ? 1 : 2;
          if (cnt + add > hi) { if (add === 2) continue; }
          set(pick[0], pick[1]); cnt += add;
        }
        if (cnt < lo) continue;
      }
      // חיתוך לחלקים
      const cellsAll = []; for (let i = 0; i < W * H; i++) if (inS[i]) cellsAll.push(i);
      const own = new Int16Array(W * H).fill(-1), pieces = [];
      const freeNb = i => { const x = i % W, y = (i / W) | 0; let k = 0; for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < W && ny < H) { const j = ny * W + nx; if (inS[j] && own[j] < 0) k++; } } return k; };
      let ok = true;
      for (;;) {
        let best = -1, bv = 9;
        for (const i of cellsAll) if (own[i] < 0) { const v = freeNb(i) + R() * 0.5; if (v < bv) { bv = v; best = i; } }
        if (best < 0) break;
        const want = sMin + Math.floor(R() * (sMax - sMin + 1)), id = pieces.length, pc = [best];
        own[best] = id;
        while (pc.length < want) {
          const cand = [];
          for (const i of pc) { const x = i % W, y = (i / W) | 0; for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < W && ny < H) { const j = ny * W + nx; if (inS[j] && own[j] < 0 && !cand.includes(j)) cand.push(j); } } }
          if (!cand.length) break;
          cand.sort((p, q) => freeNb(p) - freeNb(q));
          const j = R() < 0.7 ? cand[0] : cand[Math.floor(R() * cand.length)];
          own[j] = id; pc.push(j);
        }
        if (pc.length < Math.max(2, sMin - 1)) { ok = false; break; }
        pieces.push(pc);
      }
      if (!ok) continue;
      const kMin = Math.max(3, Math.round(cellsAll.length / (sMax + 0.5))), kMax = Math.ceil(cellsAll.length / Math.max(2, sMin - 0.5));
      if (pieces.length < kMin || pieces.length > kMax || pieces.length > 10) continue;
      const P = { W, H, inS, total: cellsAll.length, pieces: [] };
      const cols = GLASS.slice(); for (let i = cols.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cols[i], cols[j]] = [cols[j], cols[i]]; }
      pieces.forEach((pc, k) => {
        const raw = pc.map(i => [i % W, (i / W) | 0]);
        let mx = 99, my = 99; for (const [x, y] of raw) { mx = Math.min(mx, x); my = Math.min(my, y); }
        const base = norm(raw);
        let rot = Math.floor(R() * 4), flip = R() < 0.35 ? 1 : 0;
        if (n <= 2) flip = 0;
        P.pieces.push({ base, sx: mx, sy: my, rot, flip, col: cols[k % cols.length] });
      });
      return P;
    }
    return null;
  }
  const cache = {};
  const levelPuzzle = n => cache[n] || (cache[n] = build(n, 4100 + n * 37));

  // ----- מצב -----
  function makeState(g, P, solved) {
    const S = {
      P, occ: new Int16Array(P.W * P.H).fill(-1), filled: 0, hints: 0, moves: 0, won: false, winT: 0, t: 0,
      drag: null, sel: 0, kbd: false, kx: 0, ky: 0, hoverBtn: null, press: null, pressT: 0, botT: 0, glow: new Float32Array(P.pieces.length),
    };
    S.pc = P.pieces.map((p, i) => {
      const o = { i, base: p.base, rot: solved ? 0 : p.rot, flip: solved ? 0 : p.flip, col: p.col, at: null, ax: 0, ay: 0, as: 10, wob: 0 };
      o.cells = orient(o.base, o.rot, o.flip);
      return o;
    });
    S.solKey = S.pc.map(o => keyOf(o.base));
    S.c = Math.floor(Math.min(BW0 / P.W, BH0 / P.H, 84));
    S.bx = Math.round(BX0 + (BW0 - P.W * S.c) / 2); S.by = Math.round(BY0 + (BH0 - P.H * S.c) / 2);
    let md = 2; for (const o of S.pc) { const [w, h] = dims(o.base); md = Math.max(md, w, h); }
    const rows = Math.ceil(S.pc.length / 2);
    S.slotW = TW / 2; S.slotH = Math.min(150, TH / rows);
    S.ts = Math.floor(Math.min(30, S.c * 0.62, (S.slotW - 18) / md, (S.slotH - 16) / md));
    S.btns = [
      { id: 'rot', x: 524, y: 522, w: 58, h: 58, key: 'R' }, { id: 'flip', x: 590, y: 522, w: 58, h: 58, key: 'F' },
      { id: 'hint', x: 656, y: 522, w: 58, h: 58, key: 'H' }, { id: 'clear', x: 722, y: 522, w: 58, h: 58, key: 'X' },
    ];
    if (solved) S.pc.forEach((o, i) => put(S, i, P.pieces[i].sx, P.pieces[i].sy));
    for (const o of S.pc) { const t = target(S, o); o.ax = t[0]; o.ay = t[1]; o.as = t[2]; }
    return S;
  }
  function trayPos(S, o) {
    const k = o.i, col = k % 2, row = (k / 2) | 0, [w, h] = dims(o.cells);
    return [TX + col * S.slotW + (S.slotW - w * S.ts) / 2, TY + row * S.slotH + (S.slotH - h * S.ts) / 2, S.ts];
  }
  function target(S, o) {
    if (o.at) return [S.bx + o.at[0] * S.c, S.by + o.at[1] * S.c, S.c];
    if (S.drag && S.drag.i === o.i) return [S.drag.px - S.drag.ox * S.c, S.drag.py - S.drag.oy * S.c, S.c];
    if (S.kbd && S.sel === o.i) return [S.bx + S.kx * S.c, S.by + S.ky * S.c, S.c];
    return trayPos(S, o);
  }
  function fits(S, i, x0, y0, cells) {
    const P = S.P;
    for (const [x, y] of cells) {
      const X = x0 + x, Y = y0 + y;
      if (X < 0 || Y < 0 || X >= P.W || Y >= P.H) return false;
      const j = Y * P.W + X;
      if (!P.inS[j] || (S.occ[j] >= 0 && S.occ[j] !== i)) return false;
    }
    return true;
  }
  function lift(S, i) {
    const o = S.pc[i];
    if (!o.at) return;
    for (let j = 0; j < S.occ.length; j++) if (S.occ[j] === i) { S.occ[j] = -1; S.filled--; }
    o.at = null;
  }
  function put(S, i, x0, y0) {
    const o = S.pc[i];
    lift(S, i);
    o.at = [x0, y0];
    for (const [x, y] of o.cells) { S.occ[(y0 + y) * S.P.W + x0 + x] = i; S.filled++; }
  }

  // ----- פעולות (עכבר, מגע, מקלדת ובוט עוברים כאן) -----
  function place(g, i, x0, y0) {
    const S = g.s, o = S.pc[i];
    if (S.won || !fits(S, i, x0, y0, o.cells)) return false;
    put(S, i, x0, y0); S.moves++;
    g.sfx('place');
    g.tone({ f: 880 + S.filled * 12, dur: 0.12, type: 'sine', vol: 0.08, delay: 0.03 });
    for (const [x, y] of o.cells) g.burst(S.bx + (x0 + x + 0.5) * S.c, S.by + (y0 + y + 0.5) * S.c, { n: 3, color: [o.col, '#ffffff'], speed: 1.8, life: 20, size: 4, gravity: 0 });
    hud(g);
    if (S.filled === S.P.total) win(g);
    return true;
  }
  function toTray(g, i) { lift(g.s, i); hud(g); }
  function turn(g, i, flip) {
    const S = g.s, o = S.pc[i];
    if (S.won || !o) return;
    if (flip) { o.flip ^= 1; o.rot = (4 - o.rot) % 4; } else o.rot = (o.rot + 1) % 4;
    const nc = orient(o.base, o.rot, o.flip);
    o.wob = 1;
    g.tone({ f: flip ? 620 : 520, f2: flip ? 420 : 700, dur: 0.08, type: 'triangle', vol: 0.12 });
    if (o.at) {
      const [x0, y0] = o.at;
      const tries = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
      const keep = tries.find(([dx, dy]) => fits(S, i, x0 + dx, y0 + dy, nc));
      lift(S, i); o.cells = nc;
      if (keep) put(S, i, x0 + keep[0], y0 + keep[1]);
      hud(g);
      if (S.filled === S.P.total) win(g);
    } else o.cells = nc;
  }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    const i = S.pc.findIndex((o, k) => !(o.at && keyOf(o.cells) === S.solKey[k] && o.at[0] === S.P.pieces[k].sx && o.at[1] === S.P.pieces[k].sy));
    if (i < 0) return;
    const o = S.pc[i], sp = S.P.pieces[i];
    lift(S, i); o.rot = 0; o.flip = 0; o.cells = orient(o.base, 0, 0);
    for (const [x, y] of o.cells) { const j = S.occ[(sp.sy + y) * S.P.W + sp.sx + x]; if (j >= 0) lift(S, j); }
    S.hints++; S.glow[i] = 1;
    g.sfx('power');
    place(g, i, sp.sx, sp.sy);
    S.sel = i;
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (S.won) return;
    if (b.id === 'rot') turn(g, S.sel, false);
    else if (b.id === 'flip') turn(g, S.sel, true);
    else if (b.id === 'hint') hint(g);
    else if (b.id === 'clear') { let any = false; S.pc.forEach(o => { if (o.at) { lift(S, o.i); any = true; } }); if (any) g.sfx('whoosh'); S.kbd = false; hud(g); }
  }
  function startKbd(g) {
    const S = g.s, o = S.pc[S.sel], P = S.P;
    S.kbd = true;
    if (o.at) { S.kx = o.at[0]; S.ky = o.at[1]; lift(S, o.i); hud(g); }
    else { const [w, h] = dims(o.cells); S.kx = Math.max(0, Math.floor((P.W - w) / 2)); S.ky = Math.max(0, Math.floor((P.H - h) / 2)); }
  }
  function win(g) {
    const S = g.s;
    S.won = true; S.winT = 0; S.drag = null; S.kbd = false;
    if (g.demo) return;
    g.sfx('win'); g.flash('#fff6d0', 0.35);
    const stars = S.hints === 0 ? 3 : S.hints === 1 ? 2 : 1;
    g.completeLevel(stars, { text: g.t('result', { n: S.pc.length, h: S.hints }), delay: 1600 });
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('glass'), Math.round(S.filled / S.P.total * 100) + '%'], [g.t('hints'), S.hints]]);
  }
  // מה נמצא מתחת לנקודה: חלק על הלוח, חלק במגש, או כלום
  function pieceAt(S, x, y) {
    const gx = Math.floor((x - S.bx) / S.c), gy = Math.floor((y - S.by) / S.c);
    if (gx >= 0 && gy >= 0 && gx < S.P.W && gy < S.P.H) { const j = S.occ[gy * S.P.W + gx]; if (j >= 0) { const o = S.pc[j]; return { i: j, ox: gx - o.at[0] + ((x - S.bx) / S.c - gx), oy: gy - o.at[1] + ((y - S.by) / S.c - gy) }; } }
    for (const o of S.pc) {
      if (o.at) continue;
      const [tx, ty, ts] = trayPos(S, o);
      const lx = (x - tx) / ts, ly = (y - ty) / ts;
      if (o.cells.some(([cx, cy]) => lx >= cx - 0.15 && lx < cx + 1.15 && ly >= cy - 0.15 && ly < cy + 1.15)) return { i: o.i, ox: lx, oy: ly };
    }
    return null;
  }
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4) || null;
  const snapOf = (S, d) => [Math.round((d.px - d.ox * S.c - S.bx) / S.c), Math.round((d.py - d.oy * S.c - S.by) / S.c)];

  function stepWorld(g, S) {
    S.t++;
    if (S.pressT > 0) S.pressT--;
    for (const o of S.pc) {
      const [x, y, s] = target(S, o), k = S.drag && S.drag.i === o.i ? 0.6 : 0.28;
      o.ax += (x - o.ax) * k; o.ay += (y - o.ay) * k; o.as += (s - o.as) * k;
      if (o.wob > 0) o.wob = Math.max(0, o.wob - 0.08);
      if (S.glow[o.i] > 0) S.glow[o.i] = Math.max(0, S.glow[o.i] - 0.015);
    }
    if (S.won) {
      S.winT++;
      if (S.winT === 20) for (let k = 0; k < 8; k++) g.burst(S.bx + Math.random() * S.P.W * S.c, S.by + Math.random() * S.P.H * S.c, { n: 8, color: ['#fff6b0', '#ffffff', '#ffd23f'], speed: 2.5, life: 50, gravity: -0.02, size: 5 });
    }
  }

  // ----- ציור -----
  function wall(g, ctx, W, H) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#5b5f7a'); gr.addColorStop(1, '#383a52');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const bw = 64, bh = 32;
    ctx.strokeStyle = 'rgba(20,20,40,.35)'; ctx.lineWidth = 2;
    for (let y = 0, r = 0; y < H; y += bh, r++) {
      for (let x = (r % 2) * -bw / 2; x < W; x += bw) {
        ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
        const s = ((x * 7 + y * 13) % 17) / 17;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.02 + s * 0.05).toFixed(3) + ')'; ctx.fillRect(x + 3, y + 3, bw - 6, 6);
      }
    }
  }
  function glassCell(ctx, x, y, s, col, lit, t, seed) {
    const gr = ctx.createLinearGradient(x, y, x + s, y + s);
    gr.addColorStop(0, GK.U.shade(col, 0.45 + lit * 0.3)); gr.addColorStop(0.55, GK.U.shade(col, lit * 0.25)); gr.addColorStop(1, GK.U.shade(col, -0.25 + lit * 0.2));
    ctx.fillStyle = gr; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.18 + lit * 0.2).toFixed(3) + ')';
    ctx.beginPath(); ctx.moveTo(x + s * 0.14, y + s * 0.62); ctx.lineTo(x + s * 0.58, y + s * 0.14); ctx.lineTo(x + s * 0.72, y + s * 0.14); ctx.lineTo(x + s * 0.14, y + s * 0.76); ctx.closePath(); ctx.fill();
    const ph = Math.sin(t * 0.05 + seed) * 0.5 + 0.5;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.1 * ph).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x + s * 0.7, y + s * 0.7, s * 0.09, 0, Math.PI * 2); ctx.fill();
  }
  // חלק זכוכית: תאים + עופרת רק בקצוות החיצוניים
  function drawPiece(g, ctx, o, x0, y0, s, lit, t, alpha) {
    const set = new Set(o.cells.map(c => c.join(',')));
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    for (const [x, y] of o.cells) glassCell(ctx, x0 + x * s, y0 + y * s, s, o.col, lit, t, x * 3 + y * 7 + o.i);
    ctx.strokeStyle = '#1d1a24'; ctx.lineWidth = Math.max(2, s * 0.09); ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [x, y] of o.cells) {
      const X = x0 + x * s, Y = y0 + y * s;
      if (!set.has(x + ',' + (y - 1))) { ctx.moveTo(X, Y); ctx.lineTo(X + s, Y); }
      if (!set.has(x + ',' + (y + 1))) { ctx.moveTo(X, Y + s); ctx.lineTo(X + s, Y + s); }
      if (!set.has((x - 1) + ',' + y)) { ctx.moveTo(X, Y); ctx.lineTo(X, Y + s); }
      if (!set.has((x + 1) + ',' + y)) { ctx.moveTo(X + s, Y); ctx.lineTo(X + s, Y + s); }
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(29,26,36,.45)'; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath();
    for (const [x, y] of o.cells) {
      const X = x0 + x * s, Y = y0 + y * s;
      if (set.has((x + 1) + ',' + y)) { ctx.moveTo(X + s, Y + s * 0.15); ctx.lineTo(X + s, Y + s * 0.85); }
      if (set.has(x + ',' + (y + 1))) { ctx.moveTo(X + s * 0.15, Y + s); ctx.lineTo(X + s * 0.85, Y + s); }
    }
    ctx.stroke();
    ctx.restore();
  }
  function drawWindow(g, ctx, S) {
    const P = S.P, c = S.c, lit = S.won ? Math.min(1, S.winT / 40) : 0;
    // הקשת והמסגרת
    const set = i => P.inS[i];
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#c9b48a';
    for (let i = 0; i < P.W * P.H; i++) if (set(i)) { const x = S.bx + (i % P.W) * c, y = S.by + ((i / P.W) | 0) * c; ctx.fillRect(x - 10, y - 10, c + 20, c + 20); }
    ctx.restore();
    ctx.fillStyle = '#a8916a';
    for (let i = 0; i < P.W * P.H; i++) if (set(i)) { const x = S.bx + (i % P.W) * c, y = S.by + ((i / P.W) | 0) * c; ctx.fillRect(x - 4, y - 4, c + 8, c + 8); }
    // לילה מאחורי החלון (או שמש כשהושלם)
    for (let i = 0; i < P.W * P.H; i++) {
      if (!set(i)) continue;
      const x = S.bx + (i % P.W) * c, y = S.by + ((i / P.W) | 0) * c;
      ctx.fillStyle = lit ? 'rgb(' + Math.round(30 + 200 * lit) + ',' + Math.round(36 + 180 * lit) + ',' + Math.round(70 + 120 * lit) + ')' : '#1e2446';
      ctx.fillRect(x, y, c, c);
      if (!lit) {
        ctx.strokeStyle = 'rgba(140,160,255,.14)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, c - 1, c - 1);
        const tw = ((i * 37) % 11) / 11;
        if (tw > 0.6) { ctx.fillStyle = 'rgba(255,255,230,' + (0.4 + 0.4 * Math.sin(S.t * 0.05 + i)).toFixed(3) + ')'; g.circle(ctx, x + c * tw, y + c * (1 - tw), 1.6); ctx.fill(); }
      }
    }
  }
  function drawRays(g, ctx, S) {
    if (!S.won) return;
    const a = Math.min(1, S.winT / 50), cxp = S.bx + S.P.W * S.c / 2, cyp = S.by + S.P.H * S.c / 2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 10; k++) {
      const ang = k * 0.628 + S.t * 0.004;
      ctx.fillStyle = 'rgba(255,240,180,' + (0.06 * a).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(cxp, cyp); ctx.arc(cxp, cyp, 700, ang, ang + 0.22); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function drawIcon(g, ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.12;
    if (id === 'rot') {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.3, -Math.PI * 0.4, Math.PI * 1.2); ctx.stroke();
      const a = -Math.PI * 0.4, ax = Math.cos(a) * s * 0.3, ay = Math.sin(a) * s * 0.3;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.17, ay + s * 0.02); ctx.lineTo(ax - s * 0.06, ay - s * 0.17); ctx.lineTo(ax - s * 0.04, ay + s * 0.14); ctx.closePath(); ctx.fill();
    } else if (id === 'flip') {
      ctx.beginPath(); ctx.moveTo(0, -s * 0.38); ctx.lineTo(0, s * 0.38); ctx.setLineDash([s * 0.08, s * 0.07]); ctx.lineWidth = s * 0.06; ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(-s * 0.08, -s * 0.25); ctx.lineTo(-s * 0.38, 0); ctx.lineTo(-s * 0.08, s * 0.25); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.25); ctx.lineTo(s * 0.38, 0); ctx.lineTo(s * 0.08, s * 0.25); ctx.closePath(); ctx.lineWidth = s * 0.07; ctx.stroke();
    } else if (id === 'hint') {
      g.circle(ctx, 0, -s * 0.08, s * 0.25); ctx.fill(); ctx.fillRect(-s * 0.12, s * 0.1, s * 0.24, s * 0.12); g.rr(ctx, -s * 0.1, s * 0.25, s * 0.2, s * 0.07, s * 0.03); ctx.fill();
    } else {
      ctx.lineWidth = s * 0.08; g.rr(ctx, -s * 0.34, -s * 0.05, s * 0.68, s * 0.34, s * 0.06); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.38); ctx.lineTo(0, s * 0.08); ctx.moveTo(-s * 0.15, -s * 0.1); ctx.lineTo(0, s * 0.08); ctx.lineTo(s * 0.15, -s * 0.1); ctx.stroke();
    }
    ctx.restore();
  }
  function drawUi(g, ctx, S) {
    // המגש
    g.rr(ctx, TX - 6, TY - 6, TW + 12, TH + 12, 18); ctx.fillStyle = 'rgba(40,28,20,.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,160,.25)'; ctx.lineWidth = 2; ctx.stroke();
    for (const b of S.btns) {
      const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 3 : 0;
      g.rr(ctx, b.x, b.y + 4, b.w, b.h, 14); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
      g.rr(ctx, b.x, b.y + dy, b.w, b.h, 14);
      const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      gr.addColorStop(0, hot ? '#fff4dc' : '#f4e2bd'); gr.addColorStop(1, hot ? '#e8c47c' : '#d4ac68');
      ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = '#5e4022'; ctx.lineWidth = 2.5; ctx.stroke();
      drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 5), b.w * 0.66, '#5e4022');
      if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 9 + dy, { size: 11, color: '#7a5530' });
    }
  }
  function drawAll(g, ctx, S, W, H, ui) {
    wall(g, ctx, W, H);
    drawRays(g, ctx, S);
    drawWindow(g, ctx, S);
    const lit = S.won ? Math.min(1, S.winT / 40) : 0;
    if (ui) drawUi(g, ctx, S);
    // הצל של המקום שבו החלק ינחת
    const d = S.drag;
    if (d && d.moved) {
      const [x0, y0] = snapOf(S, d), o = S.pc[d.i];
      if (fits(S, d.i, x0, y0, o.cells)) { ctx.fillStyle = 'rgba(255,255,255,.22)'; for (const [x, y] of o.cells) ctx.fillRect(S.bx + (x0 + x) * S.c + 2, S.by + (y0 + y) * S.c + 2, S.c - 4, S.c - 4); }
    }
    const order = S.pc.slice().sort((a, b) => (a.at ? 0 : 1) - (b.at ? 0 : 1) || ((S.drag && S.drag.i === a.i) || (S.kbd && S.sel === a.i) ? 1 : 0) - ((S.drag && S.drag.i === b.i) || (S.kbd && S.sel === b.i) ? 1 : 0));
    for (const o of order) {
      const held = (S.drag && S.drag.i === o.i) || (S.kbd && S.sel === o.i && !o.at);
      ctx.save();
      if (o.wob > 0) { const [w, h] = dims(o.cells); ctx.translate(o.ax + w * o.as / 2, o.ay + h * o.as / 2); ctx.rotate(Math.sin(o.wob * 12) * 0.08 * o.wob); ctx.translate(-o.ax - w * o.as / 2, -o.ay - h * o.as / 2); }
      if (held) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 8; }
      let alpha = null;
      if (S.kbd && S.sel === o.i && !o.at) alpha = fits(S, o.i, S.kx, S.ky, o.cells) ? 0.9 : 0.55;
      drawPiece(g, ctx, o, o.ax, o.ay, o.as, lit + S.glow[o.i] * 0.6, S.t, alpha);
      ctx.restore();
      if (ui && !S.won && S.sel === o.i && !held) {
        const [w, h] = dims(o.cells);
        g.rr(ctx, o.ax - 5, o.ay - 5, w * o.as + 10, h * o.as + 10, 8);
        ctx.strokeStyle = 'rgba(255,240,170,' + (0.55 + 0.35 * Math.sin(S.t * 0.12)).toFixed(3) + ')'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }

  // ----- בוט: לוקח חלק שלא במקומו, מסובב אותו לכיוון הנכון ומניח אותו -----
  function botStep(g) {
    const S = g.s;
    if (S.won || ++S.botT < 14) return;
    S.botT = 0;
    S.kbd = false;
    const i = S.pc.findIndex((o, k) => !(o.at && o.at[0] === S.P.pieces[k].sx && o.at[1] === S.P.pieces[k].sy && keyOf(o.cells) === S.solKey[k]));
    if (i < 0) return;
    const o = S.pc[i], sp = S.P.pieces[i];
    S.sel = i;
    if (keyOf(o.cells) !== S.solKey[i]) {
      if (o.at) toTray(g, i);
      const canRot = [0, 1, 2, 3].some(r => keyOf(orient(o.base, r, o.flip)) === S.solKey[i]);
      turn(g, i, !canRot);
      return;
    }
    for (const [x, y] of o.cells) { const j = S.occ[(sp.sy + y) * S.P.W + sp.sx + x]; if (j >= 0 && j !== i) { toTray(g, j); return; } }
    place(g, i, sp.sx, sp.sy);
  }

  const T = {
    he: { title: "ויטראז' קסום", help: ['מלא את חלון הטירה בחלקי זכוכית צבעוניים — בלי רווחים', 'גרור חלק אל החלון. הקשה על חלק מסובבת אותו, קליק ימני הופך', 'מקלדת: 1-9 בחירה · חצים הזזה · R סיבוב · F היפוך · רווח הנחה · H רמז'], helpTouch: ['מלא את חלון הטירה בחלקי זכוכית צבעוניים — בלי רווחים', 'גרור חלק אל החלון. הקשה על חלק מסובבת אותו', 'הכפתורים למטה: סיבוב, היפוך, רמז ופינוי'], glass: 'זכוכית', hints: 'רמזים', result: '{n} חלקי זכוכית · רמזים: {h}' },
    en: { title: 'Magic Glass', help: ['Fill the castle window with colored glass pieces — no gaps', 'Drag a piece into the window. Tap a piece to rotate, right-click flips', 'Keys: 1-9 select · arrows move · R rotate · F flip · Space place · H hint'], helpTouch: ['Fill the castle window with colored glass pieces — no gaps', 'Drag a piece into the window. Tap a piece to rotate it', 'Buttons below: rotate, flip, hint and clear'], glass: 'Glass', hints: 'Hints', result: '{n} glass pieces · hints: {h}' },
    ar: { title: 'الزجاج السحري', help: ['املأ نافذة القلعة بقطع زجاج ملونة — بلا فراغات', 'اسحب قطعة إلى النافذة. انقر القطعة لتدويرها، والنقر الأيمن يقلبها', 'المفاتيح: 1-9 اختيار · الأسهم تحريك · R تدوير · F قلب · المسافة وضع · H تلميح'], helpTouch: ['املأ نافذة القلعة بقطع زجاج ملونة — بلا فراغات', 'اسحب قطعة إلى النافذة. المس القطعة لتدويرها', 'الأزرار بالأسفل: تدوير، قلب، تلميح وتفريغ'], glass: 'الزجاج', hints: 'تلميحات', result: '{n} قطع زجاج · تلميحات: {h}' },
    es: { title: 'Vitral Mágico', help: ['Llena la ventana del castillo con piezas de vidrio de colores, sin huecos', 'Arrastra una pieza a la ventana. Toca una pieza para girarla, clic derecho la voltea', 'Teclas: 1-9 elegir · flechas mover · R girar · F voltear · Espacio colocar · H pista'], helpTouch: ['Llena la ventana del castillo con piezas de vidrio de colores, sin huecos', 'Arrastra una pieza a la ventana. Tócala para girarla', 'Botones abajo: girar, voltear, pista y vaciar'], glass: 'Vidrio', hints: 'Pistas', result: '{n} piezas de vidrio · pistas: {h}' },
    fr: { title: 'Vitrail Magique', help: ['Remplis la fenêtre du château de morceaux de verre colorés, sans trous', 'Glisse une pièce dans la fenêtre. Touche une pièce pour la tourner, clic droit la retourne', 'Clavier : 1-9 choisir · flèches déplacer · R tourner · F retourner · Espace poser · H indice'], helpTouch: ['Remplis la fenêtre du château de morceaux de verre colorés, sans trous', 'Glisse une pièce dans la fenêtre. Touche-la pour la tourner', 'Boutons en bas : tourner, retourner, indice et vider'], glass: 'Verre', hints: 'Indices', result: '{n} morceaux de verre · indices : {h}' },
    pt: { title: 'Vitral Mágico', help: ['Preencha a janela do castelo com peças de vidro colorido, sem buracos', 'Arraste uma peça para a janela. Toque numa peça para girar, clique direito vira', 'Teclas: 1-9 escolher · setas mover · R girar · F virar · Espaço colocar · H dica'], helpTouch: ['Preencha a janela do castelo com peças de vidro colorido, sem buracos', 'Arraste uma peça para a janela. Toque para girar', 'Botões abaixo: girar, virar, dica e limpar'], glass: 'Vidro', hints: 'Dicas', result: '{n} peças de vidro · dicas: {h}' },
    ru: { title: 'Волшебный витраж', help: ['Заполни окно замка цветными стёклышками — без дыр', 'Перетащи деталь в окно. Нажми на деталь, чтобы повернуть, правой кнопкой — отразить', 'Клавиши: 1-9 выбор · стрелки двигать · R повернуть · F отразить · пробел поставить · H подсказка'], helpTouch: ['Заполни окно замка цветными стёклышками — без дыр', 'Перетащи деталь в окно. Коснись её, чтобы повернуть', 'Кнопки внизу: поворот, отражение, подсказка и очистка'], glass: 'Стекло', hints: 'Подсказки', result: 'Стёклышек: {n} · подсказок: {h}' },
    de: { title: 'Zauberglas', help: ['Füll das Burgfenster lückenlos mit bunten Glasteilen', 'Zieh ein Teil ins Fenster. Tippen dreht es, Rechtsklick spiegelt', 'Tasten: 1-9 wählen · Pfeile bewegen · R drehen · F spiegeln · Leertaste setzen · H Tipp'], helpTouch: ['Füll das Burgfenster lückenlos mit bunten Glasteilen', 'Zieh ein Teil ins Fenster. Tippen dreht es', 'Knöpfe unten: drehen, spiegeln, Tipp und leeren'], glass: 'Glas', hints: 'Tipps', result: '{n} Glasteile · Tipps: {h}' },
  };

  let demoP = null;
  GK.register('block-fit', {
    w: 800, h: 600, bg: '#383a52', accent: '#ffd166',
    levels: LEVELS,
    text: T,

    init(g) {
      if (g.demo) {
        if (!demoP) demoP = build(14, 99);
        g.s = makeState(g, demoP, true);
        g.s.pc.slice(-2).forEach(o => lift(g.s, o.i));
        return;
      }
      g.s = makeState(g, levelPuzzle(g.level), false);
      hud(g);
    },
    step(g) { stepWorld(g, g.s); },
    idle(g) { if (g.s) stepWorld(g, g.s); },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won) return;
      const P = S.P, o = S.pc[S.sel];
      const mv = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[c];
      if (mv) {
        if (!S.kbd) { startKbd(g); return; }
        const [w, h] = dims(o.cells);
        S.kx = Math.max(0, Math.min(P.W - w, S.kx + mv[0])); S.ky = Math.max(0, Math.min(P.H - h, S.ky + mv[1]));
        g.sfx('tick');
        return;
      }
      if (e.repeat) return;
      const dg = /^(?:Digit|Numpad)([1-9])$/.exec(c);
      if (dg) { const k = +dg[1] - 1; if (k < S.pc.length) { S.sel = k; S.kbd = false; g.sfx('click'); } return; }
      if (c === 'Tab' || c === 'KeyE' || c === 'KeyQ') { e.preventDefault && e.preventDefault(); S.kbd = false; S.sel = (S.sel + (c === 'KeyQ' ? S.pc.length - 1 : 1)) % S.pc.length; g.sfx('click'); return; }
      if (c === 'KeyR') press(g, S.btns[0]);
      else if (c === 'KeyF') press(g, S.btns[1]);
      else if (c === 'KeyH') press(g, S.btns[2]);
      else if (c === 'KeyX' || c === 'Backspace') press(g, S.btns[3]);
      else if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') {
        if (S.kbd) {
          if (place(g, S.sel, S.kx, S.ky)) { S.kbd = false; const nx = S.pc.findIndex(p => !p.at); if (nx >= 0) S.sel = nx; }
          else { o.wob = 1; g.sfx('error'); }
        } else if (o.at) { toTray(g, o.i); g.sfx('whoosh'); }
        else startKbd(g);
      }
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        const b = btnAt(S, p.x, p.y); S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        const d = S.drag;
        if (d && d.id === p.id) {
          d.px = p.x; d.py = p.y;
          if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) > 8) { d.moved = true; if (S.pc[d.i].at) { lift(S, d.i); hud(g); } }
        }
        g.canvas.style.cursor = d ? 'grabbing' : pieceAt(S, p.x, p.y) || b ? 'pointer' : 'default';
        return;
      }
      if (type === 'down') {
        if (S.won) return;
        const b = btnAt(S, p.x, p.y);
        if (b) { press(g, b); return; }
        const hit = pieceAt(S, p.x, p.y);
        if (!hit) return;
        S.kbd = false; S.sel = hit.i;
        const o = S.pc[hit.i];
        if (p.button === 2) { turn(g, hit.i, true); return; }
        S.drag = { i: hit.i, id: p.id, ox: hit.ox, oy: hit.oy, px: p.x, py: p.y, sx: p.x, sy: p.y, moved: false, from: o.at ? o.at.slice() : null };
        g.sfx('pop', { p: 0.8 });
        return;
      }
      if (type === 'up') {
        const d = S.drag;
        if (!d || d.id !== p.id) return;
        S.drag = null;
        if (!d.moved) { turn(g, d.i, false); return; }
        const [x0, y0] = snapOf(S, d), o = S.pc[d.i];
        if (place(g, d.i, x0, y0)) return;
        const overBoard = p.x >= S.bx && p.x < S.bx + S.P.W * S.c && p.y >= S.by && p.y < S.by + S.P.H * S.c;
        if (o.at) toTray(g, d.i);
        if (overBoard) { o.wob = 1; g.sfx('error'); } else g.sfx('whoosh', {});
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawAll(g, ctx, S, g.W, g.H, !g.demo);
    },

    cover(ctx, w, h, k) {
      const P = build(22, 5);
      const S = makeState({ W: 800, H: 600 }, P, true);
      S.won = true; S.winT = 60; S.t = 30;
      S.c = 68; S.bx = 70; S.by = (h - P.H * 68) / 2;
      const last = S.pc.slice(-2);
      last.forEach(o => lift(S, o.i));
      for (const o of S.pc) if (o.at) { o.ax = S.bx + o.at[0] * S.c; o.ay = S.by + o.at[1] * S.c; o.as = S.c; }
      last.forEach((o, j) => { o.cells = orient(o.base, j + 1, 0); o.ax = 660 + j * 40; o.ay = 90 + j * 190; o.as = 64; });
      S.won = false;
      wall(k, ctx, w, h);
      // שמש מאחורי החלון
      const cxp = S.bx + P.W * S.c / 2, cyp = S.by + P.H * S.c / 2;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let q = 0; q < 12; q++) { const a = q * 0.524; ctx.fillStyle = 'rgba(255,230,160,.07)'; ctx.beginPath(); ctx.moveTo(cxp, cyp); ctx.arc(cxp, cyp, 900, a, a + 0.2); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      S.won = false;
      drawWindow(k, ctx, S);
      for (const o of S.pc) {
        ctx.save(); if (!o.at) { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 10; }
        drawPiece(k, ctx, o, o.ax, o.ay, o.as, o.at ? 0.6 : 0.3, 30);
        ctx.restore();
      }
    },
    dev: { build, levelPuzzle, orient, LEVELS },
  });
})();
