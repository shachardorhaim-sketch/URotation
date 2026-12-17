// ============================================================
//  פינבול המדוזות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  שולחן פינבול תת-ימי במבט מלמעלה: שתי סנפירים, מדוזות קופצות, כוכבי ים,
//  שלוש פנינים למעלה, מגלשת מים ותמנון שבולע את הכדור ויורק אותו.
//  3 כדורים, משימות שנדלקות אחת אחרי השנייה, ומכפיל שגדל עם כל משימה.
// ============================================================
(function () {
  const W = 560, H = 800, TAU = Math.PI * 2;
  const R = 10, SUB = 8, MAXV = 21;
  const CX = 280, CY = 270, ARC = 256;
  const FL = { len: 82, rest: 0.5, up: -0.46, upV: 0.34, downV: 0.16, r0: 11, r1: 6 };
  const PIV = [[155, 705], [365, 705]];
  const LANE_X = 516, LANE_Y = 781;
  const DIFF = [{ grav: 0.17, save: 8 }, { grav: 0.205, save: 5 }, { grav: 0.24, save: 3 }];
  const U = GK.U;
  const MISSIONS = [
    { id: 'jelly', need: 8 }, { id: 'stars', need: 1 }, { id: 'slide', need: 2 }, { id: 'pearls', need: 1 }, { id: 'octo', need: 1 }, { id: 'jelly', need: 14 }, { id: 'slide', need: 3 }, { id: 'stars', need: 2 },
  ];

  // ---------- השולחן ----------
  const segs = [];
  function wall(pts, o) { for (let i = 0; i < pts.length - 1; i++) segs.push(Object.assign({ x1: pts[i][0], y1: pts[i][1], x2: pts[i + 1][0], y2: pts[i + 1][1], e: 0.5 }, o || {})); }
  const arcPts = [];
  for (let k = 0; k <= 32; k++) { const a = Math.PI + k * Math.PI / 32; arcPts.push([CX + Math.cos(a) * ARC, CY + Math.sin(a) * ARC]); }
  wall([[24, 600], [24, 270]]);
  wall(arcPts);
  wall([[536, 270], [536, 800]]);
  wall([[496, 800], [496, 330]]);
  wall([[496, 792], [536, 792]], { e: 0.1 });
  wall([[24, 600], [160, 694]]);
  wall([[496, 600], [360, 694]]);
  // מקלעות (משולשים שבועטים)
  const SL = [[[64, 500], [64, 585], [122, 640]], [[456, 500], [456, 585], [398, 640]]];
  for (const [a, b, c] of SL) { wall([a, b, c], { e: 0.4 }); segs.push({ x1: a[0], y1: a[1], x2: c[0], y2: c[1], e: 0.5, kick: 6.5, sling: SL.indexOf(SL.find(s => s[0] === a)) }); }
  // מחיצות הנתיבים למעלה
  wall([[232, 46], [232, 108]], { e: 0.4 }); wall([[288, 46], [288, 108]], { e: 0.4 });
  const GATE = { x1: 496, y1: 330, x2: 536, y2: 284, e: 0.4, gate: true };
  const BUMPERS = [[185, 282], [335, 282], [260, 362]].map(([x, y], i) => ({ x, y, r: 25, i }));
  const TARGETS = [[438, 380], [450, 428], [460, 476]].map(([x, y], i) => ({ x, y, r: 14, i }));
  const LANES = [[205, 86], [260, 80], [315, 86]].map(([x, y], i) => ({ x, y, i }));
  const OCTO = { x: 260, y: 186 };
  const RAMP = [[58, 334], [44, 250], [70, 160], [140, 88], [260, 52], [380, 84], [446, 150], [476, 240], [482, 400], [478, 520], [476, 578]];
  const rampLen = (() => { let L = 0; for (let i = 1; i < RAMP.length; i++) L += Math.hypot(RAMP[i][0] - RAMP[i - 1][0], RAMP[i][1] - RAMP[i - 1][1]); return L; })();
  function rampAt(u) {
    let d = u * rampLen;
    for (let i = 1; i < RAMP.length; i++) {
      const a = RAMP[i - 1], b = RAMP[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= l) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l];
      d -= l;
    }
    return RAMP[RAMP.length - 1];
  }

  // ---------- פיזיקה ----------
  function flipTip(i, a) { const [px, py] = PIV[i]; return [px + Math.cos(a) * FL.len, py + Math.sin(a) * FL.len]; }
  function flipAngle(i, k) { return i === 0 ? FL.rest + (FL.up - FL.rest) * k : Math.PI - FL.rest - (FL.up - FL.rest) * k; }
  function closest(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
    const t = U.clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1);
    return [x1 + dx * t, y1 + dy * t, t];
  }
  function collideSeg(g, b, s) {
    const [qx, qy] = closest(b.x, b.y, s.x1, s.y1, s.x2, s.y2);
    let nx = b.x - qx, ny = b.y - qy;
    const d = Math.hypot(nx, ny);
    if (d >= R || d === 0) return false;
    nx /= d; ny /= d;
    b.x = qx + nx * R; b.y = qy + ny * R;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + s.e) * vn * nx; b.vy -= (1 + s.e) * vn * ny;
      if (s.kick && vn < -0.8) { b.vx += nx * s.kick; b.vy += ny * s.kick; slingHit(g, s); }
      else if (vn < -3) g.sfx('tick', { p: 0.5 });
    }
    return true;
  }
  function collideCircle(b, c, e, kick) {
    let nx = b.x - c.x, ny = b.y - c.y;
    const d = Math.hypot(nx, ny), rr = c.r + R;
    if (d >= rr || d === 0) return false;
    nx /= d; ny /= d;
    b.x = c.x + nx * rr; b.y = c.y + ny * rr;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; }
    if (kick) { b.vx += nx * kick; b.vy += ny * kick; }
    return true;
  }
  function collideFlipper(b, i, a, w) {
    const [px, py] = PIV[i], [tx, ty] = flipTip(i, a);
    const [qx, qy, t] = closest(b.x, b.y, px, py, tx, ty);
    const fr = FL.r0 + (FL.r1 - FL.r0) * t;
    let nx = b.x - qx, ny = b.y - qy;
    const d = Math.hypot(nx, ny);
    if (d >= R + fr || d === 0) return false;
    nx /= d; ny /= d;
    b.x = qx + nx * (R + fr); b.y = qy + ny * (R + fr);
    // מהירות פני הסנפיר בנקודת המגע (בפיקסלים לפריים)
    const sx = -w * (qy - py) * SUB, sy = w * (qx - px) * SUB;
    const rvx = b.vx - sx, rvy = b.vy - sy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { b.vx -= (1 + 0.3) * vn * nx; b.vy -= (1 + 0.3) * vn * ny; }
    return true;
  }

  // ---------- ניקוד ומשימות ----------
  function add(g, pts, x, y, col) {
    const S = g.s, v = pts * S.mult;
    g.score += v;
    if (x != null) g.float(x, y, '+' + v, { color: col || '#ffffff', size: v >= 1000 ? 24 : 18 });
  }
  function progress(g, id, n) {
    const S = g.s, M = MISSIONS[S.mi % MISSIONS.length];
    if (M.id !== id) return;
    S.mp = Math.min(M.need, S.mp + (n || 1));
    if (S.mp >= M.need) {
      S.done++; S.mult = Math.min(5, 1 + S.done);
      add(g, 5000, W / 2, 420, '#ffd84d');
      g.msg(g.t('missionDone') + ' ×' + S.mult, 1600, '#ffd84d');
      g.sfx('win'); g.flash('#ffd84d', 0.22);
      g.burst(W / 2, 420, { n: 40, color: ['#ffd84d', '#ff8fc8', '#7fe0ff', '#ffffff'], speed: 5, life: 50, gravity: 0.05 });
      S.mi++; S.mp = 0; S.lampT = 120;
    }
  }
  function slingHit(g, s) {
    const S = g.s;
    S.slingT[s.sling] = 10;
    add(g, 20);
    g.sfx('bounce', { p: 1.3 });
  }

  function newBall(g) {
    const S = g.s;
    S.ball = { x: LANE_X, y: LANE_Y, vx: 0, vy: 0, lane: true, ramp: -1, octo: 0, trail: [], still: 0 };
    S.gate = false; S.saveT = 0; S.plunge = 0;
  }
  function launch(g) {
    const S = g.s, b = S.ball;
    if (!b || !b.lane || S.over) return;
    b.lane = false; b.vy = -(19.5 + Math.random() * 1.8); b.vx = 0;
    S.plunge = 12; S.saveT = (DIFF[g.diff] || DIFF[1]).save * 60;
    g.sfx('whoosh'); g.sfx('jump', { p: 0.6 });
  }
  function drain(g) {
    const S = g.s;
    if (S.saveT > 0) {
      g.msg(g.t('saved'), 1200, '#7fe0ff'); g.sfx('power');
      newBall(g); return;
    }
    S.balls--;
    g.sfx('lose'); g.shake(6);
    if (S.balls <= 0) { S.ball = null; S.over = 80; return; }
    g.msg(g.t('ballN', { n: 4 - S.balls }), 1300, '#ffd84d');
    S.ball = null; S.waitBall = 70;
  }

  function physics(g, keysL, keysR) {
    const S = g.s, b = S.ball, gr = (DIFF[g.diff] || DIFF[1]).grav;
    // סנפירים
    const tgt = [keysL ? 1 : 0, keysR ? 1 : 0];
    const wv = [0, 0];
    for (let i = 0; i < 2; i++) {
      if (tgt[i] && S.fk[i] < 1 && !S.fUp[i]) { S.fUp[i] = true; g.sfx('click', { p: 0.6 }); }
      if (!tgt[i]) S.fUp[i] = false;
    }
    for (let st = 0; st < SUB; st++) {
      for (let i = 0; i < 2; i++) {
        const sp = (tgt[i] ? FL.upV : FL.downV) / SUB / Math.abs(FL.up - FL.rest);
        S.fk[i] = tgt[i] ? Math.min(1, S.fk[i] + sp) : Math.max(0, S.fk[i] - sp);
        const na = flipAngle(i, S.fk[i]);
        wv[i] = na - S.fa[i]; S.fa[i] = na;
      }
      if (!b || b.lane && b.y >= LANE_Y - 0.5 && b.vy >= 0 && b.vx === 0) continue;
      if (b.ramp >= 0 || b.octo > 0) continue;
      b.vy += gr / SUB;
      b.x += b.vx / SUB; b.y += b.vy / SUB;
      for (const s of segs) collideSeg(g, b, s);
      if (S.gate) collideSeg(g, b, GATE);
      for (const c of BUMPERS) if (collideCircle(b, c, 0.2, 8.5)) bumperHit(g, c);
      for (const c of TARGETS) if (collideCircle(b, c, 0.55, 0)) targetHit(g, c);
      collideFlipper(b, 0, S.fa[0], wv[0]);
      collideFlipper(b, 1, S.fa[1], wv[1]);
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > MAXV) { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
    }
  }
  function bumperHit(g, c) {
    const S = g.s;
    if (S.bumpT[c.i] > 4) return;
    S.bumpT[c.i] = 12;
    add(g, 100, c.x, c.y - 34, '#ff9ae0');
    g.sfx('bounce', { p: 1.6 + c.i * 0.15 });
    g.burst(c.x, c.y, { n: 8, color: ['#ff9ae0', '#ffffff', '#c59bff'], speed: 3, life: 20, gravity: 0 });
    progress(g, 'jelly');
  }
  function targetHit(g, c) {
    const S = g.s;
    if (S.tLit[c.i] || S.tReset > 0) return;
    S.tLit[c.i] = true;
    add(g, 250, c.x - 30, c.y, '#ffd84d');
    g.sfx('coin');
    if (S.tLit.every(Boolean)) {
      add(g, 1500, 430, 330, '#ffd84d'); g.sfx('power');
      progress(g, 'stars');
      S.tReset = 60;
    }
  }

  function sensors(g) {
    const S = g.s, b = S.ball;
    if (!b || b.lane) { if (b && b.lane && b.y < 300) b.lane = false; return; }
    if (!S.gate && b.x < 488 && b.y < 330) S.gate = true;
    if (b.ramp >= 0 || b.octo > 0) return;
    // נתיבי הפנינים
    for (const l of LANES) {
      const inside = Math.hypot(b.x - l.x, b.y - l.y) < 16;
      if (inside && !S.laneIn[l.i]) {
        S.laneIn[l.i] = true;
        if (!S.lLit[l.i]) { S.lLit[l.i] = true; add(g, 300, l.x, l.y + 30, '#bff4ff'); g.sfx('pop'); }
        if (S.lLit.every(Boolean)) { S.lLit = [false, false, false]; add(g, 1500, 260, 130, '#bff4ff'); g.sfx('power'); progress(g, 'pearls'); S.pearlFlash = 50; }
      } else if (!inside) S.laneIn[l.i] = false;
    }
    // מגלשה
    if (b.x > 30 && b.x < 92 && b.y > 300 && b.y < 350 && b.vy < -3) {
      b.ramp = 0; b.rampV = Math.max(0.011, Math.min(0.02, Math.hypot(b.vx, b.vy) / rampLen * 1.1));
      g.sfx('whoosh');
    }
    // התמנון
    if (S.octoCool <= 0 && Math.hypot(b.x - OCTO.x, b.y - OCTO.y) < 15 && Math.hypot(b.vx, b.vy) < 13) {
      b.octo = 70; b.x = OCTO.x; b.y = OCTO.y; b.vx = b.vy = 0;
      add(g, 1000, OCTO.x, OCTO.y - 40, '#ffb36b');
      g.sfx('pop', { p: 0.6 });
      progress(g, 'octo');
    }
  }
  function stepBall(g) {
    const S = g.s, b = S.ball;
    if (!b) return;
    if (b.ramp >= 0) {
      b.ramp += b.rampV;
      const [x, y] = rampAt(Math.min(1, b.ramp));
      b.vx = x - b.x; b.vy = y - b.y; b.x = x; b.y = y;
      if (b.ramp >= 1) {
        b.ramp = -1; b.vx = -0.4; b.vy = 3;
        add(g, 2000, 430, 540, '#7fe0ff'); g.sfx('score');
        progress(g, 'slide');
        S.rampFlash = 50;
      }
    } else if (b.octo > 0) {
      if (--b.octo === 0) {
        const a = Math.PI / 2 + U.rnd(-0.9, 0.9);
        b.vx = Math.cos(a) * 7.5; b.vy = Math.sin(a) * 7.5; S.octoCool = 50;
        g.sfx('shoot', { p: 0.7 });
        g.burst(OCTO.x, OCTO.y + 10, { n: 12, color: ['#bff4ff', '#ffffff'], speed: 2.5, life: 26, gravity: -0.02 });
      }
    }
    b.trail.push([b.x, b.y]); if (b.trail.length > 8) b.trail.shift();
    // תקוע? ניעור קטן
    if (!b.lane && b.ramp < 0 && !b.octo && Math.hypot(b.vx, b.vy) < 0.25) { if (++b.still > 200) { b.vy = -6; b.vx = U.rnd(-3, 3); b.still = 0; g.shake(5); } }
    else b.still = 0;
    // נפל בחזרה לנתיב השיגור — מחזירים אותו לקפיץ
    if (!b.lane && b.x > 498 && b.y > 700 && Math.abs(b.vy) < 1.5 && b.ramp < 0) { b.lane = true; b.x = LANE_X; b.y = LANE_Y; b.vx = 0; b.vy = 0; S.gate = false; }
    if (b.y > H + 20) drain(g);
  }

  // ---------- בוט ----------
  function botPlay(g) {
    const S = g.s, b = S.ball;
    S.bot = { l: false, r: false };
    S.ptrs.clear();
    if (!b) return;
    if (b.lane) { if (b.vy === 0 && ++S.botWait > 30) { S.botWait = 0; launch(g); } return; }
    if (b.ramp >= 0 || b.octo) return;
    for (let i = 0; i < 2; i++) {
      const [px] = PIV[i];
      const near = b.y > 640 && b.y < 735 && (i === 0 ? b.x < 262 && b.x > px - 20 : b.x > 258 && b.x < px + 20);
      if (S.botCool[i] > 0) { S.botCool[i]--; continue; }
      // מכים רק כשהכדור בתנועה לכיוון הסנפיר; כדור שנח על סנפיר מורם — משחררים ונותנים לו להתגלגל
      if (near && b.vy > 0.3 && S.botHold[i] === 0) S.botHold[i] = 10 + Math.floor(Math.random() * 4);
      if (S.botHold[i] > 0) { if (--S.botHold[i] === 0) S.botCool[i] = 12; if (i === 0) S.bot.l = true; else S.bot.r = true; }
    }
  }

  // ---------- ציור ----------
  function drawTable(ctx, S, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#0b3a6e'); gr.addColorStop(0.6, '#0e5a8a'); gr.addColorStop(1, '#1a7a9a');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // קרני אור
    ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 5; k++) { const x = 60 + k * 110 + Math.sin(t * 0.4 + k) * 20; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 50, 0); ctx.lineTo(x + 140, H); ctx.lineTo(x + 60, H); ctx.fill(); }
    ctx.restore();
    // חול ואצות
    ctx.fillStyle = '#e8c98a'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 760); ctx.quadraticCurveTo(W / 2, 735, W, 760); ctx.lineTo(W, H); ctx.fill();
    for (const [x, h, c] of [[40, 70, '#2fa36a'], [52, 50, '#5ad35a'], [480, 60, '#2fa36a'], [140, 30, '#ff7a8a'], [400, 34, '#ff9a5a']]) {
      ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, 780); ctx.quadraticCurveTo(x + Math.sin(t * 1.5 + x) * 10, 780 - h / 2, x + Math.sin(t * 1.2 + x) * 6, 780 - h); ctx.stroke();
    }
    // בועות
    if (S && S.bubbles) for (const bb of S.bubbles) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; U.circle(ctx, bb.x + Math.sin(t * 2 + bb.ph) * 4, bb.y, bb.r); ctx.stroke(); }
    // רצפת השולחן בתוך הקשת
    ctx.save();
    ctx.beginPath(); ctx.moveTo(24, 600); ctx.lineTo(24, CY); ctx.arc(CX, CY, ARC, Math.PI, TAU); ctx.lineTo(536, 800); ctx.lineTo(24, 800); ctx.closePath();
    ctx.fillStyle = 'rgba(120,220,255,.08)'; ctx.fill();
    ctx.restore();
    // נתיב השיגור
    ctx.fillStyle = 'rgba(0,30,60,.35)'; ctx.fillRect(496, 330, 40, 470);
  }
  function strokeWall(ctx, pts, w, c1, c2) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = c2; ctx.lineWidth = w + 4; ctx.stroke();
    ctx.strokeStyle = c1; ctx.lineWidth = w; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = w * 0.3; ctx.stroke();
  }
  function drawWalls(ctx, S) {
    strokeWall(ctx, [[24, 600], [24, 270]].concat(arcPts).concat([[536, 270], [536, 800]]), 9, '#ff8a6a', '#8a2a3a');
    strokeWall(ctx, [[496, 800], [496, 330]], 8, '#ff8a6a', '#8a2a3a');
    strokeWall(ctx, [[24, 600], [160, 694]], 8, '#ffb36b', '#8a4a2a');
    strokeWall(ctx, [[496, 600], [360, 694]], 8, '#ffb36b', '#8a4a2a');
    strokeWall(ctx, [[232, 46], [232, 108]], 6, '#ffd8a0', '#8a5a3a');
    strokeWall(ctx, [[288, 46], [288, 108]], 6, '#ffd8a0', '#8a5a3a');
    if (S && S.gate) strokeWall(ctx, [[GATE.x1, GATE.y1], [GATE.x2, GATE.y2]], 5, '#7fe0ff', '#1a5a8a');
    SL.forEach((tri, i) => {
      const lit = S && S.slingT[i] > 0;
      ctx.beginPath(); ctx.moveTo(tri[0][0], tri[0][1]); ctx.lineTo(tri[1][0], tri[1][1]); ctx.lineTo(tri[2][0], tri[2][1]); ctx.closePath();
      ctx.fillStyle = lit ? '#fff0a0' : '#ff6f9f'; ctx.fill();
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#8a1a4a'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tri[0][0] + (i ? -4 : 4), tri[0][1] + 8); ctx.lineTo(tri[2][0] + (i ? 6 : -6), tri[2][1] - 6); ctx.stroke();
    });
  }
  function drawJelly(ctx, x, y, r, lit, t, i) {
    ctx.save(); ctx.translate(x, y);
    const pulse = 1 + Math.sin(t * 3 + i) * 0.04 + (lit ? 0.12 : 0);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = lit ? '#fff0ff' : 'rgba(255,170,230,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.3, r * 0.2); ctx.quadraticCurveTo(k * r * 0.3 + Math.sin(t * 4 + k) * 5, r * 0.75, k * r * 0.33, r * 1.05); ctx.stroke(); }
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 2, 0, 0, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, lit ? '#fff0a0' : '#ff9ae0'); gr.addColorStop(1, lit ? '#ffb36b' : '#b04ab0');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, TAU); ctx.quadraticCurveTo(r, r * 0.35, 0, r * 0.3); ctx.quadraticCurveTo(-r, r * 0.35, -r, 0); ctx.fill();
    ctx.fillStyle = '#3a1040';
    for (const s of [-1, 1]) { U.circle(ctx, s * r * 0.32, -r * 0.15, r * 0.11); ctx.fill(); }
    ctx.strokeStyle = '#3a1040'; ctx.lineWidth = 2; ctx.beginPath();
    if (lit) U.circle(ctx, 0, r * 0.1, r * 0.1); else ctx.arc(0, r * 0.02, r * 0.14, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-r * 0.45, -r * 0.45, r * 0.16, r * 0.08, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawStarfish(ctx, x, y, r, lit, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t + x) * 0.15);
    if (lit) { ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 16; }
    ctx.fillStyle = lit ? '#ffd84d' : '#a86a4a'; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.5 : r * 1.15; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = lit ? '#fff6c0' : '#d89a7a';
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * TAU / 5; U.circle(ctx, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 1.8); ctx.fill(); }
    ctx.restore();
  }
  function drawPearl(ctx, x, y, lit, t) {
    ctx.fillStyle = '#ffcfa8'; ctx.beginPath(); ctx.ellipse(x, y + 6, 15, 9, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#c08a6a'; ctx.lineWidth = 1.5; ctx.stroke();
    const gr = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, 9);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, lit ? '#bff4ff' : '#8a9ab0');
    if (lit) { ctx.save(); ctx.shadowColor = '#bff4ff'; ctx.shadowBlur = 14 + Math.sin(t * 8) * 4; }
    ctx.fillStyle = gr; U.circle(ctx, x, y, 8); ctx.fill();
    if (lit) ctx.restore();
  }
  function drawOcto(ctx, x, y, t, busy) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#c0508a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) { const a = Math.PI * 0.1 + k * Math.PI * 0.16; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 10); ctx.quadraticCurveTo(Math.cos(a) * 26 + Math.sin(t * 3 + k) * 5, Math.sin(a) * 22 + 6, Math.cos(a) * 32, Math.sin(a) * 30 + 4); ctx.stroke(); }
    const gr = ctx.createRadialGradient(-6, -10, 2, 0, -4, 24);
    gr.addColorStop(0, '#ffc0e0'); gr.addColorStop(1, '#c0508a');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, -8, 22, 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (const s of [-1, 1]) { U.circle(ctx, s * 8, -11, 5.5); ctx.fill(); }
    ctx.fillStyle = '#2a1030';
    for (const s of [-1, 1]) { U.circle(ctx, s * 8 + Math.sin(t) * 1.5, -10, 2.8); ctx.fill(); }
    ctx.fillStyle = busy ? '#2a1030' : '#7a2050';
    ctx.beginPath(); ctx.ellipse(0, 3, busy ? 7 : 9, busy ? 4 : 7, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawRamp(ctx, flash) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(RAMP[0][0], RAMP[0][1]); for (let i = 1; i < RAMP.length; i++) ctx.lineTo(RAMP[i][0], RAMP[i][1]);
    ctx.strokeStyle = flash ? 'rgba(255,255,200,.5)' : 'rgba(127,224,255,.22)'; ctx.lineWidth = 30; ctx.stroke();
    ctx.strokeStyle = 'rgba(200,245,255,.55)'; ctx.lineWidth = 2;
    ctx.setLineDash([2, 12]); ctx.lineWidth = 26; ctx.globalAlpha = 0.25; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(220,250,255,.6)';
    for (const off of [-14, 14]) {
      ctx.beginPath();
      for (let i = 0; i < RAMP.length; i++) {
        const a = RAMP[Math.max(0, i - 1)], b = RAMP[Math.min(RAMP.length - 1, i + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const x = RAMP[i][0] - dy / l * off, y = RAMP[i][1] + dx / l * off;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    // פתח המגלשה
    ctx.fillStyle = 'rgba(10,40,80,.6)'; ctx.beginPath(); ctx.ellipse(RAMP[0][0], RAMP[0][1] + 4, 18, 8, -0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7fe0ff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  function drawFlipper(ctx, i, a, up) {
    const [px, py] = PIV[i], [tx, ty] = flipTip(i, a);
    const nx = -(ty - py) / FL.len, ny = (tx - px) / FL.len;
    const gr = ctx.createLinearGradient(px, py - 12, px, py + 12);
    gr.addColorStop(0, up ? '#fff0a0' : '#ffd84d'); gr.addColorStop(1, '#d4881a');
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(px + nx * FL.r0, py + ny * FL.r0); ctx.lineTo(tx + nx * FL.r1, ty + ny * FL.r1);
      ctx.lineTo(tx - nx * FL.r1, ty - ny * FL.r1); ctx.lineTo(px - nx * FL.r0, py - ny * FL.r0); ctx.closePath();
      ctx.moveTo(px + FL.r0, py); ctx.arc(px, py, FL.r0, 0, TAU);
      ctx.moveTo(tx + FL.r1, ty); ctx.arc(tx, ty, FL.r1, 0, TAU);
    };
    ctx.save(); ctx.lineJoin = 'round';
    shape(); ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = 5; ctx.stroke();
    shape(); ctx.fillStyle = gr; ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#7a4a10'; U.circle(ctx, px, py, 4); ctx.fill();
  }
  function drawBall(ctx, b, t) {
    const big = b.ramp >= 0 ? 1.25 : 1;
    for (let i = 0; i < b.trail.length; i++) { ctx.globalAlpha = i / b.trail.length * 0.25; ctx.fillStyle = '#ffffff'; U.circle(ctx, b.trail[i][0], b.trail[i][1], R * big * 0.8); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (b.octo > 0) return;
    ctx.fillStyle = 'rgba(0,20,40,.3)'; U.circle(ctx, b.x + 3, b.y + 4, R * big); ctx.fill();
    const gr = ctx.createRadialGradient(b.x - 3, b.y - 4, 1, b.x, b.y, R * big);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#d8e8f8'); gr.addColorStop(1, '#6a7a9a');
    ctx.fillStyle = gr; U.circle(ctx, b.x, b.y, R * big); ctx.fill();
  }
  function drawPlunger(ctx, S) {
    const pull = S && S.ball && S.ball.lane && S.ball.vy === 0 ? 4 + Math.sin(S.t * 0.15) * 3 : 0;
    const y = 792 + pull;
    ctx.strokeStyle = '#b8c2d0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(LANE_X - 8, y + 4); for (let k = 1; k <= 5; k++) ctx.lineTo(LANE_X + (k % 2 ? 8 : -8), y + 4 + k * 2); ctx.stroke();
    ctx.fillStyle = '#ff6f9f'; U.rr(ctx, LANE_X - 14, y - 4, 28, 7, 3); ctx.fill();
  }

  GK.register('bumper-ball', {
    w: W, h: H, bg: '#0b3a6e', accent: '#ff9ae0',
    diffs: true, diffDefault: 1,
    text: {
      he: { title: 'פינבול המדוזות', help: ['חץ שמאלי / A / Z — סנפיר שמאלי · חץ ימני / D / X — סנפיר ימני', 'רווח או חץ למטה — שיגור הכדור', 'קפוץ על מדוזות, הדלק כוכבי ים ופנינים, החלק במגלשה והאכל את התמנון', 'כל משימה שמושלמת מגדילה את המכפיל עד ×5', '3 כדורים. בהתחלה יש כמה שניות שבהן הכדור מוצל'], helpTouch: ['גע בחצי השמאלי או הימני של המסך כדי להפעיל סנפיר', 'גע במסך כדי לשגר את הכדור', 'קפוץ על מדוזות, הדלק כוכבי ים ופנינים, החלק במגלשה והאכל את התמנון', 'כל משימה שמושלמת מגדילה את המכפיל עד ×5', '3 כדורים. בהתחלה יש כמה שניות שבהן הכדור מוצל'], m_jelly: 'קפוץ על מדוזות {p}/{n}', m_stars: 'הדלק את 3 כוכבי הים {p}/{n}', m_slide: 'החלק במגלשה {p}/{n}', m_pearls: 'הדלק את 3 הפנינים', m_octo: 'האכל את התמנון', missionDone: 'משימה הושלמה!', saved: 'הכדור ניצל!', ballN: 'כדור {n}', launchHint: 'רווח או לחיצה — שיגור!', balls: 'כדורים', mission: 'משימה', mult: 'מכפיל' },
      en: { title: 'Jelly Pinball', help: ['Left / A / Z — left flipper · Right / D / X — right flipper', 'Space or Down — launch the ball', 'Bounce off jellyfish, light starfish and pearls, ride the slide and feed the octopus', 'Every finished mission raises the multiplier, up to ×5', '3 balls. For a few seconds after launch the ball is saved'], helpTouch: ['Touch the left or right half of the screen to flip', 'Tap the screen to launch the ball', 'Bounce off jellyfish, light starfish and pearls, ride the slide and feed the octopus', 'Every finished mission raises the multiplier, up to ×5', '3 balls. For a few seconds after launch the ball is saved'], m_jelly: 'Bounce jellyfish {p}/{n}', m_stars: 'Light all 3 starfish {p}/{n}', m_slide: 'Ride the slide {p}/{n}', m_pearls: 'Light the 3 pearls', m_octo: 'Feed the octopus', missionDone: 'Mission complete!', saved: 'Ball saved!', ballN: 'Ball {n}', launchHint: 'Space or tap — launch!', balls: 'Balls', mission: 'Mission', mult: 'Multiplier' },
      ar: { title: 'فليبر قناديل البحر', help: ['السهم الأيسر / A / Z — الزعنفة اليسرى · السهم الأيمن / D / X — اليمنى', 'المسافة أو السهم للأسفل — إطلاق الكرة', 'اقفز على قناديل البحر، أضئ نجوم البحر واللآلئ، انزلق في الزلاجة وأطعم الأخطبوط', 'كل مهمة تُنجزها ترفع المضاعِف حتى ×5', '3 كرات. في الثواني الأولى بعد الإطلاق تُنقَذ الكرة'], helpTouch: ['المس النصف الأيسر أو الأيمن من الشاشة لتحريك الزعنفة', 'المس الشاشة لإطلاق الكرة', 'اقفز على قناديل البحر، أضئ نجوم البحر واللآلئ، انزلق في الزلاجة وأطعم الأخطبوط', 'كل مهمة تُنجزها ترفع المضاعِف حتى ×5', '3 كرات. في الثواني الأولى بعد الإطلاق تُنقَذ الكرة'], m_jelly: 'اقفز على القناديل {p}/{n}', m_stars: 'أضئ نجوم البحر الثلاثة {p}/{n}', m_slide: 'انزلق في الزلاجة {p}/{n}', m_pearls: 'أضئ اللآلئ الثلاث', m_octo: 'أطعم الأخطبوط', missionDone: 'أُنجزت المهمة!', saved: 'أُنقذت الكرة!', ballN: 'الكرة {n}', launchHint: 'المسافة أو النقر — إطلاق!', balls: 'الكرات', mission: 'المهمة', mult: 'المضاعِف' },
      es: { title: 'Pinball de Medusas', help: ['Izquierda / A / Z — aleta izquierda · Derecha / D / X — aleta derecha', 'Espacio o Abajo — lanzar la bola', 'Rebota en medusas, enciende estrellas de mar y perlas, usa el tobogán y alimenta al pulpo', 'Cada misión cumplida sube el multiplicador hasta ×5', '3 bolas. Unos segundos tras el lanzamiento la bola se salva'], helpTouch: ['Toca la mitad izquierda o derecha de la pantalla para mover la aleta', 'Toca la pantalla para lanzar la bola', 'Rebota en medusas, enciende estrellas de mar y perlas, usa el tobogán y alimenta al pulpo', 'Cada misión cumplida sube el multiplicador hasta ×5', '3 bolas. Unos segundos tras el lanzamiento la bola se salva'], m_jelly: 'Rebota en medusas {p}/{n}', m_stars: 'Enciende las 3 estrellas {p}/{n}', m_slide: 'Baja por el tobogán {p}/{n}', m_pearls: 'Enciende las 3 perlas', m_octo: 'Alimenta al pulpo', missionDone: '¡Misión cumplida!', saved: '¡Bola salvada!', ballN: 'Bola {n}', launchHint: 'Espacio o toca: ¡lanzar!', balls: 'Bolas', mission: 'Misión', mult: 'Multiplicador' },
      fr: { title: 'Flipper des Méduses', help: ['Gauche / A / Z — batteur gauche · Droite / D / X — batteur droit', 'Espace ou Bas — lancer la bille', 'Rebondis sur les méduses, allume étoiles de mer et perles, prends le toboggan et nourris la pieuvre', 'Chaque mission réussie augmente le multiplicateur jusqu\'à ×5', '3 billes. Quelques secondes après le lancement, la bille est sauvée'], helpTouch: ["Touche la moitié gauche ou droite de l'écran pour actionner un batteur", "Touche l'écran pour lancer la bille", 'Rebondis sur les méduses, allume étoiles de mer et perles, prends le toboggan et nourris la pieuvre', 'Chaque mission réussie augmente le multiplicateur jusqu\'à ×5', '3 billes. Quelques secondes après le lancement, la bille est sauvée'], m_jelly: 'Rebondis sur les méduses {p}/{n}', m_stars: 'Allume les 3 étoiles de mer {p}/{n}', m_slide: 'Prends le toboggan {p}/{n}', m_pearls: 'Allume les 3 perles', m_octo: 'Nourris la pieuvre', missionDone: 'Mission réussie !', saved: 'Bille sauvée !', ballN: 'Bille {n}', launchHint: 'Espace ou toucher : lancer !', balls: 'Billes', mission: 'Mission', mult: 'Multiplicateur' },
      pt: { title: 'Pinball das Águas-vivas', help: ['Esquerda / A / Z — palheta esquerda · Direita / D / X — palheta direita', 'Espaço ou seta para baixo — lançar a bola', 'Bata nas águas-vivas, acenda estrelas-do-mar e pérolas, desça o escorregador e alimente o polvo', 'Cada missão cumprida aumenta o multiplicador até ×5', '3 bolas. Nos primeiros segundos após o lançamento a bola é salva'], helpTouch: ['Toque na metade esquerda ou direita da tela para mover a palheta', 'Toque na tela para lançar a bola', 'Bata nas águas-vivas, acenda estrelas-do-mar e pérolas, desça o escorregador e alimente o polvo', 'Cada missão cumprida aumenta o multiplicador até ×5', '3 bolas. Nos primeiros segundos após o lançamento a bola é salva'], m_jelly: 'Bata nas águas-vivas {p}/{n}', m_stars: 'Acenda as 3 estrelas-do-mar {p}/{n}', m_slide: 'Desça o escorregador {p}/{n}', m_pearls: 'Acenda as 3 pérolas', m_octo: 'Alimente o polvo', missionDone: 'Missão cumprida!', saved: 'Bola salva!', ballN: 'Bola {n}', launchHint: 'Espaço ou toque: lançar!', balls: 'Bolas', mission: 'Missão', mult: 'Multiplicador' },
      ru: { title: 'Пинбол с медузами', help: ['Влево / A / Z — левый флиппер · Вправо / D / X — правый флиппер', 'Пробел или стрелка вниз — запуск шарика', 'Отскакивай от медуз, зажигай морские звёзды и жемчужины, катайся с горки и корми осьминога', 'Каждая выполненная миссия повышает множитель до ×5', '3 шарика. Первые секунды после запуска шарик спасается'], helpTouch: ['Касайся левой или правой половины экрана, чтобы бить флиппером', 'Коснись экрана, чтобы запустить шарик', 'Отскакивай от медуз, зажигай морские звёзды и жемчужины, катайся с горки и корми осьминога', 'Каждая выполненная миссия повышает множитель до ×5', '3 шарика. Первые секунды после запуска шарик спасается'], m_jelly: 'Отскоки от медуз {p}/{n}', m_stars: 'Зажги 3 морские звезды {p}/{n}', m_slide: 'Прокатись с горки {p}/{n}', m_pearls: 'Зажги 3 жемчужины', m_octo: 'Накорми осьминога', missionDone: 'Миссия выполнена!', saved: 'Шарик спасён!', ballN: 'Шарик {n}', launchHint: 'Пробел или касание — запуск!', balls: 'Шарики', mission: 'Миссия', mult: 'Множитель' },
      de: { title: 'Quallen-Flipper', help: ['Links / A / Z — linker Flipper · Rechts / D / X — rechter Flipper', 'Leertaste oder Pfeil runter — Kugel abschießen', 'Prall an Quallen ab, entzünde Seesterne und Perlen, nimm die Rutsche und füttere den Kraken', 'Jede geschaffte Mission erhöht den Multiplikator bis ×5', '3 Kugeln. Kurz nach dem Abschuss wird die Kugel gerettet'], helpTouch: ['Tippe auf die linke oder rechte Bildschirmhälfte, um zu flippern', 'Tippe auf den Bildschirm, um die Kugel abzuschießen', 'Prall an Quallen ab, entzünde Seesterne und Perlen, nimm die Rutsche und füttere den Kraken', 'Jede geschaffte Mission erhöht den Multiplikator bis ×5', '3 Kugeln. Kurz nach dem Abschuss wird die Kugel gerettet'], m_jelly: 'Quallen treffen {p}/{n}', m_stars: 'Alle 3 Seesterne {p}/{n}', m_slide: 'Rutsche nehmen {p}/{n}', m_pearls: 'Die 3 Perlen entzünden', m_octo: 'Den Kraken füttern', missionDone: 'Mission geschafft!', saved: 'Kugel gerettet!', ballN: 'Kugel {n}', launchHint: 'Leertaste oder Tippen: Abschuss!', balls: 'Kugeln', mission: 'Mission', mult: 'Multiplikator' },
    },

    init(g) {
      const S = g.s = {
        t: 0, ball: null, balls: 3, mult: 1, mi: 0, mp: 0, done: 0,
        fa: [flipAngle(0, 0), flipAngle(1, 0)], fk: [0, 0], fUp: [false, false],
        bumpT: [0, 0, 0], slingT: [0, 0], tLit: [false, false, false], tReset: 0, lLit: [false, false, false], laneIn: [false, false, false],
        gate: false, saveT: 0, plunge: 0, octoCool: 0, rampFlash: 0, pearlFlash: 0, lampT: 0, waitBall: 0, over: 0,
        ptrs: new Map(), bot: { l: false, r: false }, botHold: [0, 0], botCool: [0, 0], botWait: 0, bubbles: [],
      };
      for (let i = 0; i < 12; i++) S.bubbles.push({ x: U.rnd(30, 530), y: U.rnd(0, H), r: U.rnd(2, 6), v: U.rnd(0.3, 0.9), ph: Math.random() * 6 });
      newBall(g);
      if (g.demo) { S.ball.lane = false; S.ball.x = 300; S.ball.y = 200; S.ball.vx = 3; S.ball.vy = 2; S.saveT = 1e9; }
    },

    idle(g) {
      if (!g.demo) return;
      const S = g.s;
      S.t++;
      botPlay(g);
      physics(g, S.bot.l, S.bot.r);
      sensors(g); stepBall(g);
      if (!S.ball) newBall(g);
      tick(S);
    },

    step(g) {
      const S = g.s;
      S.t++;
      if (S.over > 0) { tick(S); if (--S.over === 0) g.end({ score: g.score, text: g.t('mult') + ' ×' + S.mult }); return; }
      if (!S.ball && --S.waitBall <= 0) newBall(g);
      if (g.hit('Space') || g.hit('ArrowDown') || g.hit('KeyS') || g.hit('Enter')) launch(g);
      let ptrL = false, ptrR = false;
      for (const side of S.ptrs.values()) { if (side === 0) ptrL = true; else ptrR = true; }
      const L = g.key('ArrowLeft') || g.key('KeyA') || g.key('KeyZ') || g.key('ShiftLeft') || ptrL || S.bot.l;
      const Rr = g.key('ArrowRight') || g.key('KeyD') || g.key('KeyX') || g.key('Slash') || g.key('ShiftRight') || ptrR || S.bot.r;
      physics(g, L, Rr);
      sensors(g);
      stepBall(g);
      tick(S);
      const M = MISSIONS[S.mi % MISSIONS.length];
      g.hud([[g.t('score'), g.score], [g.t('balls'), S.balls > 0 ? '●'.repeat(S.balls) : '—', '#ffd84d'], [g.t('mult'), '×' + S.mult, '#7fe0ff'], ['', g.t('m_' + M.id, { p: S.mp, n: M.need })]]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'down') {
        if (S.ball && S.ball.lane && S.ball.vy === 0) { launch(g); return; }
        S.ptrs.set(p.id, p.x < W / 2 ? 0 : 1);
      } else if (type === 'up') S.ptrs.delete(p.id);
    },

    draw(g, ctx) {
      const S = g.s, t = S.t / 60;
      drawTable(ctx, S, t);
      // אורות המשימות
      for (let k = 0; k < 5; k++) {
        const lit = k < S.mult - 1, x = 200 + k * 30, y = 470;
        ctx.fillStyle = lit ? '#ffd84d' : 'rgba(255,255,255,.15)';
        if (lit && S.lampT > 0 && Math.floor(S.lampT / 6) % 2) ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 8, y + 6); ctx.lineTo(x - 8, y + 6); ctx.closePath(); ctx.fill();
      }
      g.text(ctx, '×' + S.mult, 260, 500, { size: 18, color: S.mult > 1 ? '#ffd84d' : 'rgba(255,255,255,.35)' });
      LANES.forEach(l => drawPearl(ctx, l.x, l.y, S.lLit[l.i] || (S.pearlFlash > 0 && Math.floor(S.pearlFlash / 5) % 2), t));
      drawOcto(ctx, OCTO.x, OCTO.y, t, S.ball && S.ball.octo > 0);
      drawWalls(ctx, S);
      BUMPERS.forEach(c => drawJelly(ctx, c.x, c.y, c.r, S.bumpT[c.i] > 0, t, c.i));
      TARGETS.forEach(c => drawStarfish(ctx, c.x, c.y, c.r, S.tLit[c.i] && !(S.tReset > 0 && Math.floor(S.tReset / 6) % 2), t));
      drawPlunger(ctx, S);
      for (let i = 0; i < 2; i++) drawFlipper(ctx, i, S.fa[i], S.fk[i] > 0.5);
      if (S.ball && S.ball.ramp < 0) drawBall(ctx, S.ball, t);
      drawRamp(ctx, S.rampFlash > 0 && Math.floor(S.rampFlash / 5) % 2);
      if (S.ball && S.ball.ramp >= 0) drawBall(ctx, S.ball, t);
      if (!g.demo && S.ball && S.ball.lane && S.ball.vy === 0) g.text(ctx, g.t('launchHint'), 260, 560, { size: 22, color: '#ffffff', stroke: 'rgba(0,30,60,.7)', strokeW: 5, alpha: 0.6 + 0.4 * Math.sin(t * 5) });
      if (S.saveT > 0 && !g.demo) { ctx.fillStyle = '#7fe0ff'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 10); U.circle(ctx, 260, 760, 6); ctx.fill(); ctx.globalAlpha = 1; }
    },

    cover(ctx, w, h, k) {
      // השולחן מסובב לרוחב: חלק עליון של השולחן משמאל
      const S = { t: 60, slingT: [0, 8], tLit: [true, false, true], lLit: [true, true, false], gate: true, bubbles: [] };
      for (let i = 0; i < 14; i++) S.bubbles.push({ x: U.rnd(30, 530), y: U.rnd(0, H), r: U.rnd(2, 6), ph: i });
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#0b3a6e'); bg.addColorStop(1, '#1a7a9a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 2); ctx.scale(1.25, 1.25); ctx.translate(-W / 2, -H / 2 - 20);
      drawTable(ctx, S, 1);
      LANES.forEach(l => drawPearl(ctx, l.x, l.y, S.lLit[l.i], 1));
      drawOcto(ctx, OCTO.x, OCTO.y, 1, false);
      drawWalls(ctx, S);
      BUMPERS.forEach(c => drawJelly(ctx, c.x, c.y, c.r, c.i === 1, 1, c.i));
      TARGETS.forEach(c => drawStarfish(ctx, c.x, c.y, c.r, S.tLit[c.i], 1));
      drawFlipper(ctx, 0, flipAngle(0, 1), true); drawFlipper(ctx, 1, flipAngle(1, 0), false);
      drawRamp(ctx, false);
      drawBall(ctx, { x: 228, y: 600, ramp: -1, trail: [[200, 660], [207, 645], [214, 630], [221, 615]] }, 1);
      drawBall(ctx, { x: 440, y: 160, ramp: 0, trail: [] }, 1);
      ctx.restore();
    },
  });

  function tick(S) {
    for (let i = 0; i < 3; i++) if (S.bumpT[i] > 0) S.bumpT[i]--;
    for (let i = 0; i < 2; i++) if (S.slingT[i] > 0) S.slingT[i]--;
    if (S.tReset > 0 && --S.tReset === 0) S.tLit = [false, false, false];
    if (S.saveT > 0) S.saveT--;
    if (S.octoCool > 0) S.octoCool--;
    if (S.rampFlash > 0) S.rampFlash--;
    if (S.pearlFlash > 0) S.pearlFlash--;
    if (S.lampT > 0) S.lampT--;
    for (const bb of S.bubbles) { bb.y -= bb.v; if (bb.y < -10) { bb.y = H + 10; bb.x = U.rnd(30, 530); } }
  }
})();
