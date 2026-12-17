// ============================================================
//  מלחמת כריות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  שני ילדים בפיג'מה נלחמים בכריות על מיטה. מכה גבוהה, מכה נמוכה, חסימה (להחזיק אחורה),
//  התכופפות וקפיצה. כל מכה מעיפה נוצות ודוחפת חזק יותר. מי שמעיף את השני מהמיטה 3 פעמים — מנצח.
//  נגד המחשב (3 רמות) או 2 שחקנים על מקלדת אחת.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const BED_L = 140, BED_R = 660, BED_Y = 404, FLOOR = 560;
  const WIN = 3;
  const REACH = 112;
  const AT = {                                  // תזמוני מכות (פריימים)
    hi: { wind: 13, act: 6, rec: 13, kb: 4.2, fl: 11, hop: -3.2 },
    lo: { wind: 19, act: 7, rec: 16, kb: 5.2, fl: 15, hop: -5.5 },
  };
  const SKIN = [
    { pj: '#4d96ff', pj2: '#9cc4ff', hair: '#5a3825', skin: '#ffd3b0', pillow: '#fff3c4', trim: '#ffb703', name: 'p1' },
    { pj: '#ff5d8f', pj2: '#ffc2d4', hair: '#2b2118', skin: '#e9b48c', pillow: '#d9f7ff', trim: '#2ec4b6', name: 'p2' },
  ];
  const AI = {                                  // מחשב: זמן תגובה, סיכוי להגיב נכון, כמה מהר תוקף
    // איזון: קל — עדיין מפספס הרבה אבל לא עומד בצד; קשה — תגובה בקצב של ילד מהיר ולא של מכונה
    react: [20, 14, 11], good: [0.45, 0.6, 0.8], cool: [42, 42, 22], smart: [0.3, 0.55, 0.9],
  };
  const KEYS1 = { l: ['ArrowLeft', 'KeyA', 'TL'], r: ['ArrowRight', 'KeyD', 'TR'], u: ['ArrowUp', 'KeyW', 'TU'], d: ['ArrowDown', 'KeyS', 'TD'], hi: ['KeyZ', 'KeyJ', 'KeyF', 'Space', 'TH'], lo: ['KeyX', 'KeyK', 'KeyG', 'TO'] };
  const KEYS2 = [
    { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], hi: ['KeyF'], lo: ['KeyG'] },
    { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], hi: ['KeyK', 'Period', 'Numpad1'], lo: ['KeyL', 'Slash', 'Numpad2'] },
  ];

  function newKid(i) {
    return { i, x: i ? 470 : 330, y: BED_Y, vx: 0, vy: 0, face: i ? -1 : 1, act: 'idle', at: 0, kind: null, hitDone: false, fluff: 0, guard: 100, stun: 0, rot: 0, air: false, blink: 0, sq: 0, fallen: false, swingT: 0, brain: null, inp: {}, prev: {} };
  }
  // המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots).
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק. skill — רק לבוט של הבדיקות ולתפריט.
  // בלי HumanBot (לא אמור לקרות) — המוח הישן עם AI למעלה
  const TEST_SKILL = 0.6;   // הבוט של הבדיקות = אדם רגיל
  // כמה זמן (פריימים) בין מכה למכה של המחשב בכל רמה. זה מה שהכי משנה במשחק הזה (יותר מזמן התגובה).
  // איזון מול "אדם רגיל" (0.6, מחכה בערך 30): השחקן מתעדכן ראשון בכל פריים וזה יתרון קטן, אז הבינוני לוחץ קצת יותר מהר.
  // נמדד (tools/hb-b/pf.js): הילד מנצח קל ~75%, בינוני ~50%, קשה ~30%
  const CPU_COOL = [28.5, 28, 29];
  function newBrain(lvl, skill) {
    const HB = window.HumanBot;
    if (!HB) return { lvl, wait: 0, cool: 40, plan: null, seen: null, hold: 0 };
    const H = new HB.Human(skill != null ? skill : HB.Human.SKILLS[lvl] ?? HB.Human.SKILLS[1]), s = H.skill, by = (a, b) => a + (b - a) * s;
    return {
      lvl, H, s, tr: new HB.Trail(),
      good: by(0.45, 0.8),        // כשהספיק להגיב: כמה פעמים בוחר את ההגנה הנכונה (להתכופף, לקפוץ, לחסום)
      smart: by(0.3, 0.9),        // כמה פעמים בוחר מכה לפי מה שהיריב עושה (מתכופף → נמוכה, באוויר → גבוהה)
      cool: skill != null ? by(42, 22) : CPU_COOL[lvl] ?? CPU_COOL[1],   // פריימים בין מכה למכה (ילד: מתחיל מהסס, גיימר לוחץ)
      seen: null, pend: null, plan: null, hold: 0, nextHit: 0, press: null, want: [0, 0],
    };
  }

  function resetPositions(S) {
    for (const k of S.kids) {
      const n = newKid(k.i); n.brain = k.brain; n.prev = {}; Object.assign(k, n);
      if (k.brain && k.brain.tr) { k.brain.tr.reset(); k.brain.pend = k.brain.plan = k.brain.press = null; }
    }
  }

  const busy = k => k.act === 'wind' || k.act === 'swing' || k.act === 'rec' || k.stun > 0 || k.act === 'fall' || k.act === 'down';
  const crouch = k => k.act === 'duck';

  // ----- קלט -----
  function readInput(g, k) {
    const S = g.s;
    if (k.brain) return aiInput(g, k);
    const map = g.mode === '2p' ? KEYS2[k.i] : KEYS1;
    const any = list => list.some(c => g.key(c));
    const tap = list => list.some(c => g.hit(c));
    return { l: any(map.l), r: any(map.r), u: tap(map.u), d: any(map.d), hi: tap(map.hi), lo: tap(map.lo) };
  }

  // מוח של בן אדם. הוא רואה את היריב רק כמו שהיה לפני רגע (Trail): איפה הוא, אם הוא מתכופף, באוויר או פגיע.
  // תנופה של היריב היא הפתעה: הוא עונה עליה רק אחרי זמן תגובה של אדם (answerAt, אף פעם לא מהר מ-0.15 שנ'),
  // ואם התשובה מאחרת — המכה כבר נחתה. עד אז הוא ממשיך במה שעשה. הרגליים והמכות מתוקנות כעשר פעמים בשנייה (steer).
  function aiHuman(g, k) {
    const S = g.s, b = k.brain, H = b.H, o = S.kids[1 - k.i], now = S.frame / 60;
    const inp = { l: false, r: false, u: false, d: false, hi: false, lo: false };
    b.tr.remember([o.x, o.y, crouch(o) ? 1 : 0, o.air ? 1 : 0, o.act === 'rec' || o.stun > 0 ? 1 : 0], now);
    if (k.act === 'fall' || k.act === 'down' || S.phase !== 'fight') { b.plan = b.pend = b.press = null; return inp; }
    const sp = H.sees(b.tr, now), dx = sp[0] - k.x, dist = Math.abs(dx), toward = dx > 0 ? 'r' : 'l', away = dx > 0 ? 'l' : 'r';
    // היריב מתחיל תנופה: הפתעה
    if (o.act === 'wind' && b.seen !== o.swingT) { b.seen = o.swingT; b.pend = { sw: o.swingT, ans: H.answerAt(o.swingT / 60, true) }; b.plan = null; }
    const live = o.swingT === b.seen && (o.act === 'wind' || (o.act === 'swing' && !o.hitDone));
    if (b.pend && now >= b.pend.ans) {
      b.pend = null; b.hold = 0;
      if (live && dist < REACH + 30) {
        const rem = o.act === 'wind' ? AT[o.kind].wind - o.at : 0;
        if (H.uniform() < b.good) {
          const r = H.uniform();
          if (r < 0.45) b.plan = o.kind === 'hi' ? 'duck' : 'jump';
          else if (r < 0.8 || rem < AT.hi.wind) b.plan = 'block';
          else b.plan = 'counter';
        } else b.plan = 'none';   // ענה, אבל לא נכון: נשאר במקום
      }
    }
    if (live && b.plan) {
      if (b.plan === 'duck') inp.d = true;
      else if (b.plan === 'jump') { if (!k.air && b.hold++ === 0) inp.u = true; }
      else if (b.plan === 'block') inp[away] = true;
      else if (b.plan === 'counter' && !busy(k)) inp.hi = true;
      return inp;
    }
    if (!live) b.plan = null;
    // מה הוא רוצה לעשות (בלולאה של האדם): להתקרב, להתרחק או להכות
    const decide = now >= H.nextKeys;
    if (decide) {
      const edgeDist = Math.min(k.x - BED_L, BED_R - k.x);
      const want = edgeDist < 90 ? 70 : 92;
      let wx = 0;
      if (dist > want) wx = dx > 0 ? 1 : -1;
      else if (now >= b.nextHit && !busy(k)) {
        // מכה: נמוכה אם הוא רואה את היריב מתכופף, גבוהה אם באוויר, אחרת לפי מזל
        let kind = H.uniform() < 0.5 ? 'hi' : 'lo';
        if (H.uniform() < b.smart) { if (sp[2] > 0.5) kind = 'lo'; else if (sp[3] > 0.5) kind = 'hi'; else if (sp[4] > 0.5) kind = 'lo'; }
        b.press = kind;
        b.nextHit = now + (b.cool + b.cool * H.uniform()) / 60;
      } else if (dist < 60) wx = dx > 0 ? -1 : 1;
      b.want = [wx, 0];
    }
    const key = H.steer(b.want, now, decide);
    if (key.x < -0.3) inp.l = true; else if (key.x > 0.3) inp.r = true;
    if (b.press && !busy(k)) { inp[b.press] = true; b.press = null; }
    return inp;
  }

  // המוח הישן (רק אם HumanBot חסר)
  function aiInput(g, k) {
    if (k.brain.H) return aiHuman(g, k);
    const S = g.s, b = k.brain, o = S.kids[1 - k.i], L = b.lvl;
    const inp = { l: false, r: false, u: false, d: false, hi: false, lo: false };
    if (k.act === 'fall' || k.act === 'down' || S.phase !== 'fight') return inp;
    const dx = o.x - k.x, dist = Math.abs(dx), toward = dx > 0 ? 'r' : 'l', away = dx > 0 ? 'l' : 'r';
    if (b.cool > 0) b.cool--;
    // תגובה למכה שמגיעה
    if (o.act === 'wind' && dist < REACH + 30) {
      if (b.seen !== o.swingT) { b.seen = o.swingT; b.wait = Math.max(1, AI.react[L] + g.ri(-3, 3)); b.plan = null; }
      if (b.wait > 0) b.wait--;
      if (b.wait === 0 && !b.plan) {
        const rem = AT[o.kind].wind - o.at;
        if (Math.random() < AI.good[L] && rem > 0) {
          const r = Math.random();
          if (r < 0.45) b.plan = o.kind === 'hi' ? 'duck' : 'jump';
          else if (r < 0.8 || rem < AT.hi.wind) b.plan = 'block';
          else b.plan = 'counter';
        } else b.plan = Math.random() < 0.5 ? 'none' : 'block-late';
        b.hold = 0;
      }
      if (b.plan === 'duck') inp.d = true;
      else if (b.plan === 'jump') { if (!k.air && b.hold++ === 0) inp.u = true; }
      else if (b.plan === 'block') inp[away] = true;
      else if (b.plan === 'counter' && !busy(k)) inp.hi = true;
      return inp;
    }
    if ((o.act === 'swing') && b.plan === 'duck') { inp.d = true; return inp; }
    if ((o.act === 'swing') && b.plan === 'block') { inp[away] = true; return inp; }
    b.plan = null;
    if (busy(k)) return inp;
    // התרחקות מהקצה: אם אני ליד הקצה, להתקרב ולהכות כדי לחזור למרכז
    const edgeDist = Math.min(k.x - BED_L, BED_R - k.x);
    const want = edgeDist < 90 ? 70 : 92;
    if (dist > want) inp[toward] = true;
    else if (b.cool === 0) {
      // מכה: נמוכה אם היריב מתכופף, גבוהה אם קופץ, אחרת לפי מזל
      let kind = Math.random() < 0.5 ? 'hi' : 'lo';
      if (Math.random() < AI.smart[L]) { if (crouch(o)) kind = 'lo'; else if (o.air) kind = 'hi'; else if (o.act === 'rec' || o.stun > 0) kind = 'lo'; }
      inp[kind] = true;
      b.cool = AI.cool[L] + g.ri(0, AI.cool[L]);
    } else if (dist < 60) inp[away] = true;
    return inp;
  }

  // ----- פיזיקה ולוגיקה -----
  function startSwing(g, k, kind) {
    k.act = 'wind'; k.kind = kind; k.at = 0; k.hitDone = false; k.swingT = g.s.frame;
    g.sfx('whoosh');
  }

  function tickKid(g, k) {
    const S = g.s, o = S.kids[1 - k.i];
    const inp = k.inp;
    if (k.blink > 0) k.blink--; else if (Math.random() < 0.006) k.blink = 7;
    k.sq *= 0.82;
    k.guard = Math.min(100, k.guard + 0.35);
    const live = k.act !== 'fall' && k.act !== 'down';
    if (live && S.phase === 'fight') {
      // פנים תמיד אל היריב
      if (!busy(k)) k.face = o.x >= k.x ? 1 : -1;
      const back = k.face > 0 ? inp.l : inp.r, fwd = k.face > 0 ? inp.r : inp.l;
      if (k.stun > 0) { k.stun--; if (k.stun === 0 && k.act === 'stun') k.act = 'idle'; }
      else if (k.act === 'wind') { if (++k.at >= AT[k.kind].wind) { k.act = 'swing'; k.at = 0; g.sfx('whoosh'); } }
      else if (k.act === 'swing') { if (!k.hitDone) tryHit(g, k, o); if (++k.at >= AT[k.kind].act) { k.act = 'rec'; k.at = 0; } }
      else if (k.act === 'rec') { if (++k.at >= AT[k.kind].rec) { k.act = 'idle'; k.at = 0; } }
      else {
        if ((inp.hi || inp.lo)) startSwing(g, k, inp.hi ? 'hi' : 'lo');
        else if (inp.u && !k.air) { k.vy = -10.5; k.air = true; k.act = 'jump'; g.sfx('jump'); k.sq = -1; }
        else if (inp.d && !k.air) k.act = 'duck';
        else if (back && !k.air && k.guard > 5) k.act = 'block';
        else k.act = k.air ? 'jump' : (fwd || back) ? 'walk' : 'idle';
        if (k.act === 'walk' || k.act === 'jump') {
          const sp = k.air ? 2.2 : 2.7;
          if (fwd) k.x += k.face * sp;
          else if (back) k.x -= k.face * sp * (k.act === 'block' ? 0 : 0.8);
        }
      }
    }
    // תנועה
    k.x += k.vx;
    k.vx *= k.air ? 0.97 : 0.86;
    if (Math.abs(k.vx) < 0.05) k.vx = 0;
    k.vy += 0.55;
    k.y += k.vy;
    const onBedX = k.x > BED_L - 6 && k.x < BED_R + 6;
    if (k.act !== 'fall' && k.act !== 'down' && onBedX && k.y >= BED_Y) {
      if (k.vy > 4) { k.vy = -k.vy * 0.32; k.sq = 1; S.bedSq = Math.max(S.bedSq, 1); S.bedX = k.x; if (k.vy < -2) g.sfx('bounce', { p: 0.8 }); }
      else { k.vy = 0; k.y = BED_Y; if (k.air) { k.air = false; if (k.act === 'jump') k.act = 'idle'; k.sq = 0.6; } }
    } else if (k.y < BED_Y) k.air = true;
    // נופל מהמיטה
    if (live && !onBedX) {
      k.act = 'fall'; k.at = 0; k.air = true; k.vy = Math.min(k.vy, -4); k.stun = 0;
      g.sfx('whoosh');
    }
    if (k.act === 'fall') {
      k.rot += k.vx > 0 ? 0.12 : -0.12;
      if (k.y >= FLOOR) {
        k.y = FLOOR; k.vy = 0; k.vx = 0; k.act = 'down'; k.at = 0; k.rot = (k.x > W / 2 ? -1 : 1) * k.face * Math.PI / 2; k.x = Math.max(110, Math.min(W - 110, k.x));
        g.shake(10); g.sfx('boom', { p: 1.4 }); g.sfx('bounce');
        feathers(g, k.x, FLOOR - 20, 26, 7);
        if (S.phase === 'fight') knockedOff(g, k);
      }
    }
    if (k.act === 'down') { k.at++; k.y = FLOOR; k.vy = 0; k.vx = 0; }
    if (k.x < 20) k.x = 20; if (k.x > W - 20) k.x = W - 20;
  }

  function separate(S) {
    const [a, b] = S.kids;
    if (a.act === 'fall' || b.act === 'fall' || a.act === 'down' || b.act === 'down') return;
    const d = b.x - a.x, min = 66;
    if (Math.abs(d) < min && Math.abs(a.y - b.y) < 90) {
      const push = (min - Math.abs(d)) / 2 * Math.sign(d || 1);
      a.x -= push; b.x += push;
    }
  }

  function tryHit(g, k, o) {
    const S = g.s, A = AT[k.kind];
    const dist = Math.abs(o.x - k.x);
    if (dist > REACH || o.act === 'fall' || o.act === 'down') return;
    const px = k.x + k.face * 70, py = k.y - (k.kind === 'hi' ? 115 : 40);
    // התנגשות כריות: שניהם מכים יחד
    if (o.act === 'swing' && !o.hitDone) {
      k.hitDone = o.hitDone = true;
      k.vx = -k.face * 4; o.vx = -o.face * 4;
      feathers(g, (k.x + o.x) / 2, py, 22, 5);
      g.float((k.x + o.x) / 2, py - 30, g.t('bonk'), { color: '#ffe066', size: 30 });
      g.sfx('bounce', { p: 0.6 }); g.shake(6);
      return;
    }
    // התחמקות
    if (k.kind === 'hi' && crouch(o)) { k.hitDone = true; g.float(o.x, o.y - 120, g.t('miss'), { color: '#bde0fe', size: 22 }); S.dodges[o.i]++; return; }
    if (k.kind === 'lo' && o.air && o.y < BED_Y - 22) { k.hitDone = true; g.float(o.x, o.y - 150, g.t('miss'), { color: '#bde0fe', size: 22 }); S.dodges[o.i]++; return; }
    k.hitDone = true;
    const blocking = o.act === 'block' && o.face === -k.face;
    if (blocking) {
      o.guard -= k.kind === 'lo' ? 34 : 24;
      o.vx = k.face * A.kb * 0.35;
      feathers(g, px, py, 6, 3);
      g.sfx('place', { p: 0.7 });
      if (o.guard <= 0) {
        o.guard = 0; o.act = 'stun'; o.stun = 40; o.vx = k.face * 5;
        g.float(o.x, o.y - 170, g.t('guardBreak'), { color: '#ff8fa3', size: 26 });
        g.sfx('break');
      } else g.float(o.x, o.y - 160, g.t('block'), { color: '#caffbf', size: 22 });
      return;
    }
    const counter = o.act === 'wind';
    const mult = (1 + o.fluff / 70) * (counter ? 1.4 : 1);
    o.vx = k.face * A.kb * mult;
    o.vy = A.hop * (0.8 + o.fluff / 300);
    if (o.vy < -1) o.air = true;
    o.fluff += A.fl;
    o.act = 'stun'; o.stun = 22; o.at = 0; o.kind = null; o.sq = 1;
    feathers(g, px + k.face * 20, py, 14 + Math.min(20, o.fluff / 8), 4 + o.fluff / 60);
    g.shake(5 + Math.min(8, o.fluff / 25));
    g.sfx('hit', { p: 1.4 });
    g.noise({ f: 900, f2: 300, dur: 0.12, vol: 0.18 });
    S.hits[k.i]++;
    if (counter) g.float(o.x, o.y - 175, g.t('counter'), { color: '#ffd166', size: 28 });
    else if (Math.random() < 0.35) g.float(px, py - 40, g.pick(['💥', g.t('bonk'), g.t('fwump')]), { color: '#fff', size: 26 });
  }

  function feathers(g, x, y, n, sp) {
    const S = g.s;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random());
      S.feath.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2, life: 160 + Math.random() * 120, s: 0.6 + Math.random() * 0.7, c: Math.random() < 0.25 ? '#ffe3ee' : '#ffffff' });
    }
    if (S.feath.length > 320) S.feath.splice(0, S.feath.length - 320);
  }

  function knockedOff(g, k) {
    const S = g.s, w = 1 - k.i;
    S.pts[w]++;
    S.phase = 'point'; S.pt = 0; S.lastWin = w;
    g.float(W / 2, 200, g.t('off'), { color: '#ffd166', size: 44, life: 90 });
    g.sfx('score');
    if (S.pts[w] >= WIN) g.after(1.2, () => finish(g));
  }

  function finish(g) {
    const S = g.s, [a, b] = S.pts;
    S.phase = 'over';
    const scoreStr = '⁦' + a + ' : ' + b + '⁩';
    if (g.mode === 'cpu') {
      const st = S.stats, res = a > b ? 'win' : 'lose';
      if (res === 'win') st.w[g.diff]++; else st.l[g.diff]++;
      g.save('stats', st);
      g.end({ result: res, score: scoreStr, scoreLabel: g.t('final'), text: g.t('winsOn', { d: g.t(['easy', 'medium', 'hard'][g.diff]), n: st.w[g.diff] }), delay: 600 });
    } else {
      S.tally[a > b ? 0 : 1]++;
      g.end({ winner: g.t(a > b ? 'p1' : 'p2'), score: scoreStr, scoreLabel: g.t('final'), text: g.t('tally', { a: S.tally[0], b: S.tally[1] }), delay: 600 });
    }
  }

  function tick(g) {
    const S = g.s;
    S.frame++;
    for (const k of S.kids) { k.inp = readInput(g, k); }
    for (const k of S.kids) tickKid(g, k);
    separate(S);
    S.bedSq *= 0.85;
    if (S.phase === 'intro' && ++S.pt > 70) { S.phase = 'fight'; S.pt = 0; }
    if (S.phase === 'point') {
      S.pt++;
      if (S.pt > 110 && S.pts[0] < WIN && S.pts[1] < WIN) { resetPositions(S); S.phase = 'intro'; S.pt = 0; S.round++; }
    }
    for (let i = S.feath.length - 1; i >= 0; i--) {
      const f = S.feath[i];
      f.vx *= 0.95; f.vy = f.vy * 0.95 + 0.05; f.x += f.vx + Math.sin(f.life * 0.07) * 0.5; f.y += f.vy; f.rot += f.vr + Math.sin(f.life * 0.05) * 0.02;
      if (f.y > FLOOR + 8) { f.y = FLOOR + 8; f.vy = 0; f.vx = 0; }
      if (--f.life <= 0) { S.feath[i] = S.feath[S.feath.length - 1]; S.feath.pop(); }
    }
  }

  // ----- ציור -----
  function drawRoom(c, k, w, h, t) {
    const wall = c.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#3b2f6b'); wall.addColorStop(1, '#5b4a9b');
    c.fillStyle = wall; c.fillRect(0, 0, w, h);
    // טפט כוכבים
    c.fillStyle = 'rgba(255,230,150,.18)';
    for (let y = 30; y < h * 0.78; y += 60) for (let x = (y / 60 % 2) * 40 + 20; x < w; x += 80) star(c, x, y, 7);
    // חלון עם ירח
    const wx = w * 0.74, wy = h * 0.09, ww = w * 0.19, wh = h * 0.27;
    c.fillStyle = '#1b1640'; k.rr(c, wx - 8, wy - 8, ww + 16, wh + 16, 10); c.fill();
    const night = c.createLinearGradient(0, wy, 0, wy + wh);
    night.addColorStop(0, '#0e1a4a'); night.addColorStop(1, '#2a3f8f');
    c.fillStyle = night; c.fillRect(wx, wy, ww, wh);
    c.fillStyle = '#fff6c9'; c.beginPath(); c.arc(wx + ww * 0.68, wy + wh * 0.32, wh * 0.16, 0, 7); c.fill();
    c.fillStyle = '#0e1a4a'; c.beginPath(); c.arc(wx + ww * 0.6, wy + wh * 0.27, wh * 0.14, 0, 7); c.fill();
    c.fillStyle = '#fff'; for (const [a, b] of [[0.2, 0.2], [0.35, 0.6], [0.85, 0.75], [0.15, 0.8]]) { c.beginPath(); c.arc(wx + ww * a, wy + wh * b, 2, 0, 7); c.fill(); }
    c.fillStyle = '#d9c7ff'; c.fillRect(wx + ww / 2 - 3, wy, 6, wh); c.fillRect(wx, wy + wh / 2 - 3, ww, 6);
    // וילון
    c.fillStyle = '#ff8fab'; c.beginPath(); c.moveTo(wx - 14, wy - 14); c.quadraticCurveTo(wx + 10, wy + wh * 0.5, wx - 4, wy + wh + 18); c.lineTo(wx - 24, wy + wh + 18); c.lineTo(wx - 24, wy - 14); c.fill();
    c.beginPath(); c.moveTo(wx + ww + 14, wy - 14); c.quadraticCurveTo(wx + ww - 10, wy + wh * 0.5, wx + ww + 4, wy + wh + 18); c.lineTo(wx + ww + 24, wy + wh + 18); c.lineTo(wx + ww + 24, wy - 14); c.fill();
    // מדף עם מנורת לילה
    c.fillStyle = '#8d6e63'; c.fillRect(w * 0.06, h * 0.22, w * 0.18, 10);
    c.fillStyle = '#ffd166'; c.beginPath(); c.arc(w * 0.1, h * 0.22 - 16, 14, Math.PI, 0); c.fill();
    c.fillStyle = 'rgba(255,209,102,.12)'; c.beginPath(); c.arc(w * 0.1, h * 0.22 - 12, 60, 0, 7); c.fill();
    c.fillStyle = '#7ae582'; k.rr(c, w * 0.16, h * 0.22 - 30, 18, 30, 4); c.fill();
    c.fillStyle = '#4cc9f0'; k.rr(c, w * 0.19, h * 0.22 - 24, 14, 24, 4); c.fill();
    // רצפה ושטיח
    const fy = h * (FLOOR / 600) - 10;
    c.fillStyle = '#a0704a'; c.fillRect(0, fy, w, h - fy);
    c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 2;
    for (let x = 0; x < w; x += 90) { c.beginPath(); c.moveTo(x, fy); c.lineTo(x - 30, h); c.stroke(); }
    c.fillStyle = '#ffb4a2'; c.beginPath(); c.ellipse(w / 2, fy + (h - fy) * 0.6, w * 0.42, (h - fy) * 0.4, 0, 0, 7); c.fill();
    c.strokeStyle = '#e5989b'; c.lineWidth = 4; c.beginPath(); c.ellipse(w / 2, fy + (h - fy) * 0.6, w * 0.36, (h - fy) * 0.28, 0, 0, 7); c.stroke();
  }
  function star(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fill();
  }

  function drawBed(c, k, sx, sq, bx) {
    const L = BED_L * sx, R = BED_R * sx, Y = BED_Y;
    // רגליים ומסגרת
    c.fillStyle = '#6d4c41';
    k.rr(c, L - 30, Y - 120, 34, 260, 10); c.fill();            // ראש המיטה
    c.fillStyle = '#8d6e63'; k.rr(c, L - 24, Y - 112, 22, 90, 8); c.fill();
    c.fillStyle = '#6d4c41';
    k.rr(c, R - 4, Y - 60, 30, 200, 10); c.fill();
    c.fillRect(L, Y + 50, R - L, 36);
    c.fillRect(L + 10, Y + 80, 22, FLOOR - Y - 70); c.fillRect(R - 32, Y + 80, 22, FLOOR - Y - 70);
    // מזרן (מתכווץ כשנוחתים)
    const dip = sq * 10;
    c.fillStyle = '#f1f5ff';
    c.beginPath(); c.moveTo(L, Y + 52);
    c.lineTo(L, Y + 8);
    c.quadraticCurveTo(L, Y - 2, L + 14, Y - 2);
    c.quadraticCurveTo(bx * sx, Y - 2 + dip * 2, R - 14, Y - 2);
    c.quadraticCurveTo(R, Y - 2, R, Y + 8);
    c.lineTo(R, Y + 52); c.closePath(); c.fill();
    // שמיכה
    c.fillStyle = '#ffafcc';
    c.beginPath(); c.moveTo(L + (R - L) * 0.45, Y + 4 + dip); c.lineTo(R, Y + 4); c.lineTo(R + 6, Y + 70); c.lineTo(L + (R - L) * 0.4, Y + 70); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(L + (R - L) * (0.52 + i * 0.08), Y + 36, 8, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(80,80,140,.25)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(L + 6, Y + 26); c.lineTo(R - 6, Y + 26); c.stroke();
  }

  function drawPillow(c, k, x, y, ang, col, trim, squish) {
    c.save(); c.translate(x, y); c.rotate(ang);
    const w = 70 * (1 + squish * 0.15), h = 40 * (1 - squish * 0.2);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-w / 2, -h / 2); c.quadraticCurveTo(0, -h / 2 - 8, w / 2, -h / 2);
    c.quadraticCurveTo(w / 2 + 8, 0, w / 2, h / 2);
    c.quadraticCurveTo(0, h / 2 + 8, -w / 2, h / 2);
    c.quadraticCurveTo(-w / 2 - 8, 0, -w / 2, -h / 2); c.fill();
    c.strokeStyle = trim; c.lineWidth = 3; c.stroke();
    c.fillStyle = 'rgba(0,0,0,.06)'; c.beginPath(); c.ellipse(6, 6, w * 0.32, h * 0.22, 0, 0, 7); c.fill();
    c.restore();
  }

  // ילד. ang = זווית היד עם הכרית (0 קדימה, שלילי למעלה)
  function drawKid(c, k, kid, sk, t, scale) {
    const s = scale || 1;
    const f = 1;
    c.save();
    c.translate(kid.x, kid.y + (kid.act === 'down' ? 44 : 0));
    c.scale(s * kid.face, s);
    if (kid.rot) { c.translate(0, -70); c.rotate(kid.rot); c.translate(0, 70); }
    const duck = kid.act === 'duck', sq = kid.sq || 0;
    const bodyH = duck ? 44 : 62;
    c.scale(1 + sq * 0.08, 1 - sq * 0.08);
    // רגליים
    const walk = kid.act === 'walk' ? Math.sin(t * 14) * 8 : 0;
    const tuck = kid.air && kid.act !== 'fall' ? 10 : 0;
    c.strokeStyle = sk.pj; c.lineWidth = 16; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9, -30); c.lineTo(-10 + walk, -6 - tuck); c.moveTo(9, -30); c.lineTo(10 - walk, -6 - tuck); c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(-10 + walk + f * 4, -4 - tuck, 11, 7, 0, 0, 7); c.ellipse(10 - walk + f * 4, -4 - tuck, 11, 7, 0, 0, 7); c.fill();
    // גוף (פיג'מה מפוספסת)
    const by = -30 - bodyH;
    c.fillStyle = sk.pj; k.rr(c, -24, by, 48, bodyH + 6, 18); c.fill();
    c.save(); k.rr(c, -24, by, 48, bodyH + 6, 18); c.clip();
    c.fillStyle = sk.pj2; for (let yy = by + 6; yy < -24; yy += 14) c.fillRect(-26, yy, 52, 5);
    c.restore();
    c.fillStyle = '#fff'; for (const yy of [by + 16, by + 32]) { c.beginPath(); c.arc(f * 4, yy, 3, 0, 7); c.fill(); }
    // ראש
    const hy = by - 30 + (duck ? 4 : 0);
    c.fillStyle = sk.skin; c.beginPath(); c.arc(0, hy, 32, 0, 7); c.fill();
    c.fillStyle = sk.hair;
    c.beginPath(); c.arc(0, hy - 6, 33, Math.PI * 1.02, Math.PI * 1.98); c.fill();
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(i * 11, hy - 32, 7, 11, i * 0.3, 0, 7); c.fill(); }
    // כובע לילה
    if (kid.i === 0) {
      c.fillStyle = sk.pj; c.beginPath(); c.moveTo(-30, hy - 18); c.quadraticCurveTo(-4, hy - 70, -f * 40, hy - 58 + Math.sin(t * 4) * 4); c.lineTo(28, hy - 22); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-f * 40, hy - 58 + Math.sin(t * 4) * 4, 8, 0, 7); c.fill();
      c.fillStyle = sk.pj2; c.fillRect(-32, hy - 24, 62, 9);
    } else {
      c.fillStyle = sk.pj; c.beginPath(); c.ellipse(-f * 26, hy - 24, 9, 12, 0.4, 0, 7); c.ellipse(-f * 26 + 10 * f, hy - 34, 8, 10, -0.4, 0, 7); c.fill();
    }
    // פרצוף
    const ex = f * 11, ey = hy + 2;
    if (kid.act === 'stun' || kid.act === 'down') {
      c.strokeStyle = '#222'; c.lineWidth = 3;
      for (const dx of [-9, 9]) { c.beginPath(); c.moveTo(ex + dx - 5, ey - 5); c.lineTo(ex + dx + 5, ey + 5); c.moveTo(ex + dx + 5, ey - 5); c.lineTo(ex + dx - 5, ey + 5); c.stroke(); }
      c.fillStyle = '#5a1020'; c.beginPath(); c.ellipse(ex, ey + 16, 7, 9, 0, 0, 7); c.fill();
    } else {
      for (const dx of [-9, 9]) {
        if (kid.blink > 0) { c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.moveTo(ex + dx - 5, ey); c.lineTo(ex + dx + 5, ey); c.stroke(); continue; }
        c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + dx, ey, 7, 0, 7); c.fill();
        c.fillStyle = '#222'; c.beginPath(); c.arc(ex + dx + f * 2, ey + 1, 3.6, 0, 7); c.fill();
      }
      c.strokeStyle = '#222'; c.lineWidth = 3;
      const angry = kid.act === 'wind' || kid.act === 'swing';
      for (const dx of [-9, 9]) { c.beginPath(); c.moveTo(ex + dx - 6, ey - 11 - (angry && dx * f < 0 ? -3 : 0)); c.lineTo(ex + dx + 6, ey - 11 - (angry && dx * f > 0 ? -3 : 0)); c.stroke(); }
      if (angry || kid.act === 'block') { c.fillStyle = '#5a1020'; c.beginPath(); c.arc(ex, ey + 15, 8, 0, Math.PI); c.fill(); c.fillStyle = '#fff'; c.fillRect(ex - 6, ey + 15, 12, 3); }
      else { c.beginPath(); c.arc(ex, ey + 11, 8, 0.2, Math.PI - 0.2); c.stroke(); }
    }
    c.fillStyle = 'rgba(255,120,120,.35)'; c.beginPath(); c.arc(ex - 15, ey + 10, 5, 0, 7); c.arc(ex + 15, ey + 10, 5, 0, 7); c.fill();
    // יד וכרית
    let ang = 0.55 + Math.sin(t * 3) * 0.05, squish = 0;
    const A = kid.kind ? AT[kid.kind] : null;
    if (kid.act === 'wind') { const u = kid.at / A.wind; ang = kid.kind === 'hi' ? -1.0 - u * 1.3 : 0.9 + u * 1.5; }
    else if (kid.act === 'swing') { const u = Math.min(1, (kid.at + 1) / A.act); ang = kid.kind === 'hi' ? -2.3 + u * 2.2 : 2.4 - u * 1.7; squish = 1 - u; }
    else if (kid.act === 'rec') ang = kid.kind === 'hi' ? 0.1 + kid.at * 0.03 : 0.7;
    else if (kid.act === 'block') ang = -0.35;
    else if (kid.act === 'duck') ang = -1.2;
    else if (kid.act === 'stun') ang = 1.6 + Math.sin(t * 12) * 0.3;
    else if (kid.act === 'fall' || kid.act === 'down') ang = -2;
    const shx = f * 6, shy = by + 14, arm = 46;
    const px = shx + Math.cos(ang) * arm * f, py = shy + Math.sin(ang) * arm;
    c.strokeStyle = sk.pj; c.lineWidth = 12;
    c.beginPath(); c.moveTo(shx, shy); c.lineTo(px, py); c.stroke();
    c.fillStyle = sk.skin; c.beginPath(); c.arc(px, py, 7, 0, 7); c.fill();
    const pang = kid.act === 'block' ? Math.PI / 2 : ang;
    const pcx = px + Math.cos(ang) * 22 * f, pcy = py + Math.sin(ang) * 22;
    drawPillow(c, k, pcx, pcy, pang, sk.pillow, sk.trim, squish);
    // קווי תנופה
    if (kid.act === 'swing') {
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4;
      for (let i = 0; i < 3; i++) { c.globalAlpha = 0.7 - i * 0.2; c.beginPath(); if (kid.kind === 'hi') c.arc(shx, shy, 72 + i * 10, -2.1, -0.3); else c.arc(shx, shy, 72 + i * 10, 0.4, 2.2); c.stroke(); }
      c.globalAlpha = 1;
    }
    c.restore();
    // כוכבי סחרחורת
    if (kid.act === 'stun' || kid.act === 'down') {
      c.fillStyle = '#ffe066';
      const cx = kid.x, cy = kid.act === 'down' ? kid.y - 40 : kid.y - 150;
      for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; star(c, cx + Math.cos(a) * 28, cy + Math.sin(a) * 8, 7); }
    }
  }

  function drawFeathers(c, list) {
    for (const f of list) {
      c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.scale(f.s, f.s);
      c.globalAlpha = Math.min(1, f.life / 40);
      c.fillStyle = f.c; c.beginPath(); c.ellipse(0, 0, 11, 4.5, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(160,160,190,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-12, 0); c.lineTo(10, 0); c.stroke();
      c.restore();
    }
    c.globalAlpha = 1;
  }

  function drawHud(g, c) {
    const S = g.s;
    for (let i = 0; i < 2; i++) {
      const x0 = i ? W - 30 : 30, dir = i ? -1 : 1, sk = SKIN[i];
      for (let j = 0; j < WIN; j++) {
        const x = x0 + dir * (j * 44 + 18), on = j < S.pts[i];
        c.save(); c.translate(x, 34); c.scale(0.5, 0.5); drawPillow(c, g, 0, 0, 0, on ? sk.pillow : 'rgba(255,255,255,.15)', on ? sk.trim : 'rgba(255,255,255,.25)', 0); c.restore();
      }
      // מד ניפוח (כמה רחוק יעוף)
      const k = S.kids[i], bw = 150, bx = i ? W - 30 - bw : 30;
      c.fillStyle = 'rgba(0,0,0,.35)'; g.rr(c, bx, 60, bw, 12, 6); c.fill();
      const fr = Math.min(1, k.fluff / 200);
      c.fillStyle = fr > 0.6 ? '#ff6b6b' : fr > 0.3 ? '#ffd166' : '#8ce99a';
      g.rr(c, i ? bx + bw - bw * fr : bx, 60, Math.max(6, bw * fr), 12, 6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.65)'; g.rr(c, i ? bx + bw - bw * k.guard / 100 : bx, 76, bw * k.guard / 100, 5, 3); c.fill();
      g.text(c, g.t(g.mode === 'cpu' && i === 1 ? 'cpu' : g.mode === 'cpu' ? 'you' : sk.name), i ? W - 30 : 30, 96, { size: 16, align: i ? 'right' : 'left', color: sk.pj2 });
    }
  }

  const TEXT = {
    he: { title: 'מלחמת כריות', help: ['חצים או A/D — לזוז. להחזיק אחורה (הרחק מהיריב) — לחסום', '↑ — לקפוץ (מתחמקים ממכה נמוכה), ↓ — להתכופף (מתחמקים ממכה גבוהה)', 'Z או רווח — מכה גבוהה, X — מכה נמוכה (חזקה ואיטית)', 'כל מכה מנפחת את המד, ומי שהמד שלו מלא עף רחוק יותר. העיפו את היריב מהמיטה 3 פעמים!', '2 שחקנים: שחקן 1 — WASD, מכות ב-F ו-G. שחקן 2 — החצים, מכות ב-K ו-L'], helpTouch: ['◀ ▶ — לזוז. להחזיק אחורה — לחסום', '⤒ — לקפוץ, ⤓ — להתכופף', '⤴ — מכה גבוהה, ⤵ — מכה נמוכה', 'העיפו את היריב מהמיטה 3 פעמים!'], bonk: 'בונק!', fwump: 'פוּמְפּ!', miss: 'פספוס!', block: 'נחסם!', guardBreak: 'החסימה נשברה!', counter: 'מכת נגד!', off: 'עף מהמיטה!', round: 'סיבוב {n}', fight: 'קרב כריות!', final: 'התוצאה', winsOn: 'ניצחונות ברמה {d}: {n}', tally: 'ניצחונות: {a} – {b}', you: 'אתה' },
    en: { title: 'Pillow Fight', help: ['Arrows or A/D — move. Hold back (away from the other kid) — block', '↑ — jump (dodges a low swing), ↓ — duck (dodges a high swing)', 'Z or Space — high swing, X — low swing (strong but slow)', 'Every hit fills the meter, and a full meter means you fly further. Knock the other kid off the bed 3 times!', '2 players: player 1 — WASD, swings on F and G. Player 2 — arrows, swings on K and L'], helpTouch: ['◀ ▶ — move. Hold back — block', '⤒ — jump, ⤓ — duck', '⤴ — high swing, ⤵ — low swing', 'Knock the other kid off the bed 3 times!'], bonk: 'BONK!', fwump: 'FWUMP!', miss: 'Miss!', block: 'Blocked!', guardBreak: 'Guard broken!', counter: 'Counter hit!', off: 'Off the bed!', round: 'Round {n}', fight: 'Pillow fight!', final: 'Final score', winsOn: 'Wins on {d}: {n}', tally: 'Wins: {a} – {b}', you: 'You' },
    ar: { title: 'معركة الوسائد', help: ['الأسهم أو A/D — للتحرك. اضغط للخلف (بعيداً عن الخصم) — للصد', '↑ — اقفز (تتفادى الضربة المنخفضة)، ↓ — انحنِ (تتفادى الضربة العالية)', 'Z أو المسافة — ضربة عالية، X — ضربة منخفضة (قوية وبطيئة)', 'كل ضربة تملأ المقياس، ومن امتلأ مقياسه يطير أبعد. أسقط خصمك عن السرير 3 مرات!', 'لاعبان: اللاعب 1 — WASD والضرب بـ F و G. اللاعب 2 — الأسهم والضرب بـ K و L'], helpTouch: ['◀ ▶ — للتحرك. اضغط للخلف — للصد', '⤒ — اقفز، ⤓ — انحنِ', '⤴ — ضربة عالية، ⤵ — ضربة منخفضة', 'أسقط خصمك عن السرير 3 مرات!'], bonk: 'بونك!', fwump: 'فومب!', miss: 'خطأ!', block: 'صدّ!', guardBreak: 'انكسر الصد!', counter: 'ضربة مضادة!', off: 'سقط عن السرير!', round: 'الجولة {n}', fight: 'معركة وسائد!', final: 'النتيجة', winsOn: 'الانتصارات في مستوى {d}: {n}', tally: 'الانتصارات: {a} – {b}', you: 'أنت' },
    es: { title: 'Guerra de Almohadas', help: ['Flechas o A/D — moverte. Mantén hacia atrás (lejos del rival) — bloquear', '↑ — saltar (esquiva el golpe bajo), ↓ — agacharte (esquiva el golpe alto)', 'Z o Espacio — golpe alto, X — golpe bajo (fuerte pero lento)', 'Cada golpe llena el medidor, y con el medidor lleno sales volando más lejos. ¡Tira al rival de la cama 3 veces!', '2 jugadores: jugador 1 — WASD, golpes con F y G. Jugador 2 — flechas, golpes con K y L'], helpTouch: ['◀ ▶ — moverte. Mantén hacia atrás — bloquear', '⤒ — saltar, ⤓ — agacharte', '⤴ — golpe alto, ⤵ — golpe bajo', '¡Tira al rival de la cama 3 veces!'], bonk: '¡BONK!', fwump: '¡PUF!', miss: '¡Fallo!', block: '¡Bloqueado!', guardBreak: '¡Guardia rota!', counter: '¡Contragolpe!', off: '¡Fuera de la cama!', round: 'Ronda {n}', fight: '¡Guerra de almohadas!', final: 'Resultado', winsOn: 'Victorias en {d}: {n}', tally: 'Victorias: {a} – {b}', you: 'Tú' },
    fr: { title: 'Bataille d’Oreillers', help: ['Flèches ou A/D — bouger. Maintiens vers l’arrière (loin de l’autre) — bloquer', '↑ — sauter (évite le coup bas), ↓ — se baisser (évite le coup haut)', 'Z ou Espace — coup haut, X — coup bas (fort mais lent)', 'Chaque coup remplit la jauge, et jauge pleine = tu voles plus loin. Fais tomber l’autre du lit 3 fois !', '2 joueurs : joueur 1 — ZQSD/WASD, coups avec F et G. Joueur 2 — flèches, coups avec K et L'], helpTouch: ['◀ ▶ — bouger. Maintiens vers l’arrière — bloquer', '⤒ — sauter, ⤓ — se baisser', '⤴ — coup haut, ⤵ — coup bas', 'Fais tomber l’autre du lit 3 fois !'], bonk: 'BONK !', fwump: 'FLOUMP !', miss: 'Raté !', block: 'Bloqué !', guardBreak: 'Garde brisée !', counter: 'Contre !', off: 'Tombé du lit !', round: 'Manche {n}', fight: 'Bataille d’oreillers !', final: 'Score final', winsOn: 'Victoires en {d} : {n}', tally: 'Victoires : {a} – {b}', you: 'Toi' },
    pt: { title: 'Guerra de Travesseiros', help: ['Setas ou A/D — mover. Segure para trás (longe do outro) — bloquear', '↑ — pular (desvia do golpe baixo), ↓ — abaixar (desvia do golpe alto)', 'Z ou Espaço — golpe alto, X — golpe baixo (forte mas lento)', 'Cada golpe enche o medidor, e medidor cheio faz voar mais longe. Derrube o outro da cama 3 vezes!', '2 jogadores: jogador 1 — WASD, golpes em F e G. Jogador 2 — setas, golpes em K e L'], helpTouch: ['◀ ▶ — mover. Segure para trás — bloquear', '⤒ — pular, ⤓ — abaixar', '⤴ — golpe alto, ⤵ — golpe baixo', 'Derrube o outro da cama 3 vezes!'], bonk: 'BONK!', fwump: 'FUMP!', miss: 'Errou!', block: 'Bloqueado!', guardBreak: 'Defesa quebrada!', counter: 'Contra-ataque!', off: 'Caiu da cama!', round: 'Rodada {n}', fight: 'Guerra de travesseiros!', final: 'Placar', winsOn: 'Vitórias no {d}: {n}', tally: 'Vitórias: {a} – {b}', you: 'Você' },
    ru: { title: 'Битва подушками', help: ['Стрелки или A/D — двигаться. Держи назад (от соперника) — блок', '↑ — прыжок (уходит от низкого удара), ↓ — присесть (уходит от высокого)', 'Z или Пробел — высокий удар, X — низкий (сильный, но медленный)', 'Каждый удар заполняет шкалу, и с полной шкалой улетаешь дальше. Сбрось соперника с кровати 3 раза!', '2 игрока: игрок 1 — WASD, удары F и G. Игрок 2 — стрелки, удары K и L'], helpTouch: ['◀ ▶ — двигаться. Держи назад — блок', '⤒ — прыжок, ⤓ — присесть', '⤴ — высокий удар, ⤵ — низкий удар', 'Сбрось соперника с кровати 3 раза!'], bonk: 'БУМ!', fwump: 'ПУФ!', miss: 'Мимо!', block: 'Блок!', guardBreak: 'Блок пробит!', counter: 'Контрудар!', off: 'Слетел с кровати!', round: 'Раунд {n}', fight: 'Битва подушками!', final: 'Счёт', winsOn: 'Побед на уровне {d}: {n}', tally: 'Победы: {a} – {b}', you: 'Ты' },
    de: { title: 'Kissenschlacht', help: ['Pfeile oder A/D — laufen. Nach hinten halten (weg vom Gegner) — blocken', '↑ — springen (weicht dem tiefen Schlag aus), ↓ — ducken (weicht dem hohen aus)', 'Z oder Leertaste — hoher Schlag, X — tiefer Schlag (stark, aber langsam)', 'Jeder Treffer füllt die Anzeige, und mit voller Anzeige fliegst du weiter. Wirf den Gegner 3-mal vom Bett!', '2 Spieler: Spieler 1 — WASD, Schläge mit F und G. Spieler 2 — Pfeile, Schläge mit K und L'], helpTouch: ['◀ ▶ — laufen. Nach hinten halten — blocken', '⤒ — springen, ⤓ — ducken', '⤴ — hoher Schlag, ⤵ — tiefer Schlag', 'Wirf den Gegner 3-mal vom Bett!'], bonk: 'BONK!', fwump: 'FLUMP!', miss: 'Daneben!', block: 'Geblockt!', guardBreak: 'Block gebrochen!', counter: 'Konter!', off: 'Vom Bett geflogen!', round: 'Runde {n}', fight: 'Kissenschlacht!', final: 'Endstand', winsOn: 'Siege auf {d}: {n}', tally: 'Siege: {a} – {b}', you: 'Du' },
  };

  GK.register('pillow-fight', {
    w: W, h: H, bg: '#3b2f6b', accent: '#ffafcc',
    modes: ['cpu', '2p'],
    diffs: true, diffModes: ['cpu'], diffDefault: 0,
    noBest: true,
    touch: [['TL', '◀'], ['TR', '▶'], ['TU', '⤒'], ['TD', '⤓'], null, ['TH', '⤴'], ['TO', '⤵']],
    text: TEXT,

    setup(g) { g.s = { tally: [0, 0] }; },

    init(g) {
      const tally = g.s && g.s.tally ? g.s.tally : [0, 0];
      const S = g.s = {
        tally, kids: [newKid(0), newKid(1)], pts: [0, 0], phase: 'intro', pt: 0, round: 1, frame: 0, feath: [], bedSq: 0, bedX: 400,
        hits: [0, 0], dodges: [0, 0], stats: g.load('stats', { w: [0, 0, 0], l: [0, 0, 0] }), t: 0,
      };
      if (g.demo) { S.kids[0].brain = newBrain(1); S.kids[1].brain = newBrain(1); S.phase = 'fight'; }
      else if (g.mode === 'cpu') S.kids[1].brain = newBrain(g.diff);
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.kids || !g.demo) return;
      S.t += 1 / 60;
      tick(g);
      if (S.phase === 'point' && S.pt > 100) { resetPositions(S); S.phase = 'fight'; S.pts = [0, 0]; }
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      if (S.phase === 'intro' && S.pt === 1) { g.msg(S.round === 1 ? g.t('fight') : g.t('round', { n: S.round }), 1000, '#ffafcc'); g.sfx('start'); }
      if (S.phase !== 'over') tick(g);
      if (g.mode === 'cpu') g.hud([[g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff]), '#ffafcc'], [g.t('you'), S.pts[0], SKIN[0].pj2], [g.t('cpu'), S.pts[1], SKIN[1].pj2]]);
      else g.hud([[g.t('p1'), S.pts[0] + ' · 🏆' + S.tally[0], SKIN[0].pj2], [g.t('p2'), S.pts[1] + ' · 🏆' + S.tally[1], SKIN[1].pj2]]);
    },

    // בוט לבדיקות: "אדם רגיל" (HumanBot ברמה 0.6) משחק את שחקן 1 דרך אותו קלט
    bot(g) { const S = g.s; if (S && S.kids && !S.kids[0].brain) S.kids[0].brain = newBrain(1, TEST_SKILL); },

    draw(g, ctx) {
      const S = g.s, t = S.t;
      drawRoom(ctx, g, W, H, t);
      drawBed(ctx, g, 1, S.bedSq, S.bedX);
      // צללים
      for (const k of S.kids) {
        if (k.act === 'down') continue;
        const gy = k.x > BED_L && k.x < BED_R ? BED_Y + 2 : FLOOR;
        const a = Math.max(0.05, 0.3 - (gy - k.y) / 600);
        ctx.fillStyle = 'rgba(0,0,0,' + a + ')'; ctx.beginPath(); ctx.ellipse(k.x, gy, 30, 6, 0, 0, 7); ctx.fill();
      }
      const order = S.kids.slice().sort((a, b) => (a.act === 'swing' ? 1 : 0) - (b.act === 'swing' ? 1 : 0));
      for (const k of order) drawKid(ctx, g, k, SKIN[k.i], t);
      drawFeathers(ctx, S.feath);
      if (!g.demo) drawHud(g, ctx);
      if (S.phase === 'intro' && !g.demo) {
        const u = S.pt / 70;
        g.text(ctx, S.round === 1 ? g.t('fight') : g.t('round', { n: S.round }), W / 2, 220 - (1 - g.ease.back(Math.min(1, u * 2))) * 40, { size: 56, color: '#fff', stroke: '#ff5d8f', strokeW: 8, alpha: Math.min(1, (1 - u) * 3) });
      }
    },

    cover(ctx, w, h, k) {
      drawRoom(ctx, k, w, h, 0);
      ctx.save();
      const s = 1.45;
      ctx.translate(w / 2 - 400 * s, h - 600 * s + 150); ctx.scale(s, s);
      drawBed(ctx, k, 1, 0.6, 420);
      const a = newKid(0), b = newKid(1);
      a.x = 345; a.act = 'swing'; a.kind = 'hi'; a.at = 3; a.y = BED_Y - 18;
      b.x = 462; b.act = 'stun'; b.rot = 0.3; b.y = BED_Y - 46; b.face = -1;
      drawKid(ctx, k, b, SKIN[1], 0.4);
      drawKid(ctx, k, a, SKIN[0], 0.2);
      const fl = [];
      const rnd = k.seeded(7);
      for (let i = 0; i < 30; i++) fl.push({ x: 360 + rnd() * 240, y: 150 + rnd() * 230, rot: rnd() * 6, s: 0.6 + rnd() * 0.7, life: 100, c: rnd() < 0.3 ? '#ffe3ee' : '#fff' });
      drawFeathers(ctx, fl);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,241,168,.95)';
      ctx.save(); ctx.translate(w * 0.56, h * 0.3); ctx.rotate(-0.2);
      ctx.beginPath(); for (let i = 0; i < 20; i++) { const an = i / 20 * Math.PI * 2, r = i % 2 ? 22 : 40; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r * 0.8); } ctx.closePath(); ctx.fill();
      ctx.restore();
    },
  });
})();
