// ============================================================
//  דומינו — משחק 2D של URotation (המנוע: g2d/kit.js)
//  דומינו דאבל-שש במשחק "חסימה" (נחלת הכלל): 7 אבנים לכל אחד, מניחים אבן שמתאימה לאחד הקצוות,
//  מי שאין לו — מוותר על התור. מי שנגמרות לו האבנים מקבל את סכום הנקודות שנשארו אצל האחרים.
//  נגד 1–3 מחשבים, הראשון ל-100 נקודות מנצח.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const GOAL = 100;

  // ---------- חוקים ----------
  function fullSet() { const t = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) t.push({ a, b }); return t; }
  const pips = t => t.a + t.b;
  const handPips = h => h.reduce((s, t) => s + pips(t), 0);
  const fits = (t, n) => t.a === n || t.b === n;
  function shuffle(arr, rnd) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = arr[i]; arr[i] = arr[j]; arr[j] = x; } return arr; }
  // סיבוב חדש: מחלקים 7 לכל אחד; leader = מי פותח (null = מי שיש לו הדאבל הגבוה)
  function newRound(n, leader, rnd) {
    const deck = shuffle(fullSet(), rnd || Math.random);
    const hands = [];
    for (let k = 0; k < n; k++) hands.push(deck.splice(0, 7));
    let first = leader, must = null;
    if (first == null) {
      let best = -1;
      hands.forEach((h, k) => h.forEach(t => { const v = t.a === t.b ? 100 + t.a : pips(t); if (v > best) { best = v; first = k; must = t; } }));
    }
    return { hands, ends: null, turn: first, must, passes: 0, seen: new Array(7).fill(0), over: false };
  }
  // האפשרויות של שחקן: [{ i (מספר האבן ביד), side ('L'/'R'), t }]
  function optionsOf(R, k) {
    const h = R.hands[k], out = [];
    if (!R.ends) {
      h.forEach((t, i) => { if (!R.must || (t.a === R.must.a && t.b === R.must.b)) out.push({ i, side: 'R', t }); });
      return out;
    }
    const [L, Rt] = R.ends;
    h.forEach((t, i) => {
      if (fits(t, L)) out.push({ i, side: 'L', t });
      if (fits(t, Rt) && !(L === Rt && fits(t, L))) out.push({ i, side: 'R', t });
    });
    return out;
  }
  // מניח אבן; מחזיר את הקצוות החדשים
  function play(R, k, o) {
    const t = R.hands[k].splice(o.i, 1)[0];
    R.seen[t.a]++; if (t.b !== t.a) R.seen[t.b]++;
    R.must = null; R.passes = 0;
    if (!R.ends) R.ends = [t.a, t.b];
    else if (o.side === 'L') R.ends = [t.a === R.ends[0] ? t.b : t.a, R.ends[1]];
    else R.ends = [R.ends[0], t.a === R.ends[1] ? t.b : t.a];
    return t;
  }
  // סוף סיבוב: מי ניצח וכמה נקודות (winner = -1 אם חסימה בתיקו)
  function roundResult(R) {
    const n = R.hands.length, tot = R.hands.map(handPips);
    const out = R.hands.findIndex(h => !h.length);
    if (out >= 0) return { winner: out, pts: tot.reduce((s, v) => s + v, 0), blocked: false };
    const lo = Math.min(...tot), who = tot.map((v, k) => (v === lo ? k : -1)).filter(k => k >= 0);
    if (who.length > 1) return { winner: -1, pts: 0, blocked: true };
    return { winner: who[0], pts: tot.reduce((s, v, k) => (k === who[0] ? s : s + v), 0), blocked: true, n };
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(מספר האפשרויות) — יותר אבנים מתאימות = יותר זמן; אבן יחידה = הפסקה קצרה; אף פעם לא מיד.
  // מה הוא רואה: כל אפשרות (אבן + קצה) הוא מגלה אחרי זמן אקראי — בממוצע H.glance כפול view של הרמה; בוחר רק ממה שגילה.
  // מה הוא זוכר: כשיריב מוותר על תור, הוא שם לב (או לא) שליריב אין את המספרים שבקצוות — לפי H.glance כפול look.
  // אחר כך הוא מנסה להשאיר ליריב קצוות שאין לו (block). את האפשרויות הוא שופט בעין של הרמה (w) ועם טעות (noise, H.gauss()).
  // רמות (נמדדו מול "ילד" = Human(0.6) עם הבינוני, 1 נגד 1, משחק עד 100, 1000 משחקים, ראה tools/b2a/dom-sim.js):
  // קל = מתחיל ש"שומר את האבנים הגדולות" ומניח קודם קלות, לא מתכנן ולא זוכר מי ויתר (הילד מנצח ~73%);
  // בינוני = כמו ילד רגיל (~52%); קשה = רואה כמעט הכול וזוכר כמעט כל ויתור (~32%).
  // מחשב מול מחשב: בינוני מנצח קל ~76%, קשה מנצח בינוני ~67%. נגד 3 מחשבים הילד ראשון: ~44% / ~24% / ~17%.
  const W_MID = { heavy: 1, dbl: 3, keep: 2.5, block: 6 };
  const LEVELS = [
    { w: { heavy: -1, dbl: -2, keep: 0, block: 0 }, noise: 1.5, view: 1, look: 20 },
    { w: W_MID, noise: 3, view: 1.2, look: 1.5 },
    { w: W_MID, noise: 2.2, view: 0.6, look: 0.5 },
  ];
  const QUICK = { base: 0.25, max: 0.9 };
  function newMind(diff, seed, skill, level) {
    const HB = window.HumanBot;
    return { L: level || LEVELS[diff], H: HB ? new HB.Human(skill != null ? skill : HB.Human.SKILLS[diff], seed) : null, lacks: {} };
  }
  // כל המוחות שמים לב לוויתור של שחקן k (קצוות L, R)
  function notePass(mind, k, ends) {
    if (!ends) return;
    const H = mind.H, L = mind.L;
    const sees = H ? H.exponential(H.glance * L.look) < 1.5 : true;
    if (!sees) return;
    const s = mind.lacks[k] || (mind.lacks[k] = new Set());
    s.add(ends[0]); s.add(ends[1]);
  }
  function scoreOpt(R, k, o, W, lacks) {
    const t = o.t;
    let v = W.heavy * pips(t) + (t.a === t.b ? W.dbl : 0);
    let e;
    if (!R.ends) e = [t.a, t.b];
    else if (o.side === 'L') e = [t.a === R.ends[0] ? t.b : t.a, R.ends[1]];
    else e = [R.ends[0], t.a === R.ends[1] ? t.b : t.a];
    const rest = R.hands[k].filter((x, i) => i !== o.i);
    v += W.keep * rest.filter(x => fits(x, e[0]) || fits(x, e[1])).length;
    for (const opp in lacks) {
      if (+opp === k) continue;
      const s = lacks[opp], a = s.has(e[0]), b = s.has(e[1]);
      if (a && b) v += W.block * 2; else if (a || b) v += W.block * 0.4;
    }
    return v;
  }
  function cpuChoose(R, k, mind) {
    const opts = optionsOf(R, k), H = mind.H, L = mind.L;
    if (!opts.length) return { o: null, wait: H ? H.ponder(1, QUICK) : 0.6 };
    if (!H) {
      let best = opts[0], bv = -1e9;
      for (const o of opts) { const v = scoreOpt(R, k, o, L.w, mind.lacks) + (Math.random() - 0.5) * 2 * L.noise; if (v > bv) { bv = v; best = o; } }
      return { o: best, wait: 0.8 };
    }
    const T = opts.length > 1 ? H.ponder(opts.length, { base: 0.5, max: 2.4 }) : H.ponder(1, QUICK);
    const looks = opts.map(o => ({ o, t: H.exponential(H.glance * L.view) })).sort((a, b) => a.t - b.t);
    let best = looks[0].o, bv = -1e9;
    looks.forEach((x, n) => {
      if (n > 0 && x.t > T) return;
      const v = scoreOpt(R, k, x.o, L.w, mind.lacks) + L.noise * H.gauss();
      if (v > bv) { bv = v; best = x.o; }
    });
    return { o: best, wait: T };
  }

  // ---------- ציור של אבן ----------
  const PIPC = ['#000', '#e63946', '#f08c2e', '#2a9d8f', '#3a6fd8', '#9b5de5', '#1d3557'];
  const PIPS = { 0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  // אבן במרכז x,y. vertical: a למעלה ו-b למטה; אחרת a משמאל ו-b מימין. s = אורך הצלע הקצרה
  function drawTile(c, x, y, a, b, o) {
    o = o || {};
    const s = o.s || 30, vert = !!o.vertical, w = vert ? s : s * 2, h = vert ? s * 2 : s;
    c.save();
    c.translate(x, y);
    if (o.rot) c.rotate(o.rot);
    if (o.alpha != null) c.globalAlpha = o.alpha;
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = o.lift ? 14 : 5; c.shadowOffsetY = o.lift ? 7 : 2;
    GK.U.rr(c, -w / 2, -h / 2, w, h, s * 0.18);
    if (o.back) {
      const gr = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, '#3b5bdb'); gr.addColorStop(1, '#22348f');
      c.fillStyle = gr; c.fill(); c.shadowColor = 'transparent';
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; GK.U.rr(c, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, s * 0.12); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(0, 0, s * 0.12, 0, TAU); c.fill();
      c.restore(); return;
    }
    const gr = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    gr.addColorStop(0, o.hl ? '#fffbe0' : '#fffdf6'); gr.addColorStop(1, o.hl ? '#ffe9a0' : '#e9e2cf');
    c.fillStyle = gr; c.fill();
    c.shadowColor = 'transparent';
    if (o.hl) { c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.stroke(); }
    else if (o.dim) { c.fillStyle = 'rgba(40,40,60,.35)'; c.fill(); }
    // קו אמצע
    c.strokeStyle = 'rgba(80,70,50,.5)'; c.lineWidth = 2;
    c.beginPath(); if (vert) { c.moveTo(-w / 2 + 4, 0); c.lineTo(w / 2 - 4, 0); } else { c.moveTo(0, -h / 2 + 4); c.lineTo(0, h / 2 - 4); } c.stroke();
    c.fillStyle = '#c9a227'; c.beginPath(); c.arc(0, 0, s * 0.07, 0, TAU); c.fill();
    const half = (v, cx, cy) => { c.fillStyle = PIPC[v]; for (const [p, q] of PIPS[v]) { c.beginPath(); c.arc(cx + p * s * 0.25, cy + q * s * 0.25, s * 0.09, 0, TAU); c.fill(); } };
    if (vert) { half(a, 0, -s / 2); half(b, 0, s / 2); } else { half(a, -s / 2, 0); half(b, s / 2, 0); }
    c.restore();
  }

  // ---------- פריסה של השרשרת על השולחן ----------
  const TS = 28, ROW = 64;   // צלע קצרה של אבן בשולחן, מרחק בין שורות של "נחש"
  function boundsOf(n) { return n >= 4 ? { minX: 108, maxX: 692, cy: 268 } : { minX: 40, maxX: 760, cy: 268 }; }
  // chain = אבנים משמאל לימין (b של כל אחת = a של הבאה), center = מקום האבן הראשונה
  function layoutChain(chain, center, B) {
    const items = new Array(chain.length);
    if (!chain.length) return { items, slotL: { x: 400, y: B.cy }, slotR: { x: 400, y: B.cy } };
    const c0 = chain[center], d0 = c0.a === c0.b;
    const w0 = d0 ? TS : TS * 2;
    items[center] = { x: 400, y: B.cy, vertical: d0, a: c0.a, b: c0.b };
    // ימינה
    let cur = 400 + w0 / 2, dir = 1, y = B.cy;
    const place = (t, i, side) => {
      const dbl = t.a === t.b, w = dbl ? TS : TS * 2;
      if (dir > 0 && cur + w > B.maxX) { y += side === 'R' ? ROW : -ROW; dir = -1; cur = Math.min(cur, B.maxX); }
      else if (dir < 0 && cur - w < B.minX) { y += side === 'R' ? ROW : -ROW; dir = 1; cur = Math.max(cur, B.minX); }
      const x = cur + dir * w / 2;
      cur += dir * w;
      // החצי שמתחבר (a בצד ימין של השרשרת, b בצד שמאל) צמוד לאבן הקודמת
      const near = side === 'R' ? t.a : t.b, far = side === 'R' ? t.b : t.a;
      if (i >= 0) items[i] = { x, y, vertical: dbl, a: dir > 0 ? near : far, b: dir > 0 ? far : near };
      return { x, y };
    };
    for (let i = center + 1; i < chain.length; i++) place(chain[i], i, 'R');
    const slotR = place({ a: 9, b: 8 }, -1, 'R');
    cur = 400 - w0 / 2; dir = -1; y = B.cy;
    for (let i = center - 1; i >= 0; i--) place(chain[i], i, 'L');
    const slotL = place({ a: 9, b: 8 }, -1, 'L');
    return { items, slotL, slotR };
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'דומינו', help: ['לכל שחקן 7 אבנים. בתורך מניחים אבן שאחד החצאים שלה שווה למספר באחד מקצות השרשרת', 'לוחצים על אבן (או גוררים אותה לקצה). אם היא מתאימה לשני הקצוות — בוחרים קצה', 'אין לך אבן מתאימה? התור עובר לבד', 'מי שמניח את כל האבנים מקבל את סכום הנקודות שנשארו אצל האחרים. אם כולם תקועים — מנצח מי שנשאר לו הכי מעט', 'הראשון ל-100 נקודות מנצח! מקלדת: ← → לבחירת אבן, ↑ ↓ לקצה, רווח להנחה'], helpTouch: ['לכל שחקן 7 אבנים. בתורך מניחים אבן שאחד החצאים שלה שווה למספר באחד מקצות השרשרת', 'נוגעים באבן (או גוררים אותה לקצה). אם היא מתאימה לשני הקצוות — בוחרים קצה', 'אין לך אבן מתאימה? התור עובר לבד', 'מי שמניח את כל האבנים מקבל את סכום הנקודות שנשארו אצל האחרים. אם כולם תקועים — מנצח מי שנשאר לו הכי מעט', 'הראשון ל-100 נקודות מנצח!'], you: 'אתה', cpuN: 'מחשב {n}', yourTurn: 'התור שלך — הנח אבן', pickEnd: 'לאיזה קצה? גע בחץ', pTurn: 'התור של {name}', pass: 'אין התאמה — {name} מוותר', passYou: 'אין לך אבן מתאימה — התור עובר', domino: 'דומינו!', blocked: 'חסימה! אף אחד לא יכול להניח', roundWin: '{name} מקבל {n} נקודות', roundTie: 'תיקו בחסימה — אין נקודות', next: 'לסיבוב הבא ▶', firstDouble: '{name} פותח עם הדאבל הגבוה', mode_cpu1: 'נגד מחשב', mode_cpu2: 'נגד 2 מחשבים', mode_cpu3: 'נגד 3 מחשבים', cpuWins: '{name} ניצח', round: 'סיבוב', goal: 'עד {n}', points: 'הנקודות שלך' },
    en: { title: 'Dominoes', help: ['Everyone gets 7 tiles. On your turn, place a tile with a half that matches a number at one end of the line', 'Click a tile (or drag it to an end). If it fits both ends, choose an end', 'No matching tile? Your turn passes by itself', 'Whoever places all their tiles scores the dots left in everyone else’s hands. If everyone is stuck, the lowest hand wins', 'First to 100 points wins! Keyboard: ← → pick a tile, ↑ ↓ pick an end, Space to place'], helpTouch: ['Everyone gets 7 tiles. On your turn, place a tile with a half that matches a number at one end of the line', 'Tap a tile (or drag it to an end). If it fits both ends, choose an end', 'No matching tile? Your turn passes by itself', 'Whoever places all their tiles scores the dots left in everyone else’s hands. If everyone is stuck, the lowest hand wins', 'First to 100 points wins!'], you: 'You', cpuN: 'Computer {n}', yourTurn: 'Your turn — place a tile', pickEnd: 'Which end? Tap an arrow', pTurn: "{name}'s turn", pass: 'No match — {name} passes', passYou: 'No matching tile — turn passes', domino: 'Domino!', blocked: 'Blocked! Nobody can play', roundWin: '{name} scores {n}', roundTie: 'Blocked tie — no points', next: 'Next round ▶', firstDouble: '{name} opens with the highest double', mode_cpu1: 'Vs 1 computer', mode_cpu2: 'Vs 2 computers', mode_cpu3: 'Vs 3 computers', cpuWins: '{name} wins', round: 'Round', goal: 'to {n}', points: 'Your points' },
    ar: { title: 'الدومينو', help: ['لكل لاعب 7 أحجار. في دورك ضع حجراً يطابق أحد نصفيه رقماً في أحد طرفي السلسلة', 'انقر حجراً (أو اسحبه إلى طرف). إذا ناسب الطرفين اختر طرفاً', 'لا يوجد حجر مناسب؟ ينتقل الدور تلقائياً', 'من يضع كل أحجاره يأخذ مجموع النقاط الباقية مع الآخرين. إذا علق الجميع يفوز صاحب أقل مجموع', 'أول من يصل إلى 100 نقطة يفوز! لوحة المفاتيح: ← → لاختيار حجر، ↑ ↓ للطرف، المسافة للوضع'], helpTouch: ['لكل لاعب 7 أحجار. في دورك ضع حجراً يطابق أحد نصفيه رقماً في أحد طرفي السلسلة', 'المس حجراً (أو اسحبه إلى طرف). إذا ناسب الطرفين اختر طرفاً', 'لا يوجد حجر مناسب؟ ينتقل الدور تلقائياً', 'من يضع كل أحجاره يأخذ مجموع النقاط الباقية مع الآخرين. إذا علق الجميع يفوز صاحب أقل مجموع', 'أول من يصل إلى 100 نقطة يفوز!'], you: 'أنت', cpuN: 'الكمبيوتر {n}', yourTurn: 'دورك — ضع حجراً', pickEnd: 'أي طرف؟ المس سهماً', pTurn: 'دور {name}', pass: 'لا تطابق — {name} يمرر', passYou: 'لا يوجد حجر مناسب — ينتقل الدور', domino: 'دومينو!', blocked: 'انسداد! لا أحد يستطيع اللعب', roundWin: '{name} يحصل على {n}', roundTie: 'تعادل في الانسداد — بلا نقاط', next: 'الجولة التالية ▶', firstDouble: '{name} يفتتح بأعلى دوبل', mode_cpu1: 'ضد كمبيوتر', mode_cpu2: 'ضد جهازين', mode_cpu3: 'ضد 3 أجهزة', cpuWins: 'فاز {name}', round: 'الجولة', goal: 'حتى {n}', points: 'نقاطك' },
    es: { title: 'Dominó', help: ['Cada jugador recibe 7 fichas. En tu turno, pon una ficha con una mitad igual al número de un extremo de la fila', 'Haz clic en una ficha (o arrástrala a un extremo). Si encaja en los dos, elige uno', '¿No tienes ficha que encaje? Tu turno pasa solo', 'Quien coloca todas sus fichas suma los puntos que quedan en las manos de los demás. Si todos se traban, gana la mano más baja', '¡Gana el primero en llegar a 100! Teclado: ← → elegir ficha, ↑ ↓ extremo, Espacio para poner'], helpTouch: ['Cada jugador recibe 7 fichas. En tu turno, pon una ficha con una mitad igual al número de un extremo de la fila', 'Toca una ficha (o arrástrala a un extremo). Si encaja en los dos, elige uno', '¿No tienes ficha que encaje? Tu turno pasa solo', 'Quien coloca todas sus fichas suma los puntos que quedan en las manos de los demás. Si todos se traban, gana la mano más baja', '¡Gana el primero en llegar a 100!'], you: 'Tú', cpuN: 'Compu {n}', yourTurn: 'Tu turno: pon una ficha', pickEnd: '¿Qué extremo? Toca una flecha', pTurn: 'Turno de {name}', pass: 'Sin ficha: {name} pasa', passYou: 'No tienes ficha que encaje: pasas', domino: '¡Dominó!', blocked: '¡Tranque! Nadie puede jugar', roundWin: '{name} suma {n}', roundTie: 'Tranque empatado: sin puntos', next: 'Siguiente ronda ▶', firstDouble: '{name} sale con el doble más alto', mode_cpu1: 'Contra 1 compu', mode_cpu2: 'Contra 2 compus', mode_cpu3: 'Contra 3 compus', cpuWins: 'Gana {name}', round: 'Ronda', goal: 'a {n}', points: 'Tus puntos' },
    fr: { title: 'Dominos', help: ['Chacun reçoit 7 dominos. À ton tour, pose un domino dont une moitié correspond au chiffre d’un bout de la ligne', 'Clique un domino (ou fais-le glisser vers un bout). S’il va aux deux bouts, choisis-en un', 'Aucun domino ne va ? Ton tour passe tout seul', 'Celui qui pose tous ses dominos marque les points restés chez les autres. Si tout le monde est bloqué, la main la plus faible gagne', 'Le premier à 100 points gagne ! Clavier : ← → choisir, ↑ ↓ le bout, Espace pour poser'], helpTouch: ['Chacun reçoit 7 dominos. À ton tour, pose un domino dont une moitié correspond au chiffre d’un bout de la ligne', 'Touche un domino (ou fais-le glisser vers un bout). S’il va aux deux bouts, choisis-en un', 'Aucun domino ne va ? Ton tour passe tout seul', 'Celui qui pose tous ses dominos marque les points restés chez les autres. Si tout le monde est bloqué, la main la plus faible gagne', 'Le premier à 100 points gagne !'], you: 'Toi', cpuN: 'Ordi {n}', yourTurn: 'À toi — pose un domino', pickEnd: 'Quel bout ? Touche une flèche', pTurn: 'Au tour de {name}', pass: 'Rien ne va — {name} passe', passYou: 'Aucun domino ne va — tu passes', domino: 'Domino !', blocked: 'Bloqué ! Personne ne peut jouer', roundWin: '{name} marque {n}', roundTie: 'Blocage à égalité — pas de points', next: 'Manche suivante ▶', firstDouble: '{name} ouvre avec le plus gros double', mode_cpu1: 'Contre 1 ordi', mode_cpu2: 'Contre 2 ordis', mode_cpu3: 'Contre 3 ordis', cpuWins: '{name} gagne', round: 'Manche', goal: 'à {n}', points: 'Tes points' },
    pt: { title: 'Dominó', help: ['Cada um recebe 7 pedras. Na sua vez, coloque uma pedra com uma metade igual ao número de uma ponta da fila', 'Clique numa pedra (ou arraste até uma ponta). Se servir nas duas, escolha a ponta', 'Não tem pedra que sirva? Sua vez passa sozinha', 'Quem coloca todas as pedras ganha os pontos que sobraram nas mãos dos outros. Se todos travarem, vence a mão mais baixa', 'Vence quem chegar primeiro a 100! Teclado: ← → escolher pedra, ↑ ↓ ponta, Espaço para colocar'], helpTouch: ['Cada um recebe 7 pedras. Na sua vez, coloque uma pedra com uma metade igual ao número de uma ponta da fila', 'Toque numa pedra (ou arraste até uma ponta). Se servir nas duas, escolha a ponta', 'Não tem pedra que sirva? Sua vez passa sozinha', 'Quem coloca todas as pedras ganha os pontos que sobraram nas mãos dos outros. Se todos travarem, vence a mão mais baixa', 'Vence quem chegar primeiro a 100!'], you: 'Você', cpuN: 'Computador {n}', yourTurn: 'Sua vez — coloque uma pedra', pickEnd: 'Qual ponta? Toque numa seta', pTurn: 'Vez de {name}', pass: 'Sem pedra — {name} passa', passYou: 'Nenhuma pedra serve — a vez passa', domino: 'Dominó!', blocked: 'Trancou! Ninguém pode jogar', roundWin: '{name} ganha {n}', roundTie: 'Empate na tranca — sem pontos', next: 'Próxima rodada ▶', firstDouble: '{name} abre com a maior dupla', mode_cpu1: 'Contra 1 computador', mode_cpu2: 'Contra 2 computadores', mode_cpu3: 'Contra 3 computadores', cpuWins: '{name} venceu', round: 'Rodada', goal: 'até {n}', points: 'Seus pontos' },
    ru: { title: 'Домино', help: ['У каждого 7 костей. В свой ход положи кость, у которой половинка совпадает с числом на одном из концов цепочки', 'Нажми на кость (или перетащи её к концу). Если подходит к обоим концам — выбери конец', 'Нет подходящей кости? Ход переходит сам', 'Кто выложит все кости, получает сумму очков, оставшихся у других. Если все застряли — побеждает самая лёгкая рука', 'Кто первым наберёт 100 очков, тот победил! Клавиатура: ← → кость, ↑ ↓ конец, Пробел — положить'], helpTouch: ['У каждого 7 костей. В свой ход положи кость, у которой половинка совпадает с числом на одном из концов цепочки', 'Коснись кости (или перетащи её к концу). Если подходит к обоим концам — выбери конец', 'Нет подходящей кости? Ход переходит сам', 'Кто выложит все кости, получает сумму очков, оставшихся у других. Если все застряли — побеждает самая лёгкая рука', 'Кто первым наберёт 100 очков, тот победил!'], you: 'Ты', cpuN: 'Компьютер {n}', yourTurn: 'Твой ход — положи кость', pickEnd: 'К какому концу? Нажми стрелку', pTurn: 'Ходит {name}', pass: 'Нечем ходить — {name} пропускает', passYou: 'Нет подходящей кости — пропуск хода', domino: 'Домино!', blocked: 'Рыба! Никто не может ходить', roundWin: '{name} получает {n}', roundTie: 'Рыба вничью — очков нет', next: 'Следующий раунд ▶', firstDouble: '{name} начинает со старшего дубля', mode_cpu1: 'Против 1 компьютера', mode_cpu2: 'Против 2 компьютеров', mode_cpu3: 'Против 3 компьютеров', cpuWins: '{name} победил', round: 'Раунд', goal: 'до {n}', points: 'Твои очки' },
    de: { title: 'Domino', help: ['Jeder bekommt 7 Steine. Leg in deinem Zug einen Stein an, dessen Hälfte zur Zahl an einem Ende der Kette passt', 'Klick einen Stein an (oder zieh ihn an ein Ende). Passt er an beide Enden, wähl eins', 'Kein passender Stein? Dann ist der Nächste dran', 'Wer alle Steine ablegt, bekommt die Augen, die bei den anderen übrig sind. Hängen alle fest, gewinnt die kleinste Hand', 'Wer zuerst 100 Punkte hat, gewinnt! Tastatur: ← → Stein, ↑ ↓ Ende, Leertaste zum Anlegen'], helpTouch: ['Jeder bekommt 7 Steine. Leg in deinem Zug einen Stein an, dessen Hälfte zur Zahl an einem Ende der Kette passt', 'Tippe einen Stein an (oder zieh ihn an ein Ende). Passt er an beide Enden, wähl eins', 'Kein passender Stein? Dann ist der Nächste dran', 'Wer alle Steine ablegt, bekommt die Augen, die bei den anderen übrig sind. Hängen alle fest, gewinnt die kleinste Hand', 'Wer zuerst 100 Punkte hat, gewinnt!'], you: 'Du', cpuN: 'Computer {n}', yourTurn: 'Du bist dran — leg einen Stein an', pickEnd: 'Welches Ende? Tippe auf einen Pfeil', pTurn: '{name} ist dran', pass: 'Nichts passt — {name} setzt aus', passYou: 'Kein passender Stein — du setzt aus', domino: 'Domino!', blocked: 'Blockiert! Niemand kann legen', roundWin: '{name} bekommt {n}', roundTie: 'Blockade unentschieden — keine Punkte', next: 'Nächste Runde ▶', firstDouble: '{name} beginnt mit dem höchsten Pasch', mode_cpu1: 'Gegen 1 Computer', mode_cpu2: 'Gegen 2 Computer', mode_cpu3: 'Gegen 3 Computer', cpuWins: '{name} gewinnt', round: 'Runde', goal: 'bis {n}', points: 'Deine Punkte' },
  };

  // ---------- מהלך המשחק ----------
  const MODES = [{ id: 'cpu1', label: 'mode_cpu1' }, { id: 'cpu2', label: 'mode_cpu2' }, { id: 'cpu3', label: 'mode_cpu3' }];
  const nOf = m => ({ cpu1: 2, cpu2: 3, cpu3: 4 }[m] || 2);
  const nameOf = (g, k) => (k ? g.t('cpuN', { n: k }) : g.t('you'));
  const COLS = ['#ffd23f', '#7ee0ff', '#ff9fb4', '#b8f27a'];
  // איפה יושב כל שחקן: 0 למטה; 1 למעלה (שניים), או שמאל/למעלה/ימין
  function seat(n, k) {
    if (k === 0) return { x: 400, y: 545, side: 'bottom' };
    if (n === 2) return { x: 400, y: 44, side: 'top' };
    if (n === 3) return k === 1 ? { x: 44, y: 262, side: 'left' } : { x: 756, y: 262, side: 'right' };
    return [null, { x: 44, y: 262, side: 'left' }, { x: 400, y: 44, side: 'top' }, { x: 756, y: 262, side: 'right' }][k];
  }
  const HAND = { w: 44, gap: 52, y: 545 };
  function handXY(n, i) { return { x: 400 + (i - (n - 1) / 2) * HAND.gap, y: HAND.y }; }

  function hud(g) {
    const S = g.s;
    const items = S.score.map((v, k) => [nameOf(g, k), String(v), COLS[k]]);
    items.push([g.t('goal', { n: GOAL }), '🏁']);
    items.push([g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]);
    g.hud(items);
  }
  function newMatchRound(g, leader) {
    const S = g.s, n = S.n;
    S.R = newRound(n, leader);
    S.chain = []; S.center = 0; S.anim = null; S.phase = 'turn'; S.sel = -1; S.plan = null; S.cpuT = 0; S.result = null; S.kbd = false; S.kSel = 0; S.kEnd = 0;
    S.roundNo++;
    for (let k = 1; k < n; k++) { S.minds[k] = S.minds[k] || newMind(g.diff); S.minds[k].lacks = {}; }
    if (S.R.must && !g.demo) g.msg(g.t('firstDouble', { name: nameOf(g, S.R.turn) }), 1500, COLS[S.R.turn]);
    beginTurn(g);
  }
  function beginTurn(g) {
    const S = g.s, R = S.R, k = R.turn;
    S.opts = optionsOf(R, k);
    S.sel = -1; S.plan = null; S.thinkT = 0;
    if (!S.opts.length) {
      R.passes++;
      for (let j = 1; j < S.n; j++) if (j !== k) notePass(S.minds[j], k, R.ends);
      if (!g.demo) { g.msg(k === 0 ? g.t('passYou') : g.t('pass', { name: nameOf(g, k) }), 1000, '#ffe08a'); g.sfx('error'); }
      S.bubble = { k, t: S.t };
      if (R.passes >= S.n) { S.phase = 'wait'; S.waitT = S.t + 1.1; S.after = () => endRound(g); return; }
      S.phase = 'wait'; S.waitT = S.t + 1.1; S.after = () => { R.turn = (k + 1) % S.n; beginTurn(g); };
      return;
    }
    S.phase = 'turn';
  }
  function placeTile(g, k, o) {
    const S = g.s, R = S.R;
    const handBefore = R.hands[k].length, i = o.i;
    const fromXY = k === 0 ? handXY(handBefore, i) : seat(S.n, k);
    const wasEmpty = !R.ends;
    const t = play(R, k, o);
    // השרשרת לציור
    if (wasEmpty) { S.chain = [{ a: t.a, b: t.b }]; S.center = 0; }
    else if (o.side === 'L') { const L = S.chain[0].a; S.chain.unshift(t.b === L ? { a: t.a, b: t.b } : { a: t.b, b: t.a }); S.center++; }
    else { const Rt = S.chain[S.chain.length - 1].b; S.chain.push(t.a === Rt ? { a: t.a, b: t.b } : { a: t.b, b: t.a }); }
    const idx = wasEmpty ? 0 : o.side === 'L' ? 0 : S.chain.length - 1;
    S.anim = { idx, from: fromXY, t0: S.t, dur: 0.32, k };
    S.phase = 'anim'; S.sel = -1;
  }
  function landed(g) {
    const S = g.s, R = S.R, a = S.anim;
    S.anim = null;
    const L = layoutChain(S.chain, S.center, boundsOf(S.n)), it = L.items[a.idx];
    g.sfx('place', { p: 0.8 + Math.random() * 0.2 }); g.tone({ f: 1800, dur: 0.03, vol: 0.05, type: 'square' });
    if (it) g.burst(it.x, it.y, { n: 8, color: ['#fffdf6', '#ffd23f'], speed: 2, life: 18, size: 3 });
    if (!R.hands[a.k].length) {
      if (it && !g.demo) { g.float(it.x, it.y - 40, g.t('domino'), { color: '#ffd23f', size: 34 }); g.shake(6); g.sfx('power'); }
      S.phase = 'wait'; S.waitT = S.t + 0.9; S.after = () => endRound(g);
      return;
    }
    R.turn = (a.k + 1) % S.n;
    beginTurn(g);
  }
  function endRound(g) {
    const S = g.s, R = S.R, res = roundResult(R);
    S.result = res; S.phase = 'result'; S.resT = S.t;
    if (res.winner >= 0) S.score[res.winner] += res.pts;
    if (res.blocked && !g.demo) g.msg(g.t('blocked'), 1200, '#ffb0a0');
    if (g.demo) return;
    if (res.winner === 0) { g.sfx('score'); g.burst(400, 545, { n: 30, color: ['#ffd23f', '#ffffff', '#7ee0ff'], speed: 4, life: 40, size: 5 }); }
    else if (res.winner > 0) g.sfx('error');
    if (res.winner >= 0 && S.score[res.winner] >= GOAL) {
      S.matchOver = true;
      g.after(1.6, () => {
        if (res.winner === 0) g.end({ result: 'win', score: S.score[0], scoreLabel: g.t('points'), text: S.score.map((v, k) => nameOf(g, k) + ' ' + v).join(' · ') });
        else g.end({ result: 'lose', score: null, title: g.t('cpuWins', { name: nameOf(g, res.winner) }), text: S.score.map((v, k) => nameOf(g, k) + ' ' + v).join(' · ') });
      });
    }
  }
  function nextRound(g) {
    const S = g.s;
    if (S.phase !== 'result' || S.matchOver || S.t - S.resT < 0.6) return;
    const res = S.result;
    newMatchRound(g, res.winner >= 0 ? res.winner : S.R.turn);
  }

  // ----- קלט -----
  const canAct = g => { const S = g.s; return g.state === 'play' && S.phase === 'turn' && S.R.turn === 0 && !S.anim; };
  function tapHand(g, i) {
    const S = g.s;
    if (!canAct(g)) return;
    const os = S.opts.filter(o => o.i === i);
    if (!os.length) { g.sfx('error'); S.nudge = { i, t: 0 }; S.sel = -1; return; }
    if (os.length === 1) { placeTile(g, 0, os[0]); return; }
    S.sel = i; S.kEnd = 0; g.sfx('click');
    g.msg(g.t('pickEnd'), 900);
  }
  function tapEnd(g, side) {
    const S = g.s;
    if (!canAct(g) || S.sel < 0) return false;
    const o = S.opts.find(x => x.i === S.sel && x.side === side);
    if (o) { placeTile(g, 0, o); return true; }
    return false;
  }
  function stepCpu(g) {
    const S = g.s, R = S.R, k = R.turn;
    if (S.phase !== 'turn' || k === 0 || S.anim) return;
    if (!S.plan) { const c = cpuChoose(R, k, S.minds[k]); S.plan = { o: c.o, at: S.t + Math.max(0.45, c.wait) }; }
    else if (S.t >= S.plan.at) { const o = S.plan.o; S.plan = null; placeTile(g, k, o); }
  }

  // ---------- ציור ----------
  function drawTable(c) {
    const gr = c.createRadialGradient(400, 280, 80, 400, 300, 520);
    gr.addColorStop(0, '#1f7a5a'); gr.addColorStop(1, '#0d3b2c');
    c.fillStyle = gr; c.fillRect(0, 0, 800, 600);
    c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 2;
    GK.U.rr(c, 14, 76, 772, 400, 30); c.stroke();
  }
  function drawChainAndEnds(g, c, S) {
    const L = layoutChain(S.chain, S.center, boundsOf(S.n));
    const a = S.anim;
    L.items.forEach((it, i) => {
      if (!it) return;
      if (a && a.idx === i) {
        const e = Math.min(1, (S.t - a.t0) / a.dur), k = GK.U.ease.out(e);
        drawTile(c, a.from.x + (it.x - a.from.x) * k, a.from.y + (it.y - a.from.y) * k - Math.sin(e * Math.PI) * 30, it.a, it.b, { vertical: it.vertical, s: TS + (1 - k) * 12, lift: 1, rot: (1 - k) * 0.6 });
        return;
      }
      drawTile(c, it.x, it.y, it.a, it.b, { vertical: it.vertical, s: TS });
    });
    // קצוות פתוחים: חיצים כשהשחקן בחר אבן שמתאימה לשניהם
    if (canAct(g) && S.sel >= 0) {
      for (const side of ['L', 'R']) {
        if (!S.opts.some(o => o.i === S.sel && o.side === side)) continue;
        const q = side === 'L' ? L.slotL : L.slotR, kb = S.kbd && ['L', 'R'][S.kEnd % 2] === side;
        c.save(); c.globalAlpha = 0.7 + 0.3 * Math.sin(S.t * 6);
        c.fillStyle = kb ? '#ffffff' : '#ffd23f'; c.beginPath(); c.arc(q.x, q.y, 22, 0, TAU); c.fill(); c.restore();
        g.text(c, side === 'L' ? '◀' : '▶', q.x, q.y + 1, { size: 20, color: '#1b1b2a', dir: 'ltr' });
      }
    }
    return L;
  }
  function drawHands(g, c, S) {
    const R = S.R, n = S.n, t = S.t;
    // יד של השחקן
    const h = R.hands[0], playable = new Set(canAct(g) ? S.opts.map(o => o.i) : []);
    const kSel = canAct(g) && S.kbd && S.opts.length ? S.opts[S.kSel % S.opts.length].i : -1;
    h.forEach((tile, i) => {
      const q = handXY(h.length, i), up = playable.has(i);
      let x = q.x;
      if (S.nudge && S.nudge.i === i) x += Math.sin(S.nudge.t * 1.4) * 5 * (1 - S.nudge.t / 18);
      const lift = (up ? 8 + Math.sin(t * 4 + i) * 2 : 0) + (S.sel === i ? 10 : 0) + (kSel === i ? 6 : 0);
      if (S.drag && S.drag.i === i && S.drag.moved) return;
      drawTile(c, x, q.y - lift, tile.a, tile.b, { vertical: true, s: HAND.w, hl: S.sel === i || kSel === i, dim: canAct(g) && !up, lift: up ? 1 : 0 });
    });
    if (S.drag && S.drag.moved) { const tl = h[S.drag.i]; if (tl) drawTile(c, S.drag.x, S.drag.y, tl.a, tl.b, { vertical: true, s: HAND.w, lift: 1, hl: true }); }
    // ידיים של המחשבים (הפוכות) — בסוף סיבוב מתגלות
    for (let k = 1; k < n; k++) {
      const st = seat(n, k), hk = R.hands[k], show = S.phase === 'result';
      const vert = st.side === 'left' || st.side === 'right';
      hk.forEach((tile, i) => {
        const off = (i - (hk.length - 1) / 2) * (vert ? 34 : 34);
        const x = vert ? st.x : st.x + off, y = vert ? st.y + off : st.y;
        drawTile(c, x, y, tile.a, tile.b, { vertical: !vert, s: 22, back: !show });
      });
      // שם וכמה אבנים
      const lx = st.side === 'left' ? 76 : st.side === 'right' ? 724 : 400, ly = st.side === 'top' ? 86 : 262 + 150;
      const on = R.turn === k && S.phase !== 'result';
      c.fillStyle = on ? COLS[k] : 'rgba(0,0,0,.35)'; GK.U.rr(c, lx - 60, ly - 13, 120, 26, 13); c.fill();
      g.text(c, nameOf(g, k) + (S.plan && on ? ' 💭' : ''), lx, ly, { size: 14, color: on ? '#1b1b2a' : '#fff', maxW: 112 });
      if (S.bubble && S.bubble.k === k && S.t - S.bubble.t < 1.1) g.text(c, '✋', st.x + (st.side === 'left' ? 40 : st.side === 'right' ? -40 : 90), st.y, { size: 26 });
    }
    if (S.bubble && S.bubble.k === 0 && S.t - S.bubble.t < 1.1) g.text(c, '✋', 400, 470, { size: 30 });
  }
  function drawStatus(g, c, S) {
    const R = S.R;
    if (S.phase === 'result' && S.result) {
      const res = S.result;
      c.fillStyle = 'rgba(8,20,16,.82)'; GK.U.rr(c, 220, 150, 360, 210, 22); c.fill();
      c.strokeStyle = 'rgba(255,210,63,.5)'; c.lineWidth = 2; c.stroke();
      g.text(c, res.blocked ? g.t('blocked') : g.t('domino'), 400, 186, { size: 26, color: '#ffd23f', maxW: 330 });
      g.text(c, res.winner >= 0 ? g.t('roundWin', { name: nameOf(g, res.winner), n: res.pts }) : g.t('roundTie'), 400, 226, { size: 20, maxW: 330 });
      g.text(c, S.score.map((v, k) => nameOf(g, k) + ' ' + v).join('  ·  '), 400, 264, { size: 15, color: '#cfe', maxW: 340 });
      if (!S.matchOver) {
        c.fillStyle = '#ffd23f'; GK.U.rr(c, 310, 298, 180, 44, 14); c.fill();
        g.text(c, g.t('next'), 400, 320, { size: 19, color: '#1b1b2a' });
      }
      return;
    }
    const k = R.turn;
    const s = k === 0 ? (S.sel >= 0 ? g.t('pickEnd') : g.t('yourTurn')) : g.t('pTurn', { name: nameOf(g, k) });
    c.fillStyle = 'rgba(0,0,0,.35)'; GK.U.rr(c, 280, 456, 240, 30, 15); c.fill();
    c.fillStyle = COLS[k]; c.beginPath(); c.arc(296, 471, 6, 0, TAU); c.fill();
    g.text(c, s, 408, 471, { size: 15, maxW: 200 });
  }

  GK.register('dominoes', {
    w: 800, h: 600, bg: '#0d3b2c', accent: '#ffd23f',
    modes: MODES,
    diffs: true, diffDefault: 0,
    text: TEXT,

    init(g) {
      const n = nOf(g.mode || 'cpu1');
      const S = g.s = { n, score: new Array(n).fill(0), minds: {}, t: 0, roundNo: 0, chain: [], center: 0, matchOver: false };
      if (g.demo) {
        S.R = newRound(n, 0, GK.U.seeded(11));
        for (let j = 0; j < 6; j++) { const k = S.R.turn, os = optionsOf(S.R, k); if (os.length) { const o = os[0], wasEmpty = !S.R.ends, t = play(S.R, k, o); if (wasEmpty) S.chain = [{ a: t.a, b: t.b }]; else if (o.side === 'L') { const L = S.chain[0].a; S.chain.unshift(t.b === L ? { a: t.a, b: t.b } : { a: t.b, b: t.a }); S.center++; } else { const Rt = S.chain[S.chain.length - 1].b; S.chain.push(t.a === Rt ? { a: t.a, b: t.b } : { a: t.b, b: t.a }); } } S.R.turn = (k + 1) % n; }
        S.phase = 'show'; S.opts = [];
        return;
      }
      newMatchRound(g, null);
      hud(g);
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      if (S.nudge && ++S.nudge.t > 18) S.nudge = null;
      if (S.anim && S.t - S.anim.t0 >= S.anim.dur) landed(g);
      if (S.phase === 'wait' && S.t >= S.waitT) { S.phase = 'x'; const f = S.after; S.after = null; f(); }
      stepCpu(g);
      if (S.phase === 'result' && (g.hit('Space') || g.hit('Enter'))) nextRound(g);
      if (canAct(g) && S.opts.length) {
        const d = (g.hit('ArrowRight') ? 1 : 0) - (g.hit('ArrowLeft') ? 1 : 0);
        if (d) { S.kbd = true; S.sel = -1; S.kSel = (S.kSel + d + S.opts.length) % S.opts.length; g.sfx('tick'); }
        if (g.hit('ArrowUp') || g.hit('ArrowDown')) { S.kbd = true; S.kEnd++; const o = S.opts[S.kSel % S.opts.length]; S.sel = S.opts.filter(x => x.i === o.i).length > 1 ? o.i : -1; g.sfx('tick'); }
        if (g.hit('Space') || g.hit('Enter')) {
          S.kbd = true;
          const o = S.opts[S.kSel % S.opts.length], both = S.opts.filter(x => x.i === o.i);
          placeTile(g, 0, both.length > 1 ? both[S.kEnd % 2] || both[0] : o);
        }
      }
      hud(g);
    },

    bot(g) {
      const S = g.s;
      if (S.phase === 'result') { S.botT = (S.botT || 0) + 1; if (S.botT > 50) { S.botT = 0; nextRound(g); } return; }
      if (!canAct(g)) return;
      S.botT = (S.botT || 0) + 1;
      if (S.botT < 25) return;
      S.botT = 0;
      const c = cpuChoose(S.R, 0, { L: LEVELS[1], H: null, lacks: {} });
      const both = S.opts.filter(o => o.i === c.o.i);
      if (both.length > 1) { tapHand(g, c.o.i); tapEnd(g, c.o.side); } else tapHand(g, c.o.i);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.R) return;
      if (type === 'down') {
        S.kbd = false;
        if (S.phase === 'result') { nextRound(g); return; }
        if (!canAct(g)) return;
        if (S.sel >= 0) {
          const L = layoutChain(S.chain, S.center, boundsOf(S.n));
          for (const side of ['L', 'R']) { const q = side === 'L' ? L.slotL : L.slotR; if (Math.hypot(p.x - q.x, p.y - q.y) < 34 && tapEnd(g, side)) return; }
        }
        const h = S.R.hands[0];
        for (let i = 0; i < h.length; i++) {
          const q = handXY(h.length, i);
          if (Math.abs(p.x - q.x) < HAND.w / 2 + 3 && Math.abs(p.y - (q.y - 8)) < HAND.w + 8) {
            S.drag = { i, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false };
            return;
          }
        }
        S.sel = -1;
      } else if (type === 'move' && S.drag && p.down) {
        S.drag.x = p.x; S.drag.y = p.y;
        if (Math.hypot(p.x - S.drag.sx, p.y - S.drag.sy) > 12) S.drag.moved = true;
      } else if (type === 'up' && S.drag) {
        const d = S.drag; S.drag = null;
        if (!d.moved) { tapHand(g, d.i); return; }
        // גרירה: לקצה הקרוב
        const os = S.opts.filter(o => o.i === d.i);
        if (!os.length) { g.sfx('error'); return; }
        const L = layoutChain(S.chain, S.center, boundsOf(S.n));
        let best = os[0], bd = 1e9;
        for (const o of os) { const q = o.side === 'L' ? L.slotL : L.slotR, dd = Math.hypot(p.x - q.x, p.y - q.y); if (dd < bd) { bd = dd; best = o; } }
        if (p.y < 480) placeTile(g, 0, best);
      }
    },

    draw(g, ctx) {
      const S = g.s;
      drawTable(ctx);
      drawChainAndEnds(g, ctx, S);
      drawHands(g, ctx, S);
      if (S.R) drawStatus(g, ctx, S);
    },

    cover(ctx, w, h, k) {
      const gr = ctx.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.65);
      gr.addColorStop(0, '#23906a'); gr.addColorStop(1, '#0b3326');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      // שרשרת באלכסון
      const chain = [[6, 6], [6, 3], [3, 3], [3, 5], [5, 1], [1, 4], [4, 4], [4, 2], [2, 0]];
      let x = 70, y = 130;
      chain.forEach(([a, b], i) => {
        const dbl = a === b, s = 44;
        if (dbl) { drawTile(ctx, x + s / 2, y, a, b, { vertical: true, s }); x += s + 4; }
        else { drawTile(ctx, x + s, y, a, b, { s }); x += s * 2 + 4; }
        y += 26;
      });
      // אבנים נופלות כמו שורת דומינו
      for (let i = 0; i < 7; i++) drawTile(ctx, 560 + i * 52, 430 - i * 4, (i * 3) % 7, (i * 5 + 2) % 7, { vertical: true, s: 46, rot: Math.min(0.9, i * 0.17), lift: 1 });
      drawTile(ctx, w * 0.3, h * 0.72, 6, 6, { vertical: true, s: 70, rot: -0.25, lift: 1 });
      drawTile(ctx, w * 0.42, h * 0.76, 5, 5, { vertical: true, s: 70, rot: 0.2, lift: 1 });
      for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 30 + (i * 23) % 120; ctx.fillStyle = ['#ffd23f', '#ffffff', '#7ee0ff'][i % 3]; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(w * 0.36 + Math.cos(a) * r * 1.4, h * 0.72 + Math.sin(a) * r * 0.5, 2 + (i % 3) * 2, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    },

    dev: { newRound, optionsOf, play, roundResult, cpuChoose, newMind, notePass, LEVELS, W_MID, handPips },
  });
})();
