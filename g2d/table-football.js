// ============================================================
//  כדורגל שולחן — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מבט מלמעלה על שולחן פוסבול: כל המוטות של הקבוצה שלך זזים יחד למעלה ולמטה,
//  ולחיצה מסובבת אותם — כל שחקן שהכדור לידו בועט קדימה. המכה תלויה במקום שבו הכדור פוגש את הרגל
//  ובתנועת המוט באותו רגע. מי שמבקיע 5 שערים ראשון — מנצח. נגד המחשב או 2 שחקנים.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600, PX0 = 70, PX1 = 730, PY0 = 100, PY1 = 520, FR = 28, CY = (PY0 + PY1) / 2;
  const MOUTH = 62, BR = 9, MAN_R = 11, HIT_R = MAN_R + BR, KICK_LEN = 14, K0 = 2, K1 = 9, KICK_V = 12.5;
  const FRIC = 0.993, WALL_E = 0.82, MAXV = 15, ROD_V = 0.062;   // ROD_V — מהירות המוטות (חלק מהטווח בכל פריים)
  const GOALS = 5;
  const TEST_SKILL = 0.6, DEMO_SKILL = 0.5;
  const TEAMS = [
    { shirt: '#2f7cf6', dark: '#1a4fb0', skin: '#ffd2a8', hair: '#3b2a1e', num: '#ffffff' },
    { shirt: '#ff7a2f', dark: '#c4501a', skin: '#f1c08f', hair: '#1d1d2b', num: '#ffffff' },
  ];
  // 8 מוטות: [צד, כמה שחקנים, מרווח]. צד 0 (כחול) תוקף ימינה, צד 1 (כתום) שמאלה
  const ROD_DEF = [[0, 1, 0], [0, 2, 170], [1, 3, 125], [0, 3, 125], [1, 3, 125], [0, 3, 125], [1, 2, 170], [1, 1, 0]];
  const KEYS1P = { u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'], k: ['Space', 'KeyD', 'ArrowRight', 'Enter', 'KeyX'] };
  const KEYS2P = [{ u: ['KeyW'], d: ['KeyS'], k: ['KeyD', 'Space'] }, { u: ['ArrowUp'], d: ['ArrowDown'], k: ['ArrowLeft', 'Enter', 'NumpadEnter'] }];

  function makeRods() {
    return ROD_DEF.map(([side, n, sp], i) => {
      const x = PX0 + (PX1 - PX0) * (i + 0.5) / 8;
      const range = n === 1 ? 100 : (PY1 - PY0) / 2 - 16 - (n - 1) / 2 * sp;
      return { i, side, n, sp, x, range, dir: side === 0 ? 1 : -1 };
    });
  }
  const manY = (r, u, j) => CY + (j - (r.n - 1) / 2) * r.sp + u * r.range;

  // ---------- שליטה ----------
  function readKeys(g, map) {
    const any = a => a.some(c => g.key(c)), anyHit = a => a.some(c => g.hit(c));
    return { y: (any(map.d) ? 1 : 0) - (any(map.u) ? 1 : 0), kick: anyHit(map.k), keys: any(map.u) || any(map.d) };
  }

  function moveTeam(g, T, c) {
    const S = g.s;
    let want;
    if (c.ptrU != null) want = Math.max(-1, Math.min(1, (c.ptrU - T.u) / (ROD_V * 3)));
    else want = c.y;
    T.v += (want * ROD_V - T.v) * 0.55;
    const nu = Math.max(-1, Math.min(1, T.u + T.v));
    T.v = nu - T.u; T.u = nu;
    if (c.kick && T.kick < 0) { T.kick = 0; T.kicked = false; g.tone({ f: 200 + T.side * 30, f2: 120, dur: 0.06, type: 'triangle', vol: 0.1 }); }
    if (T.kick >= 0 && ++T.kick > KICK_LEN) T.kick = -1;
  }

  // ---------- כדור ----------
  function ballStep(g) {
    const S = g.s, b = S.ball;
    b.vx *= FRIC; b.vy *= FRIC;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAXV) { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
    const n = Math.max(1, Math.ceil(sp / 5));
    for (let k = 0; k < n && S.phase === 'play'; k++) {
      b.x += b.vx / n; b.y += b.vy / n;
      if (b.y < PY0 + BR) { b.y = PY0 + BR; b.vy = Math.abs(b.vy) * WALL_E; wallSound(g, b); }
      if (b.y > PY1 - BR) { b.y = PY1 - BR; b.vy = -Math.abs(b.vy) * WALL_E; wallSound(g, b); }
      const inMouth = Math.abs(b.y - CY) < MOUTH - BR * 0.5;
      if (b.x < PX0 + BR && !inMouth) { b.x = PX0 + BR; b.vx = Math.abs(b.vx) * WALL_E; wallSound(g, b); }
      if (b.x > PX1 - BR && !inMouth) { b.x = PX1 - BR; b.vx = -Math.abs(b.vx) * WALL_E; wallSound(g, b); }
      // עמודי השער
      for (const gx of [PX0, PX1]) for (const gy of [CY - MOUTH, CY + MOUTH]) {
        const dx = b.x - gx, dy = b.y - gy, d = Math.hypot(dx, dy);
        if (d < BR && d > 0.01) { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = gx + nx * BR; b.y = gy + ny * BR; if (vn < 0) { b.vx -= 1.8 * vn * nx; b.vy -= 1.8 * vn * ny; g.sfx('bounce', { p: 1.4 }); } }
      }
      if (b.x < PX0 - BR) { goal(g, 1); return; }
      if (b.x > PX1 + BR) { goal(g, 0); return; }
      // שחקנים
      for (const r of S.rods) {
        if (Math.abs(b.x - r.x) > HIT_R + 8) continue;
        const T = S.teams[r.side];
        const kicking = T.kick >= K0 && T.kick <= K1;
        const fx = r.x + (kicking ? r.dir * 6 : 0);   // ברגע הבעיטה הרגל יוצאת קדימה
        for (let j = 0; j < r.n; j++) {
          const my = manY(r, T.u, j), dx = b.x - fx, dy = b.y - my, d = Math.hypot(dx, dy);
          const reach = kicking ? HIT_R + 4 : HIT_R;
          if (d >= reach) continue;
          const rodVy = T.v * r.range;
          if (kicking && !T.kicked && dx * r.dir > -6) { kickBall(g, T, r, my, rodVy); break; }
          if (d >= HIT_R) continue;
          const nx = d > 0.01 ? dx / d : -r.dir, ny = d > 0.01 ? dy / d : 0;
          b.x = fx + nx * HIT_R; b.y = my + ny * HIT_R;
          const rvx = b.vx, rvy = b.vy - rodVy, vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            b.vx -= 1.55 * vn * nx; b.vy -= 1.55 * vn * ny;
            if (-vn > 2) g.sfx('bounce', { p: 1.2 });
            S.lastTouch = r.side;
          }
        }
      }
    }
    b.rot += Math.hypot(b.vx, b.vy) * 0.08;
    // כדור שנעצר במקום שאף שחקן לא מגיע אליו — השולחן "רועד" והכדור זז קצת
    if (S.phase === 'play') {
      S.still = Math.hypot(b.vx, b.vy) < 0.35 ? S.still + 1 : 0;
      if (S.still > 110) {
        S.still = 0;
        const a = Math.random() * Math.PI * 2;
        b.vx = Math.cos(a) * 2.6; b.vy = Math.sin(a) * 2.6;
        S.tilt = 14; g.sfx('thud');
      }
    }
  }
  function wallSound(g, b) { if (Math.abs(b.vx) + Math.abs(b.vy) > 3) g.sfx('bounce', { p: 0.9 }); }

  function kickBall(g, T, r, my, rodVy) {
    const S = g.s, b = S.ball;
    T.kicked = true;
    let vy = (b.y - my) * 0.34 + rodVy * 0.75;
    vy = Math.max(-9, Math.min(9, vy));
    const sp = KICK_V + Math.min(2.5, Math.abs(rodVy) * 0.25);
    b.vx = r.dir * Math.sqrt(Math.max(sp * sp - vy * vy, 36)); b.vy = vy;
    b.x = r.x + r.dir * (HIT_R + 5);
    S.lastTouch = r.side;
    S.kickT[r.side] = S.frame / 60;
    S.shots[r.side]++;
    g.sfx('hit', { p: 0.9 + Math.random() * 0.2 });
    if (!g.demo) g.burst(b.x, b.y, { n: 6, color: ['#ffffff', '#ffe58a'], speed: 2.2, life: 12 });
  }

  function goal(g, w) {
    const S = g.s;
    S.phase = 'goal'; S.phaseT = 120;
    S.score[w]++;
    S.lastGoal = w;
    const b = S.ball, gx = w === 0 ? PX1 + 14 : PX0 - 14;
    b.x = gx; b.vx = 0; b.vy = 0;
    if (!g.demo) {
      g.sfx(w === 0 || g.mode === '2p' ? 'score' : 'error'); g.shake(8);
      g.burst(gx, CY, { n: 40, color: ['#ffd24d', '#ffffff', TEAMS[w].shirt, '#7dff8a'], speed: 6, life: 40, gravity: 0.08 });
      g.flash(TEAMS[w].shirt, 0.25);
    }
    if (S.score[w] >= GOALS) {
      if (g.demo) { S.score = [0, 0]; }
      else { S.phase = 'done'; S.phaseT = 100; g.sfx('power'); }
    }
  }

  function serve(g) {
    const S = g.s, b = S.ball;
    S.phase = 'play'; S.still = 0;
    // הכדור נכנס מהפתח באמצע הדופן ומתגלגל פנימה, קצת לכיוון מי שספג
    const top = Math.random() < 0.5;
    b.x = (PX0 + PX1) / 2; b.y = top ? PY0 + BR + 2 : PY1 - BR - 2;
    const toward = S.lastGoal == null ? (Math.random() < 0.5 ? 0 : 1) : 1 - S.lastGoal;
    b.vx = (toward === 0 ? -1 : 1) * (0.8 + Math.random() * 0.7); b.vy = (top ? 1 : -1) * (3 + Math.random() * 1.6);
    S.serveT = S.frame / 60;
    S.trBall.reset();
    for (const T of S.teams) { T.kick = -1; if (T.brain) resetBrain(T.brain); }
    if (S.botA) resetBrain(S.botA);
    g.sfx('pop');
  }

  function finish(g) {
    const S = g.s, [a, b] = S.score;
    S.phase = 'over';
    const scoreStr = '⁦' + a + ' : ' + b + '⁩';
    if (g.mode !== '2p') {
      const st = S.stats, res = a > b ? 'win' : 'lose';
      st[res[0]][g.diff]++;
      g.save('stats', st);
      g.end({ result: res, score: scoreStr, scoreLabel: g.t('final'), text: g.t('winsOn', { d: g.t(['easy', 'medium', 'hard'][g.diff]), n: st.w[g.diff] }), delay: 900 });
    } else {
      S.tally[a > b ? 0 : 1]++;
      g.end({ winner: g.t(a > b ? 'p1' : 'p2'), score: scoreStr, scoreLabel: g.t('final'), text: g.t('tally', { a: S.tally[0], b: S.tally[1] }), delay: 900 });
    }
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS).
  // הוא רואה את הכדור רק כמו שהיה לפני רגע (Trail / sees) ומחשב בראש לאן הוא יתגלגל, מזיז את המוטות במקשים
  // כמו אדם (למעלה/למטה, תיקון כעשר פעמים בשנייה — steer), ובעיטה של היריב היא הפתעה שעונים עליה
  // רק אחרי זמן תגובה של אדם (answerAt). רגע הבעיטה וגובה השחקן מול הכדור — עם טעות של אדם;
  // שחקן טוב גם מכוון לשער (פוגש את הכדור קצת מהצד), מתחיל פשוט בועט ישר.
  const SEEN_MAX = 1800;
  // כוונון לפי רמה (נמדד מול "אדם רגיל" 0.6 ב-tools/b2c/run.js, 400 משחקים): טעות עיתוי, טעות גובה ותוספת לזמן התגובה.
  // בשולחן יש הרבה מזל (ריקושטים), אז הקשה צריך דיוק גבוה כדי להיות באמת קשה. תוצאה: בערך 75% / 50% / 32%
  const TUNE = [{ terr: 1.75, perr: 1.75, react: 0.08 }, { terr: 1, perr: 1, react: 0 }, { terr: 0.35, perr: 0.35, react: -0.06 }];
  function newBrain(skill, tune) {
    const HB = window.HumanBot;
    if (!HB) return null;
    const H = new HB.Human(skill), s = H.skill, by = (a, b) => a + (b - a) * s;
    tune = tune || { terr: 1, perr: 1, react: 0 };
    return {
      H, s,
      terr: by(3.4, 1.0) * tune.terr,     // טעות ברגע הבעיטה (פריימים)
      perr: by(12, 3) * tune.perr,        // טעות בגובה השחקן מול הכדור (פיקסלים)
      pAim: by(0.1, 0.85),                // כמה הוא מכוון לשער ולא רק בועט ישר
      react: tune.react || 0,
      tu: null, te: 0, pe: 0, kickAt: -1, seen: -1e9, q: [], pend: null, held: { k: false },
    };
  }
  function resetBrain(A) { A.pend = null; A.q.length = 0; A.seen = -1e9; A.kickAt = -1; A.tu = null; A.te = A.H.gauss() * A.terr; A.pe = A.H.gauss(); }

  function predict(x, y, vx, vy, n) {
    const out = [];
    for (let k = 1; k <= n; k++) {
      vx *= FRIC; vy *= FRIC; x += vx; y += vy;
      if (y < PY0 + BR) { y = PY0 + BR; vy = Math.abs(vy) * WALL_E; } else if (y > PY1 - BR) { y = PY1 - BR; vy = -Math.abs(vy) * WALL_E; }
      if (x < PX0 + BR && Math.abs(y - CY) >= MOUTH) { x = PX0 + BR; vx = Math.abs(vx) * WALL_E; } else if (x > PX1 - BR && Math.abs(y - CY) >= MOUTH) { x = PX1 - BR; vx = -Math.abs(vx) * WALL_E; }
      out.push({ x, y });
      if (x < PX0 || x > PX1) break;
    }
    return out;
  }

  function brainCtrl(g, T, A) {
    const S = g.s, H = A.H, now = S.frame / 60;
    const ke = S.kickT[1 - T.side];
    if (ke > A.seen) {
      A.seen = ke; A.q.push(ke);
      if (!A.pend) A.pend = { at: ke, ans: H.answerAt(ke, true) + A.react };
    }
    let decide = now >= H.nextKeys;
    if (A.pend && now >= A.pend.ans) {
      while (A.q.length && A.q[0] <= now - window.HumanBot.Human.FASTEST) A.q.shift();
      A.pend = A.q.length ? { at: A.q[0], ans: H.answerAt(A.q[0], true) + A.react } : null;
      A.te = H.gauss() * A.terr; A.pe = H.gauss();
      decide = true;
    }
    if (A.lastOwn !== S.kickT[T.side]) { A.lastOwn = S.kickT[T.side]; A.te = H.gauss() * A.terr; A.pe = H.gauss(); }
    if (decide && !(A.kickAt >= 0 && A.kickAt - now < 0.1)) plan(g, T, A, now);
    let kick = false;
    if (A.kickAt >= 0 && now >= A.kickAt) { kick = true; A.kickAt = -1; }
    let wy = 0;
    if (A.tu != null) { const du = A.tu - T.u; wy = Math.abs(du) < 0.025 ? 0 : du > 0 ? 1 : -1; }
    const k = H.steer([0, wy], now, decide);
    const c = { y: k.y > 0.3 ? 1 : k.y < -0.3 ? -1 : 0, kick: kick && !A.held.k };
    A.held = { k: kick };
    return c;
  }

  // לאיזה u צריך להזיז את המוטות כדי ששחקן של המוט r יעמוד בגובה y (השחקן הקרוב ביותר)
  function uFor(r, y, uNow) {
    let best = null;
    for (let j = 0; j < r.n; j++) {
      const u = (y - CY - (j - (r.n - 1) / 2) * r.sp) / r.range;
      if (u < -1.05 || u > 1.05) continue;
      if (best == null || Math.abs(u - uNow) < Math.abs(best - uNow)) best = u;
    }
    return best == null ? null : Math.max(-1, Math.min(1, best));
  }

  function plan(g, T, A, now) {
    const S = g.s, H = A.H, d = T.side === 0 ? 1 : -1;
    if (S.phase !== 'play') { A.tu = null; A.kickAt = -1; return; }
    let view = now;
    if (A.pend) view = Math.min(view, A.pend.at - 0.001 + H.seeDelay);
    const imgT = view - H.seeDelay;
    if (imgT - 0.08 < S.kickT[T.side] + 0.01 || imgT - 0.08 < S.kickT[1 - T.side] + 0.01 || imgT < S.serveT + 0.1) return;
    const bp = H.sees(S.trBall, view), bv = H.seesMoving(S.trBall, view, SEEN_MAX);
    const lag = (now - imgT) * 60;
    const path = [{ x: bp[0], y: bp[1] }].concat(predict(bp[0], bp[1], bv[0] / 60, bv[1] / 60, 120));
    const rods = S.rods.filter(r => r.side === T.side);
    const speedU = ROD_V;
    // 1) הרגע הראשון שבו הכדור נמצא ממש מול שחקן שלי (לפני הרגל) — שם בועטים
    let best = null;
    for (let k = Math.max(0, Math.floor(lag)); k < path.length && !best; k++) {
      const q = path[k];
      for (const r of rods) {
        const dx = (q.x - r.x) * d;
        if (dx < -4 || dx > 15) continue;
        // לכוון לשער: לפגוש את הכדור קצת מהצד
        let aim = 0;
        if (A.aimRoll !== S.kickT[1 - T.side] + S.serveT) { A.aimRoll = S.kickT[1 - T.side] + S.serveT; A.goAim = H.uniform() < A.pAim; A.aimY = CY + (H.uniform() - 0.5) * MOUTH * 1.2; }
        if (A.goAim) {
          const gx = d > 0 ? PX1 : PX0, dist = Math.max(60, Math.abs(gx - q.x));
          aim = Math.max(-12, Math.min(12, KICK_V * (A.aimY - q.y) / dist / 0.34));
        }
        const u = uFor(r, q.y - aim + A.pe * A.perr, T.u);
        if (u == null) continue;
        const need = Math.abs(u - T.u) / speedU + 2;
        if (need > k - lag + 3 && k < path.length - 1) continue;
        best = { k: Math.max(k, Math.ceil(lag + need)), u, r };
        break;
      }
    }
    if (best) {
      A.tu = best.u;
      A.kickAt = now + (best.k - lag - (K0 + 2) + A.te) / 60;
      return;
    }
    // 2) אין בעיטה בדרך: לחסום — המוט הקרוב ביותר בין הכדור לשער שלי עומד מול הכדור
    A.kickAt = -1;
    const q = path[Math.min(path.length - 1, 12)];
    let guard = null;
    for (const r of rods) if ((r.x - q.x) * d < 0 && (!guard || (r.x - q.x) * d > (guard.x - q.x) * d)) guard = r;
    if (!guard) guard = rods[0];
    const u = uFor(guard, q.y + A.pe * A.perr, T.u);
    A.tu = u == null ? 0 : u;
  }

  // ---------- צעד ----------
  function tick(g) {
    const S = g.s;
    S.frame++;
    for (const T of S.teams) T.pu = T.u;
    S.ball.px = S.ball.x; S.ball.py = S.ball.y;
    const NOC = { y: 0, kick: false };
    const ctrl = [NOC, NOC];
    if (S.phase === 'play' || S.phase === 'serve') {
      if (!g.demo) {
        const maps = g.mode === '2p' ? KEYS2P : [KEYS1P, null];
        for (let s = 0; s < 2; s++) {
          if (!S.teams[s].human) continue;
          const c = readKeys(g, maps[s]);
          if (c.keys) S.ptrOn[s] = false;
          if (S.ptrOn[s]) c.ptrU = Math.max(-1, Math.min(1, (S.ptrY[s] - CY) / 170));
          if (S.ptrKick[s]) { c.kick = true; S.ptrKick[s] = false; }
          ctrl[s] = c;
        }
        if (S.botOn && S.botA) { const c = brainCtrl(g, S.teams[0], S.botA); ctrl[0] = { y: c.y || ctrl[0].y, kick: c.kick || ctrl[0].kick, ptrU: c.y ? null : ctrl[0].ptrU }; }
      }
      for (const T of S.teams) if (T.brain) ctrl[T.side] = brainCtrl(g, T, T.brain);
    }
    S.botOn = false;
    S.teams.forEach((T, s) => moveTeam(g, T, ctrl[s]));
    if (S.phase === 'serve' && --S.phaseT <= 0) serve(g);
    if (S.phase === 'play') ballStep(g);
    S.trBall.remember([S.ball.x, S.ball.y], S.frame / 60);
    if (S.tilt > 0) S.tilt--;
    if (S.phase === 'goal' && --S.phaseT <= 0) { S.phase = 'serve'; S.phaseT = 30; S.ball.x = (PX0 + PX1) / 2; S.ball.y = -50; }
    if (S.phase === 'done' && --S.phaseT <= 0) finish(g);
  }

  // ---------- ציור ----------
  const layers = {};
  function layer(ctx, name, paint) {
    const k = (ctx.getTransform ? ctx.getTransform().a : 1) || 1;
    let L = layers[name];
    if (!L || L.k !== k) {
      const c = document.createElement('canvas');
      c.width = Math.round(W * k); c.height = Math.round(H * k);
      const x = c.getContext('2d'); x.scale(k, k); paint(x);
      L = layers[name] = { c, k };
    }
    ctx.drawImage(L.c, 0, 0, W, H);
  }

  function paintTable(ctx, U) {
    // חדר: רצפה עם משבצות
    const fl = ctx.createLinearGradient(0, 0, 0, H);
    fl.addColorStop(0, '#2c2350'); fl.addColorStop(1, '#3d2f6b');
    ctx.fillStyle = fl; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.04)';
    for (let y = 0; y < H; y += 50) for (let x = (y / 50) % 2 ? 0 : 50; x < W; x += 100) ctx.fillRect(x, y, 50, 50);
    // מסגרת עץ
    U.rr(ctx, PX0 - 44, PY0 - FR, PX1 - PX0 + 88, PY1 - PY0 + FR * 2, 22);
    const wd = ctx.createLinearGradient(0, PY0 - FR, 0, PY1 + FR);
    wd.addColorStop(0, '#b0743c'); wd.addColorStop(0.5, '#8d5729'); wd.addColorStop(1, '#6e4120');
    ctx.fillStyle = wd; ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,170,.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(PX0 - 40, PY0 - FR + 6 + i * 3); ctx.bezierCurveTo(300, PY0 - FR + 4 + i * 4, 500, PY0 - FR + 10 + i * 2, PX1 + 40, PY0 - FR + 6 + i * 3); ctx.stroke(); }
    // השערים
    for (const s of [0, 1]) {
      const gx = s === 0 ? PX0 - 30 : PX1;
      ctx.fillStyle = '#1b1b28'; ctx.fillRect(gx, CY - MOUTH, 30, MOUTH * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
      for (let y = CY - MOUTH; y <= CY + MOUTH; y += 8) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + 30, y); ctx.stroke(); }
      for (let x = gx; x <= gx + 30; x += 8) { ctx.beginPath(); ctx.moveTo(x, CY - MOUTH); ctx.lineTo(x, CY + MOUTH); ctx.stroke(); }
    }
    // דשא עם פסים
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#2fa24f' : '#36b158'; ctx.fillRect(PX0 + (PX1 - PX0) * i / 10, PY0, (PX1 - PX0) / 10 + 1, PY1 - PY0); }
    const vg = ctx.createRadialGradient(400, CY, 80, 400, CY, 420);
    vg.addColorStop(0, 'rgba(255,255,255,.06)'); vg.addColorStop(1, 'rgba(0,0,0,.22)');
    ctx.fillStyle = vg; ctx.fillRect(PX0, PY0, PX1 - PX0, PY1 - PY0);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
    ctx.strokeRect(PX0 + 4, PY0 + 4, PX1 - PX0 - 8, PY1 - PY0 - 8);
    ctx.beginPath(); ctx.moveTo(400, PY0 + 4); ctx.lineTo(400, PY1 - 4); ctx.stroke();
    U.circle(ctx, 400, CY, 52); ctx.stroke();
    U.circle(ctx, 400, CY, 4); ctx.fillStyle = '#fff'; ctx.fill();
    for (const s of [0, 1]) {
      const x0 = s === 0 ? PX0 + 4 : PX1 - 4, f = s === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x0, x0 + f * 70), CY - 105, 70, 210);
      ctx.strokeRect(Math.min(x0, x0 + f * 26), CY - 70, 26, 140);
    }
    // פתחי ההגשה באמצע הדפנות
    ctx.fillStyle = '#3a2410'; U.rr(ctx, 384, PY0 - 21, 32, 13, 6); ctx.fill(); U.rr(ctx, 384, PY1 + 8, 32, 13, 6); ctx.fill();
  }

  function drawMan(ctx, U, x, y, team, dir, kick, look) {
    const T = TEAMS[team];
    const ph = kick >= 0 ? Math.sin(Math.min(1, kick / K1) * Math.PI) : 0;
    // צל
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 4, 12, 15, 0, 0, Math.PI * 2); ctx.fill();
    // רגליים: יוצאות קדימה בבעיטה
    const fx = x + dir * (4 + ph * 14);
    ctx.fillStyle = '#20202c'; U.rr(ctx, Math.min(x, fx) - 3, y - 7, Math.abs(fx - x) + 6, 5, 2.5); ctx.fill(); U.rr(ctx, Math.min(x, fx) - 3, y + 2, Math.abs(fx - x) + 6, 5, 2.5); ctx.fill();
    ctx.fillStyle = '#ffffff'; U.circle(ctx, fx, y - 4.5, 3.3); ctx.fill(); U.circle(ctx, fx, y + 4.5, 3.3); ctx.fill();
    // כתפיים + חולצה
    ctx.fillStyle = T.shirt; ctx.beginPath(); ctx.ellipse(x, y, 8.5, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = T.dark; ctx.lineWidth = 1.5; ctx.stroke();
    // ראש (מבט מלמעלה: שיער ופנים קטנות לכיוון ההתקפה)
    ctx.fillStyle = T.skin; U.circle(ctx, x + dir * 1.5, y, 6.6); ctx.fill();
    ctx.fillStyle = T.hair; ctx.beginPath(); ctx.arc(x - dir * 0.5, y, 6.6, Math.PI / 2 + (dir > 0 ? 0 : Math.PI), Math.PI * 1.5 + (dir > 0 ? 0 : Math.PI)); ctx.fill();
    ctx.fillStyle = '#1d1d2b'; U.circle(ctx, x + dir * 4.5, y - 2.4, 1.1); ctx.fill(); U.circle(ctx, x + dir * 4.5, y + 2.4, 1.1); ctx.fill();
    if (look) { ctx.strokeStyle = '#b5523c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + dir * 5.4, y, 1.6, -Math.PI / 2, Math.PI / 2, dir < 0); ctx.stroke(); }
  }

  function drawRods(g, ctx, U, us) {
    const S = g.s;
    for (const r of S.rods) {
      const u = us[r.side], T = S.teams[r.side];
      // המוט עובר את כל השולחן; בצד של הקבוצה הוא יוצא החוצה עד הידית (יוצא יותר כשמושכים אותו)
      const off = u * r.range, F0 = PY0 - FR, F1 = PY1 + FR;
      const out = 8 + (r.side === 0 ? off + r.range : r.range - off) * 0.1;
      const y0 = r.side === 0 ? F0 : F0 - out, y1 = r.side === 0 ? F1 + out : F1;
      const gr = ctx.createLinearGradient(r.x - 3, 0, r.x + 3, 0);
      gr.addColorStop(0, '#8d97a8'); gr.addColorStop(0.5, '#f4f7fb'); gr.addColorStop(1, '#7a8496');
      ctx.fillStyle = gr; ctx.fillRect(r.x - 3, y0, 6, y1 - y0);
      const hy = r.side === 0 ? y1 : y0;
      ctx.fillStyle = TEAMS[r.side].dark; U.rr(ctx, r.x - 7, r.side === 0 ? hy - 4 : hy - 16, 14, 20, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; U.rr(ctx, r.x - 5, r.side === 0 ? hy - 2 : hy - 14, 3, 16, 2); ctx.fill();
      for (let j = 0; j < r.n; j++) drawMan(ctx, U, r.x, manY(r, u, j), r.side, r.dir, T.kick, S.phase === 'goal' && S.lastGoal === r.side);
    }
  }

  function drawBall(ctx, U, x, y, rot) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; U.circle(ctx, x + 3, y + 4, BR); ctx.fill();
    const bg = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, BR);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#d8dde6');
    ctx.fillStyle = bg; U.circle(ctx, x, y, BR); ctx.fill();
    ctx.fillStyle = '#1d1d2b';
    for (let i = 0; i < 3; i++) { const a = rot + i * 2.1; U.circle(ctx, x + Math.cos(a) * 4.6, y + Math.sin(a) * 4.6, 2.3); ctx.fill(); }
    U.circle(ctx, x, y, 2.2); ctx.fill();
  }

  function nameOf(g, side) { return g.mode === '2p' ? g.t(side ? 'p2' : 'p1') : side ? g.t('cpu') : g.t('you'); }

  function drawScene(g, ctx, alpha) {
    const S = g.s, U = g, lp = (a, c) => a + (c - a) * alpha;
    ctx.save();
    if (S.tilt > 0) ctx.translate(Math.sin(S.tilt * 1.7) * S.tilt * 0.25, 0);
    layer(ctx, 'table', x => paintTable(x, GK.U));
    const b = S.ball, bx = lp(b.px, b.x), by = lp(b.py, b.y);
    if (S.phase !== 'serve') drawBall(ctx, U, bx, by, b.rot);
    drawRods(g, ctx, U, S.teams.map(T => lp(T.pu, T.u)));
    ctx.restore();
    // לוח תוצאה: חרוזים כמו בשולחן אמיתי
    U.rr(ctx, W / 2 - 170, 8, 340, 52, 14); ctx.fillStyle = 'rgba(20,16,40,.9)'; ctx.fill();
    for (const s of [0, 1]) {
      const cx = s === 0 ? W / 2 - 90 : W / 2 + 90;
      g.text(ctx, nameOf(g, s), cx, 22, { size: 14, color: TEAMS[s].shirt, weight: 800 });
      for (let i = 0; i < GOALS; i++) {
        const x = cx + (i - 2) * 18 * (s === 0 ? 1 : -1);
        U.circle(ctx, x, 44, 7); ctx.fillStyle = i < S.score[s] ? TEAMS[s].shirt : 'rgba(255,255,255,.18)'; ctx.fill();
      }
    }
    g.text(ctx, '⁦' + S.score[0] + ' : ' + S.score[1] + '⁩', W / 2, 35, { size: 22, color: '#ffffff', weight: 900 });
    if (S.phase === 'goal' && S.phaseT > 30) {
      const t = 120 - S.phaseT, sc = 1 + Math.max(0, 0.4 - t * 0.03);
      g.text(ctx, g.t('goal'), W / 2, CY - 10, { size: 64 * sc, color: '#ffe066', stroke: TEAMS[S.lastGoal].dark, strokeW: 10, weight: 900, alpha: Math.min(1, (S.phaseT - 30) / 20) });
    }
    if (!g.demo && S.frame < 240 && g.mode !== '2p') g.text(ctx, g.t(g.touch ? 'hintTouch' : 'hint'), W / 2, H - 22, { size: 16, color: 'rgba(255,255,255,.8)' });
  }

  const TX = {
    he: { title: 'כדורגל שולחן', help: ['↑ / ↓ (או W / S) — כל המוטות שלך זזים יחד', 'רווח — סיבוב המוטות: כל שחקן שהכדור מולו בועט קדימה', 'פגיעה בצד של הכדור או מוט בתנועה = בעיטה באלכסון', 'גם בעכבר: הזיזו למעלה ולמטה ולחצו כדי לבעוט. 5 שערים מנצחים', '2 שחקנים: כחול — W/S ובעיטה D, כתום — ↑/↓ ובעיטה ←'], helpTouch: ['גררו אצבע למעלה ולמטה — כל המוטות שלך זזים יחד', 'הקשה — סיבוב המוטות: כל שחקן שהכדור מולו בועט', '2 שחקנים: כל אחד בחצי המסך שלו. 5 שערים מנצחים'], goal: 'גוֹל!', you: 'אתה', final: 'התוצאה', winsOn: 'ניצחונות ברמה {d}: {n}', winsLbl: 'ניצחונות', tally: 'ניצחונות: שחקן 1 — {a} · שחקן 2 — {b}', hint: '↑ ↓ להזיז · רווח לבעוט', hintTouch: 'גררו להזיז · הקישו לבעוט' },
    en: { title: 'Table Football', help: ['↑ / ↓ (or W / S) — all your rods move together', 'Space — spin the rods: any player facing the ball kicks it forward', 'Hit the side of the ball or kick while the rod moves = angled shot', 'Mouse works too: move up and down, click to kick. First to 5 goals', '2 players: blue — W/S, kick D; orange — ↑/↓, kick ←'], helpTouch: ['Drag a finger up and down — all your rods move together', 'Tap — spin the rods: any player facing the ball kicks', '2 players: each uses their half of the screen. First to 5'], goal: 'GOAL!', you: 'You', final: 'Final score', winsOn: 'Wins on {d}: {n}', winsLbl: 'Wins', tally: 'Wins: player 1 — {a} · player 2 — {b}', hint: '↑ ↓ move · Space kick', hintTouch: 'Drag to move · tap to kick' },
    ar: { title: 'كرة القدم على الطاولة', help: ['↑ / ↓ (أو W / S) — كل قضبانك تتحرك معاً', 'المسافة — تدوير القضبان: كل لاعب أمام الكرة يركلها للأمام', 'ضرب جانب الكرة أو الركل أثناء تحرك القضيب = تسديدة مائلة', 'الفأرة تعمل أيضاً: حرّك للأعلى والأسفل وانقر للركل. أول من يسجل 5 يفوز', 'لاعبان: الأزرق — W/S والركل D، البرتقالي — ↑/↓ والركل ←'], helpTouch: ['اسحب إصبعك للأعلى والأسفل — كل قضبانك تتحرك معاً', 'انقر — تدوير القضبان: كل لاعب أمام الكرة يركل', 'لاعبان: كل واحد في نصف الشاشة. أول من يسجل 5'], goal: 'هدف!', you: 'أنت', final: 'النتيجة', winsOn: 'الانتصارات في مستوى {d}: {n}', winsLbl: 'الانتصارات', tally: 'الانتصارات: اللاعب 1 — {a} · اللاعب 2 — {b}', hint: '↑ ↓ للتحريك · المسافة للركل', hintTouch: 'اسحب للتحريك · انقر للركل' },
    es: { title: 'Futbolín', help: ['↑ / ↓ (o W / S) — todas tus barras se mueven juntas', 'Espacio — gira las barras: todo jugador frente a la pelota chuta hacia delante', 'Golpear el lado de la pelota o chutar con la barra en movimiento = tiro cruzado', 'También con ratón: mueve arriba y abajo, clic para chutar. Gana quien marque 5', '2 jugadores: azul — W/S, chuta D; naranja — ↑/↓, chuta ←'], helpTouch: ['Arrastra el dedo arriba y abajo — todas tus barras se mueven', 'Toca — gira las barras: el jugador frente a la pelota chuta', '2 jugadores: cada uno en su mitad de la pantalla. A 5 goles'], goal: '¡GOL!', you: 'Tú', final: 'Resultado', winsOn: 'Victorias en {d}: {n}', winsLbl: 'Victorias', tally: 'Victorias: jugador 1 — {a} · jugador 2 — {b}', hint: '↑ ↓ mover · Espacio chutar', hintTouch: 'Arrastra para mover · toca para chutar' },
    fr: { title: 'Baby-foot', help: ['↑ / ↓ (ou W / S) — toutes tes barres bougent ensemble', 'Espace — fais tourner les barres : chaque joueur face au ballon tire vers l’avant', 'Toucher le côté du ballon ou tirer en bougeant la barre = tir en diagonale', 'Souris aussi : bouge en haut et en bas, clique pour tirer. Le premier à 5 buts gagne', '2 joueurs : bleu — W/S, tir D ; orange — ↑/↓, tir ←'], helpTouch: ['Glisse le doigt en haut et en bas — toutes tes barres bougent', 'Touche — fais tourner les barres : le joueur face au ballon tire', '2 joueurs : chacun sa moitié de l’écran. En 5 buts'], goal: 'BUT !', you: 'Toi', final: 'Score final', winsOn: 'Victoires en {d} : {n}', winsLbl: 'Victoires', tally: 'Victoires : joueur 1 — {a} · joueur 2 — {b}', hint: '↑ ↓ bouger · Espace tirer', hintTouch: 'Glisse pour bouger · touche pour tirer' },
    pt: { title: 'Pebolim', help: ['↑ / ↓ (ou W / S) — todas as suas barras se movem juntas', 'Espaço — gira as barras: todo jogador diante da bola chuta para frente', 'Bater no lado da bola ou chutar com a barra em movimento = chute cruzado', 'Mouse também: mova para cima e para baixo, clique para chutar. Ganha quem fizer 5', '2 jogadores: azul — W/S, chuta D; laranja — ↑/↓, chuta ←'], helpTouch: ['Arraste o dedo para cima e para baixo — todas as barras se movem', 'Toque — gira as barras: o jogador diante da bola chuta', '2 jogadores: cada um na sua metade da tela. Até 5 gols'], goal: 'GOL!', you: 'Você', final: 'Placar final', winsOn: 'Vitórias no {d}: {n}', winsLbl: 'Vitórias', tally: 'Vitórias: jogador 1 — {a} · jogador 2 — {b}', hint: '↑ ↓ mover · Espaço chutar', hintTouch: 'Arraste para mover · toque para chutar' },
    ru: { title: 'Настольный футбол', help: ['↑ / ↓ (или W / S) — все твои штанги двигаются вместе', 'Пробел — крутануть штанги: каждый игрок перед мячом бьёт вперёд', 'Удар краем ноги или удар на ходу штанги = мяч летит наискосок', 'Можно мышью: веди вверх-вниз, щёлкни для удара. Кто первым забьёт 5 — победил', '2 игрока: синие — W/S, удар D; оранжевые — ↑/↓, удар ←'], helpTouch: ['Веди пальцем вверх-вниз — все твои штанги двигаются вместе', 'Касание — крутануть штанги: игрок перед мячом бьёт', '2 игрока: у каждого своя половина экрана. До 5 голов'], goal: 'ГОЛ!', you: 'Ты', final: 'Счёт', winsOn: 'Победы, уровень «{d}»: {n}', winsLbl: 'Победы', tally: 'Победы: игрок 1 — {a} · игрок 2 — {b}', hint: '↑ ↓ двигать · Пробел — удар', hintTouch: 'Веди — двигать · касание — удар' },
    de: { title: 'Tischkicker', help: ['↑ / ↓ (oder W / S) — alle deine Stangen bewegen sich zusammen', 'Leertaste — Stangen drehen: jeder Spieler vor dem Ball schießt nach vorn', 'Ball seitlich treffen oder bei bewegter Stange schießen = schräger Schuss', 'Auch mit der Maus: hoch und runter bewegen, klicken zum Schießen. Wer zuerst 5 Tore hat, gewinnt', '2 Spieler: Blau — W/S, Schuss D; Orange — ↑/↓, Schuss ←'], helpTouch: ['Finger hoch und runter ziehen — alle Stangen bewegen sich', 'Tippen — Stangen drehen: der Spieler vor dem Ball schießt', '2 Spieler: jeder auf seiner Bildschirmhälfte. Bis 5 Tore'], goal: 'TOR!', you: 'Du', final: 'Endstand', winsOn: 'Siege auf {d}: {n}', winsLbl: 'Siege', tally: 'Siege: Spieler 1 — {a} · Spieler 2 — {b}', hint: '↑ ↓ bewegen · Leertaste schießen', hintTouch: 'Ziehen zum Bewegen · tippen zum Schießen' },
  };

  GK.register('table-football', {
    w: W, h: H, bg: '#2c2350', accent: '#ff7a2f',
    modes: ['cpu', '2p'],
    diffs: true, diffModes: ['cpu'], diffDefault: 0,
    noBest: true,
    text: TX,

    init(g) {
      const tally = g.s && g.s.tally ? g.s.tally : [0, 0];
      const HB = window.HumanBot;
      const mk = side => ({ side, u: 0, pu: 0, v: 0, kick: -1, kicked: false, human: false, brain: null });
      const S = g.s = {
        tally, frame: 0, score: [0, 0], phase: 'serve', phaseT: 40, lastGoal: null, rods: makeRods(), teams: [mk(0), mk(1)],
        ball: { x: 400, y: -50, px: 400, py: -50, vx: 0, vy: 0, rot: 0 }, still: 0, tilt: 0, kickT: [-1e9, -1e9], serveT: -1e9, shots: [0, 0],
        ptrY: [CY, CY], ptrOn: [false, false], ptrKick: [false, false], botOn: false, botA: null, lastTouch: -1,
        trBall: HB ? new HB.Trail() : { remember() {}, reset() {}, wasAt() { return [0, 0]; } },
        stats: g.load('stats', { w: [0, 0, 0], l: [0, 0, 0] }),
      };
      const sk = HB ? HB.Human.SKILLS : [0.2, 0.55, 0.9];
      if (g.demo) { S.teams[0].brain = newBrain(DEMO_SKILL); S.teams[1].brain = newBrain(DEMO_SKILL); S.score = [2, 1]; }
      else {
        S.teams[0].human = true;
        if (g.mode === '2p') S.teams[1].human = true;
        else S.teams[1].brain = newBrain(sk[g.diff] ?? 0.55, TUNE[g.diff]);
      }
      if (!HB && !g.demo && g.mode !== '2p') S.teams[1].simple = true;
    },

    step(g) {
      const S = g.s;
      if (S.phase !== 'over') tick(g);
      // בלי HumanBot (לא אמור לקרות): מחשב פשוט שעוקב אחרי הכדור ובועט כשהוא קרוב
      if (S.teams[1].simple && S.phase === 'play') {
        const T = S.teams[1], b = S.ball;
        let r = S.rods.filter(r => r.side === 1).reduce((a, r) => (Math.abs(r.x - b.x) < Math.abs(a.x - b.x) ? r : a));
        const u = uFor(r, b.y, T.u); if (u != null) T.u += Math.max(-ROD_V * 0.7, Math.min(ROD_V * 0.7, u - T.u));
        if (Math.abs(b.x - r.x) < 18 && T.kick < 0 && Math.random() < 0.2) { T.kick = 0; T.kicked = false; }
      }
      if (g.mode !== '2p') g.hud([[g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff]), '#ffd24d'], [g.t('winsLbl'), S.stats.w[g.diff]]]);
      else g.hud([[g.t('p1'), '🏆 ' + S.tally[0], '#7fb0ff'], [g.t('p2'), '🏆 ' + S.tally[1], '#ffb08a']]);
    },

    idle(g) { if (g.demo && g.s && g.s.teams) tick(g); },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.teams) return;
      const side = g.mode === '2p' ? (p.x < W / 2 ? 0 : 1) : 0;
      if (!S.teams[side].human) return;
      if (type === 'down') { S.ptrKick[side] = true; S.ptrY[side] = p.y; S.ptrOn[side] = true; }
      else if (type === 'move' && (p.down || p.kind === 'mouse')) { S.ptrY[side] = p.y; S.ptrOn[side] = true; }
    },

    // בוט לבדיקות: "אדם רגיל" (HumanBot ברמה 0.6) משחק את הצד שלך דרך אותם מקשים כמו אדם
    // (g.botDiff — רק לסימולציות האיזון: מושיב בצד שלך את המחשב של רמה אחרת)
    bot(g) {
      const S = g.s, HB = window.HumanBot;
      if (!S || !S.teams || !HB) return;
      if (!S.botA) S.botA = g.botDiff != null ? newBrain(HB.Human.SKILLS[g.botDiff], TUNE[g.botDiff]) : newBrain(TEST_SKILL);
      S.botOn = true;
    },

    draw(g, ctx, alpha) { if (g.s && g.s.teams) drawScene(g, ctx, alpha); },

    cover(ctx, w, h, k) {
      const sc = w / W;
      ctx.save(); ctx.translate(0, (h - H * sc) / 2 + 6); ctx.scale(sc, sc);
      paintTable(ctx, k);
      const fake = { s: { rods: makeRods(), teams: [{ kick: 6 }, { kick: -1 }], phase: 'play' } };
      drawBall(ctx, k, 545, 300, 0.4);
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 1; i <= 3; i++) { ctx.globalAlpha = 0.5 - i * 0.12; ctx.beginPath(); ctx.moveTo(545 - i * 16, 300 + i * 5); ctx.lineTo(545 - i * 16 - 10, 300 + i * 5 + 3); ctx.stroke(); }
      ctx.globalAlpha = 1;
      drawRods(fake, ctx, k, [0.05, 0.35]);
      ctx.restore();
    },
  });
})();
