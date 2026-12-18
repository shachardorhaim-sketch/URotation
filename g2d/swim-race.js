// ============================================================
//  מרוץ שחייה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מבט מלמעלה על בריכה של 25 מטר, 4 מסלולים. חותרים בידיים לסירוגין — אבל בקצב: לחיצה בזמן הנכון
//  (הסמן בירוק) נותנת חתירה חזקה, לחיצות מהירות מדי רק מתיזות מים. נושמים רגע אחרי חתירה,
//  ועושים סלטה ליד הקיר. 3 מרוצים (50, 75, 100 מטר) נגד 3 שחיינים ממוחשבים, או 2 שחקנים.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const LEN = 25;                                  // מטר לאורך בריכה
  const PX0 = 58, PX1 = 742, PXM = (PX1 - PX0) / LEN;
  const PY0 = 140, LANE_H = 80, PY1 = PY0 + LANE_H * 4;
  const laneY = i => PY0 + LANE_H * (i + 0.5);
  const BEAT = 0.5;                               // שניות בין חתירה לחתירה (יד שמאל, יד ימין...)
  const W_PERF = 0.07, W_GOOD = 0.15;             // חלון "מושלם" וחלון "טוב" סביב הקצב (שניות)
  const VMAX = 1.85;                              // מהירות בקצב מושלם (מטר לשנייה)
  const DRAG = 0.3, DRAG_LIN = 0.05;              // התנגדות המים כשלא חותרים (גלישה)
  const AIR_USE = 0.085;                          // כמה אוויר כל חתירה לוקחת
  const BREATH_OK = 0.26;                         // נשימה עד כך אחרי חתירה = "עם היד", כמעט לא מאטה
  const TURN_T = 0.5, BODY = 1.0;                 // סלטה: משך (שנ'), והמרחק מהראש לרגליים אחריה
  const TEST_SKILL = 0.6, DEMO_SKILL = 0.55;
  const RACES = [{ lengths: 2, theme: 'sun' }, { lengths: 3, theme: 'hall' }, { lengths: 4, theme: 'night' }];
  const THEMES = {
    sun: { deck: '#f3e6cf', deck2: '#ead9bb', top: '#8fd3ff', top2: '#5fb7f2', w1: '#4cc3ef', w2: '#1f8fd6', seat: ['#ff6b6b', '#ffd166', '#06d6a0', '#4dabf7'] },
    hall: { deck: '#dde5ee', deck2: '#cdd8e4', top: '#2b4170', top2: '#1d2f55', w1: '#3fb0ee', w2: '#176fc2', seat: ['#4dabf7', '#ffffff', '#ffd43b', '#4dabf7'] },
    night: { deck: '#3b4263', deck2: '#323858', top: '#141a36', top2: '#0c1028', w1: '#36cff3', w2: '#1268b8', seat: ['#9775fa', '#f783ac', '#63e6be', '#ffd43b'], night: true },
  };
  const LOOKS = [
    { cap: '#2f7cf6', suit: '#1a4fb0', skin: '#f2c299', name: 'p1' },
    { cap: '#ff4f6d', suit: '#b52a44', skin: '#c68a5c', name: 'p2' },
    { cap: '#3fc46a', suit: '#23853f', skin: '#e8b48a', name: 'c1' },
    { cap: '#ffb02e', suit: '#c67a0e', skin: '#8d5b3c', name: 'c2' },
    { cap: '#a35cff', suit: '#6b2fc4', skin: '#f5d0b0', name: 'c3' },
  ];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- שחיין ----------
  function newSwimmer(lane, look, human, who) {
    return { lane, look, human, who, x: -0.5, px: -0.5, dir: 1, len: 0, v: 0, phase: 'block', tPh: 0, drive: 0.7,
      lastStroke: -9, lastArm: null, strokeN: 0, air: 1, lastBreath: -9, arms: [-9, -9], q: 1, qT: -9, streak: 0,
      fin: null, place: 0, fs: false, lock: 0, reach: 0, push: 0, turnV: 0, endD: 0, bubT: 0, brain: null, bob: Math.random() * 6 };
  }
  const wallD = sw => (sw.dir > 0 ? LEN - sw.x : sw.x);            // כמה מטר עד הקיר שמולו
  const lastLen = (S, sw) => sw.len >= S.lengths - 1;
  const raceT = S => (S.goT == null ? 0 : S.t - S.goT);

  // איכות החתירה לפי הזמן מהחתירה הקודמת: בקצב = 1, קצת לפני/אחרי = 0.82, מהר מדי = הרבה פחות
  function strokeQ(dt) {
    const e = dt - BEAT;
    if (Math.abs(e) <= W_PERF) return 1;
    if (Math.abs(e) <= W_GOOD) return 0.82;
    if (e < 0) return Math.max(0.08, 0.8 * Math.pow(Math.max(0, dt - 0.12) / (BEAT - W_GOOD - 0.12), 2));
    return 0.7;
  }

  function fb(g, sw, key, color, size) {
    if (!sw.human || g.demo) return;
    g.float(PX0 + sw.x * PXM, laneY(sw.lane) - 30, g.t(key), { color: color || '#ffffff', size: size || 18, life: 50 });
  }

  function stroke(g, sw, arm) {
    const S = g.s, t = S.t;
    if (sw.phase === 'block') {
      if (S.phase === 'race' && t >= sw.lock) { sw.phase = 'dive'; sw.tPh = t; if (sw.human) g.sfx('jump'); }
      else if (S.phase === 'set' && !sw.fs) { sw.fs = true; fb(g, sw, 'wait', '#ffd43b'); if (sw.human) g.sfx('error'); }
      return;
    }
    if (sw.phase !== 'swim' && sw.phase !== 'glide') return;
    let q;
    const dt = t - sw.lastStroke, same = sw.phase === 'swim' && arm === sw.lastArm;
    if (sw.phase === 'glide') { q = 0.85; sw.phase = 'swim'; }
    else if (same) { q = 0.05; fb(g, sw, 'same', '#ff8787'); }
    else if (dt > BEAT * 2.2) q = 0.85;
    else q = strokeQ(dt);
    sw.drive = sw.drive * 0.55 + q * 0.45;
    sw.air = Math.max(0, sw.air - AIR_USE);
    sw.arms[arm === 'L' ? 0 : 1] = t;
    sw.lastStroke = t; sw.lastArm = arm; sw.strokeN++; sw.q = q; sw.qT = t;
    sw.streak = q >= 1 ? sw.streak + 1 : 0;
    if (g.demo) return;
    const x = PX0 + sw.x * PXM, y = laneY(sw.lane) + (arm === 'L' ? -sw.dir : sw.dir) * 14;
    S.rip.push({ x: x - sw.dir * 6, y, r: 4, a: 0.7 });
    if (sw.human) {
      g.burst(x + sw.dir * 4, y, { n: q >= 0.8 ? 5 : 10, color: ['#ffffff', '#bfefff'], speed: q >= 0.8 ? 1.6 : 2.6, life: 18, size: 3 });
      g.noise({ filter: 'bandpass', f: q >= 0.8 ? 1400 : 2600, f2: 500, dur: 0.11, vol: q >= 0.8 ? 0.07 : 0.11, q: 0.8 });
      if (q >= 1) g.tone({ f: 660 + Math.min(8, sw.streak) * 40, dur: 0.05, type: 'triangle', vol: 0.05 });
      else if (q < 0.5 && !same && t - (sw.fbT || 0) > 0.9) { sw.fbT = t; fb(g, sw, 'early', '#ffa94d', 16); }
      if (sw.streak > 0 && sw.streak % 8 === 0) { fb(g, sw, 'streakX', '#7dffb0', 20); g.float(x, laneY(sw.lane) - 52, '×' + sw.streak, { color: '#7dffb0', size: 16 }); }
    }
  }

  function breathe(g, sw) {
    const S = g.s, t = S.t;
    if (sw.phase !== 'swim' || t - sw.lastBreath < 0.45) return;
    const good = t - sw.lastStroke >= 0 && t - sw.lastStroke <= BREATH_OK;
    sw.v *= good ? 0.985 : 0.86;
    if (!good) sw.drive *= 0.9;
    sw.air = 1; sw.lastBreath = t;
    if (sw.human && !g.demo) {
      g.tone({ f: 300, f2: 520, dur: 0.12, type: 'sine', vol: 0.08 });
      if (!good) fb(g, sw, 'breathBad', '#ffd8a8', 15);
    }
  }

  function flip(g, sw) {
    const S = g.s, t = S.t;
    if (sw.phase !== 'swim' && sw.phase !== 'glide') return;
    if (lastLen(S, sw)) return;
    const d = wallD(sw);
    if (d > 4.5) return;                           // רחוק מדי — לא קורה כלום
    // איפה הרגליים יהיו בסוף הסלטה: 0 = בדיוק על הקיר
    sw.endD = d - BODY - sw.v * 0.4;
    sw.turnV = (d - Math.max(0.15, BODY + sw.endD)) / TURN_T;
    sw.phase = 'turn'; sw.tPh = t;
    if (sw.human && !g.demo) g.sfx('whoosh');
  }

  function pushOff(g, sw, v, key, color) {
    const S = g.s;
    sw.dir = -sw.dir;
    sw.x = sw.dir > 0 ? BODY : LEN - BODY;
    sw.v = v; sw.phase = 'glide'; sw.tPh = S.t; sw.len++; sw.lastStroke = -9; sw.lastArm = null;
    if (key) fb(g, sw, key, color, key === 'flipPerfect' ? 20 : 16);
    if (!g.demo) {
      const x = PX0 + (sw.dir > 0 ? 0 : LEN) * PXM;
      S.rip.push({ x, y: laneY(sw.lane), r: 8, a: 0.9 });
      if (sw.human) { g.burst(x, laneY(sw.lane), { n: 16, color: ['#ffffff', '#a5e9ff'], speed: 2.4, life: 24, size: 3 }); g.sfx(key === 'flipPerfect' ? 'power' : 'splash', { p: 1.1 }); }
    }
  }

  function finish(g, sw) {
    const S = g.s;
    sw.phase = 'done'; sw.fin = raceT(S); sw.place = ++S.placeN; sw.v = 0;
    sw.x = sw.dir > 0 ? LEN : 0;
    if (g.demo) return;
    const x = PX0 + sw.x * PXM, y = laneY(sw.lane);
    S.rip.push({ x, y, r: 10, a: 1 });
    if (sw.human) {
      g.sfx(sw.place === 1 ? 'win' : 'score');
      g.burst(x, y, { n: 30, color: ['#ffd24d', '#ffffff', sw.look.cap], speed: 4, life: 36 });
      g.float(x - sw.dir * 50, y - 34, (sw.fin).toFixed(2), { color: '#ffffff', size: 20 });
    }
    const humans = S.sw.filter(s => s.human);
    if (S.phase !== 'race') return;
    if (g.mode === '2p') { if (sw.human) { S.phase = 'end'; S.endT = 100; S.winner = sw; } }
    else if (sw.human || S.placeN >= S.sw.length - 1) {
      // השחקן סיים, או שכל המחשבים סיימו לפניו
      if (!humans[0].fin) { humans[0].place = S.sw.length; }
      S.phase = 'end'; S.endT = 110;
    }
  }

  function swim(g, sw) {
    const S = g.s, t = S.t, dt = 1 / 60;
    sw.px = sw.x;
    switch (sw.phase) {
      case 'block': sw.x = -0.5; return;
      case 'dive': {
        const u = (t - sw.tPh) / 0.5;
        sw.x = lerp(-0.4, 3.0, Math.min(1, u));
        if (u >= 1) { sw.phase = 'glide'; sw.tPh = t; sw.v = 2.5; if (!g.demo) { S.rip.push({ x: PX0 + 3 * PXM, y: laneY(sw.lane), r: 8, a: 1 }); if (sw.human) g.sfx('splash'); } }
        return;
      }
      case 'turn': {
        const u = (t - sw.tPh) / TURN_T;
        sw.x += sw.dir * sw.turnV * dt;
        if (u >= 1) {
          // הרגליים לא הגיעו לקיר: הראש כבר הפוך, נסחפים אחורה עד הקיר (הכיוון מתחלף רק בדחיפה)
          if (sw.endD > 0.3) { sw.reach = sw.endD; sw.x = sw.dir > 0 ? LEN - BODY - sw.reach : BODY + sw.reach; sw.phase = 'reach'; sw.tPh = t; fb(g, sw, 'flipEarly', '#ffa94d', 15); }
          else if (sw.endD < -0.32) pushOff(g, sw, 1.75, 'flipClose', '#ffd43b');
          else pushOff(g, sw, 2.4, 'flipPerfect', '#7dffb0');
        }
        return;
      }
      case 'reach': {
        // הסלטה נגמרה רחוק מהקיר: נסחפים לאט אחורה עד שהרגליים נוגעות, ודוחפים חלש
        sw.reach -= 1.0 * dt;
        sw.x += sw.dir * 1.0 * dt;
        if (sw.reach <= 0) pushOff(g, sw, Math.max(1.3, 2.2 - 0.5 * sw.endD), null);
        return;
      }
      case 'touch':
        if (t - sw.tPh >= 0.75) pushOff(g, sw, 1.5, null);
        return;
      case 'done': return;
    }
    // שחייה וגלישה
    const thrust = sw.phase === 'swim' && t - sw.lastStroke < BEAT * 1.5;
    if (!thrust && sw.phase === 'swim') sw.drive = Math.max(0.3, sw.drive - 0.004);   // מפסיקים לחתור — הקצב נשכח
    if (thrust) {
      const target = VMAX * sw.drive * (sw.air > 0 ? 1 : 0.55);
      sw.v += (target - sw.v) * 1.7 * dt;
    } else sw.v -= ((sw.phase === 'glide' ? 0.65 : 1) * DRAG * sw.v * sw.v + DRAG_LIN * sw.v) * dt;
    sw.v = Math.max(0, sw.v);
    if (sw.phase === 'glide') { sw.air = Math.max(0, sw.air - 0.04 * dt); if (sw.v < 1.15 || t - sw.tPh > 1.4) { sw.phase = 'swim'; } }
    if (sw.air <= 0 && sw.human && !g.demo && t - sw.bubT > 1.2) { sw.bubT = t; fb(g, sw, 'noAir', '#ff8787'); g.sfx('error'); }
    sw.x += sw.dir * sw.v * dt;
    if (wallD(sw) <= 0) {
      sw.x = sw.dir > 0 ? LEN : 0;
      if (lastLen(S, sw)) finish(g, sw);
      else {
        sw.phase = 'touch'; sw.tPh = t; sw.v = 0;
        fb(g, sw, 'bonk', '#ff8787');
        if (sw.human && !g.demo) { g.sfx('bounce'); g.shake(4); }
      }
    }
  }

  // ---------- המחשב שוחה כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = שחיין רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS).
  // הוא מגיב לצפצוף הזינוק בזמן תגובה של אדם (answerAt), ושומר על קצב החתירה כמו אדם: כל חתירה קצת
  // מוקדם או מאוחר (מתחיל ממהר ומפזר יותר), ולפעמים נפילת קשב — חתירה מאוחרת או אותה יד פעמיים (lapse).
  // את המרחק לקיר הוא רואה כמו שהיה לפני רגע (Trail / sees; שחקן טוב גם מקדים — expects), בודק כעשר
  // פעמים בשנייה (loopDue), ולכן מתחיל עושה סלטה מאוחר או מוקדם מדי. נשימה: מתחיל שוכח לנשום עד שנגמר
  // האוויר, ולא תמיד נושם "עם היד".
  // כוונון לפי רמה (נמדד מול "אדם רגיל" 0.6 ב-tools/b2c/swim-run.js, 300 מרוצים לרמה): כמה הוא טועה בקצב
  // ובמרחק. הקל קצת יותר מדויק ממתחיל אמיתי, והקשה קצת פחות מגיימר — אחרת ההבדלים גדולים מדי לילדים.
  const TUNE = [{ err: 0.82 }, { err: 0.95 }, { err: 1.55 }];
  function newBrain(skill, tune) {
    const HB = window.HumanBot;
    if (!HB) return null;
    const H = new HB.Human(skill), s = H.skill, by = (a, b) => a + (b - a) * s;
    tune = tune || { err: 1 };
    return {
      H, s,
      sd: by(0.085, 0.028) * tune.err,       // פיזור הקצב (שניות, סטיית תקן) — שעון פנימי של אדם
      rush: by(-0.05, -0.008) * tune.err,    // מתחיל ממהר קצת
      tsd: by(0.06, 0.02) * tune.err,        // הקצב שלו נודד מאורך לאורך (עייפות, ריכוז)
      tempo: 0,
      breathAt: by(0.15, 0.36),              // כמה אוויר נשאר כשהוא נזכר לנשום
      onBeat: by(0.4, 0.92),                 // כמה פעמים הוא נושם "עם היד"
      turnErr: by(0.55, 0.16) * tune.err,    // טעות בהערכת המרחק לקיר (מטר)
      wait: by(2.15, 1.75),                  // באיזו מהירות הוא מתחיל לחתור אחרי גלישה
      tr: new HB.Trail(), next: null, wrong: false, goAt: null, breathT: null, seenN: -1, turnTgt: null, turnAt: null, lenSeen: -1,
    };
  }

  function brainCtrl(g, sw, A) {
    const S = g.s, H = A.H, t = S.t, out = { L: false, R: false, B: false, T: false };
    const arm = () => { const a = A.wrong && sw.lastArm ? sw.lastArm : sw.lastArm === 'L' ? 'R' : 'L'; out[a] = true; A.next = null; A.wrong = false; };
    if (sw.phase === 'block') {
      if (S.goT != null) { if (A.goAt == null) A.goAt = H.answerAt(S.goT, false); if (t >= A.goAt) out.L = true; }
      return out;
    }
    if (sw.phase !== 'swim' && sw.phase !== 'glide') { A.next = null; A.breathT = null; A.turnAt = null; return out; }
    if (A.lenSeen !== sw.len) { A.lenSeen = sw.len; A.tr.reset(); A.tempo = H.gauss() * A.tsd; A.turnTgt = BODY + 0.4 * 1.7 + H.gauss() * A.turnErr; A.turnAt = null; }
    // סלטה: המרחק לקיר כמו שהוא רואה אותו
    if (!lastLen(S, sw)) {
      A.tr.remember([wallD(sw)], t);
      if (A.turnAt != null) { if (t >= A.turnAt) { out.T = true; A.turnAt = null; A.turnTgt = -99; } }
      else if (A.turnTgt > -50 && H.loopDue(t)) {
        const d = H.expects(A.tr, t, 8)[0];
        if (d <= A.turnTgt) {
          if (H.uniform() < H.lapse * 1.5) A.turnAt = t + H.reaction(false);   // נפילת קשב: מאחר
          else { out.T = true; A.turnTgt = -99; }
        }
      }
    }
    if (sw.phase === 'glide') {
      if (sw.v < A.wait && A.next == null) A.next = t + H.reaction(false) * 0.6;
      if (A.next != null && t >= A.next) arm();
      return out;
    }
    // קצב: החתירה הבאה מתוכננת מהקודמת, עם השעון הפנימי של אדם
    if (A.seenN !== sw.strokeN) {
      A.seenN = sw.strokeN;
      A.next = sw.lastStroke + BEAT + A.rush + A.tempo + H.gauss() * A.sd;
      if (H.uniform() < H.lapse * 0.6) A.next += 0.15 + 0.4 * H.uniform();
      A.wrong = H.uniform() < H.lapse * 0.25;
      if (sw.air < A.breathAt || sw.air <= 0) A.breathT = H.uniform() < A.onBeat ? sw.lastStroke + 0.05 + Math.abs(H.gauss()) * 0.07 : sw.lastStroke + 0.28 + H.uniform() * 0.15;
    }
    if (A.next == null) A.next = t + H.reaction(false);
    if (t >= A.next) arm();
    if (A.breathT != null && t >= A.breathT) { out.B = true; A.breathT = null; }
    return out;
  }
  // בלי HumanBot (לא אמור לקרות): קצב קבוע, נשימה וסלטה פשוטות
  function simpleCtrl(S, sw) {
    const t = S.t, out = { L: false, R: false, B: false, T: false };
    if (sw.phase === 'block') { if (S.goT != null && t > S.goT + 0.3) out.L = true; return out; }
    if (sw.phase !== 'swim' && sw.phase !== 'glide') return out;
    if (sw.phase === 'glide' ? sw.v < 1.9 : t - sw.lastStroke >= BEAT) out[sw.lastArm === 'L' ? 'R' : 'L'] = true;
    if (sw.air < 0.3 && t - sw.lastStroke < 0.1) out.B = true;
    if (!lastLen(S, sw) && wallD(sw) < 1.7) out.T = true;
    return out;
  }

  // ---------- צעד ----------
  const KEYS = {
    one: { L: ['ArrowLeft', 'KeyA'], R: ['ArrowRight', 'KeyD'], B: ['ArrowUp', 'KeyW', 'Space'], T: ['ArrowDown', 'KeyS'] },
    a: { L: ['KeyA'], R: ['KeyD'], B: ['KeyW'], T: ['KeyS'] },
    b: { L: ['ArrowLeft'], R: ['ArrowRight'], B: ['ArrowUp'], T: ['ArrowDown'] },
  };
  function apply(g, sw, c) {
    if (c.L) stroke(g, sw, 'L');
    if (c.R) stroke(g, sw, 'R');
    if (c.B) breathe(g, sw);
    if (c.T) flip(g, sw);
  }

  function tick(g) {
    const S = g.s;
    S.frame++; S.t = S.frame / 60;
    // זינוק: "למקומות" ← "היכון" ← צפצוף
    if (S.phase === 'marks' && S.t >= S.setAt) { S.phase = 'set'; if (!g.demo) g.tone({ f: 520, dur: 0.12, type: 'square', vol: 0.1 }); }
    if (S.phase === 'set' && S.t >= S.goAt) {
      S.phase = 'race'; S.goT = S.t; S.goFx = 50;
      for (const sw of S.sw) sw.lock = sw.fs ? S.t + 0.45 : 0;
      if (!g.demo) g.tone({ f: 1046, dur: 0.4, type: 'square', vol: 0.14 });
    }
    for (const sw of S.sw) {
      let c = null;
      if (sw.human) {
        const ks = g.mode === '2p' ? (sw.who === 0 ? KEYS.a : KEYS.b) : KEYS.one, h = a => a.some(k => g.hit(k));
        c = { L: h(ks.L), R: h(ks.R), B: h(ks.B), T: h(ks.T) };
        if (sw.who === 0 && S.ptrQ.length) { for (const k of S.ptrQ) c[k] = true; S.ptrQ.length = 0; }
        const bA = sw.who === 0 ? S.botA : S.botB;
        if (S.botOn && bA) { const b = brainCtrl(g, sw, bA); for (const k in b) c[k] = c[k] || b[k]; }
      } else if (sw.brain) c = brainCtrl(g, sw, sw.brain);
      else c = simpleCtrl(S, sw);
      if (S.phase !== 'over') apply(g, sw, c);
      swim(g, sw);
      // מטרונום רך בשבילך: תקתוק בדיוק ברגע הנכון לחתירה הבאה
      if (sw.human && !g.demo && sw.phase === 'swim' && sw.lastStroke > 0 && Math.abs(S.t - (sw.lastStroke + BEAT)) < 0.5 / 60) g.tone({ f: 1250, dur: 0.025, vol: 0.035 });
    }
    S.botOn = false;
    for (let i = S.rip.length - 1; i >= 0; i--) { const r = S.rip[i]; r.r += 0.9; r.a -= 0.018; if (r.a <= 0) S.rip.splice(i, 1); }
    if (S.rip.length > 80) S.rip.splice(0, S.rip.length - 80);
    if (S.goFx > 0) S.goFx--;
    const order = S.sw.slice().sort((a, b) => (a.fin != null && b.fin != null ? a.place - b.place : a.fin != null ? -1 : b.fin != null ? 1 : prog(b) - prog(a)));
    order.forEach((s, i) => { s.rank = i + 1; });
    if (S.phase === 'end' && --S.endT <= 0) { if (g.demo) setup(g, (S.race + 1) % RACES.length); else endRace(g); }
    if (g.demo && (S.sw.every(s => s.fin != null) || S.t > 90)) setup(g, (S.race + 1) % RACES.length);
    if (!g.demo && S.phase === 'race' && raceT(S) > 240) { S.phase = 'end'; S.endT = 1; for (const s of S.sw) if (s.human && !s.fin && !s.place) s.place = S.sw.length; }
  }
  const prog = sw => sw.len * LEN + (sw.dir > 0 ? sw.x : LEN - sw.x);

  function endRace(g) {
    const S = g.s;
    S.phase = 'over';
    const fmt = v => v.toFixed(2);
    if (g.mode === '2p') {
      const w = S.winner || S.sw.filter(s => s.human).sort((a, b) => prog(b) - prog(a))[0];
      S.tally[w.who]++;
      g.end({ winner: g.t(w.who === 0 ? 'p1' : 'p2'), score: w.fin != null ? fmt(w.fin) : '—', scoreLabel: g.t('timeLbl'), text: g.t('tally', { a: S.tally[0], b: S.tally[1] }), delay: 600 });
      return;
    }
    const me = S.sw.find(s => s.human), place = me.place || S.sw.length;
    S.simPlace = place;
    const key = g.diff + ':' + S.race;
    if (me.fin != null && (!S.best[key] || me.fin < S.best[key])) { S.best[key] = me.fin; g.save('best', S.best); }
    const text = g.t('placeIs', { n: place, m: S.sw.length }) + (me.fin != null ? ' · ' + g.t('timeLbl') + ' ' + fmt(me.fin) : '');
    if (place < S.sw.length) g.completeLevel(4 - place, { title: place === 1 ? g.t('first') : g.t('placeIs', { n: place, m: S.sw.length }), text, delay: 600 });
    else g.end({ result: 'lose', text, delay: 600 });
  }

  function setup(g, race) {
    const HB = window.HumanBot, prev = g.s || {};
    const R = RACES[race];
    const S = g.s = {
      tally: prev.tally || [0, 0], race, lengths: R.lengths, th: THEMES[R.theme], frame: 0, t: 0, phase: 'marks',
      setAt: g.demo ? 0.5 : 1.3, goAt: (g.demo ? 0.9 : 2.1) + Math.random() * 0.8, goT: null, goFx: 0, sw: [], placeN: 0, rip: [], ptrQ: [],
      botOn: false, botA: null, botB: null, best: g.load('best', {}), endT: 0, winner: null,
    };
    const sk = HB ? HB.Human.SKILLS : [0.2, 0.55, 0.9];
    let lanes;
    if (g.demo) lanes = [[0, 2, false], [1, 3, false], [2, 4, false], [3, 1, false]];
    else if (g.mode === '2p') lanes = [[1, 0, true, 0], [2, 1, true, 1], [0, 2, false], [3, 3, false]];
    else lanes = [[1, 0, true, 0], [0, 2, false], [2, 3, false], [3, 4, false]];
    for (const [lane, look, human, who] of lanes) {
      const sw = newSwimmer(lane, LOOKS[look], human, who);
      if (!human) {
        if (g.demo) sw.brain = newBrain(DEMO_SKILL - 0.15 + lane * 0.1);
        else sw.brain = newBrain(g.mode === '2p' ? sk[1] : sk[g.diff] ?? 0.55, g.mode === '2p' ? TUNE[1] : TUNE[g.diff]);
      }
      S.sw.push(sw);
    }
  }

  // ---------- ציור ----------
  const layers = {};
  function poolLayer(ctx, S) {
    const k = (ctx.getTransform ? ctx.getTransform().a : 1) || 1, key = 'r' + S.race;
    let L = layers[key];
    if (!L || L.k !== k) {
      const c = document.createElement('canvas');
      c.width = Math.round(W * k); c.height = Math.round(H * k);
      const x = c.getContext('2d'); x.scale(k, k); paintPool(x, RACES[S.race].theme, S.race);
      L = layers[key] = { c, k };
    }
    ctx.drawImage(L.c, 0, 0, W, H);
  }

  function paintPool(ctx, themeId, seed) {
    const th = THEMES[themeId], U = GK.U, r = U.seeded(11 + seed * 7);
    // הרצפה מסביב: אריחים
    ctx.fillStyle = th.deck; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = th.deck2;
    for (let y = 104; y < H; y += 24) for (let x = (y / 24) % 2 ? 0 : 24; x < W; x += 48) ctx.fillRect(x, y, 24, 24);
    // יציע עם קהל
    const g1 = ctx.createLinearGradient(0, 0, 0, 104); g1.addColorStop(0, th.top2); g1.addColorStop(1, th.top);
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, 104);
    if (th.night) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { ctx.globalAlpha = 0.3 + r() * 0.6; ctx.fillRect(r() * W, r() * 22, 2, 2); } ctx.globalAlpha = 1; }
    for (let row = 0; row < 4; row++) {
      const y = 30 + row * 18;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, y + 8, W, 6);
      for (let x = 8 + (row % 2) * 9; x < W - 6; x += 18) {
        if (x > 292 && x < 508 && row < 4) continue;   // מקום לשעון
        ctx.fillStyle = th.seat[Math.floor(r() * th.seat.length)]; U.rr(ctx, x - 7, y + 2, 14, 10, 3); ctx.fill();
        if (r() < 0.62) {
          ctx.fillStyle = ['#f2c299', '#c68a5c', '#8d5b3c', '#e8b48a', '#f5d0b0'][Math.floor(r() * 5)]; U.circle(ctx, x, y + 2, 5.5); ctx.fill();
          ctx.fillStyle = ['#3b2a1d', '#1d1410', '#9a5b2a', '#e0b040', '#ff6b6b', '#4dabf7'][Math.floor(r() * 6)]; ctx.beginPath(); ctx.arc(x, y + 1, 5.6, Math.PI, 0); ctx.fill();
        }
      }
    }
    // דגלונים של היציע
    for (let x = 6; x < W; x += 16) { ctx.fillStyle = th.seat[(x / 16 | 0) % th.seat.length]; ctx.beginPath(); ctx.moveTo(x, 104); ctx.lineTo(x + 14, 104); ctx.lineTo(x + 7, 114); ctx.fill(); }
    if (themeId === 'sun') for (const [ux, uy, uc] of [[24, 128, '#ff6b6b'], [776, 128, '#ffd166'], [24, 500, '#06d6a0'], [776, 500, '#4dabf7']]) {
      ctx.fillStyle = 'rgba(0,0,0,.12)'; U.circle(ctx, ux + 4, uy + 5, 20); ctx.fill();
      for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : uc; ctx.beginPath(); ctx.moveTo(ux, uy); ctx.arc(ux, uy, 20, i * Math.PI / 4, (i + 1) * Math.PI / 4); ctx.fill(); }
    }
    if (themeId === 'night') for (const lx of [40, 760]) { const gl = ctx.createRadialGradient(lx, 130, 2, lx, 130, 90); gl.addColorStop(0, 'rgba(255,250,200,.55)'); gl.addColorStop(1, 'rgba(255,250,200,0)'); ctx.fillStyle = gl; ctx.fillRect(lx - 90, 40, 180, 180); }
    // שפת הבריכה
    ctx.fillStyle = '#ffffff'; U.rr(ctx, PX0 - 14, PY0 - 14, PX1 - PX0 + 28, PY1 - PY0 + 28, 10); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fillRect(PX0 - 14, PY1 + 10, PX1 - PX0 + 28, 4);
    // מים
    const gw = ctx.createLinearGradient(0, PY0, 0, PY1); gw.addColorStop(0, th.w1); gw.addColorStop(1, th.w2);
    ctx.fillStyle = gw; ctx.fillRect(PX0, PY0, PX1 - PX0, PY1 - PY0);
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
    for (let x = PX0; x <= PX1; x += 19) { ctx.beginPath(); ctx.moveTo(x, PY0); ctx.lineTo(x, PY1); ctx.stroke(); }
    for (let y = PY0; y <= PY1; y += 19) { ctx.beginPath(); ctx.moveTo(PX0, y); ctx.lineTo(PX1, y); ctx.stroke(); }
    // קו כהה בקרקעית כל מסלול, עם T ליד הקירות
    for (let i = 0; i < 4; i++) {
      const y = laneY(i);
      ctx.fillStyle = 'rgba(10,40,90,.35)';
      ctx.fillRect(PX0 + 2 * PXM, y - 3, PX1 - PX0 - 4 * PXM, 6);
      ctx.fillRect(PX0 + 2 * PXM - 3, y - 14, 6, 28); ctx.fillRect(PX1 - 2 * PXM - 3, y - 14, 6, 28);
      ctx.fillRect(PX0, y - 3, 12, 6); ctx.fillRect(PX1 - 12, y - 3, 12, 6);
    }
    // קווי חבלים (מצופים): אדום ליד הקירות, כחול-לבן באמצע
    for (let i = 0; i <= 4; i++) {
      const y = PY0 + i * LANE_H;
      for (let x = PX0 + 4; x < PX1 - 2; x += 9) {
        const near = x < PX0 + 5 * PXM || x > PX1 - 5 * PXM;
        ctx.fillStyle = near ? ((x / 9 | 0) % 2 ? '#ff4d4d' : '#ffffff') : ((x / 9 | 0) % 3 ? '#2f6fe0' : '#ffffff');
        ctx.beginPath(); ctx.ellipse(x, y, 4.6, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // דגלוני 5 מטר מעל המים
    for (const fx of [PX0 + 5 * PXM, PX1 - 5 * PXM]) {
      ctx.strokeStyle = 'rgba(40,40,60,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(fx, PY0 - 14); ctx.lineTo(fx, PY1 + 14); ctx.stroke();
      for (let y = PY0 - 8; y < PY1 + 8; y += 12) { ctx.fillStyle = ['#ff4d4d', '#ffffff', '#2f6fe0'][(y / 12 | 0) % 3]; ctx.beginPath(); ctx.moveTo(fx, y); ctx.lineTo(fx + 7, y + 5); ctx.lineTo(fx, y + 10); ctx.fill(); }
    }
    // משטחי מגע וקוביות זינוק
    for (let i = 0; i < 4; i++) {
      const y = laneY(i);
      ctx.fillStyle = '#ffe066'; ctx.fillRect(PX0 - 3, y - 26, 4, 52); ctx.fillRect(PX1 - 1, y - 26, 4, 52);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; U.rr(ctx, PX0 - 44, y - 17, 34, 38, 6); ctx.fill();
      ctx.fillStyle = '#e9edf3'; U.rr(ctx, PX0 - 46, y - 19, 34, 38, 6); ctx.fill();
      ctx.fillStyle = '#c9d2de'; U.rr(ctx, PX0 - 40, y - 13, 22, 26, 4); ctx.fill();
      ctx.fillStyle = '#34405a'; ctx.font = '900 15px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), PX0 - 29, y + 1);
    }
  }

  function drawWater(ctx, S, t) {
    // ניצוצות אור שזזים במים
    ctx.save(); ctx.beginPath(); ctx.rect(PX0, PY0, PX1 - PX0, PY1 - PY0); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const y0 = PY0 + 10 + i * 20;
      ctx.beginPath();
      for (let x = PX0; x <= PX1; x += 24) { const y = y0 + Math.sin(x * 0.03 + t * 1.6 + i * 1.7) * 4 + Math.sin(x * 0.011 - t * 0.9 + i) * 3; if (x === PX0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
    }
    for (const r of S.rip) { ctx.strokeStyle = `rgba(255,255,255,${r.a * 0.7})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 1.3, r.r * 0.8, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }

  // שחיין מלמעלה: הראש ב-(x, y), הגוף מאחוריו
  function drawSwimmer(ctx, U, sw, x, y, t, me) {
    const L = sw.look, ph = sw.phase;
    ctx.save(); ctx.translate(x, y);
    if (ph === 'turn') {
      // סלטה: כדור מתגלגל
      const u = clamp((t - sw.tPh) / TURN_T, 0, 1), a = u * Math.PI * 2 * sw.dir;
      ctx.scale(1.2, 1.2);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; U.circle(ctx, 0, 0, 20 + u * 6); ctx.fill();
      ctx.rotate(a);
      ctx.fillStyle = L.suit; U.circle(ctx, 0, 0, 12); ctx.fill();
      ctx.fillStyle = L.skin; U.circle(ctx, 9, 8, 5); ctx.fill(); U.circle(ctx, -9, 8, 5); ctx.fill();
      ctx.fillStyle = L.cap; U.circle(ctx, 0, -11, 8); ctx.fill();
      ctx.restore(); return;
    }
    if ((ph === 'reach' ? -sw.dir : sw.dir) < 0) ctx.scale(-1, 1);
    let sc = 1.22;
    if (ph === 'block') sc = 1.1;
    if (ph === 'dive') { const u = clamp((t - sw.tPh) / 0.5, 0, 1); sc = 1.22 + Math.sin(u * Math.PI) * 0.26; ctx.fillStyle = 'rgba(0,30,60,.25)'; ctx.beginPath(); ctx.ellipse(-14, 10 * Math.sin(u * Math.PI), 26, 8, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.scale(sc, sc);
    const under = ph === 'glide' || ph === 'reach' || (ph === 'dive' && t - sw.tPh > 0.42);
    if (under) ctx.globalAlpha = 0.62;
    // קצף מאחורי הרגליים
    if (ph === 'swim' || ph === 'glide') {
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 4; i++) { const k = (t * 8 + i * 0.7 + sw.bob) % 3; U.circle(ctx, -50 - k * 6, Math.sin(t * 16 + i) * 5, 3.5 + k); ctx.fill(); }
    }
    // רגליים בועטות
    const kick = ph === 'swim' || ph === 'glide' ? Math.sin(t * 15 + sw.bob) * 3 : 0;
    ctx.fillStyle = L.skin;
    U.rr(ctx, -48, -6 + kick, 22, 5, 2.5); ctx.fill();
    U.rr(ctx, -48, 1 - kick, 22, 5, 2.5); ctx.fill();
    // גוף
    ctx.fillStyle = L.skin; ctx.beginPath(); ctx.ellipse(-14, 0, 15, 9.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = L.suit; ctx.beginPath(); ctx.ellipse(-22, 0, 9, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    // ידיים: משיכה מתחת למים ואז חזרה מעל המים קדימה
    const armPos = (i) => {
      const side = i === 0 ? -1 : 1;
      if (ph === 'block' || ph === 'dive' || under) return { hx: 24, hy: side * 5, up: false };
      const e = t - sw.arms[i];
      if (e < 0.32) { const u = e / 0.32; return { hx: lerp(22, -26, u), hy: side * (10 + Math.sin(u * Math.PI) * 4), up: false }; }
      if (e < 0.72) { const u = (e - 0.32) / 0.4; return { hx: lerp(-26, 22, u), hy: side * (12 + Math.sin(u * Math.PI) * 14), up: true }; }
      return { hx: 22, hy: side * 8, up: false };
    };
    for (let i = 0; i < 2; i++) {
      const a = armPos(i), sy = (i === 0 ? -1 : 1) * 8;
      ctx.strokeStyle = a.up ? U.shade(L.skin, 0.15) : U.shade(L.skin, -0.12); ctx.lineWidth = a.up ? 6 : 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-6, sy); ctx.quadraticCurveTo((a.hx - 6) / 2, (sy + a.hy) / 2 + (i === 0 ? -4 : 4), a.hx, a.hy); ctx.stroke();
      ctx.fillStyle = L.skin; U.circle(ctx, a.hx, a.hy, 3.6); ctx.fill();
      if (a.up && !under) { ctx.fillStyle = 'rgba(255,255,255,.7)'; U.circle(ctx, a.hx - 4, a.hy, 2); ctx.fill(); }
    }
    // ראש: כובע ים ומשקפת; בנשימה הפנים מסתובבות הצידה
    const br = t - sw.lastBreath < 0.35;
    ctx.fillStyle = L.cap; U.circle(ctx, 0, 0, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-7, -1.2, 12, 2.4);
    if (br) {
      ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(1, 2, 7.5, -0.2, Math.PI * 0.9); ctx.fill();
      ctx.fillStyle = '#2a2a3a'; U.circle(ctx, 4, 5, 1.6); ctx.fill();
      ctx.fillStyle = 'rgba(220,245,255,.8)'; U.circle(ctx, 10, 12, 3); ctx.fill();
    } else {
      ctx.fillStyle = '#1d2333'; ctx.beginPath(); ctx.ellipse(6, -3.6, 2.6, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, 3.6, 2.6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9be7ff'; U.circle(ctx, 6.6, -4.2, 0.9); ctx.fill(); U.circle(ctx, 6.6, 3, 0.9); ctx.fill();
    }
    if (under) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 3; i++) { U.circle(ctx, -8 - ((t * 30 + i * 9) % 26), Math.sin(t * 5 + i * 2) * 6, 2); ctx.fill(); } }
    if (sw.air <= 0 && ph === 'swim') { ctx.fillStyle = 'rgba(255,120,120,.85)'; for (let i = 0; i < 2; i++) { U.circle(ctx, 12 + i * 5, -10 - ((t * 20 + i * 7) % 14), 2.2); ctx.fill(); } }
    ctx.restore();
    if (me) {
      ctx.fillStyle = sw.look.cap; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x - 7, y - 34); ctx.lineTo(x + 7, y - 34); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  // לוח שליטה של שחקן: קצב, אוויר, קיר
  function drawPanel(g, ctx, sw, x0, w, mouse) {
    const S = g.s, U = GK.U, t = S.t, y0 = 476, h = 116;
    U.rr(ctx, x0, y0, w, h, 14); ctx.fillStyle = 'rgba(16,24,48,.86)'; ctx.fill();
    ctx.fillStyle = sw.look.cap; U.circle(ctx, x0 + 18, y0 + 20, 8); ctx.fill();
    const head = g.mode === '2p' ? g.t(sw.who === 0 ? 'p1' : 'p2') : g.t('you');
    g.text(ctx, head, x0 + 34, y0 + 20, { size: 14, color: '#ffffff', align: 'left' });
    // מד קצב
    const bx = x0 + 16, bw = w - (mouse ? 120 : 32), by = y0 + 40, span = BEAT * 1.7;
    const X = s => bx + clamp(s / span, 0, 1) * bw;
    g.text(ctx, g.t('rhythm'), bx + bw, y0 + 20, { size: 12, color: 'rgba(255,255,255,.6)', align: 'right' });
    U.rr(ctx, bx, by, bw, 16, 8); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
    ctx.fillStyle = 'rgba(255,170,80,.35)'; ctx.fillRect(bx + 4, by + 2, X(BEAT - W_GOOD) - bx - 4, 12);
    ctx.fillStyle = 'rgba(120,230,140,.45)'; ctx.fillRect(X(BEAT - W_GOOD), by + 2, X(BEAT + W_GOOD) - X(BEAT - W_GOOD), 12);
    ctx.fillStyle = '#5cf08a'; ctx.fillRect(X(BEAT - W_PERF), by, X(BEAT + W_PERF) - X(BEAT - W_PERF), 16);
    const active = sw.phase === 'swim' && sw.lastStroke > 0;
    if (active) {
      const e = t - sw.lastStroke, mx = X(e);
      ctx.fillStyle = '#ffffff'; U.rr(ctx, mx - 3, by - 5, 6, 26, 3); ctx.fill();
    }
    // איזו יד הבאה
    const nextArm = sw.lastArm === 'L' ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      const hx = x0 + w / 2 - 22 + i * 44 - (mouse ? 44 : 0), hy = y0 + 20, on = i === nextArm && (sw.phase === 'swim' || sw.phase === 'glide' || sw.phase === 'block');
      U.rr(ctx, hx - 16, hy - 10, 32, 20, 8); ctx.fillStyle = on ? '#ffe066' : 'rgba(255,255,255,.14)'; ctx.fill();
      g.text(ctx, i === 0 ? '◀' : '▶', hx, hy + 1, { size: 13, color: on ? '#3a2a00' : 'rgba(255,255,255,.6)', dir: 'ltr' });
    }
    // הבזק איכות
    const qa = 1 - (t - sw.qT) / 0.5;
    if (qa > 0) { U.rr(ctx, bx - 3, by - 3, bw + 6, 22, 10); ctx.strokeStyle = sw.q >= 1 ? `rgba(92,240,138,${qa})` : sw.q >= 0.8 ? `rgba(200,240,140,${qa})` : `rgba(255,140,100,${qa})`; ctx.lineWidth = 3; ctx.stroke(); }
    // אוויר: בועות
    const ay = y0 + 84;
    g.text(ctx, g.t('air'), bx, ay - 14, { size: 12, color: 'rgba(255,255,255,.6)', align: 'left' });
    const low = sw.air < 0.35, blink = low && Math.floor(t * 5) % 2;
    for (let i = 0; i < 8; i++) {
      const full = sw.air * 8 > i + 0.25;
      ctx.fillStyle = full ? (blink ? '#ff8787' : '#8fe3ff') : 'rgba(255,255,255,.12)';
      U.circle(ctx, bx + 8 + i * 17, ay + 6, 6.5); ctx.fill();
      if (full) { ctx.fillStyle = 'rgba(255,255,255,.7)'; U.circle(ctx, bx + 6 + i * 17, ay + 4, 2); ctx.fill(); }
    }
    // קיר: כמה מטר נשארו, והאזור של סלטה מושלמת
    const wx = bx + 150, ww = bw - 150;
    if (ww > 60) {
      const fin = lastLen(S, sw);
      g.text(ctx, fin ? g.t('last') : g.t('wall'), wx + ww, ay - 14, { size: 12, color: fin ? '#ffe066' : 'rgba(255,255,255,.6)', align: 'right' });
      U.rr(ctx, wx, ay, ww, 12, 6); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
      const M = 5, XW = d => wx + ww - clamp(d / M, 0, 1) * ww;
      if (!fin) {
        const v = Math.max(1.2, sw.v), lo = BODY + v * 0.4 - 0.32, hi = BODY + v * 0.4 + 0.3;
        ctx.fillStyle = '#5cf08a'; ctx.fillRect(XW(hi), ay, XW(lo) - XW(hi), 12);
      }
      ctx.fillStyle = '#ffe066'; ctx.fillRect(wx + ww - 3, ay - 3, 4, 18);
      if (sw.phase === 'swim' || sw.phase === 'glide') { const d = wallD(sw); if (d < M) { ctx.fillStyle = '#ffffff'; U.circle(ctx, XW(d), ay + 6, 6); ctx.fill(); } }
    }
    if (mouse) {
      for (const [bxx, lbl] of [[x0 + w - 78, '💨'], [x0 + w - 32, '↻']]) {
        U.circle(ctx, bxx, y0 + 64, 20); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.stroke();
        g.text(ctx, lbl, bxx, y0 + 65, { size: 20, color: '#ffffff', dir: 'ltr' });
      }
    }
  }
  const ord = (g, n) => g.t('pos' + n);

  function drawScene(g, ctx, alpha) {
    const S = g.s, U = GK.U, t = S.t + alpha / 60;
    poolLayer(ctx, S);
    drawWater(ctx, S, t);
    const order = S.sw.slice().sort((a, b) => (a.human ? 1 : 0) - (b.human ? 1 : 0));
    for (const sw of order) {
      const xm = lerp(sw.px, sw.x, alpha);
      let x = PX0 + xm * PXM, y = laneY(sw.lane);
      if (sw.phase === 'block') x = PX0 - 18;
      if (sw.phase === 'swim') y += Math.sin(t * 6 + sw.bob) * 1.2;
      drawSwimmer(ctx, U, sw, x, y, t, sw.human && !g.demo);
      // מדליה על הקיר לסיום
      if (sw.fin != null) {
        const mx = sw.x > LEN / 2 ? PX1 + 30 : PX0 - 30, my = y;
        ctx.fillStyle = ['#ffd43b', '#dee2e6', '#e8a165', '#9aa6c0'][sw.place - 1] || '#9aa6c0'; U.circle(ctx, mx, my, 15); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
        g.text(ctx, String(sw.place), mx, my + 1, { size: 16, color: '#2a2a3a', weight: 900, dir: 'ltr' });
      }
    }
    // שעון
    U.rr(ctx, 300, 12, 200, 80, 12); ctx.fillStyle = '#11162a'; ctx.fill();
    ctx.strokeStyle = '#3a4570'; ctx.lineWidth = 3; ctx.stroke();
    g.text(ctx, g.t('race' + S.race), 400, 30, { size: 13, color: '#9fb4ff', weight: 700 });
    g.text(ctx, raceT(S).toFixed(1), 400, 58, { size: 28, color: '#ffd43b', weight: 900, dir: 'ltr' });
    if (!g.demo) {
      const hum = S.sw.filter(s => s.human), me = hum[0];
      const ln = Math.min(S.lengths, me.len + 1);
      g.text(ctx, g.t('lenN', { n: ln, m: S.lengths }), 400, 82, { size: 12, color: 'rgba(255,255,255,.75)' });
      hum.forEach(sw => {
        const x0 = g.mode === '2p' ? (sw.who === 0 ? 14 : 506) : 14;
        U.rr(ctx, x0, 22, 130, 52, 12); ctx.fillStyle = 'rgba(16,24,48,.8)'; ctx.fill();
        ctx.fillStyle = sw.look.cap; U.circle(ctx, x0 + 20, 48, 9); ctx.fill();
        g.text(ctx, ord(g, sw.fin != null ? sw.place : sw.rank || 4), x0 + 78, 48, { size: 22, color: '#ffffff', weight: 900 });
      });
      if (g.mode === '2p') { drawPanel(g, ctx, hum[0], 12, 384, false); drawPanel(g, ctx, hum[1], 404, 384, false); }
      else drawPanel(g, ctx, me, 140, 520, !g.touch);
    }
    // זינוק
    if (S.phase === 'marks' || S.phase === 'set') {
      U.rr(ctx, W / 2 - 140, PY0 + 128, 280, 64, 18); ctx.fillStyle = 'rgba(16,24,48,.82)'; ctx.fill();
      g.text(ctx, g.t(S.phase === 'marks' ? 'marks' : 'set'), W / 2, PY0 + 160, { size: 30, color: S.phase === 'set' ? '#ffd43b' : '#ffffff', weight: 900 });
    } else if (S.goFx > 0) {
      g.text(ctx, g.t('go'), W / 2, PY0 + 160, { size: 52, color: '#7dff8a', stroke: 'rgba(0,0,0,.45)', strokeW: 7, weight: 900, alpha: S.goFx / 50 });
    }
  }

  const POS = { he: ['ראשון', 'שני', 'שלישי', 'רביעי'], en: ['1st', '2nd', '3rd', '4th'], ar: ['الأول', 'الثاني', 'الثالث', 'الرابع'], es: ['1.º', '2.º', '3.º', '4.º'], fr: ['1er', '2e', '3e', '4e'], pt: ['1º', '2º', '3º', '4º'], ru: ['1-й', '2-й', '3-й', '4-й'], de: ['1.', '2.', '3.', '4.'] };
  const TX = {
    he: { title: 'מרוץ שחייה', help: ['← / → (או A / D) — חתירה לסירוגין. לחצו בקצב, כשהסמן בפס הירוק', 'לחיצות מהירות מדי רק מתיזות מים ומאטות — הקצב קובע!', '↑ או רווח — נשימה, הכי טוב רגע אחרי חתירה. בלי אוויר מאטים', '↓ (או S) — סלטה ליד הקיר, כשמד הקיר בירוק. באורך האחרון — געו בקיר!', 'עכבר: לחיצה על צד שמאל / ימין = חתירה · מקום ראשון = 3 כוכבים', '2 שחקנים: שחקן 1 — A D W S, שחקן 2 — החצים'], helpTouch: ['◀ ▶ — חתירה לסירוגין, בקצב (או הקשה על צד שמאל / ימין של הבריכה)', '💨 — נשימה רגע אחרי חתירה · ↻ — סלטה ליד הקיר כשהמד בירוק', 'לחיצות מהירות מדי מאטות — הקצב קובע! מקום ראשון = 3 כוכבים'], perfect: 'מושלם!', early: 'מהר מדי!', same: 'אותה יד!', noAir: 'אין אוויר! ↑', breathBad: 'הרמת ראש', flipPerfect: 'סלטה מושלמת!', flipClose: 'קרוב מדי לקיר', flipEarly: 'מוקדם מדי — הרגליים לא הגיעו', bonk: 'בום! שכחתם סלטה', wait: 'חכו לצפצוף!', marks: 'למקומות...', set: 'היכון...', lenN: 'אורך {n} מתוך {m}', last: 'געו בקיר!', placeIs: 'מקום {n} מתוך {m}', first: 'מקום ראשון! 🥇', timeLbl: 'זמן', tally: 'ניצחונות: שחקן 1 — {a} · שחקן 2 — {b}', race0: 'בריכת השמש · 50 מ׳', race1: 'האולם הכחול · 75 מ׳', race2: 'גביע הלילה · 100 מ׳', you: 'אתה', streakX: 'קצב מושלם!', air: 'אוויר', wall: 'קיר', rhythm: 'קצב' },
    en: { title: 'Swim Race', help: ['← / → (or A / D) — stroke with alternate arms. Press in rhythm, when the marker is in the green', 'Pressing too fast just splashes and slows you — rhythm wins!', '↑ or Space — breathe, best right after a stroke. Out of air = slow', '↓ (or S) — flip turn near the wall when the wall meter is green. Last length: touch the wall!', 'Mouse: click the left / right side to stroke · 1st place = 3 stars', '2 players: player 1 — A D W S, player 2 — arrows'], helpTouch: ['◀ ▶ — stroke with alternate arms, in rhythm (or tap the left / right side of the pool)', '💨 — breathe right after a stroke · ↻ — flip turn when the wall meter is green', 'Tapping too fast slows you — rhythm wins! 1st place = 3 stars'], perfect: 'Perfect!', early: 'Too fast!', same: 'Same arm!', noAir: 'Out of air! ↑', breathBad: 'Head up', flipPerfect: 'Perfect flip!', flipClose: 'Too close to the wall', flipEarly: 'Too early — feet missed', bonk: 'Bonk! Forgot to flip', wait: 'Wait for the beep!', marks: 'On your marks...', set: 'Get set...', lenN: 'Length {n} of {m}', last: 'Touch the wall!', placeIs: 'Place {n} of {m}', first: '1st place! 🥇', timeLbl: 'Time', tally: 'Wins: player 1 — {a} · player 2 — {b}', race0: 'Sunny Pool · 50 m', race1: 'Blue Hall · 75 m', race2: 'Night Cup · 100 m', you: 'You', streakX: 'Perfect rhythm!', air: 'Air', wall: 'Wall', rhythm: 'Rhythm' },
    ar: { title: 'سباق السباحة', help: ['← / → (أو A / D) — جدّف بالذراعين بالتناوب. اضغط بإيقاع عندما يكون المؤشر في الأخضر', 'الضغط السريع جداً يرشّ الماء ويبطئك — الإيقاع هو الأهم!', '↑ أو المسافة — تنفّس، الأفضل بعد التجديف مباشرة. بلا هواء تبطئ', '↓ (أو S) — شقلبة قرب الجدار عندما يصبح مقياس الجدار أخضر. في الطول الأخير — المس الجدار!', 'الفأرة: انقر يسار / يمين المسبح للتجديف · المركز الأول = 3 نجوم', 'لاعبان: اللاعب 1 — A D W S، اللاعب 2 — الأسهم'], helpTouch: ['◀ ▶ — جدّف بالتناوب وبإيقاع (أو المس يسار / يمين المسبح)', '💨 — تنفّس بعد التجديف · ↻ — شقلبة عندما يصبح المقياس أخضر', 'الضغط السريع جداً يبطئك — الإيقاع هو الأهم! المركز الأول = 3 نجوم'], perfect: 'ممتاز!', early: 'سريع جداً!', same: 'نفس الذراع!', noAir: 'نفد الهواء! ↑', breathBad: 'رأس مرفوع', flipPerfect: 'شقلبة ممتازة!', flipClose: 'قريب جداً من الجدار', flipEarly: 'مبكر جداً — القدمان لم تصلا', bonk: 'بونك! نسيت الشقلبة', wait: 'انتظر الصافرة!', marks: 'إلى أماكنكم...', set: 'استعد...', lenN: 'الطول {n} من {m}', last: 'المس الجدار!', placeIs: 'المركز {n} من {m}', first: 'المركز الأول! 🥇', timeLbl: 'الوقت', tally: 'الانتصارات: اللاعب 1 — {a} · اللاعب 2 — {b}', race0: 'مسبح الشمس · 50 م', race1: 'القاعة الزرقاء · 75 م', race2: 'كأس الليل · 100 م', you: 'أنت', streakX: 'إيقاع ممتاز!', air: 'هواء', wall: 'جدار', rhythm: 'إيقاع' },
    es: { title: 'Carrera de Natación', help: ['← / → (o A / D) — brazada alterna. Pulsa al ritmo, cuando el marcador esté en verde', 'Pulsar muy rápido solo salpica y te frena — ¡manda el ritmo!', '↑ o Espacio — respira, mejor justo tras una brazada. Sin aire vas lento', '↓ (o S) — voltereta cerca de la pared cuando el medidor esté en verde. Último largo: ¡toca la pared!', 'Ratón: clic a la izquierda / derecha para nadar · 1.er puesto = 3 estrellas', '2 jugadores: jugador 1 — A D W S, jugador 2 — flechas'], helpTouch: ['◀ ▶ — brazada alterna, al ritmo (o toca el lado izquierdo / derecho de la piscina)', '💨 — respira tras una brazada · ↻ — voltereta cuando el medidor esté en verde', 'Pulsar muy rápido te frena — ¡manda el ritmo! 1.er puesto = 3 estrellas'], perfect: '¡Perfecto!', early: '¡Muy rápido!', same: '¡Mismo brazo!', noAir: '¡Sin aire! ↑', breathBad: 'Cabeza arriba', flipPerfect: '¡Voltereta perfecta!', flipClose: 'Muy cerca de la pared', flipEarly: 'Muy pronto — los pies no llegaron', bonk: '¡Bonk! Olvidaste girar', wait: '¡Espera el pitido!', marks: 'En sus marcas...', set: 'Listos...', lenN: 'Largo {n} de {m}', last: '¡Toca la pared!', placeIs: 'Puesto {n} de {m}', first: '¡Primer puesto! 🥇', timeLbl: 'Tiempo', tally: 'Victorias: jugador 1 — {a} · jugador 2 — {b}', race0: 'Piscina del Sol · 50 m', race1: 'Sala Azul · 75 m', race2: 'Copa Nocturna · 100 m', you: 'Tú', streakX: '¡Ritmo perfecto!', air: 'Aire', wall: 'Pared', rhythm: 'Ritmo' },
    fr: { title: 'Course de Natation', help: ['← / → (ou A / D) — bras alternés. Appuie en rythme, quand le curseur est dans le vert', 'Appuyer trop vite éclabousse et ralentit — le rythme gagne !', '↑ ou Espace — respire, idéalement juste après une brassée. Sans air, tu ralentis', '↓ (ou S) — culbute près du mur quand la jauge du mur est verte. Dernière longueur : touche le mur !', 'Souris : clic à gauche / à droite pour nager · 1re place = 3 étoiles', '2 joueurs : joueur 1 — A D W S, joueur 2 — flèches'], helpTouch: ['◀ ▶ — bras alternés, en rythme (ou touche le côté gauche / droit du bassin)', '💨 — respire après une brassée · ↻ — culbute quand la jauge est verte', 'Appuyer trop vite ralentit — le rythme gagne ! 1re place = 3 étoiles'], perfect: 'Parfait !', early: 'Trop vite !', same: 'Même bras !', noAir: "Plus d'air ! ↑", breathBad: 'Tête levée', flipPerfect: 'Culbute parfaite !', flipClose: 'Trop près du mur', flipEarly: 'Trop tôt — pieds dans le vide', bonk: 'Bonk ! Culbute oubliée', wait: 'Attends le bip !', marks: 'À vos marques...', set: 'Prêts...', lenN: 'Longueur {n} sur {m}', last: 'Touche le mur !', placeIs: 'Place {n} sur {m}', first: '1re place ! 🥇', timeLbl: 'Temps', tally: 'Victoires : joueur 1 — {a} · joueur 2 — {b}', race0: 'Piscine Soleil · 50 m', race1: 'Salle Bleue · 75 m', race2: 'Coupe de Nuit · 100 m', you: 'Toi', streakX: 'Rythme parfait !', air: 'Air', wall: 'Mur', rhythm: 'Rythme' },
    pt: { title: 'Corrida de Natação', help: ['← / → (ou A / D) — braçada alternada. Aperte no ritmo, quando o marcador estiver no verde', 'Apertar rápido demais só espirra água e atrasa — o ritmo manda!', '↑ ou Espaço — respire, de preferência logo após uma braçada. Sem ar você fica lento', '↓ (ou S) — cambalhota perto da parede quando o medidor estiver verde. Última piscina: toque a parede!', 'Mouse: clique à esquerda / direita para nadar · 1º lugar = 3 estrelas', '2 jogadores: jogador 1 — A D W S, jogador 2 — setas'], helpTouch: ['◀ ▶ — braçada alternada, no ritmo (ou toque o lado esquerdo / direito da piscina)', '💨 — respire após uma braçada · ↻ — cambalhota quando o medidor estiver verde', 'Apertar rápido demais atrasa — o ritmo manda! 1º lugar = 3 estrelas'], perfect: 'Perfeito!', early: 'Rápido demais!', same: 'Mesmo braço!', noAir: 'Sem ar! ↑', breathBad: 'Cabeça erguida', flipPerfect: 'Cambalhota perfeita!', flipClose: 'Perto demais da parede', flipEarly: 'Cedo demais — os pés não chegaram', bonk: 'Bonk! Esqueceu a virada', wait: 'Espere o apito!', marks: 'Em suas marcas...', set: 'Preparar...', lenN: 'Piscina {n} de {m}', last: 'Toque a parede!', placeIs: '{n}º lugar de {m}', first: '1º lugar! 🥇', timeLbl: 'Tempo', tally: 'Vitórias: jogador 1 — {a} · jogador 2 — {b}', race0: 'Piscina do Sol · 50 m', race1: 'Salão Azul · 75 m', race2: 'Copa da Noite · 100 m', you: 'Você', streakX: 'Ritmo perfeito!', air: 'Ar', wall: 'Parede', rhythm: 'Ritmo' },
    ru: { title: 'Заплыв', help: ['← / → (или A / D) — гребки руками по очереди. Жми в ритм, когда метка в зелёной зоне', 'Слишком частые нажатия — только брызги и потеря скорости. Главное — ритм!', '↑ или Пробел — вдох, лучше сразу после гребка. Без воздуха плывёшь медленнее', '↓ (или S) — кувырок у стенки, когда шкала стенки зелёная. Последний отрезок — коснись стенки!', 'Мышь: клик слева / справа — гребок · 1-е место = 3 звезды', '2 игрока: игрок 1 — A D W S, игрок 2 — стрелки'], helpTouch: ['◀ ▶ — гребки по очереди, в ритм (или касайся левой / правой части бассейна)', '💨 — вдох после гребка · ↻ — кувырок, когда шкала зелёная', 'Слишком частые нажатия тормозят — главное ритм! 1-е место = 3 звезды'], perfect: 'Идеально!', early: 'Слишком часто!', same: 'Та же рука!', noAir: 'Нет воздуха! ↑', breathBad: 'Голова вверх', flipPerfect: 'Идеальный кувырок!', flipClose: 'Слишком близко к стенке', flipEarly: 'Рано — ноги не достали', bonk: 'Бум! Забыл кувырок', wait: 'Жди сигнала!', marks: 'На старт...', set: 'Внимание...', lenN: 'Отрезок {n} из {m}', last: 'Коснись стенки!', placeIs: 'Место {n} из {m}', first: '1-е место! 🥇', timeLbl: 'Время', tally: 'Победы: игрок 1 — {a} · игрок 2 — {b}', race0: 'Солнечный бассейн · 50 м', race1: 'Синий зал · 75 м', race2: 'Ночной кубок · 100 м', you: 'Ты', streakX: 'Идеальный ритм!', air: 'Воздух', wall: 'Стенка', rhythm: 'Ритм' },
    de: { title: 'Schwimmrennen', help: ['← / → (oder A / D) — Arme abwechselnd ziehen. Im Takt drücken, wenn die Marke im Grünen ist', 'Zu schnelles Drücken spritzt nur und bremst — der Takt gewinnt!', '↑ oder Leertaste — atmen, am besten direkt nach einem Zug. Ohne Luft wirst du langsam', '↓ (oder S) — Rollwende an der Wand, wenn die Wandanzeige grün ist. Letzte Bahn: Wand anschlagen!', 'Maus: links / rechts klicken zum Schwimmen · 1. Platz = 3 Sterne', '2 Spieler: Spieler 1 — A D W S, Spieler 2 — Pfeile'], helpTouch: ['◀ ▶ — Arme abwechselnd, im Takt (oder links / rechts ins Becken tippen)', '💨 — atmen nach einem Zug · ↻ — Rollwende, wenn die Anzeige grün ist', 'Zu schnelles Tippen bremst — der Takt gewinnt! 1. Platz = 3 Sterne'], perfect: 'Perfekt!', early: 'Zu schnell!', same: 'Gleicher Arm!', noAir: 'Keine Luft! ↑', breathBad: 'Kopf hoch', flipPerfect: 'Perfekte Wende!', flipClose: 'Zu nah an der Wand', flipEarly: 'Zu früh — Füße verfehlt', bonk: 'Bonk! Wende vergessen', wait: 'Warte auf den Piep!', marks: 'Auf die Plätze...', set: 'Fertig...', lenN: 'Bahn {n} von {m}', last: 'Wand anschlagen!', placeIs: 'Platz {n} von {m}', first: '1. Platz! 🥇', timeLbl: 'Zeit', tally: 'Siege: Spieler 1 — {a} · Spieler 2 — {b}', race0: 'Sonnenbecken · 50 m', race1: 'Blaue Halle · 75 m', race2: 'Nachtpokal · 100 m', you: 'Du', streakX: 'Perfekter Takt!', air: 'Luft', wall: 'Wand', rhythm: 'Takt' },
  };
  for (const l in TX) POS[l].forEach((s, i) => { TX[l]['pos' + (i + 1)] = s; });

  GK.register('swim-race', {
    w: W, h: H, bg: '#1f8fd6', accent: '#8fe3ff',
    modes: ['cpu', '2p'],
    diffs: true, diffModes: ['cpu'], diffDefault: 0,
    levels: RACES.length, levelsOpen: true,
    noBest: true,
    touch: [['KeyA', '◀'], ['KeyD', '▶'], null, ['KeyW', '💨'], ['KeyS', '↻']],
    text: TX,

    init(g) { setup(g, g.demo ? Math.floor(Math.random() * RACES.length) : clamp((g.level || 1) - 1, 0, RACES.length - 1)); },
    step(g) {
      const S = g.s;
      if (S.phase !== 'over') tick(g);
      const b = S.best[g.diff + ':' + S.race];
      g.hud([[g.t('level'), S.race + 1, '#8fe3ff']].concat(g.mode === '2p'
        ? [[g.t('p1'), '🏆 ' + S.tally[0], '#7fb0ff'], [g.t('p2'), '🏆 ' + S.tally[1], '#ff8fa3']]
        : [[g.t('best'), b ? b.toFixed(2) : '—', '#ffd43b'], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]));
    },
    idle(g) { if (g.demo && g.s && g.s.sw) tick(g); },
    onPointer(g, type, p) {
      if (type !== 'down' || !g.s || g.s.phase === 'over') return;
      const S = g.s;
      if (g.mode !== '2p' && !g.touch && p.y > 476) {
        if (Math.hypot(p.x - 582, p.y - 540) < 24) { S.ptrQ.push('B'); return; }
        if (Math.hypot(p.x - 628, p.y - 540) < 24) { S.ptrQ.push('T'); return; }
      }
      S.ptrQ.push(p.x < W / 2 ? 'L' : 'R');
    },

    // בוט לבדיקות: "אדם רגיל" (HumanBot ברמה 0.6) שוחה בשבילך דרך אותם מקשים כמו אדם
    // (g.botDiff — רק לסימולציות האיזון: מושיב במסלול שלך את המחשב של רמה אחרת)
    bot(g) {
      const S = g.s, HB = window.HumanBot;
      if (!S || !S.sw || !HB) return;
      if (!S.botA) S.botA = g.botDiff != null ? newBrain(HB.Human.SKILLS[g.botDiff], TUNE[g.botDiff]) : newBrain(TEST_SKILL);
      if (g.mode === '2p' && !S.botB) S.botB = newBrain(TEST_SKILL);
      S.botOn = true;
    },

    draw(g, ctx, alpha) { if (g.s && g.s.sw) drawScene(g, ctx, alpha); },

    cover(ctx, w, h, k) {
      const sc = w / W;
      ctx.save(); ctx.translate(0, -26 * sc); ctx.scale(sc, sc);
      paintPool(ctx, 'sun', 0);
      const t = 1.37;
      const rip = [];
      const pose = [[0, 13.5, 0.05, 1], [1, 15.2, 0.3, 1], [2, 17.5, 0.55, -1], [3, 12.6, 0.15, 1]];
      const fake = pose.map(([lane, x, ph, dir], i) => {
        const sw = newSwimmer(lane, LOOKS[[2, 0, 3, 4][i]], false, 0);
        sw.phase = 'swim'; sw.x = x; sw.dir = dir; sw.arms = [t - ph, t - ph - 0.5]; sw.lastBreath = i === 2 ? t - 0.1 : -9;
        rip.push({ x: PX0 + sw.x * PXM - dir * 30, y: laneY(lane), r: 14, a: 0.6 });
        return sw;
      });
      drawWater(ctx, { rip }, t);
      k.rr(ctx, 310, 26, 180, 74, 12); ctx.fillStyle = '#11162a'; ctx.fill(); ctx.strokeStyle = '#3a4570'; ctx.lineWidth = 3; ctx.stroke();
      k.text(ctx, k.t('race0'), 400, 44, { size: 14, color: '#9fb4ff', weight: 700 });
      k.text(ctx, '27.4', 400, 76, { size: 34, color: '#ffd43b', weight: 900, dir: 'ltr' });
      fake.forEach(sw => {
        const x = PX0 + sw.x * PXM, y = laneY(sw.lane);
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        for (let i = 0; i < 10; i++) { const a = i * 0.63; GK.U.circle(ctx, x - sw.dir * 10 + Math.cos(a) * 18, y + Math.sin(a) * 16, 2 + (i % 3)); ctx.fill(); }
        drawSwimmer(ctx, k, sw, x, y, t, false);
      });
      ctx.restore();
    },
  });
})();
