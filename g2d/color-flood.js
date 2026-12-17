// ============================================================
//  שטף הצבעים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  לוח של משבצות צבעוניות. בוחרים צבע, והכתם מהפינה נצבע בו ובולע את כל השכנים באותו צבע.
//  צריך לצבוע את כל הלוח לפני שנגמרים המהלכים. לוח אחרי לוח — כמה תספיקו?
//  נגד המחשב / 2 שחקנים: כל צד שוטף מהפינה שלו, ומי שתופס יותר מחצי הלוח מנצח.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const PAL = ['#ff5a5f', '#ffa53a', '#ffd93d', '#5ccf6a', '#3fa7ff', '#a970ff'];
  const SIZES = [10, 14, 18], NCOL = [5, 6, 6], SLACK = [5, 2, 0];
  const PCOL = ['#ffffff', '#1d1d35'];
  const BX = 34, BY = 40, BS = 520;

  // ----- לוח ושטיפה -----
  function makeBoard(n, k) {
    const c = new Uint8Array(n * n);
    for (let i = 0; i < c.length; i++) c[i] = Math.floor(Math.random() * k);
    return c;
  }
  // own: 0 = אף אחד, 1 = שחקן 1 (פינה שמאלית עליונה), 2 = שחקן 2 (ימנית תחתונה)
  // צובע את השטח של p בצבע col ובולע את השכנים באותו צבע. מחזיר את המשבצות החדשות עם המרחק שלהן
  function flood(n, col, own, p, c, out) {
    const q = [], dist = new Int16Array(n * n).fill(-1);
    for (let i = 0; i < n * n; i++) if (own[i] === p) { col[i] = c; q.push(i); dist[i] = 0; }
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % n, y = (i / n) | 0;
      const nb = [x > 0 ? i - 1 : -1, x < n - 1 ? i + 1 : -1, y > 0 ? i - n : -1, y < n - 1 ? i + n : -1];
      for (const j of nb) {
        if (j < 0 || dist[j] >= 0 || own[j] !== 0 || col[j] !== c) continue;
        own[j] = p; dist[j] = dist[i] + 1; q.push(j);
        if (out) out.push(j);
      }
    }
    return out;
  }
  function gainOf(n, col, own, p, c) {
    const C = col.slice(), O = own.slice(), out = [];
    flood(n, C, O, p, c, out);
    return { gain: out.length, col: C, own: O };
  }
  const count = (own, p) => { let k = 0; for (let i = 0; i < own.length; i++) if (own[i] === p) k++; return k; };
  function colorOf(S, p) { const i = p === 1 ? 0 : S.n * S.n - 1; return S.col[i]; }
  function legal(S, p, c) {
    if (c < 0 || c >= S.k) return false;
    if (c === colorOf(S, p)) return false;
    if (S.vs && c === colorOf(S, 3 - p)) return false;
    return true;
  }
  // פותר: בכל צעד בוחר את הצבע שהכי טוב גם עם צעד אחד קדימה
  function solveMoves(n, k, col0) {
    let col = col0.slice(), own = new Uint8Array(n * n);
    own[0] = 1; flood(n, col, own, 1, col[0]);
    let moves = 0;
    while (count(own, 1) < n * n && moves < 200) {
      let best = -1, bs = -1;
      for (let c = 0; c < k; c++) {
        if (c === col[0]) continue;
        const a = gainOf(n, col, own, 1, c);
        let s2 = 0;
        for (let d = 0; d < k; d++) if (d !== c) s2 = Math.max(s2, gainOf(n, a.col, a.own, 1, d).gain);
        const sc = a.gain * 3 + s2;
        if (a.gain > 0 && sc > bs) { bs = sc; best = c; }
      }
      if (best < 0) break;
      const a = gainOf(n, col, own, 1, best);
      col = a.col; own = a.own; moves++;
    }
    return moves;
  }
  // המחשב (וגם הבוט במצב נגד המחשב)
  function aiPick(S, p, level) {
    const opts = [];
    for (let c = 0; c < S.k; c++) if (legal(S, p, c)) opts.push(c);
    if (!opts.length) return -1;
    // טעויות: קל בוחר צבע אקראי בחצי מהתורות, בינוני מדי פעם, קשה אף פעם
    if (Math.random() < [0.5, 0.18, 0][level]) return opts[Math.floor(Math.random() * opts.length)];
    let best = opts[0], bs = -1e9;
    for (const c of opts) {
      const a = gainOf(S.n, S.col, S.own, p, c);
      let sc = a.gain * 10 + Math.random();
      if (level === 2) {
        let rep = 0;
        for (let d = 0; d < S.k; d++) { if (d === colorOf({ col: a.col, n: S.n }, 3 - p) || d === c) continue; rep = Math.max(rep, gainOf(S.n, a.col, a.own, 3 - p, d).gain); }
        sc -= rep * 6;
      }
      if (sc > bs) { bs = sc; best = c; }
    }
    return best;
  }

  // ----- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) -----
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // אדם לא סופר משבצות: הוא מעריך בעין כמה כל צבע יבלע, וטועה יותר כשהוא פחות מנוסה. שחקן טוב גם חושב
  // מה היריב יקבל אחריו. הוא שוקל רק את הצבעים ששם לב אליהם בזמן המחשבה שלו (ponder: יותר צבעים = יותר זמן;
  // מתחיל מסתכל לאט יותר — glance), ולפעמים — נפילת קשב — לוחץ על צבע בלי לחשוב.
  // בלי HumanBot (לא אמור לקרות) — aiPick הישן
  const TEST_SKILL = 0.6;   // הבוט של הבדיקות = אדם רגיל
  // המחשב בכל רמה: eye — כמה ההערכה בעין של גודל כתם טועה (פי e^(eye·גאוס)); look — כמה לאט הוא שם לב לכל צבע
  // (כפול glance של המודל: מתחיל רואה רק צבע או שניים ליד הכתם שלו). איזון מול "אדם רגיל" (0.6) שמתחיל ראשון —
  // יתרון של כ-8%: הילד מנצח קל ~75%, בינוני ~50%, קשה ~30% (tools/hb-b/flood.js)
  const CPU_MIND = [{ eye: 1.2, look: 4 }, { eye: 0.6, look: 1 }, { eye: 0.1, look: 1 }];
  function newMind(skill, lvl) {
    const HB = window.HumanBot;
    if (!HB) return null;
    const H = new HB.Human(skill), s = H.skill, by = (a, b) => a + (b - a) * s;
    return Object.assign({
      H, s,
      eye: by(1.4, 0.1),      // ילד: מתחיל מעריך בערך, גיימר כמעט סופר
      ahead: by(0, 0.6),      // כמה הוא שוקל את מה שהיריב יבלע בתור הבא (קשה הישן: 0.6)
      look: 1,
    }, lvl != null ? CPU_MIND[lvl] || CPU_MIND[1] : null);
  }
  const PONDER = { base: 0.45, max: 2.2 };   // זמן מחשבה: קצר, כדי שילד לא יחכה
  const optsOf = (S, p) => { const o = []; for (let c = 0; c < S.k; c++) if (legal(S, p, c)) o.push(c); return o; };
  // T = כמה שניות הוא חושב (מ-ponder)
  function humanPick(S, p, M, T) {
    const H = M.H, all = optsOf(S, p);
    if (!all.length) return -1;
    if (T == null) T = H.ponder(all.length, PONDER);
    if (H.uniform() < H.lapse) return all[Math.floor(H.uniform() * all.length)];   // נפילת קשב
    // הצבעים ששם לב אליהם עד שהחליט (תמיד לפחות הראשון)
    const looks = all.map(c => ({ c, t: H.exponential(H.glance * M.look) })).sort((a, b) => a.t - b.t);
    const opts = looks.filter((x, i) => i === 0 || x.t <= T).map(x => x.c);
    let best = opts[0], bs = -1e9;
    for (const c of opts) {
      const a = gainOf(S.n, S.col, S.own, p, c);
      let sc = a.gain * Math.exp(M.eye * H.gauss());
      if (M.ahead > 0) {
        let rep = 0;
        for (let d = 0; d < S.k; d++) { if (d === colorOf({ col: a.col, n: S.n }, 3 - p) || d === c) continue; rep = Math.max(rep, gainOf(S.n, a.col, a.own, 3 - p, d).gain); }
        sc -= M.ahead * rep * Math.exp(M.eye * H.gauss());
      }
      if (sc > bs) { bs = sc; best = c; }
    }
    return best;
  }

  // ----- מצב -----
  function newBoard(g) {
    const S = g.s, n = S.n;
    S.col = makeBoard(n, S.k);
    S.own = new Uint8Array(n * n);
    S.own[0] = 1; flood(n, S.col, S.own, 1, S.col[0]);
    if (S.vs) {
      if (S.col[n * n - 1] === S.col[0]) S.col[n * n - 1] = (S.col[0] + 1) % S.k;
      if (S.own[n * n - 1] === 0) { S.own[n * n - 1] = 2; flood(n, S.col, S.own, 2, S.col[n * n - 1]); }
    } else {
      S.limit = solveMoves(n, S.k, S.col) + SLACK[g.diff];
      S.moves = 0;
    }
    S.shown = S.col.slice(); S.prev = S.col.slice(); S.chg = new Float32Array(n * n); S.pop = new Float32Array(n * n);
    S.cell = Math.floor(BS / n); S.bx = BX + Math.floor((BS - S.cell * n) / 2); S.by = BY + Math.floor((BS - S.cell * n) / 2);
    S.intro = 0;
  }

  function play(g, c, who) {
    const S = g.s;
    if (S.over || S.busy > 0) return;
    const p = S.vs ? S.turn : 1;
    if (who !== undefined && who !== p) return;
    if (!legal(S, p, c)) { if (!g.demo) g.sfx('error'); S.potShake[c] = 1; return; }
    const n = S.n, before = S.col.slice(), out = [];
    flood(n, S.col, S.own, p, c, out);
    // גל צבע מהפינה: כל משבצת מתחלפת לפי המרחק מהפינה של השחקן
    for (let i = 0; i < n * n; i++) {
      if (S.own[i] !== p) continue;
      const x = i % n, y = (i / n) | 0, d = p === 1 ? x + y : (n - 1 - x) + (n - 1 - y);
      S.prev[i] = S.shown[i] = before[i]; S.chg[i] = S.t + d * 0.9;
    }
    for (const i of out) S.pop[i] = 1;
    S.potPress[c] = 1;
    const gain = out.length;
    g.tone({ f: 330 + c * 70, f2: 520 + c * 70, dur: 0.16, type: 'triangle', vol: 0.15 });
    if (gain > 0) g.tone({ f: 600, f2: 900 + Math.min(gain, 40) * 15, dur: 0.12, type: 'sine', vol: 0.08, delay: 0.08 });
    if (gain >= 12) { g.after(0.15, () => g.sfx('splash')); g.shake(Math.min(6, gain / 6)); }
    S.lastGain = gain; S.gainT = 60;
    if (S.vs) {
      S.zeroRun = gain === 0 ? S.zeroRun + 1 : 0;
      S.turn = 3 - S.turn; S.busy = 14;
      checkVs(g);
    } else {
      S.moves++;
      if (!g.demo) g.score += gain;
      checkSolo(g);
    }
  }
  function checkSolo(g) {
    const S = g.s, total = S.n * S.n, have = count(S.own, 1);
    if (have === total) {
      const left = S.limit - S.moves, bonus = 100 + left * 25;
      S.cleared++; S.over = true;
      if (g.demo) return;
      g.score += bonus;
      g.float(S.bx + S.cell * S.n / 2, S.by + S.cell * S.n / 2, '+' + bonus, { color: '#fff27a', size: 40, life: 80 });
      g.msg(g.t('cleared'), 1300, '#fff27a');
      g.sfx('win'); g.flash('#ffffff', 0.25);
      for (let k = 0; k < 6; k++) g.burst(S.bx + Math.random() * S.cell * S.n, S.by + Math.random() * S.cell * S.n, { n: 20, color: PAL.slice(0, S.k), speed: 5, life: 60, gravity: 0.12, shape: 'square' });
      g.after(1.8, () => { if (g.s === S && g.state === 'play') { S.over = false; S.boardNo++; newBoard(g); } });
    } else if (S.moves >= S.limit) {
      S.over = true;
      if (g.demo) return;
      g.after(1.1, () => { if (g.s === S) g.end({ score: g.score, text: g.t('boardsDone', { n: S.cleared, p: Math.round(have / total * 100) }) }); });
    } else if (S.limit - S.moves <= 3) g.sfx('tick', { p: 1.4 });
  }
  function checkVs(g) {
    const S = g.s, total = S.n * S.n, a = count(S.own, 1), b = count(S.own, 2);
    let done = a > total / 2 || b > total / 2 || a + b === total || S.zeroRun >= 6;
    if (!done) {
      // אם לשחקן שבתור אין שום צבע חוקי — מעבירים
      let any = false;
      for (let c = 0; c < S.k; c++) if (legal(S, S.turn, c)) any = true;
      if (!any) S.turn = 3 - S.turn;
      return;
    }
    S.over = true;
    if (g.demo) return;
    const txt = a + ' : ' + b;
    let o;
    if (a === b) o = { result: 'draw', score: null, text: txt };
    else if (S.mode === 'cpu') o = { result: a > b ? 'win' : 'lose', score: null, text: txt };
    else o = { winner: g.t(a > b ? 'p1' : 'p2'), score: null, text: txt };
    if (a > b && S.mode === 'cpu') S.wins[0]++; else if (b > a && S.mode === 'cpu') S.wins[1]++;
    for (let k = 0; k < 5; k++) g.burst(S.bx + Math.random() * S.cell * S.n, S.by + Math.random() * S.cell * S.n, { n: 18, color: PAL.slice(0, S.k), speed: 5, life: 60, gravity: 0.12, shape: 'square' });
    g.after(1.3, () => { if (g.s === S) g.end(o); });
  }

  // ----- פריסה של לוח הצבעים מימין -----
  const POTS = [0, 1, 2, 3, 4, 5].map(i => ({ x: 628 + (i % 2) * 92, y: 236 + Math.floor(i / 2) * 96, r: 38 }));
  function potAt(S, x, y) { for (let i = 0; i < S.k; i++) if (Math.hypot(x - POTS[i].x, y - POTS[i].y) < POTS[i].r + 8) return i; return -1; }

  // ----- ציור -----
  const SPL = [];
  (function () { const R = GK.U.seeded(5); for (let i = 0; i < 26; i++) SPL.push({ x: R(), y: R(), r: 6 + R() * 22, c: Math.floor(R() * 6), d: Math.floor(R() * 5) + 3 }); })();
  function drawBg(u, ctx, w, h) {
    const gr = ctx.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#f3e6cf'); gr.addColorStop(1, '#e2cfae');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.22;
    for (const s of SPL) {
      ctx.fillStyle = PAL[s.c];
      const x = s.x * w, y = s.y * h;
      u.circle(ctx, x, y, s.r * w / 800); ctx.fill();
      for (let k = 0; k < s.d; k++) { const a = k * 2.4 + s.r; u.circle(ctx, x + Math.cos(a) * s.r * 1.5 * w / 800, y + Math.sin(a) * s.r * 1.5 * w / 800, s.r * 0.22 * w / 800); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  function drawTile(u, ctx, x, y, s, c, sc) {
    const pad = Math.max(1, s * 0.06), r = s * 0.24;
    const w = (s - pad * 2) * sc, ox = x + s / 2 - w / 2, oy = y + s / 2 - w / 2;
    u.rr(ctx, ox, oy, w, w, r);
    ctx.fillStyle = PAL[c]; ctx.fill();
    u.rr(ctx, ox + w * 0.12, oy + w * 0.1, w * 0.76, w * 0.3, r * 0.6);
    ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(ox + w * 0.15, oy + w * 0.82, w * 0.7, w * 0.08);
  }
  function drawFrame(u, ctx, x, y, w, h) {
    u.rr(ctx, x - 16, y - 16 + 8, w + 32, h + 32, 20); ctx.fillStyle = 'rgba(60,30,10,.3)'; ctx.fill();
    u.rr(ctx, x - 16, y - 16, w + 32, h + 32, 20);
    const gr = ctx.createLinearGradient(0, y - 16, 0, y + h + 16);
    gr.addColorStop(0, '#9b6a3f'); gr.addColorStop(1, '#6e4524');
    ctx.fillStyle = gr; ctx.fill();
    u.rr(ctx, x - 4, y - 4, w + 8, h + 8, 10); ctx.fillStyle = '#3b2716'; ctx.fill();
  }
  // קווי מתאר סביב השטח של כל שחקן
  function drawOutline(ctx, S, p, col, lw) {
    const n = S.n, c = S.cell;
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < n * n; i++) {
      if (S.own[i] !== p) continue;
      const x = i % n, y = (i / n) | 0, px = S.bx + x * c, py = S.by + y * c;
      if (y === 0 || S.own[i - n] !== p) { ctx.moveTo(px, py); ctx.lineTo(px + c, py); }
      if (y === n - 1 || S.own[i + n] !== p) { ctx.moveTo(px, py + c); ctx.lineTo(px + c, py + c); }
      if (x === 0 || S.own[i - 1] !== p) { ctx.moveTo(px, py); ctx.lineTo(px, py + c); }
      if (x === n - 1 || S.own[i + 1] !== p) { ctx.moveTo(px + c, py); ctx.lineTo(px + c, py + c); }
    }
    ctx.stroke();
  }
  function drawPot(u, ctx, x, y, r, c, st, shake, press, label) {
    ctx.save();
    ctx.translate(x + (shake ? Math.sin(shake * 30) * 6 * shake : 0), y + (press ? press * 4 : 0));
    if (st === 'off') ctx.globalAlpha = 0.35;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, r * 0.82, r * 0.85, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    // צנצנת
    u.rr(ctx, -r * 0.78, -r * 0.45, r * 1.56, r * 1.25, r * 0.3);
    const gr = ctx.createLinearGradient(-r, 0, r, 0);
    gr.addColorStop(0, '#d8dde6'); gr.addColorStop(0.4, '#ffffff'); gr.addColorStop(1, '#b8c0cc');
    ctx.fillStyle = gr; ctx.fill();
    u.rr(ctx, -r * 0.78, -r * 0.05, r * 1.56, r * 0.85, r * 0.3); ctx.fillStyle = PAL[c]; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-r * 0.55, -r * 0.02, r * 0.18, r * 0.7);
    // הצבע מלמעלה, עם טפטוף
    ctx.fillStyle = PAL[c];
    ctx.beginPath(); ctx.ellipse(0, -r * 0.45, r * 0.8, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = GK.U.shade(PAL[c], 0.35);
    ctx.beginPath(); ctx.ellipse(-r * 0.15, -r * 0.5, r * 0.4, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL[c];
    u.rr(ctx, r * 0.35, -r * 0.45, r * 0.18, r * 0.42, r * 0.09); ctx.fill();
    u.circle(ctx, r * 0.44, -r * 0.02, r * 0.11); ctx.fill();
    if (st === 'cur') { ctx.strokeStyle = '#3b2716'; ctx.lineWidth = 4; u.rr(ctx, -r * 0.92, -r * 0.82, r * 1.84, r * 1.75, r * 0.35); ctx.stroke(); }
    if (st === 'off') { ctx.strokeStyle = '#3b2716'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(r * 0.5, r * 0.6); ctx.moveTo(r * 0.5, -r * 0.2); ctx.lineTo(-r * 0.5, r * 0.6); ctx.stroke(); }
    ctx.restore();
    if (label) u.text(ctx, label, x - r * 0.95, y - r * 0.75, { size: 15, color: '#3b2716', weight: 900, dir: 'ltr' });
  }
  // טיפי — טיפת הצבע (הקמע)
  function drawDrop(u, ctx, x, y, s, c, mood, t) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 2.5) * s * 0.05);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, s * 0.62, s * 0.45, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.75);
    ctx.bezierCurveTo(s * 0.35, -s * 0.3, s * 0.55, 0, s * 0.55, s * 0.18);
    ctx.bezierCurveTo(s * 0.55, s * 0.5, s * 0.28, s * 0.62, 0, s * 0.62);
    ctx.bezierCurveTo(-s * 0.28, s * 0.62, -s * 0.55, s * 0.5, -s * 0.55, s * 0.18);
    ctx.bezierCurveTo(-s * 0.55, 0, -s * 0.35, -s * 0.3, 0, -s * 0.75);
    ctx.fillStyle = PAL[c]; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = GK.U.shade(PAL[c], -0.3); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-s * 0.25, -s * 0.05, s * 0.08, s * 0.18, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b1d12';
    for (const ex of [-0.16, 0.16]) { u.circle(ctx, ex * s, s * 0.12, s * 0.065); ctx.fill(); }
    ctx.fillStyle = '#fff'; u.circle(ctx, -s * 0.14, s * 0.1, s * 0.022); ctx.fill(); u.circle(ctx, s * 0.18, s * 0.1, s * 0.022); ctx.fill();
    ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = s * 0.04; ctx.lineCap = 'round'; ctx.beginPath();
    if (mood < 0) ctx.arc(0, s * 0.42, s * 0.1, Math.PI + 0.4, -0.4); else ctx.arc(0, s * 0.24, s * (mood > 0 ? 0.14 : 0.09), 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.restore();
  }

  const T = {
    he: { title: 'שטף הצבעים', tagline: 'צבעו את כל הלוח בצבע אחד!', help: ['הכתם שלכם מתחיל בפינה השמאלית העליונה', 'בחרו צבע (צנצנת, משבצת בלוח או מקשים 1-6) — הכתם נצבע ובולע את השכנים באותו צבע', 'צבעו את כל הלוח לפני שנגמרים המהלכים, ועברו ללוח הבא', 'נגד המחשב / 2 שחקנים: כל צד מתחיל בפינה שלו. מי שתופס יותר מחצי — מנצח'], helpTouch: ['הכתם שלכם מתחיל בפינה השמאלית העליונה', 'הקישו על צנצנת צבע או על משבצת — הכתם בולע את השכנים באותו צבע', 'צבעו את כל הלוח לפני שנגמרים המהלכים', 'נגד המחשב / 2 שחקנים: מי שתופס יותר מחצי — מנצח'], movesLeft: 'מהלכים', board: 'לוח', cleared: 'הלוח נצבע כולו!', boardsDone: 'לוחות שנצבעו: {n} · בלוח האחרון: {p}%', you: 'אתם', cpuTurn: 'המחשב חושב...', yourTurn: 'תורכם', mode_solo: 'סולו' },
    en: { title: 'Color Flood', tagline: 'Paint the whole board one color!', help: ['Your blob starts in the top-left corner', 'Pick a color (a jar, a tile or keys 1-6) — the blob takes it and swallows neighbors of that color', 'Fill the whole board before you run out of moves, then on to the next board', 'Vs computer / 2 players: each side starts in its own corner. Grab more than half to win'], helpTouch: ['Your blob starts in the top-left corner', 'Tap a paint jar or a tile — the blob swallows neighbors of that color', 'Fill the whole board before you run out of moves', 'Vs computer / 2 players: grab more than half to win'], movesLeft: 'Moves', board: 'Board', cleared: 'Board flooded!', boardsDone: 'Boards flooded: {n} · Last board: {p}%', you: 'You', cpuTurn: 'Computer is thinking...', yourTurn: 'Your turn', mode_solo: 'Solo' },
    ar: { title: 'فيضان الألوان', tagline: 'لوّن اللوحة كلها بلون واحد!', help: ['بقعتك تبدأ في الزاوية العليا اليسرى', 'اختر لوناً (جرة أو مربع أو المفاتيح 1-6) — البقعة تأخذه وتبتلع الجيران بنفس اللون', 'لوّن اللوحة كلها قبل أن تنفد الحركات، ثم إلى اللوحة التالية', 'ضد الكمبيوتر / لاعبان: كل طرف يبدأ من زاويته. من يأخذ أكثر من النصف يفوز'], helpTouch: ['بقعتك تبدأ في الزاوية العليا اليسرى', 'المس جرة لون أو مربعاً — البقعة تبتلع الجيران بنفس اللون', 'لوّن اللوحة كلها قبل أن تنفد الحركات', 'ضد الكمبيوتر / لاعبان: من يأخذ أكثر من النصف يفوز'], movesLeft: 'الحركات', board: 'اللوحة', cleared: 'تلوّنت اللوحة كلها!', boardsDone: 'لوحات ملوّنة: {n} · اللوحة الأخيرة: {p}%', you: 'أنت', cpuTurn: 'الكمبيوتر يفكر...', yourTurn: 'دورك', mode_solo: 'فردي' },
    es: { title: 'Inundación de Color', tagline: '¡Pinta todo el tablero de un solo color!', help: ['Tu mancha empieza en la esquina superior izquierda', 'Elige un color (un bote, una casilla o teclas 1-6): la mancha lo toma y se traga a los vecinos de ese color', 'Llena todo el tablero antes de quedarte sin movimientos y pasa al siguiente', 'Contra la computadora / 2 jugadores: cada uno empieza en su esquina. Gana quien tome más de la mitad'], helpTouch: ['Tu mancha empieza en la esquina superior izquierda', 'Toca un bote o una casilla: la mancha se traga a los vecinos de ese color', 'Llena todo el tablero antes de quedarte sin movimientos', 'Contra la computadora / 2 jugadores: gana quien tome más de la mitad'], movesLeft: 'Movimientos', board: 'Tablero', cleared: '¡Tablero inundado!', boardsDone: 'Tableros llenos: {n} · Último tablero: {p}%', you: 'Tú', cpuTurn: 'La computadora piensa...', yourTurn: 'Tu turno', mode_solo: 'Solo' },
    fr: { title: 'Inondation de Couleurs', tagline: 'Peins tout le plateau d’une seule couleur !', help: ['Ta tache commence dans le coin en haut à gauche', 'Choisis une couleur (un pot, une case ou touches 1-6) : la tache la prend et avale les voisines de cette couleur', 'Remplis tout le plateau avant d’être à court de coups, puis passe au suivant', 'Contre l’ordinateur / 2 joueurs : chacun part de son coin. Plus de la moitié pour gagner'], helpTouch: ['Ta tache commence dans le coin en haut à gauche', 'Touche un pot ou une case : la tache avale les voisines de cette couleur', 'Remplis tout le plateau avant d’être à court de coups', 'Contre l’ordinateur / 2 joueurs : plus de la moitié pour gagner'], movesLeft: 'Coups', board: 'Plateau', cleared: 'Plateau inondé !', boardsDone: 'Plateaux remplis : {n} · Dernier plateau : {p} %', you: 'Toi', cpuTurn: 'L’ordinateur réfléchit...', yourTurn: 'À toi', mode_solo: 'Solo' },
    pt: { title: 'Inundação de Cores', tagline: 'Pinte o tabuleiro inteiro de uma cor só!', help: ['Sua mancha começa no canto superior esquerdo', 'Escolha uma cor (um pote, uma casa ou teclas 1-6): a mancha a pega e engole os vizinhos dessa cor', 'Encha o tabuleiro todo antes de acabarem as jogadas e passe ao próximo', 'Contra o computador / 2 jogadores: cada lado começa no seu canto. Quem pegar mais da metade vence'], helpTouch: ['Sua mancha começa no canto superior esquerdo', 'Toque num pote ou numa casa: a mancha engole os vizinhos dessa cor', 'Encha o tabuleiro todo antes de acabarem as jogadas', 'Contra o computador / 2 jogadores: quem pegar mais da metade vence'], movesLeft: 'Jogadas', board: 'Tabuleiro', cleared: 'Tabuleiro inundado!', boardsDone: 'Tabuleiros cheios: {n} · Último: {p}%', you: 'Você', cpuTurn: 'O computador está pensando...', yourTurn: 'Sua vez', mode_solo: 'Solo' },
    ru: { title: 'Цветной потоп', tagline: 'Закрась всё поле одним цветом!', help: ['Твоё пятно начинается в левом верхнем углу', 'Выбери цвет (баночка, клетка или клавиши 1-6) — пятно перекрашивается и поглощает соседей этого цвета', 'Закрась всё поле, пока не кончились ходы, — и вперёд к следующему', 'Против компьютера / 2 игрока: каждый начинает в своём углу. Больше половины — победа'], helpTouch: ['Твоё пятно начинается в левом верхнем углу', 'Нажми на баночку или клетку — пятно поглотит соседей этого цвета', 'Закрась всё поле, пока не кончились ходы', 'Против компьютера / 2 игрока: больше половины — победа'], movesLeft: 'Ходы', board: 'Поле', cleared: 'Поле закрашено!', boardsDone: 'Закрашено полей: {n} · Последнее поле: {p}%', you: 'Ты', cpuTurn: 'Компьютер думает...', yourTurn: 'Твой ход', mode_solo: 'Один' },
    de: { title: 'Farbflut', tagline: 'Färbe das ganze Feld in einer Farbe!', help: ['Dein Fleck beginnt in der linken oberen Ecke', 'Wähle eine Farbe (Topf, Feld oder Tasten 1-6) — der Fleck übernimmt sie und schluckt Nachbarn dieser Farbe', 'Füll das ganze Feld, bevor die Züge ausgehen, dann geht es zum nächsten', 'Gegen den Computer / 2 Spieler: Jeder startet in seiner Ecke. Mehr als die Hälfte gewinnt'], helpTouch: ['Dein Fleck beginnt in der linken oberen Ecke', 'Tippe einen Farbtopf oder ein Feld — der Fleck schluckt Nachbarn dieser Farbe', 'Füll das ganze Feld, bevor die Züge ausgehen', 'Gegen den Computer / 2 Spieler: Mehr als die Hälfte gewinnt'], movesLeft: 'Züge', board: 'Feld', cleared: 'Feld geflutet!', boardsDone: 'Geflutete Felder: {n} · Letztes Feld: {p} %', you: 'Du', cpuTurn: 'Der Computer denkt...', yourTurn: 'Du bist dran', mode_solo: 'Solo' },
  };

  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    if (S.vs) {
      const tot = S.n * S.n, a = count(S.own, 1), b = count(S.own, 2);
      g.hud([[S.mode === 'cpu' ? g.t('you') : g.t('p1'), Math.round(a / tot * 100) + '%', '#ffffff'], [S.mode === 'cpu' ? g.t('cpu') : g.t('p2'), Math.round(b / tot * 100) + '%', '#9aa0c8']]);
    } else { const b = g.getBest(); g.hud([[g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)], [g.t('board'), S.boardNo], [g.t('movesLeft'), Math.max(0, S.limit - S.moves)]]); }
  }

  GK.register('color-flood', {
    w: W, h: H, bg: '#e9d8bb', accent: '#3fa7ff',
    modes: [{ id: 'solo', label: 'mode_solo' }, 'cpu', '2p'],
    diffs: true,
    text: T,

    setup(g) { g.s = { wins: [0, 0] }; },

    init(g) {
      const wins = g.s && g.s.wins ? g.s.wins : [0, 0];
      const mode = g.demo ? 'solo' : g.mode;
      const d = g.demo ? 1 : g.diff;
      g.s = { wins, mode, vs: mode !== 'solo', n: SIZES[d], k: NCOL[d], turn: 1, busy: 0, over: false, t: 0, potShake: new Float32Array(6), potPress: new Float32Array(6), cleared: 0, boardNo: 1, zeroRun: 0, lastGain: 0, gainT: 0, botT: 0, hover: -1, mood: 0 };
      newBoard(g);
      if (g.demo) g.s.limit = 99;
    },

    step(g) {
      const S = g.s;
      S.t++;
      if (S.busy > 0) S.busy--;
      if (S.gainT > 0) S.gainT--;
      for (let i = 0; i < 6; i++) { S.potShake[i] = Math.max(0, S.potShake[i] - 0.05); S.potPress[i] = Math.max(0, S.potPress[i] - 0.1); }
      for (let i = 0; i < S.pop.length; i++) if (S.pop[i] > 0 && S.t >= S.chg[i]) S.pop[i] = Math.max(0, S.pop[i] - 0.08);
      if (S.vs && S.mode === 'cpu' && S.turn === 2 && !S.over && S.busy === 0) {
        if (S.mind === undefined) S.mind = newMind(window.HumanBot ? window.HumanBot.Human.SKILLS[g.diff] : 0, g.diff);
        if (!S.cpuWait) {
          S.cpuT = S.mind ? S.mind.H.ponder(optsOf(S, 2).length, PONDER) : 0;   // זמן מחשבה של אדם (שניות)
          S.cpuWait = S.mind ? Math.max(1, Math.round(S.cpuT * 60)) : 30 + Math.floor(Math.random() * 20);
        }
        if (--S.cpuWait <= 0) { S.cpuWait = 0; const c = S.mind ? humanPick(S, 2, S.mind, S.cpuT) : aiPick(S, 2, g.diff); if (c >= 0) play(g, c); else S.turn = 1; }
      }
      hud(g);
    },
    idle(g) {
      const S = g.s;
      if (!S || !S.col) return;
      S.t++;
      for (let i = 0; i < S.pop.length; i++) if (S.pop[i] > 0 && S.t >= S.chg[i]) S.pop[i] = Math.max(0, S.pop[i] - 0.08);
      if (g.state === 'menu') {
        if (S.t % 50 === 0 && !S.over) play(g, aiPick(S, 1, 1));
        if (S.over && S.t % 50 === 0) { S.over = false; newBoard(g); S.limit = 99; }
      }
    },

    bot(g) {
      const S = g.s;
      if (S.over || S.busy > 0) return;
      if (S.vs && S.mode === 'cpu' && S.turn === 2) return;
      if (++S.botT < 22) return;
      S.botT = 0;
      const p = S.vs ? S.turn : 1;
      // בוט לבדיקות: "אדם רגיל" (HumanBot ברמה 0.6)
      if (S.botMind === undefined) S.botMind = newMind(TEST_SKILL);
      play(g, S.botMind ? humanPick(S, p, S.botMind) : aiPick(S, p, Math.random() < 0.7 ? 1 : 0));
    },

    onKey(g, e) {
      if (e.repeat) return;
      const m = /^(Digit|Numpad)([1-6])$/.exec(e.code);
      if (m) { const S = g.s; if (S.vs && S.mode === 'cpu' && S.turn === 2) return; play(g, +m[2] - 1); }
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        const x = Math.floor((p.x - S.bx) / S.cell), y = Math.floor((p.y - S.by) / S.cell);
        S.hover = x >= 0 && y >= 0 && x < S.n && y < S.n && p.kind !== 'touch' ? y * S.n + x : -1;
        return;
      }
      if (type !== 'down') return;
      if (S.vs && S.mode === 'cpu' && S.turn === 2) return;
      const pi = potAt(S, p.x, p.y);
      if (pi >= 0) return play(g, pi);
      const x = Math.floor((p.x - S.bx) / S.cell), y = Math.floor((p.y - S.by) / S.cell);
      if (x >= 0 && y >= 0 && x < S.n && y < S.n) play(g, S.col[y * S.n + x]);
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S || !S.col) return;
      drawBg(g, ctx, W, H);
      const n = S.n, c = S.cell;
      drawFrame(g, ctx, S.bx, S.by, c * n, c * n);
      const hoverCol = S.hover >= 0 ? S.col[S.hover] : -1;
      for (let i = 0; i < n * n; i++) {
        const x = i % n, y = (i / n) | 0;
        const shown = S.t >= S.chg[i] ? S.col[i] : S.prev[i];
        const pop = S.pop[i] > 0 && S.t >= S.chg[i] ? 1 + Math.sin(S.pop[i] * Math.PI) * 0.18 : 1;
        drawTile(g, ctx, S.bx + x * c, S.by + y * c, c, shown, pop);
        if (S.vs && S.own[i]) { ctx.fillStyle = S.own[i] === 1 ? 'rgba(255,255,255,.85)' : 'rgba(29,29,53,.75)'; g.circle(ctx, S.bx + x * c + c / 2, S.by + y * c + c / 2, c * 0.13); ctx.fill(); }
        if (hoverCol >= 0 && S.col[i] === hoverCol && S.own[i] === 0 && g.state === 'play') { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(S.bx + x * c, S.by + y * c, c, c); }
      }
      drawOutline(ctx, S, 1, 'rgba(255,255,255,.95)', Math.max(2, c * 0.1));
      if (S.vs) drawOutline(ctx, S, 2, '#1d1d35', Math.max(2, c * 0.1));
      // צד ימין: מצב ותורות
      const cur = S.vs ? S.turn : 1;
      const curCol = colorOf(S, cur);
      if (!S.vs) {
        const left = Math.max(0, S.limit - S.moves);
        g.text(ctx, g.demo ? '∞' : String(left), 674, 70, { size: 58, color: left <= 3 && !g.demo ? '#e0383e' : '#3b2716', weight: 900, dir: 'ltr' });
        g.text(ctx, g.t('movesLeft'), 674, 112, { size: 18, color: '#6e4524' });
        drawDrop(g, ctx, 674, 162, 52, curCol, S.over && count(S.own, 1) === n * n ? 1 : 0, S.t / 60);
      } else {
        const lbl = S.mode === 'cpu' ? (S.turn === 2 ? g.t('cpuTurn') : g.t('yourTurn')) : g.t('turnOf', { name: g.t(S.turn === 1 ? 'p1' : 'p2') });
        g.rr(ctx, 590, 34, 170, 50, 14); ctx.fillStyle = S.turn === 1 ? '#ffffff' : '#1d1d35'; ctx.fill();
        g.text(ctx, lbl, 675, 60, { size: 18, color: S.turn === 1 ? '#1d1d35' : '#ffffff', maxW: 158 });
        const tot = n * n, a = count(S.own, 1), b = count(S.own, 2);
        g.rr(ctx, 590, 98, 170, 22, 11); ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fill();
        g.rr(ctx, 590, 98, 170 * a / tot, 22, 11); ctx.fillStyle = '#ffffff'; ctx.fill();
        g.rr(ctx, 590 + 170 * (1 - b / tot), 98, 170 * b / tot, 22, 11); ctx.fillStyle = '#1d1d35'; ctx.fill();
        ctx.fillStyle = '#e0383e'; ctx.fillRect(674, 94, 2, 30);
        drawDrop(g, ctx, 674, 162, 46, curCol, 0, S.t / 60);
      }
      for (let i = 0; i < S.k; i++) {
        const P = POTS[i];
        const st = !legal(S, cur, i) ? (i === curCol ? 'cur' : 'off') : null;
        drawPot(g, ctx, P.x, P.y, P.r, i, st, S.potShake[i], S.potPress[i], g.touch || g.demo ? null : String(i + 1));
      }
      if (S.gainT > 0 && S.lastGain > 0 && !g.demo) g.text(ctx, '+' + S.lastGain, 674, 560, { size: 26, color: '#2f8f3a', alpha: S.gainT / 60, dir: 'ltr' });
      // נקודת ההתחלה של כל שחקן
      const star = (x, y, col) => { ctx.fillStyle = col; g.circle(ctx, x, y, 9); ctx.fill(); ctx.strokeStyle = '#3b2716'; ctx.lineWidth = 3; ctx.stroke(); };
      star(S.bx - 6, S.by - 6, '#ffffff');
      if (S.vs) star(S.bx + c * n + 6, S.by + c * n + 6, '#1d1d35');
    },

    cover(ctx, w, h, k) {
      drawBg(k, ctx, w, h);
      const n = 12, c = 36, bx = 70, by = 54;
      const R = GK.U.seeded(31), col = new Uint8Array(n * n);
      for (let i = 0; i < n * n; i++) col[i] = Math.floor(R() * 6);
      const own = new Uint8Array(n * n);
      own[0] = 1;
      // שטף בצורת גל אלכסוני — כאילו באמצע משחק
      for (let i = 0; i < n * n; i++) { const x = i % n, y = (i / n) | 0; if (x + y < 9 + Math.sin(x * 0.9) * 1.5) { own[i] = 1; col[i] = 4; } }
      drawFrame(k, ctx, bx, by, n * c, n * c);
      for (let i = 0; i < n * n; i++) drawTile(k, ctx, bx + (i % n) * c, by + ((i / n) | 0) * c, c, col[i], own[i] && (i % n) + ((i / n) | 0) > 6 ? 1.08 : 1);
      drawOutline(ctx, { n, cell: c, bx, by, own }, 1, '#ffffff', 4);
      for (let i = 0; i < 6; i++) drawPot(k, ctx, 640 + (i % 3) * 100, 250 + Math.floor(i / 3) * 110, 42, i, i === 4 ? 'cur' : null, 0, 0, null);
      drawDrop(k, ctx, 740, 110, 90, 4, 1, 0.5);
      for (let i = 0; i < 18; i++) { ctx.fillStyle = PAL[i % 6]; k.circle(ctx, 560 + (i * 37 % 380), 470 + (i * 53 % 60), 5 + (i % 4) * 2); ctx.fill(); }
    },
  });
})();
