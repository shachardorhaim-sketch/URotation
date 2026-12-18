// ============================================================
//  ביליארד: שמונה בכיס — משחק 2D של URotation (המנוע: g2d/kit.js)
//  שולחן במבט מלמעלה עם פיזיקה אמיתית של כדורים (התנגשויות, דפנות, חיכוך) וקו כיוון.
//  חוקי 8-בול מפושטים לילדים: מכניסים את כל הקבוצה שלך (מלאים או פסים) ואז את השמינייה.
//  נגד המחשב (HumanBot) או 2 שחקנים על אותו מכשיר.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const PX0 = 90, PX1 = 710, PY0 = 172, PY1 = 482, CX = (PX0 + PX1) / 2, CY = (PY0 + PY1) / 2;
  const R = 10.5;
  const GAPC = 32, GAPS = 19;                              // פתחי הכיסים בדפנות (פינה, אמצע) — רחבים מעט, כמו שולחן לילדים
  const POCKETS = [[PX0 - 3, PY0 - 3, 24], [CX, PY0 - 9, 19], [PX1 + 3, PY0 - 3, 24], [PX0 - 3, PY1 + 3, 24], [CX, PY1 + 9, 19], [PX1 + 3, PY1 + 3, 24]];
  const MU = 165, VMAX = 1150, E_BALL = 0.95, E_RAIL = 0.78;   // חיכוך (פיקסלים לשנייה²), מהירות מקסימלית, קפיציות
  const SUB = 6, DT = 1 / 60 / SUB;
  const HEAD = { x: PX0 + (PX1 - PX0) * 0.25, y: CY }, FOOT = { x: PX0 + (PX1 - PX0) * 0.72, y: CY };
  const COLORS = ['#ffffff', '#f7c600', '#1d5fd1', '#e0302b', '#6b2fb0', '#f37a12', '#11894a', '#8a1c1c', '#151515'];
  const colOf = n => COLORS[n > 8 ? n - 8 : n];
  const kind = n => (n === 0 ? 'cue' : n === 8 ? 'eight' : n < 8 ? 'solid' : 'stripe');
  const BAR = { x: 170, y: 540, w: 460, h: 24 };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const PCOL = ['#ff7a59', '#59c3ff'];

  // ================= פיזיקה =================
  function rack() {
    const balls = [{ n: 0, x: HEAD.x, y: HEAD.y, vx: 0, vy: 0, in: false, sink: 0, spin: 0 }];
    // משולש: השמינייה באמצע השורה השלישית, בפינות האחוריות מלא ופס
    const rest = GK.U.shuffle([1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]);
    const order = [];
    let solid = rest.find(n => n < 8), stripe = rest.find(n => n > 8);
    const mid = rest.filter(n => n !== solid && n !== stripe);
    for (let row = 0, k = 0; row < 5; row++) for (let i = 0; i <= row; i++, k++) {
      let n;
      if (row === 2 && i === 1) n = 8;
      else if (row === 4 && i === 0) n = solid;
      else if (row === 4 && i === 4) n = stripe;
      else n = mid.pop();
      const x = FOOT.x + row * R * 2 * 0.866 + 0.01, y = FOOT.y + (i - row / 2) * (R * 2 + 0.2);
      order.push({ n, x, y, vx: 0, vy: 0, in: false, sink: 0, spin: 0 });
    }
    return balls.concat(order);
  }
  function hitBalls(a, b, log) {
    let dx = b.x - a.x, dy = b.y - a.y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= 4 * R * R || d2 < 1e-9) return;
    // חוזרים אחורה בזמן לרגע המגע המדויק, כדי שכיוון המכה יהיה מדויק (בלי זה מכה חתוכה יוצאת עקומה)
    const wx = b.vx - a.vx, wy = b.vy - a.vy, A = wx * wx + wy * wy, B = dx * wx + dy * wy;
    let back = 0;
    if (A > 1e-6 && B < 0) { back = (-B - Math.sqrt(Math.max(0, B * B - A * (d2 - 4 * R * R)))) / A; back = Math.max(back, -DT * 1.5); }
    a.x += a.vx * back; a.y += a.vy * back; b.x += b.vx * back; b.y += b.vy * back;
    dx = b.x - a.x; dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1e-6, nx = dx / d, ny = dy / d, over = 2 * R - d;
    if (over > 0) { a.x -= nx * over / 2; a.y -= ny * over / 2; b.x += nx * over / 2; b.y += ny * over / 2; }
    const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rv < 0) {
      const j = -(1 + E_BALL) * rv / 2;
      a.vx -= j * nx; a.vy -= j * ny; b.vx += j * nx; b.vy += j * ny;
    }
    a.x -= a.vx * back; a.y -= a.vy * back; b.x -= b.vx * back; b.y -= b.vy * back;
    if (rv >= 0) return;
    if (log) {
      if (log.first == null) { if (a.n === 0) log.first = b.n; else if (b.n === 0) log.first = a.n; }
      log.clicks.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: -rv });
    }
  }
  const nearCornerY = y => y < PY0 + GAPC || y > PY1 - GAPC;
  const inGapX = x => x < PX0 + GAPC || x > PX1 - GAPC || Math.abs(x - CX) < GAPS;
  function rails(b, log) {
    let hit = 0;
    if (b.x - R < PX0 && b.vx < 0 && !nearCornerY(b.y)) { b.x = PX0 + R; b.vx = -b.vx * E_RAIL; b.vy *= 0.97; hit = -b.vx; }
    if (b.x + R > PX1 && b.vx > 0 && !nearCornerY(b.y)) { b.x = PX1 - R; b.vx = -b.vx * E_RAIL; b.vy *= 0.97; hit = b.vx; }
    if (b.y - R < PY0 && b.vy < 0 && !inGapX(b.x)) { b.y = PY0 + R; b.vy = -b.vy * E_RAIL; b.vx *= 0.97; hit = -b.vy; }
    if (b.y + R > PY1 && b.vy > 0 && !inGapX(b.x)) { b.y = PY1 - R; b.vy = -b.vy * E_RAIL; b.vx *= 0.97; hit = b.vy; }
    // הלסתות של הכיס: כדור שנכנס לפתח ולא נפל חוזר לשולחן
    if (b.x < PX0 - 4) { b.x = PX0 - 4; b.vx = Math.abs(b.vx) * 0.5; hit = 1; }
    if (b.x > PX1 + 4) { b.x = PX1 + 4; b.vx = -Math.abs(b.vx) * 0.5; hit = 1; }
    if (b.y < PY0 - 4) { b.y = PY0 - 4; b.vy = Math.abs(b.vy) * 0.5; hit = 1; }
    if (b.y > PY1 + 4) { b.y = PY1 + 4; b.vy = -Math.abs(b.vy) * 0.5; hit = 1; }
    if (hit && log) { log.rails++; if (hit > 60) log.thuds.push({ x: b.x, y: b.y, v: hit }); }
  }
  function pocketOf(b) { for (let i = 0; i < POCKETS.length; i++) { const p = POCKETS[i]; if (Math.hypot(b.x - p[0], b.y - p[1]) < p[2]) return i; } return -1; }
  // צעד פיזיקה מלא (1/60 שנייה); log אוסף מה קרה במכה
  function physStep(balls, log) {
    for (let s = 0; s < SUB; s++) {
      for (const b of balls) {
        if (b.in || (!b.vx && !b.vy)) continue;
        b.x += b.vx * DT; b.y += b.vy * DT;
        const v = Math.hypot(b.vx, b.vy), nv = v - MU * DT;
        b.spin += v * DT / R;
        if (nv <= 3) { b.vx = b.vy = 0; } else { b.vx *= nv / v; b.vy *= nv / v; }
      }
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i]; if (a.in) continue;
        for (let j = i + 1; j < balls.length; j++) { const b = balls[j]; if (!b.in) hitBalls(a, b, log); }
      }
      for (const b of balls) {
        if (b.in) continue;
        rails(b, log);
        const p = pocketOf(b);
        if (p >= 0) { b.in = true; b.vx = b.vy = 0; b.pk = p; b.sink = 1; if (log) log.potted.push(b.n); }
      }
    }
  }
  const moving = balls => balls.some(b => !b.in && (b.vx || b.vy));

  // ================= קו הכיוון =================
  // הקרן מהכדור הלבן: באיזה כדור או דופן היא פוגעת קודם
  function rayCast(balls, cue, a) {
    const dx = Math.cos(a), dy = Math.sin(a);
    let best = Infinity, hitBall = null;
    for (const b of balls) {
      if (b.in || b === cue) continue;
      const fx = b.x - cue.x, fy = b.y - cue.y, t = fx * dx + fy * dy;
      if (t <= 0) continue;
      const d2 = fx * fx + fy * fy - t * t, rr = 4 * R * R;
      if (d2 > rr) continue;
      const tt = t - Math.sqrt(rr - d2);
      if (tt < best) { best = tt; hitBall = b; }
    }
    const tw = Math.min(dx > 0 ? (PX1 - R - cue.x) / dx : dx < 0 ? (PX0 + R - cue.x) / dx : Infinity, dy > 0 ? (PY1 - R - cue.y) / dy : dy < 0 ? (PY0 + R - cue.y) / dy : Infinity);
    if (tw < best) return { t: tw, ball: null, gx: cue.x + dx * tw, gy: cue.y + dy * tw };
    return { t: best, ball: hitBall, gx: cue.x + dx * best, gy: cue.y + dy * best };
  }

  // ================= המחשב משחק כמו בן אדם =================
  // המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots)
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS).
  // הוא חושב לפני מכה (ponder — יותר אפשרויות = יותר זמן), בוחר כדור וכיס לפי כמה המכה קלה,
  // והיד שלו טועה: בכיוון — aim(), ובכוח — הרעד של זמן התגובה כשהוא משחרר את פס הכוח.
  // שחקן חלש גם רואה פחות טוב איזו מכה הכי קלה (בוחר לפעמים מכה קשה יותר).
  // אותו "בן אדם" ברמה 0.6 יושב בכיסא שלך בבדיקות (bot) — כך נמדד האיזון.
  const AIM_K = 2.0;                     // כמה מהטעות של היד (aim) נכנסת לכיוון של הכדור הצבעוני (אדם רגיל: בערך 6°)
  const POW_K = 0.8;                     // כוח (חלק מהכוח הרצוי) לשנייה של רעד בשחרור
  const THINK = { base: 0.9, max: 2.6 };
  function segClear(balls, x1, y1, x2, y2, skip, rad) {
    const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
    for (const b of balls) {
      if (b.in || skip.includes(b)) continue;
      let t = L2 ? ((b.x - x1) * dx + (b.y - y1) * dy) / L2 : 0;
      t = clamp(t, 0, 1);
      if (Math.hypot(b.x - (x1 + dx * t), b.y - (y1 + dy * t)) < rad) return false;
    }
    return true;
  }
  const targetsFor = (S, p) => {
    const gp = S.group[p], left = S.balls.filter(b => !b.in && b.n !== 0 && b.n !== 8 && (!gp || kind(b.n) === gp));
    if (gp && !left.length) return S.balls.filter(b => !b.in && b.n === 8);
    return left;
  };
  // כל המכות האפשריות: כדור × כיס, עם ציון קלות
  function shotList(S, cue, p) {
    const out = [], tg = targetsFor(S, p);
    for (const b of tg) for (let i = 0; i < POCKETS.length; i++) {
      const [px, py] = POCKETS[i], side = i === 1 || i === 4;
      const dx = px - b.x, dy = py - b.y, d2 = Math.hypot(dx, dy), ux = dx / d2, uy = dy / d2;
      if (side && Math.abs(uy) < 0.55) continue;                       // לכיס האמצעי רק בזווית פתוחה
      const gx = b.x - ux * 2 * R, gy = b.y - uy * 2 * R;
      const cx = gx - cue.x, cy = gy - cue.y, d1 = Math.hypot(cx, cy);
      if (d1 < 1) continue;
      const cos = (cx * ux + cy * uy) / d1;
      if (cos < 0.2) continue;
      if (!segClear(S.balls, cue.x, cue.y, gx, gy, [cue, b], 2 * R - 0.5)) continue;
      if (!segClear(S.balls, b.x, b.y, px, py, [b, cue], 2 * R - 0.5)) continue;
      const score = cos * cos / (1 + d1 / 700 + d2 / 450);
      // הכוח: הכדור צריך להגיע לכיס, והלבן מאבד מהירות בדרך ובזווית
      const vObj = Math.sqrt(2 * MU * (d2 + 20)) * 1.15 + 60, vHit = vObj / (cos * (1 + E_BALL) / 2), v0 = Math.sqrt(vHit * vHit + 2 * MU * d1);
      out.push({ a: Math.atan2(cy, cx), p: clamp(v0 / VMAX, 0.12, 1), score, ball: b, pocket: i, gx, gy });
    }
    return out.sort((x, y) => y.score - x.score);
  }
  function planShot(S, p, H) {
    const cue = S.balls[0], list = shotList(S, cue, p);
    let pick = list[0];
    // מי שפחות מנוסה לא תמיד מזהה את המכה הכי קלה
    if (list.length > 1 && H.uniform() > H.skill * 0.9 + 0.1) pick = list[Math.min(list.length - 1, 1 + Math.floor(H.uniform() * 2))];
    if (pick) return { a: pick.a, p: pick.p, n: list.length, ball: pick.ball, pocket: pick.pocket, cue };
    // אין מכה טובה: לפחות לפגוע בכדור שלי (כדי לא לעשות פאול)
    const tg = targetsFor(S, p).sort((a, b) => Math.hypot(a.x - cue.x, a.y - cue.y) - Math.hypot(b.x - cue.x, b.y - cue.y));
    for (const b of tg) if (segClear(S.balls, cue.x, cue.y, b.x, b.y, [cue, b], 2 * R - 0.5)) return { a: Math.atan2(b.y - cue.y, b.x - cue.x), p: 0.42, n: 1 };
    const b = tg[0] || S.balls.find(x => !x.in && x.n);
    return { a: b ? Math.atan2(b.y - cue.y, b.x - cue.x) + (H.uniform() - 0.5) * 0.3 : 0, p: 0.5, n: 1 };
  }
  // הבחירה של בן אדם עם כדור ביד: מקום מאחורי הכדור, בקו ישר לכיס
  function planPlace(S, p, H) {
    const tg = targetsFor(S, p);
    let best = null;
    for (const b of tg) for (let i = 0; i < POCKETS.length; i++) {
      const [px, py] = POCKETS[i], dx = px - b.x, dy = py - b.y, d = Math.hypot(dx, dy);
      const x = b.x - dx / d * 110, y = b.y - dy / d * 110;
      if (!placeOk(S, x, y)) continue;
      if (!segClear(S.balls, b.x, b.y, px, py, [b, S.balls[0]], 2 * R - 0.5)) continue;
      const sc = 1 / (1 + d / 300) + H.uniform() * 0.3;
      if (!best || sc > best.sc) best = { x, y, sc };
    }
    return best || { x: HEAD.x, y: HEAD.y };
  }
  // הטעות של היד: מי שמשתמש בקו הכיוון מכוון את הקו של הכדור הצבעוני אל הכיס, אז הטעות היא בכיוון הזה
  function humanShot(H, pl) {
    const jit = H.spread * H.gauss() + H.exponential(H.tail) - H.tail;   // רעד של זמן התגובה, בממוצע 0
    const p = clamp(pl.p + jit * POW_K * pl.p, 0.08, 1);
    if (!pl.ball) return { a: H.aim(0) * AIM_K * 0.5 + pl.a, p };
    const b = pl.ball, pk = POCKETS[pl.pocket], want = Math.atan2(pk[1] - b.y, pk[0] - b.x);
    // יד של מתחיל רועדת קצת יותר מהכיוון שהוא רואה, יד של שחקן מנוסה פחות
    const f = want + (H.aim(want) - want) * AIM_K * (1 + (0.6 - H.skill) * 1.0);
    const gx = b.x - Math.cos(f) * 2 * R, gy = b.y - Math.sin(f) * 2 * R;
    return { a: Math.atan2(gy - pl.cue.y, gx - pl.cue.x), p };
  }
  function placeOk(S, x, y) {
    if (x < PX0 + R || x > PX1 - R || y < PY0 + R || y > PY1 - R) return false;
    return S.balls.every(b => b.in || b.n === 0 || Math.hypot(b.x - x, b.y - y) > 2 * R + 1);
  }

  // ================= מהלך המשחק =================
  const isHuman = (g, p) => g.mode === '2p' || p === 0;
  const nameOf = (g, p) => (g.mode === '2p' ? g.t(p ? 'p2' : 'p1') : p ? g.t('cpu') : g.t('you'));
  function beginTurn(g, inHand) {
    const S = g.s;
    S.phase = inHand ? 'place' : 'aim'; S.pt = g.time; S.mind = null; S.drag = null; S.pow = 0;
    const cue = S.balls[0];
    if (inHand && cue.in) { cue.in = false; cue.sink = 0; cue.vx = cue.vy = 0; const ok = placeOk(S, HEAD.x, HEAD.y); cue.x = ok ? HEAD.x : PX0 + 40; cue.y = ok ? HEAD.y : PY0 + 40; }
    // כיוון התחלתי: אל הכדור הקרוב שלי
    const tg = targetsFor(S, S.turn).sort((a, b) => Math.hypot(a.x - cue.x, a.y - cue.y) - Math.hypot(b.x - cue.x, b.y - cue.y))[0];
    if (tg) S.aim = Math.atan2(tg.y - cue.y, tg.x - cue.x);
    if (!isHuman(g, S.turn)) {
      const HB = window.HumanBot;
      if (HB) {
        if (!S.cpuH) S.cpuH = new HB.Human(HB.Human.SKILLS[g.diff] ?? HB.Human.SKILLS[1]);
        S.mind = { H: S.cpuH, inHand, t0: g.time };
      } else S.mind = { H: null, inHand, t0: g.time };
    }
  }
  function shoot(g, a, p) {
    const S = g.s;
    if (S.phase !== 'aim' || p < 0.03) return;
    const cue = S.balls[0], v = p * VMAX;
    cue.vx = Math.cos(a) * v; cue.vy = Math.sin(a) * v;
    S.aim = a; S.shotPow = p; S.sx = cue.x; S.sy = cue.y;
    S.log = { first: null, potted: [], rails: 0, clicks: [], thuds: [] };
    S.cleared = S.group[S.turn] && !S.balls.some(b => !b.in && b.n && b.n !== 8 && kind(b.n) === S.group[S.turn]);
    S.phase = 'roll'; S.pt = g.time; S.strikeT = g.time; S.pow = 0; S.drag = null;
    g.sfx('hit', { p: 1.6 + p * 0.4 }); g.tone({ type: 'triangle', f: 900, f2: 300, dur: 0.06, vol: 0.12 + p * 0.1 });
  }
  function judge(g) {
    const S = g.s, me = S.turn, log = S.log, objs = log.potted.filter(n => n !== 0), cueIn = log.potted.includes(0);
    const gp = S.group[me];
    let foul = null;
    if (cueIn) foul = 'scratch';
    else if (log.first == null) foul = 'noHit';
    else if (gp && log.first === 8 && !S.cleared) foul = 'wrongFirst';
    else if (gp && log.first !== 8 && kind(log.first) !== gp) foul = 'wrongFirst';
    else if (!gp && log.first === 8) foul = 'wrongFirst';
    // השמינייה
    if (objs.includes(8)) {
      if (S.isBreak) { const b8 = S.balls.find(b => b.n === 8); b8.in = false; b8.sink = 0; b8.x = FOOT.x; b8.y = FOOT.y; while (!placeOk(S, b8.x, b8.y)) b8.x += 4; g.msg(g.t('respot'), 1400); }
      else return gameOver(g, S.cleared && !foul ? me : 1 - me, S.cleared && !foul ? 'eightWin' : 'eightEarly');
    }
    // קבוצות: הכדור הראשון שנכנס (בלי פאול) קובע
    if (!gp && !foul) {
      const f = objs.find(n => n !== 8);
      if (f) { S.group[me] = kind(f); S.group[1 - me] = kind(f) === 'solid' ? 'stripe' : 'solid'; g.msg(g.t('groupIs', { name: nameOf(g, me), grp: g.t(S.group[me]) }), 1700, PCOL[me]); }
    }
    const grp = S.group[me];
    const good = !foul && objs.some(n => n !== 8 && (!grp || kind(n) === grp));
    S.isBreak = false;
    if (foul) {
      g.msg(g.t('foul') + ' ' + g.t(foul), 1700, '#ff8a8a'); g.sfx('error');
      S.turn = 1 - me;
      return g.after(0.6, () => { if (g.s === S) beginTurn(g, true); });
    }
    if (good) { g.sfx('coin', { p: 1.1 }); }
    else S.turn = 1 - me;
    g.after(0.35, () => { if (g.s === S) beginTurn(g, false); });
  }
  function gameOver(g, winner, why) {
    const S = g.s;
    S.phase = 'done';
    g.msg(g.t(why), 2000, '#ffd84d');
    g.after(1.2, () => {
      if (g.s !== S) return;
      if (g.mode === '2p') g.end({ winner: g.t(winner ? 'p2' : 'p1'), score: null, text: g.t(why) });
      else g.end(winner === 0 ? { result: 'win', score: null, text: g.t(why) } : { result: 'lose', score: null, title: g.t('cpuWins'), text: g.t(why) });
    });
  }

  // ================= ציור =================
  function drawTable(ctx, t) {
    // רקע: חדר משחקים
    const bg = ctx.createRadialGradient(W / 2, H * 0.55, 80, W / 2, H * 0.55, 560);
    bg.addColorStop(0, '#3b2a48'); bg.addColorStop(1, '#140f1e');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; GK.U.rr(ctx, PX0 - 40, PY0 - 34, PX1 - PX0 + 92, PY1 - PY0 + 92, 30); ctx.fill();
    // מסגרת עץ
    const wood = ctx.createLinearGradient(0, PY0 - 46, 0, PY1 + 46);
    wood.addColorStop(0, '#9a5a2c'); wood.addColorStop(0.5, '#6d3a17'); wood.addColorStop(1, '#4f2a10');
    ctx.fillStyle = wood; GK.U.rr(ctx, PX0 - 46, PY0 - 46, PX1 - PX0 + 92, PY1 - PY0 + 92, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,170,.25)'; ctx.lineWidth = 2; GK.U.rr(ctx, PX0 - 40, PY0 - 40, PX1 - PX0 + 80, PY1 - PY0 + 80, 22); ctx.stroke();
    // יהלומים על המסגרת
    ctx.fillStyle = '#f3e2c0';
    for (let i = 1; i < 8; i++) { if (i === 4) continue; const x = PX0 + (PX1 - PX0) * i / 8; for (const y of [PY0 - 30, PY1 + 30]) { ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 3, y); ctx.fill(); } }
    for (let i = 1; i < 4; i++) { const y = PY0 + (PY1 - PY0) * i / 4; for (const x of [PX0 - 30, PX1 + 30]) { ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 3, y); ctx.fill(); } }
    // בד
    const felt = ctx.createRadialGradient(CX, CY, 40, CX, CY, 420);
    felt.addColorStop(0, '#1fa874'); felt.addColorStop(1, '#0d6b49');
    ctx.fillStyle = felt; ctx.fillRect(PX0 - 14, PY0 - 14, PX1 - PX0 + 28, PY1 - PY0 + 28);
    // דפנות גומי
    ctx.fillStyle = '#0b5a3c';
    ctx.fillRect(PX0 + GAPC, PY0 - 14, CX - GAPS - PX0 - GAPC, 14); ctx.fillRect(CX + GAPS, PY0 - 14, PX1 - GAPC - CX - GAPS, 14);
    ctx.fillRect(PX0 + GAPC, PY1, CX - GAPS - PX0 - GAPC, 14); ctx.fillRect(CX + GAPS, PY1, PX1 - GAPC - CX - GAPS, 14);
    ctx.fillRect(PX0 - 14, PY0 + GAPC, 14, PY1 - PY0 - 2 * GAPC); ctx.fillRect(PX1, PY0 + GAPC, 14, PY1 - PY0 - 2 * GAPC);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(PX0 + GAPC, PY0 - 3, CX - GAPS - PX0 - GAPC, 3); ctx.fillRect(CX + GAPS, PY0 - 3, PX1 - GAPC - CX - GAPS, 3);
    // כיסים
    for (const [x, y, r] of POCKETS) {
      ctx.fillStyle = '#3a2412'; ctx.beginPath(); ctx.arc(x, y, r + 6, 0, Math.PI * 2); ctx.fill();
      const pg = ctx.createRadialGradient(x, y, 2, x, y, r);
      pg.addColorStop(0, '#000'); pg.addColorStop(1, '#1a1a1a');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // קו הבסיס ונקודות
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(HEAD.x, PY0); ctx.lineTo(HEAD.x, PY1); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    for (const p of [HEAD, FOOT]) { ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill(); }
    // אור מלמעלה
    const lg = ctx.createRadialGradient(CX, CY - 40, 10, CX, CY, 380);
    lg.addColorStop(0, 'rgba(255,255,220,.10)'); lg.addColorStop(1, 'rgba(255,255,220,0)');
    ctx.fillStyle = lg; ctx.fillRect(PX0, PY0, PX1 - PX0, PY1 - PY0);
  }
  function drawBall(g, ctx, n, x, y, r, spin, alpha) {
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + 2.5, y + 3, r, r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.save(); ctx.clip();
    const c = colOf(n);
    ctx.fillStyle = n > 8 ? '#f6f2e6' : c; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (n > 8) { const off = Math.sin(spin || 0) * r * 0.25; ctx.fillStyle = c; ctx.fillRect(x - r, y - r * 0.55 + off, 2 * r, r * 1.1); }
    if (n > 0) {
      const ox = Math.cos(spin || 0) * r * 0.18;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + ox, y, r * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111'; ctx.font = '800 ' + Math.round(r * 0.72) + 'px Heebo, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(n), x + ox, y + r * 0.04);
    }
    const sh = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.05, x, y, r * 1.1);
    sh.addColorStop(0, 'rgba(255,255,255,.65)'); sh.addColorStop(0.25, 'rgba(255,255,255,.08)'); sh.addColorStop(1, 'rgba(0,0,0,.35)');
    ctx.fillStyle = sh; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore(); ctx.restore();
  }
  function drawCue(ctx, cx, cy, a, pull, alpha) {
    const dx = Math.cos(a), dy = Math.sin(a), s = R + 6 + pull, L = 330;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(cx - dx * s + 5, cy - dy * s + 6); ctx.lineTo(cx - dx * (s + L) + 5, cy - dy * (s + L) + 6); ctx.stroke();
    const seg = (f0, f1, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx - dx * (s + L * f0), cy - dy * (s + L * f0)); ctx.lineTo(cx - dx * (s + L * f1), cy - dy * (s + L * f1)); ctx.stroke(); };
    seg(0, 0.02, '#2a6fdb', 5); seg(0.02, 0.06, '#f5f0e0', 5.5); seg(0.06, 0.62, '#e2b66d', 6.5); seg(0.62, 0.66, '#222', 8); seg(0.66, 1, '#5b2a10', 9);
    ctx.restore();
  }
  function drawGuide(ctx, S) {
    const cue = S.balls[0], rc = rayCast(S.balls, cue, S.aim);
    ctx.save();
    ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cue.x, cue.y); ctx.lineTo(rc.gx, rc.gy); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(rc.gx, rc.gy, R, 0, Math.PI * 2); ctx.stroke();
    if (rc.ball) {
      const nx = rc.ball.x - rc.gx, ny = rc.ball.y - rc.gy, d = Math.hypot(nx, ny) || 1;
      const good = isTarget(S, rc.ball.n);
      ctx.strokeStyle = good ? 'rgba(130,255,170,.9)' : 'rgba(255,120,120,.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(rc.ball.x, rc.ball.y); ctx.lineTo(rc.ball.x + nx / d * 70, rc.ball.y + ny / d * 70); ctx.stroke();
      // הלבן ממשיך בניצב
      const dx = Math.cos(S.aim), dy = Math.sin(S.aim), along = (dx * nx + dy * ny) / d;
      let tx = dx - along * nx / d, ty = dy - along * ny / d; const tl = Math.hypot(tx, ty);
      if (tl > 0.05) { ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(rc.gx, rc.gy); ctx.lineTo(rc.gx + tx / tl * 40 * tl, rc.gy + ty / tl * 40 * tl); ctx.stroke(); }
    }
    ctx.restore();
  }
  function isTarget(S, n) {
    const gp = S.group[S.turn];
    if (n === 8) return !!gp && !S.balls.some(b => !b.in && b.n && b.n !== 8 && kind(b.n) === gp);
    return !gp || kind(n) === gp;
  }
  function drawPanels(g, ctx, S) {
    for (let p = 0; p < 2; p++) {
      const x = p ? 420 : 40, w = 340, y = 14, on = S.turn === p && S.phase !== 'done';
      ctx.fillStyle = on ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.3)'; GK.U.rr(ctx, x, y, w, 84, 16); ctx.fill();
      if (on) { ctx.strokeStyle = PCOL[p]; ctx.lineWidth = 3; GK.U.rr(ctx, x, y, w, 84, 16); ctx.stroke(); }
      // דמות קטנה: פרצוף עגול עם כובע
      const ax = x + 38, ay = y + 42;
      ctx.fillStyle = PCOL[p]; ctx.beginPath(); ctx.arc(ax, ay, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f3c9a5'; ctx.beginPath(); ctx.arc(ax, ay + 4, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(ax - 6, ay + 2, 2.2, 0, Math.PI * 2); ctx.arc(ax + 6, ay + 2, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ax, ay + 7, 6, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = PCOL[p]; ctx.beginPath(); ctx.arc(ax, ay - 6, 16, Math.PI, 0); ctx.fill();
      if (!isHuman(g, p)) { ctx.fillStyle = '#ffd84d'; ctx.fillRect(ax - 3, ay - 30, 6, 8); ctx.beginPath(); ctx.arc(ax, ay - 31, 4, 0, Math.PI * 2); ctx.fill(); }
      const gp = S.group[p];
      g.text(ctx, nameOf(g, p) + (gp ? ' · ' + g.t(gp) : ''), x + w / 2 + 28, y + 24, { size: 19, color: on ? '#fff' : 'rgba(255,255,255,.75)', maxW: w - 90 });
      // הכדורים שנשארו
      const list = gp ? S.balls.filter(b => b.n && b.n !== 8 && kind(b.n) === gp).sort((a, b) => a.n - b.n) : [];
      if (list.length) list.forEach((b, i) => drawBall(g, ctx, b.n, x + 88 + i * 34, y + 60, 12, 0, b.in ? 0.22 : 1));
      else g.text(ctx, g.t(gp ? 'onEight' : 'open'), x + w / 2 + 28, y + 60, { size: 14, color: 'rgba(255,255,255,.6)', weight: 600 });
      if (gp && list.every(b => b.in)) drawBall(g, ctx, 8, x + w - 30, y + 60, 12, 0, 1);
    }
  }
  function drawBar(g, ctx, S, human) {
    ctx.fillStyle = 'rgba(0,0,0,.45)'; GK.U.rr(ctx, BAR.x - 5, BAR.y - 5, BAR.w + 10, BAR.h + 10, 12); ctx.fill();
    const gr = ctx.createLinearGradient(BAR.x, 0, BAR.x + BAR.w, 0);
    gr.addColorStop(0, '#7cf0b0'); gr.addColorStop(0.55, '#ffd84d'); gr.addColorStop(1, '#ff5a5a');
    ctx.fillStyle = gr; GK.U.rr(ctx, BAR.x, BAR.y, BAR.w * S.pow, BAR.h, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.5; GK.U.rr(ctx, BAR.x, BAR.y, BAR.w, BAR.h, 9); ctx.stroke();
    g.text(ctx, g.t('power'), BAR.x - 40, BAR.y + BAR.h / 2, { size: 16, color: 'rgba(255,255,255,.8)', weight: 700 });
    const hint = !human ? g.t('thinking') : S.phase === 'place' ? g.t('placeHint') : g.touch ? g.t('touchHint') : g.t('keyHint');
    g.text(ctx, hint, W / 2, BAR.y + BAR.h + 21, { size: 14, color: 'rgba(255,255,255,.8)', weight: 700, maxW: 600 });
  }

  // ================= רישום =================
  const T = {
    he: { title: 'ביליארד: שמונה בכיס', help: ['← → — לכוון (עם Shift: לאט) · ↑ ↓ — כוח · רווח — מכה', 'עכבר: לחץ וגרור על השולחן כדי לכוון. גרור את פס הכוח למטה ושחרר כדי להכות', 'הכדור הראשון שנכנס קובע את הקבוצה שלך: מלאים (1–7) או פסים (9–15)', 'מכניסים כדור שלך — ממשיכים. בסוף מכניסים את השמינייה ומנצחים!', 'פאול (הלבן נפל, לא פגעת, או פגעת קודם בכדור של היריב) — ליריב יש כדור ביד'], helpTouch: ['גרור על השולחן כדי לכוון', 'גרור את פס הכוח ושחרר כדי להכות', 'הכדור הראשון שנכנס קובע את הקבוצה שלך: מלאים או פסים', 'הכנס את כל הכדורים שלך ואז את השמינייה!'], you: 'אתה', solid: 'מלאים', stripe: 'פסים', open: 'השולחן פתוח', onEight: 'עכשיו השמינייה!', power: 'כוח', foul: 'פאול!', scratch: 'הלבן נפל לכיס', noHit: 'לא פגעת באף כדור', wrongFirst: 'פגעת קודם בכדור הלא נכון', groupIs: '{name}: {grp}', eightWin: 'השמינייה בכיס — ניצחון!', eightEarly: 'השמינייה נכנסה בזמן הלא נכון!', respot: 'השמינייה חוזרת לשולחן', cpuWins: 'המחשב ניצח', thinking: 'המחשב חושב…', placeHint: 'כדור ביד: הזז את הכדור הלבן ושחרר (או חצים ורווח)', touchHint: 'גרור על השולחן לכיוון · גרור את פס הכוח ושחרר', keyHint: '←→ כיוון · ↑↓ כוח · רווח מכה · או עכבר', nice: 'יפה!' },
    en: { title: 'Pocket Eight Pool', help: ['← → — aim (hold Shift for fine aim) · ↑ ↓ — power · Space — shoot', 'Mouse: press and drag on the table to aim. Drag the power bar and release to shoot', 'The first ball you pot sets your group: solids (1–7) or stripes (9–15)', 'Pot one of yours and you go again. Pot the 8 last to win!', 'Foul (white ball potted, no hit, or hitting the other group first) — the other player gets ball in hand'], helpTouch: ['Drag on the table to aim', 'Drag the power bar and release to shoot', 'The first ball you pot sets your group: solids or stripes', 'Pot all your balls, then the 8!'], you: 'You', solid: 'Solids', stripe: 'Stripes', open: 'Open table', onEight: 'Now the 8!', power: 'Power', foul: 'Foul!', scratch: 'White ball potted', noHit: 'No ball was hit', wrongFirst: 'Hit the wrong ball first', groupIs: '{name}: {grp}', eightWin: 'The 8 is in — victory!', eightEarly: 'The 8 went in at the wrong time!', respot: 'The 8 goes back on the table', cpuWins: 'The computer wins', thinking: 'Computer is thinking…', placeHint: 'Ball in hand: move the white ball and release (or arrows + Space)', touchHint: 'Drag the table to aim · drag the power bar and release', keyHint: '←→ aim · ↑↓ power · Space shoot · or mouse', nice: 'Nice!' },
    ar: { title: 'بلياردو الثمانية', help: ['← → — التصويب (مع Shift: ببطء) · ↑ ↓ — القوة · المسافة — ضرب', 'الفأرة: اضغط واسحب على الطاولة للتصويب. اسحب شريط القوة وأفلت للضرب', 'أول كرة تدخل تحدد مجموعتك: المصمتة (1–7) أو المخططة (9–15)', 'أدخلت كرة من كراتك؟ تلعب مرة أخرى. في النهاية أدخل الكرة 8 لتفوز!', 'خطأ (الكرة البيضاء دخلت، لم تلمس كرة، أو لمست كرة الخصم أولاً) — الخصم يضع الكرة البيضاء أينما شاء'], helpTouch: ['اسحب على الطاولة للتصويب', 'اسحب شريط القوة وأفلت للضرب', 'أول كرة تدخل تحدد مجموعتك: مصمتة أو مخططة', 'أدخل كل كراتك ثم الكرة 8!'], you: 'أنت', solid: 'المصمتة', stripe: 'المخططة', open: 'الطاولة مفتوحة', onEight: 'الآن الكرة 8!', power: 'القوة', foul: 'خطأ!', scratch: 'الكرة البيضاء دخلت الجيب', noHit: 'لم تلمس أي كرة', wrongFirst: 'لمست الكرة الخطأ أولاً', groupIs: '{name}: {grp}', eightWin: 'الكرة 8 في الجيب — فوز!', eightEarly: 'الكرة 8 دخلت في الوقت الخطأ!', respot: 'الكرة 8 تعود إلى الطاولة', cpuWins: 'الكمبيوتر فاز', thinking: 'الكمبيوتر يفكر…', placeHint: 'الكرة في يدك: حرّك الكرة البيضاء وأفلت (أو الأسهم والمسافة)', touchHint: 'اسحب على الطاولة للتصويب · اسحب شريط القوة وأفلت', keyHint: '←→ تصويب · ↑↓ قوة · المسافة ضرب · أو الفأرة', nice: 'رائع!' },
    es: { title: 'Billar Ocho al Bolsillo', help: ['← → — apuntar (con Shift: fino) · ↑ ↓ — fuerza · Espacio — tirar', 'Ratón: pulsa y arrastra sobre la mesa para apuntar. Arrastra la barra de fuerza y suelta para tirar', 'La primera bola que metes decide tu grupo: lisas (1–7) o rayadas (9–15)', 'Si metes una tuya, vuelves a tirar. ¡Al final mete la 8 y ganas!', 'Falta (la blanca entra, no tocas bola o tocas primero una del rival): el otro coloca la blanca donde quiera'], helpTouch: ['Arrastra sobre la mesa para apuntar', 'Arrastra la barra de fuerza y suelta para tirar', 'La primera bola que metes decide tu grupo: lisas o rayadas', '¡Mete todas las tuyas y luego la 8!'], you: 'Tú', solid: 'Lisas', stripe: 'Rayadas', open: 'Mesa abierta', onEight: '¡Ahora la 8!', power: 'Fuerza', foul: '¡Falta!', scratch: 'La blanca entró', noHit: 'No tocaste ninguna bola', wrongFirst: 'Tocaste primero la bola equivocada', groupIs: '{name}: {grp}', eightWin: '¡La 8 adentro: victoria!', eightEarly: '¡La 8 entró en mal momento!', respot: 'La 8 vuelve a la mesa', cpuWins: 'Gana la computadora', thinking: 'La compu piensa…', placeHint: 'Bola en mano: mueve la blanca y suelta (o flechas y Espacio)', touchHint: 'Arrastra la mesa para apuntar · arrastra la barra y suelta', keyHint: '←→ apuntar · ↑↓ fuerza · Espacio tirar · o ratón', nice: '¡Bien!' },
    fr: { title: 'Billard Huit en Poche', help: ['← → — viser (Maj : précis) · ↑ ↓ — force · Espace — tirer', 'Souris : appuie et glisse sur la table pour viser. Tire la barre de force et relâche pour frapper', 'La première bille rentrée fixe ton groupe : pleines (1–7) ou rayées (9–15)', 'Tu rentres une des tiennes ? Tu rejoues. À la fin, rentre la 8 pour gagner !', 'Faute (blanche rentrée, aucune bille touchée, ou mauvaise bille touchée d\'abord) : l\'autre place la blanche où il veut'], helpTouch: ['Glisse sur la table pour viser', 'Tire la barre de force et relâche pour frapper', 'La première bille rentrée fixe ton groupe : pleines ou rayées', 'Rentre toutes tes billes, puis la 8 !'], you: 'Toi', solid: 'Pleines', stripe: 'Rayées', open: 'Table ouverte', onEight: 'Maintenant la 8 !', power: 'Force', foul: 'Faute !', scratch: 'La blanche est rentrée', noHit: 'Aucune bille touchée', wrongFirst: 'Mauvaise bille touchée d\'abord', groupIs: '{name} : {grp}', eightWin: 'La 8 est rentrée — victoire !', eightEarly: 'La 8 est rentrée trop tôt !', respot: 'La 8 revient sur la table', cpuWins: 'L\'ordinateur gagne', thinking: 'L\'ordi réfléchit…', placeHint: 'Bille en main : déplace la blanche et relâche (ou flèches + Espace)', touchHint: 'Glisse sur la table pour viser · tire la barre et relâche', keyHint: '←→ viser · ↑↓ force · Espace tirer · ou souris', nice: 'Bien joué !' },
    pt: { title: 'Sinuca Oito na Caçapa', help: ['← → — mirar (com Shift: fino) · ↑ ↓ — força · Espaço — tacar', 'Mouse: clique e arraste na mesa para mirar. Puxe a barra de força e solte para tacar', 'A primeira bola que entra define seu grupo: lisas (1–7) ou listradas (9–15)', 'Encaçapou uma sua? Joga de novo. No fim, encaçape a 8 para vencer!', 'Falta (a branca entrou, não tocou em nenhuma bola ou tocou primeiro na do rival): o outro coloca a branca onde quiser'], helpTouch: ['Arraste na mesa para mirar', 'Puxe a barra de força e solte para tacar', 'A primeira bola que entra define seu grupo: lisas ou listradas', 'Encaçape todas as suas e depois a 8!'], you: 'Você', solid: 'Lisas', stripe: 'Listradas', open: 'Mesa aberta', onEight: 'Agora a 8!', power: 'Força', foul: 'Falta!', scratch: 'A branca entrou', noHit: 'Nenhuma bola foi tocada', wrongFirst: 'Tocou primeiro a bola errada', groupIs: '{name}: {grp}', eightWin: 'A 8 entrou — vitória!', eightEarly: 'A 8 entrou na hora errada!', respot: 'A 8 volta para a mesa', cpuWins: 'O computador venceu', thinking: 'O PC está pensando…', placeHint: 'Bola na mão: mova a branca e solte (ou setas + Espaço)', touchHint: 'Arraste a mesa para mirar · puxe a barra e solte', keyHint: '←→ mirar · ↑↓ força · Espaço tacar · ou mouse', nice: 'Boa!' },
    ru: { title: 'Бильярд: восьмёрка в лузу', help: ['← → — прицел (с Shift — точно) · ↑ ↓ — сила · Пробел — удар', 'Мышь: нажми и веди по столу, чтобы целиться. Потяни полоску силы и отпусти для удара', 'Первый забитый шар задаёт твою группу: сплошные (1–7) или полосатые (9–15)', 'Забил свой — бьёшь ещё. В конце забей восьмёрку и победи!', 'Фол (биток в лузе, нет касания или первым задет чужой шар) — сопернику шар с руки'], helpTouch: ['Веди пальцем по столу, чтобы целиться', 'Потяни полоску силы и отпусти для удара', 'Первый забитый шар задаёт группу: сплошные или полосатые', 'Забей все свои, а потом восьмёрку!'], you: 'Ты', solid: 'Сплошные', stripe: 'Полосатые', open: 'Стол открыт', onEight: 'Теперь восьмёрка!', power: 'Сила', foul: 'Фол!', scratch: 'Биток упал в лузу', noHit: 'Ни один шар не задет', wrongFirst: 'Первым задет не тот шар', groupIs: '{name}: {grp}', eightWin: 'Восьмёрка в лузе — победа!', eightEarly: 'Восьмёрка упала не вовремя!', respot: 'Восьмёрка возвращается на стол', cpuWins: 'Компьютер победил', thinking: 'Компьютер думает…', placeHint: 'Шар с руки: передвинь биток и отпусти (или стрелки + Пробел)', touchHint: 'Веди по столу — прицел · потяни полоску и отпусти', keyHint: '←→ прицел · ↑↓ сила · Пробел удар · или мышь', nice: 'Отлично!' },
    de: { title: 'Acht-in-die-Tasche-Billard', help: ['← → — zielen (mit Umschalt: fein) · ↑ ↓ — Kraft · Leertaste — Stoß', 'Maus: Auf dem Tisch drücken und ziehen zum Zielen. Kraftleiste ziehen und loslassen zum Stoßen', 'Die erste versenkte Kugel bestimmt deine Gruppe: Volle (1–7) oder Halbe (9–15)', 'Eigene Kugel versenkt? Du bist nochmal dran. Zum Schluss die 8 versenken und gewinnen!', 'Foul (weiße Kugel versenkt, nichts getroffen oder zuerst falsche Kugel getroffen): Der Gegner legt die Weiße, wohin er will'], helpTouch: ['Auf dem Tisch ziehen zum Zielen', 'Kraftleiste ziehen und loslassen zum Stoßen', 'Die erste versenkte Kugel bestimmt deine Gruppe: Volle oder Halbe', 'Versenke alle deine Kugeln und dann die 8!'], you: 'Du', solid: 'Volle', stripe: 'Halbe', open: 'Tisch offen', onEight: 'Jetzt die 8!', power: 'Kraft', foul: 'Foul!', scratch: 'Weiße Kugel versenkt', noHit: 'Keine Kugel getroffen', wrongFirst: 'Zuerst die falsche Kugel getroffen', groupIs: '{name}: {grp}', eightWin: 'Die 8 ist drin — Sieg!', eightEarly: 'Die 8 fiel zur falschen Zeit!', respot: 'Die 8 kommt zurück auf den Tisch', cpuWins: 'Der Computer gewinnt', thinking: 'Der Computer denkt…', placeHint: 'Kugel in der Hand: weiße Kugel verschieben und loslassen (oder Pfeile + Leertaste)', touchHint: 'Auf dem Tisch zielen · Kraftleiste ziehen und loslassen', keyHint: '←→ zielen · ↑↓ Kraft · Leertaste Stoß · oder Maus', nice: 'Super!' },
  };

  GK.register('pool-table', {
    w: W, h: H, bg: '#1a1326', accent: '#7cf0b0',
    modes: ['cpu', '2p'],
    diffs: true, diffModes: ['cpu'], diffDefault: 0,
    noBest: true,
    text: T,
    sim: { shotList, planShot, physStep, POCKETS, R, MU, humanShot },

    init(g) {
      g.s = { balls: rack(), turn: 0, group: [null, null], phase: 'aim', pt: 0, aim: 0, pow: 0, drag: null, mind: null, cpuH: null, botH: null, isBreak: true, log: null, cleared: false, strikeT: -9, shotPow: 0 };
      if (!g.demo) { g.s.turn = Math.random() < 0.5 ? 0 : 1; beginTurn(g, false); }
      g.s.aim = 0;
    },

    step(g) {
      const S = g.s, now = g.time, cue = S.balls[0], human = isHuman(g, S.turn);
      if (S.phase === 'place') {
        if (human) {
          const ax = g.axis(), sp = 3.2;
          if (ax.x || ax.y) { const nx = cue.x + ax.x * sp, ny = cue.y + ax.y * sp; if (placeOk(S, nx, ny)) { cue.x = nx; cue.y = ny; } }
          if ((g.hit('Space') || g.hit('Enter')) && now - S.pt > 0.25) { S.phase = 'aim'; S.pt = now; g.sfx('place'); }
        } else if (S.mind) {
          const M = S.mind;
          if (!M.place) { M.place = M.H ? planPlace(S, S.turn, M.H) : { x: HEAD.x, y: HEAD.y }; M.from = { x: cue.x, y: cue.y }; M.t1 = now + (M.H ? M.H.ponder(4, THINK) : 1); }
          if (now > M.t1) {
            const u = Math.min(1, (now - M.t1) / 0.7), e = u * u * (3 - 2 * u);
            const nx = M.from.x + (M.place.x - M.from.x) * e, ny = M.from.y + (M.place.y - M.from.y) * e;
            if (placeOk(S, nx, ny)) { cue.x = nx; cue.y = ny; }
            if (u >= 1) { S.phase = 'aim'; S.pt = now; S.mind = { H: M.H, t0: now }; g.sfx('place'); }
          }
        }
      } else if (S.phase === 'aim') {
        if (human) {
          const fine = g.key('ShiftLeft') || g.key('ShiftRight') ? 0.15 : 1;
          const hold = Math.min(1, (S.holdT || 0) / 40) * 2.2 + 0.4;
          if (g.key('ArrowLeft') || g.key('KeyA')) { S.aim -= 0.006 * fine * hold; S.holdT = (S.holdT || 0) + 1; }
          else if (g.key('ArrowRight') || g.key('KeyD')) { S.aim += 0.006 * fine * hold; S.holdT = (S.holdT || 0) + 1; }
          else S.holdT = 0;
          if (g.key('ArrowUp') || g.key('KeyW')) S.pow = clamp(S.pow + 0.012, 0, 1);
          if (g.key('ArrowDown') || g.key('KeyS')) S.pow = clamp(S.pow - 0.012, 0, 1);
          if ((g.hit('Space') || g.hit('Enter')) && now - S.pt > 0.25) { if (S.pow < 0.03) S.pow = 0.5; shoot(g, S.aim, S.pow); }
        } else if (S.mind) {
          const M = S.mind;
          if (!M.plan) {
            if (M.H) { const pl = planShot(S, S.turn, M.H); M.plan = pl; M.shot = humanShot(M.H, pl); M.t1 = now + M.H.ponder(pl.n, THINK); }
            else { const pl = planShot(S, S.turn, { uniform: Math.random, skill: 0.5 }); M.plan = pl; M.shot = { a: pl.a + (Math.random() - 0.5) * [0.08, 0.04, 0.02][g.diff], p: pl.p }; M.t1 = now + 1.2; }
            M.a0 = S.aim; let da = M.shot.a - M.a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; M.da = da;
          }
          if (now > M.t1) {
            const u = Math.min(1, (now - M.t1) / 0.8), e = u * u * (3 - 2 * u);
            S.aim = M.a0 + M.da * e;
            if (u >= 1) { const v = Math.min(1, (now - M.t1 - 0.8) / 0.6); S.pow = M.shot.p * v; if (v >= 1 && now - M.t1 > 1.6) shoot(g, M.shot.a, M.shot.p); }
          }
        }
      } else if (S.phase === 'roll') {
        physStep(S.balls, S.log);
        for (const c of S.log.clicks.splice(0)) { g.sfx('click', { p: 0.8 + Math.min(1.2, c.v / 500) }); if (c.v > 500) g.burst(c.x, c.y, { n: 5, color: '#ffffff', speed: 1.6, life: 14 }); }
        for (const t of S.log.thuds.splice(0)) g.tone({ f: 120, f2: 80, dur: 0.06, vol: Math.min(0.15, t.v / 4000) });
        if (S.log.potted.length > (S.potSeen || 0)) {
          for (const n of S.log.potted.slice(S.potSeen || 0)) {
            const b = S.balls.find(x => x.n === n), pk = POCKETS[b.pk];
            g.sfx(n === 0 ? 'error' : 'pop'); g.burst(pk[0], pk[1], { n: n === 0 ? 8 : 16, color: [colOf(n), '#ffffff'], speed: 2.4, life: 28 });
            if (n && isTarget(S, n)) g.float(pk[0], pk[1] - 18, g.t('nice'), { color: '#7cf0b0', size: 20 });
          }
          S.potSeen = S.log.potted.length;
        }
        if (!moving(S.balls) && now - S.pt > 0.3) { S.phase = 'judge'; S.potSeen = 0; judge(g); }
      }
      for (const b of S.balls) if (b.in && b.sink > 0) b.sink = Math.max(0, b.sink - 0.06);
      const gp = S.group;
      g.hud([[nameOf(g, 0), gp[0] ? g.t(gp[0]) : '—', PCOL[0]], [nameOf(g, 1), gp[1] ? g.t(gp[1]) : '—', PCOL[1]]]);
    },

    onPointer(g, type, p) {
      const S = g.s, cue = S.balls[0];
      if (!isHuman(g, S.turn)) return;
      if (S.phase === 'place') {
        if (type === 'down') S.drag = { id: p.id, k: 'place' };
        if ((type === 'down' || type === 'move') && S.drag && S.drag.id === p.id && placeOk(S, p.x, p.y)) { cue.x = p.x; cue.y = p.y; }
        if (type === 'up' && S.drag && S.drag.id === p.id) { S.drag = null; S.phase = 'aim'; S.pt = g.time; g.sfx('place'); }
        return;
      }
      if (S.phase !== 'aim') return;
      const onBar = p.y > BAR.y - 26 && p.x > BAR.x - 60 && p.x < BAR.x + BAR.w + 40;
      if (type === 'down') {
        if (onBar) S.drag = { id: p.id, k: 'pow', x0: p.x };
        else { S.drag = { id: p.id, k: 'aim' }; S.aim = Math.atan2(p.y - cue.y, p.x - cue.x); }
      } else if (type === 'move' && S.drag && S.drag.id === p.id) {
        if (S.drag.k === 'aim') { if (Math.hypot(p.x - cue.x, p.y - cue.y) > 8) S.aim = Math.atan2(p.y - cue.y, p.x - cue.x); }
        else S.pow = clamp((p.x - BAR.x) / BAR.w, 0, 1);
      } else if (type === 'up' && S.drag && S.drag.id === p.id) {
        const k = S.drag.k; S.drag = null;
        if (k === 'pow' && S.pow > 0.03 && g.time - S.pt > 0.25) shoot(g, S.aim, S.pow);
      }
    },

    // בוט לבדיקות (GK.bot): "אדם רגיל" (HumanBot ברמה 0.6) בכיסא של השחקן — אותה בחירה ואותה יד כמו המחשב,
    // דרך המצב של השחקן: מניח את הלבן, מכוון, בוחר כוח ולוחץ רווח
    bot(g) {
      const S = g.s, HB = window.HumanBot;
      if (!HB || !isHuman(g, S.turn)) return;
      if (!S.botH) S.botH = [new HB.Human(0.6), new HB.Human(0.6)];
      const H = S.botH[S.turn], cue = S.balls[0];
      if (S.phase === 'place') {
        if (S.botFor !== S.pt) { S.botFor = S.pt; const pl = planPlace(S, S.turn, H); if (placeOk(S, pl.x, pl.y)) { cue.x = pl.x; cue.y = pl.y; } S.botT = g.time + H.ponder(4, THINK); }
        if (g.time > S.botT) g.hits.add('Space');
      } else if (S.phase === 'aim') {
        if (S.botFor !== S.pt) { S.botFor = S.pt; const pl = planShot(S, S.turn, H); S.botShot = humanShot(H, pl); S.botT = g.time + H.ponder(pl.n, THINK); }
        if (g.time > S.botT) { S.aim = S.botShot.a; S.pow = S.botShot.p; g.hits.add('Space'); }
      }
    },

    draw(g, ctx) {
      const S = g.s, t = g.demo ? performance.now() / 1000 : g.time;
      drawTable(ctx, t);
      // כדורים שנופלים לכיס מתכווצים
      for (const b of S.balls) {
        if (b.in) { if (b.sink > 0) { const pk = POCKETS[b.pk] || [b.x, b.y]; drawBall(g, ctx, b.n, pk[0], pk[1], R * b.sink, b.spin, b.sink); } continue; }
        drawBall(g, ctx, b.n, b.x, b.y, R, b.spin);
      }
      const human = isHuman(g, S.turn), cue = S.balls[0];
      if (S.phase === 'place' && !cue.in) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + Math.sin(t * 6) * 0.3) + ')'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.arc(cue.x, cue.y, R + 8, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      if (S.phase === 'aim' && !g.demo) {
        drawGuide(ctx, S);
        drawCue(ctx, cue.x, cue.y, S.aim, S.pow * 60, 1);
      } else if (S.phase === 'roll' && t - S.strikeT < 0.3) {
        drawCue(ctx, S.sx, S.sy, S.aim, -8 + (t - S.strikeT) * 30, Math.max(0, 1 - (t - S.strikeT) / 0.3));
      } else if (g.demo) drawCue(ctx, cue.x, cue.y, 0, 18, 1);
      drawPanels(g, ctx, S);
      if (!g.demo && (S.phase === 'aim' || S.phase === 'place')) drawBar(g, ctx, S, human);
    },

    cover(ctx, w, h, k) {
      ctx.save();
      ctx.scale(w / 800, w / 800);
      ctx.translate(0, -100);
      drawTable(ctx, 0);
      const S = { balls: rack(), turn: 0, group: [null, null], aim: 0 };
      // הפתיחה: המשולש מתפרק
      const bs = S.balls;
      bs.forEach((b, i) => { if (b.n) { const a = i * 2.4, d = 30 + (i % 5) * 26; b.x = FOOT.x + Math.cos(a) * d * 0.9 - 20; b.y = FOOT.y + Math.sin(a) * d * 0.8; } });
      bs[0].x = FOOT.x - 150; bs[0].y = CY + 30;
      for (const b of bs) drawBall(k, ctx, b.n, b.x, b.y, R * 1.05, b.n * 0.7);
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(bs[0].x - 22 - i * 8, bs[0].y - 8 + i * 8); ctx.lineTo(bs[0].x - 60 - i * 22, bs[0].y - 8 + i * 8); ctx.stroke(); }
      drawCue(ctx, bs[0].x - 60, bs[0].y + 4, 0.08, 40, 1);
      ctx.restore();
    },
  });
})();
