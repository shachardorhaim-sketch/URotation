// ============================================================
//  מהיר כברק — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חבילה של 5 מבחני תגובה קצרים: רמזור ירוק, הצורה השונה, תפיסת כוכב נופל,
//  עצירת המחוג באזור, ותגובה להבזקים. התוצאות במילישניות וניקוד כולל.
//  גם ל-2 שחקנים במסך מפוצל: שחקן 1 במקש A, שחקן 2 במקש L.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const W = 800, H = 600;
  const ORDER = ['light', 'odd', 'star', 'needle', 'flash'];
  const PCOL = ['#4fc3ff', '#ff7a59'];
  const SHAPES = ['circle', 'square', 'tri', 'star', 'heart', 'diamond'];
  const SCOL = ['#ff5d8f', '#4fd1c5', '#ffd84d', '#9b8cff', '#7ee081'];
  const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- זמן מדויק: שעון הניסיון + מה שעבר מאז הצעד האחרון ----------
  function nowT(S) { return S.tt + clamp((now() - S.stepPerf) / 1000, 0, 1 / 60); }
  const two = g => g.mode === '2p';
  const players = g => (two(g) ? [0, 1] : [0]);

  // ---------- המבחנים ----------
  const TESTS = {
    // 1. רמזור: מחכים לירוק ולוחצים מהר
    light: {
      trials: 3,
      start(S) { S.goAt = rnd(1.3, 3.4); },
      step(g, S) {
        if (!S.green && S.tt >= S.goAt) { S.green = true; g.sfx('pop', { p: 1.4 }); }
        for (const p of S.act) { const P = S.P[p]; if (!P.done && S.tt > S.goAt + 1.5) finishTrial(g, p, 1500, 'tooSlow'); }
      },
      press(g, S, p) {
        if (!S.green) { finishTrial(g, p, 1000, 'tooEarly'); return; }
        finishTrial(g, p, (nowT(S) - S.goAt) * 1000);
      },
      bot(S, p) { return S.green && S.tt - S.goAt > S.P[p].botR; },
      draw(g, ctx, S, V, p, s) {
        const cx = V.cx, cy = V.cy - 10 * s, P = S.P[p];
        const early = P.done && P.tag === 'tooEarly';
        ctx.fillStyle = '#2a2d3a'; g.rr(ctx, cx - 70 * s, cy - 170 * s, 140 * s, 330 * s, 34 * s); ctx.fill();
        ctx.strokeStyle = '#4a4f63'; ctx.lineWidth = 5 * s; ctx.stroke();
        ctx.fillStyle = '#2a2d3a'; ctx.fillRect(cx - 12 * s, cy + 160 * s, 24 * s, 70 * s);
        const lamps = [['#ff4d4d', !S.green && !early], ['#ffd84d', early], ['#43e97b', S.green]];
        lamps.forEach(([c, on], i) => {
          const ly = cy - 105 * s + i * 105 * s;
          ctx.fillStyle = '#111320'; g.circle(ctx, cx, ly, 44 * s); ctx.fill();
          if (on) {
            ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 40 * s;
            const gr = ctx.createRadialGradient(cx - 12 * s, ly - 12 * s, 4 * s, cx, ly, 40 * s);
            gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, c); gr.addColorStop(1, g.shade(c, -0.4));
            ctx.fillStyle = gr; g.circle(ctx, cx, ly, 38 * s); ctx.fill(); ctx.restore();
          } else { ctx.fillStyle = g.shade(c, -0.72); g.circle(ctx, cx, ly, 38 * s); ctx.fill(); }
        });
        const msg = P.done ? '' : S.green ? g.t('now') : g.t('wait');
        if (msg) g.text(ctx, msg, cx, V.y + V.h - 34 * s, { size: 30 * s, color: S.green ? '#43e97b' : '#ff8a80', stroke: 'rgba(0,0,0,.6)', strokeW: 5 });
      },
    },
    // 2. הצורה השונה: רשת של צורות זהות, ופתאום אחת שונה
    odd: {
      trials: 3,
      start(S) { S.oddAt = rnd(1.6, 3.8); S.swapAt = 0; S.oddCell = Math.floor(Math.random() * 9); S.oddShown = false; S.grid = null; },
      step(g, S) {
        if (!S.oddShown && S.tt >= S.swapAt) {
          // הרשת מתחלפת כל כמה רגעים כדי שיהיה קשה "לחכות" לשינוי
          const base = SHAPES[Math.floor(Math.random() * SHAPES.length)], col = SCOL[Math.floor(Math.random() * SCOL.length)];
          S.grid = { base, col, odd: null };
          S.swapAt = S.tt + rnd(0.55, 0.95);
          g.sfx('tick', { p: 0.7 });
        }
        if (!S.oddShown && S.tt >= S.oddAt) {
          S.oddShown = true; S.oddT = S.tt;
          let o; do { o = SHAPES[Math.floor(Math.random() * SHAPES.length)]; } while (o === S.grid.base);
          S.grid.odd = o;
        }
        for (const p of S.act) { const P = S.P[p]; if (!P.done && S.oddShown && S.tt > S.oddT + 2) finishTrial(g, p, 2000, 'tooSlow'); }
      },
      press(g, S, p, at) {
        if (!S.oddShown) { finishTrial(g, p, 1000, 'tooEarly'); return; }
        if (at && at.cell != null && at.cell !== S.oddCell) { S.P[p].pen = (S.P[p].pen || 0) + 300; g.sfx('error'); g.float(at.x, at.y, '+300', { color: '#ff8a80', size: 20 }); return; }
        finishTrial(g, p, (nowT(S) - S.oddT) * 1000 + (S.P[p].pen || 0));
      },
      bot(S, p) { return S.oddShown && S.tt - S.oddT > S.P[p].botR + 0.15; },
      cells(V, s) {
        const c = 92 * s, out = [];
        for (let i = 0; i < 9; i++) out.push({ x: V.cx + ((i % 3) - 1) * c * 1.12, y: V.cy - 6 * s + (Math.floor(i / 3) - 1) * c * 1.12, r: c / 2 });
        return out;
      },
      draw(g, ctx, S, V, p, s) {
        if (!S.grid) return;
        const cells = this.cells(V, s), P = S.P[p];
        cells.forEach((c, i) => {
          ctx.fillStyle = 'rgba(255,255,255,.07)'; g.rr(ctx, c.x - c.r, c.y - c.r, c.r * 2, c.r * 2, 16 * s); ctx.fill();
          const sh = S.grid.odd && i === S.oddCell ? S.grid.odd : S.grid.base;
          const hl = P.done && S.grid.odd && i === S.oddCell;
          if (hl) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4 * s; g.rr(ctx, c.x - c.r, c.y - c.r, c.r * 2, c.r * 2, 16 * s); ctx.stroke(); }
          shape(ctx, sh, c.x, c.y, c.r * 0.6, S.grid.col);
        });
      },
    },
    // 3. כוכב נופל: לוחצים בדיוק כשהוא עובר בטבעת
    star: {
      trials: 3,
      start(S) {
        S.y0 = -0.05; S.line = 0.78;
        S.v = rnd(0.12, 0.3); S.a = rnd(0.05, 0.4) * (S.trial + 1) * 0.55;
        S.delay = rnd(0.5, 1.2); S.sx = rnd(-0.25, 0.25);
        // מתי הכוכב חוצה את הקו (פתרון של y0 + v·t + a·t²/2 = line)
        const d = S.line - S.y0;
        S.cross = S.delay + (-S.v + Math.sqrt(S.v * S.v + 2 * S.a * d)) / S.a;
      },
      starY(S, t) { const u = Math.max(0, t - S.delay); return S.y0 + S.v * u + S.a * u * u / 2; },
      step(g, S) {
        for (const p of S.act) { const P = S.P[p]; if (!P.done && S.tt > S.cross + 0.5) finishTrial(g, p, 500, 'missed'); }
      },
      press(g, S, p) {
        if (S.tt < S.delay) { finishTrial(g, p, 500, 'tooEarly'); return; }
        const t = nowT(S);
        S.P[p].caughtY = this.starY(S, t);
        finishTrial(g, p, Math.abs(t - S.cross) * 1000, Math.abs(t - S.cross) < 0.03 ? 'perfect' : null);
      },
      bot(S, p) { return S.tt >= S.cross - 1 / 60 + S.P[p].botJ; },
      draw(g, ctx, S, V, p, s) {
        const P = S.P[p], top = V.y + 20 * s, bot = V.y + V.h - 40 * s, x = V.cx + S.sx * V.w * 0.6;
        const ly = top + (bot - top) * S.line;
        // טבעת התפיסה
        ctx.strokeStyle = 'rgba(126,240,255,.35)'; ctx.lineWidth = 2 * s; ctx.setLineDash([8 * s, 8 * s]);
        ctx.beginPath(); ctx.moveTo(V.x + 20 * s, ly); ctx.lineTo(V.x + V.w - 20 * s, ly); ctx.stroke(); ctx.setLineDash([]);
        ctx.save(); ctx.shadowColor = '#7ef0ff'; ctx.shadowBlur = 18 * s;
        ctx.strokeStyle = '#7ef0ff'; ctx.lineWidth = 6 * s;
        ctx.beginPath(); ctx.ellipse(x, ly, 46 * s, 14 * s, 0, 0, TAU); ctx.stroke(); ctx.restore();
        const t = P.done && P.caughtY != null ? null : S.tt;
        const yy = t == null ? P.caughtY : this.starY(S, t);
        if (S.tt < S.delay - 0.001 && !P.done) return;
        const y = top + (bot - top) * yy;
        if (y > V.y + V.h + 40) return;
        // שובל
        for (let k = 1; k <= 6; k++) { const yk = top + (bot - top) * this.starY(S, Math.max(S.delay, (t == null ? S.tt : t) - k * 0.035)); ctx.fillStyle = 'rgba(255,230,120,' + (0.3 - k * 0.045) + ')'; g.circle(ctx, x, yk, (22 - k * 2.5) * s); ctx.fill(); }
        ctx.save(); ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 24 * s;
        ctx.fillStyle = P.done && P.caughtY != null ? '#ffffff' : '#ffe066';
        starPath(ctx, x, y, 24 * s, S.tt * 2); ctx.fill(); ctx.restore();
      },
    },
    // 4. מחוג: עוצרים אותו בתוך האזור הירוק
    needle: {
      trials: 3,
      start(S) {
        S.zone = rnd(-1.0, 1.0); S.zw = 0.2 - S.trial * 0.03;
        S.omega = 2.4 + S.trial * 1.1; S.ph = Math.random() * TAU;
      },
      ang(S, t) { return Math.sin(S.ph + t * S.omega) * 1.35; },
      step(g, S) {
        for (const p of S.act) { const P = S.P[p]; if (!P.done && S.tt > 4.5) finishTrial(g, p, 600, 'tooSlow'); }
      },
      press(g, S, p) {
        const t = nowT(S), a = this.ang(S, t);
        // כמה זמן היה לוקח למחוג להגיע למרכז האזור, במהירות שלו ברגע הלחיצה
        const speed = Math.max(0.6, Math.abs(Math.cos(S.ph + t * S.omega) * 1.35 * S.omega));
        const err = Math.abs(a - S.zone);
        S.P[p].stopA = a;
        finishTrial(g, p, Math.min(600, err / speed * 1000), err < S.zw / 2 ? 'inZone' : null);
      },
      bot(S, p) { return Math.abs(this.ang(S, S.tt) - S.zone) < 0.06 + Math.abs(S.P[p].botJ); },
      draw(g, ctx, S, V, p, s) {
        const P = S.P[p], cx = V.cx, cy = V.cy + 90 * s, R = 170 * s;
        ctx.fillStyle = '#1f2236'; ctx.beginPath(); ctx.arc(cx, cy, R + 18 * s, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 22 * s; ctx.strokeStyle = '#3a3f5c'; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.07, Math.PI * 1.93); ctx.stroke();
        const za = -Math.PI / 2 + S.zone;
        ctx.save(); ctx.shadowColor = '#43e97b'; ctx.shadowBlur = 16 * s;
        ctx.strokeStyle = '#43e97b'; ctx.beginPath(); ctx.arc(cx, cy, R, za - S.zw / 2, za + S.zw / 2); ctx.stroke(); ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2 * s;
        for (let k = -6; k <= 6; k++) { const a = -Math.PI / 2 + k * 0.225; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (R - 22 * s), cy + Math.sin(a) * (R - 22 * s)); ctx.lineTo(cx + Math.cos(a) * (R - 12 * s), cy + Math.sin(a) * (R - 12 * s)); ctx.stroke(); }
        const a = -Math.PI / 2 + (P.done && P.stopA != null ? P.stopA : this.ang(S, S.tt));
        ctx.save(); ctx.strokeStyle = P.done ? (P.tag === 'inZone' ? '#43e97b' : '#ff8a80') : '#ffffff'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6 * s;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (R - 6 * s), cy + Math.sin(a) * (R - 6 * s)); ctx.stroke(); ctx.restore();
        ctx.fillStyle = '#ffd84d'; g.circle(ctx, cx, cy, 14 * s); ctx.fill();
      },
    },
    // 5. הבזקים: לוחצים על כל הבזק, וסופרים כמה תפסת
    flash: {
      trials: 1,
      start(S) {
        S.flashes = [];
        let t = rnd(1.0, 1.6);
        const n = 6;
        for (let i = 0; i < n; i++) { S.flashes.push(t); t += Math.random() < 0.25 ? rnd(0.32, 0.45) : rnd(0.7, 1.5); }
        S.flashEnd = t + 0.4;
        S.nextFlash = 0;
        for (const p of S.act) Object.assign(S.P[p], { got: 0, extra: 0, rsum: 0, claimed: [] });
      },
      litIdx(S, t) { for (let i = S.flashes.length - 1; i >= 0; i--) if (t >= S.flashes[i]) return i; return -1; },
      step(g, S) {
        while (S.nextFlash < S.flashes.length && S.tt >= S.flashes[S.nextFlash]) { S.nextFlash++; g.sfx('tick', { p: 1.6 }); }
        if (S.tt >= S.flashEnd) for (const p of S.act) {
          const P = S.P[p];
          if (P.done) continue;
          const miss = S.flashes.length - P.got;
          finishTrial(g, p, (P.rsum + miss * 800 + P.extra * 300) / S.flashes.length, null, P.got + '/' + S.flashes.length);
        }
      },
      press(g, S, p) {
        const P = S.P[p], t = nowT(S), i = this.litIdx(S, t);
        if (i >= 0 && t - S.flashes[i] < 0.8 && !P.claimed[i]) {
          P.claimed[i] = true; P.got++; P.rsum += (t - S.flashes[i]) * 1000;
          g.sfx('coin', { p: 1 + P.got * 0.05 });
          P.pop = 1;
        } else { P.extra++; g.sfx('error'); P.bad = 1; }
      },
      bot(S, p) { const P = S.P[p], i = this.litIdx(S, S.tt); return i >= 0 && !P.claimed[i] && S.tt - S.flashes[i] > P.botR * 0.8; },
      draw(g, ctx, S, V, p, s) {
        const P = S.P[p], cx = V.cx, cy = V.cy - 20 * s;
        const i = this.litIdx(S, S.tt), lit = i >= 0 && S.tt - S.flashes[i] < 0.16;
        // נורה
        ctx.save();
        if (lit) { ctx.shadowColor = '#fff6a0'; ctx.shadowBlur = 70 * s; }
        const gr = ctx.createRadialGradient(cx - 20 * s, cy - 30 * s, 6 * s, cx, cy, 95 * s);
        if (lit) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#fff6a0'); gr.addColorStop(1, '#ffc93c'); }
        else { gr.addColorStop(0, '#5a5f78'); gr.addColorStop(1, '#2a2d3e'); }
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, 90 * s, Math.PI * 0.8, Math.PI * 2.2); ctx.lineTo(cx + 40 * s, cy + 105 * s); ctx.lineTo(cx - 40 * s, cy + 105 * s); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#8a8fa8'; ctx.fillRect(cx - 42 * s, cy + 105 * s, 84 * s, 34 * s);
        ctx.fillStyle = '#6a6f88'; for (let k = 0; k < 3; k++) ctx.fillRect(cx - 42 * s, cy + 110 * s + k * 10 * s, 84 * s, 4 * s);
        ctx.strokeStyle = lit ? '#ff9f1c' : '#7a7f98'; ctx.lineWidth = 4 * s;
        ctx.beginPath(); ctx.moveTo(cx - 20 * s, cy + 100 * s); ctx.lineTo(cx - 12 * s, cy + 10 * s); ctx.lineTo(cx, cy + 30 * s); ctx.lineTo(cx + 12 * s, cy + 10 * s); ctx.lineTo(cx + 20 * s, cy + 100 * s); ctx.stroke();
        // ספירה
        const n = S.flashes ? S.flashes.length : 6;
        for (let k = 0; k < n; k++) {
          const x = cx + (k - (n - 1) / 2) * 34 * s, y = V.y + V.h - 40 * s;
          ctx.fillStyle = P.claimed && P.claimed[k] ? '#43e97b' : k < S.nextFlash ? 'rgba(255,138,128,.8)' : 'rgba(255,255,255,.18)';
          g.circle(ctx, x, y, 11 * s); ctx.fill();
        }
      },
    },
  };

  // ---------- זרימה ----------
  function newPlayer() { return { res: [], done: false, ms: null, tag: null, note: null, botR: 0.25, botJ: 0, pen: 0, total: 0 }; }
  function test(S) { return TESTS[ORDER[S.ti]]; }
  function beginTest(g, i) {
    const S = g.s;
    S.ti = i; S.phase = 'intro'; S.pt = 0; S.trial = 0;
    for (const p of S.act) S.P[p].res = [];
    g.sfx('whoosh');
  }
  function beginTrial(g) {
    const S = g.s;
    S.phase = 'run'; S.tt = 0; S.green = false; S.stepPerf = now();
    for (const p of S.act) Object.assign(S.P[p], { done: false, ms: null, tag: null, note: null, pen: 0, caughtY: null, stopA: null, botR: rnd(0.2, 0.36), botJ: rnd(-0.03, 0.03) });
    test(S).start(S);
  }
  function finishTrial(g, p, ms, tag, note) {
    const S = g.s, P = S.P[p];
    if (P.done || S.phase !== 'run') return;
    P.done = true; P.ms = Math.max(0, Math.round(ms)); P.tag = tag || null; P.note = note || null;
    P.res.push(P.ms);
    const V = views(g)[two(g) ? p : 0];
    const good = P.ms < (ORDER[S.ti] === 'star' || ORDER[S.ti] === 'needle' ? 60 : 300);
    g.float(V.cx, V.y + 70, (tag && tag !== 'perfect' && tag !== 'inZone' ? g.t(tag) + ' ' : '') + P.ms + g.t('ms'), { color: tag === 'tooEarly' || tag === 'tooSlow' || tag === 'missed' ? '#ff8a80' : good ? '#7cff8a' : '#ffffff', size: 30, life: 70 });
    if (tag === 'tooEarly') { g.sfx('error'); g.shake(4); }
    else if (tag === 'perfect' || tag === 'inZone') { g.sfx('power'); g.burst(V.cx, V.cy, { n: 26, color: ['#ffe066', '#7ef0ff', '#ffffff'], speed: 4, life: 40 }); }
    else if (tag === 'tooSlow' || tag === 'missed') g.sfx('lose');
    else g.sfx('score', { p: good ? 1.2 : 0.9 });
    if (S.act.every(q => S.P[q].done)) { S.phase = 'gap'; S.pt = 0; }
  }
  function testScore(ms) { return Math.max(0, Math.round(1000 - ms)); }
  const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  function endTest(g) {
    const S = g.s;
    for (const p of S.act) {
      const P = S.P[p], m = Math.round(avg(P.res));
      P.sum[S.ti] = m;
      P.total += testScore(m);
    }
    if (two(g)) {
      const a = S.P[0].sum[S.ti], b = S.P[1].sum[S.ti];
      const w = a < b ? 0 : b < a ? 1 : -1;
      S.won[S.ti] = w;
      if (w >= 0) S.P[w].wins++;
    } else g.score = S.P[0].total;
    S.phase = 'result'; S.pt = 0;
    g.sfx('coin');
  }
  function finishAll(g) {
    const S = g.s;
    const lines = ORDER.map((id, i) => g.t('n_' + id) + ': ' + S.act.map(p => S.P[p].sum[i] + g.t('ms')).join(' / ')).join(' · ');
    if (two(g)) {
      const a = S.P[0].wins, b = S.P[1].wins;
      let w = a > b ? 0 : b > a ? 1 : -1;
      if (w < 0) { const ta = S.P[0].total, tb = S.P[1].total; w = ta > tb ? 0 : tb > ta ? 1 : -1; }
      S.keep[w >= 0 ? w : 2]++;
      if (w < 0) g.end({ result: 'draw', score: null, text: a + ' : ' + b + ' · ' + lines });
      else g.end({ winner: g.t(w ? 'p2' : 'p1'), score: null, text: g.t('testsWon') + ' ' + a + ' : ' + b + ' · ' + lines });
    } else {
      const tot = S.P[0].total;
      const rank = tot >= 3900 ? 'rank4' : tot >= 3300 ? 'rank3' : tot >= 2500 ? 'rank2' : 'rank1';
      g.end({ score: tot, title: g.t(rank), text: lines });
    }
  }
  function doPress(g, p, at) {
    const S = g.s;
    if (!S || S.phase !== 'run' || !S.act.includes(p)) return;
    const P = S.P[p];
    if (P.done) return;
    test(S).press(g, S, p, at);
  }

  function views(g) {
    if (two(g)) return [{ x: 0, y: 92, w: 400, h: 440, cx: 200, cy: 312 }, { x: 400, y: 92, w: 400, h: 440, cx: 600, cy: 312 }];
    return [{ x: 0, y: 92, w: 800, h: 460, cx: 400, cy: 322 }];
  }
  const viewScale = V => Math.min(V.w / 520, V.h / 470);

  // ---------- ציור ----------
  function shape(ctx, sh, x, y, r, col) {
    ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3;
    ctx.beginPath();
    if (sh === 'circle') ctx.arc(x, y, r, 0, TAU);
    else if (sh === 'square') ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    else if (sh === 'tri') { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); }
    else if (sh === 'diamond') { ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.8, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.8, y); ctx.closePath(); }
    else if (sh === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
    else if (sh === 'heart') { ctx.moveTo(x, y + r * 0.85); ctx.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.6, y - r * 1.2, x, y - r * 0.4); ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.85); }
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.22, r * 0.13, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function starPath(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath();
  }
  function bolt(ctx, x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = col || '#ffe14d';
    ctx.beginPath(); ctx.moveTo(8, -40); ctx.lineTo(-18, 6); ctx.lineTo(-2, 6); ctx.lineTo(-10, 40); ctx.lineTo(20, -8); ctx.lineTo(3, -8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function icon(g, ctx, id, x, y, r, on) {
    ctx.save();
    ctx.globalAlpha = on ? 1 : 0.45;
    if (id === 'light') { ctx.fillStyle = '#2a2d3a'; g.rr(ctx, x - r * 0.45, y - r, r * 0.9, r * 2, r * 0.3); ctx.fill(); ['#ff4d4d', '#ffd84d', '#43e97b'].forEach((c, i) => { ctx.fillStyle = c; g.circle(ctx, x, y - r * 0.6 + i * r * 0.6, r * 0.24); ctx.fill(); }); }
    else if (id === 'odd') { for (let i = 0; i < 4; i++) shape(ctx, i === 3 ? 'tri' : 'circle', x + (i % 2 - 0.5) * r, y + (Math.floor(i / 2) - 0.5) * r, r * 0.38, i === 3 ? '#ffd84d' : '#4fd1c5'); }
    else if (id === 'star') { ctx.fillStyle = '#ffe066'; starPath(ctx, x, y, r, 0); ctx.fill(); }
    else if (id === 'needle') { ctx.strokeStyle = '#7a80a8'; ctx.lineWidth = r * 0.25; ctx.beginPath(); ctx.arc(x, y + r * 0.5, r, Math.PI, 0); ctx.stroke(); ctx.strokeStyle = '#43e97b'; ctx.beginPath(); ctx.arc(x, y + r * 0.5, r, Math.PI * 1.35, Math.PI * 1.6); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.15; ctx.beginPath(); ctx.moveTo(x, y + r * 0.5); ctx.lineTo(x - r * 0.4, y - r * 0.3); ctx.stroke(); }
    else if (id === 'flash') { ctx.fillStyle = '#fff6a0'; g.circle(ctx, x, y - r * 0.2, r * 0.7); ctx.fill(); ctx.fillStyle = '#8a8fa8'; ctx.fillRect(x - r * 0.32, y + r * 0.45, r * 0.64, r * 0.45); }
    ctx.restore();
  }
  function drawBg(g, ctx, t) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1b1640'); bg.addColorStop(1, '#0c0b1f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(120,110,255,.08)'; ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let i = 0; i < 30; i++) {
      const x = (i * 263.7) % W, y = (i * 151.3) % H, tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i));
      ctx.fillStyle = 'rgba(255,255,255,' + (0.25 * tw) + ')'; g.circle(ctx, x, y, 1.6); ctx.fill();
    }
  }
  function drawHeader(g, ctx, S, t) {
    for (let i = 0; i < 5; i++) {
      const x = W / 2 + (i - 2) * 70, y = 34, on = i === S.ti, done = i < S.ti || (i === S.ti && S.phase === 'result');
      ctx.fillStyle = on ? 'rgba(255,225,77,.18)' : 'rgba(255,255,255,.06)';
      g.rr(ctx, x - 28, y - 26, 56, 52, 14); ctx.fill();
      if (on) { ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2.5; ctx.stroke(); }
      icon(g, ctx, ORDER[i], x, y, 15, on || done);
      if (done) { ctx.fillStyle = '#43e97b'; g.circle(ctx, x + 22, y - 20, 8); ctx.fill(); g.text(ctx, '✓', x + 22, y - 19, { size: 12, color: '#0b1a10' }); }
    }
    // ניסיונות
    const T = test(S);
    if (S.phase === 'run' || S.phase === 'gap') for (let k = 0; k < T.trials; k++) {
      ctx.fillStyle = k < S.trial + (S.phase === 'gap' ? 1 : 0) ? '#ffe14d' : 'rgba(255,255,255,.2)';
      g.circle(ctx, W / 2 + (k - (T.trials - 1) / 2) * 18, 76, 5); ctx.fill();
    }
  }
  function drawIntro(g, ctx, S, t) {
    const id = ORDER[S.ti], k = Math.min(1, S.pt / 0.3), sc = g.ease.back(k);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -H / 2);
    ctx.fillStyle = 'rgba(20,18,50,.92)'; g.rr(ctx, 130, 140, 540, 330, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,77,.6)'; ctx.lineWidth = 3; ctx.stroke();
    icon(g, ctx, id, W / 2, 205, 34, true);
    g.text(ctx, (S.ti + 1) + '/5 · ' + g.t('n_' + id), W / 2, 272, { size: 34, color: '#ffe14d', maxW: 500 });
    g.text(ctx, g.t('i_' + id), W / 2, 322, { size: 20, color: '#fff', weight: 700, maxW: 500 });
    g.text(ctx, g.t(two(g) ? 'keys2' : 'keys1'), W / 2, 362, { size: 16, color: 'rgba(255,255,255,.7)', weight: 600, maxW: 500 });
    const left = Math.max(1, Math.ceil(S.introLen - S.pt));
    g.text(ctx, String(left), W / 2, 425, { size: 44, color: '#7ef0ff' });
    ctx.restore();
  }
  function drawResult(g, ctx, S, t) {
    const k = Math.min(1, S.pt / 0.25);
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(20,18,50,.9)'; g.rr(ctx, 150, 170, 500, 270, 24); ctx.fill();
    g.text(ctx, g.t('n_' + ORDER[S.ti]), W / 2, 210, { size: 28, color: '#ffe14d' });
    if (two(g)) {
      for (const p of [0, 1]) {
        const x = W / 2 + (p ? 120 : -120), win = S.won[S.ti] === p;
        g.text(ctx, g.t(p ? 'p2' : 'p1'), x, 262, { size: 20, color: PCOL[p] });
        g.text(ctx, S.P[p].sum[S.ti] + g.t('ms'), x, 312, { size: 42, color: win ? '#7cff8a' : '#ffffff' });
        if (win) g.text(ctx, '🏆', x, 365, { size: 30 });
      }
      if (S.won[S.ti] < 0) g.text(ctx, g.t('draw'), W / 2, 365, { size: 24, color: '#fff' });
    } else {
      const P = S.P[0], ms = P.sum[S.ti];
      g.text(ctx, ms + g.t('ms'), W / 2, 285, { size: 56, color: '#ffffff' });
      g.text(ctx, '+' + testScore(ms) + ' ' + g.t('points'), W / 2, 345, { size: 24, color: '#7cff8a' });
      g.text(ctx, g.t('total') + ': ' + P.total, W / 2, 395, { size: 20, color: 'rgba(255,255,255,.8)', weight: 700 });
    }
    ctx.restore();
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: {
      title: 'מהיר כברק',
      tagline: '5 מבחני תגובה קצרים — כמה מהר אתה באמת?',
      help: ['5 מבחנים: רמזור ירוק, הצורה השונה, כוכב נופל, מחוג באזור, והבזקים', 'שחקן אחד: רווח, Enter או קליק. בצורה השונה אפשר גם ללחוץ ישר עליה', 'התוצאות במילישניות (אלפיות שנייה) — פחות זה יותר טוב!', '2 שחקנים: שחקן 1 במקש A, שחקן 2 במקש L. מי שמנצח ביותר מבחנים — מנצח'],
      helpTouch: ['5 מבחנים: רמזור ירוק, הצורה השונה, כוכב נופל, מחוג באזור, והבזקים', 'הקש על המסך בזמן הנכון. בצורה השונה — הקש עליה', 'התוצאות במילישניות (אלפיות שנייה) — פחות זה יותר טוב!', '2 שחקנים: כל אחד מקיש על חצי המסך שלו'],
      n_light: 'רמזור ירוק', n_odd: 'הצורה השונה', n_star: 'כוכב נופל', n_needle: 'מחוג באזור', n_flash: 'הבזקים',
      i_light: 'חכה לאור הירוק — ואז לחץ הכי מהר שאפשר!', i_odd: 'הצורות מתחלפות. ברגע שאחת שונה — לחץ!', i_star: 'לחץ בדיוק כשהכוכב עובר בטבעת', i_needle: 'עצור את המחוג בתוך האזור הירוק', i_flash: 'לחץ על כל הבזק של הנורה. אל תפספס!',
      keys1: 'רווח · Enter · קליק', keys2: 'שחקן 1: A · שחקן 2: L', wait: 'חכה…', now: 'עכשיו!', ms: ' מ״ש',
      tooEarly: 'מוקדם מדי!', tooSlow: 'איטי מדי', missed: 'פספסת', points: 'נקודות', total: 'סך הכול', testsWon: 'מבחנים:',
      rank1: 'צב זריז 🐢', rank2: 'ארנב מהיר 🐇', rank3: 'צ׳יטה! 🐆', rank4: 'מהיר כברק! ⚡',
    },
    en: {
      title: 'Lightning Reflexes',
      tagline: '5 quick reaction tests — how fast are you really?',
      help: ['5 tests: green light, odd one out, falling star, needle in the zone, and flashes', '1 player: Space, Enter or click. In odd one out you can also click the odd shape', 'Results are in milliseconds — lower is better!', '2 players: player 1 presses A, player 2 presses L. Win the most tests to win'],
      helpTouch: ['5 tests: green light, odd one out, falling star, needle in the zone, and flashes', 'Tap the screen at the right moment. In odd one out — tap the odd shape', 'Results are in milliseconds — lower is better!', '2 players: each taps their own half of the screen'],
      n_light: 'Green Light', n_odd: 'Odd One Out', n_star: 'Falling Star', n_needle: 'Needle Zone', n_flash: 'Flashes',
      i_light: 'Wait for the green light — then press as fast as you can!', i_odd: 'The shapes keep changing. The moment one is different — press!', i_star: 'Press exactly when the star passes the ring', i_needle: 'Stop the needle inside the green zone', i_flash: 'Press on every flash of the bulb. Don’t miss one!',
      keys1: 'Space · Enter · click', keys2: 'Player 1: A · Player 2: L', wait: 'Wait…', now: 'Now!', ms: ' ms',
      tooEarly: 'Too early!', tooSlow: 'Too slow', missed: 'Missed', points: 'points', total: 'Total', testsWon: 'Tests:',
      rank1: 'Speedy Turtle 🐢', rank2: 'Quick Rabbit 🐇', rank3: 'Cheetah! 🐆', rank4: 'Lightning Fast! ⚡',
    },
    ar: {
      title: 'سريع كالبرق',
      tagline: '5 اختبارات رد فعل قصيرة — ما مدى سرعتك حقاً؟',
      help: ['5 اختبارات: الضوء الأخضر، الشكل المختلف، النجمة الساقطة، المؤشر في المنطقة، والومضات', 'لاعب واحد: المسافة أو Enter أو النقر. في الشكل المختلف يمكنك النقر عليه مباشرة', 'النتائج بالمللي ثانية — الأقل أفضل!', 'لاعبان: اللاعب 1 يضغط A، واللاعب 2 يضغط L. من يفوز بأكثر الاختبارات يفوز'],
      helpTouch: ['5 اختبارات: الضوء الأخضر، الشكل المختلف، النجمة الساقطة، المؤشر في المنطقة، والومضات', 'المس الشاشة في اللحظة المناسبة. في الشكل المختلف — المسه', 'النتائج بالمللي ثانية — الأقل أفضل!', 'لاعبان: كل واحد يلمس نصف الشاشة الخاص به'],
      n_light: 'الضوء الأخضر', n_odd: 'الشكل المختلف', n_star: 'النجمة الساقطة', n_needle: 'المؤشر', n_flash: 'الومضات',
      i_light: 'انتظر الضوء الأخضر — ثم اضغط بأسرع ما يمكن!', i_odd: 'الأشكال تتغير. عندما يختلف أحدها — اضغط!', i_star: 'اضغط تماماً عندما تمر النجمة بالحلقة', i_needle: 'أوقف المؤشر داخل المنطقة الخضراء', i_flash: 'اضغط عند كل ومضة للمصباح. لا تفوّت أياً منها!',
      keys1: 'المسافة · Enter · نقرة', keys2: 'اللاعب 1: A · اللاعب 2: L', wait: 'انتظر…', now: 'الآن!', ms: ' م.ث',
      tooEarly: 'مبكر جداً!', tooSlow: 'بطيء جداً', missed: 'فاتتك', points: 'نقطة', total: 'المجموع', testsWon: 'الاختبارات:',
      rank1: 'سلحفاة نشيطة 🐢', rank2: 'أرنب سريع 🐇', rank3: 'فهد! 🐆', rank4: 'سريع كالبرق! ⚡',
    },
    es: {
      title: 'Reflejos de Rayo',
      tagline: '5 pruebas de reacción cortas: ¿qué tan rápido eres?',
      help: ['5 pruebas: luz verde, la figura distinta, estrella fugaz, aguja en la zona y destellos', '1 jugador: Espacio, Enter o clic. En la figura distinta también puedes hacer clic en ella', 'Los resultados están en milisegundos: ¡menos es mejor!', '2 jugadores: el jugador 1 pulsa A y el 2 pulsa L. Gana quien gane más pruebas'],
      helpTouch: ['5 pruebas: luz verde, la figura distinta, estrella fugaz, aguja en la zona y destellos', 'Toca la pantalla en el momento justo. En la figura distinta, tócala', 'Los resultados están en milisegundos: ¡menos es mejor!', '2 jugadores: cada uno toca su mitad de la pantalla'],
      n_light: 'Luz Verde', n_odd: 'La Distinta', n_star: 'Estrella Fugaz', n_needle: 'La Aguja', n_flash: 'Destellos',
      i_light: 'Espera la luz verde y pulsa lo más rápido que puedas', i_odd: 'Las figuras cambian. Cuando una sea distinta, ¡pulsa!', i_star: 'Pulsa justo cuando la estrella pase por el aro', i_needle: 'Detén la aguja dentro de la zona verde', i_flash: 'Pulsa en cada destello de la bombilla. ¡No te pierdas ninguno!',
      keys1: 'Espacio · Enter · clic', keys2: 'Jugador 1: A · Jugador 2: L', wait: 'Espera…', now: '¡Ya!', ms: ' ms',
      tooEarly: '¡Muy pronto!', tooSlow: 'Muy lento', missed: 'Fallaste', points: 'puntos', total: 'Total', testsWon: 'Pruebas:',
      rank1: 'Tortuga veloz 🐢', rank2: 'Conejo rápido 🐇', rank3: '¡Guepardo! 🐆', rank4: '¡Rápido como el rayo! ⚡',
    },
    fr: {
      title: 'Réflexes Éclair',
      tagline: '5 petits tests de réaction : es-tu vraiment rapide ?',
      help: ['5 tests : feu vert, l’intrus, étoile filante, aiguille dans la zone et flashs', '1 joueur : Espace, Entrée ou clic. Pour l’intrus, tu peux aussi cliquer dessus', 'Les résultats sont en millisecondes : moins, c’est mieux !', '2 joueurs : le joueur 1 appuie sur A, le joueur 2 sur L. Qui gagne le plus de tests gagne'],
      helpTouch: ['5 tests : feu vert, l’intrus, étoile filante, aiguille dans la zone et flashs', 'Touche l’écran au bon moment. Pour l’intrus, touche-le', 'Les résultats sont en millisecondes : moins, c’est mieux !', '2 joueurs : chacun touche sa moitié de l’écran'],
      n_light: 'Feu Vert', n_odd: 'L’Intrus', n_star: 'Étoile Filante', n_needle: 'L’Aiguille', n_flash: 'Flashs',
      i_light: 'Attends le feu vert, puis appuie le plus vite possible !', i_odd: 'Les formes changent. Dès qu’une est différente, appuie !', i_star: 'Appuie pile quand l’étoile passe dans l’anneau', i_needle: 'Arrête l’aiguille dans la zone verte', i_flash: 'Appuie à chaque flash de l’ampoule. N’en rate aucun !',
      keys1: 'Espace · Entrée · clic', keys2: 'Joueur 1 : A · Joueur 2 : L', wait: 'Attends…', now: 'Maintenant !', ms: ' ms',
      tooEarly: 'Trop tôt !', tooSlow: 'Trop lent', missed: 'Raté', points: 'points', total: 'Total', testsWon: 'Tests :',
      rank1: 'Tortue rapide 🐢', rank2: 'Lapin vif 🐇', rank3: 'Guépard ! 🐆', rank4: 'Rapide comme l’éclair ! ⚡',
    },
    pt: {
      title: 'Reflexos de Raio',
      tagline: '5 testes rápidos de reação: você é rápido mesmo?',
      help: ['5 testes: luz verde, a figura diferente, estrela cadente, ponteiro na zona e flashes', '1 jogador: Espaço, Enter ou clique. Na figura diferente dá para clicar nela', 'Os resultados são em milissegundos: menos é melhor!', '2 jogadores: o jogador 1 aperta A e o 2 aperta L. Vence quem ganhar mais testes'],
      helpTouch: ['5 testes: luz verde, a figura diferente, estrela cadente, ponteiro na zona e flashes', 'Toque na tela na hora certa. Na figura diferente, toque nela', 'Os resultados são em milissegundos: menos é melhor!', '2 jogadores: cada um toca a sua metade da tela'],
      n_light: 'Luz Verde', n_odd: 'A Diferente', n_star: 'Estrela Cadente', n_needle: 'O Ponteiro', n_flash: 'Flashes',
      i_light: 'Espere a luz verde e aperte o mais rápido que puder!', i_odd: 'As figuras mudam. Quando uma for diferente, aperte!', i_star: 'Aperte bem quando a estrela passar pelo anel', i_needle: 'Pare o ponteiro dentro da zona verde', i_flash: 'Aperte a cada flash da lâmpada. Não perca nenhum!',
      keys1: 'Espaço · Enter · clique', keys2: 'Jogador 1: A · Jogador 2: L', wait: 'Espere…', now: 'Agora!', ms: ' ms',
      tooEarly: 'Cedo demais!', tooSlow: 'Lento demais', missed: 'Perdeu', points: 'pontos', total: 'Total', testsWon: 'Testes:',
      rank1: 'Tartaruga ágil 🐢', rank2: 'Coelho veloz 🐇', rank3: 'Guepardo! 🐆', rank4: 'Rápido como um raio! ⚡',
    },
    ru: {
      title: 'Быстрее молнии',
      tagline: '5 коротких тестов на реакцию — насколько ты быстрый?',
      help: ['5 тестов: зелёный свет, лишняя фигура, падающая звезда, стрелка в зоне и вспышки', '1 игрок: Пробел, Enter или клик. В «лишней фигуре» можно нажать прямо на неё', 'Результаты в миллисекундах — чем меньше, тем лучше!', '2 игрока: игрок 1 жмёт A, игрок 2 — L. Побеждает тот, кто выиграл больше тестов'],
      helpTouch: ['5 тестов: зелёный свет, лишняя фигура, падающая звезда, стрелка в зоне и вспышки', 'Коснись экрана в нужный момент. В «лишней фигуре» — коснись её', 'Результаты в миллисекундах — чем меньше, тем лучше!', '2 игрока: каждый касается своей половины экрана'],
      n_light: 'Зелёный свет', n_odd: 'Лишняя фигура', n_star: 'Падающая звезда', n_needle: 'Стрелка', n_flash: 'Вспышки',
      i_light: 'Жди зелёный свет — и жми как можно быстрее!', i_odd: 'Фигуры меняются. Как только одна отличается — жми!', i_star: 'Нажми точно, когда звезда пролетает кольцо', i_needle: 'Останови стрелку в зелёной зоне', i_flash: 'Жми на каждую вспышку лампы. Не пропусти ни одной!',
      keys1: 'Пробел · Enter · клик', keys2: 'Игрок 1: A · Игрок 2: L', wait: 'Жди…', now: 'Жми!', ms: ' мс',
      tooEarly: 'Рано!', tooSlow: 'Медленно', missed: 'Мимо', points: 'очков', total: 'Всего', testsWon: 'Тесты:',
      rank1: 'Шустрая черепаха 🐢', rank2: 'Быстрый кролик 🐇', rank3: 'Гепард! 🐆', rank4: 'Быстрее молнии! ⚡',
    },
    de: {
      title: 'Blitzreflexe',
      tagline: '5 kurze Reaktionstests – wie schnell bist du wirklich?',
      help: ['5 Tests: grünes Licht, die andere Form, Sternschnuppe, Zeiger in der Zone und Blitze', '1 Spieler: Leertaste, Enter oder Klick. Bei der anderen Form kannst du sie auch anklicken', 'Ergebnisse in Millisekunden – weniger ist besser!', '2 Spieler: Spieler 1 drückt A, Spieler 2 drückt L. Wer mehr Tests gewinnt, siegt'],
      helpTouch: ['5 Tests: grünes Licht, die andere Form, Sternschnuppe, Zeiger in der Zone und Blitze', 'Tippe im richtigen Moment auf den Bildschirm. Bei der anderen Form: tippe sie an', 'Ergebnisse in Millisekunden – weniger ist besser!', '2 Spieler: jeder tippt auf seine Bildschirmhälfte'],
      n_light: 'Grünes Licht', n_odd: 'Die Andere', n_star: 'Sternschnuppe', n_needle: 'Der Zeiger', n_flash: 'Blitze',
      i_light: 'Warte auf Grün – dann drück so schnell du kannst!', i_odd: 'Die Formen wechseln. Sobald eine anders ist – drücken!', i_star: 'Drück genau, wenn der Stern durch den Ring fällt', i_needle: 'Stopp den Zeiger in der grünen Zone', i_flash: 'Drück bei jedem Aufblitzen der Lampe. Verpass keins!',
      keys1: 'Leertaste · Enter · Klick', keys2: 'Spieler 1: A · Spieler 2: L', wait: 'Warte…', now: 'Jetzt!', ms: ' ms',
      tooEarly: 'Zu früh!', tooSlow: 'Zu langsam', missed: 'Verpasst', points: 'Punkte', total: 'Gesamt', testsWon: 'Tests:',
      rank1: 'Flinke Schildkröte 🐢', rank2: 'Schneller Hase 🐇', rank3: 'Gepard! 🐆', rank4: 'Blitzschnell! ⚡',
    },
  };

  GK.register('quick-reflex', {
    w: W, h: H, bg: '#14122b', accent: '#ffe14d',
    modes: ['1p', '2p'],
    text: TEXT,

    setup(g) { g.s = { keep: [0, 0, 0] }; },

    init(g) {
      const keep = (g.s && g.s.keep) || [0, 0, 0];
      const act = players(g);
      const P = [0, 1].map(() => Object.assign(newPlayer(), { sum: [], wins: 0 }));
      const S = g.s = { keep, act, P, t: 0, ti: 0, phase: 'intro', pt: 0, trial: 0, tt: 0, stepPerf: now(), won: [], introLen: 2.6 };
      if (g.demo) {
        S.ti = 0; S.phase = 'run'; S.act = [0]; S.green = true; S.goAt = 0; S.tt = 0.2;
        return;
      }
      beginTest(g, 0);
    },

    onPause(g) {
      // השהיה באמצע ניסיון: מתחילים אותו מחדש כדי שהזמנים יהיו הוגנים
      const S = g.s;
      if (S && S.phase === 'run') { for (const p of S.act) { const P = S.P[p]; if (P.done) { P.res.pop(); } } beginTrial(g); }
    },

    step(g) {
      const S = g.s, dt = 1 / 60;
      S.t += dt; S.pt += dt;
      if (S.phase === 'intro') {
        if (S.pt >= S.introLen) beginTrial(g);
      } else if (S.phase === 'run') {
        S.tt += dt; S.stepPerf = now();
        test(S).step(g, S);
        for (const p of S.act) { const P = S.P[p]; if (P.pop) P.pop = Math.max(0, P.pop - dt * 4); if (P.bad) P.bad = Math.max(0, P.bad - dt * 4); }
      } else if (S.phase === 'gap') {
        if (S.pt >= 1.0) {
          S.trial++;
          if (S.trial < test(S).trials) beginTrial(g); else endTest(g);
        }
      } else if (S.phase === 'result') {
        if (S.pt >= 2.0) { if (S.ti < ORDER.length - 1) beginTest(g, S.ti + 1); else { S.phase = 'done'; finishAll(g); } }
      }
      if (two(g)) g.hud([[g.t('p1') + ' (A)', '🏆 ' + S.P[0].wins, PCOL[0]], [g.t('p2') + ' (L)', '🏆 ' + S.P[1].wins, PCOL[1]], [g.t('level'), Math.min(5, S.ti + 1) + '/5']]);
      else { const b = g.getBest(); g.hud([[g.t('score'), S.P[0].total], [g.t('best'), b === null ? '—' : b], [g.t('level'), Math.min(5, S.ti + 1) + '/5']]); }
    },

    idle(g) {
      const S = g.s;
      if (!S) return;
      S.t += 1 / 60;
      if (g.demo) { S.tt += 1 / 60; if (S.tt > 2.2) { S.tt = 0; S.green = false; S.goAt = 1.1; } if (S.tt >= S.goAt) S.green = true; }
    },

    // בוט לבדיקות: לוחץ בזמן תגובה אנושי דרך אותה פונקציה של המקשים
    bot(g) {
      const S = g.s;
      if (S.phase !== 'run') return;
      const T = test(S);
      for (const p of S.act) if (!S.P[p].done && T.bot(S, p)) doPress(g, p, null);
    },

    onKey(g, e) {
      if (e.repeat) return;
      const c = e.code;
      if (two(g)) {
        if (c === 'KeyA') doPress(g, 0, null);
        else if (c === 'KeyL') doPress(g, 1, null);
      } else if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter' || c === 'KeyA' || c === 'KeyL' || c === 'ArrowUp') doPress(g, 0, null);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type !== 'down' || !S || S.phase !== 'run') return;
      const pl = two(g) ? (p.x < W / 2 ? 0 : 1) : 0;
      let at = null;
      if (ORDER[S.ti] === 'odd' && S.grid) {
        const V = views(g)[two(g) ? pl : 0], cells = TESTS.odd.cells(V, viewScale(V));
        const i = cells.findIndex(c => Math.abs(p.x - c.x) < c.r && Math.abs(p.y - c.y) < c.r);
        if (i >= 0) at = { cell: i, x: p.x, y: p.y };
      }
      doPress(g, pl, at);
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      const t = S.t;
      drawBg(g, ctx, t);
      if (g.demo) {
        const V = views(g)[0];
        TESTS.light.draw(g, ctx, Object.assign({}, S, { P: [newPlayer()] }), V, 0, viewScale(V));
        bolt(ctx, 150, 300, 3, 'rgba(255,225,77,.85)'); bolt(ctx, 650, 300, 3, 'rgba(126,240,255,.85)');
        return;
      }
      drawHeader(g, ctx, S, t);
      if (S.phase === 'run' || S.phase === 'gap') {
        const T = test(S), VS = views(g);
        S.act.forEach((p, k) => {
          const V = VS[k], s = viewScale(V);
          ctx.save(); ctx.beginPath(); ctx.rect(V.x, V.y - 10, V.w, V.h + 10); ctx.clip();
          if (two(g)) { ctx.fillStyle = p ? 'rgba(255,122,89,.05)' : 'rgba(79,195,255,.05)'; ctx.fillRect(V.x, V.y - 10, V.w, V.h + 10); }
          T.draw(g, ctx, S, V, p, s);
          const P = S.P[p];
          if (P.bad) { ctx.fillStyle = 'rgba(255,80,80,' + P.bad * 0.25 + ')'; ctx.fillRect(V.x, V.y - 10, V.w, V.h + 10); }
          if (P.done) {
            ctx.fillStyle = 'rgba(0,0,0,.35)'; g.rr(ctx, V.cx - 110, V.y + V.h - 70, 220, 54, 16); ctx.fill();
            g.text(ctx, (P.note ? P.note + ' · ' : '') + P.ms + g.t('ms'), V.cx, V.y + V.h - 43, { size: 28, color: P.tag === 'tooEarly' || P.tag === 'tooSlow' || P.tag === 'missed' ? '#ff8a80' : '#ffffff', maxW: 210 });
          }
          ctx.restore();
          if (two(g)) g.text(ctx, g.t(p ? 'p2' : 'p1') + (p ? ' · L' : ' · A'), V.cx, H - 22, { size: 18, color: PCOL[p] });
        });
        if (two(g)) { ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(W / 2, 92); ctx.lineTo(W / 2, H - 40); ctx.stroke(); ctx.setLineDash([]); }
      }
      if (S.phase === 'intro') drawIntro(g, ctx, S, t);
      if (S.phase === 'result' || S.phase === 'done') drawResult(g, ctx, S, t);
    },

    cover(ctx, w, h, k) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#2a1f6b'); bg.addColorStop(1, '#0c0b1f');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(120,110,255,.12)'; ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y <= h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      // רמזור במרכז
      const fake = { green: true, P: [newPlayer()], tt: 1, goAt: 0 };
      TESTS.light.draw(Object.assign(Object.create(k), { t: () => '' }), ctx, fake, { x: 330, y: 40, w: 300, h: 470, cx: 480, cy: 290 }, 0, 1.05);
      // מחוג משמאל, כוכב ונורה מימין
      ctx.save(); ctx.translate(-10, 0);
      const ns = { zone: -0.3, zw: 0.3, ph: 0, omega: 0, tt: 0, P: [{ done: true, stopA: -0.28, tag: 'inZone' }] };
      TESTS.needle.draw(k, ctx, ns, { x: 20, y: 180, w: 300, h: 300, cx: 170, cy: 250 }, 0, 0.7);
      ctx.restore();
      ctx.save(); ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffe066'; starPath(ctx, 790, 150, 50, 0.2); ctx.fill(); ctx.restore();
      for (let i = 1; i <= 5; i++) { ctx.fillStyle = 'rgba(255,230,120,' + (0.3 - i * 0.05) + ')'; k.circle(ctx, 790 - i * 18, 150 - i * 30, 40 - i * 6); ctx.fill(); }
      ['circle', 'circle', 'tri', 'circle'].forEach((sh, i) => shape(ctx, sh, 740 + (i % 2) * 90, 330 + Math.floor(i / 2) * 90, 32, i === 2 ? '#ffd84d' : '#4fd1c5'));
      bolt(ctx, 300, 120, 2.2, '#ffe14d'); bolt(ctx, 640, 440, 1.6, '#7ef0ff');
    },
  });
})();
