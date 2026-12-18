// ============================================================
//  שבעת החלקים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  פאזל טנגרם (חידה סינית עתיקה, נחלת הכלל): בונים צללית בעזרת 7 חלקים —
//  2 משולשים גדולים, משולש בינוני, 2 משולשים קטנים, ריבוע ומקבילית.
//  גוררים חלק אל הצללית, והוא "נצמד" כשהוא מתאים. לחיצה על חלק מסובבת אותו, יש גם היפוך.
//  החלקים יושבים על רשת של רבעי-משבצות (כל משבצת מחולקת ל-4 משולשים), ולכן בדיקת
//  ההתאמה מדויקת: חלק נצמד רק כשכל המשולשונים שלו בתוך הצללית ולא על חלק אחר.
//  כל פתרון שממלא את הצללית מתקבל — לא רק הפתרון השמור (הוא משמש לרמזים).
//  40 הצלליות נבנו ונבדקו במחולל (tools/b2f/tan-solve.js, tan-build.js).
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const U = GK.U;

  // ----- הצלליות: לכל אחת 7 חלקים "סוג סיבוב היפוך x y" (יחידה = צלע הריבוע) -----
  const FIGS = [["square","L2000 L3020 S1002 Q0012 S0022 P0122 M0013"],["rectangle","L0000 L2000 M0020 S3020 P1030 Q0021 S2031"],["triangle","L2020 L2002 M0022 S3022 P1032 Q0023 S2033"],["trapezoid","L2000 L0020 M2030 S2021 Q0031 P0041 S3041"],["hexagon","M1000 L0010 L2010 Q0030 S3040 S0031 P0131"],["parallelogram","L2000 M0020 S3020 P1030 L0040 Q0021 S2031"],["house","L2000 L3020 M0012 S3012 P1022 Q0013 S2023"],["arrow","L3020 M0001 S3001 P1011 Q0002 S2012 L0022"],["rocket","M2010 L0011 L2011 S2003 Q0013 P0023 S3023"],["tent","L2010 L3030 S2002 Q0012 M0022 P0042 S3042"],["tree","L2000 L3020 M2002 S1012 P0022 S3022 Q0013"],["mushroom","L2000 S0020 M1020 L3030 P1121 S3022 Q0032"],["boat","M3010 L2001 L3021 S1003 Q0013 S0023 P0123"],["fish","L2000 L3020 M1041 S1002 Q0012 S0022 P0122"],["umbrella","L2000 S0020 P1020 L3030 S2021 Q0022 M0013"],["flag","L0000 L2000 M3020 S0002 P1002 S2003 Q0004"],["person","S0010 L2000 P1121 L0002 M2012 S2003 Q0023"],["car","M2010 P0020 L1001 S3001 Q0021 L0031 S2041"],["snail","L2000 P1120 L3021 M3041 S1002 Q0012 S1032"],["cat","L3000 M1010 S1002 L3002 P1112 Q0023 S2033"],["teapot","L2000 L3020 Q0041 M0002 S2012 S0022 P0122"],["giraffe","L0000 M1001 L3002 S1013 P1123 Q0004 S3024"],["bow","S0000 M2000 L2030 Q0001 L0011 P0121 S1032"],["owl","L3000 S2020 L1011 S1002 P1102 Q0012 M3022"],["crab","L3000 Q0020 L2030 M0011 P0121 S1002 S0042"],["canoe","S2000 Q0010 L0020 L2020 P0040 M3040 S1011"],["turtle","L2000 S0020 M2020 Q0021 L0031 P0141 S0002"],["bat","L3000 L2030 M0012 P1112 S2022 Q0032 S0033"],["boot","L0022 P0021 L2002 M0004 S3021 S1011 Q0010"],["bolt","L1002 L3010 S3023 M1000 S0022 P0114 Q0015"],["heron","L3021 P0113 S0014 M1004 L1001 Q0010 S3020"],["snake","Q0030 L0031 P1021 S3040 L2001 M0003 S0021"],["plane","Q0021 S0031 S0022 M2030 L2001 L0013 P0122"],["sail","L0013 Q0012 L3010 P1102 S0022 S1001 M2022"],["ship","M3030 L2010 Q0022 S0023 P1031 L1002 S0041"],["fox","S2010 L1001 L0022 P1112 Q0021 M2031 S2000"],["rabbit","S3010 L0011 M1002 L3013 S3020 Q0004 P1001"],["hammer","L0013 L2011 Q0032 S1004 S2003 P0033 M3030"],["gull","L1011 S0031 S3010 L0032 M2041 Q0000 P0130"],["dancer","P0112 L3020 L2000 Q0013 S2003 M3023 S1004"]];
  const LEVELS = FIGS.length;

  // ----- החלקים -----
  const PT = ['L', 'L', 'M', 'S', 'S', 'Q', 'P'];
  const COL = ['#ff595e', '#3a86ff', '#ffca3a', '#8ac926', '#ff924c', '#9b5de5', '#2ec4b6'];
  const BASE = { L: [[0, 0], [2, 0], [0, 2]], M: [[0, 0], [2, 0], [1, 1]], S: [[0, 0], [1, 0], [0, 1]], Q: [[0, 0], [1, 0], [1, 1], [0, 1]], P: [[0, 0], [1, 0], [2, 1], [1, 1]] };
  const QC = [[0.5, 0.2], [0.8, 0.5], [0.5, 0.8], [0.2, 0.5]];   // מרכזי 4 המשולשונים במשבצת: למעלה, ימין, למטה, שמאל
  const inPoly = (px, py, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  // צורה של חלק בסיבוב r (רבעי סיבוב עם כיוון השעון) והיפוך f — עם רשימת המשולשונים שהיא מכסה
  const OCACHE = {};
  function shapeOf(t, r, f) {
    const key = t + r + f;
    if (OCACHE[key]) return OCACHE[key];
    let p = BASE[t].map(([x, y]) => [f ? -x : x, y]);
    for (let k = 0; k < r; k++) p = p.map(([x, y]) => [-y, x]);
    const mx = Math.min(...p.map(v => v[0])), my = Math.min(...p.map(v => v[1]));
    p = p.map(([x, y]) => [x - mx, y - my]);
    const w = Math.max(...p.map(v => v[0])), h = Math.max(...p.map(v => v[1]));
    const qs = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let q = 0; q < 4; q++) if (inPoly(x + QC[q][0], y + QC[q][1], p)) qs.push([x, y, q]);
    return (OCACHE[key] = { poly: p, w, h, qs });
  }
  const qkeys = (sh, gx, gy) => sh.qs.map(([x, y, q]) => ((y + gy) * 64 + x + gx) * 4 + q);

  // ----- פענוח צללית -----
  const FCACHE = {};
  function figOf(i) {
    if (FCACHE[i]) return FCACHE[i];
    const sol = FIGS[i][1].split(' ').map(s => ({ t: s[0], r: +s[1], f: +s[2], x: +s[3], y: +s[4] }));
    const set = new Set();
    let fw = 0, fh = 0;
    for (const e of sol) {
      const sh = shapeOf(e.t, e.r, e.f);
      e.keys = qkeys(sh, e.x, e.y); e.sig = e.keys.slice().sort((a, b) => a - b).join(',');
      e.keys.forEach(k => set.add(k));
      fw = Math.max(fw, e.x + sh.w); fh = Math.max(fh, e.y + sh.h);
    }
    // סדר רמזים: חלקים גדולים קודם, מלמעלה למטה
    const AREA = { L: 4, M: 2, Q: 2, P: 2, S: 1 };
    const hintOrder = sol.map((e, k) => k).sort((a, b) => AREA[sol[b].t] - AREA[sol[a].t] || sol[a].y - sol[b].y || sol[a].x - sol[b].x);
    return (FCACHE[i] = { key: FIGS[i][0], sol, set, w: fw, h: fh, hintOrder });
  }

  // ----- פריסה -----
  const CARD = { x: 16, y: 66, w: 458, h: 522 };
  const TRAY = { x: 488, y: 88, w: 298, h: 398 };
  const SLOT = [[562, 168], [712, 168], [562, 305], [648, 424], [735, 424], [560, 424], [712, 305]];
  const BTN = [
    { id: 'hint', x: W - 74, y: 14, w: 60, h: 60, key: 'H' },
    { id: 'restart', x: W - 142, y: 14, w: 60, h: 60, key: 'R' },
    { id: 'rotL', x: 500, y: 504, w: 84, h: 72, key: 'Q' },
    { id: 'rotR', x: 595, y: 504, w: 84, h: 72, key: 'E' },
    { id: 'flip', x: 690, y: 504, w: 84, h: 72, key: 'F' },
  ];
  const btnAt = (x, y) => BTN.find(b => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4) || null;

  function makeState(g, fi) {
    const F = figOf(fi);
    const u = Math.min(64, 404 / F.w, 404 / F.h);
    const bx = CARD.x + CARD.w / 2 - F.w * u / 2, by = CARD.y + 40 + (CARD.h - 40) / 2 - F.h * u / 2 - 6;
    const rnd = U.seeded ? U.seeded(fi * 7919 + 13) : Math.random;
    const easy = fi < 8;
    const used = new Set();
    const pieces = PT.map((t, i) => {
      let r = 0, f = 0;
      if (easy) { const e = F.sol.find((e, k) => e.t === t && !used.has(k)); used.add(F.sol.indexOf(e)); r = e.r; f = e.f; }
      else { r = Math.floor(rnd() * 4); f = rnd() < 0.5 ? 1 : 0; }
      const p = { i, t, r, f, cx: SLOT[i][0], cy: SLOT[i][1], tx: SLOT[i][0], ty: SLOT[i][1], hr: r, hf: f, placed: false, gx: null, gy: null, ra: 0, fs: 1, pop: 0, glow: 0, onGrid: false };
      return p;
    });
    // החלקים עפים מהצד בתחילת השלב
    pieces.forEach((p, k) => { p.cx = W + 80 + k * 30; p.cy = SLOT[k][1] + (k % 2 ? -40 : 40); });
    return {
      fi, F, u, bx, by, pieces, order: pieces.map(p => p.i), sel: -1, drag: null,
      hints: 0, time: 0, won: false, winT: 0, t: 0, botT: 50, press: null, pressT: 0, hoverBtn: null,
      fox: { hop: 0, blink: 0, happy: 0, look: 0 }, intro: 0,
    };
  }

  const shapeP = p => shapeOf(p.t, p.r, p.f);
  function occupied(S, except) {
    const occ = new Set();
    for (const p of S.pieces) if (p !== except && p.placed) qkeys(shapeP(p), p.gx, p.gy).forEach(k => occ.add(k));
    return occ;
  }
  function fits(S, p, gx, gy, occ) {
    const ks = qkeys(shapeP(p), gx, gy);
    occ = occ || occupied(S, p);
    return ks.every(k => S.F.set.has(k) && !occ.has(k));
  }
  const gridCenter = (S, p, gx, gy) => { const sh = shapeP(p); return [S.bx + (gx + sh.w / 2) * S.u, S.by + (gy + sh.h / 2) * S.u]; };
  const fracGrid = (S, p) => { const sh = shapeP(p); return [(p.tx - sh.w * S.u / 2 - S.bx) / S.u, (p.ty - sh.h * S.u / 2 - S.by) / S.u]; };

  function setGrid(S, p, gx, gy) {
    p.gx = gx; p.gy = gy; p.onGrid = true;
    const c = gridCenter(S, p, gx, gy); p.tx = c[0]; p.ty = c[1];
  }
  function sendHome(S, p) {
    p.placed = false; p.onGrid = false; p.gx = p.gy = null;
    p.tx = SLOT[p.i][0]; p.ty = SLOT[p.i][1];
  }
  function raise(S, p) { S.order = S.order.filter(i => i !== p.i); S.order.push(p.i); }

  // ניסיון להצמיד חלק לרשת: בודקים נקודות רשת קרובות ובוחרים את הקרובה שמתאימה
  function trySnap(g, S, p, rad) {
    const [fx, fy] = fracGrid(S, p);
    const occ = occupied(S, p);
    let best = null, bd = rad;
    for (let gy = Math.floor(fy) - 1; gy <= Math.ceil(fy) + 1; gy++) for (let gx = Math.floor(fx) - 1; gx <= Math.ceil(fx) + 1; gx++) {
      const d = Math.hypot(gx - fx, gy - fy);
      if (d <= bd && fits(S, p, gx, gy, occ)) { bd = d; best = [gx, gy]; }
    }
    if (best) { setGrid(S, p, best[0], best[1]); placeDone(g, S, p); return true; }
    p.placed = false; p.onGrid = false;
    return false;
  }
  function placeDone(g, S, p, quiet) {
    p.placed = true; p.pop = 1;
    if (!quiet && !g.demo) {
      g.sfx('place', { p: 0.9 + p.i * 0.05 });
      g.burst(p.tx, p.ty, { n: 10, color: [COL[p.i], '#ffffff'], speed: 2.4, life: 26, size: 3.5, gravity: 0.02 });
    }
    S.fox.happy = Math.max(S.fox.happy, 0.6);
    checkWin(g, S);
  }
  function checkWin(g, S) {
    if (S.won || !S.pieces.every(p => p.placed)) return;
    S.won = true; S.winT = 0; S.sel = -1; S.fox.happy = 3; S.fox.hop = 1;
    if (g.demo) return;
    g.sfx('win');
    const cx = S.bx + S.F.w * S.u / 2, cy = S.by + S.F.h * S.u / 2;
    for (let k = 0; k < 5; k++) g.after(k * 0.12, () => g.burst(cx + (Math.random() - 0.5) * 200, cy + (Math.random() - 0.5) * 160, { n: 22, color: COL, speed: 5, life: 60, size: 5, shape: 'square', gravity: 0.12 }));
    const stars = S.hints === 0 ? 3 : S.hints === 1 ? 2 : 1;
    g.completeLevel(stars, { text: g.t('result', { n: figName(g, S.fi), h: S.hints, t: clock(S.time) }), delay: 1700 });
  }
  const clock = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const figName = (g, fi) => (g.t('names') || '').split('|')[fi] || FIGS[fi][0];

  // ----- סיבוב והיפוך -----
  function rotate(g, S, p, dir) {
    const was = p.onGrid;
    p.r = (p.r + (dir > 0 ? 1 : 3)) % 4; p.ra = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    afterTurn(g, S, p, was);
  }
  function flip(g, S, p) {
    const was = p.onGrid;
    p.f = 1 - p.f; p.r = (4 - p.r) % 4; p.fs = -1;
    afterTurn(g, S, p, was);
  }
  function afterTurn(g, S, p, was) {
    p.placed = false;
    if (!g.demo) g.sfx('move', { p: 1.1 });
    if (was) {
      const [fx, fy] = fracGrid(S, p);
      const gx = Math.round(fx), gy = Math.round(fy);
      if (fits(S, p, gx, gy)) { setGrid(S, p, gx, gy); placeDone(g, S, p); }
      else if (!trySnap(g, S, p, 0.75)) { setGrid(S, p, gx, gy); p.placed = false; }
    }
  }

  // ----- רמז: מניחים חלק אחד במקומו לפי הפתרון השמור -----
  function satisfied(S, e) {
    return S.pieces.some(p => p.placed && p.t === e.t && qkeys(shapeP(p), p.gx, p.gy).sort((a, b) => a - b).join(',') === e.sig);
  }
  function doHint(g, S, auto) {
    if (S.won) return false;
    const F = S.F;
    const e = F.hintOrder.map(k => F.sol[k]).find(e => !satisfied(S, e));
    if (!e) return false;
    const goodSig = new Set(F.sol.filter(x => satisfied(S, x)).map(x => x.sig));
    const cand = S.pieces.filter(p => p.t === e.t && !(p.placed && goodSig.has(qkeys(shapeP(p), p.gx, p.gy).sort((a, b) => a - b).join(','))));
    const p = cand.find(p => !p.placed) || cand[0];
    if (!p) return false;
    const want = new Set(e.keys);
    for (const o of S.pieces) if (o !== p && o.placed && qkeys(shapeP(o), o.gx, o.gy).some(k => want.has(k))) sendHome(S, o);
    p.r = e.r; p.f = e.f; p.ra = 0; p.fs = 1;
    setGrid(S, p, e.x, e.y); raise(S, p);
    p.glow = 1; S.sel = p.i;
    if (!auto) { S.hints++; g.sfx('power'); }
    placeDone(g, S, p, auto);
    return true;
  }

  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); return; }
    if (S.won) return;
    if (b.id === 'hint') { doHint(g, S, false); return; }
    let p = S.pieces[S.sel];
    if (!p) { p = S.pieces.find(q => !q.placed); if (p) S.sel = p.i; }
    if (!p) { g.sfx('error'); return; }
    if (b.id === 'rotL') rotate(g, S, p, -1);
    else if (b.id === 'rotR') rotate(g, S, p, 1);
    else flip(g, S, p);
  }

  // ----- מקלדת: הזזת החלק הנבחר על הרשת -----
  function kbMove(g, S, dx, dy) {
    let p = S.pieces[S.sel];
    if (!p) { p = S.pieces.find(q => !q.placed); if (!p) return; S.sel = p.i; }
    raise(S, p);
    const sh = shapeP(p);
    if (!p.onGrid) {
      const gx = Math.round((S.F.w - sh.w) / 2), gy = Math.round((S.F.h - sh.h) / 2);
      setGrid(S, p, gx, gy);
    } else {
      const gx = U.clamp(p.gx + dx, -sh.w + 1, S.F.w - 1), gy = U.clamp(p.gy + dy, -sh.h + 1, S.F.h - 1);
      setGrid(S, p, gx, gy);
    }
    p.placed = false;
    if (fits(S, p, p.gx, p.gy)) placeDone(g, S, p);
    else if (!g.demo) g.sfx('tick');
  }
  function cycleSel(S, d) {
    const n = S.pieces.length;
    let k = S.sel < 0 ? (d > 0 ? -1 : 0) : S.sel;
    for (let t = 0; t < n; t++) {
      k = (k + d + n) % n;
      if (!S.pieces[k].placed) { S.sel = k; return; }
    }
    S.sel = (S.sel + d + n) % n;
  }

  // ----- בדיקת פגיעה בחלק -----
  function pieceAt(S, x, y) {
    for (let k = S.order.length - 1; k >= 0; k--) {
      const p = S.pieces[S.order[k]], sh = shapeP(p);
      const lx = (x - p.cx) / S.u + sh.w / 2, ly = (y - p.cy) / S.u + sh.h / 2;
      if (inPoly(lx, ly, sh.poly)) return p;
      // שוליים קטנים לחלקים קטנים — קל יותר לתפוס במגע
      if (lx > -0.15 && ly > -0.15 && lx < sh.w + 0.15 && ly < sh.h + 0.15 && (p.t === 'S' || p.t === 'M')) {
        for (const [ox, oy] of [[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]) if (inPoly(lx + ox, ly + oy, sh.poly)) return p;
      }
    }
    return null;
  }

  // ----- עולם -----
  function stepWorld(g, S) {
    S.t++;
    if (S.pressT > 0) S.pressT--;
    for (const p of S.pieces) {
      if (!(S.drag && S.drag.p === p)) { p.cx += (p.tx - p.cx) * 0.28; p.cy += (p.ty - p.cy) * 0.28; }
      p.ra *= 0.72; if (Math.abs(p.ra) < 0.01) p.ra = 0;
      p.fs += (1 - p.fs) * 0.3;
      p.pop *= 0.88; p.glow *= 0.97;
    }
    const fx = S.fox;
    fx.happy = Math.max(0, fx.happy - 1 / 60);
    fx.hop = Math.max(0, fx.hop - 0.025);
    if (S.won && S.t % 40 === 0) fx.hop = 1;
    fx.blink = (S.t % 200) < 7 ? 1 : 0;
    const tgt = S.drag ? U.clamp((S.drag.p.cx - 70) / 300, -1, 1) : 0;
    fx.look += (tgt - fx.look) * 0.1;
    if (S.won) S.winT++;
  }

  function botStep(g) {
    const S = g.s;
    if (!S || S.won) return;
    if (--S.botT > 0) return;
    S.botT = g.demo ? 55 : 24;
    doHint(g, S, true);
  }

  function hud(g) {
    const S = g.s;
    g.hud([[g.t('level'), g.level + ' / ' + LEVELS], ['', figName(g, S.fi)], [g.t('time'), clock(S.time)], [g.t('hints'), S.hints]]);
  }

  // ============================================================
  //  ציור
  // ============================================================
  function drawBackdrop(ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#4b3f8f'); gr.addColorStop(1, '#2c2565');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // משולשים צפים ברקע
    const tris = [[0.08, 0.12, 30, 0.3], [0.93, 0.9, 44, 1.2], [0.6, 0.06, 18, 2.1], [0.3, 0.95, 26, 0.8], [0.97, 0.35, 20, 2.6], [0.02, 0.7, 34, 1.7]];
    for (const [x, y, s, a] of tris) {
      ctx.save(); ctx.translate(x * w, y * h); ctx.rotate(a + (t || 0) * 0.002);
      ctx.beginPath(); ctx.moveTo(-s, s * 0.6); ctx.lineTo(s, s * 0.6); ctx.lineTo(0, -s); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 26; i++) { const x = (i * 197.3) % w, y = (i * 83.7 + 40) % h; ctx.fillRect(x, y, 2, 2); }
  }

  function piecePath(ctx, sh, u) {
    ctx.beginPath();
    sh.poly.forEach(([x, y], k) => (k ? ctx.lineTo(x * u - sh.w * u / 2, y * u - sh.h * u / 2) : ctx.moveTo(x * u - sh.w * u / 2, y * u - sh.h * u / 2)));
    ctx.closePath();
  }

  function drawPiece(ctx, S, p, u, opt) {
    const sh = shapeP(p);
    const lifted = S.drag && S.drag.p === p;
    ctx.save();
    ctx.translate(p.cx, p.cy);
    if (S.won) { const ph = S.winT * 0.1 - p.i * 0.45; if (ph > 0 && ph < Math.PI) ctx.translate(0, -Math.sin(ph) * 10); }
    const sc = 1 + p.pop * 0.08 + (lifted ? 0.04 : 0);
    ctx.rotate(p.ra); ctx.scale(sc * p.fs, sc);
    // צל
    ctx.save(); ctx.translate(lifted ? 7 : p.placed ? 2 : 4, lifted ? 9 : p.placed ? 3 : 5);
    piecePath(ctx, sh, u); ctx.fillStyle = 'rgba(10,6,40,' + (p.placed ? 0.25 : 0.35) + ')'; ctx.fill();
    ctx.restore();
    piecePath(ctx, sh, u);
    const c = COL[p.i];
    const gr = ctx.createLinearGradient(0, -sh.h * u / 2, 0, sh.h * u / 2);
    gr.addColorStop(0, U.shade(c, 0.22)); gr.addColorStop(1, U.shade(c, -0.12));
    ctx.globalAlpha = p.onGrid && !p.placed && !lifted ? 0.8 : 1;
    ctx.fillStyle = gr; ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = U.shade(c, -0.38); ctx.lineWidth = 2; ctx.stroke();
    // הברקה פנימית
    ctx.save(); piecePath(ctx, sh, u); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 5; ctx.translate(2, 2); piecePath(ctx, sh, u); ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
    if (p.onGrid && !p.placed && !lifted) { piecePath(ctx, sh, u); ctx.setLineDash([6, 5]); ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]); }
    if (opt.sel) {
      piecePath(ctx, sh, u); ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 + Math.sin(S.t * 0.15) * 0.25) + ')'; ctx.lineWidth = 4; ctx.stroke();
    }
    if (p.glow > 0.05) { piecePath(ctx, sh, u); ctx.strokeStyle = 'rgba(255,240,120,' + p.glow + ')'; ctx.lineWidth = 8 * p.glow + 2; ctx.stroke(); }
    ctx.restore();
  }

  function drawFigure(ctx, S, F, bx, by, u, win, t) {
    // צללית: מציירים את כל חלקי הפתרון באותו צבע (בלי קווי תפר)
    ctx.save();
    ctx.translate(bx, by);
    const col = win ? '#ffe9a8' : '#2a2357';
    for (const pass of [0, 1]) {
      for (const e of F.sol) {
        const sh = shapeOf(e.t, e.r, e.f);
        ctx.beginPath(); sh.poly.forEach(([x, y], k) => (k ? ctx.lineTo((x + e.x) * u, (y + e.y) * u) : ctx.moveTo((x + e.x) * u, (y + e.y) * u))); ctx.closePath();
        if (pass === 0) { ctx.strokeStyle = win ? 'rgba(255,220,120,.6)' : 'rgba(255,255,255,.45)'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke(); }
        else { ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke(); }
      }
    }
    // נקודות רשת עדינות בתוך הצללית
    if (!win) {
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      for (let y = 0; y <= F.h; y++) for (let x = 0; x <= F.w; x++) {
        let inside = false;
        for (const k of [((y) * 64 + x) * 4, ((y - 1) * 64 + x - 1) * 4 + 2, ((y) * 64 + x - 1) * 4 + 1, ((y - 1) * 64 + x) * 4 + 3]) if (F.set.has(k)) inside = true;
        if (inside) { ctx.beginPath(); ctx.arc(x * u, y * u, 1.8, 0, 6.3); ctx.fill(); }
      }
    }
    ctx.restore();
  }

  function drawFox(ctx, x, y, s, fx, t) {
    ctx.save();
    ctx.translate(x, y - Math.abs(Math.sin(fx.hop * Math.PI)) * 18 * s);
    ctx.scale(s, s);
    // זנב
    const wag = Math.sin(t * (fx.happy > 0 ? 0.3 : 0.06)) * 0.25;
    ctx.save(); ctx.translate(18, 24); ctx.rotate(-0.35 + wag);
    ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(60, -26); ctx.lineTo(36, 10); ctx.closePath(); ctx.fillStyle = '#ff8c42'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(60, -26); ctx.lineTo(46, -2); ctx.lineTo(42, -15); ctx.closePath(); ctx.fillStyle = '#fff4e0'; ctx.fill();
    ctx.restore();
    // גוף (משולש)
    ctx.beginPath(); ctx.moveTo(-34, 30); ctx.lineTo(40, 30); ctx.lineTo(4, -22); ctx.closePath(); ctx.fillStyle = '#f97b2f'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, 30); ctx.lineTo(20, 30); ctx.lineTo(6, 4); ctx.closePath(); ctx.fillStyle = '#fff4e0'; ctx.fill();
    // ראש
    ctx.save(); ctx.translate(2 + fx.look * 4, -34); ctx.rotate(fx.happy > 0 ? Math.sin(t * 0.25) * 0.08 : 0);
    ctx.beginPath(); ctx.moveTo(-30, -14); ctx.lineTo(-20, -44); ctx.lineTo(-6, -18); ctx.closePath(); ctx.fillStyle = '#f97b2f'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(30, -14); ctx.lineTo(20, -44); ctx.lineTo(6, -18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-22, -22); ctx.lineTo(-19, -36); ctx.lineTo(-12, -22); ctx.closePath(); ctx.fillStyle = '#5a2a14'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(22, -22); ctx.lineTo(19, -36); ctx.lineTo(12, -22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-34, -18); ctx.lineTo(34, -18); ctx.lineTo(0, 22); ctx.closePath(); ctx.fillStyle = '#ff8c42'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-34, -18); ctx.lineTo(-6, -4); ctx.lineTo(0, 22); ctx.closePath(); ctx.fillStyle = '#fff4e0'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(34, -18); ctx.lineTo(6, -4); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill();
    // עיניים
    ctx.fillStyle = '#2b1a10';
    if (fx.happy > 0.3) {
      ctx.lineWidth = 3; ctx.strokeStyle = '#2b1a10'; ctx.lineCap = 'round';
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 12 + fx.look * 2, -6, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    } else if (fx.blink) {
      ctx.fillRect(-17 + fx.look * 2, -7, 10, 2.5); ctx.fillRect(7 + fx.look * 2, -7, 10, 2.5);
    } else {
      for (const sx of [-1, 1]) { U.circle(ctx, sx * 12 + fx.look * 3, -6, 4.2); ctx.fill(); U.circle(ctx, sx * 12 + fx.look * 3 + 1.5, -7.5, 1.4); ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillStyle = '#2b1a10'; }
    }
    ctx.beginPath(); ctx.moveTo(-5, 15); ctx.lineTo(5, 15); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill();
    // לחיים
    ctx.fillStyle = 'rgba(255,120,140,.45)'; U.circle(ctx, -20, 4, 4.5); ctx.fill(); U.circle(ctx, 20, 4, 4.5); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawIcon(ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart' || id === 'rotR' || id === 'rotL') {
      if (id === 'rotL') ctx.scale(-1, 1);
      ctx.lineWidth = s * 0.13;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.32, -Math.PI * 0.35, Math.PI * (id === 'restart' ? 1.35 : 0.95)); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.32, ay = Math.sin(a) * s * 0.32;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.2, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.2); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
      if (id !== 'restart') { ctx.beginPath(); ctx.moveTo(-s * 0.13, s * 0.1); ctx.lineTo(s * 0.13, s * 0.1); ctx.lineTo(-s * 0.13, -s * 0.14); ctx.closePath(); ctx.fill(); }
    } else if (id === 'hint') {
      U.circle(ctx, 0, -s * 0.08, s * 0.26); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.12, s * 0.24, s * 0.11);
      U.rr(ctx, -s * 0.1, s * 0.26, s * 0.2, s * 0.07, s * 0.03); ctx.fill();
    } else if (id === 'flip') {
      ctx.beginPath(); ctx.moveTo(-s * 0.06, -s * 0.3); ctx.lineTo(-s * 0.06, s * 0.26); ctx.lineTo(-s * 0.4, s * 0.26); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(s * 0.06, -s * 0.3); ctx.lineTo(s * 0.06, s * 0.26); ctx.lineTo(s * 0.4, s * 0.26); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1; ctx.lineWidth = s * 0.05; ctx.setLineDash([s * 0.06, s * 0.06]);
      ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.lineTo(0, s * 0.4); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }
  function drawKey(g, ctx, b, hot, down) {
    const dy = down ? 3 : 0;
    U.rr(ctx, b.x, b.y + 4, b.w, b.h, 14); ctx.fillStyle = 'rgba(10,6,40,.4)'; ctx.fill();
    U.rr(ctx, b.x, b.y + dy, b.w, b.h, 14);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#ffffff' : '#fffaf0'); gr.addColorStop(1, hot ? '#ffeec2' : '#e8dcc6');
    ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = '#b6a3e0'; ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy, Math.min(b.w, b.h) * 0.7, '#3b2f7a');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w - 10, b.y + b.h - 10 + dy, { size: 11, weight: 800, color: '#8f7cc9' });
  }

  function drawScene(g, ctx, S, opts) {
    opts = opts || {};
    drawBackdrop(ctx, W, H, S.t);
    // כרטיס הצללית
    U.rr(ctx, CARD.x, CARD.y + 6, CARD.w, CARD.h, 22); ctx.fillStyle = 'rgba(10,6,40,.35)'; ctx.fill();
    U.rr(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 22);
    const cg = ctx.createLinearGradient(0, CARD.y, 0, CARD.y + CARD.h);
    cg.addColorStop(0, '#fff8e8'); cg.addColorStop(1, '#f3e4c8');
    ctx.fillStyle = cg; ctx.fill();
    ctx.strokeStyle = '#e2c99a'; ctx.lineWidth = 3; ctx.stroke();
    // שם הצורה
    const name = figName(g, S.fi);
    U.rr(ctx, CARD.x + CARD.w / 2 - 110, CARD.y + 10, 220, 34, 17); ctx.fillStyle = S.won ? '#ffca3a' : '#5b4bb7'; ctx.fill();
    g.text(ctx, name, CARD.x + CARD.w / 2, CARD.y + 28, { size: 20, weight: 900, color: S.won ? '#3b2f7a' : '#ffffff', maxW: 200 });
    drawFigure(ctx, S, S.F, S.bx, S.by, S.u, S.won && S.winT > 0, S.t);
    if (!opts.noFox) drawFox(ctx, 60, CARD.y + CARD.h - 34, 0.62, S.fox, S.t);
    // מגש החלקים
    if (!opts.noTray) {
      U.rr(ctx, TRAY.x, TRAY.y, TRAY.w, TRAY.h, 22); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
      for (let k = 0; k < 7; k++) {
        const p = S.pieces[k];
        if (p.placed || p.onGrid) { ctx.fillStyle = 'rgba(255,255,255,.1)'; U.circle(ctx, SLOT[k][0], SLOT[k][1], 6); ctx.fill(); }
      }
      for (const b of BTN) drawKey(g, ctx, b, S.hoverBtn === b.id, S.press === b.id && S.pressT > 0);
    }
    // החלקים — לפי סדר השכבות
    for (const i of S.order) drawPiece(ctx, S, S.pieces[i], S.u, { sel: i === S.sel && !S.won && !g.demo });
  }

  // ============================================================
  //  טקסטים
  // ============================================================
  const T = {
    he: { title: 'שבעת החלקים', help: ['מלא את הצללית הכהה בעזרת כל 7 החלקים', 'גרור חלק אל הצללית — כשהוא מתאים הוא נצמד למקום', 'לחיצה על חלק מסובבת אותו. הכפתורים ↺ ↻ מסובבים, ⇋ הופך', 'מקלדת: 1–7 או Tab בוחרים חלק, חצים מזיזים, Q/E סיבוב, F היפוך, H רמז, R מההתחלה'], helpTouch: ['מלא את הצללית הכהה בעזרת כל 7 החלקים', 'גרור חלק אל הצללית — כשהוא מתאים הוא נצמד', 'הקשה על חלק מסובבת אותו, והכפתורים מסובבים והופכים', 'בלי רמזים מקבלים 3 כוכבים!'], hints: 'רמזים', result: 'יצרת {n}! · רמזים: {h} · זמן: {t}', names: 'ריבוע|מלבן|משולש|טרפז|משושה|מקבילית|בית|חץ|טיל|אוהל|עץ אשוח|פטרייה|סירת מפרש|דג|מטרייה|דגל|איש|מכונית|חילזון|חתול|קומקום|ג׳ירפה|פפיון|ינשוף|סרטן|קאנו|צב|עטלף|מגף|ברק|אנפה|נחש|מטוס|מפרש|ספינה|שועל|ארנב|פטיש|שחף|רקדן' },
    en: { title: 'Seven Shapes', help: ['Fill the dark shape using all 7 pieces', 'Drag a piece onto the shape — it snaps into place when it fits', 'Click a piece to turn it. The ↺ ↻ buttons turn it, ⇋ flips it', 'Keys: 1–7 or Tab pick a piece, arrows move, Q/E turn, F flip, H hint, R restart'], helpTouch: ['Fill the dark shape using all 7 pieces', 'Drag a piece onto the shape — it snaps when it fits', 'Tap a piece to turn it; the buttons turn and flip it', 'No hints = 3 stars!'], hints: 'Hints', result: 'You made a {n}! · Hints: {h} · Time: {t}', names: 'Square|Rectangle|Triangle|Trapezoid|Hexagon|Parallelogram|House|Arrow|Rocket|Tent|Fir tree|Mushroom|Sailboat|Fish|Umbrella|Flag|Person|Car|Snail|Cat|Teapot|Giraffe|Bow tie|Owl|Crab|Canoe|Turtle|Bat|Boot|Lightning|Heron|Snake|Airplane|Sail|Ship|Fox|Rabbit|Hammer|Seagull|Dancer' },
    ar: { title: 'القطع السبع', help: ['املأ الشكل الداكن باستخدام القطع السبع كلها', 'اسحب قطعة إلى الشكل — تلتصق في مكانها عندما تناسبه', 'انقر على قطعة لتدويرها. الزران ↺ ↻ يدوّران و⇋ يقلب', 'المفاتيح: 1–7 أو Tab لاختيار قطعة، الأسهم للتحريك، Q/E تدوير، F قلب، H تلميح، R من جديد'], helpTouch: ['املأ الشكل الداكن باستخدام القطع السبع كلها', 'اسحب قطعة إلى الشكل — تلتصق عندما تناسبه', 'المس قطعة لتدويرها، والأزرار تدوّر وتقلب', 'بلا تلميحات تحصل على 3 نجوم!'], hints: 'التلميحات', result: 'صنعت {n}! · التلميحات: {h} · الوقت: {t}', names: 'مربع|مستطيل|مثلث|شبه منحرف|سداسي|متوازي أضلاع|بيت|سهم|صاروخ|خيمة|شجرة صنوبر|فطر|مركب شراعي|سمكة|مظلة|علم|إنسان|سيارة|حلزون|قطة|إبريق شاي|زرافة|ربطة فراشة|بومة|سلطعون|قارب كانو|سلحفاة|خفاش|حذاء طويل|برق|بلشون|ثعبان|طائرة|شراع|سفينة|ثعلب|أرنب|مطرقة|نورس|راقص' },
    es: { title: 'Siete Piezas', help: ['Llena la silueta oscura usando las 7 piezas', 'Arrastra una pieza a la silueta: se encaja cuando cabe', 'Haz clic en una pieza para girarla. Los botones ↺ ↻ giran y ⇋ voltea', 'Teclas: 1–7 o Tab eligen pieza, flechas mueven, Q/E giran, F voltea, H pista, R reiniciar'], helpTouch: ['Llena la silueta oscura usando las 7 piezas', 'Arrastra una pieza a la silueta: se encaja cuando cabe', 'Toca una pieza para girarla; los botones giran y voltean', '¡Sin pistas ganas 3 estrellas!'], hints: 'Pistas', result: '¡Formaste: {n}! · Pistas: {h} · Tiempo: {t}', names: 'Cuadrado|Rectángulo|Triángulo|Trapecio|Hexágono|Paralelogramo|Casa|Flecha|Cohete|Tienda|Abeto|Seta|Velero|Pez|Paraguas|Bandera|Persona|Coche|Caracol|Gato|Tetera|Jirafa|Pajarita|Búho|Cangrejo|Canoa|Tortuga|Murciélago|Bota|Rayo|Garza|Serpiente|Avión|Vela|Barco|Zorro|Conejo|Martillo|Gaviota|Bailarín' },
    fr: { title: 'Sept Pièces', help: ['Remplis la silhouette sombre avec les 7 pièces', 'Glisse une pièce sur la silhouette : elle s’emboîte quand elle va bien', 'Clique sur une pièce pour la tourner. Les boutons ↺ ↻ tournent, ⇋ retourne', 'Clavier : 1–7 ou Tab choisissent, flèches déplacent, Q/E tournent, F retourne, H indice, R recommencer'], helpTouch: ['Remplis la silhouette sombre avec les 7 pièces', 'Glisse une pièce sur la silhouette : elle s’emboîte quand elle va bien', 'Touche une pièce pour la tourner ; les boutons tournent et retournent', 'Sans indice : 3 étoiles !'], hints: 'Indices', result: 'Tu as fait : {n} ! · Indices : {h} · Temps : {t}', names: 'Carré|Rectangle|Triangle|Trapèze|Hexagone|Parallélogramme|Maison|Flèche|Fusée|Tente|Sapin|Champignon|Voilier|Poisson|Parapluie|Drapeau|Bonhomme|Voiture|Escargot|Chat|Théière|Girafe|Nœud papillon|Hibou|Crabe|Canoë|Tortue|Chauve-souris|Botte|Éclair|Héron|Serpent|Avion|Voile|Navire|Renard|Lapin|Marteau|Mouette|Danseur' },
    pt: { title: 'Sete Peças', help: ['Preencha a silhueta escura usando as 7 peças', 'Arraste uma peça para a silhueta — ela se encaixa quando cabe', 'Clique numa peça para girá-la. Os botões ↺ ↻ giram e ⇋ vira', 'Teclas: 1–7 ou Tab escolhem a peça, setas movem, Q/E giram, F vira, H dica, R recomeçar'], helpTouch: ['Preencha a silhueta escura usando as 7 peças', 'Arraste uma peça para a silhueta — ela se encaixa quando cabe', 'Toque numa peça para girá-la; os botões giram e viram', 'Sem dicas você ganha 3 estrelas!'], hints: 'Dicas', result: 'Você fez: {n}! · Dicas: {h} · Tempo: {t}', names: 'Quadrado|Retângulo|Triângulo|Trapézio|Hexágono|Paralelogramo|Casa|Flecha|Foguete|Barraca|Pinheiro|Cogumelo|Veleiro|Peixe|Guarda-chuva|Bandeira|Pessoa|Carro|Caracol|Gato|Bule|Girafa|Gravata-borboleta|Coruja|Caranguejo|Canoa|Tartaruga|Morcego|Bota|Raio|Garça|Cobra|Avião|Vela|Navio|Raposa|Coelho|Martelo|Gaivota|Dançarino' },
    ru: { title: 'Семь фигур', help: ['Заполни тёмный силуэт всеми 7 фигурами', 'Перетащи фигуру на силуэт — она встанет на место, если подходит', 'Щёлкни по фигуре, чтобы повернуть её. Кнопки ↺ ↻ поворачивают, ⇋ переворачивает', 'Клавиши: 1–7 или Tab — выбор, стрелки — сдвиг, Q/E — поворот, F — переворот, H — подсказка, R — заново'], helpTouch: ['Заполни тёмный силуэт всеми 7 фигурами', 'Перетащи фигуру на силуэт — она встанет на место, если подходит', 'Коснись фигуры, чтобы повернуть её; кнопки поворачивают и переворачивают', 'Без подсказок — 3 звезды!'], hints: 'Подсказки', result: 'Получилось: {n}! · Подсказок: {h} · Время: {t}', names: 'Квадрат|Прямоугольник|Треугольник|Трапеция|Шестиугольник|Параллелограмм|Домик|Стрелка|Ракета|Палатка|Ёлка|Гриб|Парусник|Рыбка|Зонтик|Флаг|Человечек|Машина|Улитка|Кот|Чайник|Жираф|Бабочка|Сова|Краб|Каноэ|Черепаха|Летучая мышь|Сапог|Молния|Цапля|Змея|Самолёт|Парус|Корабль|Лиса|Кролик|Молоток|Чайка|Танцор' },
    de: { title: 'Sieben Teile', help: ['Fülle die dunkle Form mit allen 7 Teilen', 'Zieh ein Teil auf die Form — es rastet ein, wenn es passt', 'Klicke ein Teil an, um es zu drehen. ↺ ↻ drehen, ⇋ spiegelt', 'Tasten: 1–7 oder Tab wählen, Pfeile schieben, Q/E drehen, F spiegeln, H Tipp, R neu'], helpTouch: ['Fülle die dunkle Form mit allen 7 Teilen', 'Zieh ein Teil auf die Form — es rastet ein, wenn es passt', 'Tippe ein Teil an, um es zu drehen; die Knöpfe drehen und spiegeln', 'Ohne Tipps gibt es 3 Sterne!'], hints: 'Tipps', result: 'Geschafft: {n}! · Tipps: {h} · Zeit: {t}', names: 'Quadrat|Rechteck|Dreieck|Trapez|Sechseck|Parallelogramm|Haus|Pfeil|Rakete|Zelt|Tanne|Pilz|Segelboot|Fisch|Schirm|Fahne|Mensch|Auto|Schnecke|Katze|Teekanne|Giraffe|Fliege|Eule|Krabbe|Kanu|Schildkröte|Fledermaus|Stiefel|Blitz|Reiher|Schlange|Flugzeug|Segel|Schiff|Fuchs|Hase|Hammer|Möwe|Tänzer' },
  };

  const DEMO_FIGS = [13, 19, 35, 8, 30, 26];

  GK.register('tangram', {
    w: W, h: H, bg: '#3a3180', accent: '#ffca3a',
    levels: LEVELS,
    text: T,

    init(g) {
      g.s = makeState(g, g.demo ? DEMO_FIGS[Math.floor(Math.random() * DEMO_FIGS.length)] : g.level - 1);
      if (!g.demo) g.sfx('whoosh');
      hud(g);
    },
    step(g) {
      const S = g.s;
      if (!S.won) S.time += 1 / 60;
      stepWorld(g, S);
      hud(g);
    },
    idle(g) {
      const S = g.s;
      if (!S) return;
      stepWorld(g, S);
      if (g.state === 'menu') {
        botStep(g);
        if (S.won && S.winT > 160) g.s = makeState(g, DEMO_FIGS[(DEMO_FIGS.indexOf(S.fi) + 1) % DEMO_FIGS.length]);
      }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (c === 'KeyR') { press(g, BTN[1]); return; }
      if (S.won) return;
      const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[c];
      if (mv) { if (e.preventDefault) e.preventDefault(); kbMove(g, S, mv[0], mv[1]); return; }
      if (e.repeat) return;
      const dig = /^(Digit|Numpad)([1-7])$/.exec(c);
      if (dig) { S.sel = +dig[2] - 1; raise(S, S.pieces[S.sel]); g.sfx('tick'); return; }
      if (c === 'Tab' || c === 'BracketRight' || c === 'Space' || c === 'Enter') { if (e.preventDefault) e.preventDefault(); cycleSel(S, e.shiftKey ? -1 : 1); if (S.pieces[S.sel]) raise(S, S.pieces[S.sel]); g.sfx('tick'); return; }
      if (c === 'BracketLeft') { cycleSel(S, -1); g.sfx('tick'); return; }
      if (c === 'KeyQ') press(g, BTN[2]);
      else if (c === 'KeyE') press(g, BTN[3]);
      else if (c === 'KeyF') press(g, BTN[4]);
      else if (c === 'KeyH') press(g, BTN[0]);
      else if ((c === 'Backspace' || c === 'Delete') && S.pieces[S.sel]) { sendHome(S, S.pieces[S.sel]); g.sfx('whoosh'); }
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        if (S.drag && S.drag.id === p.id) {
          const d = S.drag, pc = d.p;
          d.moved += Math.abs(p.x - d.lx) + Math.abs(p.y - d.ly); d.lx = p.x; d.ly = p.y;
          pc.cx = pc.tx = U.clamp(p.x + d.ox, 10, W - 10); pc.cy = pc.ty = U.clamp(p.y + d.oy, 10, H - 10);
          return;
        }
        const b = btnAt(p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        return;
      }
      if (type === 'down') {
        const b = btnAt(p.x, p.y);
        if (b) { press(g, b); return; }
        if (S.won) return;
        const pc = pieceAt(S, p.x, p.y);
        if (!pc) { S.sel = -1; return; }
        S.sel = pc.i; raise(S, pc);
        S.drag = { p: pc, id: p.id, ox: pc.cx - p.x, oy: pc.cy - p.y, moved: 0, lx: p.x, ly: p.y, wasPlaced: pc.placed, gx: pc.gx, gy: pc.gy, button: p.button };
        pc.placed = false;
        g.sfx('tick');
        return;
      }
      if (type === 'up' && S.drag && S.drag.id === p.id) {
        const d = S.drag, pc = d.p;
        S.drag = null;
        if (S.won) return;
        if (d.moved < 10) {
          // הקשה: מסובבים את החלק במקום
          if (d.wasPlaced) { setGrid(S, pc, d.gx, d.gy); }
          rotate(g, S, pc, d.button === 2 ? -1 : 1);
          if (!pc.onGrid) trySnap(g, S, pc, 0.6);
          return;
        }
        if (!trySnap(g, S, pc, 0.62)) {
          pc.onGrid = false;
          // חלק שהושלך מחוץ לכרטיס ולמגש חוזר הביתה
          const inCard = pc.cx > CARD.x && pc.cx < CARD.x + CARD.w && pc.cy > CARD.y && pc.cy < CARD.y + CARD.h;
          const inTray = pc.cx > TRAY.x && pc.cx < TRAY.x + TRAY.w && pc.cy > TRAY.y && pc.cy < TRAY.y + TRAY.h + 20;
          if (inTray) sendHome(S, pc);
          else if (!inCard) { sendHome(S, pc); g.sfx('whoosh'); }
          else g.sfx('bounce');
        }
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawScene(g, ctx, S, { noTray: false });
    },

    cover(ctx, w, h, k) {
      drawBackdrop(ctx, w, h, 0);
      // צללית חתול שהושלמה בחלקה + חלקים מעופפים
      const F = figOf(13);
      const S = { t: 0, F, u: 78, won: false, winT: 0, drag: null, fox: { hop: 0, blink: 0, happy: 1, look: 0.3 } };
      S.u = 70;
      U.rr(ctx, 70, 34, 420, 472, 26); ctx.fillStyle = 'rgba(10,6,40,.35)'; ctx.fill();
      U.rr(ctx, 70, 28, 420, 472, 26);
      const cg = ctx.createLinearGradient(0, 28, 0, 500); cg.addColorStop(0, '#fff8e8'); cg.addColorStop(1, '#f3e4c8');
      ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = '#e2c99a'; ctx.lineWidth = 4; ctx.stroke();
      S.bx = 280 - F.w * S.u / 2; S.by = 270 - F.h * S.u / 2;
      drawFigure(ctx, S, F, S.bx, S.by, S.u, false, 0);
      const used = new Set();
      const ps = PT.map((t, i) => {
        const e = F.sol.find((e, j) => e.t === t && !used.has(j)); used.add(F.sol.indexOf(e));
        const p = { i, t, r: e.r, f: e.f, ra: 0, fs: 1, pop: 0, glow: 0, placed: true, onGrid: true };
        const sh = shapeP(p); p.cx = S.bx + (e.x + sh.w / 2) * S.u; p.cy = S.by + (e.y + sh.h / 2) * S.u;
        return p;
      });
      // שלושה חלקים עדיין באוויר
      const fly = { 0: [720, 150, -0.35], 5: [640, 380, 0.4], 6: [830, 330, -0.2] };
      S.pieces = ps;
      for (const p of ps) {
        if (fly[p.i]) continue;
        drawPiece(ctx, S, p, S.u, {});
      }
      for (const i of [0, 5, 6]) {
        const p = ps[i], [x, y, a] = fly[i];
        p.cx = x; p.cy = y; p.placed = false; p.onGrid = false; p.ra = a;
        drawPiece(ctx, S, p, S.u, { sel: i === 0 });
      }
      // חיצי תנועה
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.setLineDash([4, 14]);
      ctx.beginPath(); ctx.moveTo(660, 210); ctx.quadraticCurveTo(560, 200, 470, 230); ctx.stroke(); ctx.setLineDash([]);
      drawFox(ctx, 830, 470, 1.1, S.fox, 0);
    },

    dev: { figOf, shapeOf },
    devInfo: g => FIGS[g.s.fi][0] + ' placed=' + g.s.pieces.filter(p => p.placed).length + ' hints=' + g.s.hints + ' won=' + g.s.won,
  });
})();
