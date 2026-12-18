// ============================================================
//  ברווזונים הביתה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מרוץ קוביות סביב בריכה (המכניקה הקלאסית של פצ'יסי/לודו, נחלת הכלל) בעיצוב משלנו:
//  כל משפחת ברווזים מוציאה 4 ברווזונים מהקן ב-6, שוחה סיבוב שלם ונכנסת לבית שבאמצע.
//  נחיתה על ברווזון בודד של משפחה אחרת שולחת אותו חזרה לקן (בום מצחיק במים).
//  נגד מחשב, נגד 3 מחשבים, או 2/4 חברים על אותו מכשיר.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const N_TOK = 4, TRACK = 52, LAST = 50, FIN = 56;   // 0..50 במסלול, 51..55 בתעלת הבית, 56 = בבית

  // ---------- המסלול (לוח 15×15) ----------
  const RAW = [];
  (() => {
    const add = (x, y) => RAW.push([x, y]);
    for (let x = 1; x <= 5; x++) add(x, 6);
    for (let y = 5; y >= 0; y--) add(6, y);
    add(7, 0);
    for (let y = 0; y <= 5; y++) add(8, y);
    for (let x = 9; x <= 14; x++) add(x, 6);
    add(14, 7);
    for (let x = 14; x >= 9; x--) add(x, 8);
    for (let y = 9; y <= 14; y++) add(8, y);
    add(7, 14);
    for (let y = 14; y >= 9; y--) add(6, y);
    for (let x = 5; x >= 0; x--) add(x, 8);
    add(0, 7); add(0, 6);
  })();
  const rot = ([x, y]) => [y, 14 - x];   // סיבוב: המשפחה הראשונה (השחקן) בפינה השמאלית למטה
  const PATH = RAW.map(rot);
  const HOMECOL = [0, 1, 2, 3].map(c => [1, 2, 3, 4, 5].map(i => rot(c === 0 ? [i, 7] : c === 1 ? [7, i] : c === 2 ? [14 - i, 7] : [7, 14 - i])));
  const YARD = [0, 1, 2, 3].map(c => rot(c === 0 ? [2.5, 2.5] : c === 1 ? [11.5, 2.5] : c === 2 ? [11.5, 11.5] : [2.5, 11.5]));
  const START = c => c * 13;
  const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const sqOf = (c, rel) => (START(c) + rel) % TRACK;   // משבצת מוחלטת במסלול

  // ---------- חוקים ----------
  // מצב: pos[c][i] = -1 בקן, 0..56 התקדמות. players = הצבעים שמשחקים
  function newState(players) { const pos = [0, 1, 2, 3].map(() => [-1, -1, -1, -1]); return { pos, players: players.slice() }; }
  const cloneSt = s => ({ pos: s.pos.map(a => a.slice()), players: s.players });
  function dest(s, c, i, d) {
    const p = s.pos[c][i];
    if (p === FIN) return null;
    if (p < 0) return d === 6 ? 0 : null;
    const t = p + d;
    return t > FIN ? null : t;
  }
  // מי עומד במשבצת המוחלטת q (רק במסלול)
  function occupants(s, q) {
    const out = [];
    for (const c of s.players) for (let i = 0; i < N_TOK; i++) { const p = s.pos[c][i]; if (p >= 0 && p <= LAST && sqOf(c, p) === q) out.push([c, i]); }
    return out;
  }
  function legalMoves(s, c, d) {
    const out = [], seen = new Set();
    for (let i = 0; i < N_TOK; i++) {
      const t = dest(s, c, i, d);
      if (t == null) continue;
      const k = s.pos[c][i] + '>' + t;   // שני ברווזונים באותו מקום = אותו מהלך
      if (seen.has(k)) continue;
      // זוג של משפחה אחרת הוא חומה: אי אפשר לנחות עליו
      if (t <= LAST) {
        const q = sqOf(c, t), per = {};
        for (const [oc] of occupants(s, q)) if (oc !== c) per[oc] = (per[oc] || 0) + 1;
        if (!SAFE.has(q) && Object.values(per).some(n => n >= 2)) continue;
      }
      seen.add(k);
      out.push({ i, from: s.pos[c][i], to: t });
    }
    return out;
  }
  // מבצע; מחזיר את מי שנשלחו לקן
  function apply(s, c, m) {
    s.pos[c][m.i] = m.to;
    const bonked = [];
    if (m.to <= LAST) {
      const q = sqOf(c, m.to);
      if (!SAFE.has(q)) for (const [oc, oi] of occupants(s, q)) if (oc !== c) { s.pos[oc][oi] = -1; bonked.push([oc, oi]); }
    }
    return bonked;
  }
  const done = (s, c) => s.pos[c].every(p => p === FIN);
  const progress = (s, c) => s.pos[c].reduce((a, p) => a + (p < 0 ? 0 : p + 6), 0);

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(מספר המהלכים) — יותר ברווזונים לבחור = יותר זמן; מהלך יחיד = הפסקה קצרה; אף פעם לא מיד.
  // הזריקה עצמה: אחרי H.reaction() — זמן תגובה של אדם שרואה שהגיע תורו.
  // מה הוא רואה: סכנה (ברווזון של יריב 1–6 משבצות מאחורי המקום שהוא נוחת בו, או מאחורי ברווזון שלו שכדאי להציל)
  // הוא מגלה אחרי זמן אקראי — בממוצע H.glance כפול look של הרמה; סכנה שלא גילה עד שסיים לחשוב לא קיימת בשבילו.
  // ככה מתחיל נוחת ליד יריבים ולא מציל ברווזונים כמו ילד שלא שם לב, ולא במהלכים אקראיים.
  // את המהלכים שראה הוא שופט בעין של הרמה (w) ועם טעות בהערכה (noise דרך H.gauss()).
  // רמות (נמדדו מול "ילד" = Human(0.6) עם הבינוני, 1 נגד 1, 1200 משחקים, ראה tools/b2a/ludo-sim.js):
  // קל = רץ קדימה ושמח לאכול, לא רואה סכנה (הילד מנצח ~74%); בינוני = כמו ילד רגיל (~52%); קשה = רואה כמעט כל סכנה (~32%).
  // מחשב מול מחשב: בינוני מנצח קל ~74%, קשה מנצח בינוני ~68%. נגד 3 מחשבים הילד ראשון: קל ~49%, בינוני ~25%, קשה ~10%.
  const W_MID = { cap: 30, home: 18, out: 16, safe: 10, danger: 22, save: 16, prog: 0.25, col: 8, wall: 4 };
  const LEVELS = [
    { w: { cap: 10, home: 10, out: 8, safe: 0, danger: 0, save: 0, prog: 0.5, col: 0, wall: 0 }, noise: 14, look: 9 },
    { w: W_MID, noise: 8, look: 1.2 },
    { w: W_MID, noise: 3, look: 0.3 },
  ];
  const QUICK = { base: 0.2, max: 0.8 };
  function newMind(diff, seed, skill, level) {
    const HB = window.HumanBot;
    return { L: level || LEVELS[diff], H: HB ? new HB.Human(skill != null ? skill : HB.Human.SKILLS[diff], seed) : null };
  }
  // כמה ברווזונים של יריבים יכולים לנחות על משבצת q בזריקה אחת (1..6 מאחוריה)
  function threatsAt(s, c, q) {
    let n = 0;
    if (SAFE.has(q)) return 0;
    for (const oc of s.players) {
      if (oc === c) continue;
      for (let i = 0; i < N_TOK; i++) {
        const p = s.pos[oc][i];
        if (p < 0) { if (sqOf(oc, 0) === q) n += 0.5; continue; }   // יכול לצאת מהקן ב-6 ישר עליו
        if (p > LAST) continue;
        const sq = sqOf(oc, p), d = (q - sq + TRACK) % TRACK;
        if (d >= 1 && d <= 6 && p + d <= LAST) n++;
      }
    }
    return n;
  }
  function scoreMove(s, c, m, W, sees) {
    const s2 = cloneSt(s), bonked = apply(s2, c, m);
    let v = m.to - Math.max(0, m.from);
    v *= W.prog;
    if (bonked.length) v += W.cap + (bonked.length > 1 ? W.cap / 2 : 0);
    if (m.to === FIN) v += W.home;
    if (m.from < 0) v += W.out;
    if (m.to > LAST && m.from <= LAST && m.to !== FIN) v += W.col;
    if (m.to <= LAST) {
      const q = sqOf(c, m.to);
      if (SAFE.has(q)) v += W.safe;
      if (occupants(s2, q).filter(o => o[0] === c).length >= 2) v += W.wall;
      if (sees(m.to)) v -= W.danger * Math.min(2, threatsAt(s2, c, q)) * (0.5 + m.to / 100);
    }
    if (m.from >= 0 && m.from <= LAST && sees(m.from)) {
      const t = threatsAt(s, c, sqOf(c, m.from));
      if (t) v += W.save * Math.min(2, t) * (0.5 + m.from / 100);
    }
    return v;
  }
  function cpuPick(s, c, d, mind) {
    const ms = legalMoves(s, c, d), H = mind.H, L = mind.L;
    if (!ms.length) return { m: null, wait: H ? H.ponder(1, QUICK) : 0.5 };
    if (ms.length === 1) return { m: ms[0], wait: H ? H.ponder(1, QUICK) : 0.5 };
    if (!H) {
      let best = ms[0], bv = -1e9;
      for (const m of ms) { const v = scoreMove(s, c, m, L.w, () => true) + (Math.random() - 0.5) * L.noise * 2; if (v > bv) { bv = v; best = m; } }
      return { m: best, wait: 0.8 };
    }
    const T = H.ponder(ms.length, { base: 0.4, max: 2.2 });
    const seen = new Map();
    const sees = rel => { if (!seen.has(rel)) seen.set(rel, H.exponential(H.glance * L.look) <= T); return seen.get(rel); };
    let best = ms[0], bv = -1e9;
    for (const m of ms) { const v = scoreMove(s, c, m, L.w, sees) + L.noise * H.gauss(); if (v > bv) { bv = v; best = m; } }
    return { m: best, wait: T };
  }

  // ---------- פריסה ----------
  const CELL = 38, BX = 15, BY = 15, BS = CELL * 15;
  const PANEL = { x: 606, w: 180 };
  const cellXY = ([x, y]) => ({ x: BX + (x + 0.5) * CELL, y: BY + (y + 0.5) * CELL });
  const CENTER = { x: BX + 7.5 * CELL, y: BY + 7.5 * CELL };
  const DIE = { x: PANEL.x + PANEL.w / 2, y: 400, s: 74 };
  const BTN = { x: PANEL.x + PANEL.w / 2, y: 500, w: 160, h: 58 };
  function tokXY(s, c, i) {
    const p = s.pos[c][i];
    if (p < 0) { const y = cellXY(YARD[c]), o = [[-1, -1], [1, -1], [-1, 1], [1, 1]][i]; return { x: y.x + o[0] * CELL * 1.05, y: y.y + o[1] * CELL * 1.05 }; }
    if (p === FIN) { const a = [Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75, Math.PI * 0.25][c] + (i - 1.5) * 0.28; return { x: CENTER.x + Math.cos(a) * CELL * 0.95, y: CENTER.y + Math.sin(a) * CELL * 0.95 }; }
    if (p > LAST) return cellXY(HOMECOL[c][p - LAST - 1]);
    return cellXY(PATH[sqOf(c, p)]);
  }
  // מקום של ברווזון במשבצת שיש בה כמה: מזיזים קצת
  function spread(s, c, i, q) {
    const p = s.pos[c][i];
    if (p < 0 || p === FIN) return q;
    const same = [];
    for (const oc of s.players) for (let j = 0; j < N_TOK; j++) { const pj = s.pos[oc][j]; if (pj < 0 || pj === FIN) continue; const qq = tokXY(s, oc, j); if (Math.abs(qq.x - q.x) < 1 && Math.abs(qq.y - q.y) < 1) same.push(oc * 10 + j); }
    if (same.length < 2) return q;
    const k = same.indexOf(c * 10 + i), n = same.length, a = k / n * TAU;
    return { x: q.x + Math.cos(a) * 8, y: q.y + Math.sin(a) * 8 };
  }

  // ---------- צבעים וציור ----------
  const FAM = [
    { body: '#ffd23f', dark: '#d99a00', tint: '#fff1b0', name: 'yellow' },
    { body: '#4cb3ff', dark: '#1f6fc2', tint: '#cfeaff', name: 'blue' },
    { body: '#ff6b6b', dark: '#c23b3b', tint: '#ffd3d3', name: 'red' },
    { body: '#4fd18b', dark: '#1f8f55', tint: '#c9f5dc', name: 'green' },
  ];
  function drawDuck(c, x, y, col, o) {
    o = o || {};
    const k = FAM[col], r = (o.r || 13);
    c.save();
    c.translate(x, y);
    if (o.flip) c.scale(-1, 1);
    if (o.alpha != null) c.globalAlpha = o.alpha;
    // צל במים
    c.fillStyle = 'rgba(0,30,40,.25)'; c.beginPath(); c.ellipse(0, r * 0.75, r * 1.05, r * 0.3, 0, 0, TAU); c.fill();
    if (o.glow) { c.shadowColor = '#fff7b0'; c.shadowBlur = 16; }
    // גוף
    const gr = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.2);
    gr.addColorStop(0, k.tint); gr.addColorStop(0.5, k.body); gr.addColorStop(1, k.dark);
    c.fillStyle = gr;
    c.beginPath(); c.ellipse(0, r * 0.15, r, r * 0.72, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-r * 0.85, 0); c.lineTo(-r * 1.25, -r * 0.35); c.lineTo(-r * 0.7, r * 0.2); c.fill();   // זנב
    c.shadowColor = 'transparent';
    // ראש
    c.beginPath(); c.arc(r * 0.45, -r * 0.55, r * 0.55, 0, TAU); c.fill();
    c.fillStyle = '#ff9f1c'; c.beginPath(); c.moveTo(r * 0.9, -r * 0.6); c.quadraticCurveTo(r * 1.45, -r * 0.5, r * 0.92, -r * 0.32); c.fill();   // מקור
    c.fillStyle = '#1b1b2a'; c.beginPath(); c.arc(r * 0.6, -r * 0.7, r * 0.11, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(r * 0.64, -r * 0.74, r * 0.04, 0, TAU); c.fill();
    // כנף
    c.strokeStyle = k.dark; c.lineWidth = Math.max(1.2, r * 0.12); c.lineCap = 'round';
    c.beginPath(); c.arc(-r * 0.1, r * 0.1, r * 0.45, 0.3, 2.2); c.stroke();
    c.restore();
  }
  function drawDie(c, x, y, s, v, o) {
    o = o || {};
    c.save();
    c.translate(x, y); c.rotate(o.rot || 0);
    c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 12; c.shadowOffsetY = 5;
    GK.U.rr(c, -s / 2, -s / 2, s, s, s * 0.2);
    const gr = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, o.tint || '#e4e7ef');
    c.fillStyle = gr; c.fill();
    c.shadowColor = 'transparent';
    c.fillStyle = '#1d2433';
    const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v] || [];
    for (const [a, b] of P) { c.beginPath(); c.arc(a * s * 0.26, b * s * 0.26, s * 0.09, 0, TAU); c.fill(); }
    c.restore();
  }
  function drawBoard(g, c, s, t) {
    // דשא
    c.save();
    c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
    GK.U.rr(c, BX - 8, BY - 8, BS + 16, BS + 16, 22);
    const gr = c.createLinearGradient(0, BY, 0, BY + BS);
    gr.addColorStop(0, '#6cc04a'); gr.addColorStop(1, '#3f9a36');
    c.fillStyle = gr; c.fill();
    c.restore();
    // נקודות דשא
    c.fillStyle = 'rgba(255,255,255,.07)';
    for (let i = 0; i < 70; i++) { const x = BX + ((i * 97) % BS), y = BY + ((i * 61 + 13) % BS); c.beginPath(); c.arc(x, y, 2 + (i % 3), 0, TAU); c.fill(); }
    // קנים (חצרות)
    for (let col = 0; col < 4; col++) {
      const q = cellXY(YARD[col]), k = FAM[col];
      c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.arc(q.x + 3, q.y + 5, CELL * 2.35, 0, TAU); c.fill();
      const ng = c.createRadialGradient(q.x, q.y, CELL * 0.4, q.x, q.y, CELL * 2.4);
      ng.addColorStop(0, k.tint); ng.addColorStop(0.75, k.body); ng.addColorStop(1, k.dark);
      c.fillStyle = ng; c.beginPath(); c.arc(q.x, q.y, CELL * 2.3, 0, TAU); c.fill();
      // ענפים של קן
      c.strokeStyle = 'rgba(110,70,30,.55)'; c.lineWidth = 3; c.lineCap = 'round';
      for (let j = 0; j < 14; j++) { const a = j / 14 * TAU + col; c.beginPath(); c.arc(q.x, q.y, CELL * (1.95 + (j % 3) * 0.08), a, a + 0.7); c.stroke(); }
      for (let j = 0; j < 4; j++) { const o = [[-1, -1], [1, -1], [-1, 1], [1, 1]][j]; c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(q.x + o[0] * CELL * 1.05, q.y + o[1] * CELL * 1.05 + 8, CELL * 0.42, CELL * 0.2, 0, 0, TAU); c.fill(); }
    }
    // מסלול: עלי לוטוס על מים
    const water = c.createLinearGradient(BX, BY, BX + BS, BY + BS);
    water.addColorStop(0, '#7fd6f0'); water.addColorStop(1, '#4fb2db');
    for (let q = 0; q < TRACK; q++) {
      const p = cellXY(PATH[q]);
      c.fillStyle = water; c.fillRect(p.x - CELL / 2, p.y - CELL / 2, CELL, CELL);
    }
    for (let col = 0; col < 4; col++) for (const h of HOMECOL[col]) { const p = cellXY(h); c.fillStyle = FAM[col].body; c.fillRect(p.x - CELL / 2, p.y - CELL / 2, CELL, CELL); }
    // גלים
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5;
    for (let q = 0; q < TRACK; q++) {
      const p = cellXY(PATH[q]), ph = t * 2 + q;
      c.beginPath(); c.moveTo(p.x - 10, p.y + 10 + Math.sin(ph) * 1.5); c.quadraticCurveTo(p.x - 5, p.y + 7, p.x, p.y + 10 + Math.sin(ph) * 1.5); c.stroke();
    }
    for (let q = 0; q < TRACK; q++) {
      const p = cellXY(PATH[q]);
      c.strokeStyle = 'rgba(20,80,110,.25)'; c.lineWidth = 1; c.strokeRect(p.x - CELL / 2 + 0.5, p.y - CELL / 2 + 0.5, CELL - 1, CELL - 1);
      if (SAFE.has(q)) {
        const st = q % 13 === 0 ? FAM[q / 13] : null;
        // עלה לוטוס = מקום בטוח
        c.fillStyle = st ? st.body : '#2f9e55';
        c.beginPath(); c.moveTo(p.x, p.y); c.arc(p.x, p.y, CELL * 0.4, 0.5, TAU - 0.1); c.closePath(); c.fill();
        c.fillStyle = st ? st.tint : '#ffd6ec'; c.beginPath(); c.arc(p.x, p.y, 5, 0, TAU); c.fill();
      }
    }
    for (let col = 0; col < 4; col++) for (const h of HOMECOL[col]) { const p = cellXY(h); c.strokeStyle = 'rgba(0,0,0,.15)'; c.strokeRect(p.x - CELL / 2 + 0.5, p.y - CELL / 2 + 0.5, CELL - 1, CELL - 1); }
    // הבית באמצע: ארבעה משולשים ובית קטן
    const cx = CENTER.x, cy = CENTER.y, h = CELL * 1.5;
    const tri = [[[-h, h], [-h, -h]], [[-h, -h], [h, -h]], [[h, -h], [h, h]], [[h, h], [-h, h]]];
    for (let col = 0; col < 4; col++) {
      const e = HOMECOL[col][4], p = cellXY(e), dx = Math.sign(Math.round(p.x - cx)), dy = Math.sign(Math.round(p.y - cy));
      const pts = dx < 0 ? tri[0] : dy < 0 ? tri[1] : dx > 0 ? tri[2] : tri[3];
      c.fillStyle = FAM[col].body; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + pts[0][0], cy + pts[0][1]); c.lineTo(cx + pts[1][0], cy + pts[1][1]); c.closePath(); c.fill();
    }
    c.fillStyle = '#b5773a'; c.beginPath(); c.moveTo(cx - 18, cy + 4); c.lineTo(cx, cy - 16); c.lineTo(cx + 18, cy + 4); c.closePath(); c.fill();
    c.fillStyle = '#fff4d6'; c.fillRect(cx - 12, cy + 2, 24, 16);
    c.fillStyle = '#7a4a22'; c.fillRect(cx - 4, cy + 8, 8, 10);
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'ברווזונים הביתה', help: ['כל משפחה צריכה להביא 4 ברווזונים מהקן אל הבית שבאמצע הבריכה', 'מטילים קובייה (רווח או הכפתור) ובוחרים ברווזון. רק 6 מוציא ברווזון מהקן', '6 נותן עוד תור! גם שליחת יריב לקן נותנת עוד תור', 'נוחתים על ברווזון בודד של משפחה אחרת? בום — הוא חוזר לקן. על עלה לוטוס אי אפשר לפגוע', 'שני ברווזונים מאותה משפחה הם חומה. לבית נכנסים במספר המדויק', 'מקלדת: ← → לבחירת ברווזון, רווח/Enter לאישור'], helpTouch: ['כל משפחה צריכה להביא 4 ברווזונים מהקן אל הבית שבאמצע הבריכה', 'לוחצים "הטל" ואז נוגעים בברווזון שמהבהב. רק 6 מוציא ברווזון מהקן', '6 נותן עוד תור! גם שליחת יריב לקן נותנת עוד תור', 'נוחתים על ברווזון בודד של משפחה אחרת? בום — הוא חוזר לקן. על עלה לוטוס אי אפשר לפגוע', 'שני ברווזונים מאותה משפחה הם חומה. לבית נכנסים במספר המדויק'], you: 'אתה', roll: '🎲 הטל', yourTurn: 'התור שלך — הטל!', pick: 'בחר ברווזון', pTurn: 'התור של {name}', noMove: 'אין מהלך — התור עובר', six: 'שש! עוד תור', again: 'עוד תור!', bonk: 'בום! חזרה לקן', home: 'הביתה!', mode_cpu1: 'נגד מחשב', mode_cpu3: 'נגד 3 מחשבים', mode_2p: '2 חברים', mode_4p: '4 חברים', yellow: 'הצהובים', blue: 'הכחולים', red: 'האדומים', green: 'הירוקים', cpuWins: '{name} ניצחו', place: 'הגעת למקום {n}', homeCnt: 'בבית', winText: 'כל 4 הברווזונים בבית!' },
    en: { title: 'Duckling Dash', help: ['Each family must bring its 4 ducklings from the nest to the house in the middle of the pond', 'Roll the die (Space or the button) and pick a duckling. Only a 6 lets a duckling leave the nest', 'A 6 gives another turn! Sending a rival back to its nest does too', 'Land on a single duckling of another family? Bonk — back to its nest. Lily pads are safe', 'Two ducklings of the same family make a wall. You need the exact number to get home', 'Keyboard: ← → to choose a duckling, Space/Enter to confirm'], helpTouch: ['Each family must bring its 4 ducklings from the nest to the house in the middle of the pond', 'Tap "Roll", then tap a blinking duckling. Only a 6 lets a duckling leave the nest', 'A 6 gives another turn! Sending a rival back to its nest does too', 'Land on a single duckling of another family? Bonk — back to its nest. Lily pads are safe', 'Two ducklings of the same family make a wall. You need the exact number to get home'], you: 'You', roll: '🎲 Roll', yourTurn: 'Your turn — roll!', pick: 'Pick a duckling', pTurn: "{name}'s turn", noMove: 'No move — turn passes', six: 'A six! Roll again', again: 'Another turn!', bonk: 'Bonk! Back to the nest', home: 'Home!', mode_cpu1: 'Vs computer', mode_cpu3: 'Vs 3 computers', mode_2p: '2 friends', mode_4p: '4 friends', yellow: 'Yellows', blue: 'Blues', red: 'Reds', green: 'Greens', cpuWins: '{name} win', place: 'You finished #{n}', homeCnt: 'Home', winText: 'All 4 ducklings are home!' },
    ar: { title: 'البطات إلى البيت', help: ['على كل عائلة أن تُوصل بطاتها الأربع من العش إلى البيت في وسط البركة', 'ارمِ النرد (المسافة أو الزر) واختر بطة. الرقم 6 فقط يُخرج بطة من العش', 'الرقم 6 يمنحك دوراً آخر! وكذلك إرجاع منافس إلى عشه', 'نزلت على بطة وحيدة من عائلة أخرى؟ بوم — تعود إلى عشها. أوراق اللوتس آمنة', 'بطتان من العائلة نفسها تصنعان جداراً. تدخل البيت بالرقم المضبوط فقط', 'لوحة المفاتيح: ← → لاختيار بطة، المسافة/Enter للتأكيد'], helpTouch: ['على كل عائلة أن تُوصل بطاتها الأربع من العش إلى البيت في وسط البركة', 'المس "ارمِ" ثم المس بطة تومض. الرقم 6 فقط يُخرج بطة من العش', 'الرقم 6 يمنحك دوراً آخر! وكذلك إرجاع منافس إلى عشه', 'نزلت على بطة وحيدة من عائلة أخرى؟ بوم — تعود إلى عشها. أوراق اللوتس آمنة', 'بطتان من العائلة نفسها تصنعان جداراً. تدخل البيت بالرقم المضبوط فقط'], you: 'أنت', roll: '🎲 ارمِ', yourTurn: 'دورك — ارمِ!', pick: 'اختر بطة', pTurn: 'دور {name}', noMove: 'لا توجد حركة — ينتقل الدور', six: 'ستة! دور آخر', again: 'دور آخر!', bonk: 'بوم! عودي إلى العش', home: 'إلى البيت!', mode_cpu1: 'ضد الكمبيوتر', mode_cpu3: 'ضد 3 أجهزة', mode_2p: 'صديقان', mode_4p: '4 أصدقاء', yellow: 'الصفراء', blue: 'الزرقاء', red: 'الحمراء', green: 'الخضراء', cpuWins: 'فازت {name}', place: 'وصلت في المركز {n}', homeCnt: 'في البيت', winText: 'البطات الأربع في البيت!' },
    es: { title: 'Patitos a Casa', help: ['Cada familia debe llevar sus 4 patitos del nido a la casita del centro del estanque', 'Tira el dado (Espacio o el botón) y elige un patito. Solo un 6 saca un patito del nido', '¡Un 6 da otro turno! Mandar a un rival al nido también', '¿Caes sobre un patito solo de otra familia? ¡Bonk! Vuelve a su nido. Los nenúfares son seguros', 'Dos patitos de la misma familia forman un muro. Para entrar en casa hace falta el número exacto', 'Teclado: ← → para elegir patito, Espacio/Enter para confirmar'], helpTouch: ['Cada familia debe llevar sus 4 patitos del nido a la casita del centro del estanque', 'Toca "Tirar" y luego un patito que parpadee. Solo un 6 saca un patito del nido', '¡Un 6 da otro turno! Mandar a un rival al nido también', '¿Caes sobre un patito solo de otra familia? ¡Bonk! Vuelve a su nido. Los nenúfares son seguros', 'Dos patitos de la misma familia forman un muro. Para entrar en casa hace falta el número exacto'], you: 'Tú', roll: '🎲 Tirar', yourTurn: 'Tu turno: ¡tira!', pick: 'Elige un patito', pTurn: 'Turno de {name}', noMove: 'No hay jugada: pasa el turno', six: '¡Un seis! Tira otra vez', again: '¡Otro turno!', bonk: '¡Bonk! Al nido', home: '¡A casa!', mode_cpu1: 'Contra la compu', mode_cpu3: 'Contra 3 compus', mode_2p: '2 amigos', mode_4p: '4 amigos', yellow: 'Amarillos', blue: 'Azules', red: 'Rojos', green: 'Verdes', cpuWins: 'Ganan los {name}', place: 'Terminaste en el puesto {n}', homeCnt: 'En casa', winText: '¡Los 4 patitos están en casa!' },
    fr: { title: 'Canetons à la Maison', help: ['Chaque famille doit ramener ses 4 canetons du nid jusqu’à la maison au milieu de la mare', 'Lance le dé (Espace ou le bouton) et choisis un caneton. Seul un 6 fait sortir un caneton du nid', 'Un 6 donne un autre tour ! Renvoyer un rival au nid aussi', 'Tu tombes sur un caneton seul d’une autre famille ? Bonk — retour au nid. Les nénuphars sont sûrs', 'Deux canetons de la même famille forment un mur. Il faut le nombre exact pour rentrer', 'Clavier : ← → pour choisir, Espace/Entrée pour valider'], helpTouch: ['Chaque famille doit ramener ses 4 canetons du nid jusqu’à la maison au milieu de la mare', 'Touche « Lancer », puis un caneton qui clignote. Seul un 6 fait sortir un caneton du nid', 'Un 6 donne un autre tour ! Renvoyer un rival au nid aussi', 'Tu tombes sur un caneton seul d’une autre famille ? Bonk — retour au nid. Les nénuphars sont sûrs', 'Deux canetons de la même famille forment un mur. Il faut le nombre exact pour rentrer'], you: 'Toi', roll: '🎲 Lancer', yourTurn: 'À toi — lance !', pick: 'Choisis un caneton', pTurn: 'Au tour des {name}', noMove: 'Aucun coup — le tour passe', six: 'Un six ! Relance', again: 'Encore un tour !', bonk: 'Bonk ! Retour au nid', home: 'À la maison !', mode_cpu1: "Contre l'ordi", mode_cpu3: 'Contre 3 ordis', mode_2p: '2 amis', mode_4p: '4 amis', yellow: 'Jaunes', blue: 'Bleus', red: 'Rouges', green: 'Verts', cpuWins: 'Les {name} gagnent', place: 'Tu finis {n}e', homeCnt: 'Maison', winText: 'Les 4 canetons sont rentrés !' },
    pt: { title: 'Patinhos para Casa', help: ['Cada família precisa levar seus 4 patinhos do ninho até a casinha no meio do lago', 'Role o dado (Espaço ou o botão) e escolha um patinho. Só um 6 tira um patinho do ninho', 'Um 6 dá outra vez! Mandar um rival de volta ao ninho também', 'Caiu sobre um patinho sozinho de outra família? Bonk — volta ao ninho. As vitórias-régias são seguras', 'Dois patinhos da mesma família formam um muro. Para entrar em casa é preciso o número exato', 'Teclado: ← → para escolher, Espaço/Enter para confirmar'], helpTouch: ['Cada família precisa levar seus 4 patinhos do ninho até a casinha no meio do lago', 'Toque em "Rolar" e depois num patinho que pisca. Só um 6 tira um patinho do ninho', 'Um 6 dá outra vez! Mandar um rival de volta ao ninho também', 'Caiu sobre um patinho sozinho de outra família? Bonk — volta ao ninho. As vitórias-régias são seguras', 'Dois patinhos da mesma família formam um muro. Para entrar em casa é preciso o número exato'], you: 'Você', roll: '🎲 Rolar', yourTurn: 'Sua vez — role!', pick: 'Escolha um patinho', pTurn: 'Vez dos {name}', noMove: 'Sem jogada — a vez passa', six: 'Seis! Role de novo', again: 'Mais uma vez!', bonk: 'Bonk! De volta ao ninho', home: 'Em casa!', mode_cpu1: 'Contra o computador', mode_cpu3: 'Contra 3 computadores', mode_2p: '2 amigos', mode_4p: '4 amigos', yellow: 'Amarelos', blue: 'Azuis', red: 'Vermelhos', green: 'Verdes', cpuWins: 'Os {name} venceram', place: 'Você terminou em {n}º', homeCnt: 'Em casa', winText: 'Os 4 patinhos estão em casa!' },
    ru: { title: 'Утята, домой!', help: ['Каждая семья должна привести 4 утят из гнезда в домик посреди пруда', 'Брось кубик (Пробел или кнопка) и выбери утёнка. Из гнезда выходят только на 6', 'Шестёрка даёт ещё ход! Отправить соперника в гнездо — тоже', 'Встал на одинокого утёнка другой семьи? Бум — он плывёт обратно в гнездо. Кувшинки безопасны', 'Два утёнка одной семьи — стена. Домой заходят только точным числом', 'Клавиатура: ← → — выбор утёнка, Пробел/Enter — ход'], helpTouch: ['Каждая семья должна привести 4 утят из гнезда в домик посреди пруда', 'Нажми «Бросок», потом мигающего утёнка. Из гнезда выходят только на 6', 'Шестёрка даёт ещё ход! Отправить соперника в гнездо — тоже', 'Встал на одинокого утёнка другой семьи? Бум — он плывёт обратно в гнездо. Кувшинки безопасны', 'Два утёнка одной семьи — стена. Домой заходят только точным числом'], you: 'Ты', roll: '🎲 Бросок', yourTurn: 'Твой ход — бросай!', pick: 'Выбери утёнка', pTurn: 'Ходят {name}', noMove: 'Ходов нет — ход переходит', six: 'Шестёрка! Ещё бросок', again: 'Ещё ход!', bonk: 'Бум! Обратно в гнездо', home: 'Дома!', mode_cpu1: 'Против компьютера', mode_cpu3: 'Против 3 компьютеров', mode_2p: '2 друга', mode_4p: '4 друга', yellow: 'Жёлтые', blue: 'Синие', red: 'Красные', green: 'Зелёные', cpuWins: 'Победили {name}', place: 'Ты пришёл {n}-м', homeCnt: 'Дома', winText: 'Все 4 утёнка дома!' },
    de: { title: 'Entchen nach Hause', help: ['Jede Familie muss ihre 4 Entchen vom Nest ins Häuschen in der Teichmitte bringen', 'Würfle (Leertaste oder Knopf) und wähle ein Entchen. Nur eine 6 holt ein Entchen aus dem Nest', 'Eine 6 gibt einen Extrazug! Einen Gegner ins Nest zu schicken auch', 'Landest du auf einem einzelnen Entchen einer anderen Familie? Bonk — zurück ins Nest. Seerosenblätter sind sicher', 'Zwei Entchen derselben Familie bilden eine Mauer. Ins Haus geht es nur mit der genauen Zahl', 'Tastatur: ← → zum Wählen, Leertaste/Enter zum Ziehen'], helpTouch: ['Jede Familie muss ihre 4 Entchen vom Nest ins Häuschen in der Teichmitte bringen', 'Tippe auf „Würfeln“, dann auf ein blinkendes Entchen. Nur eine 6 holt ein Entchen aus dem Nest', 'Eine 6 gibt einen Extrazug! Einen Gegner ins Nest zu schicken auch', 'Landest du auf einem einzelnen Entchen einer anderen Familie? Bonk — zurück ins Nest. Seerosenblätter sind sicher', 'Zwei Entchen derselben Familie bilden eine Mauer. Ins Haus geht es nur mit der genauen Zahl'], you: 'Du', roll: '🎲 Würfeln', yourTurn: 'Du bist dran — würfle!', pick: 'Wähle ein Entchen', pTurn: 'Die {name} sind dran', noMove: 'Kein Zug — weiter geht’s', six: 'Eine Sechs! Nochmal', again: 'Noch ein Zug!', bonk: 'Bonk! Zurück ins Nest', home: 'Zu Hause!', mode_cpu1: 'Gegen Computer', mode_cpu3: 'Gegen 3 Computer', mode_2p: '2 Freunde', mode_4p: '4 Freunde', yellow: 'Gelben', blue: 'Blauen', red: 'Roten', green: 'Grünen', cpuWins: 'Die {name} gewinnen', place: 'Du bist {n}. geworden', homeCnt: 'Daheim', winText: 'Alle 4 Entchen sind daheim!' },
  };

  // ---------- מהלך המשחק ----------
  const MODES = [{ id: 'cpu1', label: 'mode_cpu1' }, { id: 'cpu3', label: 'mode_cpu3' }, { id: '2p', label: 'mode_2p' }, { id: '4p', label: 'mode_4p' }];
  const seatsOf = mode => (mode === 'cpu1' || mode === '2p' ? [0, 2] : [0, 1, 2, 3]);
  const isCpu = (g, c) => (g.mode === 'cpu1' || g.mode === 'cpu3') && c !== 0;
  const famName = (g, c) => g.t(FAM[c].name);
  const nameOf = (g, c) => (isCpu(g, c) || g.mode === '2p' || g.mode === '4p' ? famName(g, c) : g.t('you'));
  const rollDie = () => 1 + Math.floor(Math.random() * 6);

  function hud(g) {
    const S = g.s, s = S.s;
    const items = s.players.map(c => [nameOf(g, c), s.pos[c].filter(p => p === FIN).length + '/4', FAM[c].body]);
    if (g.mode === 'cpu1' || g.mode === 'cpu3') items.push([g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]);
    g.hud(items);
  }
  function startTurn(g, c) {
    const S = g.s;
    S.turn = c; S.phase = 'roll'; S.die = 0; S.moves = []; S.cpuT = 0; S.kSel = 0; S.endAt = 0; S.plan = null;
  }
  function roll(g) {
    const S = g.s;
    if (S.phase !== 'roll') return;
    S.die = rollDie(); S.phase = 'rolling'; S.rollT = S.t + 0.5;
    g.sfx('whoosh');
  }
  function afterRoll(g) {
    const S = g.s, c = S.turn;
    S.moves = legalMoves(S.s, c, S.die);
    S.phase = 'choose';
    g.sfx('place', { p: 1.3 });
    if (S.die === 6) { S.sixes = (S.sixes || 0) + 1; if (!g.demo) g.float(DIE.x, DIE.y - 60, g.t('six'), { color: '#ffe08a', size: 22 }); }
    if (!S.moves.length) {
      if (!g.demo && S.die !== 6) g.msg(g.t('noMove'), 900, '#ffe08a');
      S.endAt = S.t + 0.9;
      S.extra = S.die === 6;
      return;
    }
    // ברווזון יחיד שיכול לזוז (או כולם באותו מקום): זז לבד
    if (!isCpu(g, c) && S.moves.length === 1) S.auto = S.t + 0.45;
  }
  function doMove(g, m) {
    const S = g.s, s = S.s, c = S.turn;
    const tmp = cloneSt(s), path = [tokXY(tmp, c, m.i)];
    for (let p = m.from < 0 ? 0 : m.from + 1; p <= m.to; p++) { tmp.pos[c][m.i] = p; path.push(tokXY(tmp, c, m.i)); }
    const bonked = apply(s, c, m);
    S.phase = 'anim';
    S.anim = { c, i: m.i, path, t0: S.t, hop: 0.13, bonked, m, lastHop: -1 };
    S.moves = [];
  }
  function landed(g) {
    const S = g.s, a = S.anim, s = S.s, c = a.c;
    S.anim = null;
    const q = tokXY(s, c, a.i);
    let extra = S.die === 6;
    if (a.bonked.length) {
      extra = true;
      for (const [oc, oi] of a.bonked) S.flies.push({ c: oc, i: oi, from: q, to: tokXY(s, oc, oi), t0: S.t, dur: 0.6 });
      g.burst(q.x, q.y, { n: 26, color: ['#ffffff', '#bfefff', '#7fd6f0'], speed: 4, life: 34, size: 5 });
      g.float(q.x, q.y - 30, g.t('bonk'), { color: '#fff', size: 22 });
      g.sfx('splash'); g.sfx('bounce'); g.shake(5);
    } else if (a.m.to === FIN) {
      extra = true;
      g.burst(q.x, q.y, { n: 22, color: [FAM[c].body, '#fff7b0', '#ffffff'], speed: 3.5, life: 36, size: 5 });
      g.float(q.x, q.y - 30, g.t('home'), { color: '#fff7b0', size: 22 });
      g.sfx('coin');
    } else if (a.m.from < 0) { g.sfx('pop'); g.burst(q.x, q.y, { n: 10, color: [FAM[c].body, '#fff'], speed: 2.5, life: 24, size: 4 }); }
    if (done(s, c)) { S.finished.push(c); if (finishCheck(g)) return; }
    S.extra = extra && !done(s, c);
    if (S.sixes >= 3) S.extra = false;   // שלוש שישיות ברצף: מספיק להפעם
    S.endAt = S.t + (isCpu(g, c) ? 0.35 : 0.25);
  }
  function nextPlayer(g) {
    const S = g.s, s = S.s;
    if (S.extra && !done(s, S.turn)) { if (!g.demo) g.msg(g.t('again'), 700, FAM[S.turn].tint); S.extra = false; startTurn(g, S.turn); return; }
    S.sixes = 0; S.extra = false;
    const order = s.players;
    let k = order.indexOf(S.turn);
    for (let n = 0; n < order.length; n++) { k = (k + 1) % order.length; if (!done(s, order[k])) break; }
    startTurn(g, order[k]);
  }
  function finishCheck(g) {
    const S = g.s, c = S.finished[S.finished.length - 1];
    if (g.demo) { S.over = true; return true; }
    S.over = true; S.phase = 'over';
    for (let i = 0; i < 40; i++) g.after(i * 0.03, () => g.burst(40 + Math.random() * 540, 40 + Math.random() * 300, { n: 6, color: ['#ffd23f', '#4cb3ff', '#ff6b6b', '#4fd18b', '#ffffff'], speed: 3, life: 50, size: 5 }));
    if (g.mode === '2p' || g.mode === '4p') { S.wins[c] = (S.wins[c] || 0) + 1; g.end({ winner: famName(g, c), score: null, text: g.t('winText') }); }
    else if (c === 0) g.end({ result: 'win', score: null, text: g.t('winText') });
    else g.end({ result: 'lose', score: null, title: g.t('cpuWins', { name: famName(g, c) }) });
    return true;
  }

  // ----- קלט -----
  const canAct = g => { const S = g.s; return g.state === 'play' && !S.over && !isCpu(g, S.turn) && !S.anim && !S.endAt; };
  function chooseTok(g, i) {
    const S = g.s;
    if (!canAct(g) || S.phase !== 'choose') return;
    const m = S.moves.find(x => x.i === i) || S.moves.find(x => x.from === S.s.pos[S.turn][i]);
    if (m) { S.auto = 0; doMove(g, m); }
    else { g.sfx('error'); S.nudge = { c: S.turn, i, t: 0 }; }
  }
  function tokAt(g, x, y) {
    const S = g.s, s = S.s, c = S.turn;
    let best = -1, bd = 26;
    for (let i = 0; i < N_TOK; i++) { const q = spread(s, c, i, tokXY(s, c, i)), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = i; } }
    if (best < 0 && S.moves.length) {
      // נגיעה במשבצת היעד גם עובדת
      for (const m of S.moves) { const tmp = cloneSt(s); tmp.pos[c][m.i] = m.to; const q = tokXY(tmp, c, m.i); if (Math.hypot(q.x - x, q.y - y) < CELL * 0.6) return m.i; }
    }
    return best;
  }

  function stepCpu(g) {
    const S = g.s, c = S.turn;
    if (!isCpu(g, c) || S.over || S.anim || S.endAt) return;
    if (!S.minds[c]) S.minds[c] = newMind(g.diff);
    const mind = S.minds[c];
    if (S.phase === 'roll') {
      if (!S.cpuT) S.cpuT = S.t + (mind.H ? mind.H.reaction(false) + 0.25 : 0.5);
      else if (S.t >= S.cpuT) { S.cpuT = 0; roll(g); }
    } else if (S.phase === 'choose' && S.moves.length) {
      if (!S.plan) { const pk = cpuPick(S.s, c, S.die, mind); S.plan = { m: pk.m, at: S.t + Math.max(0.35, pk.wait) }; }
      else if (S.t >= S.plan.at) { const m = S.moves.find(x => x.i === S.plan.m.i) || S.moves[0]; S.plan = null; doMove(g, m); }
    }
  }

  // ---------- ציור ----------
  function drawTokens(g, c, S) {
    const s = S.s, t = S.t, a = S.anim;
    const can = new Set(canAct(g) && S.phase === 'choose' ? S.moves.map(m => m.i) : []);
    const kTok = canAct(g) && S.phase === 'choose' && S.moves.length ? S.moves[S.kSel % S.moves.length].i : -1;
    const list = [];
    for (const col of s.players) for (let i = 0; i < N_TOK; i++) {
      if (a && a.c === col && a.i === i) continue;
      if (S.flies.some(f => f.c === col && f.i === i)) continue;
      const q = spread(s, col, i, tokXY(s, col, i));
      list.push({ col, i, x: q.x, y: q.y });
    }
    list.sort((p, q) => p.y - q.y);
    for (const k of list) {
      let x = k.x, y = k.y;
      const mine = k.col === S.turn && can.has(k.i);
      if (S.nudge && S.nudge.c === k.col && S.nudge.i === k.i) x += Math.sin(S.nudge.t * 1.4) * 5 * (1 - S.nudge.t / 18);
      if (mine) {
        y -= 3 + Math.abs(Math.sin(t * 6 + k.i)) * 4;
        c.strokeStyle = k.i === kTok && S.kbd ? '#ffffff' : 'rgba(255,247,176,.9)'; c.lineWidth = 3;
        c.beginPath(); c.arc(k.x, k.y + 2, 18 + Math.sin(t * 6) * 2, 0, TAU); c.stroke();
      }
      drawDuck(c, x, y + Math.sin(t * 2 + k.i + k.col) * 1.2, k.col, { r: s.pos[k.col][k.i] === FIN ? 9 : 13, flip: k.col === 2 || k.col === 1 });
    }
    if (a) {
      const e = (S.t - a.t0) / a.hop, n = Math.min(a.path.length - 2, Math.floor(e)), f = Math.min(1, e - n);
      const p0 = a.path[Math.max(0, n)], p1 = a.path[Math.min(a.path.length - 1, n + 1)];
      const x = p0.x + (p1.x - p0.x) * f, y = p0.y + (p1.y - p0.y) * f - Math.sin(f * Math.PI) * 12;
      drawDuck(c, x, y, a.c, { r: 14, glow: true, flip: p1.x < p0.x });
    }
    for (const fl of S.flies) {
      const e = Math.min(1, (S.t - fl.t0) / fl.dur), k = GK.U.ease.inOut(e);
      drawDuck(c, fl.from.x + (fl.to.x - fl.from.x) * k, fl.from.y + (fl.to.y - fl.from.y) * k - Math.sin(e * Math.PI) * 90, fl.c, { r: 13 + Math.sin(e * Math.PI) * 4 });
    }
  }
  function drawPanel(g, c, S) {
    const s = S.s, x0 = PANEL.x, w = PANEL.w;
    c.fillStyle = 'rgba(0,0,0,.25)'; GK.U.rr(c, x0, 15, w, 570, 18); c.fill();
    s.players.forEach((col, n) => {
      const y = 50 + n * 64, on = col === S.turn && !S.over;
      GK.U.rr(c, x0 + 8, y - 26, w - 16, 54, 14);
      c.fillStyle = on ? FAM[col].body : 'rgba(255,255,255,.07)'; c.fill();
      drawDuck(c, x0 + 34, y + 2, col, { r: 14 });
      g.text(c, nameOf(g, col), x0 + 108, y - 8, { size: 16, color: on ? '#1b1b2a' : '#fff', maxW: 110 });
      const home = s.pos[col].filter(p => p === FIN).length;
      for (let i = 0; i < 4; i++) { c.fillStyle = i < home ? (on ? '#1b1b2a' : FAM[col].body) : on ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(x0 + 78 + i * 20, y + 13, 6, 0, TAU); c.fill(); }
    });
    // קובייה
    const col = S.turn, tint = FAM[col] ? FAM[col].tint : '#eee';
    if (S.phase === 'rolling') drawDie(c, DIE.x + Math.sin(S.t * 40) * 5, DIE.y - Math.abs(Math.sin(S.t * 18)) * 16, DIE.s, 1 + Math.floor((S.t * 20) % 6), { rot: (S.rollT - S.t) * 10, tint });
    else if (S.die) drawDie(c, DIE.x, DIE.y, DIE.s, S.die, { tint });
    else { c.strokeStyle = 'rgba(255,255,255,.25)'; c.setLineDash([6, 6]); c.lineWidth = 2; GK.U.rr(c, DIE.x - DIE.s / 2, DIE.y - DIE.s / 2, DIE.s, DIE.s, 14); c.stroke(); c.setLineDash([]); }
    if (S.phase === 'roll' && canAct(g)) {
      const b = BTN, pulse = 1 + 0.04 * Math.sin(S.t * 5);
      c.save(); c.translate(b.x, b.y); c.scale(pulse, pulse);
      c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 12; c.shadowOffsetY = 4;
      GK.U.rr(c, -b.w / 2, -b.h / 2, b.w, b.h, 16);
      c.fillStyle = FAM[S.turn].body; c.fill(); c.restore();
      g.text(c, g.t('roll'), b.x, b.y + 1, { size: 24, color: '#1b1b2a' });
    }
    // שורת מצב
    if (!S.over && FAM[S.turn]) {
      const key = isCpu(g, S.turn) ? 'pTurn' : S.phase === 'choose' && S.moves.length > 1 ? 'pick' : g.mode === 'cpu1' || g.mode === 'cpu3' ? 'yourTurn' : 'pTurn';
      g.text(c, g.t(key, { name: nameOf(g, S.turn) }), x0 + w / 2, 560, { size: 16, color: FAM[S.turn].tint, maxW: w - 16 });
    }
  }

  GK.register('ludo-race', {
    w: 800, h: 600, bg: '#173a2a', accent: '#ffd23f',
    modes: MODES,
    diffs: true, diffDefault: 0, diffModes: ['cpu1', 'cpu3'],
    text: TEXT,

    setup(g) { g.s = { wins: {} }; },

    init(g) {
      const wins = g.s && g.s.wins ? g.s.wins : {};
      const players = seatsOf(g.mode || 'cpu1');
      const S = g.s = { wins, s: newState(players), t: 0, turn: 0, phase: 'roll', die: 0, moves: [], anim: null, flies: [], minds: {}, finished: [], over: false, endAt: 0, extra: false, sixes: 0, kSel: 0, kbd: false, auto: 0 };
      if (g.demo) {
        const s = S.s;
        s.pos[0] = [-1, 5, 20, FIN]; s.pos[2] = [-1, -1, 30, 3];
        if (players.length > 2) { s.pos[1] = [-1, 12, -1, -1]; s.pos[3] = [44, -1, -1, 52]; }
        S.die = 6; S.phase = 'show';
        return;
      }
      startTurn(g, players[0]);
      hud(g);
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      if (S.nudge && ++S.nudge.t > 18) S.nudge = null;
      S.flies = S.flies.filter(f => S.t - f.t0 < f.dur);
      if (S.phase === 'rolling' && S.t >= S.rollT) afterRoll(g);
      if (S.anim) {
        const a = S.anim, e = (S.t - a.t0) / a.hop, n = Math.floor(e);
        if (n !== a.lastHop && n < a.path.length - 1) { a.lastHop = n; g.sfx('tick', { p: 1 + n * 0.04 }); }
        if (e >= a.path.length - 1) landed(g);
      }
      if (S.endAt && !S.anim && !S.flies.length && S.t >= S.endAt) { S.endAt = 0; if (!S.over) nextPlayer(g); }
      if (S.auto && S.t >= S.auto && S.phase === 'choose' && S.moves.length === 1 && canAct(g)) { S.auto = 0; doMove(g, S.moves[0]); }
      if (!S.over) stepCpu(g);
      if (canAct(g)) {
        if (S.phase === 'roll' && (g.hit('Space') || g.hit('Enter') || g.hit('ArrowUp'))) roll(g);
        else if (S.phase === 'choose' && S.moves.length) {
          const d = (g.hit('ArrowRight') || g.hit('ArrowDown') ? 1 : 0) - (g.hit('ArrowLeft') || g.hit('ArrowUp') ? 1 : 0);
          if (d) { S.kbd = true; S.auto = 0; S.kSel = (S.kSel + d + S.moves.length) % S.moves.length; g.sfx('tick'); }
          if (g.hit('Space') || g.hit('Enter')) { S.auto = 0; doMove(g, S.moves[S.kSel % S.moves.length]); }
        }
      }
      hud(g);
    },

    bot(g) {
      const S = g.s;
      if (!canAct(g)) return;
      S.botT = (S.botT || 0) + 1;
      if (S.botT < 15) return;
      S.botT = 0;
      if (S.phase === 'roll') roll(g);
      else if (S.phase === 'choose' && S.moves.length) {
        const pk = cpuPick(S.s, S.turn, S.die, { L: LEVELS[1], H: null });
        chooseTok(g, pk.m.i);
      }
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || type !== 'down' || !canAct(g)) return;
      S.kbd = false;
      if (S.phase === 'roll') {
        if (p.x >= PANEL.x || Math.hypot(p.x - DIE.x, p.y - DIE.y) < 60) { roll(g); return; }
        // נגיעה בלוח במקום הכפתור: גם מטילה (ילדים)
        roll(g); return;
      }
      if (S.phase === 'choose') { const i = tokAt(g, p.x, p.y); if (i >= 0) chooseTok(g, i); }
    },

    draw(g, ctx) {
      const S = g.s;
      drawBoard(g, ctx, S.s, S.t);
      drawTokens(g, ctx, S);
      drawPanel(g, ctx, S);
    },

    cover(ctx, w, h, k) {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#2f7a3c'); bg.addColorStop(1, '#123a22');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      const s = newState([0, 1, 2, 3]);
      s.pos[0] = [-1, 9, 24, 52]; s.pos[1] = [-1, -1, 3, 30]; s.pos[2] = [-1, 15, 40, -1]; s.pos[3] = [-1, -1, 6, FIN];
      ctx.save();
      ctx.translate(w / 2 - 200, h / 2); ctx.rotate(-0.12); ctx.scale(0.9, 0.9); ctx.translate(-(BX + BS / 2), -(BY + BS / 2));
      drawBoard(k, ctx, s, 0.4);
      for (const col of [0, 1, 2, 3]) for (let i = 0; i < 4; i++) { const q = spread(s, col, i, tokXY(s, col, i)); drawDuck(ctx, q.x, q.y, col, { r: s.pos[col][i] === FIN ? 9 : 13, flip: col === 1 || col === 2 }); }
      ctx.restore();
      // ברווזון גדול קופץ וקובייה
      drawDuck(ctx, w * 0.78, h * 0.6, 0, { r: 70, glow: true });
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.7 - i * 0.2; ctx.beginPath(); ctx.ellipse(w * 0.78, h * 0.7, 90 + i * 34, 22 + i * 9, 0, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1;
      drawDie(ctx, w * 0.86, h * 0.25, 90, 6, { rot: 0.3 });
      for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 40 + (i * 23) % 90; ctx.fillStyle = ['#ffffff', '#bfefff', '#ffd23f'][i % 3]; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(w * 0.8 + Math.cos(a) * r, h * 0.4 + Math.sin(a) * r * 0.6, 3 + (i % 3) * 2, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    },

    dev: { newState, legalMoves, apply, done, cpuPick, newMind, LEVELS, W_MID, progress, FIN, threatsAt, sqOf },
  });
})();
