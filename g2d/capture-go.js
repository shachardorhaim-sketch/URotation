// ============================================================
//  לכידה ראשונה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  "גו של הלכידה הראשונה" (מנגנון עתיק ונחלת הכלל): שמים אבנים על הצמתים, ומי שלוכד ראשון אבן של היריב — מנצח.
//  לכל קבוצת אבנים יש "חירויות" (נקודות ריקות צמודות). המשחק מראה אותן: מספר על כל קבוצה, וטבעת אדומה כשנשארה אחת.
//  לוח 7×7 או 9×9, נגד המחשב או 2 שחקנים.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2, WIN = 100000;
  const BLACK = 1, WHITE = 2;

  // ---------- כללים ----------
  const NBS = {};
  function nbOf(n) {
    if (NBS[n]) return NBS[n];
    const a = [];
    for (let sq = 0; sq < n * n; sq++) {
      const r = (sq / n) | 0, c = sq % n, l = [];
      if (r > 0) l.push(sq - n); if (r < n - 1) l.push(sq + n); if (c > 0) l.push(sq - 1); if (c < n - 1) l.push(sq + 1);
      a.push(l);
    }
    return (NBS[n] = a);
  }
  function newPos(n) {
    const P = { n, b: new Int8Array(n * n), nb: nbOf(n), turn: BLACK, ply: 0, lab: new Int16Array(n * n), stamp: new Int32Array(n * n), st: 0 };
    // פתיחה של "הצלבה" באמצע: ככה יש קרב מהמהלך הראשון
    const m = (n - 1) >> 1;
    P.b[m * n + m] = BLACK; P.b[(m + 1) * n + m + 1] = BLACK; P.b[m * n + m + 1] = WHITE; P.b[(m + 1) * n + m] = WHITE;
    return P;
  }
  // כל הקבוצות על הלוח: lab[sq] = מספר הקבוצה, ולכל קבוצה: צבע, אבנים, חירויות
  function groups(P) {
    const n2 = P.n * P.n, b = P.b, lab = P.lab, out = [];
    lab.fill(-1);
    for (let s = 0; s < n2; s++) {
      if (!b[s] || lab[s] >= 0) continue;
      const id = out.length, col = b[s], stones = [s], libs = [];
      lab[s] = id;
      P.st++;
      for (let i = 0; i < stones.length; i++) for (const t of P.nb[stones[i]]) {
        if (b[t] === col && lab[t] < 0) { lab[t] = id; stones.push(t); }
        else if (!b[t] && P.stamp[t] !== P.st) { P.stamp[t] = P.st; libs.push(t); }
      }
      out.push({ col, stones, libs });
    }
    return out;
  }
  // חירויות של הקבוצה שבה נמצאת האבן sq (עוצר אחרי max)
  function libsAt(P, sq, max) {
    const b = P.b, col = b[sq], seen = [sq], libs = [];
    P.st++;
    const mark = P.st;
    P.stamp[sq] = mark;
    for (let i = 0; i < seen.length; i++) for (const t of P.nb[seen[i]]) {
      if (P.stamp[t] === mark) continue;
      P.stamp[t] = mark;
      if (b[t] === col) seen.push(t);
      else if (!b[t]) { libs.push(t); if (max && libs.length >= max) return libs; }
    }
    return libs;
  }
  // מה יקרה אם שמים כאן אבן: { ok, cap: האבנים שנלכדות, self: חירויות הקבוצה החדשה }
  function tryAt(P, sq, col) {
    if (P.b[sq]) return { ok: false };
    col = col || P.turn;
    P.b[sq] = col;
    const cap = [];
    for (const t of P.nb[sq]) if (P.b[t] === 3 - col && !libsAt(P, t, 1).length) for (const s of stonesAt(P, t)) if (!cap.includes(s)) cap.push(s);
    const self = cap.length ? 9 : libsAt(P, sq, 3).length;
    P.b[sq] = 0;
    return { ok: cap.length > 0 || self > 0, cap, self };
  }
  function stonesAt(P, sq) {
    const col = P.b[sq], out = [sq];
    P.st++;
    const mark = P.st;
    P.stamp[sq] = mark;
    for (let i = 0; i < out.length; i++) for (const t of P.nb[out[i]]) if (P.b[t] === col && P.stamp[t] !== mark) { P.stamp[t] = mark; out.push(t); }
    return out;
  }
  const put = (P, sq) => { P.b[sq] = P.turn; P.turn = 3 - P.turn; P.ply++; };
  const unput = (P, sq) => { P.b[sq] = 0; P.turn = 3 - P.turn; P.ply--; };
  // מהלכים חוקיים (בלי התאבדות). G = הקבוצות כבר מחושבות
  function legalMoves(P, G) {
    const n2 = P.n * P.n, b = P.b, me = P.turn, out = [];
    for (let s = 0; s < n2; s++) {
      if (b[s]) continue;
      let ok = false;
      for (const t of P.nb[s]) {
        if (!b[t]) { ok = true; break; }
        const gr = G[P.lab[t]];
        if (b[t] === me ? gr.libs.length > 1 : gr.libs.length === 1) { ok = true; break; }
      }
      if (ok) out.push(s);
    }
    return out;
  }

  // ---------- קריאת "סולם": האם קבוצה באטארי (חירות אחת) יכולה לברוח? בעליה בתור ----------
  function escapes(P, sq, d, C) {
    if (C) C.nodes++;
    const own = P.b[sq], libs = libsAt(P, sq);
    if (libs.length !== 1) return libs.length > 1;
    // לכידה נגדית של אבן שצמודה לקבוצה = ניצחון מיידי
    for (const s of stonesAt(P, sq)) for (const t of P.nb[s]) if (P.b[t] === 3 - own && libsAt(P, t, 2).length === 1) return true;
    if (d > 22 || (C && C.nodes > C.max)) return true;
    const L = libs[0];
    if (!tryAt(P, L, own).ok) return false;
    P.b[L] = own;
    const l2 = libsAt(P, sq, 3);
    let res;
    if (l2.length >= 3) res = true;
    else if (l2.length <= 1) res = false;
    else {
      res = true;
      for (const a of l2) {
        const tr = tryAt(P, a, 3 - own);
        if (!tr.ok || tr.cap.length) continue;
        P.b[a] = 3 - own;
        const esc = libsAt(P, a, 1).length === 0 ? true : escapes(P, sq, d + 1, C);
        P.b[a] = 0;
        if (!esc) { res = false; break; }
      }
    }
    P.b[L] = 0;
    return res;
  }

  // ---------- הערכה וחיפוש ----------
  // הערכת מצב למי שתורו (כשאין לו לכידה מיידית)
  function evaluate(P, G, C) {
    const me = P.turn, op = 3 - me;
    let sc = 0, inAtari = 0;
    for (const gr of G) {
      const L = gr.libs.length, s = gr.col === me ? 1 : -1;
      sc += s * (Math.min(L, 8) * 7 - (L === 2 ? 22 : 0) - 10 + Math.min(gr.stones.length, 6) * 2);
      if (gr.col === me && L === 1) inAtari++;
    }
    if (inAtari >= 2) return -WIN / 2;
    if (C.read) {
      for (const gr of G) {
        if (gr.col === me && gr.libs.length === 1 && !escapes(P, gr.stones[0], 0, C)) return -WIN / 2;
        // אני יכול לשים את הקבוצה שלו באטארי בלי שהיא תוכל לברוח?
        if (gr.col === op && gr.libs.length === 2 && C.nodes < C.max) for (const a of gr.libs) {
          const tr = tryAt(P, a, me);
          if (!tr.ok || tr.self < 2) continue;
          P.b[a] = me;
          const esc = escapes(P, gr.stones[0], 0, C);
          P.b[a] = 0;
          if (!esc) return WIN / 2;
        }
      }
    } else if (inAtari) sc -= 60;
    // קצת עדיפות לאמצע הלוח
    return sc;
  }
  function negamax(P, d, a, b, ply, C) {
    C.nodes++;
    const G = groups(P), me = P.turn;
    let caps = [];
    for (const gr of G) if (gr.col !== me && gr.libs.length === 1) caps.push(gr.libs[0]);
    if (ply === 1 && C.seesCap) caps = caps.filter(x => C.seesCap(x));
    if (caps.length) return WIN - ply;
    let ms = legalMoves(P, G);
    if (!ms.length) return -(WIN - ply);
    if (d <= 0 || C.nodes > C.max) return evaluate(P, G, C) + (C.noise ? (C.rnd() - 0.5) * C.noise : 0);
    if (ply === 1 && C.seesCap) {
      // מהלכים "חדים" של השחקן שהמחשב לא שם לב אליהם לא קיימים בשבילו
      const all = new Set();
      for (const gr of G) if (gr.libs.length === 1) all.add(gr.libs[0]);
      ms = ms.filter(x => !all.has(x) || C.seesCap(x));
    }
    ms = order(P, G, ms);
    let best = -1e9;
    for (const m of ms) {
      put(P, m);
      const v = -negamax(P, d - 1, -b, -a, ply + 1, C);
      unput(P, m);
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= b) break;
    }
    return best;
  }
  // סדר: קודם נקודות ליד קבוצות עם מעט חירויות
  function order(P, G, ms) {
    const urg = new Map();
    for (const gr of G) if (gr.libs.length <= 3) for (const l of gr.libs) urg.set(l, (urg.get(l) || 0) + (4 - gr.libs.length) * 10);
    return ms.map(m => ({ m, v: urg.get(m) || 0 })).sort((x, y) => y.v - x.v).map(x => x.m);
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(מספר המהלכים החוקיים) — יותר אפשרויות = יותר זמן; אף פעם לא מיד.
  // מה הוא רואה: כל נקודה פנויה הוא מגלה אחרי זמן אקראי — בממוצע H.glance כפול view של הרמה, ויותר ככל שהיא רחוקה
  // מהמקום שבו הוא מסתכל (המהלך האחרון של השחקן והמהלך האחרון שלו). הוא בוחר רק מבין הנקודות שגילה עד שסיים לחשוב.
  // לכידה או אטארי שהשחקן יוכל לעשות אחרי המהלך שלו הוא מגלה ככה עם look של הרמה; מה שלא גילה לא קיים בשבילו —
  // ככה הוא שם את עצמו באטארי כמו אדם שלא שם לב, ולא במהלכים אקראיים.
  // רמות (נבדקו מול "ילד" = Human(0.6) עם אסטרטגיה של בינוני, ראה tools/b2b/go-sim.js): depth = כמה מהלכים קדימה,
  // read = קורא "סולמות" (האם קבוצה באטארי תברח), noise = עין לא מדויקת (חירות אחת שווה בערך 7).
  const LEVELS = [
    { depth: 2, check: 0.5, read: true, noise: 80, view: 1.4, look: 2.5, max: 20000 },
    { depth: 2, read: true, noise: 30, view: 0.7, look: 0.9, max: 20000 },
    { depth: 2, read: true, noise: 4, view: 0.26, look: 0.2, max: 30000, n9: { noise: 2, view: 0.14, look: 0.09 } },
  ];
  const QUICK = { base: 0.2, max: 0.9 };
  function hashU(a, b, c) {
    let x = Math.imul(a ^ Math.imul(b + 1, 0x9E3779B1) ^ Math.imul(c + 1, 0x85EBCA77), 0x27D4EB2F);
    x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D); x ^= x >>> 13;
    return (x >>> 0) / 4294967296;
  }
  function fallbackHuman(skill) {
    const lerp = (a, b, t) => a + (b - a) * t;
    return { skill, glance: lerp(2.2, 0.6, skill), uniform: Math.random, exponential: m => -m * Math.log(Math.max(1e-6, 1 - Math.random())), ponder: n => Math.min(2.8, 0.7 + 0.3 * Math.log2((n || 1) + 1)) };
  }
  function newMind(skill, seed) { return { H: window.HumanBot ? new HumanBot.Human(skill, seed) : fallbackHuman(skill), own: -1 }; }
  function cpuThink(P, mind, last, L) {
    if (P.n === 9 && L.n9) L = Object.assign({}, L, L.n9);   // בלוח הגדול הגיימר מתאמץ יותר
    const H = mind.H, n = P.n, G = groups(P), me = P.turn;
    const all = legalMoves(P, G);
    const T = all.length > 1 ? H.ponder(all.length) : H.ponder(1, QUICK);
    if (all.length <= 1) return { move: all.length ? all[0] : -1, wait: T };
    const dist = (a, b) => Math.max(Math.abs(((a / n) | 0) - ((b / n) | 0)), Math.abs((a % n) - (b % n)));
    const focus = [last, mind.own].filter(x => x >= 0);
    const far = sq => Math.max(1, focus.length ? Math.min(...focus.map(f => dist(sq, f))) : 2);
    // לכידה שיש לו עכשיו (קבוצה של השחקן באטארי): גם אותה הוא מגלה כמו כל נקודה
    const looks = all.map(sq => ({ sq, t: H.exponential(H.glance * L.view * far(sq)) }));
    looks.sort((x, y) => x.t - y.t);
    const root = looks.filter((x, i) => i === 0 || x.t <= T).map(x => x.sq);
    const seed = (H.uniform() * 4294967296) >>> 0;
    const C = { nodes: 0, max: L.max, noise: L.noise, read: L.read, rnd: () => H.uniform(), rm: -1 };
    C.seesCap = x => hashU(seed, C.rm, x) >= Math.exp(-T / (H.glance * L.look * Math.max(1, dist(x, C.rm))));
    // מתחיל לא תמיד בודק מה היריב יענה: check = הסיכוי שבתור הזה הוא כן מסתכל מהלך אחד קדימה
    const depth = L.check != null && H.uniform() >= L.check ? 1 : L.depth;
    let best = root[0], bv = -1e9;
    for (const sq of order(P, G, root)) {
      C.rm = sq;
      put(P, sq);
      const v = -negamax(P, depth - 1, -1e9, -bv, 1, C);
      unput(P, sq);
      if (v > bv) { bv = v; best = sq; }
      if (bv >= WIN / 2) break;
    }
    mind.own = best;
    return { move: best, wait: T };
  }

  // ---------- פריסה ----------
  const W = 800, H = 600;
  function layout(n) {
    const sp = n === 9 ? 56 : 70, size = sp * (n - 1), pad = sp * 0.62;
    return { n, sp, x0: 296 - size / 2, y0: 300 - size / 2, size, pad };
  }
  const ptX = (L, sq) => L.x0 + (sq % L.n) * L.sp, ptY = (L, sq) => L.y0 + ((sq / L.n) | 0) * L.sp;
  function sqAt(L, x, y) {
    const c = Math.round((x - L.x0) / L.sp), r = Math.round((y - L.y0) / L.sp);
    if (c < 0 || r < 0 || c >= L.n || r >= L.n) return -1;
    return Math.hypot(x - (L.x0 + c * L.sp), y - (L.y0 + r * L.sp)) < L.sp * 0.5 ? r * L.n + c : -1;
  }

  // ---------- ציור ----------
  function drawBoard(ctx, L, t) {
    const bx = L.x0 - L.pad, by = L.y0 - L.pad, bs = L.size + L.pad * 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
    GK.U.rr(ctx, bx, by, bs, bs, 16);
    const wood = ctx.createLinearGradient(bx, by, bx + bs, by + bs);
    wood.addColorStop(0, '#f0c77a'); wood.addColorStop(0.5, '#e2ad5c'); wood.addColorStop(1, '#c98d40');
    ctx.fillStyle = wood; ctx.fill();
    ctx.restore();
    ctx.save();
    GK.U.rr(ctx, bx, by, bs, bs, 16); ctx.clip();
    ctx.strokeStyle = 'rgba(140,85,30,.16)'; ctx.lineWidth = 2;
    for (let i = 0; i < 22; i++) { const y = by + i * bs / 22 + 4; ctx.beginPath(); ctx.moveTo(bx, y); ctx.bezierCurveTo(bx + bs * 0.3, y + 7, bx + bs * 0.7, y - 7, bx + bs, y + 3); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#5b3712'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < L.n; i++) {
      ctx.moveTo(L.x0, L.y0 + i * L.sp); ctx.lineTo(L.x0 + L.size, L.y0 + i * L.sp);
      ctx.moveTo(L.x0 + i * L.sp, L.y0); ctx.lineTo(L.x0 + i * L.sp, L.y0 + L.size);
    }
    ctx.stroke();
    const stars = L.n === 9 ? [[2, 2], [2, 6], [6, 2], [6, 6], [4, 4]] : [[2, 2], [2, 4], [4, 2], [4, 4]];
    ctx.fillStyle = '#5b3712';
    for (const [r, c] of stars) { ctx.beginPath(); ctx.arc(L.x0 + c * L.sp, L.y0 + r * L.sp, 4.5, 0, TAU); ctx.fill(); }
  }
  function drawStone(ctx, x, y, R, col, o) {
    o = o || {};
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    const s = o.scale || 1;
    R *= s;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(x + R * 0.12, y + R * 0.16, R, 0, TAU); ctx.fill();
    const gr = ctx.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R);
    if (col === BLACK) { gr.addColorStop(0, '#6b7180'); gr.addColorStop(0.45, '#22252d'); gr.addColorStop(1, '#07080b'); }
    else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#eceef2'); gr.addColorStop(1, '#b9bec9'); }
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    ctx.fillStyle = col === BLACK ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.ellipse(x - R * 0.32, y - R * 0.42, R * 0.34, R * 0.16, -0.5, 0, TAU); ctx.fill();
    if (o.face) {
      // פרצוף קטן ומבוהל לאבן באטארי
      const ink = col === BLACK ? '#ffffff' : '#20232b';
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(x - R * 0.28, y - R * 0.05, R * 0.11, 0, TAU); ctx.arc(x + R * 0.28, y - R * 0.05, R * 0.11, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y + R * 0.35, R * 0.12, R * 0.16, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function libColor(n) { return n <= 1 ? '#ff4d4d' : n === 2 ? '#ffb020' : '#3ccf7a'; }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'לכידה ראשונה', help: ['שחורים ולבנים שמים אבן אחד אחרי השני על הצמתים', 'חירות = נקודה ריקה שצמודה לקבוצה (למעלה, למטה, ימינה, שמאלה)', 'מי שסוגר את החירות האחרונה של קבוצת היריב — לוכד אותה ומנצח!', 'המספר על כל קבוצה = כמה חירויות נשארו לה. טבעת אדומה = רק אחת!', 'אסור לשים אבן במקום בלי חירויות (אלא אם היא לוכדת). L — להסתיר מספרים'], helpTouch: ['שחורים ולבנים שמים אבן אחד אחרי השני על הצמתים', 'חירות = נקודה ריקה שצמודה לקבוצה (למעלה, למטה, ימינה, שמאלה)', 'מי שסוגר את החירות האחרונה של קבוצת היריב — לוכד אותה ומנצח!', 'המספר על כל קבוצה = כמה חירויות נשארו לה. טבעת אדומה = רק אחת!', 'גע בנקודה כדי לשים אבן. אסור לשים במקום בלי חירויות (אלא אם זה לוכד)'], m_c7: 'נגד המחשב 7×7', m_c9: 'נגד המחשב 9×9', m_p7: '2 שחקנים 7×7', m_p9: '2 שחקנים 9×9', black: 'שחור', white: 'לבן', you: 'אתה', yourTurn: 'התור שלך', thinking: 'המחשב חושב…', blackTurn: 'תור השחור', whiteTurn: 'תור הלבן', captured: 'לכידה!', noLibs: 'אין שם חירויות — אסור!', noMoves: 'אין לו מהלך חוקי', firstCap: 'הראשון שלוכד — מנצח', libs: 'חירויות', show: 'מספרים', atari: 'אטארי!', moves: 'מהלכים' },
    en: { title: 'First Capture', help: ['Black and White take turns placing a stone on the crossings', 'A liberty is an empty point touching a group (up, down, left, right)', "Fill the last liberty of an enemy group to capture it — and win!", 'The number on each group = liberties left. A red ring = only one!', 'You may not play where your stone has no liberties (unless it captures). L — hide numbers'], helpTouch: ['Black and White take turns placing a stone on the crossings', 'A liberty is an empty point touching a group (up, down, left, right)', "Fill the last liberty of an enemy group to capture it — and win!", 'The number on each group = liberties left. A red ring = only one!', 'Tap a point to play. No playing where your stone has no liberties (unless it captures)'], m_c7: 'Vs computer 7×7', m_c9: 'Vs computer 9×9', m_p7: '2 players 7×7', m_p9: '2 players 9×9', black: 'Black', white: 'White', you: 'You', yourTurn: 'Your turn', thinking: 'The computer is thinking…', blackTurn: "Black's turn", whiteTurn: "White's turn", captured: 'Capture!', noLibs: 'No liberties there — not allowed!', noMoves: 'No legal move left', firstCap: 'First capture wins', libs: 'Liberties', show: 'Numbers', atari: 'Atari!', moves: 'Moves' },
    ar: { title: 'الأسر الأول', help: ['الأسود والأبيض يضعان حجراً بالتناوب على التقاطعات', 'الحرية = نقطة فارغة ملاصقة للمجموعة (أعلى، أسفل، يمين، يسار)', 'من يغلق آخر حرية لمجموعة الخصم يأسرها ويفوز!', 'الرقم على كل مجموعة = حرياتها الباقية. حلقة حمراء = حرية واحدة فقط!', 'لا يجوز اللعب حيث لا حريات لحجرك (إلا إذا أسر). L — لإخفاء الأرقام'], helpTouch: ['الأسود والأبيض يضعان حجراً بالتناوب على التقاطعات', 'الحرية = نقطة فارغة ملاصقة للمجموعة (أعلى، أسفل، يمين، يسار)', 'من يغلق آخر حرية لمجموعة الخصم يأسرها ويفوز!', 'الرقم على كل مجموعة = حرياتها الباقية. حلقة حمراء = حرية واحدة فقط!', 'المس نقطة لتلعب. لا يجوز اللعب حيث لا حريات (إلا إذا أسر)'], m_c7: 'ضد الكمبيوتر 7×7', m_c9: 'ضد الكمبيوتر 9×9', m_p7: 'لاعبان 7×7', m_p9: 'لاعبان 9×9', black: 'الأسود', white: 'الأبيض', you: 'أنت', yourTurn: 'دورك', thinking: 'الكمبيوتر يفكر…', blackTurn: 'دور الأسود', whiteTurn: 'دور الأبيض', captured: 'أسر!', noLibs: 'لا حريات هناك — ممنوع!', noMoves: 'لا نقلة قانونية', firstCap: 'أول من يأسر يفوز', libs: 'الحريات', show: 'الأرقام', atari: 'أتاري!', moves: 'النقلات' },
    es: { title: 'Primera Captura', help: ['Negras y blancas ponen piedras por turnos en los cruces', 'Una libertad es un punto vacío pegado a un grupo (arriba, abajo, a los lados)', '¡Tapa la última libertad de un grupo rival para capturarlo y ganar!', 'El número de cada grupo = libertades que le quedan. ¡Anillo rojo = solo una!', 'No puedes jugar donde tu piedra no tenga libertades (salvo si captura). L: ocultar números'], helpTouch: ['Negras y blancas ponen piedras por turnos en los cruces', 'Una libertad es un punto vacío pegado a un grupo (arriba, abajo, a los lados)', '¡Tapa la última libertad de un grupo rival para capturarlo y ganar!', 'El número de cada grupo = libertades que le quedan. ¡Anillo rojo = solo una!', 'Toca un punto para jugar. No puedes jugar sin libertades (salvo si capturas)'], m_c7: 'Contra la PC 7×7', m_c9: 'Contra la PC 9×9', m_p7: '2 jugadores 7×7', m_p9: '2 jugadores 9×9', black: 'Negras', white: 'Blancas', you: 'Tú', yourTurn: 'Tu turno', thinking: 'La computadora piensa…', blackTurn: 'Turno de negras', whiteTurn: 'Turno de blancas', captured: '¡Captura!', noLibs: '¡Ahí no hay libertades, no se puede!', noMoves: 'No le quedan jugadas', firstCap: 'La primera captura gana', libs: 'Libertades', show: 'Números', atari: '¡Atari!', moves: 'Jugadas' },
    fr: { title: 'Première Capture', help: ['Noir et Blanc posent une pierre chacun leur tour sur les croisements', 'Une liberté est un point vide qui touche un groupe (haut, bas, gauche, droite)', "Bouche la dernière liberté d'un groupe adverse pour le capturer — et gagner !", 'Le nombre sur chaque groupe = libertés restantes. Anneau rouge = une seule !', "Interdit de jouer là où ta pierre n'a pas de liberté (sauf si elle capture). L — cacher les nombres"], helpTouch: ['Noir et Blanc posent une pierre chacun leur tour sur les croisements', 'Une liberté est un point vide qui touche un groupe (haut, bas, gauche, droite)', "Bouche la dernière liberté d'un groupe adverse pour le capturer — et gagner !", 'Le nombre sur chaque groupe = libertés restantes. Anneau rouge = une seule !', 'Touche un point pour jouer. Interdit de jouer sans liberté (sauf pour capturer)'], m_c7: "Contre l'ordi 7×7", m_c9: "Contre l'ordi 9×9", m_p7: '2 joueurs 7×7', m_p9: '2 joueurs 9×9', black: 'Noir', white: 'Blanc', you: 'Toi', yourTurn: 'À toi', thinking: "L'ordinateur réfléchit…", blackTurn: 'Au tour de Noir', whiteTurn: 'Au tour de Blanc', captured: 'Capture !', noLibs: 'Pas de liberté ici — interdit !', noMoves: 'Plus aucun coup permis', firstCap: 'La première capture gagne', libs: 'Libertés', show: 'Nombres', atari: 'Atari !', moves: 'Coups' },
    pt: { title: 'Primeira Captura', help: ['Pretas e brancas colocam pedras alternadamente nos cruzamentos', 'Liberdade = ponto vazio encostado num grupo (cima, baixo, lados)', 'Feche a última liberdade de um grupo rival para capturá-lo e vencer!', 'O número em cada grupo = liberdades restantes. Anel vermelho = só uma!', 'Não pode jogar onde sua pedra não tem liberdades (exceto se capturar). L — esconder números'], helpTouch: ['Pretas e brancas colocam pedras alternadamente nos cruzamentos', 'Liberdade = ponto vazio encostado num grupo (cima, baixo, lados)', 'Feche a última liberdade de um grupo rival para capturá-lo e vencer!', 'O número em cada grupo = liberdades restantes. Anel vermelho = só uma!', 'Toque num ponto para jogar. Sem liberdades não pode (exceto se capturar)'], m_c7: 'Contra o PC 7×7', m_c9: 'Contra o PC 9×9', m_p7: '2 jogadores 7×7', m_p9: '2 jogadores 9×9', black: 'Pretas', white: 'Brancas', you: 'Você', yourTurn: 'Sua vez', thinking: 'O computador está pensando…', blackTurn: 'Vez das pretas', whiteTurn: 'Vez das brancas', captured: 'Captura!', noLibs: 'Sem liberdades aí — não pode!', noMoves: 'Sem lances legais', firstCap: 'Quem captura primeiro vence', libs: 'Liberdades', show: 'Números', atari: 'Atari!', moves: 'Lances' },
    ru: { title: 'Первый захват', help: ['Чёрные и белые по очереди ставят камни на пересечения', 'Дамэ (свобода) — пустая точка рядом с группой (сверху, снизу, слева, справа)', 'Закрой последнюю свободу группы соперника — захвати её и победи!', 'Число на группе = сколько свобод осталось. Красное кольцо = всего одна!', 'Нельзя ставить камень туда, где у него нет свобод (если он не захватывает). L — скрыть числа'], helpTouch: ['Чёрные и белые по очереди ставят камни на пересечения', 'Дамэ (свобода) — пустая точка рядом с группой (сверху, снизу, слева, справа)', 'Закрой последнюю свободу группы соперника — захвати её и победи!', 'Число на группе = сколько свобод осталось. Красное кольцо = всего одна!', 'Коснись точки, чтобы сходить. Нельзя ставить без свобод (если не захват)'], m_c7: 'С компьютером 7×7', m_c9: 'С компьютером 9×9', m_p7: '2 игрока 7×7', m_p9: '2 игрока 9×9', black: 'Чёрные', white: 'Белые', you: 'Ты', yourTurn: 'Твой ход', thinking: 'Компьютер думает…', blackTurn: 'Ход чёрных', whiteTurn: 'Ход белых', captured: 'Захват!', noLibs: 'Там нет свобод — нельзя!', noMoves: 'Нет разрешённых ходов', firstCap: 'Кто первым захватит — победил', libs: 'Свободы', show: 'Числа', atari: 'Атари!', moves: 'Ходы' },
    de: { title: 'Erster Fang', help: ['Schwarz und Weiß setzen abwechselnd einen Stein auf die Kreuzungen', 'Eine Freiheit ist ein leerer Punkt neben einer Gruppe (oben, unten, links, rechts)', 'Besetz die letzte Freiheit einer gegnerischen Gruppe, dann ist sie gefangen — und du gewinnst!', 'Die Zahl auf jeder Gruppe = übrige Freiheiten. Roter Ring = nur noch eine!', 'Kein Zug, wo dein Stein keine Freiheit hat (außer er fängt). L — Zahlen ausblenden'], helpTouch: ['Schwarz und Weiß setzen abwechselnd einen Stein auf die Kreuzungen', 'Eine Freiheit ist ein leerer Punkt neben einer Gruppe (oben, unten, links, rechts)', 'Besetz die letzte Freiheit einer gegnerischen Gruppe, dann ist sie gefangen — und du gewinnst!', 'Die Zahl auf jeder Gruppe = übrige Freiheiten. Roter Ring = nur noch eine!', 'Tippe auf einen Punkt. Kein Zug ohne Freiheit (außer er fängt)'], m_c7: 'Gegen PC 7×7', m_c9: 'Gegen PC 9×9', m_p7: '2 Spieler 7×7', m_p9: '2 Spieler 9×9', black: 'Schwarz', white: 'Weiß', you: 'Du', yourTurn: 'Du bist dran', thinking: 'Der Computer denkt nach…', blackTurn: 'Schwarz ist dran', whiteTurn: 'Weiß ist dran', captured: 'Gefangen!', noLibs: 'Dort gibt es keine Freiheit — verboten!', noMoves: 'Kein erlaubter Zug mehr', firstCap: 'Wer zuerst fängt, gewinnt', libs: 'Freiheiten', show: 'Zahlen', atari: 'Atari!', moves: 'Züge' },
  };

  // ---------- מצב המשחק ----------
  const sizeOf = g => (g.mode === 'c9' || g.mode === 'p9' ? 9 : 7);
  const vsCpu = g => g.mode === 'c7' || g.mode === 'c9';
  const isHuman = (g, col) => !vsCpu(g) || col === g.s.me;   // נגד המחשב הצבעים מתחלפים בכל משחק (השחור תמיד מתחיל)
  const TOGGLE = { x: 596, y: 512, w: 180, h: 44 };

  function analyze(S) {
    const G = groups(S.P);
    S.G = G; S.lab = Int16Array.from(S.P.lab);
    S.legal = new Set(legalMoves(S.P, G));
  }
  function beginTurn(g) {
    const S = g.s, P = S.P;
    analyze(S);
    if (!S.legal.size) return finish(g, 3 - P.turn, 'noMoves', []);
    // אזהרת אטארי
    if (!g.demo) for (const gr of S.G) if (gr.libs.length === 1 && gr.col === P.turn && isHuman(g, P.turn) && !S.warned.has(gr.stones.join(','))) {
      S.warned.add(gr.stones.join(','));
      g.msg(g.t('atari'), 900, '#ff6b6b');
    }
    if (!isHuman(g, P.turn) && !g.demo) {
      if (!S.mind) S.mind = newMind(window.HumanBot ? HumanBot.Human.SKILLS[g.diff] : [0.2, 0.55, 0.9][g.diff]);
      const r = cpuThink(P, S.mind, S.last, LEVELS[g.diff]);
      S.think = { move: r.move, t0: g.time, wait: r.wait };
    }
  }
  function finish(g, winner, why, caps) {
    const S = g.s;
    S.over = true; S.winner = winner; S.why = why; S.overT = g.time;
    if (g.demo) return;
    const txt = g.t(why === 'cap' ? 'captured' : why);
    if (g.mode === 'p7' || g.mode === 'p9') {
      S.wins[winner === BLACK ? 0 : 1]++;
      g.end({ winner: g.t(winner === BLACK ? 'black' : 'white'), score: null, text: txt, delay: 1500 });
    } else if (winner === S.me) g.end({ result: 'win', score: Math.ceil(S.P.ply / 2), scoreLabel: g.t('moves'), text: txt, delay: 1500 });
    else g.end({ result: 'lose', score: null, text: txt, delay: 1500 });
  }
  function place(g, sq) {
    const S = g.s, P = S.P, L = S.L;
    const tr = tryAt(P, sq);
    if (!tr.ok) return false;
    S.drop = { sq, t: 0 };
    S.last = sq;
    put(P, sq);
    g.sfx('place', { p: P.turn === WHITE ? 1 : 1.12 });
    if (tr.cap.length) {
      S.capt = { stones: tr.cap, col: P.turn };   // הצבע של האבנים שנלכדו = מי שתורו עכשיו
      for (const s of tr.cap) g.burst(ptX(L, s), ptY(L, s), { n: 18, color: P.turn === BLACK ? ['#22252d', '#6b7180', '#ffd34d'] : ['#ffffff', '#cfd3dc', '#ffd34d'], speed: 4.5, life: 50, size: 6 });
      g.float(ptX(L, sq), ptY(L, sq) - 40, g.t('captured'), { color: '#ffd34d', size: 34, life: 80 });
      g.sfx('boom'); g.shake(8); g.flash('#fff2b0', 0.25);
      for (const s of tr.cap) P.b[s] = 0;
      analyze(S);
      finish(g, 3 - P.turn, 'cap', tr.cap);
      return true;
    }
    beginTurn(g);
    return true;
  }
  const canAct = g => { const S = g.s; return !S.over && !S.think && isHuman(g, S.P.turn) && g.state === 'play'; };
  function clickSq(g, sq) {
    const S = g.s;
    if (!canAct(g) || sq < 0) return;
    if (S.P.b[sq]) { S.focus = sq; g.sfx('tick'); return; }
    if (!S.legal.has(sq)) { g.sfx('error'); g.msg(g.t('noLibs'), 1200, '#ff8a8a'); S.nudge = { sq, t: 0 }; return; }
    place(g, sq);
  }
  function moveCursor(g, dx, dy) {
    const S = g.s, n = S.P.n;
    const r = Math.max(0, Math.min(n - 1, ((S.cur / n) | 0) + dy)), c = Math.max(0, Math.min(n - 1, (S.cur % n) + dx));
    S.cur = r * n + c; S.kbd = true; S.hover = S.cur; g.sfx('tick');
  }
  function botMove(g) {
    const S = g.s;
    if (!canAct(g) || g.frame % 14) return;
    if (!S.botMind) S.botMind = newMind(0.6, 5);
    const r = cpuThink(S.P, S.botMind, S.last, LEVELS[1]);
    if (r.move >= 0) clickSq(g, r.move);
  }

  // ----- ציור -----
  function drawLibs(g, ctx, S, t) {
    const L = S.L, P = S.P, R = L.sp * 0.44;
    for (const gr of S.G) {
      const n = gr.libs.length;
      if (n === 1 && !S.over) {
        const k = 0.55 + 0.45 * Math.sin(t * 7);
        for (const s of gr.stones) { ctx.strokeStyle = `rgba(255,60,60,${k})`; ctx.lineWidth = 4; g.circle(ctx, ptX(L, s), ptY(L, s), R + 5); ctx.stroke(); }
      }
      if (!S.showLibs) continue;
      // התג עם המספר יושב על האבן הכי עליונה-ימנית של הקבוצה
      let anchor = gr.stones[0];
      for (const s of gr.stones) if (ptY(L, s) < ptY(L, anchor) || (ptY(L, s) === ptY(L, anchor) && ptX(L, s) > ptX(L, anchor))) anchor = s;
      const x = ptX(L, anchor) + R * 0.62, y = ptY(L, anchor) - R * 0.62, br = L.sp * 0.19;
      ctx.fillStyle = libColor(n); g.circle(ctx, x, y, br); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2; ctx.stroke();
      g.text(ctx, String(n), x, y + 1, { size: br * 1.35, weight: 900, color: n === 2 ? '#2a1a00' : '#fff' });
    }
  }
  function drawFocus(g, ctx, S, t) {
    // מעבר עכבר / סמן מעל אבן: מראים את החירויות שלה כנקודות זוהרות
    const L = S.L, P = S.P, sq = S.hover;
    if (sq == null || sq < 0 || !P.b[sq] || !S.G) return;
    const gr = S.G[S.lab[sq]];
    if (!gr) return;
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3;
    for (const s of gr.stones) { g.circle(ctx, ptX(L, s), ptY(L, s), L.sp * 0.48); ctx.stroke(); }
    for (const l of gr.libs) {
      const x = ptX(L, l), y = ptY(L, l), c = libColor(gr.libs.length);
      ctx.fillStyle = c; ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 5); g.circle(ctx, x, y, L.sp * 0.3); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = c; g.circle(ctx, x, y, L.sp * 0.12); ctx.fill();
    }
  }
  function drawPanel(g, ctx, S, t) {
    const x0 = 588, w = 196, P = S.P;
    const card = (y, col, label, active) => {
      g.rr(ctx, x0, y, w, 150, 18);
      ctx.fillStyle = active ? 'rgba(255,214,120,.22)' : 'rgba(0,0,0,.28)'; ctx.fill();
      ctx.strokeStyle = active ? '#ffd678' : 'rgba(255,255,255,.14)'; ctx.lineWidth = active ? 3 : 1.5; ctx.stroke();
      drawStone(ctx, x0 + w / 2, y + 52, 30, col, { face: S.over && S.winner !== col, scale: active ? 1 + 0.04 * Math.sin(t * 5) : 1 });
      g.text(ctx, label, x0 + w / 2, y + 106, { size: 19, weight: 900, color: '#fff', maxW: w - 16 });
      // החירויות של הקבוצה הכי חלשה
      let min = 99;
      for (const gr of S.G || []) if (gr.col === col) min = Math.min(min, gr.libs.length);
      if (min < 99) {
        g.text(ctx, g.t('libs'), x0 + w / 2 + (g.rtl ? 6 : -6), y + 132, { size: 14, weight: 700, color: 'rgba(255,255,255,.75)', align: g.rtl ? 'left' : 'right' });
        g.text(ctx, String(min), x0 + w / 2 + (g.rtl ? -4 : 4), y + 132, { size: 16, weight: 900, color: libColor(min), align: g.rtl ? 'right' : 'left', dir: 'ltr' });
      }
    };
    const who = col => (vsCpu(g) ? (col === S.me ? g.t('you') + ' · ' : g.t('cpu') + ' · ') + g.t(col === BLACK ? 'black' : 'white') : g.t(col === BLACK ? 'black' : 'white'));
    card(24, BLACK, who(BLACK), !S.over && P.turn === BLACK);
    card(186, WHITE, who(WHITE), !S.over && P.turn === WHITE);
    // שורת מצב
    let msg;
    if (S.over) msg = S.why === 'cap' ? g.t('captured') : g.t(S.why);
    else if (!vsCpu(g)) msg = g.t(P.turn === BLACK ? 'blackTurn' : 'whiteTurn');
    else msg = P.turn === S.me ? g.t('yourTurn') : g.t('thinking');
    g.rr(ctx, x0, 352, w, 56, 16); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    g.text(ctx, msg, x0 + w / 2, 380, { size: 18, weight: 900, color: S.over ? '#ffd34d' : '#fff', alpha: S.think ? 0.6 + 0.4 * Math.sin(t * 6) : 1, maxW: w - 16 });
    g.text(ctx, g.t('firstCap'), x0 + w / 2, 440, { size: 15, weight: 800, color: '#ffd678', maxW: w - 10 });
    // מקרא צבעים
    [[3, '#3ccf7a'], [2, '#ffb020'], [1, '#ff4d4d']].forEach(([n, c], i) => {
      const x = x0 + 40 + i * 58;
      ctx.fillStyle = c; g.circle(ctx, x, 476, 13); ctx.fill();
      g.text(ctx, n === 3 ? '3+' : String(n), x, 477, { size: 13, weight: 900, color: n === 2 ? '#2a1a00' : '#fff' });
    });
    // כפתור הצגת המספרים
    g.rr(ctx, TOGGLE.x, TOGGLE.y, TOGGLE.w, TOGGLE.h, 14);
    ctx.fillStyle = S.showLibs ? 'rgba(60,207,122,.35)' : 'rgba(255,255,255,.1)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.5; ctx.stroke();
    g.text(ctx, (S.showLibs ? '👁 ' : '◌ ') + g.t('show'), TOGGLE.x + TOGGLE.w / 2, TOGGLE.y + TOGGLE.h / 2 + 1, { size: 17, weight: 800, color: '#fff' });
  }

  GK.register('capture-go', {
    w: W, h: H, bg: '#1e2a3a', accent: '#ffd678',
    modes: [{ id: 'c7', label: 'm_c7' }, { id: 'c9', label: 'm_c9' }, { id: 'p7', label: 'm_p7' }, { id: 'p9', label: 'm_p9' }],
    diffs: true, diffModes: ['c7', 'c9'],
    text: TEXT,

    setup(g) { g.s = { wins: [0, 0], showLibs: g.load('libs', true), me: WHITE }; },
    init(g) {
      const old = g.s || {};
      const n = g.demo ? 9 : sizeOf(g);
      const me = g.demo ? (old.me || WHITE) : 3 - (old.me || WHITE);
      const S = g.s = { me, wins: old.wins || [0, 0], showLibs: old.showLibs !== false, P: newPos(n), L: layout(n), think: null, over: false, last: -1, cur: ((n - 1) >> 1) * n + ((n - 1) >> 1), kbd: false, hover: -1, drop: null, capt: null, nudge: null, warned: new Set(), mind: null, botMind: null };
      if (g.demo) {
        const rnd = g.seeded(21), P = S.P;
        for (let i = 0; i < 16; i++) { const G = groups(P); const ms = legalMoves(P, G).filter(m => { const tr = tryAt(P, m); return !tr.cap.length && tr.self >= 2; }); if (!ms.length) break; put(P, ms[Math.floor(rnd() * ms.length)]); }
      }
      beginTurn(g);
    },
    step(g) {
      const S = g.s;
      if (S.drop && ++S.drop.t > 12) S.drop = null;
      if (S.nudge && ++S.nudge.t > 18) S.nudge = null;
      if (g.hit('ArrowLeft')) moveCursor(g, -1, 0);
      if (g.hit('ArrowRight')) moveCursor(g, 1, 0);
      if (g.hit('ArrowUp')) moveCursor(g, 0, -1);
      if (g.hit('ArrowDown')) moveCursor(g, 0, 1);
      if (g.hit('KeyL')) { S.showLibs = !S.showLibs; g.save('libs', S.showLibs); g.sfx('click'); }
      if (g.hit('Space') || g.hit('Enter') || g.hit('NumpadEnter')) { S.kbd = true; clickSq(g, S.cur); }
      if (S.think && !S.over && g.time - S.think.t0 >= S.think.wait) { const m = S.think.move; S.think = null; if (m >= 0) place(g, m); }
      let nb = 0, nw = 0;
      for (const v of S.P.b) { if (v === BLACK) nb++; else if (v === WHITE) nw++; }
      if (vsCpu(g)) g.hud([[g.t('you'), g.t(S.me === BLACK ? 'black' : 'white'), S.me === BLACK ? '#c9ced9' : '#ffffff'], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
      else g.hud([[g.t('black'), nb, '#c9ced9'], [g.t('white'), nw, '#ffffff'], ['🏆', S.wins[0] + ' : ' + S.wins[1]]]);
    },
    bot(g) { botMove(g); },
    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      const sq = sqAt(S.L, p.x, p.y);
      if (type === 'down') {
        if (p.x >= TOGGLE.x && p.x <= TOGGLE.x + TOGGLE.w && p.y >= TOGGLE.y && p.y <= TOGGLE.y + TOGGLE.h) { S.showLibs = !S.showLibs; g.save('libs', S.showLibs); g.sfx('click'); return; }
        S.kbd = false; S.hover = sq;
        if (sq >= 0) S.cur = sq;
        clickSq(g, sq);
      } else if (type === 'move') {
        S.hover = sq;
        g.canvas.style.cursor = canAct(g) && sq >= 0 && S.legal.has(sq) ? 'pointer' : 'default';
      }
    },
    draw(g, ctx, alpha) {
      const S = g.s, P = S.P, L = S.L, t = g.frame / 60;
      const bg = ctx.createRadialGradient(W * 0.37, H / 2, 60, W * 0.37, H / 2, W * 0.8);
      bg.addColorStop(0, '#34506e'); bg.addColorStop(1, '#141d29');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      drawBoard(ctx, L, t);
      const R = L.sp * 0.44;
      // אבן רפאים מתחת לעכבר
      const act = canAct(g);
      const ghost = S.kbd ? S.cur : S.hover;
      if (act && ghost >= 0 && !P.b[ghost]) {
        const ok = S.legal.has(ghost);
        drawStone(ctx, ptX(L, ghost), ptY(L, ghost), R, P.turn, { alpha: ok ? 0.4 : 0.15 });
        if (!ok) { ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 4; const x = ptX(L, ghost), y = ptY(L, ghost), d = R * 0.5; ctx.beginPath(); ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d); ctx.moveTo(x + d, y - d); ctx.lineTo(x - d, y + d); ctx.stroke(); }
      }
      const atariSet = new Set();
      for (const gr of S.G || []) if (gr.libs.length === 1) for (const s of gr.stones) atariSet.add(s);
      for (let sq = 0; sq < P.n * P.n; sq++) {
        if (!P.b[sq]) continue;
        let x = ptX(L, sq);
        const y = ptY(L, sq);
        if (S.nudge && S.nudge.sq === sq) x += Math.sin(S.nudge.t * 1.4) * 4;
        const sc = S.drop && S.drop.sq === sq ? 1 + 0.35 * (1 - g.ease.out(Math.min(1, (S.drop.t + alpha) / 12))) : 1;
        drawStone(ctx, x, y, R, P.b[sq], { scale: sc, face: atariSet.has(sq) });
      }
      // האבנים שנלכדו עפות למעלה
      if (S.capt) {
        const k = Math.min(1, (g.time - S.overT) / 1.2);
        for (const s of S.capt.stones) drawStone(ctx, ptX(L, s), ptY(L, s) - k * 80, R, S.capt.col, { alpha: 1 - k, scale: 1 + k * 0.5, face: true });
      }
      if (S.last >= 0 && P.b[S.last]) { ctx.strokeStyle = P.b[S.last] === BLACK ? '#ffd34d' : '#e0533a'; ctx.lineWidth = 3; g.circle(ctx, ptX(L, S.last), ptY(L, S.last), R * 0.38); ctx.stroke(); }
      drawLibs(g, ctx, S, t);
      drawFocus(g, ctx, S, t);
      if (S.kbd && act) { ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); g.circle(ctx, ptX(L, S.cur), ptY(L, S.cur), R + 7); ctx.stroke(); ctx.setLineDash([]); }
      drawPanel(g, ctx, S, t);
    },
    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      const bg = ctx.createRadialGradient(w * 0.4, h / 2, 50, w * 0.4, h / 2, w * 0.75);
      bg.addColorStop(0, '#3d6185'); bg.addColorStop(1, '#141d29');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.42, h * 0.52); ctx.rotate(-0.12); ctx.translate(-260, -260);
      const L = { n: 9, sp: 62, x0: 12, y0: 12, size: 62 * 8, pad: 40 };
      drawBoard(ctx, L, 0);
      const R = L.sp * 0.44, P = (c, r) => [L.x0 + c * L.sp, L.y0 + r * L.sp];
      const blacks = [[3, 3], [4, 4], [2, 5], [6, 5], [4, 2], [3, 6], [1, 2]], whites = [[4, 3], [3, 4], [5, 5], [2, 2], [6, 6], [5, 6]];
      for (const [c, r] of blacks) drawStone(ctx, ...P(c, r), R, BLACK);
      for (const [c, r] of whites) drawStone(ctx, ...P(c, r), R, WHITE, { face: c === 4 && r === 3 });
      // הקבוצה הלבנה באטארי: טבעת אדומה, והאבן השחורה הלוכדת נוחתת
      ctx.strokeStyle = 'rgba(255,60,60,.95)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(...P(4, 3), R + 6, 0, TAU); ctx.stroke();
      const [lx, ly] = P(5, 3);
      ctx.fillStyle = 'rgba(255,214,90,.45)'; ctx.beginPath(); ctx.arc(lx, ly, R * 0.9, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,230,140,.9)'; ctx.lineWidth = 5; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(lx + 90, ly - 80); ctx.quadraticCurveTo(lx + 40, ly - 70, lx + 8, ly - 12); ctx.stroke(); ctx.setLineDash([]);
      drawStone(ctx, lx + 96, ly - 92, R * 1.2, BLACK);
      for (const [c, r, n] of [[5, 5, 2], [2, 2, 4], [6, 6, 3]]) {
        const [x, y] = P(c, r);
        ctx.fillStyle = libColor(n); ctx.beginPath(); ctx.arc(x + R * 0.62, y - R * 0.62, 12, 0, TAU); ctx.fill();
        k.text(ctx, String(n), x + R * 0.62, y - R * 0.62 + 1, { size: 16, weight: 900, color: n === 2 ? '#2a1a00' : '#fff' });
      }
      ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(P(4, 3)[0] + R * 0.62, P(4, 3)[1] - R * 0.62, 13, 0, TAU); ctx.fill();
      k.text(ctx, '1', P(4, 3)[0] + R * 0.62, P(4, 3)[1] - R * 0.62 + 1, { size: 17, weight: 900, color: '#fff' });
      ctx.restore();
      // ניצוצות
      const rnd = k.seeded(8);
      for (let i = 0; i < 30; i++) {
        const a = rnd() * TAU, r = 60 + rnd() * 120;
        ctx.fillStyle = ['#ffd34d', '#ffffff', '#ff8a5c'][i % 3];
        ctx.beginPath(); ctx.arc(w * 0.5 + Math.cos(a) * r, h * 0.42 + Math.sin(a) * r * 0.6, 2 + rnd() * 3, 0, TAU); ctx.fill();
      }
      drawStone(ctx, w - 150, h - 150, 70, WHITE, { face: true });
      drawStone(ctx, w - 70, 120, 56, BLACK);
    },

    dev: { newPos, groups, legalMoves, tryAt, put, cpuThink, newMind, LEVELS, BLACK, WHITE },
  });
})();
