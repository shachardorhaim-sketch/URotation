// ============================================================
//  שש-בש — משחק 2D של URotation (המנוע: g2d/kit.js)
//  המשחק הקלאסי (נחלת הכלל): 15 כלים לכל צד, שתי קוביות, אכילה, בר והוצאה הביתה.
//  נגד המחשב (3 רמות) או 2 שחקנים על אותו מכשיר. בלי קוביית הכפלה.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;

  // ---------- חוקים ----------
  // מצב: c[p][k] = כמה כלים יש לשחקן p במרחק k מהבית שלו (1..24); 25 = על הבר; 0 = כבר בחוץ.
  // שחקן 0 (שמנת) זז מ-24 ל-1, שחקן 1 (פטל) הפוך; נקודה k של אחד היא נקודה 25-k של השני.
  function newState() {
    const c = [new Int8Array(26), new Int8Array(26)];
    for (const p of [0, 1]) { c[p][24] = 2; c[p][13] = 5; c[p][8] = 3; c[p][6] = 5; }
    return { c };
  }
  const clone = s => ({ c: [s.c[0].slice(), s.c[1].slice()] });
  const idxOf = (p, k) => (p === 0 ? k - 1 : 24 - k);   // מספר הנקודה על הלוח (0..23)
  const pipOf = (p, i) => (p === 0 ? i + 1 : 24 - i);
  const keyOf = s => s.c[0].join(',') + '|' + s.c[1].join(',');
  function allHome(s, p) { const c = s.c[p]; for (let k = 7; k <= 25; k++) if (c[k]) return false; return true; }
  function highest(s, p) { const c = s.c[p]; for (let k = 25; k >= 1; k--) if (c[k]) return k; return 0; }
  function pipCount(s, p) { const c = s.c[p]; let n = 0; for (let k = 1; k <= 25; k++) n += k * c[k]; return n; }
  // לאן מגיע כלי מ-f עם קובייה d (0 = יוצא הביתה), או -1 אם אסור
  function target(s, p, f, d) {
    const c = s.c[p], o = s.c[1 - p];
    if (!c[f] || (c[25] && f !== 25)) return -1;
    const t = f - d;
    if (t >= 1) return o[25 - t] >= 2 ? -1 : t;
    if (!allHome(s, p)) return -1;
    if (t === 0) return 0;
    return highest(s, p) === f ? 0 : -1;
  }
  function apply(s, p, f, t) {
    const c = s.c[p], o = s.c[1 - p];
    let hit = false;
    c[f]--;
    if (t >= 1) { if (o[25 - t] === 1) { o[25 - t] = 0; o[25]++; hit = true; } c[t]++; } else c[0]++;
    return hit;
  }
  const without = (arr, i) => arr.slice(0, i).concat(arr.slice(i + 1));
  // כמה קוביות אפשר לשחק לכל היותר (בדאבל: לפי סדר מקורות יורד, אותן תוצאות בפחות חיפוש)
  function maxDepth(s, p, dice, lastF) {
    if (!dice.length) return 0;
    const dbl = dice.length > 2 || (dice.length === 2 && dice[0] === dice[1]);
    let best = 0;
    const tried = [];
    for (let i = 0; i < dice.length; i++) {
      const d = dice[i];
      if (tried.includes(d)) continue;
      tried.push(d);
      const rest = without(dice, i);
      for (let f = 25; f >= 1; f--) {
        if (dbl && lastF != null && f > lastF) continue;
        const t = target(s, p, f, d);
        if (t < 0) continue;
        const s2 = clone(s); apply(s2, p, f, t);
        const v = 1 + maxDepth(s2, p, rest, dbl ? f : null);
        if (v > best) { best = v; if (best === dice.length) return best; }
      }
    }
    return best;
  }
  // מידע על התור: כמה קוביות חובה לשחק, ואם רק אחת — איזו (את הגבוהה, אם אפשר)
  function turnInfo(s, p, dice) {
    const maxLen = maxDepth(s, p, dice);
    let force = null;
    if (maxLen === 1 && dice.length === 2 && dice[0] !== dice[1]) {
      const hi = Math.max(dice[0], dice[1]), lo = Math.min(dice[0], dice[1]);
      let can = false;
      for (let f = 25; f >= 1 && !can; f--) if (target(s, p, f, hi) >= 0) can = true;
      force = can ? hi : lo;
    }
    return { maxLen, force };
  }
  // המהלכים הבודדים שמותר לעשות עכשיו (כך שעדיין אפשר להשלים את כל הקוביות שחובה)
  function legalNow(s, p, left, need, force) {
    const out = [];
    if (need <= 0) return out;
    const tried = [];
    for (let i = 0; i < left.length; i++) {
      const d = left[i];
      if (tried.includes(d) || (force != null && d !== force)) continue;
      tried.push(d);
      const rest = without(left, i);
      for (let f = 25; f >= 1; f--) {
        const t = target(s, p, f, d);
        if (t < 0) continue;
        const s2 = clone(s); apply(s2, p, f, t);
        if (1 + maxDepth(s2, p, rest) >= need) out.push({ f, t, d });
      }
    }
    return out;
  }
  // כל המצבים השונים שאפשר להגיע אליהם בתור (בשביל המחשב)
  function genPlays(s, p, dice) {
    const { maxLen, force } = turnInfo(s, p, dice);
    const out = new Map();
    if (!maxLen) return [];
    const dbl = dice[0] === dice[1];
    const rec = (st, left, moves, lastF) => {
      if (moves.length === maxLen) { const k = keyOf(st); if (!out.has(k)) out.set(k, { moves: moves.slice(), s: st }); return; }
      const tried = [];
      for (let i = 0; i < left.length; i++) {
        const d = left[i];
        if (tried.includes(d) || (force != null && d !== force)) continue;
        tried.push(d);
        for (let f = 25; f >= 1; f--) {
          if (dbl && lastF != null && f > lastF) continue;
          const t = target(st, p, f, d);
          if (t < 0) continue;
          const s2 = clone(st), hit = apply(s2, p, f, t);
          if (maxLen - moves.length - 1 > maxDepth(s2, p, without(left, i), dbl ? f : null)) continue;
          moves.push({ f, t, d, hit });
          rec(s2, without(left, i), moves, dbl ? f : null);
          moves.pop();
        }
      }
    };
    rec(s, dice.slice(), [], null);
    return [...out.values()];
  }
  function diceList(a, b) { return a === b ? [a, a, a, a] : [a, b]; }

  // ---------- הערכת מצב (בשביל המחשב ובשביל ה"ילד" של בדיקות האיזון) ----------
  // כמה זריקות מתוך 36 פוגעות ישירות בכלי בודד במרחק d (בלי חסימות)
  const SHOT = [0, 11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 1];
  // ערך של נקודה סגורה (2+ כלים) לפי המרחק שלה מהבית, ביחידות של "צעדים"
  const PT = [0, 3, 4, 6, 9, 11, 9, 8, 4, 2, 2, 1, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 3, 5, 5, 3, 3, 3];
  function shotsAt(s, p, k) {
    const o = s.c[1 - p];
    let mx = 0, sum = 0;
    for (let j = 1; j <= 25; j++) {
      if (!o[j]) continue;
      const m = 25 - j, d = k - m;   // הכלי של היריב נמצא אצלי ב-m (הבר = 0) וזז קדימה אליי
      if (d < 1 || d > 24) continue;
      const v = SHOT[d];
      sum += v; if (v > mx) mx = v;
    }
    return Math.min(36, mx + 0.5 * (sum - mx));
  }
  // W: משקלים של הרמה. גבוה = טוב לשחקן p
  function evaluate(s, p, W) {
    const c = s.c[p], o = s.c[1 - p];
    const my = pipCount(s, p), op = pipCount(s, 1 - p);
    let v = (op - my) * W.pip + c[0] * W.off;
    const contact = highest(s, p) > 25 - highest(s, 1 - p);
    if (!contact) {
      // מרוץ: רק צעדים ויציאות; כלים שנערמים על נקודה 1–2 מבזבזים זריקות
      return v + (op - my) * 0.5 + c[0] * 1.5 - (c[1] + c[2]) * 0.3;
    }
    let run = 0, prime = 0, home = 0;
    for (let k = 1; k <= 24; k++) {
      const n = c[k];
      if (n >= 2) {
        v += PT[k] * W.pt;
        if (n > 3) v -= (n - 3) * W.stack;
        if (k <= 6) home++;
        run++; if (run > prime) prime = run;
      } else run = 0;
      if (n === 1) v -= W.blot * shotsAt(s, p, k) / 36 * (25 - k + 6);
    }
    if (prime >= 3) v += W.prime * Math.pow(prime - 2, 1.5);
    v += o[25] * (W.hit + W.close * home);
    return v;
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(מספר המהלכים השונים) — יותר אפשרויות = יותר זמן; מהלך יחיד = הפסקה קצרה; אף פעם לא מיד.
  // מה הוא רואה: כל מהלך אפשרי (תוצאה שונה של התור) הוא מגלה אחרי זמן אקראי — בממוצע H.glance כפול view של הרמה,
  // ויותר כשהמהלך מזיז הרבה כלים שונים (קשה לראות אותו בראש). הוא בוחר רק מבין המהלכים שגילה עד שסיים לחשוב.
  // את המהלכים שגילה הוא שופט בעין של הרמה (W) ועם טעות בהערכה (noise, ביחידות של צעדים, דרך H.gauss()).
  // רמות (נמדדו מול "ילד" = Human(0.6) עם המשקלים של הבינוני, 1000 משחקים, ראה tools/b2a/bg-sim.js):
  // קל = מתחיל שאוהב לאכול ולרוץ קדימה וכמעט לא רואה סכנה (הילד מנצח ~75%); בינוני = שחקן רגיל (~50%);
  // קשה = שחקן חזק שרואה יותר מהלכים ושופט מדויק יותר (~30%). מחשב מול מחשב: בינוני מנצח קל ~75%, קשה מנצח בינוני ~70%.
  const W_FULL = { pip: 1, off: 1, pt: 1, stack: 1.5, blot: 1, prime: 4, hit: 6, close: 1.5 };
  const LEVELS = [
    { w: { pip: 1, off: 1, pt: 0.5, stack: 0.5, blot: 0.5, prime: 1, hit: 10, close: 0.5 }, noise: 5.5, view: 2 },
    { w: W_FULL, noise: 6, view: 1.2 },
    { w: W_FULL, noise: 4, view: 0.8 },
  ];
  const QUICK = { base: 0.2, max: 0.9 };
  function newMind(diff, seed, skill, level) {
    const HB = window.HumanBot;
    return { L: level || LEVELS[diff], H: HB ? new HB.Human(skill != null ? skill : HB.Human.SKILLS[diff], seed) : null };
  }
  function cpuPlan(s, p, dice, mind) {
    const plays = genPlays(s, p, dice), H = mind.H, L = mind.L, n = plays.length;
    if (!n) return { moves: [], wait: H ? H.ponder(1, QUICK) : 0.6 };
    if (!H) {   // בלי HumanBot: הערכה עם קצת רעש
      let best = plays[0], bv = -1e9;
      for (const pl of plays) { const v = evaluate(pl.s, p, L.w) + (Math.random() - 0.5) * L.noise * 2; if (v > bv) { bv = v; best = pl; } }
      return { moves: best.moves, wait: 0.9 };
    }
    const T = n > 1 ? H.ponder(n) : H.ponder(1, QUICK);
    const looks = plays.map(pl => ({ pl, t: H.exponential(H.glance * L.view * new Set(pl.moves.map(m => m.f)).size) }));
    looks.sort((a, b) => a.t - b.t);
    let best = null, bv = -1e9;
    looks.forEach((x, i) => {
      if (i > 0 && x.t > T) return;
      const v = evaluate(x.pl.s, p, L.w) + L.noise * H.gauss();
      if (v > bv) { bv = v; best = x.pl; }
    });
    return { moves: best.moves, wait: T };
  }

  // ---------- פריסה ----------
  const FR = 14, LX = 62, PW = 46, BARW = 46, TOP = 30, BOT = 502, PH = 200, R = 21;
  const RX = LX + PW * 6 + BARW;            // תחילת החצי הימני
  const BAR_X = LX + PW * 6;                 // תחילת הבר
  const IN_R = RX + PW * 6;                  // הקצה הימני של הלוח
  const TRAY = { x: IN_R + FR + 12, y: TOP, w: 64, h: BOT - TOP };
  const MIDY = (TOP + BOT) / 2;
  const BTN_ROLL = { x: LX + PW * 3, y: MIDY, w: 150, h: 54 };
  const BTN_UNDO = { x: 92, y: 556, w: 120, h: 44 };
  function colX(i) {   // מרכז הנקודה i (0..23)
    const col = i < 12 ? 11 - i : i - 12;   // 0..11 משמאל לימין
    return col < 6 ? LX + PW * col + PW / 2 : RX + PW * (col - 6) + PW / 2;
  }
  const isTop = i => i >= 12;
  function checkerPos(i, n, j) {   // מרכז הכלי ה-j מתוך n בנקודה i
    const step = n > 5 ? (PH + 22 - 2 * R) / (n - 1) : 2 * R;
    const y = isTop(i) ? TOP + R + j * step : BOT - R - j * step;
    return { x: colX(i), y };
  }
  function barPos(p, j) { return { x: BAR_X + BARW / 2, y: p === 0 ? MIDY - 46 - j * 30 : MIDY + 46 + j * 30 }; }
  function offPos(p, j) { return { x: TRAY.x + TRAY.w / 2, y: p === 1 ? TRAY.y + 10 + j * 13 : TRAY.y + TRAY.h - 10 - j * 13 }; }
  // איפה כלי של p בנקודה k (25 = בר, 0 = בחוץ) מצויר, אם הוא ה-j בערימה
  function spotPos(s, p, k, j) {
    if (k === 25) return barPos(p, j);
    if (k === 0) return offPos(p, j);
    const i = idxOf(p, k), n = s.c[p][k];
    return checkerPos(i, Math.max(n, j + 1), j);
  }
  function hitTest(x, y) {   // מחזיר נקודה פיזית 0..23, 'bar', 'off' או null
    if (x >= TRAY.x - 6 && x <= TRAY.x + TRAY.w + 6 && y >= TRAY.y && y <= TRAY.y + TRAY.h) return 'off';
    if (x >= BAR_X && x < RX && y >= TOP && y <= BOT) return 'bar';
    let col = -1;
    if (x >= LX && x < BAR_X) col = Math.floor((x - LX) / PW);
    else if (x >= RX && x < IN_R) col = 6 + Math.floor((x - RX) / PW);
    if (col < 0 || y < TOP || y > BOT) return null;
    return y < MIDY ? 12 + col : 11 - col;
  }
  const inBtn = (b, x, y) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2;

  // ---------- צבעים וציור ----------
  const SKIN = [
    { fill: '#f6eedb', dark: '#c9b48a', rim: '#e0b84a', ink: '#5a4520' },
    { fill: '#c23a5b', dark: '#7a1631', rim: '#ff9fb4', ink: '#ffe3ea' },
  ];
  function drawChecker(c, x, y, p, o) {
    o = o || {};
    const k = SKIN[p], r = o.r || R;
    c.save();
    if (o.alpha != null) c.globalAlpha = o.alpha;
    if (o.lift) { c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 8 * o.lift; }
    c.beginPath(); c.arc(x, y + 2, r, 0, TAU); c.fillStyle = k.dark; c.fill();
    c.shadowColor = 'transparent';
    const gr = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, k.fill); gr.addColorStop(1, k.dark);
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = gr; c.fill();
    c.lineWidth = r * 0.12; c.strokeStyle = k.rim;
    c.beginPath(); c.arc(x, y, r * 0.62, 0, TAU); c.stroke();
    c.fillStyle = k.rim; c.beginPath(); c.arc(x, y, r * 0.18, 0, TAU); c.fill();
    c.restore();
  }
  function drawDie(c, x, y, s, v, o) {
    o = o || {};
    c.save();
    c.translate(x, y); c.rotate(o.rot || 0);
    if (o.alpha != null) c.globalAlpha = o.alpha;
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
    GK.U.rr(c, -s / 2, -s / 2, s, s, s * 0.2);
    const gr = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    gr.addColorStop(0, o.used ? '#9aa0a8' : '#ffffff'); gr.addColorStop(1, o.used ? '#6c727a' : '#e4e7ef');
    c.fillStyle = gr; c.fill();
    c.shadowColor = 'transparent';
    c.fillStyle = o.used ? '#3d4249' : '#1d2433';
    const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v] || [];
    for (const [a, b] of P) { c.beginPath(); c.arc(a * s * 0.26, b * s * 0.26, s * 0.09, 0, TAU); c.fill(); }
    c.restore();
  }
  function drawBoard(g, c, S) {
    // מסגרת עץ
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 24; c.shadowOffsetY = 8;
    GK.U.rr(c, LX - FR, TOP - FR, IN_R - LX + FR * 2, BOT - TOP + FR * 2, 16);
    const wood = c.createLinearGradient(0, TOP, 0, BOT);
    wood.addColorStop(0, '#8a5a2b'); wood.addColorStop(0.5, '#6b4220'); wood.addColorStop(1, '#4e2e14');
    c.fillStyle = wood; c.fill();
    GK.U.rr(c, TRAY.x - 8, TRAY.y - FR, TRAY.w + 16, TRAY.h + FR * 2, 14); c.fill();
    c.restore();
    // לבד
    for (const x0 of [LX, RX]) {
      const fel = c.createLinearGradient(x0, TOP, x0, BOT);
      fel.addColorStop(0, '#17463d'); fel.addColorStop(0.5, '#1f5a4e'); fel.addColorStop(1, '#17463d');
      c.fillStyle = fel; c.fillRect(x0, TOP, PW * 6, BOT - TOP);
    }
    c.fillStyle = '#3c2412'; c.fillRect(BAR_X, TOP - FR, BARW, BOT - TOP + FR * 2);
    c.fillStyle = 'rgba(255,220,160,.08)'; c.fillRect(BAR_X + BARW / 2 - 2, TOP - FR, 4, BOT - TOP + FR * 2);
    c.fillStyle = '#123a32'; GK.U.rr(c, TRAY.x, TRAY.y, TRAY.w, TRAY.h, 8); c.fill();
    c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(TRAY.x + 6, MIDY - 1, TRAY.w - 12, 2);
    // משולשים
    for (let i = 0; i < 24; i++) {
      const x = colX(i), top = isTop(i), y0 = top ? TOP : BOT, y1 = top ? TOP + PH : BOT - PH;
      const col = (i % 2 === 0) ? ['#f0dcae', '#cdb07a'] : ['#3fa39a', '#24726b'];
      const gr = c.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
      c.beginPath(); c.moveTo(x - PW / 2 + 2, y0); c.lineTo(x + PW / 2 - 2, y0); c.lineTo(x, y1); c.closePath();
      c.fillStyle = gr; c.fill();
      // מספרים קטנים (מנקודת המבט של שחקן 0)
      g.text(c, String(i + 1), x, top ? TOP - 7 : BOT + 7, { size: 10, weight: 700, color: 'rgba(255,230,190,.55)' });
    }
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'שש-בש', help: ['הטל קוביות (רווח או כפתור), ואז הזז כלים לפי המספרים — לוחצים על כלי ואז על הנקודה המסומנת', 'אתה בשמנת: הכלים זזים נגד כיוון השעון אל הבית בפינה הימנית למטה', 'כלי בודד נאכל אם היריב נוחת עליו! הוא עולה לבר וצריך להיכנס מחדש מבית היריב', 'נקודה עם 2 כלים ומעלה סגורה ליריב', 'כשכל ה-15 בבית — מוציאים אותם. הראשון שמוציא את כולם מנצח', 'דאבל = 4 מהלכים. מקלדת: חצים לבחירה, רווח/Enter לאישור, U לביטול'], helpTouch: ['לחץ "הטל", ואז גע בכלי ובנקודה המסומנת (או גרור)', 'אתה בשמנת: הכלים זזים נגד כיוון השעון אל הבית בפינה הימנית למטה', 'כלי בודד נאכל אם היריב נוחת עליו! הוא עולה לבר וצריך להיכנס מחדש', 'נקודה עם 2 כלים ומעלה סגורה ליריב', 'כשכל ה-15 בבית — מוציאים אותם. הראשון שמוציא את כולם מנצח'], you: 'אתה', roll: '🎲 הטל', yourTurn: 'התור שלך — הטל את הקוביות!', pick: 'בחר כלי והזז אותו', pTurn: 'התור של {name}', pRoll: '{name} — הטל את הקוביות', thinking: 'המחשב חושב…', noMoves: 'אין מהלך אפשרי — התור עובר', hit: 'נאכל!', home: 'הביתה!', opening: 'כל צד מטיל קובייה — הגבוה מתחיל', starts: '{name} מתחיל!', tie: 'שוויון — מטילים שוב', undo: '↶ בטל', mars: 'מארס! ניצחון כפול', marsT: 'מארס טורקי! ניצחון משולש', cpuWins: 'המחשב ניצח', off: 'בחוץ', barFirst: 'קודם מכניסים את הכלי שעל הבר!', winPts: 'נקודות', light: 'שמנת', dark: 'פטל' },
    en: { title: 'Backgammon', help: ['Roll the dice (Space or the button), then move checkers by the numbers — click a checker, then a marked point', 'You are cream: your checkers travel counter-clockwise to your home in the bottom-right corner', 'A single checker gets hit if the rival lands on it! It goes to the bar and must re-enter from the rival’s home', 'A point with 2 or more checkers is closed to the rival', 'When all 15 are home, bear them off. First to bear off all of them wins', 'Doubles = 4 moves. Keyboard: arrows to choose, Space/Enter to confirm, U to undo'], helpTouch: ['Tap "Roll", then tap a checker and a marked point (or drag)', 'You are cream: your checkers travel counter-clockwise to your home in the bottom-right corner', 'A single checker gets hit if the rival lands on it! It goes to the bar and must re-enter', 'A point with 2 or more checkers is closed to the rival', 'When all 15 are home, bear them off. First to bear off all of them wins'], you: 'You', roll: '🎲 Roll', yourTurn: 'Your turn — roll the dice!', pick: 'Pick a checker and move it', pTurn: "{name}'s turn", pRoll: '{name} — roll the dice', thinking: 'Computer is thinking…', noMoves: 'No legal move — turn passes', hit: 'Hit!', home: 'Home!', opening: 'Each side rolls one die — higher starts', starts: '{name} starts!', tie: 'A tie — roll again', undo: '↶ Undo', mars: 'Gammon! Double win', marsT: 'Backgammon! Triple win', cpuWins: 'The computer wins', off: 'Off', barFirst: 'Bring in the checker on the bar first!', winPts: 'Points', light: 'Cream', dark: 'Berry' },
    ar: { title: 'طاولة الزهر', help: ['ارمِ النردين (المسافة أو الزر)، ثم حرّك القطع حسب الأرقام — انقر قطعة ثم نقطة مُعلَّمة', 'أنت الكريمي: قطعك تتحرك عكس عقارب الساعة إلى بيتك في الزاوية اليمنى السفلى', 'القطعة الوحيدة تُضرب إذا نزل عليها الخصم! تذهب إلى الحاجز وتدخل من جديد من بيت الخصم', 'النقطة التي عليها قطعتان أو أكثر مغلقة أمام الخصم', 'عندما تصل القطع الـ15 إلى البيت أخرجها. أول من يُخرج كل قطعه يفوز', 'الدوبل = 4 حركات. لوحة المفاتيح: الأسهم للاختيار، المسافة/Enter للتأكيد، U للتراجع'], helpTouch: ['المس "ارمِ"، ثم المس قطعة ونقطة مُعلَّمة (أو اسحب)', 'أنت الكريمي: قطعك تتحرك عكس عقارب الساعة إلى بيتك في الزاوية اليمنى السفلى', 'القطعة الوحيدة تُضرب إذا نزل عليها الخصم! تذهب إلى الحاجز وتدخل من جديد', 'النقطة التي عليها قطعتان أو أكثر مغلقة أمام الخصم', 'عندما تصل القطع الـ15 إلى البيت أخرجها. أول من يُخرج كل قطعه يفوز'], you: 'أنت', roll: '🎲 ارمِ', yourTurn: 'دورك — ارمِ النردين!', pick: 'اختر قطعة وحرّكها', pTurn: 'دور {name}', pRoll: '{name} — ارمِ النردين', thinking: 'الكمبيوتر يفكر…', noMoves: 'لا توجد حركة — ينتقل الدور', hit: 'ضربة!', home: 'إلى البيت!', opening: 'كل طرف يرمي نرداً — الأعلى يبدأ', starts: '{name} يبدأ!', tie: 'تعادل — ارمِ مجدداً', undo: '↶ تراجع', mars: 'مارس! فوز مضاعف', marsT: 'مارس تركي! فوز ثلاثي', cpuWins: 'فاز الكمبيوتر', off: 'خارج', barFirst: 'أدخل القطعة التي على الحاجز أولاً!', winPts: 'النقاط', light: 'الكريمي', dark: 'التوتي' },
    es: { title: 'Backgammon', help: ['Tira los dados (Espacio o el botón) y mueve fichas según los números: haz clic en una ficha y luego en un punto marcado', 'Eres crema: tus fichas van en sentido antihorario hasta tu casa, abajo a la derecha', '¡Una ficha sola es comida si el rival cae en ella! Va a la barra y debe entrar de nuevo desde la casa rival', 'Un punto con 2 fichas o más está cerrado para el rival', 'Cuando las 15 estén en casa, sácalas. Gana quien saque todas primero', 'Dobles = 4 movimientos. Teclado: flechas para elegir, Espacio/Enter para confirmar, U para deshacer'], helpTouch: ['Toca "Tirar", luego una ficha y un punto marcado (o arrastra)', 'Eres crema: tus fichas van en sentido antihorario hasta tu casa, abajo a la derecha', '¡Una ficha sola es comida si el rival cae en ella! Va a la barra y debe volver a entrar', 'Un punto con 2 fichas o más está cerrado para el rival', 'Cuando las 15 estén en casa, sácalas. Gana quien saque todas primero'], you: 'Tú', roll: '🎲 Tirar', yourTurn: 'Tu turno: ¡tira los dados!', pick: 'Elige una ficha y muévela', pTurn: 'Turno de {name}', pRoll: '{name}: tira los dados', thinking: 'La computadora piensa…', noMoves: 'No hay jugada posible: pasa el turno', hit: '¡Comida!', home: '¡A casa!', opening: 'Cada lado tira un dado: empieza el mayor', starts: '¡Empieza {name}!', tie: 'Empate: tirad otra vez', undo: '↶ Deshacer', mars: '¡Gammon! Victoria doble', marsT: '¡Backgammon! Victoria triple', cpuWins: 'Gana la computadora', off: 'Fuera', barFirst: '¡Primero entra la ficha de la barra!', winPts: 'Puntos', light: 'Crema', dark: 'Frambuesa' },
    fr: { title: 'Backgammon', help: ['Lance les dés (Espace ou le bouton), puis déplace tes pions selon les chiffres : clique un pion puis une flèche marquée', 'Tu es crème : tes pions tournent dans le sens inverse des aiguilles jusqu’à ta maison, en bas à droite', 'Un pion seul est frappé si l’adversaire tombe dessus ! Il va sur la barre et doit rentrer par la maison adverse', 'Une flèche avec 2 pions ou plus est fermée à l’adversaire', 'Quand les 15 sont à la maison, sors-les. Le premier à tous les sortir gagne', 'Double = 4 coups. Clavier : flèches pour choisir, Espace/Entrée pour valider, U pour annuler'], helpTouch: ['Touche « Lancer », puis un pion et une flèche marquée (ou fais glisser)', 'Tu es crème : tes pions tournent dans le sens inverse des aiguilles jusqu’à ta maison, en bas à droite', 'Un pion seul est frappé si l’adversaire tombe dessus ! Il va sur la barre et doit rentrer', 'Une flèche avec 2 pions ou plus est fermée à l’adversaire', 'Quand les 15 sont à la maison, sors-les. Le premier à tous les sortir gagne'], you: 'Toi', roll: '🎲 Lancer', yourTurn: 'À toi — lance les dés !', pick: 'Choisis un pion et déplace-le', pTurn: 'Au tour de {name}', pRoll: '{name} — lance les dés', thinking: "L'ordinateur réfléchit…", noMoves: 'Aucun coup possible — le tour passe', hit: 'Frappé !', home: 'Sorti !', opening: 'Chaque camp lance un dé — le plus haut commence', starts: '{name} commence !', tie: 'Égalité — on relance', undo: '↶ Annuler', mars: 'Gammon ! Victoire double', marsT: 'Backgammon ! Victoire triple', cpuWins: "L'ordinateur gagne", off: 'Sortis', barFirst: 'Fais d’abord rentrer le pion de la barre !', winPts: 'Points', light: 'Crème', dark: 'Framboise' },
    pt: { title: 'Gamão', help: ['Role os dados (Espaço ou o botão) e mova as peças pelos números: clique numa peça e depois num ponto marcado', 'Você é creme: suas peças andam no sentido anti-horário até sua casa, embaixo à direita', 'Uma peça sozinha é capturada se o rival cair nela! Ela vai para a barra e precisa entrar de novo pela casa do rival', 'Um ponto com 2 peças ou mais fica fechado para o rival', 'Quando as 15 estiverem em casa, retire-as. Vence quem retirar todas primeiro', 'Dupla = 4 jogadas. Teclado: setas para escolher, Espaço/Enter para confirmar, U para desfazer'], helpTouch: ['Toque em "Rolar", depois numa peça e num ponto marcado (ou arraste)', 'Você é creme: suas peças andam no sentido anti-horário até sua casa, embaixo à direita', 'Uma peça sozinha é capturada se o rival cair nela! Ela vai para a barra e precisa entrar de novo', 'Um ponto com 2 peças ou mais fica fechado para o rival', 'Quando as 15 estiverem em casa, retire-as. Vence quem retirar todas primeiro'], you: 'Você', roll: '🎲 Rolar', yourTurn: 'Sua vez — role os dados!', pick: 'Escolha uma peça e mova', pTurn: 'Vez de {name}', pRoll: '{name} — role os dados', thinking: 'O computador está pensando…', noMoves: 'Nenhuma jogada possível — a vez passa', hit: 'Capturada!', home: 'Para casa!', opening: 'Cada lado rola um dado — o maior começa', starts: '{name} começa!', tie: 'Empate — rolem de novo', undo: '↶ Desfazer', mars: 'Gammon! Vitória dupla', marsT: 'Backgammon! Vitória tripla', cpuWins: 'O computador venceu', off: 'Fora', barFirst: 'Primeiro entre com a peça da barra!', winPts: 'Pontos', light: 'Creme', dark: 'Framboesa' },
    ru: { title: 'Нарды', help: ['Брось кубики (Пробел или кнопка) и ходи шашками на выпавшие числа: нажми шашку, потом отмеченный пункт', 'Ты играешь кремовыми: шашки идут против часовой стрелки в твой дом справа внизу', 'Одинокую шашку бьют, если соперник встанет на неё! Она уходит на бар и входит заново через дом соперника', 'Пункт с 2 и более шашками закрыт для соперника', 'Когда все 15 дома — выводи их. Кто первым выведет все, тот победил', 'Дубль = 4 хода. Клавиатура: стрелки — выбор, Пробел/Enter — подтвердить, U — отменить'], helpTouch: ['Нажми «Бросок», затем шашку и отмеченный пункт (или перетащи)', 'Ты играешь кремовыми: шашки идут против часовой стрелки в твой дом справа внизу', 'Одинокую шашку бьют, если соперник встанет на неё! Она уходит на бар и входит заново', 'Пункт с 2 и более шашками закрыт для соперника', 'Когда все 15 дома — выводи их. Кто первым выведет все, тот победил'], you: 'Ты', roll: '🎲 Бросок', yourTurn: 'Твой ход — брось кубики!', pick: 'Выбери шашку и сделай ход', pTurn: 'Ходит {name}', pRoll: '{name}, брось кубики', thinking: 'Компьютер думает…', noMoves: 'Ходов нет — ход переходит', hit: 'Побита!', home: 'Выведена!', opening: 'Каждый бросает по кубику — начинает больший', starts: 'Начинает {name}!', tie: 'Ничья — бросаем снова', undo: '↶ Отменить', mars: 'Марс! Двойная победа', marsT: 'Кокс! Тройная победа', cpuWins: 'Компьютер победил', off: 'Вывод', barFirst: 'Сначала введи шашку с бара!', winPts: 'Очки', light: 'Кремовые', dark: 'Малиновые' },
    de: { title: 'Backgammon', help: ['Würfle (Leertaste oder Knopf) und zieh Steine um die Augenzahlen — klick einen Stein, dann ein markiertes Feld', 'Du spielst Creme: deine Steine laufen gegen den Uhrzeigersinn in dein Heimfeld unten rechts', 'Ein einzelner Stein wird geschlagen, wenn der Gegner darauf landet! Er kommt auf die Bar und muss neu einsteigen', 'Ein Feld mit 2 oder mehr Steinen ist für den Gegner gesperrt', 'Sind alle 15 daheim, würfelst du sie hinaus. Wer zuerst alle draußen hat, gewinnt', 'Pasch = 4 Züge. Tastatur: Pfeile zum Wählen, Leertaste/Enter zum Bestätigen, U zum Zurücknehmen'], helpTouch: ['Tippe auf „Würfeln“, dann auf einen Stein und ein markiertes Feld (oder zieh)', 'Du spielst Creme: deine Steine laufen gegen den Uhrzeigersinn in dein Heimfeld unten rechts', 'Ein einzelner Stein wird geschlagen, wenn der Gegner darauf landet! Er kommt auf die Bar', 'Ein Feld mit 2 oder mehr Steinen ist für den Gegner gesperrt', 'Sind alle 15 daheim, würfelst du sie hinaus. Wer zuerst alle draußen hat, gewinnt'], you: 'Du', roll: '🎲 Würfeln', yourTurn: 'Du bist dran — würfle!', pick: 'Wähle einen Stein und zieh ihn', pTurn: '{name} ist dran', pRoll: '{name} — würfeln!', thinking: 'Der Computer denkt nach…', noMoves: 'Kein Zug möglich — der Gegner ist dran', hit: 'Geschlagen!', home: 'Raus!', opening: 'Jede Seite würfelt einmal — die höhere Zahl beginnt', starts: '{name} beginnt!', tie: 'Gleichstand — nochmal würfeln', undo: '↶ Zurück', mars: 'Gammon! Doppelsieg', marsT: 'Backgammon! Dreifachsieg', cpuWins: 'Der Computer gewinnt', off: 'Draußen', barFirst: 'Erst den Stein von der Bar einsetzen!', winPts: 'Punkte', light: 'Creme', dark: 'Beere' },
  };

  // ---------- מהלך המשחק ----------
  const isCpu = (g, p) => g.mode !== '2p' && p === 1;
  const nameOf = (g, p) => (g.mode === '2p' ? g.t(p === 0 ? 'p1' : 'p2') + ' (' + g.t(p === 0 ? 'light' : 'dark') + ')' : g.t(p === 0 ? 'you' : 'cpu'));
  const rollDie = () => 1 + Math.floor(Math.random() * 6);

  function hud(g) {
    const S = g.s, s = S.s;
    const a = s.c[0][0] + '/15', b = s.c[1][0] + '/15';
    if (g.mode === '2p') g.hud([[g.t('p1'), a, SKIN[0].fill], [g.t('p2'), b, '#ff8fa8'], ['🏆', S.wins[0] + ' : ' + S.wins[1]]]);
    else g.hud([[g.t('you'), a, SKIN[0].fill], [g.t('cpu'), b, '#ff8fa8'], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
  }
  function setStatus(S, key, vars) { S.status = { key, vars }; }

  function startTurn(g, p, dice) {
    const S = g.s;
    S.turn = p; S.sel = null; S.plan = null; S.cpuT = 0; S.played = []; S.snap = null; S.endAt = 0;
    if (dice) { S.dice = dice; afterRoll(g); return; }
    S.phase = 'roll'; S.dice = null;
    setStatus(S, g.mode === '2p' ? 'pRoll' : isCpu(g, p) ? 'thinking' : 'yourTurn', { name: nameOf(g, p) });
  }
  function roll(g) {
    const S = g.s;
    if (S.phase !== 'roll') return;
    S.dice = [rollDie(), rollDie()];
    S.phase = 'rolling'; S.rollT = S.t + 0.55;
    g.sfx('whoosh');
  }
  function afterRoll(g) {
    const S = g.s, s = S.s, p = S.turn;
    S.left = diceList(S.dice[0], S.dice[1]);
    const ti = turnInfo(s, p, S.left);
    S.maxLen = ti.maxLen; S.force = ti.force;
    S.snap = { s: clone(s), left: S.left.slice() };
    S.phase = 'move';
    if (!S.maxLen) {
      if (!g.demo) g.msg(g.t('noMoves'), 1300, '#ffe08a');
      S.endAt = S.t + 1.4;
      return;
    }
    if (S.dice[0] === S.dice[1] && !g.demo) { g.float(RX + PW * 3, MIDY - 40, '×2', { color: '#ffe08a', size: 30 }); g.sfx('power'); }
    refreshLegal(S);
    setStatus(S, isCpu(g, p) ? 'thinking' : g.mode === '2p' ? 'pTurn' : 'pick', { name: nameOf(g, p) });
  }
  function refreshLegal(S) {
    S.legal = legalNow(S.s, S.turn, S.left, S.maxLen - S.played.length, S.force);
    S.kSrc = 0; S.kDst = 0;
  }
  const sources = S => [...new Set(S.legal.map(m => m.f))].sort((a, b) => b - a);
  const dests = (S, f) => S.legal.filter(m => m.f === f);

  // מבצע מהלך בודד עם אנימציה
  function doMove(g, m) {
    const S = g.s, s = S.s, p = S.turn;
    const from = spotPos(s, p, m.f, s.c[p][m.f] - 1);
    const hit = apply(s, p, m.f, m.t);
    const to = spotPos(s, p, m.t, s.c[p][m.t] - 1);
    S.left.splice(S.left.indexOf(m.d), 1);
    S.played.push(m);
    S.sel = null;
    S.anim = { p, from, to, t0: S.t, dur: 0.3, hit, k: m.t };
    if (hit) {
      const o = 1 - p, hp = spotPos(s, o, 25, s.c[o][25] - 1);
      S.anim.victim = { p: o, from: to, to: hp };
    }
    if (S.played.length >= S.maxLen) S.endAt = S.t + (isCpu(g, p) ? 0.7 : 0.75);
    else refreshLegal(S);
  }
  function landFx(g, a) {
    const S = g.s;
    if (a.hit) {
      if (a.victim) S.fly = { p: a.victim.p, from: a.victim.from, to: a.victim.to, t0: S.t, dur: 0.4 };
      g.burst(a.to.x, a.to.y, { n: 24, color: ['#ffd166', '#ff7a8a', '#ffffff'], speed: 4, life: 34, size: 5 });
      g.float(a.to.x, a.to.y - 34, g.t('hit'), { color: '#ffd166', size: 26 });
      g.sfx('hit'); g.shake(5);
    } else if (a.k === 0) {
      g.burst(a.to.x, a.to.y, { n: 14, color: ['#ffe08a', '#ffffff'], speed: 3, life: 26, size: 4 });
      g.sfx('coin');
      if (S.s.c[a.p][0] === 1 && !g.demo) g.float(a.to.x - 40, a.to.y, g.t('home'), { color: '#ffe08a', size: 22 });
    } else g.sfx('place', { p: 0.9 + Math.random() * 0.2 });
  }
  function undo(g) {
    const S = g.s;
    if (S.phase !== 'move' || isCpu(g, S.turn) || !S.played.length || S.anim || S.endAt) return;
    S.s = clone(S.snap.s); S.left = S.snap.left.slice(); S.played = []; S.sel = null;
    refreshLegal(S);
    g.sfx('whoosh');
  }
  function endTurn(g) {
    const S = g.s, s = S.s, p = S.turn;
    if (s.c[p][0] === 15) return finish(g, p);
    startTurn(g, 1 - p);
  }
  function finish(g, p) {
    const S = g.s, s = S.s, o = 1 - p;
    S.phase = 'over'; S.over = true;
    let pts = 1;
    if (s.c[o][0] === 0) { pts = 2; for (let k = 19; k <= 25; k++) if (s.c[o][k]) pts = 3; }
    if (g.demo) return;
    const txt = pts === 3 ? g.t('marsT') : pts === 2 ? g.t('mars') : null;
    for (let i = 0; i < 40; i++) g.after(i * 0.03, () => g.burst(100 + Math.random() * 600, 60 + Math.random() * 200, { n: 6, color: ['#ffd166', '#f6eedb', '#ff8fa8', '#7ee0d2'], speed: 3, life: 50, size: 5 }));
    if (g.mode === '2p') { S.wins[p] += pts; g.end({ winner: nameOf(g, p), score: null, text: txt }); }
    else if (p === 0) g.end({ result: 'win', score: pts, scoreLabel: g.t('winPts'), text: txt });
    else g.end({ result: 'lose', score: null, title: g.t('cpuWins'), text: txt });
  }

  // ----- קלט של אדם -----
  const canAct = g => { const S = g.s; return g.state === 'play' && !S.over && !isCpu(g, S.turn) && !S.anim && !S.fly && !S.endAt; };
  function pickSpot(g, spot) {   // לחיצה על נקודה פיזית / בר / יציאה
    const S = g.s, p = S.turn;
    if (!canAct(g) || S.phase !== 'move') return;
    const k = spot === 'bar' ? 25 : spot === 'off' ? 0 : spot == null ? -1 : pipOf(p, spot);
    if (S.sel != null) {
      const m = dests(S, S.sel).filter(x => x.t === k).sort((a, b) => a.d - b.d)[0];
      if (m) { doMove(g, m); return; }
    }
    if (k > 0 && dests(S, k).length) { S.sel = k; g.sfx('click'); S.kSrc = Math.max(0, sources(S).indexOf(k)); S.kDst = 0; return; }
    if (k > 0 && S.s.c[p][k] && S.s.c[p][25]) { g.msg(g.t('barFirst'), 1000, '#ffb0a0'); g.sfx('error'); S.nudge = { k, t: 0 }; }
    else if (k > 0 && S.s.c[p][k]) { g.sfx('error'); S.nudge = { k, t: 0 }; }
    S.sel = null;
  }

  function stepCpu(g) {
    const S = g.s, p = S.turn;
    if (!isCpu(g, p) || S.over || S.anim || S.fly) return;
    if (S.phase === 'roll') {
      if (!S.cpuT) { if (!S.mind) S.mind = newMind(g.diff); S.cpuT = S.t + (S.mind.H ? S.mind.H.reaction(false) + 0.35 : 0.6); }
      else if (S.t >= S.cpuT) { S.cpuT = 0; roll(g); }
      return;
    }
    if (S.phase !== 'move' || S.endAt) return;
    if (!S.plan) {
      if (!S.mind) S.mind = newMind(g.diff);
      const pl = cpuPlan(S.s, p, S.dice[0] === S.dice[1] ? [S.dice[0], S.dice[0], S.dice[0], S.dice[0]] : S.dice.slice(), S.mind);
      S.plan = { moves: pl.moves, i: 0, at: S.t + Math.max(0.5, pl.wait) };
    } else if (S.t >= S.plan.at && S.plan.i < S.plan.moves.length) {
      const m = S.plan.moves[S.plan.i++];
      const real = S.legal.find(x => x.f === m.f && x.t === m.t) || S.legal.find(x => x.f === m.f) || S.legal[0];
      if (real) doMove(g, real);
      S.plan.at = S.t + 0.5;
    }
  }

  // ---------- ציור של מצב ----------
  function drawStacks(g, c, S) {
    const s = S.s, a = S.anim, t = S.t;
    const movable = new Set(canAct(g) && S.phase === 'move' ? sources(S) : []);
    for (const p of [0, 1]) {
      for (let k = 1; k <= 24; k++) {
        let n = s.c[p][k];
        if (a && a.p === p && a.k === k) n--;   // הכלי שבדרך עוד לא נחת
        if (n <= 0) continue;
        const i = idxOf(p, k), N = s.c[p][k];
        for (let j = 0; j < n; j++) {
          const q = checkerPos(i, N, j);
          let x = q.x;
          if (S.nudge && S.nudge.k === k && p === S.turn) x += Math.sin(S.nudge.t * 1.4) * 5 * (1 - S.nudge.t / 18);
          const top = j === n - 1;
          const isSel = top && p === S.turn && S.sel === k;
          if (top && p === S.turn && movable.has(k) && S.sel == null) {
            c.strokeStyle = `rgba(255,224,120,${0.45 + 0.3 * Math.sin(t * 5)})`; c.lineWidth = 3;
            c.beginPath(); c.arc(x, q.y, R + 4, 0, TAU); c.stroke();
          }
          drawChecker(c, x, q.y - (isSel ? 6 : 0), p, { lift: isSel ? 1 : 0 });
          if (top && N > 5) g.text(c, String(N), x, q.y, { size: 15, color: SKIN[p].ink, weight: 900 });
        }
      }
      // בר
      let nb = s.c[p][25];
      if ((a && a.victim && a.victim.p === p) || (S.fly && S.fly.p === p)) nb--;
      if (a && a.p === p && a.k === 25) nb--;
      for (let j = 0; j < nb; j++) {
        const q = barPos(p, j), isSel = j === nb - 1 && p === S.turn && S.sel === 25;
        if (j === nb - 1 && p === S.turn && movable.has(25) && S.sel == null) {
          c.strokeStyle = `rgba(255,224,120,${0.45 + 0.3 * Math.sin(t * 5)})`; c.lineWidth = 3;
          c.beginPath(); c.arc(q.x, q.y, R + 4, 0, TAU); c.stroke();
        }
        drawChecker(c, q.x, q.y - (isSel ? 6 : 0), p, { lift: isSel ? 1 : 0 });
      }
      // בחוץ: פרוסות דקות
      let no = s.c[p][0];
      if (a && a.p === p && a.k === 0) no--;
      for (let j = 0; j < no; j++) {
        const q = offPos(p, j), k = SKIN[p];
        GK.U.rr(c, q.x - 26, q.y - 5, 52, 11, 4);
        c.fillStyle = k.dark; c.fill();
        GK.U.rr(c, q.x - 26, q.y - 6, 52, 9, 4); c.fillStyle = k.fill; c.fill();
      }
    }
    // כלי בתנועה
    if (a) {
      const e = Math.min(1, (S.t - a.t0) / a.dur), k = GK.U.ease.inOut(e);
      const x = a.from.x + (a.to.x - a.from.x) * k, y = a.from.y + (a.to.y - a.from.y) * k - Math.sin(e * Math.PI) * 40;
      if (a.victim) {
        if (e < 1) drawChecker(c, a.victim.from.x, a.victim.from.y, a.victim.p);
      }
      drawChecker(c, x, y, a.p, { lift: Math.sin(e * Math.PI) });
    }
    if (S.fly) {
      const f = S.fly, e = Math.min(1, (S.t - f.t0) / f.dur), k = GK.U.ease.out(e);
      drawChecker(c, f.from.x + (f.to.x - f.from.x) * k, f.from.y + (f.to.y - f.from.y) * k - Math.sin(e * Math.PI) * 60, f.p, { lift: 1 });
    }
  }
  function drawTargets(g, c, S) {
    if (!canAct(g) || S.phase !== 'move' || S.sel == null) return;
    const p = S.turn, t = S.t;
    const ds = dests(S, S.sel), kd = S.kDst % Math.max(1, ds.length);
    ds.forEach((m, n) => {
      let q;
      if (m.t === 0) q = { x: TRAY.x + TRAY.w / 2, y: p === 0 ? TRAY.y + TRAY.h - 60 : TRAY.y + 60 };
      else { const i = idxOf(p, m.t), o = S.s.c[1 - p][25 - m.t], nn = S.s.c[p][m.t]; q = checkerPos(i, nn + 1, o === 1 ? 0 : nn); }
      c.save();
      c.globalAlpha = 0.55 + 0.25 * Math.sin(t * 6);
      c.fillStyle = n === kd && S.kbd ? '#ffffff' : '#ffe08a';
      c.beginPath(); c.arc(q.x, q.y, R * 0.62, 0, TAU); c.fill();
      c.restore();
      drawDie(c, q.x, q.y, 20, m.d);
    });
  }
  function drawDice(g, c, S) {
    if (!S.dice) return;
    const p = S.turn, x0 = (p === 0 ? RX + PW * 3 : LX + PW * 3), y = MIDY;
    const rolling = S.phase === 'rolling';
    const dbl = S.dice[0] === S.dice[1];
    for (let n = 0; n < 2; n++) {
      const x = x0 + (n ? 34 : -34);
      if (rolling) { const r = (S.rollT - S.t); drawDie(c, x + Math.sin(S.t * 40 + n) * 6, y - Math.abs(Math.sin(S.t * 18 + n)) * 18, 46, 1 + Math.floor((S.t * 20 + n * 3) % 6), { rot: r * 9 * (n ? -1 : 1) }); continue; }
      // שתי קוביות שונות: קובייה שהמספר שלה כבר לא נשאר — משומשת (בדאבל סופרים בנקודות למטה)
      const used = !dbl && S.phase === 'move' && S.left && !S.left.includes(S.dice[n]);
      drawDie(c, x, y, 46, S.dice[n], { used: used || S.phase === 'over', rot: n ? 0.08 : -0.06 });
    }
    if (dbl && S.left && S.phase === 'move') {
      for (let n = 0; n < 4; n++) {
        c.fillStyle = n < S.left.length ? '#ffe08a' : 'rgba(255,255,255,.2)';
        c.beginPath(); c.arc(x0 - 27 + n * 18, y + 40, 5, 0, TAU); c.fill();
      }
    }
  }
  function drawButtons(g, c, S) {
    const t = S.t;
    if (S.phase === 'roll' && !isCpu(g, S.turn) && !S.over) {
      const b = BTN_ROLL, x = S.turn === 0 ? RX + PW * 3 : LX + PW * 3, pulse = 1 + 0.04 * Math.sin(t * 5);
      c.save(); c.translate(x, b.y); c.scale(pulse, pulse);
      c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 14; c.shadowOffsetY = 5;
      GK.U.rr(c, -b.w / 2, -b.h / 2, b.w, b.h, 16);
      const gr = c.createLinearGradient(0, -b.h / 2, 0, b.h / 2); gr.addColorStop(0, '#ffe08a'); gr.addColorStop(1, '#f0a531');
      c.fillStyle = gr; c.fill(); c.restore();
      g.text(c, g.t('roll'), x, b.y + 1, { size: 24, color: '#3a2108' });
    }
    if (S.phase === 'move' && !isCpu(g, S.turn) && S.played.length && !S.endAt) {
      const b = BTN_UNDO;
      GK.U.rr(c, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12);
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.stroke();
      g.text(c, g.t('undo'), b.x, b.y, { size: 18 });
    }
    // שורת מצב
    if (S.status && !S.over) {
      const s = g.t(S.status.key, S.status.vars);
      const col = S.turn === 0 ? SKIN[0].fill : '#ff9fb4';
      c.fillStyle = 'rgba(0,0,0,.35)'; GK.U.rr(c, 230, 534, 400, 44, 22); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(256, 556, 9, 0, TAU); c.fill();
      g.text(c, s, 440, 556, { size: 19, maxW: 340 });
    }
  }

  GK.register('backgammon', {
    w: 800, h: 600, bg: '#0e231f', accent: '#ffd166',
    modes: ['cpu', '2p'],
    diffs: true, diffDefault: 0, diffModes: ['cpu'],
    touch: null,
    text: TEXT,

    setup(g) { g.s = { wins: [0, 0] }; },

    init(g) {
      const wins = g.s && g.s.wins ? g.s.wins : [0, 0];
      const S = g.s = { wins, s: newState(), t: 0, turn: 0, phase: 'open', dice: null, left: [], played: [], legal: [], sel: null, anim: null, plan: null, mind: null, endAt: 0, over: false, status: null, nudge: null, kSrc: 0, kDst: 0, kbd: false, open: null };
      if (g.demo) {
        // תמונה מאחורי התפריט: כמה תורות של פתיחה
        const m = newMind(0, 7, 0.5);
        for (let i = 0; i < 6; i++) { const p = i % 2; const pl = cpuPlan(S.s, p, diceList(1 + (i * 5 + 2) % 6, 1 + (i * 3 + 4) % 6), m); for (const x of pl.moves) apply(S.s, p, x.f, x.t); }
        S.dice = [5, 3]; S.phase = 'show';
        return;
      }
      S.open = { a: rollDie(), b: rollDie(), t0: 0 };
      setStatus(S, 'opening');
      hud(g);
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      if (S.nudge && ++S.nudge.t > 18) S.nudge = null;
      if (S.phase === 'open') {
        const o = S.open;
        if (S.t > 1.6) {
          if (o.a === o.b) { o.a = rollDie(); o.b = rollDie(); S.t = 0.2; g.msg(g.t('tie'), 900); }
          else { const p = o.a > o.b ? 0 : 1; g.msg(g.t('starts', { name: nameOf(g, p) }), 1300, p ? '#ffb3c4' : '#fff3d6'); g.sfx('start'); startTurn(g, p, [Math.max(o.a, o.b), Math.min(o.a, o.b)]); }
        }
        return;
      }
      if (S.phase === 'rolling' && S.t >= S.rollT) { g.sfx('place', { p: 1.4 }); afterRoll(g); }
      if (S.fly && S.t - S.fly.t0 >= S.fly.dur) S.fly = null;
      if (S.anim && S.t - S.anim.t0 >= S.anim.dur) { const a = S.anim; S.anim = null; landFx(g, a); }
      if (S.endAt && !S.anim && !S.fly && S.t >= S.endAt) { S.endAt = 0; endTurn(g); }
      if (!S.over) stepCpu(g);
      // מקלדת
      if (canAct(g)) {
        if (S.phase === 'roll' && (g.hit('Space') || g.hit('Enter') || g.hit('ArrowUp') || g.hit('ArrowDown'))) roll(g);
        else if (S.phase === 'move') {
          const src = sources(S);
          if (g.hit('KeyU') || g.hit('Backspace')) undo(g);
          if (src.length) {
            const dir = (g.hit('ArrowLeft') ? 1 : 0) - (g.hit('ArrowRight') ? 1 : 0);
            const vd = (g.hit('ArrowUp') ? 1 : 0) - (g.hit('ArrowDown') ? 1 : 0);
            if (dir || vd) S.kbd = true;
            if (S.sel == null) {
              if (dir) { S.kSrc = (S.kSrc + dir + src.length) % src.length; g.sfx('tick'); }
              S.kSrc = Math.min(S.kSrc, src.length - 1);
              if (g.hit('Space') || g.hit('Enter')) { S.kbd = true; S.sel = src[S.kSrc]; S.kDst = 0; g.sfx('click'); }
            } else {
              const ds = dests(S, S.sel);
              if (dir) { S.sel = null; S.kSrc = (S.kSrc + dir + src.length) % src.length; S.sel = src[S.kSrc]; S.kDst = 0; g.sfx('tick'); }
              else if (vd && ds.length) { S.kDst = (S.kDst + vd + ds.length) % ds.length; g.sfx('tick'); }
              else if ((g.hit('Space') || g.hit('Enter')) && ds.length) doMove(g, ds[S.kDst % ds.length]);
              else if (g.hit('Escape')) S.sel = null;
            }
          }
        }
      }
      hud(g);
    },

    bot(g) {
      const S = g.s;
      if (!canAct(g)) return;
      S.botT = (S.botT || 0) + 1;
      if (S.botT < 20) return;
      S.botT = 0;
      if (S.phase === 'roll') { roll(g); return; }
      if (S.phase !== 'move' || !S.legal.length) return;
      // שחקן פשוט: מעדיף אכילה ויציאה, אחרת הכלי הכי רחוק
      const m = S.legal.slice().sort((a, b) => (b.t === 0) - (a.t === 0) || b.f - a.f)[Math.floor(Math.random() * Math.min(2, S.legal.length))];
      pickSpot(g, m.f === 25 ? 'bar' : idxOf(S.turn, m.f));
      pickSpot(g, m.t === 0 ? 'off' : idxOf(S.turn, m.t));
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || S.over) return;
      if (type === 'down') {
        S.kbd = false;
        if (S.phase === 'roll' && canAct(g)) {
          const x = S.turn === 0 ? RX + PW * 3 : LX + PW * 3;
          if (inBtn({ x, y: BTN_ROLL.y, w: BTN_ROLL.w + 20, h: BTN_ROLL.h + 20 }, p.x, p.y) || hitTest(p.x, p.y) != null) { roll(g); return; }
        }
        if (S.phase === 'move' && S.played.length && inBtn(BTN_UNDO, p.x, p.y)) { undo(g); return; }
        const spot = hitTest(p.x, p.y);
        const before = S.sel;
        pickSpot(g, spot);
        S.drag = S.sel != null && S.sel !== before ? { k: S.sel, x: p.x, y: p.y, moved: false } : null;
      } else if (type === 'move' && S.drag && p.down) {
        S.drag.x = p.x; S.drag.y = p.y; S.drag.moved = true;
      } else if (type === 'up' && S.drag) {
        const d = S.drag; S.drag = null;
        if (d.moved && S.sel === d.k) { const spot = hitTest(p.x, p.y); const k = spot === 'bar' ? 25 : spot === 'off' ? 0 : spot == null ? -1 : pipOf(S.turn, spot); if (k !== d.k) pickSpot(g, spot); }
      }
    },

    draw(g, ctx) {
      const S = g.s;
      drawBoard(g, ctx, S);
      drawStacks(g, ctx, S);
      drawTargets(g, ctx, S);
      if (S.phase === 'open' && S.open) {
        const roll = S.t < 0.9;
        const v = n => (roll ? 1 + Math.floor((S.t * 20 + n * 3) % 6) : n ? S.open.b : S.open.a);
        drawDie(ctx, RX + PW * 3, MIDY, 50, v(0), { rot: roll ? S.t * 9 : 0 });
        drawDie(ctx, LX + PW * 3, MIDY, 50, v(1), { rot: roll ? -S.t * 9 : 0 });
        g.text(ctx, g.t('you') === nameOf(g, 0) ? g.t('you') : g.t('p1'), RX + PW * 3, MIDY + 46, { size: 15, color: SKIN[0].fill });
        g.text(ctx, g.mode === '2p' ? g.t('p2') : g.t('cpu'), LX + PW * 3, MIDY + 46, { size: 15, color: '#ff9fb4' });
      } else drawDice(g, ctx, S);
      drawButtons(g, ctx, S);
      if (S.drag && S.drag.moved) drawChecker(ctx, S.drag.x, S.drag.y, S.turn, { lift: 1, alpha: 0.85 });
    },

    destroy(g) {},

    cover(ctx, w, h, k) {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#173b35'); bg.addColorStop(1, '#081613');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      const fake = { t: 0 };
      ctx.save();
      ctx.translate(w / 2 - 14, h / 2 + 2); ctx.rotate(-0.03); ctx.scale(0.98, 0.98); ctx.translate(-410, -266);
      drawBoard(k, ctx, fake);
      const s = { c: [new Int8Array(26), new Int8Array(26)] };
      [[24, 1], [20, 1], [13, 3], [8, 2], [6, 4], [5, 2], [4, 2]].forEach(([q, n]) => { s.c[0][q] = n; });
      [[24, 2], [13, 4], [8, 3], [7, 2], [6, 3]].forEach(([q, n]) => { s.c[1][q] = n; });
      s.c[0][0] = 0;
      for (const p of [0, 1]) for (let kk = 1; kk <= 24; kk++) for (let j = 0; j < s.c[p][kk]; j++) { const q = checkerPos(idxOf(p, kk), s.c[p][kk], j); drawChecker(ctx, q.x, q.y, p); }
      drawChecker(ctx, BAR_X + BARW / 2, MIDY + 46, 1);
      for (let j = 0; j < 3; j++) { const q = offPos(0, j); GK.U.rr(ctx, q.x - 26, q.y - 5, 52, 11, 4); ctx.fillStyle = SKIN[0].dark; ctx.fill(); GK.U.rr(ctx, q.x - 26, q.y - 6, 52, 9, 4); ctx.fillStyle = SKIN[0].fill; ctx.fill(); }
      ctx.restore();
      // קוביות באוויר
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39, r = 60 + (i * 37) % 150;
        ctx.fillStyle = ['#ffd166', '#fff3d6', '#ff8fa8'][i % 3]; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.arc(w * 0.62 + Math.cos(a) * r * 1.3, h * 0.46 + Math.sin(a) * r * 0.7, 3 + (i % 3) * 2, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawDie(ctx, w * 0.58, h * 0.42, 92, 6, { rot: -0.35 });
      drawDie(ctx, w * 0.7, h * 0.52, 92, 6, { rot: 0.28 });
      const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    },

    // לבדיקות בלבד
    dev: { newState, clone, target, apply, turnInfo, legalNow, genPlays, evaluate, cpuPlan, newMind, LEVELS, W_FULL, diceList, pipCount },
  });
})();
