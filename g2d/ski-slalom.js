// ============================================================
//  סלאלום בפסגה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  גולשים במדרון, עוברים בין זוגות דגלים, נזהרים מעצים וסלעים וקופצים מקפצות.
//  שלושה מסלולים קבועים (זמן — הכי מהר מנצח) ומצב אינסופי (מטרים).
// ============================================================
(function () {
  const W = 800, H = 600;
  const SY = 175;                // היכן הגולש על המסך
  const VX = 7;                  // מהירות צד מרבית
  const PEN = 3;                 // שניות עונש על שער שהוחמץ
  const COURSES = {
    c1: { n: 34, spacing: 300, gap: 150, amp: 70, drift: 150, spd: 5.6, trees: 3, rocks: 0, ramps: 7, seed: 11, par: 38 },
    c2: { n: 44, spacing: 280, gap: 128, amp: 62, drift: 190, spd: 6.4, trees: 4, rocks: 1, ramps: 6, seed: 23, par: 42 },
    c3: { n: 54, spacing: 262, gap: 108, amp: 52, drift: 220, spd: 7.3, trees: 5, rocks: 2, ramps: 5, seed: 37, par: 43 },
  };
  let LIVE = null;   // המשחק הפעיל — כדי לדעת אם השיא הוא זמן או מרחק
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const isCourse = m => m !== 'endless';

  // ----- בניית מסלול: שערים, עצים, סלעים ומקפצות -----
  function addSegment(S, i, P, rnd) {
    const side = i % 2 ? 1 : -1;
    const cx = clamp(400 + P.drift * Math.sin(i * 0.33 + S.phase) + side * P.amp * (0.7 + rnd() * 0.3), 120, 680);
    const y = S.nextY;
    const gate = { x: cx, y, gap: P.gap, side, col: i % 2 ? '#2f7cf6' : '#ef4646', done: 0, i };
    S.gates.push(gate);
    const prev = S.lastC || { x: 400, y: y - P.spacing };
    S.lastC = { x: cx, y };
    // מכשולים בין השער הקודם לזה, רחוקים מהקו שהגולש צריך לעבור בו
    const pathX = yy => prev.x + (cx - prev.x) * clamp((yy - prev.y) / (y - prev.y), 0, 1);
    const placeAway = (minD, tries) => {
      for (let t = 0; t < tries; t++) {
        const oy = prev.y + 40 + rnd() * (y - prev.y - 80), ox = 20 + rnd() * (W - 40);
        if (Math.abs(ox - pathX(oy)) < minD) continue;
        if (S.obs.some(o => Math.hypot(o.x - ox, o.y - oy) < 46)) continue;
        return { x: ox, y: oy };
      }
      return null;
    };
    for (let k = 0; k < P.trees; k++) { const p = placeAway(115, 12); if (p) S.obs.push({ k: 'tree', x: p.x, y: p.y, r: 15, s: 0.8 + rnd() * 0.5 }); }
    for (let k = 0; k < P.rocks; k++) { const p = placeAway(85, 12); if (p) S.obs.push({ k: 'rock', x: p.x, y: p.y, r: 15, s: 0.8 + rnd() * 0.4 }); }
    if (i > 2 && P.ramps && i % P.ramps === 0) {
      const ry = prev.y + (y - prev.y) * 0.45;
      S.obs.push({ k: 'ramp', x: pathX(ry), y: ry, w: 74, h: 28 });
      // מאחורי המקפצה — עץ קטן שאפשר לקפוץ מעליו
      if (rnd() < 0.6) S.obs.push({ k: 'tree', x: pathX(ry) + (rnd() - 0.5) * 20, y: ry + 95, r: 13, s: 0.7, small: 1 });
    }
    S.nextY += P.spacing;
  }

  function endlessParams(i) {
    const k = Math.min(1, i / 90);
    return { spacing: 300 - k * 50, gap: 150 - k * 52, amp: 70 - k * 18, drift: 150 + k * 80, spd: 5.6 + k * 2.4, trees: 3 + Math.round(k * 3), rocks: Math.round(k * 3), ramps: 6 };
  }

  function newState(g) {
    const S = {
      t: 0, phase: 0, gates: [], obs: [], nextY: 520, lastC: null,
      x: 400, y: 0, vx: 0, spd: 0, ang: 0, air: 0, airMax: 1, fall: 0, inv: 0, trail: [],
      cd: 150, time: 0, pen: 0, missed: 0, passed: 0, combo: 0, jumps: 0,
      hearts: 3, dist: 0, finishY: null, finished: false, over: false, flakes: [], gi: 0, drag: null, spray: 0,
    };
    for (let i = 0; i < 70; i++) S.flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.2, v: 0.5 + Math.random() * 1.2 });
    return S;
  }

  function build(g, S) {
    if (isCourse(g.mode)) {
      const P = COURSES[g.mode];
      S.P = P;
      const rnd = GK.U.seeded(P.seed);
      S.phase = rnd() * 6;
      for (let i = 0; i < P.n; i++) addSegment(S, i, P, rnd);
      S.finishY = S.nextY + 60;
      // עצים לאורך הדרך לסיום
      for (let k = 0; k < 6; k++) S.obs.push({ k: 'tree', x: k % 2 ? 40 + rnd() * 80 : 680 + rnd() * 80, y: S.finishY - 200 + rnd() * 160, r: 15, s: 1 });
    } else {
      S.P = endlessParams(0);
      S.phase = Math.random() * 6;
      while (S.nextY < 2600) { addSegment(S, S.gi, endlessParams(S.gi), Math.random); S.gi++; }
    }
  }

  // ----- נפילה, שערים ומכשולים -----
  function crash(g, S, o) {
    if (S.inv > 0 || S.fall > 0) return;
    S.fall = 70; S.spd = 0; S.vx = 0; S.combo = 0;
    g.shake(8); g.sfx('hit');
    g.burst(S.x, SY, { n: 30, color: ['#ffffff', '#dff1ff', '#b9dcff'], speed: 4, life: 40, gravity: 0.05 });
    if (o && o.k === 'tree') { o.shake = 20; g.burst(o.x, o.y - S.y + SY - 30, { n: 14, color: ['#ffffff', '#e9f6ff'], speed: 2, life: 50, gravity: 0.1 }); }
    if (!isCourse(g.mode)) loseHeart(g, S);
    else g.float(S.x, SY - 40, g.t('oops'), { color: '#fff', size: 24 });
  }
  function loseHeart(g, S) {
    S.hearts--;
    g.flash('#ff4d4d', 0.18);
    if (S.hearts <= 0) {
      S.over = true;
      g.after(1.1, () => { if (g.s === S) g.end({ score: Math.floor(S.dist), text: g.t('stats', { g: S.passed, j: S.jumps }) }); });
    }
  }

  function checkGates(g, S) {
    for (const gt of S.gates) {
      if (gt.done || gt.y > S.y) continue;
      const half = gt.gap / 2;
      if (Math.abs(S.x - gt.x) <= half) {
        gt.done = 1; S.passed++; S.combo++;
        g.sfx('coin', { p: 1 + Math.min(10, S.combo) * 0.04 });
        g.burst(gt.x, gt.y - S.y + SY, { n: 12, color: [gt.col, '#ffffff', '#ffd166'], speed: 3, life: 30 });
        if (!isCourse(g.mode)) { g.score += 10 + Math.min(10, S.combo) * 2; }
        if (S.combo > 0 && S.combo % 10 === 0) g.float(S.x, SY - 50, g.t('combo', { n: S.combo }), { color: '#ffd166', size: 26 });
      } else {
        gt.done = 2; S.missed++; S.combo = 0;
        g.sfx('error');
        g.float(gt.x, gt.y - S.y + SY - 30, isCourse(g.mode) ? '+' + PEN + 's' : '✖', { color: '#ff6b6b', size: 28 });
        if (isCourse(g.mode)) S.pen += PEN;
        else if (S.fall <= 0) loseHeart(g, S);
      }
    }
  }

  function hitObstacles(g, S) {
    if (S.air > 0 || S.fall > 0) return;
    for (const o of S.obs) {
      const dy = o.y - S.y;
      if (dy < -40 || dy > 40) continue;
      if (o.k === 'ramp') {
        if (Math.abs(S.x - o.x) < o.w / 2 && dy > -6 && dy < o.h * 0.6 && !o.used) {
          o.used = 1;
          S.airMax = 46 + Math.min(20, S.spd * 2); S.air = S.airMax; S.jumps++;
          g.sfx('jump'); g.sfx('whoosh');
          if (!isCourse(g.mode)) { g.score += 25; g.float(S.x, SY - 60, '+25', { color: '#8be9ff', size: 24 }); }
          else g.float(S.x, SY - 60, g.t('jump'), { color: '#8be9ff', size: 24 });
        }
        continue;
      }
      if (S.inv > 0) continue;
      const r = o.r * (o.s || 1);
      if (Math.abs(S.x - o.x) < r + 7 && dy > -r * 0.7 && dy < r * 0.5) { crash(g, S, o); return; }
    }
  }

  // ----- תנועה -----
  function control(g, S) {
    let ax = g.axis().x;
    if (S.drag) ax = clamp((S.drag.x - S.x) / 40, -1, 1);
    const brake = g.key('ArrowUp') || g.key('KeyW');
    const tuck = g.key('ArrowDown') || g.key('KeyS');
    const P = S.P;
    S.vx += (ax * VX - S.vx) * (S.air > 0 ? 0.04 : 0.16);
    const turn = Math.abs(S.vx) / VX;
    let target = P.spd * (1 - 0.18 * turn) * (brake ? 0.55 : 1) * (tuck ? 1.14 : 1);
    S.spd += (target - S.spd) * (S.spd < target ? 0.025 : 0.05);
    S.ang += (S.vx / VX * 0.85 - S.ang) * 0.25;
    if ((brake || turn > 0.7) && S.air <= 0 && S.spd > 2 && g.frame % 3 === 0) {
      S.spray = 1;
      g.burst(S.x - S.vx * 2, SY + 14, { n: 3, color: ['#ffffff', '#e2f2ff'], speed: 2.5, life: 22, gravity: 0.06, dir: S.vx > 0 ? Math.PI * 0.85 : Math.PI * 0.15, spread: 1 });
    }
  }

  function moveOn(g, S) {
    if (S.fall > 0) {
      S.fall--;
      if (S.fall === 0) { S.inv = 70; S.spd = 1.5; }
      return;
    }
    if (S.inv > 0) S.inv--;
    control(g, S);
    S.x = clamp(S.x + S.vx, 18, W - 18);
    S.y += S.spd; S.dist += S.spd / 10;
    if (S.air > 0) { S.air--; if (S.air === 0) { g.sfx('place', { p: 0.6 }); g.burst(S.x, SY + 10, { n: 16, color: '#ffffff', speed: 3, life: 26, gravity: 0.05 }); } }
    if (g.frame % 3 === 0 && S.air <= 0) { S.trail.push(S.x, S.y, S.ang); if (S.trail.length > 270) S.trail.splice(0, 3); }
    else if (S.air > 0 && g.frame % 3 === 0) { S.trail.push(NaN, S.y, 0); if (S.trail.length > 270) S.trail.splice(0, 3); }
  }

  // ================= ציור =================
  function drawSnow(ctx, w, h, camY) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#eef7ff'); gr.addColorStop(1, '#d4e7f8');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // גבעות שלג עדינות
    ctx.fillStyle = 'rgba(160,195,230,.22)';
    for (let i = -1; i < 6; i++) {
      const yy = ((i * 170 - camY * 1) % 1020 + 1020) % 1020 - 170;
      ctx.beginPath(); ctx.ellipse(((i * 337) % w), yy, 140, 26, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(((i * 523 + 260) % w), yy + 80, 90, 18, -0.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawTree(ctx, x, y, s, shake) {
    const sx = shake ? Math.sin(shake * 1.3) * shake * 0.25 : 0;
    ctx.fillStyle = 'rgba(70,110,150,.25)';
    ctx.beginPath(); ctx.ellipse(x + 10 * s, y + 4 * s, 26 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4b2a'; ctx.fillRect(x - 4 * s, y - 10 * s, 8 * s, 14 * s);
    const tiers = [[-42, -6, 27, '#1f7a4c'], [-60, -26, 21, '#23905a'], [-76, -44, 14, '#2aa76a']];
    tiers.forEach(([top, bot, half, col], i) => {
      const ox = sx * (0.5 + i * 0.5);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x + ox, y + top * s); ctx.lineTo(x - half * s + ox * 0.5, y + bot * s); ctx.lineTo(x + half * s + ox * 0.5, y + bot * s); ctx.closePath(); ctx.fill();
      // שלג על כל קומה
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      ctx.beginPath(); ctx.moveTo(x + ox, y + top * s); ctx.lineTo(x - half * 0.45 * s + ox, y + (top + (bot - top) * 0.45) * s);
      ctx.quadraticCurveTo(x + ox, y + (top + (bot - top) * 0.3) * s, x + half * 0.45 * s + ox, y + (top + (bot - top) * 0.45) * s); ctx.closePath(); ctx.fill();
    });
  }
  function drawRock(ctx, x, y, s) {
    ctx.fillStyle = 'rgba(70,110,150,.25)';
    ctx.beginPath(); ctx.ellipse(x + 6, y + 6, 22 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    const gr = ctx.createLinearGradient(x - 18 * s, y - 18 * s, x + 18 * s, y + 8 * s);
    gr.addColorStop(0, '#a2adbb'); gr.addColorStop(1, '#5d6778');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(x - 20 * s, y + 6 * s); ctx.lineTo(x - 15 * s, y - 10 * s); ctx.lineTo(x - 3 * s, y - 18 * s); ctx.lineTo(x + 12 * s, y - 13 * s); ctx.lineTo(x + 20 * s, y + 2 * s); ctx.lineTo(x + 12 * s, y + 8 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(x - 14 * s, y - 10 * s); ctx.lineTo(x - 3 * s, y - 18 * s); ctx.lineTo(x + 11 * s, y - 13 * s); ctx.quadraticCurveTo(x, y - 9 * s, x - 14 * s, y - 10 * s); ctx.fill();
  }
  function drawRamp(k, ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(70,110,150,.25)';
    k.rr(ctx, x - w / 2 + 6, y - h / 2 + 6, w, h, 6); ctx.fill();
    const gr = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    gr.addColorStop(0, '#b6ecff'); gr.addColorStop(1, '#4fb6e6');
    k.rr(ctx, x - w / 2, y - h / 2, w, h, 6); ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#2b88b8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + 10 + i * 17, y + h / 2 - 5); ctx.lineTo(x - w / 2 + 18 + i * 17, y - h / 2 + 5); ctx.lineTo(x - w / 2 + 22 + i * 17, y - h / 2 + 5); ctx.lineTo(x - w / 2 + 14 + i * 17, y + h / 2 - 5); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - w / 2 + 4, y - h / 2 + 2, w - 8, 3);
  }
  function drawFlag(ctx, x, y, col, dir, t, state) {
    ctx.fillStyle = 'rgba(70,110,150,.3)';
    ctx.beginPath(); ctx.ellipse(x + 6, y + 2, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#444b57'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y - 44); ctx.stroke();
    const wv = Math.sin(t * 7 + x) * 3;
    ctx.fillStyle = state === 2 ? '#9aa3ad' : col;
    ctx.beginPath(); ctx.moveTo(x, y - 44); ctx.quadraticCurveTo(x + dir * 14, y - 40 + wv, x + dir * 26, y - 34 + wv); ctx.lineTo(x, y - 24); ctx.closePath(); ctx.fill();
    if (state === 1) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y - 47, 4, 0, Math.PI * 2); ctx.fill(); }
  }
  function drawSkier(ctx, x, y, ang, o) {
    o = o || {};
    const lift = o.lift || 0, fall = o.fall || 0;
    // צל
    ctx.fillStyle = 'rgba(60,100,150,.28)';
    ctx.beginPath(); ctx.ellipse(x + 4 + lift * 0.4, y + 14 + lift * 0.3, 16 - lift * 0.08, 6 - lift * 0.03, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(x, y - lift);
    const sc = (1 + lift / 140) * 1.25;
    ctx.scale(sc, sc);
    if (fall) ctx.rotate(Math.sin(fall * 0.3) * 1.2);
    ctx.rotate(ang * 0.6);
    // מגלשיים
    ctx.strokeStyle = '#ff4fa3'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7, -14); ctx.lineTo(-7, 22); ctx.moveTo(7, -14); ctx.lineTo(7, 22); ctx.stroke();
    ctx.strokeStyle = '#ffd1ea'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-7, -13); ctx.lineTo(-7, -4); ctx.moveTo(7, -13); ctx.lineTo(7, -4); ctx.stroke();
    // מקלות
    ctx.strokeStyle = '#3d4350'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-19, 16); ctx.moveTo(12, 0); ctx.lineTo(19, 16); ctx.stroke();
    // גוף
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath(); ctx.ellipse(0, 2, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.ellipse(-3, -1, 5, 7, -0.3, 0, Math.PI * 2); ctx.fill();
    // ידיים
    ctx.fillStyle = '#2d6cdf';
    ctx.beginPath(); ctx.arc(-12, 0, 4, 0, Math.PI * 2); ctx.arc(12, 0, 4, 0, Math.PI * 2); ctx.fill();
    // ראש וקסדה
    ctx.fillStyle = '#ffd9b8'; ctx.beginPath(); ctx.arc(0, -10, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2d6cdf'; ctx.beginPath(); ctx.arc(0, -12, 7.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7dd8ff'; ctx.fillRect(-6, -11, 12, 4);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -19, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawWorld(g, ctx, S, camY, t) {
    drawSnow(ctx, W, H, camY);
    // עקבות
    ctx.strokeStyle = 'rgba(150,180,215,.55)'; ctx.lineWidth = 2;
    for (const off of [-6, 6]) {
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i < S.trail.length; i += 3) {
        const x = S.trail[i], y = S.trail[i + 1] - camY;
        if (isNaN(x)) { pen = false; continue; }
        const a = S.trail[i + 2];
        const px = x + Math.cos(a) * off, py = y - Math.sin(a) * off * 0.3;
        if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // קו סיום
    if (S.finishY != null) {
      const fy = S.finishY - camY;
      if (fy > -60 && fy < H + 60) {
        for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 2 ? '#222' : '#fff'; ctx.fillRect(i * 20, fy - 5, 20, 10); }
        for (const px of [30, W - 30]) { ctx.fillStyle = '#c0392b'; ctx.fillRect(px - 5, fy - 70, 10, 75); }
        g.rr(ctx, 30, fy - 92, W - 60, 30, 10); ctx.fillStyle = '#e74c3c'; ctx.fill();
        g.text(ctx, g.t('finish'), W / 2, fy - 77, { size: 20, color: '#fff' });
      }
    }
    // מכשולים ושערים לפי עומק
    const items = [];
    for (const o of S.obs) { const y = o.y - camY; if (y > -90 && y < H + 90) items.push({ y: o.y, d: () => o.k === 'tree' ? drawTree(ctx, o.x, y, o.s, o.shake) : o.k === 'rock' ? drawRock(ctx, o.x, y, o.s) : drawRamp(g, ctx, o.x, y, o.w, o.h) }); }
    for (const gt of S.gates) {
      const y = gt.y - camY;
      if (y < -60 || y > H + 70) continue;
      items.push({ y: gt.y - 1, d: () => {
        if (!gt.done) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(gt.x - gt.gap / 2, y - 2, gt.gap, 4); }
        drawFlag(ctx, gt.x - gt.gap / 2, y, gt.col, 1, t, gt.done);
        drawFlag(ctx, gt.x + gt.gap / 2, y, gt.col, -1, t, gt.done);
      } });
    }
    items.push({ y: S.y + (S.air > 0 ? 1000 : 0), d: () => {
      const lift = S.air > 0 ? Math.sin((1 - S.air / S.airMax) * Math.PI) * 46 : 0;
      if (S.inv > 0 && Math.floor(S.inv / 5) % 2) ctx.globalAlpha = 0.5;
      drawSkier(ctx, S.x, S.y - camY, S.ang, { lift, fall: S.fall });
      ctx.globalAlpha = 1;
    } });
    items.sort((a, b) => a.y - b.y).forEach(it => it.d());
    // שלג יורד
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (const f of S.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
  }

  function fmtTime(v) { return (v / 100).toFixed(2); }

  // ================= טקסטים =================
  const TXT = {
    he: { title: 'סלאלום בפסגה', help: ['← → או A D — לפנות ימינה ושמאלה', '↓ — כפיפה למהירות, ↑ — בלימה', 'עבור בין כל זוג דגלים. שער שפספסת = 3 שניות עונש', 'היזהר מעצים וסלעים. מקפצה כחולה מעיפה אותך מעל הכול!', 'מסלול: הכי מהר מנצח · אינסופי: 3 לבבות, כל נפילה או שער שהוחמץ מורידים לב'], helpTouch: ['החזק את האצבע על המסך — הגולש פונה לכיוון האצבע', 'או השתמש בכפתורים: ◀ ▶ לפנות, ✋ בלימה, ⏬ כפיפה', 'עבור בין כל זוג דגלים. שער שפספסת = 3 שניות עונש', 'היזהר מעצים וסלעים. מקפצה כחולה מעיפה אותך מעל הכול!'], m_c1: 'מסלול ירוק', m_c2: 'מסלול כחול', m_c3: 'מסלול שחור', m_endless: 'אינסופי', oops: 'אופס!', combo: '{n} שערים ברצף!', jump: 'קפיצה!', finish: 'סיום', missed: 'החמצות', gates: 'שערים', hearts: 'לבבות', dist: 'מרחק', stats: 'שערים: {g} · קפיצות: {j}', res: 'שערים: {g} מתוך {n} · עונש: {p} שנ׳', gold: '🥇 מדליית זהב!', silver: '🥈 מדליית כסף!', bronze: '🥉 מדליית ארד!', fin: 'הגעת לסיום!' },
    en: { title: 'Peak Slalom', help: ['← → or A D — turn left and right', '↓ — tuck for speed, ↑ — brake', 'Pass between every pair of flags. A missed gate = 3 second penalty', 'Watch out for trees and rocks. A blue ramp launches you over everything!', 'Course: fastest wins · Endless: 3 hearts, every crash or missed gate costs one'], helpTouch: ['Hold your finger on the screen — the skier heads toward it', 'Or use the buttons: ◀ ▶ to turn, ✋ to brake, ⏬ to tuck', 'Pass between every pair of flags. A missed gate = 3 second penalty', 'Watch out for trees and rocks. A blue ramp launches you over everything!'], m_c1: 'Green run', m_c2: 'Blue run', m_c3: 'Black run', m_endless: 'Endless', oops: 'Oops!', combo: '{n} gates in a row!', jump: 'Jump!', finish: 'FINISH', missed: 'Missed', gates: 'Gates', hearts: 'Hearts', dist: 'Distance', stats: 'Gates: {g} · Jumps: {j}', res: 'Gates: {g} of {n} · Penalty: {p}s', gold: '🥇 Gold medal!', silver: '🥈 Silver medal!', bronze: '🥉 Bronze medal!', fin: 'You reached the finish!' },
    ar: { title: 'تزلج القمة', help: ['← → أو A D — الانعطاف يميناً ويساراً', '↓ — انحناء للسرعة، ↑ — فرملة', 'مرّ بين كل زوج من الأعلام. البوابة الفائتة = 3 ثوانٍ عقوبة', 'احذر الأشجار والصخور. المنحدر الأزرق يقفز بك فوق كل شيء!', 'المسار: الأسرع يفوز · بلا نهاية: 3 قلوب، كل سقوط أو بوابة فائتة يكلف قلباً'], helpTouch: ['ضع إصبعك على الشاشة — يتجه المتزلج نحوه', 'أو استخدم الأزرار: ◀ ▶ للانعطاف، ✋ للفرملة، ⏬ للانحناء', 'مرّ بين كل زوج من الأعلام. البوابة الفائتة = 3 ثوانٍ عقوبة', 'احذر الأشجار والصخور. المنحدر الأزرق يقفز بك فوق كل شيء!'], m_c1: 'المسار الأخضر', m_c2: 'المسار الأزرق', m_c3: 'المسار الأسود', m_endless: 'بلا نهاية', oops: 'أوه!', combo: '{n} بوابات متتالية!', jump: 'قفزة!', finish: 'النهاية', missed: 'الفائتة', gates: 'البوابات', hearts: 'القلوب', dist: 'المسافة', stats: 'البوابات: {g} · القفزات: {j}', res: 'البوابات: {g} من {n} · العقوبة: {p} ث', gold: '🥇 ميدالية ذهبية!', silver: '🥈 ميدالية فضية!', bronze: '🥉 ميدالية برونزية!', fin: 'وصلت إلى النهاية!' },
    es: { title: 'Eslalon en la Cumbre', help: ['← → o A D — girar a izquierda y derecha', '↓ — agacharse para ir rápido, ↑ — frenar', 'Pasa entre cada par de banderas. Puerta fallada = 3 segundos de castigo', 'Cuidado con árboles y rocas. ¡Una rampa azul te hace saltar por encima de todo!', 'Pista: gana el más rápido · Infinito: 3 corazones, cada caída o puerta fallada cuesta uno'], helpTouch: ['Mantén el dedo en la pantalla: el esquiador va hacia él', 'O usa los botones: ◀ ▶ girar, ✋ frenar, ⏬ agacharse', 'Pasa entre cada par de banderas. Puerta fallada = 3 segundos de castigo', 'Cuidado con árboles y rocas. ¡Una rampa azul te hace saltar por encima de todo!'], m_c1: 'Pista verde', m_c2: 'Pista azul', m_c3: 'Pista negra', m_endless: 'Infinito', oops: '¡Uy!', combo: '¡{n} puertas seguidas!', jump: '¡Salto!', finish: 'META', missed: 'Falladas', gates: 'Puertas', hearts: 'Corazones', dist: 'Distancia', stats: 'Puertas: {g} · Saltos: {j}', res: 'Puertas: {g} de {n} · Castigo: {p} s', gold: '🥇 ¡Medalla de oro!', silver: '🥈 ¡Medalla de plata!', bronze: '🥉 ¡Medalla de bronce!', fin: '¡Llegaste a la meta!' },
    fr: { title: 'Slalom au Sommet', help: ['← → ou A D — tourner à gauche et à droite', '↓ — se baisser pour accélérer, ↑ — freiner', 'Passe entre chaque paire de drapeaux. Porte ratée = 3 secondes de pénalité', 'Attention aux arbres et aux rochers. Un tremplin bleu te fait sauter par-dessus tout !', "Piste : le plus rapide gagne · Infini : 3 cœurs, chaque chute ou porte ratée en coûte un"], helpTouch: ["Garde le doigt sur l'écran : le skieur va vers lui", 'Ou utilise les boutons : ◀ ▶ tourner, ✋ freiner, ⏬ se baisser', 'Passe entre chaque paire de drapeaux. Porte ratée = 3 secondes de pénalité', 'Attention aux arbres et aux rochers. Un tremplin bleu te fait sauter par-dessus tout !'], m_c1: 'Piste verte', m_c2: 'Piste bleue', m_c3: 'Piste noire', m_endless: 'Infini', oops: 'Oups !', combo: '{n} portes de suite !', jump: 'Saut !', finish: 'ARRIVÉE', missed: 'Ratées', gates: 'Portes', hearts: 'Cœurs', dist: 'Distance', stats: 'Portes : {g} · Sauts : {j}', res: 'Portes : {g} sur {n} · Pénalité : {p} s', gold: "🥇 Médaille d'or !", silver: "🥈 Médaille d'argent !", bronze: '🥉 Médaille de bronze !', fin: "Tu as atteint l'arrivée !" },
    pt: { title: 'Slalom no Pico', help: ['← → ou A D — virar para a esquerda e a direita', '↓ — agachar para acelerar, ↑ — frear', 'Passe entre cada par de bandeiras. Porta perdida = 3 segundos de penalidade', 'Cuidado com árvores e pedras. Uma rampa azul faz você saltar por cima de tudo!', 'Pista: o mais rápido vence · Infinito: 3 corações, cada queda ou porta perdida custa um'], helpTouch: ['Mantenha o dedo na tela: o esquiador vai na direção dele', 'Ou use os botões: ◀ ▶ virar, ✋ frear, ⏬ agachar', 'Passe entre cada par de bandeiras. Porta perdida = 3 segundos de penalidade', 'Cuidado com árvores e pedras. Uma rampa azul faz você saltar por cima de tudo!'], m_c1: 'Pista verde', m_c2: 'Pista azul', m_c3: 'Pista preta', m_endless: 'Infinito', oops: 'Ops!', combo: '{n} portas seguidas!', jump: 'Salto!', finish: 'CHEGADA', missed: 'Perdidas', gates: 'Portas', hearts: 'Corações', dist: 'Distância', stats: 'Portas: {g} · Saltos: {j}', res: 'Portas: {g} de {n} · Penalidade: {p} s', gold: '🥇 Medalha de ouro!', silver: '🥈 Medalha de prata!', bronze: '🥉 Medalha de bronze!', fin: 'Você chegou ao fim!' },
    ru: { title: 'Слалом на вершине', help: ['← → или A D — поворот влево и вправо', '↓ — пригнуться для скорости, ↑ — тормоз', 'Проезжай между каждой парой флажков. Пропущенные ворота = 3 секунды штрафа', 'Берегись деревьев и камней. Синий трамплин подбросит тебя над всем!', 'Трасса: побеждает самый быстрый · Бесконечно: 3 сердца, падение или пропуск ворот отнимают одно'], helpTouch: ['Держи палец на экране — лыжник едет к нему', 'Или кнопки: ◀ ▶ поворот, ✋ тормоз, ⏬ пригнуться', 'Проезжай между каждой парой флажков. Пропущенные ворота = 3 секунды штрафа', 'Берегись деревьев и камней. Синий трамплин подбросит тебя над всем!'], m_c1: 'Зелёная трасса', m_c2: 'Синяя трасса', m_c3: 'Чёрная трасса', m_endless: 'Бесконечно', oops: 'Ой!', combo: '{n} ворот подряд!', jump: 'Прыжок!', finish: 'ФИНИШ', missed: 'Пропущено', gates: 'Ворота', hearts: 'Сердца', dist: 'Дистанция', stats: 'Ворот: {g} · Прыжков: {j}', res: 'Ворот: {g} из {n} · Штраф: {p} с', gold: '🥇 Золотая медаль!', silver: '🥈 Серебряная медаль!', bronze: '🥉 Бронзовая медаль!', fin: 'Ты на финише!' },
    de: { title: 'Gipfel-Slalom', help: ['← → oder A D — nach links und rechts lenken', '↓ — Hocke für mehr Tempo, ↑ — bremsen', 'Fahr zwischen jedem Flaggenpaar durch. Verpasstes Tor = 3 Sekunden Strafe', 'Pass auf Bäume und Felsen auf. Eine blaue Schanze lässt dich über alles springen!', 'Strecke: der Schnellste gewinnt · Endlos: 3 Herzen, jeder Sturz oder verpasste Tor kostet eins'], helpTouch: ['Halte den Finger auf den Bildschirm – der Skifahrer fährt dorthin', 'Oder nutze die Tasten: ◀ ▶ lenken, ✋ bremsen, ⏬ Hocke', 'Fahr zwischen jedem Flaggenpaar durch. Verpasstes Tor = 3 Sekunden Strafe', 'Pass auf Bäume und Felsen auf. Eine blaue Schanze lässt dich über alles springen!'], m_c1: 'Grüne Piste', m_c2: 'Blaue Piste', m_c3: 'Schwarze Piste', m_endless: 'Endlos', oops: 'Hoppla!', combo: '{n} Tore in Folge!', jump: 'Sprung!', finish: 'ZIEL', missed: 'Verpasst', gates: 'Tore', hearts: 'Herzen', dist: 'Strecke', stats: 'Tore: {g} · Sprünge: {j}', res: 'Tore: {g} von {n} · Strafe: {p} s', gold: '🥇 Goldmedaille!', silver: '🥈 Silbermedaille!', bronze: '🥉 Bronzemedaille!', fin: 'Du bist im Ziel!' },
  };

  GK.register('ski-slalom', {
    w: W, h: H, bg: '#cfe4f7', accent: '#2f7cf6',
    modes: [{ id: 'c1', label: 'm_c1' }, { id: 'c2', label: 'm_c2' }, { id: 'c3', label: 'm_c3' }, { id: 'endless', label: 'm_endless' }],
    get lowerIsBetter() { return !!(LIVE && isCourse(LIVE.mode)); },
    fmt: (v, g) => (isCourse(g.mode) ? fmtTime(v) : v + ' m'),
    touch: [['ArrowLeft', '◀'], ['ArrowRight', '▶'], null, ['ArrowUp', '✋'], ['ArrowDown', '⏬']],
    text: TXT,

    init(g) {
      LIVE = g;
      const S = g.s = newState(g);
      build(g, S);
      if (g.demo) { S.cd = 0; S.y = 900; S.x = S.gates[3] ? S.gates[3].x - 10 : 400; S.ang = -0.3; S.spd = 0; }
    },

    step(g) {
      const S = g.s;
      S.t++;
      for (const f of S.flakes) { f.y += f.v + S.spd * 0.15; f.x += Math.sin((S.t + f.y) * 0.02) * 0.4; if (f.y > H) { f.y = -4; f.x = Math.random() * W; } }
      for (const o of S.obs) if (o.shake > 0) o.shake--;
      if (S.cd > 0) {
        S.cd--;
        if (S.cd % 50 === 0 && S.cd > 0) g.sfx('tick', { p: 1.2 });
        if (S.cd === 0) { g.sfx('start'); g.msg(g.t('go'), 700, '#2f7cf6'); }
      } else if (!S.finished) {
        if (!S.over) { S.time++; moveOn(g, S); }
        else if (S.fall > 0) S.fall--;
        if (!S.over) {
          checkGates(g, S);
          hitObstacles(g, S);
        }
        if (!isCourse(g.mode)) {
          g.score = Math.floor(S.dist);
          // ממשיכים לייצר מדרון
          while (S.nextY < S.y + 2400) { const P = endlessParams(S.gi); addSegment(S, S.gi, P, Math.random); S.gi++; }
          S.P = endlessParams(Math.max(0, S.gi - 8));
          // מנקים מה שעבר
          if (S.obs.length > 200) S.obs = S.obs.filter(o => o.y > S.y - 400);
          if (S.gates.length > 60) S.gates = S.gates.filter(gt => gt.y > S.y - 400);
        } else if (S.y >= S.finishY) {
          S.finished = true;
          const total = Math.round(S.time / 60 * 100) + S.pen * 100;
          const P = S.P, sec = total / 100;
          const medal = sec <= P.par ? 'gold' : sec <= P.par * 1.15 ? 'silver' : sec <= P.par * 1.35 ? 'bronze' : null;
          g.burst(S.x, SY, { n: 70, color: ['#ef4646', '#2f7cf6', '#ffd166', '#7dffb0', '#ffffff'], speed: 6, life: 60 });
          g.sfx('win');
          g.after(1.2, () => { if (g.s === S) g.end({ result: 'win', score: total, scoreLabel: g.t('time'), title: medal ? g.t(medal) : g.t('fin'), text: g.t('res', { g: S.passed, n: S.gates.length, p: S.pen }) }); });
        }
      } else {
        // אחרי הסיום מאטים
        S.spd *= 0.94; S.y += S.spd; S.vx *= 0.9; S.x += S.vx;
      }
      if (isCourse(g.mode)) {
        const b = g.getBest();
        g.hud([[g.t('time'), fmtTime(Math.round(S.time / 60 * 100) + S.pen * 100)], [g.t('gates'), S.passed + ' / ' + S.gates.length], [g.t('missed'), S.missed, S.missed ? '#ff6b6b' : null], [g.t('best'), b === null ? '—' : fmtTime(b)]]);
      } else {
        const b = g.getBest();
        g.hud([[g.t('dist'), Math.floor(S.dist) + ' m'], [g.t('hearts'), '❤'.repeat(Math.max(0, S.hearts)) || '—', '#ff6b6b'], [g.t('score'), S.passed], [g.t('best'), b === null ? '—' : b + ' m']]);
      }
    },

    idle(g) {
      const S = g.s; if (!S) return;
      S.t++;
      for (const f of S.flakes) { f.y += f.v; if (f.y > H) { f.y = -4; f.x = Math.random() * W; } }
    },

    // בוט לבדיקות: מכוון לאמצע השער הבא, עוקף עצים וסלעים — דרך אותם מקשים של השחקן
    bot(g) {
      const S = g.s;
      if (!S || S.cd > 0 || S.finished || S.over) return;
      const next = S.gates.find(gt => !gt.done && gt.y > S.y);
      let tx = next ? next.x : 400;
      if (next) {
        // בכיוון השער, לפי כמה זמן נשאר
        const frames = Math.max(1, (next.y - S.y) / Math.max(1, S.spd));
        const need = (tx - S.x) / frames;
        if (Math.abs(need) < 1.2) tx = S.x + need * 20;
      }
      for (const o of S.obs) {
        if (o.k === 'ramp') continue;
        const dy = o.y - S.y;
        if (dy < -10 || dy > 130) continue;
        const px = S.x + S.vx * (dy / Math.max(1, S.spd));
        if (Math.abs(px - o.x) < 34) tx = o.x + (S.x < o.x ? -60 : 60);
      }
      const d = tx - S.x;
      for (const c of ['ArrowLeft', 'ArrowRight']) g.keys.delete(c);
      if (d < -6) g.keys.add('ArrowLeft');
      else if (d > 6) g.keys.add('ArrowRight');
    },

    onPause(g) { if (g.s) g.s.drag = null; },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      if (type === 'down') S.drag = { id: p.id, x: p.x };
      else if (type === 'move' && S.drag && S.drag.id === p.id) S.drag.x = p.x;
      else if (type === 'up' && S.drag && S.drag.id === p.id) S.drag = null;
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      const camY = S.y - SY;
      drawWorld(g, ctx, S, camY, S.t / 60);
      if (S.cd > 0) {
        const n = Math.ceil(S.cd / 50);
        const u = (S.cd % 50) / 50;
        g.text(ctx, String(n), W / 2, H * 0.52, { size: 90 + u * 40, color: '#2f7cf6', stroke: '#fff', strokeW: 10, alpha: 0.4 + u * 0.6 });
        g.text(ctx, g.t(g.mode === 'endless' ? 'm_endless' : 'm_' + g.mode), W / 2, H * 0.72, { size: 28, color: '#1d3557', stroke: '#fff', strokeW: 6 });
      }
      if (S.drag && !g.demo) {
        ctx.strokeStyle = 'rgba(47,124,246,.35)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(S.drag.x, H - 10); ctx.lineTo(S.drag.x, H - 50); ctx.stroke();
      }
    },

    cover(ctx, w, h, k) {
      ctx.save();
      ctx.scale(w / W, h / H * 1.0);
      const S = newState({});
      drawSnow(ctx, W, H, 0);
      // עקבות מעוגלות
      ctx.strokeStyle = 'rgba(150,180,215,.6)'; ctx.lineWidth = 3;
      for (const off of [-6, 6]) { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const y = -10 + i * 6.8, x = 470 + Math.sin((262 - y) / 70) * 120 + off; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      drawRamp(k, ctx, 600, 470, 90, 34);
      const flags = [[250, 150, '#ef4646', 120], [520, 320, '#2f7cf6', 120], [270, 520, '#ef4646', 120]];
      for (const [x, y, c, gap] of flags) { drawFlag(ctx, x - gap / 2, y, c, 1, 0.3, 0); drawFlag(ctx, x + gap / 2, y, c, -1, 0.3, 0); }
      const trees = [[60, 90, 1.2], [130, 300, 1], [720, 140, 1.3], [690, 330, 1.1], [80, 560, 1.2], [760, 560, 1], [420, 610, 0.9]];
      trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, s]) => drawTree(ctx, x, y, s, 0));
      drawRock(ctx, 420, 210, 1.2);
      drawSkier(ctx, 470, 270, -0.45, { lift: 0 });
      // ענן שלג מאחורי הגולש
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.arc(492 + i * 4 + Math.sin(i) * 6, 292 - i * 2 + Math.cos(i * 2) * 5, 3 + (i % 4), 0, Math.PI * 2); ctx.fill(); }
      for (const f of S.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    },
  });
})();
