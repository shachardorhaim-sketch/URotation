// ============================================================
//  טניס חיות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מגרש מהצד, שתי חיות חמודות עם מחבטים. העיתוי של החבטה קובע לאן הכדור נוחת:
//  מוקדם = קצר ונמוך (סכנת רשת), באמצע = עמוק ובטוח, מאוחר = ארוך (סכנת אאוט).
//  חבטה בזמן ריצה אחורה = לוב גבוה; כדור גבוה בקפיצה = סמאש. ספירת טניס אמיתית (15, 30, 40, שוויון, יתרון).
//  נגד המחשב (3 רמות, עד 3 או עד 5 גיימים) או 2 שחקנים על מקלדת אחת.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600, GROUND = 520, NET_X = 400, NET_TOP = 456, BR = 8, GRAV = 0.32;
  const LB = 86, RB = W - 86;                       // קווי הבסיס: כדור שנוחת מעבר להם הוא אאוט
  const RUN = 5.3, JUMP_V = 10.4, P_G = 0.56;
  const REACH = 60, SW_LEN = 18, WIN0 = 2, WIN1 = 11;   // החבטה: חלון פגיעה בפריימים 2–11 של התנופה
  const RC_DX = 30, RC_DY = 66;                       // מרכז המחבט ביחס לרגליים
  const HOME = [120, W - 120];
  const TEST_SKILL = 0.6, DEMO_SKILL = 0.55;

  // החיות: 0 = ארנבונה (שחקן 1), 1 = שועל (שחקן 2). למחשב חיה לפי הרמה
  const LOOKS = {
    bunny: { kind: 'long', fur: '#f4f1f6', dark: '#d8cfe0', inner: '#ffb3cf', shirt: '#ff6fa5', shorts: '#ffffff', racket: '#ff3f88' },
    fox: { kind: 'point', fur: '#ff8a3d', dark: '#d9631a', inner: '#fff1e0', shirt: '#2f80ff', shorts: '#1b3f8a', racket: '#2f80ff', muzzle: '#fff4e6' },
    duck: { kind: 'none', fur: '#ffd84d', dark: '#e9b520', inner: '#ff9b2e', shirt: '#4fd1c5', shorts: '#1f7a72', racket: '#18a999', beak: true },
    bear: { kind: 'round', fur: '#a8754d', dark: '#7d5232', inner: '#e8c19c', shirt: '#9b3bff', shorts: '#4b1d8a', racket: '#7d2cff', muzzle: '#e8c19c' },
  };
  const lookFor = (g, i) => (i === 0 ? LOOKS.bunny : g.mode === '2p' ? LOOKS.fox : [LOOKS.duck, LOOKS.fox, LOOKS.bear][g.diff] || LOOKS.fox);
  const goal = g => (g.mode === 'cpu5' ? 5 : 3);

  const KEYS1P = { l: ['ArrowLeft', 'KeyA', 'TL'], r: ['ArrowRight', 'KeyD', 'TR'], j: ['ArrowUp', 'KeyW', 'TJ'], s: ['Space', 'ArrowDown', 'KeyS', 'KeyX', 'Enter', 'TS'] };
  const KEYS2P = [
    { l: ['KeyA'], r: ['KeyD'], j: ['KeyW'], s: ['KeyS', 'Space'] },
    { l: ['ArrowLeft'], r: ['ArrowRight'], j: ['ArrowUp'], s: ['ArrowDown', 'Enter', 'NumpadEnter', 'Slash', 'ShiftRight'] },
  ];
  // כפתורי מגע בתוך המסך ל-2 שחקנים במכשיר מגע
  const TBTN = [
    { who: 0, k: 'l', x: 8, lbl: '◀' }, { who: 0, k: 'r', x: 70, lbl: '▶' }, { who: 0, k: 'j', x: 150, lbl: '⤒' }, { who: 0, k: 's', x: 212, lbl: '🎾' },
    { who: 1, k: 's', x: W - 270, lbl: '🎾' }, { who: 1, k: 'j', x: W - 208, lbl: '⤒' }, { who: 1, k: 'l', x: W - 128, lbl: '◀' }, { who: 1, k: 'r', x: W - 66, lbl: '▶' },
  ].map(b => Object.assign(b, { y: GROUND + 14, w: 58, h: 58 }));
  const NONE = { l: false, r: false, j: false, s: false, jHit: false, sHit: false };

  // ---------- מצב ----------
  function newPlayer(i, look) {
    return { i, x: HOME[i], y: GROUND, px: HOME[i], py: GROUND, vx: 0, vy: 0, onGround: true, face: i === 0 ? 1 : -1, look,
      sw: -1, swDone: false, back: false, run: 0, squash: 0, mood: 0, blink: 0, brain: null };
  }

  // ---------- פיזיקה ----------
  const rc = p => ({ x: p.x + p.face * RC_DX, y: p.y - RC_DY });

  function readCtrl(g, map) {
    const any = a => a.some(c => g.key(c)), anyHit = a => a.some(c => g.hit(c));
    return { l: any(map.l), r: any(map.r), j: any(map.j), s: any(map.s), jHit: anyHit(map.j), sHit: anyHit(map.s) };
  }
  const merge = (a, b) => (b ? { l: a.l || b.l, r: a.r || b.r, j: a.j || b.j, s: a.s || b.s, jHit: a.jHit || b.jHit, sHit: a.sHit || b.sHit } : a);
  function touchCtrl(g) {
    const out = [Object.assign({}, NONE), Object.assign({}, NONE)], S = g.s;
    for (const b of TBTN) {
      let on = false;
      for (const p of g.touches.values()) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) on = true;
      const id = b.who + b.k;
      if (on) { out[b.who][b.k] = true; if (!S.tHeld[id]) out[b.who][b.k + 'Hit'] = true; }
      S.tHeld[id] = on;
    }
    return out;
  }

  function updatePlayer(g, p, c) {
    const S = g.s;
    const serving = S.phase === 'serve' && S.server === p.i;
    const want = serving ? 0 : (c.r ? 1 : 0) - (c.l ? 1 : 0);
    p.vx += (want * RUN - p.vx) * (p.onGround ? 0.4 : 0.22);
    // ריצה אחורה (הרחק מהרשת) בזמן החבטה = לוב
    p.back = want === -p.face;
    if ((c.jHit || c.j) && p.onGround && !serving && S.phase !== 'toss') { p.vy = -JUMP_V; p.onGround = false; p.squash = -0.6; g.sfx('jump', { p: p.i ? 0.9 : 1.1 }); }
    p.vy += P_G;
    p.x += p.vx; p.y += p.vy;
    if (p.y >= GROUND) { if (!p.onGround && p.vy > 4) p.squash = 0.7; p.y = GROUND; p.vy = 0; p.onGround = true; } else p.onGround = false;
    const lo = p.i === 0 ? 14 : NET_X + 22, hi = p.i === 0 ? NET_X - 22 : W - 14;
    if (p.x < lo) { p.x = lo; p.vx = 0; } if (p.x > hi) { p.x = hi; p.vx = 0; }
    if (Math.abs(p.vx) > 0.6 && p.onGround) p.run += Math.abs(p.vx) * 0.09;
    // חבטה: לחיצה מתחילה תנופה
    if (c.sHit && p.sw < 0) {
      if (serving) toss(g, p);
      else { p.sw = 0; p.swDone = false; g.noise({ filter: 'bandpass', f: 700, f2: 2600, dur: 0.1, vol: 0.06, q: 1 }); }
    }
    if (p.sw >= 0 && ++p.sw > SW_LEN) p.sw = -1;
    p.squash *= 0.8;
    if (p.blink > 0) p.blink--; else if (Math.random() < 0.006) p.blink = 8;
  }

  function toss(g, p) {
    const S = g.s, b = S.ball;
    S.phase = 'toss';
    b.x = p.x + p.face * 24; b.y = p.y - 90; b.vx = 0; b.vy = -9; b.owner = -1; b.bounces = 0; b.live = true;
    S.trBall.reset();
    // כל זריקה היא ניסיון חדש: טעות עיתוי חדשה של יד
    for (const A of [p.brain, p.i === 0 ? S.botA : null]) if (A) { A.te = A.H.gauss() * A.terr; A.swingAt = -1; }
    g.sfx('pop', { p: 0.8 });
  }

  // החבטה עצמה. העיתוי נקבע לפי איפה הכדור פוגש את המחבט: לפני מרכז המחבט (מוקדם) = קצר ונמוך,
  // במרכז = עמוק ובטוח, מאחוריו (מאוחר) = ארוך. off: כמה פיקסלים מוקדם (+) או מאוחר (-)
  function shoot(g, p, b) {
    const S = g.s, dir = p.face, serve = S.phase === 'toss';
    const high = !serve && b.y < GROUND - 128;
    const off = serve ? 436 - b.y : (b.x - p.x) * dir - RC_DX;
    let vxA, D;
    if (serve) { vxA = 10.5; D = 195 - off * 2; }
    else if (high) { vxA = 13.5; D = 150 - off * 2; }
    else if (p.back) { vxA = 5.2; D = 235 - off * 2.4; }
    else { vxA = 8.6 + Math.random() * 0.6; D = 205 - off * 3; }
    if (!g.demo && Math.abs(off) < 7 && !serve) g.float(b.x, b.y - 30, g.t('perfect'), { color: '#e6ff6e', size: 18 });
    D += (Math.random() - 0.5) * 24;
    const landX = NET_X + dir * D;
    const t = Math.max(8, Math.abs(landX - b.x) / vxA);
    let vy = (GROUND - BR - b.y - GRAV * t * (t + 1) / 2) / t;
    b.vx = dir * vxA; b.vy = Math.max(-17, vy);
    b.owner = p.i; b.bounces = 0; b.live = true; b.fast = high ? 30 : 0;
    p.swDone = true;
    if (serve) S.phase = 'rally';
    S.hitT[p.i] = S.frame / 60;
    S.rally++;
    if (high) {
      g.sfx('shoot', { p: 1.2 });
      if (!g.demo) { g.shake(5); g.float(b.x, b.y - 26, g.t('smash'), { color: '#ffd24d', size: 26 }); g.burst(b.x, b.y, { n: 18, color: ['#fff', '#ffe066', '#c8ff4d'], speed: 5, life: 24 }); }
    } else {
      g.tone({ f: 620 + Math.random() * 80, f2: 330, dur: 0.07, type: 'triangle', vol: 0.22 });
      if (!g.demo) g.burst(b.x, b.y, { n: 8, color: ['#ffffff', '#e6ff6e'], speed: 2.6, life: 16 });
    }
  }

  function ballStep(g) {
    const S = g.s, b = S.ball;
    if (!b.live) return;
    b.vy += GRAV; b.x += b.vx; b.y += b.vy;
    if (b.fast > 0) b.fast--;
    // הרשת
    const px = b.x - b.vx;
    if ((px - NET_X) * (b.x - NET_X) <= 0 && b.y > NET_TOP - BR && b.y < GROUND) {
      b.x = NET_X - Math.sign(b.vx) * (BR + 3); b.vx = -b.vx * 0.25; b.vy *= 0.4;
      S.netShake = 12;
      g.tone({ f: 160, f2: 90, dur: 0.12, type: 'sine', vol: 0.18 });
      if (b.owner >= 0 && !b.netted) { b.netted = true; if (!g.demo) g.float(NET_X, NET_TOP - 30, g.t('net'), { color: '#ff7a7a', size: 26 }); }
    }
    // הקרקע
    if (b.y > GROUND - BR) {
      b.y = GROUND - BR;
      const v = b.vy;
      b.vy = v > 1.6 ? -v * 0.72 : 0; b.vx *= 0.9;
      if (v > 1.6) { g.tone({ f: 240, f2: 150, dur: 0.06, vol: Math.min(0.2, 0.04 + v * 0.012) }); S.marks.push({ x: b.x, t: 50 }); }
      bounce(g, b);
    }
    if (b.y < -300) b.vy = Math.max(b.vy, 0);
    if (S.phase === 'rally' && (b.x < -30 || b.x > W + 30)) {
      // יצא מהמסך: אם נחת כבר אצל היריב — נקודה לחובט, אחרת אאוט
      if (b.bounces >= 1) point(g, b.owner, 'win'); else point(g, 1 - b.owner, 'out');
    }
  }

  function bounce(g, b) {
    const S = g.s;
    if (S.phase === 'toss') { S.phase = 'serve'; resetBallToServer(g); return; }   // החטאה בהגשה: מגישים שוב, בלי פסילה
    if (S.phase !== 'rally') return;
    const side = b.x < NET_X ? 0 : 1;
    if (b.owner < 0) return;
    if (b.bounces === 0) {
      if (side === b.owner) { point(g, 1 - b.owner, b.netted ? 'net' : 'out'); return; }
      if (b.x < LB || b.x > RB) { point(g, 1 - b.owner, 'out'); return; }
      b.bounces = 1;
    } else point(g, b.owner, 'win');
  }

  function resetBallToServer(g) {
    const S = g.s, b = S.ball, p = S.players[S.server];
    b.x = p.x + p.face * 22; b.y = p.y - 56; b.vx = b.vy = 0; b.live = false; b.owner = -1; b.bounces = 0; b.netted = false;
    S.trBall.reset();
  }

  const CALL = ['0', '15', '30', '40'];
  function callOf(g) {
    const S = g.s, [a, b] = S.pts;
    if (a >= 3 && b >= 3) return a === b ? g.t('deuce') : g.t('adv', { n: nameOf(g, a > b ? 0 : 1) });
    return CALL[Math.min(3, a)] + ' : ' + CALL[Math.min(3, b)];
  }
  function nameOf(g, i) { return i === 0 ? (g.mode === '2p' ? g.t('p1') : g.t('you')) : g.mode === '2p' ? g.t('p2') : g.t('cpu'); }

  function point(g, w, why) {
    const S = g.s;
    if (S.phase !== 'rally') return;
    S.phase = 'point'; S.phaseT = 95;
    S.pts[w]++;
    const P = S.players;
    P[w].mood = 2; P[1 - w].mood = 1;
    if (!g.demo) {
      const x = w === 0 ? 200 : 600;
      if (why === 'out') g.float(S.ball.x < 0 ? 40 : S.ball.x > W ? W - 40 : S.ball.x, GROUND - 60, g.t('out'), { color: '#ff7a7a', size: 26 });
      if (S.rally <= 1 && why === 'win') g.float(x, 200, g.t('ace'), { color: '#ffd24d', size: 32 });
      g.sfx(w === 0 || g.mode === '2p' ? 'score' : 'error');
      S.crowd = 90;
    }
    const [a, b] = S.pts;
    if (Math.max(a, b) >= 4 && Math.abs(a - b) >= 2) {
      S.games[w]++; S.pts = [0, 0];
      S.server = 1 - S.server;
      S.gameFlash = 110; S.gameWinner = w;
      if (!g.demo) { g.sfx('power'); g.burst(w === 0 ? 200 : 600, 160, { n: 40, color: [P[w].look.shirt, '#ffffff', '#ffe066'], speed: 6, life: 50, shape: 'square' }); }
      if (S.games[w] >= goal(g) && !g.demo) { S.phase = 'done'; S.phaseT = 80; }
      if (g.demo && S.games[w] >= 3) S.games = [0, 0];
    }
    S.call = callOf(g); S.callT = 80;
  }

  function resetServe(g) {
    const S = g.s;
    S.phase = 'serve'; S.rally = 0;
    S.players.forEach((p, i) => { p.x = p.px = i === S.server ? (i === 0 ? 80 : W - 80) : HOME[i] - p.face * 20; p.y = p.py = GROUND; p.vx = p.vy = 0; p.sw = -1; p.mood = 0; p.onGround = true; });
    resetBallToServer(g);
    S.serveAt = S.frame / 60;
    S.hitT[0] = S.hitT[1] = -1e9;
    for (const A of [S.players[0].brain, S.players[1].brain, S.botA]) if (A) { A.pend = null; A.q.length = 0; A.seen = -1e9; A.plan = null; A.tossAt = -1; A.swingAt = -1; A.jumpAt = -1; A.letGo = null; A.lob = false; A.te = A.H.gauss() * A.terr; A.pe = A.H.gauss(); }
  }

  function finish(g) {
    const S = g.s, [a, b] = S.games;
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
  // הוא רואה את הכדור רק כמו שהיה לפני רגע (Trail / sees; שחקן טוב גם מקדים — expects), ומחזיק מקשים כמו אדם:
  // אחד מ-8 כיוונים (למעלה = קפיצה), עם תיקון בערך כל עשירית שנייה (steer). חבטה של היריב היא הפתעה: הוא עונה
  // עליה רק אחרי זמן תגובה של אדם (answerAt), ועד אז ממשיך בתוכנית הקודמת (חוזר הביתה). את רגע החבטה הוא מנחש
  // מהתמונה שלו, עם טעות עיתוי של אדם — ולכן גם הוא שולח לפעמים כדור לרשת או לאאוט.
  const SEEN_MAX = 1600;
  // כוונון לפי רמה (נמדד מול "אדם רגיל" 0.6 ב-tools/b2c/run.js): טעות עיתוי (פריימים) וטעות ניחוש מיקום (פיקסלים)
  const TUNE = [{ terr: 0.68, perr: 0.68 }, { terr: 0.8, perr: 0.8 }, { terr: 1.6, perr: 1.6 }];   // קל קצת יותר מדויק ממתחיל אמיתי, קשה קצת פחות מגיימר (אחרת ילד כמעט לא מנצח)
  function newBrain(skill, tune) {
    const HB = window.HumanBot;
    if (!HB) return null;
    const H = new HB.Human(skill), s = H.skill, by = (a, b) => a + (b - a) * s;
    tune = tune || { terr: 1, perr: 1 };
    return {
      H, s,
      terr: by(3.6, 1.1) * tune.terr,      // טעות בעיתוי החבטה (פריימים, סטיית תקן)
      perr: by(60, 10) * tune.perr,        // כמה הניחוש לאן הכדור יגיע טועה (פיקסלים, בניחוש של שנייה קדימה)
      pSmash: by(0.15, 0.9), pLob: by(0.05, 0.35), pLetGo: by(0.1, 0.85), home: by(0.5, 0.95),
      want: [0, 0], plan: null, te: 0, pe: 0, swingAt: -1, jumpAt: -1, tossAt: -1, held: { l: false, r: false, j: false, s: false },
      seen: -1e9, q: [], pend: null,
    };
  }

  // איפה הכדור יהיה (הפיזיקה של המשחק) — מהתמונה שהעיניים ראו
  function predict(x, y, vx, vy, n) {
    const out = [];
    let bo = 0;
    for (let k = 1; k <= n; k++) {
      vy += GRAV; x += vx; y += vy;
      if (y > GROUND - BR) { y = GROUND - BR; vy = vy > 1.6 ? -vy * 0.72 : 0; vx *= 0.9; bo++; }
      out.push({ x, y, bo });
      if (bo >= 2) break;
    }
    return out;
  }

  function brainCtrl(g, p, A) {
    const S = g.s, H = A.H, now = S.frame / 60, opp = 1 - p.i;
    const te = S.hitT[opp];
    if (te > A.seen) {
      A.seen = te; A.q.push(te);
      if (!A.pend) A.pend = { at: te, ans: H.answerAt(te, true) };
    }
    let decide = now >= H.nextKeys;
    if (A.pend && now >= A.pend.ans) {
      while (A.q.length && A.q[0] <= now - window.HumanBot.Human.FASTEST) A.q.shift();
      A.pend = A.q.length ? { at: A.q[0], ans: H.answerAt(A.q[0], true) } : null;
      // תשובה להפתעה: ניחוש חדש — טעות עיתוי ומיקום חדשות לכדור הזה
      A.te = H.gauss() * A.terr; A.pe = H.gauss(); A.plan = null; A.letGo = null;
      decide = true;
    }
    // חבטה שכבר יצאה לדרך (פחות מ-0.13 שנ' לפני) — כבר לא משנים אותה
    if (decide && !(A.swingAt >= 0 && A.swingAt - now < 0.13)) plan(g, p, A, now);
    let swing = false;
    if (A.swingAt >= 0 && now >= A.swingAt) { swing = true; A.swingAt = -1; if (A.lob) A.lobUntil = now + 0.16; }
    if (A.tossAt >= 0 && now >= A.tossAt && S.phase === 'serve' && S.server === p.i) { swing = true; A.tossAt = -1; }
    const want = A.want.slice();
    if (A.lob && (A.swingAt >= 0 && A.swingAt - now < 0.05 || now < A.lobUntil)) want[0] = -p.face;
    if (A.jumpAt >= 0 && now >= A.jumpAt) { want[1] = -1; if (!p.onGround) A.jumpAt = -1; }
    const k = H.steer(want, now, decide || want[1] < 0);
    const c = { l: k.x < -0.3, r: k.x > 0.3, j: k.y < -0.3, s: swing, jHit: false, sHit: false };
    c.jHit = c.j && !A.held.j; c.sHit = c.s && !A.held.s;
    A.held = c;
    return c;
  }

  function plan(g, p, A, now) {
    const S = g.s, H = A.H, dir = p.face, b = S.ball;
    const homeX = HOME[p.i];
    // הגשה: נשימה קטנה, זורק, ואז חובט כמו בכל כדור
    if (S.phase === 'serve') {
      A.want = [0, 0];
      if (S.server === p.i && A.tossAt < 0 && p.sw < 0) A.tossAt = now + 0.5 + H.reaction(true) + H.uniform() * 0.6;
      if (S.server !== p.i) A.want = [Math.abs(homeX - p.x) > 10 ? Math.sign(homeX - p.x) : 0, 0];
      return;
    }
    if (S.phase !== 'rally' && S.phase !== 'toss') { A.want = [0, 0]; return; }
    let view = now;
    if (A.pend) view = Math.min(view, A.pend.at - 0.001 + H.seeDelay);
    // הוא רואה את הכדור כמו שהיה לפני רגע (sees), ומשלים בראש את המסלול שלו (כמו כל אדם שמחזיר כדור)
    const bp = H.sees(S.trBall, view);
    const bv = H.seesMoving(S.trBall, view, SEEN_MAX);
    // בן כמה (בפריימים) התמונה שהוא רואה
    const lag = (now - (view - H.seeDelay)) * 60;
    const mine = b.owner !== p.i && (S.phase === 'toss' ? S.server === p.i : true);
    if (!mine || A.pend && S.hitT[1 - p.i] > S.hitT[p.i] && view < A.pend.at + H.seeDelay) {
      // הכדור אצל היריב (או שעוד לא קלטתי שהוא חבט): חוזר הביתה
      const dx = homeX - p.x;
      A.want = [Math.abs(dx) < 14 ? 0 : Math.max(-1, Math.min(1, dx / 40)) * A.home, 0];
      A.swingAt = -1; A.jumpAt = -1;
      return;
    }
    // רגע אחרי חבטה העין עוד לא קלטה לאן הכדור עף (המהירות שהיא מודדת מערבבת לפני ואחרי): מחכה עוד רגע
    const imgT = view - H.seeDelay, lastHit = Math.max(S.hitT[0], S.hitT[1], S.serveAt);
    if (imgT - 0.1 < lastHit + 0.02) return;
    // הגשה: עומד במקום, ומחכה לראות את הכדור יורד לפני שהוא מתזמן את החבטה
    if (S.phase === 'toss' && bv[1] <= 30) { A.want = [0, 0]; A.swingAt = -1; return; }
    // seesMoving מודד את המהירות על פני עשירית שנייה: באמצע הזמן הזה הכדור נפל לאט יותר (כוח המשיכה)
    const path = predict(bp[0], bp[1], bv[0] / 60, bv[1] / 60 + GRAV * 3, 260);
    // כדור שעף לאאוט אצלי: שחקן טוב נותן לו לעבור
    if (A.letGo == null && S.phase === 'rally' && b.bounces === 0 && (bp[0] - NET_X) * dir < -40) {
      const land = path.find(q => q.bo >= 1);
      A.letGo = !!(land && (dir > 0 ? land.x < LB - 30 : land.x > RB + 30) && H.uniform() < A.pLetGo);
    }
    if (A.letGo) { A.want = [0, 0]; A.swingAt = -1; return; }
    // לבחור נקודת פגיעה: מוקדם ככל שאפשר להגיע אליה, אחרי קפיצה אחת אם אפשר
    let best = null;
    const toss = S.phase === 'toss';
    const reachable = (q, k, jump) => {
      if ((q.x - NET_X) * dir > -12) return false;            // רק בצד שלי
      const yc = jump ? GROUND - RC_DY - 92 : GROUND - RC_DY;
      if (toss) return k > 1 && q.y > path[k - 2].y && q.y >= 436 && q.y < 470;   // הגשה: בכדור יורד, בגובה טוב
      if (Math.abs(q.y - yc) > REACH - 10) return false;
      const sx = q.x - dir * RC_DX;
      if (p.i === 0 ? sx < 14 || sx > NET_X - 22 : sx < NET_X + 22 || sx > W - 14) return false;
      const need = Math.abs(sx - p.x) / RUN + (jump ? 20 : 3);
      return need <= k - lag;
    };
    // מבין הנקודות שאפשר להגיע אליהן: הכי נוחה (בגובה המחבט) וקרובה בזמן; קודם מחפש אחרי הקפיצה
    for (let pass = 0; pass < 2 && !best; pass++) {
      let first = -1, score = 1e9;
      for (let k = 0; k < path.length; k++) {
        const q = path[k];
        if (q.bo >= 2 || first >= 0 && k > first + 18) break;
        if (pass === 0 && q.bo === 0 && S.phase === 'rally' && !(b.bounces >= 1)) continue;
        if (!reachable(q, k + 1, false)) continue;
        if (first < 0) first = k;
        const sc = toss ? k : Math.abs(q.y - (GROUND - RC_DY)) + 0.8 * (k - first);
        if (sc < score) { score = sc; best = { k: k + 1, q, jump: false }; }
      }
    }
    // סמאש: כדור גבוה בלי נקודה נוחה למטה, או כדור גבוה ליד הרשת
    if (S.phase === 'rally' && (!best || best.q.bo === 0 && Math.abs(p.x - NET_X) < 230)) {
      for (let k = 0; k < path.length; k++) {
        const q = path[k];
        if (q.bo >= 1) break;
        if (q.y > GROUND - 120) continue;
        if (reachable(q, k + 1, true) && H.uniform() < A.pSmash) { best = { k: k + 1, q, jump: true }; break; }
      }
    }
    if (!best) {
      // הכדור כבר כמעט אצלו: חבטה של הרגע האחרון מהמקום שהוא עומד בו
      const r0 = rc(p);
      for (let k = Math.max(0, Math.floor(lag)); k < Math.min(path.length, lag + 12); k++) {
        const q = path[k];
        if (q.bo >= 2) break;
        if (Math.hypot(q.x - r0.x, q.y - r0.y) < REACH - 8) { if (p.sw < 0) A.swingAt = now + Math.max(0, k + 1 - lag - WIN0) / 60; A.want = [0, 0]; return; }
      }
      // לא מגיע לשום נקודה: רץ לכיוון הנחיתה
      const land = path.find(q => q.bo >= 1) || path[path.length - 1];
      const dx = land.x - dir * RC_DX - p.x;
      A.want = [Math.abs(dx) < 8 || S.phase === 'toss' ? 0 : Math.sign(dx), 0];
      A.swingAt = -1;
      if (g.aiLog) g.aiLog.push({ who: p.i, t: now, none: 1 });
      return;
    }
    // הניחוש של אדם: טועה יותר כשהנקודה רחוקה בזמן
    const errX = A.pe * A.perr * Math.min(1.4, best.k / 60);
    const sx = best.q.x - dir * RC_DX + errX;
    const dx = sx - p.x;
    A.want = [Math.abs(dx) < 7 || S.phase === 'toss' ? 0 : Math.max(-1, Math.min(1, dx / 26)), 0];
    // רגע הפגיעה המושלם: הכדור במרכז המחבט כשחלון הפגיעה נפתח. לוחצים קצת לפני, עם טעות עיתוי של אדם
    if (p.sw < 0) A.swingAt = now + (best.k - lag - WIN0 + A.te) / 60;
    if (g.aiLog) g.aiLog.push({ who: p.i, t: now, k: best.k, lag, swingAt: A.swingAt, q: best.q, sx, px: p.x });
    if (best.jump) A.jumpAt = now + (best.k - lag - 18) / 60; else A.jumpAt = -1;
    // לוב: כשהיריב צמוד לרשת, לפעמים מרים מעליו (ריצה אחורה ברגע החבטה)
    if (A.lobRoll !== S.hitT[1 - p.i]) { A.lobRoll = S.hitT[1 - p.i]; A.lob = !toss && (Math.abs(S.players[1 - p.i].x - NET_X) < 150 && H.uniform() < A.pLob * 2 || H.uniform() < A.pLob * 0.3); }
  }

  // ---------- צעד ----------
  function tick(g) {
    const S = g.s;
    S.frame++;
    for (const p of S.players) { p.px = p.x; p.py = p.y; }
    S.ball.px = S.ball.x; S.ball.py = S.ball.y;
    let c0 = NONE, c1 = NONE;
    const live = S.phase === 'serve' || S.phase === 'toss' || S.phase === 'rally';
    if (live) {
      const botIn = S.botOn && S.botA ? brainCtrl(g, S.players[0], S.botA) : null;
      if (g.demo) { c0 = S.players[0].brain ? brainCtrl(g, S.players[0], S.players[0].brain) : NONE; c1 = S.players[1].brain ? brainCtrl(g, S.players[1], S.players[1].brain) : NONE; }
      else if (g.mode !== '2p') {
        c0 = merge(readCtrl(g, KEYS1P), botIn);
        c1 = S.players[1].brain ? brainCtrl(g, S.players[1], S.players[1].brain) : simpleCpu(g, S.players[1]);
      } else {
        c0 = merge(readCtrl(g, KEYS2P[0]), botIn); c1 = readCtrl(g, KEYS2P[1]);
        if (g.touch) { const t = touchCtrl(g); c0 = merge(c0, t[0]); c1 = merge(c1, t[1]); }
      }
    }
    S.botOn = false;
    updatePlayer(g, S.players[0], c0);
    updatePlayer(g, S.players[1], c1);
    const b = S.ball;
    // הכדור ביד של המגיש
    if (S.phase === 'serve') { const sp = S.players[S.server]; b.x = sp.x + sp.face * 22; b.y = sp.y - 56 + Math.sin(S.frame * 0.12) * 3; }
    else if (S.phase === 'toss' || S.phase === 'rally') ballStep(g);
    else if (S.phase === 'point' || S.phase === 'done') { if (b.live) { b.vy += GRAV; b.x += b.vx; b.y += b.vy; if (b.y > GROUND - BR) { b.y = GROUND - BR; b.vy = b.vy > 1.6 ? -b.vy * 0.6 : 0; b.vx *= 0.85; } } }
    // פגיעה במחבט
    if (S.phase === 'toss' || S.phase === 'rally') {
      for (const p of S.players) {
        if (p.sw < WIN0 || p.sw > WIN1 || p.swDone) continue;
        if (b.owner === p.i || (S.phase === 'toss' && S.server !== p.i)) continue;
        const r = rc(p);
        if (S.phase === 'toss' && b.vy < 0) continue;   // בהגשה חובטים בכדור כשהוא יורד
        if (Math.hypot(b.x - r.x, b.y - r.y) < REACH) shoot(g, p, b);
      }
    }
    S.trBall.remember([b.x, b.y], S.frame / 60);
    for (let i = S.marks.length - 1; i >= 0; i--) if (--S.marks[i].t <= 0) S.marks.splice(i, 1);
    if (S.netShake > 0) S.netShake *= 0.85;
    if (S.crowd > 0) S.crowd--;
    if (S.callT > 0) S.callT--;
    if (S.gameFlash > 0) S.gameFlash--;
    if (S.phase === 'point' && --S.phaseT <= 0) resetServe(g);
    if (S.phase === 'done' && --S.phaseT <= 0) finish(g);
  }

  // בלי HumanBot (לא אמור לקרות): מחשב פשוט שרץ לכדור וחובט
  function simpleCpu(g, p) {
    const S = g.s, b = S.ball, c = Object.assign({}, NONE);
    if (S.phase === 'serve' && S.server === p.i) { c.s = c.sHit = S.frame % 90 === 0; return c; }
    const tx = b.owner === p.i ? HOME[p.i] : b.x - p.face * RC_DX;
    if (tx < p.x - 8) c.l = true; else if (tx > p.x + 8) c.r = true;
    const r = rc(p);
    if (b.owner !== p.i && Math.hypot(b.x - r.x, b.y - r.y) < REACH + 30) c.s = c.sHit = true;
    return c;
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

  function paintBack(ctx, U) {
    const sky = ctx.createLinearGradient(0, 0, 0, 380);
    sky.addColorStop(0, '#3d8fe0'); sky.addColorStop(0.7, '#8cd0ff'); sky.addColorStop(1, '#d4f1ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // שמש ועננים
    const sun = ctx.createRadialGradient(660, 70, 10, 660, 70, 90);
    sun.addColorStop(0, 'rgba(255,250,200,1)'); sun.addColorStop(0.35, 'rgba(255,236,140,.9)'); sun.addColorStop(1, 'rgba(255,236,140,0)');
    ctx.fillStyle = sun; ctx.fillRect(560, -30, 200, 200);
    ctx.fillStyle = '#ffffff';
    for (const [x, y, s] of [[90, 70, 1], [300, 40, 0.7], [470, 95, 0.85]]) {
      ctx.globalAlpha = 0.9; ctx.beginPath();
      for (const [dx, dy, r] of [[0, 0, 20], [24, -10, 24], [50, 0, 19], [24, 7, 20]]) { ctx.moveTo(x + dx * s + r * s, y + dy * s); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); }
      ctx.fill(); ctx.globalAlpha = 1;
    }
    // גבעות ועצים
    ctx.fillStyle = '#8fd27a';
    ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(160, 230, 330, 290); ctx.quadraticCurveTo(520, 240, 800, 285); ctx.lineTo(800, 380); ctx.lineTo(0, 380); ctx.fill();
    for (const [x, y, s] of [[60, 292, 1], [120, 284, 0.8], [690, 276, 1.1], [745, 284, 0.85]]) {
      ctx.fillStyle = '#7a5130'; ctx.fillRect(x - 3 * s, y - 6 * s, 6 * s, 22 * s);
      ctx.fillStyle = '#4ea84a'; U.circle(ctx, x, y - 16 * s, 18 * s); ctx.fill();
      ctx.fillStyle = '#62c45a'; U.circle(ctx, x - 6 * s, y - 22 * s, 10 * s); ctx.fill();
    }
    // יציע עם קהל
    const st = ctx.createLinearGradient(0, 300, 0, 400);
    st.addColorStop(0, '#5b6b8f'); st.addColorStop(1, '#3b4766');
    ctx.fillStyle = st; U.rr(ctx, 150, 300, 500, 104, 10); ctx.fill();
    const r = GK.U.seeded(11), cols = ['#ff6fa5', '#ffd24d', '#4fd1c5', '#ffffff', '#2f80ff', '#ff8a3d', '#9b3bff'];
    for (let row = 0; row < 4; row++) for (let x = 162 + (row % 2) * 8; x < 640; x += 16) {
      if (r() < 0.1) continue;
      const y = 318 + row * 21;
      ctx.fillStyle = cols[(r() * cols.length) | 0]; U.rr(ctx, x - 6, y, 12, 12, 4); ctx.fill();
      ctx.fillStyle = ['#f3c9a0', '#c88b5f', '#8d5a3b', '#f6d2b0'][(r() * 4) | 0]; U.circle(ctx, x, y - 4, 5); ctx.fill();
    }
    // גדר ירוקה מאחורי המגרש
    ctx.fillStyle = '#1f6b4a'; ctx.fillRect(0, 400, W, 34);
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 14) { ctx.beginPath(); ctx.moveTo(x, 400); ctx.lineTo(x + 14, 434); ctx.moveTo(x + 14, 400); ctx.lineTo(x, 434); ctx.stroke(); }
    // המגרש (צבע חימר-סגול בהיר) בפרספקטיבה קטנה
    const court = ctx.createLinearGradient(0, 434, 0, H);
    court.addColorStop(0, '#5fb36a'); court.addColorStop(1, '#3f9450');
    ctx.fillStyle = court; ctx.fillRect(0, 434, W, H - 434);
    ctx.fillStyle = '#4a7fd1';
    ctx.beginPath(); ctx.moveTo(LB + 18, 446); ctx.lineTo(RB - 18, 446); ctx.lineTo(RB + 8, GROUND + 22); ctx.lineTo(LB - 8, GROUND + 22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(LB + 18, 446); ctx.lineTo(RB - 18, 446); ctx.lineTo(RB + 8, GROUND + 22); ctx.lineTo(LB - 8, GROUND + 22); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(200, 446); ctx.lineTo(190, GROUND + 22); ctx.moveTo(600, 446); ctx.lineTo(610, GROUND + 22); ctx.moveTo(200, 484); ctx.lineTo(600, 484); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, GROUND + 22, W, 3);
  }

  function drawNet(ctx, U, shake) {
    const sx = Math.sin(shake) * shake * 0.25;
    ctx.fillStyle = '#e6e6e6'; ctx.fillRect(NET_X - 3, NET_TOP - 10, 6, GROUND - NET_TOP + 26);
    ctx.save(); ctx.translate(sx, 0);
    ctx.fillStyle = 'rgba(20,30,40,.35)'; ctx.fillRect(NET_X - 9, NET_TOP, 18, GROUND - NET_TOP + 16);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
    for (let y = NET_TOP; y < GROUND + 16; y += 6) { ctx.beginPath(); ctx.moveTo(NET_X - 9, y); ctx.lineTo(NET_X + 9, y); ctx.stroke(); }
    for (let x = NET_X - 9; x <= NET_X + 9; x += 6) { ctx.beginPath(); ctx.moveTo(x, NET_TOP); ctx.lineTo(x, GROUND + 16); ctx.stroke(); }
    ctx.fillStyle = '#ffffff'; U.rr(ctx, NET_X - 11, NET_TOP - 4, 22, 7, 3); ctx.fill();
    ctx.restore();
  }

  // חיה עם מחבט. p.face = לאן היא מסתכלת
  function drawAnimal(ctx, U, p, x, y, look, ball, t) {
    const f = p.face, run = Math.sin(p.run) * (p.onGround ? 1 : 0), sq = p.squash || 0;
    // צל
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(x, GROUND + 3, 26 * (1 - Math.min(0.5, (GROUND - y) / 300)), 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.scale(1 + sq * 0.12, 1 - sq * 0.12);
    // רגליים
    ctx.fillStyle = look.dark;
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 9, -16); ctx.rotate(run * 0.5 * s); U.rr(ctx, -5, 0, 10, 17, 5); ctx.fill(); ctx.fillStyle = '#ffffff'; U.rr(ctx, -7 + f * 2, 12, 15, 7, 4); ctx.fill(); ctx.fillStyle = look.dark; ctx.restore(); }
    // גוף עם חולצה
    ctx.fillStyle = look.shorts; U.rr(ctx, -16, -30, 32, 16, 6); ctx.fill();
    const sh = ctx.createLinearGradient(0, -66, 0, -24);
    sh.addColorStop(0, U.shade(look.shirt, 0.18)); sh.addColorStop(1, look.shirt);
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(0, -44, 19, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; U.rr(ctx, -3, -60, 6, 22, 3); ctx.fill();
    // היד האחורית
    ctx.strokeStyle = look.fur; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-f * 12, -52); ctx.lineTo(-f * 22, -38 + run * 4); ctx.stroke();
    // הראש
    const hy = -82;
    // אוזניים
    if (look.kind === 'long') {
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 9 - f * 2, hy - 16); ctx.rotate(s * 0.2 - f * 0.15 + Math.sin(t * 0.08 + s) * 0.05); ctx.fillStyle = look.fur; ctx.beginPath(); ctx.ellipse(0, -18, 7, 21, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = look.inner; ctx.beginPath(); ctx.ellipse(0, -18, 3.5, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    } else if (look.kind === 'point') {
      for (const s of [-1, 1]) { ctx.fillStyle = look.fur; ctx.beginPath(); ctx.moveTo(s * 6, hy - 16); ctx.lineTo(s * 20, hy - 34); ctx.lineTo(s * 22, hy - 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = look.dark; ctx.beginPath(); ctx.moveTo(s * 10, hy - 16); ctx.lineTo(s * 19, hy - 28); ctx.lineTo(s * 19, hy - 13); ctx.closePath(); ctx.fill(); }
    } else if (look.kind === 'round') {
      for (const s of [-1, 1]) { ctx.fillStyle = look.fur; U.circle(ctx, s * 16, hy - 17, 9); ctx.fill(); ctx.fillStyle = look.inner; U.circle(ctx, s * 16, hy - 17, 4.5); ctx.fill(); }
    } else {
      ctx.fillStyle = look.fur; ctx.beginPath(); ctx.ellipse(-f * 3, hy - 24, 4, 8, -0.4 * f, 0, Math.PI * 2); ctx.fill();
    }
    const hg = ctx.createRadialGradient(-6, hy - 8, 4, 0, hy, 25);
    hg.addColorStop(0, U.shade(look.fur, 0.2)); hg.addColorStop(1, look.fur);
    ctx.fillStyle = hg; U.circle(ctx, 0, hy, 22); ctx.fill();
    if (look.muzzle) { ctx.fillStyle = look.muzzle; ctx.beginPath(); ctx.ellipse(f * 7, hy + 7, 12, 9, 0, 0, Math.PI * 2); ctx.fill(); }
    // עיניים שמסתכלות על הכדור
    const ex = ball ? Math.max(-1, Math.min(1, (ball.x - x) / 120)) : f, ey = ball ? Math.max(-1, Math.min(1, (ball.y - (y + hy)) / 120)) : 0;
    for (const s of [-1, 1]) {
      const cx = f * 5 + s * 8, cy = hy - 3;
      if (p.blink > 0 || p.mood === 2) { ctx.strokeStyle = '#222'; ctx.lineWidth = 2.2; ctx.beginPath(); if (p.mood === 2) ctx.arc(cx, cy + 2, 4, Math.PI * 1.1, Math.PI * 1.9); else { ctx.moveTo(cx - 4, cy); ctx.lineTo(cx + 4, cy); } ctx.stroke(); continue; }
      ctx.fillStyle = '#fff'; U.circle(ctx, cx, cy, 5.6); ctx.fill();
      ctx.fillStyle = '#1d1d2b'; U.circle(ctx, cx + ex * 2.2, cy + ey * 2.2, 3.3); ctx.fill();
      ctx.fillStyle = '#fff'; U.circle(ctx, cx + ex * 2.2 + 1, cy + ey * 2.2 - 1.2, 1.1); ctx.fill();
    }
    // אף, לחיים ופה
    if (look.beak) { ctx.fillStyle = look.inner; ctx.beginPath(); ctx.ellipse(f * 14, hy + 6, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = look.kind === 'long' ? '#ff7aa8' : '#2a1a14'; U.circle(ctx, f * 11, hy + 4, 3.2); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,120,150,.35)'; U.circle(ctx, f * 3 - 12, hy + 7, 4.5); ctx.fill(); U.circle(ctx, f * 3 + 14, hy + 7, 4.5); ctx.fill();
    ctx.strokeStyle = '#3a2520'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (p.mood === 1) ctx.arc(f * 8, hy + 16, 4, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(f * 8, hy + 10, 4, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // סרט ראש
    ctx.fillStyle = look.racket; U.rr(ctx, -21, hy - 13, 42, 6, 3); ctx.fill();
    // היד עם המחבט: זווית לפי שלב התנופה
    const u = p.sw < 0 ? -1 : Math.min(1, p.sw / 12);
    let a = u < 0 ? -2.3 + Math.sin(t * 0.07) * 0.05 : -2.6 + u * 3.5;
    if (p.mood === 2) a = -1.6 + Math.sin(t * 0.3) * 0.3;
    const ax = f * 13, ay = -54;
    ctx.save(); ctx.translate(ax, ay); ctx.scale(f, 1); ctx.rotate(a + Math.PI / 2);
    ctx.strokeStyle = look.fur; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14); ctx.stroke();
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -26); ctx.stroke();
    ctx.strokeStyle = look.racket; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(0, -40, 10, 14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); for (let i = -6; i <= 6; i += 4) { ctx.moveTo(i, -52); ctx.lineTo(i, -28); } for (let j = -50; j <= -30; j += 5) { ctx.moveTo(-9, j); ctx.lineTo(9, j); } ctx.stroke();
    ctx.restore();
    // תנועת מחבט
    if (p.sw >= 2 && p.sw <= 12) {
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(ax, ay, 40, f > 0 ? -2.0 : Math.PI + 2.0 - (p.sw / 12) * 2.6, f > 0 ? -2.0 + (p.sw / 12) * 2.6 : Math.PI + 2.0, false); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBall(ctx, U, x, y, fast, vx, vy) {
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(x, GROUND + 3, Math.max(2, 7 - (GROUND - y) / 60), 2.5, 0, 0, Math.PI * 2); ctx.fill();
    if (fast) {
      for (let i = 1; i <= 5; i++) { ctx.globalAlpha = 0.12 * (6 - i); ctx.fillStyle = '#ffe066'; U.circle(ctx, x - vx * i * 0.9, y - vy * i * 0.9, BR - i * 0.6); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    const gr = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, BR + 1);
    gr.addColorStop(0, '#f8ff9a'); gr.addColorStop(1, '#c7e000');
    ctx.fillStyle = gr; U.circle(ctx, x, y, BR); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x - 6, y, 6, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 6, y, 6, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
  }

  function drawScoreboard(g, ctx) {
    const S = g.s, U = g;
    U.rr(ctx, W / 2 - 170, 8, 340, 62, 14); ctx.fillStyle = 'rgba(10,20,40,.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1.5; ctx.stroke();
    const N = g.mode === '2p' ? 5 : goal(g);
    for (const i of [0, 1]) {
      const x0 = i === 0 ? W / 2 - 92 : W / 2 + 92, col = S.players[i].look.shirt;
      g.text(ctx, nameOf(g, i), x0, 25, { size: 15, color: col, weight: 800 });
      const n = Math.min(N, Math.max(N, S.games[i]));
      for (let k = 0; k < n; k++) { U.circle(ctx, x0 - (n - 1) * 8 + k * 16, 50, 5.5); ctx.fillStyle = k < S.games[i] ? '#ffd24d' : 'rgba(255,255,255,.2)'; ctx.fill(); }
      if (S.phase === 'serve' || S.phase === 'toss' || S.phase === 'rally') if (S.server === i) { U.circle(ctx, i === 0 ? W / 2 - 160 : W / 2 + 160, 25, 5); ctx.fillStyle = '#e6ff6e'; ctx.fill(); }
    }
    g.text(ctx, '⁦' + callOf(g) + '⁩', W / 2, 39, { size: 19, color: '#ffffff', weight: 900 });
  }

  function drawScene(g, ctx, alpha) {
    const S = g.s, U = g, t = S.frame;
    layer(ctx, 'back', x => paintBack(x, GK.U));
    // מחיאות כפיים של הקהל
    if (S.crowd > 0) {
      ctx.globalAlpha = Math.min(1, S.crowd / 40) * 0.8;
      for (let i = 0; i < 14; i++) { const x = 170 + i * 33, y = 312 + Math.abs(Math.sin(t * 0.3 + i)) * -8; g.text(ctx, i % 3 ? '👏' : '🎉', x, y, { size: 14 }); }
      ctx.globalAlpha = 1;
    }
    for (const m of S.marks) { ctx.globalAlpha = m.t / 50 * 0.6; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(m.x, GROUND + 2, 9, 3, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    const b = S.ball, lp = (a, c) => a + (c - a) * alpha;
    const bx = lp(b.px, b.x), by = lp(b.py, b.y);
    const P = S.players;
    // סדר ציור: הרחוק יותר מהכדור קודם
    const order = [0, 1];
    for (const i of order) { const p = P[i]; drawAnimal(ctx, U, p, lp(p.px, p.x), lp(p.py, p.y), p.look, { x: bx, y: by }, t); }
    drawNet(ctx, U, S.netShake);
    if (S.phase !== 'over') drawBall(ctx, U, bx, by, b.fast > 0, b.vx, b.vy);
    drawScoreboard(g, ctx);
    if (S.callT > 0 && (S.phase === 'point' || S.phase === 'done' || S.phase === 'serve')) {
      const k = Math.min(1, S.callT / 15);
      g.text(ctx, S.gameFlash > 0 ? g.t('game') + ' · ' + nameOf(g, S.gameWinner) : '⁦' + callOf(g) + '⁩', W / 2, 140, { size: 34, color: S.gameFlash > 0 ? '#ffd24d' : '#ffffff', stroke: 'rgba(0,0,0,.45)', strokeW: 6, alpha: k });
    }
    if (S.phase === 'serve' && !g.demo && (S.server === 0 || g.mode === '2p') && S.frame / 60 - S.serveAt > 0.8) {
      const p = P[S.server];
      g.text(ctx, g.t('serve'), p.x, p.y - 150 + Math.sin(t * 0.12) * 4, { size: 17, color: '#fffbe0', stroke: 'rgba(0,0,0,.5)', strokeW: 4 });
    }
    if (g.mode === '2p' && g.touch) for (const bt of TBTN) {
      U.rr(ctx, bt.x, bt.y, bt.w, bt.h, 14);
      ctx.fillStyle = g.s.tHeld[bt.who + bt.k] ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.28)'; ctx.fill();
      g.text(ctx, bt.lbl, bt.x + bt.w / 2, bt.y + bt.h / 2 + 1, { size: 24, color: '#fff' });
    }
  }

  const TX = {
    he: { perfect: 'מושלם!', title: 'טניס חיות', help: ['חצים או A/D — לזוז, ↑ — לקפוץ, רווח — לחבוט ולהגיש', 'עיתוי! מוקדם = כדור קצר (רשת?), באמצע = עמוק, מאוחר = ארוך (אאוט?)', 'חבטה תוך ריצה אחורה = לוב גבוה. כדור גבוה + קפיצה = סמאש!', '2 שחקנים: שחקן 1 — W A D וחבטה ב-S, שחקן 2 — החצים וחבטה ב-↓'], helpTouch: ['◀ ▶ — לזוז, ⤒ — לקפוץ, 🎾 — לחבוט ולהגיש', 'עיתוי! מוקדם = כדור קצר, באמצע = עמוק, מאוחר = ארוך', 'חבטה תוך ריצה אחורה = לוב. כדור גבוה + קפיצה = סמאש!'], m3: 'נגד המחשב · עד 3', m5: 'נגד המחשב · עד 5', deuce: 'שוויון', adv: 'יתרון ל{n}', out: 'אאוט!', net: 'רשת!', ace: 'אייס!', game: 'גיים', smash: 'סמאש!', serve: 'רווח — הגשה', you: 'אתה', final: 'תוצאה בגיימים', winsOn: 'ניצחונות ברמה {d}: {n}', winsLbl: 'ניצחונות', tally: 'ניצחונות: שחקן 1 — {a} · שחקן 2 — {b}' },
    en: { perfect: 'Perfect!', title: 'Animal Tennis', help: ['Arrows or A/D — move, ↑ — jump, Space — swing and serve', 'Timing! Early = short ball (net?), middle = deep, late = long (out?)', 'Swing while running back = high lob. High ball + jump = smash!', '2 players: player 1 — W A D, swing S; player 2 — arrows, swing ↓'], helpTouch: ['◀ ▶ — move, ⤒ — jump, 🎾 — swing and serve', 'Timing! Early = short ball, middle = deep, late = long', 'Swing while running back = lob. High ball + jump = smash!'], m3: 'Vs computer · to 3', m5: 'Vs computer · to 5', deuce: 'Deuce', adv: 'Advantage {n}', out: 'Out!', net: 'Net!', ace: 'Ace!', game: 'Game', smash: 'SMASH!', serve: 'Space — serve', you: 'You', final: 'Games', winsOn: 'Wins on {d}: {n}', winsLbl: 'Wins', tally: 'Wins: player 1 — {a} · player 2 — {b}' },
    ar: { perfect: 'ممتاز!', title: 'تنس الحيوانات', help: ['الأسهم أو A/D — للتحرك، ↑ — للقفز، المسافة — للضرب والإرسال', 'التوقيت! مبكر = كرة قصيرة (الشبكة؟)، في الوسط = عميقة، متأخر = طويلة (خارج؟)', 'الضرب أثناء الركض للخلف = كرة عالية. كرة عالية + قفزة = ضربة ساحقة!', 'لاعبان: اللاعب 1 — W A D والضرب بـ S، اللاعب 2 — الأسهم والضرب بـ ↓'], helpTouch: ['◀ ▶ — للتحرك، ⤒ — للقفز، 🎾 — للضرب والإرسال', 'التوقيت! مبكر = كرة قصيرة، في الوسط = عميقة، متأخر = طويلة', 'الضرب أثناء الركض للخلف = كرة عالية. كرة عالية + قفزة = ساحقة!'], m3: 'ضد الكمبيوتر · حتى 3', m5: 'ضد الكمبيوتر · حتى 5', deuce: 'تعادل', adv: 'أفضلية لـ{n}', out: 'خارج!', net: 'الشبكة!', ace: 'إرسال ساحق!', game: 'شوط', smash: 'ساحقة!', serve: 'المسافة — إرسال', you: 'أنت', final: 'الأشواط', winsOn: 'الانتصارات في مستوى {d}: {n}', winsLbl: 'الانتصارات', tally: 'الانتصارات: اللاعب 1 — {a} · اللاعب 2 — {b}' },
    es: { perfect: '¡Perfecto!', title: 'Tenis Animal', help: ['Flechas o A/D — moverte, ↑ — saltar, Espacio — golpear y sacar', '¡Tiempo! Pronto = bola corta (¿red?), en medio = profunda, tarde = larga (¿fuera?)', 'Golpe corriendo hacia atrás = globo. Bola alta + salto = ¡remate!', '2 jugadores: jugador 1 — W A D, golpe S; jugador 2 — flechas, golpe ↓'], helpTouch: ['◀ ▶ — moverte, ⤒ — saltar, 🎾 — golpear y sacar', '¡Tiempo! Pronto = corta, en medio = profunda, tarde = larga', 'Golpe corriendo atrás = globo. Bola alta + salto = ¡remate!'], m3: 'Contra la compu · a 3', m5: 'Contra la compu · a 5', deuce: 'Iguales', adv: 'Ventaja {n}', out: '¡Fuera!', net: '¡Red!', ace: '¡Ace!', game: 'Juego', smash: '¡REMATE!', serve: 'Espacio — sacar', you: 'Tú', final: 'Juegos', winsOn: 'Victorias en {d}: {n}', winsLbl: 'Victorias', tally: 'Victorias: jugador 1 — {a} · jugador 2 — {b}' },
    fr: { perfect: 'Parfait !', title: 'Tennis des Animaux', help: ['Flèches ou A/D — bouger, ↑ — sauter, Espace — frapper et servir', 'Le timing ! Tôt = balle courte (filet ?), milieu = profonde, tard = longue (faute ?)', 'Frappe en reculant = lob. Balle haute + saut = smash !', '2 joueurs : joueur 1 — W A D, frappe S ; joueur 2 — flèches, frappe ↓'], helpTouch: ['◀ ▶ — bouger, ⤒ — sauter, 🎾 — frapper et servir', 'Le timing ! Tôt = courte, milieu = profonde, tard = longue', 'Frappe en reculant = lob. Balle haute + saut = smash !'], m3: "Contre l'ordi · en 3", m5: "Contre l'ordi · en 5", deuce: 'Égalité', adv: 'Avantage {n}', out: 'Faute !', net: 'Filet !', ace: 'Ace !', game: 'Jeu', smash: 'SMASH !', serve: 'Espace — servir', you: 'Toi', final: 'Jeux', winsOn: 'Victoires en {d} : {n}', winsLbl: 'Victoires', tally: 'Victoires : joueur 1 — {a} · joueur 2 — {b}' },
    pt: { perfect: 'Perfeito!', title: 'Tênis dos Bichos', help: ['Setas ou A/D — mover, ↑ — pular, Espaço — rebater e sacar', 'Tempo! Cedo = bola curta (rede?), no meio = funda, tarde = longa (fora?)', 'Rebater correndo para trás = balão. Bola alta + pulo = smash!', '2 jogadores: jogador 1 — W A D, rebate S; jogador 2 — setas, rebate ↓'], helpTouch: ['◀ ▶ — mover, ⤒ — pular, 🎾 — rebater e sacar', 'Tempo! Cedo = curta, no meio = funda, tarde = longa', 'Rebater correndo para trás = balão. Bola alta + pulo = smash!'], m3: 'Contra o PC · até 3', m5: 'Contra o PC · até 5', deuce: 'Iguais', adv: 'Vantagem {n}', out: 'Fora!', net: 'Rede!', ace: 'Ace!', game: 'Game', smash: 'SMASH!', serve: 'Espaço — sacar', you: 'Você', final: 'Games', winsOn: 'Vitórias no {d}: {n}', winsLbl: 'Vitórias', tally: 'Vitórias: jogador 1 — {a} · jogador 2 — {b}' },
    ru: { perfect: 'Идеально!', title: 'Звериный теннис', help: ['Стрелки или A/D — бежать, ↑ — прыжок, Пробел — удар и подача', 'Время! Рано = короткий мяч (сетка?), посередине = глубокий, поздно = длинный (аут?)', 'Удар на бегу назад = свеча. Высокий мяч + прыжок = смэш!', '2 игрока: игрок 1 — W A D, удар S; игрок 2 — стрелки, удар ↓'], helpTouch: ['◀ ▶ — бежать, ⤒ — прыжок, 🎾 — удар и подача', 'Время! Рано = короткий, посередине = глубокий, поздно = длинный', 'Удар на бегу назад = свеча. Высокий мяч + прыжок = смэш!'], m3: 'Против компьютера · до 3', m5: 'Против компьютера · до 5', deuce: 'Ровно', adv: 'Больше у: {n}', out: 'Аут!', net: 'Сетка!', ace: 'Эйс!', game: 'Гейм', smash: 'СМЭШ!', serve: 'Пробел — подача', you: 'Ты', final: 'Геймы', winsOn: 'Победы, уровень «{d}»: {n}', winsLbl: 'Победы', tally: 'Победы: игрок 1 — {a} · игрок 2 — {b}' },
    de: { perfect: 'Perfekt!', title: 'Tier-Tennis', help: ['Pfeile oder A/D — laufen, ↑ — springen, Leertaste — schlagen und aufschlagen', 'Timing! Früh = kurzer Ball (Netz?), Mitte = tief, spät = lang (Aus?)', 'Schlag beim Rückwärtslaufen = Lob. Hoher Ball + Sprung = Schmetterball!', '2 Spieler: Spieler 1 — W A D, Schlag S; Spieler 2 — Pfeile, Schlag ↓'], helpTouch: ['◀ ▶ — laufen, ⤒ — springen, 🎾 — schlagen und aufschlagen', 'Timing! Früh = kurz, Mitte = tief, spät = lang', 'Schlag beim Rückwärtslaufen = Lob. Hoher Ball + Sprung = Schmetterball!'], m3: 'Gegen PC · bis 3', m5: 'Gegen PC · bis 5', deuce: 'Einstand', adv: 'Vorteil {n}', out: 'Aus!', net: 'Netz!', ace: 'Ass!', game: 'Spiel', smash: 'SCHMETTERBALL!', serve: 'Leertaste — Aufschlag', you: 'Du', final: 'Spiele', winsOn: 'Siege auf {d}: {n}', winsLbl: 'Siege', tally: 'Siege: Spieler 1 — {a} · Spieler 2 — {b}' },
  };

  GK.register('tennis-duel', {
    w: W, h: H, bg: '#1d4f7a', accent: '#e6ff6e',
    modes: [{ id: 'cpu3', label: 'm3' }, { id: 'cpu5', label: 'm5' }, '2p'],
    diffs: true, diffModes: ['cpu3', 'cpu5'], diffDefault: 0,
    noBest: true,
    touch: [['TL', '◀'], ['TR', '▶'], null, ['TJ', '⤒'], ['TS', '🎾']],
    text: TX,

    init(g) {
      const tally = g.s && g.s.tally ? g.s.tally : [0, 0];
      const HB = window.HumanBot;
      const S = g.s = {
        tally, frame: 0, pts: [0, 0], games: [0, 0], server: 0, phase: 'serve', phaseT: 0, rally: 0,
        players: [newPlayer(0, lookFor(g, 0)), newPlayer(1, lookFor(g, 1))],
        ball: { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, live: false, owner: -1, bounces: 0, fast: 0 },
        marks: [], netShake: 0, crowd: 0, call: '', callT: 0, gameFlash: 0, gameWinner: 0, serveAt: 0,
        hitT: [-1e9, -1e9], botOn: false, botA: null, tHeld: {},
        trBall: HB ? new HB.Trail() : { remember() {}, reset() {}, wasAt() { return [0, 0]; } },
        stats: g.load('stats', { w: [0, 0, 0], l: [0, 0, 0] }),
      };
      if (g.demo) { S.players[0].brain = newBrain(DEMO_SKILL); S.players[1].brain = newBrain(DEMO_SKILL); S.games = [1, 1]; }
      else if (g.mode !== '2p' && HB) S.players[1].brain = newBrain(HB.Human.SKILLS[g.diff] ?? 0.55, TUNE[g.diff]);
      resetServe(g);
      if (g.demo) for (let i = 0; i < 20; i++) tick(g);
    },

    step(g) {
      const S = g.s;
      if (S.phase !== 'over') tick(g);
      if (g.mode !== '2p') g.hud([[g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff]), '#ffd24d'], [g.t('winsLbl'), S.stats.w[g.diff]]]);
      else g.hud([[g.t('p1'), '🏆 ' + S.tally[0], '#ff8fbf'], [g.t('p2'), '🏆 ' + S.tally[1], '#7fb3ff']]);
    },

    idle(g) { if (g.demo && g.s && g.s.players) tick(g); },

    // בוט לבדיקות: "אדם רגיל" (HumanBot ברמה 0.6) משחק את שחקן 1 דרך אותם מקשים כמו אדם
    // (g.botDiff — רק לסימולציות האיזון: מושיב בכיסא של השחקן את המחשב של רמה אחרת)
    bot(g) {
      const S = g.s, HB = window.HumanBot;
      if (!S || !S.players || !HB) return;
      if (!S.botA) S.botA = g.botDiff != null ? newBrain(HB.Human.SKILLS[g.botDiff], TUNE[g.botDiff]) : newBrain(TEST_SKILL);
      S.botOn = true;
    },

    draw(g, ctx, alpha) { if (g.s && g.s.players) drawScene(g, ctx, alpha); },

    cover(ctx, w, h, k) {
      const sx = w / W, sy = h / H;
      ctx.save(); ctx.scale(sx, sy);
      paintBack(ctx, k);
      const p1 = newPlayer(0, LOOKS.bunny), p2 = newPlayer(1, LOOKS.fox);
      p1.x = 250; p1.y = GROUND - 60; p1.sw = 9; p1.onGround = false; p1.mood = 0;
      p2.x = 600; p2.y = GROUND; p2.run = 1.2;
      const ball = { x: 330, y: 380 };
      drawAnimal(ctx, k, p2, p2.x, p2.y, p2.look, ball, 10);
      drawNet(ctx, k, 0);
      drawAnimal(ctx, k, p1, p1.x, p1.y, p1.look, ball, 10);
      ctx.save(); ctx.translate(ball.x, ball.y); ctx.scale(1.6, 1.6); ctx.translate(-ball.x, -ball.y);
      drawBall(ctx, k, ball.x, ball.y, true, 9, -2);
      ctx.restore();
      ctx.restore();
    },
  });
})();
