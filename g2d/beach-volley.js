// ============================================================
//  כדורעף חופים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  צבי ים מול סרטנים על החול: עד 3 נגיעות לכל צד — חבטת אמה (באמפ), הגבהה (סט) והנחתה (ספייק) בקפיצה ליד הרשת.
//  כדור שנוחת על החול בצד שלך = נקודה ליריב. עד 7 (בהפרש 2).
//  1 על 1 נגד המחשב, 2 על 2 עם שותף-מחשב, או 2 שחקנים על מקלדת אחת.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600, GROUND = 500, NET_X = 400, NET_TOP = 318, BR = 15, GRAV = 0.22;
  const RUN = 4.7, JUMP_V = 11.6, P_G = 0.5;
  const BODY_DY = 40, BODY_R = 30, HAND_DY = 90, REACH = 44, ACT_LEN = 12, WIN0 = 1, WIN1 = 9;
  const TARGET = 7, CAP = 11, MAXV = 15;
  const TEST_SKILL = 0.6, DEMO_SKILL = 0.55;

  const LOOKS = {
    turtle: { kind: 'turtle', main: '#3fae5a', dark: '#23773a', belly: '#f3e3a6', band: '#ff5d8f', skin: '#8fd16a' },
    turtle2: { kind: 'turtle', main: '#2f9fb0', dark: '#1b6d7a', belly: '#f3e3a6', band: '#ffd24d', skin: '#7fd0b8' },
    crab: { kind: 'crab', main: '#ff6b4a', dark: '#c4402a', belly: '#ffc2a8', band: '#2f80ff', skin: '#ff8a6a' },
    crab2: { kind: 'crab', main: '#ff9f3a', dark: '#c46d14', belly: '#ffe0b0', band: '#9b3bff', skin: '#ffb36a' },
  };
  const team2 = g => g.mode === 'cpu2';

  const KEYS1P = { l: ['ArrowLeft', 'KeyA', 'TL'], r: ['ArrowRight', 'KeyD', 'TR'], j: ['ArrowUp', 'KeyW', 'TJ'], a: ['Space', 'ArrowDown', 'KeyS', 'KeyX', 'Enter', 'TA'] };
  const KEYS2P = [
    { l: ['KeyA'], r: ['KeyD'], j: ['KeyW'], a: ['KeyS', 'Space'] },
    { l: ['ArrowLeft'], r: ['ArrowRight'], j: ['ArrowUp'], a: ['ArrowDown', 'Enter', 'NumpadEnter', 'Slash', 'ShiftRight'] },
  ];
  const TBTN = [
    { who: 0, k: 'l', x: 8, lbl: '◀' }, { who: 0, k: 'r', x: 70, lbl: '▶' }, { who: 0, k: 'j', x: 150, lbl: '⤒' }, { who: 0, k: 'a', x: 212, lbl: '🏐' },
    { who: 1, k: 'a', x: W - 270, lbl: '🏐' }, { who: 1, k: 'j', x: W - 208, lbl: '⤒' }, { who: 1, k: 'l', x: W - 128, lbl: '◀' }, { who: 1, k: 'r', x: W - 66, lbl: '▶' },
  ].map(b => Object.assign(b, { y: GROUND + 34, w: 58, h: 58 }));
  const NONE = { l: false, r: false, j: false, a: false, jHit: false, aHit: false };

  // ---------- מצב ----------
  function newPlayer(i, side, x, look, front) {
    return { i, side, x, y: GROUND, px: x, py: GROUND, vx: 0, vy: 0, onGround: true, face: side === 0 ? 1 : -1, look, front,
      act: -1, actDone: false, toNet: false, run: 0, squash: 0, mood: 0, blink: 0, brain: null, human: false, homeX: x };
  }
  const hand = p => ({ x: p.x + p.face * 6, y: p.y - HAND_DY });

  function readCtrl(g, map) {
    const any = a => a.some(c => g.key(c)), anyHit = a => a.some(c => g.hit(c));
    return { l: any(map.l), r: any(map.r), j: any(map.j), a: any(map.a), jHit: anyHit(map.j), aHit: anyHit(map.a) };
  }
  const merge = (a, b) => (b ? { l: a.l || b.l, r: a.r || b.r, j: a.j || b.j, a: a.a || b.a, jHit: a.jHit || b.jHit, aHit: a.aHit || b.aHit } : a);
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
    const serving = S.phase === 'serve' && S.servePl === p;
    const want = serving ? 0 : (c.r ? 1 : 0) - (c.l ? 1 : 0);
    p.vx += (want * RUN - p.vx) * (p.onGround ? 0.38 : 0.2);
    p.toNet = want === p.face;
    if ((c.jHit || c.j) && p.onGround && !serving) { p.vy = -JUMP_V; p.onGround = false; p.squash = -0.6; g.sfx('jump', { p: 0.8 + p.i * 0.08 }); }
    p.vy += P_G;
    p.x += p.vx; p.y += p.vy;
    if (p.y >= GROUND) { if (!p.onGround && p.vy > 4) { p.squash = 0.7; if (!g.demo) g.burst(p.x, GROUND, { n: 5, color: '#f3d98a', speed: 1.4, life: 16, gravity: 0.1, dir: -Math.PI / 2, spread: 2.4 }); } p.y = GROUND; p.vy = 0; p.onGround = true; } else p.onGround = false;
    const lo = p.side === 0 ? 22 : NET_X + 26, hi = p.side === 0 ? NET_X - 26 : W - 22;
    if (p.x < lo) { p.x = lo; p.vx = 0; } if (p.x > hi) { p.x = hi; p.vx = 0; }
    if (Math.abs(p.vx) > 0.6 && p.onGround) p.run += Math.abs(p.vx) * 0.09;
    if (c.aHit && p.act < 0) {
      if (serving) serve(g, p);
      else { p.act = 0; p.actDone = false; }
    }
    if (p.act >= 0 && ++p.act > ACT_LEN) p.act = -1;
    p.squash *= 0.8;
    if (p.blink > 0) p.blink--; else if (Math.random() < 0.006) p.blink = 8;
  }

  // מהירות לכדור שיעלה בקשת ויירד לגובה yEnd ב-xEnd, עם שיא בגובה apexY (או מעליו)
  function lobTo(b, xEnd, yEnd, apexY) {
    const up = Math.max(30, b.y - apexY);
    const vy0 = -Math.sqrt(2 * GRAV * up);
    const down = Math.max(0, yEnd - apexY);
    const t = (-vy0) / GRAV + Math.sqrt(2 * down / GRAV);
    b.vx = (xEnd - b.x) / Math.max(10, t); b.vy = vy0;
  }

  function serve(g, p) {
    const S = g.s, b = S.ball, dir = p.face;
    const m = S.meter;   // 0..1 — המד: באמצע = עמוק וטוב, בקצוות = קצר (רשת?) או ארוך
    const D = 110 + m * 250;
    b.x = p.x + dir * 18; b.y = p.y - 70;
    lobTo(b, NET_X + dir * D, GROUND - BR, 120 + Math.abs(m - 0.5) * 120);
    b.live = true; b.lastSide = p.side; b.lastPl = p; b.touches = 0;
    S.phase = 'rally'; S.touchT[p.side] = S.frame / 60;
    S.rally = 0;
    g.sfx('bounce', { p: 1.3 }); g.sfx('whoosh');
  }

  // נגיעה רצונית בכדור (לחיצה על כפתור הפעולה כשהכדור ליד הידיים)
  function playBall(g, p, b) {
    const S = g.s, dir = p.face, hd = hand(p);
    const n = b.lastSide === p.side ? b.touches : 0;       // כמה נגיעות כבר היו בצד שלי
    const offX = (b.x - hd.x) * dir, offY = b.y - hd.y;     // + = הכדור לפני הידיים (לכיוון הרשת) / נמוך מהן
    const sloppy = (Math.abs(offX) + Math.abs(offY) * 0.6) / REACH;   // 0 = מרכז הידיים, 1 = קצה
    let kind;
    if (!p.onGround && Math.abs(p.x - NET_X) < 210 && b.y < NET_TOP + 30) {
      kind = 'spike';
      const D = 200 + (hd.y - b.y) * 2.2 - offX * 1.6 + (Math.random() - 0.5) * 110;
      const vxA = 13, landX = NET_X + dir * Math.max(50, Math.min(370, D));
      const t = Math.max(8, Math.abs(landX - b.x) / vxA);
      const tn = Math.max(1, Math.abs(NET_X - b.x) / vxA);
      // יורד אל נקודת הנחיתה, אבל לא נמוך מדי מעל הרשת (חבטה נמוכה מדי עדיין תיתקע ברשת)
      b.vx = dir * vxA; b.vy = Math.min((GROUND - BR - b.y - GRAV * t * (t + 1) / 2) / t, (NET_TOP - BR - 10 - b.y - GRAV * tn * (tn + 1) / 2) / tn);
      b.fast = 40;
    } else if (n >= 2 || p.toNet || !p.onGround) {
      kind = 'over';
      const D = 210 - offX * 2.2 + (Math.random() - 0.5) * 50 + sloppy * (Math.random() - 0.5) * 120;
      lobTo(b, NET_X + dir * Math.max(60, Math.min(380, D)), GROUND - BR, Math.min(b.y - 60, NET_TOP - 90 - Math.random() * 60));
    } else {
      // באמפ (נגיעה ראשונה) או סט (שנייה): הכדור עולה גבוה ונופל ליד הרשת, אצלי
      kind = n === 0 ? 'bump' : 'set';
      const near = n === 0 ? 120 : 62;
      const tx = NET_X - dir * near - offX * 2.4 + (Math.random() - 0.5) * 30 * (0.4 + sloppy);
      lobTo(b, tx, GROUND - HAND_DY - (n === 0 ? 0 : 130), (n === 0 ? 170 : 120) + offY * 0.8 + (Math.random() - 0.5) * 30 * sloppy);
      b.vy = Math.max(b.vy, -11);
    }
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAXV && kind !== 'spike') { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
    p.actDone = true;
    touch(g, p, b);
    if (kind === 'spike') {
      g.sfx('shoot', { p: 0.9 }); g.sfx('hit');
      if (!g.demo) { g.shake(6); g.float(b.x, b.y - 30, g.t('spike'), { color: '#ffd24d', size: 28 }); g.burst(b.x, b.y, { n: 20, color: ['#ffffff', '#ffe066', '#ff9f3a'], speed: 5, life: 24 }); }
    } else {
      g.tone({ f: kind === 'set' ? 520 : 360, f2: kind === 'set' ? 700 : 260, dur: 0.08, type: 'triangle', vol: 0.22 });
      if (!g.demo) { g.burst(b.x, b.y, { n: 8, color: ['#ffffff', '#ffe58a'], speed: 2.4, life: 16 }); if (sloppy < 0.25) g.float(b.x, b.y - 28, g.t(kind), { color: '#e6fff4', size: 17 }); }
    }
  }

  // נגיעה רצונית נספרת (עד 3 — השלישית תמיד עוברת לצד השני); פגיעה בגוף לא נספרת, כדי שלא ייפסלו בטעות
  function touch(g, p, b, body) {
    const S = g.s;
    if (b.lastSide !== p.side) { b.touches = 0; b.lastSide = p.side; }
    if (!body) b.touches++;
    b.lastPl = p;
    S.touchT[p.side] = S.frame / 60;
    S.rally++;
  }

  function ballStep(g) {
    const S = g.s, b = S.ball;
    b.vy += GRAV;
    if (b.fast > 0) b.fast--;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) / 6));
    for (let k = 0; k < n; k++) {
      b.x += b.vx / n; b.y += b.vy / n;
      if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx) * 0.7; g.sfx('bounce', { p: 0.8 }); }
      if (b.x > W - BR) { b.x = W - BR; b.vx = -Math.abs(b.vx) * 0.7; g.sfx('bounce', { p: 0.8 }); }
      if (b.y < -400) b.vy = Math.max(b.vy, 0);
      // הרשת: עמוד בעובי 6 עם כבל עליון עגול
      if (b.y > NET_TOP && Math.abs(b.x - NET_X) < BR + 3) {
        b.x = NET_X + (b.x < NET_X ? -1 : 1) * (BR + 3); b.vx = -b.vx * 0.35;
        S.netShake = 12; g.tone({ f: 150, f2: 90, dur: 0.12, vol: 0.16 });
        if (!g.demo && !b.netted && S.phase === 'rally') { b.netted = true; g.float(NET_X, NET_TOP - 34, g.t('net'), { color: '#ff7a7a', size: 24 }); }
      } else {
        const dx = b.x - NET_X, dy = b.y - NET_TOP, d = Math.hypot(dx, dy);
        if (d < BR + 4) {
          const nx = d > 0.01 ? dx / d : 0, ny = d > 0.01 ? dy / d : -1;
          b.x = NET_X + nx * (BR + 4); b.y = NET_TOP + ny * (BR + 4);
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; S.netShake = 10; g.tone({ f: 420, f2: 300, dur: 0.08, vol: 0.12 }); }
        }
      }
      // נגיעה בגוף (בלי לחיצה): הכדור קופץ מהשחקן — כך גם חוסמים ליד הרשת
      if (S.phase === 'rally') for (const p of S.players) {
        const cx = p.x, cy = p.y - BODY_DY, dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), min = BODY_R + BR;
        if (d >= min) continue;
        const nx = d > 0.01 ? dx / d : 0, ny = d > 0.01 ? dy / d : -1;
        b.x = cx + nx * min; b.y = cy + ny * min;
        const rvx = b.vx - p.vx, rvy = b.vy - p.vy, vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          b.vx -= 1.35 * vn * nx; b.vy -= 1.35 * vn * ny;   // ראש/שריון רך: הכדור קופץ חלש ונופל — צריך ידיים כדי להחזיק אותו באוויר
          if (S.lastBodyF !== S.frame || S.lastBodyP !== p) { touch(g, p, b, true); g.sfx('bounce', { p: 1.1 }); }
          S.lastBodyF = S.frame + 1; S.lastBodyP = p;
        }
      }
      if (b.y > GROUND - BR) {
        b.y = GROUND - BR;
        if (S.phase === 'rally') { landed(g, b); return; }
        b.vy = b.vy > 1.5 ? -b.vy * 0.45 : 0; b.vx *= 0.7;
      }
    }
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAXV * 1.2) { b.vx *= MAXV * 1.2 / sp; b.vy *= MAXV * 1.2 / sp; }
    b.rot += b.vx * 0.05;
    // כדור שנתקע (למשל בין ראש לרשת) — נופל ונחשב כנחיתה בצד שבו הוא נמצא
    if (S.phase === 'rally') { S.still = Math.hypot(b.vx, b.vy) < 0.6 ? (S.still || 0) + 1 : 0; if (S.still > 70) { S.still = 0; landed(g, b); } }
  }

  function landed(g, b) {
    const S = g.s;
    const side = b.x < NET_X ? 0 : 1;
    g.sfx('splash');
    if (!g.demo) g.burst(b.x, GROUND, { n: 16, color: ['#f3d98a', '#e9c46a', '#fff1c1'], speed: 3, life: 26, gravity: 0.15, dir: -Math.PI / 2, spread: 2.2 });
    S.marks.push({ x: b.x, t: 90 });
    point(g, 1 - side, 'land');
  }

  function point(g, w, why) {
    const S = g.s;
    if (S.phase !== 'rally') return;
    S.phase = 'point'; S.phaseT = 90;
    S.score[w]++;
    S.serveSide = w;
    for (const p of S.players) p.mood = p.side === w ? 2 : 1;
    if (!g.demo) { g.sfx(w === 0 || g.mode === '2p' ? 'score' : 'error'); S.crowd = 80; }
    const [a, c] = S.score;
    if ((Math.max(a, c) >= TARGET && Math.abs(a - c) >= 2) || Math.max(a, c) >= CAP) {
      if (g.demo) S.score = [0, 0];
      else { S.phase = 'done'; S.phaseT = 90; if (!g.demo) g.sfx('power'); }
    }
  }

  function resetServe(g) {
    const S = g.s;
    S.phase = 'serve'; S.rally = 0;
    // בכל צד המגישים מתחלפים בתורם (ב-2 על 2)
    const team = S.players.filter(p => p.side === S.serveSide);
    S.serveIdx[S.serveSide] = (S.serveIdx[S.serveSide] + 1) % team.length;
    S.servePl = team[S.serveIdx[S.serveSide]];
    for (const p of S.players) { p.x = p.px = p.homeX; p.y = p.py = GROUND; p.vx = p.vy = 0; p.act = -1; p.mood = 0; p.onGround = true; }
    const sp = S.servePl;
    sp.x = sp.px = sp.side === 0 ? 50 : W - 50;
    const b = S.ball;
    b.x = b.px = sp.x + sp.face * 18; b.y = b.py = GROUND - 70; b.vx = b.vy = 0; b.touches = 0; b.lastSide = sp.side; b.lastPl = null; b.netted = false; b.fast = 0;
    S.trBall.reset();
    S.serveAt = S.frame / 60; S.meter = 0; S.meterT = Math.random() * 6;
    S.touchT[0] = S.touchT[1] = -1e9;
    for (const p of S.players) if (p.brain) resetBrain(p.brain);
    if (S.botA) resetBrain(S.botA);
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
  // הוא רואה את הכדור רק כמו שהיה לפני רגע (Trail / sees) ומשלים בראש את הקשת שלו, מחזיק מקשים כמו אדם
  // (8 כיוונים, למעלה = קפיצה, תיקון כעשר פעמים בשנייה — steer), ונגיעה של היריב היא הפתעה שהוא עונה עליה
  // רק אחרי זמן תגובה של אדם (answerAt). את המקום מתחת לכדור ואת רגע הלחיצה הוא מנחש עם טעות של אדם —
  // מתחיל מחזיר בעיקר "מעבר לרשת" ולא מנסה הנחתות; שחקן טוב בונה באמפ-סט-ספייק.
  const SEEN_MAX = 1500;
  // כוונון לפי רמה (נמדד מול "אדם רגיל" 0.6 ב-tools/b2c/run.js, 200 משחקים): טעות עיתוי, טעות מיקום ותוספת לזמן התגובה.
  // בלי הכוונון הקשה ניצח כמעט תמיד — בכדורעף כל נקודה מכריעה, אז הבדל קטן בתגובה מצטבר מהר. תוצאה: 77% / 50% / 31%
  const TUNE = [{ terr: 0.7, perr: 0.7, react: -0.03 }, { terr: 1, perr: 1, react: 0.01 }, { terr: 1, perr: 1, react: 0.052 }];
  function newBrain(skill, tune) {
    const HB = window.HumanBot;
    if (!HB) return null;
    const H = new HB.Human(skill), s = H.skill, by = (a, b) => a + (b - a) * s;
    tune = tune || { terr: 1, perr: 1 };
    return {
      H, s,
      terr: by(3.2, 1.0) * tune.terr,       // טעות בעיתוי הלחיצה (פריימים)
      perr: by(34, 6) * tune.perr,          // טעות במקום מתחת לכדור (פיקסלים)
      pBuild: by(0.6, 0.8),               // כמה הוא בונה התקפה (באמפ → סט) במקום להעביר מיד
      pSpike: by(0.5, 0.7),
      react: tune.react || 0,               // תוספת לזמן התגובה (שניות) — כוונון הרמה                // כמה הוא מנסה הנחתה כשיש הגבהה טובה ליד הרשת
      want: [0, 0], tx: null, te: 0, pe: 0, actAt: -1, jumpAt: -1, toNet: false, serveAt: -1, serveM: 0.5,
      held: { l: false, r: false, j: false, a: false }, seen: -1e9, q: [], pend: null, plan: null,
    };
  }
  function resetBrain(A) {
    A.pend = null; A.q.length = 0; A.seen = -1e9; A.actAt = -1; A.jumpAt = -1; A.serveAt = -1; A.plan = null;
    A.te = A.H.gauss() * A.terr; A.pe = A.H.gauss();
  }

  function predict(x, y, vx, vy, n) {
    const out = [];
    for (let k = 1; k <= n; k++) {
      vy += GRAV; x += vx; y += vy;
      if (x < BR) { x = BR; vx = Math.abs(vx) * 0.7; } else if (x > W - BR) { x = W - BR; vx = -Math.abs(vx) * 0.7; }
      if (y > NET_TOP && Math.abs(x - NET_X) < BR + 3) { x = NET_X + (x < NET_X ? -1 : 1) * (BR + 3); vx = -vx * 0.35; }
      out.push({ x, y, vy });
      if (y > GROUND - BR) break;
    }
    return out;
  }

  function brainCtrl(g, p, A) {
    const S = g.s, H = A.H, now = S.frame / 60;
    const te = S.touchT[1 - p.side];
    if (te > A.seen) {
      A.seen = te; A.q.push(te);
      if (!A.pend) A.pend = { at: te, ans: H.answerAt(te, true) + A.react };
    }
    let decide = now >= H.nextKeys;
    if (A.pend && now >= A.pend.ans) {
      while (A.q.length && A.q[0] <= now - window.HumanBot.Human.FASTEST) A.q.shift();
      A.pend = A.q.length ? { at: A.q[0], ans: H.answerAt(A.q[0], true) + A.react } : null;
      A.te = H.gauss() * A.terr; A.pe = H.gauss();
      decide = true;
    }
    // נגיעה של שותף/שלי: כדור חדש — טעות חדשה
    if (A.lastOwn !== S.touchT[p.side]) { A.lastOwn = S.touchT[p.side]; A.te = H.gauss() * A.terr; A.pe = H.gauss(); }
    // כבר התחייב: לחיצה בעוד רגע, קפיצה שיצאה לדרך או שהוא באוויר בדרך להנחתה — לא משנה תוכנית
    const committed = (A.actAt >= 0 && (A.actAt - now < 0.12 || !p.onGround)) || (A.jumpAt >= 0 && A.jumpAt - now < 0.1);
    if (decide && !committed) plan(g, p, A, now);
    let act = false;
    if (A.actAt >= 0 && now >= A.actAt) { act = true; A.actAt = -1; }
    if (A.serveAt >= 0 && now >= A.serveAt && S.phase === 'serve' && S.servePl === p) {
      // הגשה: לוחץ כשהמד קרוב למה שרצה (עם טעות של יד)
      if (Math.abs(S.meter - A.serveM) < 0.06 || now > A.serveAt + 2.5) { act = true; A.serveAt = -1; }
    }
    const want = A.want.slice();
    // יעד במגרש: הכיוון מחושב מחדש בכל פריים (אבל המקשים מתחלפים רק בקצב של אדם — steer)
    if (A.tx != null) { const dx = A.tx - p.x; want[0] = Math.abs(dx) < 5 ? 0 : Math.max(-1, Math.min(1, dx / 22)); }
    if (A.jumpAt >= 0 && now >= A.jumpAt) { want[1] = -1; if (!p.onGround) A.jumpAt = -1; }
    if (A.toNet && A.actAt >= 0 && A.actAt - now < 0.05) want[0] = p.face;
    const k = H.steer(want, now, decide || want[1] < 0);
    const c = { l: k.x < -0.3, r: k.x > 0.3, j: k.y < -0.3, a: act, jHit: false, aHit: false };
    c.jHit = c.j && !A.held.j; c.aHit = c.a && !A.held.a;
    A.held = c;
    return c;
  }

  function mate(g, p) { return g.s.players.find(o => o !== p && o.side === p.side) || null; }

  function plan(g, p, A, now) {
    const S = g.s, H = A.H, dir = p.face, b = S.ball;
    const home = () => { A.tx = p.homeX; A.want = [0, 0]; A.actAt = -1; A.jumpAt = -1; };
    if (S.phase === 'serve') {
      home();
      if (S.servePl === p && A.serveAt < 0) { A.serveAt = now + 0.6 + H.reaction(true) + H.uniform() * 0.5; A.serveM = Math.max(0.05, Math.min(0.95, 0.55 + H.gauss() * (0.3 - 0.22 * A.s))); }
      return;
    }
    if (S.phase !== 'rally') { A.tx = null; A.want = [0, 0]; return; }
    let view = now;
    if (A.pend) view = Math.min(view, A.pend.at - 0.001 + H.seeDelay);
    const imgT = view - H.seeDelay;
    if (imgT - 0.1 < Math.max(S.touchT[0], S.touchT[1]) + 0.02) return;   // רגע אחרי נגיעה העין עוד לא קלטה את הקשת החדשה
    const bp = H.sees(S.trBall, view), bv = H.seesMoving(S.trBall, view, SEEN_MAX);
    const lag = (now - imgT) * 60;
    const path = predict(bp[0], bp[1], bv[0] / 60, bv[1] / 60 + GRAV * 3, 300);
    const land = path[path.length - 1];
    const mySide = x => (x - NET_X) * dir < 0;
    // הכדור בדרך לצד שלי (או כבר אצלי)?
    const comingIdx = path.findIndex(q => mySide(q.x) && q.y > NET_TOP - 40);
    if (comingIdx < 0 || !mySide(land.x)) {
      // הכדור הולך לצד של היריב: לחזור למקום, ליד הרשת אם רוצה לחסום
      home(); return;
    }
    // ב-2 על 2: הכדור של מי? של מי שקרוב יותר לנקודה (ואם השותף נגע אחרון — שלי)
    const m = mate(g, p);
    const mine = !m || (b.lastPl === m && b.lastSide === p.side) || (b.lastPl !== p && Math.abs(land.x - p.x) <= Math.abs(land.x - m.x) + (p.front ? -15 : 15));
    if (!mine || (b.lastPl === p && b.lastSide === p.side && !m && false)) { home(); return; }
    const n = b.lastSide === p.side ? b.touches : 0;
    // ספייק? כדור יורד ליד הרשת, ויש נגיעות לשרוף
    const nearNet = path.find(q => q.vy > 0 && mySide(q.x) && Math.abs(q.x - NET_X) < 150 && q.y > 200 && q.y < 300);
    const canSpike = n >= 1 && nearNet;
    if (A.spikeRoll !== S.touchT[p.side]) { A.spikeRoll = S.touchT[p.side]; A.goSpike = H.uniform() < A.pSpike; A.goBuild = H.uniform() < A.pBuild; }
    let best = null;
    const reach = (q, k, yHand, extra) => {
      const sx = q.x - dir * 6 + A.pe * A.perr * Math.min(1.3, k / 60);
      if ((p.side === 0 ? sx > NET_X - 26 || sx < 22 : sx < NET_X + 26 || sx > W - 22)) return null;
      if (Math.abs(sx - p.x) / RUN + extra > k - lag) return null;
      if (q.vy < 0 || Math.abs(q.y - yHand) > 14) return null;
      return { k, q, sx };
    };
    if (canSpike && A.goSpike) {
      const yHand = GROUND - HAND_DY - (JUMP_V * JUMP_V) / (2 * P_G) + 6;
      for (let k = 0; k < path.length && !best; k++) { const r = reach(path[k], k + 1, yHand, 22); if (r) best = Object.assign(r, { spike: true }); }
    }
    if (!best) for (let k = 0; k < path.length && !best; k++) { const r = reach(path[k], k + 1, GROUND - HAND_DY, 2); if (r) best = r; }
    if (!best) {
      // לא מגיע לשום נקודה: רץ אל מקום הנחיתה, ומקווה שהכדור יקפוץ ממנו
      A.tx = land.x; A.actAt = -1;
      return;
    }
    A.tx = best.sx;
    A.actAt = now + (best.k - lag - WIN0 - 1 + A.te) / 60;
    A.jumpAt = best.spike ? now + (best.k - lag - Math.round(JUMP_V / P_G) + A.te * 0.5) / 60 : -1;
    // להעביר מיד מעבר לרשת (מתחיל עושה את זה הרבה) או לבנות התקפה
    A.toNet = !best.spike && n < 2 && !A.goBuild;
  }

  // ---------- צעד ----------
  function tick(g) {
    const S = g.s;
    S.frame++;
    for (const p of S.players) { p.px = p.x; p.py = p.y; }
    S.ball.px = S.ball.x; S.ball.py = S.ball.y;
    const live = S.phase === 'serve' || S.phase === 'rally';
    const ctrl = S.players.map(() => NONE);
    if (live) {
      let hum = [NONE, NONE];
      if (!g.demo) {
        if (g.mode === '2p') { hum = [readCtrl(g, KEYS2P[0]), readCtrl(g, KEYS2P[1])]; if (g.touch) { const t = touchCtrl(g); hum = [merge(hum[0], t[0]), merge(hum[1], t[1])]; } }
        else hum[0] = readCtrl(g, KEYS1P);
      }
      S.players.forEach((p, i) => {
        if (p.human) {
          let c = hum[p.side];
          if (p.side === 0 && S.botOn && S.botA) c = merge(c, brainCtrl(g, p, S.botA));
          ctrl[i] = c;
        } else if (p.brain) ctrl[i] = brainCtrl(g, p, p.brain);
      });
    }
    S.botOn = false;
    S.players.forEach((p, i) => updatePlayer(g, p, ctrl[i]));
    // שחקנים מאותה קבוצה לא נכנסים זה בזה
    for (let i = 0; i < S.players.length; i++) for (let j = i + 1; j < S.players.length; j++) {
      const a = S.players[i], c = S.players[j];
      if (a.side !== c.side || Math.abs(a.y - c.y) > 60) continue;
      const d = c.x - a.x, min = 46;
      if (Math.abs(d) < min) { const push = (min - Math.abs(d)) / 2, s = d >= 0 ? 1 : -1; a.x -= s * push; c.x += s * push; }
    }
    const b = S.ball;
    if (S.phase === 'serve') {
      const sp = S.servePl; b.x = sp.x + sp.face * 18; b.y = sp.y - 70 + Math.sin(S.frame * 0.1) * 3;
      S.meterT += 1 / 60; S.meter = 0.5 + 0.5 * Math.sin(S.meterT * 2.6);
    } else if (S.phase === 'rally') {
      ballStep(g);
      if (S.phase === 'rally') for (const p of S.players) {
        if (p.act < WIN0 || p.act > WIN1 || p.actDone) continue;
        const hd = hand(p);
        if (Math.hypot(b.x - hd.x, b.y - hd.y) < REACH) { playBall(g, p, b); break; }
      }
    } else if (b.y < GROUND - BR) { b.vy += GRAV; b.x += b.vx * 0.5; b.y = Math.min(GROUND - BR, b.y + b.vy); }
    S.trBall.remember([b.x, b.y], S.frame / 60);
    for (let i = S.marks.length - 1; i >= 0; i--) if (--S.marks[i].t <= 0) S.marks.splice(i, 1);
    if (S.netShake > 0) S.netShake *= 0.85;
    if (S.crowd > 0) S.crowd--;
    if (S.phase === 'point' && --S.phaseT <= 0) resetServe(g);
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

  function paintBack(ctx, U) {
    const sky = ctx.createLinearGradient(0, 0, 0, 330);
    sky.addColorStop(0, '#ff9a6b'); sky.addColorStop(0.45, '#ffc58a'); sky.addColorStop(1, '#ffe6b3');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // שמש שקיעה
    const sun = ctx.createRadialGradient(560, 250, 10, 560, 250, 120);
    sun.addColorStop(0, 'rgba(255,255,230,1)'); sun.addColorStop(0.4, 'rgba(255,220,120,.85)'); sun.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = sun; ctx.fillRect(420, 120, 280, 260);
    U.circle(ctx, 560, 250, 46); ctx.fillStyle = '#fff3c4'; ctx.fill();
    // ים
    const sea = ctx.createLinearGradient(0, 300, 0, 420);
    sea.addColorStop(0, '#2fa6c9'); sea.addColorStop(1, '#5fd0d8');
    ctx.fillStyle = sea; ctx.fillRect(0, 300, W, 130);
    ctx.fillStyle = 'rgba(255,240,200,.5)';
    for (let i = 0; i < 9; i++) { U.rr(ctx, 500 + (i % 3) * 30 - i * 6, 310 + i * 9, 120 - i * 9, 3, 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    for (let r = 0; r < 4; r++) { ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 340 + r * 22 + Math.sin(x * 0.05 + r) * 3); ctx.stroke(); }
    // סירת מפרש קטנה ושחפים
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(150, 296); ctx.lineTo(150, 250); ctx.lineTo(178, 294); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e04e4e'; U.rr(ctx, 132, 296, 54, 8, 4); ctx.fill();
    ctx.strokeStyle = '#5a4a5a'; ctx.lineWidth = 2;
    for (const [x, y] of [[260, 90], [290, 110], [700, 70]]) { ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.quadraticCurveTo(x - 5, y - 6, x, y); ctx.quadraticCurveTo(x + 5, y - 6, x + 10, y); ctx.stroke(); }
    // עצי דקל
    for (const [x, s, f] of [[40, 1, 1], [770, 0.9, -1]]) {
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 12 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, 470); ctx.quadraticCurveTo(x + 30 * f * s, 330, x + 10 * f * s, 220 * s + 30); ctx.stroke();
      const tx = x + 10 * f * s, ty = 220 * s + 30;
      ctx.fillStyle = '#2f9e4f';
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55; ctx.save(); ctx.translate(tx, ty); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(40 * s, 0, 46 * s, 11 * s, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = '#7a4a1b'; U.circle(ctx, tx - 6, ty + 8, 7 * s); ctx.fill(); U.circle(ctx, tx + 7, ty + 9, 7 * s); ctx.fill();
    }
    // חול
    const sand = ctx.createLinearGradient(0, 420, 0, H);
    sand.addColorStop(0, '#f6dc94'); sand.addColorStop(1, '#e8bf6a');
    ctx.fillStyle = sand;
    ctx.beginPath(); ctx.moveTo(0, 430); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 426 + Math.sin(x * 0.03) * 4); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    const r = GK.U.seeded(5);
    ctx.fillStyle = 'rgba(180,130,60,.25)';
    for (let i = 0; i < 120; i++) { U.circle(ctx, r() * W, 440 + r() * 160, 1 + r() * 1.5); ctx.fill(); }
    // קווי המגרש (חבלים כחולים)
    ctx.strokeStyle = 'rgba(40,110,200,.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(20, GROUND + 6); ctx.lineTo(W - 20, GROUND + 6); ctx.stroke();
    // צדפים וכוכב ים
    ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(120, 560, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ff9f3a';
    ctx.save(); ctx.translate(690, 565); ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 5 : 13; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.fill(); ctx.restore();
  }

  function drawNet(ctx, U, shake) {
    const sx = Math.sin(shake) * shake * 0.3;
    ctx.fillStyle = '#7a5230'; ctx.fillRect(NET_X - 4, NET_TOP - 12, 8, GROUND - NET_TOP + 22);
    ctx.save(); ctx.translate(sx, 0);
    ctx.fillStyle = 'rgba(20,30,40,.25)'; ctx.fillRect(NET_X - 10, NET_TOP, 20, 110);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1;
    for (let y = NET_TOP; y <= NET_TOP + 110; y += 7) { ctx.beginPath(); ctx.moveTo(NET_X - 10, y); ctx.lineTo(NET_X + 10, y); ctx.stroke(); }
    for (let x = NET_X - 10; x <= NET_X + 10; x += 5) { ctx.beginPath(); ctx.moveTo(x, NET_TOP); ctx.lineTo(x, NET_TOP + 110); ctx.stroke(); }
    ctx.fillStyle = '#2f80ff'; U.rr(ctx, NET_X - 12, NET_TOP - 5, 24, 8, 3); ctx.fill();
    ctx.fillStyle = '#ffffff'; U.rr(ctx, NET_X - 12, NET_TOP + 108, 24, 5, 2); ctx.fill();
    ctx.restore();
  }

  function drawPlayer(ctx, U, p, x, y, look, ball, t) {
    const f = p.face, sq = p.squash || 0, run = Math.sin(p.run) * (p.onGround ? 1 : 0);
    ctx.fillStyle = 'rgba(80,50,10,.25)';
    ctx.beginPath(); ctx.ellipse(x, GROUND + 4, 30 * (1 - Math.min(0.5, (GROUND - y) / 300)), 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.scale(1 + sq * 0.12, 1 - sq * 0.12);
    const armsUp = p.act >= 0 || !p.onGround || p.mood === 2;
    const ex = ball ? Math.max(-1, Math.min(1, (ball.x - x) / 120)) : f, ey = ball ? Math.max(-1, Math.min(1, (ball.y - (y - 60)) / 120)) : 0;
    if (look.kind === 'turtle') {
      // רגליים (סנפירים)
      ctx.fillStyle = look.skin;
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 13, -12); ctx.rotate(run * 0.4 * s); U.rr(ctx, -6, 0, 12, 14, 6); ctx.fill(); ctx.restore(); }
      // בטן ושריון
      ctx.fillStyle = look.belly; ctx.beginPath(); ctx.ellipse(f * 4, -34, 22, 24, 0, 0, Math.PI * 2); ctx.fill();
      const sh = ctx.createRadialGradient(-f * 8, -50, 4, -f * 4, -40, 34);
      sh.addColorStop(0, U.shade(look.main, 0.25)); sh.addColorStop(1, look.main);
      ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(-f * 6, -40, 24, 30, f * 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = look.dark; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-f * 6, -40, 24, 30, f * 0.15, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-f * 6, -66); ctx.lineTo(-f * 6, -14); ctx.moveTo(-f * 28, -40); ctx.lineTo(f * 16, -40); ctx.stroke();
      // ידיים
      ctx.strokeStyle = look.skin; ctx.lineWidth = 9; ctx.lineCap = 'round';
      for (const s of [0, 1]) { ctx.beginPath(); ctx.moveTo(f * 10, -44); if (armsUp) ctx.lineTo(f * (6 + s * 8), -86 - s * 2); else ctx.lineTo(f * (20 + s * 4), -26 + s * 3); ctx.stroke(); }
      // ראש
      const hx = f * 14, hy = -74;
      ctx.fillStyle = look.skin; U.circle(ctx, hx, hy, 17); ctx.fill();
      ctx.fillStyle = look.band; U.rr(ctx, hx - 17, hy - 12, 34, 6, 3); ctx.fill();
      drawFace(ctx, U, p, hx, hy, f, ex, ey, '#1d1d2b');
    } else {
      // סרטן: רגליים קטנות, גוף רחב, עיניים על גבעולים, צבתות
      ctx.strokeStyle = look.dark; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(s * (10 + i * 6), -18); ctx.lineTo(s * (22 + i * 7), -2 + (i === 1 ? run * 3 : -run * 2)); ctx.stroke(); }
      const bg = ctx.createRadialGradient(-6, -40, 4, 0, -34, 34);
      bg.addColorStop(0, U.shade(look.main, 0.25)); bg.addColorStop(1, look.main);
      ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, -32, 31, 21, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = look.belly; ctx.beginPath(); ctx.ellipse(0, -24, 20, 9, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = look.band; U.rr(ctx, -26, -42, 52, 5, 2); ctx.fill();
      // צבתות
      for (const s of [-1, 1]) {
        const ax = s * 26, ay = armsUp ? -88 : -46;
        ctx.strokeStyle = look.main; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(s * 22, -36); ctx.quadraticCurveTo(s * 34, (ay - 36) / 2, ax, ay + 10); ctx.stroke();
        ctx.fillStyle = look.main; ctx.beginPath(); ctx.ellipse(ax, ay, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = look.dark; ctx.beginPath(); ctx.moveTo(ax, ay - 2); ctx.lineTo(ax - s * 2, ay - 14); ctx.lineTo(ax + s * 6, ay - 10); ctx.closePath(); ctx.fill();
      }
      for (const s of [-1, 1]) {
        ctx.strokeStyle = look.dark; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s * 8 + f * 4, -48); ctx.lineTo(s * 10 + f * 6, -62); ctx.stroke();
      }
      drawFace(ctx, U, p, f * 6, -64, f, ex, ey, '#1d1d2b', true);
      ctx.strokeStyle = '#5a1a10'; ctx.lineWidth = 2; ctx.beginPath();
      if (p.mood === 1) ctx.arc(f * 4, -24, 5, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(f * 4, -32, 6, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawFace(ctx, U, p, hx, hy, f, ex, ey, ink, stalks) {
    for (const s of [-1, 1]) {
      const cx = hx + s * (stalks ? 10 : 6) + (stalks ? 0 : f * 2), cy = hy - (stalks ? 2 : 2);
      const r = stalks ? 7 : 5;
      if (p.blink > 0 || p.mood === 2) { ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.beginPath(); if (p.mood === 2) ctx.arc(cx, cy + 2, 4, Math.PI * 1.1, Math.PI * 1.9); else { ctx.moveTo(cx - 4, cy); ctx.lineTo(cx + 4, cy); } ctx.stroke(); continue; }
      ctx.fillStyle = '#fff'; U.circle(ctx, cx, cy, r); ctx.fill();
      ctx.fillStyle = ink; U.circle(ctx, cx + ex * 2, cy + ey * 2, r * 0.58); ctx.fill();
      ctx.fillStyle = '#fff'; U.circle(ctx, cx + ex * 2 + 1, cy + ey * 2 - 1.2, 1.2); ctx.fill();
    }
    if (!stalks) {
      ctx.fillStyle = 'rgba(255,120,150,.4)'; U.circle(ctx, hx + f * 10, hy + 7, 3.5); ctx.fill();
      ctx.strokeStyle = '#2a3a1a'; ctx.lineWidth = 1.8; ctx.beginPath();
      if (p.mood === 1) ctx.arc(hx + f * 8, hy + 12, 4, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(hx + f * 7, hy + 6, 4, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  function drawBall(ctx, U, x, y, rot, fast, vx, vy) {
    ctx.fillStyle = 'rgba(80,50,10,.22)';
    ctx.beginPath(); ctx.ellipse(x, GROUND + 4, Math.max(4, 14 - (GROUND - y) / 40), 4, 0, 0, Math.PI * 2); ctx.fill();
    if (fast) { for (let i = 1; i <= 5; i++) { ctx.globalAlpha = 0.1 * (6 - i); ctx.fillStyle = '#ffe066'; U.circle(ctx, x - vx * i, y - vy * i, BR - i); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#ffffff'; U.circle(ctx, 0, 0, BR); ctx.fill();
    const cols = ['#ffd24d', '#2f80ff', '#ff5d8f'];
    for (let i = 0; i < 3; i++) { ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, BR, i * 2.09, i * 2.09 + 1.05); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1.5; U.circle(ctx, 0, 0, BR); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; U.circle(ctx, x - 5, y - 6, 4); ctx.fill();
  }

  function nameOf(g, side) { return g.mode === '2p' ? g.t(side ? 'p2' : 'p1') : side ? g.t('cpu') : g.t(team2(g) ? 'yourTeam' : 'you'); }

  function drawScene(g, ctx, alpha) {
    const S = g.s, U = g, t = S.frame;
    layer(ctx, 'back', x => paintBack(x, GK.U));
    for (const m of S.marks) { ctx.globalAlpha = m.t / 90 * 0.5; ctx.fillStyle = '#c99a48'; ctx.beginPath(); ctx.ellipse(m.x, GROUND + 4, 18, 5, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    const b = S.ball, lp = (a, c) => a + (c - a) * alpha;
    const bx = lp(b.px, b.x), by = lp(b.py, b.y);
    for (const p of S.players) drawPlayer(ctx, U, p, lp(p.px, p.x), lp(p.py, p.y), p.look, { x: bx, y: by }, t);
    drawNet(ctx, U, S.netShake);
    drawBall(ctx, U, bx, by, b.rot, b.fast > 0, b.vx, b.vy);
    // לוח תוצאה
    U.rr(ctx, W / 2 - 150, 8, 300, 56, 14); ctx.fillStyle = 'rgba(30,40,70,.88)'; ctx.fill();
    for (const s of [0, 1]) {
      const x0 = s === 0 ? W / 2 - 78 : W / 2 + 78, col = S.players.find(p => p.side === s).look.main;
      g.text(ctx, nameOf(g, s), x0, 24, { size: 14, color: col, weight: 800 });
      g.text(ctx, String(S.score[s]), x0, 47, { size: 24, color: '#ffffff', weight: 900 });
      if ((S.phase === 'serve' || S.phase === 'rally') && S.serveSide === s) { U.circle(ctx, s === 0 ? W / 2 - 132 : W / 2 + 132, 36, 6); ctx.fillStyle = '#ffd24d'; ctx.fill(); }
    }
    g.text(ctx, g.t('to', { n: TARGET }), W / 2, 36, { size: 13, color: 'rgba(255,255,255,.6)', weight: 700 });
    // נגיעות בצד שעכשיו מחזיק בכדור
    if (S.phase === 'rally' && b.touches > 0) {
      const cx = b.lastSide === 0 ? 200 : 600;
      for (let i = 0; i < 3; i++) { U.circle(ctx, cx - 22 + i * 22, 86, 7); ctx.fillStyle = i < b.touches ? '#ffd24d' : 'rgba(255,255,255,.35)'; ctx.fill(); }
    }
    // מד ההגשה
    if (S.phase === 'serve') {
      const sp = S.servePl, mx = sp.x - 40, my = sp.y - 150;
      if (sp.human || g.demo === false && sp.brain) {
        U.rr(ctx, mx, my, 80, 12, 6); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
        const gr = ctx.createLinearGradient(mx, 0, mx + 80, 0);
        gr.addColorStop(0, '#ff6b6b'); gr.addColorStop(0.5, '#7dff8a'); gr.addColorStop(1, '#ff6b6b');
        U.rr(ctx, mx + 2, my + 2, 76, 8, 4); ctx.fillStyle = gr; ctx.fill();
        ctx.fillStyle = '#ffffff'; U.rr(ctx, mx + 2 + S.meter * 72, my - 3, 4, 18, 2); ctx.fill();
        if (sp.human && !g.demo && t % 60 < 40) g.text(ctx, g.t('serveHint'), sp.x, my - 16, { size: 15, color: '#fffbe0', stroke: 'rgba(0,0,0,.5)', strokeW: 4 });
      }
    }
    if (S.phase === 'point' && S.phaseT > 40) g.text(ctx, '+1 ' + nameOf(g, S.serveSide), W / 2, 130, { size: 30, color: '#ffffff', stroke: 'rgba(0,0,0,.45)', strokeW: 6, alpha: Math.min(1, (S.phaseT - 40) / 20) });
    if (S.crowd > 0 && t % 10 < 6) g.text(ctx, '🎉', S.serveSide === 0 ? 120 : 680, 200 - (80 - S.crowd), { size: 26, alpha: S.crowd / 80 });
    if (g.mode === '2p' && g.touch) for (const bt of TBTN) {
      U.rr(ctx, bt.x, bt.y, bt.w, bt.h, 14);
      ctx.fillStyle = S.tHeld[bt.who + bt.k] ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.22)'; ctx.fill();
      g.text(ctx, bt.lbl, bt.x + bt.w / 2, bt.y + bt.h / 2 + 1, { size: 24, color: '#fff' });
    }
  }

  const TX = {
    he: { title: 'כדורעף חופים', help: ['חצים או A/D — לזוז, ↑ — לקפוץ, רווח — לחבוט בכדור', 'עד 3 נגיעות: הראשונה והשנייה מרימות את הכדור ליד הרשת, השלישית עוברת לצד השני', 'קפיצה + רווח ליד הרשת = הנחתה! חבטה תוך הליכה לרשת = מעבר מיד', 'בהגשה: לחצו כשהמחוון באמצע הירוק. עד 7 נקודות', '2 שחקנים: שחקן 1 — W A D וחבטה ב-S, שחקן 2 — החצים וחבטה ב-↓'], helpTouch: ['◀ ▶ — לזוז, ⤒ — לקפוץ, 🏐 — לחבוט', 'עד 3 נגיעות: הראשונה והשנייה מרימות ליד הרשת, השלישית עוברת', 'קפיצה + 🏐 ליד הרשת = הנחתה! בהגשה — לחצו כשהמחוון בירוק'], m2: '2 על 2 עם שותף', bump: 'באמפ', set: 'סט', spike: 'הנחתה!', net: 'רשת!', four: '4 נגיעות!', serveHint: 'רווח — הגשה', to: 'עד {n}', you: 'אתה', yourTeam: 'הקבוצה שלך', final: 'התוצאה', winsOn: 'ניצחונות ברמה {d}: {n}', winsLbl: 'ניצחונות', tally: 'ניצחונות: שחקן 1 — {a} · שחקן 2 — {b}' },
    en: { title: 'Beach Volley', help: ['Arrows or A/D — move, ↑ — jump, Space — hit the ball', 'Up to 3 touches: the 1st and 2nd lift the ball near the net, the 3rd goes over', 'Jump + Space near the net = SPIKE! Hit while walking to the net = send it over now', 'Serve: press when the marker is in the green. First to 7', '2 players: player 1 — W A D, hit S; player 2 — arrows, hit ↓'], helpTouch: ['◀ ▶ — move, ⤒ — jump, 🏐 — hit', 'Up to 3 touches: 1st and 2nd lift it near the net, the 3rd goes over', 'Jump + 🏐 near the net = SPIKE! Serve when the marker is green'], m2: '2 vs 2 with a buddy', bump: 'Bump', set: 'Set', spike: 'SPIKE!', net: 'Net!', four: '4 touches!', serveHint: 'Space — serve', to: 'to {n}', you: 'You', yourTeam: 'Your team', final: 'Final score', winsOn: 'Wins on {d}: {n}', winsLbl: 'Wins', tally: 'Wins: player 1 — {a} · player 2 — {b}' },
    ar: { title: 'كرة الطائرة الشاطئية', help: ['الأسهم أو A/D — للتحرك، ↑ — للقفز، المسافة — لضرب الكرة', 'حتى 3 لمسات: الأولى والثانية ترفعان الكرة قرب الشبكة، والثالثة تعبر', 'قفزة + مسافة قرب الشبكة = ضربة ساحقة! الضرب أثناء المشي نحو الشبكة = عبور فوري', 'الإرسال: اضغط عندما يكون المؤشر في الأخضر. حتى 7 نقاط', 'لاعبان: اللاعب 1 — W A D والضرب بـ S، اللاعب 2 — الأسهم والضرب بـ ↓'], helpTouch: ['◀ ▶ — للتحرك، ⤒ — للقفز، 🏐 — للضرب', 'حتى 3 لمسات: الأولى والثانية ترفعان قرب الشبكة، والثالثة تعبر', 'قفزة + 🏐 قرب الشبكة = ساحقة! أرسل عندما يكون المؤشر أخضر'], m2: '2 ضد 2 مع شريك', bump: 'تمرير', set: 'إعداد', spike: 'ساحقة!', net: 'الشبكة!', four: '4 لمسات!', serveHint: 'المسافة — إرسال', to: 'حتى {n}', you: 'أنت', yourTeam: 'فريقك', final: 'النتيجة', winsOn: 'الانتصارات في مستوى {d}: {n}', winsLbl: 'الانتصارات', tally: 'الانتصارات: اللاعب 1 — {a} · اللاعب 2 — {b}' },
    es: { title: 'Vóley Playa', help: ['Flechas o A/D — moverte, ↑ — saltar, Espacio — golpear', 'Hasta 3 toques: el 1.º y el 2.º levantan la pelota junto a la red, el 3.º pasa', 'Salto + Espacio junto a la red = ¡REMATE! Golpe caminando hacia la red = pasar ya', 'Saque: pulsa cuando el marcador esté en verde. A 7 puntos', '2 jugadores: jugador 1 — W A D, golpe S; jugador 2 — flechas, golpe ↓'], helpTouch: ['◀ ▶ — moverte, ⤒ — saltar, 🏐 — golpear', 'Hasta 3 toques: el 1.º y 2.º levantan junto a la red, el 3.º pasa', 'Salto + 🏐 junto a la red = ¡REMATE! Saca con el marcador en verde'], m2: '2 contra 2 con compañero', bump: 'Recepción', set: 'Colocación', spike: '¡REMATE!', net: '¡Red!', four: '¡4 toques!', serveHint: 'Espacio — sacar', to: 'a {n}', you: 'Tú', yourTeam: 'Tu equipo', final: 'Resultado', winsOn: 'Victorias en {d}: {n}', winsLbl: 'Victorias', tally: 'Victorias: jugador 1 — {a} · jugador 2 — {b}' },
    fr: { title: 'Beach-volley', help: ['Flèches ou A/D — bouger, ↑ — sauter, Espace — frapper', "Jusqu'à 3 touches : la 1re et la 2e lèvent le ballon près du filet, la 3e passe", 'Saut + Espace près du filet = SMASH ! Frapper en avançant vers le filet = passer tout de suite', 'Service : appuie quand le curseur est dans le vert. En 7 points', '2 joueurs : joueur 1 — W A D, frappe S ; joueur 2 — flèches, frappe ↓'], helpTouch: ['◀ ▶ — bouger, ⤒ — sauter, 🏐 — frapper', "Jusqu'à 3 touches : 1re et 2e lèvent près du filet, la 3e passe", 'Saut + 🏐 près du filet = SMASH ! Sers quand le curseur est vert'], m2: '2 contre 2 avec un coéquipier', bump: 'Manchette', set: 'Passe', spike: 'SMASH !', net: 'Filet !', four: '4 touches !', serveHint: 'Espace — servir', to: 'en {n}', you: 'Toi', yourTeam: 'Ton équipe', final: 'Score final', winsOn: 'Victoires en {d} : {n}', winsLbl: 'Victoires', tally: 'Victoires : joueur 1 — {a} · joueur 2 — {b}' },
    pt: { title: 'Vôlei de Praia', help: ['Setas ou A/D — mover, ↑ — pular, Espaço — bater na bola', 'Até 3 toques: o 1º e o 2º levantam a bola perto da rede, o 3º passa', 'Pulo + Espaço perto da rede = CORTADA! Bater andando para a rede = passar já', 'Saque: aperte quando o marcador estiver no verde. Até 7 pontos', '2 jogadores: jogador 1 — W A D, bate S; jogador 2 — setas, bate ↓'], helpTouch: ['◀ ▶ — mover, ⤒ — pular, 🏐 — bater', 'Até 3 toques: 1º e 2º levantam perto da rede, o 3º passa', 'Pulo + 🏐 perto da rede = CORTADA! Saque com o marcador no verde'], m2: '2 contra 2 com parceiro', bump: 'Manchete', set: 'Levantada', spike: 'CORTADA!', net: 'Rede!', four: '4 toques!', serveHint: 'Espaço — sacar', to: 'até {n}', you: 'Você', yourTeam: 'Seu time', final: 'Placar final', winsOn: 'Vitórias no {d}: {n}', winsLbl: 'Vitórias', tally: 'Vitórias: jogador 1 — {a} · jogador 2 — {b}' },
    ru: { title: 'Пляжный волейбол', help: ['Стрелки или A/D — бежать, ↑ — прыжок, Пробел — удар по мячу', 'До 3 касаний: 1-е и 2-е поднимают мяч у сетки, 3-е — на ту сторону', 'Прыжок + Пробел у сетки = АТАКА! Удар на ходу к сетке = перебить сразу', 'Подача: жми, когда метка в зелёном. До 7 очков', '2 игрока: игрок 1 — W A D, удар S; игрок 2 — стрелки, удар ↓'], helpTouch: ['◀ ▶ — бежать, ⤒ — прыжок, 🏐 — удар', 'До 3 касаний: 1-е и 2-е поднимают у сетки, 3-е — на ту сторону', 'Прыжок + 🏐 у сетки = атака! Подавай, когда метка зелёная'], m2: '2 на 2 с напарником', bump: 'Приём', set: 'Пас', spike: 'АТАКА!', net: 'Сетка!', four: '4 касания!', serveHint: 'Пробел — подача', to: 'до {n}', you: 'Ты', yourTeam: 'Твоя команда', final: 'Счёт', winsOn: 'Победы, уровень «{d}»: {n}', winsLbl: 'Победы', tally: 'Победы: игрок 1 — {a} · игрок 2 — {b}' },
    de: { title: 'Beachvolleyball', help: ['Pfeile oder A/D — laufen, ↑ — springen, Leertaste — Ball schlagen', 'Bis zu 3 Berührungen: 1. und 2. heben den Ball ans Netz, die 3. geht rüber', 'Sprung + Leertaste am Netz = SCHMETTERN! Schlag beim Gehen zum Netz = sofort rüber', 'Aufschlag: drücken, wenn der Zeiger im Grünen ist. Bis 7 Punkte', '2 Spieler: Spieler 1 — W A D, Schlag S; Spieler 2 — Pfeile, Schlag ↓'], helpTouch: ['◀ ▶ — laufen, ⤒ — springen, 🏐 — schlagen', 'Bis zu 3 Berührungen: 1. und 2. heben ans Netz, die 3. geht rüber', 'Sprung + 🏐 am Netz = SCHMETTERN! Aufschlag, wenn der Zeiger grün ist'], m2: '2 gegen 2 mit Partner', bump: 'Bagger', set: 'Pass', spike: 'SCHMETTERBALL!', net: 'Netz!', four: '4 Berührungen!', serveHint: 'Leertaste — Aufschlag', to: 'bis {n}', you: 'Du', yourTeam: 'Dein Team', final: 'Endstand', winsOn: 'Siege auf {d}: {n}', winsLbl: 'Siege', tally: 'Siege: Spieler 1 — {a} · Spieler 2 — {b}' },
  };

  GK.register('beach-volley', {
    w: W, h: H, bg: '#2a6f8f', accent: '#ffd24d',
    modes: ['cpu', { id: 'cpu2', label: 'm2' }, '2p'],
    diffs: true, diffModes: ['cpu', 'cpu2'], diffDefault: 0,
    noBest: true,
    touch: [['TL', '◀'], ['TR', '▶'], null, ['TJ', '⤒'], ['TA', '🏐']],
    text: TX,

    init(g) {
      const tally = g.s && g.s.tally ? g.s.tally : [0, 0];
      const HB = window.HumanBot;
      const two = team2(g) || g.demo;
      const P = two
        ? [newPlayer(0, 0, 130, LOOKS.turtle, false), newPlayer(1, 0, 300, LOOKS.turtle2, true), newPlayer(2, 1, 670, LOOKS.crab, false), newPlayer(3, 1, 500, LOOKS.crab2, true)]
        : [newPlayer(0, 0, 190, LOOKS.turtle, false), newPlayer(1, 1, 610, LOOKS.crab, false)];
      const S = g.s = {
        tally, frame: 0, score: [0, 0], serveSide: 0, serveIdx: [-1, -1], servePl: null, phase: 'serve', phaseT: 0, rally: 0,
        players: P, ball: { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, rot: 0, live: true, touches: 0, lastSide: 0, lastPl: null, fast: 0 },
        marks: [], netShake: 0, crowd: 0, meter: 0, meterT: 0, serveAt: 0, touchT: [-1e9, -1e9], botOn: false, botA: null, tHeld: {},
        trBall: HB ? new HB.Trail() : { remember() {}, reset() {}, wasAt() { return [0, 0]; } },
        stats: g.load('stats', { w: [0, 0, 0], l: [0, 0, 0] }),
      };
      if (!g.demo) {
        P[0].human = true;
        if (g.mode === '2p') P[1].human = true;
      }
      const sk = HB ? HB.Human.SKILLS : [0.2, 0.55, 0.9];
      for (const p of P) if (!p.human) {
        // שותף-המחשב שלך הוא תמיד "אדם רגיל"; היריבים לפי הרמה
        const mine = p.side === 0;
        p.brain = g.demo ? newBrain(DEMO_SKILL) : mine ? newBrain(0.55) : newBrain(sk[g.diff] ?? 0.55, TUNE[g.diff]);
      }
      if (g.demo) S.score = [3, 2];
      resetServe(g);
      if (g.demo) for (let i = 0; i < 20; i++) tick(g);
    },

    step(g) {
      const S = g.s;
      if (S.phase !== 'over') tick(g);
      if (g.mode !== '2p') g.hud([[g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff]), '#ffd24d'], [g.t('winsLbl'), S.stats.w[g.diff]]]);
      else g.hud([[g.t('p1'), '🏆 ' + S.tally[0], '#7fe08f'], [g.t('p2'), '🏆 ' + S.tally[1], '#ff9f8a']]);
    },

    idle(g) { if (g.demo && g.s && g.s.players) tick(g); },

    // בוט לבדיקות: "אדם רגיל" (HumanBot ברמה 0.6) משחק את השחקן שלך דרך אותם מקשים כמו אדם
    // (g.botDiff — רק לסימולציות האיזון: מושיב בכיסא של השחקן את המחשב של רמה אחרת)
    bot(g) {
      const S = g.s, HB = window.HumanBot;
      if (!S || !S.players || !HB) return;
      if (!S.botA) S.botA = g.botDiff != null ? newBrain(HB.Human.SKILLS[g.botDiff], TUNE[g.botDiff]) : newBrain(TEST_SKILL);
      S.botOn = true;
    },

    draw(g, ctx, alpha) { if (g.s && g.s.players) drawScene(g, ctx, alpha); },

    cover(ctx, w, h, k) {
      const sc = w / W;   // בלי מתיחה: חותכים קצת שמיים למעלה
      ctx.save(); ctx.translate(0, h - 70 * (h / 540) - GROUND * sc); ctx.scale(sc, sc);
      paintBack(ctx, k);
      const a = newPlayer(0, 0, 250, LOOKS.turtle, false), c = newPlayer(1, 1, 470, LOOKS.crab, true), d = newPlayer(2, 1, 650, LOOKS.crab2, false), e = newPlayer(3, 0, 120, LOOKS.turtle2, false);
      a.x = 345; a.y = GROUND - 120; a.onGround = false; a.act = 3;
      c.act = 3; c.y = GROUND - 30; c.onGround = false;
      const ball = { x: 380, y: 248 };
      for (const p of [e, d, c]) drawPlayer(ctx, k, p, p.x, p.y, p.look, ball, 0);
      drawNet(ctx, k, 0);
      drawPlayer(ctx, k, a, a.x, a.y, a.look, ball, 0);
      ctx.save(); ctx.translate(ball.x, ball.y); ctx.scale(1.3, 1.3); ctx.translate(-ball.x, -ball.y);
      drawBall(ctx, k, ball.x, ball.y, 0.6, true, 6, 4);
      ctx.restore();
      ctx.restore();
    },
  });
})();
