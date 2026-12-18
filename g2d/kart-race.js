// ============================================================
//  מרוץ קארטינג — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מבט מלמעלה: 4 מסלולים מקוריים (כל שלב = מסלול), 3 נהגי מחשב, 3 הקפות.
//  ↑ גז, ↓ בלם/רוורס, ←/→ היגוי. דשא מאט, משטחי האצה (חצים צהובים) נותנים טורבו.
//  מקום 1 = 3 כוכבים, 2 = 2, 3 = 1, מקום אחרון = הפסד. 2 שחקנים: שניהם נגד 2 נהגי מחשב.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600, LAPS = 3, KR = 12;
  const MAXV = 4.1, ACC = 0.085, BRAKE = 0.16, REV = -1.6, DRAG = 0.986, TURN = 0.056, GRIP = 0.72;
  const GRASS_MAX = 0.48, BOOST_T = 48, BOOST_MUL = 1.45;
  const TEST_SKILL = 0.6, DEMO_SKILL = 0.6;
  const KARTS = [
    { body: '#2f7cf6', dark: '#1a4fb0', helmet: '#ffffff', name: 'p1' },
    { body: '#ff4f6d', dark: '#b52a44', helmet: '#ffd24d', name: 'p2' },
    { body: '#3fc46a', dark: '#23853f', helmet: '#ffffff', name: 'c1' },
    { body: '#ffb02e', dark: '#c67a0e', helmet: '#7a3cff', name: 'c2' },
    { body: '#a35cff', dark: '#6b2fc4', helmet: '#7dffcf', name: 'c3' },
  ];
  // 4 מסלולים: נקודות בקרה (עקומה סגורה), רוחב, נקודת הזינוק, משטחי האצה (מקום על המסלול 0..1, היסט לצד) ונושא
  const TRACKS = [
    { pts: [[400, 112], [640, 128], [726, 250], [700, 410], [560, 520], [400, 536], [240, 520], [100, 410], [74, 250], [160, 128]],
      w: 86, start: [400, 108], pads: [[0.27, 0], [0.77, 0]], theme: 'meadow' },
    { pts: [[330, 100], [600, 104], [724, 200], [692, 318], [566, 330], [480, 388], [504, 476], [440, 548], [230, 548], [96, 470], [80, 300], [150, 160]],
      w: 76, start: [330, 100], pads: [[0.2, -12], [0.52, 10], [0.86, 0]], theme: 'beach' },
    { pts: [[420, 92], [690, 100], [728, 180], [630, 240], [270, 240], [186, 306], [270, 372], [650, 372], [728, 460], [660, 552], [200, 556], [74, 470], [74, 180], [170, 100]],
      w: 70, start: [420, 92], pads: [[0.1, 0], [0.35, 0], [0.62, 0], [0.9, 0]], theme: 'snow' },
    { pts: [[420, 560], [160, 556], [84, 482], [100, 170], [200, 100], [300, 150], [330, 330], [400, 380], [470, 320], [500, 150], [600, 96], [710, 150], [730, 330], [690, 470], [600, 540]],
      w: 70, start: [420, 560], pads: [[0.18, 0], [0.43, 0], [0.6, 0], [0.82, 0]], theme: 'candy' },
  ];
  const THEMES = {
    meadow: { g1: '#58b84a', g2: '#4aa53e', edge: '#3c8c34', road: '#55596a', dec: 'tree' },
    beach: { g1: '#f1d58a', g2: '#e8c774', edge: '#d9b25c', road: '#6a6470', dec: 'palm', water: true },
    snow: { g1: '#eef5fb', g2: '#dde9f4', edge: '#c6d6e6', road: '#5d6676', dec: 'pine' },
    candy: { g1: '#ffc7e3', g2: '#ffb3d8', edge: '#f394c4', road: '#6c5878', dec: 'candy' },
  };

  // ---------- המסלול ----------
  function buildTrack(def) {
    const P = def.pts, n = P.length, raw = [];
    for (let i = 0; i < n; i++) {
      const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      for (let k = 0; k < 40; k++) {
        const t = k / 40, t2 = t * t, t3 = t2 * t;
        raw.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
      }
    }
    // דגימה מחדש כל 4 פיקסלים
    const pts = [raw[0]];
    let acc = 0;
    for (let i = 1; i <= raw.length; i++) {
      const a = raw[i - 1], b = raw[i % raw.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let t = 0;
      while (acc + d * (1 - t) >= 4) {
        const need = 4 - acc; t += need / d; acc = 0;
        if (t > 1) break;
        pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
      acc += d * (1 - t);
    }
    if (Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]) < 2) pts.pop();
    // הזינוק בנקודה הקרובה ל-start
    let si = 0, sd = 1e9;
    pts.forEach((p, i) => { const d = Math.hypot(p[0] - def.start[0], p[1] - def.start[1]); if (d < sd) { sd = d; si = i; } });
    const S = pts.slice(si).concat(pts.slice(0, si)), N = S.length;
    const ang = S.map((p, i) => { const q = S[(i + 1) % N], o = S[(i - 1 + N) % N]; return Math.atan2(q[1] - o[1], q[0] - o[0]); });
    const curv = ang.map((a, i) => { let d = ang[(i + 2) % N] - ang[(i - 2 + N) % N]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d / 16; });
    const T = { pts: S, ang, curv, N, L: N * 4, w: def.w, laps: def.laps || LAPS, theme: THEMES[def.theme], themeId: def.theme };
    T.pads = def.pads.map(([f, off]) => { const i = Math.floor(f * N) % N; return { i, x: S[i][0] - Math.sin(ang[i]) * off, y: S[i][1] + Math.cos(ang[i]) * off, a: ang[i] }; });
    return T;
  }
  const trackCache = {};
  const getTrack = n => trackCache[n] || (trackCache[n] = buildTrack(TRACKS[n]));

  // המקום של נקודה על המסלול: אינדקס קרוב, היסט לצד (חיובי = ימינה מכיוון הנסיעה)
  function locate(T, x, y, hint) {
    let best = hint, bd = 1e18;
    const scan = (a, b) => { for (let k = a; k <= b; k++) { const i = ((k % T.N) + T.N) % T.N, p = T.pts[i], d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; best = i; } } };
    if (hint == null) scan(0, T.N - 1); else { scan(hint - 25, hint + 25); if (bd > (T.w * 1.6) ** 2) { const keep = best, kd = bd; scan(hint - 120, hint + 120); if (bd > kd * 0.5) { best = keep; bd = kd; } } }
    const p = T.pts[best], a = T.ang[best];
    const lat = -(x - p[0]) * Math.sin(a) + (y - p[1]) * Math.cos(a);
    return { i: best, lat, d: Math.sqrt(bd) };
  }

  // ---------- קארט ----------
  function newKart(g, idx, look, slot, T) {
    const back = 10 + slot * 9, i = (T.N - back) % T.N, a = T.ang[i], side = slot % 2 ? 1 : -1;
    const x = T.pts[i][0] - Math.sin(a) * side * 20, y = T.pts[i][1] + Math.cos(a) * side * 20;
    return { idx, look, x, y, px: x, py: y, a, pa: a, vx: 0, vy: 0, vF: 0, ti: i, prog: -back * 4, lap: 0, boost: 0, grass: false,
      finished: false, place: 0, time: 0, human: false, brain: null, steerVis: 0, trail: null, bestLap: null, lapStart: 0, bump: 0 };
  }

  function drive(g, k, c) {
    const S = g.s, T = S.T;
    const ca = Math.cos(k.a), sa = Math.sin(k.a);
    let vF = k.vx * ca + k.vy * sa, vS = -k.vx * sa + k.vy * ca;
    const loc = locate(T, k.x, k.y, k.ti);
    const dp = ((loc.i - k.ti + T.N * 1.5) % T.N) - T.N / 2;
    k.ti = loc.i; k.prog += dp * 4;
    k.grass = Math.abs(loc.lat) > T.w / 2 + 3;
    let maxF = MAXV * (k.boost > 0 ? BOOST_MUL : 1) * (k.grass ? GRASS_MAX : 1);
    if (c.up) vF += ACC * (vF < 0 ? 2 : 1);
    else if (c.down) vF -= vF > 0 ? BRAKE : 0.05;
    else vF *= DRAG;
    if (vF > maxF) vF = Math.max(maxF, vF * (k.grass ? 0.94 : 0.97));
    if (vF < REV) vF = REV;
    if (k.boost > 0) { k.boost--; vF = Math.max(vF, Math.min(maxF, vF + 0.25)); }
    const steer = (c.r ? 1 : 0) - (c.l ? 1 : 0);
    k.steerVis += (steer - k.steerVis) * 0.3;
    k.a += steer * TURN * Math.min(1, Math.abs(vF) / 2.2) * Math.sign(vF || 1) * (k.grass ? 0.85 : 1);
    vS *= GRIP;
    const na = Math.cos(k.a), nb = Math.sin(k.a);
    k.vx = na * vF - nb * vS; k.vy = nb * vF + na * vS; k.vF = vF;
    k.x += k.vx; k.y += k.vy;
    if (k.x < KR) { k.x = KR; k.vx = Math.abs(k.vx) * 0.3; } if (k.x > W - KR) { k.x = W - KR; k.vx = -Math.abs(k.vx) * 0.3; }
    if (k.y < KR) { k.y = KR; k.vy = Math.abs(k.vy) * 0.3; } if (k.y > H - KR) { k.y = H - KR; k.vy = -Math.abs(k.vy) * 0.3; }
    // משטחי האצה
    for (const p of T.pads) if (Math.hypot(k.x - p.x, k.y - p.y) < 24 && k.boost < BOOST_T - 10) {
      k.boost = BOOST_T;
      if (k.human && !g.demo) { g.sfx('power', { p: 1.2 }); g.float(k.x, k.y - 22, g.t('boost'), { color: '#ffe066', size: 18 }); }
    }
    if (!g.demo && (k.grass && Math.abs(vF) > 1.2 && S.frame % 4 === k.idx % 4)) g.burst(k.x - na * 10, k.y - nb * 10, { n: 2, color: T.theme.edge, speed: 1, life: 14, size: 3 });
    if (!g.demo && Math.abs(vS) > 1.2 && S.frame % 2 === 0) S.skids.push({ x: k.x - na * 8, y: k.y - nb * 8, t: 80 });
    // הקפות
    const lap = Math.floor(k.prog / T.L);
    if (lap > k.lap && !k.finished) {
      k.lap = lap;
      const lt = S.time - k.lapStart; k.lapStart = S.time;
      if (lap >= T.laps) finishKart(g, k);
      else if (k.human && !g.demo) { g.sfx('coin'); g.msg(g.t('lapN', { n: lap + 1, m: T.laps }), 900); }
    }
  }

  function collide(g) {
    const K = g.s.karts;
    for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
      const a = K[i], b = K[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = KR * 2;
      if (d >= min || d < 0.01) continue;
      const nx = dx / d, ny = dy / d, push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rv < 0) { const imp = -rv * 0.8 / 2; a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny; if (-rv > 1.2 && (a.human || b.human) && !g.demo) g.sfx('bounce', { p: 0.7 }); }
    }
  }

  function finishKart(g, k) {
    const S = g.s;
    k.finished = true; k.place = ++S.finishedN; k.time = S.time;
    if (g.demo) return;
    if (k.human) { g.sfx(k.place === 1 ? 'win' : 'score'); g.burst(k.x, k.y, { n: 30, color: ['#ffd24d', '#ffffff', k.look.body], speed: 4, life: 36 }); }
    const humans = S.karts.filter(x => x.human);
    if (g.mode === '2p') {
      if (k.human && S.phase === 'race') { S.phase = 'end'; S.endT = 110; S.winner = k; }
    } else if (k.human || S.finishedN >= S.karts.length - 1) {
      // השחקן סיים, או שכל המחשבים סיימו לפניו (אז הוא אחרון)
      if (!humans[0].finished) { humans[0].finished = true; humans[0].place = S.karts.length; }
      if (S.phase === 'race') { S.phase = 'end'; S.endT = 110; }
    }
  }

  function endRace(g) {
    const S = g.s;
    S.phase = 'over';
    const fmtT = t => (t / 60).toFixed(1);
    if (g.mode === '2p') {
      const w = S.winner;
      S.tally[w.idx]++;
      g.end({ winner: g.t(w.idx === 0 ? 'p1' : 'p2'), score: fmtT(w.time), scoreLabel: g.t('timeLbl'), text: g.t('tally', { a: S.tally[0], b: S.tally[1] }), delay: 600 });
      return;
    }
    const me = S.karts[0], place = me.place;
    S.simPlace = place;
    const st = S.stats;
    st[g.diff] = st[g.diff] || {};
    const key = 't' + g.level;
    if (place === 1) { st[g.diff][key] = Math.min(st[g.diff][key] || 1e9, me.time); g.save('stats', st); }
    const text = g.t('placeIs', { n: place, m: S.karts.length }) + (place === 1 ? ' · ' + g.t('timeLbl') + ' ' + fmtT(me.time) : '');
    if (place < S.karts.length) g.completeLevel(4 - place, { title: place === 1 ? g.t('first') : g.t('placeIs', { n: place, m: S.karts.length }), text, delay: 600 });
    else g.end({ result: 'lose', text, delay: 600 });
  }

  // ---------- המחשב נוהג כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = נהג רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS).
  // הוא רואה את הקארט של עצמו כמו שהיה לפני רגע (Trail / sees) — מתחיל לא מפצה על זה ולכן מתנדנד,
  // לוחץ על מקשים כמו אדם (8 כיוונים: גז + היגוי, תיקון כעשר פעמים בשנייה — steer), מסתכל קדימה למסלול
  // ומאט לפני פנייה חדה (מתחיל טועה בהערכה ונכנס מהר מדי), ולפעמים מתבלבל לרגע (נפילת קשב — lapse).
  // התנגשות בקארט אחר היא הפתעה שעונים עליה רק אחרי זמן תגובה (answerAt).
  // כוונון לפי רמה (נמדד מול "אדם רגיל" 0.6 ב-tools/b2c/kart-run.js, 320 מרוצים לרמה): קצב (כמה הוא דוחף לפניות),
  // טעות (היגוי וקו), וכמה הוא מחפש טורבו. כל הקארטים זהים — רק הנהג שונה. הקשה קצת פחות חד מגיימר אמיתי,
  // אחרת ילד שמתחיל אחרון כמעט לא עוקף אותו.
  const TUNE = [{ pace: 1, err: 1, pad: 1 }, { pace: 1, err: 1, pad: 1 }, { pace: 0.82, err: 2.4, pad: 0.5 }];
  function newBrain(skill, tune) {
    const HB = window.HumanBot;
    if (!HB) return null;
    const H = new HB.Human(skill), s = H.skill, by = (a, b) => a + (b - a) * s;
    tune = tune || { pace: 1, err: 1, pad: 1 };
    return {
      H, s, tune,
      look: by(44, 58),             // כמה רחוק קדימה הוא מסתכל (פיקסלים, פלוס לפי המהירות)
      comp: by(0.3, 0.8),           // כמה הוא מפצה על כך שהוא רואה את עצמו באיחור
      corner: by(0.7, 0.86) * tune.pace,   // כמה מהר הוא מעז להיכנס לפנייה
      dead: by(0.11, 0.06) * tune.err,      // שטח מת בהיגוי (רדיאנים) — מתחיל מתקן מאוחר
      line: by(0.2, 0.45),            // כמה הוא חותך לפניות (קו מירוץ)
      lineErr: by(10, 5) * tune.err,
      padLove: by(0.3, 0.8) * (tune.pad || 1),   // כמה הוא מחפש משטחי האצה
      trail: new HB.Trail(), off: 0, offAt: 0, lapseUntil: -1, held: null, bumpSeen: 0, pend: null,
    };
  }

  function brainCtrl(g, k, A) {
    const S = g.s, T = S.T, H = A.H, now = S.frame / 60;
    A.trail.remember([k.x, k.y, k.a], now);
    if (S.phase !== 'race' && S.phase !== 'end') return { up: false, down: false, l: false, r: false };
    // התנגשות = הפתעה: עונים עליה אחרי זמן תגובה, ובינתיים ממשיכים כמו קודם
    if (k.bump > A.bumpSeen) { A.bumpSeen = k.bump; if (!A.pend) A.pend = H.answerAt(k.bump, false); }
    let decide = now >= H.nextKeys;
    if (A.pend && now >= A.pend) { A.pend = null; decide = true; }
    if (A.pend || now < A.lapseUntil) decide = false;
    // נפילת קשב: לפעמים ממשיך עם אותם מקשים קצת יותר מדי
    if (decide && H.uniform() < H.lapse * 0.08) { A.lapseUntil = now + 0.2 + 0.45 * H.uniform(); decide = false; }
    if (!decide && A.held) return A.held;
    // איפה הוא רואה את עצמו (באיחור), ובכמה הוא מפצה
    const seen = H.sees(A.trail, now), mv = H.seesMoving(A.trail, now, 1e9);
    const lead = H.seeDelay * A.comp;
    const sx = seen[0] + mv[0] * lead, sy = seen[1] + mv[1] * lead, sa = seen[2] + mv[2] * lead;
    const sp = Math.hypot(mv[0], mv[1]) / 60;
    const loc = locate(T, sx, sy, k.ti);
    // קו מירוץ: לצד הפנימי של הפנייה הבאה, עם טעות של אדם שמשתנה לאט
    if (now > A.offAt) { A.off = H.gauss() * A.lineErr; A.offAt = now + 0.8 + H.uniform() * 1.2; }
    const ahead = Math.round((A.look + sp * 14) / 4);
    const ti = (loc.i + ahead) % T.N;
    let cAhead = 0;
    for (let j = 0; j < 30; j++) cAhead += T.curv[(loc.i + ahead + j) % T.N];
    let off = Math.max(-1, Math.min(1, cAhead * 1.6)) * A.line * (T.w / 2 - 14) + A.off;
    // משטח האצה קרוב בדרך? מכוונים אליו
    for (const p of T.pads) {
      const dpi = (p.i - loc.i + T.N) % T.N;
      if (dpi > 6 && dpi < 45 && H.uniform() < A.padLove) { const pl = -(p.x - T.pts[p.i][0]) * Math.sin(T.ang[p.i]) + (p.y - T.pts[p.i][1]) * Math.cos(T.ang[p.i]); off = pl; }
    }
    off = Math.max(-T.w / 2 + 10, Math.min(T.w / 2 - 10, off));
    const tp = T.pts[ti], ta = T.ang[ti];
    const tx = tp[0] - Math.sin(ta) * off, ty = tp[1] + Math.cos(ta) * off;
    let diff = Math.atan2(ty - sy, tx - sx) - sa;
    while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI;
    // כמה חדה הפנייה בהמשך — ומהירות בטוחה בשבילה
    let sharp = 0;
    for (let j = 3; j < 22 + sp * 6; j++) sharp = Math.max(sharp, Math.abs(T.curv[(loc.i + j) % T.N]));
    const safe = Math.min(MAXV * 1.6, (0.062 / Math.max(0.004, sharp)) * A.corner);
    let gas = -1;
    if (sp > safe * 1.25 && k.vF > 1.5) gas = 1; else if (sp > safe) gas = 0;
    if (Math.abs(diff) > 2.2 && sp < 1) gas = 1;   // נתקע הפוך: רוורס
    const steerX = Math.abs(diff) < A.dead ? 0 : Math.max(-1, Math.min(1, diff * 2.4)) * (gas === 1 && k.vF < 0 ? -1 : 1);
    const e = H.steer([steerX, gas], now, true);
    const c = { up: e.y < -0.3, down: e.y > 0.3, l: e.x < -0.3, r: e.x > 0.3 };
    A.held = c;
    return c;
  }

  // ---------- צעד ----------
  const KEYS = {
    p1: { up: ['ArrowUp', 'KeyW', 'TG'], down: ['ArrowDown', 'KeyS', 'TB'], l: ['ArrowLeft', 'KeyA', 'TL'], r: ['ArrowRight', 'KeyD', 'TR'] },
    a: { up: ['KeyW'], down: ['KeyS'], l: ['KeyA'], r: ['KeyD'] },
    b: { up: ['ArrowUp'], down: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'] },
  };
  function readKeys(g, m) { const any = a => a.some(c => g.key(c)); return { up: any(m.up), down: any(m.down), l: any(m.l), r: any(m.r) }; }

  function tick(g) {
    const S = g.s;
    S.frame++;
    for (const k of S.karts) { k.px = k.x; k.py = k.y; k.pa = k.a; }
    if (S.phase === 'count') {
      S.countT--;
      const sec = Math.ceil(S.countT / 60);
      if (sec !== S.lastSec && !g.demo) { S.lastSec = sec; if (sec > 0) g.tone({ f: 440, dur: 0.15, type: 'square', vol: 0.14 }); }
      if (S.countT <= 0) { S.phase = 'race'; S.goT = 50; if (!g.demo) g.tone({ f: 880, dur: 0.35, type: 'square', vol: 0.16 }); }
      for (const k of S.karts) if (k.brain) brainCtrl(g, k, k.brain);
      if (S.botA) brainCtrl(g, S.karts[0], S.botA);
      S.botOn = false;
      return;
    }
    if (S.phase === 'race' || S.phase === 'end') S.time++;
    const NOC = { up: false, down: false, l: false, r: false };
    for (const k of S.karts) {
      let c = NOC;
      if (k.finished) c = { up: false, down: k.vF > 1, l: false, r: false };
      else if (k.human) {
        c = readKeys(g, g.mode === '2p' ? (k.idx === 0 ? KEYS.a : KEYS.b) : KEYS.p1);
        if (k.idx === 0 && S.botOn && S.botA) { const b = brainCtrl(g, k, S.botA); c = { up: c.up || b.up, down: c.down || b.down, l: c.l || b.l, r: c.r || b.r }; }
      } else if (k.brain) c = brainCtrl(g, k, k.brain);
      else if (k.simple) c = simpleCtrl(S, k);
      if (S.phase === 'over') c = NOC;
      drive(g, k, c);
    }
    S.botOn = false;
    const before = S.karts.map(k => k.vx + k.vy);
    collide(g);
    S.karts.forEach((k, i) => { if (Math.abs(k.vx + k.vy - before[i]) > 0.6) k.bump = S.frame / 60; });
    for (let i = S.skids.length - 1; i >= 0; i--) if (--S.skids[i].t <= 0) S.skids.splice(i, 1);
    if (S.skids.length > 400) S.skids.splice(0, S.skids.length - 400);
    // דירוג
    const order = S.karts.slice().sort((a, b) => (a.finished && b.finished ? a.place - b.place : a.finished ? -1 : b.finished ? 1 : b.prog - a.prog));
    order.forEach((k, i) => { k.rank = i + 1; });
    if (S.goT > 0) S.goT--;
    if (S.phase === 'end' && --S.endT <= 0) { if (g.demo) restartDemo(g); else endRace(g); }
    if (g.demo && S.karts.every(k => k.finished)) restartDemo(g);
    if (g.demo && S.frame > 60 * 120) restartDemo(g);
  }
  function simpleCtrl(S, k) {
    const T = S.T, ti = (k.ti + 14) % T.N, p = T.pts[ti];
    let d = Math.atan2(p[1] - k.y, p[0] - k.x) - k.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    return { up: true, down: false, l: d < -0.1, r: d > 0.1 };
  }
  function restartDemo(g) { g.s.demoTrack = (g.s.demoTrack + 1) % TRACKS.length; setup(g, g.s.demoTrack); }

  function setup(g, trackIdx) {
    const HB = window.HumanBot;
    const T = getTrack(trackIdx);
    const prev = g.s || {};
    const S = g.s = {
      tally: prev.tally || [0, 0], demoTrack: trackIdx, T, trackIdx, frame: 0, time: 0, phase: 'count', countT: g.demo ? 60 : 200, lastSec: 0, goT: 0,
      karts: [], finishedN: 0, skids: [], botOn: false, botA: null, stats: g.load('stats', {}),
    };
    const sk = HB ? HB.Human.SKILLS : [0.2, 0.55, 0.9];
    let looks;
    if (g.demo) looks = [KARTS[2], KARTS[3], KARTS[4], KARTS[1]];
    else if (g.mode === '2p') looks = [KARTS[0], KARTS[1], KARTS[2], KARTS[3]];
    else looks = [KARTS[0], KARTS[2], KARTS[3], KARTS[4]];
    // שורת הזינוק: השחקן מתחיל אחרון (מקום 4), כמו במרוצי קארטינג לילדים
    const slots = g.demo ? [0, 1, 2, 3] : g.mode === '2p' ? [2, 3, 0, 1] : [3, 0, 1, 2];
    looks.forEach((lk, i) => {
      const k = newKart(g, i, lk, slots[i], T);
      const human = !g.demo && (i === 0 || (g.mode === '2p' && i === 1));
      k.human = human; k.rank = slots[i] + 1;
      if (!human) {
        if (g.demo) k.brain = newBrain(DEMO_SKILL - 0.1 + i * 0.07);
        else k.brain = newBrain(sk[g.diff] ?? 0.55, TUNE[g.diff]);
        if (!k.brain) k.simple = true;
      }
      S.karts.push(k);
    });
  }

  // ---------- ציור ----------
  const layers = {};
  function trackLayer(ctx, T, ti) {
    const k = (ctx.getTransform ? ctx.getTransform().a : 1) || 1, key = 't' + ti;
    let L = layers[key];
    if (!L || L.k !== k) {
      const c = document.createElement('canvas');
      c.width = Math.round(W * k); c.height = Math.round(H * k);
      const x = c.getContext('2d'); x.scale(k, k); paintTrack(x, T, GK.U, ti);
      L = layers[key] = { c, k };
    }
    ctx.drawImage(L.c, 0, 0, W, H);
  }
  function roadPath(ctx, T) { ctx.beginPath(); T.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }

  function paintTrack(ctx, T, U, ti) {
    const th = T.theme, r = GK.U.seeded(7 + ti * 13);
    ctx.fillStyle = th.g1; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = th.g2;
    for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.ellipse(r() * W, r() * H, 20 + r() * 50, 10 + r() * 20, r() * 3, 0, Math.PI * 2); ctx.fill(); }
    if (th.water) { ctx.fillStyle = '#4fc3e8'; ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W - 22, H); ctx.bezierCurveTo(W - 40, 400, W - 14, 200, W - 30, 0); ctx.fill(); }
    // שוליים, אבני שפה (אדום-לבן), כביש, קו אמצע
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    roadPath(ctx, T); ctx.strokeStyle = th.edge; ctx.lineWidth = T.w + 30; ctx.stroke();
    roadPath(ctx, T); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = T.w + 12; ctx.stroke();
    ctx.setLineDash([14, 14]); roadPath(ctx, T); ctx.strokeStyle = '#ef3b4a'; ctx.lineWidth = T.w + 12; ctx.stroke(); ctx.setLineDash([]);
    roadPath(ctx, T); ctx.strokeStyle = th.road; ctx.lineWidth = T.w; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (let i = 0; i < T.N; i += 3) { const p = T.pts[i]; ctx.fillRect(p[0] + (r() - 0.5) * T.w * 0.8, p[1] + (r() - 0.5) * T.w * 0.8, 2, 2); }
    ctx.setLineDash([18, 22]); roadPath(ctx, T); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    // קו הזינוק: משבצות
    const p0 = T.pts[0], a0 = T.ang[0];
    ctx.save(); ctx.translate(p0[0], p0[1]); ctx.rotate(a0);
    for (let i = 0; i < 2; i++) for (let j = -T.w / 2; j < T.w / 2; j += 8) { ctx.fillStyle = ((j / 8 + i) & 1) ? '#ffffff' : '#1d1d2b'; ctx.fillRect(-8 + i * 8, j, 8, 8); }
    ctx.restore();
    // קישוטים: רחוק מהכביש
    const far = (x, y, m) => locate(T, x, y, null).d > T.w / 2 + m;
    let placed = 0;
    for (let t = 0; t < 400 && placed < 26; t++) {
      const x = 20 + r() * (W - 40), y = 70 + r() * (H - 90);
      if (!far(x, y, 34)) continue;
      placed++;
      decor(ctx, U, th.dec, x, y, 0.8 + r() * 0.5, r);
    }
    // צופים ליד קו הזינוק
    const nx = -Math.sin(a0), ny = Math.cos(a0);
    for (const s of [-1, 1]) {
      const bx = p0[0] + nx * s * (T.w / 2 + 34), by = p0[1] + ny * s * (T.w / 2 + 34);
      if (bx < 30 || bx > W - 30 || by < 30 || by > H - 30) continue;
      ctx.fillStyle = '#8a5a2b'; U.rr(ctx, bx - 40, by - 9, 80, 18, 5); ctx.fill();
      for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#ff5d8f', '#2f80ff', '#ffd24d', '#3fc46a', '#ff9f3a', '#a35cff'][i]; U.circle(ctx, bx - 32 + i * 13, by, 5); ctx.fill(); }
    }
  }
  function decor(ctx, U, kind, x, y, s, r) {
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(x + 4, y + 6, 14 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    if (kind === 'tree') { ctx.fillStyle = '#2e8b3a'; U.circle(ctx, x, y, 15 * s); ctx.fill(); ctx.fillStyle = '#3fae4c'; U.circle(ctx, x - 4 * s, y - 4 * s, 9 * s); ctx.fill(); if (r() < 0.4) { ctx.fillStyle = '#ff5d5d'; U.circle(ctx, x + 5 * s, y + 3 * s, 2.5 * s); ctx.fill(); } }
    else if (kind === 'palm') { ctx.strokeStyle = '#2f9e4f'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 16 * s, y + Math.sin(a) * 16 * s); ctx.stroke(); } ctx.fillStyle = '#7a4a1b'; U.circle(ctx, x, y, 4 * s); ctx.fill(); }
    else if (kind === 'pine') { ctx.fillStyle = '#2b6e4f'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? 7 * s : 15 * s; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); ctx.fillStyle = '#ffffff'; U.circle(ctx, x - 3 * s, y - 3 * s, 5 * s); ctx.fill(); }
    else { const c = ['#ff5d8f', '#7dd3ff', '#ffe066', '#9bff8a'][Math.floor(r() * 4)]; ctx.fillStyle = c; U.circle(ctx, x, y, 11 * s); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(x, y, 6 * s, 0, Math.PI * 1.5); ctx.stroke(); }
  }

  function drawPads(ctx, U, T, t) {
    for (const p of T.pads) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.fillStyle = 'rgba(40,30,0,.55)'; U.rr(ctx, -20, -14, 40, 28, 6); ctx.fill();
      for (let i = 0; i < 3; i++) {
        const ph = ((t / 10 + i) % 3) / 3;
        ctx.fillStyle = `rgba(255,${200 + ph * 55},60,${0.5 + ph * 0.5})`;
        ctx.beginPath(); ctx.moveTo(-14 + i * 10, -9); ctx.lineTo(-6 + i * 10, 0); ctx.lineTo(-14 + i * 10, 9); ctx.lineTo(-10 + i * 10, 9); ctx.lineTo(-2 + i * 10, 0); ctx.lineTo(-10 + i * 10, -9); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawKart(ctx, U, k, x, y, a, me) {
    const L = k.look;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; U.rr(ctx, -13, -9, 28, 20, 6); ctx.fill();
    // גלגלים
    ctx.fillStyle = '#1d1d2b';
    const st = (k.steerVis || 0) * 0.4;
    for (const [wx, wy, turn] of [[-9, -10, 0], [-9, 10, 0], [9, -10, 1], [9, 10, 1]]) { ctx.save(); ctx.translate(wx, wy); if (turn) ctx.rotate(st); U.rr(ctx, -4.5, -3, 9, 6, 2); ctx.fill(); ctx.restore(); }
    // גוף
    ctx.fillStyle = L.body; U.rr(ctx, -13, -8, 26, 16, 6); ctx.fill();
    ctx.fillStyle = L.dark; U.rr(ctx, 8, -7, 6, 14, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; U.rr(ctx, -10, -6, 12, 3, 1.5); ctx.fill();
    // נהג: קסדה מלמעלה
    ctx.fillStyle = L.helmet; U.circle(ctx, -2, 0, 6); ctx.fill();
    ctx.fillStyle = L.body; ctx.fillRect(-2, -6, 2, 12);
    ctx.fillStyle = 'rgba(30,40,60,.8)'; ctx.beginPath(); ctx.arc(-2, 0, 6, -0.9, 0.9); ctx.lineTo(-2, 0); ctx.fill();
    if (k.boost > 0) { ctx.fillStyle = `rgba(255,${150 + Math.random() * 100},40,.9)`; ctx.beginPath(); ctx.moveTo(-13, -4); ctx.lineTo(-22 - Math.random() * 8, 0); ctx.lineTo(-13, 4); ctx.fill(); }
    ctx.restore();
    if (me) {
      ctx.fillStyle = L.body; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x - 6, y - 27); ctx.lineTo(x + 6, y - 27); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  const ord = (g, n) => g.t('pos' + n);

  function drawScene(g, ctx, alpha) {
    const S = g.s, T = S.T, U = g, lp = (a, b) => a + (b - a) * alpha;
    trackLayer(ctx, T, S.trackIdx);
    for (const s of S.skids) { ctx.fillStyle = `rgba(30,30,40,${s.t / 80 * 0.25})`; ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3); }
    drawPads(ctx, U, T, S.frame);
    const sorted = S.karts.slice().sort((a, b) => (a.human ? 1 : 0) - (b.human ? 1 : 0));
    for (const k of sorted) {
      let da = k.a - k.pa; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      drawKart(ctx, U, k, lp(k.px, k.x), lp(k.py, k.y), k.pa + da * alpha, k.human && !g.demo);
    }
    // לוח: הקפה, מקום, זמן
    if (!g.demo) {
      const hum = S.karts.filter(k => k.human);
      hum.forEach((k, j) => {
        const x0 = j === 0 ? 10 : W - 190;
        U.rr(ctx, x0, 8, 180, 54, 12); ctx.fillStyle = 'rgba(20,20,40,.78)'; ctx.fill();
        ctx.fillStyle = k.look.body; U.circle(ctx, x0 + 18, 35, 9); ctx.fill();
        g.text(ctx, ord(g, k.finished ? k.place : k.rank), x0 + 62, 30, { size: 24, color: '#ffffff', weight: 900 });
        g.text(ctx, g.t('lap') + ' ' + Math.min(T.laps, Math.max(1, k.lap + 1)) + '/' + T.laps, x0 + 135, 24, { size: 14, color: '#ffe066', weight: 800 });
        g.text(ctx, ((k.finished ? k.time : S.time) / 60).toFixed(1), x0 + 135, 46, { size: 14, color: 'rgba(255,255,255,.75)' });
      });
    }
    if (S.phase === 'count') {
      const sec = Math.ceil(S.countT / 60);
      // רמזור
      U.rr(ctx, W / 2 - 66, H / 2 - 30, 132, 50, 16); ctx.fillStyle = 'rgba(20,20,30,.85)'; ctx.fill();
      for (let i = 0; i < 3; i++) { U.circle(ctx, W / 2 - 40 + i * 40, H / 2 - 5, 15); ctx.fillStyle = 3 - i <= sec ? (i < 2 ? '#ff4f4f' : '#ffb02e') : '#3a3a4a'; ctx.fill(); }
      if (!g.demo) g.text(ctx, g.t('trackName' + S.trackIdx), W / 2, H / 2 + 50, { size: 24, color: '#ffffff', stroke: 'rgba(0,0,0,.5)', strokeW: 6, weight: 900 });
    } else if (S.goT > 0) {
      U.rr(ctx, W / 2 - 66, H / 2 - 30, 132, 50, 16); ctx.fillStyle = `rgba(20,20,30,${0.85 * S.goT / 50})`; ctx.fill();
      for (let i = 0; i < 3; i++) { U.circle(ctx, W / 2 - 40 + i * 40, H / 2 - 5, 15); ctx.fillStyle = `rgba(80,230,110,${S.goT / 50})`; ctx.fill(); }
      g.text(ctx, g.t('go'), W / 2, H / 2 + 50, { size: 34, color: '#7dff8a', stroke: 'rgba(0,0,0,.5)', strokeW: 6, weight: 900, alpha: S.goT / 50 });
    }
  }

  const POS = { he: ['ראשון', 'שני', 'שלישי', 'רביעי'], en: ['1st', '2nd', '3rd', '4th'], ar: ['الأول', 'الثاني', 'الثالث', 'الرابع'], es: ['1.º', '2.º', '3.º', '4.º'], fr: ['1er', '2e', '3e', '4e'], pt: ['1º', '2º', '3º', '4º'], ru: ['1-й', '2-й', '3-й', '4-й'], de: ['1.', '2.', '3.', '4.'] };
  const TX = {
    he: { title: 'מרוץ קארטינג', help: ['↑ — גז, ↓ — בלם ורוורס, ← / → — היגוי (או W A S D)', '3 הקפות נגד 3 נהגי מחשב. הדשא מאט — הישארו על הכביש', 'עברו על החצים הצהובים לטורבו! האטו לפני פנייה חדה', 'מקום ראשון = 3 כוכבים, שני = 2, שלישי = 1', '2 שחקנים: שחקן 1 — W A S D, שחקן 2 — החצים'], helpTouch: ['▲ — גז, ▼ — בלם, ◀ ▶ — היגוי', '3 הקפות נגד 3 נהגי מחשב. הדשא מאט — הישארו על הכביש', 'עברו על החצים הצהובים לטורבו! מקום ראשון = 3 כוכבים'], boost: 'טורבו!', lap: 'הקפה', lapN: 'הקפה {n} מתוך {m}', timeLbl: 'זמן', placeIs: 'מקום {n} מתוך {m}', first: 'מקום ראשון! 🏆', tally: 'ניצחונות: שחקן 1 — {a} · שחקן 2 — {b}', trackName0: 'אחו השמש', trackName1: 'חוף השעועית', trackName2: 'פיתולי השלג', trackName3: 'קניון הממתקים' },
    en: { title: 'Kart Race', help: ['↑ — gas, ↓ — brake and reverse, ← / → — steer (or W A S D)', '3 laps vs 3 computer drivers. Grass slows you — stay on the road', 'Drive over the yellow arrows for a boost! Slow down before sharp turns', '1st place = 3 stars, 2nd = 2, 3rd = 1', '2 players: player 1 — W A S D, player 2 — arrows'], helpTouch: ['▲ — gas, ▼ — brake, ◀ ▶ — steer', '3 laps vs 3 computer drivers. Grass slows you — stay on the road', 'Drive over the yellow arrows for a boost! 1st place = 3 stars'], boost: 'Boost!', lap: 'Lap', lapN: 'Lap {n} of {m}', timeLbl: 'Time', placeIs: 'Place {n} of {m}', first: '1st place! 🏆', tally: 'Wins: player 1 — {a} · player 2 — {b}', trackName0: 'Sunny Meadow', trackName1: 'Bean Beach', trackName2: 'Snowy Twists', trackName3: 'Candy Canyon' },
    ar: { title: 'سباق الكارتينغ', help: ['↑ — الوقود، ↓ — الفرامل والرجوع، ← / → — التوجيه (أو W A S D)', '3 لفات ضد 3 سائقين من الكمبيوتر. العشب يبطئك — ابقَ على الطريق', 'مُر فوق الأسهم الصفراء لتحصل على دفعة! خفف السرعة قبل المنعطفات الحادة', 'المركز الأول = 3 نجوم، الثاني = 2، الثالث = 1', 'لاعبان: اللاعب 1 — W A S D، اللاعب 2 — الأسهم'], helpTouch: ['▲ — الوقود، ▼ — الفرامل، ◀ ▶ — التوجيه', '3 لفات ضد 3 سائقين. العشب يبطئك — ابقَ على الطريق', 'مُر فوق الأسهم الصفراء لدفعة! المركز الأول = 3 نجوم'], boost: 'دفعة!', lap: 'لفة', lapN: 'اللفة {n} من {m}', timeLbl: 'الوقت', placeIs: 'المركز {n} من {m}', first: 'المركز الأول! 🏆', tally: 'الانتصارات: اللاعب 1 — {a} · اللاعب 2 — {b}', trackName0: 'مرج الشمس', trackName1: 'شاطئ الفاصولياء', trackName2: 'منعطفات الثلج', trackName3: 'وادي الحلوى' },
    es: { title: 'Carrera de Karts', help: ['↑ — acelerar, ↓ — frenar y marcha atrás, ← / → — girar (o W A S D)', '3 vueltas contra 3 pilotos del ordenador. La hierba frena — quédate en la pista', '¡Pasa por las flechas amarillas para un turbo! Frena antes de las curvas cerradas', '1.er puesto = 3 estrellas, 2.º = 2, 3.º = 1', '2 jugadores: jugador 1 — W A S D, jugador 2 — flechas'], helpTouch: ['▲ — acelerar, ▼ — frenar, ◀ ▶ — girar', '3 vueltas contra 3 pilotos. La hierba frena — quédate en la pista', '¡Flechas amarillas = turbo! 1.er puesto = 3 estrellas'], boost: '¡Turbo!', lap: 'Vuelta', lapN: 'Vuelta {n} de {m}', timeLbl: 'Tiempo', placeIs: 'Puesto {n} de {m}', first: '¡Primer puesto! 🏆', tally: 'Victorias: jugador 1 — {a} · jugador 2 — {b}', trackName0: 'Prado Soleado', trackName1: 'Playa Judía', trackName2: 'Curvas Nevadas', trackName3: 'Cañón de Caramelo' },
    fr: { title: 'Course de Karts', help: ['↑ — accélérer, ↓ — freiner et reculer, ← / → — tourner (ou W A S D)', '3 tours contre 3 pilotes de l’ordi. L’herbe ralentit — reste sur la piste', 'Roule sur les flèches jaunes pour un turbo ! Ralentis avant les virages serrés', '1re place = 3 étoiles, 2e = 2, 3e = 1', '2 joueurs : joueur 1 — W A S D, joueur 2 — flèches'], helpTouch: ['▲ — accélérer, ▼ — freiner, ◀ ▶ — tourner', '3 tours contre 3 pilotes. L’herbe ralentit — reste sur la piste', 'Flèches jaunes = turbo ! 1re place = 3 étoiles'], boost: 'Turbo !', lap: 'Tour', lapN: 'Tour {n} sur {m}', timeLbl: 'Temps', placeIs: 'Place {n} sur {m}', first: '1re place ! 🏆', tally: 'Victoires : joueur 1 — {a} · joueur 2 — {b}', trackName0: 'Prairie Soleil', trackName1: 'Plage Haricot', trackName2: 'Lacets Enneigés', trackName3: 'Canyon Bonbon' },
    pt: { title: 'Corrida de Kart', help: ['↑ — acelerar, ↓ — frear e ré, ← / → — virar (ou W A S D)', '3 voltas contra 3 pilotos do computador. A grama atrasa — fique na pista', 'Passe pelas setas amarelas para um turbo! Freie antes das curvas fechadas', '1º lugar = 3 estrelas, 2º = 2, 3º = 1', '2 jogadores: jogador 1 — W A S D, jogador 2 — setas'], helpTouch: ['▲ — acelerar, ▼ — frear, ◀ ▶ — virar', '3 voltas contra 3 pilotos. A grama atrasa — fique na pista', 'Setas amarelas = turbo! 1º lugar = 3 estrelas'], boost: 'Turbo!', lap: 'Volta', lapN: 'Volta {n} de {m}', timeLbl: 'Tempo', placeIs: '{n}º lugar de {m}', first: '1º lugar! 🏆', tally: 'Vitórias: jogador 1 — {a} · jogador 2 — {b}', trackName0: 'Prado Ensolarado', trackName1: 'Praia do Feijão', trackName2: 'Curvas de Neve', trackName3: 'Cânion de Doces' },
    ru: { title: 'Картинг', help: ['↑ — газ, ↓ — тормоз и задний ход, ← / → — руль (или W A S D)', '3 круга против 3 гонщиков-компьютеров. Трава тормозит — держись дороги', 'Проезжай по жёлтым стрелкам — турбо! Тормози перед крутыми поворотами', '1-е место = 3 звезды, 2-е = 2, 3-е = 1', '2 игрока: игрок 1 — W A S D, игрок 2 — стрелки'], helpTouch: ['▲ — газ, ▼ — тормоз, ◀ ▶ — руль', '3 круга против 3 гонщиков. Трава тормозит — держись дороги', 'Жёлтые стрелки = турбо! 1-е место = 3 звезды'], boost: 'Турбо!', lap: 'Круг', lapN: 'Круг {n} из {m}', timeLbl: 'Время', placeIs: 'Место {n} из {m}', first: '1-е место! 🏆', tally: 'Победы: игрок 1 — {a} · игрок 2 — {b}', trackName0: 'Солнечный луг', trackName1: 'Пляж-фасолина', trackName2: 'Снежные петли', trackName3: 'Конфетный каньон' },
    de: { title: 'Kartrennen', help: ['↑ — Gas, ↓ — Bremse und Rückwärts, ← / → — lenken (oder W A S D)', '3 Runden gegen 3 Computerfahrer. Gras bremst — bleib auf der Straße', 'Fahr über die gelben Pfeile für Turbo! Vor engen Kurven bremsen', '1. Platz = 3 Sterne, 2. = 2, 3. = 1', '2 Spieler: Spieler 1 — W A S D, Spieler 2 — Pfeile'], helpTouch: ['▲ — Gas, ▼ — Bremse, ◀ ▶ — lenken', '3 Runden gegen 3 Computerfahrer. Gras bremst — bleib auf der Straße', 'Gelbe Pfeile = Turbo! 1. Platz = 3 Sterne'], boost: 'Turbo!', lap: 'Runde', lapN: 'Runde {n} von {m}', timeLbl: 'Zeit', placeIs: 'Platz {n} von {m}', first: '1. Platz! 🏆', tally: 'Siege: Spieler 1 — {a} · Spieler 2 — {b}', trackName0: 'Sonnenwiese', trackName1: 'Bohnenstrand', trackName2: 'Schneekurven', trackName3: 'Bonbon-Schlucht' },
  };
  for (const l in TX) POS[l].forEach((s, i) => { TX[l]['pos' + (i + 1)] = s; });

  GK.register('kart-race', {
    w: W, h: H, bg: '#3c8c34', accent: '#ffe066',
    modes: ['cpu', '2p'],
    diffs: true, diffModes: ['cpu'], diffDefault: 0,
    levels: TRACKS.length, levelsOpen: true,
    noBest: true,
    touch: [['TL', '◀'], ['TR', '▶'], null, ['TB', '▼'], ['TG', '▲']],
    text: TX,

    init(g) { setup(g, g.demo ? Math.floor(Math.random() * TRACKS.length) : Math.max(0, Math.min(TRACKS.length - 1, (g.level || 1) - 1))); },
    step(g) {
      const S = g.s;
      if (S.phase !== 'over') tick(g);
      g.hud([[g.t('level'), S.trackIdx + 1, '#ffe066']].concat(g.mode === '2p' ? [[g.t('p1'), '🏆 ' + S.tally[0], '#7fb0ff'], [g.t('p2'), '🏆 ' + S.tally[1], '#ff8fa3']] : [[g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]));
    },
    idle(g) { if (g.demo && g.s && g.s.karts) tick(g); },

    // בוט לבדיקות: "נהג רגיל" (HumanBot ברמה 0.6) נוהג בקארט שלך דרך אותם מקשים כמו אדם
    // (g.botDiff — רק לסימולציות האיזון: מושיב בקארט שלך את המחשב של רמה אחרת)
    bot(g) {
      const S = g.s, HB = window.HumanBot;
      if (!S || !S.karts || !HB) return;
      if (!S.botA) { S.botA = g.botDiff != null ? newBrain(HB.Human.SKILLS[g.botDiff], TUNE[g.botDiff]) : newBrain(TEST_SKILL); }
      S.botOn = true;
    },

    draw(g, ctx, alpha) { if (g.s && g.s.karts) drawScene(g, ctx, alpha); },

    cover(ctx, w, h, k) {
      const T = getTrack(0), sc = w / W;
      ctx.save(); ctx.translate(0, (h - H * sc) / 2); ctx.scale(sc, sc);
      paintTrack(ctx, T, k, 0);
      drawPads(ctx, k, T, 7);
      const at = (i, lat) => { const p = T.pts[i % T.N], a = T.ang[i % T.N]; return [p[0] - Math.sin(a) * lat, p[1] + Math.cos(a) * lat, a]; };
      const ks = [[KARTS[2], 20, -16], [KARTS[3], 30, 14], [KARTS[4], 8, 10], [KARTS[0], 40, -6]];
      ks.forEach(([look, i, lat], n) => {
        const [x, y, a] = at(i + 4, lat);
        drawKart(ctx, k, { look, steerVis: 0, boost: n === 3 ? 10 : 0 }, x, y, a, false);
      });
      ctx.restore();
    },
  });
})();
