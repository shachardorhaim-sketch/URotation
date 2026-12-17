// ============================================================
//  בלוטים קופצים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  סוליטר יתדות: בלוט קופץ מעל בלוט שכן לחור ריק, והבלוט שמתחתיו נאסף לסל של הסנאי.
//  המטרה: להשאיר בלוט אחד בלבד. כמה צורות לוח (משולש, צלב, יהלום, ריבוע), ביטול מהלך, ושיא לכל לוח.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const BCX = 400, BCY = 318;
  const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const TRI = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]];

  // ----- צורות הלוח -----
  function boardDef(id) {
    const holes = [];
    let dirs = ORTH, empty, sp;
    if (id === 'tri') {
      dirs = TRI; sp = 80;
      for (let r = 0; r < 5; r++) for (let c = 0; c <= r; c++) holes.push({ gx: c, gy: r, x: BCX + (c - r / 2) * sp, y: BCY + (r - 8 / 3) * sp * 0.87 });
      empty = '0,0';
    } else if (id === 'cross') {
      sp = 64;
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if ((x >= 2 && x <= 4) || (y >= 2 && y <= 4)) holes.push({ gx: x, gy: y, x: BCX + (x - 3) * sp, y: BCY + (y - 3) * sp });
      empty = '3,3';
    } else if (id === 'diamond') {
      sp = 52;
      for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (Math.abs(x - 4) + Math.abs(y - 4) <= 4) holes.push({ gx: x, gy: y, x: BCX + (x - 4) * sp, y: BCY + (y - 4) * sp });
      empty = '4,4';
    } else {
      sp = 84;
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) holes.push({ gx: x, gy: y, x: BCX + (x - 2) * sp, y: BCY + (y - 2) * sp });
      empty = '2,1';
    }
    const idx = new Map(holes.map((h, i) => [h.gx + ',' + h.gy, i]));
    // לכל חור: רשימת הקפיצות האפשריות [מעל, אל]
    for (const h of holes) {
      h.jumps = [];
      for (const [dx, dy] of dirs) {
        const o = idx.get((h.gx + dx) + ',' + (h.gy + dy)), t = idx.get((h.gx + 2 * dx) + ',' + (h.gy + 2 * dy));
        if (o !== undefined && t !== undefined) h.jumps.push([o, t]);
      }
    }
    const center = id === 'tri' ? -1 : idx.get(empty);
    let r = 0;
    for (const h of holes) r = Math.max(r, Math.hypot(h.x - BCX, h.y - BCY));
    return { id, holes, sp, empty: idx.get(empty), center, radius: r + sp * 0.75 };
  }
  const BOARDS = {};
  const getBoard = id => BOARDS[id] || (BOARDS[id] = boardDef(id));

  // ----- מהלכים -----
  function movesFrom(S, i) {
    const out = [];
    if (!S.peg[i]) return out;
    for (const [o, t] of S.B.holes[i].jumps) if (S.peg[o] && !S.peg[t]) out.push({ from: i, over: o, to: t });
    return out;
  }
  function allMoves(S) { const out = []; for (let i = 0; i < S.peg.length; i++) if (S.peg[i]) out.push(...movesFrom(S, i)); return out; }
  const pegCount = S => S.peg.reduce((a, b) => a + b, 0);

  function select(g, i) {
    const S = g.s;
    if (i < 0 || S.anim || S.over) return;
    if (S.sel >= 0 && S.sel !== i) {
      const m = movesFrom(S, S.sel).find(m => m.to === i);
      if (m) return jump(g, m);
    }
    if (S.peg[i]) {
      if (S.sel === i) { S.sel = -1; return; }
      if (movesFrom(S, i).length) { S.sel = i; S.lift = 0; g.sfx('tick', { p: 1.2 }); }
      else { S.wob[i] = 1; g.sfx('error'); S.sel = -1; }
    } else S.sel = -1;
  }
  function jump(g, m) {
    const S = g.s;
    S.peg[m.from] = 0;
    S.anim = { m, t: 0 };
    S.sel = -1; S.cur = m.to;
    S.hist.push(m);
    g.sfx('jump', { p: 0.9 + Math.random() * 0.2 });
  }
  function land(g) {
    const S = g.s, m = S.anim.m, B = S.B;
    S.anim = null;
    S.peg[m.to] = 1; S.peg[m.over] = 0;
    S.squash[m.to] = 1;
    const o = B.holes[m.over];
    S.flying.push({ x: o.x, y: o.y, t: 0, tx: 104, ty: 476 });
    g.burst(o.x, o.y, { n: 14, color: ['#c8843f', '#7a4a1f', '#f2d19b'], speed: 3, life: 30 });
    g.sfx('pop', { p: 0.8 + Math.random() * 0.3 });
    const left = pegCount(S);
    g.score = left;
    if (!allMoves(S).length) finish(g);
  }
  function undo(g) {
    const S = g.s;
    if (S.anim || S.over || !S.hist.length) { if (!S.hist.length) g.sfx('error'); return; }
    const m = S.hist.pop();
    S.peg[m.from] = 1; S.peg[m.over] = 1; S.peg[m.to] = 0;
    S.sel = -1; S.cur = m.from; S.squash[m.from] = 1; S.squash[m.over] = 1;
    S.undos++;
    g.score = pegCount(S);
    g.sfx('whoosh');
  }
  function finish(g) {
    const S = g.s, left = pegCount(S);
    S.over = true;
    if (g.demo) return;
    const last = S.peg.indexOf(1);
    const centered = left === 1 && S.B.center >= 0 && last === S.B.center;
    const r = left === 1 ? 1 : left === 2 ? 2 : left <= 4 ? 3 : 4;
    const title = g.t('r' + r);
    if (left <= 2) { g.flash('#fff6c0', 0.25); for (let k = 0; k < 6; k++) g.burst(BCX + (k - 2.5) * 70, 200, { n: 20, color: ['#ffd84d', '#ffffff', '#c8843f', '#7ad45a'], speed: 6, life: 70, gravity: 0.15, dir: -Math.PI / 2, spread: 1.5, shape: 'square' }); }
    else g.msg(g.t('noMoves'), 1100, '#fff3c4');
    let text = g.t('pegsLeftTxt', { n: left });
    if (centered) text += ' · ' + g.t('centerBonus');
    g.after(left <= 2 ? 1.2 : 1.4, () => { if (g.s === S) g.end({ score: left, title, text, sound: left <= 2 ? 'win' : 'score' }); });
  }

  // ----- כפתורים על המסך -----
  const BTNS = [{ id: 'undo', x: 660, y: 280, w: 96, h: 86, key: 'U' }, { id: 'restart', x: 660, y: 388, w: 96, h: 86, key: 'R' }];
  const btnAt = (x, y) => BTNS.find(b => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4) || null;
  function pressBtn(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'undo') undo(g);
    else { g.sfx('click'); g.start(); }
  }
  function holeAt(S, x, y) {
    let best = -1, bd = S.B.sp * 0.5;
    S.B.holes.forEach((h, i) => { const d = Math.hypot(x - h.x, y - h.y); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function moveCursor(S, dx, dy) {
    const H0 = S.B.holes[S.cur];
    let best = -1, bs = 1e9;
    S.B.holes.forEach((h, i) => {
      if (i === S.cur) return;
      const vx = h.x - H0.x, vy = h.y - H0.y, along = vx * dx + vy * dy;
      if (along <= 4) return;
      const perp = Math.abs(vx * dy - vy * dx), sc = along + perp * 2.2;
      if (sc < bs) { bs = sc; best = i; }
    });
    if (best >= 0) S.cur = best;
  }

  // ----- ציור -----
  const LEAVES = [];
  (function () { const R = GK.U.seeded(9); for (let i = 0; i < 40; i++) LEAVES.push({ x: R(), y: R(), r: R() * 6, s: 8 + R() * 10, c: Math.floor(R() * 3), v: 0.2 + R() * 0.4 }); })();
  function drawForest(u, ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#8fd17a'); gr.addColorStop(0.55, '#5aa555'); gr.addColorStop(1, '#3d7a3f');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // עצים ברקע
    for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) * w / 6 + Math.sin(i * 7) * w * 0.04, tw = w * 0.035;
      ctx.fillStyle = 'rgba(70,45,25,.35)'; ctx.fillRect(x - tw / 2, 0, tw, h * 0.55);
      ctx.fillStyle = 'rgba(40,110,50,.35)'; u.circle(ctx, x, h * 0.06, w * 0.09); ctx.fill();
    }
    // דשא
    ctx.fillStyle = 'rgba(30,80,35,.35)';
    for (let i = 0; i < 60; i++) { const x = (i * 137 % 1000) / 1000 * w, y = h * 0.62 + (i * 71 % 100) / 100 * h * 0.38; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x, y - 12 - (i % 5) * 3); ctx.lineTo(x + 4, y); ctx.fill(); }
    // עלים נושרים
    const LC = ['#f2a93b', '#e86a3a', '#d9c245'];
    for (const L of LEAVES) {
      const y = ((L.y * h + t * 30 * L.v) % (h + 40)) - 20, x = L.x * w + Math.sin(t * L.v * 3 + L.r) * 20;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * L.v + L.r);
      ctx.fillStyle = LC[L.c]; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.ellipse(0, 0, L.s * 0.5 * w / 800, L.s * 0.25 * w / 800, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function drawStump(u, ctx, x, y, r) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 16, r, r * 0.97, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a24'; u.circle(ctx, x, y + 10, r); ctx.fill();
    const gr = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r);
    gr.addColorStop(0, '#f1cf98'); gr.addColorStop(1, '#d39a5a');
    ctx.fillStyle = gr; u.circle(ctx, x, y, r * 0.97); ctx.fill();
    ctx.strokeStyle = 'rgba(140,85,40,.3)'; ctx.lineWidth = 3;
    for (let k = 1; k < 7; k++) { ctx.beginPath(); ctx.ellipse(x + Math.sin(k) * 4, y + Math.cos(k * 1.3) * 3, r * k / 7.5, r * k / 7.8, k * 0.3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = '#8a5428'; ctx.lineWidth = r * 0.05; u.circle(ctx, x, y, r * 0.95); ctx.stroke();
  }
  function drawHole(u, ctx, x, y, r) {
    const gr = ctx.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r);
    gr.addColorStop(0, '#2c1608'); gr.addColorStop(1, '#5b3416');
    ctx.fillStyle = gr; u.circle(ctx, x, y, r); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,210,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  function drawAcorn(u, ctx, x, y, r, o) {
    o = o || {};
    ctx.save(); ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    const sq = o.squash || 0;
    ctx.scale(1 + sq * 0.15, 1 - sq * 0.15);
    if (o.shadow !== false) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(r * 0.1, r * 0.95 + (o.lift || 0), r * 0.8, r * 0.25, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.translate(0, -(o.lift || 0));
    if (o.glow) { ctx.shadowColor = '#fff27a'; ctx.shadowBlur = 24; }
    // גוף הבלוט
    ctx.beginPath(); ctx.moveTo(-r * 0.78, -r * 0.1);
    ctx.bezierCurveTo(-r * 0.8, r * 0.6, -r * 0.3, r * 0.95, 0, r * 1.05);
    ctx.bezierCurveTo(r * 0.3, r * 0.95, r * 0.8, r * 0.6, r * 0.78, -r * 0.1);
    ctx.closePath();
    const gr = ctx.createLinearGradient(-r, 0, r, 0);
    gr.addColorStop(0, '#9b5a26'); gr.addColorStop(0.35, '#d8914a'); gr.addColorStop(1, '#8a4c1e');
    ctx.fillStyle = gr; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,240,200,.35)'; ctx.beginPath(); ctx.ellipse(-r * 0.32, r * 0.2, r * 0.12, r * 0.35, 0.2, 0, Math.PI * 2); ctx.fill();
    // הכובע
    ctx.beginPath(); ctx.ellipse(0, -r * 0.18, r * 0.92, r * 0.5, 0, Math.PI, Math.PI * 2); ctx.lineTo(r * 0.92, -r * 0.1); ctx.quadraticCurveTo(0, r * 0.08, -r * 0.92, -r * 0.1); ctx.closePath();
    ctx.fillStyle = '#6b4220'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(40,20,5,.45)'; ctx.lineWidth = 1.5;
    for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.25 - r * 0.4, -r * 0.8); ctx.lineTo(k * r * 0.25 + r * 0.4, r * 0.1); ctx.moveTo(k * r * 0.25 + r * 0.4, -r * 0.8); ctx.lineTo(k * r * 0.25 - r * 0.4, r * 0.1); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -r * 0.62); ctx.quadraticCurveTo(r * 0.05, -r * 0.85, r * 0.2, -r * 0.92); ctx.stroke();
    if (o.face) {
      ctx.fillStyle = '#2b1606';
      u.circle(ctx, -r * 0.25, r * 0.32, r * 0.08); ctx.fill(); u.circle(ctx, r * 0.25, r * 0.32, r * 0.08); ctx.fill();
      ctx.strokeStyle = '#2b1606'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.arc(0, r * 0.45, r * 0.14, 0.3, Math.PI - 0.3); ctx.stroke();
    }
    ctx.restore();
  }
  function drawSquirrel(u, ctx, x, y, s, t, happy) {
    ctx.save(); ctx.translate(x, y);
    const bob = Math.sin(t * 3) * s * 0.02;
    // זנב
    ctx.fillStyle = '#c86a2c';
    ctx.beginPath(); ctx.moveTo(-s * 0.15, s * 0.3);
    ctx.bezierCurveTo(-s * 0.9, s * 0.2, -s * 0.95, -s * 0.8, -s * 0.35, -s * 0.85 + Math.sin(t * 2) * s * 0.04);
    ctx.bezierCurveTo(-s * 0.1, -s * 0.9, -s * 0.05, -s * 0.55, -s * 0.35, -s * 0.5);
    ctx.bezierCurveTo(-s * 0.6, -s * 0.3, -s * 0.4, s * 0.1, -s * 0.1, s * 0.15);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8945a'; ctx.beginPath(); ctx.ellipse(-s * 0.55, -s * 0.45, s * 0.14, s * 0.3, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, bob);
    // גוף
    ctx.fillStyle = '#d27a3a'; ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.3, s * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6d3a8'; ctx.beginPath(); ctx.ellipse(s * 0.06, s * 0.2, s * 0.17, s * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    // ראש
    ctx.fillStyle = '#d27a3a'; u.circle(ctx, s * 0.06, -s * 0.36, s * 0.24); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.5); ctx.lineTo(-s * 0.06, -s * 0.74); ctx.lineTo(s * 0.06, -s * 0.54); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.54); ctx.lineTo(s * 0.22, -s * 0.76); ctx.lineTo(s * 0.28, -s * 0.48); ctx.fill();
    ctx.fillStyle = '#f6d3a8'; ctx.beginPath(); ctx.ellipse(s * 0.14, -s * 0.28, s * 0.13, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b1606';
    if (happy) { ctx.strokeStyle = '#2b1606'; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.arc(-s * 0.02, -s * 0.38, s * 0.04, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(s * 0.16, -s * 0.38, s * 0.04, Math.PI, 0); ctx.stroke(); }
    else { u.circle(ctx, -s * 0.02, -s * 0.38, s * 0.04); ctx.fill(); u.circle(ctx, s * 0.16, -s * 0.38, s * 0.04); ctx.fill(); }
    u.circle(ctx, s * 0.2, -s * 0.3, s * 0.035); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(s * 0.15, -s * 0.24, s * 0.04, s * 0.05); ctx.fillRect(s * 0.19, -s * 0.24, s * 0.04, s * 0.05);
    ctx.fillStyle = 'rgba(255,120,120,.5)'; u.circle(ctx, -s * 0.07, -s * 0.28, s * 0.04); ctx.fill();
    ctx.restore();
  }
  function drawBasket(u, ctx, x, y, s, n) {
    ctx.save(); ctx.translate(x, y);
    for (let i = 0; i < Math.min(n, 12); i++) drawAcorn(u, ctx, -s * 0.35 + (i % 4) * s * 0.23, -s * 0.12 - Math.floor(i / 4) * s * 0.14, s * 0.13, { shadow: false, rot: (i % 3 - 1) * 0.4 });
    ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.1); ctx.lineTo(s * 0.55, -s * 0.1); ctx.lineTo(s * 0.42, s * 0.35); ctx.lineTo(-s * 0.42, s * 0.35); ctx.closePath();
    ctx.fillStyle = '#b77b3e'; ctx.fill();
    ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-s * 0.5 + k * 0.02 * s, -s * 0.02 + k * s * 0.09); ctx.lineTo(s * 0.5 - k * 0.02 * s, -s * 0.02 + k * s * 0.09); ctx.stroke(); }
    ctx.restore();
    if (n > 0) u.text(ctx, String(n), x, y + s * 0.6, { size: 20, color: '#fff3c4', stroke: 'rgba(60,30,10,.6)', strokeW: 5, dir: 'ltr' });
  }
  function drawIcon(u, ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.13;
    if (id === 'undo') {
      ctx.beginPath(); ctx.arc(s * 0.05, s * 0.05, s * 0.3, -Math.PI * 0.95, Math.PI * 0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.42, -s * 0.2); ctx.lineTo(-s * 0.2, s * 0.06); ctx.lineTo(-s * 0.08, -s * 0.24); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.32, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.32, ay = Math.sin(a) * s * 0.32;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.18, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.18); ctx.lineTo(ax - s * 0.03, ay + s * 0.11); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  const T = {
    he: { title: 'בלוטים קופצים', tagline: 'קפצו מעל הבלוטים — והשאירו רק אחד!', help: ['בלוט קופץ מעל בלוט שכן אל חור ריק — והבלוט שמתחתיו נאסף לסל', 'לחצו על בלוט ואז על החור שאליו הוא קופץ (או גררו)', 'המטרה: להשאיר בלוט אחד בלבד. U — ביטול, R — מההתחלה', 'מקלדת: חצים להזזה, רווח לבחירה ולקפיצה'], helpTouch: ['בלוט קופץ מעל בלוט שכן אל חור ריק — והבלוט שמתחתיו נאסף לסל', 'הקישו על בלוט ואז על החור שאליו הוא קופץ (או גררו)', 'המטרה: להשאיר בלוט אחד בלבד. אפשר לבטל מהלך'], mode_tri: 'משולש', mode_cross: 'צלב', mode_diamond: 'יהלום', mode_square: 'ריבוע', pegs: 'בלוטים', r1: 'גאון! נשאר בלוט אחד!', r2: 'מצוין! כמעט מושלם', r3: 'יפה מאוד!', r4: 'אין יותר קפיצות', noMoves: 'אין יותר קפיצות!', pegsLeftTxt: 'נשארו {n} בלוטים', centerBonus: 'ובדיוק באמצע! 🌟', board: 'לוח' },
    en: { title: 'Acorn Hop', tagline: 'Jump over the acorns — leave just one!', help: ['An acorn hops over a neighbor into an empty hole — the one jumped goes to the basket', 'Click an acorn, then the hole it jumps to (or drag it)', 'Goal: leave only one acorn. U — undo, R — restart', 'Keys: arrows to move, Space to pick and jump'], helpTouch: ['An acorn hops over a neighbor into an empty hole — the one jumped goes to the basket', 'Tap an acorn, then the hole it jumps to (or drag it)', 'Goal: leave only one acorn. You can undo moves'], mode_tri: 'Triangle', mode_cross: 'Cross', mode_diamond: 'Diamond', mode_square: 'Square', pegs: 'Acorns', r1: 'Genius! Just one acorn left!', r2: 'Excellent! Almost perfect', r3: 'Very nice!', r4: 'No more jumps', noMoves: 'No more jumps!', pegsLeftTxt: '{n} acorns left', centerBonus: 'right in the middle! 🌟', board: 'Board' },
    ar: { title: 'قفز البلوط', tagline: 'اقفز فوق حبات البلوط — واترك واحدة فقط!', help: ['حبة بلوط تقفز فوق جارتها إلى حفرة فارغة — والتي قُفز فوقها تذهب إلى السلة', 'انقر على حبة ثم على الحفرة التي تقفز إليها (أو اسحبها)', 'الهدف: ترك حبة واحدة فقط. U — تراجع، R — من البداية', 'المفاتيح: الأسهم للتحرك، المسافة للاختيار والقفز'], helpTouch: ['حبة بلوط تقفز فوق جارتها إلى حفرة فارغة — والتي قُفز فوقها تذهب إلى السلة', 'المس حبة ثم الحفرة التي تقفز إليها (أو اسحبها)', 'الهدف: ترك حبة واحدة فقط. يمكنك التراجع'], mode_tri: 'مثلث', mode_cross: 'صليب', mode_diamond: 'معيّن', mode_square: 'مربع', pegs: 'البلوط', r1: 'عبقري! بقيت حبة واحدة!', r2: 'ممتاز! شبه مثالي', r3: 'جميل جداً!', r4: 'لا قفزات أخرى', noMoves: 'لا قفزات أخرى!', pegsLeftTxt: 'بقيت {n} حبات', centerBonus: 'وفي المنتصف تماماً! 🌟', board: 'اللوحة' },
    es: { title: 'Salta Bellotas', tagline: '¡Salta sobre las bellotas y deja solo una!', help: ['Una bellota salta sobre su vecina a un hueco vacío; la saltada va a la cesta', 'Haz clic en una bellota y luego en el hueco al que salta (o arrástrala)', 'Meta: dejar una sola bellota. U — deshacer, R — reiniciar', 'Teclas: flechas para moverte, Espacio para elegir y saltar'], helpTouch: ['Una bellota salta sobre su vecina a un hueco vacío; la saltada va a la cesta', 'Toca una bellota y luego el hueco al que salta (o arrástrala)', 'Meta: dejar una sola bellota. Puedes deshacer'], mode_tri: 'Triángulo', mode_cross: 'Cruz', mode_diamond: 'Rombo', mode_square: 'Cuadrado', pegs: 'Bellotas', r1: '¡Genio! ¡Solo queda una!', r2: '¡Excelente! Casi perfecto', r3: '¡Muy bien!', r4: 'No hay más saltos', noMoves: '¡No hay más saltos!', pegsLeftTxt: 'Quedan {n} bellotas', centerBonus: '¡justo en el centro! 🌟', board: 'Tablero' },
    fr: { title: 'Saute-Glands', tagline: 'Saute par-dessus les glands — n’en laisse qu’un !', help: ['Un gland saute par-dessus son voisin dans un trou vide ; celui sauté va dans le panier', 'Clique sur un gland puis sur le trou où il saute (ou fais-le glisser)', 'But : ne laisser qu’un seul gland. U — annuler, R — recommencer', 'Clavier : flèches pour bouger, Espace pour choisir et sauter'], helpTouch: ['Un gland saute par-dessus son voisin dans un trou vide ; celui sauté va dans le panier', 'Touche un gland puis le trou où il saute (ou fais-le glisser)', 'But : ne laisser qu’un seul gland. Tu peux annuler'], mode_tri: 'Triangle', mode_cross: 'Croix', mode_diamond: 'Losange', mode_square: 'Carré', pegs: 'Glands', r1: 'Génie ! Un seul gland !', r2: 'Excellent ! Presque parfait', r3: 'Très bien !', r4: 'Plus de sauts', noMoves: 'Plus de sauts possibles !', pegsLeftTxt: 'Il reste {n} glands', centerBonus: 'pile au centre ! 🌟', board: 'Plateau' },
    pt: { title: 'Pula Bolota', tagline: 'Pule sobre as bolotas e deixe só uma!', help: ['Uma bolota pula sobre a vizinha para um buraco vazio; a pulada vai para a cesta', 'Clique numa bolota e depois no buraco para onde ela pula (ou arraste)', 'Meta: deixar só uma bolota. U — desfazer, R — recomeçar', 'Teclas: setas para mover, Espaço para escolher e pular'], helpTouch: ['Uma bolota pula sobre a vizinha para um buraco vazio; a pulada vai para a cesta', 'Toque numa bolota e depois no buraco para onde ela pula (ou arraste)', 'Meta: deixar só uma bolota. Dá para desfazer'], mode_tri: 'Triângulo', mode_cross: 'Cruz', mode_diamond: 'Losango', mode_square: 'Quadrado', pegs: 'Bolotas', r1: 'Gênio! Só sobrou uma!', r2: 'Excelente! Quase perfeito', r3: 'Muito bem!', r4: 'Sem mais pulos', noMoves: 'Sem mais pulos!', pegsLeftTxt: 'Sobraram {n} bolotas', centerBonus: 'bem no meio! 🌟', board: 'Tabuleiro' },
    ru: { title: 'Прыг-жёлудь', tagline: 'Прыгай через жёлуди — оставь только один!', help: ['Жёлудь прыгает через соседа в пустую лунку, а тот, через кого прыгнули, — в корзинку', 'Нажми на жёлудь, потом на лунку, куда он прыгнет (или перетащи)', 'Цель: оставить один жёлудь. U — отменить, R — заново', 'Клавиши: стрелки — двигаться, пробел — выбрать и прыгнуть'], helpTouch: ['Жёлудь прыгает через соседа в пустую лунку, а тот, через кого прыгнули, — в корзинку', 'Нажми на жёлудь, потом на лунку, куда он прыгнет (или перетащи)', 'Цель: оставить один жёлудь. Ходы можно отменять'], mode_tri: 'Треугольник', mode_cross: 'Крест', mode_diamond: 'Ромб', mode_square: 'Квадрат', pegs: 'Жёлуди', r1: 'Гений! Остался один жёлудь!', r2: 'Отлично! Почти идеально', r3: 'Очень хорошо!', r4: 'Прыжков больше нет', noMoves: 'Прыжков больше нет!', pegsLeftTxt: 'Осталось жёлудей: {n}', centerBonus: 'точно в центре! 🌟', board: 'Поле' },
    de: { title: 'Eichel-Hüpfer', tagline: 'Spring über die Eicheln — lass nur eine übrig!', help: ['Eine Eichel springt über ihren Nachbarn in ein leeres Loch; die übersprungene kommt in den Korb', 'Klicke eine Eichel und dann das Loch, in das sie springt (oder zieh sie)', 'Ziel: nur eine Eichel übrig lassen. U — zurück, R — neu', 'Tasten: Pfeile zum Bewegen, Leertaste zum Wählen und Springen'], helpTouch: ['Eine Eichel springt über ihren Nachbarn in ein leeres Loch; die übersprungene kommt in den Korb', 'Tippe eine Eichel und dann das Loch, in das sie springt (oder zieh sie)', 'Ziel: nur eine Eichel übrig lassen. Züge lassen sich zurücknehmen'], mode_tri: 'Dreieck', mode_cross: 'Kreuz', mode_diamond: 'Raute', mode_square: 'Quadrat', pegs: 'Eicheln', r1: 'Genial! Nur eine Eichel übrig!', r2: 'Super! Fast perfekt', r3: 'Sehr schön!', r4: 'Keine Sprünge mehr', noMoves: 'Keine Sprünge mehr!', pegsLeftTxt: 'Noch {n} Eicheln', centerBonus: 'genau in der Mitte! 🌟', board: 'Brett' },
  };

  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    const b = g.getBest();
    g.hud([[g.t('pegs'), pegCount(S)], [g.t('best'), b === null ? '—' : b], [g.t('moves'), S.hist.length]]);
  }

  GK.register('peg-jump', {
    w: W, h: H, bg: '#5aa555', accent: '#ffcf6b',
    modes: [{ id: 'tri', label: 'mode_tri' }, { id: 'cross', label: 'mode_cross' }, { id: 'diamond', label: 'mode_diamond' }, { id: 'square', label: 'mode_square' }],
    lowerIsBetter: true,
    text: T,

    init(g) {
      const B = getBoard(g.demo ? 'cross' : g.mode || 'tri');
      const n = B.holes.length;
      const S = g.s = { B, peg: new Uint8Array(n).fill(1), sel: -1, cur: B.empty, anim: null, hist: [], over: false, t: 0, squash: new Float32Array(n), wob: new Float32Array(n), flying: [], lift: 0, undos: 0, press: null, pressT: 0, hoverBtn: null, drag: null, botT: 0, botPlan: null, kbd: false, collected: 0 };
      S.peg[B.empty] = 0;
      if (g.demo) {
        // בתפריט: חצי משחק כבר שוחק
        for (let k = 0; k < 9; k++) { const ms = allMoves(S); if (!ms.length) break; const m = ms[Math.floor(Math.random() * ms.length)]; S.peg[m.from] = 0; S.peg[m.over] = 0; S.peg[m.to] = 1; S.collected++; }
      }
      g.score = pegCount(S);
    },

    step(g) {
      const S = g.s;
      S.t++;
      if (S.pressT > 0) S.pressT--;
      S.lift = Math.min(1, S.lift + 0.15);
      for (let i = 0; i < S.squash.length; i++) { S.squash[i] = Math.max(0, S.squash[i] - 0.08); S.wob[i] = Math.max(0, S.wob[i] - 0.05); }
      if (S.anim) { S.anim.t += 1 / 18; if (S.anim.t >= 1) land(g); }
      for (let i = S.flying.length - 1; i >= 0; i--) { const f = S.flying[i]; f.t += 1 / 40; if (f.t >= 1) { S.flying.splice(i, 1); S.collected++; } }
      hud(g);
    },
    idle(g) { const S = g.s; if (S) S.t++; },

    // בוט לבדיקות: בוחר בלוט ואז קופץ איתו, דרך אותה פונקציית בחירה של השחקן
    bot(g) {
      const S = g.s;
      if (S.anim || S.over) return;
      if (++S.botT < 6) return;
      S.botT = 0;
      if (S.botPlan && S.sel === S.botPlan.from) { select(g, S.botPlan.to); S.botPlan = null; return; }
      const ms = allMoves(S);
      if (!ms.length) return;
      // מעדיף קפיצות לכיוון מרכז הלוח
      ms.sort((a, b) => Math.hypot(S.B.holes[a.to].x - BCX, S.B.holes[a.to].y - BCY) - Math.hypot(S.B.holes[b.to].x - BCX, S.B.holes[b.to].y - BCY) + (Math.random() - 0.5) * 120);
      S.botPlan = ms[0];
      S.sel = -1;
      select(g, ms[0].from);
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (c === 'KeyU' || c === 'KeyZ' || c === 'Backspace') { if (!e.repeat) pressBtn(g, BTNS[0]); return; }
      if (c === 'KeyR') { if (!e.repeat) pressBtn(g, BTNS[1]); return; }
      const d = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[c];
      if (d) { if (!S.kbd) { S.kbd = true; return; } moveCursor(S, d[0], d[1]); g.sfx('tick'); return; }
      if ((c === 'Space' || c === 'Enter' || c === 'NumpadEnter') && !e.repeat) { if (!S.kbd) { S.kbd = true; return; } select(g, S.cur); }
      if (c === 'Escape') S.sel = -1;
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        const b = btnAt(p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (p.kind === 'mouse') S.kbd = false;
        if (S.drag && p.down) { S.drag.x = p.x; S.drag.y = p.y; if (Math.hypot(p.x - S.drag.sx, p.y - S.drag.sy) > 12) S.drag.moved = true; }
        return;
      }
      if (type === 'down') {
        const b = btnAt(p.x, p.y);
        if (b) return pressBtn(g, b);
        const i = holeAt(S, p.x, p.y);
        if (i < 0) { S.sel = -1; return; }
        S.cur = i;
        const wasSel = S.sel;
        select(g, i);
        if (S.sel === i && wasSel !== i) S.drag = { from: i, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false };
        return;
      }
      if (type === 'up' && S.drag) {
        const d = S.drag; S.drag = null;
        if (!d.moved || S.sel !== d.from) return;
        const i = holeAt(S, p.x, p.y);
        if (i >= 0 && i !== d.from) select(g, i);
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S || !S.B) return;
      const B = S.B, t = S.t / 60, r = B.sp * 0.34;
      drawForest(g, ctx, W, H, t);
      drawStump(g, ctx, BCX, BCY, B.radius);
      const targets = S.sel >= 0 ? movesFrom(S, S.sel).map(m => m.to) : [];
      B.holes.forEach((h, i) => {
        drawHole(g, ctx, h.x, h.y, B.sp * 0.27);
        if (targets.includes(i)) {
          const a = 0.6 + 0.4 * Math.sin(S.t * 0.2);
          ctx.strokeStyle = 'rgba(140,255,120,' + a.toFixed(3) + ')'; ctx.lineWidth = 4;
          g.circle(ctx, h.x, h.y, B.sp * 0.33); ctx.stroke();
        }
      });
      // בלוטים
      B.holes.forEach((h, i) => {
        if (!S.peg[i] || (S.drag && S.drag.moved && S.drag.from === i)) return;
        const sel = i === S.sel, wob = S.wob[i];
        drawAcorn(g, ctx, h.x + (wob ? Math.sin(wob * 25) * 4 : 0), h.y - r * 0.15, r, { lift: sel ? 10 * S.lift : 0, glow: sel, squash: S.squash[i], face: g.demo && i % 5 === 0 });
      });
      if (S.drag && S.drag.moved && S.sel === S.drag.from) drawAcorn(g, ctx, S.drag.x, S.drag.y - 10, r * 1.1, { lift: 14, glow: true });
      // בלוט באמצע קפיצה
      if (S.anim) {
        const m = S.anim.m, a = B.holes[m.from], b = B.holes[m.to], e = GK.U.ease.inOut(S.anim.t);
        const ax = a.x + (b.x - a.x) * e, ay = a.y + (b.y - a.y) * e, lift = Math.sin(S.anim.t * Math.PI) * B.sp * 0.8;
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(ax, ay + r * 0.8, r * 0.8 * (1 - lift / B.sp * 0.4), r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
        drawAcorn(g, ctx, ax, ay - r * 0.15 - lift, r, { shadow: false, rot: (b.x - a.x >= 0 ? 1 : -1) * S.anim.t * Math.PI });
      }
      // בלוטים שעפים לסל
      for (const f of S.flying) {
        const e = GK.U.ease.inOut(f.t), x = f.x + (f.tx - f.x) * e, y = f.y + (f.ty - f.y) * e - Math.sin(f.t * Math.PI) * 140;
        drawAcorn(g, ctx, x, y, r * (1 - f.t * 0.45), { shadow: false, rot: f.t * 8 });
      }
      // סמן מקלדת
      if (S.kbd && g.state === 'play' && !S.over) {
        const h = B.holes[S.cur];
        ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.shadowColor = '#fff27a'; ctx.shadowBlur = 12; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(S.t * 0.15);
        g.circle(ctx, h.x, h.y, B.sp * 0.46); ctx.stroke(); ctx.restore();
      }
      // הסנאי והסל
      drawBasket(g, ctx, 104, 486, 80, S.collected);
      drawSquirrel(g, ctx, 98, 410, 100, t, S.over && pegCount(S) <= 2);
      if (!g.demo) {
        const left = pegCount(S);
        drawAcorn(g, ctx, 680, 110, 22, { shadow: false });
        g.text(ctx, String(left), 728, 116, { size: 50, color: '#fff8e0', stroke: 'rgba(60,30,10,.6)', strokeW: 7, dir: 'ltr' });
        g.text(ctx, g.t('pegs'), 708, 172, { size: 18, color: '#fff8e0', stroke: 'rgba(60,30,10,.5)', strokeW: 4 });
        for (const b of BTNS) {
          const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
          const dis = b.id === 'undo' && !S.hist.length;
          ctx.globalAlpha = dis ? 0.5 : 1;
          g.rr(ctx, b.x, b.y + 6, b.w, b.h, 20); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
          g.rr(ctx, b.x, b.y + dy, b.w, b.h, 20);
          const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
          gr.addColorStop(0, hot ? '#fff6dc' : '#ffeec4'); gr.addColorStop(1, hot ? '#f3cf86' : '#e3b46a');
          ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 3; ctx.stroke();
          drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.h * 0.62, '#6b3f1d');
          if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, color: '#7a4a1e', dir: 'ltr' });
          ctx.globalAlpha = 1;
        }
      }
    },

    cover(ctx, w, h, k) {
      drawForest(k, ctx, w, h, 4);
      const sx = w / W, B = getBoard('cross');
      ctx.save(); ctx.translate(w * 0.56 - BCX * 0.85 * sx, h * 0.52 - BCY * 0.85 * sx * 1); ctx.scale(0.85 * sx * 0.95, 0.85 * sx * 0.95);
      drawStump(k, ctx, BCX, BCY, B.radius);
      const R = GK.U.seeded(12), r = B.sp * 0.34;
      B.holes.forEach((hh, i) => { drawHole(k, ctx, hh.x, hh.y, B.sp * 0.27); });
      B.holes.forEach((hh, i) => { if (i !== B.empty && R() < 0.62 && i !== 10) drawAcorn(k, ctx, hh.x, hh.y - r * 0.15, r, { face: i % 7 === 0 }); });
      const a = B.holes[10];
      drawAcorn(k, ctx, a.x + B.sp, a.y - B.sp * 0.9, r * 1.1, { lift: 0, glow: true, rot: 0.5, shadow: false });
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 5; ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y - 20); ctx.quadraticCurveTo(a.x + B.sp, a.y - B.sp * 1.6, a.x + B.sp * 2, a.y - 20); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      drawSquirrel(k, ctx, w * 0.18, h * 0.6, 170, 1, true);
      drawBasket(k, ctx, w * 0.2, h * 0.8, 110, 7);
    },
  });
})();
