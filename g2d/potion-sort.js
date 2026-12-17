// ============================================================
//  מעבדת השיקויים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  הקוסם ערבב את השיקויים! שופכים שכבות צבעוניות בין צנצנות עד שבכל צנצנת צבע אחד.
//  מותר לשפוך רק על אותו צבע או לצנצנת ריקה. 36 שלבים (3 עד 11 צבעים), ביטול צעד,
//  רמז וצנצנת עזר. כל שלב נוצר מזרע קבוע ונבדק בפותר (חיפוש לעומק), ולכן תמיד פתיר.
// ============================================================
(function () {
  'use strict';
  const LEVELS = 36, CAP = 4;
  const COLORS = ['#ff4d5e', '#ffb02e', '#ffe14d', '#3fd36a', '#4fc3ff', '#3b5bff', '#a35df0', '#ff7ad9', '#a0643a', '#c6f24a', '#9aa4b8'];
  const NCOL = lv => Math.min(11, 3 + Math.floor((lv - 1) / 4));
  const portrait = () => typeof innerWidth === 'number' && innerHeight > innerWidth * 1.05;
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // =================== חוקים ופותר ===================
  const top = f => f[f.length - 1];
  function runLen(f) { const c = top(f); let k = 0; for (let i = f.length - 1; i >= 0 && f[i] === c; i--) k++; return k; }
  const uniform = f => f.every(c => c === f[0]);
  const done = f => f.length === 0 || (f.length === CAP && uniform(f));
  const isWin = st => st.every(done);
  function canPour(st, a, b) {
    if (a === b) return 0;
    const A = st[a], B = st[b];
    if (!A.length || B.length >= CAP) return 0;
    if (B.length && top(B) !== top(A)) return 0;
    return Math.min(runLen(A), CAP - B.length);
  }
  function pour(st, a, b, n) { for (let i = 0; i < n; i++) st[b].push(st[a].pop()); }
  const keyOf = st => st.map(f => f.join(',')).sort().join('|');
  function listMoves(st) {
    const out = [];
    let emptySeen = false;
    for (let a = 0; a < st.length; a++) {
      const A = st[a];
      if (!A.length || (A.length === CAP && uniform(A))) continue;
      for (let b = 0; b < st.length; b++) {
        const n = canPour(st, a, b);
        if (!n) continue;
        const B = st[b];
        let sc;
        if (!B.length) {
          if (uniform(A)) continue;          // לשפוך צנצנת של צבע אחד לריקה — סתם
          sc = 1;
        } else {
          sc = 5 + (B.length + n === CAP && uniform(B) ? 4 : 0) + (n === runLen(A) ? 2 : 0) + (A.length === n ? 1 : 0);
        }
        out.push({ a, b, n, sc, empty: !B.length });
      }
    }
    // רק צנצנת ריקה אחת נחשבת (כולן זהות)
    const res = [];
    for (const m of out.sort((x, y) => y.sc - x.sc)) {
      if (m.empty) { if (emptySeen && res.some(r => r.empty && r.a === m.a)) continue; emptySeen = true; }
      res.push(m);
    }
    return res;
  }
  function solve(st0, limit) {
    const st = st0.map(f => f.slice()), seen = new Set(), path = [];
    let nodes = 0;
    const rec = () => {
      if (isWin(st)) return true;
      if (++nodes > limit) return false;
      const k = keyOf(st);
      if (seen.has(k)) return false;
      seen.add(k);
      for (const m of listMoves(st)) {
        pour(st, m.a, m.b, m.n); path.push([m.a, m.b]);
        if (rec()) return true;
        path.pop(); pour(st, m.b, m.a, m.n);
        if (nodes > limit) return false;
      }
      return false;
    };
    return rec() ? path : null;
  }

  function build(nc, seed, empties) {
    empties = empties || 2;
    for (let a = 0; a < 80; a++) {
      const R = rng(seed * 53 + a * 977 + 3), units = [];
      for (let c = 0; c < nc; c++) for (let k = 0; k < CAP; k++) units.push(c);
      for (let i = units.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = units[i]; units[i] = units[j]; units[j] = t; }
      const st = [];
      for (let f = 0; f < nc; f++) st.push(units.slice(f * CAP, f * CAP + CAP));
      for (let e = 0; e < empties; e++) st.push([]);
      let same = 0;
      for (const f of st) for (let i = 1; i < f.length; i++) if (f[i] === f[i - 1]) same++;
      if (same > Math.max(1, nc / 3)) continue;
      if (st.some(f => f.length === CAP && uniform(f))) continue;
      const sol = solve(st, 60000);
      if (!sol) continue;
      return { nc, st, par: sol.length };
    }
    return null;
  }
  const EMPTIES = lv => (lv % 4 === 0 && lv >= 12 ? 1 : 2);   // כל שלב רביעי מהשלב ה-12: רק צנצנת ריקה אחת
  const levelPuzzle = lv => build(NCOL(lv), 4100 + lv * 389, EMPTIES(lv)) || build(NCOL(lv), 4100 + lv * 389, 2);

  // =================== מצב ===================
  function makeState(g, P, demo) {
    const S = {
      P, st: P.st.map(f => f.slice()), hist: [], moves: 0, hints: 0, extra: false,
      sel: -1, cur: 0, kbd: false, hover: -1, hoverBtn: null, press: null, pressT: 0,
      anim: null, lift: [], shake: [], corked: [], hintA: -1, hintB: -1, hintT: 0,
      won: false, winT: 0, t: 0, botT: 0, plan: null, planKey: '', intro: demo ? 99 : 0,
    };
    resetFx(S);
    S.st.forEach((f, i) => { S.corked[i] = f.length === CAP && uniform(f) ? 1 : 0; });
    layout(g, S);
    return S;
  }
  function resetFx(S) {
    while (S.lift.length < S.st.length) S.lift.push(0);
    while (S.shake.length < S.st.length) S.shake.push(0);
    while (S.corked.length < S.st.length) S.corked.push(0);
  }
  function layout(g, S) {
    const W = g.W, H = g.H, F = S.st.length, land = W >= H;
    const areaW = land ? W - 170 : W - 30, areaX = land ? 15 : 15;
    const rows = F <= (land ? 7 : 5) ? 1 : F <= (land ? 14 : 10) ? 2 : 3;
    const per = Math.ceil(F / rows);
    const sp = Math.min(104, areaW / per);
    const areaH = land ? H - 60 : H - 250;
    const fw = Math.min(62, sp * 0.66, (areaH / rows - 50) / (CAP * 0.82 + 0.9));
    const uh = fw * 0.82, fh = CAP * uh + fw * 0.9;
    S.fw = fw; S.uh = uh; S.fh = fh;
    const rowH = fh + 70, totalH = rows * rowH;
    const top0 = (land ? (H - totalH) / 2 : 30 + (areaH - totalH) / 2) + 50;
    S.pos = [];
    for (let i = 0; i < F; i++) {
      const r = Math.floor(i / per), inRow = r === rows - 1 ? F - per * (rows - 1) : per, k = i - r * per;
      const x = areaX + areaW / 2 + (k - (inRow - 1) / 2) * sp;
      S.pos.push({ x, y: top0 + r * rowH });     // y = פי הצנצנת
    }
    S.shelves = [];
    for (let r = 0; r < rows; r++) S.shelves.push(top0 + r * rowH + fh + 4);
    if (land) {
      const sx = W - 80;
      S.btns = [
        { id: 'undo', x: sx - 38, y: H / 2 - 190, w: 76, h: 76, key: 'Z' },
        { id: 'hint', x: sx - 38, y: H / 2 - 96, w: 76, h: 76, key: 'H' },
        { id: 'extra', x: sx - 38, y: H / 2 - 2, w: 76, h: 76, key: 'E' },
        { id: 'restart', x: sx - 38, y: H / 2 + 92, w: 76, h: 76, key: 'R' },
      ];
    } else {
      const y = H - 130;
      S.btns = ['undo', 'hint', 'extra', 'restart'].map((id, i) => ({ id, x: W / 2 - 190 + i * 96, y, w: 76, h: 76, key: 'ZHER'[i] }));
    }
  }
  const flaskAt = (S, x, y) => {
    for (let i = 0; i < S.st.length; i++) { const p = S.pos[i]; if (x >= p.x - S.fw * 0.75 && x <= p.x + S.fw * 0.75 && y >= p.y - 30 && y <= p.y + S.fh + 20) return i; }
    return -1;
  };
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;

  // =================== פעולות ===================
  function tapFlask(g, i) {
    const S = g.s;
    if (S.won || i < 0 || (S.anim && S.anim.t < 26)) return;
    if (S.sel < 0) {
      if (!S.st[i].length || S.corked[i]) { S.shake[i] = 1; g.sfx('error'); return; }
      S.sel = i; g.tone({ f: 620, f2: 820, dur: 0.07, type: 'sine', vol: 0.12 });
      return;
    }
    if (S.sel === i) { S.sel = -1; g.tone({ f: 600, f2: 420, dur: 0.06, type: 'sine', vol: 0.1 }); return; }
    const a = S.sel, n = canPour(S.st, a, i);
    if (!n) {
      S.shake[i] = 1; g.sfx('error');
      if (S.st[i].length && !S.corked[i]) S.sel = i; else S.sel = -1;
      return;
    }
    S.sel = -1;
    doPour(g, a, i, n);
  }
  function doPour(g, a, b, n) {
    const S = g.s, col = top(S.st[a]);
    pour(S.st, a, b, n);
    S.hist.push([a, b, n]);
    S.moves++;
    S.hintA = S.hintB = -1; S.hintT = 0;
    S.anim = { a, b, n, col, t: 0 };
    g.noise({ filter: 'bandpass', f: 900, f2: 1800, dur: 0.35, vol: 0.08, q: 1.2, delay: 0.15 });
    for (let k = 0; k < n; k++) g.tone({ f: 380 + (S.st[b].length - n + k) * 90, dur: 0.08, type: 'sine', vol: 0.1, delay: 0.17 + k * 0.07 });
    hud(g);
  }
  function undo(g) {
    const S = g.s;
    if (S.won || !S.hist.length || (S.anim && S.anim.t < 26)) { g.sfx('error'); return; }
    const [a, b, n] = S.hist.pop();
    pour(S.st, b, a, n);
    S.moves = Math.max(0, S.moves - 1);
    S.sel = -1; S.anim = null;
    S.st.forEach((f, i) => { if (!(f.length === CAP && uniform(f))) S.corked[i] = 0; });
    g.sfx('whoosh');
    hud(g);
  }
  function addExtra(g) {
    const S = g.s;
    if (S.won || S.extra) { g.sfx('error'); return; }
    S.extra = true;
    S.st.push([]);
    resetFx(S);
    layout(g, S);
    S.lift[S.st.length - 1] = -1;
    g.sfx('power');
    const p = S.pos[S.st.length - 1];
    g.burst(p.x, p.y + S.fh / 2, { n: 20, color: ['#c8a2ff', '#ffffff', '#7fe0ff'], speed: 3, life: 34, gravity: 0 });
    hud(g);
  }
  function hint(g) {
    const S = g.s;
    if (S.won || (S.anim && S.anim.t < 26)) return;
    const sol = solve(S.st, 40000);
    if (!sol || !sol.length) { g.msg(g.t('stuck'), 1800, '#ffb3c1'); g.sfx('error'); return; }
    const [a, b] = sol[0];
    if (S.hintA !== a || S.hintB !== b) { S.hints++; S.moves += 2; }
    S.hintA = a; S.hintB = b; S.hintT = 220; S.sel = -1;
    g.sfx('power');
    hud(g);
  }
  function checkAfterPour(g) {
    const S = g.s;
    S.st.forEach((f, i) => {
      if (!S.corked[i] && f.length === CAP && uniform(f)) {
        S.corked[i] = 1;
        const p = S.pos[i];
        g.burst(p.x, p.y - 6, { n: 18, color: [COLORS[f[0]], '#ffffff', '#fff3a0'], speed: 3.4, life: 36, gravity: 0.05 });
        g.sfx('pop'); g.sfx('coin');
      }
    });
    if (isWin(S.st)) win(g);
    else if (!S.won && !hasMove(S.st)) g.msg(g.t('stuck'), 2200, '#ffb3c1');
  }
  const hasMove = st => { for (let a = 0; a < st.length; a++) for (let b = 0; b < st.length; b++) if (canPour(st, a, b) && !(uniform(st[a]) && !st[b].length)) return true; return false; };
  function win(g) {
    const S = g.s, par = S.P.par;
    S.won = true; S.winT = 0; S.sel = -1;
    let stars = S.moves <= par ? 3 : S.moves <= Math.ceil(par * 1.5) + 2 ? 2 : 1;
    if (S.extra) stars = Math.min(stars, 2);
    if (!g.demo) {
      for (const p of S.pos) g.burst(p.x, p.y, { n: 10, color: ['#fff3a0', '#c8a2ff', '#7fe0ff', '#ffffff'], speed: 3, life: 50, gravity: -0.02, size: 4 });
      g.completeLevel(stars, { text: g.t('result', { n: S.moves, p: par }), delay: 1100 });
    }
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); }
    else if (b.id === 'undo') undo(g);
    else if (b.id === 'hint') hint(g);
    else if (b.id === 'extra') addExtra(g);
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('moves'), S.moves], [g.t('goal'), S.P.par]]);
  }

  function stepWorld(g, S) {
    S.t++;
    if (S.intro < 99) S.intro++;
    for (let i = 0; i < S.st.length; i++) {
      const want = S.sel === i ? 1 : 0;
      S.lift[i] += (want - S.lift[i]) * 0.3;
      if (S.shake[i] > 0) S.shake[i] = Math.max(0, S.shake[i] - 0.05);
    }
    if (S.anim) {
      S.anim.t++;
      if (S.anim.t === 24) checkAfterPour(g);
      if (S.anim.t >= 36) S.anim = null;
    }
    if (S.hintT > 0 && --S.hintT === 0) S.hintA = S.hintB = -1;
    if (S.won) S.winT++;
  }
  function botStep(g) {
    const S = g.s;
    if (S.won || (S.anim && S.anim.t < 26) || ++S.botT < 6) return;
    S.botT = 0;
    const k = keyOf(S.st) + '#' + S.st.length;
    if (!S.plan || S.planKey !== k || !S.plan.length) {
      S.plan = solve(S.st, 40000);
      if (!S.plan) { press(g, S.btns[3]); return; }
      S.planKey = k;
    }
    const [a, b] = S.plan[0];
    if (S.sel !== a) { if (S.sel >= 0) tapFlask(g, S.sel); else tapFlask(g, a); return; }
    S.plan.shift();
    tapFlask(g, b);
    S.planKey = keyOf(S.st) + '#' + S.st.length;
  }

  // =================== ציור ===================
  function drawRoom(g, ctx, W, H, S, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#2a1846'); gr.addColorStop(1, '#170d2b');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 2;
    for (let y = 0, r = 0; y < H; y += 36, r++) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      for (let x = (r % 2) * 40; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 36); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(255,255,255,.03)';
    for (let y = 0, r = 0; y < H; y += 36, r++) for (let x = (r % 2) * 40; x < W; x += 80) ctx.fillRect(x + 3, y + 3, 74, 6);
    // אור מנורה
    const lg = ctx.createRadialGradient(W * 0.45, 0, 20, W * 0.45, H * 0.3, H * 0.9);
    lg.addColorStop(0, 'rgba(255,200,120,.22)'); lg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
    // כוכבים קסומים מרחפים
    for (let i = 0; i < 14; i++) {
      const x = (i * 157 + t * 0.3 * (i % 3 + 1)) % W, y = H - ((i * 83 + t * 0.4) % H);
      ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 0.05 + i);
      ctx.fillStyle = i % 2 ? '#c8a2ff' : '#fff3a0'; g.circle(ctx, x, y, 1.5 + (i % 3)); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (S) for (const y of S.shelves) {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(10, y + 14, W - (W >= H ? 180 : 20), 10);
      const sg = ctx.createLinearGradient(0, y, 0, y + 16);
      sg.addColorStop(0, '#a06a3a'); sg.addColorStop(1, '#6b4220');
      ctx.fillStyle = sg; g.rr(ctx, 10, y, W - (W >= H ? 180 : 20), 16, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(14, y + 2, W - (W >= H ? 188 : 28), 2);
    }
  }
  function flaskPath(ctx, fw, fh) {
    const r = fw / 2, lip = fw * 0.12;
    ctx.beginPath();
    ctx.moveTo(-r - lip, 0); ctx.lineTo(r + lip, 0); ctx.lineTo(r + lip, fw * 0.12); ctx.lineTo(r, fw * 0.16);
    ctx.lineTo(r, fh - r); ctx.arc(0, fh - r, r, 0, Math.PI); ctx.lineTo(-r, fw * 0.16); ctx.lineTo(-r - lip, fw * 0.12); ctx.closePath();
  }
  function drawSymbol(ctx, c, x, y, s) {
    ctx.fillStyle = 'rgba(255,255,255,.42)';
    ctx.beginPath();
    const k = c % 6;
    if (k === 0) ctx.arc(x, y, s, 0, Math.PI * 2);
    else if (k === 1) { ctx.moveTo(x, y - s * 1.1); ctx.lineTo(x + s, y + s * 0.8); ctx.lineTo(x - s, y + s * 0.8); }
    else if (k === 2) ctx.rect(x - s * 0.85, y - s * 0.85, s * 1.7, s * 1.7);
    else if (k === 3) { ctx.moveTo(x, y - s * 1.2); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s * 1.2); ctx.lineTo(x - s, y); }
    else if (k === 4) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.5 : s * 1.2; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } }
    else { ctx.arc(x, y, s, 0.6, Math.PI * 2 - 0.6); ctx.lineTo(x, y); }
    ctx.closePath(); ctx.fill();
  }
  // צנצנת במרכז הפה (0,0) כלפי מטה. layers = מערך צבעים, extraTop = כמה יחידות להוסיף/להחסיר בציור (לאנימציה)
  function drawFlask(g, ctx, S, layers, o) {
    const fw = S.fw, fh = S.fh, uh = S.uh, t = S.t;
    o = o || {};
    // צל
    if (!o.noShadow) ctx.fillStyle = 'rgba(0,0,0,.25)'; else ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.beginPath(); ctx.ellipse(0, fh + 4, fw * 0.55, fw * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    // תוכן
    ctx.save();
    flaskPath(ctx, fw - 6, fh - 3); ctx.translate(0, 0); ctx.clip();
    ctx.fillStyle = 'rgba(30,20,60,.45)'; ctx.fillRect(-fw, 0, fw * 2, fh);
    let y = fh - 3;
    const list = layers.map(c => ({ c, h: uh }));
    if (o.grow) list.push({ c: o.grow.c, h: uh * o.grow.n * o.grow.p });
    if (o.shrink) { for (let k = 0; k < o.shrink.n; k++) list.push({ c: o.shrink.c, h: uh * (1 - o.shrink.p) }); }
    for (let i = 0; i < list.length; i++) {
      const L = list[i];
      if (L.h <= 0.1) continue;
      const lg = ctx.createLinearGradient(-fw / 2, 0, fw / 2, 0);
      const base = COLORS[L.c];
      lg.addColorStop(0, g.shade(base, -0.25)); lg.addColorStop(0.35, base); lg.addColorStop(0.7, g.shade(base, 0.25)); lg.addColorStop(1, g.shade(base, -0.2));
      ctx.fillStyle = lg; ctx.fillRect(-fw, y - L.h, fw * 2, L.h + 0.6);
      if (L.h > uh * 0.6 && !o.noSym) drawSymbol(ctx, L.c, 0, y - L.h / 2, fw * 0.12);
      y -= L.h;
    }
    const vis = list.filter(L => L.h > 0.1);
    if (vis.length) {
      const c = vis[vis.length - 1].c;
      ctx.fillStyle = g.shade(COLORS[c], 0.4); ctx.beginPath(); ctx.ellipse(0, y, fw * 0.5, fw * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      // בועות
      for (let k = 0; k < 3; k++) {
        const ph = ((t * 0.6 + k * 37 + (o.seed || 0) * 13) % 60) / 60, bx = Math.sin(k * 2.3 + (o.seed || 0)) * fw * 0.25, by = fh - 6 - ph * (fh - 6 - y);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.35 * (1 - ph)).toFixed(3) + ')'; g.circle(ctx, bx, by, 1.6 + k * 0.6); ctx.fill();
      }
    }
    ctx.restore();
    // זכוכית
    flaskPath(ctx, fw, fh);
    ctx.fillStyle = 'rgba(200,230,255,.08)'; ctx.fill();
    ctx.strokeStyle = o.hl ? o.hl : 'rgba(220,240,255,.75)'; ctx.lineWidth = o.hl ? 4 : 2.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    g.rr(ctx, -fw * 0.36, fw * 0.3, fw * 0.1, fh * 0.6, fw * 0.05); ctx.fill();
    if (o.cork) {
      const k = Math.min(1, o.cork);
      ctx.save(); ctx.translate(0, -fw * 0.25 * (1 - k)); ctx.globalAlpha = k;
      g.rr(ctx, -fw * 0.42, -fw * 0.3, fw * 0.84, fw * 0.38, fw * 0.1);
      const cg = ctx.createLinearGradient(0, -fw * 0.3, 0, fw * 0.08); cg.addColorStop(0, '#d9a066'); cg.addColorStop(1, '#8a5a2b');
      ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = '#5a3416'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      const sp = (t * 0.08) % (Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(sp * 3);
      drawSymbol(ctx, 4, fw * 0.36, fh * 0.35, fw * 0.08);
      ctx.globalAlpha = 1;
    }
  }
  function drawFlasks(g, ctx, S) {
    const A = S.anim;
    for (let i = 0; i < S.st.length; i++) {
      if (A && i === A.a) continue;
      const p = S.pos[i];
      let sc = 1;
      if (S.intro < 99) { const u = Math.max(0, Math.min(1, (S.intro - i * 3) / 16)); sc = u <= 0 ? 0 : g.ease.back(u); }
      if (sc < 0.01) continue;
      ctx.save();
      const sh = S.shake[i] > 0 ? Math.sin(S.shake[i] * 30) * 6 * S.shake[i] : 0;
      ctx.translate(p.x + sh, p.y - S.lift[i] * 26);
      ctx.translate(0, S.fh); ctx.scale(sc, sc); ctx.translate(0, -S.fh);
      const o = { seed: i, cork: S.corked[i] ? 1 : 0 };
      if (A && i === A.b) {
        const pp = Math.max(0, Math.min(1, (A.t - 12) / 12));
        o.grow = { c: A.col, n: A.n, p: pp };
        o.layersOverride = S.st[i].slice(0, S.st[i].length - A.n);
        if (A.t < 24) o.cork = 0;
      }
      const hiA = S.hintA === i || S.hintB === i ? 0.5 + 0.5 * Math.sin(S.t * 0.25) : 0;
      if (hiA) o.hl = 'rgba(255,230,90,' + (0.5 + hiA * 0.5).toFixed(3) + ')';
      else if (S.sel === i) o.hl = '#ffffff';
      drawFlask(g, ctx, S, o.layersOverride || S.st[i], o);
      if (hiA && S.hintA === i) { g.text(ctx, '1', 0, -46, { size: 26, color: '#ffe066', stroke: 'rgba(0,0,0,.5)', strokeW: 5, dir: 'ltr' }); }
      if (hiA && S.hintB === i) { g.text(ctx, '2', 0, -46, { size: 26, color: '#ffe066', stroke: 'rgba(0,0,0,.5)', strokeW: 5, dir: 'ltr' }); }
      ctx.restore();
    }
    if (A) {
      // הצנצנת שמשפכת: עולה, נוטה מעל היעד, שופכת וחוזרת
      const pa = S.pos[A.a], pb = S.pos[A.b], t = A.t;
      const goIn = Math.min(1, t / 10), goOut = t > 24 ? Math.min(1, (t - 24) / 12) : 0, m = g.ease.inOut(goIn) * (1 - g.ease.inOut(goOut));
      const side = pb.x >= pa.x ? -1 : 1;
      const tx = pb.x + side * S.fw * 0.45, ty = pb.y - S.fw * 1.05;
      const x = pa.x + (tx - pa.x) * m, y = (pa.y - 26) + (ty - (pa.y - 26)) * m, ang = -side * 1.95 * m;
      const pp = Math.max(0, Math.min(1, (t - 12) / 12));
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      drawFlask(g, ctx, S, S.st[A.a], { seed: A.a, shrink: { c: A.col, n: A.n, p: pp }, noShadow: true });
      ctx.restore();
      if (t >= 10 && t < 26) {
        const ey = pb.y + S.fh - (S.st[A.b].length - A.n) * S.uh - A.n * S.uh * pp;
        ctx.strokeStyle = COLORS[A.col]; ctx.lineWidth = Math.max(4, S.fw * 0.16); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.quadraticCurveTo(pb.x, y + 6, pb.x, Math.max(y + 12, ey)); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
  }
  function drawIcon(g, ctx, id, x, y, s, col, dim) {
    ctx.save(); ctx.translate(x, y);
    if (dim) ctx.globalAlpha = 0.35;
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
    } else if (id === 'extra') {
      ctx.lineWidth = s * 0.08;
      ctx.beginPath(); ctx.moveTo(-s * 0.16, -s * 0.38); ctx.lineTo(-s * 0.16, s * 0.2); ctx.arc(0, s * 0.2, s * 0.16, Math.PI, 0, true); ctx.lineTo(s * 0.16, -s * 0.38); ctx.stroke();
      ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.moveTo(s * 0.34, -s * 0.2); ctx.lineTo(s * 0.34, s * 0.08); ctx.moveTo(s * 0.2, -s * 0.06); ctx.lineTo(s * 0.48, -s * 0.06); ctx.stroke();
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
    g.rr(ctx, b.x, b.y + 6, b.w, b.h, 20); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 20);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#9d74e8' : '#8559d6'); gr.addColorStop(1, hot ? '#6340b0' : '#55349c');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#c8a2ff'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.w * 0.62, '#fff3c4', b.id === 'extra' && S.extra);
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, weight: 800, color: '#e5d6ff' });
  }

  const T = {
    he: { title: 'מעבדת השיקויים', help: ['הקוסם ערבב את השיקויים! בחר צנצנת ואז צנצנת אחרת כדי לשפוך', 'מותר לשפוך רק על אותו צבע או לצנצנת ריקה', 'סדר כך שבכל צנצנת יהיה צבע אחד. מקלדת: חצים ורווח, Z ביטול, H רמז, E צנצנת עזר'], helpTouch: ['הקוסם ערבב את השיקויים! גע בצנצנת ואז בצנצנת אחרת כדי לשפוך', 'מותר לשפוך רק על אותו צבע או לצנצנת ריקה', 'סדר כך שבכל צנצנת יהיה צבע אחד. יש ביטול, רמז וצנצנת עזר'], goal: 'יעד', stuck: 'אין עוד מהלכים — בטל צעד או התחל מחדש', result: 'שפיכות: {n} · יעד ל-3 כוכבים: {p}' },
    en: { title: 'Potion Lab', help: ['The wizard mixed up the potions! Pick a flask, then another to pour', 'You may pour only onto the same colour or into an empty flask', 'Make every flask hold one colour. Keys: arrows and Space, Z undo, H hint, E extra flask'], helpTouch: ['The wizard mixed up the potions! Tap a flask, then another to pour', 'You may pour only onto the same colour or into an empty flask', 'Make every flask hold one colour. Undo, hint and an extra flask can help'], goal: 'Target', stuck: 'No moves left — undo or restart', result: 'Pours: {n} · 3-star target: {p}' },
    ar: { title: 'مختبر الجرعات', help: ['خلط الساحر الجرعات! اختر قارورة ثم أخرى لتسكب', 'يمكنك السكب فقط على اللون نفسه أو في قارورة فارغة', 'اجعل في كل قارورة لوناً واحداً. المفاتيح: الأسهم والمسافة، Z تراجع، H تلميح، E قارورة إضافية'], helpTouch: ['خلط الساحر الجرعات! المس قارورة ثم أخرى لتسكب', 'يمكنك السكب فقط على اللون نفسه أو في قارورة فارغة', 'اجعل في كل قارورة لوناً واحداً. هناك تراجع وتلميح وقارورة إضافية'], goal: 'الهدف', stuck: 'لا توجد حركات — تراجع أو ابدأ من جديد', result: 'السكبات: {n} · هدف 3 نجوم: {p}' },
    es: { title: 'Laboratorio de pociones', help: ['¡El mago mezcló las pociones! Elige un frasco y luego otro para verter', 'Solo puedes verter sobre el mismo color o en un frasco vacío', 'Deja un solo color en cada frasco. Teclas: flechas y Espacio, Z deshacer, H pista, E frasco extra'], helpTouch: ['¡El mago mezcló las pociones! Toca un frasco y luego otro para verter', 'Solo puedes verter sobre el mismo color o en un frasco vacío', 'Deja un solo color en cada frasco. Hay deshacer, pista y frasco extra'], goal: 'Meta', stuck: 'No quedan movimientos: deshaz o reinicia', result: 'Vertidos: {n} · Meta de 3 estrellas: {p}' },
    fr: { title: 'Labo des potions', help: ['Le magicien a mélangé les potions ! Choisis un flacon puis un autre pour verser', 'On ne verse que sur la même couleur ou dans un flacon vide', 'Une seule couleur par flacon. Clavier : flèches et Espace, Z annuler, H indice, E flacon bonus'], helpTouch: ['Le magicien a mélangé les potions ! Touche un flacon puis un autre pour verser', 'On ne verse que sur la même couleur ou dans un flacon vide', 'Une seule couleur par flacon. Annuler, indice et flacon bonus peuvent aider'], goal: 'Objectif', stuck: 'Plus de coups : annule ou recommence', result: 'Versements : {n} · Objectif 3 étoiles : {p}' },
    pt: { title: 'Laboratório de poções', help: ['O mago misturou as poções! Escolha um frasco e depois outro para despejar', 'Só pode despejar sobre a mesma cor ou num frasco vazio', 'Deixe uma cor só em cada frasco. Teclas: setas e Espaço, Z desfazer, H dica, E frasco extra'], helpTouch: ['O mago misturou as poções! Toque num frasco e depois noutro para despejar', 'Só pode despejar sobre a mesma cor ou num frasco vazio', 'Deixe uma cor só em cada frasco. Há desfazer, dica e frasco extra'], goal: 'Meta', stuck: 'Sem jogadas: desfaça ou recomece', result: 'Despejos: {n} · Meta de 3 estrelas: {p}' },
    ru: { title: 'Лаборатория зелий', help: ['Волшебник перепутал зелья! Выбери колбу, потом другую, чтобы перелить', 'Лить можно только на тот же цвет или в пустую колбу', 'Сделай так, чтобы в каждой колбе был один цвет. Клавиши: стрелки и пробел, Z отмена, H подсказка, E запасная колба'], helpTouch: ['Волшебник перепутал зелья! Коснись колбы, потом другой, чтобы перелить', 'Лить можно только на тот же цвет или в пустую колбу', 'Сделай так, чтобы в каждой колбе был один цвет. Есть отмена, подсказка и запасная колба'], goal: 'Цель', stuck: 'Ходов нет — отмени ход или начни заново', result: 'Переливаний: {n} · Цель на 3 звезды: {p}' },
    de: { title: 'Zaubertrank-Labor', help: ['Der Zauberer hat die Tränke vermischt! Wähle eine Flasche, dann eine andere zum Gießen', 'Gießen geht nur auf dieselbe Farbe oder in eine leere Flasche', 'Jede Flasche soll nur eine Farbe haben. Tasten: Pfeile und Leertaste, Z zurück, H Tipp, E Extraflasche'], helpTouch: ['Der Zauberer hat die Tränke vermischt! Tippe eine Flasche, dann eine andere zum Gießen', 'Gießen geht nur auf dieselbe Farbe oder in eine leere Flasche', 'Jede Flasche soll nur eine Farbe haben. Zurück, Tipp und Extraflasche helfen'], goal: 'Ziel', stuck: 'Keine Züge mehr — zurück oder neu starten', result: 'Güsse: {n} · Ziel für 3 Sterne: {p}' },
  };

  let demoP = null;
  GK.register('potion-sort', {
    get w() { return portrait() ? 600 : 800; },
    get h() { return portrait() ? 860 : 600; },
    bg: '#1d1133', accent: '#c8a2ff',
    levels: LEVELS,
    text: T,

    init(g) {
      if (g.demo) {
        if (!demoP) demoP = build(5, 11);
        g.s = makeState(g, demoP, true);
        g.s.plan = solve(g.s.st, 40000);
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
      // בתפריט: השיקויים מסתדרים לבד ברקע
      if (g.state === 'menu' && !S.anim && S.t % 50 === 0) {
        if (S.plan && S.plan.length) { const [a, b] = S.plan.shift(); const n = canPour(S.st, a, b); if (n) doPour(g, a, b, n); }
        else if (isWin(S.st)) { g.s = makeState(g, demoP, true); g.s.plan = solve(g.s.st, 40000); g.s.t = 1; }
      }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won) return;
      const F = S.st.length;
      if (c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowRight' || c === 'KeyD') {
        if (!S.kbd) { S.kbd = true; return; }
        const d = (c === 'ArrowRight' || c === 'KeyD') ? 1 : -1;
        S.cur = (S.cur + d + F) % F; g.sfx('tick'); return;
      }
      if (c === 'ArrowUp' || c === 'KeyW' || c === 'ArrowDown' || c === 'KeyS') {
        if (!S.kbd) { S.kbd = true; return; }
        // קפיצה לצנצנת הקרובה בשורה אחרת
        const p = S.pos[S.cur], up = c === 'ArrowUp' || c === 'KeyW';
        let best = -1, bd = 1e9;
        S.pos.forEach((q, i) => { const dy = q.y - p.y; if ((up ? dy < -5 : dy > 5)) { const d = Math.abs(dy) * 2 + Math.abs(q.x - p.x); if (d < bd) { bd = d; best = i; } } });
        if (best >= 0) { S.cur = best; g.sfx('tick'); }
        return;
      }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { if (!S.kbd) { S.kbd = true; return; } tapFlask(g, S.cur); }
      else if (/^Digit[1-9]$/.test(c)) { const i = +c.slice(5) - 1; if (i < F) { S.cur = i; tapFlask(g, i); } }
      else if (c === 'KeyZ' || c === 'Backspace' || c === 'KeyU') press(g, S.btns[0]);
      else if (c === 'KeyH') press(g, S.btns[1]);
      else if (c === 'KeyE') press(g, S.btns[2]);
      else if (c === 'KeyR') press(g, S.btns[3]);
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        S.hover = p.kind === 'touch' ? -1 : flaskAt(S, p.x, p.y);
        const b = btnAt(S, p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (p.kind === 'mouse') S.kbd = false;
        return;
      }
      if (type !== 'down') return;
      const b = btnAt(S, p.x, p.y);
      if (b) { press(g, b); return; }
      const i = flaskAt(S, p.x, p.y);
      if (i >= 0) { S.cur = i; tapFlask(g, i); }
      else if (S.sel >= 0) S.sel = -1;
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawRoom(g, ctx, g.W, g.H, S, S.t);
      drawFlasks(g, ctx, S);
      if (g.state === 'play' && !S.won) {
        const hv = S.kbd ? S.cur : S.hover;
        if (hv >= 0 && hv < S.pos.length && (!S.anim || hv !== S.anim.a)) {
          const p = S.pos[hv];
          ctx.save();
          g.rr(ctx, p.x - S.fw * 0.8, p.y - 34 - S.lift[hv] * 26, S.fw * 1.6, S.fh + 46, 14);
          if (S.kbd) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(S.t * 0.15); ctx.setLineDash([8, 6]); ctx.stroke(); }
          else { ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill(); }
          ctx.restore();
        }
      }
      if (!g.demo) for (const b of S.btns) drawButton(g, ctx, S, b);
    },

    cover(ctx, w, h, k) {
      const S = { fw: 64, uh: 52, fh: 4 * 52 + 58, t: 40, shelves: [470], st: [], pos: [] };
      drawRoom(k, ctx, w, h, null, 40);
      // מדף
      const sg = ctx.createLinearGradient(0, 470, 0, 490); sg.addColorStop(0, '#a06a3a'); sg.addColorStop(1, '#6b4220');
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(60, 486, 840, 12);
      ctx.fillStyle = sg; k.rr(ctx, 60, 470, 840, 20, 5); ctx.fill();
      const sets = [[0, 3, 0, 5], [4, 4, 4, 4], [5, 1, 6, 1], [2, 2, 2, 2], [6, 0, 5, 3], [1, 6], [7, 7, 7, 7]];
      sets.forEach((L, i) => {
        ctx.save(); ctx.translate(150 + i * 115, 470 - S.fh); drawFlask(k, ctx, S, i === 5 ? [6, 6] : L, { seed: i, cork: (i === 1 || i === 3 || i === 6) ? 1 : 0 }); ctx.restore();
      });
      // צנצנת שופכת מעל הצנצנת השישית
      const tx = 150 + 5 * 115, mx = tx - 30, my = 470 - S.fh - 66;
      ctx.save(); ctx.translate(mx, my); ctx.rotate(1.95); drawFlask(k, ctx, S, [1, 6], { seed: 5, noShadow: true }); ctx.restore();
      ctx.strokeStyle = COLORS[6]; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(mx, my + 2); ctx.quadraticCurveTo(tx, my + 6, tx, 470 - 2 * 52 - 8); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.stroke();
      for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? '#fff3a0' : '#c8a2ff'; k.circle(ctx, 80 + (i * 211) % 800, 40 + (i * 67) % 150, 2 + (i % 3)); ctx.fill(); }
    },

    dev: { solve, build, levelPuzzle, LEVELS, NCOL, isWin, canPour },
  });
})();
