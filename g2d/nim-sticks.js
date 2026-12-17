// ============================================================
//  הגפרור האחרון — משחק 2D של URotation (המנוע: g2d/kit.js)
//  שורות של גפרורים על שולחן עץ. בכל תור לוקחים כמה שרוצים, אבל רק משורה אחת.
//  החוק הקלאסי: מי שלוקח את הגפרור האחרון — מפסיד (אפשר להחליף ל"האחרון מנצח").
//  נגד הינשוף (קל אקראי, בינוני חצי-חכם, קשה כמעט מושלם) או 2 שחקנים.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const W = 800, H = 600;
  const SP = 46, SH = 74;               // רווח בין גפרורים, גובה גפרור
  const MAT = { x: 150, y: 112, w: 500, h: 386 };
  const BTN = { x: 290, y: 516, w: 220, h: 58 };
  const PILL = { x: 400, y: 46, h: 40 };
  const PILE = [{ x: 75, y: 330 }, { x: 725, y: 330 }];
  const COL = { p1: '#4fb3ff', p2: '#ff9f43', cpu: '#c99bff' };

  // ---------- חוקים ----------
  const xorAll = h => h.reduce((a, b) => a ^ b, 0);
  const total = h => h.reduce((a, b) => a + b, 0);
  // האם השחקן שתורו מנצח במשחק מושלם
  function winning(h, rule) {
    if (rule === 'misere' && h.every(v => v <= 1)) return h.filter(v => v === 1).length % 2 === 0;
    return xorAll(h) !== 0;
  }
  // המהלך המושלם, או null כשאין מהלך מנצח
  function bestMove(h, rule) {
    if (rule === 'misere') {
      const big = h.filter(v => v > 1).length;
      const ones = h.filter(v => v === 1).length;
      if (big === 0) {
        if (ones % 2 === 1) return null;
        return { row: h.findIndex(v => v === 1), n: 1 };
      }
      if (big === 1) {
        const i = h.findIndex(v => v > 1);
        return ones % 2 === 1 ? { row: i, n: h[i] } : { row: i, n: h[i] - 1 };
      }
    }
    const x = xorAll(h);
    if (!x) return null;
    for (let i = 0; i < h.length; i++) { const t = h[i] ^ x; if (t < h[i]) return { row: i, n: h[i] - t }; }
    return null;
  }
  function randomMove(h, small, rnd) {
    rnd = rnd || Math.random;
    const rows = []; h.forEach((v, i) => { if (v > 0) rows.push(i); });
    const row = rows[Math.floor(rnd() * rows.length)];
    const max = small ? Math.min(h[row], 2) : h[row];
    return { row, n: 1 + Math.floor(rnd() * max) };
  }
  // ---------- הינשוף משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(כמה מהלכים אפשריים) — יותר גפרורים = יותר זמן (חוק היק), מתחיל חושב לאט יותר; אף פעם לא מיד.
  // מה הוא מוצא: את המהלך המנצח צריך לחשב בראש. הזמן שזה לוקח לו אקראי — בממוצע H.glance (מתחיל לאט, גיימר מהר)
  // כפול look של הרמה כפול (מספר השורות הפתוחות פחות 1.5, לפחות 0.35) — בסוף המשחק, שורה-שתיים, זה הרבה יותר קל.
  // אם לא סיים לחשב עד שנגמר זמן המחשבה שלו — הוא משחק כמו מי שלא מצא: קשה = מהלך קטן כדי להאריך, אחרים = מהלך
  // סביר-אקראי (מתחיל לוקח 1-2). ככה הוא טועה כמו אדם: בעיקר באמצע משחק עם הרבה שורות, כמעט לא בסוף.
  // look = כמה לאט הוא מחשב לעומת "ילד" שהוא Human(0.6) עם look 1 (נמדד: ילד מנצח קל ~76%, בינוני ~52%, קשה ~32%).
  // הקשה הוא Human(0.9) שחושב מהר, ולכן גם עם look 1.05 הוא הכי חזק.
  const LOOK = [3.0, 0.95, 1.05];
  function newMind(diff) { const HB = window.HumanBot; return HB ? { H: new HB.Human(HB.Human.SKILLS[diff]), look: LOOK[diff] } : null; }
  const optionsOf = h => total(h);   // כמה מהלכים אפשריים (שורה + כמה)
  // זמן מחשבה לפני מהלך (שניות)
  function thinkTime(mind, h) { return mind.H.ponder(optionsOf(h)); }
  // האם הספיק לחשב את המהלך המנצח בזמן T
  function solved(mind, h, T) {
    const open = h.filter(v => v > 0).length;
    return mind.H.exponential(mind.H.glance * mind.look * Math.max(0.35, open - 1.5)) <= T;
  }
  function cpuMove(h, rule, diff, mind, T) {
    const rnd = mind ? () => mind.H.uniform() : Math.random;
    if (mind) { if (solved(mind, h, T)) { const m = bestMove(h, rule); if (m) return m; } }
    else {
      // בלי HumanBot: כמה פעמים הינשוף מוצא את המהלך המנצח (הגרסה הישנה)
      const smart = [0.25, 0.6, 0.72][diff];
      if (Math.random() < smart) { const m = bestMove(h, rule); if (m) return m; }
    }
    // אין מהלך מנצח (או שהינשוף לא מצא אותו): מהלך קטן כדי להאריך את המשחק
    if (diff === 2) {
      let bi = 0; h.forEach((v, i) => { if (v > h[bi]) bi = i; });
      return { row: bi, n: 1 };
    }
    // לא לוקחים את האחרון בכוונה כשזה מפסיד, אלא אם אין ברירה
    for (let k = 0; k < 8; k++) {
      const m = randomMove(h, diff === 0, rnd);
      const left = total(h) - m.n;
      if (!(rule === 'misere' && left === 0 && total(h) > 1)) return m;
    }
    return randomMove(h, true, rnd);
  }
  function makeSetup(nRows, maxLen, needWin, rule) {
    for (let k = 0; k < 400; k++) {
      const h = [];
      for (let i = 0; i < nRows; i++) h.push(1 + Math.floor(Math.random() * maxLen));
      if (total(h) < nRows + 4) continue;
      if (!needWin || winning(h, rule)) return h;
    }
    return [1, 3, 5, 6].slice(0, nRows);
  }

  // ---------- מיקומים ----------
  function rowY(S, r) { const n = S.rows.length; const gap = Math.min(92, 330 / n); return MAT.y + MAT.h / 2 - ((n - 1) * gap) / 2 + r * gap + SH / 2 - 6; }
  function stickX(S, r, i) { const len = S.init[r]; return W / 2 - ((len - 1) * SP) / 2 + i * SP; }
  function hitStick(S, x, y) {
    for (let r = 0; r < S.rows.length; r++) {
      const by = rowY(S, r);
      if (y < by - SH - 14 || y > by + 12) continue;
      for (let i = 0; i < S.rows[r]; i++) if (Math.abs(x - stickX(S, r, i)) < SP / 2) return { r, i };
    }
    return null;
  }
  const inBox = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  function pillBox(S) { const w = S.pillW || 420; return { x: PILL.x - w / 2, y: PILL.y - PILL.h / 2, w, h: PILL.h }; }

  // ---------- תורות ----------
  const isCpu = g => g.mode !== '2p';
  const humanTurn = g => { const S = g.s; return !S.over && !S.anim && (!isCpu(g) || S.turn === 0); };
  function nameOf(g, p) { return isCpu(g) ? g.t(p === 0 ? 'you' : 'owl') : g.t(p === 0 ? 'p1' : 'p2'); }
  function colorOf(g, p) { return p === 0 ? COL.p1 : isCpu(g) ? COL.cpu : COL.p2; }

  function setSel(g, row, n) {
    const S = g.s;
    if (row == null || S.rows[row] <= 0) { S.sel = null; return; }
    n = Math.max(1, Math.min(S.rows[row], n));
    if (!S.sel || S.sel.row !== row || S.sel.n !== n) g.sfx('tick', { p: 0.8 + n * 0.05 });
    S.sel = { row, n };
  }
  function firstRow(S, from, dir) {
    const n = S.rows.length;
    for (let k = 0; k < n; k++) { const r = ((from + dir * k) % n + n) % n; if (S.rows[r] > 0) return r; }
    return -1;
  }

  function take(g, row, n) {
    const S = g.s;
    if (S.over || S.anim || row == null || n < 1 || S.rows[row] < n) return false;
    const len = S.rows[row], p = S.turn, pile = PILE[p];
    for (let k = 0; k < n; k++) {
      const i = len - 1 - k, x = stickX(S, row, i), y = rowY(S, row);
      S.fly.push({ x0: x, y0: y - SH / 2, x1: pile.x + (Math.random() - 0.5) * 40, y1: pile.y + 40 + (Math.random() - 0.5) * 50, t: -k * 0.07, rot: (Math.random() - 0.5) * 6, p });
    }
    S.rows[row] -= n;
    S.taken[p] += n;
    S.moves++;
    S.sel = null;
    S.anim = 0.55 + n * 0.07;
    S.lastTaker = p;
    g.sfx('whoosh');
    g.tone({ f: 520 + n * 40, f2: 300, dur: 0.12, type: 'triangle', vol: 0.12 });
    const by = rowY(S, row);
    g.burst(stickX(S, row, len - n + (n - 1) / 2), by - SH / 2, { n: 8 + n * 2, color: ['#ffd166', '#ff8c42', '#fff3c4'], speed: 2.4, life: 26, gravity: -0.03 });
    return true;
  }

  function afterMove(g) {
    const S = g.s;
    if (total(S.rows) === 0) {
      S.over = true;
      const taker = S.lastTaker;
      const winner = S.rule === 'misere' ? 1 - taker : taker;
      S.winner = winner;
      S.endAt = S.t + 1.4;
      if (S.rule === 'misere') {
        const pile = PILE[taker];
        g.burst(pile.x, pile.y + 30, { n: 30, color: ['#ff5a36', '#ffd166', '#ffb347', '#666'], speed: 3.5, life: 40, gravity: -0.06 });
        g.sfx('boom'); g.shake(6);
      } else { g.burst(PILE[taker].x, PILE[taker].y, { n: 30, color: ['#ffd166', '#fff', colorOf(g, taker)], speed: 4, life: 45 }); }
      return;
    }
    S.turn = 1 - S.turn;
    // זמן המחשבה של הינשוף: H.ponder (ואז עוד 0.45 שנ' שבהן רואים את הגפרורים שבחר לפני שהוא לוקח)
    S.cpuT = isCpu(g) && S.turn === 1 && S.mind ? thinkTime(S.mind, S.rows) : 0;
    S.think = isCpu(g) && S.turn === 1 ? (S.mind ? S.cpuT + 0.45 : 0.75 + Math.random() * 0.6) : 0;
    S.cpuPlan = null;
    if (!isCpu(g)) g.msg(g.t('turnOf', { name: nameOf(g, S.turn) }), 900, colorOf(g, S.turn));
    // מקום התחלה טבעי לבחירה במקלדת
    const r = firstRow(S, S.kRow || 0, 1);
    S.kRow = r;
  }

  function finish(g) {
    const S = g.s, w = S.winner;
    const why = g.t(S.rule === 'misere' ? 'endMis' : 'endNorm', { name: nameOf(g, S.lastTaker) });
    if (isCpu(g)) {
      if (w === 0) {
        S.streak++; g.save('streak' + g.diff, S.streak);
        g.end({ result: 'win', score: S.streak, scoreLabel: g.t('streak'), text: why });
      } else {
        const lost = S.streak; S.streak = 0; g.save('streak' + g.diff, 0);
        g.end({ result: 'lose', score: null, text: why + (lost ? ' · ' + g.t('streak') + ': ' + lost : '') });
      }
    } else {
      S.keep.tally[w]++;
      g.end({ winner: nameOf(g, w), score: null, text: why });
    }
  }

  function toggleRule(g) {
    const S = g.s;
    if (S.moves > 0 || S.over || !humanTurn(g)) { g.sfx('error'); g.msg(g.t('ruleLocked'), 1100, '#ffb3a8'); return; }
    S.rule = S.rule === 'misere' ? 'normal' : 'misere';
    g.save('rule', S.rule);
    S.pillPop = 1;
    g.sfx('pop');
    // נגד המחשב: מתחילים תמיד ממצב שאפשר לנצח בו, גם אחרי החלפת החוק
    if (isCpu(g) && !winning(S.rows, S.rule)) newBoard(g, true);
  }

  function newBoard(g, keepShape) {
    const S = g.s;
    const cpu = isCpu(g);
    const nRows = keepShape ? S.rows.length : cpu ? [3, 4, 4 + (Math.random() < 0.5 ? 1 : 0)][g.diff] : 4;
    const maxLen = cpu ? [5, 7, 8][g.diff] : 7;
    S.rows = makeSetup(nRows, maxLen, cpu, S.rule);
    S.init = S.rows.slice();
    S.drop = S.rows.map((_, r) => -0.12 * r);
  }

  // ---------- ציור ----------
  function drawTable(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#8a5530'); bg.addColorStop(1, '#5a3218');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    const pw = w / 7;
    for (let i = 0; i < 7; i++) {
      const x = i * pw;
      ctx.fillStyle = i % 2 ? 'rgba(255,220,170,.05)' : 'rgba(0,0,0,.05)';
      ctx.fillRect(x, 0, pw, h);
      ctx.fillStyle = 'rgba(40,18,6,.45)'; ctx.fillRect(x, 0, 2, h);
      ctx.strokeStyle = 'rgba(50,25,8,.22)'; ctx.lineWidth = 1.5;
      for (let k = 0; k < 5; k++) {
        const ox = x + 12 + ((i * 37 + k * 23) % (pw - 24));
        ctx.beginPath(); ctx.moveTo(ox, 0);
        for (let y = 0; y <= h; y += 40) ctx.lineTo(ox + Math.sin(y * 0.013 + i + k) * 6, y);
        ctx.stroke();
      }
      // ענף (עין בעץ)
      const kx = x + pw * (0.3 + ((i * 53) % 40) / 100), ky = (i * 211) % h;
      ctx.strokeStyle = 'rgba(50,25,8,.3)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(kx, ky, 9, 16, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(kx, ky, 4, 8, 0, 0, TAU); ctx.stroke();
    }
    const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.85);
    vg.addColorStop(0, 'rgba(255,200,120,.12)'); vg.addColorStop(1, 'rgba(0,0,0,.4)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  }
  function drawMat(U, ctx, m) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    U.rr(ctx, m.x, m.y, m.w, m.h, 26); ctx.fillStyle = '#1e5b3e'; ctx.fill();
    ctx.restore();
    const gr = ctx.createRadialGradient(m.x + m.w / 2, m.y + m.h * 0.4, 20, m.x + m.w / 2, m.y + m.h / 2, m.w * 0.7);
    gr.addColorStop(0, '#2f8a5f'); gr.addColorStop(1, '#1a5038');
    U.rr(ctx, m.x + 8, m.y + 8, m.w - 16, m.h - 16, 20); ctx.fillStyle = gr; ctx.fill();
    ctx.setLineDash([7, 7]); ctx.strokeStyle = 'rgba(255,240,200,.35)'; ctx.lineWidth = 2;
    U.rr(ctx, m.x + 16, m.y + 16, m.w - 32, m.h - 32, 16); ctx.stroke();
    ctx.setLineDash([]);
  }
  // גפרור עומד: (x, y) = תחתית
  function drawStick(ctx, x, y, o) {
    o = o || {};
    const len = o.len || SH, lift = o.lift || 0, glow = o.glow, burnt = o.burnt;
    ctx.save();
    ctx.translate(x, y - lift);
    if (o.rot) ctx.rotate(o.rot);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    // צל
    if (!o.noShadow) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(4, 3 + lift, 9, 3.5, 0, 0, TAU); ctx.fill(); }
    if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 16; }
    const sg = ctx.createLinearGradient(-4, 0, 4, 0);
    sg.addColorStop(0, burnt ? '#3a2a20' : '#d9a86a'); sg.addColorStop(0.5, burnt ? '#5a4030' : '#f7dcaa'); sg.addColorStop(1, burnt ? '#2a1d15' : '#c08a4f');
    ctx.fillStyle = sg; ctx.fillRect(-3.5, -len + 10, 7, len - 10);
    ctx.shadowBlur = 0;
    // ראש הגפרור
    const hg = ctx.createRadialGradient(-2, -len + 3, 1, 0, -len + 6, 9);
    hg.addColorStop(0, burnt ? '#555' : '#ff8a7a'); hg.addColorStop(0.6, burnt ? '#222' : '#e0302a'); hg.addColorStop(1, burnt ? '#111' : '#8f1010');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0, -len + 7, 6.5, 9.5, 0, 0, TAU); ctx.fill();
    if (!burnt) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-2, -len + 3.5, 1.8, 3, 0.3, 0, TAU); ctx.fill(); }
    if (o.flame) {
      const f = o.flame;
      ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(0, -len - 6, 1, 0, -len - 2, 16 * f);
      fg.addColorStop(0, 'rgba(255,255,200,.95)'); fg.addColorStop(0.4, 'rgba(255,170,40,.75)'); fg.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(0, -len - 4, 8 * f, 16 * f, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawBuddy(U, ctx, x, y, r, col, o) {
    o = o || {};
    ctx.save(); ctx.translate(x, y);
    const bob = o.bob || 0;
    ctx.translate(0, bob);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, r * 1.05 - bob, r * 0.8, r * 0.18, 0, 0, TAU); ctx.fill();
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
    gr.addColorStop(0, U.shade(col, 0.45)); gr.addColorStop(1, U.shade(col, -0.25));
    ctx.fillStyle = gr; U.circle(ctx, 0, 0, r); ctx.fill();
    // כובע מצחייה
    ctx.fillStyle = U.shade(col, -0.45);
    ctx.beginPath(); ctx.arc(0, -r * 0.25, r * 0.92, Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
    ctx.beginPath(); ctx.ellipse(o.flip ? -r * 0.7 : r * 0.7, -r * 0.42, r * 0.45, r * 0.12, 0, 0, TAU); ctx.fill();
    const look = o.look || 0;
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * r * 0.32, -r * 0.02, r * 0.2, r * 0.24, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1b2333'; U.circle(ctx, s * r * 0.32 + look * r * 0.07, r * 0.02, r * 0.11); ctx.fill();
    }
    ctx.strokeStyle = '#1b2333'; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round';
    ctx.beginPath();
    if (o.sad) ctx.arc(0, r * 0.55, r * 0.2, Math.PI * 1.15, Math.PI * 1.85);
    else ctx.arc(0, r * 0.28, r * 0.24, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,140,.45)';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.58, r * 0.25, r * 0.13, r * 0.08, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function drawOwl(U, ctx, x, y, r, o) {
    o = o || {};
    ctx.save(); ctx.translate(x, y + (o.bob || 0));
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, r * 1.05, r * 0.8, r * 0.18, 0, 0, TAU); ctx.fill();
    // אוזניים
    ctx.fillStyle = '#6b4aa8';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.35, -r * 0.7); ctx.lineTo(s * r * 0.8, -r * 1.12); ctx.lineTo(s * r * 0.78, -r * 0.45); ctx.fill(); }
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
    gr.addColorStop(0, '#c9a6ff'); gr.addColorStop(1, '#5a3a96');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.9, r, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#efe1ff'; ctx.beginPath(); ctx.ellipse(0, r * 0.38, r * 0.55, r * 0.55, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,180,.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, r * (0.22 + i * 0.2), r * 0.15, 0.3, Math.PI - 0.3); ctx.stroke(); }
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fff7d6'; U.circle(ctx, s * r * 0.36, -r * 0.3, r * 0.3); ctx.fill();
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = r * 0.06; ctx.stroke();
      if (o.blink) { ctx.strokeStyle = '#1b2333'; ctx.beginPath(); ctx.moveTo(s * r * 0.36 - r * 0.15, -r * 0.3); ctx.lineTo(s * r * 0.36 + r * 0.15, -r * 0.3); ctx.stroke(); }
      else { ctx.fillStyle = '#1b2333'; U.circle(ctx, s * r * 0.36 + (o.look || 0) * r * 0.08, -r * 0.28, r * 0.14); ctx.fill(); ctx.fillStyle = '#fff'; U.circle(ctx, s * r * 0.36 - r * 0.04, -r * 0.33, r * 0.045); ctx.fill(); }
    }
    ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.08); ctx.lineTo(r * 0.1, -r * 0.08); ctx.lineTo(0, r * 0.12); ctx.fill();
    if (o.cap) { // כובע חכמים
      ctx.fillStyle = '#20243a'; ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.82); ctx.lineTo(0, -r * 1.05); ctx.lineTo(r * 0.7, -r * 0.82); ctx.lineTo(0, -r * 0.6); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r * 0.3, -r * 0.82); ctx.lineTo(r * 0.45, -r * 0.5); ctx.stroke();
    }
    ctx.restore();
  }
  function drawPile(ctx, p, n, t) {
    // קופסת גפרורים קטנה עם הגפרורים שנלקחו
    const bx = p.x - 52, by = p.y + 6;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(p.x, by + 100, 58, 10, 0, 0, TAU); ctx.fill();
    const gr = ctx.createLinearGradient(bx, by, bx, by + 96);
    gr.addColorStop(0, '#f4d9a8'); gr.addColorStop(1, '#d2a56a');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 104, by); ctx.lineTo(bx + 98, by + 96); ctx.lineTo(bx + 6, by + 96); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(80,40,10,.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    for (let k = 0; k < Math.min(n, 30); k++) {
      const a = ((k * 47) % 100) / 100, b = ((k * 71) % 100) / 100;
      drawStick(ctx, bx + 16 + a * 72, by + 92 - b * 20, { len: 52, rot: (a - 0.5) * 0.9, noShadow: true });
    }
    ctx.fillStyle = '#5a3218';
    ctx.font = '900 22px Heebo, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.strokeStyle = 'rgba(60,30,10,.8)'; ctx.lineWidth = 4;
    ctx.strokeText(String(n), p.x, by + 120); ctx.fillText(String(n), p.x, by + 120);
  }

  // השולחן והבד לא משתנים: מציירים פעם אחת לתמונה נסתרת
  let bgCache = null;
  function background(g) {
    if (bgCache) return bgCache;
    try {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      const x = c.getContext('2d'); x.scale(2, 2);
      drawTable(x, W, H); drawMat(g, x, MAT);
      bgCache = c;
    } catch (e) { bgCache = null; }
    return bgCache;
  }
  function drawBoard(g, ctx, S, t) {
    const bgc = background(g);
    if (bgc) ctx.drawImage(bgc, 0, 0, W, H);
    else { drawTable(ctx, W, H); drawMat(g, ctx, MAT); }
    const sel = S.sel, hov = S.hover;
    for (let r = 0; r < S.init.length; r++) {
      const by = rowY(S, r);
      // שקע לשורה ומספר השורה
      ctx.fillStyle = 'rgba(0,0,0,.14)'; g.rr(ctx, MAT.x + 26, by - 8, MAT.w - 52, 14, 7); ctx.fill();
      g.text(ctx, String(S.rows[r]), MAT.x + 36, by - SH / 2, { size: 18, color: S.rows[r] ? 'rgba(255,245,210,.8)' : 'rgba(255,245,210,.25)' });
      const dr = S.drop ? Math.min(1, Math.max(0, S.drop[r])) : 1;
      for (let i = 0; i < S.rows[r]; i++) {
        const x = stickX(S, r, i);
        const inSel = sel && sel.row === r && i >= S.rows[r] - sel.n;
        const inHov = !inSel && hov && hov.r === r && i >= hov.i && humanTurn(g);
        const fall = (1 - g.ease.back(dr)) * -60;
        drawStick(ctx, x, by + fall, {
          lift: inSel ? 10 + Math.sin(t * 8 + i) * 1.5 : inHov ? 5 : 0,
          glow: inSel ? (S.turn === 0 ? COL.p1 : colorOf(g, 1)) : inHov ? 'rgba(255,255,255,.7)' : null,
          alpha: dr < 1 ? dr : 1,
        });
      }
    }
  }

  function drawUI(g, ctx, S, t) {
    // השחקנים והקופסאות שלהם
    for (const p of [0, 1]) {
      const P = PILE[p], active = !S.over && S.turn === p;
      if (active) {
        const rg = ctx.createRadialGradient(P.x, 200, 10, P.x, 200, 90);
        rg.addColorStop(0, 'rgba(255,240,180,.35)'); rg.addColorStop(1, 'rgba(255,240,180,0)');
        ctx.fillStyle = rg; ctx.fillRect(P.x - 90, 110, 180, 180);
      }
      const bob = active ? Math.sin(t * 4) * 3 : 0;
      const sad = S.over && S.winner !== p;
      if (p === 1 && isCpu(g)) drawOwl(g, ctx, P.x, 200, 42, { bob, look: -1, blink: (t % 3.4) < 0.12, cap: g.diff === 2 });
      else drawBuddy(g, ctx, P.x, 200, 40, colorOf(g, p), { bob, look: p === 0 ? 1 : -1, sad, flip: p === 1 });
      g.text(ctx, nameOf(g, p), P.x, 268, { size: 18, color: colorOf(g, p), stroke: 'rgba(0,0,0,.6)', strokeW: 4, maxW: 130 });
      drawPile(ctx, P, S.taken[p], t);
    }
    // בועת מחשבה של הינשוף
    if (isCpu(g) && S.turn === 1 && !S.over && !S.anim) {
      const bx = 690, by = 118;
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      g.circle(ctx, bx + 18, by + 30, 5); ctx.fill(); g.circle(ctx, bx + 8, by + 18, 8); ctx.fill();
      g.rr(ctx, bx - 52, by - 30, 70, 38, 19); ctx.fill();
      for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(90,58,150,' + (0.3 + 0.7 * ((Math.floor(t * 4) % 3) === i ? 1 : 0)) + ')'; g.circle(ctx, bx - 32 + i * 15, by - 11, 5); ctx.fill(); }
    }
    // שורת החוק (אפשר להחליף לפני המהלך הראשון)
    const ruleTxt = g.t(S.rule === 'misere' ? 'ruleMis' : 'ruleNorm');
    ctx.save(); ctx.font = '800 18px Heebo, Arial, sans-serif'; const tw = Math.min(520, ctx.measureText(ruleTxt).width); ctx.restore();
    const canToggle = S.moves === 0 && !S.over && humanTurn(g);
    S.pillW = tw + (canToggle ? 84 : 56);
    const pb = pillBox(S), pop = S.pillPop || 0;
    ctx.save();
    ctx.translate(PILL.x, PILL.y); ctx.scale(1 + pop * 0.08, 1 + pop * 0.08); ctx.translate(-PILL.x, -PILL.y);
    g.rr(ctx, pb.x, pb.y, pb.w, pb.h, pb.h / 2);
    ctx.fillStyle = S.rule === 'misere' ? 'rgba(120,20,10,.8)' : 'rgba(20,80,40,.8)'; ctx.fill();
    ctx.strokeStyle = S.hoverPill && canToggle ? '#fff' : 'rgba(255,230,180,.5)'; ctx.lineWidth = 2; ctx.stroke();
    g.text(ctx, (S.rule === 'misere' ? '🔥 ' : '🏆 ') + ruleTxt, PILL.x + (canToggle ? -14 : 0), PILL.y + 1, { size: 18, color: '#fff3d6', maxW: tw + 30 });
    if (canToggle) g.text(ctx, '⇄', pb.x + pb.w - 24, PILL.y + 1, { size: 20, color: '#ffd166' });
    ctx.restore();
    if (canToggle) g.text(ctx, g.t('ruleTap'), PILL.x, PILL.y + 29, { size: 13, color: 'rgba(255,240,210,.75)', weight: 600 });
    // התור
    let turnTxt = '', tc = '#fff';
    if (S.over) { turnTxt = g.t('wins', { name: nameOf(g, S.winner) }); tc = colorOf(g, S.winner); }
    else if (isCpu(g)) { turnTxt = S.turn === 0 ? g.t('yourTurn') : g.t('owlThinks'); tc = colorOf(g, S.turn); }
    else { turnTxt = g.t('turnOf', { name: nameOf(g, S.turn) }); tc = colorOf(g, S.turn); }
    g.text(ctx, turnTxt, W / 2, MAT.y - 12, { size: 20, color: tc, stroke: 'rgba(0,0,0,.55)', strokeW: 4 });
    // כפתור "קח"
    const can = humanTurn(g) && S.sel;
    const b = BTN, press = S.btnPress || 0;
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(1 - press * 0.06, 1 - press * 0.06); ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    ctx.fillStyle = 'rgba(0,0,0,.35)'; g.rr(ctx, b.x, b.y + 5, b.w, b.h, 18); ctx.fill();
    const bg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    if (can) { bg.addColorStop(0, '#ffcf5c'); bg.addColorStop(1, '#f08a24'); } else { bg.addColorStop(0, '#9a8a78'); bg.addColorStop(1, '#6f6253'); }
    ctx.fillStyle = bg; g.rr(ctx, b.x, b.y, b.w, b.h, 18); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; g.rr(ctx, b.x + 6, b.y + 4, b.w - 12, b.h * 0.38, 12); ctx.fill();
    const label = S.over ? '…' : can ? g.t('take', { n: S.sel.n }) : humanTurn(g) ? g.t('pick') : '…';
    g.text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, { size: 24, color: can ? '#3a1d05' : 'rgba(255,255,255,.75)', maxW: b.w - 20 });
    ctx.restore();
  }

  function stepFly(g, S, dt) {
    for (let k = S.fly.length - 1; k >= 0; k--) {
      const f = S.fly[k];
      f.t += dt;
      if (f.t >= 0.5) { S.fly.splice(k, 1); g.sfx('place', { p: 1.2 + Math.random() * 0.3 }); }
    }
  }
  function drawFly(g, ctx, S) {
    for (const f of S.fly) {
      const u = Math.max(0, Math.min(1, f.t / 0.5)), e = g.ease.inOut(u);
      const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(u * Math.PI) * 120;
      drawStick(ctx, x, y + SH / 2, { rot: f.rot * e, noShadow: true, flame: u > 0 && u < 1 ? 0.6 + 0.3 * Math.sin(u * 30) : 0 });
    }
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: {
      title: 'הגפרור האחרון',
      tagline: 'משחק חשיבה עתיק על שולחן עץ',
      help: ['בכל תור לוקחים כמה גפרורים שרוצים — אבל רק משורה אחת', 'לחץ על גפרור: הוא וכל מה שמימינו ייבחרו. לחץ שוב או על "קח"', 'החוק הקלאסי: מי שלוקח את הגפרור האחרון מפסיד (אפשר להחליף למעלה)', 'מקלדת: ↑↓ שורה · ←→ כמה · מספרים 1-9 · רווח לקחת · R להחלפת החוק'],
      helpTouch: ['בכל תור לוקחים כמה גפרורים שרוצים — אבל רק משורה אחת', 'הקש על גפרור: הוא וכל מה שמימינו ייבחרו, ואז "קח"', 'החוק הקלאסי: מי שלוקח את הגפרור האחרון מפסיד (אפשר להחליף למעלה)', 'נגד הינשוף תמיד יש דרך לנצח — מצא אותה!'],
      ruleMis: 'מי שלוקח את הגפרור האחרון — מפסיד', ruleNorm: 'מי שלוקח את הגפרור האחרון — מנצח', ruleTap: 'הקש כדי להחליף חוק (רק לפני המהלך הראשון)', ruleLocked: 'אפשר להחליף חוק רק לפני המהלך הראשון',
      take: 'קח {n}', pick: 'בחר גפרורים', yourTurn: 'התור שלך', owlThinks: 'הינשוף חושב…', owl: 'הינשוף', you: 'אתה', streak: 'רצף ניצחונות',
      endMis: '{name} לקח את הגפרור האחרון', endNorm: '{name} לקח את הגפרור האחרון',
    },
    en: {
      title: 'The Last Match',
      tagline: 'An ancient thinking game on a wooden table',
      help: ['On your turn take as many matches as you like — but from one row only', 'Click a match: it and everything to its right get selected. Click again or press "Take"', 'Classic rule: whoever takes the last match loses (switch it at the top)', 'Keys: ↑↓ row · ←→ how many · 1-9 · Space to take · R switches the rule'],
      helpTouch: ['On your turn take as many matches as you like — but from one row only', 'Tap a match: it and everything to its right get selected, then "Take"', 'Classic rule: whoever takes the last match loses (switch it at the top)', 'Against the owl there is always a way to win — find it!'],
      ruleMis: 'Whoever takes the last match — loses', ruleNorm: 'Whoever takes the last match — wins', ruleTap: 'Tap to switch the rule (only before the first move)', ruleLocked: 'You can switch the rule only before the first move',
      take: 'Take {n}', pick: 'Pick matches', yourTurn: 'Your turn', owlThinks: 'The owl is thinking…', owl: 'The owl', you: 'You', streak: 'Win streak',
      endMis: '{name} took the last match', endNorm: '{name} took the last match',
    },
    ar: {
      title: 'عود الثقاب الأخير',
      tagline: 'لعبة تفكير قديمة على طاولة خشبية',
      help: ['في دورك خذ ما تشاء من أعواد الثقاب — لكن من صف واحد فقط', 'انقر على عود: يُختار هو وكل ما على يمينه. انقر مجدداً أو اضغط "خذ"', 'القاعدة الكلاسيكية: من يأخذ العود الأخير يخسر (يمكن تغييرها في الأعلى)', 'المفاتيح: ↑↓ الصف · ←→ الكمية · 1-9 · المسافة للأخذ · R لتغيير القاعدة'],
      helpTouch: ['في دورك خذ ما تشاء من أعواد الثقاب — لكن من صف واحد فقط', 'المس عوداً: يُختار هو وكل ما على يمينه، ثم "خذ"', 'القاعدة الكلاسيكية: من يأخذ العود الأخير يخسر (يمكن تغييرها في الأعلى)', 'ضد البومة هناك دائماً طريقة للفوز — جدها!'],
      ruleMis: 'من يأخذ العود الأخير — يخسر', ruleNorm: 'من يأخذ العود الأخير — يفوز', ruleTap: 'المس لتغيير القاعدة (قبل الحركة الأولى فقط)', ruleLocked: 'يمكن تغيير القاعدة قبل الحركة الأولى فقط',
      take: 'خذ {n}', pick: 'اختر أعواداً', yourTurn: 'دورك', owlThinks: 'البومة تفكر…', owl: 'البومة', you: 'أنت', streak: 'سلسلة الفوز',
      endMis: '{name} أخذ العود الأخير', endNorm: '{name} أخذ العود الأخير',
    },
    es: {
      title: 'El Último Fósforo',
      tagline: 'Un antiguo juego de ingenio sobre una mesa de madera',
      help: ['En tu turno toma los fósforos que quieras, pero de una sola fila', 'Haz clic en un fósforo: se eligen él y todos los de su derecha. Clic otra vez o "Tomar"', 'Regla clásica: quien toma el último fósforo pierde (cámbiala arriba)', 'Teclas: ↑↓ fila · ←→ cuántos · 1-9 · Espacio para tomar · R cambia la regla'],
      helpTouch: ['En tu turno toma los fósforos que quieras, pero de una sola fila', 'Toca un fósforo: se eligen él y todos los de su derecha; luego "Tomar"', 'Regla clásica: quien toma el último fósforo pierde (cámbiala arriba)', 'Contra el búho siempre hay una forma de ganar. ¡Encuéntrala!'],
      ruleMis: 'Quien toma el último fósforo, pierde', ruleNorm: 'Quien toma el último fósforo, gana', ruleTap: 'Toca para cambiar la regla (solo antes de la primera jugada)', ruleLocked: 'Solo puedes cambiar la regla antes de la primera jugada',
      take: 'Tomar {n}', pick: 'Elige fósforos', yourTurn: 'Tu turno', owlThinks: 'El búho está pensando…', owl: 'El búho', you: 'Tú', streak: 'Racha',
      endMis: '{name} tomó el último fósforo', endNorm: '{name} tomó el último fósforo',
    },
    fr: {
      title: 'La Dernière Allumette',
      tagline: 'Un ancien jeu de réflexion sur une table en bois',
      help: ['À ton tour, prends autant d’allumettes que tu veux, mais dans une seule rangée', 'Clique sur une allumette : elle et toutes celles à sa droite sont choisies. Reclique ou « Prendre »', 'Règle classique : qui prend la dernière allumette perd (change-la en haut)', 'Touches : ↑↓ rangée · ←→ combien · 1-9 · Espace pour prendre · R change la règle'],
      helpTouch: ['À ton tour, prends autant d’allumettes que tu veux, mais dans une seule rangée', 'Touche une allumette : elle et celles à sa droite sont choisies, puis « Prendre »', 'Règle classique : qui prend la dernière allumette perd (change-la en haut)', 'Contre le hibou, il y a toujours un moyen de gagner. Trouve-le !'],
      ruleMis: 'Qui prend la dernière allumette perd', ruleNorm: 'Qui prend la dernière allumette gagne', ruleTap: 'Touche pour changer la règle (avant le premier coup)', ruleLocked: 'On change la règle seulement avant le premier coup',
      take: 'Prendre {n}', pick: 'Choisis des allumettes', yourTurn: 'À toi', owlThinks: 'Le hibou réfléchit…', owl: 'Le hibou', you: 'Toi', streak: 'Série',
      endMis: '{name} a pris la dernière allumette', endNorm: '{name} a pris la dernière allumette',
    },
    pt: {
      title: 'O Último Palito',
      tagline: 'Um antigo jogo de raciocínio numa mesa de madeira',
      help: ['Na sua vez, pegue quantos palitos quiser, mas de uma fileira só', 'Clique num palito: ele e todos à direita são escolhidos. Clique de novo ou em "Pegar"', 'Regra clássica: quem pega o último palito perde (troque lá em cima)', 'Teclas: ↑↓ fileira · ←→ quantos · 1-9 · Espaço para pegar · R troca a regra'],
      helpTouch: ['Na sua vez, pegue quantos palitos quiser, mas de uma fileira só', 'Toque num palito: ele e todos à direita são escolhidos; depois "Pegar"', 'Regra clássica: quem pega o último palito perde (troque lá em cima)', 'Contra a coruja sempre há um jeito de vencer. Descubra!'],
      ruleMis: 'Quem pega o último palito perde', ruleNorm: 'Quem pega o último palito vence', ruleTap: 'Toque para trocar a regra (só antes da primeira jogada)', ruleLocked: 'Só dá para trocar a regra antes da primeira jogada',
      take: 'Pegar {n}', pick: 'Escolha palitos', yourTurn: 'Sua vez', owlThinks: 'A coruja está pensando…', owl: 'A coruja', you: 'Você', streak: 'Sequência',
      endMis: '{name} pegou o último palito', endNorm: '{name} pegou o último palito',
    },
    ru: {
      title: 'Последняя спичка',
      tagline: 'Древняя игра на смекалку на деревянном столе',
      help: ['В свой ход бери сколько угодно спичек, но только из одного ряда', 'Нажми на спичку: выберется она и все справа от неё. Нажми ещё раз или «Взять»', 'Классика: кто берёт последнюю спичку — проигрывает (правило меняется вверху)', 'Клавиши: ↑↓ ряд · ←→ сколько · 1-9 · Пробел — взять · R — сменить правило'],
      helpTouch: ['В свой ход бери сколько угодно спичек, но только из одного ряда', 'Коснись спички: выберется она и все справа от неё, затем «Взять»', 'Классика: кто берёт последнюю спичку — проигрывает (правило меняется вверху)', 'Против совы всегда есть способ победить — найди его!'],
      ruleMis: 'Кто берёт последнюю спичку — проигрывает', ruleNorm: 'Кто берёт последнюю спичку — побеждает', ruleTap: 'Нажми, чтобы сменить правило (только до первого хода)', ruleLocked: 'Правило можно сменить только до первого хода',
      take: 'Взять {n}', pick: 'Выбери спички', yourTurn: 'Твой ход', owlThinks: 'Сова думает…', owl: 'Сова', you: 'Ты', streak: 'Серия побед',
      endMis: '{name}: последняя спичка', endNorm: '{name}: последняя спичка',
    },
    de: {
      title: 'Das letzte Streichholz',
      tagline: 'Ein uraltes Denkspiel auf einem Holztisch',
      help: ['Nimm in deinem Zug beliebig viele Hölzer – aber nur aus einer Reihe', 'Klick ein Holz: es und alle rechts davon werden gewählt. Nochmal klicken oder „Nehmen“', 'Klassische Regel: Wer das letzte Holz nimmt, verliert (oben umschaltbar)', 'Tasten: ↑↓ Reihe · ←→ wie viele · 1-9 · Leertaste nimmt · R wechselt die Regel'],
      helpTouch: ['Nimm in deinem Zug beliebig viele Hölzer – aber nur aus einer Reihe', 'Tippe ein Holz: es und alle rechts davon werden gewählt, dann „Nehmen“', 'Klassische Regel: Wer das letzte Holz nimmt, verliert (oben umschaltbar)', 'Gegen die Eule gibt es immer einen Weg zum Sieg – finde ihn!'],
      ruleMis: 'Wer das letzte Holz nimmt, verliert', ruleNorm: 'Wer das letzte Holz nimmt, gewinnt', ruleTap: 'Tippen wechselt die Regel (nur vor dem ersten Zug)', ruleLocked: 'Die Regel lässt sich nur vor dem ersten Zug ändern',
      take: '{n} nehmen', pick: 'Hölzer wählen', yourTurn: 'Du bist dran', owlThinks: 'Die Eule denkt nach…', owl: 'Die Eule', you: 'Du', streak: 'Siegesserie',
      endMis: '{name} nahm das letzte Holz', endNorm: '{name} nahm das letzte Holz',
    },
  };

  GK.register('nim-sticks', {
    w: W, h: H, bg: '#5a3218', accent: '#ffcf5c',
    modes: ['cpu', '2p'],
    diffs: true, diffDefault: 1, diffModes: ['cpu'],
    text: TEXT,

    setup(g) { g.s = { keep: { tally: [0, 0], round: 0 } }; },

    init(g) {
      const keep = (g.s && g.s.keep) || { tally: [0, 0], round: 0 };
      const cpu = isCpu(g);
      let starter = 0;
      if (!g.demo && !cpu) { keep.round++; starter = keep.round % 2 ? 0 : 1; }
      const S = g.s = {
        keep, t: 0, rule: g.load('rule', 'misere') === 'normal' ? 'normal' : 'misere',
        rows: [], init: [], drop: null, taken: [0, 0], turn: starter, moves: 0, sel: null, hover: null, hoverPill: false,
        fly: [], anim: 0, think: 0, cpuPlan: null, over: false, winner: -1, endAt: 0, lastTaker: -1, kRow: 0,
        streak: cpu ? (+g.load('streak' + g.diff, 0) || 0) : 0, botT: 0, pillPop: 0, btnPress: 0,
        mind: cpu ? newMind(g.diff) : null, cpuT: 0,
      };
      newBoard(g, false);
      if (g.demo) {
        S.rows = [1, 3, 5, 7]; S.init = [1, 3, 5, 7]; S.drop = null;
        S.rows[2] = 3; S.rows[3] = 6; S.taken = [3, 1]; S.moves = 2; S.sel = { row: 3, n: 2 };
        return;
      }
      S.kRow = firstRow(S, 0, 1);
      if (!cpu) g.after(0.25, () => g.msg(g.t('turnOf', { name: nameOf(g, starter) }), 1200, colorOf(g, starter)));
    },

    step(g) {
      const S = g.s, dt = 1 / 60;
      S.t += dt;
      if (S.drop) S.drop = S.drop.map(v => v + dt * 2.6);
      if (S.pillPop > 0) S.pillPop = Math.max(0, S.pillPop - dt * 4);
      if (S.btnPress > 0) S.btnPress = Math.max(0, S.btnPress - dt * 6);
      stepFly(g, S, dt);
      if (S.anim > 0) { S.anim -= dt; if (S.anim <= 0) { S.anim = 0; afterMove(g); } }
      if (S.over) { if (S.t >= S.endAt && g.state === 'play') finish(g); }
      else if (isCpu(g) && S.turn === 1 && !S.anim) {
        S.think -= dt;
        if (!S.cpuPlan && S.think < 0.45) { S.cpuPlan = cpuMove(S.rows, S.rule, g.diff, S.mind, S.cpuT); S.sel = { row: S.cpuPlan.row, n: S.cpuPlan.n }; g.sfx('tick'); }
        if (S.think <= 0 && S.cpuPlan) { const m = S.cpuPlan; S.cpuPlan = null; take(g, m.row, m.n); }
      }
      // HUD
      if (isCpu(g)) {
        const b = g.getBest();
        g.hud([[g.t('streak'), String(S.streak), '#ffcf5c'], [g.t('best'), b == null ? '—' : String(Math.max(b, S.streak))], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
      } else g.hud([[g.t('p1'), '🏆 ' + S.keep.tally[0], COL.p1], [g.t('p2'), '🏆 ' + S.keep.tally[1], COL.p2]]);
    },

    idle(g) { if (g.s) g.s.t += 1 / 60; },

    // בוט לבדיקות: בוחר מהלך ולוחץ על הגפרור ואז על "קח", כמו שחקן
    bot(g) {
      const S = g.s;
      if (!humanTurn(g)) { S.botT = 0; return; }
      if (++S.botT < 10) return;
      S.botT = 0;
      if (!S.sel) {
        const m = Math.random() < 0.5 ? (bestMove(S.rows, S.rule) || randomMove(S.rows)) : randomMove(S.rows);
        const i = S.rows[m.row] - m.n;
        spec.onPointer(g, 'down', { x: stickX(S, m.row, i), y: rowY(S, m.row) - SH / 2, id: 9 });
      } else spec.onPointer(g, 'down', { x: BTN.x + BTN.w / 2, y: BTN.y + BTN.h / 2, id: 9 });
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (c === 'KeyR' && !e.repeat) { toggleRule(g); return; }
      if (!humanTurn(g)) return;
      if (S.kRow < 0 || S.rows[S.kRow] <= 0) S.kRow = firstRow(S, 0, 1);
      const cur = S.sel ? S.sel.n : 0;
      if (c === 'ArrowUp' || c === 'KeyW') { S.kRow = firstRow(S, S.kRow - 1, -1); setSel(g, S.kRow, Math.max(1, cur)); }
      else if (c === 'ArrowDown' || c === 'KeyS') { S.kRow = firstRow(S, S.kRow + 1, 1); setSel(g, S.kRow, Math.max(1, cur)); }
      else if (c === 'ArrowLeft' || c === 'KeyA') setSel(g, S.kRow, cur + 1);
      else if (c === 'ArrowRight' || c === 'KeyD') { if (cur > 1) setSel(g, S.kRow, cur - 1); else S.sel = null; }
      else if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { if (!e.repeat && S.sel) { S.btnPress = 1; take(g, S.sel.row, S.sel.n); } else if (!S.sel) setSel(g, S.kRow, 1); }
      else { const m = /^(?:Digit|Numpad)([1-9])$/.exec(c); if (m && S.kRow >= 0) setSel(g, S.kRow, Math.min(+m[1], S.rows[S.kRow])); }
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.rows) return;
      if (type === 'move') {
        S.hover = humanTurn(g) ? hitStick(S, p.x, p.y) : null;
        S.hoverPill = inBox(p, pillBox(S));
        const over = S.hover || (humanTurn(g) && (inBox(p, BTN) || (S.hoverPill && S.moves === 0)));
        try { g.canvas.style.cursor = over ? 'pointer' : 'default'; } catch (er) {}
        return;
      }
      if (type !== 'down') return;
      if (inBox(p, pillBox(S))) { toggleRule(g); return; }
      if (!humanTurn(g)) return;
      if (inBox(p, BTN)) { if (S.sel) { S.btnPress = 1; take(g, S.sel.row, S.sel.n); } else g.sfx('error'); return; }
      const h = hitStick(S, p.x, p.y);
      if (!h) { S.sel = null; return; }
      const n = S.rows[h.r] - h.i;
      if (S.sel && S.sel.row === h.r && S.sel.n === n) { S.btnPress = 1; take(g, h.r, n); return; }
      S.kRow = h.r;
      setSel(g, h.r, n);
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S || !S.rows) return;
      const t = S.t;
      drawBoard(g, ctx, S, t);
      drawUI(g, ctx, S, t);
      drawFly(g, ctx, S);
      if (S.over && S.rule === 'misere' && S.lastTaker >= 0) {
        const P = PILE[S.lastTaker];
        drawStick(ctx, P.x, P.y + 60, { burnt: true, flame: 0.9 + 0.2 * Math.sin(t * 20), noShadow: true, len: 64 });
      }
    },

    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      drawTable(ctx, w, h);
      const m = { x: 230, y: 70, w: 500, h: 400 };
      drawMat(k, ctx, m);
      const rows = [1, 3, 5, 7];
      rows.forEach((n, r) => {
        const by = m.y + 100 + r * 88;
        for (let i = 0; i < n; i++) {
          const x = w / 2 - ((n - 1) * 52) / 2 + i * 52;
          const sel = r === 3 && i >= 4;
          drawStick(ctx, x, by, { len: 78, lift: sel ? 12 : 0, glow: sel ? '#ffcf5c' : null, flame: r === 0 ? 1.1 : 0 });
        }
      });
      drawBuddy(k, ctx, 115, 250, 66, COL.p1, { look: 1 });
      drawOwl(k, ctx, 845, 250, 70, { look: -1, cap: true });
      // גפרורים שעפים
      [[160, 120, -0.6], [205, 70, -1.1], [790, 120, 0.8]].forEach(([x, y, r]) => drawStick(ctx, x, y, { len: 70, rot: r, noShadow: true, flame: 0.8 }));
      const vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0.7, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    },
  });
  const spec = GK.games['nim-sticks'];
})();
