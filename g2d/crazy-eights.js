// ============================================================
//  שמיניות משוגעות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  משחק הקלפים הקלאסי (נחלת הכלל) עם קלפים שציירנו בעצמנו: מניחים קלף באותה צורה או באותו מספר,
//  ה-8 הוא קלף קסם שמשנה צורה. אין קלף מתאים? מושכים אחד. מי שנפטר מכל הקלפים מקבל את הנקודות
//  של הקלפים שנשארו אצל האחרים. נגד 1–3 מחשבים, הראשון ל-100 מנצח.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const GOAL = 100;

  // ---------- חוקים ----------
  // קלף: { r: 1..13, s: 0..3 }  (1 = A, 11 = J, 12 = Q, 13 = K). הצורות: 0 לב, 1 יהלום, 2 תלתן, 3 עלה
  const valueOf = c => (c.r === 8 ? 50 : c.r >= 11 ? 10 : c.r);
  const handValue = h => h.reduce((a, c) => a + valueOf(c), 0);
  function shuffle(arr, rnd) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = arr[i]; arr[i] = arr[j]; arr[j] = x; } return arr; }
  function newRound(n, leader, rnd) {
    rnd = rnd || Math.random;
    const deck = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ r, s });
    shuffle(deck, rnd);
    const per = n === 2 ? 7 : 5, hands = [];
    for (let k = 0; k < n; k++) hands.push(deck.splice(0, per));
    // הקלף הפותח לא יהיה 8
    let i = deck.findIndex(c => c.r !== 8);
    const top = deck.splice(i, 1)[0];
    return { hands, draw: deck, disc: [top], suit: top.s, rank: top.r, turn: leader == null ? 0 : leader, rnd, drawnThisTurn: false, stuck: 0 };
  }
  const canPlay = (R, c) => c.r === 8 || c.s === R.suit || c.r === R.rank;
  const legal = (R, k) => R.hands[k].map((c, i) => ({ c, i })).filter(x => canPlay(R, x.c));
  function playCard(R, k, i, suit) {
    const c = R.hands[k].splice(i, 1)[0];
    R.disc.push(c);
    R.rank = c.r;
    R.suit = c.r === 8 ? suit : c.s;
    R.stuck = 0;
    return c;
  }
  // מושך קלף (אם החפיסה נגמרה — מערבבים את הערימה חוץ מהקלף העליון)
  function takeCard(R, k) {
    if (!R.draw.length && R.disc.length > 1) { const top = R.disc.pop(); R.draw = shuffle(R.disc, R.rnd); R.disc = [top]; }
    if (!R.draw.length) return null;
    const c = R.draw.pop();
    R.hands[k].push(c);
    return c;
  }
  function roundResult(R) {
    const tot = R.hands.map(handValue);
    let w = R.hands.findIndex(h => !h.length);
    if (w < 0) { const lo = Math.min(...tot); const who = tot.map((v, k) => (v === lo ? k : -1)).filter(k => k >= 0); if (who.length > 1) return { winner: -1, pts: 0 }; w = who[0]; }
    return { winner: w, pts: tot.reduce((a, v, k) => (k === w ? a : a + v), 0) };
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(מספר הקלפים שאפשר להניח) — יותר אפשרויות = יותר זמן; קלף יחיד = הפסקה קצרה; אף פעם לא מיד.
  // מה הוא רואה: כל קלף מתאים ביד הוא מגלה אחרי זמן אקראי — בממוצע H.glance כפול view של הרמה; בוחר רק ממה שגילה.
  // מה הוא זוכר: כשיריב מושך קלף כי אין לו מה להניח, הוא שם לב (או לא, לפי H.glance כפול look) שאין ליריב את הצורה הזאת,
  // ואחר כך מנסה להשאיר לו אותה. את האפשרויות הוא שופט בעין של הרמה (w) ועם טעות (noise דרך H.gauss()).
  // רמות (נמדדו מול "ילד" = Human(0.6) עם הבינוני, 1 נגד 1, משחק עד 100, ראה tools/b2a/c8-sim.js).
  // קל: לפעמים לא שם לב שיש לו קלף מתאים (miss) ומשחק 8 מהר מדי. קשה: מדמיין 60 המשכים לכל אפשרות (mc).
  // ילד מנצח בערך: קל ~75%, בינוני ~49%, קשה ~33%. מחשב נגד מחשב: בינוני גובר על קל ~73%, קשה על בינוני ~68%.
  // זה משחק עם הרבה מזל — גם השחקן הכי טוב מפסיד לפעמים.
  const W_MID = { save8: 14, follow: 3, heavy: 0.25, block: 7, suitPick: 1 };
  const LEVELS = [
    { w: { save8: -6, follow: 0, heavy: 0, block: 0, suitPick: 0 }, noise: 4, view: 1.5, look: 20, miss: 11 },
    { w: W_MID, noise: 3, view: 1.2, look: 1.5 },
    { w: W_MID, noise: 1, view: 0.4, look: 0.3, mc: 60 },
  ];
  const QUICK = { base: 0.25, max: 0.9 };
  function newMind(diff, seed, skill, level) {
    const HB = window.HumanBot;
    return { L: level || LEVELS[diff], H: HB ? new HB.Human(skill != null ? skill : HB.Human.SKILLS[diff], seed) : null, lacks: {} };
  }
  function noteDraw(mind, k, suit) {
    const H = mind.H;
    if (H && H.exponential(H.glance * mind.L.look) > 1.5) return;
    (mind.lacks[k] || (mind.lacks[k] = new Set())).add(suit);
  }
  // איזו צורה לבחור עם 8: הצורה שיש לו הכי הרבה (בינוני/קשה), ועדיף צורה שליריב אין
  function bestSuit(R, k, mind, rest) {
    const W = mind.L.w, cnt = [0, 0, 0, 0];
    for (const c of rest) if (c.r !== 8) cnt[c.s] += 1 + W.heavy * valueOf(c) * 0.2;
    let best = rest.length ? rest[0].s : 0, bv = -1e9;
    for (let s = 0; s < 4; s++) {
      let v = W.suitPick * cnt[s];
      for (const o in mind.lacks) if (+o !== k && mind.lacks[o].has(s)) v += W.block * 0.5;
      if (W.suitPick === 0) v = mind.H ? mind.H.uniform() : Math.random();
      if (v > bv) { bv = v; best = s; }
    }
    return best;
  }
  function scoreOpt(R, k, x, mind) {
    const W = mind.L.w, c = x.c, rest = R.hands[k].filter((_, i) => i !== x.i);
    const n = R.hands.length;
    const danger = R.hands.some((h, j) => j !== k && h.length <= 2);   // מישהו כמעט גמר
    let v = W.heavy * valueOf(c) * (danger ? 2 : 1);
    let suit = c.s;
    if (c.r === 8) {
      v -= rest.length ? W.save8 * (danger ? 0.3 : 1) : 0;
      suit = bestSuit(R, k, mind, rest);
    }
    // כמה קלפים יישארו לי שמתאימים אחרי המהלך (צורה חשובה יותר ממספר — היריב בדרך כלל ממשיך באותה צורה)
    let fs = 0, fr = 0;
    for (const y of rest) if (y.r !== 8) { if (y.s === suit) fs++; else if (y.r === c.r) fr++; }
    v += W.follow * fs + (W.frank || 0) * fr;
    // צורה שכבר יצאו ממנה הרבה קלפים (או שהיא אצלי) — פחות סיכוי שליריב יש
    if (W.rare) { let seen = 0; for (const y of R.disc) if (y.s === suit && y.r !== 8) seen++; v += W.rare * (seen + fs) / 12; }
    for (const o in mind.lacks) if (+o !== k && mind.lacks[o].has(suit)) v += W.block * (danger ? 1.5 : 1) / (n - 1);
    return { v, suit };
  }
  // "מדמיין" איך הסיבוב ימשיך (רק ברמה הקשה): מנחש מה יש ליריבים לפי מה שראה, ומשחק בראש כמה המשכים
  const FAST = { L: { w: { save8: 14, follow: 3, frank: 1, heavy: 0.25, block: 0, suitPick: 1 } }, lacks: {} };
  function imagine(R, k, x, suit, mind, rnd) {
    const n = R.hands.length, mine = R.hands[k];
    const known = new Set(mine.concat(R.disc).map(c => c.r * 4 + c.s));
    const pool = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) if (!known.has(r * 4 + s)) pool.push({ r, s });
    shuffle(pool, rnd);
    const hands = [];
    for (let j = 0; j < n; j++) {
      if (j === k) { hands.push(mine.slice()); continue; }
      const need = R.hands[j].length, lack = mind.lacks[j], h = [];
      for (let i = 0; i < pool.length && h.length < need; i++) if (!lack || !lack.has(pool[i].s)) { h.push(pool.splice(i, 1)[0]); i--; }
      while (h.length < need && pool.length) h.push(pool.pop());
      hands.push(h);
    }
    const Q = { hands, draw: pool, disc: R.disc.slice(-1), suit: R.suit, rank: R.rank, turn: k, rnd, stuck: 0 };
    playCard(Q, k, x.i, suit);
    let t = 0;
    while (Q.hands.every(h => h.length) && t++ < 80) {
      Q.turn = (Q.turn + 1) % n;
      const j = Q.turn, os = legal(Q, j);
      let pick = null, bv = -1e9;
      for (const o of os) { const sc = scoreOpt(Q, j, o, FAST); if (sc.v > bv) { bv = sc.v; pick = { o, suit: sc.suit }; } }
      if (pick) { playCard(Q, j, pick.o.i, pick.suit); continue; }
      const c = takeCard(Q, j);
      if (!c) { if (++Q.stuck >= n) break; continue; }
      if (canPlay(Q, c)) playCard(Q, j, Q.hands[j].length - 1, c.r === 8 ? bestSuit(Q, j, FAST, Q.hands[j].slice(0, -1)) : c.s);
    }
    const res = roundResult(Q);
    return res.winner === k ? res.pts : res.winner < 0 ? 0 : -res.pts;
  }
  function cpuChoose(R, k, mind) {
    const opts = legal(R, k), H = mind.H, L = mind.L;
    if (!opts.length) return { x: null, wait: H ? H.ponder(1, QUICK) : 0.6 };
    if (!H) {
      let best = null, bv = -1e9;
      for (const x of opts) { const s = scoreOpt(R, k, x, mind); const v = s.v + (Math.random() - 0.5) * 2 * L.noise; if (v > bv) { bv = v; best = { x, suit: s.suit }; } }
      return { x: best.x, suit: best.suit, wait: 0.8 };
    }
    const T = opts.length > 1 ? H.ponder(opts.length, { base: 0.5, max: 2.4 }) : H.ponder(1, QUICK);
    const looks = opts.map(x => ({ x, t: H.exponential(H.glance * L.view) })).sort((a, b) => a.t - b.t);
    // מתחיל לפעמים לא שם לב שיש לו קלף מתאים — ומושך
    if (L.miss && looks[0].t > T * L.miss) return { x: null, wait: T };
    let best = null, bv = -1e9;
    looks.forEach((lk, j) => {
      if (j > 0 && lk.t > T) return;
      const s = scoreOpt(R, k, lk.x, mind);
      if (!L.mc || (opts.length < 2 && lk.x.c.r !== 8)) { const v = s.v + L.noise * H.gauss(); if (v > bv) { bv = v; best = { x: lk.x, suit: s.suit }; } return; }
      // ברמה הקשה: מדמיין את ההמשך לכל אפשרות (ול-8 — לכל צורה שיש לו)
      let suits = [s.suit];
      if (lk.x.c.r === 8) { suits = [...new Set(R.hands[k].filter(y => y.r !== 8).map(y => y.s))]; if (!suits.length) suits = [s.suit]; }
      for (const su of suits) {
        let sum = 0;
        for (let i = 0; i < L.mc; i++) sum += imagine(R, k, lk.x, su, mind, () => H.uniform());
        const v = sum / L.mc + L.noise * H.gauss();
        if (v > bv) { bv = v; best = { x: lk.x, suit: su }; }
      }
    });
    return { x: best.x, suit: best.suit, wait: T };
  }

  // אחרי שמשך: אם הקלף החדש מתאים — מניח אותו (חוץ מ-8 ששומרים לרגע קשה, ברמות שיודעות לשמור)
  function cpuAfterDraw(R, k, mind) {
    const h = R.hands[k], i = h.length - 1, c = h[i];
    if (!c || !canPlay(R, c)) return null;
    const rest = h.slice(0, -1);
    if (c.r === 8 && rest.length > 2 && mind.L.w.save8 > 0 && !R.hands.some((o, j) => j !== k && o.length <= 2)) return null;
    const H = mind.H;
    return { x: { c, i }, suit: c.r === 8 ? bestSuit(R, k, mind, rest) : c.s, wait: H ? H.ponder(1, QUICK) : 0.5 };
  }

  // ---------- ציור של קלף ----------
  const SUITC = ['#e63946', '#f08c2e', '#2a9d5f', '#3a5fd8'];
  const RANKS = [null, 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  function suitPath(c, s, x, y, z) {
    c.beginPath();
    if (s === 0) {   // לב
      c.moveTo(x, y + z * 0.85);
      c.bezierCurveTo(x - z * 1.3, y - z * 0.1, x - z * 0.55, y - z * 1.05, x, y - z * 0.35);
      c.bezierCurveTo(x + z * 0.55, y - z * 1.05, x + z * 1.3, y - z * 0.1, x, y + z * 0.85);
    } else if (s === 1) {   // יהלום
      c.moveTo(x, y - z); c.quadraticCurveTo(x + z * 0.25, y - z * 0.25, x + z * 0.78, y); c.quadraticCurveTo(x + z * 0.25, y + z * 0.25, x, y + z);
      c.quadraticCurveTo(x - z * 0.25, y + z * 0.25, x - z * 0.78, y); c.quadraticCurveTo(x - z * 0.25, y - z * 0.25, x, y - z);
    } else if (s === 2) {   // תלתן
      c.arc(x, y - z * 0.42, z * 0.38, 0, TAU); c.moveTo(x - z * 0.4 + z * 0.38, y + z * 0.12); c.arc(x - z * 0.4, y + z * 0.12, z * 0.38, 0, TAU);
      c.moveTo(x + z * 0.4 + z * 0.38, y + z * 0.12); c.arc(x + z * 0.4, y + z * 0.12, z * 0.38, 0, TAU);
      c.moveTo(x - z * 0.12, y + z * 0.1); c.lineTo(x - z * 0.3, y + z * 0.95); c.lineTo(x + z * 0.3, y + z * 0.95); c.lineTo(x + z * 0.12, y + z * 0.1);
    } else {   // עלה
      c.moveTo(x, y - z); c.bezierCurveTo(x + z * 0.95, y - z * 0.3, x + z * 0.7, y + z * 0.55, x, y + z * 0.45);
      c.bezierCurveTo(x - z * 0.7, y + z * 0.55, x - z * 0.95, y - z * 0.3, x, y - z);
      c.moveTo(x - z * 0.08, y + z * 0.4); c.lineTo(x - z * 0.25, y + z * 0.98); c.lineTo(x + z * 0.25, y + z * 0.98); c.lineTo(x + z * 0.08, y + z * 0.4);
    }
  }
  function drawSuit(c, s, x, y, z, col) { suitPath(c, s, x, y, z); c.fillStyle = col || SUITC[s]; c.fill(); }
  const CW = 72, CH = 104;
  function drawCard(g, c, x, y, card, o) {
    o = o || {};
    const k = o.k || 1, w = CW * k, h = CH * k;
    c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot);
    if (o.alpha != null) c.globalAlpha = o.alpha;
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = o.lift ? 16 : 6; c.shadowOffsetY = o.lift ? 8 : 3;
    GK.U.rr(c, -w / 2, -h / 2, w, h, 9 * k);
    if (o.back || !card) {
      const gr = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, '#7b4ae0'); gr.addColorStop(1, '#3b1f8f');
      c.fillStyle = gr; c.fill(); c.shadowColor = 'transparent';
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2 * k; GK.U.rr(c, -w / 2 + 5 * k, -h / 2 + 5 * k, w - 10 * k, h - 10 * k, 6 * k); c.stroke();
      c.strokeStyle = 'rgba(255,220,120,.6)'; c.lineWidth = 2.5 * k;
      c.beginPath(); for (let i = 0; i < 50; i++) { const a = i * 0.4, r = 2 + i * 0.55 * k; const px = Math.cos(a) * r, py = Math.sin(a) * r; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
      c.restore(); return;
    }
    c.fillStyle = o.hl ? '#fffbe6' : '#fffdf8'; c.fill(); c.shadowColor = 'transparent';
    if (card.r === 8) {   // השמינייה המשוגעת: מסגרת קשת
      const rb = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      ['#ff5d8f', '#ffd23f', '#4fd18b', '#4cb3ff', '#9b5de5'].forEach((col, i) => rb.addColorStop(i / 4, col));
      c.strokeStyle = rb; c.lineWidth = 5 * k; GK.U.rr(c, -w / 2 + 3 * k, -h / 2 + 3 * k, w - 6 * k, h - 6 * k, 7 * k); c.stroke();
    } else { c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1; GK.U.rr(c, -w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1, 9 * k); c.stroke(); }
    if (o.hl) { c.strokeStyle = '#ffd23f'; c.lineWidth = 3.5 * k; GK.U.rr(c, -w / 2, -h / 2, w, h, 9 * k); c.stroke(); }
    const col = SUITC[card.s], lab = RANKS[card.r];
    g.text(c, lab, -w / 2 + 14 * k, -h / 2 + 15 * k, { size: 17 * k, weight: 900, color: col, dir: 'ltr' });
    drawSuit(c, card.s, -w / 2 + 14 * k, -h / 2 + 33 * k, 7 * k, col);
    if (card.r === 8) {
      // פרצוף מצחיק על ה-8
      g.text(c, '8', 0, 4 * k, { size: 50 * k, weight: 900, color: col, dir: 'ltr' });
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-5 * k, -10 * k, 4.5 * k, 0, TAU); c.arc(6 * k, -9 * k, 4.5 * k, 0, TAU); c.fill();
      c.fillStyle = '#1b1b2a'; c.beginPath(); c.arc(-4 * k, -9 * k, 2.2 * k, 0, TAU); c.arc(7 * k, -10 * k, 2.2 * k, 0, TAU); c.fill();
    } else if (card.r >= 11) {
      // קלף תמונה: כתר / טבעת / כוכב בעיצוב שלנו
      drawSuit(c, card.s, 0, 10 * k, 18 * k, col);
      c.fillStyle = '#ffd23f'; c.strokeStyle = '#b8860b'; c.lineWidth = 1.5 * k;
      c.beginPath();
      if (card.r === 13) { c.moveTo(-15 * k, -14 * k); c.lineTo(-15 * k, -30 * k); c.lineTo(-7 * k, -21 * k); c.lineTo(0, -33 * k); c.lineTo(7 * k, -21 * k); c.lineTo(15 * k, -30 * k); c.lineTo(15 * k, -14 * k); c.closePath(); }
      else if (card.r === 12) { c.arc(0, -22 * k, 9 * k, 0, TAU); c.moveTo(5 * k, -22 * k); c.arc(0, -22 * k, 5 * k, 0, TAU, true); }
      else { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 5 : 11) * k; c.lineTo(Math.cos(a) * r, -22 * k + Math.sin(a) * r); } c.closePath(); }
      c.fill('evenodd'); c.stroke();
    } else drawSuit(c, card.s, 0, 6 * k, card.r === 1 ? 22 * k : 16 * k, col);
    g.text(c, lab, w / 2 - 14 * k, h / 2 - 15 * k, { size: 15 * k, weight: 900, color: col, dir: 'ltr', alpha: 0.75 });
    if (o.dim) { c.fillStyle = 'rgba(20,20,40,.35)'; GK.U.rr(c, -w / 2, -h / 2, w, h, 9 * k); c.fill(); }
    c.restore();
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'שמיניות משוגעות', help: ['מניחים קלף עם אותה צורה או אותו מספר כמו הקלף העליון בערימה', 'ה-8 הוא קלף קסם: אפשר להניח אותו תמיד, ובוחרים איזו צורה ממשיכה', 'אין קלף מתאים? לוחצים על החפיסה ומושכים קלף. אם הוא מתאים — אפשר להניח אותו', 'מי שנפטר מכל הקלפים מקבל נקודות על הקלפים שנשארו לאחרים (8 = 50, תמונה = 10). הראשון ל-100 מנצח!', 'מקלדת: ← → לבחירה, רווח להנחה, ↓ למשיכה'], helpTouch: ['מניחים קלף עם אותה צורה או אותו מספר כמו הקלף העליון בערימה', 'ה-8 הוא קלף קסם: אפשר להניח אותו תמיד, ובוחרים איזו צורה ממשיכה', 'אין קלף מתאים? נוגעים בחפיסה ומושכים קלף. אם הוא מתאים — אפשר להניח אותו', 'מי שנפטר מכל הקלפים מקבל נקודות על הקלפים שנשארו לאחרים (8 = 50, תמונה = 10). הראשון ל-100 מנצח!'], you: 'אתה', cpuN: 'מחשב {n}', yourTurn: 'התור שלך — הנח קלף או משוך', pTurn: 'התור של {name}', pickSuit: 'איזו צורה ממשיכה?', drew: 'משכת קלף', keep: 'השאר ותעביר ▶', noPlay: 'אין לך קלף מתאים — משוך מהחפיסה', draws: '{name} מושך', crazy: 'שמינייה משוגעת!', nowSuit: 'עכשיו: {s}', s0: 'לבבות', s1: 'יהלומים', s2: 'תלתנים', s3: 'עלים', lastCard: 'קלף אחרון!', out: 'נגמרו הקלפים!', roundWin: '{name} מקבל {n} נקודות', roundTie: 'תיקו — אין נקודות', next: 'לסיבוב הבא ▶', mode_cpu1: 'נגד מחשב', mode_cpu2: 'נגד 2 מחשבים', mode_cpu3: 'נגד 3 מחשבים', cpuWins: '{name} ניצח', goal: 'עד {n}', points: 'הנקודות שלך', deck: 'חפיסה' },
    en: { title: 'Crazy Eights', help: ['Play a card with the same suit or the same number as the top card of the pile', 'An 8 is a magic card: you can always play it, and you choose which suit comes next', 'No matching card? Click the deck to draw one. If it matches, you may play it', 'Whoever runs out of cards scores the cards left in the others’ hands (8 = 50, pictures = 10). First to 100 wins!', 'Keyboard: ← → to choose, Space to play, ↓ to draw'], helpTouch: ['Play a card with the same suit or the same number as the top card of the pile', 'An 8 is a magic card: you can always play it, and you choose which suit comes next', 'No matching card? Tap the deck to draw one. If it matches, you may play it', 'Whoever runs out of cards scores the cards left in the others’ hands (8 = 50, pictures = 10). First to 100 wins!'], you: 'You', cpuN: 'Computer {n}', yourTurn: 'Your turn — play a card or draw', pTurn: "{name}'s turn", pickSuit: 'Which suit comes next?', drew: 'You drew a card', keep: 'Keep it & pass ▶', noPlay: 'No matching card — draw from the deck', draws: '{name} draws', crazy: 'Crazy eight!', nowSuit: 'Now: {s}', s0: 'Hearts', s1: 'Diamonds', s2: 'Clubs', s3: 'Leaves', lastCard: 'Last card!', out: 'Out of cards!', roundWin: '{name} scores {n}', roundTie: 'A tie — no points', next: 'Next round ▶', mode_cpu1: 'Vs 1 computer', mode_cpu2: 'Vs 2 computers', mode_cpu3: 'Vs 3 computers', cpuWins: '{name} wins', goal: 'to {n}', points: 'Your points', deck: 'Deck' },
    ar: { title: 'الثمانيات المجنونة', help: ['ضع ورقة لها الشكل نفسه أو الرقم نفسه مثل الورقة العليا في الكومة', 'الرقم 8 ورقة سحرية: يمكنك وضعها دائماً وتختار الشكل التالي', 'لا توجد ورقة مناسبة؟ انقر على الرزمة واسحب ورقة. إذا ناسبت يمكنك وضعها', 'من يتخلص من كل أوراقه يأخذ نقاط الأوراق الباقية مع الآخرين (8 = 50، الصور = 10). أول من يصل إلى 100 يفوز!', 'لوحة المفاتيح: ← → للاختيار، المسافة للوضع، ↓ للسحب'], helpTouch: ['ضع ورقة لها الشكل نفسه أو الرقم نفسه مثل الورقة العليا في الكومة', 'الرقم 8 ورقة سحرية: يمكنك وضعها دائماً وتختار الشكل التالي', 'لا توجد ورقة مناسبة؟ المس الرزمة واسحب ورقة. إذا ناسبت يمكنك وضعها', 'من يتخلص من كل أوراقه يأخذ نقاط الأوراق الباقية مع الآخرين (8 = 50، الصور = 10). أول من يصل إلى 100 يفوز!'], you: 'أنت', cpuN: 'الكمبيوتر {n}', yourTurn: 'دورك — ضع ورقة أو اسحب', pTurn: 'دور {name}', pickSuit: 'أي شكل يأتي بعد ذلك؟', drew: 'سحبت ورقة', keep: 'احتفظ بها ومرّر ▶', noPlay: 'لا توجد ورقة مناسبة — اسحب من الرزمة', draws: '{name} يسحب', crazy: 'ثمانية مجنونة!', nowSuit: 'الآن: {s}', s0: 'قلوب', s1: 'ماسات', s2: 'سباتي', s3: 'أوراق شجر', lastCard: 'الورقة الأخيرة!', out: 'انتهت الأوراق!', roundWin: '{name} يحصل على {n}', roundTie: 'تعادل — بلا نقاط', next: 'الجولة التالية ▶', mode_cpu1: 'ضد كمبيوتر', mode_cpu2: 'ضد جهازين', mode_cpu3: 'ضد 3 أجهزة', cpuWins: 'فاز {name}', goal: 'حتى {n}', points: 'نقاطك', deck: 'الرزمة' },
    es: { title: 'Ochos Locos', help: ['Juega una carta del mismo palo o del mismo número que la carta de arriba del montón', 'El 8 es mágico: siempre puedes jugarlo y eliges el palo que sigue', '¿No tienes carta que sirva? Haz clic en el mazo y roba una. Si sirve, puedes jugarla', 'Quien se queda sin cartas suma los puntos de las cartas de los demás (8 = 50, figuras = 10). ¡Gana el primero en llegar a 100!', 'Teclado: ← → elegir, Espacio jugar, ↓ robar'], helpTouch: ['Juega una carta del mismo palo o del mismo número que la carta de arriba del montón', 'El 8 es mágico: siempre puedes jugarlo y eliges el palo que sigue', '¿No tienes carta que sirva? Toca el mazo y roba una. Si sirve, puedes jugarla', 'Quien se queda sin cartas suma los puntos de las cartas de los demás (8 = 50, figuras = 10). ¡Gana el primero en llegar a 100!'], you: 'Tú', cpuN: 'Compu {n}', yourTurn: 'Tu turno: juega o roba', pTurn: 'Turno de {name}', pickSuit: '¿Qué palo sigue?', drew: 'Robaste una carta', keep: 'Quedártela y pasar ▶', noPlay: 'No tienes carta que sirva: roba del mazo', draws: '{name} roba', crazy: '¡Ocho loco!', nowSuit: 'Ahora: {s}', s0: 'Corazones', s1: 'Diamantes', s2: 'Tréboles', s3: 'Hojas', lastCard: '¡Última carta!', out: '¡Sin cartas!', roundWin: '{name} suma {n}', roundTie: 'Empate: sin puntos', next: 'Siguiente ronda ▶', mode_cpu1: 'Contra 1 compu', mode_cpu2: 'Contra 2 compus', mode_cpu3: 'Contra 3 compus', cpuWins: 'Gana {name}', goal: 'a {n}', points: 'Tus puntos', deck: 'Mazo' },
    fr: { title: 'Huit Fous', help: ['Pose une carte de la même couleur ou du même nombre que la carte du dessus', 'Le 8 est magique : tu peux toujours le poser, et tu choisis la couleur suivante', 'Aucune carte ne va ? Clique la pioche pour tirer une carte. Si elle va, tu peux la poser', 'Celui qui n’a plus de cartes marque les cartes restées chez les autres (8 = 50, figures = 10). Le premier à 100 gagne !', 'Clavier : ← → choisir, Espace poser, ↓ piocher'], helpTouch: ['Pose une carte de la même couleur ou du même nombre que la carte du dessus', 'Le 8 est magique : tu peux toujours le poser, et tu choisis la couleur suivante', 'Aucune carte ne va ? Touche la pioche pour tirer une carte. Si elle va, tu peux la poser', 'Celui qui n’a plus de cartes marque les cartes restées chez les autres (8 = 50, figures = 10). Le premier à 100 gagne !'], you: 'Toi', cpuN: 'Ordi {n}', yourTurn: 'À toi — pose ou pioche', pTurn: 'Au tour de {name}', pickSuit: 'Quelle couleur ensuite ?', drew: 'Tu as pioché', keep: 'La garder et passer ▶', noPlay: 'Aucune carte ne va — pioche', draws: '{name} pioche', crazy: 'Huit fou !', nowSuit: 'Maintenant : {s}', s0: 'Cœurs', s1: 'Carreaux', s2: 'Trèfles', s3: 'Feuilles', lastCard: 'Dernière carte !', out: 'Plus de cartes !', roundWin: '{name} marque {n}', roundTie: 'Égalité — pas de points', next: 'Manche suivante ▶', mode_cpu1: 'Contre 1 ordi', mode_cpu2: 'Contre 2 ordis', mode_cpu3: 'Contre 3 ordis', cpuWins: '{name} gagne', goal: 'à {n}', points: 'Tes points', deck: 'Pioche' },
    pt: { title: 'Oitos Malucos', help: ['Jogue uma carta do mesmo naipe ou do mesmo número da carta de cima da pilha', 'O 8 é mágico: dá para jogá-lo sempre, e você escolhe o naipe seguinte', 'Não tem carta que sirva? Clique no monte e compre uma. Se servir, pode jogá-la', 'Quem fica sem cartas ganha os pontos das cartas que sobraram com os outros (8 = 50, figuras = 10). Vence quem chegar primeiro a 100!', 'Teclado: ← → escolher, Espaço jogar, ↓ comprar'], helpTouch: ['Jogue uma carta do mesmo naipe ou do mesmo número da carta de cima da pilha', 'O 8 é mágico: dá para jogá-lo sempre, e você escolhe o naipe seguinte', 'Não tem carta que sirva? Toque no monte e compre uma. Se servir, pode jogá-la', 'Quem fica sem cartas ganha os pontos das cartas que sobraram com os outros (8 = 50, figuras = 10). Vence quem chegar primeiro a 100!'], you: 'Você', cpuN: 'Computador {n}', yourTurn: 'Sua vez — jogue ou compre', pTurn: 'Vez de {name}', pickSuit: 'Qual naipe vem agora?', drew: 'Você comprou uma carta', keep: 'Ficar com ela e passar ▶', noPlay: 'Nenhuma carta serve — compre do monte', draws: '{name} compra', crazy: 'Oito maluco!', nowSuit: 'Agora: {s}', s0: 'Copas', s1: 'Ouros', s2: 'Paus', s3: 'Folhas', lastCard: 'Última carta!', out: 'Acabaram as cartas!', roundWin: '{name} ganha {n}', roundTie: 'Empate — sem pontos', next: 'Próxima rodada ▶', mode_cpu1: 'Contra 1 computador', mode_cpu2: 'Contra 2 computadores', mode_cpu3: 'Contra 3 computadores', cpuWins: '{name} venceu', goal: 'até {n}', points: 'Seus pontos', deck: 'Monte' },
    ru: { title: 'Сумасшедшие восьмёрки', help: ['Клади карту той же масти или того же достоинства, что и верхняя карта стопки', 'Восьмёрка — волшебная: её можно положить всегда, и ты выбираешь следующую масть', 'Нечем ходить? Нажми на колоду и возьми карту. Если подходит — можно сразу положить', 'Кто первым избавится от карт, получает очки за карты у других (8 = 50, картинки = 10). Кто первым наберёт 100, побеждает!', 'Клавиатура: ← → выбор, Пробел — положить, ↓ — взять'], helpTouch: ['Клади карту той же масти или того же достоинства, что и верхняя карта стопки', 'Восьмёрка — волшебная: её можно положить всегда, и ты выбираешь следующую масть', 'Нечем ходить? Нажми на колоду и возьми карту. Если подходит — можно сразу положить', 'Кто первым избавится от карт, получает очки за карты у других (8 = 50, картинки = 10). Кто первым наберёт 100, побеждает!'], you: 'Ты', cpuN: 'Компьютер {n}', yourTurn: 'Твой ход — положи или возьми', pTurn: 'Ходит {name}', pickSuit: 'Какая масть дальше?', drew: 'Ты взял карту', keep: 'Оставить и пропустить ▶', noPlay: 'Нечем ходить — возьми из колоды', draws: '{name} берёт карту', crazy: 'Сумасшедшая восьмёрка!', nowSuit: 'Теперь: {s}', s0: 'Червы', s1: 'Бубны', s2: 'Трефы', s3: 'Листья', lastCard: 'Последняя карта!', out: 'Карты кончились!', roundWin: '{name} получает {n}', roundTie: 'Ничья — без очков', next: 'Следующий раунд ▶', mode_cpu1: 'Против 1 компьютера', mode_cpu2: 'Против 2 компьютеров', mode_cpu3: 'Против 3 компьютеров', cpuWins: '{name} победил', goal: 'до {n}', points: 'Твои очки', deck: 'Колода' },
    de: { title: 'Verrückte Achten', help: ['Leg eine Karte mit derselben Farbe oder derselben Zahl wie die oberste Karte ab', 'Die 8 ist eine Zauberkarte: Du kannst sie immer legen und wählst die nächste Farbe', 'Keine passende Karte? Klick auf den Stapel und zieh eine. Passt sie, darfst du sie legen', 'Wer keine Karten mehr hat, bekommt die Punkte der Karten der anderen (8 = 50, Bilder = 10). Wer zuerst 100 hat, gewinnt!', 'Tastatur: ← → wählen, Leertaste legen, ↓ ziehen'], helpTouch: ['Leg eine Karte mit derselben Farbe oder derselben Zahl wie die oberste Karte ab', 'Die 8 ist eine Zauberkarte: Du kannst sie immer legen und wählst die nächste Farbe', 'Keine passende Karte? Tippe auf den Stapel und zieh eine. Passt sie, darfst du sie legen', 'Wer keine Karten mehr hat, bekommt die Punkte der Karten der anderen (8 = 50, Bilder = 10). Wer zuerst 100 hat, gewinnt!'], you: 'Du', cpuN: 'Computer {n}', yourTurn: 'Du bist dran — legen oder ziehen', pTurn: '{name} ist dran', pickSuit: 'Welche Farbe kommt jetzt?', drew: 'Du hast eine Karte gezogen', keep: 'Behalten & weiter ▶', noPlay: 'Nichts passt — zieh vom Stapel', draws: '{name} zieht', crazy: 'Verrückte Acht!', nowSuit: 'Jetzt: {s}', s0: 'Herz', s1: 'Karo', s2: 'Kreuz', s3: 'Blatt', lastCard: 'Letzte Karte!', out: 'Keine Karten mehr!', roundWin: '{name} bekommt {n}', roundTie: 'Unentschieden — keine Punkte', next: 'Nächste Runde ▶', mode_cpu1: 'Gegen 1 Computer', mode_cpu2: 'Gegen 2 Computer', mode_cpu3: 'Gegen 3 Computer', cpuWins: '{name} gewinnt', goal: 'bis {n}', points: 'Deine Punkte', deck: 'Stapel' },
  };

  // ---------- מהלך המשחק ----------
  const MODES = [{ id: 'cpu1', label: 'mode_cpu1' }, { id: 'cpu2', label: 'mode_cpu2' }, { id: 'cpu3', label: 'mode_cpu3' }];
  const nOf = m => ({ cpu1: 2, cpu2: 3, cpu3: 4 }[m] || 2);
  const nameOf = (g, k) => (k ? g.t('cpuN', { n: k }) : g.t('you'));
  const COLS = ['#ffd23f', '#7ee0ff', '#ff9fb4', '#b8f27a'];
  const DECK = { x: 330, y: 270 }, PILE = { x: 450, y: 270 };
  function seat(n, k) {
    if (k === 0) return { x: 400, y: 530, side: 'bottom' };
    if (n === 2) return { x: 400, y: 58, side: 'top' };
    if (n === 3) return k === 1 ? { x: 62, y: 260, side: 'left' } : { x: 738, y: 260, side: 'right' };
    return [null, { x: 62, y: 260, side: 'left' }, { x: 400, y: 58, side: 'top' }, { x: 738, y: 260, side: 'right' }][k];
  }
  function handXY(n, i) { const sp = Math.min(62, 640 / Math.max(1, n)); return { x: 400 + (i - (n - 1) / 2) * sp, y: 530, rot: (i - (n - 1) / 2) * 0.025 }; }
  const SUIT_BTN = [0, 1, 2, 3].map(s => ({ s, x: 400 + (s - 1.5) * 92, y: 280 }));

  function hud(g) {
    const S = g.s;
    const items = S.score.map((v, k) => [nameOf(g, k), String(v), COLS[k]]);
    items.push([g.t('goal', { n: GOAL }), '🏁']);
    items.push([g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]);
    g.hud(items);
  }
  function newMatchRound(g, leader) {
    const S = g.s;
    S.R = newRound(S.n, leader);
    S.phase = 'turn'; S.anim = null; S.plan = null; S.result = null; S.drawn = -1; S.kSel = 0; S.kbd = false; S.kSuit = 0;
    for (let k = 1; k < S.n; k++) { S.minds[k] = S.minds[k] || newMind(g.diff); S.minds[k].lacks = {}; }
    S.dealT = S.t;
    beginTurn(g);
  }
  function beginTurn(g) {
    const S = g.s, R = S.R;
    S.opts = legal(R, R.turn); S.plan = null; S.drawn = -1; S.phase = 'turn'; S.drewOnce = false;
  }
  function nextTurn(g) { const S = g.s; S.R.turn = (S.R.turn + 1) % S.n; beginTurn(g); }
  // מניח קלף (עם אנימציה); suit = הצורה שנבחרה ל-8
  function play(g, k, i, suit) {
    const S = g.s, R = S.R;
    const from = k === 0 ? handXY(R.hands[0].length, i) : seat(S.n, k);
    const c = playCard(R, k, i, suit);
    S.anim = { kind: 'play', card: c, from, to: PILE, t0: S.t, dur: 0.32, k };
    S.phase = 'anim';
  }
  function landed(g) {
    const S = g.s, R = S.R, a = S.anim;
    S.anim = null;
    if (a.kind === 'play') {
      g.sfx('place', { p: 0.9 + Math.random() * 0.2 });
      if (a.card.r === 8) {
        if (!g.demo) { g.float(PILE.x, PILE.y - 80, g.t('crazy'), { color: '#ffd23f', size: 26 }); g.msg(g.t('nowSuit', { s: g.t('s' + R.suit) }), 1200, SUITC[R.suit]); }
        g.burst(PILE.x, PILE.y, { n: 30, color: ['#ff5d8f', '#ffd23f', '#4fd18b', '#4cb3ff', '#9b5de5'], speed: 4.5, life: 36, size: 5 });
        g.sfx('power');
      } else g.burst(PILE.x, PILE.y, { n: 8, color: [SUITC[a.card.s], '#ffffff'], speed: 2, life: 18, size: 3 });
      const left = R.hands[a.k].length;
      if (left === 1 && !g.demo) { const st = seat(S.n, a.k); g.float(st.x, st.y - (a.k ? -60 : 90), g.t('lastCard'), { color: '#ff9fb4', size: 20 }); }
      if (!left) { S.phase = 'wait'; S.waitT = S.t + 0.8; S.after = () => endRound(g); if (!g.demo) g.float(PILE.x, PILE.y - 90, g.t('out'), { color: '#ffd23f', size: 30 }); return; }
      nextTurn(g);
    } else {
      g.sfx('tick');
      const c = a.card, k = a.k;
      if (k === 0) {
        S.drawn = R.hands[0].length - 1;
        S.opts = legal(R, 0).filter(x => x.i === S.drawn);
        if (!S.opts.length) { S.phase = 'wait'; S.waitT = S.t + 0.55; S.after = () => nextTurn(g); }
        else { S.phase = 'turn'; S.drewOnce = true; S.kSel = 0; }
      } else {
        // המחשב משך: אם מתאים — שוקל להניח אותו
        const dec = cpuAfterDraw(R, k, S.minds[k]);
        if (dec) { S.plan = { x: dec.x, suit: dec.suit, at: S.t + Math.max(0.45, dec.wait) }; S.phase = 'turn'; S.opts = [dec.x]; S.drewOnce = true; return; }
        S.phase = 'wait'; S.waitT = S.t + 0.45; S.after = () => nextTurn(g);
      }
    }
  }
  function draw1(g, k) {
    const S = g.s, R = S.R;
    for (let j = 1; j < S.n; j++) if (j !== k && S.minds[j]) noteDraw(S.minds[j], k, R.suit);
    const c = takeCard(R, k);
    if (!c) {   // אין יותר קלפים בכלל: התור עובר
      R.stuck++;
      if (R.stuck >= S.n) { S.phase = 'wait'; S.waitT = S.t + 0.6; S.after = () => endRound(g); return; }
      S.phase = 'wait'; S.waitT = S.t + 0.4; S.after = () => nextTurn(g); return;
    }
    if (k && !g.demo) g.msg(g.t('draws', { name: nameOf(g, k) }), 700);
    S.anim = { kind: 'draw', card: c, from: DECK, to: k === 0 ? handXY(R.hands[0].length, R.hands[0].length - 1) : seat(S.n, k), t0: S.t, dur: 0.3, k };
    S.phase = 'anim';
    g.sfx('whoosh');
  }
  function endRound(g) {
    const S = g.s, R = S.R, res = roundResult(R);
    S.result = res; S.phase = 'result'; S.resT = S.t;
    if (res.winner >= 0) S.score[res.winner] += res.pts;
    if (g.demo) return;
    if (res.winner === 0) { g.sfx('score'); g.burst(400, 480, { n: 30, color: ['#ffd23f', '#ffffff', '#ff9fb4'], speed: 4, life: 40, size: 5 }); }
    else g.sfx('error');
    if (res.winner >= 0 && S.score[res.winner] >= GOAL) {
      S.matchOver = true;
      const txt = S.score.map((v, k) => nameOf(g, k) + ' ' + v).join(' · ');
      g.after(1.6, () => {
        if (res.winner === 0) g.end({ result: 'win', score: S.score[0], scoreLabel: g.t('points'), text: txt });
        else g.end({ result: 'lose', score: null, title: g.t('cpuWins', { name: nameOf(g, res.winner) }), text: txt });
      });
    }
  }
  function nextRound(g) {
    const S = g.s;
    if (S.phase !== 'result' || S.matchOver || S.t - S.resT < 0.6) return;
    newMatchRound(g, S.result.winner >= 0 ? S.result.winner : 0);
  }

  // ----- קלט -----
  const myTurn = g => { const S = g.s; return g.state === 'play' && S.R && S.R.turn === 0 && !S.anim; };
  function tapCard(g, i) {
    const S = g.s, R = S.R;
    if (!myTurn(g) || S.phase !== 'turn') return;
    const x = S.opts.find(o => o.i === i);
    if (!x) { g.sfx('error'); S.nudge = { i, t: 0 }; if (!S.opts.length) g.msg(g.t('noPlay'), 900, '#ffe08a'); return; }
    if (x.c.r === 8 && R.hands[0].length > 1) { S.phase = 'suit'; S.pend = i; S.kSuit = x.c.s; g.sfx('click'); return; }
    play(g, 0, i, x.c.s);
  }
  function tapDeck(g) {
    const S = g.s;
    if (!myTurn(g) || S.phase !== 'turn') return;
    if (S.drewOnce) { nextTurn(g); g.sfx('click'); return; }   // משך כבר: "השאר ותעביר"
    draw1(g, 0);
  }
  function pickSuit(g, s) {
    const S = g.s;
    if (S.phase !== 'suit') return;
    play(g, 0, S.pend, s);
  }
  function stepCpu(g) {
    const S = g.s, R = S.R, k = R.turn;
    if (k === 0 || S.phase !== 'turn' || S.anim) return;
    const mind = S.minds[k];
    if (!S.plan) {
      if (S.drewOnce) { nextTurn(g); return; }
      const ch = cpuChoose(R, k, mind);
      S.plan = ch.x ? { x: ch.x, suit: ch.suit, at: S.t + Math.max(0.5, ch.wait) } : { x: null, at: S.t + Math.max(0.5, ch.wait) };
    } else if (S.t >= S.plan.at) {
      const p = S.plan; S.plan = null;
      if (p.x) play(g, k, p.x.i, p.suit); else draw1(g, k);
    }
  }

  // ---------- ציור ----------
  function drawTable(c) {
    const gr = c.createRadialGradient(400, 280, 60, 400, 300, 520);
    gr.addColorStop(0, '#3a2a7a'); gr.addColorStop(1, '#140d33');
    c.fillStyle = gr; c.fillRect(0, 0, 800, 600);
    c.fillStyle = 'rgba(255,255,255,.04)';
    for (let i = 0; i < 40; i++) { c.beginPath(); c.arc((i * 137) % 800, (i * 89) % 600, 1 + (i % 3), 0, TAU); c.fill(); }
  }
  function drawCenter(g, c, S) {
    const R = S.R;
    // חפיסה
    const n = Math.min(6, Math.ceil(R.draw.length / 6));
    for (let i = 0; i < n; i++) drawCard(g, c, DECK.x - i * 1.5, DECK.y - i * 1.5, null, { back: true });
    if (!R.draw.length) { c.strokeStyle = 'rgba(255,255,255,.25)'; c.setLineDash([6, 6]); GK.U.rr(c, DECK.x - CW / 2, DECK.y - CH / 2, CW, CH, 9); c.stroke(); c.setLineDash([]); }
    g.text(c, String(R.draw.length), DECK.x, DECK.y + CH / 2 + 14, { size: 13, color: 'rgba(255,255,255,.6)' });
    const glow = myTurn(g) && S.phase === 'turn' && !S.opts.length && !S.drewOnce;
    if (glow) { c.strokeStyle = `rgba(255,210,63,${0.5 + 0.4 * Math.sin(S.t * 6)})`; c.lineWidth = 4; GK.U.rr(c, DECK.x - CW / 2 - 6, DECK.y - CH / 2 - 6, CW + 12, CH + 12, 12); c.stroke(); }
    // ערימה: הקלפים האחרונים מעט מסובבים
    const pile = R.disc.slice(-4);
    pile.forEach((card, i) => {
      if (S.anim && S.anim.kind === 'play' && i === pile.length - 1) return;
      drawCard(g, c, PILE.x + ((i * 37) % 7) - 3, PILE.y + ((i * 53) % 7) - 3, card, { rot: (((R.disc.length - pile.length + i) * 47) % 21 - 10) / 100 });
    });
    // הצורה הנוכחית (חשוב אחרי 8)
    const top = R.disc[R.disc.length - 1];
    if (top && top.r === 8) {
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(PILE.x + 78, PILE.y, 26, 0, TAU); c.fill();
      c.strokeStyle = SUITC[R.suit]; c.lineWidth = 3; c.stroke();
      drawSuit(c, R.suit, PILE.x + 78, PILE.y + 1, 14 + Math.sin(S.t * 4) * 1.5);
    }
  }
  function drawHands(g, c, S) {
    const R = S.R, h = R.hands[0], t = S.t;
    const playable = new Set(myTurn(g) && S.phase === 'turn' ? S.opts.map(o => o.i) : []);
    const kI = myTurn(g) && S.kbd && S.phase === 'turn' && S.opts.length ? S.opts[S.kSel % S.opts.length].i : -1;
    const hidden = S.anim && S.anim.kind === 'draw' && S.anim.k === 0 ? h.length - 1 : -1;
    h.forEach((card, i) => {
      if (i === hidden) return;
      const q = handXY(h.length, i), up = playable.has(i);
      let x = q.x;
      if (S.nudge && S.nudge.i === i) x += Math.sin(S.nudge.t * 1.4) * 5 * (1 - S.nudge.t / 18);
      const lift = (up ? 14 : 0) + (kI === i ? 10 : 0) + (S.phase === 'suit' && S.pend === i ? 24 : 0) + (i === S.drawn ? 6 + Math.sin(t * 5) * 3 : 0);
      drawCard(g, c, x, q.y - lift, card, { rot: q.rot, hl: kI === i || i === S.drawn && up, dim: myTurn(g) && S.phase === 'turn' && !up, lift: up ? 1 : 0 });
    });
    for (let k = 1; k < S.n; k++) {
      const st = seat(S.n, k), hk = R.hands[k], show = S.phase === 'result', vert = st.side !== 'top';
      const sp = Math.min(22, 260 / Math.max(1, hk.length));
      hk.forEach((card, i) => {
        const off = (i - (hk.length - 1) / 2) * sp;
        drawCard(g, c, vert ? st.x : st.x + off, vert ? st.y + off : st.y, card, { back: !show, k: 0.62, rot: vert ? Math.PI / 2 : 0 });
      });
      const on = R.turn === k && S.phase !== 'result';
      const lx = st.side === 'left' ? 74 : st.side === 'right' ? 726 : 400, ly = st.side === 'top' ? 112 : 420;
      c.fillStyle = on ? COLS[k] : 'rgba(0,0,0,.4)'; GK.U.rr(c, lx - 62, ly - 13, 124, 26, 13); c.fill();
      g.text(c, nameOf(g, k) + ' · ' + hk.length + (S.plan && on ? ' 💭' : ''), lx, ly, { size: 13, color: on ? '#1b1b2a' : '#fff', maxW: 116 });
    }
  }
  function drawUi(g, c, S) {
    const R = S.R;
    if (S.phase === 'suit') {
      c.fillStyle = 'rgba(10,6,30,.78)'; GK.U.rr(c, 200, 200, 400, 150, 20); c.fill();
      g.text(c, g.t('pickSuit'), 400, 226, { size: 20, color: '#fff' });
      SUIT_BTN.forEach(b => {
        const on = S.kbd && S.kSuit === b.s;
        c.fillStyle = on ? '#fff7d0' : '#fffdf8'; GK.U.rr(c, b.x - 38, b.y - 30, 76, 72, 16); c.fill();
        if (on) { c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.stroke(); }
        drawSuit(c, b.s, b.x, b.y + 4, 22 + (on ? 3 * Math.sin(S.t * 6) : 0));
      });
      return;
    }
    if (S.phase === 'result' && S.result) {
      const res = S.result;
      c.fillStyle = 'rgba(10,6,30,.84)'; GK.U.rr(c, 210, 160, 380, 200, 22); c.fill();
      c.strokeStyle = 'rgba(255,210,63,.5)'; c.lineWidth = 2; c.stroke();
      g.text(c, g.t('out'), 400, 194, { size: 26, color: '#ffd23f' });
      g.text(c, res.winner >= 0 ? g.t('roundWin', { name: nameOf(g, res.winner), n: res.pts }) : g.t('roundTie'), 400, 234, { size: 20, maxW: 350 });
      g.text(c, S.score.map((v, k) => nameOf(g, k) + ' ' + v).join('  ·  '), 400, 270, { size: 15, color: '#dde', maxW: 360 });
      if (!S.matchOver) { c.fillStyle = '#ffd23f'; GK.U.rr(c, 310, 300, 180, 44, 14); c.fill(); g.text(c, g.t('next'), 400, 322, { size: 19, color: '#1b1b2a' }); }
      return;
    }
    const k = R.turn;
    let s = k ? g.t('pTurn', { name: nameOf(g, k) }) : S.drewOnce ? g.t('drew') : S.opts.length ? g.t('yourTurn') : g.t('noPlay');
    c.fillStyle = 'rgba(0,0,0,.4)'; GK.U.rr(c, 250, 380, 300, 32, 16); c.fill();
    c.fillStyle = COLS[k]; c.beginPath(); c.arc(268, 396, 6, 0, TAU); c.fill();
    g.text(c, s, 408, 396, { size: 15, maxW: 260 });
    if (k === 0 && S.drewOnce && S.phase === 'turn') {
      c.fillStyle = '#ffd23f'; GK.U.rr(c, DECK.x - 95, DECK.y + 74, 190, 36, 12); c.fill();
      g.text(c, g.t('keep'), DECK.x, DECK.y + 92, { size: 15, color: '#1b1b2a' });
    }
  }

  GK.register('crazy-eights', {
    w: 800, h: 600, bg: '#140d33', accent: '#ffd23f',
    modes: MODES,
    diffs: true, diffDefault: 0,
    text: TEXT,

    init(g) {
      const n = nOf(g.mode || 'cpu1');
      const S = g.s = { n, score: new Array(n).fill(0), minds: {}, t: 0, matchOver: false, opts: [] };
      if (g.demo) {
        S.R = newRound(n, 0, GK.U.seeded(5));
        for (let j = 0; j < 3; j++) { const k = S.R.turn, os = legal(S.R, k); if (os.length) playCard(S.R, k, os[0].i, os[0].c.s); S.R.turn = (k + 1) % n; }
        S.R.turn = 0; S.phase = 'show';
        return;
      }
      newMatchRound(g, 0);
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
      if (S.phase === 'suit') {
        const d = (g.hit('ArrowRight') ? 1 : 0) - (g.hit('ArrowLeft') ? 1 : 0);
        if (d) { S.kbd = true; S.kSuit = (S.kSuit + d + 4) % 4; g.sfx('tick'); }
        for (let s = 0; s < 4; s++) if (g.hit('Digit' + (s + 1))) pickSuit(g, s);
        if (g.hit('Space') || g.hit('Enter')) pickSuit(g, S.kSuit);
      } else if (myTurn(g) && S.phase === 'turn') {
        const d = (g.hit('ArrowRight') ? 1 : 0) - (g.hit('ArrowLeft') ? 1 : 0);
        if (d && S.opts.length) { S.kbd = true; S.kSel = (S.kSel + d + S.opts.length) % S.opts.length; g.sfx('tick'); }
        if (g.hit('ArrowDown') || g.hit('KeyD')) tapDeck(g);
        else if ((g.hit('Space') || g.hit('Enter'))) { S.kbd = true; if (S.opts.length) tapCard(g, S.opts[S.kSel % S.opts.length].i); else tapDeck(g); }
      }
      hud(g);
    },

    bot(g) {
      const S = g.s;
      S.botT = (S.botT || 0) + 1;
      if (S.phase === 'result') { if (S.botT > 50) { S.botT = 0; nextRound(g); } return; }
      if (S.phase === 'suit') { if (S.botT > 20) { S.botT = 0; pickSuit(g, S.R.hands[0].length ? S.R.hands[0][0].s : 0); } return; }
      if (!myTurn(g) || S.phase !== 'turn' || S.botT < 25) return;
      S.botT = 0;
      if (!S.opts.length) { tapDeck(g); return; }
      const ch = cpuChoose(S.R, 0, { L: LEVELS[1], H: null, lacks: {} });
      if (S.drewOnce && !S.opts.some(o => o.i === ch.x.i)) { tapCard(g, S.opts[0].i); return; }
      tapCard(g, ch.x.i);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.R || type !== 'down') return;
      S.kbd = false;
      if (S.phase === 'result') { nextRound(g); return; }
      if (S.phase === 'suit') { for (const b of SUIT_BTN) if (Math.abs(p.x - b.x) < 40 && Math.abs(p.y - b.y - 6) < 40) { pickSuit(g, b.s); return; } return; }
      if (!myTurn(g) || S.phase !== 'turn') return;
      if (Math.abs(p.x - DECK.x) < CW / 2 + 8 && Math.abs(p.y - DECK.y) < CH / 2 + 8) { tapDeck(g); return; }
      if (S.drewOnce && Math.abs(p.x - DECK.x) < 95 && Math.abs(p.y - DECK.y - 92) < 20) { tapDeck(g); return; }
      const h = S.R.hands[0];
      for (let i = h.length - 1; i >= 0; i--) {   // הקלף העליון (הימני) קודם
        const q = handXY(h.length, i), sp = Math.min(62, 640 / Math.max(1, h.length));
        const lift = S.opts.some(o => o.i === i) ? 14 : 0;
        if (p.x >= q.x - CW / 2 && p.x <= q.x - CW / 2 + (i === h.length - 1 ? CW : Math.max(sp, 18)) && Math.abs(p.y - (q.y - lift)) < CH / 2 + 6) { tapCard(g, i); return; }
      }
    },

    draw(g, ctx) {
      const S = g.s;
      drawTable(ctx);
      if (!S.R) return;
      drawCenter(g, ctx, S);
      drawHands(g, ctx, S);
      const a = S.anim;
      if (a) {
        const e = Math.min(1, (S.t - a.t0) / a.dur), k = GK.U.ease.out(e);
        drawCard(g, ctx, a.from.x + (a.to.x - a.from.x) * k, a.from.y + (a.to.y - a.from.y) * k - Math.sin(e * Math.PI) * 40, a.card, { back: a.kind === 'draw' && a.k !== 0, rot: (1 - k) * 0.5, lift: 1, k: a.k && a.kind === 'play' ? 0.7 + 0.3 * k : 1 });
      }
      drawUi(g, ctx, S);
    },

    cover(ctx, w, h, k) {
      const gr = ctx.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.7);
      gr.addColorStop(0, '#4a33a0'); gr.addColorStop(1, '#120a30');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      const fan = [{ r: 5, s: 0 }, { r: 12, s: 3 }, { r: 8, s: 1 }, { r: 1, s: 2 }, { r: 13, s: 0 }];
      fan.forEach((card, i) => drawCard(k, ctx, w * 0.34 + (i - 2) * 70, h * 0.62 + Math.abs(i - 2) * 14, card, { k: 1.9, rot: (i - 2) * 0.22, lift: 1 }));
      // שמינייה משוגעת גדולה קופצת
      for (let i = 0; i < 30; i++) { const a = i * 2.39, r = 50 + (i * 31) % 150; ctx.fillStyle = ['#ff5d8f', '#ffd23f', '#4fd18b', '#4cb3ff', '#9b5de5'][i % 5]; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(w * 0.74 + Math.cos(a) * r, h * 0.45 + Math.sin(a) * r * 0.8, 3 + (i % 3) * 2, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      drawCard(k, ctx, w * 0.74, h * 0.45, { r: 8, s: 3 }, { k: 2.6, rot: 0.15, lift: 1 });
    },

    dev: { imagine, newRound, legal, playCard, takeCard, cpuAfterDraw, roundResult, cpuChoose, newMind, noteDraw, bestSuit, LEVELS, W_MID, canPlay, handValue },
  });
})();
