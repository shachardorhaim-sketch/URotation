// ============================================================
//  קרלינג: אבני הקרח — משחק 2D של URotation (המנוע: g2d/kit.js)
//  זורקים אבנים על משטח קרח אל הבית (המטרה). מכוונים, בוחרים כוח וסיבוב (האבן מתעקלת),
//  ומטאטאים כדי שהאבן תחליק רחוק יותר ותתעקל פחות. 4 אבנים לכל קבוצה בכל סבב, 4 או 6 סבבים.
//  נגד המחשב (HumanBot) או 2 שחקנים על אותו מכשיר.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const SW = 220, SY = 318;                  // רוחב המשטח, ומרכזו על המסך
  const R = 11;                              // רדיוס אבן
  const HX = 1500, HR = 72;                  // מרכז הבית ורדיוסו
  const RINGS = [72, 54, 34, 13];
  const HOG = HX - 270, BACK = HX + HR, NEAR_HOG = 210, END_X = 1660;
  const START_X = 52;
  const Z = 1.35, VW = W / Z, SH = SW / 2 * Z;          // זום: המשטח מצויר גדול יותר מהעולם
  const MAXCAM = END_X - VW, CAM0 = -46;
  const MU = 95, SWEEP_F = 0.66, CURL = 6.5;          // חיכוך (יחידות לשנייה²), כמה הטאטוא מוריד אותו, כמה האבן מתעקלת
  const VMIN = 330, VMAX = 760;                       // מהירות שחרור בכוח 0 וב-1
  const E = 0.9, SUB = 3, DT = 1 / 60 / SUB;
  const STONES = 4;
  const TEAM = [
    { main: '#ef3b4f', dark: '#9e1426', light: '#ffb3bd' },
    { main: '#ffc928', dark: '#a87700', light: '#fff1b0' },
  ];
  const AMAX = 0.1;                                   // הכי הרבה זווית שמותר לכוון (רדיאנים)
  const SPIN_BTN = [{ x: 58, y: 532, s: -1 }, { x: 132, y: 532, s: 1 }];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const powV = p => VMIN + clamp(p, 0, 1) * (VMAX - VMIN);

  // ================= פיזיקה =================
  function mkStone(team, spin) { return { x: START_X, y: 0, vx: 0, vy: 0, team, spin, rot: 0, alive: true, fade: 1, moving: false }; }
  // תנועה של אבן אחת לתת-צעד: חיכוך, ועיקול לצד של הסיבוב — חזק יותר ככל שהאבן מאטה
  function moveStone(st, dt, sweep) {
    const v = Math.hypot(st.vx, st.vy);
    if (v <= 0) return;
    const ux = st.vx / v, uy = st.vy / v;
    const curl = st.spin * CURL * clamp(1.4 - v / 500, 0.2, 1.4) * (sweep ? 0.5 : 1);
    let nv = v - MU * (sweep ? SWEEP_F : 1) * dt;
    st.x += st.vx * dt; st.y += st.vy * dt;
    st.rot += st.spin * dt * (1.2 + v / 260);
    if (nv <= 2) { st.vx = st.vy = 0; return; }
    st.vx = ux * nv - uy * curl * dt;
    st.vy = uy * nv + ux * curl * dt;
  }
  function collide(a, b, ev) {
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
    if (d2 >= 4 * R * R || d2 < 1e-9) return;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, over = 2 * R - d;
    a.x -= nx * over / 2; a.y -= ny * over / 2; b.x += nx * over / 2; b.y += ny * over / 2;
    const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rv >= 0) return;
    const j = -(1 + E) * rv / 2;
    a.vx -= j * nx; a.vy -= j * ny; b.vx += j * nx; b.vy += j * ny;
    if (ev) ev.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: -rv });
  }
  const outOf = st => Math.abs(st.y) + R > SW / 2 || st.x - R > BACK + 18;
  // המסלול של אבן לבד (בלי התנגשויות): לקו המנחה ולתכנון של המחשב
  function predict(x, y, vx, vy, spin, o) {
    o = o || {};
    const st = { x, y, vx, vy, spin, rot: 0 }, pts = [];
    let n = 0, cross = null;
    while ((st.vx || st.vy) && n < 60 * SUB * 14) {
      moveStone(st, DT, o.sweep);
      if (o.atX != null && cross === null && st.x >= o.atX) cross = st.y;
      if (o.pts && n % 9 === 0) pts.push([st.x, st.y]);
      if (Math.abs(st.y) > SW / 2 + 30 || st.x > END_X + 40) break;
      n++;
    }
    return { x: st.x, y: st.y, pts, cross };
  }
  function releaseVel(a, p) { const v = powV(p); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v }; }

  // ================= ניקוד =================
  const dBtn = st => Math.hypot(st.x - HX, st.y);
  const inHouse = st => st.alive && dBtn(st) <= HR + R;
  function endCount(S) {
    const ins = S.stones.filter(inHouse).sort((a, b) => dBtn(a) - dBtn(b));
    if (!ins.length) return { team: -1, n: 0 };
    const t = ins[0].team, opp = ins.find(s => s.team !== t);
    const lim = opp ? dBtn(opp) : Infinity;
    return { team: t, n: ins.filter(s => s.team === t && dBtn(s) < lim).length };
  }

  // ================= המחשב משחק כמו בן אדם =================
  // המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots)
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS).
  // הוא חושב רגע (ponder), בוחר זריקה (להגיע לבית, להוציא אבן של היריב או לשים שומר), והיד שלו טועה:
  // בכיוון — aim(), ובכוח — הרעד של זמן התגובה שלו (reaction) כמו מי שמחזיק ומשחרר.
  // אחרי השחרור הוא מסתכל על האבן ומחליט לטאטא או להפסיק אחרי זמן תגובה, ומתקן כעשר פעמים בשנייה (loopDue).
  // אותו "בן אדם" ברמה 0.6 יושב בכיסא שלך בבדיקות (bot) — כך נמדד האיזון.
  const AIM_K = 0.32;                    // כמה מהטעות של היד (aim) נכנסת לזווית הזריקה (אדם רגיל: בערך 25 יחידות הצידה בבית)
  const POW_K = 0.28;                    // כוח לשנייה של רעד בזמן השחרור (אדם רגיל: בערך 50 יחידות באורך)
  const THINK = { base: 0.7, max: 2.4 };
  function solveDraw(tx, ty, spin) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 13; i++) { const m = (lo + hi) / 2, v = releaseVel(0, m); if (predict(START_X, 0, v.vx, v.vy, spin).x < tx) lo = m; else hi = m; }
    const p = (lo + hi) / 2;
    let a = 0;
    for (let i = 0; i < 4; i++) { const v = releaseVel(a, p), e = predict(START_X, 0, v.vx, v.vy, spin); a = clamp(a + (ty - e.y) / (e.x - START_X), -AMAX, AMAX); }
    return { a, p };
  }
  function solveHit(tx, ty, spin, p) {
    let a = 0;
    for (let i = 0; i < 4; i++) { const v = releaseVel(a, p), e = predict(START_X, 0, v.vx, v.vy, spin, { atX: tx }); if (e.cross == null) break; a = clamp(a + (ty - e.cross) / (tx - START_X), -AMAX, AMAX); }
    return a;
  }
  // האם יש אבן בדרך הישרה מההתחלה למטרה
  function blocked(S, tx, ty, skip) {
    for (const st of S.stones) {
      if (!st.alive || st === skip || st.x > tx - 2 * R) continue;
      const u = (st.x - START_X) / (tx - START_X), ly = ty * u;
      if (Math.abs(st.y - ly) < 2 * R + 4) return true;
    }
    return false;
  }
  function planThrow(S, team, H) {
    // הבחירות (הוצאה, שומר) מגיעות לתקרה של שחקן טוב; ההבדל ברמה הגבוהה הוא ביד
    const s = Math.min(0.75, H.skill), my = S.stones.filter(x => x.alive && x.team === team), opp = S.stones.filter(x => x.alive && x.team !== team);
    const cnt = endCount(S), left = STONES - S.thrown[team], hammer = S.hammer === team;
    const spin = H.uniform() < 0.5 ? 1 : -1;
    const oppIn = opp.filter(inHouse).sort((a, b) => dBtn(a) - dBtn(b));
    // הוצאה: אבן של היריב שקרובה למרכז והדרך אליה פנויה (מתחיל כמעט לא מנסה)
    if (cnt.team !== -1 && cnt.team !== team && oppIn.length && H.uniform() < 0.2 + 0.6 * s) {
      for (const t of oppIn) {
        if (blocked(S, t.x, t.y, t)) continue;
        const p = 0.84 + 0.1 * H.uniform();
        return { kind: 'hit', a: solveHit(t.x, t.y, spin, p), p, spin, tx: t.x, ty: t.y };
      }
    }
    // שומר: כשאני כבר "במקום הראשון" ונשארו לי אבנים, שחקן מנוסה שם אבן לפני הבית
    if (cnt.team === team && left >= 2 && !hammer && H.uniform() < s * 0.6) {
      const sh = my.filter(inHouse).sort((a, b) => dBtn(a) - dBtn(b))[0];
      const ty = clamp(sh ? sh.y : 0, -50, 50), tx = HX - HR - 90 - 30 * H.uniform();
      const r = solveDraw(tx, ty, spin);
      return { kind: 'draw', a: r.a, p: r.p, spin, tx, ty };
    }
    // הגעה לבית: למרכז, ואם יש אבן על הקו — קצת לצד
    let tx = HX + (H.uniform() - 0.5) * 20, ty = (H.uniform() - 0.5) * 16;
    // מתחיל לא שם לב לאבן שחוסמת את הדרך
    if (s > 0.35 && blocked(S, tx, ty)) { ty = (H.uniform() < 0.5 ? -1 : 1) * (30 + 15 * H.uniform()); }
    const r = solveDraw(tx, ty, spin);
    return { kind: 'draw', a: r.a, p: r.p, spin, tx, ty };
  }
  // הזריקה עצמה, עם הטעות של היד
  function humanRelease(H, pl) {
    const jit = H.spread * H.gauss() + H.exponential(H.tail) - H.tail;   // רעד של זמן התגובה, בממוצע 0
    return { a: clamp(pl.a + H.aim(0) * AIM_K, -AMAX, AMAX), p: clamp(pl.p + jit * POW_K * (pl.kind === 'hit' ? 0.6 : 1), 0, 1) };
  }
  // לטאטא או לא: מה האבן תעשה בלי טאטוא, לעומת איפה רוצים שתעצור
  function sweepWanted(st, pl) {
    if (!pl || pl.kind === 'hit') return false;
    const e = predict(st.x, st.y, st.vx, st.vy, st.spin);
    return e.x < pl.tx - 6;
  }
  function newMind(skill) { return { H: new window.HumanBot.Human(skill), plan: null, think: 0, sweep: false, pend: null, seen: -1 }; }
  // צעד של "מוח" אנושי בזמן שהאבן שלו מחליקה: מחליט לטאטא אחרי זמן תגובה, מתקן בערך 10 פעמים בשנייה
  function mindSweep(S, M, now) {
    const st = S.cur;
    if (!st || !st.moving) return false;
    if (M.seen !== S.relT) { M.seen = S.relT; M.pend = M.H.answerAt(S.relT, true); M.sweep = false; }
    if (now < M.pend) return M.sweep;
    if (M.H.loopDue(now)) M.sweep = sweepWanted(st, M.plan);
    return M.sweep;
  }

  // ================= מצב המשחק =================
  const isHuman = (g, team) => g.mode.startsWith('2p') || team === 0;
  const nameOf = (g, team) => (g.mode.startsWith('2p') ? g.t(team ? 'p2' : 'p1') : team ? g.t('cpu') : g.t('you'));
  function turnTeam(S) { const n = S.thrown[0] + S.thrown[1]; return n % 2 === 0 ? 1 - S.hammer : S.hammer; }
  function startTurn(g) {
    const S = g.s;
    S.turn = turnTeam(S);
    S.phase = 'aim'; S.pt = g.time;
    S.aimA = 0; S.pow = 0.45; S.spin = S.spinPref[S.turn]; S.drag = null;
    S.cur = mkStone(S.turn, S.spin);
    S.mind = null;
    if (!isHuman(g, S.turn)) {
      const HB = window.HumanBot;
      if (HB) {
        if (!S.cpuM) S.cpuM = newMind(HB.Human.SKILLS[g.diff] ?? HB.Human.SKILLS[1]);
        const M = S.cpuM;
        M.plan = planThrow(S, S.turn, M.H);
        M.think = M.H.ponder(3, THINK);
        M.rel = humanRelease(M.H, M.plan);
      } else {
        // בלי HumanBot: תכנון פשוט עם פיזור קבוע לפי רמה
        const pl = solveDraw(HX, 0, 1), e = [0.03, 0.018, 0.01][g.diff];
        S.cpuM = { plan: { kind: 'draw', a: pl.a, p: pl.p, spin: 1, tx: HX, ty: 0 }, think: 1, rel: { a: pl.a + (Math.random() - 0.5) * e, p: pl.p + (Math.random() - 0.5) * e * 2 }, simple: true };
      }
      S.cur.spin = S.spin = S.cpuM.plan.spin;
    }
  }
  function throwStone(g, a, p) {
    const S = g.s;
    if (S.phase !== 'aim') return;
    const st = S.cur, v = releaseVel(a, p);
    st.spin = S.spin; st.vx = v.vx; st.vy = v.vy; st.moving = true;
    S.spinPref[S.turn] = S.spin;
    S.stones.push(st);
    S.thrown[S.turn]++;
    S.phase = 'slide'; S.pt = g.time; S.relT = g.time; S.sweeping = false; S.drag = null;
    g.sfx('whoosh'); g.tone({ type: 'triangle', f: 140, f2: 90, dur: 0.4, vol: 0.12 });
  }
  function settle(g) {
    const S = g.s, st = S.cur;
    S.phase = 'settle'; S.pt = g.time;
    if (st && st.alive && st.x < HOG) { st.alive = false; g.msg(g.t('short'), 1100, '#9fd8ff'); g.sfx('error'); }
    const c = endCount(S);
    S.shotTeam = c.team;
    g.after(1.0, () => {
      if (g.s !== S) return;
      if (S.thrown[0] + S.thrown[1] >= STONES * 2) scoreEnd(g); else startTurn(g);
    });
  }
  function scoreEnd(g) {
    const S = g.s, c = endCount(S);
    S.phase = 'endshow'; S.pt = g.time;
    S.endRes = c;
    S.hist.push(c);
    if (c.n > 0) {
      S.scores[c.team] += c.n;
      g.msg(g.t('scores', { name: nameOf(g, c.team), n: c.n }), 1700, TEAM[c.team].main);
      g.sfx(g.mode.startsWith('2p') || c.team === 0 ? 'score' : 'error');
      for (const st of S.stones) if (inHouse(st) && st.team === c.team) g.burst(scrX(S, st.x), scrY(st.y), { n: 16, color: [TEAM[c.team].main, '#fff'], speed: 3 });
      S.hammer = 1 - c.team;
    } else { g.msg(g.t('blank'), 1500); g.sfx('click'); }
    g.after(2.2, () => {
      if (g.s !== S) return;
      if (S.end >= S.ends) {
        if (S.scores[0] === S.scores[1] && S.ends < S.baseEnds + 2) { S.ends++; g.msg(g.t('extra'), 1600, '#9fd8ff'); }
        else return finish(g);
      }
      S.end++; S.stones = []; S.thrown = [0, 0]; S.cur = null;
      startTurn(g);
    });
  }
  function finish(g) {
    const S = g.s, a = S.scores[0], b = S.scores[1], text = a + ' : ' + b;
    S.phase = 'done';
    if (a === b) return g.end({ result: 'draw', score: null, text });
    if (g.mode.startsWith('2p')) return g.end({ winner: g.t(a > b ? 'p1' : 'p2'), score: null, text });
    g.end(a > b ? { result: 'win', score: null, text } : { result: 'lose', score: null, title: g.t('cpuWins'), text });
  }

  // ================= ציור =================
  const sx = (S, x) => x - S.cam;
  const scrX = (S, x) => (x - S.cam) * Z, scrY = y => SY + y * Z;   // מהעולם למסך (לחלקיקים)
  function seededDots(seed, n) { const r = GK.U.seeded(seed), a = []; for (let i = 0; i < n; i++) a.push([r(), r(), r()]); return a; }
  const CROWD = seededDots(7, 150), PEBBLE = seededDots(11, 260);
  const CROWD_COLS = ['#ef3b4f', '#ffc928', '#4fb3ff', '#7be07b', '#c77dff', '#ff9f43', '#ffffff'];
  function drawArena(ctx, cam, t, k) {
    // תקרה וקהל
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#0f1d3a'); gr.addColorStop(0.32, '#1d3563'); gr.addColorStop(0.7, '#1a2f57'); gr.addColorStop(1, '#0d1830');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    for (let row = 0; row < 3; row++) {
      for (const [rx, ry, rc] of CROWD) {
        const span = 1800, x = ((rx * span - cam * (0.5 + row * 0.12)) % span + span) % span - 60;
        if (x < -20 || x > W + 20) continue;
        const top = row < 2, y = top ? 118 - row * 34 + ry * 6 : 500 + ry * 50;
        const bob = Math.sin(t * 3 + rx * 40) * (rc > 0.7 ? 3 : 1);
        ctx.fillStyle = CROWD_COLS[Math.floor(rc * CROWD_COLS.length)];
        ctx.globalAlpha = top ? 0.55 + row * 0.15 : 0.7;
        ctx.beginPath(); ctx.ellipse(x, y + 14 + bob, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f3c9a5'; ctx.beginPath(); ctx.arc(x, y + bob, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = CROWD_COLS[Math.floor(((rc * 7) % 1) * CROWD_COLS.length)];
        ctx.beginPath(); ctx.arc(x, y - 3 + bob, 7, Math.PI, 0); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // דפנות
    ctx.fillStyle = '#e8eef8'; ctx.fillRect(0, SY - SH - 16, W, 16); ctx.fillRect(0, SY + SH, W, 16);
    ctx.fillStyle = '#ef3b4f';
    for (let x = -((cam * 1) % 120); x < W; x += 120) { ctx.fillRect(x, SY - SH - 16, 60, 5); ctx.fillRect(x + 60, SY + SH + 11, 60, 5); }
  }
  function drawSheet(g, ctx, S, t) {
    const cam = S.cam, top = SY - SW / 2;
    const ice = ctx.createLinearGradient(0, top, 0, top + SW);
    ice.addColorStop(0, '#dfeefc'); ice.addColorStop(0.5, '#f6fbff'); ice.addColorStop(1, '#d8e9fa');
    ctx.fillStyle = ice; ctx.fillRect(0, top, VW, SW);
    ctx.fillStyle = 'rgba(120,160,210,.18)';
    for (const [px, py, pr] of PEBBLE) { const x = ((px * 1700 - cam) % 1700 + 1700) % 1700 - 50; if (x > -5 && x < VW + 5) ctx.fillRect(x, top + py * SW, 1 + pr * 2, 1 + pr * 2); }
    // הבית
    const hx = sx(S, HX);
    if (hx > -HR - 10 && hx < VW + HR + 10) drawHouse(ctx, hx, SY, 1);
    // קווים
    const line = (x, col, w) => { const X = sx(S, x); if (X < -10 || X > VW + 10) return; ctx.fillStyle = col; ctx.fillRect(X - w / 2, top, w, SW); };
    line(HOG, '#e63946', 5); line(NEAR_HOG, '#e63946', 5); line(HX, 'rgba(40,60,110,.55)', 2); line(BACK, 'rgba(40,60,110,.55)', 2);
    ctx.fillStyle = 'rgba(40,60,110,.35)'; ctx.fillRect(Math.max(0, sx(S, START_X - 30)), SY - 1, Math.min(VW, sx(S, BACK)) - Math.max(0, sx(S, START_X - 30)), 2);
    // קצה המשטח והגומה של הזורק
    const ex = sx(S, END_X); if (ex < VW) { ctx.fillStyle = '#e8eef8'; ctx.fillRect(ex, top - 14, VW - ex, SW + 28); }
    const hk = sx(S, START_X - 34); if (hk > -30) { ctx.fillStyle = '#26324a'; GK.U.rr(ctx, hk - 6, SY - 18, 12, 14, 3); ctx.fill(); GK.U.rr(ctx, hk - 6, SY + 4, 12, 14, 3); ctx.fill(); }
    if (sx(S, 0) > 0) { ctx.fillStyle = '#e8eef8'; ctx.fillRect(0, top - 14, sx(S, 0), SW + 28); }
  }
  function drawHouse(ctx, x, y, k) {
    const cols = ['#2f7de1', '#ffffff', '#ef3b4f', '#ffffff'];
    RINGS.forEach((r, i) => { ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.fill(); });
    ctx.strokeStyle = 'rgba(20,40,90,.25)'; ctx.lineWidth = 1;
    for (const r of RINGS) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.stroke(); }
  }
  function drawStone(ctx, x, y, team, rot, k, alpha) {
    const r = R * k, c = TEAM[team];
    ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = 'rgba(10,30,70,.25)'; ctx.beginPath(); ctx.ellipse(x + 2 * k, y + 3 * k, r, r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
    const gr = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, '#d9dde3'); gr.addColorStop(0.6, '#8e959f'); gr.addColorStop(1, '#4d535c');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.main; ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = c.dark; ctx.lineWidth = 1.2 * k; ctx.stroke();
    ctx.strokeStyle = c.light; ctx.lineWidth = 2.6 * k; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - Math.cos(rot) * r * 0.45, y - Math.sin(rot) * r * 0.45); ctx.lineTo(x + Math.cos(rot) * r * 0.55, y + Math.sin(rot) * r * 0.55); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.4, r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // שני מטאטאים (מבט מלמעלה: כובע עם פונפון ומטאטא לפני האבן)
  function drawSweepers(ctx, x, y, team, t, sweeping, k) {
    const c = TEAM[team];
    for (const side of [-1, 1]) {
      const wig = sweeping ? Math.sin(t * 28 + side) * 9 * k : Math.sin(t * 3 + side) * 2 * k;
      const bx = x + 20 * k + wig, by = y + side * 9 * k, hx = x + 8 * k, hy = y + side * 34 * k;
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2.5 * k; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = sweeping ? '#ffffff' : '#e5e5e5'; GK.U.rr(ctx, bx - 4 * k, by - 7 * k, 8 * k, 14 * k, 3 * k); ctx.fill();
      ctx.fillStyle = c.main; ctx.beginPath(); ctx.ellipse(hx - 4 * k, hy, 12 * k, 10 * k, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.light; ctx.beginPath(); ctx.arc(hx - 4 * k, hy, 7 * k, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx - 4 * k, hy, 3.2 * k, 0, Math.PI * 2); ctx.fill();
    }
  }
  // הזורק בגומה: ילד עם כובע, רוכן קדימה
  function drawThrower(ctx, x, y, team, k) {
    const c = TEAM[team];
    ctx.fillStyle = 'rgba(10,30,70,.2)'; ctx.beginPath(); ctx.ellipse(x - 10 * k, y + 4 * k, 22 * k, 13 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.dark; ctx.beginPath(); ctx.ellipse(x - 12 * k, y, 18 * k, 13 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.main; ctx.beginPath(); ctx.ellipse(x - 10 * k, y, 15 * k, 11 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3c9a5'; ctx.beginPath(); ctx.arc(x + 4 * k, y, 8 * k, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.light; ctx.beginPath(); ctx.arc(x + 2 * k, y, 8 * k, Math.PI * 0.5, Math.PI * 1.5); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 6 * k, y, 3.5 * k, 0, Math.PI * 2); ctx.fill();
  }
  function drawInset(g, ctx, S, guide) {
    const k = 0.5, x0 = HX - 220, ox = 588, oy = 16, w = (END_X - x0) * k, h = SW * k;
    ctx.save();
    ctx.fillStyle = 'rgba(8,16,34,.7)'; GK.U.rr(ctx, ox - 6, oy - 6, w + 12, h + 12, 10); ctx.fill();
    ctx.beginPath(); ctx.rect(ox, oy, w, h); ctx.clip();
    ctx.fillStyle = '#eef6ff'; ctx.fillRect(ox, oy, w, h);
    const X = x => ox + (x - x0) * k, Y = y => oy + h / 2 + y * k;
    drawHouse(ctx, X(HX), Y(0), k);
    ctx.fillStyle = '#e63946'; ctx.fillRect(X(HOG) - 1.5, oy, 3, h);
    ctx.fillStyle = 'rgba(40,60,110,.5)'; ctx.fillRect(X(BACK) - 0.5, oy, 1, h);
    for (const st of S.stones) if (st.alive) drawStone(ctx, X(st.x), Y(st.y), st.team, st.rot, k * 1.25, st.fade);
    if (guide && guide.pts.length) {
      ctx.setLineDash([4, 4]); ctx.strokeStyle = TEAM[S.turn].dark; ctx.lineWidth = 2; ctx.beginPath();
      let first = true;
      for (const [x, y] of guide.pts) { if (x < x0) continue; if (first) { ctx.moveTo(X(x), Y(y)); first = false; } else ctx.lineTo(X(x), Y(y)); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = TEAM[S.turn].main; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X(guide.x), Y(guide.y), R * k * 1.25, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  function drawSpinBtns(g, ctx, S) {
    for (const b of SPIN_BTN) {
      const on = S.spin === b.s;
      ctx.fillStyle = on ? TEAM[S.turn].main : 'rgba(255,255,255,.12)';
      ctx.beginPath(); ctx.arc(b.x, b.y, 28, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 2.5; ctx.stroke();
      // חץ מעוקל: ↺ או ↻
      const cw = b.s > 0, a0 = cw ? -2.2 : -0.94, a1 = cw ? 1.0 : -4.14;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(b.x, b.y, 13, a0, a1, !cw); ctx.stroke();
      const ex = b.x + Math.cos(a1) * 13, ey = b.y + Math.sin(a1) * 13;
      const tx = cw ? -Math.sin(a1) : Math.sin(a1), ty = cw ? Math.cos(a1) : -Math.cos(a1);
      ctx.fillStyle = '#fff'; ctx.beginPath();
      ctx.moveTo(ex + tx * 8, ey + ty * 8); ctx.lineTo(ex - ty * 6 - tx * 2, ey + tx * 6 - ty * 2); ctx.lineTo(ex + ty * 6 - tx * 2, ey - tx * 6 - ty * 2); ctx.fill();
    }
    g.text(ctx, g.t('curl'), 95, 580, { size: 15, color: 'rgba(255,255,255,.8)', weight: 700 });
  }
  function drawPower(g, ctx, S) {
    const x = 200, y = 518, w = 300, h = 20;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; GK.U.rr(ctx, x - 4, y - 4, w + 8, h + 8, 10); ctx.fill();
    const gr = ctx.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, '#6fe3a1'); gr.addColorStop(0.5, '#ffd84d'); gr.addColorStop(1, '#ff5a5a');
    ctx.fillStyle = gr; GK.U.rr(ctx, x, y, w * clamp(S.pow, 0, 1), h, 7); ctx.fill();
    g.text(ctx, g.t('power'), x + w / 2, y + 42, { size: 15, color: 'rgba(255,255,255,.8)', weight: 700 });
  }

  // ================= רישום =================
  const T = {
    he: { title: 'קרלינג: אבני הקרח', help: ['↑ ↓ — כיוון · ← → — כוח · Q / E — סיבוב (לאן האבן מתעקלת)', 'רווח — לזרוק. אחרי הזריקה: החזק רווח כדי לטאטא — האבן מחליקה רחוק יותר ומתעקלת פחות', 'עכבר: גרור אחורה מהאבן וכוון, שחרר כדי לזרוק. החזק לחוץ כדי לטאטא', 'בסוף כל סבב: מי שהאבן שלו הכי קרובה למרכז הבית מקבל נקודה על כל אבן שקרובה יותר מהאבן הכי טובה של היריב'], helpTouch: ['גרור אחורה כדי לכוון ולבחור כוח, שחרר כדי לזרוק', 'הכפתורים ↺ ↻ — לאן האבן מתעקלת', 'אחרי הזריקה: החזק את האצבע על המסך כדי לטאטא', 'האבנים הכי קרובות למרכז הבית מקבלות נקודות'], m_cpu4: 'נגד המחשב · 4 סבבים', m_cpu6: 'נגד המחשב · 6 סבבים', m_2p4: '2 שחקנים · 4 סבבים', m_2p6: '2 שחקנים · 6 סבבים', you: 'אתה', endN: 'סבב {n}/{m}', stones: 'אבנים', scores: '{name} +{n}!', blank: 'סבב ריק — אין נקודות', extra: 'סבב הארכה!', short: 'האבן לא עברה את הקו האדום', cpuWins: 'המחשב ניצח', curl: 'סיבוב', power: 'כוח', dragHint: 'גרור אחורה וכוון · שחרר לזריקה', keyHint: '↑↓ כיוון · ←→ כוח · רווח לזריקה', sweepHint: 'החזק כדי לטאטא!', thinking: 'המחשב חושב…', turn: 'התור של {name}', shot: 'הכי קרוב: {name}' },
    en: { title: 'Ice Stones Curling', help: ['↑ ↓ — aim · ← → — power · Q / E — spin (which way the stone curls)', 'Space — throw. After the throw, hold Space to sweep: the stone slides farther and curls less', 'Mouse: drag back from the stone to aim, release to throw. Hold the button to sweep', 'After each end, the team closest to the center scores 1 for every stone closer than the other team\'s best'], helpTouch: ['Drag back to aim and set power, release to throw', 'The ↺ ↻ buttons choose which way the stone curls', 'After the throw, keep your finger down to sweep', 'Stones closest to the center of the house score'], m_cpu4: 'Vs computer · 4 ends', m_cpu6: 'Vs computer · 6 ends', m_2p4: '2 players · 4 ends', m_2p6: '2 players · 6 ends', you: 'You', endN: 'End {n}/{m}', stones: 'Stones', scores: '{name} +{n}!', blank: 'Blank end — no points', extra: 'Extra end!', short: "The stone didn't pass the red line", cpuWins: 'The computer wins', curl: 'Spin', power: 'Power', dragHint: 'Drag back to aim · release to throw', keyHint: '↑↓ aim · ←→ power · Space to throw', sweepHint: 'Hold to sweep!', thinking: 'Computer is thinking…', turn: "{name}'s turn", shot: 'Closest: {name}' },
    ar: { title: 'كيرلنغ أحجار الجليد', help: ['↑ ↓ — التصويب · ← → — القوة · Q / E — الدوران (إلى أين ينحني الحجر)', 'المسافة — رمي. بعد الرمي اضغط المسافة باستمرار للكنس: ينزلق الحجر أبعد وينحني أقل', 'الفأرة: اسحب للخلف من الحجر وصوّب، ثم أفلت للرمي. اضغط باستمرار للكنس', 'في نهاية كل جولة، الفريق الأقرب للمركز يأخذ نقطة عن كل حجر أقرب من أفضل حجر للخصم'], helpTouch: ['اسحب للخلف لتصوّب وتختار القوة، وأفلت للرمي', 'الزران ↺ ↻ يحددان اتجاه انحناء الحجر', 'بعد الرمي أبقِ إصبعك على الشاشة للكنس', 'الأحجار الأقرب لمركز الدائرة تأخذ النقاط'], m_cpu4: 'ضد الكمبيوتر · 4 جولات', m_cpu6: 'ضد الكمبيوتر · 6 جولات', m_2p4: 'لاعبان · 4 جولات', m_2p6: 'لاعبان · 6 جولات', you: 'أنت', endN: 'الجولة {n}/{m}', stones: 'الأحجار', scores: '{name} +{n}!', blank: 'جولة بلا نقاط', extra: 'جولة إضافية!', short: 'الحجر لم يتجاوز الخط الأحمر', cpuWins: 'الكمبيوتر فاز', curl: 'الدوران', power: 'القوة', dragHint: 'اسحب للخلف وصوّب · أفلت للرمي', keyHint: '↑↓ تصويب · ←→ قوة · المسافة للرمي', sweepHint: 'اضغط باستمرار للكنس!', thinking: 'الكمبيوتر يفكر…', turn: 'دور {name}', shot: 'الأقرب: {name}' },
    es: { title: 'Curling de Piedras de Hielo', help: ['↑ ↓ — apuntar · ← → — fuerza · Q / E — efecto (hacia dónde se curva la piedra)', 'Espacio — lanzar. Después, mantén Espacio para barrer: la piedra llega más lejos y se curva menos', 'Ratón: arrastra hacia atrás desde la piedra para apuntar y suelta para lanzar. Mantén pulsado para barrer', 'Al final de cada ronda, el equipo más cerca del centro gana 1 punto por cada piedra más cercana que la mejor del rival'], helpTouch: ['Arrastra hacia atrás para apuntar y elegir la fuerza; suelta para lanzar', 'Los botones ↺ ↻ eligen hacia dónde se curva', 'Después del lanzamiento, deja el dedo en la pantalla para barrer', 'Las piedras más cerca del centro suman puntos'], m_cpu4: 'Contra la compu · 4 rondas', m_cpu6: 'Contra la compu · 6 rondas', m_2p4: '2 jugadores · 4 rondas', m_2p6: '2 jugadores · 6 rondas', you: 'Tú', endN: 'Ronda {n}/{m}', stones: 'Piedras', scores: '¡{name} +{n}!', blank: 'Ronda en blanco: sin puntos', extra: '¡Ronda extra!', short: 'La piedra no pasó la línea roja', cpuWins: 'Gana la computadora', curl: 'Efecto', power: 'Fuerza', dragHint: 'Arrastra atrás y apunta · suelta para lanzar', keyHint: '↑↓ apuntar · ←→ fuerza · Espacio lanzar', sweepHint: '¡Mantén para barrer!', thinking: 'La compu piensa…', turn: 'Turno de {name}', shot: 'Más cerca: {name}' },
    fr: { title: 'Curling des Pierres de Glace', help: ['↑ ↓ — viser · ← → — force · Q / E — effet (de quel côté la pierre tourne)', 'Espace — lancer. Ensuite, maintiens Espace pour balayer : la pierre va plus loin et tourne moins', 'Souris : tire vers l\'arrière depuis la pierre pour viser, relâche pour lancer. Maintiens pour balayer', 'À la fin de chaque manche, l\'équipe la plus proche du centre marque 1 point par pierre plus proche que la meilleure adverse'], helpTouch: ['Tire vers l\'arrière pour viser et choisir la force, relâche pour lancer', 'Les boutons ↺ ↻ choisissent le côté où la pierre tourne', 'Après le lancer, garde le doigt sur l\'écran pour balayer', 'Les pierres les plus proches du centre marquent'], m_cpu4: 'Contre l\'ordi · 4 manches', m_cpu6: 'Contre l\'ordi · 6 manches', m_2p4: '2 joueurs · 4 manches', m_2p6: '2 joueurs · 6 manches', you: 'Toi', endN: 'Manche {n}/{m}', stones: 'Pierres', scores: '{name} +{n} !', blank: 'Manche blanche — aucun point', extra: 'Manche en plus !', short: 'La pierre n\'a pas passé la ligne rouge', cpuWins: 'L\'ordinateur gagne', curl: 'Effet', power: 'Force', dragHint: 'Tire en arrière et vise · relâche pour lancer', keyHint: '↑↓ viser · ←→ force · Espace lancer', sweepHint: 'Maintiens pour balayer !', thinking: 'L\'ordi réfléchit…', turn: 'Au tour de {name}', shot: 'Plus proche : {name}' },
    pt: { title: 'Curling das Pedras de Gelo', help: ['↑ ↓ — mirar · ← → — força · Q / E — efeito (para onde a pedra curva)', 'Espaço — lançar. Depois, segure Espaço para varrer: a pedra vai mais longe e curva menos', 'Mouse: arraste para trás a partir da pedra para mirar e solte para lançar. Segure para varrer', 'No fim de cada rodada, o time mais perto do centro ganha 1 ponto por pedra mais perto que a melhor do rival'], helpTouch: ['Arraste para trás para mirar e escolher a força; solte para lançar', 'Os botões ↺ ↻ escolhem para onde a pedra curva', 'Depois do lançamento, mantenha o dedo na tela para varrer', 'As pedras mais perto do centro marcam pontos'], m_cpu4: 'Contra o PC · 4 rodadas', m_cpu6: 'Contra o PC · 6 rodadas', m_2p4: '2 jogadores · 4 rodadas', m_2p6: '2 jogadores · 6 rodadas', you: 'Você', endN: 'Rodada {n}/{m}', stones: 'Pedras', scores: '{name} +{n}!', blank: 'Rodada em branco — sem pontos', extra: 'Rodada extra!', short: 'A pedra não passou da linha vermelha', cpuWins: 'O computador venceu', curl: 'Efeito', power: 'Força', dragHint: 'Arraste para trás e mire · solte para lançar', keyHint: '↑↓ mirar · ←→ força · Espaço lançar', sweepHint: 'Segure para varrer!', thinking: 'O PC está pensando…', turn: 'Vez de {name}', shot: 'Mais perto: {name}' },
    ru: { title: 'Кёрлинг: ледяные камни', help: ['↑ ↓ — прицел · ← → — сила · Q / E — вращение (куда закрутится камень)', 'Пробел — бросок. После броска держи Пробел, чтобы тереть лёд: камень едет дальше и меньше закручивается', 'Мышь: потяни назад от камня, прицелься и отпусти. Держи кнопку, чтобы тереть', 'В конце энда команда ближе к центру получает очко за каждый камень ближе лучшего камня соперника'], helpTouch: ['Потяни назад, чтобы прицелиться и выбрать силу, отпусти для броска', 'Кнопки ↺ ↻ — куда закрутится камень', 'После броска держи палец на экране, чтобы тереть лёд', 'Очки получают камни ближе к центру дома'], m_cpu4: 'Против компьютера · 4 энда', m_cpu6: 'Против компьютера · 6 эндов', m_2p4: '2 игрока · 4 энда', m_2p6: '2 игрока · 6 эндов', you: 'Ты', endN: 'Энд {n}/{m}', stones: 'Камни', scores: '{name} +{n}!', blank: 'Пустой энд — без очков', extra: 'Дополнительный энд!', short: 'Камень не перешёл красную линию', cpuWins: 'Компьютер победил', curl: 'Вращение', power: 'Сила', dragHint: 'Потяни назад и целься · отпусти для броска', keyHint: '↑↓ прицел · ←→ сила · Пробел — бросок', sweepHint: 'Держи, чтобы тереть!', thinking: 'Компьютер думает…', turn: 'Ходит {name}', shot: 'Ближе всех: {name}' },
    de: { title: 'Eisstein-Curling', help: ['↑ ↓ — zielen · ← → — Kraft · Q / E — Drall (wohin der Stein kurvt)', 'Leertaste — werfen. Danach Leertaste halten zum Wischen: Der Stein gleitet weiter und kurvt weniger', 'Maus: vom Stein nach hinten ziehen und zielen, loslassen zum Werfen. Gedrückt halten zum Wischen', 'Nach jedem End punktet das Team am nächsten zur Mitte: 1 Punkt für jeden Stein, der näher ist als der beste des Gegners'], helpTouch: ['Nach hinten ziehen zum Zielen und für die Kraft, loslassen zum Werfen', 'Die Tasten ↺ ↻ wählen, wohin der Stein kurvt', 'Nach dem Wurf den Finger auf dem Bildschirm lassen zum Wischen', 'Steine am nächsten zur Hausmitte punkten'], m_cpu4: 'Gegen den PC · 4 Ends', m_cpu6: 'Gegen den PC · 6 Ends', m_2p4: '2 Spieler · 4 Ends', m_2p6: '2 Spieler · 6 Ends', you: 'Du', endN: 'End {n}/{m}', stones: 'Steine', scores: '{name} +{n}!', blank: 'Leeres End — keine Punkte', extra: 'Zusatz-End!', short: 'Der Stein kam nicht über die rote Linie', cpuWins: 'Der Computer gewinnt', curl: 'Drall', power: 'Kraft', dragHint: 'Nach hinten ziehen und zielen · loslassen zum Werfen', keyHint: '↑↓ zielen · ←→ Kraft · Leertaste werfen', sweepHint: 'Halten zum Wischen!', thinking: 'Der Computer denkt…', turn: '{name} ist dran', shot: 'Am nächsten: {name}' },
  };

  GK.register('curling', {
    w: W, h: H, bg: '#14264a', accent: '#ffc928',
    modes: [{ id: 'cpu4', label: 'm_cpu4' }, { id: 'cpu6', label: 'm_cpu6' }, { id: '2p4', label: 'm_2p4' }, { id: '2p6', label: 'm_2p6' }],
    diffs: true, diffModes: ['cpu4', 'cpu6'], diffDefault: 0,
    noBest: true,
    text: T,
    sim: { predict, solveDraw, planThrow, humanRelease, endCount, STONES, HX, HOG, releaseVel },

    init(g) {
      const ends = /6$/.test(g.mode || '') ? 6 : 4;
      g.s = {
        ends, baseEnds: ends, end: 1, scores: [0, 0], hist: [], hammer: Math.random() < 0.5 ? 0 : 1,
        stones: [], thrown: [0, 0], turn: 0, phase: 'aim', pt: 0, aimA: 0, pow: 0.45, spin: 1, spinPref: [1, -1],
        cur: null, cam: CAM0, drag: null, sweeping: false, relT: 0, shotTeam: -1, cpuM: null, botM: [null, null], guide: null, gT: -1, gF: -9,
      };
      if (!g.demo) startTurn(g);
      else { g.s.cur = mkStone(0, 1); g.s.turn = 0; }
    },

    step(g) {
      const S = g.s, now = g.time;
      if (S.phase === 'aim') {
        const human = isHuman(g, S.turn);
        if (human) {
          // מקלדת: כיוון, כוח, סיבוב וזריקה
          if (g.key('ArrowUp') || g.key('KeyW')) S.aimA = clamp(S.aimA - 0.0011, -AMAX, AMAX);
          if (g.key('ArrowDown') || g.key('KeyS')) S.aimA = clamp(S.aimA + 0.0011, -AMAX, AMAX);
          if (g.key('ArrowRight') || g.key('KeyD')) S.pow = clamp(S.pow + 0.0035, 0, 1);
          if (g.key('ArrowLeft') || g.key('KeyA')) S.pow = clamp(S.pow - 0.0035, 0, 1);
          if (g.hit('KeyQ')) { S.spin = -1; g.sfx('click'); }
          if (g.hit('KeyE')) { S.spin = 1; g.sfx('click'); }
          if ((g.hit('Space') || g.hit('Enter')) && now - S.pt > 0.3) throwStone(g, S.aimA, S.pow);
        } else if (S.cpuM) {
          const M = S.cpuM, el = now - S.pt;
          if (el > M.think) {
            const u = Math.min(1, (el - M.think) / 0.8), e = u * u * (3 - 2 * u);
            S.aimA = M.rel.a * e; S.pow = 0.45 + (M.rel.p - 0.45) * e;
            if (u >= 1 && el > M.think + 1.0) throwStone(g, M.rel.a, M.rel.p);
          }
        }
        S.cur.spin = S.spin;
        S.cam += (CAM0 - S.cam) * 0.1;
        // הקו המנחה מחושב מחדש רק כשמשהו השתנה, ולכל היותר 15 פעמים בשנייה
        const sig = (S.aimA * 1e4 | 0) * 7 + (S.pow * 1e3 | 0) * 3 + S.spin;
        if (S.gT !== sig && (g.frame - S.gF >= 4 || !S.guide)) {
          S.gT = sig; S.gF = g.frame;
          const v = releaseVel(S.aimA, S.pow);
          S.guide = predict(START_X, 0, v.vx, v.vy, S.spin, { pts: true });
        }
      } else if (S.phase === 'slide') {
        const st = S.cur;
        let sweep = false;
        if (isHuman(g, st.team)) sweep = g.key('Space') || g.key('Enter') || g.ptr.down;
        else if (S.cpuM && !S.cpuM.simple) sweep = mindSweep(S, S.cpuM, now);
        if (!st.moving) sweep = false;
        if (sweep && !S.sweeping) g.sfx('whoosh');
        S.sweeping = sweep;
        const ev = [];
        for (let k = 0; k < SUB; k++) {
          for (const s of S.stones) if (s.alive && (s.vx || s.vy)) moveStone(s, DT, s === st && sweep);
          for (let i = 0; i < S.stones.length; i++) for (let j = i + 1; j < S.stones.length; j++) if (S.stones[i].alive && S.stones[j].alive) collide(S.stones[i], S.stones[j], ev);
          for (const s of S.stones) if (s.alive && outOf(s)) { s.alive = false; s.vx = s.vy = 0; g.burst(scrX(S, s.x), scrY(s.y), { n: 10, color: ['#ffffff', '#bfe3ff'], speed: 2 }); }
        }
        for (const e of ev.slice(0, 2)) {
          g.sfx('hit', { p: 1.4 }); g.shake(Math.min(6, e.v / 80));
          g.burst(scrX(S, e.x), scrY(e.y), { n: 12, color: ['#ffffff', '#cfe8ff', '#9aa3ad'], speed: 2.5, life: 26 });
        }
        if (sweep && g.frame % 3 === 0) g.burst(scrX(S, st.x + 22), scrY(st.y), { n: 3, color: ['#ffffff', '#cfe8ff'], speed: 1.6, life: 20, gravity: 0 });
        st.moving = !!(st.vx || st.vy);
        const any = S.stones.some(s => s.alive && (s.vx || s.vy));
        const camT = clamp(st.alive ? st.x - 240 : MAXCAM, CAM0, MAXCAM);
        S.cam += (camT - S.cam) * 0.16;
        if (!any && now - S.pt > 0.5) settle(g);
      } else {
        S.cam += (MAXCAM - S.cam) * 0.08;
      }
      for (const s of S.stones) if (!s.alive && s.fade > 0) s.fade = Math.max(0, s.fade - 0.04);
      // שורת הניקוד
      const end = Math.min(S.end, S.ends);
      g.hud([
        [nameOf(g, 0), S.scores[0] + ' · ' + '●'.repeat(STONES - S.thrown[0]), TEAM[0].main],
        [nameOf(g, 1), S.scores[1] + ' · ' + '●'.repeat(STONES - S.thrown[1]), TEAM[1].main],
        ['', g.t('endN', { n: end, m: S.ends })],
      ]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (S.phase !== 'aim' || !isHuman(g, S.turn)) return;
      if (type === 'down') {
        for (const b of SPIN_BTN) if (Math.hypot(p.x - b.x, p.y - b.y) < 32) { S.spin = b.s; g.sfx('click'); return; }
        S.drag = { x: p.x, y: p.y, id: p.id, a0: S.aimA, p0: S.pow, moved: false };
      } else if (type === 'move' && S.drag && S.drag.id === p.id) {
        const dx = S.drag.x - p.x, dy = S.drag.y - p.y, L = Math.hypot(dx, dy);
        if (L < 14 && !S.drag.moved) return;
        S.drag.moved = true;
        S.pow = clamp(L / 240, 0, 1);
        S.aimA = clamp(Math.atan2(dy, Math.max(20, dx)) * 0.3, -AMAX, AMAX);
      } else if (type === 'up' && S.drag && S.drag.id === p.id) {
        const d = S.drag; S.drag = null;
        if (d.moved && S.pow > 0.04 && g.time - S.pt > 0.3) throwStone(g, S.aimA, S.pow);
      }
    },

    // בוט לבדיקות (GK.bot): "אדם רגיל" (HumanBot ברמה 0.6) בכיסא של השחקן — אותה תוכנית ואותה יד כמו המחשב,
    // דרך אותם מקשים ומצבים של השחקן: מכוון, בוחר כוח, לוחץ רווח, ומחזיק רווח כדי לטאטא
    bot(g) {
      const S = g.s, HB = window.HumanBot;
      if (!HB) return;
      const team = S.phase === 'aim' ? S.turn : S.cur ? S.cur.team : S.turn;
      if (!isHuman(g, team)) return;
      if (!S.botM[team]) S.botM[team] = newMind(0.6);
      const M = S.botM[team];
      if (S.phase === 'aim') {
        if (M.forT !== S.pt) { M.forT = S.pt; M.plan = planThrow(S, team, M.H); M.rel = humanRelease(M.H, M.plan); M.think = M.H.ponder(3, THINK); }
        S.spin = M.plan.spin;
        if (g.time - S.pt > M.think) { S.aimA = M.rel.a; S.pow = M.rel.p; g.hits.add('Space'); }
      } else if (S.phase === 'slide') {
        if (mindSweep(S, M, g.time)) g.keys.add('Space'); else g.keys.delete('Space');
      } else g.keys.delete('Space');
    },

    draw(g, ctx) {
      const S = g.s, t = g.demo ? performance.now() / 1000 : g.time;
      drawArena(ctx, S.cam * Z, t);
      ctx.save(); ctx.translate(0, SY * (1 - Z)); ctx.scale(Z, Z);
      drawSheet(g, ctx, S, t);
      // אבנים
      for (const st of S.stones) {
        if (st.fade <= 0) continue;
        const X = sx(S, st.x);
        if (X < -20 || X > VW + 20) continue;
        if (st === S.cur && st.moving) drawSweepers(ctx, X, SY + st.y, st.team, t, S.sweeping, 1);
        drawStone(ctx, X, SY + st.y, st.team, st.rot, 1, st.fade);
      }
      const human = isHuman(g, S.turn);
      if (S.phase === 'aim' && S.cur) {
        const X = sx(S, START_X);
        // קו מנחה
        if (S.guide) {
          ctx.setLineDash([7, 8]); ctx.strokeStyle = 'rgba(30,60,120,.45)'; ctx.lineWidth = 2.5; ctx.beginPath();
          ctx.moveTo(X, SY);
          const maxX = START_X + (S.guide.x - START_X) * 0.45;
          for (const [x, y] of S.guide.pts) { if (x > maxX) break; ctx.lineTo(sx(S, x), SY + y); }
          ctx.stroke(); ctx.setLineDash([]);
        }
        drawThrower(ctx, X - 26, SY, S.turn, 1.1);
        drawStone(ctx, X, SY, S.turn, S.spin * t * 0.8, 1, 1);
        // חץ הכיוון
        const ax = X + Math.cos(S.aimA) * 70, ay = SY + Math.sin(S.aimA) * 70;
        ctx.strokeStyle = TEAM[S.turn].main; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(X + Math.cos(S.aimA) * 18, SY + Math.sin(S.aimA) * 18); ctx.lineTo(ax, ay); ctx.stroke();
        ctx.fillStyle = TEAM[S.turn].main; ctx.beginPath();
        ctx.moveTo(ax + Math.cos(S.aimA) * 12, ay + Math.sin(S.aimA) * 12);
        ctx.lineTo(ax + Math.cos(S.aimA + 2.4) * 10, ay + Math.sin(S.aimA + 2.4) * 10);
        ctx.lineTo(ax + Math.cos(S.aimA - 2.4) * 10, ay + Math.sin(S.aimA - 2.4) * 10); ctx.fill();
      }
      ctx.restore();
      if (S.phase === 'aim') {
        if (S.drag && S.drag.moved) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(S.drag.x, S.drag.y); ctx.lineTo(g.ptr.x, g.ptr.y); ctx.stroke(); ctx.setLineDash([]); }
      }
      if (S.cam < MAXCAM - 110) drawInset(g, ctx, S, S.phase === 'aim' ? S.guide : null);
      // ממשק תחתון
      if (!g.demo) {
        const pg = ctx.createLinearGradient(0, 478, 0, H);
        pg.addColorStop(0, 'rgba(8,14,32,.55)'); pg.addColorStop(0.25, 'rgba(8,14,32,.86)'); pg.addColorStop(1, 'rgba(8,14,32,.94)');
        ctx.fillStyle = pg; ctx.fillRect(0, 478, W, H - 478);
        if (S.phase === 'aim') {
          drawSpinBtns(g, ctx, S); drawPower(g, ctx, S);
          const msg = human ? (g.touch ? g.t('dragHint') : g.t('keyHint')) : g.t('thinking');
          g.text(ctx, g.t('turn', { name: nameOf(g, S.turn) }), 650, 512, { size: 20, color: TEAM[S.turn].main, stroke: 'rgba(0,0,0,.5)', strokeW: 4 });
          g.text(ctx, msg, 650, 548, { size: 14, color: 'rgba(255,255,255,.85)', weight: 700, maxW: 280 });
        } else if (S.phase === 'slide' && S.cur && S.cur.moving && isHuman(g, S.cur.team)) {
          const pulse = 1 + Math.sin(t * 8) * 0.05;
          g.text(ctx, g.t('sweepHint'), W / 2, 540, { size: 26 * pulse, color: S.sweeping ? '#7cf0b0' : '#ffffff', stroke: 'rgba(0,0,0,.55)', strokeW: 5 });
        }
        if ((S.phase === 'settle' || S.phase === 'endshow') && S.shotTeam >= 0) g.text(ctx, g.t('shot', { name: nameOf(g, S.shotTeam) }), W / 2, 540, { size: 22, color: TEAM[S.shotTeam].main, stroke: 'rgba(0,0,0,.55)', strokeW: 5 });
      }
    },

    cover(ctx, w, h, k) {
      ctx.save();
      ctx.scale(w / 800, w / 800);
      ctx.translate(0, -48);
      const S = { cam: MAXCAM - 40, turn: 0 };
      drawArena(ctx, S.cam * Z, 1.3);
      ctx.translate(0, SY * (1 - Z)); ctx.scale(Z, Z);
      drawSheet(k, ctx, S, 1);
      const X = x => x - S.cam;
      const stones = [[HX - 8, 6, 1, 0.4], [HX + 36, -30, 0, 1.2], [HX - 52, 40, 1, 2], [HX + 4, -10, 0, 0.9], [HX - 210, -14, 1, 2.2]];
      for (const [x, y, tm, r] of stones) drawStone(ctx, X(x), SY + y, tm, r, 1.25);
      drawSweepers(ctx, X(HX - 360), SY + 20, 0, 0.3, true, 1.25);
      drawStone(ctx, X(HX - 360), SY + 20, 0, 0.6, 1.25);
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(X(HX - 400 - i * 10), SY + 8 + i * 12); ctx.lineTo(X(HX - 470 - i * 25), SY + 8 + i * 12); ctx.stroke(); }
      ctx.restore();
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    },
  });
})();
