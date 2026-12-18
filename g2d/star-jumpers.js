// ============================================================
//  קופצי הכוכב — משחק 2D של URotation (המנוע: g2d/kit.js)
//  משחק הקפיצות על לוח הכוכב (המנגנון של "הלמה"/"דמקה סינית", נחלת הכלל) עם דמויות משלנו:
//  כל שחקן מעביר את 10 הקופצים שלו מהקודקוד שלו לקודקוד שמולו. צעד אחד, או קפיצות מעל כל קופץ — גם כמה ברצף.
//  נגד מחשב אחד, נגד שני מחשבים, או 2-3 חברים על אותו מכשיר.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2, ROOT3 = Math.sqrt(3);
  // ---------- הלוח: 121 חורים בצורת כוכב (קואורדינטות משושה q, r; s = -q-r) ----------
  const PTS = [], IDX = new Map();
  for (let r = -8; r <= 8; r++) for (let q = -8; q <= 8; q++) {
    const s = -q - r;
    const A = q >= -4 && r >= -4 && s >= -4, B = q <= 4 && r <= 4 && s <= 4;
    if (A || B) { IDX.set(q + ',' + r, PTS.length); PTS.push({ q, r, s }); }
  }
  const NP = PTS.length;
  const at = (q, r) => { const i = IDX.get(q + ',' + r); return i == null ? -1 : i; };
  const HD = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  const NB = PTS.map(p => HD.map(([dq, dr]) => at(p.q + dq, p.r + dr)));
  const JB = PTS.map(p => HD.map(([dq, dr]) => at(p.q + 2 * dq, p.r + 2 * dr)));
  const coord = (p, k) => (k === 'q' ? p.q : k === 'r' ? p.r : p.s);
  const hexDist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.s - b.s)) / 2;
  // מושב: קודקוד הבית (k, sign) והמטרה מולו. apex = החור הכי רחוק במטרה
  function seat(k, sign, col) {
    const home = [], target = [];
    PTS.forEach((p, i) => { const c = coord(p, k); if (c * sign >= 5) home.push(i); if (c * sign <= -5) target.push(i); });
    const apexC = { q: -4 * -sign, r: -4 * -sign, s: -4 * -sign };
    apexC[k] = 8 * -sign;
    const apex = at(apexC.q, apexC.r);
    const dist = PTS.map(p => hexDist(p, PTS[apex]));
    const inT = new Uint8Array(NP); target.forEach(i => (inT[i] = 1));
    return { k, sign, col, home, target, inT, apex, dist };
  }
  const COLS = [
    { name: 'orange', body: ['#ffd08a', '#ff9a2e', '#b85c00'], ear: '#ff7a1a' },
    { name: 'blue', body: ['#b8e3ff', '#3d9cf0', '#16518c'], ear: '#2b7fd6' },
    { name: 'green', body: ['#c9f7b0', '#4fcf5c', '#1f7a2a'], ear: '#38b046' },
    { name: 'pink', body: ['#ffd1ec', '#ff6fb8', '#a3266a'], ear: '#f0559f' },
  ];
  const SEATS = {
    bottom: seat('r', 1, 0), top: seat('r', -1, 1), upLeft: seat('s', 1, 2), upRight: seat('q', 1, 3),
  };

  // ---------- מצב ומסעים ----------
  // P = { b: Int8Array(121) (0 ריק, אחרת מספר שחקן+1), players: [seat...], turn, round }
  function newPos(seatNames) {
    const b = new Int8Array(NP), players = seatNames.map(n => SEATS[n]);
    players.forEach((s, i) => s.home.forEach(h => (b[h] = i + 1)));
    return { b, players, turn: 0, moves: 0 };
  }
  // כל המסעים של השחקן שבתור: צעד לשכן ריק, או שרשרת קפיצות (כל נחיתה היא מסע). path = רשימת החורים
  function genMoves(P) {
    const b = P.b, me = P.turn + 1, out = [];
    for (let i = 0; i < NP; i++) {
      if (b[i] !== me) continue;
      for (const n of NB[i]) if (n >= 0 && !b[n]) out.push({ from: i, to: n, path: [i, n], hops: 0 });
      // קפיצות (חיפוש לרוחב)
      const par = new Map([[i, -1]]), q = [i], depth = new Map([[i, 0]]);
      b[i] = 0;
      while (q.length) {
        const c = q.shift();
        for (let d = 0; d < 6; d++) {
          const o = NB[c][d], l = JB[c][d];
          if (o < 0 || l < 0 || !b[o] || b[l] || par.has(l)) continue;
          par.set(l, c); depth.set(l, depth.get(c) + 1); q.push(l);
          const path = [l];
          for (let x = c; x !== -1; x = par.get(x)) path.unshift(x);
          out.push({ from: i, to: l, path, hops: depth.get(l) });
        }
      }
      b[i] = me;
    }
    return out;
  }
  function play(P, m) { P.b[m.to] = P.b[m.from]; P.b[m.from] = 0; P.turn = (P.turn + 1) % P.players.length; P.moves++; }
  function undo(P, m) { P.turn = (P.turn + P.players.length - 1) % P.players.length; P.moves--; P.b[m.from] = P.b[m.to]; P.b[m.to] = 0; }
  // ניצח: כל חורי המטרה מלאים, ולפחות אחד מהם שלו (ככה אי אפשר לחסום עם כלי שלא יצא מהבית)
  function hasWon(P, pi) {
    const s = P.players[pi], me = pi + 1;
    let mine = 0;
    for (const t of s.target) { if (!P.b[t]) return false; if (P.b[t] === me) mine++; }
    let all = 0;
    for (let i = 0; i < NP; i++) if (P.b[i] === me) all++;
    return mine > 0 && (mine === all || s.target.every(t => P.b[t]));
  }
  // כמה רחוק השחקן מהסוף (סכום המרחקים לקודקוד המטרה; 20 = הכול בפנים)
  function distSum(P, pi) {
    const s = P.players[pi], me = pi + 1;
    let d = 0;
    for (let i = 0; i < NP; i++) if (P.b[i] === me) d += s.dist[i];
    return d;
  }
  const inTarget = (P, pi) => { let n = 0; for (const t of P.players[pi].target) if (P.b[t] === pi + 1) n++; return n; };

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(מספר המסעים) — יותר אפשרויות = יותר זמן; אף פעם לא מיד.
  // מה הוא רואה: כל קופץ שלו הוא מגלה אחרי זמן אקראי — בממוצע H.glance כפול view של הרמה, ויותר ככל שהוא רחוק מהמקום
  // שבו הוא מסתכל (המסע האחרון שלו והמסע האחרון על הלוח). שרשרת קפיצות ארוכה קשה יותר לראות: כל קפיצה נוספת
  // מוסיפה זמן גילוי של H.glance כפול look. הוא בוחר רק מבין המסעים שגילה עד שסיים לחשוב — ככה מתחיל מפספס
  // "סולמות" ארוכים כמו ילד אמיתי, ולא במסעים אקראיים.
  // רמות (נבדקו מול "ילד" = Human(0.6) עם אסטרטגיה של בינוני, ראה tools/b2b/sj-sim.js): ahead = כמה הוא מתכנן גם את
  // המסע הבא שלו (בונה "סולם"), rear = כמה חשוב לו לא להשאיר קופצים מאחור, noise = עין לא מדויקת (צעד = 1).
  const LEVELS = [
    { view: 0.7, look: 0.9, ahead: 0.2, rear: 0.07, noise: 1.0 },
    { view: 0.6, look: 0.8, ahead: 0.3, rear: 0.08, noise: 0.8 },
    { view: 0.5, look: 0.7, ahead: 0.35, rear: 0.1, noise: 0.6 },
  ];
  const QUICK = { base: 0.2, max: 0.9 };
  function fallbackHuman(skill) {
    const lerp = (a, b, t) => a + (b - a) * t;
    return { skill, glance: lerp(2.2, 0.6, skill), uniform: Math.random, exponential: m => -m * Math.log(Math.max(1e-6, 1 - Math.random())), ponder: n => Math.min(2.8, 0.7 + 0.3 * Math.log2((n || 1) + 1)) };
  }
  function newMind(skill, seed) { return { H: window.HumanBot ? new HumanBot.Human(skill, seed) : fallbackHuman(skill), own: -1, back: null }; }
  function bestGain(P, pi) {
    const s = P.players[pi];
    let best = 0;
    for (const m of genMoves(P)) { const v = s.dist[m.from] - s.dist[m.to]; if (v > best) best = v; }
    return best;
  }
  function cpuThink(P, mind, last, L) {
    const H = mind.H, pi = P.turn, s = P.players[pi], all = genMoves(P);
    const T = all.length > 1 ? H.ponder(all.length) : H.ponder(1, QUICK);
    if (all.length <= 1) return { move: all[0] || null, wait: T };
    const focus = [last, mind.own].filter(x => x >= 0);
    const far = i => Math.max(1, focus.length ? Math.min(...focus.map(f => hexDist(PTS[i], PTS[f]))) / 2 : 2);
    // הקופצים שגילה, ובשבילם — מסעים לפי אורך השרשרת
    const pieceT = new Map();
    for (const m of all) if (!pieceT.has(m.from)) pieceT.set(m.from, H.exponential(H.glance * L.view * far(m.from)));
    const looks = all.map(m => ({ m, t: pieceT.get(m.from) + (m.hops > 1 ? H.exponential(H.glance * L.look * (m.hops - 1)) : 0) }));
    looks.sort((x, y) => x.t - y.t);
    const root = looks.filter((x, i) => i === 0 || x.t <= T).map(x => x.m);
    const nT = inTarget(P, pi);
    let best = root[0], bv = -1e9;
    for (const m of root) {
      let v = s.dist[m.from] - s.dist[m.to];
      if (s.inT[m.from] && !s.inT[m.to]) v -= 3;            // לא יוצאים מהמטרה
      v += L.rear * s.dist[m.from];                          // עדיפות לקופצים שנשארו מאחור
      if (mind.back && m.from === mind.back.to && m.to === mind.back.from) v -= 1.5;   // לא הלוך-חזור
      if (L.ahead && nT < 9) { play(P, m); P.turn = pi; v += L.ahead * bestGain(P, pi); P.turn = (pi + 1) % P.players.length; undo(P, m); }
      v += (H.uniform() - 0.5) * L.noise;
      if (v > bv) { bv = v; best = m; }
    }
    mind.own = best.to; mind.back = best;
    return { move: best, wait: T };
  }

  // ---------- פריסה ----------
  const W = 800, H = 600, SZ = 22.5, BCX = 296, BCY = 300;
  const PX = PTS.map(p => BCX + SZ * ROOT3 * (p.q + p.r / 2)), PY = PTS.map(p => BCY + SZ * 1.5 * p.r);
  const HOLE = SZ * 0.62;
  function ptAt(x, y) {
    let best = -1, bd = SZ * 0.95;
    for (let i = 0; i < NP; i++) { const d = Math.hypot(x - PX[i], y - PY[i]); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  // ---------- ציור ----------
  function drawSky(ctx, w, h, t) {
    const gr = ctx.createRadialGradient(w * 0.37, h / 2, 40, w * 0.37, h / 2, w * 0.8);
    gr.addColorStop(0, '#3a2a6e'); gr.addColorStop(1, '#0e0b26');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    const rnd = GK.U.seeded(77);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * w, y = rnd() * h, s = rnd() * 1.6 + 0.4;
      ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t * 1.3 + i))})`;
      ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
    }
  }
  function starPath(ctx, cx, cy, sz) {
    // שני משולשים גדולים
    const tri = sign => [0, 1, 2].map(i => {
      const p = sign > 0 ? [{ q: 8, r: -4 }, { q: -4, r: 8 }, { q: -4, r: -4 }][i] : [{ q: -8, r: 4 }, { q: 4, r: -8 }, { q: 4, r: 4 }][i];
      return [cx + sz * ROOT3 * (p.q + p.r / 2), cy + sz * 1.5 * p.r];
    });
    ctx.beginPath();
    for (const sg of [1, -1]) {
      const pts = tri(sg), c = [cx, cy];
      pts.forEach(([x, y], i) => { const k = 1.12; const X = c[0] + (x - c[0]) * k, Y = c[1] + (y - c[1]) * k; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
      ctx.closePath();
    }
  }
  function drawBoard(ctx, cx, cy, sz, players, X, Y, t) {
    ctx.save();
    ctx.shadowColor = 'rgba(140,110,255,.55)'; ctx.shadowBlur = 30;
    starPath(ctx, cx, cy, sz);
    const gr = ctx.createRadialGradient(cx, cy, 20, cx, cy, sz * 16);
    gr.addColorStop(0, '#fff3c4'); gr.addColorStop(0.55, '#ffd36e'); gr.addColorStop(1, '#f0a838');
    ctx.fillStyle = gr; ctx.fill('nonzero');
    ctx.restore();
    starPath(ctx, cx, cy, sz);
    ctx.strokeStyle = '#b8701a'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
    // קודקודים צבועים: בית ומטרה של כל שחקן
    players.forEach((s, pi) => {
      const c = COLS[s.col].body;
      for (const i of s.home) { ctx.fillStyle = c[1]; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(X(i), Y(i), sz * 0.9, 0, TAU); ctx.fill(); }
      for (const i of s.target) { ctx.strokeStyle = c[1]; ctx.globalAlpha = 0.9; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(X(i), Y(i), sz * 0.72, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1;
    });
    // חורים
    for (let i = 0; i < NP; i++) {
      const x = X(i), y = Y(i);
      const hg = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, sz * 0.6);
      hg.addColorStop(0, '#7a4a12'); hg.addColorStop(1, '#c98b2e');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, sz * 0.42, 0, TAU); ctx.fill();
    }
  }
  // קופץ: כדור עם אוזניים קטנות ועיניים. look = לאן הוא מסתכל, mood 1 = שמח
  function drawJumper(ctx, x, y, R, col, o) {
    o = o || {};
    const C = COLS[col];
    ctx.save();
    ctx.translate(x, y - (o.lift || 0));
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    const sq = o.squash || 0;
    ctx.scale((R / 14) * (1 + sq * 0.2), (R / 14) * (1 - sq * 0.2));
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(1, 11 + (o.lift || 0) * 0.6, 12, 4, 0, 0, TAU); ctx.fill();
    // אוזניים
    ctx.fillStyle = C.ear;
    ctx.beginPath(); ctx.ellipse(-6, -13, 3.2, 7, -0.25, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -13, 3.2, 7, 0.25, 0, TAU); ctx.fill();
    const gr = ctx.createRadialGradient(-4, -5, 1, 0, 0, 15);
    gr.addColorStop(0, C.body[0]); gr.addColorStop(0.65, C.body[1]); gr.addColorStop(1, C.body[2]);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
    const lx = (o.lookX || 0) * 1.5;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(-4.5 + lx, -2, 3.4, 4, 0, 0, TAU); ctx.ellipse(4.5 + lx, -2, 3.4, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1630';
    if (o.mood === 1) { ctx.strokeStyle = '#1a1630'; ctx.lineWidth = 1.8; for (const ex of [-4.5, 4.5]) { ctx.beginPath(); ctx.arc(ex + lx, -1, 2.4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
    else { ctx.beginPath(); ctx.arc(-4.2 + lx * 1.3, -1.6, 1.8, 0, TAU); ctx.arc(4.8 + lx * 1.3, -1.6, 1.8, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#1a1630'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 4, 3, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-6, -7, 3, 1.6, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'קופצי הכוכב', help: ['העבר את כל 10 הקופצים שלך לקודקוד שמולך (העיגולים בצבע שלך)', 'בכל תור: צעד אחד לחור שכן, או קפיצה מעל קופץ סמוך (שלך או של אחר) לחור ריק', 'אחרי קפיצה אפשר להמשיך לקפוץ — שרשרת ארוכה = טיסה על כל הלוח!', 'לחץ על קופץ, ואז על חור מסומן (מקלדת: חצים ורווח)', 'הראשון שממלא את כל הקודקוד שמולו מנצח'], helpTouch: ['העבר את כל 10 הקופצים שלך לקודקוד שמולך (העיגולים בצבע שלך)', 'בכל תור: צעד אחד לחור שכן, או קפיצה מעל קופץ סמוך (שלך או של אחר) לחור ריק', 'אחרי קפיצה אפשר להמשיך לקפוץ — שרשרת ארוכה = טיסה על כל הלוח!', 'גע בקופץ, ואז בחור מסומן', 'הראשון שממלא את כל הקודקוד שמולו מנצח'], m_c1: 'נגד מחשב', m_c2: 'נגד 2 מחשבים', m_p2: '2 שחקנים', m_p3: '3 שחקנים', orange: 'כתום', blue: 'כחול', green: 'ירוק', pink: 'ורוד', you: 'אתה', yourTurn: 'התור שלך', thinking: '{name} חושב…', turnOf: 'התור של {name}', cpuN: 'מחשב {n}', home: 'בבית', moves: 'מסעים', chain: '{n} קפיצות!', wonBy: '{name} הגיע ראשון!', limit: 'נגמר הזמן — המוביל ניצח' },
    en: { title: 'Star Jumpers', help: ['Move all 10 of your jumpers to the opposite point (the rings in your colour)', 'Each turn: one step to a next-door hole, or a jump over a neighbour (anyone\'s) into an empty hole', 'After a jump you may keep jumping — a long chain flies across the board!', 'Click a jumper, then a marked hole (keys: arrows and Space)', 'First to fill the opposite point wins'], helpTouch: ['Move all 10 of your jumpers to the opposite point (the rings in your colour)', 'Each turn: one step to a next-door hole, or a jump over a neighbour (anyone\'s) into an empty hole', 'After a jump you may keep jumping — a long chain flies across the board!', 'Tap a jumper, then a marked hole', 'First to fill the opposite point wins'], m_c1: 'Vs computer', m_c2: 'Vs 2 computers', m_p2: '2 players', m_p3: '3 players', orange: 'Orange', blue: 'Blue', green: 'Green', pink: 'Pink', you: 'You', yourTurn: 'Your turn', thinking: '{name} is thinking…', turnOf: "{name}'s turn", cpuN: 'Computer {n}', home: 'Home', moves: 'Moves', chain: '{n} jumps!', wonBy: '{name} got there first!', limit: 'Time is up — the leader wins' },
    ar: { title: 'قافزو النجمة', help: ['انقل قافزيك العشرة كلهم إلى الرأس المقابل (الحلقات بلونك)', 'في كل دور: خطوة إلى ثقب مجاور، أو قفزة فوق جار (لأي لاعب) إلى ثقب فارغ', 'بعد القفزة يمكنك المتابعة — سلسلة طويلة تطير عبر اللوح!', 'انقر على قافز ثم على ثقب معلَّم (الأسهم والمسافة)', 'أول من يملأ الرأس المقابل يفوز'], helpTouch: ['انقل قافزيك العشرة كلهم إلى الرأس المقابل (الحلقات بلونك)', 'في كل دور: خطوة إلى ثقب مجاور، أو قفزة فوق جار (لأي لاعب) إلى ثقب فارغ', 'بعد القفزة يمكنك المتابعة — سلسلة طويلة تطير عبر اللوح!', 'المس قافزاً ثم ثقباً معلَّماً', 'أول من يملأ الرأس المقابل يفوز'], m_c1: 'ضد الكمبيوتر', m_c2: 'ضد جهازين', m_p2: 'لاعبان', m_p3: '3 لاعبين', orange: 'البرتقالي', blue: 'الأزرق', green: 'الأخضر', pink: 'الوردي', you: 'أنت', yourTurn: 'دورك', thinking: '{name} يفكر…', turnOf: 'دور {name}', cpuN: 'الكمبيوتر {n}', home: 'وصلوا', moves: 'النقلات', chain: '{n} قفزات!', wonBy: '{name} وصل أولاً!', limit: 'انتهى الوقت — المتقدم فاز' },
    es: { title: 'Saltarines Estelares', help: ['Lleva tus 10 saltarines a la punta de enfrente (los anillos de tu color)', 'En cada turno: un paso a un hueco vecino, o un salto sobre un vecino (de cualquiera) a un hueco vacío', 'Tras un salto puedes seguir saltando: ¡una cadena larga cruza el tablero!', 'Haz clic en un saltarín y luego en un hueco marcado (flechas y Espacio)', 'Gana quien llene primero la punta de enfrente'], helpTouch: ['Lleva tus 10 saltarines a la punta de enfrente (los anillos de tu color)', 'En cada turno: un paso a un hueco vecino, o un salto sobre un vecino (de cualquiera) a un hueco vacío', 'Tras un salto puedes seguir saltando: ¡una cadena larga cruza el tablero!', 'Toca un saltarín y luego un hueco marcado', 'Gana quien llene primero la punta de enfrente'], m_c1: 'Contra la PC', m_c2: 'Contra 2 PC', m_p2: '2 jugadores', m_p3: '3 jugadores', orange: 'Naranja', blue: 'Azul', green: 'Verde', pink: 'Rosa', you: 'Tú', yourTurn: 'Tu turno', thinking: '{name} piensa…', turnOf: 'Turno de {name}', cpuN: 'PC {n}', home: 'Llegados', moves: 'Jugadas', chain: '¡{n} saltos!', wonBy: '¡{name} llegó primero!', limit: 'Se acabó el tiempo: gana quien iba primero' },
    fr: { title: 'Les Sauteurs Étoilés', help: ["Amène tes 10 sauteurs à la pointe d'en face (les anneaux de ta couleur)", "À chaque tour : un pas vers un trou voisin, ou un saut par-dessus un voisin (n'importe lequel) vers un trou vide", 'Après un saut tu peux continuer — une longue chaîne traverse le plateau !', 'Clique un sauteur puis un trou marqué (flèches et Espace)', "Le premier qui remplit la pointe d'en face gagne"], helpTouch: ["Amène tes 10 sauteurs à la pointe d'en face (les anneaux de ta couleur)", "À chaque tour : un pas vers un trou voisin, ou un saut par-dessus un voisin (n'importe lequel) vers un trou vide", 'Après un saut tu peux continuer — une longue chaîne traverse le plateau !', 'Touche un sauteur puis un trou marqué', "Le premier qui remplit la pointe d'en face gagne"], m_c1: "Contre l'ordi", m_c2: 'Contre 2 ordis', m_p2: '2 joueurs', m_p3: '3 joueurs', orange: 'Orange', blue: 'Bleu', green: 'Vert', pink: 'Rose', you: 'Toi', yourTurn: 'À toi', thinking: '{name} réfléchit…', turnOf: 'Au tour de {name}', cpuN: 'Ordi {n}', home: 'Arrivés', moves: 'Coups', chain: '{n} sauts !', wonBy: '{name} est arrivé en premier !', limit: 'Temps écoulé — le premier gagne' },
    pt: { title: 'Saltadores da Estrela', help: ['Leve seus 10 saltadores para a ponta oposta (os anéis da sua cor)', 'A cada vez: um passo para um buraco vizinho, ou um salto sobre um vizinho (de qualquer um) para um buraco vazio', 'Depois de um salto dá para continuar saltando — uma corrente longa atravessa o tabuleiro!', 'Clique num saltador e depois num buraco marcado (setas e Espaço)', 'Vence quem encher primeiro a ponta oposta'], helpTouch: ['Leve seus 10 saltadores para a ponta oposta (os anéis da sua cor)', 'A cada vez: um passo para um buraco vizinho, ou um salto sobre um vizinho (de qualquer um) para um buraco vazio', 'Depois de um salto dá para continuar saltando — uma corrente longa atravessa o tabuleiro!', 'Toque num saltador e depois num buraco marcado', 'Vence quem encher primeiro a ponta oposta'], m_c1: 'Contra o PC', m_c2: 'Contra 2 PCs', m_p2: '2 jogadores', m_p3: '3 jogadores', orange: 'Laranja', blue: 'Azul', green: 'Verde', pink: 'Rosa', you: 'Você', yourTurn: 'Sua vez', thinking: '{name} está pensando…', turnOf: 'Vez de {name}', cpuN: 'PC {n}', home: 'Chegaram', moves: 'Lances', chain: '{n} saltos!', wonBy: '{name} chegou primeiro!', limit: 'Acabou o tempo — quem liderava venceu' },
    ru: { title: 'Звёздные прыгуны', help: ['Переведи всех 10 прыгунов в противоположный луч (кольца твоего цвета)', 'За ход: шаг в соседнюю лунку или прыжок через соседа (любого) в пустую лунку', 'После прыжка можно прыгать дальше — длинная цепочка пролетает через всю доску!', 'Нажми на прыгуна, потом на отмеченную лунку (стрелки и пробел)', 'Кто первым заполнит противоположный луч — победил'], helpTouch: ['Переведи всех 10 прыгунов в противоположный луч (кольца твоего цвета)', 'За ход: шаг в соседнюю лунку или прыжок через соседа (любого) в пустую лунку', 'После прыжка можно прыгать дальше — длинная цепочка пролетает через всю доску!', 'Коснись прыгуна, потом отмеченной лунки', 'Кто первым заполнит противоположный луч — победил'], m_c1: 'С компьютером', m_c2: 'С 2 компьютерами', m_p2: '2 игрока', m_p3: '3 игрока', orange: 'Оранжевый', blue: 'Синий', green: 'Зелёный', pink: 'Розовый', you: 'Ты', yourTurn: 'Твой ход', thinking: '{name} думает…', turnOf: 'Ходит {name}', cpuN: 'Компьютер {n}', home: 'Дома', moves: 'Ходы', chain: '{n} прыжков!', wonBy: '{name} пришёл первым!', limit: 'Время вышло — победил лидер' },
    de: { title: 'Sternhüpfer', help: ['Bring alle 10 Hüpfer in die gegenüberliegende Spitze (die Ringe in deiner Farbe)', 'Pro Zug: ein Schritt in ein Nachbarloch oder ein Sprung über einen Nachbarn (egal wessen) in ein leeres Loch', 'Nach einem Sprung darfst du weiterspringen — eine lange Kette fliegt übers Brett!', 'Klick einen Hüpfer, dann ein markiertes Loch an (Pfeile und Leertaste)', 'Wer zuerst die gegenüberliegende Spitze füllt, gewinnt'], helpTouch: ['Bring alle 10 Hüpfer in die gegenüberliegende Spitze (die Ringe in deiner Farbe)', 'Pro Zug: ein Schritt in ein Nachbarloch oder ein Sprung über einen Nachbarn (egal wessen) in ein leeres Loch', 'Nach einem Sprung darfst du weiterspringen — eine lange Kette fliegt übers Brett!', 'Tippe einen Hüpfer, dann ein markiertes Loch an', 'Wer zuerst die gegenüberliegende Spitze füllt, gewinnt'], m_c1: 'Gegen PC', m_c2: 'Gegen 2 PCs', m_p2: '2 Spieler', m_p3: '3 Spieler', orange: 'Orange', blue: 'Blau', green: 'Grün', pink: 'Rosa', you: 'Du', yourTurn: 'Du bist dran', thinking: '{name} denkt nach…', turnOf: '{name} ist dran', cpuN: 'Computer {n}', home: 'Angekommen', moves: 'Züge', chain: '{n} Sprünge!', wonBy: '{name} war zuerst da!', limit: 'Zeit vorbei — der Führende gewinnt' },
  };

  // ---------- מצב המשחק ----------
  const SEATS_OF = { c1: ['bottom', 'top'], p2: ['bottom', 'top'], c2: ['bottom', 'upLeft', 'upRight'], p3: ['bottom', 'upLeft', 'upRight'] };
  const ROUNDS = 150;                 // תקרת סיבובים: אחריה מנצח מי שהכי קרוב
  const isHuman = (g, pi) => g.mode === 'p2' || g.mode === 'p3' || pi === 0;
  function nameOf(g, pi) {
    const S = g.s, col = S.P.players[pi].col;
    if (g.mode === 'c1' || g.mode === 'c2') return pi === 0 ? g.t('you') : g.mode === 'c1' ? g.t('cpu') : g.t('cpuN', { n: pi });
    return g.t(COLS[col].name);
  }
  function beginTurn(g) {
    const S = g.s, P = S.P;
    S.moves = genMoves(P);
    S.sel = -1;
    const prev = (P.turn + P.players.length - 1) % P.players.length;
    if (P.moves > 0 && hasWon(P, prev)) return finish(g, prev, 'wonBy');
    if (P.moves >= ROUNDS * P.players.length) {
      let best = 0;
      for (let i = 1; i < P.players.length; i++) if (distSum(P, i) < distSum(P, best)) best = i;
      return finish(g, best, 'limit');
    }
    if (!S.moves.length) { P.turn = (P.turn + 1) % P.players.length; return beginTurn(g); }
    if (!isHuman(g, P.turn) && !g.demo) {
      if (!S.minds[P.turn]) S.minds[P.turn] = newMind(window.HumanBot ? HumanBot.Human.SKILLS[g.diff] : [0.2, 0.55, 0.9][g.diff]);
      const r = cpuThink(P, S.minds[P.turn], S.last ? S.last.to : -1, LEVELS[g.diff]);
      S.think = { move: r.move, t0: g.time, wait: r.wait };
    }
  }
  function finish(g, winner, why) {
    const S = g.s;
    S.over = true; S.winner = winner; S.why = why;
    if (g.demo) return;
    const txt = g.t(why, { name: nameOf(g, winner) });
    for (const t of S.P.players[winner].target) g.burst(PX[t], PY[t], { n: 8, color: COLS[S.P.players[winner].col].body.concat(['#ffffff']), speed: 4, life: 60, size: 5 });
    if (g.mode === 'c1' || g.mode === 'c2') {
      if (winner === 0) g.end({ result: 'win', score: Math.ceil(S.P.moves / S.P.players.length), scoreLabel: g.t('moves'), text: txt, delay: 1500 });
      else g.end({ result: 'lose', score: null, text: txt, delay: 1500 });
    } else { S.wins[winner]++; g.end({ winner: nameOf(g, winner), score: null, text: txt, delay: 1500 }); }
  }
  function commit(g, m) {
    const S = g.s, P = S.P, pi = P.turn;
    S.last = { from: m.from, to: m.to, path: m.path };
    play(P, m);
    S.anim = { m, col: P.players[pi].col, hop: 0, t: 0, pi };
    S.sel = -1; S.moves = [];
    if (m.hops >= 3 && !g.demo) g.float(PX[m.to], PY[m.to] - 30, g.t('chain', { n: m.hops }), { color: '#6a2fd8', size: 26, life: 70 });
  }
  function stepAnim(g) {
    const S = g.s, a = S.anim;
    if (!a) return;
    const hopDur = a.m.hops ? 11 : 9;
    if (++a.t < hopDur) return;
    a.t = 0;
    const land = a.m.path[a.hop + 1];
    g.sfx(a.m.hops ? 'jump' : 'move', { p: 1 + a.hop * 0.08 });
    g.burst(PX[land], PY[land], { n: 6, color: COLS[a.col].body.slice(0, 2), speed: 2, life: 20, size: 3 });
    a.hop++;
    if (a.hop >= a.m.path.length - 1) {
      S.anim = null;
      S.land = { i: a.m.to, t: 0 };
      if (S.P.players[a.pi].inT[a.m.to] && !S.P.players[a.pi].inT[a.m.from]) { g.sfx('coin'); g.burst(PX[a.m.to], PY[a.m.to], { n: 14, color: ['#fff3a0', '#ffffff'], speed: 3, life: 30, size: 3 }); }
      beginTurn(g);
    }
  }
  const canAct = g => { const S = g.s; return !S.over && !S.anim && !S.think && isHuman(g, S.P.turn) && g.state === 'play'; };
  const targetsOf = S => (S.sel < 0 ? [] : S.moves.filter(m => m.from === S.sel));
  function clickPt(g, i) {
    const S = g.s;
    if (!canAct(g) || i < 0) return;
    const tm = targetsOf(S).find(m => m.to === i);
    if (tm) { commit(g, tm); return; }
    if (S.P.b[i] === S.P.turn + 1) {
      if (S.moves.some(m => m.from === i)) { S.sel = i; g.sfx('click'); }
      else { S.sel = -1; S.nudge = { i, t: 0 }; g.sfx('error'); }
    } else S.sel = -1;
  }
  function moveCursor(g, dx, dy) {
    const S = g.s, x = PX[S.cur], y = PY[S.cur];
    let best = S.cur, bd = 1e9;
    for (let i = 0; i < NP; i++) {
      const ddx = PX[i] - x, ddy = PY[i] - y;
      if (dx && Math.sign(ddx) !== dx) continue;
      if (dy && Math.sign(ddy) !== dy) continue;
      if (!dx && !dy) continue;
      const d = dx ? Math.abs(ddx) + Math.abs(ddy) * 3 : Math.abs(ddy) + Math.abs(ddx) * 1.5;
      if (i !== S.cur && d < bd) { bd = d; best = i; }
    }
    S.cur = best; S.kbd = true; g.sfx('tick');
  }
  function botMove(g) {
    const S = g.s;
    if (!canAct(g) || g.frame % 10) return;
    if (!S.botPlan) { if (!S.botMinds[S.P.turn]) S.botMinds[S.P.turn] = newMind(0.6, 11 + S.P.turn); S.botPlan = cpuThink(S.P, S.botMinds[S.P.turn], S.last ? S.last.to : -1, LEVELS[1]).move; }
    const m = S.botPlan;
    if (!m) return;
    if (S.sel !== m.from) clickPt(g, m.from); else { clickPt(g, m.to); S.botPlan = null; }
  }

  // ----- ציור הצד -----
  function drawPanel(g, ctx, S, t) {
    const P = S.P, x0 = 590, w = 194, n = P.players.length;
    const ch = n === 2 ? 118 : 96;
    P.players.forEach((s, pi) => {
      const y = 24 + pi * (ch + 12), active = !S.over && P.turn === pi;
      g.rr(ctx, x0, y, w, ch, 16);
      ctx.fillStyle = active ? 'rgba(255,214,120,.22)' : 'rgba(0,0,0,.32)'; ctx.fill();
      ctx.strokeStyle = active ? '#ffd678' : 'rgba(255,255,255,.15)'; ctx.lineWidth = active ? 3 : 1.5; ctx.stroke();
      const jx = g.rtl ? x0 + w - 36 : x0 + 36;
      drawJumper(ctx, jx, y + 34, 18, s.col, { mood: S.over && S.winner === pi ? 1 : 0, lift: active ? Math.abs(Math.sin(t * 5)) * 6 : 0 });
      g.text(ctx, nameOf(g, pi), g.rtl ? x0 + w - 64 : x0 + 64, y + 32, { size: 18, weight: 900, color: '#fff', align: g.rtl ? 'right' : 'left', maxW: w - 76 });
      // כמה כבר בפנים: 10 נקודות
      const home = inTarget(P, pi);
      for (let k = 0; k < 10; k++) {
        const px = x0 + 22 + k * 16.5, py = y + ch - 26;
        ctx.fillStyle = k < home ? COLS[s.col].body[1] : 'rgba(255,255,255,.15)';
        g.circle(ctx, px, py, 6); ctx.fill();
      }
      if (n === 2) g.text(ctx, g.t('home') + ' ' + home + '/10', x0 + w / 2, y + ch - 50, { size: 14, weight: 700, color: 'rgba(255,255,255,.8)' });
    });
    let msg;
    const name = nameOf(g, P.turn);
    if (S.over) msg = g.t(S.why, { name: nameOf(g, S.winner) });
    else if (isHuman(g, P.turn) && (g.mode === 'c1' || g.mode === 'c2')) msg = g.t('yourTurn');
    else if (isHuman(g, P.turn)) msg = g.t('turnOf', { name });
    else msg = g.t('thinking', { name });
    const my = 24 + n * (ch + 12) + 6;
    g.rr(ctx, x0, my, w, 60, 16); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    g.text(ctx, msg, x0 + w / 2, my + 30, { size: 17, weight: 900, color: S.over ? '#ffd34d' : '#fff', alpha: S.think ? 0.6 + 0.4 * Math.sin(t * 6) : 1, maxW: w - 14 });
  }

  GK.register('star-jumpers', {
    w: W, h: H, bg: '#140f33', accent: '#ffb347',
    modes: [{ id: 'c1', label: 'm_c1' }, { id: 'c2', label: 'm_c2' }, { id: 'p2', label: 'm_p2' }, { id: 'p3', label: 'm_p3' }],
    diffs: true, diffModes: ['c1', 'c2'],
    text: TEXT,

    setup(g) { g.s = { wins: [0, 0, 0] }; },
    init(g) {
      const wins = g.s ? g.s.wins : [0, 0, 0];
      const S = g.s = { wins, P: newPos(SEATS_OF[g.mode || 'c1'] || SEATS_OF.c1), moves: [], sel: -1, anim: null, think: null, last: null, over: false, cur: at(0, 6), kbd: false, nudge: null, land: null, minds: [], botMinds: [], botPlan: null };
      if (g.demo) {
        const P = S.P, rnd = g.seeded(13), minds = P.players.map((_, i) => newMind(0.6, 40 + i));
        for (let k = 0; k < 14; k++) { const r = cpuThink(P, minds[P.turn], -1, LEVELS[1]); if (r.move) play(P, r.move); }
        S.moves = genMoves(P);
        return;
      }
      beginTurn(g);
    },
    step(g) {
      const S = g.s;
      if (S.nudge && ++S.nudge.t > 18) S.nudge = null;
      if (S.land && ++S.land.t > 14) S.land = null;
      if (g.hit('ArrowLeft')) moveCursor(g, -1, 0);
      if (g.hit('ArrowRight')) moveCursor(g, 1, 0);
      if (g.hit('ArrowUp')) moveCursor(g, 0, -1);
      if (g.hit('ArrowDown')) moveCursor(g, 0, 1);
      if (g.hit('Space') || g.hit('Enter') || g.hit('NumpadEnter')) { S.kbd = true; clickPt(g, S.cur); }
      stepAnim(g);
      if (S.think && !S.anim && !S.over && g.time - S.think.t0 >= S.think.wait) { const m = S.think.move; S.think = null; if (m) commit(g, m); else beginTurn(g); }
      const P = S.P;
      const chips = P.players.map((s, i) => [nameOf(g, i), inTarget(P, i) + '/10', COLS[s.col].body[0]]);
      if (g.mode === 'c1' || g.mode === 'c2') chips.push([g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]);
      else chips.push(['🏆', S.wins.slice(0, P.players.length).join(' : ')]);
      g.hud(chips);
    },
    bot(g) { botMove(g); },
    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      const i = ptAt(p.x, p.y);
      if (type === 'down') { S.kbd = false; if (i >= 0) S.cur = i; clickPt(g, i); }
      else if (type === 'move') {
        S.hover = i;
        const can = canAct(g) && i >= 0 && ((S.P.b[i] === S.P.turn + 1) || targetsOf(S).some(m => m.to === i));
        g.canvas.style.cursor = can ? 'pointer' : 'default';
      }
    },
    draw(g, ctx, alpha) {
      const S = g.s, P = S.P, t = g.frame / 60;
      drawSky(ctx, W, H, t);
      drawBoard(ctx, BCX, BCY, SZ, P.players, i => PX[i], i => PY[i], t);
      if (S.last) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.setLineDash([5, 6]); ctx.beginPath(); S.last.path.forEach((q, k) => (k ? ctx.lineTo(PX[q], PY[q]) : ctx.moveTo(PX[q], PY[q]))); ctx.stroke(); ctx.setLineDash([]); }
      const act = canAct(g), a = S.anim;
      if (S.sel >= 0) { ctx.fillStyle = 'rgba(255,255,255,.55)'; g.circle(ctx, PX[S.sel], PY[S.sel], HOLE + 6); ctx.fill(); }
      // מסלול הקפיצות של היעד שמתחת לעכבר
      const tms = act ? targetsOf(S) : [];
      const hov = tms.find(m => m.to === (S.kbd ? S.cur : S.hover));
      if (hov && hov.hops) { ctx.strokeStyle = 'rgba(255,243,160,.9)'; ctx.lineWidth = 4; ctx.beginPath(); hov.path.forEach((q, k) => (k ? ctx.lineTo(PX[q], PY[q]) : ctx.moveTo(PX[q], PY[q]))); ctx.stroke(); }
      for (let i = 0; i < NP; i++) {
        const v = P.b[i];
        if (!v || (a && i === a.m.to)) continue;
        const pi = v - 1;
        let x = PX[i];
        if (S.nudge && S.nudge.i === i) x += Math.sin(S.nudge.t * 1.4) * 4;
        const sq = S.land && S.land.i === i ? Math.sin(S.land.t / 14 * Math.PI) * 0.8 : 0;
        const happy = S.over ? (S.winner === pi ? 1 : 0) : P.players[pi].inT[i] ? 1 : 0;
        drawJumper(ctx, x, PY[i], HOLE + 1, P.players[pi].col, { mood: happy, squash: sq, lift: S.over && S.winner === pi ? Math.abs(Math.sin(t * 6 + i)) * 6 : 0, lookX: Math.sin(t * 0.7 + i) });
      }
      if (a) {
        const hopDur = a.m.hops ? 11 : 9, k = Math.min(1, (a.t + alpha) / hopDur);
        const p1 = a.m.path[a.hop], p2 = a.m.path[Math.min(a.hop + 1, a.m.path.length - 1)];
        drawJumper(ctx, PX[p1] + (PX[p2] - PX[p1]) * k, PY[p1] + (PY[p2] - PY[p1]) * k, HOLE + 1, a.col, { lift: Math.sin(k * Math.PI) * (a.m.hops ? 22 : 6), mood: 1 });
      }
      if (act) for (const m of tms) {
        ctx.fillStyle = m.hops ? `rgba(255,243,160,${0.75 + 0.2 * Math.sin(t * 6)})` : `rgba(255,255,255,${0.65 + 0.2 * Math.sin(t * 6)})`;
        g.circle(ctx, PX[m.to], PY[m.to], m.hops ? 8 : 6); ctx.fill();
      }
      if (S.kbd && act) { ctx.strokeStyle = '#7fe7ff'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); g.circle(ctx, PX[S.cur], PY[S.cur], HOLE + 5); ctx.stroke(); ctx.setLineDash([]); }
      drawPanel(g, ctx, S, t);
    },
    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      drawSky(ctx, w, h, 0.5);
      const sz = 20, cx = w * 0.4, cy = h / 2;
      const X = i => cx + sz * ROOT3 * (PTS[i].q + PTS[i].r / 2), Y = i => cy + sz * 1.5 * PTS[i].r;
      const players = [SEATS.bottom, SEATS.upLeft, SEATS.upRight];
      drawBoard(ctx, cx, cy, sz, players, X, Y, 0);
      const P = newPos(['bottom', 'upLeft', 'upRight']);
      const minds = [0, 1, 2].map(i => newMind(0.6, 90 + i));
      for (let n = 0; n < 24; n++) { const r = cpuThink(P, minds[P.turn], -1, LEVELS[1]); if (r.move) play(P, r.move); }
      for (let i = 0; i < NP; i++) if (P.b[i]) drawJumper(ctx, X(i), Y(i), sz * 0.66, P.players[P.b[i] - 1].col, { mood: (i % 3) === 0 ? 1 : 0, lookX: ((i * 7) % 5 - 2) / 2 });
      // קופץ כתום באמצע שרשרת קפיצות
      const path = [at(0, 5), at(0, 3), at(2, 1), at(2, -1)].filter(x => x >= 0);
      ctx.strokeStyle = '#6a2fd8'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.setLineDash([9, 9]);
      ctx.beginPath();
      path.forEach((q, i) => { if (!i) ctx.moveTo(X(q), Y(q)); else ctx.quadraticCurveTo((X(path[i - 1]) + X(q)) / 2, (Y(path[i - 1]) + Y(q)) / 2 - 34, X(q), Y(q)); });
      ctx.stroke(); ctx.setLineDash([]);
      drawJumper(ctx, X(path[path.length - 1]) + 14, Y(path[path.length - 1]) - 44, sz * 1.0, 0, { mood: 1 });
      drawJumper(ctx, w - 160, h * 0.36, 64, 0, { mood: 1 });
      drawJumper(ctx, w - 90, h * 0.74, 48, 1, { lookX: -1 });
      drawJumper(ctx, w - 230, h * 0.8, 40, 2, { mood: 1 });
    },

    dev: { newPos, genMoves, play, cpuThink, newMind, hasWon, distSum, inTarget, LEVELS, NP },
  });
})();
