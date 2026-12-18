// ============================================================
//  סדנת הגלגלים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מניחים גלגלי שיניים על יתדות כדי שהמנוע יסובב את המכונות בכיוון ובמהירות הנכונים.
//  גלגלים נוגעים זה בזה כשהמרחק בין המרכזים שווה לסכום הרדיוסים. כל גלגל הופך את הכיוון,
//  וגלגל קטן מסתובב מהר יותר מגלגל גדול. 30 שלבים שנבנים מזרע קבוע מתוך פתרון אמיתי,
//  ולכן לכל שלב יש פתרון בוודאות.
// ============================================================
(function () {
  'use strict';
  const U = GK.U;
  const LEVELS = 30, TAU = Math.PI * 2, MOD = 3, TOL = 3.2;
  const TEETH = [10, 15, 20, 25];
  const RAD = TEETH.map(t => t * MOD);                 // 30, 45, 60, 75
  const GCOL = [['#4fd1c5', '#1f7f78'], ['#ffb347', '#b8651d'], ['#b58cff', '#6a43b8'], ['#7fdc6a', '#3d8a2f']];
  const BX0 = 18, BX1 = 782, BY0 = 18, BY1 = 498;      // לוח העבודה
  const TRAY_Y = 508, MOTOR_RPM = 60, VIS = 0.35;     // VIS: כמה סיבובים בשנייה רואים במנוע
  const MACH = ['fan', 'carousel', 'flower', 'record'];

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const inBoard = (x, y, r) => x - r - 8 >= BX0 && x + r + 8 <= BX1 && y - r - 8 >= BY0 && y + r + 8 <= BY1;

  // ----- בניית שלב: שרשרת אמיתית של גלגלים מהמנוע אל המכונה, ואז יתדות מטעות -----
  function genLevel(n) {
    for (let att = 0; att < 600; att++) {
      const R = rng(n * 7919 + att * 131 + 5);
      const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
      const sizes = n < 4 ? [0, 1, 2] : n < 11 ? [0, 1, 2] : [0, 1, 2, 3];
      const nMid = n === 1 ? 0 : Math.min(6, 1 + Math.floor((n - 2) / 5));
      const two = n >= 14 && n % 3 !== 2;
      const ms = n < 11 ? ri(1, 2) : ri(1, 3);
      const mx = BX0 + RAD[ms] + 30 + R() * 40, my = BY0 + RAD[ms] + 40 + R() * (BY1 - BY0 - 2 * RAD[ms] - 80);
      const nodes = [{ x: mx, y: my, s: ms, kind: 'motor', par: -1 }];
      const clashFree = (x, y, s, skip) => nodes.every((o, i) => i === skip || Math.hypot(o.x - x, o.y - y) >= RAD[o.s] + RAD[s] + 16);
      const grow = (from, steps, kind, bias) => {
        let prev = from;
        for (let i = 0; i < steps; i++) {
          let ok = false;
          for (let k = 0; k < 60 && !ok; k++) {
            const s = sizes[Math.floor(R() * sizes.length)];
            const a = bias + (R() - 0.5) * (k < 30 ? 2.2 : 5.5);
            const d = RAD[nodes[prev].s] + RAD[s];
            const x = nodes[prev].x + Math.cos(a) * d, y = nodes[prev].y + Math.sin(a) * d;
            if (!inBoard(x, y, RAD[s]) || !clashFree(x, y, s, prev)) continue;
            nodes.push({ x, y, s, kind: i === steps - 1 ? kind : 'peg', par: prev });
            prev = nodes.length - 1; ok = true;
          }
          if (!ok) return -1;
        }
        return prev;
      };
      if (grow(0, nMid + 1, 'target', 0) < 0) continue;
      if (two) {
        const from = ri(0, nodes.length - 2);
        if (grow(from, ri(1, 2), 'target', R() < 0.5 ? -1.3 : 1.3) < 0) continue;
      }
      // מהירות ניצחון לכל מכונה (סיבובים לדקה) וכיוון
      const rpm = [MOTOR_RPM];
      for (let i = 1; i < nodes.length; i++) rpm[i] = -rpm[nodes[i].par] * TEETH[nodes[nodes[i].par].s] / TEETH[nodes[i].s];
      const targets = nodes.map((o, i) => i).filter(i => nodes[i].kind === 'target');
      if (targets.some(i => Math.abs(Math.abs(rpm[i]) - MOTOR_RPM) < 1) && n % 4 !== 1) continue;   // רוב השלבים: מהירות שונה מהמנוע
      // יתדות מטעות: בדרך כלל במרחק "מפתה" מגלגל אמיתי
      const pegs = nodes.map(o => ({ x: o.x, y: o.y, kind: o.kind, sol: o.kind === 'motor' ? o.s : o.s }));
      const nDec = Math.min(7, Math.floor((n + 1) / 3));
      for (let d = 0, tries = 0; d < nDec && tries < 300; tries++) {
        const base = nodes[Math.floor(R() * nodes.length)], s = sizes[Math.floor(R() * sizes.length)];
        const a = R() * TAU, dd = RAD[base.s] + RAD[s] + (R() < 0.6 ? 0 : 20 + R() * 30);
        const x = base.x + Math.cos(a) * dd, y = base.y + Math.sin(a) * dd;
        if (!inBoard(x, y, 30)) continue;
        if (pegs.some(p => Math.hypot(p.x - x, p.y - y) < 58)) continue;
        pegs.push({ x, y, kind: 'peg', sol: -1 }); d++;
      }
      const inv = [0, 0, 0, 0];
      pegs.forEach(p => { if (p.kind !== 'motor' && p.sol >= 0) inv[p.sol]++; });
      const extras = n < 3 ? 0 : 1 + Math.floor(n / 8);
      for (let e = 0; e < extras; e++) inv[sizes[Math.floor(R() * sizes.length)]]++;
      pegs.forEach((p, i) => { if (p.kind === 'target') { p.req = Math.round(rpm[i]); p.mach = MACH[(n + i) % MACH.length]; } });
      const par = pegs.filter(p => p.kind !== 'motor' && p.sol >= 0).length;
      return { n, pegs, inv, par, sizes };
    }
    return null;
  }
  const cache = {};
  const level = n => cache[n] || (cache[n] = genLevel(n));

  // ----- מצב -----
  function makeState(g, L, demo) {
    const pegs = L.pegs.map(p => Object.assign({}, p, { gear: p.kind === 'motor' ? p.sol : -1, pop: 0 }));
    const S = { L, pegs, inv: L.inv.slice(), sel: L.sizes[0], cur: 1, kbd: false, moves: 0, hints: 0, t: 0, win: 0, won: false,
      sim: null, hover: -1, trayHover: -1, drag: null, botT: 40, shakeTray: 0, jamT: 0 };
    if (demo) pegs.forEach(p => { if (p.kind !== 'motor' && p.sol >= 0) p.gear = p.sol; });
    S.sim = simulate(S);
    return S;
  }
  const used = (S, s) => S.pegs.reduce((a, p) => a + (p.kind !== 'motor' && p.gear === s ? 1 : 0), 0);
  const left = (S, s) => S.inv[s] - used(S, s);

  // ----- פיזיקה: מי נוגע במי, מי מסתובב, ומה נתקע -----
  function simulate(S) {
    const P = S.pegs, n = P.length, on = [];
    for (let i = 0; i < n; i++) if (P[i].gear >= 0) on.push(i);
    const adj = P.map(() => []), clash = new Set();
    for (let a = 0; a < on.length; a++) for (let b = a + 1; b < on.length; b++) {
      const i = on[a], j = on[b], d = dist(P[i], P[j]), sum = RAD[P[i].gear] + RAD[P[j].gear];
      if (Math.abs(d - sum) <= TOL) { adj[i].push(j); adj[j].push(i); }
      else if (d < sum - TOL) { clash.add(i); clash.add(j); }
    }
    const rpm = new Array(n).fill(null), par = new Array(n).fill(-1), comp = [];
    const m = P.findIndex(p => p.kind === 'motor');
    rpm[m] = MOTOR_RPM; comp.push(m);
    let jam = clash.has(m);
    for (let h = 0; h < comp.length; h++) {
      const i = comp[h];
      for (const j of adj[i]) {
        const want = -rpm[i] * TEETH[P[i].gear] / TEETH[P[j].gear];
        if (rpm[j] === null) { rpm[j] = want; par[j] = i; comp.push(j); }
        else if (Math.abs(rpm[j] - want) > 0.01) jam = true;
      }
    }
    for (const i of comp) if (clash.has(i)) jam = true;
    const inComp = new Set(comp);
    return { adj, clash, rpm, par, comp, inComp, jam, motor: m };
  }

  // זווית כל גלגל נגזרת מההורה שלו, כך שהשיניים תמיד משתלבות
  function angles(S, t) {
    const P = S.pegs, sim = S.sim, ang = new Array(P.length).fill(0);
    const base = sim.jam ? Math.sin(t * 40) * 0.03 : t * VIS * TAU;
    for (let i = 0; i < P.length; i++) if (P[i].gear >= 0) ang[i] = (i * 1.7) % TAU;
    for (const i of sim.comp) {
      if (sim.par[i] < 0) { ang[i] = base; continue; }
      const a = sim.par[i], Ta = TEETH[P[a].gear], Tb = TEETH[P[i].gear];
      const th = Math.atan2(P[i].y - P[a].y, P[i].x - P[a].x);
      ang[i] = th + Math.PI + Math.PI / Tb - (Ta / Tb) * (ang[a] - th);
    }
    return ang;
  }
  const targetOk = (S, i) => { const p = S.pegs[i], r = S.sim.rpm[i]; return p.gear >= 0 && !S.sim.jam && r !== null && Math.abs(r - p.req) < 0.5; };

  // ----- פעולות של השחקן (גם הבוט עובר דרכן) -----
  function place(g, i) {
    const S = g.s, p = S.pegs[i];
    if (!p || p.kind === 'motor' || S.won) return;
    const before = p.gear;
    if (p.gear === S.sel) p.gear = -1;
    else if (left(S, S.sel) > 0 || p.gear === S.sel) p.gear = S.sel;
    else { S.shakeTray = 18; g.sfx('error'); return; }
    S.moves++; p.pop = 1;
    const wasJam = S.sim.jam;
    S.sim = simulate(S);
    if (p.gear >= 0) {
      g.sfx('place', { p: 1.25 - p.gear * 0.12 });
      if (S.sim.inComp.has(i) && !S.sim.jam) g.tone({ f: 520 + 80 * (3 - p.gear), f2: 700 + 80 * (3 - p.gear), dur: 0.08, type: 'triangle', vol: 0.1, delay: 0.05 });
      g.burst(p.x, p.y, { n: 10, color: GCOL[p.gear], speed: 2.4, life: 24, gravity: 0 });
    } else g.sfx('pop', { p: 0.7 });
    if (S.sim.jam && !wasJam) { g.sfx('hit', { p: 1.4 }); g.shake(5); S.jamT = 50; }
    if (before !== p.gear) S.cur = i;
  }
  function select(g, s) {
    const S = g.s;
    if (!S.L.sizes.includes(s)) return;
    if (S.sel !== s) { S.sel = s; g.sfx('click'); }
  }
  function reset(g) {
    const S = g.s;
    if (S.won) return;
    let any = false;
    S.pegs.forEach(p => { if (p.kind !== 'motor' && p.gear >= 0) { p.gear = -1; any = true; } });
    if (!any) return;
    S.moves++; S.sim = simulate(S); g.sfx('whoosh');
  }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    // קודם מורידים גלגל שלא שייך, אחרת מניחים גלגל אחד נכון
    let i = S.pegs.findIndex(p => p.kind !== 'motor' && p.gear >= 0 && p.gear !== p.sol);
    if (i < 0) i = S.pegs.findIndex(p => p.kind !== 'motor' && p.sol >= 0 && p.gear !== p.sol);
    if (i < 0) return;
    const p = S.pegs[i];
    p.gear = p.gear >= 0 && p.gear !== p.sol ? -1 : p.sol;
    p.pop = 1; p.hint = 90;
    S.hints++; S.moves += 2; S.sim = simulate(S);
    g.sfx('power'); g.burst(p.x, p.y, { n: 20, color: ['#fff6b0', '#ffd166'], speed: 3, life: 30, gravity: 0 });
  }

  function checkWin(g) {
    const S = g.s;
    if (S.won) return;
    const T = S.pegs.map((p, i) => i).filter(i => S.pegs[i].kind === 'target');
    if (T.every(i => targetOk(S, i))) {
      if (++S.win === 45 && !g.demo) {
        S.won = true;
        const par = S.L.par;
        let stars = S.moves <= par + 1 ? 3 : S.moves <= par + 5 ? 2 : 1;
        if (S.hints) stars = Math.min(stars, 2);
        T.forEach(i => g.burst(S.pegs[i].x, S.pegs[i].y, { n: 36, color: ['#ffd166', '#7fffd4', '#ffffff', '#ff8fab'], speed: 5, life: 50 }));
        g.sfx('win'); g.flash('#fff6c0', 0.25);
        g.after(0.9, () => g.completeLevel(stars, { text: g.t('result', { n: S.moves, p: par }) }));
      }
    } else S.win = 0;
  }

  // ----- ציור -----
  function gearPath(ctx, T, r) {
    const ad = 5.5, de = 5, n = T, step = TAU / n;
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const a = k * step;
      const p = [[a - step * 0.5, r - de], [a - step * 0.27, r - de], [a - step * 0.17, r + ad], [a + step * 0.17, r + ad], [a + step * 0.27, r - de]];
      p.forEach(([aa, rr], j) => { const x = Math.cos(aa) * rr, y = Math.sin(aa) * rr; if (k === 0 && j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    }
    ctx.closePath();
  }
  function drawGear(ctx, s, x, y, ang, o) {
    o = o || {};
    const T = TEETH[s], r = RAD[s], [c1, c2] = o.col || GCOL[s];
    ctx.save();
    ctx.translate(x, y);
    if (o.scale) ctx.scale(o.scale, o.scale);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.save(); ctx.translate(3, 5); gearPath(ctx, T, r); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.restore();
    ctx.rotate(ang);
    gearPath(ctx, T, r);
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r + 6);
    gr.addColorStop(0, U.shade(c1, 0.35)); gr.addColorStop(0.7, c1); gr.addColorStop(1, c2);
    ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = c2; ctx.stroke();
    // חורים וחישורים
    ctx.fillStyle = U.shade(c2, -0.25);
    const holes = s === 0 ? 0 : s + 2;
    for (let k = 0; k < holes; k++) {
      const a = k * TAU / holes, hr = r * 0.56;
      ctx.beginPath(); ctx.arc(Math.cos(a) * hr, Math.sin(a) * hr, r * (s === 3 ? 0.17 : 0.15), 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r - 11, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#e9edf2'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5b6573'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5b6573'; ctx.fillRect(-1.5, -8, 3, 5);
    if (o.red) { gearPath(ctx, T, r); ctx.fillStyle = 'rgba(255,40,40,' + o.red + ')'; ctx.fill(); }
    ctx.restore();
  }
  function drawBoard(g, ctx, w, h) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1d4f8f'); gr.addColorStop(1, '#173d70');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(180,215,255,.09)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
    for (let y = 0; y <= h; y += 24) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(180,215,255,.18)';
    ctx.beginPath();
    for (let x = 0; x <= w; x += 120) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
    for (let y = 0; y <= h; y += 120) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
    ctx.stroke();
    const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,30,.45)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  }
  function drawMotor(g, ctx, p, ang, jam, t) {
    const r = RAD[p.gear];
    // בית המנוע מאחורי הגלגל
    ctx.save(); ctx.translate(p.x, p.y);
    const bw = r * 1.15 + 24;
    U.rr(ctx, -bw, -r * 0.55, bw * 2, r * 1.1, 14);
    const gr = ctx.createLinearGradient(0, -r * 0.55, 0, r * 0.55);
    gr.addColorStop(0, '#ff6b6b'); gr.addColorStop(1, '#b8323a');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#7a1c24'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    for (let k = -2; k <= 2; k++) ctx.fillRect(-bw + 8, k * r * 0.18 - 2, 10, 4);
    ctx.restore();
    drawGear(ctx, p.gear, p.x, p.y, ang, { col: ['#ff8f6b', '#b8432a'] });
    // נורת מצב
    const lc = jam ? (Math.floor(t * 8) % 2 ? '#ff3b3b' : '#5a1010') : '#5dff8a';
    ctx.save(); ctx.shadowColor = lc; ctx.shadowBlur = 12; ctx.fillStyle = lc;
    ctx.beginPath(); ctx.arc(p.x + r * 1.15 + 10, p.y - r * 0.3, 6, 0, TAU); ctx.fill(); ctx.restore();
    g.text(ctx, '⚡' + MOTOR_RPM, p.x, p.y - r - 22, { size: 15, color: '#ffe3a1', stroke: 'rgba(0,0,0,.6)', strokeW: 4 });
  }
  function drawMachine(g, ctx, p, ang, ok, t) {
    const R = 21;
    ctx.save(); ctx.translate(p.x, p.y);
    if (ok) { ctx.shadowColor = '#fff27a'; ctx.shadowBlur = 22; }
    ctx.fillStyle = ok ? '#fff6c8' : '#e8eef6'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = ok ? '#ffb400' : '#8796a4'; ctx.lineWidth = 3; ctx.stroke();
    ctx.rotate(ang);
    const m = p.mach;
    if (m === 'fan') {
      for (let k = 0; k < 3; k++) { ctx.rotate(TAU / 3); ctx.fillStyle = ['#ff6b8b', '#4fb8ff', '#ffd166'][k]; ctx.beginPath(); ctx.ellipse(0, -9, 5.5, 10, 0.35, 0, TAU); ctx.fill(); }
    } else if (m === 'carousel') {
      for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#ff6b6b' : '#ffffff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R - 4, k * TAU / 6, (k + 1) * TAU / 6); ctx.fill(); }
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(R - 9, 0, 3.5, 0, TAU); ctx.fill();
    } else if (m === 'flower') {
      for (let k = 0; k < 6; k++) { ctx.rotate(TAU / 6); ctx.fillStyle = '#ff8fd8'; ctx.beginPath(); ctx.ellipse(0, -10, 4.5, 8, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#20242c'; ctx.beginPath(); ctx.arc(0, 0, R - 3, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a404c'; ctx.lineWidth = 1; for (let k = 6; k < R - 4; k += 3) { ctx.beginPath(); ctx.arc(0, 0, k, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(2, -1, 3, 2);
    }
    ctx.restore();
  }
  function arrowIcon(ctx, x, y, r, cw, col) {
    ctx.save(); ctx.translate(x, y); if (!cw) ctx.scale(-1, 1);
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI * 0.85, Math.PI * 0.35); ctx.stroke();
    const a = Math.PI * 0.35, ex = Math.cos(a) * r, ey = Math.sin(a) * r;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ex + 5, ey - 4); ctx.lineTo(ex - 5, ey + 5); ctx.lineTo(ex - 6, ey - 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawBadge(g, ctx, p, ok, cur) {
    const bx = p.x, by = p.y - 50, w = 78, h = 30;
    ctx.save();
    U.rr(ctx, bx - w / 2, by - h / 2, w, h, 10);
    ctx.fillStyle = ok ? 'rgba(40,160,80,.92)' : 'rgba(10,20,40,.82)'; ctx.fill();
    ctx.strokeStyle = ok ? '#b6ffc9' : 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 6, by + h / 2); ctx.lineTo(bx, by + h / 2 + 7); ctx.lineTo(bx + 6, by + h / 2); ctx.fillStyle = ok ? 'rgba(40,160,80,.92)' : 'rgba(10,20,40,.82)'; ctx.fill();
    ctx.restore();
    arrowIcon(ctx, bx - 22, by, 8, p.req > 0, '#ffd166');
    g.text(ctx, String(Math.abs(p.req)), bx + 12, by + 1, { size: 18, color: '#fff', dir: 'ltr' });
    if (cur != null && !ok) {
      const c = Math.round(cur), wrong = Math.sign(cur) !== Math.sign(p.req);
      g.text(ctx, (wrong ? '↺ ' : '') + Math.abs(c), bx, by + 64 + RAD[p.gear] * 0.4, { size: 13, color: wrong ? '#ff9a9a' : '#ffe08a', stroke: 'rgba(0,0,0,.6)', strokeW: 3, dir: 'ltr' });
    }
  }
  function trayRects(S) {
    const sz = S.L.sizes, out = [];
    const w = 96, gap = 12, x0 = 400 - (sz.length * (w + gap) - gap) / 2 - 90;
    sz.forEach((s, k) => out.push({ s, x: x0 + k * (w + gap), y: TRAY_Y + 6, w, h: 78 }));
    return out;
  }
  const BTN = { reset: { x: 618, y: TRAY_Y + 14, w: 72, h: 62 }, hint: { x: 700, y: TRAY_Y + 14, w: 72, h: 62 } };
  function drawTray(g, ctx, S) {
    const gr = ctx.createLinearGradient(0, TRAY_Y, 0, 600);
    gr.addColorStop(0, '#8a5a2b'); gr.addColorStop(1, '#5e3a18');
    ctx.fillStyle = gr; ctx.fillRect(0, TRAY_Y, 800, 600 - TRAY_Y);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(0, TRAY_Y, 800, 3);
    const sh = S.shakeTray > 0 ? Math.sin(S.shakeTray * 1.4) * 4 : 0;
    for (const R of trayRects(S)) {
      const on = R.s === S.sel, n = left(S, R.s);
      ctx.save(); ctx.translate(sh * (on ? 1 : 0), 0);
      U.rr(ctx, R.x, R.y, R.w, R.h, 14);
      ctx.fillStyle = on ? 'rgba(255,240,200,.28)' : 'rgba(0,0,0,.22)'; ctx.fill();
      ctx.lineWidth = on ? 3 : 1.5; ctx.strokeStyle = on ? '#ffe08a' : 'rgba(255,255,255,.2)'; ctx.stroke();
      drawGear(ctx, R.s, R.x + R.w / 2 - 12, R.y + R.h / 2, S.t * (on ? 1.2 : 0), { scale: 0.42 + (3 - R.s) * 0.04, alpha: n > 0 ? 1 : 0.35 });
      g.text(ctx, '×' + n, R.x + R.w - 22, R.y + R.h / 2, { size: 20, color: n > 0 ? '#fff' : '#ff9a9a', dir: 'ltr' });
      g.text(ctx, String(TEETH[R.s]), R.x + 14, R.y + 12, { size: 11, color: 'rgba(255,255,255,.6)', dir: 'ltr' });
      ctx.restore();
    }
    for (const k of ['reset', 'hint']) {
      const R = BTN[k];
      U.rr(ctx, R.x, R.y, R.w, R.h, 14);
      ctx.fillStyle = S.btnHover === k ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.25)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5; ctx.stroke();
      g.text(ctx, k === 'reset' ? '↺' : '💡', R.x + R.w / 2, R.y + 22, { size: 22, color: '#fff' });
      g.text(ctx, g.t(k), R.x + R.w / 2, R.y + 48, { size: 12, color: 'rgba(255,255,255,.85)', maxW: R.w - 6 });
    }
  }
  function drawScene(g, ctx, S, t, opt) {
    opt = opt || {};
    const P = S.pegs, sim = S.sim, ang = angles(S, t);
    drawBoard(g, ctx, 800, TRAY_Y);
    // יתדות ריקות
    P.forEach((p, i) => {
      if (p.gear >= 0) return;
      const hv = !opt.cover && (S.hover === i || (S.kbd && S.cur === i));
      if (p.kind === 'target') {
        ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(255,230,140,.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, TAU); ctx.stroke(); ctx.restore();
      }
      if (hv && S.sel >= 0) {
        ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, RAD[S.sel], 0, TAU); ctx.stroke(); ctx.restore();
      }
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(p.x + 1.5, p.y + 2.5, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = p.kind === 'target' ? '#ffd166' : '#d9b56a'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a5a20'; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, TAU); ctx.fill();
    });
    // גלגלים: קודם הגדולים
    const order = P.map((p, i) => i).filter(i => P[i].gear >= 0 && P[i].kind !== 'motor').sort((a, b) => P[b].gear - P[a].gear);
    const m = sim.motor;
    drawMotor(g, ctx, P[m], ang[m], sim.jam, t);
    for (const i of order) {
      const p = P[i], pop = p.pop > 0 ? 1 + Math.sin(p.pop * Math.PI) * 0.12 : 1;
      const red = sim.clash.has(i) ? 0.35 + Math.sin(t * 10) * 0.15 : sim.jam && sim.inComp.has(i) ? 0.18 : 0;
      const idle = !sim.inComp.has(i);
      drawGear(ctx, p.gear, p.x, p.y, ang[i], { scale: pop, red, alpha: idle ? 0.82 : 1 });
      if (p.hint > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, p.hint / 30); ctx.strokeStyle = '#fff27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, RAD[p.gear] + 12, 0, TAU); ctx.stroke(); ctx.restore(); }
    }
    // מכונות ושלטים
    P.forEach((p, i) => {
      if (p.kind !== 'target') return;
      const ok = targetOk(S, i), on = p.gear >= 0 && sim.inComp.has(i) && !sim.jam;
      drawMachine(g, ctx, p, p.gear >= 0 ? ang[i] : 0, ok, t);
      drawBadge(g, ctx, p, ok, on ? sim.rpm[i] : null);
    });
    // סמן מקלדת
    if (!opt.cover && S.kbd && P[S.cur]) {
      const p = P[S.cur], r = p.gear >= 0 ? RAD[p.gear] + 10 : 20;
      ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.shadowColor = '#7fd8ff'; ctx.shadowBlur = 12; ctx.globalAlpha = 0.7 + Math.sin(t * 6) * 0.3;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke(); ctx.restore();
    }
    if (sim.jam && !opt.cover) g.text(ctx, g.t('jam'), 400, 40, { size: 22, color: '#ffb3b3', stroke: 'rgba(60,0,0,.7)', strokeW: 5, alpha: 0.75 + Math.sin(t * 8) * 0.25 });
  }

  // ----- קלט -----
  function pegAt(S, x, y) {
    let best = -1, bd = 34;
    S.pegs.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) return best;
    bd = 1e9;
    S.pegs.forEach((p, i) => { if (p.gear < 0) return; const d = Math.hypot(p.x - x, p.y - y); if (d < RAD[p.gear] && d < bd) { bd = d; best = i; } });
    return best;
  }
  const inR = (R, x, y) => x >= R.x && x <= R.x + R.w && y >= R.y && y <= R.y + R.h;
  function moveCursor(S, dx, dy) {
    const c = S.pegs[S.cur];
    let best = -1, bs = 1e9;
    S.pegs.forEach((p, i) => {
      if (i === S.cur || p.kind === 'motor') return;
      const vx = p.x - c.x, vy = p.y - c.y, along = vx * dx + vy * dy, side = Math.abs(vx * dy - vy * dx);
      if (along <= 4) return;
      const sc = along + side * 2.2;
      if (sc < bs) { bs = sc; best = i; }
    });
    if (best >= 0) S.cur = best;
  }

  // ----- בוט לבדיקות: מתקן גלגלים לא נכונים ואז מניח את הפתרון, צעד אחרי צעד -----
  function botStep(g) {
    const S = g.s;
    if (S.won || --S.botT > 0) return;
    S.botT = 16 + Math.floor(Math.random() * 14);
    let i = S.pegs.findIndex(p => p.kind !== 'motor' && p.gear >= 0 && p.gear !== p.sol);
    if (i >= 0) { const p = S.pegs[i]; if (S.sel !== p.gear) select(g, p.gear); else place(g, i); return; }
    i = S.pegs.findIndex(p => p.kind !== 'motor' && p.sol >= 0 && p.gear !== p.sol);
    if (i < 0) return;
    const p = S.pegs[i];
    if (S.sel !== p.sol) select(g, p.sol); else place(g, i);
  }

  const T = {
    he: { title: 'סדנת הגלגלים', help: ['המנוע האדום מסתובב לבד. הנח גלגלי שיניים על היתדות', 'גלגלים נוגעים זה בזה ומעבירים את הסיבוב — כל גלגל הופך כיוון', 'גלגל קטן מהיר, גלגל גדול איטי. כל מכונה צריכה כיוון ומהירות', 'בחר גודל למטה ולחץ על יתד (לחיצה שוב מורידה). מקשים: חיצים, 1-4, רווח'], helpTouch: ['המנוע האדום מסתובב לבד. הנח גלגלי שיניים על היתדות', 'גלגלים נוגעים זה בזה ומעבירים את הסיבוב — כל גלגל הופך כיוון', 'גלגל קטן מהיר, גלגל גדול איטי. כל מכונה צריכה כיוון ומהירות', 'בחר גודל למטה ולחץ על יתד (לחיצה שוב מורידה)'], goal: 'יעד', reset: 'נקה', hint: 'רמז', jam: 'הגלגלים נתקעו!', result: 'מהלכים: {n} · יעד ל-3 כוכבים: {p}' },
    en: { title: 'Gear Workshop', help: ['The red motor turns by itself. Put gears on the pegs', 'Touching gears pass the turn on — each gear flips the direction', 'Small gears spin fast, big gears spin slow. Each machine needs a direction and speed', 'Pick a size below and click a peg (click again to remove). Keys: arrows, 1-4, Space'], helpTouch: ['The red motor turns by itself. Put gears on the pegs', 'Touching gears pass the turn on — each gear flips the direction', 'Small gears spin fast, big gears spin slow. Each machine needs a direction and speed', 'Pick a size below and tap a peg (tap again to remove)'], goal: 'Goal', reset: 'Clear', hint: 'Hint', jam: 'The gears are jammed!', result: 'Moves: {n} · 3-star goal: {p}' },
    ar: { title: 'ورشة التروس', help: ['المحرك الأحمر يدور وحده. ضع التروس على الأوتاد', 'التروس المتلامسة تنقل الدوران — كل ترس يعكس الاتجاه', 'الترس الصغير سريع والكبير بطيء. كل آلة تحتاج اتجاهاً وسرعة', 'اختر حجماً في الأسفل وانقر على وتد (انقر مجدداً للإزالة). المفاتيح: الأسهم، 1-4، المسافة'], helpTouch: ['المحرك الأحمر يدور وحده. ضع التروس على الأوتاد', 'التروس المتلامسة تنقل الدوران — كل ترس يعكس الاتجاه', 'الترس الصغير سريع والكبير بطيء. كل آلة تحتاج اتجاهاً وسرعة', 'اختر حجماً في الأسفل والمس وتداً (المس مجدداً للإزالة)'], goal: 'الهدف', reset: 'مسح', hint: 'تلميح', jam: 'التروس علقت!', result: 'الحركات: {n} · هدف 3 نجوم: {p}' },
    es: { title: 'Taller de Engranajes', help: ['El motor rojo gira solo. Pon engranajes en los pernos', 'Los engranajes que se tocan pasan el giro — cada uno cambia la dirección', 'Los pequeños giran rápido, los grandes despacio. Cada máquina pide dirección y velocidad', 'Elige un tamaño abajo y haz clic en un perno (otra vez para quitar). Teclas: flechas, 1-4, Espacio'], helpTouch: ['El motor rojo gira solo. Pon engranajes en los pernos', 'Los engranajes que se tocan pasan el giro — cada uno cambia la dirección', 'Los pequeños giran rápido, los grandes despacio. Cada máquina pide dirección y velocidad', 'Elige un tamaño abajo y toca un perno (otra vez para quitar)'], goal: 'Meta', reset: 'Borrar', hint: 'Pista', jam: '¡Los engranajes se trabaron!', result: 'Movimientos: {n} · Meta de 3 estrellas: {p}' },
    fr: { title: "L'Atelier des Engrenages", help: ['Le moteur rouge tourne tout seul. Pose des engrenages sur les axes', 'Les engrenages qui se touchent transmettent — chacun inverse le sens', 'Petit engrenage = rapide, grand = lent. Chaque machine veut un sens et une vitesse', 'Choisis une taille en bas et clique un axe (re-clic pour retirer). Touches : flèches, 1-4, Espace'], helpTouch: ['Le moteur rouge tourne tout seul. Pose des engrenages sur les axes', 'Les engrenages qui se touchent transmettent — chacun inverse le sens', 'Petit engrenage = rapide, grand = lent. Chaque machine veut un sens et une vitesse', 'Choisis une taille en bas et touche un axe (re-touche pour retirer)'], goal: 'But', reset: 'Effacer', hint: 'Indice', jam: 'Les engrenages sont bloqués !', result: 'Coups : {n} · But 3 étoiles : {p}' },
    pt: { title: 'Oficina de Engrenagens', help: ['O motor vermelho gira sozinho. Coloque engrenagens nos pinos', 'Engrenagens que se tocam passam o giro — cada uma inverte a direção', 'Pequenas giram rápido, grandes giram devagar. Cada máquina quer direção e velocidade', 'Escolha um tamanho embaixo e clique num pino (de novo para tirar). Teclas: setas, 1-4, Espaço'], helpTouch: ['O motor vermelho gira sozinho. Coloque engrenagens nos pinos', 'Engrenagens que se tocam passam o giro — cada uma inverte a direção', 'Pequenas giram rápido, grandes giram devagar. Cada máquina quer direção e velocidade', 'Escolha um tamanho embaixo e toque num pino (de novo para tirar)'], goal: 'Meta', reset: 'Limpar', hint: 'Dica', jam: 'As engrenagens travaram!', result: 'Jogadas: {n} · Meta de 3 estrelas: {p}' },
    ru: { title: 'Мастерская шестерёнок', help: ['Красный мотор крутится сам. Ставь шестерёнки на штырьки', 'Касающиеся шестерёнки передают вращение — каждая меняет направление', 'Маленькая крутится быстро, большая медленно. Машине нужны направление и скорость', 'Выбери размер внизу и нажми на штырёк (ещё раз — убрать). Клавиши: стрелки, 1-4, пробел'], helpTouch: ['Красный мотор крутится сам. Ставь шестерёнки на штырьки', 'Касающиеся шестерёнки передают вращение — каждая меняет направление', 'Маленькая крутится быстро, большая медленно. Машине нужны направление и скорость', 'Выбери размер внизу и коснись штырька (ещё раз — убрать)'], goal: 'Цель', reset: 'Очистить', hint: 'Подсказка', jam: 'Шестерёнки заклинило!', result: 'Ходов: {n} · Цель на 3 звезды: {p}' },
    de: { title: 'Zahnrad-Werkstatt', help: ['Der rote Motor dreht sich von allein. Setz Zahnräder auf die Stifte', 'Berührende Zahnräder geben die Drehung weiter — jedes kehrt die Richtung um', 'Kleine Räder drehen schnell, große langsam. Jede Maschine will Richtung und Tempo', 'Wähle unten eine Größe und klick einen Stift (nochmal: entfernen). Tasten: Pfeile, 1-4, Leertaste'], helpTouch: ['Der rote Motor dreht sich von allein. Setz Zahnräder auf die Stifte', 'Berührende Zahnräder geben die Drehung weiter — jedes kehrt die Richtung um', 'Kleine Räder drehen schnell, große langsam. Jede Maschine will Richtung und Tempo', 'Wähle unten eine Größe und tippe einen Stift (nochmal: entfernen)'], goal: 'Ziel', reset: 'Leeren', hint: 'Tipp', jam: 'Die Zahnräder klemmen!', result: 'Züge: {n} · Ziel für 3 Sterne: {p}' },
  };

  const KEYDIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

  GK.register('gear-works', {
    w: 800, h: 600,
    bg: '#173d70', accent: '#ffb347',
    levels: LEVELS,
    text: T,

    init(g) {
      const L = level(g.demo ? 12 : g.level);
      g.s = makeState(g, L, g.demo);
      const first = g.s.pegs.findIndex(p => p.kind !== 'motor');
      g.s.cur = first;
      if (!g.demo && g.level === 1) g.after(0.4, () => g.msg(g.t('help')[0], 2600));
    },
    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      S.pegs.forEach(p => { if (p.pop > 0) p.pop = Math.max(0, p.pop - 0.08); if (p.hint > 0) p.hint--; });
      if (S.shakeTray > 0) S.shakeTray--;
      if (S.jamT > 0) S.jamT--;
      // ניצוצות קטנים במגע בין גלגלים מסתובבים
      if (!S.sim.jam && S.t * 60 % 20 < 1) for (const i of S.sim.comp) { const a = S.sim.par[i]; if (a >= 0 && Math.random() < 0.3) { const p = S.pegs[i], q = S.pegs[a], k = RAD[q.gear] / (RAD[q.gear] + RAD[p.gear]); g.burst(q.x + (p.x - q.x) * k, q.y + (p.y - q.y) * k, { n: 2, color: ['#fff6b0', '#ffd166'], speed: 1.2, life: 14, gravity: 0.05, size: 3 }); } }
      checkWin(g);
      g.hud([[g.t('level'), g.level + '/' + LEVELS], [g.t('moves'), String(S.moves)], [g.t('goal'), String(S.L.par)]]);
    },
    idle(g) { if (g.s) g.s.t += 1 / 60; },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won) return;
      if (KEYDIR[c]) { if (!S.kbd) { S.kbd = true; return; } moveCursor(S, KEYDIR[c][0], KEYDIR[c][1]); g.sfx('tick'); return; }
      if (e.repeat) return;
      const d = /^Digit([1-4])$/.exec(c);
      if (d) { select(g, +d[1] - 1); return; }
      if (c === 'Space' || c === 'Enter') { S.kbd = true; place(g, S.cur); }
      else if (c === 'Backspace' || c === 'Delete' || c === 'KeyX') { const p = S.pegs[S.cur]; if (p && p.gear >= 0) { S.sel = p.gear; place(g, S.cur); } }
      else if (c === 'KeyR') reset(g);
      else if (c === 'KeyH') hint(g);
      else if (c === 'Tab' || c === 'KeyQ' || c === 'KeyE') { const sz = S.L.sizes, k = sz.indexOf(S.sel); select(g, sz[(k + (c === 'KeyQ' ? sz.length - 1 : 1)) % sz.length]); }
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        if (p.kind === 'mouse') S.kbd = false;
        S.hover = p.y < TRAY_Y && p.kind !== 'touch' ? pegAt(S, p.x, p.y) : -1;
        S.btnHover = inR(BTN.reset, p.x, p.y) ? 'reset' : inR(BTN.hint, p.x, p.y) ? 'hint' : null;
        if (S.drag != null) S.hover = p.y < TRAY_Y ? pegAt(S, p.x, p.y) : -1;
        return;
      }
      if (type === 'up') {
        if (S.drag != null && p.y < TRAY_Y) { const i = pegAt(S, p.x, p.y); if (i >= 0 && S.pegs[i].gear !== S.sel) place(g, i); }
        S.drag = null;
        return;
      }
      if (type !== 'down') return;
      for (const R of trayRects(S)) if (inR(R, p.x, p.y)) { select(g, R.s); S.drag = R.s; return; }
      if (inR(BTN.reset, p.x, p.y)) return reset(g);
      if (inR(BTN.hint, p.x, p.y)) return hint(g);
      if (p.y < TRAY_Y) {
        const i = pegAt(S, p.x, p.y);
        if (i >= 0) {
          if (p.button === 2 && S.pegs[i].gear >= 0) S.sel = S.pegs[i].gear;
          place(g, i);
        }
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawScene(g, ctx, S, S.t);
      drawTray(g, ctx, S);
      if (S.drag != null && g.ptr.down && g.ptr.y < TRAY_Y) drawGear(ctx, S.drag, g.ptr.x, g.ptr.y, 0, { alpha: 0.6 });
    },

    cover(ctx, w, h, k) {
      ctx.save();
      ctx.scale(w / 800, h / 450);
      const L = level(12), S = makeState(k, L, true);
      // מסגרת קרובה יותר של שלב פתור
      drawBoard(k, ctx, 800, 450);
      // שרשרת מסודרת כך שהגלגלים נוגעים
      const pts = [{ x: 140, y: 250, s: 2 }];
      const dirs = [-0.55, 0.45, -0.25, 0.5, -0.6];
      const sz = [1, 0, 3, 1, 0];
      for (let i = 0; i < 5; i++) { const pr = pts[i], s = sz[i], d = RAD[pr.s] + RAD[s]; pts.push({ x: pr.x + Math.cos(dirs[i]) * d, y: pr.y + Math.sin(dirs[i]) * d, s }); }
      S.pegs = pts.map((p, i) => ({ x: p.x, y: p.y, kind: i === 0 ? 'motor' : i === 5 ? 'target' : 'peg', gear: p.s, sol: p.s, pop: 0, mach: 'fan', req: 0 }));
      S.sim = simulate(S);
      S.pegs[5].req = Math.round(S.sim.rpm[5]);
      drawScene(k, ctx, S, 0.37, { cover: true });
      ctx.restore();
      const vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,30,.25)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    },

    dev: { genLevel, simulate, RAD, TEETH, LEVELS },
  });
})();
